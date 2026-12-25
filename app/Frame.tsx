import { house } from '../src/stone/i18n/more/house'
import { pages } from '../src/stone/i18n/more/pages'
import type { Spoken } from '../src/stone/i18n/page'
import { bazaarOpen } from '../src/stone/sutradhar/pages'

/** The head and foot shared by the pages that are read rather than walked. */
export function Head({ s: { w, to, rows } }: { s: Spoken }) {
  const p = w.part(pages), shop = bazaarOpen(rows)
  return (
    <>
      <a className="pg-skip" href="#main">{p('page.skip')}</a>
      <header className="pg-head"><a className="pg-name" href={to('/')}>{w.part(house)('site.name')}</a><nav aria-label={p('page.site')}><a href={to('/guide')}>{p('page.works')}</a>{shop && <a href={to('/bazaar')}>{w.t('map.short.bazaar')}</a>}<a href={to('/credits')}>{p('page.credits')}</a><a className="pg-enter" href={to('/gallery')}>{w.t('door.enter')}</a></nav></header>
    </>
  )
}
export function Foot({ s: { w, to, rows } }: { s: Spoken }) {
  const p = w.part(pages), shop = bazaarOpen(rows)
  return <footer className="pg-foot"><p>{w.part(house)('site.name')}</p><nav aria-label={p('page.footer')}><a href={to('/gallery')}>{w.t('door.enter')}</a><a href={to('/guide')}>{p('page.read')}</a>{shop && <a href={to('/bazaar')}>{w.room('bazaar').name}</a>}<a href={to('/credits')}>{w.t('more.credits')}</a><a href={to('/privacy')}>{p('page.privacy')}</a><a href="/admin">{p('page.curators')}</a></nav></footer>
}
