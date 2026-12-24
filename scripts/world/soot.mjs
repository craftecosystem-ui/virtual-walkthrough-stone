/** What the smoke of the oil bowls on the Upper Walk, and of those on the ledge under the Nave's vault, has left: a soft dark tongue on the stone over each of them; and over the lamps of the cells, which stand clear of the walls, a round dark cloud on the ceiling; and the same tongue, narrower, over the niches of the turning stairs. In the Sanctum also the oil round its bowls, the bloom of centuries on the half lotus behind the goddess, and the dark that hands leave where one feels one's way in. The light map is dimmed there (light.mjs), so that it costs nothing to draw. */
import * as P from '../../src/stone/world/plan.ts'
import { noise, smooth } from './kit/vec.mjs'

const HIGH = 1.5, CELLS = P.lampsIn('cells').map((l) => l.p), STAIRS = P.LAMPS.filter((l) => l.reach).map((l) => l.p)
const S = P.MONO, SMOKE = [...P.ALTAR_BOWLS.filter((b) => b[1] > 1).map(([x, y, z]) => [x, y, z, Math.abs(x) > 3 ? 0.15 : 0.55, 1]) /* little before the two lords, who are to be seen */, ...P.lampsIn('sanctum').filter((l) => l.ledge).map((l) => [l.p[0], l.ledge, l.p[2], 0.66, 1.4]), [-2.09, 1.36, S.z - S.cella + 0.02, 0.8, 1.1]], OIL = P.ALTAR_BOWLS.filter((b) => b[1] < 1)
/** The Sanctum and the way into it. */
function shrine(x, y, z) {
  let k = 1; for (const [bx, by, bz, dark, high] of SMOKE) { const t = y - by; if (t < -0.02 || t > high) continue; const w = 0.12 + 0.13 * t, r = Math.hypot(x - bx, z - bz) / w, tall = high * (0.65 + 0.35 * noise(x * 7 + z * 5, by * 3, 41)); k *= 1 - dark * Math.exp(-r * r) * smooth(-0.02, 0.2, t) * (1 - smooth(0.3 * tall, tall, t)) }
  if (y > 0.03 && y < 0.09) for (const [bx, , bz] of OIL) k *= 1 - 0.5 * Math.exp(-(((x - bx) ** 2 + (z - bz) ** 2) / (0.1 + 0.05 * noise(x * 11, z * 11, 23)) ** 2))
  if (z < S.z - S.cella + 0.4 && y > 3.05) k *= 1 - (0.2 + 0.16 * noise(x * 4 + 20, y * 4, 12)) * smooth(1.5, 0.5, Math.hypot(x, y - 3.14))
  const near = Math.abs(x) > 1.05 && z > S.z + S.cella - 0.5 ? smooth(S.z + S.cella + 1.1, S.z + S.cella + 0.1, z) : Math.abs(x) > 0.7 && Math.abs(x) < 1 && z < S.z - S.cella + 0.3 ? 1 : 0
  return near ? k * (1 - 0.24 * near * smooth(0.85, 1.05, y) * smooth(1.5, 1.25, y) * (0.5 + 0.8 * noise(y * 9, z * 6 + x * 6, 33))) : k
}
/** How much of its light a place keeps, 0 to 1. */
export function clean(x, y, z) {
  if (Math.abs(x) < S.cella + 0.1 && y < S.cellaH + 1.5 && z > S.z - S.cella - 0.3 && z < S.z + S.half * 0.9) return shrine(x, y, z)
  let k = 1
  for (const b of P.WALK_BOWLS) { const t = y - b[1]; if (t < 0.1 || t > HIGH || Math.abs(x - b[0]) > 0.6 || Math.abs(z - b[2]) > 0.6) continue
    const w = 0.13 + 0.1 * t, r = Math.hypot(x - b[0], z - b[2]) / w, tall = HIGH * (0.7 + 0.3 * noise(x * 7 + z * 5, b[0] * 3, 41)); k *= 1 - 0.72 * Math.exp(-r * r) * smooth(0.1, 0.3, t) * (1 - smooth(0.35 * tall, tall, t)) }
  for (const [bx, by, bz] of CELLS) { const t = y - by; if (t < 0.7 || t > 2.2 || Math.abs(x - bx) > 1.2 || Math.abs(z - bz) > 1.2) continue
    const r = Math.hypot(x - bx, z - bz) / (0.42 + 0.14 * noise(x * 3 + bz, z * 3 + bx, 17)); k *= 1 - 0.62 * Math.exp(-r * r) * smooth(0.7, 1.1, t) }
  // under the vault the smoke goes up the curve of it: broad and ragged, thickest within half a metre of the bowl, gone after a metre and a half
  for (const { p: b, ledge, reach } of P.LAMPS) { if (!ledge || reach) continue; /* the stairs' bowls blacken their own niches */ const t = Math.hypot(y - b[1], z - b[2]); if (y < b[1] - 0.05 || t > 1.6 || Math.abs(x - b[0]) > 1.1) continue
    const seed = b[0] * 3.1 + b[2], sway = 0.22 * t * (noise(y * 2.3, seed, 17) - 0.5), w = (0.2 + 0.24 * t) * (0.75 + 0.5 * noise(x * 5, y * 4 + z * 3, seed)), r = (x - b[0] - sway) / w, tall = 1.5 * (0.7 + 0.3 * noise(x * 6, seed, 41)); k *= 1 - 0.6 * Math.exp(-r * r) * (1 - smooth(0.3 * tall, tall, t)) * (0.8 + 0.2 * noise(x * 13, y * 11, z * 11)) }
  // over each bowl of the turning stairs, out of its niche and up the wall as far as the steps overhead
  for (const [bx, by, bz] of STAIRS) { const t = y - by; if (t < 0.08 || t > 0.95 || Math.abs(x - bx) > 0.5 || Math.abs(z - bz) > 0.5) continue
    const r = Math.hypot(x - bx, z - bz) / (0.17 + 0.12 * t + 0.05 * noise(x * 6 + z * 4, y * 5, 23)); k *= 1 - 0.7 * Math.exp(-r * r) * smooth(0.08, 0.25, t) * (1 - smooth(0.45, 0.95, t)) }
  return k
}
