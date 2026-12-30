import { describe, expect, it } from 'vitest';
import { createReservationSchema } from '../src/schemas/reservation';

const valid = {
  driverName: 'Alice Martin',
  vehiclePlate: 'AA-123-AA',
  vehicleConnectorType: 'CCS',
  requestedEnergyKwh: 30,
  start: '2027-03-01T09:00:00Z',
  end: '2027-03-01T10:00:00Z',
};

describe('createReservationSchema', () => {
  it('accepte une réservation valide et convertit les dates en Date', () => {
    const body = createReservationSchema.parse(valid);
    expect(body.start).toEqual(new Date('2027-03-01T09:00:00Z'));
    expect(body.end).toEqual(new Date('2027-03-01T10:00:00Z'));
  });

  it.each([
    { name: 'une fin avant le début', change: { end: '2027-03-01T08:00:00Z' } },
    { name: 'une fin égale au début', change: { end: valid.start } },
    { name: 'une date sans fuseau', change: { start: '2027-03-01T09:00:00' } },
    { name: 'un connecteur inconnu', change: { vehicleConnectorType: 'USB-C' } },
    { name: 'une énergie négative', change: { requestedEnergyKwh: -5 } },
    { name: 'un nom de conducteur vide', change: { driverName: '  ' } },
    { name: 'un champ inconnu', change: { status: 'confirmed' } },
  ])('refuse $name', ({ change }) => {
    expect(createReservationSchema.safeParse({ ...valid, ...change }).success).toBe(false);
  });
});
