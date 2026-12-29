import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { Fragment, type ReactNode } from 'react'
import { onView } from '../src/stone/ui/content'
import { placesOf } from '../src/stone/world/twins'
import { PIECES } from '../src/stone/world/collection'
import { PIECES_3 } from '../src/stone/world/collection-3'
import { FRAMES } from '../src/stone/world/frames'
import type { ZoneId } from '../src/stone/world/plan'
import { fill, langsOffered, type Vars } from '../src/stone/i18n/core'
import { frontWords, homeFor, marksFor, NUMBERED, roomsFor, type Section } from '../src/stone/sutradhar/pages'
import { placedIn } from '../src/stone/sutradhar/focus'
import { SITE } from '../src/site'
import { languageOf } from '../src/stone/i18n/languages'
import { house } from '../src/stone/i18n/more/house'
import { alternates, spoken, type Search } from '../src/stone/i18n/page'
import '../src/stone/i18n/fonts.css'
import { publishedContent } from './content'
import captured from './landing/captured.json'
import { FEATURE_GROUPS, ROOM_GROUPS, UNTIL } from './landing/cards'
import { HeroMedia } from './landing/HeroMedia'
import { LandingNav } from './landing/LandingNav'
import { Letters } from './landing/Letters'
import { Shot } from './landing/Shot'
import { pageWords, relaid, type FeatureId } from './landing/words'
import { found } from './found'
import './landing/landing.css'

export async function generateMetadata({ searchParams }: { searchParams: Search }): Promise<Metadata> {
  const { w, lang, rows } = await spoken(searchParams), h = w.part(house)
  return { ...(await found({ title: h('site.title'), description: h('site.about'), siteName: h('site.name') }, lang)), alternates: alternates('/', rows) }
}

/** Every picture here is a frame of the museum itself, taken by docs/tools/capture-landing.mjs, which also writes captured.json. */
const HAVE = new Set<string>(captured.files), shot = (n: string) => (HAVE.has(`${n}.webp`) ? `/brand/landing/${n}.webp` : null), img = (n: string) => shot(n) ?? (UNTIL[n] ? shot(UNTIL[n]) : null)
/** The newest works: all that came after the third gathering. */
const NEW = new Set(PIECES.slice(PIECES.findIndex((p) => p.id === PIECES_3[PIECES_3.length - 1].id) + 1).map((p) => p.id))
/** Small numbers in English are written out, in a title. */
const COUNT = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty', 'twenty-one'], spelt = (n: number) => COUNT[n] ?? String(n), capital = (s: string) => s[0].toUpperCase() + s.slice(1)
const Arrow = ({ c }: { c?: string }) => <svg className={c} viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h11M11 5.5 15.5 10 11 14.5" /></svg>
function Head({ num, eyebrow, title, lede, id }: { num: string; eyebrow: string; title: string; lede: string; id: string }) {
  return <header className="lp-head" data-reveal><p className="lp-eyebrow"><span>{num}</span>{eyebrow}</p><div className="lp-head__row"><h2 id={id} className="lp-h2">{title}</h2><p className="lp-lede">{lede}</p></div></header>
}

export default async function Landing({ searchParams }: { searchParams: Search }) {
  const sp = await searchParams // the diagnostics open "/" with the museum's own switches
  if ('autostart' in sp) redirect(`/gallery?${new URLSearchParams(Object.entries(sp).flatMap(([k, v]) => (Array.isArray(v) ? v : [v ?? '']).map((x) => [k, x]))).toString()}`)
  const { w: tongue, lang, to, rows } = await spoken(searchParams), asMade = await pageWords(lang), w = relaid(asMade, frontWords(rows, lang)), LANGS = langsOffered(rows, SITE.defaultExhibitionId), ZONES = roomsFor(rows), home = homeFor(rows, lang, ROOM_GROUPS, FEATURE_GROUPS), marks = marksFor(rows, lang), h = tongue.part(house), say = (s: string, v?: Vars) => fill(s, v, lang), num = (n: number, two = false) => tongue.num(n, two ? { minimumIntegerDigits: 2 } : undefined)
  /** A picture of a room or a thing to do: the curators' own, or the museum's. */
  const see = (id: ZoneId | FeatureId, name: string) => home.own(id) || img(name), at = (src: string | null) => placedIn(rows, src)
  const { pieces, texts } = await publishedContent(), works = onView(pieces), n = (z: ZoneId) => works.filter((p) => placesOf(p, works).some((s) => s.zone === z)).length
  const ours = lang === 'en' ? texts : undefined, title = w.title ?? (ours?.title || h('site.name')), fresh = works.filter((p) => NEW.has(p.id)).length, value: Partial<Record<string, string>> = lang === 'en' ? { new: capital(spelt(fresh)), views: capital(spelt(FRAMES.length)) } : { new: num(fresh), views: num(FRAMES.length) }, film = home.film && HAVE.has('hero.webm') ? '/brand/landing/hero' : null, closing = img('stepwell'), first = home.sections.find((k) => NUMBERED.includes(k))
  /** The parts of the page under the picture, by name: the curators can leave some out or put them in another order. */
  const PART: Record<Section, ReactNode> = {
    about: (
      <section className="lp-section lp-intro" aria-labelledby="about">
        <div className="lp-wrap lp-intro__grid">
          <div data-reveal><p className="lp-eyebrow"><span>{num(home.number('about'), true)}</span>{w.about.eyebrow}</p><h2 id="about" className="lp-h2 lp-intro__title">{w.about.title}</h2></div>
          <div className="lp-intro__body" data-reveal>
            <p className="lp-intro__lead">{ours?.intro || w.about.lead}</p>
            <p>{w.about.body}</p>
            <ul className="lp-intro__facts"><li><strong>{num(ZONES.length)}</strong><span>{w.about.places}</span></li><li><strong>{num(works.length)}</strong><span>{w.about.view}</span></li><li><strong>{num(0)}</strong><span>{w.about.none}</span></li></ul>
          </div>
        </div>
      </section>
    ),
    spaces: (
      <section className="lp-section lp-spaces" aria-labelledby="spaces">
        <div className="lp-wrap">
          <Head id="spaces" num={num(home.number('spaces'), true)} eyebrow={w.spaces.eyebrow} title={lang === 'en' ? w.spaces.title.replace('{n}', spelt(ZONES.length)) : say(w.spaces.title, { n: ZONES.length })} lede={w.spaces.lede} />
          {home.rooms.map(({ key, of: group }, g) => (
            <div key={g} className="lp-group">
              {key !== null && <h3 id={`rooms-${g}`} className="lp-group__name" data-reveal>{w.spaces.groups[key]}</h3>}
              <ul className="lp-spaces__grid lp-rail" aria-labelledby={key === null ? 'spaces' : `rooms-${g}`}>
                {group.map((name) => { const wide = name[0] === '*', id = name.replace('*', '') as ZoneId, c = n(id), i = home.rooms.slice(0, g).flatMap((x) => x.of).length + group.indexOf(name); return (
                  <li key={id} className={wide ? 'is-wide' : undefined} data-reveal>
                    <a className="lp-space" href={to(`/gallery#zone=${id}`)}>
                      <Shot src={see(id, id)} {...at(see(id, id))} alt="" label={tongue.room(id).name} className="lp-space__img" />
                      <span className="lp-space__meta"><span className="lp-space__num">{num(i + 1, true)}</span><span className="lp-space__name">{tongue.room(id).name}</span></span>
                      <span className="lp-space__line">{w.rooms[id]}{c > 1 ? ` ${say(w.spaces.works, { n: c })}` : ''}</span>
                    </a>
                  </li>) })}
              </ul>
            </div>))}
        </div>
      </section>
    ),
    experience: (
      <section className="lp-section lp-exp" aria-labelledby="experience">
        <div className="lp-wrap">
          <Head id="experience" num={num(home.number('experience'), true)} eyebrow={w.exp.eyebrow} title={w.exp.title} lede={w.exp.lede} />
          {home.features.map(({ key, of: group }, g) => (
            <div key={g} className="lp-group">
              {key !== null && <h3 id={`features-${g}`} className="lp-group__name" data-reveal>{w.exp.groups[key]}</h3>}
              <ul className="lp-exp__grid lp-rail" aria-labelledby={key === null ? 'experience' : `features-${g}`}>
                {group.filter((f) => f.id !== 'new' || fresh > 0).map((f) => { const a = see(f.id, f.image), b = f.pair && !home.own(f.id) ? img(f.pair.image) : null, [name, about] = w.features[f.id], t = name.replace('{n}', value[f.id] ?? ''); return (
                  <li key={f.id} className={`lp-feature${f.large ? ' is-large' : ''}`} data-reveal>
                    {f.pair && a && b ? (
                      <span className="lp-shot lp-feature__img lp-pair"><img src={a} {...at(a)} alt={`${t}: ${w.exp[f.pair.labels[0]]}`} loading="lazy" decoding="async" /><img className="lp-pair__b" src={b} {...at(b)} alt={`${t}: ${w.exp[f.pair.labels[1]]}`} loading="lazy" decoding="async" /><span className="lp-pair__label lp-pair__label--a">{w.exp[f.pair.labels[0]]}</span><span className="lp-pair__label lp-pair__label--b">{w.exp[f.pair.labels[1]]}</span></span>
                    ) : <Shot src={a} {...at(a)} alt="" label={t} className="lp-feature__img" />}
                    <div className="lp-feature__text"><h4>{t}</h4><p>{about}</p>{f.link && <a className="lp-link" href={to(f.link.href)}>{w.exp[f.link.say]}<Arrow /></a>}</div>
                  </li>) })}
              </ul>
            </div>))}
        </div>
      </section>
    ),
    visit: (
      <section className="lp-section lp-visit" aria-labelledby="visit">
        <div className="lp-wrap lp-split">
          <div className="lp-split__media" data-reveal><Shot src={img('f-walk')} {...at(img('f-walk'))} alt={w.visit.alt} label={w.visit.alt} className="lp-split__img" /></div>
          <div className="lp-split__text" data-reveal>
            <p className="lp-eyebrow"><span>{num(home.number('visit'), true)}</span>{w.visit.eyebrow}</p><h2 id="visit" className="lp-h2">{w.visit.title}</h2>
            <ol className="lp-steps">{w.visit.steps.map(([name, about], i) => <li key={name} data-n={num(i + 1, true)}><h3>{name}</h3><p>{about}</p></li>)}</ol>
            <p className="lp-small">{w.visit.best}</p>
          </div>
        </div>
      </section>
    ),
    access: (
      <section className="lp-section lp-access" aria-labelledby="access">
        <div className="lp-wrap lp-split lp-split--flip">
          <div className="lp-split__media" data-reveal><Shot src={img('f-hindi')} {...at(img('f-hindi'))} alt={w.access.alt} label={w.access.alt} className="lp-split__img" /></div>
          <div className="lp-split__text" data-reveal>
            <p className="lp-eyebrow"><span>{num(home.number('access'), true)}</span>{w.access.eyebrow}</p><h2 id="access" className="lp-h2">{w.access.title}</h2>
            <p className="lp-langs" aria-label={w.facts.languages}>{LANGS.map((l) => <span key={l.id} lang={l.id} dir={l.dir}>{l.native}</span>)}</p>
            <p className="lp-body">{w.access.body}</p>
            <ul className="lp-checks">{w.access.list.map((a) => <li key={a}>{a}</li>)}</ul>
            <a className="lp-link" href={to('/guide')}>{w.access.read}<Arrow /></a>
            {languageOf(lang).draft && <p className="lp-small">{w.access.draft || h('language.draft')}</p>}
          </div>
        </div>
      </section>
    ),
    partners: (
      <section className="lp-partners" aria-labelledby="lp-partners">
        <div className="lp-wrap" data-reveal><h2 id="lp-partners" className="lp-eyebrow lp-eyebrow--center">{w.close.partners}</h2>
          <ul className="lp-partners__logos"><li>{marks.one ? <img src={marks.one} alt={marks.nameOne} loading="lazy" /> : <img src="/brand/dc-handicrafts.png" width={642} height={240} alt={h('site.dc')} loading="lazy" />}<span>{marks.nameOne || 'DC Handicrafts'}</span></li><li aria-hidden="true" className="lp-partners__rule" /><li>{marks.two ? <img src={marks.two} alt={marks.nameTwo} loading="lazy" /> : <img src="/brand/iit-kharagpur.svg" width={268} height={300} alt={tongue.t('entry.logoIit')} loading="lazy" />}<span>{h('site.iit')}</span></li></ul></div>
      </section>
    ),
    closing: (
      <section className="lp-closing" aria-labelledby="lp-closing">
        {closing && <img className="lp-closing__img" src={closing} {...at(closing)} alt="" loading="lazy" decoding="async" />}
        <div className="lp-closing__scrim" aria-hidden="true" />
        <div className="lp-wrap lp-closing__inner" data-reveal><p className="lp-hero__kicker">{w.close.kicker}</p><h2 id="lp-closing" className="lp-closing__title">{w.close.title}</h2>
          <div className="lp-cta lp-cta--center"><a className="lp-btn lp-btn--primary lp-btn--lg" href={to('/gallery')}>{w.enter}<Arrow c="lp-btn__arrow" /></a>{home.bazaar && <a className="lp-btn lp-btn--glass lp-btn--lg" href={to('/bazaar')}>{w.close.shop}</a>}</div></div>
      </section>
    ),
  }
  return (
    <div className="lp st-tongue" id="top" lang={lang} dir={tongue.dir}>
      <Letters lang={lang} />
      <a className="lp-skip" href="#main">{w.skip}</a>
      <LandingNav lang={lang} w={w} title={title} gallery={to('/gallery')} tour={home.watch ? to('/gallery?autostart&tour') : null} guide={to('/guide')} sections={home.sections} bazaar={home.bazaar} langs={LANGS.map((l) => l.id)} marks={marks} news={home.news} />
      <main id="main">
        <section className="lp-hero" aria-labelledby="lp-title">
          <HeroMedia poster={home.picture || img('hero-gold')} {...at(home.picture)} tall={home.picture ? null : img('hero-gold-tall')} video={film} alt={home.picture && w.heroAlt === asMade.heroAlt ? title : w.heroAlt} />
          <div className="lp-hero__scrim" aria-hidden="true" />
          <div className="lp-hero__inner lp-wrap">
            <div className="lp-hero__text">
              <p className="lp-hero__kicker">{w.kicker}</p>
              <h1 id="lp-title" className="lp-hero__title">{title}</h1>
              <p className="lp-hero__sub">{ours?.subtitle || w.sub}</p>
              <div className="lp-cta">
                <a className="lp-btn lp-btn--primary lp-btn--lg" href={to('/gallery')}>{w.enter}<Arrow c="lp-btn__arrow" /></a>
                {home.watch && <a className="lp-btn lp-btn--glass lp-btn--lg" href={to('/gallery?autostart&tour')}><svg className="lp-btn__play" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8.25" /><path d="M8.3 6.9v6.2l5-3.1z" /></svg>{w.watch}</a>}
              </div>
            </div>
            <dl className="lp-hero__facts">
              <div><dt>{w.facts.works}</dt><dd>{say(w.facts.scanned, { n: works.length })}</dd></div>
              <div><dt>{w.facts.languages}</dt><dd>{LANGS.length > 4 ? h('language.count', { n: LANGS.length - 1 }) : LANGS.map((l, i) => <span key={l.id}>{i > 0 && ' · '}<span lang={l.id}>{l.native}</span></span>)}</dd></div>
              <div><dt>{w.facts.admission}</dt><dd>{w.facts.free}</dd></div>
            </dl>
          </div>
          {first && <a className="lp-scroll" href={`#${first}`}><span>{w.scroll}</span><span className="lp-scroll__line" aria-hidden="true" /></a>}
        </section>

        {home.sections.map((k) => <Fragment key={k}>{PART[k]}</Fragment>)}
      </main>
      <footer className="lp-foot">
        <div className="lp-wrap lp-foot__grid">
          <div className="lp-foot__brand"><p className="lp-foot__title">{title}</p><p>{w.foot.line}</p></div>
          <nav className="lp-foot__col" aria-label={w.foot.visit}><p className="lp-foot__label">{w.foot.visit}</p><a href={to('/gallery')}>{w.foot.museum}</a>{home.watch && <a href={to('/gallery?autostart&tour')}>{w.foot.film}</a>}<a href={to('/guide')}>{w.access.read}</a>{home.bazaar && <a href={to('/bazaar')}>{w.nav.bazaar}</a>}</nav>
          <nav className="lp-foot__col" aria-label={w.foot.about}><p className="lp-foot__label">{w.foot.about}</p>{home.sections.includes('about') && <a href="#about">{w.nav.about}</a>}<a href={to('/credits')}>{w.foot.credits}</a><a href={to('/privacy')}>{w.foot.privacy}</a><a href="/admin">{w.foot.curators}</a></nav>
        </div>
        <div className="lp-wrap lp-foot__base"><span>© {tongue.figures(String(new Date().getFullYear()))} {h('site.name')}</span><a href="#top">{w.top} ↑</a></div>
      </footer>
    </div>
  )
}
