import type { QueryClient } from '@tanstack/react-query'
import { ClientOnly, HeadContent, Link, Scripts, createRootRouteWithContext } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import appCss from '../styles.css?url'

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'Bornes de recharge' },
    ],
    links: [{ rel: 'stylesheet', href: appCss }],
  }),
  shellComponent: RootDocument,
})

function RootDocument({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      <head>
        <HeadContent />
      </head>
      <body>
        <header>
          <strong>Bornes de recharge</strong>
          {/* La page HTML est la même pour toutes les URL : le lien actif se décide dans le navigateur. */}
          <ClientOnly>
            <nav>
              <Link to="/">Bornes</Link>
              <Link to="/reservations">Réservations</Link>
            </nav>
          </ClientOnly>
        </header>
        <main>{children}</main>
        <Scripts />
      </body>
    </html>
  )
}
