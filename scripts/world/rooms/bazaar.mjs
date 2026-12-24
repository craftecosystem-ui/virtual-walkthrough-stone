/**
 * The Bazaar: a street under a ribbed vault between two rows of slender pillars, shop fronts along both sides, and where it widens a dome in rings.
 * It is carved in its own axes, x out from the tower, z to the north side, as the plan measures it (STREET, MARKET), and then set in its place.
 */
import * as P from '../../../src/stone/world/plan.ts'
import { beyondDoors } from '../kit/beyond.mjs'
import { bayHalf, bayKind, RAIL, RAILS } from '../../../src/stone/world/rails.ts'
import { box, Face, foiled, settle, worn } from '../kit/surface.mjs'
import { kerb, shaft } from '../kit/light.mjs'
import { lamp } from '../kit/pillars.mjs'
import { lay, standing } from '../kit/post.mjs'
import { benches as seats } from '../kit/benches.mjs'
import { Chunk } from '../kit/chunk.mjs'
import { skinAt } from '../kit/skin.mjs'
import { hash } from '../kit/vec.mjs'
import { lined, threshold } from '../kit/ways.mjs'
import { ashlar, basalt, gold, inlay, limestone, marble, paving, sandstone } from '../kit/stone.mjs'

const S = P.SIDE, T = P.STREET, W = S.half, X0 = S.x0, X1 = S.x1, MID = T.mid, at = (x, z) => P.inWing('bazaar', x, z), H = (x, z) => P.mountainY(...at(x, z)), YAW = Math.atan2(at(0, 1)[0] - P.C1[0], at(0, 1)[1] - P.C1[1])
const POST = 0.26, WEB = 0.22, SPRING = 6.86, SIDES = [-1, 1], DOOR = [60.5, 1.5, S.doorH] /* the way to the White Gallery: middle, half-width, height */, WAYS = [DOOR, ...P.LAYOUT.doors.filter((d) => d.a === 'bazaar' && d.b === 'lotus').map((d) => [P.ofWing('bazaar', ...d.p)[0], d.w / 2, d.h])] // and the one to the court of the lotus
/** The bays along a side: where a stand is, and whether a niche opens behind it. */
const BAYS = T.behind[1], open = (s, x) => T.behind[s > 0 ? 0 : 1].includes(x), deep = (s) => (s > 0 ? T.near : T.deep)
/** How far the crossing's eight sides reach towards the door, at a distance from the middle. */
const reach = (z) => Math.min(T.cross, T.cross * Math.SQRT2 - Math.abs(z))

/* ------------------------------------------------------------------ what stands many times */
const pillar = standing({
  line: [[0, 0.29, 4], [0.16, 0.29, 4], [0.18, 0.275, 4], [0.2, 0.262, 4], [0.23, 0.262, 4], [0.255, 0.28, 4], [0.29, 0.284, 4], [0.325, 0.274, 4], [0.34, 0.255, 4], [0.38, 0.25, -0.1], [0.4, 0.262, -0.1], [1.28, 0.262, -0.1], [1.3, 0.272, -0.1], [1.34, 0.276, -0.1], [1.37, 0.268, -0.1], [1.385, 0.24, -0.1], [1.4, 0.225, 8], [1.44, 0.24, 8], [1.48, 0.246, 8], [1.52, 0.236, 8], [1.54, 0.215, 8],
    [2.62, 0.21, 8], [2.64, 0.225, 0], [2.67, 0.244, 0], [2.7, 0.25, 0], [2.73, 0.242, 0], [2.755, 0.215, 0], [2.78, 0.205, 0], [3.42, 0.2, 0], [3.44, 0.214, 0], [3.47, 0.224, 0], [3.5, 0.214, 0], [3.52, 0.196, 0, 0.08], [5.4, 0.18, 0, 0.09], [5.42, 0.196, 0], [5.45, 0.212, 0], [5.48, 0.216, 0], [5.51, 0.205, 0], [5.53, 0.18, 0], [5.6, 0.176, 0], [5.63, 0.19, 0, 0.03], [5.68, 0.232, 0, 0.07], [5.75, 0.274, 0, 0.09], [5.82, 0.29, 0, 0.09], [5.89, 0.276, 0, 0.09], [5.95, 0.232, 0, 0.07], [5.985, 0.196, 0], [6.02, 0.2, 0], [6.06, 0.24, 0], [6.1, 0.268, 0], [6.125, 0.262, -0.1], [6.14, 0.3, 4], [6.2, 0.31, 4], [6.32, 0.312, 4], [6.34, 0.296, 4], [6.37, 0.27, 4], [6.4, 0.26, 4], [6.9, 0.26, 4]],
  carved: [[0.4, 1.28, 21, [[0.005, 0.02, 0.495, 1], [0.505, 0.02, 0.995, 1], [0.255, 0.02, 0.745, 1], [0.755, 0.02, 1.245, 1]], 0, 0.4], [1.54, 2.62, 23, [0, 0.0, 1, 0.98], 0, 0.5], [2.78, 3.42, 23, [0, 0.36, 1, 0.9], 0.31, 0.5], [6.4, 6.9, 20, [0, 0.005, 0.2, 0.255], 0.27, 0.4]],
})
/** The colonnettes that hold the eaves of the shops. */
const small = standing({
  line: [[0, 0.17, 4], [0.5, 0.17, 4], [0.52, 0.16, 4], [0.56, 0.158, 4], [0.58, 0.168, 4], [0.62, 0.17, 4], [0.65, 0.158, 4], [0.67, 0.12, 0], [0.7, 0.1, 0], [0.74, 0.13, 0], [0.8, 0.156, 0], [0.88, 0.168, 0], [0.97, 0.16, 0], [1.05, 0.13, 0], [1.09, 0.108, 0], [1.12, 0.122, 0], [1.15, 0.13, 0], [1.18, 0.12, 0], [1.2, 0.108, 8], [2.5, 0.103, 8], [2.52, 0.115, 0], [2.555, 0.13, 0], [2.59, 0.128, 0], [2.61, 0.108, 0], [2.64, 0.102, 0, 0.08], [4.1, 0.094, 0, 0.09], [4.12, 0.108, 0], [4.15, 0.118, 0], [4.18, 0.108, 0], [4.2, 0.094, 0], [4.25, 0.1, 0, 0.05], [4.31, 0.136, 0, 0.09], [4.38, 0.158, 0, 0.1], [4.45, 0.138, 0, 0.09], [4.5, 0.104, 0], [4.53, 0.11, 0], [4.58, 0.145, 0], [4.6, 0.17, 4], [4.72, 0.176, 4], [4.74, 0.16, 4], [4.78, 0.15, 4], [5.2, 0.15, 4]],
  carved: [[0, 0.5, 26, [0.36, 0.2, 0.66, 0.62], 0, 0], [1.2, 2.5, 23, [0, 0, 1, 0.98], 0, 0.3]], round: 0.008,
})
const jambs = (s, x) => [-1, 1].map((k) => [x + k * (bayHalf(x, s > 0) + (open(s, x) || s < 0 ? 0.24 : 0.2)), s * (W - 0.07)])
const placed = (list) => list.map(([x, z], k) => [...at(x, z), YAW - Math.PI / 2 + ((k * 7 + (k >> 2)) % 4) * (Math.PI / 2)])
export const REPEATS = [{ name: 'post', ...pillar, standing: placed(P.POSTS.flatMap((x) => SIDES.map((k) => [x, k * T.half]))) }, { name: 'jamb', ...small, standing: placed(SIDES.flatMap((s) => BAYS.flatMap((x) => jambs(s, x)))) }]

const STAND = await lay(new Chunk('bazaar+'), REPEATS, sandstone)

/** What stands bare between the carving is laid in courses and shows the pick. */
const laid = (shift, head = 8.3) => ({ mat: ashlar, foot: 0, head, shift })
/* ------------------------------------------------------------------ mouldings, [across, proud] */
const FOOT = worn([[0, 0.14], [0.3, 0.14], [0.36, 0.1], [0.42, 0.1], [0.47, 0.05], [0.5, -0.02]], 0.02)
const STRING = worn([[-0.03, -0.02], [0, 0.05], [0.04, 0.05], [0.05, 0.03], [0.23, 0.03], [0.24, 0.06], [0.29, 0.06], [0.31, -0.02]], 0.012), LEAF = { from: 0.055, to: 0.225 }
const CORNICE = worn([[0, -0.02], [0.02, 0.05], [0.08, 0.06], [0.1, 0.04], [0.28, 0.04], [0.3, 0.09], [0.36, 0.17], [0.42, 0.2], [0.48, 0.2], [0.5, -0.02]], 0.015)
const FRAME = worn([[-0.03, -0.3], [-0.03, 0.02], [0.02, 0.035], [0.035, 0.02], [0.15, 0.02], [0.165, 0.05], [0.21, 0.05], [0.225, -0.02]], 0.01), FRAMED = { from: 0.045, to: 0.14 }
const thin = (w, d) => worn([[0, -d], [0, 0.015], [w * 0.4, 0.03], [w * 0.55, 0.012], [w * 0.85, 0.02], [w, -0.015]], 0.006)

export function carve(Z) {
  const c = new Chunk('bazaar').mapped()
  floors(c); for (const s of SIDES) side(c, s); ends(c); street(c); crossing(c); passages(c); hung(c)
  settle(c, Z.bazaar.mapped(), at); seats(Z.bazaar, 'bazaar')
  Z.bazaar.leave = beyondDoors('bazaar'); Z['bazaar+'] = STAND; (Z.repeats ??= {}).bazaar = REPEATS
}

/* ------------------------------------------------------------------ the floor: slabs along the street, a band at the pillars' feet, the crossing laid in rings */
function floors(c) {
  const f = new Face(c, (a, b, d) => [a, d, b], { mat: paving, step: 1.4 }), g = 0.42, o = T.cross
  let laid = 0; const span = (x0, x1, z0, z1, m) => (m === inlay ? f.field(x0, z0, x1, z1, { mat: m }) : f.slabs(x0, z0, x1, z1, { w: 1.25, h: 0.78, bond: true, seed: laid++ * 13 }))
  for (const [a, b] of [[X0, MID - o], [MID + o, X1]]) { for (const s of SIDES) { span(a, b, Math.min(s * W, s * (T.half + g)), Math.max(s * W, s * (T.half + g)), paving); span(a, b, Math.min(s * (T.half + g), s * (T.half - g)), Math.max(s * (T.half + g), s * (T.half - g)), inlay) } span(a, b, g - T.half, T.half - g, paving) }
  for (const s of SIDES) { span(MID - o, MID + o, Math.min(s * W, s * o), Math.max(s * W, s * o), paving); for (const x of BAYS) { const to = open(s, x) ? deep(s) : W + 0.31; span(x - T.shop, x + T.shop, s > 0 ? W : -to, s > 0 ? to : -W, paving) } }
  f.field(X0, -W, X1, W, { d: -0.005 }) // a bed under all of it: where slabs, bands and rings end on one another no hair of daylight shows
  const q = o / Math.cos(Math.PI / 8), rim = Array.from({ length: 9 }, (_, k) => [MID + q * Math.cos(((k + 0.5) * Math.PI) / 4), q * Math.sin(((k + 0.5) * Math.PI) / 4)])
  // under the dome a star of eight points, stone let into stone, one star within the other: [half the side of its two squares, stone inside it]
  const STAR = [[0.62, marble], [0.7, basalt], [1.25, limestone], [1.36, marble], [2.3, sandstone], [2.42, basalt], [2.62, marble], [2.74, basalt], [3.9, limestone], [4.02, marble], [4.72, paving], [4.86, basalt]], n = 64, far = (p, t) => { const m = (((t + Math.PI / 8) % (Math.PI / 4)) + Math.PI / 4) % (Math.PI / 4) - Math.PI / 8; return p / Math.cos(Math.PI / 4 - Math.abs(m)) }, edge = (t) => { const m = (((t + Math.PI / 8) % (Math.PI / 4)) + Math.PI / 4) % (Math.PI / 4) - Math.PI / 8; return o / Math.cos(m) }, put = (t, r) => [MID + r * Math.cos(t), 0, r * Math.sin(t)], band = (a, b, m, rows = 1) => c.patch((_, v, i) => { const t = (i / n) * 2 * Math.PI, p = a(t), q = b(t); return put(t, p + (q - p) * v) }, n, rows, m, { normal: () => [0, 1, 0] })
  STAR.forEach(([p, m], k) => band((t) => (k ? far(STAR[k - 1][0], t) : 0.001), (t) => far(p, t), m)); band((t) => far(4.86, t), () => 7.0, paving, 2); band(() => 7.0, () => 7.12, marble); band(() => 7.12, edge, inlay)
  for (const s of SIDES) for (const x of BAYS) f.field(x - bayHalf(x, s > 0) + 0.06, s > 0 ? W + 0.001 : -W - 0.12, x + bayHalf(x, s > 0) - 0.06, s > 0 ? W + 0.12 : -W - 0.001, { d: 0.012, mat: limestone }) // a threshold to every bay, not of white marble: seen from the street that would be a slit of light under the wall
  for (const sx of SIDES) for (const sz of SIDES) { const p = [MID + sx * o, sz * o], a = [MID + sx * o, sz * (o * (Math.SQRT2 - 1))], b = [MID + sx * o * (Math.SQRT2 - 1), sz * o]; c.patch((u, v) => { const e = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; return [e[0] + (p[0] - e[0]) * v * 0.999, 0, e[1] + (p[1] - e[1]) * v * 0.999] }, 3, 2, paving, { normal: () => [0, 1, 0] }) }
}

/* ------------------------------------------------------------------ one side: shops, the piers between them, the windows above */
function side(c, s) {
  const f = new Face(c, (a, b, d) => [a, b, s * (W - d)], { step: 0.9, coursed: laid(s * 1.7) }), D = s > 0 ? WAYS.map(([m, w, h]) => [m - w, 0, m + w, h]) : [], windows = BAYS.map((x) => [x - 0.62, 7.02, x + 0.62, 8.02])
  const panels = [], mouths = BAYS.map((x) => [x - bayHalf(x, s > 0), 0, x + bayHalf(x, s > 0), T.niche]), blind = 0.3
  // the piers between two shops: an upright panel of flowers or creeper, over it a dancer in her niche
  const edges = [X0, ...BAYS.flatMap((x) => [x - 1.95, x + 1.95]), X1], piers = []; for (let k = 0; k < edges.length; k += 2) if (edges[k + 1] - edges[k] > 1.2) piers.push([edges[k], edges[k + 1], k / 2])
  const cut = []; for (const [a, b, k] of piers) { const x = (a + b) / 2, w = Math.min(1.24, b - a - 0.5), door = D.some((d) => x > d[0] - 1 && x < d[2] + 1); if (door) { cut.push([x, 0.96, 5.05, 5.77, k, 'frieze']); continue } cut.push([x, w / 2, 0.78, 0.78 + Math.min(2.3, w * 2.3), k, 'flowers'], [x, 0.36, 4.12, 5.7, k, 'dancer']) }
  for (const [x, w, y0, y1] of cut) panels.push([x - w, y0, x + w, y1])
  for (const x of BAYS) for (const q of SIDES) panels.push([x + q * 1.12 - 0.3, 7.02, x + q * 1.12 + 0.3, 7.98]) // the flowers beside every window
  f.wall(X0, 0, X1, S.h + 0.24, [...mouths, ...D, ...windows, ...panels])
  for (const [x, w, y0, y1, k, kind] of cut) {
    if (kind === 'flowers') { const q = [x - w + 0.12, y0 + 0.12, x + w - 0.12, y1 - 0.12]; f.sweep(box(x - w, y0, x + w, y1).reverse(), worn([[-0.13, -0.05], [-0.11, -0.025], [-0.07, -0.045], [-0.05, 0.02], [0, 0.03], [0.045, 0.02], [0.05, -0.02]], 0.008), { closed: true, step: 1.2 }); f.field(...q, { d: -0.06, step: 0.06, cut: { sheet: 22, u0: (k + (s > 0 ? 1 : 0)) % 2 ? 0 : 1, u1: (k + (s > 0 ? 1 : 0)) % 2 ? 1 : 0, deep: 1 } }) }
    else if (kind === 'dancer') { const arch = foiled({ x, w: 2 * w - 0.14, y0: y0 + 0.08, spring: y1 - 0.46, rise: 0.34, foils: 5, deep: 0.1, fine: 4 }), n = (k * 3 + (s > 0 ? 1 : 0)) % 4; f.field(x - w, y0, x + w, y1, { d: -0.17, step: 0.065, cut: { sheet: 21, u0: n / 4 + 0.004, u1: (n + 1) / 4 - 0.004, deep: 1.1 } }); f.sweep(box(x - w, y0, x + w, y1).reverse(), worn([[0, -0.2], [0, 0.03], [0.05, 0.03], [0.06, 0.01], [0.1, 0.01], [0.12, -0.02]], 0.01), { closed: true }); f.spandrel(arch, x - w, x + w, y1, { d: -0.02, foot: y0 + 0.08 }); f.sweep(arch, worn([[0.0, -0.13], [0, -0.01], [0.012, 0.006], [0.03, 0.006], [0.04, -0.02]], 0.006))
      f.sweep([[x - w - 0.2, y1 + 0.13], [x + w + 0.2, y1 + 0.13]], worn([[0, -0.01], [0.0, 0.1], [0.05, 0.16], [0.09, 0.16], [0.16, 0.05], [0.2, -0.01]], 0.012), { caps: true }); f.sweep([[x - w - 0.14, y0 - 0.2], [x + w + 0.14, y0 - 0.2]], worn([[0, -0.01], [0.03, 0.05], [0.09, 0.1], [0.16, 0.14], [0.2, 0.14], [0.21, -0.17]], 0.012), { caps: true }) }
    else { f.field(x - w, y0, x + w, y1, { d: -0.09, step: 0.06, cut: { sheet: 21, u0: 0.12, u1: 0.12 + 2.12, deep: 0.7 } }); f.sweep(box(x - w, y0, x + w, y1).reverse(), FRAME, { closed: true, cut: { band: 'iris', ...FRAMED } }) }
  }
  // the lines that run along: a foot between the openings, a string course of creeper, a cornice of leaves under the windows
  const gaps = (list) => { const g = [...list].sort((p, q) => p[0] - q[0]), out = []; let a = X0; for (const [p, q] of g) { if (p - a > 0.1) out.push([a, p]); a = Math.max(a, q) } if (X1 - a > 0.1) out.push([a, X1]); return out }
  for (const [a, b] of gaps([...BAYS.map((x) => [x - 1.92, x + 1.92]), ...D.map((d) => [d[0] - 0.42, d[2] + 0.42])])) f.sweep([[a, 0], [b, 0]], FOOT)
  for (const [a, b] of gaps([...BAYS.map((x) => [x - 1.92, x + 1.92]), ...D.map((d) => [d[0] - 0.42, d[2] + 0.42])])) f.sweep([[a, 3.52], [b, 3.52]], STRING, { cut: { band: 'creeper', ...LEAF, shift: a * 1.37 } })
  f.sweep([[X0, 8.1], [X1, 8.1]], CORNICE, { cut: { band: 'dwarfs', from: 0.105, to: 0.275, shift: s * 0.9 } })
  for (const [k, x] of BAYS.entries()) shop(c, f, s, x, k, blind)
  for (const d of D) { const p = [[d[0], 0], [d[0], d[3]], [d[2], d[3]], [d[2], 0]]; f.sweep(p, worn([[0, d[0] === DOOR[0] - DOOR[1] ? -0.02 : -0.4], [0, 0.03], [0.04, 0.05], [0.06, 0.03], [0.17, 0.03], [0.185, 0.07], [0.22, 0.07], [0.24, -0.02]], 0.012), { cut: { band: 'creeper', from: 0.065, to: 0.165 } }) }
}
/** An arch drawn a little further out, so that the wall round it ends behind the moulding on its edge and not before it. */
const wider = (arch, e) => { const m = (arch[0][0] + arch.at(-1)[0]) / 2, foot = arch[0][1]; return arch.map(([a, b]) => [a + Math.sign(a - m) * e, b > foot + 0.03 ? b + e : b]) }
/** A shop: colonnettes, a cusped arch into the niche, a sloping eave on brackets, over it a window of pierced stone. */
function shop(c, f, s, x, k, blind) {
  const HALF = bayHalf(x, s > 0)
  const back = open(s, x) ? deep(s) - W : blind, foils = [9, 7, 11, 9, 7, 11][(k + (s > 0 ? 2 : 0)) % 6], arch = foiled({ x, w: 2 * HALF - 0.12, y0: 0, spring: 4.42, rise: 1.5, foils, deep: 0.085, point: 0.12, fine: 4 })
  f.spandrel(arch, x - HALF, x + HALF, T.niche, { d: 0, rows: 3 })
  f.sweep(arch, worn([[0.12, -0.34], [0.1, -0.36], [0.02, -0.36], [0, -0.34], [0, -0.02], [0.02, 0.028], [0.045, 0.036], [0.07, 0.02], [0.15, 0.02], [0.165, 0.045], [0.195, 0.045], [0.21, -0.012]].slice(back > 0.4 ? 0 : 3), 0.008), { cut: { band: 'iris', from: 0.075, to: 0.145, shift: k * 0.7 }, step: 0.7 })
  f.sweep(arch.filter((p) => p[1] > 4.5), worn([[0.16, -0.012], [0.165, 0.1], [0.2, 0.17], [0.27, 0.2], [0.31, 0.17], [0.33, 0.08], [0.345, -0.012]], 0.014), { step: 0.7, caps: true }) // a hood that throws its shadow over the arch
  goods(c, s, x, k)
  if (back > 0.4) {
    new Face(c, (a, b, d) => [a, b, s * (W + 0.355 + d)], { step: 0.9, coursed: laid(s * 2.9) }).spandrel(wider(arch, 0.02), x - HALF, x + HALF, T.niche) // the arch from inside the shop
    for (const q of [-1, 1]) { const g = new Face(c, (a, b, d) => [x + q * (HALF - d), b, s * (W + a)], { coursed: laid(x * 0.7 + q) }); g.field(0, 0, back, T.niche, { step: 0.8 }); g.sweep([[0.36, 0], [back, 0]], FOOT); g.sweep([[0.36, 3.0], [back, 3.0]], STRING, { cut: { band: 'leaves', ...LEAF, shift: k } }); if (back > 1.2) { const m = (0.36 + back) / 2; g.sweep(box(m - 0.42, 0.8, m + 0.42, 2.66).reverse(), thin(0.1, 0.0), { closed: true }) } }
    const top = new Face(c, (a, b, d) => [a, T.niche - d, s * (W + b)]); top.field(x - HALF, 0, x + HALF, back, { step: 0.7 }); { const m = (0.36 + back) / 2, r = Math.min(0.72, (back - 0.4) / 2); top.field(x - r, m - r, x + r, m + r, { d: 0.02, step: 0.12, cut: { sheet: 6, deep: 0.5 } }) }
  }
  { // the back wall: a tall arched field, quiet, for a work stands before it
    const g = new Face(c, (a, b, d) => [a, b, s * (W + back - d)], { coursed: laid(s * 0.6 + 3) }), w = 2 * HALF - 0.62, in_ = foiled({ x, w, y0: 0.62, spring: 3.9, rise: 1.25, foils: 5, deep: 0.05, fine: 4 })
    g.field(x - HALF, 0, x + HALF, T.niche, { d: -0.07, step: 0.9 }); g.spandrel(in_, x - HALF, x + HALF, T.niche, { d: 0, foot: 0.62 }); g.wall(x - HALF, 0, x + HALF, 0.62, [], {}); g.sweep([...in_], worn([[0, -0.08], [0, 0.0], [0.02, 0.025], [0.05, 0.025], [0.07, 0.008], [0.11, 0.008], [0.13, -0.01]], 0.007)); g.sweep([[x - HALF, 0], [x + HALF, 0]], FOOT); if (back > 0.4) g.sweep([[x - HALF, 5.62], [x + HALF, 5.62]], STRING, { cut: { band: 'leaves', ...LEAF, shift: k * 0.4 } })
  }
  // the eave: a sloping stone, its underside cut in laths, held by three brackets
  { const e = new Face(c, (a, b, d) => [a, b, s * (W - d)]), y = 6.24, SIDE_ = HALF + (HALF < T.shop ? 0.2 : 0.24), w = SIDE_ + 0.28, line = worn([[-0.02, -0.02], [-0.02, 0.1], [-0.22, 0.8], [-0.22, 0.87], [-0.12, 0.89], [-0.03, 0.8], [0.26, 0.12], [0.3, 0.12], [0.34, 0.06], [0.42, 0.06], [0.44, -0.02]], 0.014); e.sweep([[x - w, y], [x + w, y]], line, { step: 0.7 })
    for (const q of [-1, 1]) c.patch((u, v) => { const j = Math.min(line.length - 1, Math.round(u * (line.length - 1))), p = line[j]; return [x + q * w, y + p[0] * (1 - v) + 0.05 * v, s * (W - Math.max(0, p[1]) * (1 - v))] }, line.length - 1, 1, sandstone, { normal: () => [q, 0, 0] })
    const ribs = 13; for (let i = 0; i < ribs; i++) { const p = x - w + ((i + 0.5) * 2 * w) / ribs, under = new Face(c, (a, b, d) => [a, y - 0.02 - b * 0.288 - d * 0.96, s * (W - 0.1 - b * 0.96 + d * 0.288)]); under.sweep([[p, 0.02], [p, 0.68]], worn([[-0.05, -0.01], [-0.04, 0.03], [0.04, 0.03], [0.05, -0.01]], 0.008), { step: 0.6, caps: true }) }
    for (const q of [-SIDE_, 0, SIDE_]) bracket(c, [x + q, q ? 5.2 : 5.96, s * (W - (q ? 0.2 : 0.04))], [0, -s], q ? 1.0 : 0.26, q ? 0.52 : 0.46, 0.18) }
  // the window over it, and its sill
  { const a = x - 0.62, b = x + 0.62, y0 = 7.02, y1 = 8.02, arch = foiled({ x, w: 1.24, y0, spring: 7.5, rise: 0.48, foils: 5, deep: 0.07, fine: 3 }), d = new Face(c, (p, q, r) => [p, q, s * (W + 0.42 - r)])
    f.spandrel(arch, a, b, y1); f.sweep(arch, worn([[0, -0.42], [0, 0.0], [0.02, 0.03], [0.05, 0.03], [0.065, 0.01], [0.1, 0.01], [0.12, -0.012]], 0.007)); f.lattice(a, y0, b, y1, { d: -0.14, thick: 0.08, pitch: 0.31, bar: 0.045, bevel: 0.01, khatam: k % 2 === 0 }); d.field(a, y0 - 0.02, b, y1 + 0.02); f.sweep([[a, y0], [b, y0]], worn([[0.0, 0.01], [0.0, -0.43]], 0.01))
    f.sweep([[a - 0.2, y0 - 0.2], [b + 0.2, y0 - 0.2]], worn([[0, -0.01], [0.03, 0.05], [0.09, 0.1], [0.14, 0.14], [0.19, 0.14], [0.205, -0.02]], 0.012), { caps: true })
    for (const q of [-1, 1]) f.field(x + q * 1.12 - 0.3, 7.02, x + q * 1.12 + 0.3, 7.98, { d: 0.0, step: 0.12, cut: { sheet: 26, u0: 0.33, v0: 0.2, u1: 0.68, v1: 0.62, deep: 0.8 } }) }
}
/** A bracket that grows out of a pillar or a wall: a scroll, a leaf under it. o: foot at the wall; F: the way it reaches; tall, out, wide. */
/** What a bay is kept for: a shelf with turned vessels, or a brass rail with hooks. Above the works, never before them. */
const VESSEL = [[[0.05, 0], [0.09, 0.01], [0.075, 0.03], [0.13, 0.1], [0.15, 0.17], [0.12, 0.25], [0.065, 0.29], [0.06, 0.32], [0.085, 0.35], [0.075, 0.352], [0.045, 0.3]], [[0.06, 0], [0.065, 0.015], [0.045, 0.035], [0.12, 0.08], [0.17, 0.15], [0.18, 0.17], [0.165, 0.168], [0.1, 0.09], [0.01, 0.06]], [[0.07, 0], [0.09, 0.02], [0.1, 0.2], [0.085, 0.38], [0.05, 0.42], [0.05, 0.46], [0.07, 0.48], [0.06, 0.481], [0.035, 0.44]], [[0.09, 0], [0.1, 0.02], [0.04, 0.05], [0.03, 0.16], [0.05, 0.18], [0.03, 0.2], [0.1, 0.24], [0.12, 0.27], [0.105, 0.268], [0.01, 0.245]]]
function goods(c, s, x, k) {
  const kind = bayKind(k, s > 0), G = bayHalf(x, s > 0) - 0.34
  if (kind === 0) { const y = 3.32, f = new Face(c, (a, b, d) => [a, b, s * (W + (open(s, x) ? deep(s) - W : 0.3) - d)]), d0 = 0.3; f.sweep([[x - G, y], [x + G, y]], worn([[-0.1, -0.02], [-0.09, 0.1], [-0.05, d0 - 0.03], [-0.02, d0], [0, d0 - 0.01], [0, -0.02]], 0.012), { step: 0.8 }); for (const q of SIDES) f.c.patch((u, v) => f.S(x + q * G, y - 0.1 * v, d0 * u * (1 - 0.4 * v)), 1, 1, sandstone, { normal: () => [q, 0, 0] })
    for (let i = 0; i < 6; i++) { const g = Math.floor(hash(k * 7 + i * 3 + s) * 4), w = 0.75 + 0.4 * hash(i * 5 + k), p = f.S(x + (i - 2.5) * G * 0.32 + 0.05 * hash(i + k), y, 0.15); c.lathe(p[0], p[2], VESSEL[g].map(([r, h]) => [r * w, y - 0.002 + h * w]), 20, [marble, basalt, limestone, sandstone][(i + k + g) % 4], { flip: false }) } return }
  const y = RAIL.y, Z = RAILS.find((q) => q.out === x && Math.sign(q.left) === s).left; const h_ = bayHalf(x, s > 0) - 0.08; rod(c, [x - h_, y, Z], [x + h_, y, Z], 0.016); for (let i = 0; i < 7; i++) { if (kind === 1 && i % 2) continue; const a = x + (i - 3) * h_ * 0.25; rod(c, [a, y + 0.02, Z], [a, y - 0.09, Z], 0.006); if (kind === 2) { rod(c, [a, y - 0.09, Z], [a, y - 0.2 - 0.12 * hash(i + k), Z], 0.004); const b = y - 0.2 - 0.12 * hash(i + k), q = 0.8 + 0.5 * hash(i * 3 + k); c.lathe(a, Z, [[0.068 * q, b - 0.12 * q], [0.055 * q, b - 0.1 * q], [0.045 * q, b - 0.04 * q], [0.025 * q, b - 0.01 * q], [0.008, b + 0.01]], 14, gold, { flip: false }); c.lathe(a, Z, [[0.06 * q, b - 0.119 * q], [0.03 * q, b - 0.05 * q], [0.002, b - 0.02 * q]], 12, gold, { flip: true }) } }
}
function bracket(c, o, F, tall, out, wide, mat = sandstone) {
  const R = [-F[1], F[0]], pts = []; for (let k = 0; k <= 14; k++) { const t = k / 14, wave = 0.1 * out * Math.sin(t * Math.PI * 3) * (1 - t * 0.4); pts.push([out * (0.1 + 0.9 * t ** 1.8) + wave, tall * (0.02 + 0.9 * t ** 0.85)]) } pts.push([out, tall])
  const p = (q, w) => [o[0] + F[0] * q[0] + R[0] * w, o[1] + q[1], o[2] + F[1] * q[0] + R[1] * w], n = pts.length - 1, slope = (i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)], x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [y / l, -x / l] }
  c.patch((_, v, i, j) => { const w = (v - 0.5) * wide, r = j === 0 || j === 4 ? 0.02 : j === 2 ? -0.015 : 0, m = slope(i); return p([pts[i][0] - m[0] * r, pts[i][1] - m[1] * r], w) }, n, 4, mat, { normal: (i, j) => { const m = slope(i), t = (j - 2) * 0.25; const v = [F[0] * m[0] + R[0] * t, m[1], F[1] * m[0] + R[1] * t], l = Math.hypot(...v); return v.map((x) => x / l) } })
  for (const [a, b, n] of [[[0, 0], [0, tall], [-F[0], 0, -F[1]]], [[0, tall], [out, tall], [0, 1, 0]], [[0, 0], [out * 0.1, tall * 0.02], [0, -1, 0]]]) c.patch((u, v) => p([a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v], (u - 0.5) * (wide - 0.04) * (n[1] < 0 ? -1 : 1)), 1, 1, mat, { normal: () => n }) // its back, its top and its foot: where it stands clear of the wall one sees between
  for (const s of [-1, 1]) c.patch((_, v, i) => { const m = slope(i), r = 0.02; return p([(pts[i][0] - m[0] * r) * (1 - v), pts[i][1] - m[1] * r * (1 - v)], (s * wide) / 2) }, n, 1, mat, { normal: () => [R[0] * s, 0, R[1] * s] })
}

/* ------------------------------------------------------------------ the two ends */
/** A row of small cusped niches between slender shafts, a dancer or a spray of irises in each. Gives the holes it needs in the wall. */
function arcade(f, a0, a1, y0, y1, n, k0) {
  const w = (a1 - a0) / n, holes = []
  for (let i = 0; i < n; i++) {
    const a = a0 + i * w + 0.09, b = a + w - 0.18, x = (a + b) / 2, k = k0 + i, arch = foiled({ x, w: w - 0.24, y0, spring: y1 - (w - 0.24) * 0.62, rise: (w - 0.24) * 0.55, foils: k % 2 ? 5 : 7, deep: 0.08, fine: 3 }), tall = y1 - y0 + 0.02, dance = k % 2 === 0; holes.push([a, y0, b, y1])
    dance ? f.field(a - 0.01, y0 - 0.01, b + 0.01, y1 + 0.01, { d: -0.165 }) : f.field(a - 0.01, y0 - 0.01, b + 0.01, y1 + 0.01, { d: -0.16, step: 0.08, cut: { sheet: 22, u0: k % 4 === 1 ? 0 : 1, u1: k % 4 === 1 ? 1 : 0, v0: 0, v1: Math.min(1, (tall / (b - a)) * 0.43), deep: 1 } })
    if (dance) { const h = Math.min((b - a - 0.06) * 3.1, tall - 0.12), g = h * 0.155, n = (k >> 1) % 4; f.field(x - g, y0 - 0.005, x + g, y0 + h, { d: -0.158, step: 0.08, cut: { sheet: 21, u0: n / 4 + 0.004, u1: (n + 1) / 4 - 0.004, deep: 1.2 } }) }
    f.spandrel(arch, a, b, y1); f.sweep(arch, worn([[0, -0.17], [0, 0], [0.015, 0.025], [0.04, 0.025], [0.055, -0.01]], 0.007)); f.sweep([[a, y0], [b, y0]], worn([[0, 0.0], [0, -0.18]], 0.01))
  }
  for (let i = 0; i <= n; i++) { const x = a0 + i * w; f.sweep([[x, y0 - 0.02], [x, y1 + 0.02]], worn([[-0.075, -0.01], [-0.06, 0.05], [-0.03, 0.075], [0.03, 0.075], [0.06, 0.05], [0.075, -0.01]], 0.012), { step: 1 }); for (const [y, h] of [[y0, 0.16], [y1 - (w - 0.24) * 0.62 - 0.1, 0.14]]) f.sweep([[x - 0.1, y], [x + 0.1, y]], worn([[0, -0.01], [0.01, 0.1], [h * 0.5, 0.115], [h * 0.8, 0.09], [h, -0.01]], 0.01), { step: 1, caps: true }) }
  f.sweep([[a0 - 0.12, y1 + 0.06], [a1 + 0.12, y1 + 0.06]], worn([[0, -0.01], [0.02, 0.06], [0.05, 0.1], [0.1, 0.13], [0.15, 0.13], [0.17, -0.01]], 0.012), { step: 1.2, caps: true }); f.sweep([[a0 - 0.12, y0 - 0.16], [a1 + 0.12, y0 - 0.16]], worn([[0, -0.01], [0.03, 0.05], [0.09, 0.1], [0.13, 0.13], [0.17, 0.13], [0.18, -0.01]], 0.012), { step: 1.2, caps: true })
  return holes
}
function ends(c) {
  for (const [x, k] of [[X0, 1], [X1, -1]]) {
    const f = new Face(c, (a, b, d) => [x + k * d, b, a], { step: 0.9, coursed: laid(k * 1.3) }), dw = S.door, door = k > 0 ? [[-dw, 0, dw, S.doorH]] : [], crown = (z) => P.marketTop(X0 + 0.5, z), big = k > 0 ? [-1.9, 5.35, 1.9, 7.75] : [-1.95, 0.95, 1.95, 5.6]
    const flank = [-1, 1].map((q) => (k > 0 ? [q * 6.9 - 0.52, 0.95, q * 6.9 + 0.52, 3.2] : [q * 3.65 - 0.72, 0.95, q * 3.65 + 0.72, 3.8]))
    const rows = k > 0 ? [[-7.7, -2.35, 5.0, 7.5, 5, 0], [2.35, 7.7, 5.0, 7.5, 5, 3], [-5.8, -3.45, 1.35, 3.75, 2, 1], [3.45, 5.8, 1.35, 3.75, 2, 2]] : [[-7.7, -2.55, 5.0, 7.5, 5, 1], [2.55, 7.7, 5.0, 7.5, 5, 2], [-7.7, -5.0, 1.0, 3.75, 2, 0], [5.0, 7.7, 1.0, 3.75, 2, 3], [-2.1, 2.1, 6.35, 7.65, 5, 4]]
    const beside = k > 0 ? SIDES.map((q) => [q * 2.77 - 0.4, 0.74, q * 2.77 + 0.4, 2.5]) : [] // close by the door, where everybody passes: irises, and an open lotus over them
    f.wall(-W, 0, W, S.h, [...door, big, ...flank, ...beside, ...rows.flatMap((q) => arcade(f, ...q))]); // up to the springing, then the lunette
    for (const q of SIDES) f.field(q < 0 ? -W : T.half - 0.02, S.h, q < 0 ? 0.02 - T.half : W, S.h + 0.24)
    c.patch((u, v) => { const z = -T.half + 2 * T.half * u; return [x, S.h + (crown(z * 0.9999) + 0.3 - S.h) * v, z] }, 28, 3, sandstone, { normal: () => [k, 0, 0] })
    const FR = worn([[-0.04, -0.3], [-0.04, 0.0], [0, 0.05], [0.05, 0.05], [0.07, 0.025], [0.26, 0.025], [0.28, 0.08], [0.36, 0.08], [0.38, -0.02]], 0.014)
    if (k > 0) { f.sweep([[-dw, 0], [-dw, S.doorH], [dw, S.doorH], [dw, 0]], worn([[0, -0.02], [0, 0.03], [0.03, 0.05], [0.05, 0.03], [0.21, 0.03], [0.23, 0.08], [0.29, 0.08], [0.31, -0.02]], 0.014), { cut: { band: 'creeper', from: 0.055, to: 0.205 } }); f.field(big[0], big[1], big[2], big[3], { d: -0.14, step: 0.07, cut: { sheet: 21, u0: 0, u1: (3.8 / 2.4) * (1.1 / 1.32), deep: 0.9 } }); f.sweep(box(...big).reverse(), FR, { closed: true, cut: { band: 'leaves', from: 0.075, to: 0.255 } }) }
    else { for (const q of SIDES) f.field(q < 0 ? -1.52 : 0, big[1] + 0.28, q < 0 ? 0 : 1.52, big[1] + 0.28 + 3.53, { d: -0.2, step: 0.055, cut: { sheet: 22, u0: q < 0 ? 1 : 0, u1: q < 0 ? 0 : 1, deep: 1.6 } }); const arch = foiled({ x: 0, w: 2.86, y0: big[1] + 0.3, spring: 3.5, rise: 1.28, foils: 9, deep: 0.08, fine: 5 }); f.spandrel(arch, big[0], big[2], big[3], { foot: big[1] + 0.3, rows: 3 }); f.field(big[0], big[1], big[2], big[1] + 0.3); f.sweep([[-1.43, big[1] + 0.3], [1.43, big[1] + 0.3]], worn([[0, 0.0], [0.0, -0.24]], 0.01)); f.sweep(arch, worn([[0, -0.26], [0, 0], [0.02, 0.035], [0.05, 0.035], [0.065, 0.015], [0.15, 0.015], [0.165, 0.05], [0.2, 0.05], [0.215, -0.01]], 0.008), { cut: { band: 'iris', from: 0.07, to: 0.145 } }); f.sweep(box(...big).reverse(), FR.slice(3), { closed: true, cut: { band: 'creeper', from: 0.075, to: 0.255 } }) }
    for (const [i, b] of beside.entries()) { const m = (b[0] + b[2]) / 2; f.field(m - 0.4, 3.0, m + 0.4, 3.8, { d: 0.004, step: 0.05, cut: { sheet: 6, deep: 0.8 } }); f.sweep(box(m - 0.42, 2.98, m + 0.42, 3.82).reverse(), thin(0.08, 0.02), { closed: true }); f.field(b[0] + 0.05, b[1] + 0.05, b[2] - 0.05, b[3] - 0.05, { d: -0.09, step: 0.035, cut: { sheet: 22, u0: 1 - i, u1: i, deep: 1.1 } }); f.sweep(box(...b).reverse(), worn([[-0.05, -0.12], [-0.05, -0.01], [0, 0.03], [0.045, 0.02], [0.05, -0.02]], 0.008), { closed: true, step: 1.2 }) }
    for (const [i, b] of flank.entries()) { f.field(b[0] + 0.12, b[1] + 0.12, b[2] - 0.12, b[3] - 0.12, { d: -0.06, step: 0.05, cut: { sheet: 22, u0: i, u1: 1 - i, deep: 1 } }); f.sweep(box(...b).reverse(), worn([[-0.13, -0.05], [-0.11, -0.025], [-0.07, -0.045], [-0.05, 0.02], [0, 0.03], [0.045, 0.02], [0.05, -0.02]], 0.008), { closed: true }) }
    for (const [a, b] of k > 0 ? [[-W, -dw - 0.32], [dw + 0.32, W]] : [[-W, W]]) f.sweep([[a, 0], [b, 0]], FOOT)
    if (k < 0) for (const q of [-1, 1]) f.sweep([[q > 0 ? 2.35 : -W, 4.3], [q > 0 ? W : -2.35, 4.3]], STRING, { cut: { band: 'creeper', ...LEAF } }); else for (const q of [-1, 1]) f.sweep([[q > 0 ? 2.24 : -W, 4.3], [q > 0 ? W : -2.24, 4.3]], STRING, { cut: { band: 'creeper', ...LEAF } })
    f.sweep([[-W, 8.1], [W, 8.1]], CORNICE, { cut: { band: 'dwarfs', from: 0.105, to: 0.275 } })
    { const R = (t) => [T.half * 0.62 * Math.cos(t), 8.95 + 1.55 * Math.sin(t)]; f.sweep([...Array(25)].map((_, i) => R(Math.PI - (i / 24) * Math.PI)), worn([[0, -0.01], [0, 0.05], [0.05, 0.07], [0.07, 0.03], [0.24, 0.03], [0.27, 0.07], [0.32, 0.07], [0.34, -0.01]], 0.012), { cut: { band: 'creeper', from: 0.075, to: 0.235 } }); f.field(-0.8, 8.95, 0.8, 10.3, { d: 0.004, step: 0.1, cut: { sheet: 6, deep: 0.8 } }) }
  }
}

/* ------------------------------------------------------------------ the street: arches from pillar to pillar, the vault, the bays beside it */
const RISE = T.rise, ARC = (() => { const n = 400, out = [[0, 0]]; let s = 0; for (let k = 1; k <= n; k++) { const f = (t) => [T.half * Math.sin(t), RISE * Math.cos(t)], a = f(((k - 1) / n) * (Math.PI / 2)), b = f((k / n) * (Math.PI / 2)); s += Math.hypot(b[0] - a[0], b[1] - a[1]); out.push([s, (k / n) * (Math.PI / 2)]) } return out })(), LONG = ARC.at(-1)[0]
const angle = (s) => { const q = Math.min(LONG, Math.abs(s)), i = Math.min(ARC.length - 2, Math.floor((q / LONG) * (ARC.length - 1))); let k = i; while (k > 0 && ARC[k][0] > q) k--; while (k < ARC.length - 2 && ARC[k + 1][0] < q) k++; const [a, t] = ARC[k], [b, u] = ARC[k + 1]; return Math.sign(s) * (t + ((q - a) / (b - a)) * (u - t)) }
/** The vault: x along the street, metres along its curve from the crown, metres down from it. */
const vault = (a, b, d) => { const t = angle(b), z = T.half * Math.sin(t), y = RISE * Math.cos(t), n = [z / T.half ** 2, y / RISE ** 2], l = Math.hypot(...n); return [a, S.h + y - (n[1] / l) * d, z - (n[0] / l) * d] }
const across = (b) => T.half * Math.sin(angle(b))
function street(c) {
  const f = new Face(c, vault, { step: 0.5 }), slots = P.WING_SKY.bazaar.filter(([x]) => x !== MID).map(([x, , a, b]) => [x - a, x + a, b]), CUT = 0.26, crown = 0.7 / T.half * T.half + 0.02
  const RIB = worn([[-0.24, -CUT - 0.02], [-0.24, -0.03], [-0.2, 0], [-0.13, 0], [-0.12, -0.03], [0.12, -0.03], [0.13, 0], [0.2, 0], [0.24, -0.03], [0.24, -CUT - 0.02]], 0.012), BEAM = worn([[-0.13, -CUT - 0.02], [-0.13, -0.08], [-0.09, -0.05], [0.09, -0.05], [0.13, -0.08], [0.13, -CUT - 0.02]], 0.012), LIP = worn([[0, 0], [0.26, 0], [0.3, -0.04], [0.3, -CUT - 0.02]], 0.014)
  for (const dir of [-1, 1]) {
    const x0 = dir < 0 ? X0 : X1, edge = (b) => MID + dir * reach(across(b)), slot = slots.find((q) => dir * (q[0] - MID) > 0), posts = P.POSTS.filter((x) => dir * (x - MID) > T.cross - 1), ribs = posts.filter((x) => Math.abs(x - MID) > T.cross + 0.5), inner = slot[2] + 0.02
    // the sunken ground, cut away over the slot
    const lines = [X0, X1].includes(x0) ? [x0, dir < 0 ? slot[0] : slot[1]] : []; void lines; const flat = dir < 0 ? slot[1] : slot[0] // the slot ends where the crossing begins
    for (const q of [-1, 1]) c.patch((u, v) => { const b = q * (inner + (LONG + 0.05 - inner) * v), e = edge(b); return vault(x0 + (e - x0) * u, b, v > 0.99 ? -0.17 : -CUT) }, 26, 16, sandstone, { normal: (i, j) => { const b = q * (inner + ((LONG + 0.05 - inner) * j) / 16); return f.faces([x0, Math.max(-LONG + 0.01, Math.min(LONG - 0.01, b)), -CUT], [0, 0, 1]) } })
    const far = dir < 0 ? slot[0] : slot[1]; f.field(Math.min(x0, far), -inner, Math.max(x0, far), inner, { d: -CUT }); if (Math.abs(flat - (MID + dir * T.cross)) > 0.02) f.field(Math.min(flat, MID + dir * T.cross), -inner, Math.max(flat, MID + dir * T.cross), inner, { d: -CUT })
    f.sweep(box(slot[0] - 0.0, -inner, slot[1], inner).reverse(), worn([[-0.09, -CUT - 0.3] /* leaning in till it meets the shaft's wall */, [0, 0.0], [0.05, 0.02], [0.2, 0.02], [0.22, -0.02], [0.3, -0.05], [0.3, -CUT - 0.02]], 0.012), { closed: true, step: 0.8 })
    if (Math.abs(flat - (MID + dir * T.cross)) > 0.02) { const end = [[edge(0), -inner - 0.1], [edge(0), inner + 0.1]]; f.sweep(dir > 0 ? end.reverse() : end, LIP, { step: 0.6 }) } // the rim goes on between the slot and the crossing
    const last = [0, 1.25, 2.6, 3.95, 5.3].map((v) => v * 0.95 + slot[2] + 0.42), wallRib = x0 - dir * 0.26
    for (const q of [-1, 1]) {
      for (const x of [wallRib, ...ribs]) f.sweep(q > 0 ? [[x, inner + 0.28], [x, LONG - 0.02]] : [[x, -LONG + 0.02], [x, -inner - 0.28]], RIB, { step: 0.45, cut: { band: 'creeper', from: -0.115, to: 0.115, shift: x * 0.77 + q } })
      const rim = [...Array(19)].map((_, i) => { const b = q * (inner + 0.1 + (LONG - 0.12 - inner) * (i / 18)); return [edge(b), b] }); f.sweep(dir * q > 0 ? rim.reverse() : rim, LIP, { step: 0.6 })
      const cells = [wallRib, ...ribs].sort((a, b) => dir * (a - b)); // from the wall inwards
      for (let i = 0; i < cells.length; i++) for (let r = 0; r < last.length; r++) {
        const b0 = last[r], b1 = last[r + 1] ?? LONG - 0.08, from = cells[i] - dir * 0.24, stop = i + 1 < cells.length ? cells[i + 1] + dir * 0.24 : Math[dir < 0 ? 'min' : 'max'](edge(b0), edge(b1)) + dir * 0.34, long = dir * (from - stop), n = Math.max(0, Math.round((long + 0.26) / 1.42))
        if (r > 0 && long > -0.02) f.sweep([[Math.min(from, i + 1 < cells.length ? stop : edge(b0) + dir * 0.3), q * b0], [Math.max(from, i + 1 < cells.length ? stop : edge(b0) + dir * 0.3), q * b0]], BEAM, { step: 1.5 })
        if (b1 - b0 < 0.8 || !n || long < 0.7) continue; const p = long / n
        for (let k = 0; k < n; k++) { const lo = Math.min(from, stop) + k * p + (k ? 0.13 : 0), hi = Math.min(from, stop) + (k + 1) * p - (k < n - 1 ? 0.13 : 0), v0 = Math.min(q * (b0 + (r ? 0.13 : 0)), q * (b1 - (r < 4 ? 0.13 : 0))), v1 = Math.max(q * (b0 + (r ? 0.13 : 0)), q * (b1 - (r < 4 ? 0.13 : 0)))
          if (k) f.sweep([[lo - 0.13, v0], [lo - 0.13, v1]], BEAM, { step: 0.8, caps: true })
          f.sweep(box(lo, v0, hi, v1), worn([[0, -0.11], [0.08, -0.13], [0.1, -0.18], [0.16, -CUT - 0.01]], 0.01), { closed: true, step: 1 }); const m = Math.min(hi - lo, v1 - v0) / 2 - 0.17, cx = (lo + hi) / 2, cy = (v0 + v1) / 2; if (m > 0.2) f.field(cx - m, cy - m, cx + m, cy + m, { d: -CUT + 0.02, step: 0.22, cut: { sheet: 6, deep: 1 } }) }
      }
    }
    const [s0, s1] = dir < 0 ? [slot[0], slot[1] - 0.03] : [slot[0] + 0.03, slot[1]] // a little before the crossing's own wall, or that one's back would show
    shaft(c, [[s0, -slot[2]], [s1, -slot[2]], [s1, slot[2]], [s0, slot[2]]], (x, z) => P.marketTop(x, z) + 0.04 /* behind the leaning side of the frame, above its worn edge */, H, sandstone)
    // the lowest hand's breadths of the shaft once more, from outside: whoever looks up over the frame's edge from the side meets stone there and not the sky
    { const q = [[s0, -slot[2]], [s0, slot[2]], [s1, slot[2]], [s1, -slot[2]]], e = 0.004, m = [(s0 + s1) / 2, 0], o = q.map(([x, z]) => [x + Math.sign(x - m[0]) * e, z + Math.sign(z) * e]); for (const [i, a] of o.entries()) { const b = o[(i + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]); c.patch((u, v) => { const x = a[0] + (b[0] - a[0]) * u, z = a[1] + (b[1] - a[1]) * u; return [x, P.marketTop(x, z) + 0.54 * v, z] }, Math.max(1, Math.round(l / 0.6)), 1, sandstone, { normal: () => [-(b[1] - a[1]) / l, 0, (b[0] - a[0]) / l] }) } }
    kerb(c, [[slot[0], -slot[2]], [slot[1], -slot[2]], [slot[1], slot[2]], [slot[0], slot[2]]], H)
  }
  // from pillar to pillar
  const stops = [X0, ...P.POSTS, X1], SOFFIT = worn([[0.17, -2 * WEB - 0.015], [0.15, -2 * WEB - 0.05], [0.03, -2 * WEB - 0.05], [0, -2 * WEB - 0.02], [0, -WEB - 0.08], [-0.02, -WEB - 0.05], [-0.02, -WEB + 0.05], [0, -WEB + 0.08], [0, 0.02], [0.03, 0.05], [0.15, 0.05], [0.17, 0.015]].map(([a, b]) => [Math.max(0, a), b]).filter((p, k, l) => k === 0 || Math.hypot(p[0] - l[k - 1][0], p[1] - l[k - 1][1]) > 1e-3), 0.01)
  for (const s of SIDES) for (let k = 0; k < stops.length - 1; k++) {
    const a = stops[k], b = stops[k + 1]; if (b - a > 8) continue; const l = a + (k ? POST - 0.02 : 0), r = b - (k < stops.length - 2 ? POST - 0.02 : 0), front = new Face(c, (p, q, d) => [p, q, s * (T.half - WEB - d)], { step: 0.8 }), back = new Face(c, (p, q, d) => [p, q, s * (T.half + WEB + d)], { step: 0.8 }), n = Math.max(7, Math.round((r - l) / 0.42) | 1), arch = foiled({ x: (l + r) / 2, w: r - l, y0: SPRING, spring: SPRING + 0.02, rise: 1.5, foils: n, deep: 0.06, point: 0.06, fine: 4 }), cut = wider(arch, 0.025)
    for (const g of [front, back]) g.spandrel(cut, l - 0.025, r + 0.025, S.h + (g === front ? 0.05 : 0.22), { foot: SPRING }); front.sweep(arch, SOFFIT, { step: 0.7 })
    const over = (x) => Math.max(...arch.filter((p, i) => [arch[i - 1], arch[i + 1]].some((o) => o && (p[0] - x) * (o[0] - x) <= 0)).map((p) => p[1])); let m = Math.min(0.62, (r - l) * 0.16); while (m > 0.2 && over(l + 0.12 + m) > 8.3 - m - 0.18) m -= 0.02 // a flower no larger than the stone between arch and pillar
    if (over(l + 0.12 + m) < 8.3 - m - 0.1) for (const g of [front, back]) for (const q of [-1, 1]) { const x = q < 0 ? l + 0.12 + m / 2 : r - 0.12 - m / 2; g.field(x - m / 2, 8.3 - m, x + m / 2, 8.3, { d: 0.004, step: 0.1, cut: { sheet: 6, deep: 0.4 } }) }
  }
  for (const s of SIDES) for (const x of P.POSTS) { // the block over every pillar's cap, from which the arches spring, and the brackets under the vault and the bay
    for (const [F, u] of [[[0, -s], -1], [[0, s], 1], [[1, 0], 1], [[-1, 0], 1]]) { const g = new Face(c, (a, b, d) => [x + F[0] * (POST + d) - F[1] * a, b, s * T.half + F[1] * (POST + d) + F[0] * a]); void u; g.field(-POST, SPRING - 0.02, POST, S.h + 0.24, { step: 0.9 }); if (F[0] === 0 || Math.abs(x + F[0] - MID) < 5) { g.field(-0.2, 7.1, 0.2, 8.06, { d: 0.012, step: 0.05, cut: { sheet: 21, u0: ((x * 7 + s) % 4 | 0) / 4 + 0.01, u1: ((x * 7 + s) % 4 | 0) / 4 + 0.24, deep: 0.5 } }); bracket(c, [x + F[0] * 0.3, 6.14, s * T.half + F[1] * 0.3], F, 0.72, 0.34, 0.24) } }
  }
  for (const s of SIDES) for (const [a, b] of [[X0, MID - reach(T.half - WEB)], [MID + reach(T.half - WEB), X1]]) { const g = new Face(c, (p, q, d) => [p, q, s * (T.half - WEB - d)]); g.sweep([[a, 8.44], [b, 8.44]], worn([[0, -0.01], [0.03, 0.05], [0.07, 0.05], [0.09, 0.03], [0.25, 0.03], [0.27, 0.07], [0.33, 0.13], [0.4, 0.13], [0.43, 0.08], [0.45, -0.3]], 0.012), { step: 0.9, cut: { band: 'leaves', from: 0.095, to: 0.245, shift: a } }) }
  // the ceilings of the bays: a lotus in each, sunk into the rock between beams
  const flat = new Face(c, (a, b, d) => [a, S.h - d, b], { step: 0.8 }), z0 = T.half + WEB, z1 = W, o = T.cross
  for (const s of SIDES) for (const dir of [-1, 1]) {
    const x0 = dir < 0 ? X0 : X1, e = (z) => MID + dir * reach(Math.min(o, z)); c.patch((u, v) => { const z = z0 + (o - z0) * v; return [x0 + (e(z) - x0) * u, S.h + 0.22, s * z] }, 16, 4, sandstone, { normal: () => [0, -1, 0] }); c.patch((u, v) => [x0 + (MID - x0) * u, S.h + 0.22, s * (o + (z1 - o) * v)], 18, 1, sandstone, { normal: () => [0, -1, 0] })
    const b = [x0 - dir * 0.2, ...P.POSTS.filter((x) => dir * (x - MID) > 0)].sort((p, q) => dir * (q - p)); for (const x of b.slice(1)) flat.sweep(s > 0 ? [[x, z0], [x, z1]] : [[x, -z1], [x, -z0]], worn([[-0.26, -0.24], [-0.26, -0.02], [-0.22, 0], [-0.13, 0], [-0.12, -0.02], [0.12, -0.02], [0.13, 0], [0.22, 0], [0.26, -0.02], [0.26, -0.24]], 0.012), { cut: { band: 'creeper', from: -0.115, to: 0.115, shift: x } })
    for (let i = 0; i < b.length - 1; i++) { const p = Math.min(b[i], b[i + 1]) + 0.26, q = Math.max(b[i], b[i + 1]) - 0.26; if (q - p < 1.6) continue; const n = Math.max(1, Math.round((q - p) / 2.4)), w = (q - p) / n; for (let k = 0; k < n; k++) { const l = p + k * w + 0.08, r = l + w - 0.16, u = Math.min(s * (z0 + 0.12), s * (z1 - 0.12)), v = Math.max(s * (z0 + 0.12), s * (z1 - 0.12)); flat.sweep(box(l, u, r, v), worn([[0, -0.23], [0, -0.06], [0.05, -0.04], [0.12, -0.05], [0.14, -0.1], [0.2, -0.13], [0.23, -0.23]], 0.012), { closed: true }); const m = Math.min(r - l, v - u) / 2 - 0.25; flat.field((l + r) / 2 - m, (u + v) / 2 - m, (l + r) / 2 + m, (u + v) / 2 + m, { d: -0.19, step: 0.12, cut: { sheet: 6, deep: 1 } }) } }
  }
}

/* ------------------------------------------------------------------ the crossing: eight sides, then ring over ring, each scalloped, up to the light */
function crossing(c) {
  const R = T.cross, half = R * Math.tan(Math.PI / 8), top = 12.56, cy = (r) => T.drum + (S.top.bazaar - T.drum) * Math.sqrt(1 - (r / (R / Math.cos(Math.PI / 8))) ** 2)
  const lowAt = (k, a) => { const t = (k * Math.PI) / 4, C = Math.cos(t), N = Math.sin(t), y = P.marketTop(MID + C * (R + 0.02) - N * a, Math.sign(N * (R + 0.02) + C * a) * Math.min(W, Math.abs(N * (R + 0.02) + C * a))); return y > 12 ? S.h : y }
  for (let k = 0; k < 8; k++) {
    const t = (k * Math.PI) / 4, C = Math.cos(t), N = Math.sin(t), f = new Face(c, (a, b, d) => [MID + C * (R - d) - N * a, b, N * (R - d) + C * a], { step: 0.6 }), low = (a) => { const x = MID + C * (R + 0.02) - N * a, z = N * (R + 0.02) + C * a, y = P.marketTop(x, Math.sign(z) * Math.min(W, Math.abs(z))); return y > 12 ? S.h : y }, n = 28, pts = [...Array(n + 1)].map((_, i) => [-half + (2 * half * i) / n, 0]).map(([a]) => [a, low(a)]), FR = 11.78
    const hem = pts.reduce((l, p) => { const q = l.at(-1); if (q && Math.abs(q[1] - p[1]) > 0.35) l.push([(q[0] + p[0]) / 2 - 1e-3, q[1]], [(q[0] + p[0]) / 2 + 1e-3, p[1]]); l.push(p); return l }, []); c.patch((u, v, i) => { const [a, h] = hem[i], y = h > S.h + 0.01 ? h - 0.01 : h /* over the foot of the shaft behind it */; return f.S(a, y + (top - y) * v, 0) }, hem.length - 1, 8, sandstone, { normal: () => [-C, 0, -N] })
    c.patch((u, v, i) => { const [a, y] = hem[i]; return f.S(a, y + 0.5 * v, -0.004) }, hem.length - 1, 1, sandstone, { flip: true, normal: () => [C, 0, N], skip: (i) => hem[i][1] > S.h + 0.01 || hem[i + 1][1] > S.h + 0.01 }) // the same wall for whoever stands in the bays: their ceilings are sunk between beams and end on it
    f.sweep(hem, worn([[0, -0.05], [0, 0.07], [0.03, 0.1], [0.14, 0.1], [0.16, 0.06], [0.24, 0.06], [0.27, 0.03], [0.3, -0.01]], 0.012), { step: 0.6, sharp: 0.6 })
    f.sweep([[-half, FR], [half, FR]], worn([[-0.16, -0.01], [-0.14, 0.05], [-0.06, 0.08], [0, 0.05], [0.02, 0.03], [0.52, 0.03], [0.54, 0.07], [0.62, 0.17], [0.7, 0.2], [0.8, 0.2], [0.81, -0.05]], 0.014), { cut: { band: 'dwarfs', from: 0.03, to: 0.51, shift: k * 0.83 }, step: 0.6 })
    if (k % 2 === 0 && k % 4 !== 0) { const m = 3, w = (2 * half - 0.5) / m; for (let i = 0; i < m; i++) { const x = -half + 0.25 + (i + 0.5) * w, q = [x - 0.62, 9.35, x + 0.62, 11.3], arch = foiled({ x, w: 1.08, y0: q[1] + 0.06, spring: 10.55, rise: 0.62, foils: 7, deep: 0.08, fine: 4 }); f.field(x - 0.31 * 1.6, q[1] + 0.05, x + 0.31 * 1.6, q[1] + 0.05 + 1.66, { d: 0.04, step: 0.07, cut: { sheet: 21, u0: (i + k) % 4 / 4, u1: (i + k) % 4 / 4 + 0.5, deep: 0.9 } }); f.sweep(arch, worn([[0, 0.0], [0, 0.12], [0.02, 0.15], [0.07, 0.15], [0.1, 0.1], [0.13, 0.0]], 0.01)); f.sweep([[q[0], q[1] - 0.14], [q[2], q[1] - 0.14]], worn([[0, -0.01], [0.04, 0.08], [0.1, 0.16], [0.18, 0.16], [0.19, -0.01]], 0.01), { caps: true }) } }
    if (k % 2) { const y = 10.42, w = 0.62; f.field(-w, y, w, 11.5, { d: 0.004, step: 0.08, cut: { sheet: 26, deep: 0.8 } }); f.sweep(box(-w, y, w, 11.5).reverse(), worn([[0, -0.01], [0, 0.06], [0.05, 0.06], [0.07, 0.03], [0.12, 0.03], [0.14, -0.01]], 0.01), { closed: true }) }
    // a slender shaft up each corner, where two sides meet
    { const foot = (q) => Math.max(lowAt(k, q * (half - 0.02)), lowAt(k, q * (half - 0.4)), lowAt(k + q, -q * (half - 0.02)), lowAt(k + q, -q * (half - 0.4))) + 0.3; f.sweep([[half, foot(1)], [half, FR - 0.14]], worn([[-0.02, 0.09], [0.05, 0.085], [0.1, 0.05], [0.12, 0.02], [0.17, 0.02], [0.19, -0.01]], 0.012), { step: 0.9 }); f.sweep([[-half, FR - 0.14], [-half, foot(-1)]], worn([[-0.02, 0.09], [0.05, 0.085], [0.1, 0.05], [0.12, 0.02], [0.17, 0.02], [0.19, -0.01]], 0.012), { step: 0.9 }) }
    if (k % 2) for (const q of SIDES) { const x = q * 1.72, y = Math.max(low(x - 0.3), low(x + 0.3)) + 0.45, t = FR - 0.35 - y; if (t > 0.9) { const g = Math.min(0.3, t * 0.15); f.field(x - g, y, x + g, y + g * 6.4, { d: 0.04, step: 0.08, cut: { sheet: 21, u0: ((k + q + 8) % 4) / 4 + 0.004, u1: ((k + q + 8) % 4) / 4 + 0.246, deep: 1 } }); f.sweep(box(x - g, y, x + g, y + g * 6.4).reverse(), worn([[0, -0.01], [0, 0.05], [0.04, 0.05], [0.05, 0.02], [0.09, 0.02], [0.1, -0.01]], 0.008), { closed: true, step: 1 }) } }
  }
  // from eight sides to the round
  const RS = [7.42, 6.55, 5.65, 4.78, 3.95, 3.15, 2.45], N = 192, lobes = [0, 0, 32, 24, 24, 16, 0], bite = [0, 0, 0.14, 0.17, 0.15, 0.14, 0]
  const rim = (k, t) => RS[k] + (lobes[k] ? bite[k] * Math.abs(Math.sin((t * lobes[k]) / 2)) ** 0.75 : 0), ring = (t, r, y) => [MID + r * Math.cos(t), y, r * Math.sin(t)], tops = RS.map((_, k) => (k < RS.length - 1 ? cy(RS[k + 1]) + 0.02 : S.top.bazaar + 0.06)), Y = (k) => (k ? tops[k - 1] : top)
  c.patch((u, v) => { const t = u * 2 * Math.PI, m = (((t + Math.PI / 8) % (Math.PI / 4)) + Math.PI / 4) % (Math.PI / 4) - Math.PI / 8, r = R / Math.cos(m); return ring(t, r + 0.03 + (RS[0] - r - 0.03) * v, top) }, 96, 2, sandstone, { normal: () => [0, -1, 0] })
  for (let k = 0; k < RS.length; k++) {
    const y0 = Y(k), y1 = tops[k], f = new Face(c, (a, b, d) => { const t = a / RS[k]; return ring(t, rim(k, t) - d, b) }, { step: 0.2 }), n = lobes[k] ? lobes[k] * 5 : 96, circle = [...Array(n)].map((_, i) => [(i / n) * 2 * Math.PI * RS[k], y0]), tall = y1 - y0
    f.field(0, y0, 2 * Math.PI * RS[k], y1 + (k < RS.length - 1 ? 0.13 : 0), { n: [n, Math.max(1, Math.round(tall / 0.5))] }); const round_ = [...circle, [2 * Math.PI * RS[k], y0]]
    const h = Math.min(0.2, tall * 0.8); f.sweep(round_, worn([[0, 0], [0, 0.035], [h * 0.2, 0.05], [h * 0.45, 0.02], [h * 0.8, 0.05], [h, -0.01]], 0.006), { step: 9 })
    if (tall > 0.45) f.sweep([[0, y0 + 0.24], [2 * Math.PI * RS[k], y0 + 0.24]], worn([[0, -0.01], [0.02, 0.03], [tall - 0.42, 0.03], [tall - 0.4, 0.07], [tall - 0.3, 0.1], [tall - 0.26, -0.01]], 0.01), { step: 0.3, cut: k ? { band: 'creeper', from: 0.03, to: tall - 0.43, shift: k } : { sheet: 21, v0: 0.01, v1: 0.99, from: 0.03, to: tall - 0.43 } }) // a round of dancers, over it creepers
    if (k) c.patch((u, v, _, j) => { const t = u * 2 * Math.PI, [o, y] = [[0.05, 0.16], [0.05, 0.004], [0, 0]][j]; return ring(t, rim(k, t) + o, y0 + y) }, n, 2, sandstone) // the outer side of its hanging edge
    if (k === RS.length - 1) break
    // the soffit between two rings: petals that reach for the next
    const w = RS[k] - RS[k + 1], P_ = [24, 48, 32, 24, 24, 16][k], M = P_ * 5; c.patch((u, v) => { const t = u * 2 * Math.PI, r0 = rim(k, t), r1 = rim(k + 1, t), q = Math.abs(Math.sin((t * P_) / 2)), len_ = 0.9 * q ** 0.5, body = v < len_ ? 0.115 * Math.sin(Math.min(1, v / Math.max(0.05, len_)) * Math.PI * 0.75) * q ** 0.35 : -0.0; return ring(t, r0 + 0.01 + (r1 - r0 - 0.03) * v, y1 + 0.125 - body) }, M, Math.max(5, Math.round(w / 0.12)), sandstone, { orn: (i, j) => [(i / M) * Math.round((RS[k] * 6.28) / 2.4), 0.01 + (0.19 * j) / Math.max(5, Math.round(w / 0.12)), 7, 1] })
  }
  // the eye
  const e = P.WING_SKY.bazaar.find(([x]) => x === MID), y = tops.at(-1), last = RS.length - 1, h = Math.hypot(e[2], e[3]) + 0.01 /* the square the plan asks for lies within it */, m = 96, lobe = (t) => h + 0.13 * Math.abs(Math.sin(t * 8)) ** 0.7, on = (r) => Array.from({ length: m }, (_, k) => { const t = (k / m) * 2 * Math.PI, q = r(t); return [MID + q * Math.cos(t), q * Math.sin(t)] })
  c.patch((u, v) => { const t = u * 2 * Math.PI, r1 = lobe(t); return ring(t, RS[last] + (r1 - RS[last]) * v, y) }, m, 2, sandstone, { normal: () => [0, -1, 0] })
  const eye = on(lobe), square = [[MID - e[2], -e[3]], [MID + e[2], -e[3]], [MID + e[2], e[3]], [MID - e[2], e[3]]]
  { const n = 24, q = (k) => { const s = Math.floor(k / n), t = (k % n) / n, a = square[s % 4], b = square[(s + 1) % 4]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] }; c.patch((_, v, i) => { const p = q(i), l = Math.hypot(p[0] - MID, p[1]), k = 1 + v * ((h + 0.16) / l - 1), x = MID + (p[0] - MID) * k, z = p[1] * k; return [x, v ? Math.min(H(x, z), skinAt(...P.inWing('bazaar', x, z))) - 0.04 : H(x, z) + 0.02, z] }, 4 * n, 5, sandstone, { normal: () => [0, -1, 0] }) } // the mountain is cut square, the eye is round: its four corners from below, close under the weathered rock, and a little under the upper edge of the eye's own wall: over it one would see the sky all round
  shaft(c, eye, () => y - 0.02, H, sandstone, { step: 9 }); kerb(c, eye.filter((_, k) => k % 6 === 0), H); const f = new Face(c, (a, b, d) => [a, y - d, b]); f.sweep(eye.slice().reverse(), worn([[0, -0.3], [0, 0.05], [0.04, 0.09], [0.1, 0.09], [0.13, 0.03], [0.17, -0.01]], 0.01), { closed: true, step: 9, sharp: 1.2 })
}

/* ------------------------------------------------------------------ the ways in */
function passages(c) {
  const dw = S.door, h = S.doorH, r = P.RING.r1 - 0.05
  // sills over the joints of the floors: at the ring, at the street's end, and at both ends of the way to the White Gallery
  { const a = Math.sqrt(P.RING.r1 ** 2 - dw * dw); threshold(c, [a, -dw], [a, dw], [a - 1, 0], { out: 0.24 }); threshold(c, [X0, -dw], [X0, dw], [X0 + 1, 0]) }
  { const [m, w] = DOOR, tan = Math.tan((P.MARBLE.a0 - S.bazaar) * (Math.PI / 180)), at = (s) => [m + s * w, (m + s * w) * tan]; threshold(c, [m - w, W], [m + w, W], [m, W - 1]); threshold(c, at(-1), at(1), [m, m * tan + 1], { mat: marble }) }
  { const x = (z) => Math.sqrt(r * r - z * z); const from = Math.sqrt(P.RING.r1 ** 2 - dw * dw); c.patch((u, v) => [from + (X0 - from) * u, 0, dw - 2 * dw * v], 4, 4, paving, { normal: () => [0, 1, 0] })
    lined(c, [[x(dw), -dw], [X0 - 0.02, -dw], [X0 - 0.02, dw], [x(dw), dw]], h, 4)
    // the frame on the gallery's side: the ring leaves it to us
    new Face(c, (a, b, d) => [from - d, b, a], { step: 0.9 }).sweep([[-dw, 0], [-dw, h], [dw, h], [dw, 0]], worn([[0, 0.045], [0.025, 0.055], [0.055, 0.055], [0.07, 0.03], [0.185, 0.03], [0.2, 0.055], [0.225, 0.055], [0.24, -0.06]], 0.012), { cut: { band: 'creeper', from: 0.075, to: 0.18 } }) }
  { const [m, w, g] = DOOR, tan = Math.tan((P.MARBLE.a0 - S.bazaar) * (Math.PI / 180)), end = (x) => x * tan - 0.025; c.patch((u, v) => { const x = m - w + 2 * w * u; return [x, 0, W - 0.01 + (end(x) + 0.035 - W) * (1 - v)] }, 3, 10, paving, { normal: () => [0, 1, 0] })
    const n = w - 0.012, far = (x) => end(x) + 0.04 /* a finger narrower than the frame of the White Gallery and a little into it: no slit stays open between them */; lined(c, [[m - n, W + 0.02], [m - n, far(m - n)], [m + n, far(m + n)], [m + n, W + 0.02]], g - 0.006, 9)
    // behind the edge of the hall's own wall the rock goes on, or one would look between that wall and the way's sides into the Lotus Court's rock
    const z = W + 0.024 /* a little behind their beginning */, k = 0.2, piece = (x0, x1, y0, y1) => c.patch((u, v) => [x0 + (x1 - x0) * u, y0 + (y1 - y0) * v, z], 1, 1, sandstone, { normal: () => [0, 0, -1] }); piece(m - n - k, m - n, -0.05, g + k); piece(m + n, m + n + k, -0.05, g + k); piece(m - n, m + n, g - 0.006, g + k) }
}
/** A panel of flowers let into a wall. */
function reveal(f, b, s) {
  const w = b[2] - b[0], tall = b[3] - b[1], n = Math.max(1, Math.round(w / (tall * 0.46))); f.sweep(box(...b).reverse(), worn([[-0.1, -0.05], [-0.08, -0.025], [-0.04, -0.045], [-0.02, 0.01], [0.03, 0.02], [0.05, 0.02], [0.06, -0.02]], 0.007), { closed: true })
  for (let k = 0; k < n; k++) { const p = (w - 0.18) / n; f.field(b[0] + 0.09 + k * p, b[1] + 0.09, b[0] + 0.09 + (k + 1) * p, b[3] - 0.09, { d: -0.06, step: 0.06, cut: { sheet: 22, u0: (k + (s > 0 ? 1 : 0)) % 2, u1: (k + (s > 0 ? 0 : 1)) % 2, deep: 0.9 } }) }
}

/* ------------------------------------------------------------------ what hangs: the lamps, and the rods the lengths of cotton are slung from */
/** A rod of brass between two places. */
function rod(c, p, q, r) { const d = [0, 1, 2].map((k) => q[k] - p[k]), l = Math.hypot(...d), t = d.map((v) => v / l), a = Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], u = [t[1] * a[2] - t[2] * a[1], t[2] * a[0] - t[0] * a[2], t[0] * a[1] - t[1] * a[0]], w = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]]; c.patch((m, v) => { const e = m * Math.PI * 2; return [0, 1, 2].map((k) => p[k] + d[k] * v + r * (Math.cos(e) * u[k] + Math.sin(e) * w[k])) }, 8, Math.max(1, Math.round(l / 1.5)), gold, { normal: (i) => { const e = (i / 8) * Math.PI * 2; return [0, 1, 2].map((k) => Math.cos(e) * u[k] + Math.sin(e) * w[k]) } }) }
function hung(c) {
  for (const l of P.lampsIn('bazaar')) { const [x, z] = P.ofWing('bazaar', l.p[0], l.p[2]); lamp(c, { ...l, p: [x, l.p[1], z], wall: l.wall && P.ofWing('bazaar', ...l.wall) }) }
  for (const s of SIDES) for (const [a, b] of [[X0, P.POSTS[2]], [P.POSTS[3], X1]]) rod(c, [a, 5.01, s * T.half], [b, 5.01, s * T.half], 0.022)
}
