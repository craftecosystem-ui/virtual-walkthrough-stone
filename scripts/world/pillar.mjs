/**
 * The hall's pillar: square foot, eight-sided and round shaft, ribbed cushion, spreading bracket. It is modelled once, with every edge worn round,
 * and stands 88 times (24 of them half sunk in the walls), turned so that neighbours show different faces. The carving comes from relief.py: its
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
// cuts.py: five bands, four dancers, the irises, a quarter of a shaft, two railings, a temple door's company, the wheel of the law, upright strips for square pillars
;[[2.56, 0.64], [1.32, 1.1], [0.62, 1.44], [0.34, 1.2], [1.6, 0.44], [1.5, 1.7], [1.5, 1.4], [1.12, 2.4]].forEach((s, k) => { TILE[20 + k] = [...s, 'cuts.py'] })
/** In place of a sheet: a slab laid by itself, and the marks of the tools (shaders.ts says what the place on it means then). */
export const SLAB = 1000, MARKS = 1001
/** Draws those of these sheets that are not there yet: python <script> <folder> 1024 <numbers>. For whoever needs their heights or their pictures. */
export function drawn(list) {
  const by = new Map(); for (const k of list) if (!['png', 'u16'].every((e) => fs.existsSync(path.join(RELIEFS, `relief-${k}.${e}`)))) { const f = TILE[k][2] ?? 'relief.py'; by.set(f, [...(by.get(f) ?? []), k]) }
  fs.mkdirSync(RELIEFS, { recursive: true }); for (const [f, ks] of by) execFileSync(process.platform === 'win32' ? 'python' : 'python3', [path.join(import.meta.dirname, f), RELIEFS, '1024', ks.join()], { stdio: 'inherit' })
}
const LOW = -0.12, HIGH = 0.06, N = 512, sheets = new Map()
/** Metres the stone stands proud at a place of a sheet (u to the right, v up, 0..1), averaged over r metres either way, so that a mesh is only asked for what its points can follow. */
export function proud(k, u, v, r = 0) {
  if (!r) return spot(k, u, v)
  const n = 3, [w, h] = TILE[k]; let s = 0, t = 0; for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const g = Math.exp(-(i * i + j * j) / (n * n) * 2); s += g * spot(k, u + (i / n) * (r / w), Math.min(1, Math.max(0, v + (j / n) * (r / h)))); t += g } return s / t
}
/** The same at one point; nought when the sheets have not been drawn. */
function spot(k, u, v) {
  if (!sheets.has(k)) { const f = path.join(RELIEFS, `relief-${k}.u16`); sheets.set(k, fs.existsSync(f) ? new Uint16Array(new Uint8Array(fs.readFileSync(f)).buffer) : null) }
  const d = sheets.get(k); if (!d) return 0
  const x = (((u % 1) + 1) % 1) * N - 0.5, y = Math.min(N - 1.001, Math.max(0, (1 - v) * N - 0.5)), i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, g = (p, q) => d[(j + q) * N + ((i + p + N) % N)]
  return LOW + (((g(0, 0) * (1 - a) + g(1, 0) * a) * (1 - b) + (g(0, 1) * (1 - a) + g(1, 1) * a) * b) / 65535) * (HIGH - LOW)
}

const Q = Math.PI / 4
/** Distance from the axis to the outline of an n-sided form of half-width 1 at this angle, its corners rounded by c. */
const sides = (n, a, c) => { const h = Math.PI / n, b = Math.abs(((((a + h) % (2 * h)) + 2 * h) % (2 * h)) - h), l = Math.atan((1 - c) * Math.tan(h)); if (b <= l) return 1 / Math.cos(b); const D = (1 - c) / Math.cos(h), d = h - b; return D * Math.cos(d) + Math.sqrt(Math.max(0, c * c - (D * Math.sin(d)) ** 2)) }
const SQUARE = 0, EIGHT = 1, ROUND = 2
/** height, half-width, form, ribs. The outside is that of the pillar it replaces, so nobody walks differently. */
const LINE = [
  [0, 1.05, 0], [0.26, 1.05, 0], [0.285, 1.04, 0], [0.30, 1.0, 0], [0.315, 0.985, 0], [0.33, 1.0, 0], [0.36, 1.02, 0], [0.39, 1.018, 0], [0.42, 0.99, 0], [0.435, 0.955, 0], [0.45, 0.935, 0], [0.50, 0.932, 0], [0.515, 0.95, 0], [0.55, 0.955, 0], [0.585, 0.95, 0], [0.60, 0.92, 0], [0.62, 0.92, 0],
  [3.22, 0.92, 0], [3.24, 0.95, 0], [3.27, 0.958, 0], [3.31, 0.95, 0], [3.33, 0.925, 0], [3.35, 0.90, 0], [3.47, 0.872, 1], [3.50, 0.87, 1],
  [5.80, 0.845, 1], [5.82, 0.85, 1], [5.84, 0.885, 2], [5.87, 0.92, 2], [5.91, 0.935, 2], [5.95, 0.92, 2], [5.98, 0.885, 2], [6.00, 0.862, 2], [6.05, 0.855, 2], [6.07, 0.872, 2], [6.10, 0.88, 2], [6.13, 0.872, 2], [6.15, 0.845, 2], [6.18, 0.825, 2], [6.22, 0.82, 2],
  [8.47, 0.785, 2], [8.49, 0.80, 2], [8.52, 0.835, 2], [8.56, 0.85, 2], [8.60, 0.835, 2], [8.63, 0.80, 2], [8.67, 0.79, 2, 0.2], [8.72, 0.87, 2, 1], [8.80, 0.97, 2, 1], [8.90, 1.045, 2, 1], [8.99, 1.07, 2, 1], [9.08, 1.045, 2, 1], [9.17, 0.97, 2, 1], [9.24, 0.88, 2, 0.6], [9.27, 0.86, 2, 0], [9.33, 0.87, 2],
  [9.36, 0.93, 2], [9.40, 1.06, 0], [9.43, 1.10, 0], [9.58, 1.12, 0], [9.60, 1.13, 0], [9.62, 1.20, 0], [9.65, 1.23, 0], [9.80, 1.23, 0], [9.83, 1.225, 0], [9.86, 1.215, 0], [9.92, 1.23, 0], [9.99, 1.28, 0], [10.05, 1.36, 0], [10.10, 1.46, 0], [10.13, 1.53, 0], [10.16, 1.556, 0], [10.20, 1.56, 0], [11, 1.56, 0]]
const form = (a, k, w) => (k === SQUARE ? sides(4, a, 0.028 / w) : k === EIGHT ? sides(8, a, 0.024 / w) : 1)
/** Where the carving lies: from, to, sheets of the four faces, a quarter shift for the eight-sided part. */
const CARVED = [[0.62, 3.22, [0, 1, 2, 1], 0], [3.5, 5.8, [3, 4, 3, 4], 0.25], [6.22, 8.47, [5, 5, 5, 5], 0], [10.2, 11, [7, 7, 7, 7], 0]]
const lerp = (a, b, t) => a + (b - a) * t
/** The bare outline at a height and an angle, and the way across the light map: half true to a flat face, half to a round one. */
function bare(j, t, a) { const p = LINE[j], q = LINE[Math.min(LINE.length - 1, j + 1)], w = lerp(p[1], q[1], t), y = lerp(p[0], q[0], t), rib = lerp(p[3] ?? 0, q[3] ?? 0, t), r = lerp(p[1] * form(a, p[2], p[1]), q[1] * form(a, q[2], q[1]), t) * (1 - rib * 0.05 * (1 - Math.abs(Math.cos(a * 16)) ** 0.8)); return [Math.sin(a) * r, y, Math.cos(a) * r, w] }
const across = (a) => { const q = Math.round(a / (2 * Q)), b = a - q * 2 * Q; return q + 0.25 * (Math.tan(b) + b / Q) } // -.5 .. 3.5
/** Finer light where a hand reaches, coarser under the roof. */
export const fine = (y) => (y < 2.7 ? 1 : y < 5.6 ? 0.62 : 0.42)

function rows(step) { // [segment, part, height], every bend of the outline among them
  const out = []; for (let j = 0; j < LINE.length - 1; j++) { const h = LINE[j + 1][0] - LINE[j][0], n = Math.max(1, Math.round(h / step)); for (let k = 0; k < n; k++) out.push([j, k / n, LINE[j][0] + (h * k) / n]) } out.push([LINE.length - 2, 1, 11]); return out
}
/** How far along the light map each height lies: along the stone's own surface, on the corner's side of a face. */
const LENGTH = (() => { const R = rows(0.05), t = [0]; for (let k = 1; k < R.length; k++) { const a = bare(R[k - 1][0], R[k - 1][1], 0), b = bare(R[k][0], R[k][1], 0); t.push(t[k - 1] + Math.hypot(b[1] - a[1], b[2] - a[2]) * fine(Math.min(a[1], b[1]))) } return { y: R.map((r) => r[2]), t } })()
const along = (y) => { const { y: Y, t } = LENGTH; let lo = 0, hi = Y.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (Y[m] <= y) lo = m; else hi = m } return lerp(t[lo], t[hi], Y[hi] > Y[lo] ? (y - Y[lo]) / (Y[hi] - Y[lo]) : 0) }
/** Metres of light map a pillar takes: round it, and up it. */
export const CHART = { w: 7.2, h: LENGTH.t.at(-1) }

/** One pillar. `col`, `row`: metres between points; `error`: how far the thinned stone may stray; nothing thinned when it is 0. */
export async function pillar({ col, row, error, carve = true, soft = Math.max(0.028, col * 0.8) }) {
  const R = rows(row), at = [], near = (list, a) => list.some((b) => Math.abs(a - b) < 0.004); { const fixed = [0, 0.006, 0.013, 0.022, 0.035].flatMap((d) => [-Q + d, Q - d]).concat([-1, 1].flatMap((s) => [-0.024, -0.011, 0, 0.011, 0.024].map((d) => s * (Q / 2) + d))), n = Math.max(8, Math.round(1.7 / col)); for (let i = 0; i <= n; i++) { const a = Math.atan(lerp(-1, 1, i / n)); if (!near(fixed, a)) fixed.push(a) } at.push(...(col > 0.2 ? fixed.filter((a) => Math.abs(Math.abs(a) - Q) < 1e-9 || Math.abs(Math.abs(a) - Q + 0.022) < 1e-9 || Math.abs(Math.abs(a) - Q / 2) < 1e-9 || Math.abs(a) < 1e-9) : fixed).sort((a, b) => a - b)) }
  const p = [], n = [], tan = [], uv = [], orn = [], idx = []
  const zones = []; { const cuts = [0, ...CARVED.flatMap((c) => [c[0], c[1]]), 11]; for (let k = 0; k < cuts.length - 1; k++) if (cuts[k + 1] > cuts[k]) zones.push([cuts[k], cuts[k + 1], CARVED.find((c) => c[0] === cuts[k]) ?? null]) }
  for (let f = 0; f < 4; f++) for (const [y0, y1, cut] of zones) {
    const rs = R.filter((r) => r[2] >= y0 - 1e-6 && r[2] <= y1 + 1e-6), base = p.length / 3, k = cut ? cut[2][f] : -1
    for (const [j, t, y] of rs) for (const a of at) {
      const A = a + f * 2 * Q, e = 1e-3, q = bare(j, t, A), l = bare(j, t, A - e), r = bare(j, t, A + e), dn = t > 0 ? bare(j, t - 0.02, A) : j > 0 ? bare(j - 1, 0.8, A) : q, up = t < 0.98 ? bare(j, t + 0.02, A) : q
      const s = [r[0] - l[0], 0, r[2] - l[2]], v = [up[0] - dn[0], up[1] - dn[1], up[2] - dn[2]]; let m = [s[1] * v[2] - s[2] * v[1], s[2] * v[0] - s[0] * v[2], s[0] * v[1] - s[1] * v[0]]; const ml = Math.hypot(...m) || 1; m = m.map((x) => x / ml); const sl = Math.hypot(...s) || 1
      let u = 0, w = 0, d = 0
      if (cut) { w = (y - y0) / (y1 - y0); u = k < 3 ? 0.5 + Math.tan(a) * q[3] / 1.84 : k === 7 ? 0.5 + Math.tan(a) / 2 : (a + Q) / (2 * Q) + cut[3]; if (carve) { const edge = Math.min(1, (Q - Math.abs(a)) / 0.05), first = k < 3 ? 0 : k < 5 ? 3 : k; d = lerp(proud(first, u, w, soft), proud(k, u, w, soft), edge) * Math.min(1, Math.min(y - y0, y1 - y) / 0.012 + 1e-9) } } // one stone round the corner and at each end
      p.push(q[0] + m[0] * d, q[1] + m[1] * d, q[2] + m[2] * d); n.push(...m); tan.push(s[0] / sl, 0, s[2] / sl); uv.push(((across(a) + 0.5 + f) / 4) * CHART.w, along(y)); orn.push(u, w, k)
    }
    const c = at.length; for (let j = 0; j < rs.length - 1; j++) for (let i = 0; i < c - 1; i++) { const a = base + j * c + i; idx.push(a, a + 1, a + c + 1, a, a + c + 1, a + c) }
  }
  let I = new Uint32Array(idx)
  if (error) { await MeshoptSimplifier.ready; const A = new Float32Array((n.length / 3) * 3); A.set(n); const [J] = MeshoptSimplifier.simplifyWithAttributes(I, new Float32Array(p), 3, A, 3, [0.02, 0.02, 0.02], null, 0, error, ['ErrorAbsolute']); I = J }
  // only the points still in use
  const map = new Map(), o = { p: [], n: [], tan: [], uv: [], orn: [], i: [] }; for (const v of I) { let w = map.get(v); if (w === undefined) { map.set(v, (w = map.size)); for (const [k, src, z] of [['p', p, 3], ['n', n, 3], ['tan', tan, 3], ['uv', uv, 2], ['orn', orn, 3]]) for (let c = 0; c < z; c++) o[k].push(src[v * z + c]) } o.i.push(w) }
  return o
}
/** Every pillar and half pillar: x, z, quarter turns. The last 24 stand in the walls, under the ends of the beams and between the doors. */
export const STANDING = (() => { const h = P.HALL, s = 0.805 /* the wall cuts them just outside the small columns of their side faces */, out = P.PILLARS.map(([x, z], k) => [x, z, (k * 7 + Math.floor(k / 8) * 3) % 4]); let k = 0
  for (const e of [-1, 1]) for (let j = 0; j < 8; j++) { const z = h.z0 - 6 - j * h.pitch; if (!P.JALI.z.some((q) => Math.abs(q - z) < 3.5)) out.push([e * (h.x + s), z, k++ % 4]) }
  for (const z of [h.z0 + s, h.z1 - s]) for (const e of [-1, 1]) for (const x of [9, 15, 21]) out.push([e * x, z, (k++ * 3) % 4]); return out })()
export const turned = (x, z, q) => { const c = [1, 0, -1, 0][q], s = [0, 1, 0, -1][q]; return [c * x + s * z, -s * x + c * z] }
/** The same turn by any angle, in radians. */
export const swung = (x, z, a) => { const c = Math.cos(a), s = Math.sin(a); return [c * x + s * z, -s * x + c * z] }
/**
 * Stones that stand many times in one room, drawn from one model, finer the nearer they are (light.mjs, src/stone/engine/carved.ts). For every kind:
 *   chart: metres of light map one takes; make({ col, row, error, carve }): the stone about its own axis, `carve` false without its sunk relief;
 *   sheets: which of TILE it lays on; lo, hi: its box; standing: x, z and the turn in radians. A room's own file exports the like, and geometry.mjs hands them on as Z.repeats.
 */
export const REPEATS = [{ name: 'pillar', chart: CHART, make: pillar, sheets: [0, 1, 2, 3, 4, 5, 7], lo: [-1.7, 0, -1.7], hi: [1.7, 11, 1.7], standing: STANDING.map(([x, z, q]) => [x, z, (q * Math.PI) / 2]) }]
