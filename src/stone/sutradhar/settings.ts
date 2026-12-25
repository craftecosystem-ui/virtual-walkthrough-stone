/**
 * What this museum lets its curators set in Sutradhar beyond its records (docs/MUSEUM-SIDE.md there): each line is a value
 * of its own in `sd_values`, with the key `<group>.<field>`, which is also its id in Sutradhar's ledger. This list is the only
 * one: the server sends what is in it, the page takes what is in it, and Sutradhar's screens are made from it.
 *
 *   setting('walking', 'eyes')                       the curators' value where the visitor is now, or `built`
 *   setting('rooms', 'lamps', { room: 'hall' })      the same for another place
 *
 * `built` is always what the museum does without Sutradhar, so with nothing set nothing is different; what costs anything at
 * all asks `touched()` first. What a visitor has chosen on this device goes before all of it. Every line can be set for the
 * museum and for one exhibition; what else it can be set for is in REACH, and only what the code that reads it really asks for
 * may stand there. No module may read a setting while it loads: the values come with the page (ui/StoneClient.tsx) and, with a
 * curator's drafts in them, with the content (tests/unit/sutradhar-settings.test.ts).
 */
import { nearest, readScope, type At, type Row } from './reach'

interface Words { label: string; help?: string; says?: string }
export type Field<T> = Words & { built: T } & (
  | { kind: 'number'; min: number; max: number; step: number; unit?: string }
  | { kind: 'switch' }
  | { kind: 'choice'; options: readonly (readonly [string, string])[] }
  | { kind: 'text'; most: number; long?: boolean }
  | { kind: 'picture' }
  | { kind: 'sound' }
  | { kind: 'colour' }
  /** A day, like 2027-01-31. */
  | { kind: 'date' }
  /** An address on the web, or of a page of this museum. */
  | { kind: 'link' }
  /** [x, y, z] in metres. */
  | { kind: 'point' }
  /** Which of these, and in what order. */
  | { kind: 'list'; options: readonly (readonly [string, string])[]; least?: number }
  /** Short texts, one under the other. */
  | { kind: 'lines'; most: number; longest: number }
)
const num = (label: string, built: number, [min, max, step]: readonly [number, number, number], o: { unit?: string; help?: string } = {}): Field<number> => ({ kind: 'number', label, built, min, max, step, ...o })
const yes = (label: string, built: boolean, help?: string): Field<boolean> => ({ kind: 'switch', label, built, ...(help ? { help } : {}) })
const one = <T extends string>(label: string, built: NoInfer<T>, options: readonly (readonly [T, string])[], help?: string): Field<T> => ({ kind: 'choice', label, built, options, ...(help ? { help } : {}) })
const words = (label: string, most: number, says: string, long = false): Field<string> => ({ kind: 'text', label, built: '', most, says, ...(long ? { long } : {}) })
const picture = (label: string, says: string): Field<string> => ({ kind: 'picture', label, built: '', says })
const bare = (kind: 'date' | 'link' | 'sound' | 'colour', label: string, says: string, help?: string): Field<string> => ({ kind, label, built: '', says, ...(help ? { help } : {}) })
const list = (label: string, options: readonly (readonly [string, string])[], says: string, help?: string): Field<readonly string[]> => ({ kind: 'list', label, built: [], options, says, ...(help ? { help } : {}) })
const lines = (label: string, most: number, longest: number, says: string, help?: string): Field<readonly string[]> => ({ kind: 'lines', label, built: [], most, longest, says, ...(help ? { help } : {}) })
const point = (label: string, says: string, help?: string): Field<readonly number[]> => ({ kind: 'point', label, built: [], says, ...(help ? { help } : {}) })
/** Times what was made. */
const TIMES = 'Of what the museum was made with, which is 1.'

/** Warmer and whiter, one word for all of them. */
const WARM = 'Below 0 whiter, above 0 more golden. 0: as made.'
const HOUR = [['day', 'Day'], ['gold', 'Evening'], ['night', 'Night']] as const

export const SETTINGS = {
  rooms: { name: 'Rooms', heading: 'Rooms', fields: {
    light: num('Brightness of the room', 1, [0.4, 2, 0.05], { help: `Sun, sky and lamps on its stone and its works together. ${TIMES}` }),
    exposure: num('Exposure of the picture', 1, [0.5, 2, 0.05], { help: `How far the eye opens for whoever stands there, for what is seen through its doors too. ${TIMES}` }),
    colour: num('Warmth of the picture', 0, [-1, 1, 0.1], { help: WARM }),
    haze: num('Haze', 1, [0, 5, 0.1], { help: `In the distance, seen from there. It begins forty metres away, so it shows only in the open. ${TIMES}` }),
    lamps: num('Strength of the lamps on the works', 1, [0, 2, 0.05], { help: `0: off. ${TIMES}` }),
    lampsWarmth: num('Warmth of the lamps on the works', 0, [-1, 1, 0.1], { help: WARM }),
    decorLamps: num('Strength of the oil lamps', 1, [0, 2, 0.05], { help: `Their light on the stone. ${TIMES}` }),
    sounds: num('Loudness of the room’s own sounds', 1, [0, 2, 0.05], { help: `Water, flames, crickets and wind. ${TIMES}` }),
    echo: num('Echo of the room', 1, [0, 1.5, 0.05], { help: TIMES }),
  } },
  sky: { name: 'Sky and weather', heading: 'Sky and weather', fields: {
    sun: num('Strength of the direct sun and moon', 1, [0.3, 1.6, 0.05], { help: TIMES }),
    sunset: num('Colour of the evening sun', 1, [0, 1.6, 0.05], { help: `0: no colour of its own. ${TIMES}` }),
    night: num('Light of the night', 1, [0.6, 2.5, 0.05], { help: `Of the moon and the night sky on what is outside. The lamps stay. ${TIMES}` }),
    moon: num('Size of the moon', 1, [0.3, 1.6, 0.05], { help: `Its light stays the same. ${TIMES}` }),
    moonPhase: one('Phase of the moon', 'made', [['made', 'Nearly full'], ['tonight', 'As it is tonight']], 'Its light on the stone stays the same.'),
    rain: yes('Visitors may choose rain', true),
    rainStrength: num('Strength of the rain', 1, [0.3, 1, 0.05], { help: 'Of a full downpour, which is 1.' }),
    hourChoice: yes('Visitors may choose the hour', true, 'Off: the museum follows the clock, or the opening hour.'),
    hours: list('Hours to choose from', HOUR, 'all three'),
    place: yes('The visitor’s own place, by permission', true, 'The device asks first. The place stays on the device.'),
    home: one('Place whose sun is shown when none is known', 'clock', [['clock', 'The chief city of the visitor’s time zone'], ['kolkata', 'Kolkata'], ['delhi', 'New Delhi'], ['mumbai', 'Mumbai'], ['chennai', 'Chennai'], ['jaipur', 'Jaipur'], ['guwahati', 'Guwahati'], ['bhubaneswar', 'Bhubaneswar'], ['srinagar', 'Srinagar']]),
  } },
  walking: { name: 'Walking', heading: 'Walking', fields: {
    speed: num('Speed of walking', 3.1, [0.6, 4, 0.05], { unit: 'm/s' }),
    run: num('Speed of running', 5.9, [1, 8, 0.1], { unit: 'm/s', help: 'With the shift key, or the stick pushed to its edge.' }),
    eyes: num('Height of the eyes', 1.66, [1.1, 1.74, 0.01], { unit: 'm', help: 'Lower: as a child, or from a wheelchair.' }),
    soft: num('Softness of turning', 1, [0.3, 4, 0.1], { help: `How slowly the view follows the hand. ${TIMES}` }),
    click: yes('A click on the floor walks there', true),
    ripple: yes('Ripples where one clicked', true),
    look: num('Speed of looking round', 1, [0.4, 2.5, 0.1], { help: `With the mouse, a finger or a gamepad. ${TIMES}` }),
    turnKeys: num('Speed of turning with the arrow keys', 1.6, [0.5, 3, 0.1], { unit: 'radians a second' }),
    wide: num('How much one sees at once', 60, [45, 75, 1], { unit: '°', help: 'From top to bottom, on foot. Above 65 things at the edge look stretched.' }),
    jump: yes('Jumping', true),
    swim: yes('Swimming and diving', true, 'Off: who steps into deep water stands on the bank again.'),
    ride: num('Speed of the rise to a high place', 1, [0.3, 3, 0.1], { help: TIMES }),
    still: yes('Less movement from the start', false, 'Each visitor can change it in Help. A device that asks for it always gets it.'),
    touch: yes('The stick on a telephone', true, 'Without it one walks by touching the floor.'),
    buzz: yes('Trembling of the telephone', true),
    headsetTurn: one('Turning in a headset', 'steps', [['steps', 'In steps'], ['smooth', 'Smoothly']], 'In steps is easier on the stomach.'),
  } },
  quality: { name: 'Quality', heading: 'Quality', fields: {
    start: one('Quality at the start', 'auto', [['auto', 'What the device can do'], ['low', 'Low'], ['medium', 'Medium'], ['high', 'High']], 'Never more than the device can do. A visitor’s own choice goes first.'),
    startPhone: one('Quality at the start on telephones', 'auto', [['auto', 'What the device can do'], ['low', 'Low'], ['medium', 'Medium']], 'Never more than the device can do. A visitor’s own choice goes first.'),
    finest: yes('Ultra can be chosen', true),
    mirrors: yes('Mirrors in the water', true, 'Low has none.'),
    glow: num('Glow of bright things', 1, [0, 3, 0.1], { help: TIMES }),
    sharp: num('Sharpness', 1, [0.6, 1.5, 0.05], { help: `Dots drawn for each dot of the page, at most as many as the screen has. More is slower. ${TIMES}` }),
    grade: num('Contrast of the picture', 1, [0.8, 1.25, 0.01], { help: TIMES }),
  } },
  sound: { name: 'Sound', heading: 'Sound', fields: {
    on: yes('Sound is on when one enters', true),
    all: num('Loudness of everything', 1, [0, 1.25, 0.05], { help: `On top of this each visitor has a control of their own. ${TIMES}` }),
    steps: num('Footsteps', 1, [0, 2, 0.05], { help: `0: none. ${TIMES}` }),
    water: num('Falling and lapping water', 1, [0, 2, 0.05], { help: TIMES }),
    wind: num('Wind', 1, [0, 2, 0.05], { help: TIMES }),
    birds: num('Birds', 1, [0, 2, 0.05], { help: TIMES }),
    crickets: num('Crickets at night', 1, [0, 2, 0.05], { help: TIMES }),
    rain: num('Rain', 1, [0, 2, 0.05], { help: TIMES }),
    thunder: num('Thunder', 1, [0, 1.5, 0.05], { help: TIMES }),
    work: num('Tools of the workshop', 1, [0, 2, 0.05], { help: TIMES }),
    guide: yes('The film and the guided walk begin with a voice', false, 'The voice of the visitor’s device.'),
    pace: num('Speed of the voice', 1, [0.6, 1.4, 0.05], { help: TIMES }),
    voice: one('Which voice speaks', 'any', [['any', 'The device’s own'], ['female', 'A woman’s, where there is one'], ['male', 'A man’s, where there is one']]),
    captions: yes('What is heard is written, from the start', false, 'Each visitor can change it.'),
    captionStay: num('How long such a line stays', 4, [2, 12, 0.5], { unit: 's' }),
    hush: num('How far rain, thunder and crickets fall while a story is read', 1, [0, 1.5, 0.05], { help: `0: not at all. ${TIMES}` }),
    quietHours: list('Hours without the rooms’ own sounds', HOUR, 'none'),
  } },
}

type All = typeof SETTINGS
export type Group = keyof All
type Fields<G extends Group> = All[G]['fields']
type Of<X> = X extends { built: infer T } ? T : never
type Any = Field<number> | Field<boolean> | Field<string> | Field<readonly string[]> | Field<readonly number[]>
type Name = { [G in Group]: `${G}.${keyof Fields<G> & string}` }[Group]
export type Reach = 'room' | 'work' | 'lang' | 'hour' | 'quality'

/** What else than the museum and an exhibition a line can be set for. */
export const REACH: Partial<Record<Name, readonly Reach[]>> = {
  'rooms.light': ['room', 'hour'], 'rooms.exposure': ['room', 'hour', 'quality'], 'rooms.colour': ['room', 'hour'], 'rooms.haze': ['room', 'hour'], 'rooms.lamps': ['room', 'work', 'hour'], 'rooms.lampsWarmth': ['room', 'work', 'hour'], 'rooms.decorLamps': ['room', 'hour'],
  'rooms.sounds': ['room', 'hour'], 'rooms.echo': ['room'],
  'sky.sun': ['hour'],
  'walking.swim': ['room'],
  // each level is made up once, when the museum opens, so these are read for it
  'quality.mirrors': ['quality'], 'quality.glow': ['quality'], 'quality.sharp': ['quality'], 'quality.grade': ['quality'],
  'sound.steps': ['room'], 'sound.water': ['hour'], 'sound.wind': ['hour'], 'sound.birds': ['hour'], 'sound.crickets': ['hour'], 'sound.rain': ['hour'], 'sound.thunder': ['hour'],
  'sound.pace': ['lang'], 'sound.voice': ['lang'],
}

/** Lines that belong to one work, room or stop and mean nothing for the whole museum. */
export const ONLY: ReadonlySet<string> = new Set<Name>([])

/** Every line by its key. */
export const LINES: ReadonlyMap<string, Any> = new Map(Object.entries(SETTINGS).flatMap(([g, { fields }]) => Object.entries(fields as unknown as Record<string, Any>).map(([f, x]) => [`${g}.${f}`, x] as const)))

/** What is wrong with a value, in a sentence for the curator; null: nothing. */
export function wrong(f: Any, v: unknown): string | null {
  switch (f.kind) {
    case 'number': return typeof v === 'number' && v >= f.min && v <= f.max ? null : `“${f.label}” is a number from ${f.min} to ${f.max}.`
    case 'switch': return typeof v === 'boolean' ? null : `“${f.label}” is on or off.`
    case 'choice': return f.options.some(([o]) => o === v) ? null : `“${f.label}” is one of: ${f.options.map(([, l]) => l).join(', ')}.`
    case 'text': return typeof v === 'string' && v.length <= f.most ? null : `“${f.label}” has at most ${f.most} letters.`
    // of this website, or by https: search engines and messengers fetch it
    case 'picture': case 'sound': return typeof v === 'string' && v.length <= 500 && (v === '' || /^(\/(?!\/)|https:\/\/)[^\s"'<>\\]+$/.test(v)) ? null : `“${f.label}” is a ${f.kind === 'sound' ? 'recording' : 'picture'} of the museum’s files.`
    case 'colour': return typeof v === 'string' && /^(#[0-9a-f]{6})?$/i.test(v) ? null : `“${f.label}” is a colour, like #c08040.`
    case 'date': return typeof v === 'string' && (v === '' || (/^\d{4}-\d\d-\d\d$/.test(v) && new Date(`${v}T00:00:00Z`).toJSON()?.startsWith(v))) ? null : `“${f.label}” is a day, like 2027-01-31.`
    case 'link': return typeof v === 'string' && v.length <= 500 && (v === '' || /^(\/(?!\/)|https:\/\/)[^\s"'<>\\]+$/.test(v)) ? null : `“${f.label}” is an address that begins with https://.`
    case 'point': return Array.isArray(v) && (v.length === 0 || v.length === 3) && v.every((x) => typeof x === 'number' && Math.abs(x) < 1000) ? null : `“${f.label}” is three numbers, in metres.`
    case 'list': return Array.isArray(v) && v.length >= (f.least ?? 0) && new Set(v).size === v.length && v.every((x) => f.options.some(([o]) => o === x)) ? null : `“${f.label}” is ${f.least ? `at least ${f.least}` : 'any'} of: ${f.options.map(([, l]) => l).join(', ')}.`
    case 'lines': return Array.isArray(v) && v.length <= f.most && v.every((x) => typeof x === 'string' && x.length <= f.longest) ? null : `“${f.label}” is at most ${f.most} lines of ${f.longest} letters.`
  }
}
/** Only what this museum reads and can use; what is wrong counts as not set, and the next nearest holds. undefined: nothing. */
export function cleanRows(raw: unknown): Row[] | undefined {
  if (!Array.isArray(raw)) return undefined
  const out = (raw as Partial<Row>[]).flatMap((r) => {
    if (!r || typeof r !== 'object' || typeof r.scope !== 'string' || typeof r.key !== 'string' || r.json === undefined || r.json === null) return []
    const f = LINES.get(r.key), at = readScope(r.scope)
    if (!f || !at || wrong(f, r.json) || Object.keys(at).some((k) => k !== 'exhibition' && !REACH[r.key as Name]?.includes(k as Reach)) || (ONLY.has(r.key) && !at.room && !at.work)) return []
    return [{ scope: r.scope, key: r.key, json: r.json }]
  })
  return out.length ? out : undefined
}

let rows: readonly Row[] = []
/** Whether anything is set at all. Without it nothing is asked for, multiplied or copied. */
export const touched = () => rows.length > 0
let here: At = {}
let turn = 0
const found = new Map<string, unknown>()
/** What the page brought, and again what came with the content. */
export function hold(v: readonly Row[] | undefined) {
  rows = v ?? []
  found.clear()
  turn++
}
/** Where the visitor is now: the scene says so whenever it changes. */
export function stand(at: At) {
  if (!Object.entries(at).some(([k, v]) => here[k as keyof At] !== v)) return
  here = { ...here, ...at }
  if (!rows.length) return
  found.clear()
  turn++
}
export const held = (): readonly Row[] => rows
/** Another number each time a setting without a place of its own may have become another. */
export const settingsTurn = () => turn
/** The same from rows of one's own, for the server: everything about the place is said. */
export function settingIn<G extends Group, F extends keyof Fields<G> & string>(from: readonly Row[], group: G, field: F, at: At): Of<Fields<G>[F]> {
  return (nearest(from, `${group}.${field}`, at)?.json ?? (SETTINGS[group].fields as unknown as Record<string, Any>)[field].built) as Of<Fields<G>[F]>
}
export function setting<G extends Group, F extends keyof Fields<G> & string>(group: G, field: F, at?: At): Of<Fields<G>[F]> {
  const built = (SETTINGS[group].fields as unknown as Record<string, Any>)[field].built
  if (!rows.length) return built as Of<Fields<G>[F]>
  const key = `${group}.${field}`
  if (at) return (nearest(rows, key, { ...here, ...at })?.json ?? built) as Of<Fields<G>[F]>
  if (!found.has(key)) found.set(key, nearest(rows, key, here)?.json ?? built)
  return found.get(key) as Of<Fields<G>[F]>
}
