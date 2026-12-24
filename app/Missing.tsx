'use client'
import Link from 'next/link'
import { pages } from '../src/stone/i18n/more/pages'
import { useOwn } from './Own'

export function Missing() {
  const { w, to } = useOwn(), p = w.part(pages)
  return (
    <main className="lp st-tongue" lang={p.lang} dir={w.dir} style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', textAlign: 'center', padding: '2rem 1rem' }}>
      <div className="lp-wrap">
        <p className="lp-eyebrow">{p('missing.kicker')}</p>
        <h1 style={{ fontFamily: 'var(--lp-serif)', fontWeight: 400, fontSize: 'clamp(2rem, 6vw, 3.5rem)', margin: '0.5rem 0 1.5rem' }}>{p('missing.title')}</h1>
        <p style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}><Link className="lp-btn lp-btn--primary" href={to('/gallery')}>{p('missing.enter')}</Link><Link className="lp-btn" href={to('/')}>{p('missing.home')}</Link></p>
      </div>
    </main>
  )
}
