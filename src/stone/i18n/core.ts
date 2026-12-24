/** Languages without React or the browser: used by the page, the printed guide and the tests. */
import type { FilmStop } from '../content/types'
import { STATIONS, ZONES, type ZoneId } from '../world/plan'
import { en, type Dict, type Key } from './en'

export type Lang = 'en' | 'hi' | 'bn'
export type AltLang = Exclude<Lang, 'en'>
export interface Words {
  text: Dict
  rooms: Record<ZoneId, { name: string; line: string; about: string }>
  /** By station id. */
  stations: Record<string, { name: string; line: string }>
  /** The film's lines, by their English. A line a curator has changed has no translation and stays as written. */
  film: Record<string, string>
  /** A work's title, text, place, date and stone, by their English; a label a curator has changed stays as written. */
  works: Record<string, string>
}
/** The words of a work's label. */
export interface Label { title: string; text: string; place: string; date: string; material: string }
export const LANGS: { id: Lang; native: string; name: string; bcp47: string }[] = [
  { id: 'en', native: 'English', name: 'English', bcp47: 'en-IN' },
  { id: 'hi', native: 'हिन्दी', name: 'Hindi', bcp47: 'hi-IN' },
  { id: 'bn', native: 'বাংলা', name: 'Bengali', bcp47: 'bn-IN' },
]
export const isLang = (v: unknown): v is Lang => v === 'en' || v === 'hi' || v === 'bn'
export const bcp47 = (l: Lang) => LANGS.find((k) => k.id === l)!.bcp47

/** What each room is, for someone who will not see it. Everything here is true of plan.ts. */
const ABOUT: Record<ZoneId, string> = {
  cleft: 'The way in. A winding crack in the rock, eighty-seven metres long and open to the sky, which narrows and turns so that the court stays hidden until the last bend.',
  court: 'A court in the shape of a star, some eighty metres across, cut down into the mountain from the top. A tower thirty-one metres high stands in the middle, joined to the floor it was carved from, in a moat of the same shape. Fourteen openings lead into the gallery that runs round it.',
  sanctum: 'The one room inside the tower, a little over seven metres square, reached by a bridge over the moat. It is lit by a single flame.',
  ring: 'A gallery cut in a circle round the court, six metres wide and as high, three hundred metres once round. On one side openings look into the court; on the other are the doors to the Hall, the Nave, the Workshop, the Bazaar, the White Gallery and the two moon-shaped courts. Four turning stairs lead up.',
  upper: 'The same circle eight metres higher, open to the court between low walls. A bridge of stone on two piers crosses from it to a terrace on the tower, where a small stair goes down to the Sanctum. Two more stairs climb to the Rim.',
  hall: 'A round hall, fifty-four metres across. Sixty-four pillars stand in three rings under a ceiling eleven metres high, which rises to a dome in the middle. Eight shafts let daylight down between them, and eight pierced screens throw their pattern on the floor from the courts on either side. The carving here is from India.',
  nave: 'A long vaulted room with two rows of columns and a stone stupa at the far end, beside which a door leads out to the Quarry. In the evening the sun comes in through a round window over the door and runs the length of the floor. The works come from the lands round India, from Gandhara to Java and China.',
  marble: 'A white gallery bent like a crescent round the court, so that its end is out of sight, lit by a slot in its roof, with stones set in patterns in the floor. It ends in a domed rotunda. The works come from Egypt, western Asia and Europe.',
  workshop: 'A room south-east of the court, thirty-six metres long, entered from the Ambulatory and lit from openings in its roof, with a second door to the Quarry. Six demonstrations stand along its walls, from splitting a block to setting one stone in another. A dancer stands half freed in the rock of the far wall, and at four stages of the work behind Block to figure. She follows a column base carved in Gujarat in the 11th century; her foot, broken off the original, was made good here.',
  bazaar: 'The workshop’s twin on the south-west, the same size, with doors to the White Gallery and the Lotus Court. The workshop’s own collection stands here, all but the Durga in the Sanctum. The market desk stands at its far end.',
  stepwell: 'A well in the shape of a star, sixty metres across, whose five terraces go down to deep water. A broad flight of steps leads down from the south, and small stairs cross on its other faces. A pillared walk runs all round it, with nine cells cut into its wall. A waterfall comes over the cliff on the north side; behind it a turning stair climbs to a ledge above the pool.',
  frieze: 'A gallery bent round the east side of the Descent, sixty-four metres long, lit by a slot in its roof. Both walls are laid out in flat bays, with sixteen great carved panels. The figures are taken from the scans of works in this museum, and each panel names its source.',
  colossus: 'A court open to the sky, thirty-four metres by twenty-eight, entered from the Dark Room, with a long pool before the figure. A seated Buddha fifteen metres high fills a niche in its east wall and faces the evening sun. It is a scan of a Gandharan sculpture enlarged; the original scan sits in the Chaitya hall.',
  star: 'A round room west of the Descent, twenty-four metres across, under a dome carved in rings that close towards an opening at the top. One door leads to the Descent, the other to the Court of the Moon.',
  dawn: 'A court open to the sky on the east side of the Hall of Pillars, bent round it like a crescent moon, with a pool of the same shape and four trees. Doors lead to the Hall, the Ambulatory, the Dark Room and the Colossus.',
  moon: 'The same court mirrored on the west side of the Hall, with its own pool. Doors lead to the Hall, the Ambulatory, the Star Chamber and the rotunda of the White Gallery. Along its outer wall a pond at night is carved: lilies that open only after dark, lotuses that have closed, geese on the water. Over them the moon grows from field to field, from the first sickle to the full.',
  quarry: 'An open yard between the Nave and the Workshop. Blocks of different heights still stand in rows where they were cut round but not taken away, and the rock steps back above them in benches.',
  lotus: 'A small open court between the Bazaar and the White Gallery, with a pool in the shape of an eight-pointed star, a lotus of stone in the middle of it and two trees.',
  cells: 'Nine small rooms in a row in the north-west wall of the walk round the Descent, each a little under three metres wide with a low door and a stand for a single work.',
  ante: 'An eight-sided room between the Gallery of Reliefs and the Court of the Colossus, ten metres across and almost dark, with one small lamp, so that the eyes open before the light of the court.',
  rim: 'A terrace on the edge of the cliff above the court, forty-three metres up, reached by two turning stairs from the Upper Walk. It looks down on the tower and out over the canyon country.',
}
export const ENGLISH: Words = {
  text: en, film: {}, works: {},
  rooms: Object.fromEntries(ZONES.map((z) => [z.id, { name: z.name, line: z.line, about: ABOUT[z.id] }])) as Words['rooms'],
  stations: Object.fromEntries(STATIONS.map((s) => [s.id, { name: s.name, line: s.line }])),
}

export type Vars = Record<string, string | number>
/** Fills in `{n}`. Numbers are written the way the language writes them. */
export const fill = (s: string, vars: Vars | undefined, lang: Lang) => (vars ? s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? (typeof vars[k] === 'number' ? vars[k].toLocaleString(bcp47(lang), { useGrouping: false }) : String(vars[k])) : m)) : s)
export interface Tongue {
  lang: Lang
  t: (k: Key, vars?: Vars) => string
  room: (id: ZoneId) => Words['rooms'][ZoneId]
  station: (id: string) => { name: string; line: string }
  /** A line of the film as the visitor should read and hear it. */
  say: (english: string) => string
  /** A work with its label in the visitor's language, line by line as far as there is one. */
  work: <P extends Label>(p: P) => P
  /** The language a line of a label is shown in, for screen readers. */
  reads: (english: string) => Lang
}
export const tongue = (lang: Lang, w: Words): Tongue => ({
  lang, t: (k, vars) => fill(w.text[k] ?? en[k] ?? k, vars, lang), room: (id) => w.rooms[id] ?? ENGLISH.rooms[id],
  station: (id) => w.stations[id] ?? ENGLISH.stations[id] ?? { name: id, line: '' }, say: (s) => w.film[s] ?? s, reads: (s) => (w.works[s] ? lang : 'en'),
  work: (p) => { const f = (s: string) => w.works[s] ?? s; return { ...p, title: f(p.title), text: f(p.text), place: f(p.place), date: f(p.date), material: f(p.material) } },
})
/** The film's stops with their lines in another language; times do not change. */
export const filmIn = (stops: readonly FilmStop[], w: Tongue): FilmStop[] => stops.map((k) => (k.say ? { ...k, say: w.say(k.say) } : k))
export const WORDS: Record<AltLang, () => Promise<Words>> = { hi: () => import('./hi').then((m) => m.hi), bn: () => import('./bn').then((m) => m.bn) }
export const load = async (l: Lang): Promise<Tongue> => tongue(l, l === 'en' ? ENGLISH : await WORDS[l]())
export type { Dict, Key }
