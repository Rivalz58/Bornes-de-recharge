import type { ApiError } from '../api/customFetch'

const fieldNames: Record<string, string> = {
  driverName: 'Conducteur',
  vehiclePlate: 'Immatriculation',
  vehicleConnectorType: 'Connecteur du véhicule',
  requestedEnergyKwh: 'Énergie demandée',
  start: 'Début',
  end: 'Fin',
}

/** Le statut décide de l'affichage, le texte précis vient de l'API. */
export function ErrorMessage({ error }: { error: ApiError }) {
  switch (error.status) {
    case 400:
      return (
        <div className="message error" role="alert">
          <strong>Champs à corriger</strong>
          <ul>
            {error.issues.map(({ path, message }) => (
              <li key={path.join('.')}>
                {fieldNames[path[0]] ?? path.join('.')} : {message}
              </li>
            ))}
          </ul>
        </div>
      )
    case 404:
      return <Refusal title="Introuvable" error={error} />
    case 409:
      return <Refusal title="Conflit" error={error} />
    case 422:
      return <Refusal title="Incompatible avec cette borne" error={error} />
    default:
      return (
        <p className="message error" role="alert">
          Le service ne répond pas correctement. Réessayez dans un instant.
        </p>
      )
  }
}

function Refusal({ title, error }: { title: string; error: ApiError }) {
  return (
    <p className="message error" role="alert">
      <strong>{title}.</strong> {error.message}
    </p>
  )
}
