import { defineConfig } from 'orval'

// L'API doit tourner : le client est généré depuis son contrat OpenAPI.
export default defineConfig({
  bornes: {
    input: 'http://localhost:3000/openapi.json',
    output: {
      target: 'src/api/generated.ts',
      client: 'react-query',
      httpClient: 'fetch',
      baseUrl: '/api',
      override: {
        mutator: { path: 'src/api/customFetch.ts', name: 'customFetch' },
        fetch: { includeHttpResponseReturnType: false },
      },
    },
  },
})
