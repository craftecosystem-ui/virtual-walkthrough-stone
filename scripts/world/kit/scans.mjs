/** What was taken from the scans (scripts/world/scans.py): where each piece lies on its sheet, how large it is, and how it stands in a wall. */
import fs from 'node:fs'
import path from 'node:path'
import { drawn, proud } from '../pillar.mjs'
import { add, hash } from './vec.mjs'

const WHERE = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, '../data/scans/where.json'), 'utf8')), GROUND = 0.114
export const STANDING_ONES = ['shiva', 'mother', 'dancer-a', 'harihara', 'vishnu', 'half', 'dancer-b', 'dancer-g'], SEATED = ['yogini', 'ganesha-h', 'uma', 'teacher', 'ganesha-j', 'earth', 'rahu', 'steles', 'nandi'], STORIES = ['departure', 'birth', 'rail', 'fight']
/** Bands drawn for this museum, no scans: sheet, place on it, metres. Their ground lies at nought, and their edges are sharper than those of the scans. */
const OWN = { 'stair-a': [49, 0, 0.006, 1, 0.494, 1.6, 0.39], 'stair-b': [49, 0, 0.506, 1, 0.994, 1.6, 0.39] }
let ready = false
/** Sheet, place on it, size in metres, and how far the stone stands before its ground at a place of the sheet. The sheets are drawn when a height is first asked for, not when a room is only read in. */
export const heightOf = (name) => { if (OWN[name]) { const [k, u0, v0, u1, v1, w, h] = OWN[name]; return { k, u0, v0, u1, v1, w, h, lift: (u, v, r = 0.02) => proud(k, u, v, r * 0.4) } } const q = WHERE[name]; if (!q) throw new Error(`no scan ${name}`); const [k, u0, v0, u1, v1, w, h] = q; return { k, u0, v0, u1, v1, w, h, lift: (u, v, r = 0.02) => { if (!ready) { drawn([8, 9, 10, 11, 12, 13]); ready = true } return k > 19 ? proud(k, u, v, r) : Math.max(0, proud(k, u, v, r) + GROUND) } } } // the sheets of cuts.py have their ground at nought
/** Upright strips of the door of Aihole: four stretches of its two creepers, cut finely, and its column of dancers. Sheet, place on it, metres. */
const STRIPS = { dancers: [11, 0.572, 0.3, 0.71, 0.92, 0.21, 3.5], ...Object.fromEntries(['a', 'b', 'c', 'd'].map((k, i) => [`vine-${k}`, [27, (i + 0.03) / 4, 0.001, (i + 0.97) / 4, 0.999, 0.263, 2.4]])) }
/** One of them laid flat on stone that is there already, `w` wide from height y0 to y1 on a face (kit/face.mjs), a finger proud of `d`. `from`: 0 to 1, where on the strip it begins, so that no two are alike. */
export function vine(c, f, q, y0, y1, w, d, name, mat, from = 0, { deep = 0, fine = Math.min(0.013, w / 20), error = 0.0022 } = {}) {
  const [k, u0, v0, u1, v1, W, H] = STRIPS[name], long = H * (w / W), n = Math.max(1, Math.ceil((y1 - y0) / long)), t = (y1 - y0) / n, part = Math.min(1, t / long), s = from * (1 - part)
  // its two long edges go into the stone, so that no slit is left behind it
  const e = Math.min(0.2, 0.014 / w), A = [0, e, 1 - e, 1]
  // `deep`: for one that people stand before with their nose to it. The stone itself is carved, `deep` times as deep as on the scan but nowhere more than six centimetres, and the sheet gives what is finer still
  if (deep) { const z = w / W, nu = Math.round(w / fine), nv = Math.round(t / fine), U = (a) => u0 + (u1 - u0) * (a / nu), V = (b, i) => v0 + (v1 - v0) * (s + part * (i % 2 ? 1 - b / nv : b / nv)), r = (fine / z) * 0.6, all = []; for (let a = 1; a < 12; a++) for (let b = 1; b < 40; b++) all.push(proud(k, u0 + ((u1 - u0) * a) / 12, v0 + ((v1 - v0) * b) / 40, r)); const ground = all.sort((a, b) => a - b)[Math.floor(all.length * 0.12)]
    for (let i = 0; i < n; i++) c.patch((_, __, a, b) => { const m = Math.min(1, a / 3, (nu - a) / 3, i ? 1 : b / 3, i < n - 1 ? 1 : (nv - b) / 3); return f.at(q + (a / nu - 0.5) * w, y0 + t * (i + b / nv), a === 0 || a === nu ? d - 0.02 : d + 0.006 + 0.052 * Math.tanh(Math.max(0, (proud(k, U(a), V(b, i), r) - ground) * z * deep) / 0.052) * m) }, nu, nv, mat, { thin: error, even: true, sound: true, orn: (a, b) => [U(a), V(b, i), k, i % 2 ? -1 : 1] })
    return }
  for (let i = 0; i < n; i++) c.patch((_, v, a) => f.at(q + (A[a] - 0.5) * w, y0 + t * (i + v), d + (a % 3 ? 0.016 : -0.02)), 3, 1, mat, { orn: (a, b) => [u0 + (u1 - u0) * A[a], v0 + (v1 - v0) * (s + part * (i % 2 ? 1 - b : b)), k, i % 2 ? -1 : 1] })
}
/** The creepers drawn to climb: sheet, from and to across it, how wide and how long in truth. Each runs on into itself. `tiers`, `crossed` and `slim` are climb.py's; `pearls`, between strings of them, are the Sanctum's (leaves.py). */
const strip = (k, n, i, W, T, o = 0.004) => [k, (i + o) / n, (i + 1 - o) / n, W, T], CLIMB = { tiers: [strip(75, 2, 0, 0.48, 1.6)], crossed: [strip(75, 2, 1, 0.48, 1.6)], slim: [0, 1, 2, 3].map((i) => strip(76, 4, i, 0.2, 1.6, 0.008)), pearls: [0, 1].map((i) => strip(70, 2, i, 0.8, 2.4)), pearls2: [0, 1].map((i) => strip(71, 2, i, 0.8, 2.4)) }
/**
 * One of them on a face, `w` wide from y0 to y1, on stone that stands `d` out. Stem, leaf and flower are stone, a few millimetres to three centimetres high as they were drawn; veins and
 * strokes of the chisel are left to the sheet, so that shadow and drawing agree. Wider than a hand and a half it takes a broad one, where no `plant` is named. `seed`: which, and where on it it begins. Over the height `high`, out of reach, the stone is flat and the sheet alone gives light and shade; just under it the carving grows lower and lower.
 */
export function climb(c, f, q, y0, y1, w, d, mat, { seed = 1, step = 0.013, error = 0.0022, high = Infinity, plant = w > 0.36 ? (Math.round(seed * 2) % 2 ? 'crossed' : 'tiers') : 'slim' } = {}) {
  const of = CLIMB[plant], [k, u0, u1, W, T] = of[Math.abs(Math.round(seed * 2)) % of.length], z = w / W, long = T * z, from = hash(seed * 7.1 + 2), nu = Math.max(8, Math.round(w / (step * Math.max(0.6, Math.min(1.6, z))))), s = w / nu, ends = [y0]
  for (let y = y0 + (1 - from) * long; y < y1 - 1e-3; y += long) if (y > y0 + 1e-3) ends.push(y)
  if (high > y0 + 0.1 && high < y1 - 0.1) { ends.push(high); ends.sort((a, b) => a - b) }
  ends.push(y1); const out = (p, y) => { if (p <= 0 || p >= nu) return d - 0.012; const v = (((from + (y - y0) / long) % 1) + 1) % 1, e = Math.max(0, Math.min(1, (s * Math.min(p, nu - p)) / 0.02, (y - y0) / 0.02, (y1 - y) / 0.02, (high - y) / 0.3)); return d + 0.006 + e * z * Math.max(0, proud(k, u0 + ((u1 - u0) * p) / nu, v > 0.9995 ? 0 : v, 0.007 * Math.min(1, 1 / z))) }
  // its pieces share the way their points face, so that no line is seen where one goes on from the other
  for (let i = 0; i < ends.length - 1; i++) {
    const a = ends[i], b = ends[i + 1], g0 = i ? (from + (a - y0) / long) % 1 : from, v0 = i && (g0 > 0.9995 || g0 < 0.0005) ? 0 : g0, nv = Math.max(1, Math.round((b - a) / s)), t = (b - a) / nv, dx = (p, y) => (p === 0 || p === nu ? 0 : (out(p + 1, y) - out(p - 1, y)) / (2 * s)), at = (o) => (o === nv ? b : a + t * o)
    if (a > high - 1e-6) { c.patch((x, y) => f.at(q + (x - 0.5) * w, a + (b - a) * y, d + 0.006), 1, 1, mat, { orn: (p, o) => [p ? u1 : u0, o ? Math.min(1, v0 + (b - a) / long) : v0, k, 1] }); continue }
    c.patch((_, __, p, o) => f.at(q + (p / nu - 0.5) * w, at(o), out(p, at(o))), nu, nv, mat, { thin: a > y0 + 1.3 && high === Infinity ? error * 2 : error /* over the heads of people the stone needs fewer points: the sheet is the same */, sound: true, normal: (p, o) => { const y = at(o), few = 0.3 /* the sheet turns the light by the whole slope: the stone's own points add little, or the ground between the leaves would look faceted */, g = -few * dx(p, y), h = -few * (out(p, Math.min(y1, y + s)) - out(p, Math.max(y0, y - s))) / (2 * s), l = Math.hypot(g, h, 1); return [(f.R[0] * g + f.F[0]) / l, h / l, (f.R[1] * g + f.F[1]) / l] }, orn: (p, o) => [u0 + ((u1 - u0) * p) / nu, Math.min(1, v0 + (at(o) - a) / long), k, 1] })
  }
}
/**
 * A scan's figure or story in the back of a niche. o: middle of its foot; T: to the right as one looks at it; F: the way it faces; w: how wide it is made.
 * `fine`: metres between points before the stone is thinned; `error`: how far the thinned stone may stray; `deep`: how much deeper than on the sheet.
 */
export function figure(c, name, o, T, F, w, mat, { fine = 0.03, error = 0.006, deep = 1 } = {}) {
  const { k, u0, v0, u1, v1, w: W, h: H, lift } = heightOf(name), z = w / W, h = H * z, nu = Math.max(4, Math.round(w / fine)), nv = Math.max(4, Math.round(h / fine)), U = (i) => u0 + (u1 - u0) * (i / nu), V = (j) => v0 + (v1 - v0) * (j / nv), r = Math.min(0.03, (fine / z) * 0.7)
  c.patch((_, __, i, j) => { const e = i === 0 || j === 0 || i === nu || j === nv ? 0 : lift(U(i), V(j), r) * z * deep; return add(add([o[0], o[1] + h * (j / nv), o[2]], [T[0], 0, T[1]], (i / nu - 0.5) * w), [F[0], 0, F[1]], e) }, nu, nv, mat, { thin: error, sound: true, orn: (i, j) => [U(i), V(j), k, 1] })
  return h
}
