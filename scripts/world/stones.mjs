/**
 * The stone of every room the plan has, for whoever lights it, walks on it or looks for holes in it:
 *   carved where geometry.mjs has carved the room and the plan still gives it that outline (wherever it has moved to), and otherwise
 *   plain, straight from the plan's own volumes (plain.ts): outlines, raised floors, round rooms, stairs and openings between floors.
 * So a new room, or one of a new shape, is lit and can be walked in without a line of code; carving comes later, room by room.
 *   npx tsx scripts/world/stones.mjs            says which rooms are carved and which are plain
 *   npx tsx scripts/world/stones.mjs --carved hall [star …]    after carving a room for the plan as it is now: remembers its outline
 */
import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { pathToFileURL } from 'node:url'
import { outline } from '../../src/stone/world/outline.ts'
import * as P from '../../src/stone/world/plan.ts'
import { build, Chunk } from './geometry.mjs'
import { REPEATS } from './pillar.mjs'
import { landY, mountain, SEAM } from './kit/land.mjs'

const NOTE = path.join(import.meta.dirname, 'carved.json'), r2 = (v) => Math.round(v * 100) / 100
/** Every room but the terrace on the mountain's skin, and the skin itself. */
export const PLACES = ['terrain', ...P.ZONES.map((z) => z.id).filter((z) => z !== 'rim')]
/** What a room's carving depends on: its outlines, floors and heights and its own ends of its doors, measured from its middle. The skin depends on all of it. */
export function shapeOf(zone, L = P.LAYOUT) {
  const all = zone === 'terrain', rooms = L.rooms.filter((r) => all || r.zone === zone); if (!rooms.length) return null
  const rings = rooms.map((r) => outline(r.shape).rings()), pts = rings.flat(2), mid = all ? [0, 0] : [0, 1].map((k) => (Math.min(...pts.map((p) => p[k])) + Math.max(...pts.map((p) => p[k]))) / 2), at = (p) => [r2(p[0] - mid[0]), r2(p[1] - mid[1])], ids = new Set(rooms.map((r) => r.id))
  const doors = OWN_DOORS.has(zone) ? [] : L.doors.flatMap((d) => [[d.a, d.p], [d.b, d.q]].filter(([id]) => ids.has(id)).map(([, p]) => [...at(p), r2(d.w), r2(d.h ?? 0)])).sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const flat = (y) => (typeof y === 'number' ? r2(y) : y ? 'sloping' : 0)
  return createHash('sha1').update(JSON.stringify([rooms.map((r, k) => [flat(r.y), r2(r.h ?? 0), rings[k].map((q) => q.map(at))]), doors])).digest('hex').slice(0, 12)
}
/** Rooms whose carving takes the size of its doors from the plan. */
const OWN_DOORS = new Set(['hall'])
/** Carved in the same breath as another room, and gone with it. */
const CARVED_WITH = { sanctum: 'court' }
const known = () => (fs.existsSync(NOTE) ? JSON.parse(fs.readFileSync(NOTE, 'utf8')) : {})
/** Rooms whose carving does not fit the plan, or that have none. */
export const plainOnes = () => { const k = known(), said = process.env.PLAIN?.split(','); const off = new Set(PLACES.filter((z) => said?.includes('all') || said?.includes(z) || k[z] !== shapeOf(z))); for (const [z, by] of Object.entries(CARVED_WITH)) if (off.has(by) && PLACES.includes(z)) off.add(z); return off }

/** Stops at stone that is nowhere: one point that is not a number spoils a room's whole map. */
export function placed(Z) {
  for (const [k, c] of Object.entries(Z)) if (Array.isArray(c?.p) && c.p.some((x) => !Number.isFinite(x))) throw new Error(`${k} has stone that is nowhere: a point that is not a number`)
  return Z
}

/** The fingerprint of every room's stone, from each corner's place and each face. The same stone has the same, whoever lays it. */
export function printOf(Z) {
  const o = {}; for (const k of chunksOf(Z)) { const h = createHash('sha1'); h.update(new Uint8Array(Float32Array.from(Z[k].p).buffer)); h.update(new Uint8Array(Uint32Array.from(Z[k].i).buffer)); o[k] = h.digest('hex').slice(0, 12) }
  return o
}
/** One fingerprint for all of it, the mountain's skin apart, which some checks leave away. */
export const printed = (o) => createHash('sha1').update(JSON.stringify(Object.entries(o).filter(([k]) => k !== 'terrain' && k !== 'land').sort(([a], [b]) => (a < b ? -1 : 1)))).digest('hex').slice(0, 12)
/** Stops when two machines have laid different stone. `was` is what the manifest says; nothing there: nothing to compare, and that is said. */
export function agree(now, was, who) {
  if (!was) { console.log(`${who}: no fingerprint of the stone to compare with`); return }
  const off = Object.keys(now).filter((k) => was[k] && was[k] !== now[k]), gone = Object.keys(was).filter((k) => !now[k]), more = Object.keys(now).filter((k) => !was[k]); if (off.length || gone.length || more.length) throw new Error(`${who}: this is not the stone that was baked: ${[...off, ...gone.map((k) => k + ' is missing'), ...more.map((k) => k + ' is new')].join(', ')}`)
  console.log(`${who}: the same stone, ${printed(now)}`)
}
/** Lays it, and says its fingerprint, so that any two runs can be compared. */
export async function stones(o) { const Z = await laid(o); if (!globalThis.BARE_STONE) console.error(`stone ${printed(printOf(Z))}`); return Z }

/** Which stone a plain room is cut from: walls, floor. Sandstone and paving if not said. */
const OF = { marble: [3, 8], workshop: [2, 4], stepwell: [12, 6], cells: [12, 6], moon: [6, 3], quarry: [12, 4], lotus: [12, 4], court: [12, 4], cleft: [0, 4], star: [2, 4], sanctum: [5, 5], terrain: [10, 10] }
/** Places all over a triangle of a floor, and whether it holds one. */
const spread = (q) => { const o = []; for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6 - i; j++) { const w = [i, j, 6 - i - j].map((v) => (v + 0.12) / 6.36); o.push([0, 2].map((k) => q[0][k] * w[0] + q[1][k] * w[1] + q[2][k] * w[2])) } return o }
const holds = (r, x, z) => { const s = [0, 1, 2].map((k) => { const u = r[k], v = r[(k + 1) % 3]; return (v[0] - u[0]) * (z - u[2]) - (v[2] - u[2]) * (x - u[0]) }); return s.every((v) => v > 1e-6) || s.every((v) => v < -1e-6) }
/** skin: false leaves the mountain's outside away, for checks that only look at the rooms. */
async function laid({ skin = true } = {}) {
  const plain = plainOnes(), Z = build(plain); if (!plain.size && !Object.values(Z).some((c) => c?.leave)) return placed(Z)
  const file = path.join(import.meta.dirname, 'plain.ts'); if (!fs.existsSync(file)) throw new Error(`the plan gives a new shape to ${[...plain].join(', ')}, and there is no plain.ts to build it from`)
  const { plain: volumes, KIND } = await import(pathToFileURL(file).href), V = volumes(), hide = [], lying = new Map(), a = (t, k) => V.idx[t * 3 + k] * 3, by = new Map(), risen = []
  const floors = new Set(); for (let t = 0; t < V.idx.length / 3; t++) if (V.kind[t] === KIND.floor) floors.add(`${V.own[t]},${Math.round(V.pos[a(t, 0) + 1] * 500)}`)
  for (let t = 0; t < V.idx.length / 3; t++) {
    const zone = V.own[t] === 'rim' ? 'terrain' : V.own[t]; if (!plain.has(zone) && !Z[zone]?.leave) continue
    if (V.kind[t] === KIND.water) continue
    if (V.kind[t] === KIND.skin) { const q = [0, 1, 2].map((k) => { const i = a(t, k); return (risen[i / 3] ??= ((x, y, z) => [x, y + landY(x, z) - P.mountainY(x, z), z])(V.pos[i], V.pos[i + 1], V.pos[i + 2])) }); if (!q.every((p) => Math.abs(p[0]) > SEAM.x || p[2] > SEAM.z1 || p[2] < SEAM.z0)) hide.push(q); continue } // from there on the wide country takes over
    const q = [0, 1, 2].map((k) => { const i = a(t, k); return [V.pos[i], V.pos[i + 1], V.pos[i + 2]] })
    if (!plain.has(zone) && !Z[zone].leave(...[0, 1, 2].map((k) => (q[0][k] + q[1][k] + q[2][k]) / 3), plain)) continue // a carved room may leave its stairs and the ways out of it to the plan
    const e = [0, 1, 2].map((k) => q[1][k] - q[0][k]), f = [0, 1, 2].map((k) => q[2][k] - q[0][k]), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...n); if (l < 1e-9) continue
    // where the plan lays a floor twice, under a stair's head and foot, the second goes a hair under the first, or the two would flicker
    if (n[1] / l > 0.9999) {
      const y = Math.round(q[0][1] * 50), cell = (x, z) => `${Math.floor(x)},${Math.floor(z)},${y}`, tests = spread(q), box = [0, 2].flatMap((k) => [Math.min(...q.map((p) => p[k])), Math.max(...q.map((p) => p[k]))])
      const near = new Set(), met = new Set(); for (const k of new Set(tests.map(([x, z]) => cell(x, z)))) for (const r of lying.get(k) ?? []) near.add(r)
      for (const r of near) if (!met.has(r.low) && r.box[0] < box[1] && r.box[1] > box[0] && r.box[2] < box[3] && r.box[3] > box[2] && (tests.some(([x, z]) => holds(r, x, z)) || r.tests.some(([x, z]) => holds(q, x, z)))) met.add(r.low)
      let under = 0; while (met.has(under)) under++
      const own = Object.assign(q.map((p) => [...p]), { low: under, box, tests }); for (let x = Math.floor(Math.min(...q.map((p) => p[0]))); x <= Math.max(...q.map((p) => p[0])); x++) for (let z = Math.floor(Math.min(...q.map((p) => p[2]))); z <= Math.max(...q.map((p) => p[2])); z++) { const k = cell(x, z), l = lying.get(k); if (l) l.push(own); else lying.set(k, [own]) }
      const low = under + (plain.has(zone) ? 0 : 1) // and under the floor a carved room has laid itself
      if (low) for (const p of q) p[1] -= 0.003 * low
    }
    // so an upright that stands on such a floor goes a little way into it, or one would see daylight between them
    else if (Math.abs(n[1] / l) < 0.02 && !plain.has(zone)) { const y = Math.min(...q.map((p) => p[1])); if (floors.has(`${V.own[t]},${Math.round(y * 500)}`)) for (const p of q) if (p[1] - y < 1e-4) p[1] -= 0.012 
      // and where a room names a floor that ends over it (`rims`: how high, and on which line), its head goes down with that floor, or its back would show over the floor's edge: the plan's tiles reach up to a leaf, five centimetres, past it
      if (Z[zone].rims) { for (const p of q) for (const r of Z[zone].rims) if (p[1] > r.y - 0.004 && p[1] < r.y + (r.up ?? 0.06) && r.on(p[0], p[2])) p[1] = r.y - 0.004; if (q[0][1] === q[1][1] && q[1][1] === q[2][1]) continue } }
    const c = Z[zone] ?? (Z[zone] = new Chunk(zone)); if (globalThis.TRACE_STONE && !by.has(zone)) (c.from ??= []).push([c.i.length, ['the plan']]); const m = (OF[zone] ?? [1, 4])[V.kind[t] === KIND.floor ? 1 : 0]; let seen = by.get(zone); if (!seen) by.set(zone, (seen = new Map()))
    // points that lie together and face one way are one point: they share one light, and no tile shows
    for (const p of q) { const key = [...p.map((v) => Math.round(v * 200)), ...n.map((v) => Math.round((v / l) * 20)), m].join(); let v = seen.get(key); if (v === undefined) { v = c.verts; seen.set(key, v); c.p.push(...p); c.n.push(...n.map((x) => x / l)); c.m.push(m) } c.i.push(v) }
  }
  if (skin) { if (globalThis.TRACE_STONE) (Z.terrain.from ??= []).push([Z.terrain.i.length, ["the mountain's skin"]]); mountain(Z.terrain, hide) }
  for (const z of PLACES) if (!Z[z]?.verts) throw new Error(`no stone for ${z}`) // a room must never be left out in silence
  Z.towerTop ??= P.MONO.h
  return placed(Z)
}
/** The chunk that holds a room's repeated stones once each where they stand: for shadows, and until the room's own light is here. */
export const standIn = (room) => (room === 'hall' ? 'pillars' : room + '+')
/** The kinds of stone that stand many times in a room (pillar.mjs says what each must bring). None while the room is plain. */
export const repeatsOf = (Z, room) => (Z[standIn(room)]?.verts ? (Z.repeats?.[room] ?? (room === 'hall' ? REPEATS : [])) : [])
/** The names of what is to be lit and written, in the order of the plan. */
export const chunksOf = (Z) => Object.keys(Z).filter((k) => k !== 'plinth' && Array.isArray(Z[k]?.p) && Z[k].verts > 0)

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const i = process.argv.indexOf('--carved'), now = i > 0 ? process.argv.slice(i + 1) : []
  if (now.length) { const k = known(); for (const z of now[0] === 'all' ? PLACES : now) { if (!PLACES.includes(z)) throw new Error(`the plan has no ${z}`); k[z] = shapeOf(z) } fs.writeFileSync(NOTE, JSON.stringify(k, null, 1) + '\n') }
  const p = plainOnes(); for (const z of PLACES) console.log(z.padEnd(9), p.has(z) ? 'plain, from the plan' : 'carved')
}
