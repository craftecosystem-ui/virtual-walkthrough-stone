/**
 * The mountain as weather leaves sandstone: beds a stride to twice a man's height thick, each ending in an upright broken face with a worn tread over it, blocks parted by two families of
 * joints and set back each by itself, clefts where a joint has opened, and on the steep sides blocks standing out over hollows. The plan's own skin (plan.ts, mountainY) says where the
 * mountain lies and stays as it is wherever a wall ends on it; away from every opening its points are pushed from there (land.mjs, mountain()).
 */
import * as P from '../../../src/stone/world/plan.ts'
import { hash, smooth } from './vec.mjs'

const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const h2 = (i, j, k = 0) => { const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s) }
const noise = (x, z, k = 0) => { const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return mix(mix(h2(i, j, k), h2(i + 1, j, k), a), mix(h2(i, j + 1, k), h2(i + 1, j + 1, k), a), b) }

/** The plan's skin, straight between its corners a metre apart, as plain.ts lays it. */
const tops = new Map(), top = (i, j) => { const k = i * 4096 + j; let y = tops.get(k); if (y === undefined) tops.set(k, (y = P.mountainY(i, j))); return y }
const H = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = top(i, j), b = top(i + 1, j + 1); return u >= v ? a + u * (top(i + 1, j) - a) + v * (b - top(i + 1, j)) : a + v * (top(i, j + 1) - a) + u * (b - top(i, j + 1)) }

/** The beds from below upwards: thick massive ones and packs of thin ones. */
const BEDS = (() => { const o = [-60]; let k = 0; while (o.at(-1) < 120) { const thin = hash(Math.floor(k / 4) * 5.3 + 2) < 0.4; o.push(o.at(-1) + (thin ? 0.55 + 0.6 * hash(k * 3.1) : 1.5 + 2.2 * hash(k * 7.7) ** 1.4)); k++ } return o })()
const bedOf = (y) => { let a = 0, b = BEDS.length - 2; while (a < b) { const m = (a + b + 1) >> 1; if (BEDS[m] <= y) a = m; else b = m - 1 } return a }

/** How far the nearest place under the open sky is, up to 8 m; asked for metre by metre and drawn between. */
const known = new Map(), PADS = [0.6, 1.2, 2, 3, 4.2, 5.6, 8]
function clear(i, j) { const k = i * 4096 + j; let d = known.get(k); if (d === undefined) { let a = 0, b = PADS.length; while (a < b) { const m = (a + b) >> 1; if (P.underSky(i, j, PADS[m])) b = m; else a = m + 1 } known.set(k, (d = a ? PADS[a - 1] : 0)) } return d }
function open(x, z) { const i = Math.floor(x), j = Math.floor(z), a = x - i, b = z - j; return mix(mix(clear(i, j), clear(i + 1, j), a), mix(clear(i, j + 1), clear(i + 1, j + 1), a), b) }

const F = P.FALL, T = P.RIM, C = P.COUNTRY
/** The strip beside the water that has crags of its own (rooms/brow.mjs). */
const crags = (x, z) => Math.min(smooth(27, 19, Math.abs(x)), smooth(F.z + 9, F.z + 5, z), smooth(F.z - 64, F.z - 58, z))
/** How much of it a place takes: none beside an opening, on the terrace and where the wide country begins. */
export function wild(x, z) {
  const edge = Math.min(148 - Math.abs(x), z - (C.z0 - 6), 158 - z); if (edge < 1) return 0
  const t = Math.hypot(Math.max(T.x0 - x, x - T.x1, 0), Math.max(T.z0 - z, z - T.z1, 0)); if (t < 1.6) return 0
  const o = open(x, z); return o < 0.9 ? 0 : smooth(0.9, 5, o) * smooth(1.6, 5, t) * smooth(1, 14, edge) * (1 - crags(x, z))
}
/** Which block between the joints a place belongs to, and how near its edges are: two families of joints, neither quite straight. */
function block(x, z, size, k) {
  const wx = x + 2.2 * (noise(x * 0.09, z * 0.09, k) - 0.5) * size * 0.4, wz = z + 2.2 * (noise(x * 0.09 + 7, z * 0.09, k) - 0.5) * size * 0.4, u = (wx * 0.89 + wz * 0.45) / size, v0 = (wz * 0.93 - wx * 0.37) / (size * 0.72), i = Math.floor(u), v = v0 + 0.6 * h2(i, 3, k), j = Math.floor(v)
  return [h2(i, j, k), Math.min(u - i, i + 1 - u) * size, Math.min(v - j, j + 1 - v) * size * 0.72]
}
/** How much higher (or lower) than the plan's skin the weathered one lies. Never more than 0.75 m into the rock: there are rooms beneath. */
export function skin(x, z) {
  const m = wild(x, z); if (m === 0) return 0
  const h = H(x, z), e = 1.4, s = Math.hypot(H(x + e, z) - H(x - e, z), H(x, z + e) - H(x, z - e)) / (2 * e), big = noise(x * 0.021 + 60, z * 0.021, 17), split = smooth(0.5, 0.68, noise(x * 0.05 + 80, z * 0.05, 19)), [b1, e1, e2] = big > 0.5 ? block(x, z, 9.5, 1) : block(x, z, 5.6, 3), [b2, e3, e4] = block(x, z, 2.3, 2), dip = 0.022 * x - 0.014 * z + 2.4 * (noise(x * 0.012, z * 0.012, 5) - 0.5)
  // the bed it lies in, as each block has it: one still has the next bed on it, its neighbour has lost it
  // on a steep side a block stands out or back by up to a metre and a half, which there is a matter of height too; and whole buttresses do
  const steep = smooth(0.8, 2, s) * Math.min(s, 6), rough = noise(x * 0.5, z * 0.5, 9) - 0.5, y = h + dip + steep * (2.2 * (b1 - 0.45) + 2.6 * (noise(x * 0.085, z * 0.085, 23) - 0.45)) + 1.3 * (b1 - 0.5) + 0.6 * split * (b2 - 0.5) + 0.3 * rough, k = bedOf(y), b = BEDS[k], t = BEDS[k + 1] - b, f = (y - b) / t
  // a tread, an upright face, the next tread; here a bed stands clean, there it has gone to rubble and only slopes
  const crisp = smooth(0.3, 0.5, noise(x * 0.04 + 3, z * 0.04, 11) + 0.2 * (hash(k * 9.1) - 0.5)), w = clamp((0.3 * Math.max(s, 0.05)) / t, 0.02, 0.3), at = 0.28, up = f < at ? 0.07 * (f / at) : f > at + w ? 0.93 + (0.07 * (f - at - w)) / (1 - at - w) : 0.07 + 0.86 * ((f - at) / w)
  const deep = noise(x * 0.03 + 40, z * 0.03, 13), cleft = Math.exp(-((Math.min(e1, e2) / (0.22 + 0.5 * smooth(0.55, 0.8, deep))) ** 2)) * (0.3 * split + 1.7 * smooth(0.55, 0.8, deep)) + 0.14 * split * Math.exp(-((Math.min(e3, e4) / 0.16) ** 2))
  const bed = b - dip + up * t, rubble = y - dip + 0.25 + 0.7 * split * (b2 - 0.5) + 0.5 * rough
  // no needles: nothing rises much over the ground a few steps uphill
  const crest = steep ? Math.max(h, H(x + 2.6, z), H(x - 2.6, z), H(x, z + 2.6), H(x, z - 2.6)) + 1.6 + 1.2 * b1 : 1e9
  return Math.max(-0.75 - 0.8 * steep, Math.min(crest, mix(rubble, bed, crisp)) + 0.14 * (noise(x * 1.7, z * 1.7, 15) - 0.5) - cleft - h) * m
}
/** How high the weathered skin lies over a place, for what stands on it. */
export const skinAt = (x, z) => H(x, z) + skin(x, z)
