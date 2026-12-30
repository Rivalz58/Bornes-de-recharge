export type Issue = { path: (string | number)[]; message: string }

/** Un refus de l'API. fetch ne lève rien sur un 409 : c'est customFetch qui lève cette erreur. */
export class ApiError extends Error {
  readonly status: number
  readonly issues: Issue[]

  constructor(status: number, message: string, issues: Issue[] = []) {
    super(message)
    this.status = status
    this.issues = issues
  }
}

// Orval lit ce type : l'erreur de chaque hook généré est une ApiError.
export type ErrorType<_Body> = ApiError

/** Appelé par le client généré pour chaque requête. */
export async function customFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init)
  if (!response.ok) {
    // API arrêtée : le proxy répond 502, sans corps JSON.
    const body = await response.json().catch(() => null)
    throw new ApiError(
      response.status,
      body?.error?.message ?? "L'API ne répond pas.",
      body?.error?.issues,
    )
  }
  return response.json()
}
