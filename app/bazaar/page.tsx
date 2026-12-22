import type { Metadata } from 'next'
import { BasketLink, Browse } from '../../src/stone/market/parts'
import { PROMISE } from '../../src/stone/market/types'
import { shelves } from './data'
import { Shell, Shut } from './Shell'

export const metadata: Metadata = { title: 'The Bazaar', description: 'Carved stone from the workshop. Turn a piece in 3D, gather what you like, or have something made, and send one enquiry.', alternates: { canonical: '/bazaar' } }
export const dynamic = 'force-dynamic'
export default async function BazaarPage() {
  const list = await shelves()
  return <Shell>{list ? <><header><div><h1>The Bazaar</h1><p className="mk-lead">Carved stone from the workshop. {PROMISE}</p></div><BasketLink /></header><Browse listings={list} /></> : <Shut />}</Shell>
}
