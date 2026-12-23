/** A worked example: bell metal. One idea: the bell. A tall round pit where the bell was cast, wrapped by a spiral that sinks to it, as metal runs down to the mould. */
import { arc, at, circle, sector, strip } from './plan-lib.mjs'
const O = [0, 0], turn = (r0, r1, w, a0, a1) => { const n = 60, q = (o) => [...Array(n + 1)].map((_, i) => { const t = i / n; return at(O, r0 + (r1 - r0) * t + o, a0 + (a1 - a0) * t) }); return [...q(w / 2), ...q(-w / 2).reverse()] }
const chamber = (az, r, R) => circle(at(O, r, az), R, 48)
export const plan = {
  name: 'Bell metal', entrance: 'mouth', levels: 3, works: 0, rules: { wall: 0.8 },
  voids: [
    { id: 'mouth', name: 'The Ore Cut', shape: 'cut', poly: strip([0, 78], [0, 49.4], 5) },
    { id: 'runner', name: 'The Runner', shape: 'sinking spiral', h: 6, poly: turn(46, 19, 5, 180, 520) },
    { id: 'pit', name: 'The Casting Pit', shape: 'bell-shaped drum', poly: circle(O, 13) },
    { id: 'furnace', name: 'The Furnace Yard', shape: 'round yard', poly: chamber(292, 57, 9) },
    { id: 'wax', name: 'The Wax Room', shape: 'crescent', h: 5, poly: sector(O, 50, 60, 205, 265) },
    { id: 'sound', name: 'The Listening Room', shape: 'small drum', h: 9, poly: chamber(48, 45, 8) },
    { id: 'hoard', name: 'The Hoard', shape: 'crescent', h: 5, poly: sector(O, 41, 52, 75, 150) },
  ],
  solids: [circle(O, 3.2, 24)], water: [], route: [[0, 76], [0, 48]],
  doors: [],
}
const D = (a, b, p, q, w = 3) => plan.doors.push({ a, b, p, q, w }), spiral = (az) => 46 - (27 * (az - 180)) / 340
D('mouth', 'runner', [0, 50], [0, 47.4], 4); D('runner', 'wax', at(O, spiral(215), 215), at(O, 51, 215)); D('wax', 'furnace', at(O, 55, 263), at(O, 55, 285)); D('furnace', 'runner', at(O, 49.4, 292), at(O, spiral(292), 292))
D('runner', 'sound', at(O, spiral(408), 48), at(O, 38, 48)); D('sound', 'hoard', at(O, 45, 57), at(O, 45, 77)); D('hoard', 'runner', at(O, 42, 120), at(O, spiral(480), 120)); D('runner', 'pit', at(O, spiral(516), 516), at(O, 12, 516), 4)
const sink = (a, b) => [...Array(25)].map((_, i) => { const az = a + ((b - a) * i) / 24; return at(O, spiral(az), az) })
plan.route.push(...sink(182, 215), ...arc(O, 55, 215, 263), ...arc(O, 55, 285, 291), at(O, 49.4, 292), ...sink(292, 408), at(O, 45, 48), at(O, 45, 60), ...arc(O, 46, 78, 120), at(O, 42, 120), ...sink(480, 516), at(O, 9, 516)); plan.links = [['pit', 'furnace']] // a stair back up beside the crucible's hoist
