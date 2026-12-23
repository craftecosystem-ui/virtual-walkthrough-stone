/** The mountain the great fall comes from: the steep side of it, to the right and the left of the water, is broken rock in thick beds, with clefts, ledges and loose blocks along its brow. */
import * as P from '../../../src/stone/world/plan.ts'
import { crag } from '../kit/rock.mjs'
import { ashlar } from '../kit/stone.mjs'
import { skinAt } from '../kit/skin.mjs'
import { hash, smooth } from '../kit/vec.mjs'
import { boulder } from './rim.mjs'

const H = P.mountainY, F = P.FALL, FAR = 27, WIDE = 74, NEAR = F.half + 0.9, OUT = 1.35
/** Where the skin is as high as y, on the steep side at x: the skin rises to the north. */
const rise = (x, y) => { let a = F.z + 1.5, b = F.z - 75; if (H(x, a) >= y) return a; for (let k = 0; k < 13; k++) { const m = (a + b) / 2; if (H(x, m) >= y) b = m; else a = m } return a }
/** How high the steep side goes at x. */
const tall = new Map(), brow = (x) => { const k = Math.round(x * 5); if (!tall.has(k)) tall.set(k, height(k / 5)); return tall.get(k) }
const height = (x) => { let y = 0; for (let z = F.z; z > F.z - 80; z -= 2) { const h = H(x, z); if (h > y + 0.35 || y < 20) y = Math.max(y, h); else break } return y }
export function carve(Z) {
  const c = Z.terrain
  for (const side of [1, -1]) {
    // from the far end to the fall on the east, from the fall to the far end on the west: the air to the left hand
    const X = (s) => (side > 0 ? FAR - s : -NEAR - s), n = 90, tops = [...Array(n + 1)].map((_, k) => brow(X(((FAR - NEAR) * k) / n))), top = (s) => { const t = Math.max(0, Math.min(n - 1e-6, (s / (FAR - NEAR)) * n)), i = Math.floor(t); return tops[i] + (tops[i + 1] - tops[i]) * (t - i) + 0.9 * smooth(NEAR, NEAR + 6, Math.abs(X(s))) * (hash(Math.floor(s / 5.3) + side) - 0.2) }
    const memo = new Map(), zAt = (x, y) => { const k = `${x.toFixed(1)},${y.toFixed(1)}`; let z = memo.get(k); if (z === undefined) memo.set(k, (z = rise(+x.toFixed(1), Math.min(y, brow(x) - 0.4)))); return z }
    const at = (s, d, y) => { const x = X(s), z = zAt(x, y), w = (zAt(x - 0.8, y) - zAt(x + 0.8, y)) / 1.6, l = Math.hypot(1, w), end = smooth(FAR, FAR - 9, Math.abs(x)), o = (d + OUT) * end - 1.2 * (1 - end); return [x - (-w / l) * o * 0.6, y, z + o / l] }
    crag(c, at, 0, FAR - NEAR, { y0: 15.6, top, step: 0.7, seed: side > 0 ? 41 : 57, thick: [0.8, 3.4], wild: (s) => 1.1 + 0.9 * hash(Math.floor(s / 9) * 3.1 + side), lean: 0.035, brow: 1.1, mat: ashlar })
    // blocks that lie on the brow and at its foot
    for (let k = 0; k < 26; k++) { const x = side * (NEAR + 1.5 + (WIDE - NEAR - 14) * hash(k * 3.3 + side)), r = 0.5 + 1.5 * hash(k * 7.1 + side) ** 2, up = k % 3 > 0, z = up ? rise(x, brow(x) - 0.5) - 0.4 - 4 * hash(k * 5.9) : zAt(x, 19) + 2.2 + 1.8 * hash(k * 9.7); if (!up && Math.hypot(x - P.C2[0], z - P.C2[1]) < P.WELL.half + 2.2) continue; boulder(c, x, skinAt(x, z) + r * 0.15, z, [r * 1.4, r * 0.85, r], k * 5 + 11 + side, ashlar) }
  }
}
