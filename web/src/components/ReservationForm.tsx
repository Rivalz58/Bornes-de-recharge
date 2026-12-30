import { useQueryClient } from '@tanstack/react-query'
import type { FormEvent } from 'react'
import {
  CreateReservationVehicleConnectorType,
  getGetReservationsQueryKey,
  getGetStationsIdAvailabilityQueryKey,
  usePostStationsIdReservations,
} from '../api/generated'
import { toIso } from '../format'
import { ErrorMessage } from './ErrorMessage'

type Props = { stationId: string; start: string; end: string }

export function ReservationForm({ stationId, start, end }: Props) {
  const queryClient = useQueryClient()
  const mutation = usePostStationsIdReservations({
    mutation: {
      // Réussite ou refus, les données ont pu changer : les listes concernées se rechargent.
      onSettled: () =>
        Promise.all([
          queryClient.invalidateQueries({ queryKey: getGetReservationsQueryKey() }),
          queryClient.invalidateQueries({ queryKey: getGetStationsIdAvailabilityQueryKey(stationId) }),
        ]),
    },
  })

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    // Aucune règle ici : c'est l'API qui accepte ou refuse.
    mutation.mutate({
      id: stationId,
      data: {
        driverName: String(form.get('driverName')),
        vehiclePlate: String(form.get('vehiclePlate')),
        vehicleConnectorType: form.get('vehicleConnectorType') as CreateReservationVehicleConnectorType,
        requestedEnergyKwh: Number(form.get('requestedEnergyKwh')),
        start: toIso(start),
        end: toIso(end),
      },
    })
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="fields">
        <label>
          Conducteur
          <input name="driverName" />
        </label>
        <label>
          Immatriculation
          <input name="vehiclePlate" />
        </label>
        <label>
          Connecteur du véhicule
          <select name="vehicleConnectorType">
            {Object.values(CreateReservationVehicleConnectorType).map((type) => (
              <option key={type}>{type}</option>
            ))}
          </select>
        </label>
        <label>
          Énergie demandée (kWh)
          <input name="requestedEnergyKwh" type="number" step="any" defaultValue={30} />
        </label>
      </div>
      <button disabled={mutation.isPending || !start || !end}>
        {mutation.isPending ? 'Réservation…' : 'Réserver'}
      </button>
      {mutation.isSuccess && <p className="message success">Réservation enregistrée.</p>}
      {mutation.isError && <ErrorMessage error={mutation.error} />}
    </form>
  )
}
