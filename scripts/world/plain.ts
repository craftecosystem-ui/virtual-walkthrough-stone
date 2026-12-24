/**
 * The plan in plain volumes: every room, door, stair, shaft and pillar of world/plan.ts cut out of one mountain, with no carving at all. It is
 * what a plan is judged by before it is carved (plain-look.mjs draws it), and the body the tests and robots walk on until then.
 *
 * Every space is an upright volume of air over an outline. Its floor, walls and ceiling are laid as tiles, and a tile stays only where there is
 * rock behind it, so that doors, stairs and shafts open by themselves wherever two spaces meet. No three.js in here.
 */
import { turning } from '../../src/stone/world/layout'
import { azimuth, block, box, disc, outline, polar, type Outline, type Pt, type Shape } from '../../src/stone/world/outline'
import * as P from '../../src/stone/world/plan'
import { north, OWN } from './plain-north'

type High = (x: number, z: number) => number
type V3 = [number, number, number]
/** `own`: the zone a triangle belongs to, 'terrain' for the mountain's skin; `kind` is what it is, for the drawing. */
export interface Plain { /** whether a point is in the open */ air(x: number, y: number, z: number): boolean; pos: Float32Array; idx: Uint32Array; own: string[]; kind: Uint8Array }
export const KIND = { rock: 0, floor: 1, pillar: 2, skin: 3, tower: 4, bridge: 5, stand: 6, work: 7, water: 8, bench: 9 } as const
interface Cut { zone: P.ZoneId; out: Outline; lo: High; /** Infinity: open to the sky */ hi: High; /** inside the tower, where the solids of the court do not count */ inner?: boolean; bent?: boolean; /** its ceilings are laid by themselves: the walls go up to the highest and stop where each begins */ bare?: number; /** one of those ceilings, in this room: no walls where the room has its own */ under?: Outline; kind?: number }
interface Mass { zone: P.ZoneId; out: Outline; lo: High; hi: High; kind: number; bent?: boolean }

type P2 = readonly [number, number]
const middle = (t: P2[]): P2 => [t.reduce((n, p) => n + p[0], 0) / t.length, t.reduce((n, p) => n + p[1], 0) / t.length]
/** A piece without hollows parted along the line through a and b, if what lies between them runs through it. */
function parted(t: P2[], a: P2, b: P2): P2[][] {
  const ex = b[0] - a[0], ez = b[1] - a[1], l = Math.hypot(ex, ez), d = t.map(([x, z]) => { const v = (ex * (z - a[1]) - ez * (x - a[0])) / l; return Math.abs(v) < 1e-6 ? 0 : v }); if (!d.some((v) => v > 0) || !d.some((v) => v < 0)) return [t]
  const left: P2[] = [], right: P2[] = [], on: number[] = []; t.forEach((p, k) => { const q = t[(k + 1) % t.length], u = d[k], v = d[(k + 1) % t.length]; if (u >= 0) left.push(p); if (u <= 0) right.push(p); if (u === 0) on.push(((p[0] - a[0]) * ex + (p[1] - a[1]) * ez) / l); if (u * v < 0) { const f = u / (u - v), m: P2 = [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]; left.push(m); right.push(m); on.push(((m[0] - a[0]) * ex + (m[1] - a[1]) * ez) / l) } })
  return Math.min(l, Math.max(...on)) - Math.max(0, Math.min(...on)) > 1e-5 ? [left, right] : [t]
}
/** The same piece with every one of these points that lies on one of its sides. */
const joined = (t: P2[], all: P2[]): P2[] => t.flatMap((a, k) => { const b = t[(k + 1) % t.length], ex = b[0] - a[0], ez = b[1] - a[1], l = Math.hypot(ex, ez); if (l < 1e-9) return [a]; const on: [number, P2][] = []; for (const p of all) { const s = ((p[0] - a[0]) * ex + (p[1] - a[1]) * ez) / l; if (s < 1e-5 || s > l - 1e-5 || Math.abs((ex * (p[1] - a[1]) - ez * (p[0] - a[0])) / l) > 1e-5 || on.some(([q]) => Math.abs(q - s) < 1e-5)) continue; on.push([s, p]) } return [a, ...on.sort((p, q) => p[0] - q[0]).map(([, p]) => p)] })

const flat = (v: number): High => () => v, SKY = 400, { C1 } = P
export function plain({ leaf = 0.05, only }: { /** the finest tile, metres */ leaf?: number; /** lay the tiles of these rooms alone; the air is that of the whole plan */ only?: ReadonlySet<string> } = {}): Plain {
  const cuts: Cut[] = [], mass: Mass[] = [], L = P.LAYOUT
  const cut = (zone: P.ZoneId, shape: Shape, lo: number | High, hi: number | High, o: Partial<Cut> = {}) => cuts.push({ zone, out: outline(shape), lo: typeof lo === 'number' ? flat(lo) : lo, hi: typeof hi === 'number' ? flat(hi) : hi, ...o })
  const put = (zone: P.ZoneId, shape: Shape, lo: number | High, hi: number | High, kind: number = KIND.pillar, bent = false) => mass.push({ zone, out: outline(shape), lo: typeof lo === 'number' ? flat(lo) : lo, hi: typeof hi === 'number' ? flat(hi) : hi, kind, bent })

  /* ---------------------------------------------------------------- rooms */
  const VAULTED = new Set(['nave', 'dome', 'bazaar', 'workshop'])
  for (const r of L.rooms) {
    if (OWN.has(r.id) || r.id === 'terrace' || r.id === 'bridge') continue // floors of stone in a room's air: below
    if (r.id.startsWith('balcony')) { const az = +r.id.slice(8), { w, up } = P.portal(az); cut('upper', { k: 'strip', p: polar(C1, 44, az), q: polar(C1, 39, az), w }, P.RING.up, P.RING.up + up); continue }
    const y = r.y ?? 0, lo: High = typeof y === 'function' ? y : flat(y), top = r.h
    cut(r.zone, r.shape, lo, top === undefined ? SKY : VAULTED.has(r.id) && r.clear ? (x, z) => lo(x, z) + r.clear!(x, z) + (r.id === 'nave' ? 0.4 : 0) : (x, z) => lo(x, z) + top, { inner: r.id === 'sanctum', bare: r.id === 'workshop' || r.id === 'bazaar' ? top : undefined, bent: typeof y === 'function' || VAULTED.has(r.id) })
  }
  for (const s of P.MUSEUM.spaces) if (s.kind === 'door') {
    const tower = s.id === 'court-sanctum' || s.id.startsWith('tower.'); if (s.id === 'balcony-0-terrace') continue
    cut(s.zone, s.out.shape, (x, z) => s.floors(x, z)[0], (x, z) => s.floors(x, z)[0] + Math.min(s.h, 9), { inner: tower })
  }
  // the Nave's round window, through the outer wall of the Upper Walk
  { const { zc, windowY: y, windowR: R, x0 } = P.NAVE, h = (z: number) => Math.sqrt(Math.max(0, R * R - (z - zc) ** 2)); cut('nave', box(P.WINDOW.x, zc - R, x0 + 0.2, zc + R), (_, z) => y - h(z), (_, z) => y + h(z), { bent: true }) }

  /* ---------------------------------------------------------- light from above */
  const shaft = (zone: P.ZoneId, shape: Shape, from: number) => cut(zone, shape, from, SKY)
  { const m = (P.MARBLE.r0 + P.MARBLE.r1) / 2; shaft('marble', { k: 'sector', c: C1, r0: m - P.MARBLE.slot, r1: m + P.MARBLE.slot, a0: P.MARBLE.a0 + 3, a1: P.MARBLE.a1 - 12 }, P.MARBLE.h - 0.1) }
  for (const w of ['workshop', 'bazaar'] as const) for (const [out, left, a, b] of P.WING_SKY[w]) shaft(w, { k: 'poly', p: ([[-a, -b], [a, -b], [a, b], [-a, b]] as const).map(([x, z]) => P.inWing(w, out + x, left + z)) }, /* not a strip: its ends would count as open */ w === 'workshop' ? P.quarryTop(out, left) - 0.1 : P.marketTop(out, left) - 1.5)
  for (const s of P.WING_SKY.workshop) { const [out, left, a, b] = s, { wide: f, rate, foot } = P.skyTop(s), h = P.quarryTop(out, left); cut('workshop', { k: 'poly', p: ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([p, q]) => P.inWing('workshop', out + p * (a + f), left + q * (b + f))) }, (x, z) => { const [o, l] = P.ofWing('workshop', x, z); const d = Math.max(Math.abs(o - out) - a, Math.abs(l - left) - b); return d > 0 ? foot + d / rate : h }, SKY, { bent: true }) }
  // the ceilings of the wings, each by itself, so that the rock between two of them is cut upright: the quarry's bed by bed; the market's bays, its street and the dome of its crossing
  const roof = (w: 'workshop' | 'bazaar', a: number, b: number, l: number, r: number, hi: High, lo: number, but: (x: number, z: number) => boolean = () => false, bent = false) => {
    const o = outline(L.rooms.find((q) => q.id === w)!.shape), q = outline({ k: 'poly', p: ([[a, l], [b, l], [b, r], [a, r]] as const).map(([x, z]) => P.inWing(w, x, z)) }); cuts.push({ zone: w, out: { ...q, holds: (x, z, m) => q.holds(x, z, m) && o.holds(x, z) && !but(x, z) }, lo: flat(lo), hi, bent, under: o })
  }
  for (const [a, b, l, r, h] of P.CUTS) roof('workshop', a, b, l, r, flat(h), P.LOWEST - 0.4)
  { const { half, niche, mid, cross } = P.STREET, S = P.SIDE, low = S.h - 0.5, top: High = (x, z) => P.marketTop(...P.ofWing('bazaar', x, z)), oct = outline({ k: 'poly', p: [...Array(8)].map((_, k): Pt => { const a = ((k + 0.5) * Math.PI) / 4, q = cross / Math.cos(Math.PI / 8); return P.inWing('bazaar', mid + q * Math.cos(a), q * Math.sin(a)) }) }), but = (x: number, z: number) => oct.holds(x, z)
    for (const [a, b] of [[S.x0, mid], [mid, S.x1]]) { for (const [l, r] of [[-S.half, -half], [half, S.half]]) roof('bazaar', a, b, l, r, flat(S.h), niche - 0.1, but); roof('bazaar', a, b, -half, half, top, low, but, true) }
    for (const [l, r] of [[-11, -S.half], [S.half, 11]]) roof('bazaar', S.x0, S.x1, l, r, flat(niche), niche - 0.5)
    cuts.push({ zone: 'bazaar', out: oct, lo: flat(low), hi: top, bent: true, under: outline(L.rooms.find((q) => q.id === 'bazaar')!.shape) }) }

  /* ------------------------------------------------------ water, below the floors */
  const M = P.MONO
  north({ cut, put, SKY, KIND })
  cut('court', { k: 'poly', p: P.moat(M.moatOut) }, M.bed, 0.01)

  /* ------------------------------------------------------------- what stands */
  put('court', { k: 'poly', p: P.moat(M.moatIn) }, M.bed, 0, KIND.floor)
  for (const [half, y0, y1] of [[M.half, 0, 13.7], [7.4, 13.7, 21.7], [5.5, 21.7, 28], [2.6, 28, M.h]] as const) put('court', block(0, M.z, half), y0, y1, KIND.tower)
  const B = P.BRIDGE, deck: High = (_, z) => { const a = C1[1] - B.from, b = C1[1] - B.ledge; return B.y0 + (B.y1 - B.y0) * Math.max(0, Math.min(1, (z - a) / (b - a))) }, under: High = (x, z) => deck(x, z) - B.deck
  /** A pierced parapet along a line: a foot, a rail, and a post at every step. */
  const rail = (zone: P.ZoneId, a: Pt, b: Pt, y: High, kind: number, step = 0.42, tall = 0.95) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.2) return; const n = Math.max(1, Math.round(l / step)), u: Pt = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], line: Shape = { k: 'strip', p: a, q: b, w: 0.17 }
    put(zone, line, (x, z) => y(x, z) - 0.02, (x, z) => y(x, z) + 0.14, kind, true); put(zone, line, (x, z) => y(x, z) + tall - 0.13, (x, z) => y(x, z) + tall, kind, true)
    for (let i = 0; i <= n; i++) { const x = a[0] + ((b[0] - a[0]) * i) / n, z = a[1] + ((b[1] - a[1]) * i) / n, h = i % 4 ? 0.055 : 0.085; put(zone, { k: 'strip', p: [x - u[0] * h, z - u[1] * h], q: [x + u[0] * h, z + u[1] * h], w: 0.12 }, (q, w) => y(q, w) + 0.13, (q, w) => y(q, w) + tall - 0.12, kind) }
  }
  const up = flat(P.RING.up), into = (p: Pt, d: number): Pt => polar(C1, Math.hypot(p[0] - C1[0], p[1] - C1[1]) + d, azimuth(C1, p))
  for (const az of P.FOLDS) {
    const { edge, pillars } = P.fold(az); for (let i = 1; i < edge.length; i++) rail('upper', into(edge[i - 1], 0.14), into(edge[i], 0.14), up, KIND.bridge)
    for (const [x, z] of pillars) put('upper', disc(x, z, 0.24), P.RING.up, P.RING.up + 5.1, KIND.pillar)
    if (P.PROWS.includes(az)) { const nose = edge.slice(1, -1); put('upper', { k: 'poly', p: [...nose, polar(C1, 36.8, az)] }, P.RING.up - 0.4, P.RING.up, KIND.bridge); put('upper', { k: 'poly', p: [...nose.map((p) => into(p, -0.25)), polar(C1, 36.8, az)] }, P.RING.up + 4.5, P.RING.up + 4.75, KIND.bridge); for (const p of [nose[1], nose[4]]) put('upper', disc(...into(p, 0.2), 0.11), P.RING.up, P.RING.up + 4.55, KIND.bridge) }
  }
  for (const { edge: [a, b] } of P.WINDOWS) rail('upper', into(a, 0.14), into(b, 0.14), up, KIND.bridge)
  for (const az of P.OPEN_POINTS) {
    const { edge, out, posts } = P.balcony(az), { up: top } = P.portal(az); put('upper', { k: 'poly', p: out }, P.RING.up - 0.4, P.RING.up, KIND.bridge); put('upper', { k: 'poly', p: out.map((p) => into(p, -0.2)) }, P.RING.up + top - 0.5, P.RING.up + top - 0.28, KIND.bridge)
    for (const [x, z] of posts) put('upper', disc(x, z, 0.12), P.RING.up, P.RING.up + top - 0.45, KIND.bridge)
    for (let i = 1; i < edge.length; i++) { const a = into(edge[i - 1], 0.1), b = into(edge[i], 0.1); if (az === 0 && i === 3) for (const s of [-1, 1]) rail('upper', [s * (B.w / 2 + 0.1), a[1]], s < 0 ? a : b, up, KIND.bridge); else rail('upper', a, b, up, KIND.bridge) }
  }
  put('upper', block(...C1, B.ledge), B.y1 - 0.8, B.y1, KIND.tower) // the terrace on the tower
  { const z0 = C1[1] - B.from - 0.3, z1 = C1[1] - B.ledge, w = B.w / 2 + 0.14; put('upper', box(-w, z0, w, z1), under, deck, KIND.bridge, true); for (const s of [-1, 1]) rail('upper', [s * (w - 0.09), z0 + 0.3], [s * (w - 0.09), z1], deck, KIND.bridge) }
  for (const s of [[-B.ledge, -B.ledge, B.ledge, -B.ledge + 0.3], [-B.ledge, B.ledge - 0.3, B.ledge, B.ledge], [-B.ledge, -B.ledge, -B.ledge + 0.3, B.ledge], [B.ledge - 0.3, -B.ledge, B.ledge, B.ledge]]) for (const [a, b] of s[1] === -B.ledge && s[3] < 0 ? [[s[0], -B.w / 2 - 0.3], [B.w / 2 + 0.3, s[2]]] : [[s[0], s[2]]]) put('upper', box(a, C1[1] + s[1], b, C1[1] + s[3]), B.y1, B.y1 + 1.05, KIND.tower)
  for (const z of B.piers) { // slender piers, with brackets that reach out under the deck
    put('court', block(0, z, ...B.pier), P.MONO.bed, (x, q) => under(x, q) + 0.02, KIND.bridge); put('court', block(0, z, 0.62, 0.55), 0, 0.5, KIND.bridge)
    for (const [k, d] of [[0.9, 0.95], [1.7, 0.62], [2.5, 0.3]] as const) put('court', block(0, z, 0.5, k), (x, q) => under(x, q) - d, (x, q) => under(x, q) + 0.02, KIND.bridge, true)
  }
  for (const [x, z] of P.MARKET_POSTS) put('bazaar', disc(x, z, 0.24), 0, P.SIDE.h)
  for (const k of [-1, 1]) for (const [i, a] of [P.SIDE.x0, ...P.POSTS].entries()) { const b = P.POSTS[i] ?? P.SIDE.x1, at = (o: number) => P.inWing('bazaar', o, k * P.STREET.half); if (b - a < 8) put('bazaar', { k: 'strip', p: at(a), q: at(b), w: 0.44 }, (x, z) => { const t = (2 * (P.ofWing('bazaar', x, z)[0] - a)) / (b - a) - 1; return P.SIDE.h - 1.8 + 1.65 * Math.sqrt(Math.max(0, 1 - t * t)) }, P.SIDE.h + 0.05, KIND.pillar, true) } // arches from pillar to pillar
  const shed = outline(L.rooms.find((r) => r.id === 'workshop')!.shape), ways = P.MUSEUM.spaces.filter((s) => s.kind === 'door' && s.id.includes('workshop')).map((s) => s.out)
  for (const [k, steps] of [[-1, P.STEPS.right], [1, P.STEPS.left]] as const) for (const [i, [a, h]] of steps.entries()) { const b = steps[i + 1]?.[0] ?? 13; put('workshop', { k: 'poly', p: ([[P.SIDE.x0, a], [P.SIDE.x1 + 1, a], [P.SIDE.x1 + 1, b], [P.SIDE.x0, b]] as const).map(([x, z]) => P.inWing('workshop', x, k * z)) }, 0, h, KIND.pillar); const m = mass[mass.length - 1], o = m.out; m.out = { ...o, holds: (x, z, q) => o.holds(x, z, q) && shed.holds(x, z, -0.05) && !ways.some((w) => w.holds(x, z)) } } // broken through where a door goes
  put('court', box(-M.bridge, M.z + M.half, M.bridge, M.z + M.moatOut * Math.SQRT2 + 1), -0.7, 0, KIND.floor)
  for (const [x, z] of P.NAVE_COLS) put('nave', disc(x, z, 0.5), 0, 7.6)
  for (const k of [-1, 1]) put('nave', block((P.NAVE.x0 + P.NAVE.x1) / 2, P.NAVE.zc + k * P.NAVE.col, (P.NAVE.x1 - P.NAVE.x0) / 2, 0.35), 7.2, 11.8) // the beam that carries the vault
  for (const [x, z] of P.CLOISTER) put('ring', disc(x, z, 0.42), 0, P.RING.h)
  for (const [x, z] of P.PORTAL) put('court', block(x, z, 0.8), 0, 9)
  put('nave', disc(P.STUPA.x, P.STUPA.z, P.STUPA.r), 0, (x, z) => 1.9 + Math.sqrt(Math.max(0, P.STUPA.r ** 2 - Math.hypot(x - P.STUPA.x, z - P.STUPA.z) ** 2)), KIND.pillar, true)
  for (const f of P.COURT_FALLS) put('court', disc(f.x, f.z, f.r), 0, 0.5)
  for (const [x, z, w, d, h] of P.BLOCKS) put('workshop', disc(x, z, Math.max(w, d)), 0, h)
  for (const b of P.BENCHES) { const s = L.solids!.find((q) => q.shape.k === 'poly' && near(q.shape.p, b.x, b.z)); if (s) put(b.zone, s.shape, b.y, b.y + P.BENCH.h, KIND.bench) }

  /* --------------------------------------------------------------- the stone */
  const CELL = 6, grid = new Map<string, { cuts: Cut[]; mass: Mass[] }>()
  const file = (o: Outline, add: (g: { cuts: Cut[]; mass: Mass[] }) => void) => { const b = o.box; for (let i = Math.floor((b.x0 - 0.2) / CELL); i <= Math.floor((b.x1 + 0.2) / CELL); i++) for (let j = Math.floor((b.z0 - 0.2) / CELL); j <= Math.floor((b.z1 + 0.2) / CELL); j++) { const k = `${i},${j}`; let g = grid.get(k); if (!g) grid.set(k, (g = { cuts: [], mass: [] })); add(g) } }
  for (const c of cuts) file(c.out, (g) => g.cuts.push(c)); for (const m of mass) file(m.out, (g) => g.mass.push(m))
  const stairs = L.stairs!.map((s) => ({ s, t: turning(s), h: 2.35 })), NONE = { cuts: [], mass: [] }
  const inStair = (x: number, y: number, z: number) => stairs.some(({ s, t, h }) => { const d = Math.hypot(x - s.c[0], z - s.c[1]); return d < s.r && d > t.core && t.floors(x, z).some((f) => y > f && y < f + h) })
  const inMass = (x: number, y: number, z: number, but?: Mass) => (grid.get(`${Math.floor(x / CELL)},${Math.floor(z / CELL)}`) ?? NONE).mass.some((m) => m !== but && y > m.lo(x, z) && y < m.hi(x, z) && m.out.holds(x, z))
  const air = (x: number, y: number, z: number) => {
    if (inStair(x, y, z)) return true
    const g = grid.get(`${Math.floor(x / CELL)},${Math.floor(z / CELL)}`) ?? NONE; let open = false
    for (const c of g.cuts) if (y > c.lo(x, z) && y < c.hi(x, z) && c.out.holds(x, z)) { if (c.inner) return true; open = true }
    return open && !inMass(x, y, z)
  }

  /* --------------------------------------------------------------- the tiles */
  const pos: number[] = [], own: string[] = [], kinds: number[] = []
  /** Tiles over u × v, split until each is all kept or all left out. `at` gives a point, `keep` whether it stays, `into` the way to the air. */
  const lay = (nu: number, nv: number, su: number, sv: number, at: (u: number, v: number) => V3, keep: (p: V3) => boolean, into: (p: V3) => V3, zone: string, kind: number, /** nothing to keep anywhere near */ bare: (p: V3, reach: number) => boolean = () => false, /** follow a curve: the tiles that meet along it have to lie on it both */ curved = false, /** a tile that is less than half wanted stays away: it would stand out into the opening beside it, seen from behind */ tidy = false) => {
    const flatly = (u0: number, v0: number, u1: number, v1: number) => { const u = (u0 + u1) / 2, v = (v0 + v1) / 2; return [[at(u0, v0), at(u1, v0), at(u, v0)], [at(u0, v1), at(u1, v1), at(u, v1)], [at(u0, v0), at(u0, v1), at(u0, v)], [at(u1, v0), at(u1, v1), at(u1, v)]].every(([a, b, m]) => Math.abs((a[1] + b[1]) / 2 - m[1]) < 0.025) }
    const tile = (u0: number, v0: number, u1: number, v1: number, lu: number, lv: number) => {
      let yes = 0; for (const a of [0.02, 0.5, 0.98]) for (const b of [0.02, 0.5, 0.98]) if (keep(at(u0 + (u1 - u0) * a, v0 + (v1 - v0) * b))) yes++
      if (!yes) { const m = at((u0 + u1) / 2, (v0 + v1) / 2), r = Math.hypot(lu, lv) / 2; if (Math.max(lu, lv) <= SLIVER || bare(m, r) || amid(m, r)) return } // a larger one may hide a strip that is kept between the nine places asked
      if (Math.max(lu, lv) > leaf && (yes < 9 || (curved && !flatly(u0, v0, u1, v1)))) { const hu = lu > leaf && lu > lv * 0.5, hv = lv > leaf && lv > lu * 0.5, um = hu ? [u0, (u0 + u1) / 2, u1] : [u0, u1], vm = hv ? [v0, (v0 + v1) / 2, v1] : [v0, v1]; for (let i = 1; i < um.length; i++) for (let j = 1; j < vm.length; j++) tile(um[i - 1], vm[j - 1], um[i], vm[j], hu ? lu / 2 : lu, hv ? lv / 2 : lv); return }
      if (tidy && yes < 5) return
      const q = [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)], n = into(at((u0 + u1) / 2, (v0 + v1) / 2)), e = [0, 1, 2].map((k) => q[2][k] - q[0][k]), f = [0, 1, 2].map((k) => q[3][k] - q[1][k]), c = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], w = c[0] * n[0] + c[1] * n[1] + c[2] * n[2] > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]
      for (const k of w) pos.push(...q[k]); own.push(zone, zone); kinds.push(kind, kind)
    }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) tile(i / nu, j / nv, (i + 1) / nu, (j + 1) / nv, su / nu, sv / nv)
  }
  const SLIVER = 0.32
  /** Well inside one room's air, with nothing standing about: there is no rock to lay a tile on. */
  const amid = ([x, y, z]: V3, r: number) => { const g = grid.get(`${Math.floor(x / CELL)},${Math.floor(z / CELL)}`); return !!g && !g.mass.length && g.cuts.some((c) => y - 2 * r - 0.05 > c.lo(x, z) && y + 2 * r + 0.05 < c.hi(x, z) && c.out.depth(x, z) > r + 0.05 && [-1, 1].every((k) => c.out.holds(x + k * r, z + k * r) && c.out.holds(x + k * r, z - k * r))) }
  const E = 0.03, UP: V3 = [0, 1, 0], DOWN: V3 = [0, -1, 0]
  /** A floor or a ceiling over an outline. */
  const sheet = (o: Outline, y: High, bent: boolean, keep: (p: V3) => boolean, n: V3, zone: string, kind: number) => { const { x0, x1, z0, z1 } = o.box, w = x1 - x0, d = z1 - z0, s = bent ? 0.5 : 2.5; lay(Math.max(1, Math.ceil(w / s)), Math.max(1, Math.ceil(d / s)), w, d, (u, v) => { const x = x0 + w * u, z = z0 + d * v; return [x, y(x, z), z] }, (p) => o.holds(p[0], p[2]) && keep(p), () => n, zone, kind, (p, r) => p[1] >= SKY || o.depth(p[0], p[2]) < -r - 0.05, bent) }
  /** The walls along an outline. `side` 1: air within, -1: air without. */
  const wall = (o: Outline, lo: High, hi: (x: number, z: number, a: number, b: number) => number, bent: boolean, side: 1 | -1, keep: (p: V3, out: V3) => boolean, zone: string, kind: number) => { for (const ring of o.rings()) ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 1e-4) return
    let nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l; const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; const on = o.holds(mx + nx * 0.05, mz + nz * 0.05), off = o.holds(mx - nx * 0.05, mz - nz * 0.05) /* a strip does not count its ends in its depth */; if (on === off ? o.depth(mx + nx * 0.05, mz + nz * 0.05) > o.depth(mx - nx * 0.05, mz - nz * 0.05) : on) { nx = -nx; nz = -nz } // away from what the outline holds
    const tall = Math.max(...[0, 0.5, 1].map((k) => { const x = a[0] + (b[0] - a[0]) * k, z = a[1] + (b[1] - a[1]) * k; return hi(x, z, nx, nz) - lo(x, z) })); if (!(tall > 0)) return
    lay(Math.max(1, Math.ceil(l / (bent ? 0.5 : 2.5))), Math.ceil(tall / 2.5), l, tall, (u, v) => { const x = a[0] + (b[0] - a[0]) * u, z = a[1] + (b[1] - a[1]) * u, y0 = lo(x, z), y1 = Math.max(y0, hi(x, z, nx, nz)); return [x, y0 + (y1 - y0) * v, z] }, (p) => keep(p, [p[0] + nx * E, p[1], p[2] + nz * E]), () => [-nx * side, 0, -nz * side], zone, kind, undefined, bent)
  }) }
  // The skin is flat between its corners a metre apart, however finely it is split along an edge: so no crack opens where large tiles meet small ones.
  const known = new Map<number, number>(), corner = (i: number, j: number) => { const k = (i + 5000) * 10000 + j + 5000; let y = known.get(k); if (y === undefined) known.set(k, (y = P.mountainY(i, j))); return y }
  const skin: High = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = corner(i, j), b = corner(i + 1, j + 1); return u >= v ? a + u * (corner(i + 1, j) - a) + v * (b - corner(i + 1, j)) : a + v * (corner(i, j + 1) - a) + u * (b - corner(i, j + 1)) }
  for (const c of cuts) {
    if (only && !only.has(c.zone)) continue
    const mine = (x: number, y: number, z: number) => c.inner || !inMass(x, y, z)
    sheet(c.out, c.lo, !!c.bent, ([x, y, z]) => mine(x, y + E, z) && !air(x, y - E, z), UP, c.zone, KIND.floor)
    if (!c.bare) sheet(c.out, c.hi, !!c.bent, ([x, y, z]) => y < SKY && mine(x, y - E, z) && !air(x, y + E, z), DOWN, c.zone, KIND.rock)
    wall(c.out, c.lo, (x, z, u, v) => { if (c.bare) return c.bare; const top = c.hi(x - u * E, z - v * E); return top >= SKY ? skin(x + u * 0.05, z + v * 0.05) : top }, !!c.bent, 1, ([x, y, z], o) => (!c.bare || y < c.hi(2 * x - o[0], 2 * z - o[2])) && (!c.under || c.under.holds(o[0], o[2], -0.02)) && mine(2 * x - o[0], y, 2 * z - o[2]) && !air(o[0], y, o[2]), c.zone, KIND.rock)
  }
  for (const m of mass) {
    if (only && !only.has(m.zone)) continue
    const free = (x: number, y: number, z: number) => air(x, y, z) && !inMass(x, y, z, m), hollow = (x: number, y: number, z: number) => air(x, y, z) // inside the tower are rooms of its own
    sheet(m.out, m.hi, !!m.bent, ([x, y, z]) => free(x, y + E, z), UP, m.zone, m.kind); sheet(m.out, m.lo, !!m.bent, ([x, y, z]) => free(x, y - E, z), DOWN, m.zone, m.kind)
    wall(m.out, m.lo, m.hi, !!m.bent, -1, ([x, y, z], o) => free(...o) && !hollow(2 * x - o[0], y, 2 * z - o[2]), m.zone, m.kind)
  }
  for (const { s, t, h } of stairs) {
    const zone = L.rooms.find((r) => r.id === s.a)!.zone; if (only && !only.has(zone)) continue; const steps = Math.ceil((s.y1 - s.y0) / 0.18), tread = (t.sweep - 60) / steps, near = t.core - 0.01, far = s.r + 0.03 /* into the wall and the post, which are round while a step's edges are straight: between them one would look out through the rock */, at = (u: number, r: number, y: number): V3 => { const p = polar(s.c, r, s.foot + t.dir * u); return [p[0], y, p[1]] }
    const quad = (a: V3, b: V3, c: V3, d: V3, n: V3, kind: number = KIND.floor) => lay(1, 1, leaf, leaf, (u, v) => [0, 1, 2].map((k) => (a[k] * (1 - u) + b[k] * u) * (1 - v) + (d[k] * (1 - u) + c[k] * u) * v) as V3, () => true, () => n, zone, kind)
    const ringed = s.a === 'ring', E0 = t.sweep - 390, E1 = t.sweep - 330, over = (u: number, y: number) => (s.b !== 'rim' ? (ringed && u > E0 && u < E1 ? Math.min(y + h, s.y1 - 0.06) : y + h) : u > E1 ? 0 : Math.min(y + h, s.y1 - 0.06) /* under the last landing the stone is thin */) // the ceiling over a step; none where the stair comes out into the open
    const slab = (u0: number, u1: number, y: number) => { const n = Math.ceil((u1 - u0) / 10), us = [...Array.from({ length: n + 1 }, (_, k) => u0 + ((u1 - u0) * k) / n), ...(ringed || s.b === 'rim' ? [E0, E1].filter((e) => e > u0 + 0.01 && e < u1 - 0.01) : [])].sort((p, q) => p - q); for (let k = 1; k < us.length; k++) { const a = us[k - 1], b = us[k], lid = over((a + b) / 2, y); quad(at(a, near, y), at(b, near, y), at(b, far, y), at(a, far, y), UP); if (lid) quad(at(a, near, lid), at(b, near, lid), at(b, far, lid), at(a, far, lid), DOWN, KIND.rock) } }
    slab(-30, 30, s.y0); slab(t.sweep - 30, t.sweep + 30, s.y1)
    const along = (u: number): V3 => { const p = polar([0, 0], 1, s.foot + t.dir * (u + 90)); return [p[0], 0, p[1]] }
    for (const [u, y, k] of [[-30, s.y0, 1], [t.sweep + 30, s.y1, -1]]) quad(at(u, near, y), at(u, far, y), at(u, far, y + h), at(u, near, y + h), along(u).map((v) => v * k) as V3, KIND.rock)
    for (let k = 0; k < steps; k++) { const u = 30 + k * tread, y = s.y0 + ((k + 1) / steps) * (s.y1 - s.y0), d = y - (s.y1 - s.y0) / steps; slab(u, u + tread, y); quad(at(u, near, d), at(u, far, d), at(u, far, y), at(u, near, y), along(u).map((v) => -v) as V3); const lo = over(u - 0.01, d), hi = over(u + 0.01, y); if (lo && hi > lo) quad(at(u, near, lo), at(u, far, lo), at(u, far, hi), at(u, near, hi), along(u), KIND.rock) }
    if (ringed) { const y = s.y0 + (Math.ceil((E1 - 30) / tread) / steps) * (s.y1 - s.y0), lo = over(E1 - 0.01, y), hi = over(E1 + 0.01, y); if (hi > lo) quad(at(E1, near, lo), at(E1, far, lo), at(E1, far, hi), at(E1, near, hi), along(E1), KIND.rock) }
    if (s.b === 'rim') { const lid = over(E1 - 0.01, s.y0 + (Math.ceil((E1 - 30) / tread) / steps) * (s.y1 - s.y0)); quad(at(E1, near, lid), at(E1, far, lid), at(E1, far, s.y1), at(E1, near, s.y1), along(E1), KIND.rock)
      for (let u = t.sweep - 30 - tread; u < t.sweep + 29.9; ) { const v = Math.min(t.sweep + 30, u + 7.5), m = polar([0, 0], 1, s.foot + t.dir * (u + v) / 2); quad(at(u, far, s.y1 - 0.1), at(v, far, s.y1 - 0.1), at(v, far, s.y1), at(u, far, s.y1), [m[0], 0, m[1]]); u = v } } // the landing's own edge, and its side, for the ground round the mouth lies a hand's breadth of sand lower
    /* what is cut into its outer wall: niches for the lamps, slits to the court. Both begin and end on lines the wall is laid by, two columns wide */
    const niches = P.NICHES.filter((q) => q.stair === s.id), slits = P.SLITS.filter((q) => q.stair === s.id), holes = [...niches, ...slits], holed = (x: number, y: number, z: number) => holes.some((q) => y > q.y0 && y < q.y1 && Math.abs(((azimuth(s.c, [x, z]) - q.az + 540) % 360) - 180) < P.COURSE)
    const four = (p: V3[], to: V3, kind: number = KIND.rock) => { const [a, b, c, d] = p, m = [0, 1, 2].map((k) => to[k] - (a[k] + b[k] + c[k] + d[k]) / 4) as V3; quad(a, b, c, d, m, kind) }
    for (const q of niches) {
      const mid = polar(s.c, s.r, q.az), side = [-1, 1].map((e) => polar(s.c, s.r, q.az + e * P.COURSE)), out = polar([0, 0], 1, q.az), T = q.y1 - q.y0, deep = 0.3
      const at = (a: number, v: number, d: number): V3 => { const e = side[a < 0 ? 0 : 1], w = Math.abs(a); return [mid[0] + (e[0] - mid[0]) * w + out[0] * d, q.y0 + v * T, mid[1] + (e[1] - mid[1]) * w + out[1] * d] }, axis: V3 = [s.c[0], q.y0 + T / 2, s.c[1]], heart = at(0, 0.45, 0.12)
      // a pointed head cut in the wall, the hollow drawing in a little behind it; its sill falls a hair to the front
      const half = [[-0.78, 0], [-0.78, 0.5], [-0.69, 0.68], [-0.44, 0.83], [0, 0.93]] as const, rim = [[-1, 0], [-1, 0.5], [-1, 1], [-0.44, 1], [0, 1]] as const, both = (l: readonly (readonly [number, number])[]) => [...l, ...[...l].reverse().slice(1).map(([a, v]) => [-a, v] as const)], A = both(half), R = both(rim), back = A.map(([a, v]) => [a * 0.84, v ? v * 0.93 : 0.025] as const)
      for (let i = 1; i < A.length; i++) { four([at(...R[i - 1], 0), at(...R[i], 0), at(...A[i], 0), at(...A[i - 1], 0)], axis); four([at(...A[i - 1], 0), at(...A[i], 0), at(...back[i], deep), at(...back[i - 1], deep)], heart); four([at(...back[i - 1], deep), at(...back[i], deep), at(0, 0.4, deep), at(0, 0.4, deep)], heart) }
      four([at(...back[0], deep), at(0, 0.4, deep), at(0, 0.4, deep), at(...back.at(-1)!, deep)], heart)
      for (const e of [-1, 1]) four([at(e * 0.78, 0, 0), at(0, 0, 0), at(0, 0.025, deep), at(e * 0.78 * 0.84, 0.025, deep)], heart)
    }
    for (const q of slits) {
      const edge = (y: number): V3[] => [-1, 0, 1].map((e) => { const p = polar(s.c, s.r, q.az + e * P.COURSE); return [p[0], y, p[1]] }), g = Math.sign((edge(0)[2][0] - edge(0)[0][0]) * q.along[0] + (edge(0)[2][2] - edge(0)[0][2]) * q.along[1]), mouth = (y: number): V3[] => [-1, 0, 1].map((e) => [q.at[0] + q.along[0] * g * e * (P.SLIT / 2), y, q.at[1] + q.along[1] * g * e * (P.SLIT / 2)])
      const lo = edge(q.y0), hi = edge(q.y1), LO = mouth(q.out[0]), HI = mouth(q.out[1]), heart: V3 = [0, 1, 2].map((k) => (lo[1][k] + hi[1][k] + LO[1][k] + HI[1][k]) / 4) as V3
      for (const i of [0, 1]) { four([lo[i], lo[i + 1], LO[i + 1], LO[i]], heart); four([hi[i], hi[i + 1], HI[i + 1], HI[i]], heart) } for (const i of [0, 2]) four([lo[i], hi[i], HI[i], LO[i]], heart)
    }
    const tube = (r: number, k: 1 | -1) => { const n = 48, y0 = s.y0, y1 = s.y1 + h, m = Math.ceil((y1 - y0) / 1.2); lay(n, m, 2 * Math.PI * r, y1 - y0, (u, v) => { const p = polar(s.c, r, u * 360); return [p[0], y0 + (y1 - y0) * v, p[1]] }, ([x, y, z]) => { const l = Math.hypot(x - s.c[0], z - s.c[1]), u = (x - s.c[0]) / l, v = (z - s.c[1]) / l; return k < 0 /* the post in the middle is one stone from foot to head */ || (!holed(x, y, z) && !air(x + u * E * 2, y, z + v * E * 2) && (inStair(x - k * u * E, y, z - k * v * E) || !air(x - k * u * E, y, z - k * v * E)) /* it goes on behind the steps, or a tile only half in sight would be missing whole */) }, ([x, , z]) => [-k * (x - s.c[0]), 0, -k * (z - s.c[1])], zone, KIND.rock, undefined, false, true) }
    tube(s.r, 1); tube(t.core, -1)
  }

  /* ----------------------------------------------------------- the mountain */
  if (!only || only.has('rim')) { const open = cuts.filter((c) => { const b = c.out.box; return c.hi((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2) >= SKY }), x0 = -190, x1 = 210, z0 = P.COUNTRY.z0 - 8, z1 = 190, kept = (x: number, z: number) => !open.some((c) => c.out.holds(x, z)) && !inStair(x, skin(x, z) - 0.2, z)
    // tiles a metre wide, each of two triangles, cut along the very lines the openings are drawn with: an edge laid of small squares would be a comb
    const N = x1 - x0, lines = new Map<number, [P2, P2][]>(), mouths = stairs.filter(({ s }) => s.b === 'rim'), stair = (i: number, j: number) => mouths.some(({ s }) => Math.hypot(i + 0.5 - s.c[0], j + 0.5 - s.c[1]) < s.r + 0.9), id = (i: number, j: number) => (j - z0) * N + i - x0
    for (const c of open) for (const ring of c.out.rings()) ring.forEach((a, k) => { const b = ring[(k + 1) % ring.length], ex = b[0] - a[0], ez = b[1] - a[1], l = Math.hypot(ex, ez); if (l < 1e-6) return; const to = (lo: number, hi: number, v: number) => Math.max(lo, Math.min(hi, Math.floor(v)))
      for (let i = to(x0, x1 - 1, Math.min(a[0], b[0]) - 0.01); i <= to(x0, x1 - 1, Math.max(a[0], b[0]) + 0.01); i++) for (let j = to(z0, z1 - 1, Math.min(a[1], b[1]) - 0.01); j <= to(z0, z1 - 1, Math.max(a[1], b[1]) + 0.01); j++) { const d = [[i, j], [i + 1, j], [i, j + 1], [i + 1, j + 1]].map(([x, z]) => (ex * (z - a[1]) - ez * (x - a[0])) / l); if (Math.min(...d) > 1e-6 || Math.max(...d) < -1e-6) continue; const q = id(i, j); if (!lines.has(q)) lines.set(q, []); lines.get(q)!.push([a, b]) } })
    const pieces = new Map<number, P2[][]>(); for (const [q, list] of lines) { const i = (q % N) + x0, j = Math.floor(q / N) + z0; if (stair(i, j)) continue; let all: P2[][] = [[[i, j], [i + 1, j], [i + 1, j + 1]], [[i, j], [i + 1, j + 1], [i, j + 1]]]; for (const [a, b] of list) all = all.flatMap((t) => parted(t, a, b)); pieces.set(q, all.filter((t) => { const [x, z] = middle(t); return kept(x, z) })) }
    const put3 = (t: P2[]) => { for (const [x, z] of [t[0], t[2], t[1]]) pos.push(x, skin(x, z), z); own.push('terrain'); kinds.push(KIND.skin) }
    for (let j = z0; j < z1; j++) for (let i = x0; i < x1; i++) {
      if (stair(i, j)) { lay(1, 1, 1, 1, (u, v) => [i + u, skin(i + u, j + v), j + v], ([x, , z]) => kept(x, z), () => UP, 'terrain', KIND.skin); continue }
      const q = id(i, j), mine = pieces.get(q) ?? (kept(i + 0.5, j + 0.5) ? [[[i, j], [i + 1, j], [i + 1, j + 1]], [[i, j], [i + 1, j + 1], [i, j + 1]]] as P2[][] : []); if (!mine.length) continue
      // a point of one piece that lies on the side of the next belongs to that one too, so that they stay together wherever they are pushed
      const about: P2[] = []; for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) for (const t of pieces.get(id(i + a, j + b)) ?? []) about.push(...t)
      for (const t of mine) { const o = about.length ? joined(t, about) : t; if (o.length === 3) put3(o); else if (o.length === t.length) for (let k = 2; k < o.length; k++) put3([o[0], o[k - 1], o[k]]); else { const m = middle(o); o.forEach((a, k) => put3([m, a, o[(k + 1) % o.length]])) } }
    } }
  return { air, pos: new Float32Array(pos), idx: new Uint32Array(pos.length / 3).map((_, i) => i), own, kind: Uint8Array.from(kinds) }
}
const near = (p: readonly Pt[], x: number, z: number) => p.length === 4 && Math.hypot((p[0][0] + p[2][0]) / 2 - x, (p[0][1] + p[2][1]) / 2 - z) < 0.05
