import { reservations, stations } from '../src/db/client';
import type { CreateReservation } from '../src/schemas/reservation';
import type { CreateStation } from '../src/schemas/station';

/** at('09:00') : une heure du jour de test. */
export const at = (time: string) => new Date(`2027-03-01T${time}:00Z`);

export const stationBody = (overrides: Partial<CreateStation> = {}): CreateStation => ({
  code: 'TEST-001',
  name: 'Borne de test',
  address: '1 rue du Test',
  city: 'Paris',
  connectorType: 'CCS',
  powerKw: 50,
  maxDurationMinutes: 720,
  inService: true,
  ...overrides,
});

export const reservationBody = (
  start: string,
  end: string,
  overrides: Partial<CreateReservation> = {},
): CreateReservation => ({
  driverName: 'Alice Martin',
  vehiclePlate: 'AA-123-AA',
  vehicleConnectorType: 'CCS',
  requestedEnergyKwh: 30,
  start: at(start),
  end: at(end),
  ...overrides,
});

export async function clearDb(): Promise<void> {
  await Promise.all([stations.deleteMany({}), reservations.deleteMany({})]);
}
