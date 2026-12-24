import type { Metadata } from 'next'
import type { Piece } from '../../src/stone/world/collection'
import { licenceUrl, onView, sourceLink } from '../../src/stone/ui/content'
import CARVING from '../../src/stone/world/carving.json'
import { ZONES, type ZoneId } from '../../src/stone/world/plan'
import { isLang } from '../../src/stone/i18n/core'
import { pages } from '../../src/stone/i18n/more/pages'
import { alternates, spoken, titled, type Search } from '../../src/stone/i18n/page'
import { TYPEFACES } from '../../src/stone/i18n/typefaces'
import { rich } from '../../src/stone/i18n/rich'
import { publishedContent } from '../content'
import { Foot, Head } from '../Frame'

type Props = { searchParams: Search }
const CARVING_SAYS = 'The figures, stories and creepers on the walls, pillars and ceilings are taken from scans of real carving. They were flattened, joined end to end and worn, and cut anew into the stone of this museum. Sixteen of them are the great panels of the Gallery of Reliefs, and the colossus is one of them made large. The dancer who comes out of the rock in the Workshop is one of those on the column base from Gujarat; her broken foot was made good. These come from no scan and were drawn for this museum: after Mughal work, the White Gallery’s creeper, leaves, irises and garden plants in white marble and its flowers and borders of coloured stone; after no single model, the half lotus, the flames and the makaras behind the goddess in the Sanctum, the climbing creepers and the lotuses in its sunk fields and the worn petals before its threshold; the creeper with flowers beside the great stair of the Descent and the pond at night, with its lilies, lotuses and geese, on the outer wall of the Court of the Moon; and the climbing creepers on the posts round the pool, in the Star Chamber, the Court of the Colossus, the Gallery of Reliefs and the Court of the Morning. The elephants, horses and grooms that walk round the foot of the Court’s wall follow the wall at Hampi, their details drawn for this museum; the bulls, lions and geese among them were drawn too, after the plinths of old temples.'
export async function generateMetadata({ searchParams }: Props): Promise<Metadata> { const { w } = await spoken(searchParams); return { title: titled(w, w.t('more.credits')), description: w.part(pages)('credits.about'), alternates: alternates('/credits') } }
export const dynamic = 'force-dynamic'

const PH = 'https://polyhaven.com/a/', ACG = 'https://ambientcg.com/view?id='
/** Surfaces and skies, as packed by scripts/world/textures.mjs. All CC0. */
const STONE: [string, string, string][] = [
  ['Cliff Side', 'James Ray Cock, Jenelle van Heerden, Dario Barresi', PH + 'cliff_side'], ['Rock Face 03', 'Dario Barresi, Rico Cilliers', PH + 'rock_face_03'], ['Red Sand', 'Rohit Seervi', PH + 'red_sand'],
  ['Marble 012', 'ambientCG', ACG + 'Marble012'], ['Marble 016', 'ambientCG', ACG + 'Marble016'], ['Red Sandstone Pavement', 'Amal Kumar', PH + 'red_sandstone_pavement'], ['Worn Rock Natural 01', 'Rob Tuytel, Dimitrios Savva', PH + 'worn_rock_natural_01'],
  ['Rocky Trail', 'Amal Kumar', PH + 'rocky_trail'], ['Quarry Wall 02', 'Dimitrios Savva', PH + 'quarry_wall_02'], ['Rough Wood', 'Rob Tuytel', PH + 'rough_wood'],
]
const SKY: [string, string, string][] = [['Kloofendal 48d Partly Cloudy, pure sky', 'Greg Zaal, Jarod Guest', PH + 'kloofendal_48d_partly_cloudy_puresky'], ['Qwantani Late Afternoon, pure sky', 'Greg Zaal, Jarod Guest', PH + 'qwantani_late_afternoon_puresky'], ['Qwantani Moon Noon, pure sky', 'Greg Zaal, Jarod Guest', PH + 'qwantani_moon_noon_puresky']]
/** Boulders, cliffs and plants, as made lighter and set out by scripts/world/scatter.mjs. All CC0. */
const WILD: [string, string, string][] = [
  ['Namaqualand Boulder 02', 'Greg Zaal, Rico Cilliers', PH + 'namaqualand_boulder_02'], ['Namaqualand Boulder 03', 'Jenelle van Heerden, Dario Barresi', PH + 'namaqualand_boulder_03'], ['Namaqualand Boulder 04', 'Jenelle van Heerden', PH + 'namaqualand_boulder_04'],
  ['Namaqualand Cliff 01', 'Jenelle van Heerden, Rico Cilliers', PH + 'namaqualand_cliff_01'], ['Namaqualand Cliff 02', 'Dario Barresi, Rico Cilliers', PH + 'namaqualand_cliff_02'], ['Quiver Tree 02', 'Dario Barresi, Rico Cilliers', PH + 'quiver_tree_02'],
  ['Fern 02', 'Rob Tuytel, Rico Cilliers', PH + 'fern_02'], ['Searsia Lucida', 'James Ray Cock, Jenelle van Heerden', PH + 'searsia_lucida'], ['Wild Rooibos Bush', 'James Ray Cock, Jenelle van Heerden', PH + 'wild_rooibos_bush'],
]
const List = ({ rows }: { rows: [string, string, string][] }) => <ul className="pg-credits" lang="en" dir="ltr">{rows.map(([t, by, url]) => <li key={t}><a href={url}>{t}</a><span>{by}</span><span>CC0</span></li>)}</ul>

/** Whose scans the walls, pillars and ceilings are carved from (scripts/world/carving.mjs), and where. The workshop's own have no page to link to. */
const CARVED = Object.values(CARVING as Record<string, { title: string; author: string; license: string; url?: string; rooms: string[] }>).map((q) => ({ ...q, license: q.license as Piece['license'], rooms: ZONES.filter((z) => q.rooms.includes(z.id)).map((z) => z.id) }))
const A = ({ to, children }: { to: string; children: string }) => <a href={to} lang="en" dir="ltr">{children}</a>
/** Those of the languages one can choose. */
const FACES = TYPEFACES.filter((f) => f.for.some(isLang))

export default async function CreditsPage({ searchParams }: Props) {
  const s = await spoken(searchParams), { w } = s, p = w.part(pages), pieces = onView((await publishedContent()).pieces), world = pieces.filter((q) => q.license !== 'Workshop'), own = pieces.filter((q) => q.license === 'Workshop')
  const room = (z: ZoneId) => (w.lang === 'en' ? w.room(z).name.replace(/^The /, '') : w.room(z).name), list = (a: ZoneId[]) => a.map(room).join(', ')
  return (
    <div className="pg st-tongue" lang={p.lang} dir={w.dir}>
      <Head s={s} />
      <main id="main" className="pg-doc">
        <header><h1>{w.t('more.credits')}</h1><p className="pg-lead">{p('credits.lead')}</p></header>
        <section aria-labelledby="c1"><h2 id="c1">{p('credits.sculpture')}</h2>
          <p>{p('credits.sculpture.text')}</p>
          <ul className="pg-credits">{world.map((q) => { const from = sourceLink(q), l = licenceUrl(q.license), title = w.line(q.title); return <li key={q.id}>{from ? <a href={from} lang={w.reads(q.title)}>{title}</a> : <b lang={w.reads(q.title)}>{title}</b>}<span lang="en" dir="ltr">{q.credit}</span><span dir="ltr">{l ? <a href={l}>{q.license}</a> : q.license}</span></li> })}</ul></section>
        {own.length > 0 && <section aria-labelledby="c2"><h2 id="c2">{p('credits.own')}</h2><p>{p('credits.own.text', { n: own.length, titles: own.map((q) => w.line(q.title)).join(', ') })}</p></section>}
        {/* its wording is not settled yet, so it is not given to the translators: see CARVING in scripts/words/loose.mjs */}
        <section aria-labelledby="c10"><h2 id="c10">{p('credits.carving')}</h2><p lang="en" dir="ltr">{CARVING_SAYS}</p>
          <ul className="pg-credits">{CARVED.map((q) => <li key={q.url ?? q.title}>{q.url ? <a href={q.url} lang={w.reads(q.title)}>{w.line(q.title)}</a> : <b lang={w.reads(q.title)}>{w.line(q.title)}</b>}<span><span lang="en">{q.author}. </span>{q.rooms.length > 4 ? p('credits.rooms', { rooms: list(q.rooms.slice(0, 3)), n: q.rooms.length - 3 }) : list(q.rooms)}</span><span dir="ltr">{licenceUrl(q.license) ? <a href={licenceUrl(q.license)!}>{q.license}</a> : q.license}</span></li>)}</ul></section>
        <section aria-labelledby="c3"><h2 id="c3">{p('credits.stone')}</h2><List rows={STONE} /></section>
        <section aria-labelledby="c11"><h2 id="c11">{p('credits.wild')}</h2><List rows={WILD} /></section>
        <section aria-labelledby="c4"><h2 id="c4">{p('credits.sky')}</h2><List rows={SKY} /></section>
        <section aria-labelledby="c5"><h2 id="c5">{p('credits.land')}</h2><p>{rich(p('credits.land.text'), { tiles: <A to="https://registry.opendata.aws/terrain-tiles/">Terrain Tiles</A> })}</p></section>
        <section aria-labelledby="c7"><h2 id="c7">{p('credits.games')}</h2><p>{rich(p('credits.games.text'), { earth: <A to="https://www.naturalearthdata.com">Natural Earth</A>, data: <A to="https://www.wikidata.org">Wikidata</A> })}</p></section>
        <section aria-labelledby="c6"><h2 id="c6">{p('credits.type')}</h2>
          <p>{rich(p('credits.type.latin'), { cormorant: <A to="https://fonts.google.com/specimen/Cormorant+Garamond">Cormorant Garamond</A>, inter: <A to="https://fonts.google.com/specimen/Inter">Inter</A>, marcellus: <A to="https://fonts.google.com/specimen/Marcellus">Marcellus</A> })} {p('credits.type.india')}</p>
          <ul className="pg-credits" lang="en" dir="ltr">{FACES.map(({ name, by, href }) => <li key={name}><a href={href}>{name}</a><span>{by}</span><span>SIL OFL</span></li>)}</ul>
          <p>{rich(p('credits.type.code'), { three: <A to="https://threejs.org">three.js</A>, mesh: <A to="https://meshoptimizer.org">meshoptimizer</A> })}</p></section>
        <section aria-labelledby="c9"><h2 id="c9">{p('credits.making')}</h2><p>{rich(p('credits.making.text'), { gems: <A to="https://www.gia.edu/gems-gemology/fall-2019-era-of-the-taj-mahal-and-mughals">Gems & Gemology</A>, stone: <A to="https://artsandculture.google.com/story/HgUhBzMmLJ-aKQ">Stone Crafts of Agra</A>, core: <A to="https://www.core77.com/posts/25995/Ancient-Crafts-The-Stone-Inlays-of-the-Taj-Mahal">Core77</A>, agra: <A to="https://agramarblecrafts.com/how-marble-inlay-products-are-made-marble-inlay-technique/">Agra Marble Crafts</A>, outlook: <A to="https://www.outlooktraveller.com/explore/culture/parchin-kari-mughals-gem-studded-legacy-in-agra">Outlook Traveller</A>, cup: <a href="https://collections.vam.ac.uk/item/O94134/">{p('credits.making.cup')}</a> })}</p></section>
        <section aria-labelledby="c8"><h2 id="c8">{w.t('more.sound')}</h2><p>{rich(p('credits.sound.text'), { eleven: <A to="https://elevenlabs.io">ElevenLabs</A> })}</p></section>
      </main>
      <Foot s={s} />
    </div>
  )
}
