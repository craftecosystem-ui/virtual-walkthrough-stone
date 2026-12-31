import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { exhibitionForPage } from '@/server/pages'
import { doorValues } from '@/server/sutradhar'
import { pages } from '../../../src/stone/i18n/more/pages'
import { spoken, titled, type Search } from '../../../src/stone/i18n/page'
import { EarlyLetters } from '../../../src/stone/ui/EarlyLetters'
import { StoneClient } from '../../../src/stone/ui/StoneClient'

/** /gallery/<slug>: the same mountain with another exhibition's works. A draft opens for curators only. */
export const dynamic = 'force-dynamic'
type Props = { params: Promise<{ slug: string }>; searchParams: Search }

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { w } = await spoken(searchParams)
  const ex = await exhibitionForPage((await params).slug)
  if (!ex || !ex.visible) return { title: titled(w, w.part(pages)('expo.page')), robots: { index: false } }
  return { title: titled(w, ex.title), description: ex.subtitle || undefined, ...(ex.status !== 'published' ? { robots: { index: false, follow: false } } : {}) }
}
export default async function ExhibitionPage({ params, searchParams }: Props) {
  const ex = await exhibitionForPage((await params).slug)
  if (!ex) notFound()
  if (!ex.visible) {
    const { w, to } = await spoken(searchParams), p = w.part(pages)
    return <main className="pg pg-notice st-tongue" lang={p.lang} dir={w.dir}><h1>{p('expo.closed')}</h1><p>{p('expo.closed.text')}</p><p className="pg-row"><a className="pg-go" href={to('/gallery')}>{p('missing.enter')}</a></p></main>
  }
  return <><StoneClient exhibition={ex.slug} id={ex.id} values={await doorValues()} /><EarlyLetters /></>
}
