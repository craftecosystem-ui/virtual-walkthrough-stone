import type { Metadata } from 'next'
import { market } from '../../../src/stone/i18n/more/market'
import { alternates, spoken, titled, type Search } from '../../../src/stone/i18n/page'
import { Commission } from '../../../src/stone/market/Commission'
import { BasketLink } from '../../../src/stone/market/parts'
import { Back, Shell } from '../Shell'

type Props = { searchParams: Search }
export async function generateMetadata({ searchParams }: Props): Promise<Metadata> { const { w } = await spoken(searchParams), g = w.part(market); return { title: titled(w, g('market.make')), description: g('wish.about'), alternates: alternates('/bazaar/commission') } }
export default async function CommissionPage({ searchParams }: Props) { const s = await spoken(searchParams); return <Shell s={s}><Back s={s}><BasketLink /></Back><Commission /></Shell> }
