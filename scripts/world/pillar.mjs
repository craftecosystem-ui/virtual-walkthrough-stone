/**
 * The hall's pillars: square foot, a shaft of many forms, ribbed cushion, spreading bracket. Eight kinds, each modelled once with every edge worn round;
 * they stand 64 times, dealt and turned so that no two neighbours are alike. The carving comes from relief.py and from the scans (scans.py): its
 * heights move the stone where one may come near, and its picture shades it at every distance, so that nothing changes when a coarser copy takes over.
 */
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { MeshoptSimplifier } from 'meshoptimizer'
import * as P from '../../src/stone/world/plan.ts'

export const RELIEFS = path.resolve(import.meta.dirname, '../out/relief')
/** Every sheet of carving there is: metres across and up, and the script that draws it where that is not relief.py. New ones go at the end; a room may use any 22. */
export const TILE = [[1.84, 2.6], [1.84, 2.6], [1.84, 2.6], [1.38, 2.3], [1.38, 2.3], [1.3, 2.25], [4.4, 4.6], [2.4, 0.8],
  // from the scans
  ...[[3.2, 3.2], [3.2, 3.2], [3.2, 3.2], [1.52, 5.65], [1.2, 3.7], [3.2, 3.2], /* a dressed wall, broken rock, worn slabs, rock worn by water */ [6.4, 6.4], [6.4, 6.4], [6.4, 6.4], [6.4, 6.4]].map((s) => [...s, 'scans.py'])]
// cuts.py: five bands, four dancers, the irises, a quarter of a shaft, two railings, a temple door's company, the wheel of the law, upright strips for square pillars, the strokes of the pick
;[[2.56, 0.64], [1.32, 1.1], [0.62, 1.44], [0.34, 1.2], [1.6, 0.44], [1.5, 1.7], [1.5, 1.4], [1.12, 2.4], [3.2, 3.2], [1.6, 2.28], [1.55, 2.3], [2, 2.95]].forEach((s, k) => { TILE[20 + k] = [...s, 'cuts.py'] })
// inlay.py: coloured stones let into marble: three borders, the spray over an arch, two plants. They lie on material 8 and hold colours, not heights
;[[0.72, 0.36], [1.42, 1.6], [1, 1.8]].forEach((s, k) => { TILE[32 + k] = [...s, 'inlay.py'] })
// cuts.py again: two sheets of rock as it breaks
;[[3.2, 3.2], [3.6, 3.6]].forEach((s, k) => { TILE[35 + k] = [...s, 'cuts.py'] })
// scroll.py: the White Gallery's fine creeper, two bands that go on one from the other
TILE[37] = [0.5, 0.332, 'scroll.py']
// scans.py again: the great court's floor, two sheets of large slabs fitted into one another; the walls of the Upper Walk, dressed blow by blow; and three more of the court, 46 and 47 for where everybody walks
TILE[38] = [6.4, 6.4, 'scans.py']; TILE[39] = [6.4, 6.4, 'scans.py']; for (const k of [40, 46, 47, 48]) TILE[k] = [6.4, 6.4, 'scans.py']
TILE[41] = [0.5, 0.332, 'scroll.py'] // and its leaves and irises, as fine
TILE[65] = [1.7, 1.36, 'beasts.py']; TILE[67] = [1.8, 1.04, 'beasts.py']; TILE[66] = [1.89, 0.3, 'geese.py'] // elephants, horses with bulls and lions, geese: the procession round the foot of the Court's wall
TILE[42] = [2.85, 2.86, 'scroll.py'] // six plants, three beside one another in each half
// scans.py again: two sheets of the great court's floor, slabs of all sizes fitted into one another, and the walls of the Upper Walk, dressed blow by blow
// leaves.py: the creepers in the sunk fields of the Sanctum, two fields on each
TILE[70] = [1.6, 2.4, 'leaves.py']; TILE[71] = [1.6, 2.4, 'leaves.py']
// the pond at night, for the Court of the Moon: five sheets of three upright fields, two of six broad ones
for (let k = 50; k < 57; k++) TILE[k] = k < 55 ? [2.82, 3.4, 'pond.py'] : [2.94, 2.85, 'pond.py']
// the creeper beside the great stair of the Descent, two bands
TILE[49] = [1.6, 0.8, 'stair.py']
// creepers that climb posts and pilasters: two broad ones, four narrow ones
TILE[75] = [0.96, 1.6, 'climb.py']; TILE[76] = [0.8, 1.6, 'climb.py']; TILE[77] = [2.4, 2.4, 'hewn.py'] // and a face of rock in rows of the pick
// leaves.py: the creepers in the sunk fields of the Sanctum and the lotuses in the passage that leads in, two fields on each
TILE[72] = [1.8, 2.1, 'leaves.py']
TILE[41] = [0.5, 0.332, 'scroll.py'] // and its leaves and irises, as fine
TILE[65] = [1.7, 1.36, 'beasts.py']; TILE[67] = [1.8, 1.04, 'beasts.py']; TILE[66] = [1.89, 0.3, 'geese.py'] // elephants, horses with bulls and lions, geese: the procession round the foot of the Court's wall
TILE[42] = [2.85, 2.86, 'scroll.py'] // six plants, three beside one another in each half
// scans.py again: two sheets of the great court's floor, slabs of all sizes fitted into one another, and the walls of the Upper Walk, dressed blow by blow
// figures.py: sixteen faces of couples and riders for the heads of the Nave's pillars. Their heights go by a scale of their own, and kit/round.mjs reads them
for (const k of [60, 61, 62, 45]) TILE[k] = [3, 1024 / 495, 'figures.py']
// and seven figures as tall as a person, for the niches of its aisles
for (const k of [63, 64]) TILE[k] = [3.2, (1.72 * 1024) / 990, 'figures.py']
// tales.py: the chief persons of the Nave's stories, laid out as on sheets 31 and 26; kit/tales.mjs reads their heights, which go by a scale of their own
;[[2, 2.95], [1.5, 1.4]].forEach((s, k) => { TILE[43 + k] = [...s, 'tales.py'] })
/** In place of a sheet: a slab laid by itself, and the marks of the tools (shaders.ts says what the place on it means then). */
export const SLAB = 1000, MARKS = 1001
/** The newest processors reckon a sine by another way, which differs in the last place; one sheet in some thousand points then differs too, and the stone raised by it is other stone. All reckon the old way. */
export const ALIKE = { ...process.env, NPY_DISABLE_CPU_FEATURES: 'X86_V4 AVX512F AVX512CD AVX512_SKX AVX512_CLX AVX512_CNL AVX512_ICL AVX512_SPR', OPENBLAS_CORETYPE: 'Haswell' }
/** Draws those of these sheets that are not there yet: python <script> <folder> 1024 <numbers>. For whoever needs their heights or their pictures. With `BARE_STONE` set nothing is drawn and what is not there is flat: for checks of the stone's large faces. */
export function drawn(list) {
  if (globalThis.BARE_STONE) return
  const by = new Map(); for (const k of list) if (!['png', 'u16'].every((e) => fs.existsSync(path.join(RELIEFS, `relief-${k}.${e}`)))) { const f = TILE[k][2] ?? 'relief.py'; by.set(f, [...(by.get(f) ?? []), k]) }
  fs.mkdirSync(RELIEFS, { recursive: true }); for (const [f, ks] of by) execFileSync(process.platform === 'win32' ? 'python' : 'python3', [path.join(import.meta.dirname, f), RELIEFS, '1024', ks.join()], { stdio: 'inherit', env: ALIKE })
}
const LOW = -0.12, HIGH = 0.06, N = 512, sheets = new Map()
/** Metres the stone stands proud at a place of a sheet (u to the right, v up, 0..1), averaged over r metres either way, so that a mesh is only asked for what its points can follow. */
export function proud(k, u, v, r = 0) {
  if (!r) return spot(k, u, v)
  const n = 3, [w, h] = TILE[k]; let s = 0, t = 0; for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const g = Math.exp(-(i * i + j * j) / (n * n) * 2); s += g * spot(k, u + (i / n) * (r / w), Math.min(1, Math.max(0, v + (j / n) * (r / h)))); t += g } return s / t
}
/** The same at one point. A sheet that is not there yet is drawn first: a machine that lays the stone for the first time must lay the same stone as one that has done it before. Nought only where `BARE_STONE` is asked for. */
function spot(k, u, v) {
  if (!sheets.has(k)) { const f = path.join(RELIEFS, `relief-${k}.u16`); if (!fs.existsSync(f)) drawn([k]); const here = fs.existsSync(f); if (!here && !globalThis.BARE_STONE) throw new Error(`sheet ${k} of the carving is missing: the stone would lie flat where it should be raised`); sheets.set(k, here ? new Uint16Array(new Uint8Array(fs.readFileSync(f)).buffer) : null) }
  const d = sheets.get(k); if (!d) return 0
  const x = (((u % 1) + 1) % 1) * N - 0.5, y = Math.min(N - 1.001, Math.max(0, (1 - v) * N - 0.5)), i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, g = (p, q) => d[(j + q) * N + ((i + p + N) % N)]
  return LOW + (((g(0, 0) * (1 - a) + g(1, 0) * a) * (1 - b) + (g(0, 1) * (1 - a) + g(1, 1) * a) * b) / 65535) * (HIGH - LOW)
}

const Q = Math.PI / 4
/** Distance from the axis to the outline of an n-sided form of half-width 1 at this angle, its corners rounded by c. */
const sides = (n, a, c) => { const h = Math.PI / n, b = Math.abs(((((a + h) % (2 * h)) + 2 * h) % (2 * h)) - h), l = Math.atan((1 - c) * Math.tan(h)); if (b <= l) return 1 / Math.cos(b); const D = (1 - c) / Math.cos(h), d = h - b; return D * Math.cos(d) + Math.sqrt(Math.max(0, c * c - (D * Math.sin(d)) ** 2)) }
const SQUARE = 0, EIGHT = 1, ROUND = 2, SIXTEEN = 3
/** height, half-width, form, ribs. The outside is that of the pillar it replaces, so nobody walks differently. */
const LINE = [
  [0, 1.05, 0], [0.26, 1.05, 0], [0.285, 1.04, 0], [0.30, 1.0, 0], [0.315, 0.985, 0], [0.33, 1.0, 0], [0.36, 1.02, 0], [0.39, 1.018, 0], [0.42, 0.99, 0], [0.435, 0.955, 0], [0.45, 0.935, 0], [0.50, 0.932, 0], [0.515, 0.95, 0], [0.55, 0.955, 0], [0.585, 0.95, 0], [0.60, 0.92, 0], [0.62, 0.92, 0],
  [3.22, 0.92, 0], [3.24, 0.95, 0], [3.27, 0.958, 0], [3.31, 0.95, 0], [3.33, 0.925, 0], [3.35, 0.90, 0], [3.47, 0.872, 1], [3.50, 0.87, 1],
  [5.80, 0.845, 1], [5.82, 0.85, 1], [5.84, 0.885, 2], [5.87, 0.92, 2], [5.91, 0.935, 2], [5.95, 0.92, 2], [5.98, 0.885, 2], [6.00, 0.862, 2], [6.05, 0.855, 2], [6.07, 0.872, 2], [6.10, 0.88, 2], [6.13, 0.872, 2], [6.15, 0.845, 2], [6.18, 0.825, 2], [6.22, 0.82, 2],
  [8.47, 0.785, 2], [8.49, 0.80, 2], [8.52, 0.835, 2], [8.56, 0.85, 2], [8.60, 0.835, 2], [8.63, 0.80, 2], [8.67, 0.79, 2, 0.2], [8.72, 0.87, 2, 1], [8.80, 0.97, 2, 1], [8.90, 1.045, 2, 1], [8.99, 1.07, 2, 1], [9.08, 1.045, 2, 1], [9.17, 0.97, 2, 1], [9.24, 0.88, 2, 0.6], [9.27, 0.86, 2, 0], [9.33, 0.87, 2],
  [9.36, 0.93, 2], [9.40, 1.06, 0], [9.43, 1.10, 0], [9.58, 1.12, 0], [9.60, 1.13, 0], [9.62, 1.20, 0], [9.65, 1.23, 0], [9.80, 1.23, 0], [9.83, 1.225, 0], [9.86, 1.215, 0], [9.92, 1.23, 0], [9.99, 1.28, 0], [10.05, 1.36, 0], [10.10, 1.46, 0], [10.13, 1.53, 0], [10.16, 1.556, 0], [10.20, 1.56, 0], [11, 1.56, 0]]
const form = (a, k, w) => (k === SQUARE ? sides(4, a, 0.028 / w) : k === EIGHT ? sides(8, a, 0.024 / w) : k === SIXTEEN ? sides(16, a, 0.018 / w) : 1)
/**
 * Where the carving lies: from, to, and what lies on each of the four faces. A number is a whole sheet, laid on a flat face or, from sheet 3 on, bent round a
 * quarter of the shaft, `shift` quarters on. Otherwise { k, of: [left, foot, right, top] in shares of the sheet }, sunk into a flat face behind a worn frame, or with `ring` a band
 * that runs round the shaft and stands proud of it.
 */
const FOOT = (a, b, c, d) => [0.62, 3.22, [a, b, c, d]], GROUND = 0.112, FRAME = 0.05
/** One of the bands of sheet 8, twice round the shaft: its foot and top on the sheet. */
const BAND = { vine: [0.8613, 0.9902], leaf: [0.7129, 0.8418], thin: [0.6074, 0.6934], dwarfs: [0.4902, 0.5879], creeper: [0.0137, 0.1074] }
const ring = (y, name, tall = 0.36) => [y, y + tall, [0, 1, 2, 3].map((f) => ({ k: 8, of: [f / 2, BAND[name][0], (f + 1) / 2, BAND[name][1]], ring: true }))]
const flat = (y, name, tall) => [y, y + tall, [0, 1, 2, 3].map((f) => ({ k: 8, of: [f * 0.31, BAND[name][0], f * 0.31 + 0.5, BAND[name][1]] }))]
/** A story on each face, or two gods side by side, over a band of dwarfs and under one of leaves. */
const told = (list) => [flat(0.64, 'dwarfs', 0.34), [1.02, 2.84, list.map(([k, x, y, w, h]) => ({ k, of: [x, y, x + w, y + h] }))], flat(2.88, 'leaf', 0.32)]
const TALE = [[13, 0, 0.5, 0.5, 0.5], [13, 0.5, 0.5, 0.5, 0.5], [13, 0, 0, 0.5, 0.5]], GODS = [[9, 0, 0.5, 0.5, 0.5], [9, 0.5, 0.5, 0.5, 0.5], [9, 0, 0, 0.5, 0.5], [9, 0.5, 0, 0.5, 0.5]]
/** Seated figures in two rows. */
const seat = (a) => [0, 1].map((r) => [0.64 + r * 1.3, 1.9 + r * 1.3, [0, 1, 2, 3].map((f) => { const q = (a + f * 2 + r * 3) % 6; return { k: 10, of: [(q % 2) / 2, 1 - (Math.floor(q / 2) + 1) / 3, (q % 2) / 2 + 0.5, 1 - Math.floor(q / 2) / 3] } })])
const TOP = [10.2, 11, [7, 7, 7, 7]], DROPS = [6.22, 8.47, [5, 5, 5, 5]], LOTUS = (a, b) => [3.5, 5.8, [a, b, a, b], 0.25]
/** The shaft between the foot and the first ring, and between the rings: how many sides, and how deep its reeds, or with `hollow` its flutes (none at its ends and under its bands). */
const low = (form, bands = []) => fluted(3.5, 5.8, 0.87, 0.845, form, bands), high = (form, bands = []) => fluted(6.22, 8.47, 0.82, 0.785, form, bands)
function fluted(y0, y1, w0, w1, form, bands) {
  const at = (y) => w0 + ((w1 - w0) * (y - y0)) / (y1 - y0), free = [], out = []; let y = y0; for (const b of bands) { free.push([y, b[0]]); y = b[1] } free.push([y, y1])
  for (const [a, b] of free) out.push([a, at(a), form, 0], [a + 0.05, at(a + 0.05), form, 0], [a + 0.09, at(a + 0.09), form, 1], [b - 0.09, at(b - 0.09), form, 1], [b - 0.05, at(b - 0.05), form, 0], [b, at(b), form, 0]); return out
}
const KINDS = [
  { cut: [FOOT(0, 1, 2, 1), LOTUS(3, 4), DROPS] },
  { cut: [...told([TALE[0], TALE[1], TALE[2], TALE[1]]), ring(4.42, 'vine'), DROPS], low: low(SIXTEEN, [[4.42, 4.78]]), flutes: 32 },
  { cut: [...told(GODS), ring(6.9, 'thin', 0.3), ring(7.5, 'dwarfs', 0.34)], low: low(ROUND), high: high(ROUND, [[6.9, 7.2], [7.5, 7.84]]), flutes: 16 },
  { cut: [...seat(0), LOTUS(4, 4), ring(7.15, 'leaf')], high: high(SIXTEEN, [[7.15, 7.51]]), flutes: 16, hollow: true },
  { cut: [FOOT(1, 0, 1, 2), ring(3.72, 'dwarfs', 0.34), ring(5.2, 'vine'), DROPS], low: low(EIGHT, [[3.72, 4.06], [5.2, 5.56]]), flutes: 0 },
  { cut: [...told([TALE[2], GODS[0], TALE[0], GODS[2]]), LOTUS(3, 3), ring(7.15, 'vine')], high: high(EIGHT, [[7.15, 7.51]]), flutes: 0 },
  { cut: [...told([GODS[3], TALE[1], GODS[1], TALE[0]]), ring(3.72, 'leaf'), ring(5.2, 'thin', 0.3), DROPS], low: low(ROUND, [[3.72, 4.08], [5.2, 5.5]]), flutes: 24 },
  { cut: [...seat(3), ring(4.42, 'dwarfs', 0.34), ring(6.5, 'creeper', 0.3), ring(7.9, 'creeper', 0.3)], low: low(SIXTEEN, [[4.42, 4.76]]), high: high(ROUND, [[6.5, 6.8], [7.9, 8.2]]), flutes: 24, hollow: true },
]
const lerp = (a, b, t) => a + (b - a) * t
/** A kind's outline, with a point at the foot and the top of everything carved on it. */
function outlineOf({ cut, low, high }) {
  const all = LINE.filter(([y]) => !(low && y > 3.5 - 1e-6 && y < 5.8 + 1e-6) && !(high && y > 6.22 - 1e-6 && y < 8.47 + 1e-6)).concat(low ?? [], high ?? []).sort((a, b) => a[0] - b[0])
  for (const y of cut.flatMap((c) => [c[0], c[1]])) { if (all.some((p) => Math.abs(p[0] - y) < 1e-6)) continue; const k = all.findIndex((p) => p[0] > y), a = all[k - 1], b = all[k], t = (y - a[0]) / (b[0] - a[0]); all.splice(k, 0, [y, a[1] + (b[1] - a[1]) * t, a[2], (a[3] ?? 0) + ((b[3] ?? 0) - (a[3] ?? 0)) * t]) }
  return all
}
/** The bare outline at a height and an angle, and the way across the light map: half true to a flat face, half to a round one. */
const shape = ({ line: LINE, flutes = 16, hollow = false }) => (j, t, a) => { const p = LINE[j], q = LINE[Math.min(LINE.length - 1, j + 1)], w = lerp(p[1], q[1], t), y = lerp(p[0], q[0], t), rib = lerp(p[3] ?? 0, q[3] ?? 0, t), cushion = y > 8.6, n = cushion ? 16 : flutes / 2, r = lerp(p[1] * form(a, p[2], p[1]), q[1] * form(a, q[2], q[1]), t) * (1 - (n ? rib * 0.05 * (hollow && !cushion ? Math.abs(Math.cos(a * n)) ** 0.7 : 1 - Math.abs(Math.cos(a * n)) ** 0.8) : 0)); return [Math.sin(a) * r, y, Math.cos(a) * r, w] }
const across = (a) => { const q = Math.round(a / (2 * Q)), b = a - q * 2 * Q; return q + 0.25 * (Math.tan(b) + b / Q) } // -.5 .. 3.5
/** Finer light where a hand reaches, coarser under the roof. */
export const fine = (y) => (y < 2.7 ? 1 : y < 5.6 ? 0.62 : 0.42)

function rows(LINE, step) { // [segment, part, height], every bend of the outline among them
  const out = []; for (let j = 0; j < LINE.length - 1; j++) { const h = LINE[j + 1][0] - LINE[j][0], n = Math.max(1, Math.round(h / step)); for (let k = 0; k < n; k++) out.push([j, k / n, LINE[j][0] + (h * k) / n]) } out.push([LINE.length - 2, 1, 11]); return out
}
/** How far along the light map each height lies: along the stone's own surface, on the corner's side of a face. */
function lengths({ line, bare }) { const R = rows(line, 0.05), t = [0]; for (let k = 1; k < R.length; k++) { const a = bare(R[k - 1][0], R[k - 1][1], 0), b = bare(R[k][0], R[k][1], 0); t.push(t[k - 1] + Math.hypot(b[1] - a[1], b[2] - a[2]) * fine(Math.min(a[1], b[1]))) } return { y: R.map((r) => r[2]), t } }
const along = ({ y: Y, t }, y) => { let lo = 0, hi = Y.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (Y[m] <= y) lo = m; else hi = m } return lerp(t[lo], t[hi], Y[hi] > Y[lo] ? (y - Y[lo]) / (Y[hi] - Y[lo]) : 0) }
/** The eight, ready to be made; `chart`: metres of light map one takes, round it and up it. */
export const PILLAR = KINDS.map((q) => { const k = { ...q, cut: [...q.cut, TOP], line: outlineOf({ ...q, cut: [...q.cut, TOP] }) }; k.bare = shape(k); k.lengths = lengths(k); k.chart = { w: 7.2, h: k.lengths.t.at(-1) }; return k })
/** One pillar. `col`, `row`: metres between points; `error`: how far the thinned stone may stray; nothing thinned when it is 0. */
export async function pillar({ col, row, error, carve = true, soft = Math.max(0.028, col * 0.8) }, kind = PILLAR[0]) {
  const { cut: CARVED, bare, line: LINE, chart: CHART } = kind, R = rows(LINE, row), at = [], near = (list, a) => list.some((b) => Math.abs(a - b) < 0.004); { const fixed = [0, 0.006, 0.013, 0.022, 0.035].flatMap((d) => [-Q + d, Q - d]).concat([-1, 1].flatMap((s) => [-0.024, -0.011, 0, 0.011, 0.024].map((d) => s * (Q / 2) + d))), n = Math.max(8, Math.round(1.7 / col)); for (let m = 0, h = (kind.flutes ?? 0) / 2; m < h; m++) for (const a of [((m + 0.5) * Math.PI) / h, ((m + 0.5) * Math.PI) / h - 0.012, ((m + 0.5) * Math.PI) / h + 0.012, (m * Math.PI) / h].map((a) => a - 2 * Q)) if (Math.abs(a) < Q && !near(fixed, a)) fixed.push(a); /* the edges and the middles of its reeds, whatever the copy */ for (let i = 0; i <= n; i++) { const a = Math.atan(lerp(-1, 1, i / n)); if (!near(fixed, a)) fixed.push(a) } at.push(...(col > 0.2 ? fixed.filter((a) => Math.abs(Math.abs(a) - Q) < 1e-9 || Math.abs(Math.abs(a) - Q + 0.022) < 1e-9 || Math.abs(Math.abs(a) - Q / 2) < 1e-9 || Math.abs(a) < 1e-9) : fixed).sort((a, b) => a - b)) }
  const p = [], n = [], tan = [], uv = [], orn = [], idx = []
  const zones = []; { const cuts = [0, ...[...CARVED].sort((a, b) => a[0] - b[0]).flatMap((c) => [c[0], c[1]]), 11]; for (let k = 0; k < cuts.length - 1; k++) if (cuts[k + 1] > cuts[k]) zones.push([cuts[k], cuts[k + 1], CARVED.find((c) => c[0] === cuts[k]) ?? null]) }
  for (let f = 0; f < 4; f++) for (const [y0, y1, cut] of zones) {
    const rs = R.filter((r) => r[2] >= y0 - 1e-6 && r[2] <= y1 + 1e-6), base = p.length / 3, laid = cut ? cut[2][f] : -1, k = laid.k ?? laid, of = laid.of
    for (const [j, t, y] of rs) for (const a of at) {
      const A = a + f * 2 * Q, e = 1e-3, q = bare(j, t, A), l = bare(j, t, A - e), r = bare(j, t, A + e), dn = t > 0 ? bare(j, t - 0.02, A) : j > 0 ? bare(j - 1, 0.8, A) : q, up = t < 0.98 ? bare(j, t + 0.02, A) : q
      const s = [r[0] - l[0], 0, r[2] - l[2]], v = [up[0] - dn[0], up[1] - dn[1], up[2] - dn[2]]; let m = [s[1] * v[2] - s[2] * v[1], s[2] * v[0] - s[0] * v[2], s[0] * v[1] - s[1] * v[0]]; const ml = Math.hypot(...m) || 1; m = m.map((x) => x / ml); const sl = Math.hypot(...s) || 1
      let u = 0, w = 0, d = 0, lean = null
      if (of) {
        // a window of a sheet: how far one is from its edges, where the stone comes back to the bare outline and a frame is left standing
        const x = laid.ring ? (a + Q) / (2 * Q) : 0.5 + Math.tan(a) / 2, z = (y - y0) / (y1 - y0), wide = 2 * q[3], tall = y1 - y0, edge = (x, z) => Math.min(1, Math.max(0, Math.min(laid.ring ? 1e9 : Math.min(x, 1 - x) * wide - 0.03, Math.min(z, 1 - z) * tall - 0.004) / (laid.ring ? 0.02 : FRAME))), ease = (e) => e * e * (3 - 2 * e)
        u = of[0] + (of[2] - of[0]) * x; w = of[1] + (of[3] - of[1]) * z; const up = laid.ring ? GROUND : 0, E = ease(edge(x, z))
        if (carve) { d = (proud(k, u, w, soft) + up) * E; if (!laid.ring) { const h = 0.004, su = (ease(edge(x + h / wide, z)) - ease(edge(x - h / wide, z))) * (-GROUND / (2 * h)), sv = (ease(edge(x, z + h / tall)) - ease(edge(x, z - h / tall))) * (-GROUND / (2 * h)); lean = [su, sv] } }
      } else if (cut) { w = (y - y0) / (y1 - y0); u = k < 3 ? 0.5 + Math.tan(a) * q[3] / 1.84 : k === 7 ? 0.5 + Math.tan(a) / 2 : (a + Q) / (2 * Q) + (cut[3] ?? 0); if (carve) { const edge = Math.min(1, (Q - Math.abs(a)) / 0.05), first = k < 3 ? 0 : k < 5 ? 3 : k; d = lerp(proud(first, u, w, soft), proud(k, u, w, soft), edge) * Math.min(1, Math.min(y - y0, y1 - y) / 0.012 + 1e-9) } } // one stone round the corner and at each end
      p.push(q[0] + m[0] * d, q[1] + m[1] * d, q[2] + m[2] * d); { const vl = Math.hypot(...v) || 1; n.push(...(lean ? ((t) => { const l = Math.hypot(...t); return t.map((x) => x / l) })(m.map((x, c) => x - (s[c] / sl) * lean[0] - (v[c] / vl) * lean[1])) : m)) } tan.push(s[0] / sl, 0, s[2] / sl); uv.push(((across(a) + 0.5 + f) / 4) * CHART.w, along(kind.lengths, y)); orn.push(u, w, k)
    }
    const c = at.length; for (let j = 0; j < rs.length - 1; j++) for (let i = 0; i < c - 1; i++) { const a = base + j * c + i; idx.push(a, a + 1, a + c + 1, a, a + c + 1, a + c) }
  }
  let I = new Uint32Array(idx)
  if (error) { await MeshoptSimplifier.ready; const A = new Float32Array((n.length / 3) * 3); A.set(n); const [J] = MeshoptSimplifier.simplifyWithAttributes(I, new Float32Array(p), 3, A, 3, [0.1, 0.1, 0.1], null, 0, error, ['ErrorAbsolute']); I = J }
  // only the points still in use
  const map = new Map(), o = { p: [], n: [], tan: [], uv: [], orn: [], i: [] }; for (const v of I) { let w = map.get(v); if (w === undefined) { map.set(v, (w = map.size)); for (const [k, src, z] of [['p', p, 3], ['n', n, 3], ['tan', tan, 3], ['uv', uv, 2], ['orn', orn, 3]]) for (let c = 0; c < z; c++) o[k].push(src[v * z + c]) } o.i.push(w) }
  return o
}
/** The same stone turned by an angle, in radians: against the sun as one looks down on it. */
export const swung = (x, z, a) => { const c = Math.cos(a), s = Math.sin(a); return [c * x + s * z, -s * x + c * z] }
/**
 * Every pillar: x, z, its turn and its kind. One side looks to the middle of the hall; which of the four differs from one to the next. The innermost ring and the
 * outermost share kinds, the one between them has others, and in each a kind comes round again only when the rest of its ring's have been: no two neighbours are alike.
 */
const RINGS = [[2, 6], [1, 3, 5, 4], [0, 7, 2, 6]]
export const STANDING = (() => { let first = 0; return P.HALL.rings.flatMap(([n], r) => { const own = Array.from({ length: n }, (_, q) => { const k = first + q, [x, z] = P.PILLARS[k]; return [x, z, ((q * 3 + Math.floor(q / 4)) % 4) * (Math.PI / 2) - P.PILLAR_TURN[k], RINGS[r][q % RINGS[r].length]] }); first += n; return own }) })()
export const turned = swung
/**
 * Stones that stand many times in one room, drawn from one model, finer the nearer they are (light.mjs, src/stone/engine/carved.ts). For every kind:
 *   chart: metres of light map one takes; make({ col, row, error, carve }): the stone about its own axis, `carve` false without its sunk relief;
 *   sheets: which of TILE it lays on; lo, hi: its box; standing: x, z and the turn in radians. A room's own file exports the like, and geometry.mjs hands them on as Z.repeats.
 */
export const REPEATS = PILLAR.map((q, k) => ({ name: `pillar${k}-`, chart: q.chart, make: (o) => pillar(o, q), sheets: [...new Set(q.cut.flatMap((c) => c[2].map((l) => l.k ?? l)))], lo: [-1.7, 0, -1.7], hi: [1.7, 11, 1.7], standing: STANDING.filter((s) => s[3] === k).map((s) => s.slice(0, 3)) }))
