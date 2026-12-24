import type { ReactNode } from 'react'
import { market } from '../../src/stone/i18n/more/market'
import { forBazaar, type Spoken } from '../../src/stone/i18n/page'
import { Speak } from '../../src/stone/i18n/Speak'
import { Foot, Head } from '../Frame'
import '../../src/stone/market/market.css'

/** `lines`: the words of the listings on the page, so that those of them that have been translated travel along. */
export function Shell({ s, lines, children }: { s: Spoken; lines?: readonly string[]; children: ReactNode }) {
  return <div className="pg st-tongue" lang={s.w.part(market).lang} dir={s.w.dir}><Head s={s} /><main id="main" className="mk mk--light mk-page"><Speak {...forBazaar(s, lines)}>{children}</Speak></main><Foot s={s} /></div>
}
export function Shut({ s: { w, to } }: { s: Spoken }) { const g = w.part(market); return <><h1>{g('market.shut')}</h1><p className="mk-lead" style={{ marginTop: 18 }}>{g('market.shut.text')} <a href={to('/guide')}>{g('market.shut.read')}</a></p></> }
export function Back({ s: { w, to }, children }: { s: Spoken; children?: ReactNode }) { return <nav className="mk-row" aria-label={w.t('map.short.bazaar')}><a className="mk-btn" href={to('/bazaar')}>{w.part(market)('market.all')}</a>{children}</nav> }
