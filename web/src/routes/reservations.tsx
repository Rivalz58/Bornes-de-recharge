import { createFileRoute } from '@tanstack/react-router'
import { ReservationList } from '../components/ReservationList'

export const Route = createFileRoute('/reservations')({ component: Reservations })

function Reservations() {
  return (
    <>
      <h1>Toutes les réservations</h1>
      <ReservationList />
    </>
  )
}
