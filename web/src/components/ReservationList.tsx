import { useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import { useDeleteReservationsId, useGetReservations, useGetStations } from '../api/generated'
import { formatDate } from '../format'
import { ErrorMessage } from './ErrorMessage'

const PAGE_SIZE = 8

/** Avec stationId, les réservations d'une borne. Sans, celles de toutes les bornes. */
export function ReservationList({ stationId }: { stationId?: string }) {
  const [offset, setOffset] = useState(0)
  const { data, isPending, isError, error } = useGetReservations({ stationId, limit: PAGE_SIZE, offset })
  const stations = useGetStations()

  const queryClient = useQueryClient()
  const cancellation = useDeleteReservationsId({
    mutation: {
      // Une annulation change les listes et libère un créneau : tout se recharge, sans recharger la page.
      onSettled: () => queryClient.invalidateQueries(),
    },
  })

  if (isPending) return <p className="message">Chargement des réservations…</p>
  if (isError) return <ErrorMessage error={error} />
  if (data.total === 0) return <p className="message">Aucune réservation.</p>

  const stationName = (id: string) => stations.data?.find((station) => station.id === id)?.name ?? 'Voir la borne'

  return (
    <>
      {cancellation.isError && <ErrorMessage error={cancellation.error} />}
      <table>
        <thead>
          <tr>
            {!stationId && <th>Borne</th>}
            <th>Conducteur</th>
            <th>Début</th>
            <th>Fin</th>
            <th>État</th>
          </tr>
        </thead>
        <tbody>
          {data.items.map((reservation) => (
            <tr key={reservation.id}>
              {!stationId && (
                <td>
                  <Link to="/stations/$stationId" params={{ stationId: reservation.stationId }}>
                    {stationName(reservation.stationId)}
                  </Link>
                </td>
              )}
              <td>{reservation.driverName}</td>
              <td>{formatDate(reservation.start)}</td>
              <td>{formatDate(reservation.end)}</td>
              <td>
                {reservation.status === 'cancelled' ? (
                  'Annulée'
                ) : (
                  <button
                    className="secondary"
                    disabled={cancellation.isPending}
                    onClick={() => cancellation.mutate({ id: reservation.id })}
                  >
                    Annuler
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {data.total > PAGE_SIZE && (
        <p className="pagination">
          <button className="secondary" disabled={offset === 0} onClick={() => setOffset(offset - PAGE_SIZE)}>
            Précédentes
          </button>
          {offset + 1} à {offset + data.items.length} sur {data.total}
          <button
            className="secondary"
            disabled={offset + PAGE_SIZE >= data.total}
            onClick={() => setOffset(offset + PAGE_SIZE)}
          >
            Suivantes
          </button>
        </p>
      )}
    </>
  )
}
