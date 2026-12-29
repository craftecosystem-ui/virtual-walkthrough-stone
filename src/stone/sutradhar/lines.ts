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
import { LANGUAGES } from '../i18n/languages'
import { stopId, STOPS } from '../tour/route'
import { ZONES } from '../world/plan'
import { nearest, readScope, type At, type Row } from './reach'

interface Words { label: string; help?: string; says?: string }
export type Field<T> = Words & { built: T } & (
  | { kind: 'number'; min: number; max: number; step: number; unit?: string; /** 0, or at least this */ least?: number }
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
  /** [x, y] of a picture, each 0 to 1 from its left and its top, to three places; null: as made. */
  | { kind: 'spot' }
  /** Which of these, and in what order; none: as made. */
  | { kind: 'list'; options: readonly (readonly [string, string])[]; least?: number }
  /** Short texts, one under the other. */
  | { kind: 'lines'; most: number; longest: number }
  /** Lasting names, each with a text. */
  | { kind: 'pairs'; most: number; longest: number }
)
const num = (label: string, built: number, [min, max, step]: readonly [number, number, number], o: { unit?: string; help?: string; least?: number } = {}): Field<number> => ({ kind: 'number', label, built, min, max, step, ...o })
const yes = (label: string, built: boolean, help?: string): Field<boolean> => ({ kind: 'switch', label, built, ...(help ? { help } : {}) })
const one = <T extends string>(label: string, built: NoInfer<T>, options: readonly (readonly [T, string])[], help?: string): Field<T> => ({ kind: 'choice', label, built, options, ...(help ? { help } : {}) })
const words = (label: string, most: number, says: string, long = false): Field<string> => ({ kind: 'text', label, built: '', most, says, ...(long ? { long } : {}) })
const picture = (label: string, says: string): Field<string> => ({ kind: 'picture', label, built: '', says })
const bare = (kind: 'date' | 'link' | 'sound' | 'colour', label: string, says: string, help?: string): Field<string> => ({ kind, label, built: '', says, ...(help ? { help } : {}) })
const list = (label: string, options: readonly (readonly [string, string])[], says: string, help?: string, least?: number): Field<readonly string[]> => ({ kind: 'list', label, built: [], options, says, ...(help ? { help } : {}), ...(least ? { least } : {}) })
const lines = (label: string, most: number, longest: number, says: string, help?: string): Field<readonly string[]> => ({ kind: 'lines', label, built: [], most, longest, says, ...(help ? { help } : {}) })
const point = (label: string, says: string, help?: string): Field<readonly number[]> => ({ kind: 'point', label, built: [], says, ...(help ? { help } : {}) })
/** Times what was made. */
const TIMES = 'Of what the museum was made with, which is 1.'

/** Warmer and whiter, one word for all of them. */
const WARM = 'Below 0 whiter, above 0 more golden. 0: as made.'
const HOUR = [['day', 'Day'], ['gold', 'Evening'], ['night', 'Night']] as const

/** The ids of things that are not worth bringing along for their names; tests/unit/sutradhar-settings.test.ts holds them against the code. */
const ROOMS = ZONES.map((z) => [z.id, z.name] as const)
/** Whoever comes in passes through these; everything else can be reached without them. */
const THROUGH = ['cleft', 'court', 'ring']
const TONGUES = LANGUAGES.filter((l) => l.shown).map((l) => [l.id, l.name] as const)
const GAMES = [['game-carve', 'Carve'], ['game-hunt', 'The Mason’s Eye'], ['game-mend', 'Mend'], ['game-inlay', 'The Inlay Table'], ['game-atlas', 'Where in the World']] as const
const MAKINGS = [['making-quarry', 'Splitting the rock'], ['making-figure', 'Block to figure'], ['making-jali', 'The pierced screen'], ['making-lathe', 'The turned vessel'], ['making-inlay', 'Stone set in stone'], ['making-gold', 'Gold set in stone']] as const
const SEALS = [...ROOMS, ...MAKINGS, ...GAMES, ['market-desk', 'The Bazaar'] as const]
const WALK = 'Rooms, works and demonstrations by their ids, one under the other, in their order: hall, nandi, making-jali.'

/** The stops of the guided tour by their names; the works by their titles in English. */
const STOP_WORKS: Readonly<Record<string, string>> = { nandi: 'Nandi', durga: 'Durga Slaying Mahisha', 'dancing-ganesha': 'Dancing Ganesha', 'gandhara-buddha': 'Seated Buddha', 'cosmic-buddha': 'Buddha Draped in Robes Portraying the Realms of Existence', 'protective-spirit': 'Saluting Protective Spirit', 'opus-sectile': 'Floor in Cut Marble', elephant: 'Elephant in Openwork', 'temple-wall': 'Outer Wall, Bhoga Nandeeshwara Temple', amaravati: 'Drum Slab from Amaravati', 'sun-stone': 'The Aztec Calendar Stone', 'high-cross': 'High Cross, Drumcliff South' }
const STOP_NAMES = STOPS.map((s) => { const id = stopId(s); return [id, [...ROOMS, ...MAKINGS].find(([k]) => k === id)?.[1] ?? STOP_WORKS[id] ?? id] as const })
type EachStop = Record<`stay.${string}`, Field<number>> & Record<`voice.${string}` | `words.${string}`, Field<string>>
/** Lines of their own for every stop. What is told of a room or a work is set there, and holds here too; only a demonstration has no other line for its words. */
const EACH_STOP = Object.fromEntries(STOP_NAMES.flatMap(([id, name], i): [string, Field<number> | Field<string>][] => [
  [`stay.${id}`, num(`Guided tour, seconds at “${name}”`, 0, [0, 120, 1], { unit: 's', least: 5, help: '0: as made, by the length of its text. Else 5 to 120. A voice that is speaking is heard to its end.' })],
  [`voice.${id}`, bare('sound', `Guided tour, recording at “${name}”`, 'the recording of the room or the work, or the voice of the device', 'Set it for each language. Heard only in the guided tour, before every other recording.')],
  ...('station' in STOPS[i] ? [[`words.${id}`, words(`Guided tour, what is told at “${name}”`, 1200, 'the line of the demonstration', true)] as [string, Field<string>]] : []),
])) as unknown as EachStop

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
    name: words('Name of a room', 60, 'its own name'),
    line: words('The line under its name', 160, 'its own line'),
    about: words('What is told about a room', 1200, 'its own text', true),
    sign: words('What the boards beside its doors say', 40, 'the name of the room they lead to'),
    spoken: bare('sound', 'Recording of what is told about a room', 'the voice of the device', 'Heard in the guided tour. Set it for each language.'),
    closed: list('Rooms closed at present', ROOMS.filter(([id]) => !THROUGH.includes(id)), 'none', 'Nobody comes in, on foot or by the map, and the tour passes them over. The Nine Cells go with the Descent, the Rim with the Upper Walk. For one level of quality: closed on such devices only.'),
    arrive: point('Where one arrives', 'as built', 'When one chooses the room on the map. Where nobody can stand, it is as built.'),
    turn: num('Turned on arriving by', 0, [-180, 180, 5], { unit: '°', help: 'Above 0 to the right.' }),
    order: list('Order of the rooms in lists', ROOMS, 'as one walks', 'On the map, in the panel and on the page to read. Rooms that are not named here follow in their own order.'),
    water: num('Waves on the water', 1, [0, 1, 0.05], { help: `0: like glass. ${TIMES}` }),
    life: yes('Pigeons, birds and fish', true),
  } },
  sky: { name: 'Sky and weather', heading: 'Sky and weather', fields: {
    sun: num('Strength of the direct sun and moon', 1, [0.3, 1.6, 0.05], { help: TIMES }),
    sunset: num('Colour of the evening sun', 1, [0, 1.6, 0.05], { help: `0: no colour of its own. ${TIMES}` }),
    night: num('Light of the night', 1, [0.6, 2.5, 0.05], { help: `Of the moon and the night sky on what is outside. The lamps stay. ${TIMES}` }),
    moon: num('Size of the moon', 1, [0.3, 1.6, 0.05], { help: `Its light stays the same. ${TIMES}` }),
    moonPhase: one('Phase of the moon', 'made', [['made', 'Nearly full'], ['tonight', 'As it is tonight']], 'Its light on the stone stays the same.'),
    clouds: num('Clouds', 0, [0, 1, 0.05], { help: '0: the sky as made. 1: cloud from edge to edge, without sun or moon, and dry.' }),
    rain: yes('Visitors may choose rain', true),
    rainStrength: num('Strength of the rain', 1, [0.3, 1, 0.05], { help: 'Of a full downpour, which is 1. The stone gets wet in a light rain too.' }),
    storm: yes('Visitors may choose a storm', true, 'Only where they may choose rain. It begins when a visitor asks for it, never by itself.'),
    lightning: yes('Lightning in the storm', true, 'Off: no thunder either. Rain, wind and dark cloud stay. How bright a flash is cannot be set: its light and its few pulses are chosen so that they harm nobody.'),
    lightningGap: num('Shortest time between two flashes', 8, [8, 60, 1], { unit: 's', help: 'Up to 17 seconds more, by chance. Never under 8 seconds: flashes that come quickly can harm people.' }),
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
  works: { name: 'Works', heading: 'Works', fields: {
    title: words('Its title in one language', 160, 'the title of the work, translated where the museum has it', false),
    text: words('Its text in one language', 4000, 'the text of the work, translated where the museum has it', true),
    spoken: bare('sound', 'Recording of its text', 'the voice of the device', 'Set it for each language.'),
    lamp: yes('Its lamp', true, 'Off: only the light of the room is on it. Works without a lamp of their own stay as they are.'),
    press: one('What a press on it does', 'panel', [['panel', 'Opens its text'], ['closer', 'Opens it to turn and come very near'], ['none', 'Nothing']]),
    from: bare('date', 'Shown from', 'always', 'The first day, in India.'),
    until: bare('date', 'Shown until', 'always', 'The last day, in India.'),
    order: num('Place in lists', 0, [-50, 50, 1], { help: 'Below 0 it comes earlier, above 0 later.' }),
    related: lines('Works that belong with it', 6, 80, 'none', 'Their ids, one under the other. Its panel leads to them.'),
    sale: bare('link', 'Where it can be bought', 'nowhere, or the bazaar of the museum', 'Its panel gets a button that opens this address.'),
  } },
  walks: { name: 'Walks', heading: 'Guided walks', fields: Object.assign({
    on: yes('Offer the guided tour', true),
    main: list('The guided tour: its stops, and their order', STOP_NAMES, 'as made, all', 'At least two. What is not named is left out. A stop in a closed room is passed over.', 2),
    first: lines('Another walk: its stops', 60, 80, 'none', WALK),
    firstName: words('Another walk: its name', 40, 'it is not offered without a name'),
    second: lines('A second walk: its stops', 60, 80, 'none', WALK),
    secondName: words('A second walk: its name', 40, 'it is not offered without a name'),
    third: lines('A third walk: its stops', 60, 80, 'none', WALK),
    thirdName: words('A third walk: its name', 40, 'it is not offered without a name'),
    views: list('High places to look down from', [['tower', 'Over the tower'], ['well', 'Over the pool']], 'both'),
    aloft: yes('Offer the view from above', true),
    film: yes('Offer the film', true),
    moments: list('Moments shown in the help', [['arrival', 'The flight in'], ['pigeons', 'Pigeons in the court'], ['nave', 'Evening in the Nave'], ['fall', 'Behind the great fall'], ['dive', 'The dive from the ledge'], ['colossus', 'Evening before the Colossus'], ['rim', 'The Rim at sunset']], 'all'),
    photoPlaces: list('Good views for photographs', [['cleft', 'The Cleft'], ['tower', 'The tower at evening'], ['rain', 'Rain in the court'], ['flame', 'One flame'], ['ring', 'Round the tower'], ['upper', 'From the Upper Walk'], ['nave', 'Sun down the Nave'], ['white', 'The White Gallery'], ['pillars', 'Among the pillars'], ['lamp', 'By lamplight'], ['fall', 'The waterfall'], ['dome', 'The ringed dome'], ['morning', 'The moon of water, by day'], ['evening', 'The moon of water, in the evening'], ['quarry', 'Blocks never fetched'], ['lotus', 'The stone lotus'], ['colossus', 'The Colossus'], ['rim', 'From the Rim']], 'all'),
    filmLines: { kind: 'pairs', label: 'The lines of the film in one language', built: {}, most: 80, longest: 240, help: 'Each line has a lasting name, a number for those the museum was made with; the film shows it at the line under “More”. Beside the name stands the line. One that is left in English, or taken away, stays as it was.' } satisfies Field<Readonly<Record<string, string>>>,
    makingFilms: num('Speed of the demonstrations', 1, [0.5, 2, 0.05], { help: `How fast a thing is made before one’s eyes. ${TIMES}` }),
  }, EACH_STOP) },
  games: { name: 'Games', heading: 'Games', fields: {
    on: yes('Games', true),
    order: list('Which games, and their order', GAMES, 'all'),
    makings: list('Which demonstrations, and their order', MAKINGS, 'all'),
    hunt: num('The Mason’s Eye: how many works to find', 5, [3, 10, 1], { help: 'A hunt that has begun keeps its number. The museum’s texts say five: with another number the lines that say so are left out.' }),
    mendHard: num('Mend: how near a piece must come', 1, [0.5, 2, 0.05], { help: `Above 1 it is easier. ${TIMES}` }),
    mendFigures: list('Mend: which figures', [['cycladic-figure', 'Cycladic figure, 7 pieces'], ['octavia', 'Octavia, 9 pieces'], ['mourner', 'Mourner, 10 pieces'], ['gudea', 'Gudea, 12 pieces']], 'all'),
    inlay: list('The Inlay Table: patterns to begin with', [['mughal', 'Mughal'], ['florence', 'Florence'], ['rome', 'Rome']], 'all'),
    carve: num('Carve: depth of one stroke', 1, [0.4, 2, 0.05], { help: TIMES }),
    atlas: num('Where in the World: works in one round', 6, [3, 12, 1], { help: 'Each number has a best result of its own.' }),
    trail: yes('Trail for families and schools', true),
    passport: yes('The passport and its seals', true),
    stamps: list('Seals of the passport', SEALS, 'all'),
  } },
  map: { name: 'Map', heading: 'Map', fields: {
    open: one('Map at the start', 'wide', [['wide', 'Open on wide screens'], ['open', 'Open'], ['closed', 'Closed']]),
    letters: num('Size of the names on the map', 1, [0.7, 1.4, 0.05], { help: `A name that no longer fits is left out. ${TIMES}` }),
    label: words('Short name of a room on the map', 24, 'its own short name'),
    colours: bare('colour', 'Colour of the rooms on the map', 'as made'),
    here: bare('colour', 'Colour of the visitor on the map', 'as made'),
    span: num('How much the small map shows', 88, [40, 160, 4], { unit: 'm' }),
    menu: list('Entries of the side panel, and their order', [['works', 'Works'], ['kept', 'Your favourites'], ['closer', 'Look closely'], ['todo', 'Things to do'], ['eye', 'The Mason’s Eye'], ['passport', 'Your passport'], ['guide', 'Guided tour'], ['aloft', 'Seen from above'], ['trail', 'The trail'], ['film', 'The film'], ['india', 'Map of India'], ['plan', 'The whole plan'], ['light', 'Light and weather'], ['lamp', 'A lamp in the hand'], ['quality', 'Picture quality'], ['map', 'Kind of map'], ['sound', 'Sound'], ['moments', 'Moments'], ['photo', 'Take a photograph'], ['card', 'A card to send'], ['view', 'Save the view'], ['link', 'A link to this place'], ['live', 'Visits together'], ['book', 'Guest book'], ['account', 'Account'], ['headset', 'Headset'], ['exhibitions', 'Other exhibitions']], 'all', 'Help always stays.'),
    side: yes('The side panel', true, 'Off: its button goes; what is in the toolbar stays.'),
    india: yes('Names of places on the map of India in the court', true, 'Off: the land and its outline alone. The outline is the official one and never changes.'),
    hints: yes('Hints after entering', true),
  } },
  home: { name: 'Home page', heading: 'Home page', fields: {
    news: words('Notice above everything', 300, 'none', true),
    newsFrom: bare('date', 'Notice from', 'at once', 'The first day, in India.'),
    newsUntil: bare('date', 'Notice until', 'it is taken away', 'The last day, in India.'),
    newsLink: bare('link', 'The notice leads to', 'nowhere'),
    picture: picture('Picture at the top', 'the tower at evening'),
    film: yes('Film at the top', true, 'Another picture at the top stands there without the film.'),
    sections: list('Sections, and their order', [['about', 'About'], ['spaces', 'Rooms'], ['experience', 'What one can do'], ['visit', 'How to visit'], ['access', 'For everyone'], ['partners', 'Partners'], ['closing', 'The end']], 'all, as made'),
    cards: list('Cards of rooms, and their order', ROOMS, 'all, in their groups'),
    features: list('Cards of what one can do, and their order', [['lookout', 'The lookout'], ['stairs', 'The stairs'], ['dive', 'The dive'], ['floors', 'The two moons of water'], ['sledge', 'The sledge'], ['pattern', 'Patterns of light'], ['inlay', 'Floors of set stones'], ['window', 'The window'], ['beam', 'The beam of the sun'], ['film', 'The film'], ['guide', 'The guided tour'], ['aloft', 'Seen from above'], ['body', 'Swimming'], ['headset', 'Headset'], ['piece', 'One work'], ['new', 'New works'], ['closer', 'Very near'], ['making', 'Demonstrations'], ['game', 'Games'], ['trail', 'The trail'], ['india', 'Map of India'], ['passport', 'Passport'], ['light', 'Hours'], ['rain', 'Rain'], ['weather', 'The weather'], ['moonlight', 'The great moon'], ['lamp', 'The lamp'], ['views', 'Good views'], ['photo', 'Photographs']], 'all, in their groups'),
    tips: list('Tips while the museum loads', [['1', 'Run off the edge of the moat'], ['2', 'Walk behind the great fall'], ['3', 'Press H for every key'], ['4', 'Drag the sun across its sky'], ['5', 'Walk at the pigeons'], ['6', 'Twelve masons’ marks'], ['7', 'Any work opens near by'], ['8', 'The Mason’s Eye']], 'all'),
  } },
  bazaar: { name: 'Bazaar', heading: 'Bazaar', fields: {
    on: yes('The bazaar is open', true, 'Off: its pages say so, and nothing can be asked for or paid.'),
    title: words('The title of a thing in one language', 160, 'its own title, translated where the museum has it'),
    text: words('The text of a thing in one language', 4000, 'its own text, translated where the museum has it', true),
    material: words('The material of a thing in one language', 160, 'its own, translated where the museum has it. Shown once the workshop has confirmed it'),
    size: words('The size of a thing in one language', 160, 'its own, translated where the museum has it. Shown once the workshop has confirmed it'),
    time: words('How long a thing takes, in one language', 160, 'its own, translated where the museum has it'),
    order: num('Place of a thing on the shelf', 0, [-50, 50, 1], { help: 'Below 0 it comes earlier, above 0 later.' }),
    categories: list('Kinds of goods to choose from', [['sculpture', 'Sculpture'], ['vessel', 'Vessels'], ['architecture', 'For buildings'], ['inlay', 'Inlay'], ['gift', 'Gifts'], ['commission', 'Made to order']], 'all', 'The buttons above the shelves. Things of a kind left out stay among all the others.'),
    orders: list('What can be ordered to be made', [['figure', 'A figure'], ['animal', 'An animal'], ['vessel', 'A bowl or vessel'], ['screen', 'A pierced screen'], ['panel', 'A carved panel'], ['tablet', 'A tablet with writing'], ['other', 'Something else']], 'all'),
    stones: list('Stones to choose from', [['sandstone', 'Sandstone'], ['marble', 'Marble'], ['granite', 'Granite'], ['soapstone', 'Soapstone'], ['advise', 'Please advise me']], 'all'),
    finishes: list('Surfaces to choose from', [['tooled', 'Tool marks left showing'], ['smooth', 'Rubbed smooth'], ['polished', 'Polished'], ['advise', 'Please advise me']], 'all'),
    tallest: num('Greatest height that can be ordered', 300, [20, 300, 10], { unit: 'cm' }),
  } },
  makers: { name: 'Makers', heading: 'Makers', fields: {
    spelled: { ...words('The name of a maker in one script', 120, 'the name as it is written at the maker'), help: 'Write it for one language. The others in the same script take it too, as long as they have none of their own: from Hindi also Marathi and Nepali.' } satisfies Field<string>,
    from: words('Where a maker works, in one language', 160, 'as it is written at the maker'),
    work: words('The craft of a maker in one language', 160, 'as it is written at the maker'),
    story: words('The story of a maker in one language', 4000, 'as it is written at the maker', true),
  } },
  visitors: { name: 'Visitors', heading: 'Visitors', fields: {
    comments: yes('Guest book', true, 'Off: nobody sees or writes any. What was written stays kept.'),
    commentsHeld: yes('Entries wait until somebody has read them', true, 'Off: an entry is seen at once. Those of accounts without a proved address wait all the same.'),
    commentsLongest: num('Longest entry', 1000, [100, 1000, 50], { unit: 'letters' }),
    badWords: lines('More words that are masked', 200, 40, 'none', 'Beside the museum’s own list, in the talk of visits together.'),
    enquiries: yes('Enquiries to the bazaar', true, 'Off: things can be looked at, not asked for.'),
    share: yes('Cards and links to send', true),
    photo: yes('Taking photographs', true),
    live: yes('Visits together', true, 'One sees other visitors and can talk.'),
    liveMost: num('How many visitors one sees', 40, [1, 40, 1]),
    school: yes('Visits led by a guide of the museum', true),
    contrast: yes('Strong contrast from the start', false, 'Each visitor can change it in Help.'),
    large: yes('Larger letters from the start', false, 'Each visitor can change it in Help.'),
    labels: yes('Name of the work one stands at', true, 'Each visitor can change it in Help.'),
    counting: yes('Visits are counted', true, 'Off: nothing of a visit is sent or kept.'),
    countingDays: num('Days for which counts are kept', 0, [0, 730, 1], { help: '0: as set in the museum’s own office, 180 to begin with.' }),
  } },
  languages: { name: 'Languages', heading: 'Languages', fields: {
    list: list('Languages in the menu, and their order', TONGUES, 'all', 'English is always there.'),
    start: one('Language at the start', 'en', [...TONGUES, ['device', 'That of the device']] as readonly (readonly [string, string])[], 'A visitor’s own choice, and that of a link, go first.'),
    state: one('State of the texts', 'made', [['made', 'As noted in the museum'], ['draft', 'A draft; the museum says so'], ['read', 'Read by a person']]),
    digits: one('Figures', 'own', [['own', 'As the language is read'], ['latn', '0 1 2 3']]),
  } },
  look: { name: 'Look', heading: 'Look of the panels', fields: {
    accent: bare('colour', 'Colour of buttons and links', 'as made'),
    paper: bare('colour', 'Colour of the panels', 'as made', 'Light enough for dark letters.'),
    ink: bare('colour', 'Colour of the letters', 'as made', 'Strong contrast, when a visitor asks for it, goes before these.'),
    corners: num('Roundness of corners', 1, [0, 3, 0.25], { help: `0: sharp. ${TIMES}` }),
    headings: one('Letters of the headings', 'own', [['own', 'As made'], ['georgia', 'Georgia'], ['plain', 'Plain']], 'In English. Every other language keeps the letters of its own script.'),
    letters: one('Letters of the text', 'own', [['own', 'As made'], ['georgia', 'Georgia'], ['plain', 'Plain']], 'In English. Every other language keeps the letters of its own script.'),
    logo: picture('First logo', 'DC Handicrafts'),
    logoSecond: picture('Second logo', 'IIT Kharagpur'),
  } },
  pictures: { name: 'Pictures', heading: 'Pictures', fields: {
    focus: { kind: 'spot', label: 'What stays in sight when a picture is cut to fit', built: null, says: 'as made, mostly the middle', help: 'From the left and the top of the picture.' } as Field<readonly number[] | null>,
  } },
  search: { name: 'Search engines', heading: 'Search engines and links', fields: {
    title: words('Title', 70, 'the museum’s own title'),
    description: words('Description', 200, 'the museum’s own description', true),
    picture: picture('Picture of a shared link', 'the museum’s own picture'),
    found: yes('Search engines may list the museum', true),
    forward: lines('Old addresses that lead to new ones', 100, 300, 'none', 'One in each line: /old-page /new-page.'),
  } },
  /** Every text of the walk and of the pages, by its key; what they say as made is in settings.ts, which the museum's page does not load. */
  words: { name: 'Words of buttons, menus and hints', heading: 'Words of buttons, menus and hints', fields: {} as Record<string, Field<string>> },
  front: { name: 'Words and pictures of the home page', heading: 'Words and pictures of the home page', fields: {} as Record<string, Field<string>> },
}

type All = typeof SETTINGS
export type Group = keyof All
type Fields<G extends Group> = All[G]['fields']
type Of<X> = X extends { built: infer T } ? T : never
export type Any = Field<number> | Field<boolean> | Field<string> | Field<readonly string[]> | Field<readonly number[]> | Field<readonly number[] | null>
type Name = { [G in Group]: `${G}.${keyof Fields<G> & string}` }[Group]
export type Reach = 'room' | 'work' | 'lang' | 'hour' | 'quality'

/** What else than the museum and an exhibition a line can be set for. */
export const REACH: Partial<Record<Name, readonly Reach[]>> = {
  'rooms.light': ['room', 'hour'], 'rooms.exposure': ['room', 'hour', 'quality'], 'rooms.colour': ['room', 'hour'], 'rooms.haze': ['room', 'hour'], 'rooms.lamps': ['room', 'work', 'hour'], 'rooms.lampsWarmth': ['room', 'work', 'hour'], 'rooms.decorLamps': ['room', 'hour'],
  'rooms.sounds': ['room', 'hour'], 'rooms.echo': ['room'],
  'rooms.name': ['room', 'lang'], 'rooms.line': ['room', 'lang'], 'rooms.about': ['room', 'lang'], 'rooms.sign': ['room', 'lang'], 'rooms.spoken': ['room', 'lang'], 'rooms.closed': ['hour', 'quality'], 'rooms.arrive': ['room'], 'rooms.turn': ['room'], 'rooms.life': ['room', 'hour'],
  'works.title': ['work', 'lang'], 'works.text': ['work', 'lang'], 'works.spoken': ['work', 'lang'], 'works.lamp': ['work', 'hour'], 'works.press': ['work'], 'works.from': ['work'], 'works.until': ['work'], 'works.order': ['work'], 'works.related': ['work'], 'works.sale': ['work'],
  'walks.filmLines': ['lang'], 'walks.firstName': ['lang'], 'walks.secondName': ['lang'], 'walks.thirdName': ['lang'],
  ...Object.fromEntries(Object.keys(EACH_STOP).filter((f) => !f.startsWith('stay.')).map((f) => [`walks.${f}`, ['lang']] as const)),
  'pictures.focus': ['work'],
  'map.label': ['room', 'lang'],
  'home.news': ['lang'], 'home.newsFrom': ['lang'], 'home.newsUntil': ['lang'], 'home.newsLink': ['lang'], 'home.sections': ['lang'], 'home.picture': ['lang'], 'home.film': ['lang'], 'home.cards': ['lang'], 'home.features': ['lang'], 'home.tips': ['lang'],
  'bazaar.order': ['work'], 'bazaar.title': ['work', 'lang'], 'bazaar.text': ['work', 'lang'], 'bazaar.material': ['work', 'lang'], 'bazaar.size': ['work', 'lang'], 'bazaar.time': ['work', 'lang'],
  'makers.spelled': ['work', 'lang'], 'makers.from': ['work', 'lang'], 'makers.work': ['work', 'lang'], 'makers.story': ['work', 'lang'],
  'languages.state': ['lang'], 'languages.digits': ['lang'],
  'search.title': ['lang'], 'search.description': ['lang'],
  'sky.sun': ['hour'], 'sky.clouds': ['hour'],
  'walking.swim': ['room'],
  // each level is made up once, when the museum opens, so these are read for it
  'quality.mirrors': ['quality'], 'quality.glow': ['quality'], 'quality.sharp': ['quality'], 'quality.grade': ['quality'],
  'sound.steps': ['room'], 'sound.water': ['hour'], 'sound.wind': ['room', 'hour'], 'sound.work': ['hour'], 'sound.birds': ['hour'], 'sound.crickets': ['hour'], 'sound.rain': ['hour'], 'sound.thunder': ['hour'],
  'sound.pace': ['lang'], 'sound.voice': ['lang'],
}

/** Lines that belong to one work, room or stop and mean nothing for the whole museum. */
export const ONLY: ReadonlySet<string> = new Set<Name>(['rooms.name', 'rooms.line', 'rooms.about', 'rooms.sign', 'rooms.spoken', 'rooms.arrive', 'rooms.turn', 'works.title', 'works.text', 'works.spoken', 'works.from', 'works.until', 'works.order', 'works.related', 'works.sale', 'map.label', 'bazaar.order', 'bazaar.title', 'bazaar.text', 'bazaar.material', 'bazaar.size', 'bazaar.time', 'makers.spelled', 'makers.from', 'makers.work', 'makers.story', 'pictures.focus'])

/** Every line by its key. */
export const LINES: ReadonlyMap<string, Any> = new Map(Object.entries(SETTINGS).flatMap(([g, { fields }]) => Object.entries(fields as unknown as Record<string, Any>).map(([f, x]) => [`${g}.${f}`, x] as const)))

/** A text of the words or of the home page, whatever it is called. */
const WORD = words('Text', 4000, 'as made', true)
const LANG: readonly Reach[] = ['lang']
const TEXT = /^(words|front)\.\S+$/
export const lineOf = (key: string): Any | undefined => LINES.get(key) ?? (TEXT.test(key) ? WORD : undefined)

/** What is wrong with a value, in a sentence for the curator; null: nothing. */
export function wrong(f: Any, v: unknown): string | null {
  switch (f.kind) {
    case 'number': return typeof v === 'number' && v >= f.min && v <= f.max && (!f.least || v === 0 || v >= f.least) ? null : `“${f.label}” is ${f.least ? '0, or ' : ''}a number from ${f.least ?? f.min} to ${f.max}.`
    case 'switch': return typeof v === 'boolean' ? null : `“${f.label}” is on or off.`
    case 'choice': return f.options.some(([o]) => o === v) ? null : `“${f.label}” is one of: ${f.options.map(([, l]) => l).join(', ')}.`
    case 'text': return typeof v === 'string' && v.length <= f.most ? null : `“${f.label}” has at most ${f.most} letters.`
    // of this website, or by https: search engines and messengers fetch it
    case 'picture': case 'sound': return typeof v === 'string' && v.length <= 500 && (v === '' || /^(\/(?!\/)|https:\/\/)[^\s"'<>\\]+$/.test(v)) ? null : `“${f.label}” is a ${f.kind === 'sound' ? 'recording' : 'picture'} of the museum’s files.`
    case 'colour': return typeof v === 'string' && /^(#[0-9a-f]{6})?$/i.test(v) ? null : `“${f.label}” is a colour, like #c08040.`
    case 'date': return typeof v === 'string' && (v === '' || (/^\d{4}-\d\d-\d\d$/.test(v) && new Date(`${v}T00:00:00Z`).toJSON()?.startsWith(v))) ? null : `“${f.label}” is a day, like 2027-01-31.`
    case 'link': return typeof v === 'string' && v.length <= 500 && (v === '' || /^(\/(?!\/)|https:\/\/)[^\s"'<>\\]+$/.test(v)) ? null : `“${f.label}” is an address that begins with https://.`
    case 'point': return Array.isArray(v) && (v.length === 0 || v.length === 3) && v.every((x) => typeof x === 'number' && Math.abs(x) < 1000) ? null : `“${f.label}” is three numbers, in metres.`
    case 'spot': return v === null || (Array.isArray(v) && v.length === 2 && v.every((x) => typeof x === 'number' && x >= 0 && x <= 1 && Math.round(x * 1000) / 1000 === x)) ? null : `“${f.label}” is two numbers from 0 to 1, with three places at most.`
    case 'list': return Array.isArray(v) && (v.length === 0 || v.length >= (f.least ?? 0)) && new Set(v).size === v.length && v.every((x) => f.options.some(([o]) => o === x)) ? null : `“${f.label}” is ${f.least ? `at least ${f.least}` : 'any'} of: ${f.options.map(([, l]) => l).join(', ')}.`
    case 'lines': return Array.isArray(v) && v.length <= f.most && v.every((x) => typeof x === 'string' && x.length <= f.longest) ? null : `“${f.label}” is at most ${f.most} lines of ${f.longest} letters.`
    case 'pairs': return typeof v === 'object' && v !== null && !Array.isArray(v) && Object.keys(v).length <= f.most && Object.values(v).every((x) => typeof x === 'string' && x.length <= f.longest) ? null : `“${f.label}” is at most ${f.most} names, each with a text of ${f.longest} letters.`
  }
}
/** Only what this museum reads and can use; what is wrong counts as not set, and the next nearest holds. undefined: nothing. */
export function cleanRows(raw: unknown, line: (key: string) => Any | undefined = lineOf): Row[] | undefined {
  if (!Array.isArray(raw)) return undefined
  const out = (raw as Partial<Row>[]).flatMap((r) => {
    if (!r || typeof r !== 'object' || typeof r.scope !== 'string' || typeof r.key !== 'string' || r.json === undefined || r.json === null) return []
    const f = line(r.key), at = readScope(r.scope), far = TEXT.test(r.key) ? LANG : REACH[r.key as Name]
    if (!f || !at || wrong(f, r.json) || Object.keys(at).some((k) => k !== 'exhibition' && !far?.includes(k as Reach)) || (ONLY.has(r.key) && !at.room && !at.work)) return []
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
/**
 * Texts and recordings of which the museum has a translation or a voice in every language: set without a language they are the English
 * ones, and the others keep their own. Not so what has none beside it: the notice, and the names of walks that were added.
 */
const ENGLISH = /^(words\.|front\.(?!picture\.)|(rooms\.(name|line|about|sign|spoken)|works\.(title|text|spoken)|bazaar\.(title|text|material|size|time)|makers\.\w+|map\.label|walks\.(filmLines|voice\.[\w-]+|words\.[\w-]+)|search\.(title|description))$)/
const near = (from: readonly Row[], key: string, at: At) => nearest(at.lang && at.lang !== 'en' && ENGLISH.test(key) ? from.filter((r) => r.key === key && readScope(r.scope)?.lang) : from, key, at)
/** The same from rows of one's own, for the server: everything about the place is said. */
export function settingIn<G extends Group, F extends keyof Fields<G> & string>(from: readonly Row[], group: G, field: F, at: At): Of<Fields<G>[F]> {
  const line = (SETTINGS[group].fields as unknown as Record<string, Any>)[field]
  return (near(from, `${group}.${field}`, at)?.json ?? (line ? line.built : '')) as Of<Fields<G>[F]>
}
export function setting<G extends Group, F extends keyof Fields<G> & string>(group: G, field: F, at?: At): Of<Fields<G>[F]> {
  const built = (SETTINGS[group].fields as unknown as Record<string, Any>)[field].built
  if (!rows.length) return built as Of<Fields<G>[F]>
  const key = `${group}.${field}`
  if (at) return (near(rows, key, { ...here, ...at })?.json ?? built) as Of<Fields<G>[F]>
  if (!found.has(key)) found.set(key, near(rows, key, here)?.json ?? built)
  return found.get(key) as Of<Fields<G>[F]>
}
