/**
 * The Workshop: a quarry inside the mountain. It was worked from the roof down in long even lifts, each a little further out than the one above; behind the
 * stands the uncut rock goes up in benches, wedge holes along their edges, blocks half freed on them; the roof hangs at the height of each bed. Behind every
 * station a piece of wall has been dressed and carved as far as that craft goes. Carved in its own axes, x out from the tower, z to the right of who walks in.
 */
import * as P from '../../../src/stone/world/plan.ts'
import { beyondDoors } from '../kit/beyond.mjs'
import { benches as seats } from '../kit/benches.mjs'
import { Chunk } from '../kit/chunk.mjs'
import { kerb, shaft } from '../kit/light.mjs'
import { lamp } from '../kit/pillars.mjs'
import { floor as laid } from '../kit/floors.mjs'
import { near } from '../kit/near.mjs'
import { patternWall } from '../kit/pattern.mjs'
import { threshold } from '../kit/ways.mjs'
import { dancer } from '../kit/dancer.mjs'
import { lifts } from '../kit/lifts.mjs'
import { begun, groove, mark, socket } from '../kit/traces.mjs'
import { block, chips, quarried, wedged } from '../kit/quarry.mjs'
import { basalt, gold, limestone, marble, paving, sandstone } from '../kit/stone.mjs'
import { box, Face, foiled, settle, worn } from '../kit/surface.mjs'
import { dust, kit, saw, stages } from '../kit/tools.mjs'
import { hash, smooth } from '../kit/vec.mjs'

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
  floor(c); walls(c); benches(c); work(c); roof(c); way(c)
  for (const l of P.lampsIn('workshop')) { const [x, o] = P.ofWing('workshop', l.p[0], l.p[2]); const w = l.wall && P.ofWing('workshop', ...l.wall); lamp(c, { ...l, p: [x, l.p[1], -o], wall: w && [w[0], -w[1]] }) }
  settle(c, Z.workshop.mapped(), at); Z.workshop.leave = beyondDoors('workshop'); seats(Z.workshop, 'workshop', basalt); closeBy(Z.workshop)
  P.BLOCKS.forEach(([x, z, w, d, h, a], k) => { block(Z.workshop, x, 0, z, w, h, d, a, [basalt, rock, marble, rock, basalt][k % 5], k + 1); chips(Z.workshop, 46, (u, v) => { const t = u * 6.283, r = Math.max(w, d) * (0.95 + 0.4 * v * v), f = Math.abs(Math.cos(t)) * w + Math.abs(Math.sin(t)) * d; void f; return [x + r * Math.cos(t), 0, z + r * Math.sin(t)] }, [basalt, rock, marble, rock, basalt][k % 5], k * 17, 0.06) })
}

/** Half the way down the middle, how wide the rows are in which the floor beside it was taken out, and how deep the trenches between two blocks still show. */
const PATH = 2.3, ROW = 1.6, TRENCH = 0.018
function floor(c) { // the bed the quarry stands on: worn slabs where people walk, and to both sides the bare rock with the net of trenches in which the last blocks were cut free
  const f = new Face(c, (a, b, d) => [a, d, b], { mat: rock, step: 1.3 }), X0 = S.x0 - 0.62, X1 = 90.3; laid(c, [[X0, -PATH], [X1, -PATH], [X1, PATH], [X0, PATH]], [], 0, rock, 1, true)
  f.field(X0, -10.4, X1, -8.7); f.field(62, 8.7, 88, 12.8, { step: 2 }); f.field(62, 8.65, 88, 8.75, { d: -0.006, step: 3 }); f.field(X0, -8.75, X1, -8.65, { d: -0.006, step: 3 }); for (const s of SIDES) { f.field(X0, s * PATH - 0.04, X1, s * PATH + 0.004, { d: -0.006, step: 3 }); for (let r = 1; r < 4; r++) { const z = s * (PATH + r * ROW); f.field(X0, z - 0.04, X1, z + 0.04, { d: -TRENCH - 0.004, step: 3 }) } }
  for (const s of SIDES) for (let r = 0; r < 4; r++) {
    const cross = []; for (let x = X0 + 0.7 + 1.4 * hash(r + s * 5), k = 0; x < X1 - 0.5; x += 1.5 + 1.3 * hash(k++ * 3.3 + r * 7 + s)) cross.push(x)
    const xs = [X0, ...cross.flatMap((x) => [x - 0.05, x - 0.03, x + 0.03, x + 0.05]), X1].flatMap((x, k, l) => { const q = l[k + 1], n = q === undefined ? 1 : Math.max(1, Math.round((q - x) / 0.4)); return Array.from({ length: n }, (_, i) => x + ((q - x) * i || 0) / n) }), sunk = (x) => cross.some((q) => Math.abs(x - q) < 0.031), zs = [0, 0.012, 0.03, 0.055, 0.5, 1.1, ROW - 0.055, ROW - 0.03, ROW - 0.012, ROW], flush = (j) => (r === 0 && j === 0) || (r === 3 && j > 6) // towards the slabs, and where the plain floor begins, the trench has a side
    const out = (i, j) => { const e = 0.026 * (hash(i * 1.7 + r * 13 + s) - 0.4), o = zs[j]; return PATH + r * ROW + o + (j === 3 ? e : j === 6 ? -e : 0) }, I = (i) => (s > 0 ? i : xs.length - 1 - i)
    c.patch((_, __, i, j) => { const x = xs[I(i)] + (j > 2 && j < 7 && i && i < xs.length - 1 ? 0.012 * (hash(i * 2.9 + j * 5 + r) - 0.5) : 0); return [x, flush(j) ? 0 : j < 3 || j > 6 || sunk(xs[I(i)]) ? -TRENCH : 0, s * out(I(i), j)] }, xs.length - 1, zs.length - 1, rock, { normal: () => [0, 1, 0], orn: (i, j) => { const z = (out(I(i), j) - PATH) / (4 * ROW); return [xs[I(i)] / (4 * ROW), Math.min(0.9995, Math.max(0.0005, s > 0 ? 1 - z : z)), 17, 1] } })
  }
  swept(c)
  chips(c, 520, (u, v, k) => { const s = k % 2 ? 1 : -1, x = 54 + u * 34; return [x, 0, s * (7.93 + 0.2 * v ** 2)] }, rock, 3, 0.1)
}

/** What the broom has left along the foot of the benches: a low drift of stone dust that thins out towards the room. */
function swept(c) {
  for (const s of SIDES) for (const [a, b] of beyond(s * steps(s)[0][0])) {
    const z0 = steps(s)[0][0], n = Math.max(2, Math.round((b - a) / 0.16)), wide = (x) => 0.2 + 0.12 * Math.sin(x * 1.3 + s) + 0.07 * Math.sin(x * 3.7) + 0.05 * hash(Math.round(x * 6)), open = (x) => s === Math.sign(WAY.z) && Math.abs(x - WAY.x) < WAY.w + 0.6, x = (i) => a + ((b - a) * i) / n, high = [0.05, 0.028, 0.01, -0.024]
    c.patch((_, __, i, j) => [x(i), high[j] * (j < 3 ? 0.75 + 0.5 * hash(i * 3 + j) : 1), s * (z0 + 0.06 - (wide(x(i)) + 0.06) * (j / 3))], n, 3, rock, { skip: (i) => open(x(i)) || open(x(i + 1)), normal: () => [0, 1, 0] })
    for (let k = 0; k < (b - a) * 45; k++) { const X = a + (b - a) * hash(k * 1.31 + s), Z = z0 - wide(X) * 0.7 - 0.9 * hash(k * 2.7 + s) ** 3, q = 0.003 + 0.009 * hash(k * 4.1) ** 2, t = hash(k * 5.9) * 6.28, y = 0.003 + 0.002 * hash(k * 0.7), on = (i) => [X + q * (0.6 + 0.6 * hash(k + i * 1.9)) * Math.sin(t + (i * Math.PI) / 2), y, s * Z + q * (0.6 + 0.6 * hash(k + i * 1.9)) * Math.cos(t + (i * Math.PI) / 2)]; if (!open(X)) c.quad(on(0), on(1), on(2), on(3), k % 3 ? rock : limestone) }
  }
}

function walls(c) {
  EDGES.forEach((e, k) => {
    const f = new Face(c, (a, b, d) => [e.p[0] + e.t[0] * a + e.n[0] * d, b, e.p[1] + e.t[1] * a + e.n[1] * d], { mat: rock, marks: 1 }), prev = EDGES[(k + EDGES.length - 1) % EDGES.length], next = EDGES[(k + 1) % EDGES.length] // where the rock juts into the room it ends on the line
    const jut = [juts(prev, e), juts(e, next)], ext = [jut[0] ? 0 : DEEP + 0.05, jut[1] ? 0 : DEEP + 0.05]
    // the roof over it changes on the way
    const place = (a) => { const q = Math.min(e.l - 0.02, Math.max(0.02, a)); return [e.p[0] + e.t[0] * q + e.n[0] * 0.05, e.p[1] + e.t[1] * q + e.n[1] * 0.05] }, cuts = [0]; for (let a = 0.05; a < e.l; a += 0.05) { const u = top(...place(a - 0.05)), v = top(...place(a)); if (u !== v) { let lo = a - 0.05, hi = a; for (let i = 0; i < 20; i++) { const m = (lo + hi) / 2; if (top(...place(m)) === u) lo = m; else hi = m } cuts.push(hi) } } cuts.push(e.l)
    const own = [], along = Math.abs(e.t[0]) > 0.9
    if (along) for (const F of FRONTS) { const a = (F.x - e.p[0]) / e.t[0]; if (Math.sign(e.p[1]) === F.z && a > 0 && a < e.l) { const z = e.p[1] + e.t[1] * a, y0 = Math.max(bench(z), 0) + 0.55, w = Math.min(1.75, a - 0.35, e.l - a - 0.35), h = Math.min(3.7, 7.6 - y0); if (w > 0.8) own.push([a - w, y0, a + w, y0 + h, F.id]) } }
    if (!along && e.p[0] < 54) { const m = e.l / 2; own.push([m - S.door, 0, m + S.door, S.doorH, 'door'], [m - 3.62, 0.5, m - 2.05, 3.7, 'smooth'], [m + 2.05, 0.5, m + 3.62, 3.7, 'smooth']) }
    if (!along && e.p[0] > 89 && e.l > 10) { const m = e.l / 2; own.push([m - 1.9, 0.9, m + 1.9, 5.2, 'last']) }
    if (along && Math.sign(e.p[1]) === Math.sign(WAY.z)) { const a = (WAY.x - e.p[0]) / e.t[0]; if (a > 0 && a < e.l) { own.push([a - WAY.w, 0, a + WAY.w, WAY.h, 'door']); new Face(c, f.S, { mat: rock, marks: 0 }).sweep([[a - WAY.w, 0], [a - WAY.w, WAY.h], [a + WAY.w, WAY.h], [a + WAY.w, 0]], worn([[0.004, -0.42], [0, 0.03], [0.03, 0.05], [0.15, 0.05], [0.17, 0.02], [0.18, -0.42]], 0.014)) } }
    for (let i = 1; i < cuts.length; i++) {
      const a0 = cuts[i - 1] - (i === 1 ? ext[0] : 0), a1 = cuts[i] + (i === cuts.length - 1 ? ext[1] : 0), h = top(...place((cuts[i - 1] + cuts[i]) / 2)), b0 = Math.max(0, Math.min(bench(e.p[1]), bench(e.q[1])) - 0.05); const end = !along && e.p[0] > 89 && e.l > 10, m = e.l / 2, T = h + 0.36, levels = LEVELS.filter(([y]) => y > b0 + 0.9 && y < h - 1.1), low = LEVELS.filter(([y]) => y <= b0 + 0.9).at(-1)?.[1] ?? 0
      // at the far end the work stopped halfway: a dancer still in the rock to one side, her head and arms finished and her feet not begun, a block with a trench round it to the other
      // what the men left: a row of beam sockets over the second lift, ropes' grooves under an edge, one niche given up, and their marks
      const clear = (p, q, u, v) => p > a0 + 0.7 && u < a1 - 0.7 && v < h - 0.35 && own.every((o) => u < o[0] - 0.25 || p > o[2] + 0.25 || v < o[1] - 0.2 || q > o[3] + 0.2), pits = []
      if (along && a1 - a0 > 3) {
        const given = k === GIVEN[0] && i === GIVEN[1] ? a0 + (a1 - a0) * GIVEN[2] : null; if (given !== null) pits.push(begun(given, 5.42, 1.15, 1.72, 0.2))
        for (let x = a0 + 1.1, n = 0; x < a1 - 0.8; x += 1.95 + 0.1 * hash(n * 3 + k), n++) if (hash(n * 7.7 + k * 3.1) > 0.14 && clear(x - 0.2, 5.45, x + 0.2, 5.9) && (given === null || Math.abs(x - given) > 1.1)) pits.push(socket(x, 5.5 + 0.03 * hash(n + k * 5), 0.23, 0.27, 0.24))
        for (const [n, q] of [0.31, 0.345, 0.72].entries()) { const x = a0 + (a1 - a0) * q; if (clear(x - 0.1, 3.4, x + 0.1, 4.9) && hash(k * 2.9 + n) > 0.25) pits.push(groove(x, 3.55 + 0.3 * hash(n + k), 4.86, 0.036, 0.034)) }
      }
      const face = lifts(f, a0, b0, a1, T, { pits, mat: rock, at: [b0, ...levels.map(([y]) => y), T], back: [low, ...levels.map(([, d]) => d)], most: end ? 0.86 : DEEP - 0.04, seed: k * 13 + i, still: [i > 1 || jut[0], i < cuts.length - 1 || jut[1]], holes: own.filter((o) => o[0] >= a0 - 0.01 && o[2] <= a1 + 0.01 || o[4] === 'door'),
        free: end ? [[m - 4.9, b0, m - 4.88, 4.3, 0.78], [m + 3.3, 0.62, m + 5.2, 2.0, 0.42]] : [], cracks: a1 - a0 > 9 && !end ? [[a0 + (a1 - a0) * (0.12 + 0.1 * (k % 3)), (k % 2 ? 1 : -1) * 0.22]].filter(([a]) => own.every((o) => a < o[0] - 1.6 || a > o[2] + 1.6)) : [], finish: end ? (q) => (q === 1 ? 'broken' : 'pick') : null })
      if (end) { dancer(f, { x: m - 4.89, b0, w: 0.84, h: 4.33 - b0, foot: 0.66, tall: 2.6, back: -0.88, base: -0.4, deep: 0.38, raw: 0.012, rubbed: [0.03, 0.5, 0.075], picked: true, draft: 6, step: 0.009, error: 0 /* not thinned: the long splinters of a thinner net catch the light like a comb along her side */, seed: 31, mat: rock, open: false, done: (t) => (t > 0.7 ? 3 - 2.1 * smooth(0.76, 0.83, t) - 0.9 * smooth(0.96, 1.06, t) : 3 * smooth(-0.04, 0.42, t)) /* her head and arm are still in the rock */ }); wedges(f, m + 3.4, m + 5.1, 0.6); chips(c, 90, (u, v, q) => { const a = q % 3 ? m + 3 + 2.6 * u : m - 5.8 + 1.8 * u, g = f.S(a, 0, 0.04 + 0.5 * v * v); return [g[0], 0, g[2]] }, rock, 77, 0.075) }
      if (a1 - a0 > 2) for (let n = 0, x = a0 + 0.9; x < a1 - 0.6; x += 1.7 + 1.9 * hash(n * 1.9 + k), n++) { const y = 3.35 + 0.95 * hash(n * 4.7 + k * 2.3); if (clear(x - 0.2, y - 0.25, x + 0.2, y + 0.25) && pits.every(({ on }) => x + 0.22 < on[0] || x - 0.22 > on[2] || y + 0.2 < on[1] || y - 0.2 > on[3])) mark(f, face, x, y, 0.2 + 0.06 * hash(n * 2.2 + k), k * 3 + n) }
    }
    for (const o of own) if (o[4] !== 'door') front(c, f, o)
    if (along) chips(c, 40, (u, v) => { const a = u * e.l, y = bench(e.p[1] + e.t[1] * a), p = f.S(a, y, 0.05 + 0.5 * v * v); return y > 0 && bench(p[2]) === y ? p : null }, rock, k * 7, 0.13)
  })
}
/** Where one lift ends and the next begins, the same all round the room, and how far each lies behind the lowest. */
const LEVELS = [[2.7, 0.15], [5.1, 0.27], [7.4, 0.36], [9.7, 0.44]]
/** The wall whose niche was given up: which side of the outline, which part of it, how far along. */
const GIVEN = [16, 2, 0.5]
/** Whether the rock juts out between two sides of the outline. */
const juts = (a, b) => a.t[0] * b.t[1] - a.t[1] * b.t[0] > 0.05

/** A dressed piece of wall, carved as far as the craft before it goes. */
function front(c, f, [a0, b0, a1, b1, id]) {
  const x = (a0 + a1) / 2, w = a1 - a0, h = b1 - b0, d = new Face(c, f.S, { mat: rock, marks: 0 })
  if (id === 'smooth') return d.field(a0, b0, a1, b1, { step: 0.8 })
  const rough = id === 'quarry' || id === 'last', edge = 0.3, IN = [a0 + edge, b0 + 0.02, a1 - edge, b1 - edge], line = id === 'last' ? worn([[-edge - 0.035, -0.45], [-edge - 0.035, 0.02], [-edge - 0.02, 0.035], [-0.02, 0.035], [0.0, 0.02], [0.04, -0.08]], 0.006) /* proud of the wall, so that it covers the joint also where the wall steps back over it */ : rough ? worn([[-edge - 0.052, -0.58] /* deeper than any block behind it may lie, or daylight stands in the corner */, [-edge - 0.05, -0.045], [-edge, -0.045], [-edge + 0.004, -0.03], [-edge + 0.03, 0], [0.0, 0], [0.04, -0.08]], 0.004) : worn([[-edge - 0.05, -0.045], [-edge, -0.045], [-edge + 0.002, -0.02], [-edge + 0.01, 0.09], [-edge + 0.05, 0.12], [-edge + 0.06, 0.05], [-0.08, 0.05], [-0.06, 0.13], [-0.01, 0.13], [0.01, 0.09], [0.02, -0.02], [0.05, -0.08]], 0.01)
  d.sweep([[a0, b0], [a0, b1], [a1, b1], [a1, b0]], line, rough ? {} : { cut: { band: 'creeper', from: -edge + 0.06, to: -0.08 }, step: 0.7 }); d.sweep([[a0 - 0.1, b0], [a1 + 0.1, b0]], worn([[-0.24, -0.02], [-0.2, 0.05], [-0.1, 0.2], [-0.03, 0.22], [0, 0.2], [0.02, -0.42]], 0.012))
  const arch = foiled({ x, w: w - 2 * edge - 0.05, y0: b0, spring: b1 - edge - (w - 2 * edge) * 0.42, rise: (w - 2 * edge) * 0.4, foils: 7, deep: rough ? 0.03 : 0.08, fine: 4 }), back = (D, o = {}) => d.field(IN[0] - 0.02, b0 - 0.02, IN[2] + 0.02, IN[3] + 0.02, { d: D, ...o }), web = () => { d.spandrel(arch, IN[0], IN[2], IN[3], { d: -0.1 }); d.sweep(arch, worn([[0, -0.42], [0, -0.1], [0.02, -0.07], [0.05, -0.07], [0.07, -0.11]], 0.008)); d.sweep([[IN[2], IN[3]], [IN[0], IN[3]]], worn([[-0.014, 0], [-0.014, -0.12]], 0.01)) }
  if (id === 'quarry') { // only marked out: the field stands in rough blocks, the arch a shallow cut
    quarried(new Face(c, (a, b, D) => f.S(a, b, D - 0.2), { mat: rock, marks: 1 }), IN[0] - 0.02, b0, IN[2] + 0.02, IN[3] + 0.02, { mat: rock, lift: 0.7, long: 0.9, deep: 0.16, seed: 91, step: 0.09 }); for (const y of [b0 + 1.1, b0 + 2.2]) wedged(c, (a, b, D) => f.S(a, b, D - 0.1), IN[0] + 0.02, IN[2] - 0.02, y, { mat: rock, seed: y, back: 0.24 })
  } else if (id === 'last') { patternWall(d, IN[0], b0, IN[2], IN[3], -0.035); back(-0.16, { step: 0.8 }) } // plain stone behind the pattern: a look that slips in at the edge of a stroke would else end in the sky
  else if (id === 'figure') { // one dancer four times, side by side: her outline on the block, the point's planes, the claw chisel, the last polish
    web(); back(-0.4); const g = (w - 2 * edge) / 4, H = 2.06, D = new Face(c, f.S, { mat: rock }); for (const [k, L] of [0, 1, 2, 3].entries()) dancer(D, { x: IN[2] - g * (k + 0.5), b0, w: Math.min(0.64, g - 0.06), h: H, foot: 0.1, tall: 1.88, back: -0.42, base: -0.36, deep: 0.36, done: (t) => (L === 2 ? 1 + 1.7 * smooth(0.36, 0.62, t) : L), drawn: !k, step: [0.02, 0.016, 0.012, 0.009][k], seed: k * 7 + 2, mat: rock })
  } else if (id === 'jali') { web(); back(-0.42); const e = b0 + (IN[3] - b0) * 0.46; d.lattice(IN[0], b0, IN[2], IN[3], { d: -0.2, thick: 0.1, pitch: 0.36, bar: 0.055, bevel: 0.012, inside: (a, b) => b > e - 0.2 || a < x - 0.05 })
    // what the chisel has not reached stands two centimetres proud of the finished screen, with the stars already sunk behind its edge
    d.field(x - 0.25, b0, IN[2] + 0.02, e, { d: -0.18, step: 0.3 }); d.sweep([[x - 0.25, b0], [x - 0.25, e], [IN[2] + 0.02, e]], worn([[-0.004, -0.3], [-0.002, -0.2], [0.012, -0.18]], 0.004)) }
  else if (id === 'lathe') { web(); back(-0.42); for (let k = -1; k <= 1; k++) { const X = x + k * (w - 2 * edge) * 0.31, T = IN[3] - b0 - 0.35, raw = k === 1; const prof = raw ? [[0.17, 0], [0.17, T]] : [[0.17, 0], [0.17, 0.16], [0.12, 0.2], [0.09, 0.26], [0.14, 0.4], [0.17, 0.56], [0.15, 0.72], [0.09, 0.86], [0.11, 0.92], [0.08, 0.98], [0.075, T * 0.62], [0.1, T * 0.65], [0.08, T * 0.69], [0.13, T * 0.78], [0.15, T * 0.84], [0.1, T * 0.9], [0.17, T * 0.94], [0.17, T]], n = 16; c.patch((u, v, i, j) => { const t = u * 6.2832, [r, y] = prof[j], q = raw ? r * (1 + 0.05 * Math.sin(t * 6) + 0.03 * Math.sin(t * 5 + y * 9)) : r; return f.S(X + q * Math.sin(t), b0 + y, -0.22 + q * Math.cos(t)) }, n, prof.length - 1, k === 0 ? marble : sandstone, { normal: raw ? null : (i, j) => { const t = (i / n) * 6.2832, a = prof[Math.max(0, j - 1)], b = prof[Math.min(prof.length - 1, j + 1)], l = Math.hypot(b[1] - a[1], b[0] - a[0]) || 1; return f.faces([X, b0 + prof[j][1], -0.22], [(Math.sin(t) * (b[1] - a[1])) / l, -(b[0] - a[0]) / l, (Math.cos(t) * (b[1] - a[1])) / l]) }, flip: true }) } }
  else { // inlay: a white slab let into the dark wall; gold: the same flowers with what is left of their leaf
    const m = new Face(c, f.S, { mat: marble }), G = Math.min((w - 2 * edge) / 2 - 0.12, (IN[3] - b0 - 0.3) * 0.215); web(); back(-0.3); const y0 = b0 + 0.1, y1 = y0 + G / 0.215; m.field(x - G, y0, x + G, y1, { d: -0.24, step: 0.06, mat: id === 'inlay' ? marble : rock, cut: { sheet: 22, deep: 1 } }); d.sweep(box(x - G, y0, x + G, y1).reverse(), worn([[-0.02, -0.235], [0, -0.2], [0.05, -0.2], [0.07, -0.31]], 0.008), { closed: true }); if (id === 'gold') for (const [p, q] of [[[x + G + 0.025, y0 + 0.2], [x + G + 0.025, y1 - 0.5]], [[x + G - 0.3, y1 + 0.025], [x - G + 0.1, y1 + 0.025]], [[x - G - 0.025, y1 - 0.2], [x - G - 0.025, y0 + 1.1]]]) d.sweep([p, q], worn([[-0.012, -0.205], [-0.01, -0.194], [0.01, -0.194], [0.012, -0.205]], 0.002), { mat: gold }) // what is left of the leaf on its rim
  }
}

/** Where somebody was at work on the lowest bench: from, to, which side. */
const BUSY = [[63.4, 67.5, -1], [73.9, 78.6, -1], [80.6, 84, 1]]
/** What they left lying: bowls from the block to the last petal, tools, a saw standing in its cut, dust and chips under everything. */
function work(c) {
  const y = P.STEPS.left[0][1] - 0.012, Y = P.STEPS.right[0][1] - 0.012, onLeft = (_, z) => z < -P.STEPS.left[0][0] - 0.03, onRight = (_, z) => z > P.STEPS.right[0][0] + 0.03; stages(c, 63.85, y, -8.62, 0.78); for (let k = 0; k < 5; k++) dust(c, 63.85 + k * 0.78, y, -8.36, 0.42 - k * 0.05, marble, k, 0.03, onLeft)
  kit(c, 74.6, y, -8.5, 0.2, 1); block(c, 76, y, -8.62, 0.5, 0.42, 0.3, 0.06, limestone, 3); kit(c, 77.5, y, -8.45, -0.35, 5); dust(c, 76, y, -8.27, 0.5, limestone, 4, 0.035, onLeft); chips(c, 40, (u, v) => [75.3 + u * 1.5, y, -8.3 - 0.12 * v], limestone, 21, 0.05)
  block(c, 81.9, Y, 8.66, 0.62, 0.5, 0.32, -0.05, marble, 8); saw(c, 81.9, Y + 0.46, 8.66, 0.8, -0.05); for (const q of [-0.72, 0.72]) dust(c, 81.9 + q, Y, 8.6, 0.6, marble, 7 + q, 0.07, onRight); kit(c, 83.3, Y, 8.5, 0.5, 9)
  // the floor along the foot of the benches is never clean
  for (const [x, z, r, m] of [[65.4, -7.95, 0.8, marble], [76, -7.95, 0.9, limestone], [81.9, 7.95, 0.8, marble], [70.5, 7.95, 0.6, rock], [59.8, -7.95, 0.5, rock]]) { dust(c, x, 0, z, r * 0.8, m, x, 0.045); chips(c, 34, (u, v) => [x + (u - 0.5) * 3 * r, 0, Math.sign(z) * (7.72 + 0.36 * v)], m, x * 3, 0.055) }
}

/** Iron wedges driven in along the foot of a block, one beside the other: under them it will come off its bed. */
function wedges(f, a0, a1, b) {
  for (let a = a0, k = 0; a < a1; a += 0.2 + 0.03 * hash(k), k++) { const w = 0.022, h = 0.016, out = 0.03 + 0.05 * hash(k * 3 + 1), P8 = (x, y, d) => f.S(a + x * w, b + y * h, d), F = [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]; for (const [p, q] of F) f.c.patch((u, v) => P8(p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, -0.12 + (out + 0.12) * v), 1, 1, basalt, { normal: () => f.faces([a, b, 0], [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0]) }); f.c.patch((u, v) => P8(u * 2 - 1, v * 2 - 1, out), 1, 1, basalt, { normal: () => f.faces([a, b, 0], [0, 0, 1]) }) }
}

function benches(c) {
  for (const s of SIDES) steps(s).forEach(([from, h], i) => {
    const low = i ? steps(s)[i - 1][1] : 0, next = steps(s)[i + 1]?.[0] ?? 13
    for (const [a0, a1] of beyond(s * from).flatMap(([p, q]) => (s === Math.sign(WAY.z) && WAY.x > p && WAY.x < q ? [[p, WAY.x - WAY.w - 0.5, 1], [WAY.x + WAY.w + 0.5, q, -1]].filter(([u, v]) => v - u > 0.6) : [[p, q]]))) {
      const A = a0 - 0.3, B = a1 + 0.3; if (Math.abs(B - WAY.x + WAY.w + 0.2) < 0.01) c.patch((u, v) => [B, low + (h - 0.014 - low) * v, s * (from + 0.014 + u * 0.9)], 4, 4, rock, { normal: () => [1, 0, 0] }) // cut off square beside the door
      const f = new Face(c, (a, b, d) => [a, b, s * (from - d)], { mat: rock, marks: 1 }), t = new Face(c, (a, b, d) => [a, h + d, s * (from + b)], { mat: rock, marks: 1 }), deep = Math.min(next + 0.02, s > 0 ? 12.8 : 10.4 /* behind it lies the Quarry */) - from
      lifts(f, A, low - 0.02, B, h - 0.2, { mat: rock, at: [low - 0.02, h - 0.2], long: 4.5, border: true, seed: i * 5 + s + a0, rough: 0.08, pockets: false }); wedged(c, f.S, A, B, h, { mat: rock, seed: a0 + i, back: 0.2, loose: true })
      { // its upper face goes under the walls and no further: where the outline steps back it would come out in the Quarry next door
        const near = 0.42, edges = EDGES.filter((e) => Math.abs(e.t[0]) > 0.9 && Math.sign(e.p[1]) === s), far = (x) => Math.max(0, ...edges.filter((e) => x > Math.min(e.p[0], e.q[0]) - near && x < Math.max(e.p[0], e.q[0]) + near).map((e) => Math.abs(e.p[1]) + near)) - from
        const between = (lo, hi, l) => { const on = [lo, hi, ...l.filter((v) => v > lo + 0.02 && v < hi - 0.02)].sort((p, q) => p - q), out = [lo]; for (let k = 1; k < on.length; k++) { const n = Math.max(1, Math.round((on[k] - on[k - 1]) / 0.5)); for (let q = 1; q <= n; q++) out.push(on[k - 1] + ((on[k] - on[k - 1]) * q) / n) } return out }
        const us = between(A, B, edges.flatMap((e) => [e.p[0], e.q[0]].flatMap((x) => [x - near, x + near]))), vs = between(0.2, deep, edges.map((e) => Math.abs(e.p[1]) + near - from)), lift = (a, b) => (-0.04 * Math.min(1, (b - 0.2) * 5, (deep - b) * 5) * (1 + Math.sin(a * 3.1) * Math.sin(b * 4.7 + a))) / 2, e = 1e-3
        c.patch((_, __, i, j) => t.S(us[i], vs[j], lift(us[i], vs[j])), us.length - 1, vs.length - 1, rock, { skip: (i, j) => (vs[j] + vs[j + 1]) / 2 > far((us[i] + us[i + 1]) / 2), normal: (i, j) => t.faces([us[i], vs[j], lift(us[i], vs[j])], [-(lift(us[i] + e, vs[j]) - lift(us[i] - e, vs[j])) / (2 * e), -(lift(us[i], vs[j] + e) - lift(us[i], vs[j] - e)) / (2 * e), 1]), orn: t.bare })
      }
      // blocks that were being freed: a trench round each, wedges set along it
      if (i === 0 && s > 0 && a0 > 60 && a0 < 66) shaftLying(c, 64.3, h, from + 0.5); const room = Math.min(next, s > 0 ? 11.2 : 9.45) - from; for (let k = 0; k * 2.3 + 1.2 < a1 - a0; k++) { const x = a0 + 1.1 + k * 2.3 + 0.5 * hash(k + i * 3 + a0), w = 0.42 + 0.3 * hash(k * 3 + s), d = Math.min(0.36, room / 2 - 0.1), tall = 0.3 + 0.35 * hash(k * 7 + i + s); if (hash(k * 1.7 + i + a0) < 0.42 || d < 0.2 || x + w > a1 - 0.2 || FRONTS.some((F) => F.z === s && Math.abs(F.x - x) < 2.3)) continue; if (i === 0 && s > 0 && x > 63.2 && x < 70) continue; if (i === 0 && BUSY.some(([u, v, q]) => q === s && x > u - w && x < v + w)) continue; block(c, x, h - 0.012, s * (from + 0.06 + d + 0.12 * hash(k)), w, tall, d, 0.12 * (hash(k + 4) - 0.5), k % 5 === 3 ? basalt : rock, k + i * 3); chips(c, 14, (u, v) => [x + (u - 0.5) * 2.6 * w, h - 0.012, s * (from + 0.08 + v * 0.1)], rock, k * 5 + i, 0.05) }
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
  const CUTS = P.CUTS.map(([a, b, l, r, h]) => [Math.max(a, S.x0 - 0.6), Math.min(b, 90.3), Math.max(-r, -10.5), Math.min(-l, 12.8), h]), sky = P.WING_SKY.workshop.map((s) => { const [x, l, a, b] = s; const { wide, foot } = P.skyTop(s); return [x - a, -l - b, x + a, -l + b, wide, foot] })
  // every bed was taken out in long lanes, one beside the other, as wide as a man reaches: over one's head they lie a hand higher or lower
  const LANES = [-10.6, -8.1, -5.7, -3.1, -0.7, 1.9, 4.3, 6.9, 9.3, 11.6], HIGHER = [0.03, 0.11, 0.0, 0.08, 0.13, 0.02, 0.1, 0.0, 0.07, 0.12]
  CUTS.forEach(([a, b, z0, z1, h], k) => { const B0 = z0 - 0.02, B1 = z1 + 0.02, on = LANES.filter((z) => z > B0 + 0.5 && z < B1 - 0.5); lifts(new Face(c, (p, q, d) => [p, h - d, q], { mat: rock }), a - 0.02, B0, b + 0.02, B1, { mat: rock, at: [B0, ...on, B1], back: [B0, ...on].map((z) => HIGHER[LANES.findLastIndex((l) => l <= z + 0.01) + 1] ?? 0.05), pockets: false, border: true, most: 0.17, rough: 0.06, long: 5, seed: 40 + k * 9, step: 0.55, coarse: 0.55, finish: (r, q) => (hash(k * 3.1 + r + q * 7) < 0.55 ? 'pick' : 'broken'), holes: sky.filter((s) => s[0] >= a && s[2] <= b && s[1] >= z0 && s[3] <= z1) }) })
  // where two beds meet the higher one shows the side of the lower
  for (const A of CUTS) for (const B of CUTS) if (A[4] < B[4] - 0.01) {
    const put = (S_, lo, hi, seed) => { if (hi - lo > 0.05) lifts(new Face(c, S_, { mat: rock }), lo - 0.004, A[4] - 0.004, hi + 0.004, B[4] + 0.004, { mat: rock, at: [A[4] - 0.004, B[4] + 0.004], long: 5, most: 0.17, step: 0.4, coarse: 0.4, border: true, seed }) }
    for (const [x, s] of [[A[1], 1], [A[0], -1]]) if (Math.abs(x - (s > 0 ? B[0] : B[1])) < 0.01) put((p, y, d) => [x + s * d, y, p], Math.max(A[2], B[2]), Math.min(A[3], B[3]), x)
    for (const [z, s] of [[A[3], 1], [A[2], -1]]) if (Math.abs(z - (s > 0 ? B[2] : B[3])) < 0.01) put((p, y, d) => [p, y, z + s * d], Math.max(A[0], B[0]), Math.min(A[1], B[1]), z + 7)
  }
  for (const [x0, z0, x1, z1, f, foot] of sky) { const ring = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], up = [[x0 - f, z0 - f], [x1 + f, z0 - f], [x1 + f, z1 + f], [x0 - f, z1 + f]], h = top((x0 + x1) / 2, (z0 + z1) / 2); shaft(c, ring, () => h - 0.01, H, rock, { up, foot: foot > h ? foot : null }); kerb(c, up, H) }
}

/** What one passes at arm's length: both sides of the way in, and the dressed pieces of wall beside the door within. */
function closeBy(c) {
  const w = S.door, r = P.RING.r1 - 0.05, a = Math.sqrt(r * r - w * w), e = EDGES.find((q) => Math.abs(q.t[0]) < 0.9 && q.p[0] < 54), m = e.l / 2, on = (t) => at(e.p[0] + e.t[0] * t, e.p[1] + e.t[1] * t)
  for (const s of SIDES) { near(c, at(a + 0.1, s * w), at(S.x0 - 0.46, s * w), at(S.x0 - 2, 0), 0.5, S.doorH - 0.22, 5 + s, rock); near(c, on(m + s * 2.1), on(m + s * 3.58), at(S.x0 + 3, 0), 0.62, 3.6, 14 + s * 3, rock) }
}

function way(c) { // in from the Ambulatory: cut square, its door dressed on the side of the quarry
  const w = S.door, h = S.doorH, r = P.RING.r1 - 0.05, x = (z) => Math.sqrt(r * r - z * z), from = Math.sqrt(P.RING.r1 ** 2 - w * w), E = S.x0 - 0.399 // there the frame of the door begins
  threshold(c, [from, -w], [from, w], [from - 1, 0], { out: 0.24, mat: basalt }); threshold(c, [S.x0 - 0.05, -w], [S.x0 - 0.05, w], [S.x0 + 1, 0], { mat: basalt }) // sills over the joints of the floors
  c.patch((u, v) => { const z = w - 2 * w * v; return [from + (S.x0 - 0.62 - from) * u, 0, z] }, 4, 4, paving, { normal: () => [0, 1, 0] }); c.patch((u, v) => { const z = w - 2 * w * v; return [x(z) + (E - x(z)) * u, h, z] }, 4, 4, rock, { normal: () => [0, -1, 0] })
  for (const s of SIDES) { const f = new Face(c, (a, b, d) => [a, b, s * (w - d)], { mat: rock, marks: 0 }), a = x(w); f.wall(a, 0, E, h, [], { step: 0.8 }); f.sweep([[a, 0], [E, 0]], worn([[0, 0.05], [0.3, 0.05], [0.36, -0.01]], 0.012)) }
  const f = new Face(c, (a, b, d) => [S.x0 + d, b, a], { mat: rock, marks: 0 }); f.sweep([[-w, 0], [-w, h], [w, h], [w, 0]].map(([a, b]) => [a, b]), worn([[0, -0.4], [0, 0.03], [0.03, 0.05], [0.2, 0.05], [0.22, 0.02], [0.26, 0.02], [0.28, -0.02], [0.34, -0.05]], 0.014)) // its last strip lies behind the wall, or light shows between the two
}
