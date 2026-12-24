/** Places on a shore, 4 to 18 metres from a water's edge or a fall's foot and turned towards it: from the plan, so that they move with it. Best first; whether a wall stands between is for the page to say. */
import * as P from '../../src/stone/world/plan.ts'
const FEET = [{ id: 'fall', at: [[0, P.WELL.water + 6, P.FALL.z + 3]] }]
export function shores() {
  return [...P.POOLS.map((w) => { const at = []; for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) { const x = w.x + (i / 6) * w.half, z = w.z + (j / 6) * w.half; if (w.inside(x, z) && P.poolAt(x, z, w.y)) at.push([x, w.y, z]) } return { id: w.id, at } }), ...FEET].map(({ id, at }) => {
    const all = []; for (const to of at) for (let r = 4; r <= 18; r += 1) for (let k = 0; k < 16; k++) { const a = (k * Math.PI) / 8, x = to[0] + r * Math.sin(a), z = to[2] + r * Math.cos(a); for (const y of P.floorsAt(x, z)) if (y > (id === 'fall' ? P.WELL.water : to[1] - 0.5) && y - to[1] < 6 && P.walkable(x, z, y) && !P.poolAt(x, z, y)) all.push({ from: [x, y, z], to, zone: P.zoneIn(x, y, z), off: Math.abs(Math.hypot(r, y - to[1]) - 8) }) }
    all.sort((p, q) => p.off - q.off); const some = all.filter((_, i) => i % Math.max(1, Math.floor(all.length / 400)) === 0); return { id, eye: P.EYE, some }
  })
}
