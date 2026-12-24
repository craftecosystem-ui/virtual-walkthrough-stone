/** What the smoke of the oil bowls on the Upper Walk, and of those on the ledge under the Nave's vault, has left: a soft dark tongue on the stone over each of them; and over the lamps of the cells, which stand clear of the walls, a round dark cloud on the ceiling; and the same tongue, narrower, over the niches of the turning stairs. The light map is dimmed there (light.mjs), so that it costs nothing to draw. */
import * as P from '../../src/stone/world/plan.ts'
import { noise, smooth } from './kit/vec.mjs'

const HIGH = 1.5, CELLS = P.lampsIn('cells').map((l) => l.p), STAIRS = P.LAMPS.filter((l) => l.reach).map((l) => l.p)
/** How much of its light a place keeps, 0 to 1. */
export function clean(x, y, z) {
  let k = 1
  for (const b of P.WALK_BOWLS) { const t = y - b[1]; if (t < 0.1 || t > HIGH || Math.abs(x - b[0]) > 0.6 || Math.abs(z - b[2]) > 0.6) continue
    const w = 0.13 + 0.1 * t, r = Math.hypot(x - b[0], z - b[2]) / w, tall = HIGH * (0.7 + 0.3 * noise(x * 7 + z * 5, b[0] * 3, 41)); k *= 1 - 0.72 * Math.exp(-r * r) * smooth(0.1, 0.3, t) * (1 - smooth(0.35 * tall, tall, t)) }
  for (const [bx, by, bz] of CELLS) { const t = y - by; if (t < 0.7 || t > 2.2 || Math.abs(x - bx) > 1.2 || Math.abs(z - bz) > 1.2) continue
    const r = Math.hypot(x - bx, z - bz) / (0.42 + 0.14 * noise(x * 3 + bz, z * 3 + bx, 17)); k *= 1 - 0.62 * Math.exp(-r * r) * smooth(0.7, 1.1, t) }
  // under the vault the smoke goes up the curve of it: broad and ragged, thickest within half a metre of the bowl, gone after a metre and a half
  for (const { p: b, ledge, reach } of P.LAMPS) { if (!ledge || reach) continue; const t = Math.hypot(y - b[1], z - b[2]); if (y < b[1] - 0.05 || t > 1.6 || Math.abs(x - b[0]) > 1.1) continue
    const seed = b[0] * 3.1 + b[2], sway = 0.22 * t * (noise(y * 2.3, seed, 17) - 0.5), w = (0.2 + 0.24 * t) * (0.75 + 0.5 * noise(x * 5, y * 4 + z * 3, seed)), r = (x - b[0] - sway) / w, tall = 1.5 * (0.7 + 0.3 * noise(x * 6, seed, 41)); k *= 1 - 0.6 * Math.exp(-r * r) * (1 - smooth(0.3 * tall, tall, t)) * (0.8 + 0.2 * noise(x * 13, y * 11, z * 11)) }
  // over each bowl of the turning stairs, out of its niche and up the wall as far as the steps overhead
  for (const [bx, by, bz] of STAIRS) { const t = y - by; if (t < 0.08 || t > 0.95 || Math.abs(x - bx) > 0.5 || Math.abs(z - bz) > 0.5) continue
    const r = Math.hypot(x - bx, z - bz) / (0.17 + 0.12 * t + 0.05 * noise(x * 6 + z * 4, y * 5, 23)); k *= 1 - 0.7 * Math.exp(-r * r) * smooth(0.08, 0.25, t) * (1 - smooth(0.45, 0.95, t)) }
  return k
}
