import { createFileRoute } from '@tanstack/react-router'
import { StationDetail } from '../../components/StationDetail'

export const Route = createFileRoute('/stations/$stationId')({ component: StationPage })

function StationPage() {
  const { stationId } = Route.useParams()
  // key : en changeant de borne, le formulaire repart de zéro.
  return <StationDetail key={stationId} stationId={stationId} />
}
