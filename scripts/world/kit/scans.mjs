/** What was taken from the scans (scripts/world/scans.py): where each piece lies on its sheet, how large it is, and how it stands in a wall. */
import fs from 'node:fs'
import path from 'node:path'
import { drawn, proud } from '../pillar.mjs'
import { add } from './vec.mjs'

const WHERE = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, '../data/scans/where.json'), 'utf8')), GROUND = 0.114
export const STANDING_ONES = ['shiva', 'mother', 'dancer-a', 'harihara', 'vishnu', 'half', 'dancer-b', 'dancer-g'], SEATED = ['yogini', 'ganesha-h', 'uma', 'teacher', 'ganesha-j', 'earth', 'rahu', 'steles', 'nandi'], STORIES = ['departure', 'birth', 'rail', 'fight']
/** Bands drawn for this museum, no scans: sheet, place on it, metres. Their ground lies at nought, and their edges are sharper than those of the scans. */
const OWN = { 'stair-a': [49, 0, 0.006, 1, 0.494, 1.6, 0.39], 'stair-b': [49, 0, 0.506, 1, 0.994, 1.6, 0.39] }
let ready = false
/** Sheet, place on it, size in metres, and how far the stone stands before its ground at a place of the sheet. The sheets are drawn when a height is first asked for, not when a room is only read in. */
export const heightOf = (name) => { if (OWN[name]) { const [k, u0, v0, u1, v1, w, h] = OWN[name]; return { k, u0, v0, u1, v1, w, h, lift: (u, v, r = 0.02) => proud(k, u, v, r * 0.4) } } const q = WHERE[name]; if (!q) throw new Error(`no scan ${name}`); const [k, u0, v0, u1, v1, w, h] = q; return { k, u0, v0, u1, v1, w, h, lift: (u, v, r = 0.02) => { if (!ready) { drawn([8, 9, 10, 11, 12, 13]); ready = true } return Math.max(0, proud(k, u, v, r) + GROUND) } } }
/** Upright strips of the door of Aihole: four stretches of its two creepers, cut finely, and its column of dancers. Sheet, place on it, metres. */
const STRIPS = { dancers: [11, 0.572, 0.3, 0.71, 0.92, 0.21, 3.5], ...Object.fromEntries(['a', 'b', 'c', 'd'].map((k, i) => [`vine-${k}`, [27, (i + 0.03) / 4, 0.001, (i + 0.97) / 4, 0.999, 0.263, 2.4]])) }
/** One of them laid flat on stone that is there already, `w` wide from height y0 to y1 on a face (kit/face.mjs), a finger proud of `d`. `from`: 0 to 1, where on the strip it begins, so that no two are alike. */
export function vine(c, f, q, y0, y1, w, d, name, mat, from = 0, { deep = 0, fine = 0.013, error = 0.0022 } = {}) {
  const [k, u0, v0, u1, v1, W, H] = STRIPS[name], long = H * (w / W), n = Math.max(1, Math.ceil((y1 - y0) / long)), t = (y1 - y0) / n, part = Math.min(1, t / long), s = from * (1 - part)
  // its two long edges go into the stone, so that no slit is left behind it
  const e = Math.min(0.2, 0.014 / w), A = [0, e, 1 - e, 1]
  // `deep`: for one that people stand before with their nose to it. The stone itself is carved, `deep` times as deep as on the scan but nowhere more than six centimetres, and the sheet gives what is finer still
  if (deep) { const z = w / W, nu = Math.round(w / fine), nv = Math.round(t / fine), U = (a) => u0 + (u1 - u0) * (a / nu), V = (b, i) => v0 + (v1 - v0) * (s + part * (i % 2 ? 1 - b / nv : b / nv)), r = (fine / z) * 0.6, all = []; for (let a = 1; a < 12; a++) for (let b = 1; b < 40; b++) all.push(proud(k, u0 + ((u1 - u0) * a) / 12, v0 + ((v1 - v0) * b) / 40, r)); const ground = all.sort((a, b) => a - b)[Math.floor(all.length * 0.12)]
    for (let i = 0; i < n; i++) c.patch((_, __, a, b) => { const m = Math.min(1, a / 3, (nu - a) / 3, i ? 1 : b / 3, i < n - 1 ? 1 : (nv - b) / 3); return f.at(q + (a / nu - 0.5) * w, y0 + t * (i + b / nv), a === 0 || a === nu ? d - 0.02 : d + 0.006 + 0.052 * Math.tanh(Math.max(0, (proud(k, U(a), V(b, i), r) - ground) * z * deep) / 0.052) * m) }, nu, nv, mat, { thin: error, orn: (a, b) => [U(a), V(b, i), k, i % 2 ? -1 : 1] })
    return }
  for (let i = 0; i < n; i++) c.patch((_, v, a) => f.at(q + (A[a] - 0.5) * w, y0 + t * (i + v), d + (a % 3 ? 0.016 : -0.02)), 3, 1, mat, { orn: (a, b) => [u0 + (u1 - u0) * A[a], v0 + (v1 - v0) * (s + part * (i % 2 ? 1 - b : b)), k, i % 2 ? -1 : 1] })
}
/**
 * A scan's figure or story in the back of a niche. o: middle of its foot; T: to the right as one looks at it; F: the way it faces; w: how wide it is made.
 * `fine`: metres between points before the stone is thinned; `error`: how far the thinned stone may stray; `deep`: how much deeper than on the sheet.
 */
export function figure(c, name, o, T, F, w, mat, { fine = 0.03, error = 0.006, deep = 1 } = {}) {
  const { k, u0, v0, u1, v1, w: W, h: H, lift } = heightOf(name), z = w / W, h = H * z, nu = Math.max(4, Math.round(w / fine)), nv = Math.max(4, Math.round(h / fine)), U = (i) => u0 + (u1 - u0) * (i / nu), V = (j) => v0 + (v1 - v0) * (j / nv), r = Math.min(0.03, (fine / z) * 0.7)
  c.patch((_, __, i, j) => { const e = i === 0 || j === 0 || i === nu || j === nv ? 0 : lift(U(i), V(j), r) * z * deep; return add(add([o[0], o[1] + h * (j / nv), o[2]], [T[0], 0, T[1]], (i / nu - 0.5) * w), [F[0], 0, F[1]], e) }, nu, nv, mat, { thin: error, orn: (i, j) => [U(i), V(j), k, 1] })
  return h
}
