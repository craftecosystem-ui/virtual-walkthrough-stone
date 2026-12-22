import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { onView } from '../src/stone/ui/content'
import { SLOT_BY_ID, STATIONS, ZONES, type ZoneId } from '../src/stone/world/plan'
import { SITE } from '../src/site'
import { publishedContent } from './content'
import { Foot } from './Frame'
import { LampStudy } from './landing/LampStudy'
import './landing/stone-landing.css'

export const metadata: Metadata = { title: { absolute: SITE.name } }

/** Every picture here is a frame of the museum itself: node docs/tools/capture-landing.mjs <address>. */
const img = (n: string) => `/brand/landing/${n}.webp`
/** Rooms that have been photographed; the others are shown without a picture. Add a room here once capture-landing.mjs has taken it. */
const PHOTOGRAPHED: ReadonlySet<ZoneId> = new Set<ZoneId>(['cleft', 'court', 'hall', 'nave', 'marble', 'stepwell', 'workshop', 'bazaar'])
const HOURS = [['day', 'Day'], ['gold', 'Evening'], ['night', 'Night']] as const
const ROOMS: { id: ZoneId; text: string; alt: string }[] = [
  { id: 'cleft', text: 'You come in through a crack in the rock. It turns, and turns again, and keeps the court hidden until the last step.', alt: 'A narrow winding passage between high walls of red rock, open to the sky.' },
  { id: 'court', text: 'A tower thirty-one metres high stands in the middle of the mountain. It has no foundations. Everything round it was cut away.', alt: 'A red sandstone temple tower standing in a deep court cut into the mountain.' },
  { id: 'hall', text: 'Sixty-four pillars, left standing when the rest was carried out. Sculpture from across India stands between them, in lamplight.', alt: 'A dark hall of carved pillars with shafts of daylight falling between them.' },
  { id: 'nave', text: 'In the evening light from one round window falls down the length of the polished floor.', alt: 'A long vaulted room with rows of columns and evening light along the floor.' },
  { id: 'marble', text: 'White marble set with coloured stone, for sculpture from the Nile to the Atlantic.', alt: 'A white marble gallery with sculpture on plinths along both sides.' },
  { id: 'workshop', text: 'Here the stone is worked. Watch a block split along a row of wedges, a figure come out of it, and a flower set into marble.', alt: 'A long rock-cut room with demonstrations of carving on low round platforms.' },
  { id: 'bazaar', text: 'The market. Look through what the workshop offers, or ask about a carving of your own.', alt: 'A long rock-cut room with a market desk at the far end.' },
  { id: 'stepwell', text: 'Five terraces go down to water, and a river falls over the cliff to meet it.', alt: 'A square stepped well going down to a pool, with a waterfall on the far cliff.' },
]
const TODO = [['making', 'Watch it made', 'Five crafts, shown step by step in the Workshop.'], ['game', 'Try it yourself', 'Five games, each in the room it belongs to.'], ['market', 'Take it further', 'See what the workshop offers and ask about it.']] as const
export default async function Landing({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams // the diagnostics open "/" with the museum's own switches
  if ('autostart' in sp) redirect(`/gallery?${new URLSearchParams(Object.entries(sp).flatMap(([k, v]) => (Array.isArray(v) ? v : [v ?? '']).map((x) => [k, x]))).toString()}`)
  const { pieces, texts } = await publishedContent(), works = onView(pieces), n = (z: ZoneId) => works.filter((p) => SLOT_BY_ID[p.slot].zone === z).length
  return (
    <div className="pg ld">
      <a className="pg-skip" href="#main">Skip to the page</a>
      <section className="ld-hero" aria-labelledby="ld-h">
        <div className="ld-sky" aria-hidden="true">{HOURS.map(([k], i) => <picture key={k} className={`ld-${k}`}><source media="(max-aspect-ratio: 4/5)" srcSet={img(`hero-${k}-tall`)} /><img src={img(`hero-${k}`)} alt="" width="1920" height="1080" fetchPriority={i ? 'low' : 'high'} /></picture>)}</div>
        <nav aria-label="Site"><a href="/guide">All the works</a><a href="/credits">Credits</a></nav>
        <div className="ld-hero__in">
          <h1 id="ld-h">{texts?.title || SITE.shortName}</h1>
          <p>{texts?.subtitle || 'A palace with nothing built in it. Somebody took the rest of the mountain away.'}</p>
          <a className="pg-go" href="/gallery">Enter</a>
          <fieldset><legend>Turn the hour</legend>{HOURS.map(([k, name], i) => <label key={k}><input type="radio" name="hour" value={k} defaultChecked={!i} /><span>{name}</span></label>)}</fieldset>
        </div>
      </section>
      <main id="main">
        <section className="ld-open"><p>{texts?.intro || `${ZONES.filter((z) => z.id !== 'rim').length} rooms and ${works.length} sculptures, cut from one stone and open in your browser. Walk in, wait for evening, and take a lamp to anything you like.`}</p></section>
        <section className="ld-rooms" aria-label="The rooms">
          {ROOMS.map((r) => { const z = ZONES.find((q) => q.id === r.id)!, c = n(r.id); return (
            <article key={r.id} className={`ld-room ld-room--${r.id}${PHOTOGRAPHED.has(r.id) ? '' : ' ld-room--bare'}`}>{PHOTOGRAPHED.has(r.id) && <a href={`/gallery#zone=${r.id}`} aria-label={`Go to ${z.name}`}><img src={img(r.id)} alt={r.alt} width="1600" height="900" loading="lazy" /></a>}
              <div><h2>{z.name}</h2><p>{r.text}</p>{c > 0 && <p className="ld-n">{c === 1 ? '1 work' : `${c} works`}</p>}{!PHOTOGRAPHED.has(r.id) && <p><a href={`/gallery#zone=${r.id}`}>Go there</a></p>}</div></article>) })}
        </section>
        <section className="ld-lamp" aria-labelledby="ld-l"><LampStudy><h2 id="ld-l">Carving is made of shadow</h2><p>In a real museum the light is fixed and the rope keeps you back. Here every work can be opened, turned, and lit from any side with a lamp in your own hand. Hold it low and the tool marks stand up.</p></LampStudy></section>
        <section className="ld-do" aria-labelledby="ld-d"><h2 id="ld-d">Not only for looking</h2>
          <div>{TODO.map(([kind, title, text]) => <div key={kind}><h3>{title}</h3><p>{text}</p><ul>{STATIONS.filter((s) => s.kind === kind).map((s) => <li key={s.id}><a href={`/gallery#do=${s.id}`}>{s.name}</a><span>{s.line}</span></li>)}</ul></div>)}</div>
          <p>Each thing you finish leaves a seal in your passport, which you can save as a picture.</p></section>
        <section className="ld-facts" aria-labelledby="ld-f"><h2 id="ld-f">Real stone, real light</h2>
          <dl>
            <div><dt>The works are scans</dt><dd>Sculpture from the workshop and from museums that share their scans openly. Each keeps its own date, place and credit.</dd></div>
            <div><dt>The light is traced</dt><dd>Sun, sky and lamplight were followed as they bounced from wall to wall, in colour, and stored in the stone. That is why the shadows are warm.</dd></div>
            <div><dt>The land is surveyed</dt><dd>Outside the walls lies seventeen kilometres of actual canyon country, from the U.S. Geological Survey.</dd></div>
          </dl>
        </section>
        <section className="ld-visit" aria-labelledby="ld-v"><div><h2 id="ld-v">Come in your own way</h2>
          <ul><li>On a laptop or a phone, with nothing to install. The picture adapts to the device.</li><li>With a mouse, a finger or only the keyboard.</li><li>In English, Hindi or Bengali.</li><li>With a headset, if your browser offers one: point to walk, pull the trigger to read about a work.</li><li>Without motion: the arrival and the film become still views.</li><li>Without 3D at all: <a href="/guide">the whole museum is also a page</a> that can be read aloud, searched and printed.</li></ul>
          <a className="pg-go" href="/gallery">Enter</a></div></section>
      </main>
      <Foot />
    </div>
  )
}
