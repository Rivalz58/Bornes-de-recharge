import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { closeDb, connectDb } from '../src/db/client';
import { createReservation } from '../src/services/reservations';
import { createStation } from '../src/services/stations';
import { clearDb, reservationBody, stationBody } from './helpers';

let server: Server;
let baseUrl: string;
let stationId: string;

beforeAll(async () => {
  await connectDb();
  // Port 0 : le système choisit un port libre.
  server = createApp().listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://localhost:${(server.address() as AddressInfo).port}`;
});

afterAll(async () => {
  await new Promise((resolve) => server.close(resolve));
  await closeDb();
});

// Une borne CCS de 240 minutes au maximum, réservée de 9 h à 11 h.
beforeEach(async () => {
  await clearDb();
  stationId = (await createStation(stationBody({ maxDurationMinutes: 240 }))).id;
  await createReservation(stationId, reservationBody('09:00', '11:00'));
});

const post = (id: string, body: unknown) =>
  fetch(`${baseUrl}/stations/${id}/reservations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

describe('POST /stations/:id/reservations', () => {
  it('répond 201 à une réservation valide', async () => {
    const response = await post(stationId, reservationBody('13:00', '14:00'));
    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({ stationId, status: 'confirmed' });
  });

  it('répond 400 avec le détail des champs', async () => {
    const response = await post(stationId, reservationBody('14:00', '13:00'));
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      error: { code: 'VALIDATION_ERROR', issues: [{ path: ['end'] }] },
    });
  });

  it.each([
    { name: '404 à une borne inconnue', status: 404, code: 'NOT_FOUND', id: '000000000000000000000000', body: reservationBody('13:00', '14:00') },
    { name: '409 à un chevauchement', status: 409, code: 'CONFLICT', body: reservationBody('10:00', '12:00') },
    { name: '422 à un connecteur incompatible', status: 422, code: 'UNPROCESSABLE', body: reservationBody('13:00', '14:00', { vehicleConnectorType: 'TYPE2' }) },
    { name: '422 à une durée trop longue', status: 422, code: 'UNPROCESSABLE', body: reservationBody('12:00', '16:01') },
  ])('répond $name', async ({ status, code, id, body }) => {
    const response = await post(id ?? stationId, body);
    expect(response.status).toBe(status);
    expect(await response.json()).toEqual({ error: { code, message: expect.any(String) } });
  });
});
