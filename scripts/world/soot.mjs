/** What the smoke of the oil bowls on the Upper Walk has left: a soft dark tongue on the stone over each of them. The light map is dimmed there (light.mjs), so that it costs nothing to draw. */
import * as P from '../../src/stone/world/plan.ts'
import { noise, smooth } from './kit/vec.mjs'

const HIGH = 1.5
/** How much of its light a place keeps, 0 to 1. */
export function clean(x, y, z) {
  let k = 1
  for (const b of P.WALK_BOWLS) { const t = y - b[1]; if (t < 0.1 || t > HIGH || Math.abs(x - b[0]) > 0.6 || Math.abs(z - b[2]) > 0.6) continue
    const w = 0.13 + 0.1 * t, r = Math.hypot(x - b[0], z - b[2]) / w, tall = HIGH * (0.7 + 0.3 * noise(x * 7 + z * 5, b[0] * 3, 41)); k *= 1 - 0.72 * Math.exp(-r * r) * smooth(0.1, 0.3, t) * (1 - smooth(0.35 * tall, tall, t)) }
  return k
}
