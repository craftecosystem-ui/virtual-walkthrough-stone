import type { Metadata } from 'next'
import { doorValues } from '../../src/server/sutradhar'
import { SITE } from '../../src/site'
import { StoneClient } from '../../src/stone/ui/StoneClient'

export const metadata: Metadata = { title: 'Enter' }

/** Made anew once a minute at most, for what the curators have set. */
export const revalidate = 60

/** The museum itself. Everything in it is drawn in the browser; this page serves the door. */
export default async function GalleryPage() {
  return <StoneClient id={SITE.defaultExhibitionId} values={await doorValues()} />
}
