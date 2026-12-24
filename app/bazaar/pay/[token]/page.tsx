import type { Metadata } from 'next'
import { market } from '../../../../src/stone/i18n/more/market'
import { spoken, titled, type Search } from '../../../../src/stone/i18n/page'
import { orderFor } from '../../../../src/server/handlers/orders'
import { services } from '../../../../src/server/services'
import type { PublicOrder } from '../../../../src/stone/market/pay'
import { Shell } from '../../Shell'
import { PayView } from './PayView'

type Props = { params: Promise<{ token: string }>; searchParams: Search }
// the address is a secret: it must not be indexed, or handed on to the payment company as a referrer
export async function generateMetadata({ searchParams }: Props): Promise<Metadata> { const { w } = await spoken(searchParams); return { title: titled(w, w.part(market)('pay.page')), robots: { index: false, follow: false }, referrer: 'no-referrer' } }
export const dynamic = 'force-dynamic'
export default async function PayPage({ params, searchParams }: Props) {
  const s = await spoken(searchParams), g = s.w.part(market)
  let o: PublicOrder | null = null, down = false
  try { o = await orderFor((await services()).db, (await params).token) } catch (e) { down = true; console.error('[bazaar] an order could not be read:', (e as { code?: string }).code ?? 'unknown') }
  if (!o) return <Shell s={s}><h1>{down ? g('pay.down') : g('pay.missing')}</h1><p className="mk-lead" style={{ marginTop: 18 }}>{down ? g('pay.down.text') : g('pay.missing.text')}</p></Shell>
  return <Shell s={s} lines={o.lines.map((l) => l.title)}><PayView token={(await params).token} start={o} back={'back' in (await searchParams)} /></Shell>
}
