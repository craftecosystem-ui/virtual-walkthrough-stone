/**
 * Which boulders have to be there on every machine. On medium and low the engine draws only the first 60 and 30 of a hundred of what lies about under the open sky (engine.ts, scatter), so the
 * order of a list decides. First stand those set by hand to cover something, then those within a body's reach of a way: the walking surface holds all of them, and nobody may
 * knock against a stone that is not to be seen. Then the large ones one sees from the way in: they make the museum's first picture, and hide breaks in the rock behind them.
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
const WAY = []; for (let z = P.ZONES[0].arrive[1]; z > 100; z -= 2) for (const s of [-1.5, 0, 1.5]) { const x = (z > 128 ? P.ZONES[0].arrive[0] : P.cleftX(z)) + s, f = P.floorsAt(x, z)[0]; if (f !== undefined) WAY.push([x, f + P.EYE, z]) }
/** How large somebody on the way in sees it, metres over metres; 0: shorter than `least` metres, or behind the mountain. A little of it over an edge is enough. */
export function shown(name, [x, y, z, s], least = 1.5) {
  const [x0, z0, x1, z1, h] = BOX[name], long = Math.max(x1 - x0, z1 - z0) * s; if (long < least || name.startsWith('quiver')) return 0; let best = 0; const top = y + h * s * 0.8
  for (const [a, b, c] of WAY) { const d = Math.hypot(x - a, top - b, z - c); if (long / d <= best) continue; let free = true
    for (let t = 1; free && t < d - 1.5; t += 0.7) { const k = t / d, u = a + (x - a) * k, w = c + (z - c) * k; if (w < P.CLEFT.z0 && Math.abs(u - P.cleftX(w)) < P.cleftHalf(w) + 0.5) continue; free = P.mountainY(u, w) < b + (top - b) * k + 0.4 }
    if (free) best = long / d }
  return best
}
/** Puts them in that order and writes down how many must always be drawn. cover: by kind, the ones set by hand, not yet in the lists. */
export function foremost(out, cover) {
  for (const k of KINDS) { const all = out[k].at.out, near = [], large = [], rest = []; for (let i = 0; i < all.length; i += 7) { const q = all.slice(i, i + 7), see = within(k, q) ? -1 : shown(k, q); if (see < 0) near.push(q); else if (see) large.push([see, i, q]); else rest.push(q) }
    // as many of the smallest make room for the large ones, at the end of the list
    const small = new Set(rest.map((q, i) => [q[3], i]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, large.length).map(([, i]) => i)), first = [...(cover[k] ?? []), ...near, ...large.sort((a, b) => b[0] - a[0] || a[1] - b[1]).map(([, , q]) => q)]
    out[k].at.out = [...first, ...rest.filter((_, i) => !small.has(i)), ...rest.filter((_, i) => small.has(i))].flat(); out[k].first = first.length }
}
