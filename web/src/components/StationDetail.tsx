import { useState } from 'react'
import { useGetStationsId } from '../api/generated'
import { tomorrowAt } from '../format'
import { Availability } from './Availability'
import { ErrorMessage } from './ErrorMessage'
import { ReservationForm } from './ReservationForm'
import { ReservationList } from './ReservationList'

export function StationDetail({ stationId }: { stationId: string }) {
  const { data: station, isPending, isError, error } = useGetStationsId(stationId)
  // La période est partagée : la disponibilité l'affiche, le formulaire l'envoie.
  const [start, setStart] = useState(() => tomorrowAt(14))
  const [end, setEnd] = useState(() => tomorrowAt(15))

  if (isPending) return <p className="message">Chargement de la borne…</p>
  if (isError) return <ErrorMessage error={error} />

  return (
    <>
      <h1>{station.name}</h1>
      <p>
        {station.code}, {station.address}, {station.city}
        <br />
        Connecteur {station.connectorType}, {station.powerKw} kW, {station.maxDurationMinutes} minutes au
        maximum par réservation
      </p>
      {!station.inService && <p className="tag">Hors service</p>}

      <section>
        <h2>Réserver</h2>
        <div className="fields">
          <label>
            Début
            <input type="datetime-local" value={start} onChange={(event) => setStart(event.target.value)} />
          </label>
          <label>
            Fin
            <input type="datetime-local" value={end} onChange={(event) => setEnd(event.target.value)} />
          </label>
        </div>
        <Availability stationId={stationId} start={start} end={end} />
        <ReservationForm stationId={stationId} start={start} end={end} />
      </section>

      <section>
        <h2>Réservations de la borne</h2>
        <ReservationList stationId={stationId} />
      </section>
    </>
  )
}
