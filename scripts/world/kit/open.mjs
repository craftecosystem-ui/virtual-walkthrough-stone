/** What the courts under the open sky have in common: a floor laid round its water, beds for the trees, doors into the rock, and the rock as it was found over what the masons dressed. */
import { outline } from '../../../src/stone/world/outline.ts'
import { swell } from '../../../src/stone/world/north.ts'
import * as P from '../../../src/stone/world/plan.ts'
import { Bays, before } from './bays.mjs'
import { benches } from './benches.mjs'
import { doorFrame } from './doors.mjs'
import { sunk } from './face.mjs'
import { hash } from './vec.mjs'
import { floor, inlaid } from './floors.mjs'
import { run, Way, worn } from './lines.mjs'
import { lamp } from './pillars.mjs'
import { crag } from './rock.mjs'
import { vine } from './scans.mjs'
import { ashlar, inlay, land, limestone, paving, sandstone } from './stone.mjs'

const wide = (ring) => ring.reduce((s, a, i) => { const b = ring[(i + 1) % ring.length]; return s + a[0] * b[1] - b[0] * a[1] }, 0)
export function court(c, zone, { y1 = 10, piece = 3.2, marks = [], bend = 14, stone = paving, rim = limestone, line = inlay, bench = undefined, ring: own = null, slabs = true, under = 0, inlays = [] } = {}) {
  const room = P.LAYOUT.rooms.find((r) => r.id === zone), out = outline(room.shape), ring = own ?? out.rings()[0], doors = P.LAYOUT.doors.filter((d) => d.a === zone || d.b === zone)
  const gaps = doors.map((d) => ({ p: d.p, q: d.q, w: d.w, y1: d.h, door: d })), W = new Bays({ ring, y0: 0, y1, gaps, marks, piece, bend })
  const water = P.WATERS.find((w) => w.zone === zone), trees = P.TREES.filter((t) => t.zone === zone), disc = (t, r) => [...Array(16)].map((_, k) => [t.x + r * Math.cos((k * Math.PI) / 8), t.z + r * Math.sin((k * Math.PI) / 8)])
  const holes = trees.map((t) => disc(t, 0.7)); if (water) {
    // round the water a border of pale stone with a worn lip, and a dark line in it
    const [e0, e1, e2, e3] = [0, -0.55, -0.63, -0.95].map((m) => { const own = outline(water.shape(0)).rings()[0]; return water.zone === 'dawn' || water.zone === 'moon' ? swell(own, -m) : outline(water.shape(m)).rings()[0] }); // a border of one width: the crescent's own narrower and wider shapes would cut each other at its tips
    floor(c, e1, [e0], 0, rim, 1, true); floor(c, e2, [e1], 0, line); floor(c, e3, [e2], 0, rim)
    holes.push(e3)
    const way = new Way(wide(e0) > 0 ? [...e0].reverse() : e0, true); run(c, way, worn([[-0.02, -0.4], [-0.02, -0.12], [0.03, -0.1], [0.03, -0.02], [-0.01, 0.002]], 0.02, 1), { step: 0.8, rough: 0.008, mat: rim })
  }
  // `under`: how far the floor goes on under walls that stand back from their line
  const edge = W.corners(), way = edge.map((p, i) => { const a = edge[(i + edge.length - 1) % edge.length], b = edge[(i + 1) % edge.length], n = [[a, p], [p, b]].map(([u, v]) => { const l = Math.hypot(v[0] - u[0], v[1] - u[1]); return [-(v[1] - u[1]) / l, (v[0] - u[0]) / l] }), k = under / Math.max(0.4, 1 + n[0][0] * n[1][0] + n[0][1] * n[1][1]); return [p[0] + (n[0][0] + n[1][0]) * k, p[1] + (n[0][1] + n[1][1]) * k] })
  floor(c, edge, [...holes, ...inlays.map((q) => q.p)], 0, stone, 1, slabs); for (const q of inlays) inlaid(c, q.p, 0, q.mat, q.in ?? [], q.slabs ?? false); if (under) floor(c, way, [edge], -0.012, stone, 1, slabs)
  for (const t of trees) { c.lathe(t.x, t.z, [[0.86, -0.02], [0.86, 0.2], [0.82, 0.27], [0.7, 0.27], [0.67, 0.2], [0.67, 0.05]], 16, rim, { flat: true }); floor(c, disc(t, 0.7), [], 0.14, land) }
  benches(c, zone, ...(bench === undefined ? [] : [bench])); P.lampsIn(zone).forEach((l) => lamp(c, l))
  const basin = water && outline(water.shape(-0.02))
  c.leave = (x, y, z) => (basin && y < -0.02 && basin.holds(x, z))
  return { W, out, gaps, doors, water, trees }
}
/**
 * A trough round a sunk water, a finger outside its edge and under its bed. The plan lays the water's own steps in tiles and leaves out what passes the edge: at the tips of a crescent the deeper steps
 * do pass it, and under the rim a hair stayed open. Behind them there is stone now and not the sky.
 */
export function trough(c, water, mat) {
  const ring = outline(water.shape(-0.02)).rings()[0], turn = Math.sign(ring.reduce((q, p, i) => { const n = ring[(i + 1) % ring.length]; return q + p[0] * n[1] - n[0] * p[1] }, 0)), y0 = water.y - 0.02 + Math.min(...water.steps.map((q) => q[1])), y1 = -0.006
  for (const [i, p] of ring.entries()) { const n = ring[(i + 1) % ring.length], [a, b] = turn > 0 ? [p, n] : [n, p]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 1e-4) c.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], mat) }
  floor(c, ring, [], y0, mat)
}
/** A pedestal under a pilaster of the round wall: a block with a foot and a cap of its own and a lotus or a creeper in a sunk field, so that nothing hangs over the corner of a door. */
export function pedestal(c, f, q, y1, w, d, { seed = 1, mat = sandstone } = {}) {
  const h = w / 2 + 0.1; run(c, new Way(f.round(q - h, q + h, d, -0.05, 0.02).pts, true), worn([[0.07, -0.03], [0.07, 0.24], [0.03, 0.3], [0, 0.33], [0, y1 - 0.22], [0.04, y1 - 0.18], [0.07, y1 - 0.1], [0.07, y1 - 0.01], [-0.1, y1]], 0.014, 1), { mat, step: 0.8, rough: 0.008, seed, ends: false }); const a = 0.4, b = y1 - 0.28, v = Math.min(w * 0.72, 0.4)
  vine(c, f, q, a, b, v, d, `vine-${'abcd'[seed % 4]}`, mat, hash(seed * 2.3)); sunk(c, f, q - v / 2, a, q + v / 2, b, d, mat)
}
/** A carved frame before each door; `of(door)`: what doorFrame() is to be told, and which one of its kinds. */
export function frames(c, W, of) { for (const f of W.pieces) if (f.door) { const { k = 0, ...o } = of(f.door), g = before(f); doorFrame(c, g, g.l / 2, f.l, f.door.h, k, o) } }
/**
 * The mountain from the last string of the masons up to the open air. Where the plan lets the rock over a court step back in benches (BENCHED), it does so here too: at each of their
 * heights a ledge, and the next face behind it.
 */
export function rock(c, W, { from, zone = '', ...o } = {}) {
  const lo = typeof from === 'number' ? () => from : from, levels = P.BENCHED.filter((b) => b.zone === zone), far = levels.length
  // a bench is a strip [a, a', k', c', c, k]: along two sides of the room, whose corner is k
  const along = ([x, z], [a, b], [p, q]) => { const l = (p - a) ** 2 + (q - b) ** 2, t = ((x - a) * (p - a) + (z - b) * (q - b)) / l; return t > -1e-3 && t < 1.001 && Math.hypot(a + (p - a) * t - x, b + (q - b) * t - z) < 0.06 ? Math.max(0, Math.min(1, t)) : null }
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], back = (p, i) => { const [a, a1, k1, c1, c0, k] = levels[i].p, t = along(p, a, k); if (t !== null) return mix(a1, k1, t); const u = along(p, k, c0); return u === null ? p : mix(k1, c1, u) }
  const at = (s, d, y) => { const [x, , z] = W.at(s, d, y); if (!far) return [x, y, z]; const p = W.place(s); let q = p; for (let i = 0; i < far; i++) { const t = Math.max(0, Math.min(1, (y - levels[i].from) / 0.16)); if (t > 0) q = mix(q, back(p, i), t) } return [x + q[0] - p[0], y, z + q[1] - p[1]] }
  const top = (s) => { const p = W.place(s), q = far ? back(p, far - 1) : p; return P.mountainY(q[0], q[1]) }
  crag(c, at, 0, W.long, { y0: Math.min(...[...Array(200)].map((_, i) => lo((W.long * i) / 200))), from: lo, top, closed: true, step: 0.6, mat: ashlar, even: true, ...o })
}
/** An open lotus on the wall: three rounds of petals, each lying over the next. */
export function medal(c, f, q, y, r, seed = 1, stone = sandstone) {
  c.patch((u, v) => { const a = Math.PI * 2 * u; return f.at(q + Math.sin(a) * r * [1.18, 1.14, 1.06, 1.03][Math.round(v * 3)], y + Math.cos(a) * r * [1.18, 1.14, 1.06, 1.03][Math.round(v * 3)], [-0.01, 0.07, 0.07, 0.01][Math.round(v * 3)]) }, 48, 3, stone, { flip: true })
  for (const [i, [a0, a1, d, n]] of [[0.62, 1, 0.02, 12], [0.34, 0.7, 0.055, 12], [0.12, 0.42, 0.09, 8]].entries()) for (let k = 0; k < n; k++) { const mid = ((k + (i % 2) / 2 + (seed % 3) / 3) / n) * 2 * Math.PI, half = Math.PI / n; c.patch((u, v) => { const t = v, s = (u - 0.5) * 2, w = Math.sin(Math.PI * Math.min(1, 0.22 + t * 0.78)) ** 0.6 * 0.96, a = mid + s * half * w, R = r * (a0 + (a1 - a0) * t); return f.at(q + Math.sin(a) * R, y + Math.cos(a) * R, d + 0.075 * r * (1 - s * s) * (0.5 + t * 0.5) - (t === 1 ? 0.03 : 0)) }, 4, 5, stone, { flip: false }) }
  c.patch((u, v) => { const a = Math.PI * 2 * u, t = 1 - v; return f.at(q + Math.sin(a) * r * 0.17 * t, y + Math.cos(a) * r * 0.17 * t, 0.1 + 0.07 * r * Math.sqrt(Math.max(0, 1 - t * t))) }, 20, 4, stone, { flip: true })
  c.patch((u, v) => { const a = Math.PI * 2 * u; return f.at(q + Math.sin(a) * r * 1.05 * v, y + Math.cos(a) * r * 1.05 * v, 0.006) }, 40, 1, stone, { flip: false })
}
