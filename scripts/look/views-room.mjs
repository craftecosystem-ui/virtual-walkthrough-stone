/** Where one stands to look at the Hall of Pillars, and at what: always the same places in it, so that two versions can be laid side by side. */
import { HALL } from '../../src/stone/world/plan.ts'
const AT = {
  aisle: [[0, 1.7, -57.5], [0, 2.7, -90]], corner: [[6, 1.7, -68], [0, 3, -80]], side: [[-24.2, 1.7, -63], [-9, 3.2, -85]], screen: [[-14.8, 1.7, -79], [-27, 3.4, -73]],
  close: [[4.75, 1.65, -70.6], [3.9, 1.62, -68.4]], foot: [[5.6, 1.1, -71.2], [3.6, 0.15, -68.9]], wall: [[-25.2, 1.65, -67.2], [-27, 1.5, -68.4]], up: [[6, 1.7, -71], [4.2, 9.4, -67]],
}
/** Written for a hall whose north wall is at -46: they go where it goes. */
export const VIEWS = Object.fromEntries(Object.entries(AT).map(([k, v]) => [k, v.map(([x, y, z]) => [x, y, +(z + HALL.z0 + 46).toFixed(2)])]))
