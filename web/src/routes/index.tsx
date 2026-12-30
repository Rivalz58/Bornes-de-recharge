import { createFileRoute } from '@tanstack/react-router'
import { StationList } from '../components/StationList'

export const Route = createFileRoute('/')({ component: Home })

function Home() {
  return (
    <>
      <h1>Bornes</h1>
      <StationList />
    </>
  )
}
