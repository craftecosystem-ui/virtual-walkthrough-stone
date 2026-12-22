import type { Metadata } from 'next'
import { Commission } from '../../../src/stone/market/Commission'
import { BasketLink } from '../../../src/stone/market/parts'
import { Shell } from '../Shell'

export const metadata: Metadata = { title: 'Have something made', description: 'Choose a kind of piece, a stone, a size next to a person, a finish and words to carve, and ask the workshop.', alternates: { canonical: '/bazaar/commission' } }
export default function CommissionPage() { return <Shell><nav className="mk-row" aria-label="Bazaar"><a className="mk-btn" href="/bazaar">All pieces</a><BasketLink /></nav><Commission /></Shell> }
