import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { closeDb, connectDb } from '../src/db/client';
import { ConflictError, NotFoundError, UnprocessableError } from '../src/errors';
import { cancelReservation, createReservation, getAvailability } from '../src/services/reservations';
import { createStation } from '../src/services/stations';
import { at, clearDb, reservationBody, stationBody } from './helpers';

beforeAll(connectDb);
beforeEach(clearDb);
afterAll(closeDb);

describe('chevauchement', () => {
  let stationId: string;
  let existingId: string;

  // Avant chaque test : une borne, réservée de 9 h à 11 h.
  beforeEach(async () => {
    stationId = (await createStation(stationBody())).id;
    existingId = (await createReservation(stationId, reservationBody('09:00', '11:00'))).id;
  });

  it.each([
    { name: 'à cheval sur le début', start: '08:00', end: '10:00' },
    { name: 'à cheval sur la fin', start: '10:00', end: '12:00' },
    { name: 'incluse', start: '09:30', end: '10:30' },
    { name: 'englobante', start: '08:00', end: '12:00' },
    { name: 'identique', start: '09:00', end: '11:00' },
  ])('refuse une réservation $name', async ({ start, end }) => {
    await expect(createReservation(stationId, reservationBody(start, end))).rejects.toThrow(ConflictError);
  });

  it.each([
    { name: 'bord à bord avant', start: '08:00', end: '09:00' },
    { name: 'bord à bord après', start: '11:00', end: '12:00' },
    { name: 'plus tard dans la journée', start: '13:00', end: '14:00' },
  ])('accepte une réservation $name', async ({ start, end }) => {
    await expect(createReservation(stationId, reservationBody(start, end))).resolves.toMatchObject({
      stationId,
      status: 'confirmed',
    });
  });

  it('accepte le même créneau sur une autre borne', async () => {
    const other = await createStation(stationBody({ code: 'TEST-002' }));
    await expect(
      createReservation(other.id, reservationBody('09:00', '11:00')),
    ).resolves.toMatchObject({ stationId: other.id });
  });

  it('accepte un créneau libéré par une annulation', async () => {
    await cancelReservation(existingId);
    await expect(
      createReservation(stationId, reservationBody('09:00', '11:00')),
    ).resolves.toMatchObject({ status: 'confirmed' });
  });

  it('refuse d’annuler deux fois la même réservation', async () => {
    await cancelReservation(existingId);
    await expect(cancelReservation(existingId)).rejects.toThrow(ConflictError);
  });

  it('annonce une période occupée, avec la réservation qui la bloque', async () => {
    await expect(getAvailability(stationId, { from: at('10:00'), to: at('12:00') })).resolves.toMatchObject({
      available: false,
      conflicts: [{ id: existingId }],
    });
  });

  it('annonce une période libre bord à bord', async () => {
    await expect(getAvailability(stationId, { from: at('11:00'), to: at('12:00') })).resolves.toEqual({
      available: true,
      conflicts: [],
    });
  });

  it('refuse une borne inconnue', async () => {
    await expect(
      createReservation('000000000000000000000000', reservationBody('13:00', '14:00')),
    ).rejects.toThrow(NotFoundError);
  });
});

describe('contrainte 1 : connecteur compatible', () => {
  it.each(['TYPE2', 'CCS', 'CHADEMO'] as const)('accepte un véhicule et une borne tous deux en %s', async (connector) => {
    const station = await createStation(stationBody({ connectorType: connector }));
    await expect(
      createReservation(station.id, reservationBody('09:00', '10:00', { vehicleConnectorType: connector })),
    ).resolves.toMatchObject({ vehicleConnectorType: connector });
  });

  it.each([
    { vehicle: 'TYPE2', borne: 'CCS' },
    { vehicle: 'CCS', borne: 'TYPE2' },
    { vehicle: 'CHADEMO', borne: 'CCS' },
  ] as const)('refuse un véhicule $vehicle sur une borne $borne', async ({ vehicle, borne }) => {
    const station = await createStation(stationBody({ connectorType: borne }));
    const attempt = createReservation(
      station.id,
      reservationBody('09:00', '10:00', { vehicleConnectorType: vehicle }),
    );
    await expect(attempt).rejects.toThrow(UnprocessableError);
    await expect(attempt).rejects.toThrow('Connecteur incompatible');
  });
});

describe('contrainte 2 : durée maximale de la borne', () => {
  let stationId: string;

  beforeEach(async () => {
    stationId = (await createStation(stationBody({ maxDurationMinutes: 60 }))).id;
  });

  it.each([
    { name: 'plus courte que le maximum', end: '09:30' },
    { name: 'égale au maximum', end: '10:00' },
  ])('accepte une durée $name', async ({ end }) => {
    await expect(createReservation(stationId, reservationBody('09:00', end))).resolves.toMatchObject({
      status: 'confirmed',
    });
  });

  it('refuse une durée supérieure au maximum d’une minute', async () => {
    const attempt = createReservation(stationId, reservationBody('09:00', '10:01'));
    await expect(attempt).rejects.toThrow(UnprocessableError);
    await expect(attempt).rejects.toThrow('Durée trop longue');
  });
});
