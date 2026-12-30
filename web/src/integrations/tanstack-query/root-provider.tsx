import { QueryClient } from '@tanstack/react-query'
import { ApiError } from '../../api/customFetch'

// Un refus de l'API (4xx) ne changera pas en réessayant. Une panne, peut-être : on réessaie une fois.
const retry = (failureCount: number, error: Error) => {
  const isRefusal = error instanceof ApiError && error.status < 500
  return !isRefusal && failureCount < 1
}

export function getContext() {
  return { queryClient: new QueryClient({ defaultOptions: { queries: { retry } } }) }
}
