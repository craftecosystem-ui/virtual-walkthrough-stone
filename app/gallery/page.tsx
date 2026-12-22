import type { Metadata } from 'next'
import { StoneClient } from '../../src/stone/ui/StoneClient'

export const metadata: Metadata = { title: 'Enter' }

/** The museum itself. Everything in it is drawn in the browser; this page serves the door. */
export default function GalleryPage() {
  return <StoneClient />
}
