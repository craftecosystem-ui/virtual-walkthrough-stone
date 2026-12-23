/**
 * The Workshop: a quarry inside the mountain. The walls stop where the last block came out, each lift a little deeper or shallower than the next; behind the
 * stands the uncut rock goes up in benches, wedge holes along their edges, blocks half freed on them; the roof hangs at the height of each bed. Behind every
 * station a piece of wall has been dressed and carved as far as that craft goes. Carved in its own axes, x out from the tower, z to the right of who walks in.
 */
import * as P from '../../../src/stone/world/plan.ts'
import { beds, beyondDoors } from '../kit/beyond.mjs'
import { benches as seats } from '../kit/benches.mjs'
import { Chunk } from '../kit/chunk.mjs'
import { kerb, shaft } from '../kit/light.mjs'
import { lamp } from '../kit/pillars.mjs'
import { block, chips, quarried, wedged } from '../kit/quarry.mjs'
import { basalt, gold, marble, paving, sandstone } from '../kit/stone.mjs'
import { box, Face, foiled, settle, worn } from '../kit/surface.mjs'
import { hash } from '../kit/vec.mjs'

const S = P.SIDE, at = (x, z) => P.inWing('workshop', x, -z), H = (x, z) => P.mountainY(...at(x, z)), top = (x, z) => P.quarryTop(x, -z), DEEP = 0.5, rock = sandstone, SIDES = [-1, 1]
/** The room's outline, the way the plan draws it, as [x, z], with the room to the left of each side's way. */
const PIT = P.LAYOUT.rooms.find((r) => r.id === 'workshop').shape.p.map(([x, z]) => { const [o, l] = P.ofWing('workshop', x, z); return [o, -l] })
const EDGES = PIT.map((p, k) => { const q = PIT[(k + 1) % PIT.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; return { p, q, l, t, n: [t[1], -t[0]] } })
const steps = (z) => (z > 0 ? P.STEPS.right : P.STEPS.left), bench = (z) => { let y = 0; for (const [from, h] of steps(z)) if (Math.abs(z) > from) y = h; return y }
/** Where the outline reaches further than a line along the room: [x from, x to] of every bay. */
const beyond = (z) => { const cut = []; for (const e of EDGES) if ((e.p[1] - z) * (e.q[1] - z) < 0) cut.push(e.p[0] + ((e.q[0] - e.p[0]) * (z - e.p[1])) / (e.q[1] - e.p[1])); cut.sort((a, b) => a - b); const out = []; for (let k = 0; k + 1 < cut.length; k += 2) out.push([cut[k], cut[k + 1]]); return out }

/** The dressed places behind the stations: middle, foot, half-width, height, whose they are. z: which side. */
const FRONTS = P.STATIONS.filter((s) => s.zone === 'workshop' && s.kind === 'making').map((s) => { const [x, l] = P.ofWing('workshop', s.x, s.z); return { id: s.id.replace('making-', ''), x, z: -Math.sign(l) } })
/** The way out to the quarry in the open. */
const WAY = P.LAYOUT.doors.filter((d) => d.a === 'quarry' && d.b === 'workshop').map((d) => { const [x, l] = P.ofWing('workshop', ...d.q); return { x, z: -l, w: d.w / 2, h: d.h } })[0]

export function carve(Z) {
  const c = new Chunk('workshop').mapped()
  floor(c); walls(c); benches(c); roof(c); way(c)
  for (const l of P.lampsIn('workshop')) { const [x, o] = P.ofWing('workshop', l.p[0], l.p[2]); const w = l.wall && P.ofWing('workshop', ...l.wall); lamp(c, { ...l, p: [x, l.p[1], -o], wall: w && [w[0], -w[1]] }) }
  settle(c, Z.workshop.mapped(), at); Z.workshop.leave = beyondDoors('workshop'); beds(Z.workshop, 'workshop', paving); seats(Z.workshop, 'workshop', basalt)
  P.BLOCKS.forEach(([x, z, w, d, h, a], k) => { block(Z.workshop, x, 0, z, w, h, d, a, [basalt, rock, marble, rock, basalt][k % 5], k + 1); chips(Z.workshop, 46, (u, v) => { const t = u * 6.283, r = Math.max(w, d) * (0.95 + 0.4 * v * v), f = Math.abs(Math.cos(t)) * w + Math.abs(Math.sin(t)) * d; void f; return [x + r * Math.cos(t), 0, z + r * Math.sin(t)] }, [basalt, rock, marble, rock, basalt][k % 5], k * 17, 0.06) })
}

function floor(c) { // the bed the quarry stands on, laid with rough flags where people walk
  const f = new Face(c, (a, b, d) => [a, d, b], { mat: paving, step: 1.3 }); f.field(S.x0 - 0.62, -10.4, 90.3, 8.7); f.field(62, 8.7, 88, 12.8, { step: 2 })
  chips(c, 520, (u, v, k) => { const s = k % 2 ? 1 : -1, x = 54 + u * 34; return [x, 0, s * (7.93 + 0.2 * v ** 2)] }, rock, 3, 0.1)
}

function walls(c) {
  EDGES.forEach((e, k) => {
    const f = new Face(c, (a, b, d) => [e.p[0] + e.t[0] * a + e.n[0] * d, b, e.p[1] + e.t[1] * a + e.n[1] * d], { mat: rock, marks: 1 }), prev = EDGES[(k + EDGES.length - 1) % EDGES.length], next = EDGES[(k + 1) % EDGES.length] // where the rock juts into the room it ends on the line
    const jut = [juts(prev, e), juts(e, next)], ext = [jut[0] ? 0 : DEEP + 0.05, jut[1] ? 0 : DEEP + 0.05]
    // the roof over it changes on the way
    const place = (a) => { const q = Math.min(e.l - 0.02, Math.max(0.02, a)); return [e.p[0] + e.t[0] * q + e.n[0] * 0.05, e.p[1] + e.t[1] * q + e.n[1] * 0.05] }, cuts = [0]; for (let a = 0.05; a < e.l; a += 0.05) { const u = top(...place(a - 0.05)), v = top(...place(a)); if (u !== v) { let lo = a - 0.05, hi = a; for (let i = 0; i < 20; i++) { const m = (lo + hi) / 2; if (top(...place(m)) === u) lo = m; else hi = m } cuts.push(hi) } } cuts.push(e.l)
    const own = [], along = Math.abs(e.t[0]) > 0.9
    if (along) for (const F of FRONTS) { const a = (F.x - e.p[0]) / e.t[0]; if (Math.sign(e.p[1]) === F.z && a > 0 && a < e.l) { const z = e.p[1] + e.t[1] * a, y0 = Math.max(bench(z), 0) + 0.55, w = Math.min(1.75, a - 0.35, e.l - a - 0.35), h = Math.min(3.7, 7.6 - y0); if (w > 0.8) own.push([a - w, y0, a + w, y0 + h, F.id]) } }
    if (!along && e.p[0] < 54) { const m = e.l / 2; own.push([m - S.door, 0, m + S.door, S.doorH, 'door'], [m - 3.5, 0.95, m - 2.05, 2.55, 'smooth'], [m + 2.05, 0.95, m + 3.5, 2.55, 'smooth']) }
    if (!along && e.p[0] > 89 && e.l > 10) { const m = e.l / 2; own.push([m - 1.9, 0.9, m + 1.9, 5.2, 'last']) }
    if (along && Math.sign(e.p[1]) === Math.sign(WAY.z)) { const a = (WAY.x - e.p[0]) / e.t[0]; if (a > 0 && a < e.l) { own.push([a - WAY.w, 0, a + WAY.w, WAY.h, 'door']); new Face(c, f.S, { mat: rock, marks: 0 }).sweep([[a - WAY.w, 0], [a - WAY.w, WAY.h], [a + WAY.w, WAY.h], [a + WAY.w, 0]], worn([[0.004, -0.42], [0, 0.03], [0.03, 0.05], [0.15, 0.05], [0.17, 0.02], [0.18, -0.42]], 0.014)) } }
    for (let i = 1; i < cuts.length; i++) {
      const a0 = cuts[i - 1] - (i === 1 ? ext[0] : 0), a1 = cuts[i] + (i === cuts.length - 1 ? ext[1] : 0), h = top(...place((cuts[i - 1] + cuts[i]) / 2)), b0 = Math.max(0, Math.min(bench(e.p[1]), bench(e.q[1])) - 0.05); quarried(f, a0, b0, a1, h + 0.36, { mat: rock, deep: 0.44, rough: 0.13, most: DEEP, lift: 1.15, long: 2.5, seed: k * 13 + i, holes: own.filter((o) => o[0] >= a0 - 0.01 && o[2] <= a1 + 0.01 || o[4] === 'door'), still: [i > 1 || jut[0], i < cuts.length - 1 || jut[1]] })
    }
    for (const o of own) if (o[4] !== 'door') front(c, f, o)
    if (along) chips(c, 40, (u, v) => { const a = u * e.l, y = bench(e.p[1] + e.t[1] * a), p = f.S(a, y, 0.05 + 0.5 * v * v); return y > 0 && bench(p[2]) === y ? p : null }, rock, k * 7, 0.13)
  })
}
/** Whether the rock juts out between two sides of the outline. */
const juts = (a, b) => a.t[0] * b.t[1] - a.t[1] * b.t[0] > 0.05

/** A dressed piece of wall, carved as far as the craft before it goes. */
function front(c, f, [a0, b0, a1, b1, id]) {
  const x = (a0 + a1) / 2, w = a1 - a0, h = b1 - b0, d = new Face(c, f.S, { mat: rock, marks: 0 })
  if (id === 'smooth') return d.field(a0, b0, a1, b1, { step: 0.8 })
  const rough = id === 'quarry' || id === 'last', edge = 0.3, IN = [a0 + edge, b0 + 0.02, a1 - edge, b1 - edge], line = rough ? worn([[-edge, -0.42], [-edge, -0.03], [-edge + 0.03, 0], [0.0, 0], [0.01, -0.02]], 0.004) : worn([[-edge, -0.42], [-edge, -0.02], [-edge + 0.01, 0.09], [-edge + 0.05, 0.12], [-edge + 0.06, 0.05], [-0.08, 0.05], [-0.06, 0.13], [-0.01, 0.13], [0.01, 0.09], [0.02, -0.02]], 0.01)
  d.sweep([[a0, b0], [a0, b1], [a1, b1], [a1, b0]], line, rough ? {} : { cut: { band: 'creeper', from: -edge + 0.06, to: -0.08 }, step: 0.7 }); d.sweep([[a0 - 0.1, b0], [a1 + 0.1, b0]], worn([[-0.24, -0.02], [-0.2, 0.05], [-0.1, 0.2], [-0.03, 0.22], [0, 0.2], [0.02, -0.42]], 0.012))
  const arch = foiled({ x, w: w - 2 * edge, y0: b0, spring: b1 - edge - (w - 2 * edge) * 0.42, rise: (w - 2 * edge) * 0.4, foils: 7, deep: rough ? 0.03 : 0.08, fine: 4 }), back = (D, o = {}) => d.field(IN[0] - 0.02, b0 - 0.02, IN[2] + 0.02, IN[3] + 0.02, { d: D, ...o }), web = () => { d.spandrel(arch, IN[0], IN[2], IN[3], { d: -0.1 }); d.sweep(arch, worn([[0, -0.42], [0, -0.1], [0.02, -0.07], [0.05, -0.07], [0.07, -0.11]], 0.008)); d.sweep([[IN[0], IN[3]], [IN[2], IN[3]]], worn([[0, 0], [0, -0.12]], 0.01)) }
  if (id === 'quarry') { // only marked out: the field stands in rough blocks, the arch a shallow cut
    quarried(new Face(c, (a, b, D) => f.S(a, b, D - 0.2), { mat: rock, marks: 1 }), IN[0] - 0.02, b0, IN[2] + 0.02, IN[3] + 0.02, { mat: rock, lift: 0.7, long: 0.9, deep: 0.16, seed: 91, step: 0.09 }); for (const y of [b0 + 1.1, b0 + 2.2]) wedged(c, (a, b, D) => f.S(a, b, D - 0.1), IN[0] + 0.02, IN[2] - 0.02, y, { mat: rock, seed: y, back: 0.24 })
  } else if (id === 'figure' || id === 'last') { // the company of a temple door: some faces finished, some still in the block
    web(); back(-0.4); const m = new Face(c, f.S, { mat: rock, marks: 1 }), I = w - 2 * edge
    // the same thing several times over, from the block to the last polish: one dancer behind her station, one pot of irises at the room's end
    const steps_ = id === 'last' ? [0.25, 0.6, 1.1] : [0.22, 0.55, 1.15], look = id === 'last' ? [22, 0.62 / 1.44] : [21, 0.3], n = steps_.length, g = I / n
    steps_.forEach((deep, k) => { const H = Math.min((g - 0.1) / look[1], IN[3] - b0 - 0.3), q = H * look[1], X = IN[0] + g * (k + 0.5), win = id === 'last' ? { u0: 0, u1: 1 } : { u0: 0.254, u1: 0.496 }; (k ? d : m).field(X - q / 2, b0, X + q / 2, b0 + H, { d: -0.36 + 0.03 * (n - 1 - k), step: k === n - 1 ? 0.065 : 0.1, cut: { sheet: look[0], ...win, deep } }); if (k) d.sweep([[IN[0] + g * k, b0], [IN[0] + g * k, b0 + H + 0.1]], worn([[-0.07, -0.42], [-0.07, -0.26], [-0.03, -0.2], [0.03, -0.2], [0.07, -0.26], [0.07, -0.42]], 0.012)) })
  } else if (id === 'jali') { web(); back(-0.42); const e = b0 + (IN[3] - b0) * 0.46; d.jali(IN[0], b0, IN[2], IN[3], { d: -0.2, thick: 0.1, pitch: 0.27, bar: 0.06, inside: (a, b) => b > e || a < x - 0.25 }) }
  else if (id === 'lathe') { web(); back(-0.42); for (let k = -1; k <= 1; k++) { const X = x + k * (w - 2 * edge) * 0.31, T = IN[3] - b0 - 0.35, raw = k === 1; const prof = raw ? [[0.17, 0], [0.17, T]] : [[0.17, 0], [0.17, 0.16], [0.12, 0.2], [0.09, 0.26], [0.14, 0.4], [0.17, 0.56], [0.15, 0.72], [0.09, 0.86], [0.11, 0.92], [0.08, 0.98], [0.075, T * 0.62], [0.1, T * 0.65], [0.08, T * 0.69], [0.13, T * 0.78], [0.15, T * 0.84], [0.1, T * 0.9], [0.17, T * 0.94], [0.17, T]], n = 16; c.patch((u, v, i, j) => { const t = u * 6.2832, [r, y] = prof[j], q = raw ? r * (1 + 0.05 * Math.sin(t * 6) + 0.03 * Math.sin(t * 5 + y * 9)) : r; return f.S(X + q * Math.sin(t), b0 + y, -0.22 + q * Math.cos(t)) }, n, prof.length - 1, k === 0 ? marble : sandstone, { normal: raw ? null : (i, j) => { const t = (i / n) * 6.2832, a = prof[Math.max(0, j - 1)], b = prof[Math.min(prof.length - 1, j + 1)], l = Math.hypot(b[1] - a[1], b[0] - a[0]) || 1; return f.faces([X, b0 + prof[j][1], -0.22], [(Math.sin(t) * (b[1] - a[1])) / l, -(b[0] - a[0]) / l, (Math.cos(t) * (b[1] - a[1])) / l]) }, flip: true }) } }
  else { // inlay: a white slab let into the dark wall; gold: the same flowers with what is left of their leaf
    const m = new Face(c, f.S, { mat: marble }), G = Math.min((w - 2 * edge) / 2 - 0.12, (IN[3] - b0 - 0.3) * 0.215); web(); back(-0.3); const y0 = b0 + 0.1, y1 = y0 + G / 0.215; m.field(x - G, y0, x + G, y1, { d: -0.24, step: 0.06, mat: id === 'inlay' ? marble : rock, cut: { sheet: 22, deep: 1 } }); d.sweep(box(x - G, y0, x + G, y1).reverse(), worn([[-0.02, -0.235], [0, -0.2], [0.05, -0.2], [0.07, -0.31]], 0.008), { closed: true }); if (id === 'gold') for (const [p, q] of [[[x + G + 0.025, y0 + 0.2], [x + G + 0.025, y1 - 0.5]], [[x + G - 0.3, y1 + 0.025], [x - G + 0.1, y1 + 0.025]], [[x - G - 0.025, y1 - 0.2], [x - G - 0.025, y0 + 1.1]]]) d.sweep([p, q], worn([[-0.012, -0.205], [-0.01, -0.194], [0.01, -0.194], [0.012, -0.205]], 0.002), { mat: gold }) // what is left of the leaf on its rim
  }
}

function benches(c) {
  for (const s of SIDES) steps(s).forEach(([from, h], i) => {
    const low = i ? steps(s)[i - 1][1] : 0, next = steps(s)[i + 1]?.[0] ?? 13
    for (const [a0, a1] of beyond(s * from).flatMap(([p, q]) => (s === Math.sign(WAY.z) && WAY.x > p && WAY.x < q ? [[p, WAY.x - WAY.w - 0.5, 1], [WAY.x + WAY.w + 0.5, q, -1]].filter(([u, v]) => v - u > 0.6) : [[p, q]]))) {
      const A = a0 - 0.3, B = a1 + 0.3; if (Math.abs(B - WAY.x + WAY.w + 0.2) < 0.01) c.patch((u, v) => [B, low + (h - 0.014 - low) * v, s * (from + 0.014 + u * 0.9)], 4, 4, rock, { normal: () => [1, 0, 0] }) // cut off square beside the door
      const f = new Face(c, (a, b, d) => [a, b, s * (from - d)], { mat: rock, marks: 1 }), t = new Face(c, (a, b, d) => [a, h + d, s * (from + b)], { mat: rock, marks: 1 }), deep = Math.min(next + 0.02, s > 0 ? 12.8 : 10.4 /* behind it lies the Quarry */) - from
      quarried(f, A, low - 0.02, B, h - 0.2, { mat: rock, lift: 2, long: 2.2, deep: 0.05, border: true, seed: i * 5 + s + a0, rough: 0.1, step: 0.13 }); wedged(c, f.S, A, B, h, { mat: rock, seed: a0 + i, back: 0.2 })
      t.field(A, 0.2, B, deep, { step: 0.5, lift: (a, b) => -0.04 * Math.min(1, (b - 0.2) * 5, (deep - b) * 5) * (1 + Math.sin(a * 3.1) * Math.sin(b * 4.7 + a)) / 2 })
      // blocks that were being freed: a trench round each, wedges set along it
      if (i === 0 && s > 0 && a0 > 60 && a0 < 66) shaftLying(c, 64.3, h, from + 0.5); const room = Math.min(next, s > 0 ? 11.2 : 9.45) - from; for (let k = 0; k * 2.3 + 1.2 < a1 - a0; k++) { const x = a0 + 1.1 + k * 2.3 + 0.5 * hash(k + i * 3 + a0), w = 0.42 + 0.3 * hash(k * 3 + s), d = Math.min(0.36, room / 2 - 0.1), tall = 0.3 + 0.35 * hash(k * 7 + i + s); if (hash(k * 1.7 + i + a0) < 0.42 || d < 0.2 || x + w > a1 - 0.2 || FRONTS.some((F) => F.z === s && Math.abs(F.x - x) < 2.3)) continue; if (i === 0 && s > 0 && x > 63.2 && x < 70) continue; block(c, x, h - 0.012, s * (from + 0.06 + d + 0.12 * hash(k)), w, tall, d, 0.12 * (hash(k + 4) - 0.5), k % 5 === 3 ? basalt : rock, k + i * 3); chips(c, 14, (u, v) => [x + (u - 0.5) * 2.6 * w, h - 0.012, s * (from + 0.08 + v * 0.1)], rock, k * 5 + i, 0.05) }
    }
  })
}

/** A column that was being made when the work stopped: its foot turned and finished, its middle fluted halfway, its head still the round block. */
function shaftLying(c, x, y, z) {
  const L = [[0, 0.36], [0.02, 0.38], [0.14, 0.38], [0.16, 0.33], [0.24, 0.29], [0.34, 0.33], [0.46, 0.35], [0.56, 0.31], [0.62, 0.27], [0.66, 0.285], [0.72, 0.285], [0.76, 0.265], [1.3, 0.262], [1.9, 0.26], [2.3, 0.262], [2.34, 0.34], [2.7, 0.35], [3.1, 0.34], [3.5, 0.355], [3.9, 0.34], [4.1, 0.35], [4.12, 0.33]], n = 32, r = (j, t) => { const [u, q] = L[j]; return j > 10 && j < 15 ? q * (1 - 0.06 * Math.abs(Math.cos(t * 8)) * Math.min(1, (2.3 - u) / 0.6)) : j > 14 ? q * (1 + 0.05 * Math.sin(t * 5 + u * 3) + 0.03 * Math.sin(t * 11 - u * 7)) : q }
  c.patch((v, _, i, j) => { const t = v * 2 * Math.PI, q = r(j, t); return [x + L[j][0], y + 0.375 + q * Math.sin(t), z + q * Math.cos(t)] }, n, L.length - 1, sandstone, { flip: true })
  for (const [j, k] of [[0, -1], [L.length - 1, 1]]) c.patch((v, w) => { const t = v * 2 * Math.PI, q = r(j, t) * w; return [x + L[j][0], y + 0.375 + q * Math.sin(t), z + q * Math.cos(t)] }, n, 2, sandstone, { normal: () => [k, 0, 0] })
  for (const u of [0.95, 3.3]) block(c, x + u, y - 0.012, z, 0.12, 0.17, 0.34, 0.05, basalt, u) // the sleepers it lies on
}

function roof(c) {
  const CUTS = P.CUTS.map(([a, b, l, r, h]) => [Math.max(a, S.x0 - 0.6), Math.min(b, 90.3), Math.max(-r, -10.5), Math.min(-l, 12.8), h]), sky = P.WING_SKY.workshop.map(([x, l, a, b]) => [x - a, -l - b, x + a, -l + b])
  CUTS.forEach(([a, b, z0, z1, h], k) => quarried(new Face(c, (p, q, d) => [p, h - d, q], { mat: rock, marks: 1 }), a - 0.02, z0 - 0.02, b + 0.02, z1 + 0.02, { mat: rock, lift: 2.4, long: 3.6, deep: 0.17, border: true, seed: 40 + k * 9, step: 0.27, high: 99, rough: 0.12, holes: sky.filter((s) => s[0] >= a && s[2] <= b && s[1] >= z0 && s[3] <= z1) }))
  // where two beds meet the higher one shows the side of the lower
  for (const A of CUTS) for (const B of CUTS) if (A[4] < B[4] - 0.01) {
    const put = (S_, lo, hi, seed) => { if (hi - lo > 0.05) quarried(new Face(c, S_, { mat: rock, marks: 1 }), lo - 0.004, A[4] - 0.004, hi + 0.004, B[4] + 0.004, { mat: rock, lift: 1.4, long: 2.6, deep: 0.17, step: 0.2, border: true, seed }) }
    for (const [x, s] of [[A[1], 1], [A[0], -1]]) if (Math.abs(x - (s > 0 ? B[0] : B[1])) < 0.01) put((p, y, d) => [x + s * d, y, p], Math.max(A[2], B[2]), Math.min(A[3], B[3]), x)
    for (const [z, s] of [[A[3], 1], [A[2], -1]]) if (Math.abs(z - (s > 0 ? B[2] : B[3])) < 0.01) put((p, y, d) => [p, y, z + s * d], Math.max(A[0], B[0]), Math.min(A[1], B[1]), z + 7)
  }
  for (const [x0, z0, x1, z1] of sky) { const ring = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], h = top((x0 + x1) / 2, (z0 + z1) / 2); shaft(c, ring, () => h - 0.01, H, rock, { far: 0 }); kerb(c, ring, H) }
}

function way(c) { // in from the Ambulatory: cut square, its door dressed on the side of the quarry
  const w = S.door, h = S.doorH, r = P.RING.r1 - 0.05, x = (z) => Math.sqrt(r * r - z * z)
  c.patch((u, v) => { const z = w - 2 * w * v; return [x(z) + (S.x0 - x(z)) * u, 0, z] }, 4, 4, paving, { normal: () => [0, 1, 0] }); c.patch((u, v) => { const z = w - 2 * w * v; return [x(z) + (S.x0 + 0.02 - x(z)) * u, h, z] }, 4, 4, rock, { normal: () => [0, -1, 0] })
  for (const s of SIDES) { const f = new Face(c, (a, b, d) => [a, b, s * (w - d)], { mat: rock, marks: 0 }), a = x(w); f.wall(a, 0, S.x0, h, [[a + 0.7, 0.9, S.x0 - 0.7, 3.4]], { step: 0.8 }); f.field(a + 0.69, 0.89, S.x0 - 0.69, 3.41, { d: -0.05, step: 0.6, lift: (p, q) => 0.02 * Math.sin(p * 7) * Math.sin(q * 5) }); f.sweep(box(a + 0.7, 0.9, S.x0 - 0.7, 3.4).reverse(), worn([[0, -0.06], [0, 0.0], [0.02, 0.015], [0.06, 0.015], [0.08, -0.01]], 0.006), { closed: true }); f.sweep([[a, 0], [S.x0, 0]], worn([[0, 0.05], [0.3, 0.05], [0.36, -0.01]], 0.012)) }
  const f = new Face(c, (a, b, d) => [S.x0 + d, b, a], { mat: rock, marks: 0 }); f.sweep([[-w, 0], [-w, h], [w, h], [w, 0]].map(([a, b]) => [a, b]), worn([[0, -0.4], [0, 0.03], [0.03, 0.05], [0.2, 0.05], [0.22, 0.02], [0.26, 0.02], [0.28, -0.02]], 0.014))
}
