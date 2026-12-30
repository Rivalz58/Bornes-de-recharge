import { useGetStationsIdAvailability } from '../api/generated'
import { formatDate, toIso } from '../format'
import { ErrorMessage } from './ErrorMessage'

type Props = { stationId: string; start: string; end: string }

export function Availability({ stationId, start, end }: Props) {
  // Période incomplète ou à l'envers : rien à demander à l'API.
  if (!start || !end || start >= end) {
    return <p className="message">Choisissez une fin après le début pour voir la disponibilité.</p>
  }
  return <PeriodAvailability stationId={stationId} from={toIso(start)} to={toIso(end)} />
}

function PeriodAvailability({ stationId, from, to }: { stationId: string; from: string; to: string }) {
  const { data, isPending, isError, error } = useGetStationsIdAvailability(stationId, { from, to })

  if (isPending) return <p className="message">Vérification de la disponibilité…</p>
  if (isError) return <ErrorMessage error={error} />
  if (data.available) return <p className="message success">La borne est libre sur cette période.</p>

  return (
    <div className="message warning">
      La borne est occupée sur cette période :
      <ul>
        {data.conflicts.map((reservation) => (
          <li key={reservation.id}>
            du {formatDate(reservation.start)} au {formatDate(reservation.end)}
          </li>
        ))}
      </ul>
    </div>
  )
}
