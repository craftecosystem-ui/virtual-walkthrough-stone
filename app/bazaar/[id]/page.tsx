import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { market } from '../../../src/stone/i18n/more/market'
import { alternates, spoken, titled, type Search } from '../../../src/stone/i18n/page'
import { BasketLink, ItemView } from '../../../src/stone/market/parts'
import { STILLS } from '../../../src/stone/market/stills'
import { linesOf, listingIn } from '../../../src/stone/market/words'
import { shelves } from '../data'
import { Back, Shell, Shut } from '../Shell'
import { bazaarOpen } from '../../../src/stone/sutradhar/pages'

export const dynamic = 'force-dynamic'
type Props = { params: Promise<{ id: string }>; searchParams: Search }
export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { w, rows } = await spoken(searchParams), { id } = await params, found = (await shelves())?.find((x) => x.id === id); if (!found) return { title: titled(w, w.room('bazaar').name) }
  const l = listingIn(w, found), picture = l.photos[0]?.src ?? (l.model && STILLS[l.model.src]?.src), description = l.description.replace(/\s+/g, ' ').slice(0, 200) || undefined
  return { title: titled(w, w.part(market)('market.page', { title: l.title })), description, alternates: alternates(`/bazaar/${l.id}`, rows), openGraph: { title: l.title, description, ...(picture ? { images: [picture] } : {}) } }
}
export default async function ItemPage({ params, searchParams }: Props) {
  const s = await spoken(searchParams), { id } = await params, list = bazaarOpen(s.rows) ? await shelves() : null, l = list?.find((x) => x.id === id)
  if (list && !l) notFound()
  return <Shell s={s} lines={l ? linesOf([l]) : []}>{l ? <><Back s={s}><BasketLink /></Back><ItemView l={l} /></> : <Shut s={s} />}</Shell>
}
