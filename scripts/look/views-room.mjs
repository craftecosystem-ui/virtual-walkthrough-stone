/** Where one stands to look at the Hall of Pillars, and at what: always the same places in it, so that two versions can be laid side by side. */
import { HALL } from '../../src/stone/world/plan.ts'
const AT = {
  aisle: [[0, 1.7, -47.5], [0, 2.7, -80]], corner: [[6, 1.7, -58], [0, 3, -70]], side: [[-24.2, 1.7, -53], [-9, 3.2, -75]], screen: [[-14.8, 1.7, -69], [-27, 3.4, -63]],
  close: [[4.75, 1.65, -60.6], [3.9, 1.62, -58.4]], foot: [[5.6, 1.1, -61.2], [3.6, 0.15, -58.9]], wall: [[-25.2, 1.65, -57.2], [-27, 1.5, -58.4]], up: [[6, 1.7, -61], [4.2, 9.4, -57]],
}
/** Written for a hall whose north wall is at -46: they go where it goes. */
export const VIEWS = Object.fromEntries(Object.entries(AT).map(([k, v]) => [k, v.map(([x, y, z]) => [x, y, +(z + HALL.z0 + 46).toFixed(2)])]))
