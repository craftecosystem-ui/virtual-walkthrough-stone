/**
 * The mountain as weather leaves sandstone: beds a stride to twice a man's height thick, each ending in an upright broken face with a worn tread over it, blocks parted by two families of
 * joints and set back each by itself, clefts where a joint has opened, and on the steep sides blocks standing out over hollows. The plan's own skin (plan.ts, mountainY) says where the
 * mountain lies and stays as it is wherever a wall ends on it; away from every opening its points are pushed from there (land.mjs, mountain()).
 */
import * as P from '../../../src/stone/world/plan.ts'
import { h2, hash, noise, smooth } from './vec.mjs'

const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v))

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
/** How much of it a place takes: none beside an opening (and soon after it on the cliff beside the fall), on the terrace and where the wide country begins. */
export function wild(x, z) {
  const edge = Math.min(148 - Math.abs(x), z - (C.z0 - 6), 158 - z); if (edge < 1) return 0
  const t = Math.hypot(Math.max(T.x0 - x, x - T.x1, 0), Math.max(T.z0 - z, z - T.z1, 0)); if (t < 1.6) return 0
  const o = open(x, z); return o < 0.9 ? 0 : smooth(0.9, Math.abs(x) < 30 && Math.abs(z - F.z + 28) < 36 ? 2.2 : 3, o) * smooth(1.6, 3, t) * smooth(1, 14, edge)
}
/** Which block between the joints a place belongs to, and how near its edges are: two families of joints, neither quite straight. */
function block(x, z, size, k) {
  const wx = x + 2.2 * (noise(x * 0.09, z * 0.09, k) - 0.5) * size * 0.4, wz = z + 2.2 * (noise(x * 0.09 + 7, z * 0.09, k) - 0.5) * size * 0.4, u = (wx * 0.89 + wz * 0.45) / size, v0 = (wz * 0.93 - wx * 0.37) / (size * 0.72), i = Math.floor(u), v = v0 + 0.6 * h2(i, 3, k), j = Math.floor(v)
  return [h2(i, j, k), Math.min(u - i, i + 1 - u) * size, Math.min(v - j, j + 1 - v) * size * 0.72]
}
/** Before the look-out and along the terrace's side towards the court no rock rises into the view: how high it may stand there. */
export function brink(x, z) {
  const L = P.LOOKOUT; if (x < -8 || x > T.x1 || z < 20 || z > T.z0 + 0.4) return 1e9
  const a = Math.max(Math.abs(x - L.x) - L.half, 0), b = Math.max(L.z - z, 0); return a < 0.9 && b === 0 ? T.y - 0.4 : Math.abs(x - L.x) < L.half + 1.7 * b ? T.y + 0.1 - 0.9 * b : T.y - 0.05
}
/** How much higher (or lower) than the plan's skin the weathered one lies. Never more than 0.75 m into the rock: there are rooms beneath. */
export function skin(x, z) { const s = whole(x, z), w = dug(x, z); return w ? s + (Math.min(s, 0.12) - s) * w : s }
/** To the right of the first steps a block would hang there like a cloth, folded and hollow, just where everybody begins: it has long broken up, and what is left of it lies there in measured boulders (scatter.mjs). 0 to 1. */
export const dug = (x, z) => smooth(3.5, 2.3, Math.hypot((x - 8.3) / 1.25, z - 124.4))
function whole(x, z) { const s = firm(x, z), top = brink(x, z); return top > 1e8 ? s : Math.min(s, Math.max(-0.75, top - H(x, z))) }
/** The weathered skin without what no rock holds: a blade or a needle thinner than some seventy centimetres has fallen long ago. On a grid as fine as a hand's length and a half each place takes the highest of the lowest round it, which leaves broad blocks and beds as they are, with their edges sat off. */
const FINE = 0.34, raws = new Map(), firms = new Map(), kept = (map, i, j, f) => { const k = (i + 4096) * 8192 + j + 4096; let y = map.get(k); if (y === undefined) map.set(k, (y = f())); return y }
const around = (i, j, f, pick) => { let o = f(i, j); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (a || b) o = pick(o, f(i + a, j + b)); return o }
const rawAt = (i, j) => kept(raws, i, j, () => H(i * FINE, j * FINE) + weathered(i * FINE, j * FINE)), least = new Map(), leastAt = (i, j) => kept(least, i, j, () => around(i, j, rawAt, Math.min)), firmAt = (i, j) => kept(firms, i, j, () => around(i, j, leastAt, Math.max))
function firm(x, z) {
  const m = wild(x, z); if (m === 0) return 0
  const i = Math.floor(x / FINE), j = Math.floor(z / FINE), a = x / FINE - i, b = z / FINE - j; return (mix(mix(firmAt(i, j), firmAt(i + 1, j), a), mix(firmAt(i, j + 1), firmAt(i + 1, j + 1), a), b) - H(x, z)) * Math.min(1, m * 8)
}
/** Metres from the way in: the path in the sand and the first of the Cleft, which everybody walks and sees first. */
export function fromWay(x, z) { const q = clamp(z, 100, 146); return Math.max(0, Math.hypot(x - P.cleftX(q), z - q) - P.cleftHalf(Math.min(q, P.CLEFT.z0))) }
/** How far the stone of an upright face stands out at a place, in metres: bed for bed, block for block, with hollowed seams between the beds. */
export function standing(x, y, z) {
  const l = y + 0.022 * x - 0.014 * z + 2.4 * (noise(x * 0.012, z * 0.012, 5) - 0.5) + 0.25 * (noise(x * 0.22, z * 0.22, 27) - 0.5), k = bedOf(l), t = BEDS[k + 1] - BEDS[k], f = (l - BEDS[k]) / t
  const [b, e1, e2] = block(x + 3.1 * hash(k * 2.3), z + 2.7 * hash(k * 4.9), 1.9 + 1.5 * t, 40 + (k % 7)), joint = Math.exp(-((Math.min(e1, e2) / 0.32) ** 2)), worn = smooth(0.35, 0.65, noise(x * 0.09 + 11, (z + y) * 0.09, 28)), big = smooth(0.5, 1.3, t)
  // a hard bed stands out with a sharp upper edge, under it the soft one is eaten away; its blocks have parted along the joints, and here and there one is gone
  return 1.15 * big * (hash(k * 6.7 + 1) - 0.5) + 0.62 * (b - 0.5) - (b > 0.8 ? 0.6 * big : 0) - 0.62 * big * smooth(0.42, 0.05, f * t) - 0.42 * joint * (1 - 0.5 * worn) - 0.12 * smooth(0.16, 0, (1 - f) * t) * worn + 0.4 * (noise(x * 0.42 + z * 0.17, y * 0.6 + z * 0.4, 29) - 0.5) + 0.16 * (noise(x * 1.3 + z * 0.7, y * 1.9 - z * 0.6, 30) - 0.5)
}
function weathered(x, z) {
  const m = wild(x, z); if (m === 0) return 0
  const h = H(x, z), e = 1.4, s = Math.hypot(H(x + e, z) - H(x - e, z), H(x, z + e) - H(x, z - e)) / (2 * e), big = noise(x * 0.021 + 60, z * 0.021, 17), split = smooth(0.5, 0.68, noise(x * 0.05 + 80, z * 0.05, 19)), [b1, e1, e2] = big > 0.5 ? block(x, z, 9.5, 1) : block(x, z, 5.6, 3), [b2, e3, e4] = block(x, z, 2.3, 2), dip = 0.022 * x - 0.014 * z + 2.4 * (noise(x * 0.012, z * 0.012, 5) - 0.5)
  // the bed it lies in, as each block has it: one still has the next bed on it, its neighbour has lost it
  // on a steep side a block stands out or back by up to a metre and a half, which there is a matter of height too; and whole buttresses do
  const steep = smooth(0.8, 2, s) * Math.min(s, 6), rough = noise(x * 0.5, z * 0.5, 9) - 0.5, y = h + dip + steep * (2.2 * (b1 - 0.45) + 2.6 * (noise(x * 0.085, z * 0.085, 23) - 0.45)) + 1.3 * (b1 - 0.5) + 0.2 * split * (b2 - 0.5) + 0.3 * rough, k = bedOf(y), b = BEDS[k], t = BEDS[k + 1] - b, f = (y - b) / t
  // a tread, an upright face, the next tread; here a bed stands clean, there it has gone to rubble and only slopes
  const crisp = Math.max(0.75 * smooth(0.6, 1.1, s), smooth(0.3, 0.5, noise(x * 0.04 + 3, z * 0.04, 11) + 0.2 * (hash(k * 9.1) - 0.5))), w = clamp((0.3 * Math.max(s, 0.05)) / t, 0.02, 0.3), at = 0.28, up = f < at ? 0.07 * (f / at) : f > at + w ? 0.93 + (0.07 * (f - at - w)) / (1 - at - w) : 0.07 + 0.86 * ((f - at) / w)
  const deep = noise(x * 0.03 + 40, z * 0.03, 13), cleft = Math.exp(-((Math.min(e1, e2) / (0.5 + 0.5 * smooth(0.55, 0.8, deep))) ** 2)) * (0.3 * split + 0.95 * smooth(0.55, 0.8, deep)) + 0.1 * split * Math.exp(-((Math.min(e3, e4) / 0.3) ** 2))
  const bed = b - dip + up * t, rubble = y - dip + 0.25 + 0.35 * split * (b2 - 0.5) + 0.5 * rough
  // no needles: nothing rises much over the ground a few steps uphill
  const crest = steep ? Math.max(h, H(x + 2.6, z), H(x - 2.6, z), H(x, z + 2.6), H(x, z - 2.6)) + 1.6 + 1.2 * b1 : 1e9
  return Math.max(-0.75 - 0.8 * steep, Math.min(crest, mix(rubble, bed, crisp)) + 0.14 * (noise(x * 1.7, z * 1.7, 15) - 0.5) - cleft - h) * m
}
/**
 * How much of the old crust a point of stone has, 0 to 1: bleached above, dark with varnish on its faces, where weather has always been at it; none in the red rock the masons cut into.
 * The mountain loses it towards every opening, a wall under the open sky gains it in the last metres below the edge.
 */
export function rind(m, x, y, z) {
  if (m === 11) return 1
  if (m === 10) return smooth(0.3, 4.2, open(x, z) + 3.4 * (noise(x * 0.31, z * 0.31, 70) - 0.5) + 1.3 * (noise(x * 0.9, z * 0.9, 71) - 0.5))
  return (m === 0 || m === 12) && Math.abs(x) < 190 && open(x, z) < 1.2 ? 0.92 * smooth(3.6, 0.3, H(x, z) - y + 1.6 * (noise(x * 0.6 + z * 0.4, y * 0.5, 73) - 0.5)) : 0
}
/** The colour of rock with so much crust as the engine draws it (shaders.ts, `crusted`), for pictures without it. ny: how level it lies. */
export function dye(c, r, ny, x, y, z, land) {
  const st = smooth(0.9, 0.62, ny), w = x + z, band = noise(y * 0.9, 3, 75), run = smooth(0.46, 0.74, noise(w * 0.55, y * 0.05, 77) * 0.65 + noise(w * 1.7, y * 0.08, 79) * 0.35) * st, sand = (1 - st) * smooth(0.45, 0.65, noise(x * 0.16, z * 0.16, 81)), o = [[0.26, 0.35, 0.255, 0.31, 0.07], [0.116, 0.176, 0.168, 0.186, 0.047], [0.066, 0.104, 0.122, 0.116, 0.042]]
  return c.map((v, k) => { const [a, b, bleach, dust, dark] = o[k]; let q = mix(mix(bleach, dust, sand), mix(a, b, band), st); q = mix(q, dark, run * 0.82); return mix(land ? a : v, q, r) })
}
/** How high the weathered skin lies over a place, for what stands on it. */
export const skinAt = (x, z) => H(x, z) + skin(x, z)
/** The same before the block by the first steps broke up. */
export const skinWas = (x, z) => H(x, z) + whole(x, z)
