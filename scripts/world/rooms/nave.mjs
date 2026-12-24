/**
 * The Nave: a hall for a stupa, cut from the living rock as at Karla. A vault on ribs that copy timber, a double row of pillars with pots at their feet and
 * bells under their caps, aisles whose walls are left from the flat chisel, no two bays alike, and over the door the horseshoe window the evening comes through.
 */
import * as P from '../../../src/stone/world/plan.ts'
import { beyondDoors } from '../kit/beyond.mjs'
import { floor as laid } from '../kit/floors.mjs'
import { near } from '../kit/near.mjs'
import { threshold } from '../kit/ways.mjs'
import { benches as seats } from '../kit/benches.mjs'
import { Chunk } from '../kit/chunk.mjs'
import { lamp } from '../kit/pillars.mjs'
import { lay, standing } from '../kit/post.mjs'
import { gold, paving, sandstone } from '../kit/stone.mjs'
import { aloneAt, crowned, headFace, stand } from '../kit/round.mjs'
import { box, Face, foiled, round, settle, worn } from '../kit/surface.mjs'
import { tale } from '../kit/tales.mjs'
import { hash } from '../kit/vec.mjs'

const N = P.NAVE, X0 = N.x0, X1 = N.x1, R = N.col, AISLE = 7.2, IN = N.col - 0.35, SIDES = [-1, 1], PITCH = 3.7, FIRST = 55.5, at = (x, z) => [x, z + N.zc], BAYS = Array.from({ length: 13 }, (_, k) => FIRST + (k + 0.5) * PITCH), COLS = Array.from({ length: 13 }, (_, k) => FIRST + k * PITCH), WAY = P.LAYOUT.doors.filter((d) => d.a === 'nave' && d.b === 'quarry').map((d) => ({ x: d.p[0], w: d.w / 2, h: d.h }))[0]

/* ------------------------------------------------------------------ what stands many times */
const BELL = [[4.72, 0.33, 0], [4.76, 0.36, 0], [4.8, 0.37, 0], [4.84, 0.35, 0], [4.88, 0.335, 0], [4.94, 0.4, 0, 0.05], [5.04, 0.49, 0, 0.08], [5.18, 0.55, 0, 0.09], [5.34, 0.575, 0, 0.09], [5.46, 0.56, 0, 0.07], [5.54, 0.5, 0, 0.04], [5.58, 0.44, 0]]
const CAP = [[5.6, 0.46, 4], [5.63, 0.5, 4], [5.83, 0.5, 4], [5.85, 0.46, 4], [5.86, 0.58, 4], [5.91, 0.58, 4], [5.92, 0.68, 4], [5.97, 0.68, 4], [5.98, 0.78, 4], [6.03, 0.78, 4], [6.04, 0.88, 4], [6.1, 0.88, 4], [6.105, 0.78, 4], [7.095, 0.78, 4], [7.1, 0.85, 4], [7.24, 0.85, 4]]
/** On the heads couples and riders in the round, as at Karla: sixteen faces from the scans, four to a head. The fourth head is one workshop's of Gandhara, and stands five times among the others; none stands beside or across from its like. */
const HEADS = [[0, 1, 2, 3], [5, 4, 7, 6], [11, 8, 9, 10], [12, 13, 14, 15]], ORDER = ['abcadbcabdc', 'cdabcabdacb'], onHead = (q) => { const w = headFace(q); return [w.u0 - 0.01, w.v0, w.u0 + 0.51, w.v0 + 0.315] }
const pillar = (faces) => crowned(standing({
  line: [[0, 0.6, 4], [0.13, 0.6, 4], [0.14, 0.54, 4], [0.25, 0.54, 4], [0.26, 0.48, 4], [0.36, 0.48, 4], [0.37, 0.43, 4], [0.45, 0.43, 4], [0.46, 0.36, 0], [0.5, 0.4, 0], [0.58, 0.48, 0], [0.7, 0.535, 0], [0.84, 0.55, 0], [0.98, 0.52, 0], [1.1, 0.45, 0], [1.17, 0.4, 0], [1.2, 0.385, 0], [1.23, 0.41, 0], [1.28, 0.43, 0], [1.32, 0.41, 0], [1.35, 0.36, 8], [2.9, 0.345, 8], [2.92, 0.36, 8], [3.36, 0.357, 8], [3.38, 0.342, 8], [4.7, 0.325, 8], ...BELL, ...CAP],
  carved: [[0.58, 0.98, 7, [0, 0.005, 5 / 30, 0.205], 0, 0.6], [2.92, 3.36, 20, [0, 0.485, 0.24, 0.715], 0.27, 0.35], [5.63, 5.83, 24, [0, 0.01, 0.42, 0.32], 0.21, 0.5], [6.105, 7.095, faces.map((q) => headFace(q).k), faces.map(onHead), 0, 0]], flutes: 24, round: 0.014,
}), { from: 6.1, to: 7.1, box: 0.78, core: 0.57, below: 0.88, above: 0.85, faces })
/** Round the stupa the pillars are eight-sided from floor to beam, as they are at Karla. */
const plainer = standing({ line: [[0, 0.42, 8], [0.1, 0.42, 8], [0.11, 0.4, 8], [3.0, 0.375, 8], [3.02, 0.39, 8], [3.4, 0.388, 8], [3.42, 0.37, 8], [6.2, 0.355, 8], [6.22, 0.38, 8], [6.5, 0.39, 8], [6.52, 0.42, 4], [6.8, 0.44, 4], [6.82, 0.52, 4], [7.24, 0.52, 4]], carved: [[3.02, 3.4, 20, [0, 0.005, 0.2, 0.255], 0.27, 0.35], [6.82, 7.24, 24, [0, 0.52, 0.5, 0.99], 0.3, 0.5]], round: 0.016 })
const put = (xs) => xs.flatMap((x) => SIDES.map((s) => [x, s * N.col])).map(([x, z], k) => [...at(x, z), ((k * 7 + (k >> 2)) % 4) * (Math.PI / 2)])
const ROW = put(COLS.slice(0, 11))
export const REPEATS = [...HEADS.map((faces, q) => ({ name: `pillar${'abcd'[q]}`, ...pillar(faces), standing: ROW.filter((_, k) => ORDER[k & 1][k >> 1] === 'abcd'[q]) })), { name: 'eight', ...plainer, standing: put(COLS.slice(11)) }]
const STAND = await lay(new Chunk('nave+'), REPEATS, sandstone)

/** Two stories cut from reliefs of Gandhara (kit/scans.mjs): the prince rides out of his palace; the prince is born. */
const STORY = [[0.004, 0.588, 1.72], [0.606, 0.996, 1.17]].map(([v0, v1, h]) => ({ cut: { sheet: 31, u0: 0.006, u1: 0.994, v0, v1 }, h })) // the riding out by night; the birth under the tree: how high each stands when two metres wide

/* ------------------------------------------------------------------ mouldings */
const FOOT = worn([[0, 0.16], [0.22, 0.16], [0.24, 0.12], [0.4, 0.12], [0.44, 0.07], [0.5, 0.07], [0.54, -0.02]], 0.018)
const RAIL = worn([[0, -0.02], [0, 0.07], [0.05, 0.07], [0.06, 0.03], [0.36, 0.03], [0.37, 0.08], [0.43, 0.08], [0.44, -0.02]], 0.012), RAILED = { from: 0.065, to: 0.355 }
/** The line of a horseshoe arch, drawn in at its foot, with a small point: middle, half-width, the height of its widest place. */
const shoe = (x, y, r, n = 22, low = 0.62) => Array.from({ length: n + 1 }, (_, k) => { const t = Math.PI + low - ((Math.PI + 2 * low) * k) / n, up = Math.max(0, 1 - Math.abs(t - Math.PI / 2) * 3.2); return [x + r * Math.cos(t), y + r * Math.sin(t) * (1 + 0.14 * up * up)] })

export function carve(Z) {
  const c = new Chunk('nave').mapped()
  way(c); floor(c); aisles(c); gallery(c); vault(c); front(c); apse(c); stupa(c)
  for (const l of P.lampsIn('nave')) if (l.ledge) oil(c, l); else lamp(c, { ...l, p: [l.p[0], l.p[1], l.p[2] - N.zc], wall: l.wall && [l.wall[0], l.wall[1] - N.zc] })
  settle(c, Z.nave.mapped(), at); seats(Z.nave, 'nave'); Z['nave+'] = STAND; Z.nave.leave = beyondDoors('nave'); closeBy(Z.nave); (Z.repeats ??= {}).nave = REPEATS
}

/** In from the Ambulatory: cut square through the rock, creepers and lotuses on either hand. */
function way(c) {
  const w = 2, h = 5, r = P.RING.r1 - 0.05, x = (z) => Math.sqrt(r * r - (z + N.zc - P.C1[1]) ** 2) + P.C1[0], z = (v) => w - 2 * w * v
  threshold(c, [x(-w), -w], [x(w), w], [x(0) - 1, 0], { out: 0.2 }); threshold(c, [X0 - 0.02, -w], [X0 - 0.02, w], [X0 + 1, 0]) // sills over the joints of the floors
  c.patch((u, v) => [x(z(v)) + (X0 - x(z(v))) * u, 0, z(v)], 5, 4, paving, { normal: () => [0, 1, 0] }); c.patch((u, v) => [x(z(v)) + (X0 - 0.599 - x(z(v))) * u, h, z(v)], 5, 4, sandstone, { normal: () => [0, -1, 0], orn: () => [0, 0, 1001, 1] })
  for (const s of SIDES) {
    const f = new Face(c, (a, b, d) => [a, b, s * (w - d)], { marks: 0 }), a = x(s * w), E = X0 - 0.599 /* there the frame of the door begins */; f.wall(a, 0, E, h + 0.02, [], { step: 1 })
    f.sweep([[a, 0], [E, 0]], worn([[0, 0.06], [0.3, 0.06], [0.34, 0.03], [0.4, 0.03], [0.44, -0.02]], 0.014)); f.sweep([[a, 4.2], [E, 4.2]], RAIL, { cut: { band: 'rail', ...RAILED, shift: s } })
  }
}

/** What one passes at arm's length: both sides of the way in, and beside the door within. */
function closeBy(c) {
  const r = P.RING.r1 - 0.05, a = Math.sqrt(r * r - (2 + N.zc - P.C1[1]) ** 2) + P.C1[0], b = Math.sqrt(r * r - (N.zc - 2 - P.C1[1]) ** 2) + P.C1[0]
  for (const s of SIDES) { near(c, at((s > 0 ? a : b) + 0.1, s * 2), at(X0 - 0.68, s * 2), at(X0 - 2, 0), 0.56, 4.08, 11 + s, sandstone); near(c, at(X0, s * 2.42), at(X0, s * 5.5), at(X0 + 3, 0), 0.68, 3.56, 23 + s * 2, sandstone) }
}

function floor(c) {
  // slabs worn by feet, from wall to wall; under every joint of the floor a strip of stone
  const m = N.col - 0.62, w = N.half + 0.32; for (const [a, b] of [[-w, -N.col - 0.62], [-m, m], [N.col + 0.62, w]]) laid(c, [[X0, a], [X1, a], [X1, b], [X0, b]], [], 0, paving, 1, true)
  const k = new Face(c, (a, b, d) => [a, d, b], { step: 1.85, marks: 0 }); for (const s of SIDES) { k.field(X0, s * N.col - 0.62, X1, s * N.col + 0.62); for (const e of [-0.62, 0.62]) k.field(X0, s * N.col + e - 0.05, X1, s * N.col + e + 0.05, { d: -0.006, step: 3 }) } // under both joints a strip of stone, or the light of the rock's inside shows through them in dots
}

/* ------------------------------------------------------------------ the aisles: a bay between every two pillars */
/** An oil bowl on the ledge under the vault: a shallow dish pinched to a lip where the wick lies, each of its own size and turned its own way. */
function oil(c, l) {
  const [x, Y, z] = [l.p[0], l.p[1], l.p[2] - N.zc], s = 0.8 + 0.05 * (l.power - 4), t = hash(l.p[0] * 7.3 + z) * 6.283, foot = l.ledge - 0.012, h = Y - 0.05 - foot, R = [[0.05, 0], [0.056, 0.02], [0.05, 0.05], [0.07, 0.42], [0.094, 0.92], [0.093, 1], [0.083, 0.97], [0.05, 0.62], [0.003, 0.52]]
  c.patch((_, __, i, j) => { const a = (i / 20) * Math.PI * 2, [r, y] = R[j], lip = Math.max(0, Math.cos(a)) ** 6 * Math.min(1, Math.max(0, (y - 0.3) / 0.6)), q = r * s * (1 + 0.24 * lip) * (1 + 0.02 * Math.sin(a * 3 + t * 5)); return [x + Math.sin(a + t) * q, foot + h * y - 0.006 * lip, z + Math.cos(a + t) * q] }, 20, R.length - 1, gold)
}
function aisles(c) {
  for (const s of SIDES) {
    const S = (a, b, d) => [a, b, s * (N.half - d)], edges = s > 0 ? [X0, ...COLS.filter((x) => x < WAY.x - 7), WAY.x - 2.1 - 3.05, WAY.x - 2.1, WAY.x + 2.1, COLS.at(-1) + PITCH, X1] : [X0, ...COLS, COLS.at(-1) + PITCH, X1]
    const top = new Face(c, (a, b, d) => [a, AISLE - d, b], { marks: 0 }); // the ceiling, a slab in every bay between low beams, the flat chisel's strokes turned from bay to bay
    for (let k = 0; k < edges.length - 1; k++) {
      const a = edges[k], b = edges[k + 1], x = (a + b) / 2, w = b - a, f = new Face(c, S, { marks: 0 }), z0 = Math.min(s * (N.col - 0.35), s * (N.half + 0.02)), z1 = Math.max(s * (N.col - 0.35), s * (N.half + 0.02)), turned = k % 3
      { const u = Math.min(s * (N.col + 0.42), s * (N.half - 0.12)), v = Math.max(s * (N.col + 0.42), s * (N.half - 0.12)); top.wall(a, z0, b, z1, [[a + 0.34, u, b - 0.34, v]]); const t = new Face(c, turned === 1 ? (p, q, d) => [q, AISLE - d, p] : (p, q, d) => [p, AISLE - d, q], { marks: 0 }); if (turned === 1) t.field(u - 0.01, a + 0.33, v + 0.01, b - 0.33, { d: -0.16 }); else t.field(a + 0.33, u - 0.01, b - 0.33, v + 0.01, { d: -0.16 }); top.sweep(box(a + 0.34, u, b - 0.34, v).reverse(), worn([[0, -0.17], [0, 0]], 0.01), { closed: true }); top.sweep(box(a + 0.34, u, b - 0.34, v), worn([[0.0, -0.06], [0.07, -0.08], [0.1, -0.13], [0.16, -0.165]], 0.012), { closed: true }); if (turned === 0 && w > 3) { const m = (v - u) / 2 - 0.2; top.field(x - m, (u + v) / 2 - m, x + m, (u + v) / 2 + m, { d: -0.145, step: 0.16, cut: { sheet: 6, deep: 1 } }) } }
      if (s > 0 && Math.abs(x - WAY.x) < 0.1) bay(c, f, x, w, 4, k); else if (w > 3) bay(c, f, x, w, w < 3.2 ? (x > WAY.x - 5 ? 3 : 1) : (k + (s > 0 ? 2 : 0)) % 4, k, NICHES[s < 0 ? 'north' : 'south'][k])
      // a half pillar stands at each end of a bay, across from the full ones
      if (k === 0) continue
      f.sweep([[a, 0], [a, 6.6]], worn([[-0.3, -0.02], [-0.3, 0.1], [-0.17, 0.17], [0.17, 0.17], [0.3, 0.1], [0.3, -0.02]], 0.018), { step: 1.4 }); for (const [y, h, o, u] of [[0, 0.42, 0.26, 0.4], [3.1, 0.12, 0.2, 0.34], [3.5, 0.12, 0.2, 0.34], [6.02, 0.2, 0.24, 0.36], [6.24, 0.36, 0.3, 0.44]]) capped(f, a, y, h, o, u); f.field(a - 0.17, 3.2, a + 0.17, 3.52, { d: 0.178, step: 0.12, cut: { band: 'creeper', shift: a, deep: 0.6 } })
    }
  }
}
/** A block round a half pillar: middle, foot, height, how far it stands out, half its width. */
function capped(f, x, y, h, o, u) { f.sweep([[x - u, y], [x + u, y]], worn([[0, -0.02], [0, o - 0.02], [0.02, o], [h - 0.02, o], [h, o - 0.02], [h, -0.02]], 0.01), { step: 1 }); for (const q of SIDES) f.c.patch((p, v) => f.S(x + q * u, y + h * v, o * p), 1, 1, sandstone, { normal: () => f.faces([x, y, 0], [q, 0, 0]) }) }
/** Whose cell doors carry a niche with a figure as tall as a person (data/figures/alone.json), by the number of the bay. On the north Indian figures, on the south the company of one workshop of Gandhara. The first on the south keeps its high door: the tallest relief of the room stands before it. */
const NICHES = { north: { 3: 'jug', 7: 'mother', 11: 'queen' }, south: { 5: 'drinker', 9: 'drum', 11: 'bearer', 13: 'bowl' } }, HALO = [-0.16, 3.52], PLINTH = { jug: 0.13, queen: 0.16, drinker: 0.1, bowl: 0.15 }
/** One bay of an aisle wall: what is cut into it changes from bay to bay. */
function bay(c, f, x, w, kind, k, who) {
  const a = x - w / 2, b = x + w / 2, y0 = 1.02, r = 1.02, hole = kind === 4 ? [WAY.x - WAY.w, 0, WAY.x + WAY.w, WAY.h] : kind === 1 ? [x - 1.0, y0, x + 1.0, 3.6] : who !== undefined ? [x - 0.68, 0, x + 0.68, 1.7] : kind === 3 ? [x - 0.86, 0, x + 0.86, 3.3] : [x - 1.12, y0, x + 1.12, 4.15], dir = [0, 1, 0, 1, 0][kind], holes = who === undefined ? [hole] : [hole, [x - 0.72, 2.24, x + 0.72, 4.46]]
  { // the bare wall between, its strokes upright or level
    const T = dir ? new Face(c, (p, q, d) => f.S(q, p, d), { marks: 0 }) : f; if (dir) T.wall(0, a, AISLE + 0.02, b, holes.map((h) => [h[1], h[0], h[3], h[2]]), { step: 1 }); else T.wall(a, 0, b, AISLE + 0.02, holes, { step: 1 })
    f.sweep([[a + 0.3, 6.62], [b - 0.3, 6.62]], RAIL, { cut: { band: 'rail', ...RAILED, shift: x } }); if (kind === 4) void 0; else if (kind === 3) for (const q of SIDES) f.sweep(q < 0 ? [[a + 0.3, 0], [hole[0] - 0.24, 0]] : [[hole[2] + 0.24, 0], [b - 0.3, 0]], FOOT); else f.sweep([[a + 0.3, 0], [b - 0.3, 0]], FOOT)
    f.sweep([[a + 0.3, 4.92], [b - 0.3, 4.92]], RAIL.map((p) => p), { cut: { band: 'railing', ...RAILED, shift: x * 0.7 } })
    // three small gables over the string course, a lotus in the middle one
    for (const q of [-1, 0, 1]) { const g = x + q * 0.98; if (Math.abs(q) * 0.98 + 0.4 > w / 2 - 0.3) continue; f.sweep(shoe(g, 5.86, 0.3, 14), worn([[-0.03, -0.02], [-0.02, 0.05], [0.02, 0.08], [0.07, 0.08], [0.1, -0.01]], 0.01), { step: 1, caps: true }); f.field(g - 0.21, 5.65, g + 0.21, 6.07, { d: 0.008, step: 0.1, cut: { sheet: 6, deep: 0.35 } }) }
  }
  const [h0, v0, h1, v1] = hole
  if (kind === 4) return f.sweep([[h0, 0], [h0, v1], [h1, v1], [h1, 0]], worn([[0.004, -0.06], [0, 0.02], [0.02, 0.05], [0.05, 0.03], [0.17, 0.03], [0.185, 0.07], [0.22, 0.07], [0.235, -0.02]], 0.012), { cut: { band: 'leaves', from: 0.055, to: 0.165, shift: k } }) // the way out to the quarry
  if (kind === 0 || kind === 2) { // a horseshoe niche: the wheel in its house, or one of the two stories
    const arch = shoe(x, 2.95, r, 56, 0.5), path = [[arch[0][0], v0], ...arch, [arch.at(-1)[0], v0]]; f.spandrel(path, h0, h1, v1, { d: 0, rows: 2 }); f.sweep(path, worn([[0, -0.3], [0, 0.02], [0.03, 0.06], [0.08, 0.06], [0.1, 0.03]], 0.012), { step: 0.7 })
    f.sweep(arch, worn([[0.1, 0.02], [0.13, 0.03], [0.27, 0.03], [0.29, 0.09], [0.35, 0.09], [0.37, -0.02]], 0.012), { step: 0.7, caps: true, cut: { band: 'leaves', from: 0.135, to: 0.265, shift: k } }); const B = new Face(c, f.S, { marks: 0 }); const [pw, p0, ph] = kind === 0 ? [1.1, v0, 2.62] : [1.1, v0, 3.13], in_ = 0.03; B.wall(h0, v0 - 0.02, h1, v1 + 0.02, [[x - pw + in_, p0 + in_, x + pw - in_, p0 + ph - in_]], { d: -0.29 }) // open behind the panel, whose hollows go deeper than the wall
    if (kind === 0) { // the scan's relief as wide as the arch, up to a string course; over it, in the point, half an open lotus, drawn, like those of the small gables
      const y = p0 + ph; tale(B, x - pw, p0, x + pw, y, { d: -0.27, flat: 26, part: [0.04, 1], side: 0.124, step: 0.07, deep: 0.9, thick: 0.95 })
      B.sweep([[x - pw, y - 0.05], [x + pw, y - 0.05]], worn([[0, -0.3], [0, -0.17], [0.025, -0.15], [0.05, -0.15], [0.07, -0.19], [0.1, -0.19], [0.12, -0.23], [0.12, -0.3]], 0.01), { step: 0.5 }); B.field(x - 0.31, y + 0.06, x + 0.31, y + 0.37, { d: -0.286, step: 0.05, cut: { sheet: 6, u0: 0.02, u1: 0.98, v0: 0.5, v1: 0.98, deep: 1 } })
    } else if ((k >> 2) % 2) B.field(x - 1.1, v0, x + 1.1, v0 + 3.13, { d: -0.235, step: 0.055, cut: { sheet: 29, u0: 0.004, u1: 0.996, v0: 0.004, v1: 0.996, deep: 1 } }); else tale(B, x - 1.1, v0, x + 1.1, v0 + 3.13, { d: -0.235 })
    f.sweep([[h0 - 0.12, v0], [h1 + 0.12, v0]], worn([[-0.24, -0.02], [-0.2, 0.05], [-0.08, 0.12], [-0.02, 0.12], [0, 0.1], [0, -0.3]], 0.014))
  } else if (kind === 1) { // a whole slab under a railing: four stories one above the other with a creeper beside them, or two crowded scenes
    f.sweep(box(...hole).reverse(), worn([[0, -0.24], [0, 0.0], [0.03, 0.05], [0.1, 0.05], [0.12, 0.02], [0.2, 0.02], [0.22, -0.02]], 0.012), { closed: true }); f.field(h0 - 0.01, v0 - 0.01, h1 + 0.01, v1 + 0.01, { d: -0.23 }); if ((k >> 2) % 2) tale(f, x - 0.82, v0 + 0.1, x + 0.82, v0 + 2.44, { d: -0.15, step: 0.05, side: 0.006 }); else f.field(x - 0.82, v0 + 0.1, x + 0.82, v0 + 2.44, { d: -0.16, step: 0.05, cut: { sheet: 30, u0: 0.006, u1: 0.994, v0: 0.004, v1: 0.996, deep: 1 } })
    f.sweep([[h0 - 0.24, v1 + 0.24], [h1 + 0.24, v1 + 0.24]], RAIL, { cut: { band: 'rail', ...RAILED, shift: k * 0.6 } })
  } else { // the door of a monk's cell, blind, a gable over it
    f.sweep([[h0, 0], [h0, v1], [h1, v1], [h1, 0]], worn([[0, -0.3], [0, 0.02], [0.03, 0.05], [0.07, 0.03], [0.2, 0.03], [0.22, 0.07], [0.28, 0.07], [0.3, -0.02]], 0.012), { cut: { band: 'creeper', from: 0.075, to: 0.195, shift: k } }); const B = new Face(c, f.S, { marks: 0 }); B.field(h0 - 0.02, 0, h1 + 0.02, v1 + 0.02, { d: -0.29 }); B.sweep(box(h0 + 0.16, 0.12, x - 0.03, v1 - 0.16), worn([[0, -0.28], [0.03, -0.25], [0.09, -0.25], [0.12, -0.3]], 0.008), { closed: true }); B.sweep(box(x + 0.03, 0.12, h1 - 0.16, v1 - 0.16), worn([[0, -0.28], [0.03, -0.25], [0.09, -0.25], [0.12, -0.3]], 0.008), { closed: true })
    if (who !== undefined) return niche(c, f, x, w, k, who)
    f.sweep(shoe(x, 4.18, 0.52, 20, 0.45), worn([[-0.05, -0.02], [-0.04, 0.06], [0.02, 0.1], [0.12, 0.1], [0.15, -0.01]], 0.012), { step: 1, caps: true }); f.field(x - 0.37, 3.81, x + 0.37, 4.55, { d: 0.01, step: 0.1, cut: { sheet: 6, deep: 0.8 } })
  }
}

/**
 * The round beside a niche: the scans' lotus, a lotus of two rows of eight petals or a wheel of eight spokes (these two drawn). A pair is of one kind, but each is turned its own way, some are rubbed low and some have lost a piece at the edge.
 */
function rosette(c, f, x, y, r, k, side) {
  const no = k * 2 + (side > 0 ? 1 : 0), kind = k % 3, by = hash(no + 5) * Math.PI * 2, cos = Math.cos(by), sin = Math.sin(by), low = hash(no + 17) < 0.4 ? 0.6 : 1, lost = hash(no + 29) < 0.4 ? hash(no + 31) * Math.PI * 2 : null
  const soft = (v) => { const u = Math.max(0, Math.min(1, v)); return u * u * (3 - 2 * u) }, boss = (l, R, h) => (l < R ? h * Math.sqrt(1 - (l / R) ** 2) : 0)
  const chip = (l, t) => (lost === null ? 0 : soft((l - r * 0.55) / (r * 0.3)) * soft((Math.cos(t - lost) - 0.8) / 0.12))
  if (kind === 0) { const F = new Face(c, (p, q, d) => f.S(x + p * cos - q * sin, y + p * sin + q * cos, d), { marks: 0 }); F.field(-r, -r, r, r, { d: 0.008, n: [12, 12], lift: (p, q) => -0.012 * chip(Math.hypot(p, q), Math.atan2(q, p)), skip: (i, j) => Math.hypot(i - 5.5, j - 5.5) > 7.1, cut: { sheet: 6, deep: 0.45 * low } }); return }
  // the drawn ones have their net round the middle, so that its lines run with the petals and spokes; `m`: how far from the middle of the nearest one, a half at most
  const petal = (l, m, R) => { const o = Math.cos(m * Math.PI), end = R * (0.8 + 0.2 * o); return soft((end - l) / 0.04) * (0.15 + 0.85 * soft(o * 1.5)) * (0.55 + (0.45 * l) / R) }, off = (t, turn) => Math.abs(((t * 4) / Math.PI + turn + 80.5) % 1 - 0.5)
  const lotus = (l, t) => Math.max(0.022 * petal(l, off(t, 0), r), 0.036 * petal(l, off(t, 0.5), r * 0.64), boss(l, r * 0.2, 0.04)), wheel = (l, t) => Math.max(boss(l, r * 0.24, 0.04), 0.026 * soft(1.7 - Math.abs(l - r * 0.86) / (r * 0.08)), 0.022 * soft(1.6 - off(t, 0) / 0.13) * soft((r * 0.9 - l) / 0.02))
  const F = new Face(c, (p, l, d) => f.S(x + l * Math.cos(by - p), y + l * Math.sin(by - p), d), { marks: 0 }), form = kind === 1 ? lotus : wheel
  F.field(0, 0.003, Math.PI * 2, r * 1.06, { d: 0.008, n: [96, kind === 1 ? 20 : 13], lift: (p, l) => { const gone = chip(l, p); return form(l, p) * low * (1 - gone) - 0.012 * gone } })
}
/** A shell behind a head, drawn and not from a scan: seven shallow flutes that widen and rise to a scalloped edge. How far it lifts the ground at a, b. */
const shell = (x, y, r) => (a, b) => { const p = a - x, q = b - y, l = Math.hypot(p, q), t = Math.atan2(q, p), soft = (v, w) => { const u = Math.max(0, Math.min(1, v / w)); return u * u * (3 - 2 * u) }; if (q <= 0) return 0; const flute = 1 - Math.cos(7 * t) ** 4, edge = r * (0.93 + 0.07 * flute); return soft(edge - l, 0.06) * soft(q, 0.05) * (0.012 + 0.03 * (l / r) * flute) }
/** Over the low door of a cell a niche half a metre deep under a horseshoe, and in it one figure as tall as a person, free of the wall but for its back. */
function niche(c, f, x, w, k, who) {
  const v0 = 2.24, deep = -0.56, arch = shoe(x, 3.62, 0.67, 64, 0.5), path = [[arch[0][0], v0], ...arch, [arch.at(-1)[0], v0]], B = new Face(c, f.S, { marks: 0 })
  f.spandrel(path, x - 0.72, x + 0.72, 4.46, { d: 0, rows: 2 }); f.sweep(path, worn([[0, deep - 0.01], [0, 0.02], [0.03, 0.06], [0.08, 0.06], [0.1, 0.03]], 0.012), { step: 0.3 })
  f.sweep(arch, worn([[0.1, 0.02], [0.13, 0.03], [0.25, 0.03], [0.27, 0.09], [0.33, 0.09], [0.35, -0.02]], 0.012), { step: 0.7, caps: true, cut: { band: 'leaves', from: 0.135, to: 0.245, shift: k } })
  if (who === 'mother' || who === 'bearer') { B.field(x - 0.74, v0 - 0.02, x + 0.74, 3.36, { d: deep, n: [60, 2] }); B.field(x - 0.74, 3.36, x + 0.74, 4.48, { d: deep, n: [60, 46], lift: shell(x + (who === 'mother' ? 0.06 : 0.08), 3.58, 0.54) }) } else B.field(x - 0.74, v0 - 0.02, x + 0.74, 4.48, { d: deep, step: 0.4 })
  f.sweep([[x - 0.84, v0], [x + 0.84, v0]], worn([[-0.2, -0.02], [-0.17, 0.05], [-0.08, 0.13], [-0.02, 0.13], [0, 0.11], [0, deep - 0.01]], 0.014), { step: 0.4 })
  const up = PLINTH[who] ?? 0, broad = who === 'queen' ? 0.55 : 0.45; if (up) f.sweep([[x - broad, v0], [x + broad, v0]], worn([[-0.01, deep + 0.45], [0.03, deep + 0.45], [0.045, deep + 0.42], [up - 0.04, deep + 0.42], [up - 0.03, deep + 0.44], [up, deep + 0.44], [up, deep - 0.01]], 0.008), { step: 0.3, caps: true }) // some stand on a low plinth of their own
  // drawn by the museum, no scan: a low halo behind Queen Maya's head, and a shell behind two others (above, in the ground itself)
  if (who === 'queen') { for (const [r, d] of [[0.2, 0.022], [0.262, 0.014]]) f.sweep(round(x + HALO[0], HALO[1], r, r, 0, Math.PI * 2, 40), worn([[-0.022, deep - 0.01], [-0.014, deep + d], [0.014, deep + d], [0.022, deep - 0.01]], 0.006), { closed: true, step: 1 }) }
  stand(f, aloneAt(who), [x, v0 + up - 0.01, deep], 0.012)
  for (const q of SIDES) { const g = x + q * (w > 3.4 ? 1.12 : 0.97), y = 2.86, r = w > 3.4 ? 0.23 : 0.18; f.sweep(round(g, y, r + 0.03, r + 0.03, 0, Math.PI * 2, 32), worn([[-0.03, 0.0], [0, 0.04], [0.04, 0.04], [0.06, -0.02]], 0.01), { closed: true, step: 1 }); rosette(c, f, g, y, r, k, q) } // the lotus that was in the gable, now one on either hand
}

/* ------------------------------------------------------------------ over the pillars: a beam, gables with faces in them, railings, up to the ribs */
function gallery(c) {
  for (const s of SIDES) {
    const f = new Face(c, (a, b, d) => [a, b, s * (IN - d)], { step: 1.2, marks: 0 }), up = N.spring + Math.sqrt(R * R - IN * IN)
    f.field(X0, AISLE - 0.01, X1, up + 0.05, { step: 1.85 })
    f.sweep([[X0, AISLE], [X1, AISLE]], worn([[-0.006, -0.02], [-0.006, 0.08], [0.05, 0.1], [0.24, 0.1], [0.27, 0.05], [0.44, 0.05], [0.47, 0.1], [0.55, 0.12], [0.6, 0.12], [0.62, -0.02]], 0.014), { step: 1.85, cut: { band: 'iris', from: 0.285, to: 0.425 } })
    f.sweep([[X0, 9.42], [X1, 9.42]], RAIL, { step: 1.85, cut: { band: 'rail', ...RAILED } }); f.sweep([[X0, 9.86], [X1, 9.86]], worn([[0, -0.02], [0.03, 0.06], [0.1, 0.16], [0.17, 0.2], [0.24, 0.2], [0.27, 0.12], [0.3, -0.02]], 0.014), { step: 1.85 })
    for (let k = 0; k < 15; k++) { // three gables over each bay, the middle one wide
      const x = FIRST - PITCH / 2 + k * PITCH; if (x + 1 > X1 || x - 1 < X0) continue; for (const [q, r] of [[-1.22, 0.42], [0, 0.62], [1.22, 0.42]]) { const X = x + q, y = 8.52 + (r - 0.42) * 0.3; if (X - r < X0 || X + r > X1) continue; f.sweep(shoe(X, y, r, r > 0.5 ? 18 : 14), worn([[-0.05, -0.02], [-0.03, 0.08], [0.02, 0.13], [0.1, 0.13], [0.14, 0.05], [0.16, -0.01]], 0.012), { step: 1, caps: true }); const m = r * 0.7; if (q) f.field(X - m, y - m, X + m, y + m, { d: 0.01, step: 0.12, cut: { sheet: 6, deep: 0.5 } }); else { const n = (k + (s > 0 ? 1 : 0)) % 4, t = 1.02; f.field(X - t * 0.36, y - 0.56, X + t * 0.36, y - 0.56 + t, { d: 0.05, step: 0.085, cut: { sheet: 21, u0: n / 4 + 0.004, u1: n / 4 + 0.246, v0: 0.36, v1: 1, deep: 1 } }) } }
      f.sweep([[x + PITCH / 2, 7.82], [x + PITCH / 2, 9.42]], worn([[-0.16, -0.01], [-0.14, 0.06], [-0.07, 0.1], [0.07, 0.1], [0.14, 0.06], [0.16, -0.01]], 0.012), { step: 2 })
    }
  }
}

/* ------------------------------------------------------------------ the vault and its ribs */
/** The barrel of the roof, cut to look as if it were built of bent timber, as at Karla: ribs as deep as a forearm, close together, the rock between them a good span further back and dark. */
function vault(c) {
  const S = (a, b, d) => { const t = b / R; return [a, N.spring + (R - d) * Math.cos(t), (R - d) * Math.sin(t)] }, f = new Face(c, S, { marks: 0 }), wood = new Face(c, S, { marks: 1.25 }) /* the ribs: a darker, warmer bed of stone, after the teak at Karla */, end = R * Math.asin(IN / R) + 0.03, n = Math.round((X1 - X0) / (PITCH / 6)), p = (X1 - X0) / n, BACK = -0.1
  f.field(X0, -end, X1, end, { d: BACK, n: [30, 26] })
  for (const x of [X0, X1]) f.sweep(x === X0 ? [[x, end], [x, -end]] : [[x, -end], [x, end]], worn([[0, 0.02], [0, BACK - 0.01]], 0.002), { step: 1 }) // the ends of the deeper part
  for (let k = 0; k <= n; k++) { // each a little its own width and a little out of line, the foot squared where it meets the wall
    const x = Math.min(X1 - 0.09, Math.max(X0 + 0.09, X0 + k * p)), w = 0.068 + 0.012 * (hash(k) - 0.5), d = 0.31 + 0.02 * hash(k + 9), l = []; for (let j = 0; j <= 20; j++) l.push([x + 0.01 * Math.sin(j * 1.6 + k * 2.1), -end - 0.35 + ((2 * end + 0.7) * j) / 20]); wood.sweep(l, worn([[-w - 0.014, BACK - 0.02], [-w, d], [w, d], [w + 0.014, BACK - 0.02]], 0.016), { step: 9, caps: true })
  }
  for (const b of [-0.84, 0.84]) wood.sweep([[X0, b * end], [X1, b * end]], worn([[-0.07, BACK - 0.01], [-0.07, 0.2], [0.07, 0.2], [0.07, BACK - 0.01]], 0.014), { step: 60 }) // one beam on either side runs along behind the ribs and ties them
}

/* ------------------------------------------------------------------ the wall one comes in by: the door, a story in stone on either side, the great window */
const lunette = (z) => (Math.abs(z) < R ? N.spring + Math.sqrt(R * R - z * z) : 0)
/** An end of the hall above the beams: from the height where the aisles stop to the vault, with a round left open. */
function gable(c, x, k, eye) {
  const S = (a, b, d) => [x + k * d, b, a], f = new Face(c, S, { marks: 0 }), ring = (t) => { const C = Math.cos(t), V = Math.sin(t); let lo = 0, hi = 9; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2, z = m * C, y = N.windowY + m * V, inside = Math.abs(z) < IN + 0.02 && y > AISLE - 0.02 && (y < N.spring || y < lunette(z) + 0.03 || Math.abs(z) < IN + 0.02 && y < lunette(Math.min(Math.abs(z), R - 0.01)) + 0.03); if (inside) lo = m; else hi = m } return [lo * C, N.windowY + lo * V] }
  const y0 = AISLE - 0.02 - N.windowY, zc = IN + 0.02, ts = [...Array.from({ length: 72 }, (_, i) => (i / 72) * 2 * Math.PI), ...[[zc, y0], [zc, lunette(IN) + 0.03 - N.windowY]].flatMap(([p, q]) => [Math.atan2(q, p), Math.atan2(q, -p)]).map((t) => (t + 2 * Math.PI) % (2 * Math.PI))].sort((p, q) => p - q); ts.push(2 * Math.PI) /* its corners too */; const m = ts.length - 1; c.patch((_, v, i) => { const t = ts[i], q = ring(t), p = [eye * Math.cos(t), N.windowY + eye * Math.sin(t)]; return S(p[0] + (q[0] - p[0]) * v, p[1] + (q[1] - p[1]) * v, 0) }, m, 3, sandstone, { normal: () => [k, 0, 0] }); return f
}
function front(c) {
  const f = gable(c, X0, 1, N.windowR), w = 2, h = 5, panels = SIDES.flatMap((s) => [[s * 3.3 - 0.72, 3.35, s * 3.3 + 0.72, 5.1], [s * 6.45 - 0.72, 1.3, s * 6.45 + 0.72, 3.05], [s * 5.55 - 1.5, 4.0, s * 5.55 + 1.5, 6.3]].filter((b, k) => k !== 0))
  f.wall(-N.half, 0, N.half, AISLE + 0.02, [[-w, 0, w, h], ...panels], { step: 1 })
  for (const [k, b] of panels.entries()) { const tall = b[3] - b[1], wide = b[2] - b[0]; f.sweep(box(...b).reverse(), worn([[0, -0.24], [0, 0.0], [0.03, 0.05], [0.09, 0.05], [0.11, 0.02], [0.16, 0.02], [0.18, -0.02]], 0.012), { closed: true }); if (wide > 2) { f.field(b[0] - 0.01, b[1] - 0.01, b[2] + 0.01, b[3] + 0.01, { d: -0.23 }); const q = STORY[k > 1 ? 1 : 0], m = (b[0] + b[2]) / 2, h = Math.min(tall - 0.08, 2.84 / 2 * q.h), y = (b[1] + b[3]) / 2; tale(f, m - h / q.h, y - h / 2, m + h / q.h, y + h / 2, { d: -0.17, step: 0.06, part: [q.cut.v0, q.cut.v1], side: 0.006 }) } else tale(f, b[0] - 0.01, b[1] - 0.01, b[2] + 0.01, b[3] + 0.01, { d: -0.22, flat: 26, part: [0.04, 1], side: 0.13, step: 0.075, deep: 1.1, thick: 1.15 }) }
  f.sweep([[-w, 0], [-w, h], [w, h], [w, 0]], worn([[0, -0.6], [0, 0.03], [0.03, 0.06], [0.06, 0.03], [0.22, 0.03], [0.24, 0.09], [0.32, 0.09], [0.34, -0.02]], 0.014), { cut: { band: 'creeper', from: 0.065, to: 0.215 } })
  for (const s of SIDES) f.sweep(s < 0 ? [[-N.half, 0], [-w - 0.36, 0]] : [[w + 0.36, 0], [N.half, 0]], FOOT); f.sweep([[-N.half, 6.62], [N.half, 6.62]], RAIL, { cut: { band: 'rail', ...RAILED } })
  for (const s of SIDES) f.sweep(s < 0 ? [[-5.5, 3.62], [-w - 0.32, 3.62]] : [[w + 0.32, 3.62], [5.5, 3.62]], worn([[0, -0.02], [0, 0.035], [0.03, 0.045], [0.05, 0.07], [0.1, 0.075], [0.13, 0.05], [0.14, -0.02]], 0.01), { step: 1, caps: true }) // the creepers beside the door (closeBy) end under it
  for (const z of [-1.4, 0, 1.4]) { f.sweep(shoe(z, 5.92, 0.36, 16), worn([[-0.04, -0.02], [-0.02, 0.06], [0.02, 0.1], [0.08, 0.1], [0.11, -0.01]], 0.011), { step: 1, caps: true }); f.field(z - 0.25, 5.67, z + 0.25, 6.17, { d: 0.01, step: 0.1, cut: { sheet: 6, deep: 0.5 } }) }
  // the window: a round throat through the rock, rings of ribs and railing about it on this side
  const E = N.windowR, x = P.WINDOW.x - 0.05, T = new Face(c, (a, b, d) => { const t = a / E; return [x + b, N.windowY + (E - d) * Math.sin(t), (E - d) * Math.cos(t)] }, { marks: 0 }); T.field(0, 0, 2 * Math.PI * E, X0 - x, { n: [64, 4] })
  const Q = round(0, N.windowY, E, E, 0, Math.PI * 2, 64).reverse(); f.sweep([...Q, Q[0]], worn([[0, -0.02], [0, 0.06], [0.04, 0.09], [0.1, 0.09], [0.13, 0.04], [0.36, 0.04], [0.39, 0.12], [0.5, 0.14], [0.56, 0.14], [0.6, -0.02]], 0.014), { step: 9, cut: { band: 'creeper', from: 0.135, to: 0.355 } })
}

/* ------------------------------------------------------------------ the far end: a great horseshoe arch round the stupa, rays in its field */
function apse(c) {
  const f = gable(c, X1, -1, 0.02), r = 3.5, y = 7.4; f.wall(-N.half, 0, N.half, AISLE + 0.02, [], { step: 1.2 })
  const arch = shoe(0, y, r, 44, 0.42), path = [[arch[0][0], 0], ...arch, [arch.at(-1)[0], 0]]; f.sweep(path, worn([[-0.08, -0.02], [-0.06, 0.1], [0, 0.16], [0.08, 0.16], [0.11, 0.08], [0.36, 0.08], [0.39, 0.18], [0.5, 0.22], [0.58, 0.22], [0.62, -0.02]], 0.016), { step: 0.9, cut: { band: 'creeper', from: 0.115, to: 0.355 } })
  for (let k = 0; k <= 18; k++) { const t = -0.2 + ((Math.PI + 0.4) * k) / 18, a = [Math.cos(t), Math.sin(t)]; f.sweep([[a[0] * 1.7, y + a[1] * 1.7], [a[0] * (r - 0.06), y + a[1] * (r - 0.06) * (1 + 0.14 * Math.max(0, 1 - Math.abs(t - Math.PI / 2) * 3.2) ** 2)]], worn([[-0.06, -0.01], [-0.055, 0.09], [0.055, 0.09], [0.06, -0.01]], 0.01), { step: 9 }) }
  const rim = round(0, y, 1.7, 1.7, 0, Math.PI * 2, 48).reverse(); f.sweep([...rim, rim[0]], worn([[-0.2, -0.01], [-0.18, 0.08], [-0.02, 0.08], [0.02, 0.14], [0.1, 0.14], [0.13, -0.01]], 0.012), { step: 9 }); f.field(-1.45, y - 1.45, 1.45, y + 1.45, { d: 0.02, step: 0.14, cut: { sheet: 6, deep: 1 } })
  for (const s of SIDES) { const F = s < 0 ? [-N.half, -r - 0.75] : [r + 0.75, N.half]; f.sweep([[F[0], 0], [F[1], 0]], FOOT); f.sweep([[F[0], 6.62], [F[1], 6.62]], RAIL, { cut: { band: 'rail', ...RAILED } }); const X = s * 5.75; const q = STORY[s > 0 ? 0 : 1], y0 = 2.55 - q.h / 2, y1 = 2.55 + q.h / 2; f.field(X - 1, y0, X + 1, y1, { d: 0.085, step: 0.06, cut: { ...q.cut, deep: 0.7 } }); f.sweep(box(X - 1, y0, X + 1, y1).reverse(), worn([[0, -0.01], [0, 0.13], [0.06, 0.13], [0.08, 0.05], [0.16, 0.05], [0.18, -0.01]], 0.012), { closed: true }); f.sweep(shoe(X, 4.55, 0.55, 18), worn([[-0.05, -0.02], [-0.03, 0.08], [0.02, 0.12], [0.12, 0.12], [0.15, -0.01]], 0.012), { step: 1, caps: true }); f.field(X - 0.38, 4.17, X + 0.38, 4.93, { d: 0.01, step: 0.11, cut: { sheet: 6, deep: 0.7 } }) }
}

/* ------------------------------------------------------------------ the stupa: a drum with two railings, the dome, its box, and the parasol */
function stupa(c) {
  const X = P.STUPA.x, E = P.STUPA.r, turn = (R0) => new Face(c, (a, b, d) => { const t = a / R0; return [X - (R0 + d) * Math.cos(t), b, (R0 + d) * Math.sin(t)] }, { step: 0.3, marks: 0 }), L = 2 * Math.PI * E, f = turn(E), all = (line, o) => f.sweep(Array.from({ length: 73 }, (_, k) => [(k / 72) * L, 0]), line, { step: 9, ...o })
  all(worn([[0, 0.0], [0.24, 0.0], [0.26, -0.05], [0.34, -0.07], [0.36, -0.1], [0.72, -0.1], [0.74, -0.04], [0.82, -0.04], [0.84, -0.12], [1.36, -0.14], [1.38, -0.1], [1.74, -0.1], [1.76, -0.02], [1.84, 0.0], [1.9, -0.02], [1.92, -0.2]], 0.014).slice(0, 11), {})
  { const line = worn([[0.36, -0.1], [0.72, -0.1]], 0.01); all(line, { cut: { band: 'rail', from: 0.36, to: 0.72 } }); all(worn([[0.72, -0.1], [0.74, -0.04], [0.82, -0.04], [0.84, -0.12], [1.36, -0.14], [1.38, -0.1]], 0.012)); all(worn([[1.38, -0.1], [1.74, -0.1]], 0.01), { cut: { band: 'railing', from: 1.38, to: 1.74 } }); all(worn([[1.74, -0.1], [1.76, -0.02], [1.84, 0.0], [1.9, -0.02], [1.92, -0.3]], 0.012)) }
  // the dome bulges a little over its drum and is a little flattened, as the old ones are
  const D = 2.26; c.patch((u, v, i, j) => { void i; void j; const t = u * 2 * Math.PI, a = v * 1.36 - 0.06, q = D * Math.cos(a) * (1 + 0.012 * Math.sin(5 * t + 3 * v) * (1 - v)), h = 1.9 + D * 0.97 * Math.sin(Math.max(0, a)); return [X - q * Math.cos(t), h, q * Math.sin(t)] }, 72, 20, sandstone, { flip: false, orn: () => [0, 0, 1001, 1] })
  const top = 1.9 + D * 0.97 * Math.sin(1.3), B = (r, y0, y1, o = {}) => { for (const [nx, nz] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const g = new Face(c, (a, b, d) => [X + nx * (r + d) - nz * a, b, nz * (r + d) + nx * a], { marks: 0 }); g.field(-r, y0, r, y1, { step: 0.4, ...o }) } for (const [y, k] of [[y1, 1], [y0, -1]]) c.patch((u, v) => [X - r + 2 * r * u, y, -r + 2 * r * v], 1, 1, sandstone, { normal: () => [0, k, 0] }) }
  B(0.42, top - 0.12, top + 0.4, { cut: { band: 'rail' } }); [0.5, 0.58, 0.66, 0.74].forEach((r, k) => B(r, top + 0.4 + k * 0.09, top + 0.49 + k * 0.09)); const y = top + 0.76
  c.lathe(X, 0, [[0.07, y], [0.06, y + 1.02]], 12, sandstone, { flip: false }); c.lathe(X, 0, [[0.07, y + 1.0], [0.8, y + 0.96], [0.86, y + 0.93], [0.88, y + 0.98], [0.84, y + 1.05], [0.5, y + 1.17], [0.12, y + 1.24], [0.08, y + 1.32], [0.01, y + 1.36]], 36, sandstone, {})
}
