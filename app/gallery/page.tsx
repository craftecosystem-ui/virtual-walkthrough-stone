import type { Metadata } from 'next'
import { doorValues } from '../../src/server/sutradhar'
import { SITE } from '../../src/site'
import { house } from '../../src/stone/i18n/more/house'
import { EarlyLetters } from '../../src/stone/ui/EarlyLetters'
import { StoneClient } from '../../src/stone/ui/StoneClient'
import { found } from '../found'

export const generateMetadata = (): Promise<Metadata> => found({ title: house['site.title'], description: house['site.about'], siteName: house['site.name'], page: 'Enter' })

/** Made anew once a minute at most, for what the curators have set. */
export const revalidate = 60

/** The museum itself. Everything in it is drawn in the browser; this page serves the door. */
export default async function GalleryPage() {
  return <><StoneClient id={SITE.defaultExhibitionId} values={await doorValues()} /><EarlyLetters /></>
}
