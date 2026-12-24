import type { Metadata } from 'next'
import type { Piece } from '../../src/stone/world/collection'
import { licenceUrl, onView, sourceLink } from '../../src/stone/ui/content'
import CARVING from '../../src/stone/world/carving.json'
import { ZONES } from '../../src/stone/world/plan'
import { publishedContent } from '../content'
import { Foot, Head } from '../Frame'

export const metadata: Metadata = { title: 'Credits and licences', description: 'Who scanned the sculpture, photographed the stone and the sky, and surveyed the land that this museum is made from.' }
export const dynamic = 'force-dynamic'

const PH = 'https://polyhaven.com/a/', ACG = 'https://ambientcg.com/view?id='
/** Surfaces and skies, as packed by scripts/world/textures.mjs. All CC0. */
const STONE: [string, string, string][] = [
  ['Cliff Side', 'James Ray Cock, Jenelle van Heerden, Dario Barresi', PH + 'cliff_side'], ['Rock Face 03', 'Dario Barresi, Rico Cilliers', PH + 'rock_face_03'], ['Red Sand', 'Rohit Seervi', PH + 'red_sand'],
  ['Marble 012', 'ambientCG', ACG + 'Marble012'], ['Marble 016', 'ambientCG', ACG + 'Marble016'], ['Red Sandstone Pavement', 'Amal Kumar', PH + 'red_sandstone_pavement'], ['Worn Rock Natural 01', 'Rob Tuytel, Dimitrios Savva', PH + 'worn_rock_natural_01'],
  ['Rocky Trail', 'Amal Kumar', PH + 'rocky_trail'], ['Quarry Wall 02', 'Dimitrios Savva', PH + 'quarry_wall_02'], ['Rough Wood, on the sledge in the Quarry', 'Rob Tuytel', PH + 'rough_wood'],
]
const SKY: [string, string, string][] = [['Kloofendal 48d Partly Cloudy, pure sky', 'Greg Zaal, Jarod Guest', PH + 'kloofendal_48d_partly_cloudy_puresky'], ['Qwantani Late Afternoon, pure sky', 'Greg Zaal, Jarod Guest', PH + 'qwantani_late_afternoon_puresky'], ['Qwantani Moon Noon, pure sky', 'Greg Zaal, Jarod Guest', PH + 'qwantani_moon_noon_puresky']]
/** Boulders, cliffs and plants, as made lighter and set out by scripts/world/scatter.mjs. All CC0. */
const WILD: [string, string, string][] = [
  ['Namaqualand Boulder 02', 'Greg Zaal, Rico Cilliers', PH + 'namaqualand_boulder_02'], ['Namaqualand Boulder 03', 'Jenelle van Heerden, Dario Barresi', PH + 'namaqualand_boulder_03'], ['Namaqualand Boulder 04', 'Jenelle van Heerden', PH + 'namaqualand_boulder_04'],
  ['Namaqualand Cliff 01', 'Jenelle van Heerden, Rico Cilliers', PH + 'namaqualand_cliff_01'], ['Namaqualand Cliff 02', 'Dario Barresi, Rico Cilliers', PH + 'namaqualand_cliff_02'], ['Quiver Tree 02', 'Dario Barresi, Rico Cilliers', PH + 'quiver_tree_02'],
  ['Fern 02', 'Rob Tuytel, Rico Cilliers', PH + 'fern_02'], ['Searsia Lucida', 'James Ray Cock, Jenelle van Heerden', PH + 'searsia_lucida'], ['Wild Rooibos Bush', 'James Ray Cock, Jenelle van Heerden', PH + 'wild_rooibos_bush'],
]
const List = ({ rows }: { rows: [string, string, string][] }) => <ul className="pg-credits">{rows.map(([t, by, url]) => <li key={t}><a href={url}>{t}</a><span>{by}</span><span>CC0</span></li>)}</ul>

/** Whose scans the walls, pillars and ceilings are carved from (scripts/world/carving.mjs), and where. The workshop's own have no page to link to. */
const CARVED = Object.values(CARVING as Record<string, { title: string; author: string; license: string; url?: string; rooms: string[] }>).map((q) => ({ ...q, license: q.license as Piece['license'], rooms: ZONES.filter((z) => q.rooms.includes(z.id)).map((z) => z.name.replace(/^The /, '')) }))

export default async function CreditsPage() {
  const pieces = onView((await publishedContent()).pieces), world = pieces.filter((p) => p.license !== 'Workshop'), own = pieces.filter((p) => p.license === 'Workshop')
  return (
    <div className="pg">
      <Head />
      <main id="main" className="pg-doc">
        <header><h1>Credits and licences</h1><p className="pg-lead">The mountain was made for this museum. The sculpture in it, the surface of its stone, its skies and the land around it were scanned, photographed and surveyed by the people named here, who chose to share them.</p></header>
        <section aria-labelledby="c1"><h2 id="c1">Sculpture</h2>
          <p>Each scan was turned upright, set on a stand and lit. Lighter copies were made for lighter devices, with fewer triangles and smaller pictures. Where a scan also held things that are not part of the work, such as a scale bar, a backdrop, a display wall or open sky, they were cut away, and the gaps this left at the back or underneath were closed in plain colour. The carving itself was not altered. Works marked CC BY 4.0 ask to be credited, and these lines are their credit.</p>
          <ul className="pg-credits">{world.map((p) => { const s = sourceLink(p), l = licenceUrl(p.license); return <li key={p.id}>{s ? <a href={s}>{p.title}</a> : <b>{p.title}</b>}<span>{p.credit}</span><span>{l ? <a href={l}>{p.license}</a> : p.license}</span></li> })}</ul></section>
        {own.length > 0 && <section aria-labelledby="c2"><h2 id="c2">The workshop’s own pieces</h2><p>{own.length} scans supplied by the workshop: {own.map((p) => p.title).join(', ')}.</p></section>}
        <section aria-labelledby="c10"><h2 id="c10">The carving of the rooms</h2><p>The figures, stories and creepers on the walls, pillars and ceilings are taken from scans of real carving. They were flattened, joined end to end and worn, and cut anew into the stone of this museum. Sixteen of them are the great panels of the Gallery of Reliefs, and the colossus is one of them made large. The dancer who comes out of the rock in the Workshop is one of those on the column base from Gujarat; her broken foot was made good. The White Gallery’s creeper, leaves, irises and garden plants in white marble and its flowers and borders of coloured stone come from no scan: they were drawn for this museum after Mughal work. Three more kinds of carving were drawn here and are taken from no scan: the creeper with flowers beside the great stair of the Descent, the pond at night, with its lilies, lotuses and geese, on the outer wall of the Court of the Moon, and the climbing creepers on the posts round the pool, in the Star Chamber, the Court of the Colossus, the Gallery of Reliefs, the Court of the Morning and the great court. The elephants, horses and grooms that walk round the foot of the Court’s wall follow the wall at Hampi, their details drawn for this museum; the bulls, lions and geese among them were drawn too, after the plinths of old temples.</p>
          <ul className="pg-credits">{CARVED.map((q) => <li key={q.url ?? q.title}>{q.url ? <a href={q.url}>{q.title}</a> : <b>{q.title}</b>}<span>{q.author}. {q.rooms.length > 4 ? `${q.rooms.slice(0, 3).join(', ')} and ${q.rooms.length - 3} more rooms` : q.rooms.join(', ')}</span><span>{licenceUrl(q.license) ? <a href={licenceUrl(q.license)!}>{q.license}</a> : q.license}</span></li>)}</ul></section>
        <section aria-labelledby="c3"><h2 id="c3">Stone and timber</h2><List rows={STONE} /></section>
        <section aria-labelledby="c11"><h2 id="c11">Boulders and plants</h2><List rows={WILD} /></section>
        <section aria-labelledby="c4"><h2 id="c4">Skies</h2><List rows={SKY} /></section>
        <section aria-labelledby="c5"><h2 id="c5">The land</h2><p>The canyon country around the palace is a real place: seventeen kilometres of the Zion area in Utah, from the 3D Elevation Program. 3DEP data courtesy of the U.S. Geological Survey, read through the <a href="https://registry.opendata.aws/terrain-tiles/">Terrain Tiles</a> open data set.</p></section>
        <section aria-labelledby="c7"><h2 id="c7">The games</h2><p>The world map is made with <a href="https://www.naturalearthdata.com">Natural Earth</a>, which is in the public domain. Most of its places come from <a href="https://www.wikidata.org">Wikidata</a>, CC0. The fragments in Mend were cut on a computer from scans released under CC0. The works themselves are not broken this way.</p></section>
        <section aria-labelledby="c6"><h2 id="c6">Lettering and software</h2><p><a href="https://fonts.google.com/specimen/Cormorant+Garamond">Cormorant Garamond</a> by Christian Thalmann, <a href="https://fonts.google.com/specimen/Inter">Inter</a> by Rasmus Andersson and <a href="https://fonts.google.com/specimen/Marcellus">Marcellus</a> by Brian J. Bonislawsky, all under the SIL Open Font License. Hindi and Bengali are set in your device’s own letters, or where it has none in <a href="https://fonts.google.com/specimen/Tiro+Devanagari+Hindi">Tiro Devanagari Hindi</a> and <a href="https://fonts.google.com/specimen/Tiro+Bangla">Tiro Bangla</a> by Tiro Typeworks, <a href="https://fonts.google.com/specimen/Mukta">Mukta</a> by Ek Type and <a href="https://fonts.google.com/specimen/Hind+Siliguri">Hind Siliguri</a> by Indian Type Foundry, under the same licence. Drawn with <a href="https://threejs.org">three.js</a> and decoded with <a href="https://meshoptimizer.org">meshoptimizer</a>, both under the MIT licence.</p></section>
        <section aria-labelledby="c9"><h2 id="c9">The demonstrations</h2><p>What is said about Agra’s marble inlay comes from <a href="https://www.gia.edu/gems-gemology/fall-2019-era-of-the-taj-mahal-and-mughals">Gems &amp; Gemology</a>, <a href="https://artsandculture.google.com/story/HgUhBzMmLJ-aKQ">Stone Crafts of Agra</a> on Google Arts &amp; Culture, <a href="https://www.core77.com/posts/25995/Ancient-Crafts-The-Stone-Inlays-of-the-Taj-Mahal">Core77</a>, <a href="https://agramarblecrafts.com/how-marble-inlay-products-are-made-marble-inlay-technique/">Agra Marble Crafts</a> and <a href="https://www.outlooktraveller.com/explore/culture/parchin-kari-mughals-gem-studded-legacy-in-agra">Outlook Traveller</a>. Gold set in jade follows <a href="https://collections.vam.ac.uk/item/O94134/">an object in the Victoria and Albert Museum</a>. The tools and hands are simplified.</p></section>
        <section aria-labelledby="c8"><h2 id="c8">Sound</h2><p>The water, wind, footsteps, birds and bell were generated with <a href="https://elevenlabs.io">ElevenLabs</a> for this museum. None of them was recorded at a real place. The remaining tools are made by the browser as you listen.</p></section>
      </main>
      <Foot />
    </div>
  )
}
