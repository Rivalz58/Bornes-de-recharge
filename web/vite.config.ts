import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import viteReact from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  // Pas de rendu côté serveur : le front est un ensemble de fichiers statiques.
  plugins: [tanstackStart({ spa: { enabled: true } }), viteReact()],
  server: {
    proxy: {
      // /api/stations part vers l'API en /stations. En production, nginx joue ce rôle.
      '/api': {
        target: 'http://localhost:3000',
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
})
