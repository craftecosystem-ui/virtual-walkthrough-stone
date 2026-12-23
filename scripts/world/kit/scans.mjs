/** What was taken from the scans (scripts/world/scans.py): where each piece lies on its sheet, how large it is, and how it stands in a wall. */
import fs from 'node:fs'
import path from 'node:path'
import { proud } from '../pillar.mjs'
import { add } from './vec.mjs'

const WHERE = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, '../data/scans/where.json'), 'utf8')), GROUND = 0.114
export const STANDING_ONES = ['shiva', 'mother', 'dancer-a', 'harihara', 'vishnu', 'half', 'dancer-b', 'dancer-g'], SEATED = ['yogini', 'ganesha-h', 'uma', 'teacher', 'ganesha-j', 'earth', 'rahu', 'steles', 'nandi'], STORIES = ['departure', 'birth', 'rail', 'fight']
/** Sheet, place on it, size in metres, and how far the stone stands before its ground at a place of the sheet. */
export const heightOf = (name) => { const q = WHERE[name]; if (!q) throw new Error(`no scan ${name}`); const [k, u0, v0, u1, v1, w, h] = q; return { k, u0, v0, u1, v1, w, h, lift: (u, v, r = 0.02) => Math.max(0, proud(k, u, v, r) + GROUND) } }
/**
 * A scan's figure or story in the back of a niche. o: middle of its foot; T: to the right as one looks at it; F: the way it faces; w: how wide it is made.
 * `fine`: metres between points before the stone is thinned; `error`: how far the thinned stone may stray; `deep`: how much deeper than on the sheet.
 */
export function figure(c, name, o, T, F, w, mat, { fine = 0.03, error = 0.006, deep = 1 } = {}) {
  const { k, u0, v0, u1, v1, w: W, h: H, lift } = heightOf(name), z = w / W, h = H * z, nu = Math.max(4, Math.round(w / fine)), nv = Math.max(4, Math.round(h / fine)), U = (i) => u0 + (u1 - u0) * (i / nu), V = (j) => v0 + (v1 - v0) * (j / nv), r = Math.min(0.03, (fine / z) * 0.7)
  c.patch((_, __, i, j) => { const e = i === 0 || j === 0 || i === nu || j === nv ? 0 : lift(U(i), V(j), r) * z * deep; return add(add([o[0], o[1] + h * (j / nv), o[2]], [T[0], 0, T[1]], (i / nu - 0.5) * w), [F[0], 0, F[1]], e) }, nu, nv, mat, { thin: error, orn: (i, j) => [U(i), V(j), k, 1] })
  return h
}
