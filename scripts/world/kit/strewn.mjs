/**
 * Which boulders have to be there on every machine. On medium and low the engine draws only the first 60 and 30 of a hundred of what lies about under the open sky (engine.ts, scatter), so the
 * order of a list decides. First stand those set by hand to cover something, then those within a body's reach of a way: the walking surface holds all of them, and nobody may
 * knock against a stone that is not to be seen.
 */
import * as P from '../../../src/stone/world/plan.ts'

/** The share of them drawn on low. tests/unit/stone-strewn.test.ts holds it against the engine's. */
export const LEAST = 0.3
/** From where to where each kind reaches at scale 1: x0, z0, x1, z1, height. */
const BOX = { namaqualand_boulder_02: [-1.18, -0.61, 1.34, 0.62, 0.82], namaqualand_boulder_03: [-1.04, -1.39, 1.35, 1.67, 1.46], namaqualand_boulder_04: [-1.34, -1.02, 1.18, 1.45, 1.87], quiver_tree_02: [-0.25, -0.25, 0.25, 0.25, 2] }
export const KINDS = Object.keys(BOX)
/** Whether somebody on a way can touch it: x, y, z, scale, turn as in scatter.json. */
export function within(name, [x, y, z, s, turn], pad = 0.35) {
  const [x0, z0, x1, z1, h] = BOX[name], c = Math.cos(turn), n = Math.sin(turn), far = Math.hypot(Math.max(-x0, x1), Math.max(-z0, z1)) * s + pad
  for (let u = -far; u <= far; u += 0.2) for (let v = -far; v <= far; v += 0.2) {
    const a = c * u - n * v, b = n * u + c * v; if (a < x0 * s - pad || a > x1 * s + pad || b < z0 * s - pad || b > z1 * s + pad) continue
    for (const f of P.floorsAt(x + u, z + v)) if (y < f + 1.8 && y + h * s > f + 0.12 && P.MUSEUM.walkable(x + u, z + v, f)) return true
  }
  return false
}
/** Puts them in that order and writes down how many must always be drawn. cover: by kind, the ones set by hand, not yet in the lists. */
export function foremost(out, cover) {
  for (const k of KINDS) { const all = out[k].at.out, near = [], rest = []; for (let i = 0; i < all.length; i += 7) { const q = all.slice(i, i + 7); (within(k, q) ? near : rest).push(q) } const first = [...(cover[k] ?? []), ...near]; out[k].at.out = [...first, ...rest].flat(); out[k].first = first.length }
}
