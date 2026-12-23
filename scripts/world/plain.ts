/**
 * The plan in plain volumes: every room, door, stair, shaft and pillar of world/plan.ts cut out of one mountain, with no carving at all. It is
 * what a plan is judged by before it is carved (plain-look.mjs draws it), and the body the tests and robots walk on until then.
 *
 * Every space is an upright volume of air over an outline. Its floor, walls and ceiling are laid as tiles, and a tile stays only where there is
 * rock behind it, so that doors, stairs and shafts open by themselves wherever two spaces meet. No three.js in here.
 */
import { turning } from '../../src/stone/world/layout'
import { block, box, disc, outline, polar, type Outline, type Pt, type Shape } from '../../src/stone/world/outline'
import * as P from '../../src/stone/world/plan'

type High = (x: number, z: number) => number
type V3 = [number, number, number]
/** `own`: the zone a triangle belongs to, 'terrain' for the mountain's skin; `kind` is what it is, for the drawing. */
export interface Plain { /** whether a point is in the open */ air(x: number, y: number, z: number): boolean; pos: Float32Array; idx: Uint32Array; own: string[]; kind: Uint8Array }
export const KIND = { rock: 0, floor: 1, pillar: 2, skin: 3, tower: 4, bridge: 5, stand: 6, work: 7, water: 8, bench: 9 } as const
interface Cut { zone: P.ZoneId; out: Outline; lo: High; /** Infinity: open to the sky */ hi: High; /** inside the tower, where the solids of the court do not count */ inner?: boolean; bent?: boolean; kind?: number }
interface Mass { zone: P.ZoneId; out: Outline; lo: High; hi: High; kind: number; bent?: boolean }

const flat = (v: number): High => () => v, SKY = 400, { C1 } = P
export function plain({ leaf = 0.05, stands = false }: { /** the finest tile, metres */ leaf?: number; /** with the stands, and a plain block for every work */ stands?: boolean | readonly { x: number; z: number; yaw: number; y: number; along: number; across: number; tall: number; wide: number; deep: number; zone: P.ZoneId }[] } = {}): Plain {
  const cuts: Cut[] = [], mass: Mass[] = [], L = P.LAYOUT
  const cut = (zone: P.ZoneId, shape: Shape, lo: number | High, hi: number | High, o: Partial<Cut> = {}) => cuts.push({ zone, out: outline(shape), lo: typeof lo === 'number' ? flat(lo) : lo, hi: typeof hi === 'number' ? flat(hi) : hi, ...o })
  const put = (zone: P.ZoneId, shape: Shape, lo: number | High, hi: number | High, kind: number = KIND.pillar, bent = false) => mass.push({ zone, out: outline(shape), lo: typeof lo === 'number' ? flat(lo) : lo, hi: typeof hi === 'number' ? flat(hi) : hi, kind, bent })

  /* ---------------------------------------------------------------- rooms */
  const VAULTED = new Set(['nave', 'dome', 'star'])
  for (const r of L.rooms) {
    if (r.id === 'flight' || r.id === 'terrace' || r.id === 'bridge') continue // floors of stone in a room's air: below
    const y = r.y ?? 0, lo: High = typeof y === 'function' ? y : flat(y), top = r.h
    cut(r.zone, r.shape, lo, top === undefined ? SKY : VAULTED.has(r.id) && r.clear ? (x, z) => lo(x, z) + r.clear!(x, z) + (r.id === 'nave' ? 0.4 : 0) : (x, z) => lo(x, z) + top, { inner: r.id === 'sanctum', bent: typeof y === 'function' || VAULTED.has(r.id) })
  }
  for (const s of P.MUSEUM.spaces) if (s.kind === 'door') {
    const tower = s.id === 'court-sanctum' || s.id.startsWith('tower.'); if (s.id === 'upper-terrace') { cut('upper', { k: 'strip', p: polar(C1, 44, 0), q: polar(C1, 36, 0), w: P.BRIDGE.w }, P.RING.up, P.RING.up + s.h); continue }
    cut(s.zone, s.out.shape, (x, z) => s.floors(x, z)[0], (x, z) => s.floors(x, z)[0] + Math.min(s.h, 9), { inner: tower })
  }
  // balconies of the Upper Walk over the doors of the Ambulatory, behind a low wall
  for (const az of P.OPEN_POINTS) { const { w, up, r } = P.portal(az); cut('upper', { k: 'strip', p: polar(C1, r - 0.6, az), q: polar(C1, 44, az), w }, P.RING.up + 1.1, P.RING.up + up) }
  // the Nave's round window, through the outer wall of the Upper Walk
  { const { zc, windowY: y, windowR: R, x0 } = P.NAVE, h = (z: number) => Math.sqrt(Math.max(0, R * R - (z - zc) ** 2)), from = C1[0] + Math.sqrt(P.RING.r1 ** 2 - (zc + R - C1[1]) ** 2) - 0.1; cut('nave', box(from, zc - R, x0 + 0.2, zc + R), (_, z) => y - h(z), (_, z) => y + h(z), { bent: true }) }

  /* ---------------------------------------------------------- light from above */
  const shaft = (zone: P.ZoneId, shape: Shape, from: number) => cut(zone, shape, from, SKY)
  for (const [x, z] of P.HALL.wells) shaft('hall', block(x, z, P.HALL.wellHalf), P.HALL.h - 0.1)
  { const m = (P.MARBLE.r0 + P.MARBLE.r1) / 2; shaft('marble', { k: 'sector', c: C1, r0: m - P.MARBLE.slot, r1: m + P.MARBLE.slot, a0: P.MARBLE.a0 + 3, a1: P.MARBLE.a1 - 12 }, P.MARBLE.h - 0.1) }
  for (const w of ['workshop', 'bazaar'] as const) for (const k of [-1, 0, 1]) { const [m, step, a, b] = P.SIDE.sky; shaft(w, { k: 'strip', p: P.inWing(w, m + k * step - a), q: P.inWing(w, m + k * step + a), w: 2 * b }, P.SIDE.h - 0.1) }
  { const [x, a, b] = P.FRIEZE.sky; shaft('frieze', block(x, P.FRIEZE.zc, a, b), P.FRIEZE.h - 0.1) }
  shaft('star', disc(P.STAR.x, P.STAR.zc, P.STAR.eye), P.STAR.h + P.STAR.rise * 0.7 - 0.3); cut('colossus', box(P.COLOSSUS.x1 - 0.2, P.COLOSSUS.zc - P.COLOSSUS.niche, P.COLOSSUS.back, P.COLOSSUS.zc + P.COLOSSUS.niche), 0, P.COLOSSUS.nicheH)

  /* ------------------------------------------------------ water, below the floors */
  const M = P.MONO, W = P.WELL
  cut('court', { k: 'poly', p: P.moat(M.moatOut) }, M.bed, 0.01)
  P.TIERS.forEach((t, i) => cut('stepwell', t, -(i + 1) * W.tierH, 0.01)); { const s = P.TIERS[P.TIERS.length - 1]; if (s.k === 'block') cut('stepwell', block(s.c[0], s.c[1], s.hx - W.inset), W.bed, 0.01) }

  /* ------------------------------------------------------------- what stands */
  put('court', { k: 'poly', p: P.moat(M.moatIn) }, M.bed, 0, KIND.floor)
  for (const [half, y0, y1] of [[M.half, 0, 13.7], [7.4, 13.7, 21.7], [5.5, 21.7, 28], [2.6, 28, M.h]] as const) put('court', block(0, M.z, half), y0, y1, KIND.tower)
  const B = P.BRIDGE, deck: High = (_, z) => { const a = C1[1] - P.RING.r0, b = C1[1] - B.ledge; return B.y0 + (B.y1 - B.y0) * Math.max(0, Math.min(1, (z - a) / (b - a))) }, under: High = (x, z) => deck(x, z) - 0.9
  put('upper', block(...C1, B.ledge), B.y1 - 0.8, B.y1, KIND.tower) // the terrace on the tower
  { const z0 = C1[1] - 39.4, z1 = C1[1] - B.ledge, w = B.w / 2 + 0.3; put('upper', box(-w, z0, w, z1), under, deck, KIND.bridge, true); for (const s of [-1, 1]) put('upper', box(s * (w - 0.15) - 0.15, z0, s * (w - 0.15) + 0.15, z1), deck, (x, z) => deck(x, z) + 1.05, KIND.bridge, true) }
  for (const s of [[-B.ledge, -B.ledge, B.ledge, -B.ledge + 0.3], [-B.ledge, B.ledge - 0.3, B.ledge, B.ledge], [-B.ledge, -B.ledge, -B.ledge + 0.3, B.ledge], [B.ledge - 0.3, -B.ledge, B.ledge, B.ledge]]) for (const [a, b] of s[1] === -B.ledge && s[3] < 0 ? [[s[0], -B.w / 2 - 0.3], [B.w / 2 + 0.3, s[2]]] : [[s[0], s[2]]]) put('upper', box(a, C1[1] + s[1], b, C1[1] + s[3]), B.y1, B.y1 + 1.05, KIND.tower)
  for (const z of B.piers) put('court', block(0, z, ...B.pier), 0, (x, q) => under(x, q) + 0.05, KIND.bridge)
  put('court', box(-M.bridge, M.z + M.half, M.bridge, M.z + M.moatOut * Math.SQRT2 + 1), -0.7, 0, KIND.floor)
  { const f = L.rooms.find((r) => r.id === 'flight')!; put('stepwell', f.shape, W.bed, f.y as High, KIND.floor, true) }
  for (const [x, z] of P.PILLARS) put('hall', block(x, z, 0.75), 0, P.HALL.h, KIND.pillar)
  for (const [x, z] of P.NAVE_COLS) put('nave', disc(x, z, 0.5), 0, 7.6)
  for (const [x, z] of P.CLOISTER) put('ring', disc(x, z, 0.42), 0, P.RING.h)
  for (const [x, z] of P.PORTAL) put('court', block(x, z, 0.8), 0, 9)
  put('nave', disc(P.STUPA.x, P.STUPA.z, P.STUPA.r), 0, (x, z) => 1.9 + Math.sqrt(Math.max(0, P.STUPA.r ** 2 - Math.hypot(x - P.STUPA.x, z - P.STUPA.z) ** 2)), KIND.pillar, true)
  for (const f of P.COURT_FALLS) put('court', disc(f.x, f.z, f.r), 0, 0.5)
  for (const [x, z, w, d, h] of P.BLOCKS) put('workshop', disc(x, z, Math.max(w, d)), 0, h)
  { const C = P.COLOSSUS, x = C.base; put('colossus', box(x, C.zc - C.baseHalf, C.back, C.zc + C.baseHalf), 0, C.baseH); const t = C.tall / 15; put('colossus', box(x + 0.6, C.zc - 5.6 * t, x + 6, C.zc + 5.6 * t), C.baseH, C.baseH + 3.2 * t, KIND.work); put('colossus', box(x + 2.6, C.zc - 3 * t, x + 6, C.zc + 3 * t), C.baseH + 3.2 * t, C.baseH + 11 * t, KIND.work); put('colossus', disc(x + 4.2, C.zc, 1.6 * t), C.baseH + 11 * t, C.baseH + 15 * t, KIND.work) }
  for (const s of [-1, 1]) put('stepwell', box(s * 7.6 - 1, W.zc - W.half, s * 7.6 + 1, W.zc - W.half + 2.6), 0, P.FALL.ledgeY); put('stepwell', box(-9, W.zc - W.half, 9, W.zc - W.half + P.FALL.ledge), P.FALL.ledgeY, P.FALL.ledgeY + 0.9)
  for (const b of P.BENCHES) { const s = L.solids!.find((q) => q.shape.k === 'poly' && near(q.shape.p, b.x, b.z)); if (s) put(b.zone, s.shape, b.y, b.y + P.BENCH.h, KIND.bench) }
  if (Array.isArray(stands)) for (const s of stands) {
    const y = P.groundY(s.x, s.z, s.y), a = (s.yaw * Math.PI) / 180, slab = (w: number, d: number): Shape => ({ k: 'strip', p: [s.x - Math.cos(a) * w, s.z - Math.sin(a) * w], q: [s.x + Math.cos(a) * w, s.z + Math.sin(a) * w], w: 2 * d })
    if (s.y > y + 0.02) put(s.zone, slab(s.along, s.across), y, s.y, KIND.stand); put(s.zone, slab(s.wide, s.deep), s.y, s.y + s.tall, KIND.work)
  }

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
  const lay = (nu: number, nv: number, su: number, sv: number, at: (u: number, v: number) => V3, keep: (p: V3) => boolean, into: (p: V3) => V3, zone: string, kind: number) => {
    const tile = (u0: number, v0: number, u1: number, v1: number, lu: number, lv: number) => {
      let yes = 0; for (const a of [0.02, 0.5, 0.98]) for (const b of [0.02, 0.5, 0.98]) if (keep(at(u0 + (u1 - u0) * a, v0 + (v1 - v0) * b))) yes++
      if (!yes) return
      if (yes < 9 && Math.max(lu, lv) > leaf) { const hu = lu > leaf && lu > lv * 0.5, hv = lv > leaf && lv > lu * 0.5, um = hu ? [u0, (u0 + u1) / 2, u1] : [u0, u1], vm = hv ? [v0, (v0 + v1) / 2, v1] : [v0, v1]; for (let i = 1; i < um.length; i++) for (let j = 1; j < vm.length; j++) tile(um[i - 1], vm[j - 1], um[i], vm[j], hu ? lu / 2 : lu, hv ? lv / 2 : lv); return }
      const q = [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)], n = into(at((u0 + u1) / 2, (v0 + v1) / 2)), e = [0, 1, 2].map((k) => q[2][k] - q[0][k]), f = [0, 1, 2].map((k) => q[3][k] - q[1][k]), c = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], w = c[0] * n[0] + c[1] * n[1] + c[2] * n[2] > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]
      for (const k of w) pos.push(...q[k]); own.push(zone, zone); kinds.push(kind, kind)
    }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) tile(i / nu, j / nv, (i + 1) / nu, (j + 1) / nv, su / nu, sv / nv)
  }
  const E = 0.03, UP: V3 = [0, 1, 0], DOWN: V3 = [0, -1, 0]
  /** A floor or a ceiling over an outline. */
  const sheet = (o: Outline, y: High, bent: boolean, keep: (p: V3) => boolean, n: V3, zone: string, kind: number) => { const { x0, x1, z0, z1 } = o.box, w = x1 - x0, d = z1 - z0, s = bent ? 0.5 : 2.5; lay(Math.max(1, Math.ceil(w / s)), Math.max(1, Math.ceil(d / s)), w, d, (u, v) => { const x = x0 + w * u, z = z0 + d * v; return [x, y(x, z), z] }, (p) => o.holds(p[0], p[2]) && keep(p), () => n, zone, kind) }
  /** The walls along an outline. `side` 1: air within, -1: air without. */
  const wall = (o: Outline, lo: High, hi: (x: number, z: number, a: number, b: number) => number, bent: boolean, side: 1 | -1, keep: (p: V3, out: V3) => boolean, zone: string, kind: number) => { for (const ring of o.rings()) ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 1e-4) return
    let nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l; const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; if (o.depth(mx + nx * 0.05, mz + nz * 0.05) > o.depth(mx - nx * 0.05, mz - nz * 0.05)) { nx = -nx; nz = -nz } // away from what the outline holds
    const tall = Math.max(...[0, 0.5, 1].map((k) => { const x = a[0] + (b[0] - a[0]) * k, z = a[1] + (b[1] - a[1]) * k; return hi(x, z, nx, nz) - lo(x, z) })); if (!(tall > 0)) return
    lay(Math.max(1, Math.ceil(l / (bent ? 0.5 : 2.5))), Math.ceil(tall / 2.5), l, tall, (u, v) => { const x = a[0] + (b[0] - a[0]) * u, z = a[1] + (b[1] - a[1]) * u, y0 = lo(x, z), y1 = Math.max(y0, hi(x, z, nx, nz)); return [x, y0 + (y1 - y0) * v, z] }, (p) => keep(p, [p[0] + nx * E, p[1], p[2] + nz * E]), () => [-nx * side, 0, -nz * side], zone, kind)
  }) }
  const known = new Map<number, number>(), skin: High = (x, z) => { const k = Math.round((x + 300) * 200) * 200000 + Math.round((z + 300) * 200); let y = known.get(k); if (y === undefined) known.set(k, (y = P.mountainY(x, z))); return y }
  for (const c of cuts) {
    const mine = (x: number, y: number, z: number) => c.inner || !inMass(x, y, z)
    sheet(c.out, c.lo, !!c.bent, ([x, y, z]) => mine(x, y + E, z) && !air(x, y - E, z), UP, c.zone, KIND.floor)
    sheet(c.out, c.hi, !!c.bent, ([x, y, z]) => y < SKY && mine(x, y - E, z) && !air(x, y + E, z), DOWN, c.zone, KIND.rock)
    wall(c.out, c.lo, (x, z, u, v) => { const top = c.hi(x - u * E, z - v * E); return top >= SKY ? skin(x + u * 0.05, z + v * 0.05) : top }, !!c.bent, 1, ([x, y, z], o) => mine(2 * x - o[0], y, 2 * z - o[2]) && !air(o[0], y, o[2]), c.zone, KIND.rock)
  }
  for (const m of mass) {
    const free = (x: number, y: number, z: number) => air(x, y, z) && !inMass(x, y, z, m), hollow = (x: number, y: number, z: number) => air(x, y, z) // inside the tower are rooms of its own
    sheet(m.out, m.hi, !!m.bent, ([x, y, z]) => free(x, y + E, z), UP, m.zone, m.kind); sheet(m.out, m.lo, !!m.bent, ([x, y, z]) => free(x, y - E, z), DOWN, m.zone, m.kind)
    wall(m.out, m.lo, m.hi, !!m.bent, -1, ([x, y, z], o) => free(...o) && !hollow(2 * x - o[0], y, 2 * z - o[2]), m.zone, m.kind)
  }
  for (const { s, t, h } of stairs) {
    const zone = L.rooms.find((r) => r.id === s.a)!.zone, steps = Math.ceil((s.y1 - s.y0) / 0.18), tread = (t.sweep - 60) / steps, at = (u: number, r: number, y: number): V3 => { const p = polar(s.c, r, s.foot + t.dir * u); return [p[0], y, p[1]] }
    const quad = (a: V3, b: V3, c: V3, d: V3, n: V3, kind: number = KIND.floor) => lay(1, 1, leaf, leaf, (u, v) => [0, 1, 2].map((k) => (a[k] * (1 - u) + b[k] * u) * (1 - v) + (d[k] * (1 - u) + c[k] * u) * v) as V3, () => true, () => n, zone, kind)
    const slab = (u0: number, u1: number, y: number) => { const n = Math.ceil((u1 - u0) / 10); for (let k = 0; k < n; k++) { const a = u0 + ((u1 - u0) * k) / n, b = u0 + ((u1 - u0) * (k + 1)) / n; quad(at(a, t.core, y), at(b, t.core, y), at(b, s.r, y), at(a, s.r, y), UP); if (!(y + h > s.y1 + 0.1 && s.b === 'rim')) quad(at(a, t.core, y + h), at(b, t.core, y + h), at(b, s.r, y + h), at(a, s.r, y + h), DOWN, KIND.rock) } }
    slab(-30, 30, s.y0); slab(t.sweep - 30, t.sweep + 30, s.y1)
    const along = (u: number): V3 => { const p = polar([0, 0], 1, s.foot + t.dir * (u + 90)); return [p[0], 0, p[1]] }
    for (const [u, y, k] of [[-30, s.y0, 1], [t.sweep + 30, s.y1, -1]]) quad(at(u, t.core, y), at(u, s.r, y), at(u, s.r, y + h), at(u, t.core, y + h), along(u).map((v) => v * k) as V3, KIND.rock)
    for (let k = 0; k < steps; k++) { const u = 30 + k * tread, y = s.y0 + ((k + 1) / steps) * (s.y1 - s.y0), d = y - (s.y1 - s.y0) / steps; slab(u, u + tread, y); quad(at(u, t.core, d), at(u, s.r, d), at(u, s.r, y), at(u, t.core, y), along(u).map((v) => -v) as V3) }
    const tube = (r: number, k: 1 | -1) => { const n = 48, y0 = s.y0, y1 = s.y1 + h, m = Math.ceil((y1 - y0) / 1.2); lay(n, m, 2 * Math.PI * r, y1 - y0, (u, v) => { const p = polar(s.c, r, u * 360); return [p[0], y0 + (y1 - y0) * v, p[1]] }, ([x, y, z]) => { const l = Math.hypot(x - s.c[0], z - s.c[1]), u = (x - s.c[0]) / l, v = (z - s.c[1]) / l; return inStair(x - k * u * E, y, z - k * v * E) && (k < 0 || !air(x + u * E * 2, y, z + v * E * 2)) }, ([x, , z]) => [-k * (x - s.c[0]), 0, -k * (z - s.c[1])], zone, KIND.rock) }
    tube(s.r, 1); tube(t.core, -1)
  }

  /* ----------------------------------------------------------- the mountain */
  { const open = cuts.filter((c) => { const b = c.out.box; return c.hi((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2) >= SKY }), x0 = -190, x1 = 210, z0 = P.COUNTRY.z0, z1 = 190; lay(Math.ceil((x1 - x0) / 2), Math.ceil((z1 - z0) / 2), x1 - x0, z1 - z0, (u, v) => { const x = x0 + (x1 - x0) * u, z = z0 + (z1 - z0) * v; return [x, skin(x, z), z] }, ([x, y, z]) => !open.some((c) => c.out.holds(x, z)) && !inStair(x, y - 0.2, z), () => UP, 'terrain', KIND.skin) }
  return { air, pos: new Float32Array(pos), idx: new Uint32Array(pos.length / 3).map((_, i) => i), own, kind: Uint8Array.from(kinds) }
}
const near = (p: readonly Pt[], x: number, z: number) => p.length === 4 && Math.hypot((p[0][0] + p[2][0]) / 2 - x, (p[0][1] + p[2][1]) / 2 - z) < 0.05
