/** The floor plan of the museum as it stands, drawn from the code that carves it and walks in it: no number is written here by hand.
 *  npx tsx scripts/architecture/live.ts writes three drawings into docs/architecture and says what it counted: plan-live.svg, the plan with the lines the side views are cut along (section-lines.ts);
 *  plan-live-details.svg, the small rooms enlarged; and map-live.svg, the three sheets of the map a visitor holds, in its own colours. Each .png is the drawing in a browser window of the size it prints. */
import { readFileSync, writeFileSync } from 'node:fs'
import { FLOORS, GROUND, namesOn, roomsOver, ROOMS, sheetAt, TERRACES, VIEW } from '../../src/stone/ui/plan2d'
import { en } from '../../src/stone/i18n/en'
import { gatheringOf, PIECES } from '../../src/stone/world/collection'
import { placesOf } from '../../src/stone/world/twins'
import { outline } from '../../src/stone/world/outline'
import { CUTS } from './section-lines'
import { CROSSINGS, FALL, FLIGHTS, LAYOUT, PILLARS, POOLS, SLOTS, STAIRS, STATIONS, WELL, WELL_STAIR, ZONES, C1, type ZoneId } from '../../src/stone/world/plan'

const INK = '#2f2822', PAPER = '#f6efe4', ROCK = '#d8c7ae', ROOM = '#fffaf1', WATER = '#9cc7cf', RED = '#a8412a', SOFT = '#75685a', F = 'Marcellus, Georgia, serif'
const n = (v: number) => String(+v.toFixed(2)), trim = (d: string) => d.replace(/-?\d+\.\d{3,}/g, (v) => n(+v)), esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
const [X, Z, W, H] = VIEW.split(' ').map(Number) as [number, number, number, number], SIDE = 132, S = 5, WIDE = W + SIDE, TALL = H + 26
const text = (x: number, y: number, s: string, size: number, more = '') => `<text x="${n(x)}" y="${n(y)}" font-size="${n(size)}" ${more}>${esc(s)}</text>`
const zone = (id: string) => ZONES.find((z) => z.id === id)!
const names = (sheet: string, size: number) => namesOn(size, (id) => zone(id).name, sheet).map((q) => q.curve
  ? `<path id="arc-${sheet}-${q.id}" d="${trim(q.curve)}" fill="none"/><text class="n" font-size="${size}" dominant-baseline="middle"><textPath href="#arc-${sheet}-${q.id}" startOffset="50%">${esc(q.lines[0]!)}</textPath></text>`
  : q.lines.map((l, i) => text(q.x, q.z + (i - (q.lines.length - 1) / 2) * size * 1.08, l, size, 'class="n" dominant-baseline="middle"')).join('')).join('')
const stands = (sheet: string) => SLOTS.filter((s) => sheetAt(s.x, s.z, s.y) === sheet).map((s) => `<circle cx="${n(s.x)}" cy="${n(s.z)}" r=".8"/>`).join('')
const doing = (sheet: string) => STATIONS.filter((s) => sheetAt(s.x, s.z, s.y) === sheet).map((s) => `<path d="M${n(s.x)} ${n(s.z - 1.5)}l1.5 1.5-1.5 1.5-1.5-1.5Z"/>`).join('')
/** Turning stairs that go from a floor of this drawing: a ring, and the metres they climb. */
const turns = (at: number) => STAIRS.map((s) => `<circle cx="${n(s.c[0])}" cy="${n(s.c[1])}" r="${n(s.r)}" fill="${at < 0 ? ROOM : 'none'}" stroke="${RED}" stroke-width=".5"/><circle cx="${n(s.c[0])}" cy="${n(s.c[1])}" r=".5" fill="${RED}"/>`).join('')
const metres = (v: number) => (Math.abs(v) < 0.05 ? 'level 0' : `${n(+v.toFixed(1))} m ${v > 0 ? 'above' : 'below'}`)

const flights = CROSSINGS.map((c) => `M${n(c.p[0])} ${n(c.p[1])}L${n(c.q[0])} ${n(c.q[1])}`).join('')
const ground = `${ROOMS.map((r) => `<path d="${trim(r.d)}" class="r"/>`).join('')}
<path d="${trim(TERRACES)}" fill="none" stroke="${SOFT}" stroke-width=".3"/>
${POOLS.map((p) => `<path d="${trim(outline(p.shape).d())}" fill="${WATER}" fill-rule="evenodd"/>`).join('')}
<rect x="${-WELL.stair}" y="${n(WELL_STAIR.z1)}" width="${WELL.stair * 2}" height="${n(WELL_STAIR.z0 - WELL_STAIR.z1)}" fill="url(#steps)" stroke="${RED}" stroke-width=".25"/>
<path id="flights" d="${flights}" stroke="${RED}" stroke-width="1.05" stroke-dasharray=".22 .11" fill="none"/>
<g fill="${SOFT}">${PILLARS.map(([x, z]) => `<circle cx="${n(x)}" cy="${n(z)}" r=".9"/>`).join('')}</g>${turns(-1)}
<g fill="${INK}">${stands(GROUND)}</g><g fill="${RED}">${doing(GROUND)}</g>`

/** The lines of the side views, with their letters at both ends; they step where the cuts do. */
const EDGE = 4.5, inside = (h: number, id: string) => (id === 'A' ? Math.max(-(Z + H - EDGE), Math.min(-(Z + EDGE), h)) : Math.max(X + 2 + EDGE, Math.min(X + W - 2 - EDGE - (id === 'C' ? 9 : 0), h))) // C ends short of E, on the same line
const cutLines = Object.entries(CUTS).map(([id, { legs }]) => {
  const q = legs.flatMap(({ h0, h1, at }) => { const a = inside(h0, id), b = inside(h1, id), k = id === 'A' ? 90 : 1; return [...Array(k + 1)].map((_, i) => at(a + ((b - a) * i) / k - (i === k ? 1e-3 : 0))) }), ends = [q[0]!, q.at(-1)!]
  return [`<path d="M${q.map(([x, z]) => `${n(x)} ${n(z)}`).join('L')}" class="cut"/>`, ends.map(([x, z]) => `<circle cx="${n(x)}" cy="${n(z)}" r="3" fill="${PAPER}" stroke="${RED}" stroke-width=".5"/><text x="${n(x)}" y="${n(z)}" dy=".34em" font-size="4" text-anchor="middle" fill="${RED}" font-weight="600">${id}</text>`).join('')]
}), cuts = [0, 1].map((i) => cutLines.map((c) => c[i]).join('')).join('') // the letters over the lines

/** The levels that lie over other rooms, one under another beside the ground, in the same scale. */
const left = X + W + 4; let y = Z + 10
const above = FLOORS.filter((f) => f !== GROUND).flatMap((sheet) => [false, true].map((ledge) => ({ sheet, ledge, rooms: roomsOver(sheet).filter((r) => (r.id === 'stepwell') === ledge) }))).filter((g) => g.rooms.length).map(({ sheet, ledge, rooms }) => {
  const of = LAYOUT.rooms.filter((r) => rooms.some((q) => q.id === r.zone) && r.level === sheet), b = of.map((r) => outline(r.drawn ?? r.shape).box).reduce((a, c) => ({ x0: Math.min(a.x0, c.x0), x1: Math.max(a.x1, c.x1), z0: Math.min(a.z0, c.z0), z1: Math.max(a.z1, c.z1) }))
  const at = of.map((r) => r.y).find((v): v is number => typeof v === 'number') ?? zone(rooms[0]!.id).floor, title = `${ledge ? 'The ledge over the Descent' : zone(rooms[0]!.id).name}: ${metres(at)}`, small = b.x1 - b.x0 < 50
  const top = y; y += (b.z1 - b.z0) + 18
  return `${text(left, top, title, 4.6, 'class="h"')}<g transform="translate(${n(left - b.x0)} ${n(top + 5 - b.z0)})">${rooms.map((r) => `<path d="${trim(r.d)}" class="r"/>`).join('')}${ledge ? '' : `<g fill="${INK}">${stands(sheet)}</g><g fill="${RED}">${doing(sheet)}</g>`}${small ? '' : names(sheet, 4.2)}</g>`
}).join('\n')

const shown = new Set(PIECES.map((p) => p.slot)).size, counts = { places: ZONES.length, drawings: FLOORS.length, floors: FLOORS, works: PIECES.length, stands: SLOTS.length, standsUsed: shown, crossings: CROSSINGS.length, flightsWalked: FLIGHTS.length, byTerrace: [...Array(WELL.tiers)].map((_, t) => CROSSINGS.filter((c) => c.tier === t).length), turningStairs: STAIRS.map((s) => `${s.id} ${s.y0} to ${s.y1}`), pillars: PILLARS.length, stations: STATIONS.length, rooms: LAYOUT.rooms.length, doors: LAYOUT.doors.length, fallTop: FALL.top }
console.log(JSON.stringify(counts, null, 1))
const key = [
  [`<circle cx="2" cy="-1.3" r="1.1" fill="${INK}"/>`, `${counts.stands} stands, for ${counts.works} works`],
  [`<path d="M2 -3.2l1.9 1.9-1.9 1.9-1.9-1.9Z" fill="${RED}"/>`, `${counts.stations} places to do something`],
  [`<path d="M-1 -1.3H5" stroke="${RED}" stroke-width="1.6" stroke-dasharray=".34 .17"/>`, `${counts.crossings} straight flights in the Descent, and its main stair`],
  [`<circle cx="2" cy="-1.3" r="1.6" fill="none" stroke="${RED}" stroke-width=".6"/>`, `${STAIRS.length} turning stairs`],
  [`<rect x="0" y="-3" width="4" height="3.4" fill="${WATER}"/>`, 'Water'],
  [`<circle cx="2" cy="-1.3" r="1.1" fill="${SOFT}"/>`, `${counts.pillars} pillars in the hall`],
  [`<path d="M-1 -1.3H5" class="cut"/>`, 'A to G: where the side views are cut'],
].map(([mark, words], i) => `<g transform="translate(${left + 1} ${n(y + 8 + i * 7)})">${mark}${text(8, 0, words!, 4)}</g>`).join('')
const foot = Z + H + 8
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${n(WIDE * S)}" height="${n(TALL * S)}" viewBox="${X} ${Z - 12} ${WIDE} ${TALL}" font-family="${F}" fill="${INK}" role="img" aria-label="Floor plan of the museum as it stands, north at the top">
<defs><pattern id="steps" width="6" height=".5" patternUnits="userSpaceOnUse"><rect width="6" height=".5" fill="${ROOM}"/><rect width="6" height=".2" fill="${RED}"/></pattern></defs>
<style>.r{fill:${ROOM};stroke:${INK};stroke-width:.35}.n{text-anchor:middle;paint-order:stroke;stroke:${ROOM};stroke-width:1.1;stroke-linejoin:round}.h{font-weight:600}.cut{fill:none;stroke:${RED};stroke-width:.4;stroke-dasharray:3 .9 .7 .9}</style>
<rect x="${X}" y="${Z - 12}" width="${WIDE}" height="${TALL}" fill="${PAPER}"/><rect x="${X + 2}" y="${Z}" width="${W - 4}" height="${H}" fill="${ROCK}"/>
${text(X + 3, Z - 4, `The Carved Mountain: ${counts.places} places`, 6.4, 'class="h"')}
${ground}${cuts}${names(GROUND, 4.2)}
${above}
${text(left, y + 1, 'What the signs mean', 4.6, 'class="h"')}${key}
<g transform="translate(${X + 14} ${Z + 16})"><path d="M0 -9L4 3 0 .6 -4 3Z"/><text y="11" text-anchor="middle" font-size="4.6">North</text></g>
<g transform="translate(${X + 4} ${n(foot - 2)})"><path d="M0 0H50M0 -1.5V1.5M10 -1V1M20 -1V1M30 -1V1M40 -1V1M50 -1.5V1.5" stroke="${INK}" stroke-width=".5"/>${text(52, 1.4, '50 m', 4)}</g>
</svg>
`
writeFileSync(new URL('../../docs/architecture/plan-live.svg', import.meta.url), svg)
console.log(`plan-live ${Math.round(WIDE * S)}x${Math.round(TALL * S)}`)

/* ---- the small rooms, enlarged: the same drawing through six windows */
const DETAIL: { ids: ZoneId[]; at: [number, number]; half: number }[] = [
  { ids: ['cells'], at: [-34, -174], half: 21 }, { ids: ['star'], at: [-50, -130], half: 21 }, { ids: ['ante'], at: [50, -113], half: 21 },
  { ids: ['sanctum'], at: [0, C1[1]], half: 25 }, { ids: ['lotus', 'bazaar'], at: [-70, 27], half: 34 }, { ids: ['quarry', 'workshop'], at: [73, 21], half: 34 },
]
const CELL = 100, detail = DETAIL.map(({ ids, at: [x, z], half }, i) => { const k = (CELL - 8) / (2 * half), u = (i % 3) * CELL + 4, v = Math.floor(i / 3) * (CELL + 12) + 16
  return `${text(u, v - 3, ids.map((id) => zone(id).name).join(' and '), 5, 'class="h"')}<svg x="${n(u)}" y="${n(v)}" width="${CELL - 8}" height="${CELL - 8}" viewBox="${n(x - half)} ${n(z - half)} ${n(2 * half)} ${n(2 * half)}"><rect x="${n(x - half)}" y="${n(z - half)}" width="${2 * half}" height="${2 * half}" fill="${ROCK}"/>${ground.replace('id="flights"', '')}<g transform="translate(${n(x - half + 2)} ${n(z + half - 2)})"><rect x="-1" y="-2.4" width="${n(13 + 12 / k)}" height="4.4" fill="${PAPER}"/><path d="M0 0H10M0 -.7V.7M10 -.7V.7" stroke="${INK}" stroke-width=".25"/>${text(11, 0.7, '10 m', 3.4 / k)}</g></svg>` }).join('\n')
const DW = CELL * 3, DH = (CELL + 12) * 2 + 4, D = 6
writeFileSync(new URL('../../docs/architecture/plan-live-details.svg', import.meta.url), `<svg xmlns="http://www.w3.org/2000/svg" width="${DW * D}" height="${DH * D}" viewBox="0 0 ${DW} ${DH}" font-family="${F}" fill="${INK}" role="img" aria-label="The small rooms of the plan enlarged, north at the top">
<defs><pattern id="steps" width="6" height=".5" patternUnits="userSpaceOnUse"><rect width="6" height=".5" fill="${ROOM}"/><rect width="6" height=".2" fill="${RED}"/></pattern></defs>
<style>.r{fill:${ROOM};stroke:${INK};stroke-width:.35}.h{font-weight:600}</style><rect width="${DW}" height="${DH}" fill="${PAPER}"/>
${detail}
</svg>
`)
console.log(`plan-live-details ${DW * D}x${DH * D}`)

/* ---- the map as a visitor holds it, opened large (src/stone/ui/Map.tsx, stone-ui.css): each floor over the ground */
const css = readFileSync(new URL('../../src/stone/ui/stone-ui.css', import.meta.url), 'utf8'), rule = (sel: string) => { const i = css.indexOf(sel + ' {'); if (i < 0) throw new Error(`stone-ui.css has no ${sel}`); return css.slice(css.indexOf('{', i) + 1, css.indexOf('}', i)).replaceAll('!important', '').replace(/var\(--accent\)/g, '#8f3520').trim() }
const PENS: [string, string][] = [['f', rule(':is(.ui-map, .st-map) .ui-map__floor')], ['f-rim', rule('.st-floor--rim')], ['f-court', rule('.st-floor--court')], ['w', rule('.st-water')], ['t', rule('.st-terrace')], ['p', rule('.st-pillar')], ['o', rule('.st-dot')], ['o-workshop', rule(".st-dot[data-g='workshop']")], ['o-world', rule(".st-dot[data-g='world']")], ['s', rule('.st-do')]]
const floorOf = (r: { id: string; d: string }) => `<path d="${trim(r.d)}" class="f f-${r.id}"/>`, SIZE = 5.4
const fixed = `<rect x="${X}" y="${Z}" width="${W}" height="${H}" fill="url(#rock)"/>${ROOMS.map(floorOf).join('')}${POOLS.map((p) => `<path class="w" fill-rule="evenodd" d="${trim(outline(p.shape).d())}"/>`).join('')}<path d="${trim(TERRACES)}" class="t"/>${PILLARS.map(([x, z]) => `<circle cx="${n(x)}" cy="${n(z)}" r="1.05" class="p"/>`).join('')}`
const onMap = (sheet: string) => PIECES.flatMap((p) => placesOf(p, PIECES).map((s) => ({ s, g: gatheringOf(p) }))).filter(({ s }) => sheetAt(s.x, s.z, s.y) === sheet).map(({ s, g }) => `<circle cx="${n(s.x)}" cy="${n(s.z)}" r="1.7" class="o o-${g}"/>`).join('') + STATIONS.filter((s) => sheetAt(s.x, s.z, s.y) === sheet).map((s) => `<path d="M${n(s.x)} ${n(s.z - 2.6)}l2.6 2.6-2.6 2.6-2.6-2.6Z" class="s"/>`).join('')
const wide = W + 8, mapped = FLOORS.map((sheet, i) => `<text x="${n(i * wide + 2)}" y="12" font-size="9" font-weight="600">${esc(en[`map.floor.${sheet}` as keyof typeof en] as string)}</text><svg x="${n(i * wide)}" y="18" width="${W}" height="${H}" viewBox="${X} ${Z} ${W} ${H}">${sheet === GROUND ? fixed : `<rect x="${X}" y="${Z}" width="${W}" height="${H}" fill="#fff"/><g opacity=".35">${fixed}</g>${roomsOver(sheet).map(floorOf).join('')}`}${onMap(sheet)}<g class="l">${names(sheet, SIZE).replaceAll('arc-', 'map-arc-')}</g><g transform="translate(${X + 13} ${Z + 16})"><path d="M0 -9L4 3 0 .6 -4 3Z" fill="#6f665c"/></g></svg>`).join('')
const MW = wide * FLOORS.length - 8, MH = H + 18, M = 3.2
writeFileSync(new URL('../../docs/architecture/map-live.svg', import.meta.url), `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(MW * M)}" height="${Math.round(MH * M)}" viewBox="0 0 ${n(MW)} ${n(MH)}" font-family="${F}" fill="${INK}" role="img" aria-label="The map a visitor holds: the ground, the Upper Walk and the Rim">
<defs><pattern id="rock" width="3.5" height="3.5" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><rect width="3.5" height="3.5" fill="#d9cbb6"/><path d="M0 0H3.5" stroke="#a8917a" stroke-width=".49"/></pattern></defs>
<style>${PENS.map(([k, v]) => `.${k}{${v}}`).join('')}.n{text-anchor:middle;font-weight:600;fill:#3f372f;paint-order:stroke;stroke:rgba(253,249,241,.88);stroke-width:2.4;stroke-linejoin:round}</style><rect width="${n(MW)}" height="${n(MH)}" fill="${PAPER}"/>${mapped}
</svg>
`)
console.log(`map-live ${Math.round(MW * M)}x${Math.round(MH * M)}`)
