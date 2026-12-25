/** Languages without React or the browser: used by the page, the printed guide and the tests. */
import type { FilmStop } from '../content/types'
import { settingIn } from '../sutradhar/lines'
import { readScope, type At, type Row } from '../sutradhar/reach'
import { STATIONS, ZONES, type ZoneId } from '../world/plan'
import { en, type Dict, type Key } from './en'
import { LANGUAGES, languageOf, type AltLang, type Lang, type Language } from './languages'
import { house } from './more/house'
import { over } from './over'

export type { AltLang, Lang, Language } from './languages'
/** What the curators wrote for one record in one language; what is not there stays as it is. */
export type Own = Readonly<Partial<Record<'title' | 'text' | 'material' | 'size' | 'time' | 'spelled' | 'from' | 'work' | 'story', string>>>
export interface Words {
  text: Dict
  rooms: Record<ZoneId, { name: string; line: string; about: string }>
  /** By station id. */
  stations: Record<string, { name: string; line: string }>
  /** The film's lines, by their English. A line a curator has changed has no translation and stays as written. */
  film: Record<string, string>
  /** A work's title, text, place, date and stone, by their English; a label a curator has changed stays as written. */
  works: Record<string, string>
  /** Set by the curators: the title and text of single works by their ids, of things of the bazaar by "listings/<id>", and the film's lines in their order. */
  own?: Readonly<Record<string, Own>>
  lines?: Readonly<Record<string, string>>
  /** The words of more/, by their keys: games, demonstrations, bazaar, pages, what is painted on the walls. */
  more?: Record<string, string>
  /** Set by the curators: the figures, and whether the texts are a draft. */
  digits?: string
  draft?: boolean
}
/** The words of a work's label. */
export interface Label { title: string; text: string; place: string; date: string; material: string }
/** The languages a visitor may choose. */
export const LANGS: (Language & { id: Lang; bcp47: string })[] = LANGUAGES.filter((l) => l.shown).map((l) => ({ ...l, bcp47: l.tag }))
export const isLang = (v: unknown): v is Lang => LANGS.some((l) => l.id === v)
export const bcp47 = (l: Lang) => languageOf(l).tag

/** What each room is, for someone who will not see it. Everything here is true of plan.ts. */
const ABOUT: Record<ZoneId, string> = {
  cleft: 'The way in. A winding crack in the rock, eighty-seven metres long and open to the sky, which narrows and turns so that the court stays hidden until the last bend.',
  court: 'A court in the shape of a star, some eighty metres across, cut down into the mountain from the top. A tower thirty-one metres high stands in the middle, joined to the floor it was carved from, in a moat of the same shape. Fourteen openings lead into the gallery that runs round it.',
  sanctum: 'The one room inside the tower, a little over seven metres square, reached by a bridge over the moat. It is lit by a few small flames.',
  ring: 'A gallery cut in a circle round the court, six metres wide and as high, three hundred metres once round. On one side openings look into the court; on the other are the doors to the Hall, the Nave, the Workshop, the Bazaar, the White Gallery and the two moon-shaped courts. Four turning stairs lead up.',
  upper: 'The same circle eight metres higher, open to the court between low walls. A bridge of stone on two piers crosses from it to a terrace on the tower, where a small stair goes down to the Sanctum. Two more stairs climb to the Rim.',
  hall: 'A round hall, fifty-four metres across. Sixty-four pillars stand in three rings under a ceiling eleven metres high, which rises to a dome in the middle. Eight shafts let daylight down between them, and eight pierced screens throw their pattern on the floor from the courts on either side. The carving here is from India.',
  nave: 'A long vaulted room with two rows of columns and a stone stupa at the far end, beside which a door leads out to the Quarry. The floor is polished black stone. In the evening the sun comes in through a round window over the door, crosses the whole length of the room and lights the stupa. The works come from the lands round India, from Gandhara to Java and China.',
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
/** A number in the figures the language is read in. They are asked for by name: browsers know the figures of every script, but not every language. */
export const numberIn = (l: Lang, n: number, o?: Intl.NumberFormatOptions, digits = languageOf(l).digits) => n.toLocaleString(`en-IN-u-nu-${digits}`, o)
const ZERO: Record<string, number> = { beng: 0x9e6, deva: 0x966, mtei: 0xabf0, olck: 0x1c50 }
/** The same for figures inside a text, such as 7:05. */
export const figuresIn = (l: Lang, s: string, digits = languageOf(l).digits) => { const z = ZERO[digits]; return z ? s.replace(/\d/g, (d) => String.fromCodePoint(z + +d)) : s }
/** Fills in `{n}`. Numbers are written the way the language writes them. */
export const fill = (s: string, vars: Vars | undefined, lang: Lang, digits?: string) => (vars ? s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? (typeof vars[k] === 'number' ? numberIn(lang, vars[k], { useGrouping: false }, digits) : String(vars[k])) : m)) : s)
/** The words of one part of more/: `lang` is the language they are in, which is English as long as there are no others. */
export type Part<D> = ((k: keyof D & string, vars?: Vars) => string) & { lang: Lang }
export interface Tongue {
  lang: Lang
  dir: 'ltr' | 'rtl'
  /** The museum's name. */
  site: string
  t: (k: Key, vars?: Vars) => string
  /** Whoever shows a part brings its English along: `const g = part(games)`, then `g('atlas.how')`. */
  part: <D extends Record<string, string>>(english: D) => Part<D>
  room: (id: ZoneId) => Words['rooms'][ZoneId]
  station: (id: string) => { name: string; line: string }
  /** A line of the film as the visitor should read and hear it. */
  say: (english: string) => string
  /** The same, where the lasting name of the line is known: the curators' own goes first. */
  sayAs: (id: string | undefined, english: string) => string
  /** A work with its label in the visitor's language, line by line as far as there is one. */
  work: <P extends Label>(p: P) => P
  /** What the curators wrote for one work, for "listings/<id>" or for "makers/<id>", in this language. */
  ownOf: (id: string) => Own | undefined
  /** One line of a label. */
  line: (english: string) => string
  /** The language a line of a label is shown in, for screen readers. */
  reads: (english: string, of?: { id: string; title: string }) => Lang
  num: (n: number, o?: Intl.NumberFormatOptions) => string
  figures: (s: string) => string
  /** A length: millimetres, centimetres or metres. */
  length: (n: number, unit: 'mm' | 'cm' | 'm', o?: Intl.NumberFormatOptions) => string
  day: (d: Date, long?: boolean) => string
  /** Whether the museum says that no fluent reader has gone through the texts. */
  draft: boolean
  /** The figures, where a formatter of the browser asks for them. */
  digits: string
}
const UNIT = { mm: 'millimeter', cm: 'centimeter', m: 'meter' } as const
export const tongue = (lang: Lang, w: Words): Tongue => {
  const digits = w.digits ?? languageOf(lang).digits, line = (s: string) => w.works[s] ?? s, own = (k: keyof typeof house) => w.more?.[k] ?? (lang === 'en' ? house[k] : undefined), parts = new Map<object, unknown>(), num = (n: number, o?: Intl.NumberFormatOptions) => numberIn(lang, n, o, digits)
  const mine = (p: object) => ('id' in p ? w.own?.[p.id as string] : undefined)
  return {
    ownOf: (id) => w.own?.[id],
    lang, dir: languageOf(lang).dir, site: own('site.name') ?? house['site.name'], t: (k, vars) => fill(w.text[k] ?? en[k] ?? k, vars, lang, digits), room: (id) => w.rooms[id] ?? ENGLISH.rooms[id],
    part: <D extends Record<string, string>>(english: D) => {
      let p = parts.get(english) as Part<D> | undefined
      if (!p) { const more = w.more; p = Object.assign((k: keyof D & string, vars?: Vars) => (more?.[k] ? fill(more[k], vars, lang, digits) : fill(english[k] ?? k, vars, 'en')), { lang: more && Object.keys(english).some((k) => more[k]) ? lang : 'en' as Lang }); parts.set(english, p) }
      return p
    },
    station: (id) => w.stations[id] ?? ENGLISH.stations[id] ?? { name: id, line: '' }, say: (s) => w.film[s] ?? s, sayAs: (id, s) => (id && w.lines?.[id]) || (w.film[s] ?? s), reads: (s, of) => (w.works[s] || (of && w.own?.[of.id]?.[s === of.title ? 'title' : 'text']) ? lang : 'en'), line,
    work: (p) => ({ ...p, title: mine(p)?.title || line(p.title), text: mine(p)?.text || line(p.text), place: line(p.place), date: line(p.date), material: line(p.material) }),
    draft: w.draft ?? languageOf(lang).draft, digits,
    num, figures: (s) => figuresIn(lang, s, digits),
    // where the words are not there yet, the browser's own are better than English ones
    length: (n, unit, o) => { const s = own(`unit.${unit}`); return s ? s.replace('{n}', num(n, { maximumFractionDigits: 2, ...o })) : n.toLocaleString(bcp47(lang), { style: 'unit', unit: UNIT[unit], maximumFractionDigits: 2, ...o }) },
    day: (d, long = true) => { const s = own(long ? 'date.long' : 'date.short'), month = own(`month.${d.getMonth() + 1}` as keyof typeof house); return s && month ? fill(s, { day: d.getDate(), month, year: d.getFullYear() }, lang, digits) : d.toLocaleDateString(bcp47(lang), { day: 'numeric', month: 'long', ...(long ? { year: 'numeric' } : {}) }) },
  }
}
/** A name spelled for another language of the same script is spelled for this one too. */
const inScript = (lang: string | null | undefined, of: (lang: string) => string) => { const mine = LANGUAGES.find((l) => l.id === lang); if (!mine || lang === 'en') return ''; for (const l of LANGUAGES) if (l.script === mine.script && l.id !== lang) { const s = of(l.id); if (s) return s } return '' }
/** Which of a record's texts the curators can write in one language, by the group of the lines and the kind of the record. */
const WRITTEN = {
  works: ['sculptures', (r: readonly Row[], at: At): Own => ({ title: settingIn(r, 'works', 'title', at), text: settingIn(r, 'works', 'text', at) })],
  bazaar: ['listings', (r: readonly Row[], at: At): Own => ({ title: settingIn(r, 'bazaar', 'title', at), text: settingIn(r, 'bazaar', 'text', at), material: settingIn(r, 'bazaar', 'material', at), size: settingIn(r, 'bazaar', 'size', at), time: settingIn(r, 'bazaar', 'time', at) })],
  makers: ['makers', (r: readonly Row[], at: At): Own => ({ spelled: settingIn(r, 'makers', 'spelled', at) || inScript(at.lang, (lang) => settingIn(r, 'makers', 'spelled', { ...at, lang })), from: settingIn(r, 'makers', 'from', at), work: settingIn(r, 'makers', 'work', at), story: settingIn(r, 'makers', 'story', at) })],
} as const
const WRITTEN_KEY = /^(?:(works|bazaar)\.(?:title|text|material|size|time)|(makers)\.\w+)$/
/** The words with those of the curators laid over them (Sutradhar): buttons, menus, hints, the rooms and the figures; the very same when they set none. */
export function relaid(w: Words, rows: readonly Row[], lang: Lang, exhibition?: string): Words {
  const mine = rows.filter((r) => /^(words\.|rooms\.|languages\.|(works|bazaar)\.(title|text|material|size|time)$|makers\.|walks\.filmLines$)/.test(r.key)); if (!mine.length) return w
  const out: Words = { ...w }, text: Record<string, string> = {}, more: Record<string, string> = {}
  for (const key of new Set(mine.flatMap((r) => (r.key.startsWith('words.') ? [r.key.slice(6)] : [])))) { const v = settingIn(rows, 'words', key, { lang, exhibition }); if (v) (key in en ? text : more)[key] = v }
  if (Object.keys(text).length) out.text = { ...w.text, ...text }
  if (Object.keys(more).length) out.more = { ...w.more, ...more }
  if (mine.some((r) => /^rooms\.(name|line|about)$/.test(r.key))) out.rooms = Object.fromEntries(ZONES.map(({ id }) => {
    const at = { room: id, lang, exhibition }, was = w.rooms[id] ?? ENGLISH.rooms[id]
    return [id, { name: settingIn(rows, 'rooms', 'name', at) || was.name, line: settingIn(rows, 'rooms', 'line', at) || was.line, about: settingIn(rows, 'rooms', 'about', at) || was.about }]
  })) as Words['rooms']
  const own: Record<string, Own> = {}
  for (const r of mine) {
    const k = WRITTEN_KEY.exec(r.key), g = (k?.[1] ?? k?.[2]) as keyof typeof WRITTEN | undefined, work = readScope(r.scope)?.work; if (!g || !work || work.type !== WRITTEN[g][0]) continue
    own[g === 'works' ? work.id : `${work.type}/${work.id}`] ??= WRITTEN[g][1](rows, { work, lang, exhibition })
  }
  if (Object.keys(own).length) out.own = own
  const film = settingIn(rows, 'walks', 'filmLines', { lang, exhibition }); if (Object.keys(film).length) out.lines = film
  if (settingIn(rows, 'languages', 'digits', { lang, exhibition }) === 'latn') out.digits = 'latn'
  const state = settingIn(rows, 'languages', 'state', { lang, exhibition }); if (state !== 'made') out.draft = state === 'draft'
  return out
}
/** Those the curators offer, in their order; English is always one of them. */
export function langsOffered(rows: readonly Row[], exhibition?: string) {
  const only = settingIn(rows, 'languages', 'list', { exhibition }); if (!only.length) return LANGS
  const some = only.flatMap((id) => LANGS.filter((l) => l.id === id)); return some.some((l) => l.id === 'en') ? some : [LANGS[0], ...some]
}
/** A room's name inside a sentence. */
export const roomIn = (w: Tongue, id: ZoneId) => (w.lang === 'en' ? w.room(id).name.replace(/^The /, 'the ') : w.room(id).name)
/** The film's stops with their lines in another language; times do not change. */
export const filmIn = (stops: readonly FilmStop[], w: Tongue): FilmStop[] => stops.map((k) => (k.say ? { ...k, say: w.sayAs(k.id, k.say) } : k))

/** The two that were here first have their words in files of their own; what words/ holds for them wins. */
const FIRST: Partial<Record<Lang, () => Promise<Words>>> = { hi: () => import('./hi').then((m) => m.hi), bn: () => import('./bn').then((m) => m.bn) }
/** words/<language>.json, as scripts/words/take-in.mjs writes it. */
async function read(id: AltLang): Promise<Words> {
  const [file, first] = await Promise.all([import(`./words/${id}.json`) as Promise<{ default: Partial<Words> }>, FIRST[id]?.()]), w = file.default
  return over({ text: {}, rooms: {}, stations: {}, film: {}, works: {}, ...first } as Words, w)
}
/** Only the languages that are shown. */
export const WORDS = Object.fromEntries(LANGS.flatMap((l) => (l.id === 'en' ? [] : [[l.id, () => read(l.id as AltLang)]]))) as Record<AltLang, () => Promise<Words>>
export const wordsOf = async (l: Lang): Promise<Words> => (l === 'en' ? ENGLISH : WORDS[l]())
export const load = async (l: Lang): Promise<Tongue> => tongue(l, await wordsOf(l))
export type { Dict, Key }
