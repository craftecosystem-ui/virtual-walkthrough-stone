import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import '@fontsource/marcellus/latin-400.css'
import '@fontsource/marcellus/latin-ext-400.css'
// The type of all three museums: Cormorant Garamond for headings, Inter to read. Marcellus is kept for the name of the room one stands in.
import '@fontsource/cormorant-garamond/300.css'
import '@fontsource/cormorant-garamond/400.css'
import '@fontsource/cormorant-garamond/500.css'
import '@fontsource/cormorant-garamond/600.css'
import '@fontsource/cormorant-garamond/400-italic.css'
import '@fontsource/inter/400.css'
import '@fontsource/inter/500.css'
import '@fontsource/inter/600.css'
import '../src/styles.css'
import '../src/stone/ui/a11y.css'
import './stone.css'
import { ServiceWorkerRegistration } from '../src/museum/pwa/ServiceWorkerRegistration'
import { house } from '../src/stone/i18n/more/house'
import { found } from './found'

/** In English; the pages that know their visitor's language say it themselves (generateMetadata). */
const NAME = house['site.name'], TITLE = house['site.title'], DESCRIPTION = house['site.about']
/** Asked of Sutradhar once a minute at most, and only where it is switched on. */
export const generateMetadata = async (): Promise<Metadata> => ({
  ...(await found({ title: TITLE, description: DESCRIPTION, siteName: NAME, page: { default: TITLE, template: `%s · ${NAME}` } })),
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'),
  icons: { icon: '/favicon.svg', apple: '/brand/icon-512.png' },
  manifest: '/manifest.webmanifest',
})
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#15120f' }

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        <ServiceWorkerRegistration />
      </body>
    </html>
  )
}
