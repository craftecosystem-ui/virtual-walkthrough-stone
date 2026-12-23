/** Rough stone for a plan that is not carved yet: its floors, walls, door cheeks, steps and pillars as plain triangles, for a body to walk on in tests. */
import * as THREE from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { Collider } from '../../src/stone/world/collide'
import { turning, type Ground, type Layout } from '../../src/stone/world/layout'
import { outline, polar, type Outline, type Pt } from '../../src/stone/world/outline'

export function stoneOf(g: Ground): Collider {
  const l: Layout = g.layout, tris: number[] = [], doors = g.spaces.filter((s) => s.kind === 'door'), inner = l.rooms.filter((r) => r.within).map((r) => outline(r.shape)), stairs = (l.stairs ?? []).map((s) => ({ s, t: turning(s) }))
  type V3 = [number, number, number]; const quad = (a: V3, b: V3, c: V3, d: V3) => { tris.push(...a, ...b, ...c, ...a, ...c, ...d) }
  const sheet = (rings: Pt[][], y: (p: Pt) => number) => { const v = rings.map((q) => q.map(([x, z]) => new THREE.Vector2(x, z))); if (THREE.ShapeUtils.isClockWise(v[0])) v[0].reverse(); for (const h of v.slice(1)) if (!THREE.ShapeUtils.isClockWise(h)) h.reverse(); const all = v.flat(); for (const f of THREE.ShapeUtils.triangulateShape(v[0], v.slice(1))) for (const i of f) tris.push(all[i].x, y([all[i].x, all[i].y]), all[i].y) }
  /** A wall along an outline, half a metre at a time, open where a door goes through it at that height. */
  const fence = (o: Outline, y0: number, y1: number, open: (x: number, z: number) => boolean) => { for (const q of o.rings()) q.forEach((a, i) => { const b = q[(i + 1) % q.length], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.12), at = (k: number): Pt => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]; let from = -1
    for (let k = 0; k <= n; k++) { const m = at(k + 0.5), shut = k < n && !open(m[0], m[1]); if (shut && from < 0) from = k; if (!shut && from >= 0) { const p = at(from), r = at(k); quad([p[0], y0, p[1]], [r[0], y0, r[1]], [r[0], y1, r[1]], [p[0], y1, p[1]]); from = -1 } } }) }
  const doorAt = (y: number) => (x: number, z: number) => doors.some((d) => { const f = d.out.holds(x, z) ? d.floors(x, z)[0] : Infinity; return y + 0.5 > f && y < f + 2.2 })
  const wall = (o: Outline, y0: number, y1: number, but: (x: number, z: number) => boolean = () => false) => { for (let y = y0; y < y1 - 0.01; y += 0.5) fence(o, y, Math.min(y1, y + 0.5), (x, z) => but(x, z) || doorAt(y)(x, z)) }

  for (const r of l.rooms) {
    if (typeof r.y === 'function') continue // slopes are carved elsewhere
    const o = outline(r.shape), y = r.y ?? 0, wells = stairs.filter(({ s }) => y > s.y0 + 1 && o.depth(...s.c) > s.r).map(({ s }) => outline({ k: 'circle', c: s.c, r: s.r }).rings()[0])
    sheet([...o.rings(), ...wells], () => y)
    if (r.h || !r.within || r.level) wall(o, y, y + (r.h ?? (r.level ? 1.1 : 8)))
  }
  for (const d of doors) {
    if (d.out.shape.k !== 'strip') continue
    const f = (p: Pt) => d.floors(...p)[0], { p: P, q: Q, w } = d.out.shape, L = Math.hypot(Q[0] - P[0], Q[1] - P[1]), nx = ((Q[1] - P[1]) / L) * (w / 2), nz = (-(Q[0] - P[0]) / L) * (w / 2), q: Pt[] = [[P[0] + nx, P[1] + nz], [Q[0] + nx, Q[1] + nz], [Q[0] - nx, Q[1] - nz], [P[0] - nx, P[1] - nz]], end = q.map((p): V3 => [p[0], f(p), p[1]]); quad(end[0], end[1], end[2], end[3])
    const hole = (x: number, z: number) => g.spaces.some((s) => s !== d && s.kind !== 'door' && s.out.holds(x, z) && s.floors(x, z).some((v) => Math.abs(v - f([x, z])) < 1.5)), n = 60
    for (const [a, b] of [[q[0], q[1]], [q[3], q[2]]]) for (let k = 0; k < n; k++) { const p = [0, 1].map((e): Pt => [a[0] + ((b[0] - a[0]) * (k + e)) / n, a[1] + ((b[1] - a[1]) * (k + e)) / n]), m: Pt = [(p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2]; if (!hole(...m)) quad([p[0][0], f(p[0]), p[0][1]], [p[1][0], f(p[1]), p[1][1]], [p[1][0], f(p[1]) + 2.2, p[1][1]], [p[0][0], f(p[0]) + 2.2, p[0][1]]) }
  }
  for (const { s, t } of stairs) {
    // steps of one height, flat landings, a pillar in the middle and the round wall about them
    const steps = Math.ceil((s.y1 - s.y0) / 0.18), tread = (t.sweep - 60) / steps, at = (u: number, r: number, y: number): V3 => { const p = polar(s.c, r, s.foot + t.dir * u); return [p[0], y, p[1]] }
    const slab = (u0: number, u1: number, y: number) => { const n = Math.ceil((u1 - u0) / 10); for (let k = 0; k < n; k++) { const a = u0 + ((u1 - u0) * k) / n, b = u0 + ((u1 - u0) * (k + 1)) / n; quad(at(a, t.core, y), at(b, t.core, y), at(b, s.r, y), at(a, s.r, y)) } }
    slab(-30, 30, s.y0); slab(t.sweep - 30, t.sweep + 30, s.y1)
    for (const [u, y] of [[-30, s.y0], [t.sweep + 30, s.y1]]) quad(at(u, t.core, y), at(u, s.r, y), at(u, s.r, y + 2), at(u, t.core, y + 2)) // a landing ends at a wall: beyond it lies another turn
    for (let k = 0; k < steps; k++) { const u = 30 + k * tread, y = s.y0 + ((k + 1) / steps) * (s.y1 - s.y0), d = y - (s.y1 - s.y0) / steps; slab(u, u + tread, y); quad(at(u, t.core, d), at(u, s.r, d), at(u, s.r, y), at(u, t.core, y)) }
    for (let u = 0; u < 360; u += 5) { quad(at(u, t.core, s.y0), at(u + 5, t.core, s.y0), at(u + 5, t.core, s.y1 + 1), at(u, t.core, s.y1 + 1)); const p = polar(s.c, s.r, s.foot + t.dir * (u + 2.5)); for (let y = s.y0; y < s.y1 + 1; y += 0.5) if (!doors.some((d) => d.id.startsWith(`${s.id}.`) && d.out.holds(...p) && y + 0.5 > d.floors(...p)[0] && y < d.floors(...p)[0] + 2.2)) quad(at(u, s.r, y), at(u + 5, s.r, y), at(u + 5, s.r, y + 0.5), at(u, s.r, y + 0.5)) }
  }
  for (const s of l.solids ?? []) wall(outline(s.shape), 0, 3, (x, z) => inner.some((o) => o.holds(x, z)))
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(tris), 3)); geo.setIndex([...Array(tris.length / 3).keys()])
  return new Collider(new MeshBVH(geo))
}
