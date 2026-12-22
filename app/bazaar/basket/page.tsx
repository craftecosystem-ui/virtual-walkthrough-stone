import type { Metadata } from 'next'
import { BasketView } from '../../../src/stone/market/parts'
import { shelves } from '../data'
import { Shell, Shut } from '../Shell'

export const metadata: Metadata = { title: 'Your basket', robots: { index: false } }
export const dynamic = 'force-dynamic'
export default async function BasketPage() {
  const list = await shelves()
  return <Shell>{list ? <><nav className="mk-row" aria-label="Bazaar"><a className="mk-btn" href="/bazaar">All pieces</a></nav><BasketView listings={list} /></> : <Shut />}</Shell>
}
