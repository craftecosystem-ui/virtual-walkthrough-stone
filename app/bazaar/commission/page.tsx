import type { Metadata } from 'next'
import { market } from '../../../src/stone/i18n/more/market'
import { alternates, spoken, titled, type Search } from '../../../src/stone/i18n/page'
import { Commission } from '../../../src/stone/market/Commission'
import { BasketLink } from '../../../src/stone/market/parts'
import { Back, Shell, Shut } from '../Shell'
import { bazaarAsks } from '../../../src/stone/sutradhar/pages'

type Props = { searchParams: Search }
export async function generateMetadata({ searchParams }: Props): Promise<Metadata> { const { w, rows } = await spoken(searchParams), g = w.part(market); return { title: titled(w, g('market.make')), description: g('wish.about'), alternates: alternates('/bazaar/commission', rows) } }
export default async function CommissionPage({ searchParams }: Props) { const s = await spoken(searchParams); return <Shell s={s}>{bazaarAsks(s.rows) ? <><Back s={s}><BasketLink /></Back><Commission /></> : <Shut s={s} />}</Shell> }
