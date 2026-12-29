/** The floor plan of the museum as it stands, drawn from the code that carves it and walks in it: no number is written here by hand.
 *  npx tsx scripts/architecture/live.ts writes docs/architecture/plan-live.svg and says what it counted. The .png is that drawing in a browser window of the same size. */
import { writeFileSync } from 'node:fs'
import { FLOORS, GROUND, namesOn, roomsOver, ROOMS, sheetAt, TERRACES, VIEW } from '../../src/stone/ui/plan2d'
import { PIECES } from '../../src/stone/world/collection'
import { outline } from '../../src/stone/world/outline'
import { CROSSINGS, FALL, FLIGHTS, LAYOUT, PILLARS, POOLS, SLOTS, STAIRS, STATIONS, WELL, WELL_STAIR, ZONES } from '../../src/stone/world/plan'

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
<g fill="${INK}">${stands(GROUND)}</g><g fill="${RED}">${doing(GROUND)}</g>${names(GROUND, 4.2)}`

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
].map(([mark, words], i) => `<g transform="translate(${left + 1} ${n(y + 8 + i * 7)})">${mark}${text(8, 0, words!, 4)}</g>`).join('')
const foot = Z + H + 8
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${n(WIDE * S)}" height="${n(TALL * S)}" viewBox="${X} ${Z - 12} ${WIDE} ${TALL}" font-family="${F}" fill="${INK}" role="img" aria-label="Floor plan of the museum as it stands, north at the top">
<defs><pattern id="steps" width="6" height=".5" patternUnits="userSpaceOnUse"><rect width="6" height=".5" fill="${ROOM}"/><rect width="6" height=".2" fill="${RED}"/></pattern></defs>
<style>.r{fill:${ROOM};stroke:${INK};stroke-width:.35}.n{text-anchor:middle;paint-order:stroke;stroke:${ROOM};stroke-width:1.1;stroke-linejoin:round}.h{font-weight:600}</style>
<rect x="${X}" y="${Z - 12}" width="${WIDE}" height="${TALL}" fill="${PAPER}"/><rect x="${X + 2}" y="${Z}" width="${W - 4}" height="${H}" fill="${ROCK}"/>
${text(X + 3, Z - 4, `The Carved Mountain: ${counts.places} places`, 6.4, 'class="h"')}
${ground}
${above}
${text(left, y + 1, 'What the signs mean', 4.6, 'class="h"')}${key}
<g transform="translate(${X + 14} ${Z + 16})"><path d="M0 -9L4 3 0 .6 -4 3Z"/><text y="11" text-anchor="middle" font-size="4.6">North</text></g>
<g transform="translate(${X + 4} ${n(foot - 2)})"><path d="M0 0H50M0 -1.5V1.5M10 -1V1M20 -1V1M30 -1V1M40 -1V1M50 -1.5V1.5" stroke="${INK}" stroke-width=".5"/>${text(52, 1.4, '50 m', 4)}</g>
</svg>
`
writeFileSync(new URL('../../docs/architecture/plan-live.svg', import.meta.url), svg)
console.log(`size ${Math.round(WIDE * S)}x${Math.round(TALL * S)}`)
