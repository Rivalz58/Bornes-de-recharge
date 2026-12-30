import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import { GetStationsConnectorType, useGetStations } from '../api/generated'
import { ErrorMessage } from './ErrorMessage'

export function StationList() {
  const [connectorType, setConnectorType] = useState<GetStationsConnectorType | ''>('')

  return (
    <>
      <label>
        Connecteur
        <select
          value={connectorType}
          onChange={(event) => setConnectorType(event.target.value as GetStationsConnectorType | '')}
        >
          <option value="">Tous</option>
          {Object.values(GetStationsConnectorType).map((type) => (
            <option key={type}>{type}</option>
          ))}
        </select>
      </label>
      <Stations connectorType={connectorType || undefined} />
    </>
  )
}

function Stations({ connectorType }: { connectorType?: GetStationsConnectorType }) {
  const { data, isPending, isError, error } = useGetStations({ connectorType })

  if (isPending) return <p className="message">Chargement des bornes…</p>
  if (isError) return <ErrorMessage error={error} />
  if (data.length === 0) return <p className="message">Aucune borne.</p>

  return (
    <ul className="cards">
      {data.map((station) => (
        <li key={station.id}>
          <Link to="/stations/$stationId" params={{ stationId: station.id }}>
            <strong>{station.name}</strong>
            <span>
              {station.code}, {station.city}
            </span>
            <span>
              {station.connectorType}, {station.powerKw} kW, {station.maxDurationMinutes} min au maximum
            </span>
            {!station.inService && <span className="tag">Hors service</span>}
          </Link>
        </li>
      ))}
    </ul>
  )
}
