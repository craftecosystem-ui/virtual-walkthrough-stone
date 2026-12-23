/** The Court of the Monolith: its walls, the moat, the tower and the Sanctum in it. */
import { ShapeUtils, Vector2 } from 'three'
import { FACES, MAP, onWall, PARTNERS, PLACES, project } from '../../../src/stone/world/atlas.ts'
import { indiaRings } from '../../../src/stone/world/indiaGeometry.ts'
import { outline } from '../../../src/stone/world/outline.ts'
import * as P from '../../../src/stone/world/plan.ts'
import { tunnel } from '../kit/arches.mjs'
import { corbel } from '../kit/balconies.mjs'
import { Face, finer, shrineNiche } from '../kit/face.mjs'
import { floor } from '../kit/floors.mjs'
import { flat, run, Way, worn } from '../kit/lines.mjs'
import { lamp, lotus, pillar } from '../kit/pillars.mjs'
import { basalt, gold, granite, inlay, marble, paving, sandstone } from '../kit/stone.mjs'
import { walls } from './courtwall.mjs'
import { tower } from './tower.mjs'

const H = P.mountainY
export function carve(Z) {
  const c = Z.court.mapped(), M = P.MONO
  walls(c, H); water(c); tower(Z)
  // for the engine: the walls in eight parts round the court and two storeys, the tower in its four sides and two storeys; what is far or behind one's back is drawn lightly or not at all
  c.sector = (x, y, z) => { const a = Math.atan2(x - P.C1[0], P.C1[1] - z) / (Math.PI * 2) + 1, near = Math.hypot(x - P.C1[0], z - P.C1[1]) < 15.5; return near ? 16 + (Math.floor(a * 4 + 0.5) % 4) * 2 + (y > 7.4 ? 1 : 0) : (Math.floor(a * 8 + 0.5) % 8) * 2 + (y > 13.4 ? 1 : 0) }
  { const z = FACES[0].z, slab = (p) => { const l = p.x - p.w / 2, r = p.x + p.w / 2, b = p.bottom, t = b + p.h; c.box(l - 0.03, b - 0.03, p.z + 0.02, r + 0.03, t + 0.03, z + 0.3, marble, 0.8, 'x-x+z-y+y-')
      for (const [x0, y0, x1, y1] of [[l - 0.16, b - 0.16, r + 0.16, b], [l - 0.16, t, r + 0.16, t + 0.16], [l - 0.16, b, l, t], [r, b, r + 0.16, t]]) c.box(x0, y0, p.z - 0.09, x1, y1, z + 0.3, sandstone, 0.5, 'x-x+y-y+z-'); for (const [x0, y0, x1, y1] of [[l, b, r, b + 0.03], [l, t - 0.03, r, t], [l, b, l + 0.03, t], [r - 0.03, b, r, t]]) c.box(x0, y0, p.z - 0.03, x1, y1, p.z + 0.03, gold, 0.8, 'x-x+y-y+z-') }
    slab(MAP); slab(PARTNERS)
    for (const p of [MAP, PARTNERS]) for (const s of [-1, 1]) { const x = p.x + s * (p.w / 2 + 0.36), t = Math.min(6.62, p.bottom + p.h + 0.4); c.box(x - 0.17, 0, z - 0.42, x + 0.17, t, z + 0.3, sandstone, 0.6, 'x-x+z-y+'); corbel(c, [x, t, z - 0.4], [-1, 0], [0, -1], 0.17, 0.7, 0.5, sandstone) }
    const side = (ring, hole) => { for (let i = 0; i < ring.length - 1; i++) { const a = project(...ring[i]), b = project(...ring[i + 1]); c.quad(onWall(...a, -0.01), onWall(...b, -0.01), onWall(...b, MAP.relief), onWall(...a, MAP.relief), sandstone, hole) } }
    for (const [outer, ...inner] of indiaRings()) { const flat = (r) => r.slice(0, -1).map((p) => new Vector2(...project(...p))), turn = (r, ccw) => (ShapeUtils.isClockWise(flat(r)) === ccw ? [...r].reverse() : r), o = turn(outer, true), h = inner.map((r) => turn(r, false)), pts = [...flat(o), ...h.flatMap(flat)], base = c.verts
      for (const p of pts) { c.p.push(...onWall(p.x, p.y, MAP.relief)); c.n.push(0, 0, -1); c.m.push(sandstone) } c.trace(); for (const t of ShapeUtils.triangulateShape(flat(o), h.map(flat))) c.i.push(...t.map((i) => base + i)); side(o, false); for (const r of h) side(r, false) }
    for (const p of PLACES) { const [x, y] = project(...p.at), tip = onWall(x, y, MAP.relief + 0.055), n = 12, at = (k) => { const a = (k / n) * Math.PI * 2; return onWall(x + Math.cos(a) * 0.042, y + Math.sin(a) * 0.042, MAP.relief - 0.002) }; for (let k = 0; k < n; k++) c.quad(at(k), at(k + 1), tip, tip, gold) } }
  for (const f of P.COURT_FALLS) { c.lathe(f.x, f.z, [[f.r + 0.3, 0], [f.r + 0.3, 0.12], [f.r + 0.1, 0.2], [f.r - 0.1, 0.5], [f.r + 0.12, 0.62], [f.r + 0.12, 0.74], [f.r - 0.08, 0.76], [f.r - 0.16, 0.6], [f.r - 0.3, 0.25], [0, 0.2]], 40, granite, { rad: (a) => 1 + 0.02 * Math.cos(a * 16) }) }
  P.lampsIn('court').forEach((l) => lamp(c, l))

  const s = Z.sanctum, a = M.cella
  s.plane([-a, 0, M.z + a], [2 * a, 0, 0], [0, 0, -2 * a], granite, 0.35)
  s.plane([-a, M.cellaH, M.z - a], [2 * a, 0, 0], [0, 0, 2 * a], basalt, 0.5)
  s.plane([a, 0, M.z + a], [-2 * a, 0, 0], [0, M.cellaH, 0], basalt, 0.4, { holes: [[a - M.doorW, 0, a + M.doorW, M.doorH]] })
  s.plane([-a, 0, M.z - a], [2 * a, 0, 0], [0, M.cellaH, 0], basalt, 0.35, { holes: [[a - 0.75, 0, a + 0.75, 2.60714]] }); s.leave = (x, y, z) => z < M.z - a - 0.01 && y > 0.02 && Math.abs(y - P.BRIDGE.y1) > 0.01 // the stair behind it is the plan's
  s.plane([a, 0, M.z - a], [0, 0, 2 * a], [0, M.cellaH, 0], basalt, 0.4)
  s.plane([-a, 0, M.z + a], [0, 0, -2 * a], [0, M.cellaH, 0], basalt, 0.4)
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) pillar(s, x * (a - 0.45), M.z + z * (a - 0.45), M.cellaH, 0.3, basalt, 0.5)
  lotus(s, 0, M.cellaH, M.z, 2.2, basalt); lamp(s, P.LAMPS[0]); for (const k of []) s.box(-a + 0.0 + k * 0.5, M.cellaH - 0.35 - 0.0, M.z - a, -a + 0.35 + k * 0.5, M.cellaH, M.z + a, basalt, 0.8, 'x+y-')
  tunnel(s, -M.doorW - 0.004, M.doorW + 0.004, 0, M.doorH + 0.004, M.z + a, M.z + M.half, 'z', basalt, 0.4)
}
/** The floor, the moat cut into it, its bed, and the way over it on the south. */
function water(c) {
  const M = P.MONO, out = P.moat(M.moatOut), inn = P.moat(M.moatIn), w = M.bridge, star = outline({ k: 'star', c: P.C1, r: P.COURT.r, turns: P.COURT.turns }).rings()[0], z1 = P.C1[1] + M.moatOut * Math.SQRT2, z0 = Math.max(...inn.filter(([x]) => Math.abs(x) < 0.01).map(([, z]) => z))
  // round the water a carved border let into the floor: a broad band of scrolls between two narrow ones of creepers
  const brim = new Way(turn(out, true), true), border = brim.legs.map((g) => { const p = brim.at(g, 1.02 * g.k0, -1.02, 0); return [p[0], p[2]] })
  for (const [a, b, name] of [[0, -0.2, 'creeper'], [-0.2, -0.82, 'scroll-b'], [-0.82, -1.02, 'creeper']]) flat(c, brim, 0, a, b, name, { mat: paving })
  floor(c, star, [border], 0, paving, 1, true); { const a = M.cella, z = M.z + a, d = M.doorW; floor(c, inn, [[[-a, M.z - a], [a, M.z - a], [a, z], [d, z], [d, M.z + M.half], [-d, M.z + M.half], [-d, z], [-a, z]]], 0, inlay) /* the cella and its door have floors of their own */ } floor(c, out, [inn], M.bed, basalt)
  const shore = new Way(turn(out, true), true), isle = new Way(turn(inn, false), true) // the air is over the water
  const line = (y) => finer(worn([[0, M.bed], [0, -2.3], [-0.07, -2.24], [-0.07, -1.2], [-0.14, -1.14], [-0.14, y - 0.5], [-0.02, y - 0.46], [-0.02, y - 0.1], [0, y - 0.06], [0, y]], 0.02, 2), y - 0.45, y - 0.12, 0.05)
  run(c, shore, line(0), { step: 0.16, rough: 0.01, thin: 0.005, band: { name: 'scroll-c', y0: -0.45, y1: -0.11 } }); run(c, isle, line(0), { step: 0.16, rough: 0.01, thin: 0.005, band: { name: 'blocks', y0: -0.45, y1: -0.11 } })
  // the causeway: one slab of the same rock, hollowed under
  const deck = [[-w, z1 - w], [0, z1], [w, z1 - w], [w, z0 - w], [0, z0], [-w, z0 - w]]; floor(c, deck, [], 0, paving, 1, true); floor(c, deck, [], -0.7, sandstone, -1)
  for (const s of [-1, 1]) { const f = new Face(s > 0 ? [w, z1 - w] : [-w, z0 - w], s > 0 ? [w, z0 - w] : [-w, z1 - w]); run(c, new Way([f.xz(f.l), f.xz(0)]), finer(worn([[-0.12, -0.7], [0, -0.62], [0, -0.2], [0.06, -0.16], [0.06, -0.02], [0.03, 0], [-0.05, -0.006]], 0.015, 2), -0.6, -0.22, 0.05), { step: 0.12, rough: 0.008, thin: 0.004, ends: false, band: { name: 'scroll-a', y0: -0.61, y1: -0.21 } }) }
}
/** The corners of a ring so that the air, within it or without, lies to the left hand of somebody who walks along them. */
const turn = (q, within) => { let s = 0; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; s += a[0] * b[1] - b[0] * a[1] } return (s > 0) === within ? [...q].reverse() : [...q] }
