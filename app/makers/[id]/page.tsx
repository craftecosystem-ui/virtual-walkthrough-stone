import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { hasRole } from '@/server/auth'
import { makerForPage, pageUser } from '@/server/pages'
import { pages } from '../../../src/stone/i18n/more/pages'
import { spoken, titled, type Search } from '../../../src/stone/i18n/page'
import { placedIn } from '../../../src/stone/sutradhar/focus'
import { rich } from '../../../src/stone/i18n/rich'
import '../../../src/museum/ui/standalone.css'

/**
 * /makers/<id> — accessible, server-rendered "Meet the maker" page (works without WebGL).
 * Shows only what the workshop supplied. Stand-in profiles (`placeholder`) are not public: visitors
 * get a 404, curators and above see a preview marked "Hidden from visitors".
 */
export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ id: string }>; searchParams: Search }

const safeUrl = (u: string) => (/^https?:\/\//i.test(u.trim()) ? u.trim() : '')
const safeImg = (u: string) => (/^(https?:\/\/|\/)[^\s]*$/i.test(u.trim()) ? u.trim() : '')

async function load(id: string) {
  try {
    const data = await makerForPage(decodeURIComponent(id))
    if (data?.maker.placeholder) {
      const u = await pageUser()
      if (!u || !hasRole(u.role, 'curator')) return null
    }
    return data
  } catch {
    return null
  }
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { w } = await spoken(searchParams)
  const data = await load((await params).id)
  if (!data) return { title: titled(w, w.part(pages)('maker.missing')) }
  const m = data.maker, own = w.ownOf(`makers/${m.id}`)
  return {
    title: titled(w, own?.spelled || m.name),
    description: (own?.story || m.bio).slice(0, 160) || undefined,
    ...(m.placeholder ? { robots: { index: false, follow: false } } : {}),
  }
}

export default async function MakerPage({ params, searchParams }: Props) {
  const { w: tongue, to, rows } = await spoken(searchParams), p = tongue.part(pages)
  const data = await load((await params).id)
  if (!data) notFound()
  const { maker: m, works } = data, own = tongue.ownOf(`makers/${m.id}`)
  const name = own?.spelled || m.name, story = own?.story || m.bio
  const portrait = safeImg(m.portrait)
  const links = [
    { label: p('maker.visit'), href: safeUrl(m.website), primary: true },
    { label: p('maker.commission'), href: safeUrl(m.commissionUrl), primary: false },
    { label: p('maker.buy'), href: safeUrl(m.shopUrl), primary: false },
  ].filter((l) => l.href)
  const facts: [string, string][] = [
    [p('maker.craft'), own?.work || m.craft],
    [p('maker.place'), own?.from || m.cluster],
    [p('maker.contact'), m.contact],
  ].filter((f): f is [string, string] => !!f[1])

  return (
    <main className="sp-root st-tongue" lang={p.lang} dir={tongue.dir}>
      <article className="sp-wrap" aria-labelledby="maker-name">
        <nav className="sp-nav" aria-label={p('maker.nav')}>
          <a href={to('/gallery')}>{tongue.t('photo.back')}</a>
        </nav>

        <div className="sp-head">
          {portrait ? (
            // Plain <img>: portraits come from the media library / S3 (any origin).
            <img className="sp-portrait" src={portrait} {...placedIn(rows, portrait)} alt={p('maker.portrait', { name })} width={144} height={144} />
          ) : (
            <div className="sp-portrait sp-portrait--empty" aria-hidden="true">?</div>
          )}
          <div>
            <div className="sp-kicker">{p('maker.meet')}</div>
            <h1 className="sp-title" id="maker-name">{name}</h1>
            {m.placeholder ? (
              <span className="sp-badge">Hidden from visitors</span>
            ) : m.verified ? (
              <span className="sp-badge sp-badge--ok">{p('maker.verified')}</span>
            ) : null}
          </div>
        </div>

        {facts.length > 0 && (
          <dl className="sp-facts">
            {facts.map(([k, v]) => (
              <div key={k} style={{ display: 'contents' }}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        )}

        {story && <p className="sp-bio">{story}</p>}

        {links.length > 0 && (
          <div className="sp-actions">
            {links.map((l) => (
              <a key={l.label} className={`sp-btn${l.primary ? ' sp-btn--primary' : ''}`} href={l.href} target="_blank" rel="noopener noreferrer">
                {l.label}
                <span className="visually-hidden"> {p('maker.tab')}</span> ↗
              </a>
            ))}
          </div>
        )}

        {works.length > 0 && (
          <section aria-labelledby="maker-works">
            <h2 id="maker-works" className="sp-kicker" style={{ marginTop: 32 }}>{p('maker.works')}</h2>
            <ul className="sp-list">
              {works.map((w) => (
                <li key={`${w.exhibition.slug}/${w.collection}/${w.id}`}>
                  {tongue.line(w.title)}{' '}
                  <span style={{ color: 'var(--muted)' }}>
                    · {rich(p(w.collection === 'artworks' ? 'maker.work' : 'maker.piece'), { name: <a className="sp-link" href={to(w.exhibition.isDefault ? '/gallery' : `/gallery/${encodeURIComponent(w.exhibition.slug)}`)}>{w.exhibition.title}</a> })}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <p className="sp-note">{p('maker.note')}</p>
      </article>
    </main>
  )
}
