import type { Metadata } from 'next'
import { market } from '../../src/stone/i18n/more/market'
import { alternates, spoken, titled, type Search } from '../../src/stone/i18n/page'
import { BasketLink, Browse } from '../../src/stone/market/parts'
import { linesOf } from '../../src/stone/market/words'
import { shelves } from './data'
import { Shell, Shut } from './Shell'
import { bazaarAsks, bazaarOpen } from '../../src/stone/sutradhar/pages'

type Props = { searchParams: Search }
export const dynamic = 'force-dynamic'
export async function generateMetadata({ searchParams }: Props): Promise<Metadata> { const { w, rows } = await spoken(searchParams); return { title: titled(w, w.room('bazaar').name), description: w.part(market)('market.about'), alternates: alternates('/bazaar', rows) } }
export default async function BazaarPage({ searchParams }: Props) {
  const s = await spoken(searchParams), g = s.w.part(market), list = bazaarOpen(s.rows) ? await shelves() : null
  return <Shell s={s} lines={list ? linesOf(list) : []}>{list ? <><header><div><h1>{s.w.room('bazaar').name}</h1><p className="mk-lead">{g('market.lead')}{bazaarAsks(s.rows) && ` ${g('market.promise')}`}</p></div><BasketLink /></header><Browse listings={list} /></> : <Shut s={s} />}</Shell>
}
