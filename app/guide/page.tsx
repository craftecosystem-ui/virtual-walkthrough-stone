import type { Metadata } from 'next'
import { isLang, LANGS, load } from '../../src/stone/i18n/core'
import '../../src/stone/i18n/fonts.css'
import { licenceUrl, onView, scaleNote, sourceLink } from '../../src/stone/ui/content'
import { STATIONS, ZONES } from '../../src/stone/world/plan'
import { placesOf } from '../../src/stone/world/twins'
import { publishedContent } from '../content'
import { Foot, Head } from '../Frame'
import { PrintButton } from './PrintButton'

export const metadata: Metadata = { title: 'The museum as a page', description: 'Every room and every work in the carved mountain, to read, search or print. No 3D needed.', alternates: { languages: { en: '/guide', hi: '/guide?lang=hi', bn: '/guide?lang=bn' } } }
export const dynamic = 'force-dynamic'

export default async function GuidePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { lang: q } = await searchParams, lang = isLang(q) ? q : 'en', w = await load(lang), { t } = w, to = lang === 'en' ? '' : `?lang=${lang}`
  const { pieces: all, texts } = await publishedContent(), pieces = onView(all)
  return (
    <div className="pg">
      <Head />
      <main id="main" className="pg-doc st-tongue" lang={lang}>
        <header><h1>{t('guide.title')}</h1><p className="pg-lead">{(lang === 'en' && texts?.intro) || t('guide.lead')} {t('guide.count', { works: pieces.length, rooms: ZONES.filter((z) => z.id !== 'rim').length })}</p>
          <p className="pg-row pg-noprint"><PrintButton label={t('guide.print')} />{LANGS.filter((l) => l.id !== lang).map((l) => <a key={l.id} href={l.id === 'en' ? '/guide' : `/guide?lang=${l.id}`} lang={l.id} hrefLang={l.id} className="st-native">{l.native}</a>)}</p>
          {lang !== 'en' && <p className="pg-small">{t('guide.labels')}</p>}
          <nav aria-label={t('guide.rooms')} className="pg-noprint"><ul className="pg-jump">{ZONES.map((z) => <li key={z.id}><a href={`#${z.id}`}>{w.room(z.id).name}</a></li>)}</ul></nav></header>
        {ZONES.map((z) => {
          const list = pieces.filter((p) => placesOf(p, pieces)[0]?.zone === z.id), todo = STATIONS.filter((s) => s.zone === z.id), room = w.room(z.id)
          return (
            <section key={z.id} id={z.id} aria-labelledby={`h-${z.id}`} className="pg-room">
              <h2 id={`h-${z.id}`}>{room.name}</h2><p className="pg-lead">{room.about}</p><p className="pg-noprint"><a href={`/gallery${to}#zone=${z.id}`}>{t('guide.stand')}</a></p>
              {todo.length > 0 && <><h3>{t('guide.todo')}</h3><ul>{todo.map((s) => { const k = w.station(s.id); return <li key={s.id}><b>{k.name}</b>: {k.line} <a className="pg-noprint" href={`/gallery${to}#do=${s.id}`} aria-label={`${t('guide.go')}: ${k.name}`}>{t('guide.go')}</a></li> })}</ul></>}
              {list.length > 0 && <ul className="pg-items">{list.map((q) => {
                const p = w.work(q)
                const src = sourceLink(p), lic = licenceUrl(p.license), facts = [p.place, p.date, p.material].filter(Boolean).join('. ')
                return (
                  <li key={p.id} id={p.id}><h3 lang={w.reads(q.title)}>{p.title}</h3>{facts && <p className="pg-facts">{facts}</p>}{p.text && <p lang={w.reads(q.text)}>{p.text}</p>}
                    <p className="pg-small">{scaleNote(p, w)} {!p.confirmed && t('guide.unconfirmed')}</p>
                    <p className="pg-small"><span lang="en">{p.credit}</span>{lic && <>, <a href={lic}>{p.license}</a></>}{src && <>, <a href={src}>{t('guide.scan')}</a></>}. <a className="pg-noprint" href={`/gallery${to}#object=${encodeURIComponent(p.id)}`} aria-label={t('guide.seeName', { title: p.title })}>{t('guide.see')}</a></p></li>
                )
              })}</ul>}
            </section>
          )
        })}
        <section aria-labelledby="h-how"><h2 id="h-how">{t('guide.how')}</h2><p>{t('guide.how.text')}</p></section>
      </main>
      <Foot />
    </div>
  )
}
