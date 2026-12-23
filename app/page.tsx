import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { onView } from '../src/stone/ui/content'
import { placesOf } from '../src/stone/world/twins'
import { ZONES, type ZoneId } from '../src/stone/world/plan'
import { SITE } from '../src/site'
import { publishedContent } from './content'
import captured from './landing/captured.json'
import { HeroMedia } from './landing/HeroMedia'
import { LandingNav, type NavLink } from './landing/LandingNav'
import { Shot } from './landing/Shot'
import './landing/landing.css'

export const metadata: Metadata = { title: { absolute: SITE.name } }

/** Every picture here is a frame of the museum itself, taken by docs/tools/capture-landing.mjs, which also writes captured.json. */
const HAVE = new Set<string>(captured.files), img = (n: string) => (HAVE.has(`${n}.webp`) ? `/brand/landing/${n}.webp` : null)

const NAV: NavLink[] = [{ href: '#about', label: 'The mountain' }, { href: '#spaces', label: 'Rooms' }, { href: '#experience', label: 'Experience' }, { href: '#visit', label: 'Visit' }, { href: '#access', label: 'Access' }, { href: '/bazaar', label: 'Bazaar' }]
/** Words for the rooms, in the order they are shown. A room of the plan that is not here yet comes last, with its own line. */
const TEXT: Record<string, { text: string; wide?: boolean }> = {
  cleft: { wide: true, text: 'You come in through a crack in the rock. It turns, and turns again, and keeps the court hidden until the last step.' },
  court: { text: 'A tower thirty-one metres high, with no foundations: everything round it was cut away, in the shape of a star. A moat to swim in stands round its foot.' },
  ring: { text: 'A gallery bent all the way round the court. The tower shows between its openings, and every room of the mountain has its door here.' },
  upper: { text: 'The same circle one storey up, open to the court, with a bridge of stone across to the tower.' },
  hall: { text: 'Sixty-four pillars left standing in three rings under a dome, with sculpture from India and its neighbours between them.' },
  nave: { text: 'A long vaulted room cut to look like timber. In the evening the low sun comes down its whole length.' },
  marble: { text: 'White marble set with coloured stone, bent in a crescent, for sculpture from the Nile to the Atlantic.' },
  stepwell: { wide: true, text: 'A star sinks into the rock in five terraces, with small stairs crossing on its faces, down to deep green water. A river falls over the cliff to meet it. Climb behind it, and dive in.' },
  workshop: { text: 'Where stone is worked: a block split along wedges, a figure coming out of it, a flower set into marble.' },
  bazaar: { text: 'The workshop’s own carvings, to walk round, and to buy.' },
  sanctum: { text: 'Inside the tower. One flame, one figure.' },
  rim: { text: 'The top of the mountain, and seventeen kilometres of surveyed canyon country beyond it.' },
  frieze: { text: 'Sixteen great panels run along two curved walls, carved again from works in this museum, in relief that the light brings out.' },
  colossus: { wide: true, text: 'A court open to the sky, cut for one figure as tall as a house, turned to the evening sun.' },
  ante: { text: 'A small dark room with one lamp. Wait until you can see; then the last door opens on the Colossus.' },
  dawn: { text: 'A court bent like a new moon beside the Hall of Pillars, with a pool of the same shape, open to the morning.' },
  moon: { text: 'Its twin on the other side of the hall, for the evening and the night.' },
  quarry: { text: 'Between the Nave and the Workshop, blocks still stand where they were cut and never fetched.' },
  lotus: { text: 'A quiet court behind the Bazaar: a star of water, and one lotus of stone in it.' },
  cells: { text: 'Nine small rooms in the wall of the walk round the pool, each made for a single work.' },
  star: { text: 'A round room under a dome of gold stars. At midday the sun comes through its eye and rests on the sun god.' },
}
const ORDER = Object.keys(TEXT), place = (id: string) => (ORDER.indexOf(id) + 1 || 99)
const ROOMS = [...ZONES].sort((a, b) => place(a.id) - place(b.id)).map((z) => ({ id: z.id, name: z.name, text: TEXT[z.id]?.text ?? `${z.line}.`, wide: TEXT[z.id]?.wide }))
const COUNT = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty', 'twenty-one'][ZONES.length] ?? ZONES.length
interface Feature { id: string; title: string; body: string; image: string; pair?: { image: string; labels: [string, string] }; large?: boolean; link?: { href: string; label: string } }
const FEATURES: Feature[] = [
  { id: 'film', large: true, title: 'A film through the mountain', body: 'Sit back and be carried from the canyon to the falls, with captions that can be read aloud. Pause it, move along it, or step out and walk from wherever it has brought you.', image: 'f-film', link: { href: '/gallery?autostart&tour', label: 'Start the film' } },
  { id: 'rain', large: true, title: 'Let it rain', body: 'Call up the clouds at any hour. The stone darkens and shines, rings spread over the moat, and it is dry again the moment you step under a roof.', image: 'f-rain' },
  { id: 'guide', large: true, title: 'Be shown round', body: 'Take the guided tour and you are walked from room to room, told what to look at, and waited for. Pause it, skip a stop, or wander off and be led back.', image: 'f-guide', link: { href: '/gallery?autostart&guided', label: 'Take the tour' } },
  { id: 'aloft', large: true, title: 'Rise above it', body: 'Be lifted over the tower or over the pool, turn it under you, and be set down where you stood.', image: 'f-aloft' },
  { id: 'body', title: 'A world with weight', body: 'Run, jump, climb a ledge, dive from the lip of the falls and swim out again. The water gives way round you, and you leave wet footprints on the stone.', image: 'f-swim' },
  { id: 'piece', title: 'Every work in your hands', body: 'Open a sculpture, turn it, come close enough to see the chisel, and read what is known of it.', image: 'f-piece' },
  { id: 'closer', title: 'A closer look', body: 'Bring the surface of any work up to sixteen times nearer, with a lamp to bring out the relief and a measure in centimetres where its true size is known.', image: 'f-closer' },
  { id: 'trail', title: 'Find the animals', body: 'A trail for families: eight animals hidden among the works, each with a clue. Find them all and keep the page as a picture.', image: 'f-trail' },
  { id: 'making', title: 'See it done, then try it', body: 'Splitting, carving, piercing, turning and inlay are shown step by step. Then carve a block, design a flower in marble, or mend a broken figure yourself.', image: 'f-game' },
  { id: 'light', title: 'Your own hour of the day', body: 'The mountain opens in the light outside your window. Take hold of the sun and draw it along its curve to see evening come down the Nave.', image: 'hero-gold', pair: { image: 'hero-night', labels: ['Evening', 'Night'] } },
  { id: 'lamp', title: 'A lamp in the dark', body: 'Carry a lamp through the halls at night, and hold it close to a carving to bring out its depth.', image: 'f-lamp' },
  { id: 'india', title: 'Where the stone comes from', body: 'A map of India stands in relief on the wall of the court, with a stud for each place whose carving is shown here.', image: 'f-india' },
  { id: 'views', title: 'Eighteen views to stand in', body: 'Photo mode takes you to the best places in the best light, from rain in the court to the ringed dome, and puts yours back when you leave.', image: 'f-views' },
  { id: 'passport', large: true, title: 'Seals cut in stone', body: 'Everything you finish leaves a seal in your passport. Save the page as a picture.', image: 'f-passport' },
  { id: 'photo', large: true, title: 'Photographs worth keeping', body: 'Hold still and the light is traced again from exactly where you stand, bounce by bounce.', image: 'f-photo' },
]
const STEPS = [
  { title: 'Open it', body: 'It runs in any modern browser, on a laptop, tablet or phone. Nothing to install.' },
  { title: 'Look and walk', body: 'Drag to look round, and click the floor to walk there. W A S D or the arrow keys walk, Shift runs, Space jumps. On a phone, use the ring and drag.' },
  { title: 'Find your way', body: 'The plan in the corner shows the whole mountain, or only what is round you. Choose a room on it and you are flown there. M hides or shows it, and H shows every control.' },
  { title: 'Bring a headset', body: 'Where the browser offers one, the whole mountain opens at true scale: point to walk, pull the trigger to read about a work.' },
]
const ACCESS = ['The whole museum as a page that can be read, searched and printed', 'Every room and work reachable from the keyboard', 'Captions, a voice to read them, and the sounds of the rooms in words', 'A still version for anyone whom motion makes ill']
const Arrow = ({ c }: { c?: string }) => <svg className={c} viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h11M11 5.5 15.5 10 11 14.5" /></svg>
function Head({ num, eyebrow, title, lede, id }: { num: string; eyebrow: string; title: string; lede: string; id: string }) {
  return <header className="lp-head" data-reveal><p className="lp-eyebrow"><span>{num}</span>{eyebrow}</p><div className="lp-head__row"><h2 id={id} className="lp-h2">{title}</h2><p className="lp-lede">{lede}</p></div></header>
}

export default async function Landing({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams // the diagnostics open "/" with the museum's own switches
  if ('autostart' in sp) redirect(`/gallery?${new URLSearchParams(Object.entries(sp).flatMap(([k, v]) => (Array.isArray(v) ? v : [v ?? '']).map((x) => [k, x]))).toString()}`)
  const { pieces, texts } = await publishedContent(), works = onView(pieces), n = (z: ZoneId) => works.filter((p) => placesOf(p, works).some((s) => s.zone === z)).length
  const title = texts?.title || SITE.shortName, film = HAVE.has('hero.webm') ? '/brand/landing/hero' : null, closing = img('stepwell')
  return (
    <div className="lp" id="top">
      <a className="lp-skip" href="#main">Skip to content</a>
      <LandingNav links={NAV} />
      <main id="main">
        <section className="lp-hero" aria-labelledby="lp-title">
          <HeroMedia poster={img('hero-day')} tall={img('hero-day-tall')} video={film} alt="A red sandstone temple tower standing in water, in a deep court cut out of a mountain" />
          <div className="lp-hero__scrim" aria-hidden="true" />
          <div className="lp-hero__inner lp-wrap">
            <div className="lp-hero__text">
              <p className="lp-hero__kicker">A virtual museum of stone</p>
              <h1 id="lp-title" className="lp-hero__title">{title}</h1>
              <p className="lp-hero__sub">{texts?.subtitle || 'A palace with nothing built in it. Somebody took the rest of the mountain away.'}</p>
              <div className="lp-cta">
                <a className="lp-btn lp-btn--primary lp-btn--lg" href="/gallery">Enter the mountain<Arrow c="lp-btn__arrow" /></a>
                <a className="lp-btn lp-btn--glass lp-btn--lg" href="/gallery?autostart&tour"><svg className="lp-btn__play" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8.25" /><path d="M8.3 6.9v6.2l5-3.1z" /></svg>Watch the film</a>
              </div>
            </div>
            <dl className="lp-hero__facts">
              <div><dt>Sculptures</dt><dd>{works.length}, scanned from the real ones</dd></div>
              <div><dt>Languages</dt><dd>English · <span lang="hi">हिन्दी</span> · <span lang="bn">বাংলা</span></dd></div>
              <div><dt>Admission</dt><dd>Free, in the browser</dd></div>
            </dl>
          </div>
          <a className="lp-scroll" href="#about"><span>Scroll</span><span className="lp-scroll__line" aria-hidden="true" /></a>
        </section>

        <section className="lp-section lp-intro" aria-labelledby="about">
          <div className="lp-wrap lp-intro__grid">
            <div data-reveal><p className="lp-eyebrow"><span>01</span>The mountain</p><h2 id="about" className="lp-h2 lp-intro__title">Carving is taking away.</h2></div>
            <div className="lp-intro__body" data-reveal>
              <p className="lp-intro__lead">{texts?.intro || 'Nothing here was built. A court, a tower, a hall of pillars and a well were all cut out of one stone, the way the rock temples of India were, and what was left is the palace.'}</p>
              <p>Three collections stand in it: the workshop’s own carvings, sculpture from India and its neighbours, and stone from the rest of the world, in scans that museums share openly. Each keeps its own date, place and credit.</p>
              <ul className="lp-intro__facts"><li><strong>{ZONES.length}</strong><span>places to walk, climb and swim</span></li><li><strong>{works.length}</strong><span>sculptures on view</span></li><li><strong>0</strong><span>downloads or sign-up needed</span></li></ul>
            </div>
          </div>
        </section>

        <section className="lp-section lp-spaces" aria-labelledby="spaces">
          <div className="lp-wrap">
            <Head id="spaces" num="02" eyebrow="Explore the rooms" title={`One stone, ${COUNT} places`} lede="From the canyon to the falls. Choose a room and you will be standing in it." />
            <ul className="lp-spaces__grid">
              {ROOMS.map((r, i) => { const c = n(r.id); return (
                <li key={r.id} className={r.wide ? 'is-wide' : undefined} data-reveal>
                  <a className="lp-space" href={`/gallery#zone=${r.id}`}>
                    <Shot src={img(r.id)} alt="" label={r.name} className="lp-space__img" />
                    <span className="lp-space__meta"><span className="lp-space__num">{String(i + 1).padStart(2, '0')}</span><span className="lp-space__name">{r.name}</span></span>
                    <span className="lp-space__line">{r.text}{c > 1 ? ` ${c} works.` : ''}</span>
                  </a>
                </li>) })}
            </ul>
          </div>
        </section>

        <section className="lp-section lp-exp" aria-labelledby="experience">
          <div className="lp-wrap">
            <Head id="experience" num="03" eyebrow="The experience" title="Not only for looking" lede="Every picture on this page was taken inside the museum." />
            <ul className="lp-exp__grid">
              {FEATURES.map((f) => { const a = img(f.image), b = f.pair ? img(f.pair.image) : null; return (
                <li key={f.id} className={`lp-feature${f.large ? ' is-large' : ''}`} data-reveal>
                  {f.pair && a && b ? (
                    <span className="lp-shot lp-feature__img lp-pair"><img src={a} alt={`${f.title}: ${f.pair.labels[0]}`} loading="lazy" decoding="async" /><img className="lp-pair__b" src={b} alt={`${f.title}: ${f.pair.labels[1]}`} loading="lazy" decoding="async" /><span className="lp-pair__label lp-pair__label--a">{f.pair.labels[0]}</span><span className="lp-pair__label lp-pair__label--b">{f.pair.labels[1]}</span></span>
                  ) : <Shot src={a} alt="" label={f.title} className="lp-feature__img" />}
                  <div className="lp-feature__text"><h3>{f.title}</h3><p>{f.body}</p>{f.link && <a className="lp-link" href={f.link.href}>{f.link.label}<Arrow /></a>}</div>
                </li>) })}
            </ul>
          </div>
        </section>

        <section className="lp-section lp-visit" aria-labelledby="visit">
          <div className="lp-wrap lp-split">
            <div className="lp-split__media" data-reveal><Shot src={img('f-walk')} alt="Walking through the court, with the small plan in the corner" label="Walking the court" className="lp-split__img" /></div>
            <div className="lp-split__text" data-reveal>
              <p className="lp-eyebrow"><span>04</span>Plan your visit</p><h2 id="visit" className="lp-h2">Come in your own way</h2>
              <ol className="lp-steps">{STEPS.map((s) => <li key={s.title}><h3>{s.title}</h3><p>{s.body}</p></li>)}</ol>
              <p className="lp-small">Best on a laptop or desktop, with headphones. The picture adapts to the device.</p>
            </div>
          </div>
        </section>

        <section className="lp-section lp-access" aria-labelledby="access">
          <div className="lp-wrap lp-split lp-split--flip">
            <div className="lp-split__media" data-reveal><Shot src={img('f-hindi')} alt="The museum in Hindi, with a work open" label="The museum in Hindi" className="lp-split__img" /></div>
            <div className="lp-split__text" data-reveal>
              <p className="lp-eyebrow"><span>05</span>Accessibility &amp; languages</p><h2 id="access" className="lp-h2">Open to everyone</h2>
              <p className="lp-langs" aria-label="Available languages"><span lang="en">English</span><span lang="hi">हिन्दी</span><span lang="bn">বাংলা</span></p>
              <p className="lp-body">The labels of the museum, its captions and every control change language at any time, from the entry screen or the toolbar.</p>
              <ul className="lp-checks">{ACCESS.map((a) => <li key={a}>{a}</li>)}</ul>
              <a className="lp-link" href="/guide">Read the museum as a page<Arrow /></a>
            </div>
          </div>
        </section>

        <section className="lp-partners" aria-labelledby="lp-partners">
          <div className="lp-wrap" data-reveal><h2 id="lp-partners" className="lp-eyebrow lp-eyebrow--center">Presented by</h2>
            <ul className="lp-partners__logos"><li><img src="/brand/dc-handicrafts.png" width={642} height={240} alt="DC Handicrafts: Indian Handicrafts, continuing tradition" loading="lazy" /><span>DC Handicrafts</span></li><li aria-hidden="true" className="lp-partners__rule" /><li><img src="/brand/iit-kharagpur.svg" width={268} height={300} alt="Indian Institute of Technology Kharagpur" loading="lazy" /><span>IIT Kharagpur</span></li></ul></div>
        </section>

        <section className="lp-closing" aria-labelledby="lp-closing">
          {closing && <img className="lp-closing__img" src={closing} alt="" loading="lazy" decoding="async" />}
          <div className="lp-closing__scrim" aria-hidden="true" />
          <div className="lp-wrap lp-closing__inner" data-reveal><p className="lp-hero__kicker">The mountain is open</p><h2 id="lp-closing" className="lp-closing__title">Step inside</h2>
            <div className="lp-cta lp-cta--center"><a className="lp-btn lp-btn--primary lp-btn--lg" href="/gallery">Enter the mountain<Arrow c="lp-btn__arrow" /></a><a className="lp-btn lp-btn--glass lp-btn--lg" href="/bazaar">Visit the Bazaar</a></div></div>
        </section>
      </main>
      <footer className="lp-foot">
        <div className="lp-wrap lp-foot__grid">
          <div className="lp-foot__brand"><p className="lp-foot__title">{title}</p><p>A virtual museum of stone, presented by DC Handicrafts and IIT Kharagpur.</p></div>
          <nav className="lp-foot__col" aria-label="Visit"><p className="lp-foot__label">Visit</p><a href="/gallery">The museum</a><a href="/gallery?autostart&tour">The film</a><a href="/guide">Read it as a page</a><a href="/bazaar">The Bazaar</a></nav>
          <nav className="lp-foot__col" aria-label="About"><p className="lp-foot__label">About</p><a href="#about">The mountain</a><a href="/credits">Credits and licences</a><a href="/privacy">What we keep</a><a href="/admin">Curators</a></nav>
        </div>
        <div className="lp-wrap lp-foot__base"><span>© {new Date().getFullYear()} {SITE.shortName}</span><a href="#top">Back to top ↑</a></div>
      </footer>
    </div>
  )
}
