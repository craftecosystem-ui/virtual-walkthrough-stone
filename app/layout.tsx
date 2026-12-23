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
import { SITE } from '../src/site'

const DESCRIPTION = 'Walk through a palace carved out of one mountain. Climb it, swim in it, and turn sculpture in stone from the workshop and from museums across the world. In your browser, nothing to install.'

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'),
  title: { default: SITE.name, template: `%s · ${SITE.shortName}` },
  description: DESCRIPTION,
  icons: { icon: '/favicon.svg', apple: '/brand/icon-512.png' },
  manifest: '/manifest.webmanifest',
  openGraph: { type: 'website', siteName: SITE.shortName, title: SITE.name, description: DESCRIPTION },
  twitter: { card: 'summary_large_image', title: SITE.name, description: DESCRIPTION },
}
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
