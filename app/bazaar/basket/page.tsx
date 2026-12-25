import type { Metadata } from 'next'
import { market } from '../../../src/stone/i18n/more/market'
import { spoken, titled, type Search } from '../../../src/stone/i18n/page'
import { BasketView } from '../../../src/stone/market/parts'
import { linesOf } from '../../../src/stone/market/words'
import { shelves } from '../data'
import { Back, Shell, Shut } from '../Shell'
import { bazaarAsks } from '../../../src/stone/sutradhar/pages'

type Props = { searchParams: Search }
export const dynamic = 'force-dynamic'
export async function generateMetadata({ searchParams }: Props): Promise<Metadata> { const { w } = await spoken(searchParams); return { title: titled(w, w.part(market)('basket.title')), robots: { index: false } } }
export default async function BasketPage({ searchParams }: Props) {
  const s = await spoken(searchParams), list = bazaarAsks(s.rows) ? await shelves() : null
  return <Shell s={s} lines={list ? linesOf(list) : []}>{list ? <><Back s={s} /><BasketView listings={list} /></> : <Shut s={s} />}</Shell>
}
