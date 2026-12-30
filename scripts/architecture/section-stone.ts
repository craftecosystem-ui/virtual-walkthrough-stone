/**
 * What a cut through the museum shows, asked of the museum itself. Two things are read, and nothing is typed:
 * - the plan in plain volumes (scripts/world/plain.ts, from src/stone/world): is this point rock or air?
 * - the finished stone one touches (public/world/touch.bin, made from the carved palace): what is seen beyond the cut, and where carving goes further than the plan.
 */
import fs from 'node:fs'
import path from 'node:path'
import * as THREE from 'three'
import sharp from 'sharp'
import { contours } from '../../.claude/skills/walkthrough-architecture/scripts/draw-lib.mjs'
import { colliderOf, unpacked } from '../../src/stone/world/collide'
import { MONO, mountainY } from '../../src/stone/world/plan'
import type { Pt } from '../../src/stone/world/outline'
import { plain } from '../world/plain'

/** One stretch of a section: `at` gives the place on the plan for a place along the drawing, `d` the way one looks. */
export interface Leg { h0: number; h1: number; at: (h: number) => Pt; d: Pt }
export interface Seen { /** the cut rock, as closed lines [along, up] */ rock: [number, number][][]; /** its edges alone, without the sides of the drawing */ edges: [number, number][][]; /** what lies beyond, as a picture */ image: string; box: [number, number, number, number]; /** whether a point of the section is rock */ solid: (h: number, y: number) => boolean; /** metres from the cut to what is seen there; Infinity: the sky */ far: (h: number, y: number) => number }

const file = fs.readFileSync(path.join(import.meta.dirname, '../../public/world/touch.bin'))
const mesh = await unpacked(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer), stone = colliderOf(mesh), { air } = plain({ only: new Set() })
const ray = new THREE.Ray(), AXES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map((v) => new THREE.Vector3(...(v as [number, number, number])))
const cast = (x: number, y: number, z: number, d: THREE.Vector3, far = Infinity) => { ray.origin.set(x, y, z); ray.direction.copy(d); return stone.bvh.raycastFirst(ray, THREE.DoubleSide, 0, far) }
/** The highest corner of the finished stone within `r` of a place: the tip of the tower. */
export const tipOf = (x: number, z: number, r: number) => { let m = -Infinity; for (let i = 0; i < mesh.pos.length; i += 3) if (Math.hypot(mesh.pos[i]! - x, mesh.pos[i + 2]! - z) < r) m = Math.max(m, mesh.pos[i + 1]!); return m }

/** Rock or air: from a point in the rock one sees the backs of the walls round it, from the open their faces. The plan has the casting vote where the stone says nothing. */
function rockAt(x: number, y: number, z: number): boolean {
  // the plan's air is only what was cut out: over the mountain's skin there is air too
  const open = air(x, y, z) || y > mountainY(x, z) || !cast(x, y, z, AXES[2]!), tower = y > 0.02 && y < 40 && Math.max(Math.abs(x), Math.abs(z - MONO.z)) < 13; let v = open ? -1.6 : 1.6
  if (y < -0.05) return !open // under the floor the plan says all
  for (const d of AXES) { const q = cast(x, y, z, d, 60); if (q?.face) v += (q.face.normal.dot(d) > 0 ? 1 : -1) * (tower ? 1 : 0.8) * (q.distance < 1.2 ? 1.3 : 1) }
  return v > 0
}

const lerp = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i]! - v) * t)
const clamp = (v: number) => Math.max(0, Math.min(1, v))

/** `k`: points a metre of the picture, `m` of the cut. */
export async function look(legs: Leg[], [y0, y1]: [number, number], { k = 16, m = 8, haze = 170 } = {}): Promise<Seen> {
  const h0 = legs[0]!.h0, h1 = legs.at(-1)!.h1, legAt = (h: number) => legs.find((l) => h < l.h1) ?? legs.at(-1)!
  // the cut
  const nx = Math.ceil((h1 - h0) * m) + 1, ny = Math.ceil((y1 - y0) * m) + 1, G = new Float32Array(nx * ny)
  for (let i = 0; i < nx; i++) { const h = h0 + i / m, l = legAt(Math.min(h, h1 - 1e-6)), [x, z] = l.at(h + 1e-4); for (let j = 0; j < ny; j++) G[j * nx + i] = rockAt(x + 0.013, y0 + j / m, z + 0.013) ? 1 : 0 }
  // specks: a point unlike most of the eight round it
  for (let n = 0; n < 2; n++) { const was = G.slice(); for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { let s = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (a || b) s += was[(j + a) * nx + i + b]!; if (s <= 2) G[j * nx + i] = 0; else if (s >= 6) G[j * nx + i] = 1 } }
  const g = (i: number, j: number) => (i < 0 || j < 0 || i >= nx || j >= ny ? 0 : G[j * nx + i]!), solid = (h: number, y: number) => g(Math.round((h - h0) * m), Math.round((y - y0) * m)) > 0.5
  const soft = (i: number, j: number) => 0.4 * g(i, j) + 0.15 * (g(i - 1, j) + g(i + 1, j) + g(i, j - 1) + g(i, j + 1))
  const lines = contours((i: number, j: number) => soft(Math.round(i), Math.round(j)), [-2, -2, nx + 1, ny + 1], 1, [0.5]) as { line: [number, number][] }[]
  const area = (q: [number, number][]) => Math.abs(q.reduce((s, a, i) => { const b = q[(i + 1) % q.length]!; return s + a[0] * b[1] - b[0] * a[1] }, 0) / 2)
  const rock = lines.map(({ line }) => line.map(([i, j]): [number, number] => [h0 + i / m, y0 + j / m])).filter((q) => area(q) > 0.9).map((q) => thinned(q, 0.045))
  const border = ([h, y]: [number, number]) => h < h0 + 0.1 || h > h1 - 0.25 || y < y0 + 0.1, edges: [number, number][][] = []
  for (const q of rock) { let run: [number, number][] = []; for (let i = 0; i <= q.length; i++) { const p = q[i % q.length]!; if (border(p)) { if (run.length > 1) edges.push(run); run = [] } else run.push(p) } if (run.length > 1) edges.push(run) }
  // beyond it
  const W = Math.round((h1 - h0) * k), H = Math.round((y1 - y0) * k), D = new Float32Array(W * H).fill(Infinity), N = new Float32Array(W * H * 3), dir = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), right = new THREE.Vector3(), lamp = new THREE.Vector3()
  for (let i = 0; i < W; i++) {
    const h = h0 + (i + 0.5) / k, l = legAt(h), [x, z] = l.at(h); dir.set(l.d[0], 0, l.d[1]).normalize(); right.crossVectors(dir, up)
    for (let j = 0; j < H; j++) { const y = y1 - (j + 0.5) / k; if (solid(h, y)) continue; const q = cast(x, y, z, dir, 420); if (!q?.face) continue
      const o = j * W + i, s = q.face.normal.dot(dir) > 0 ? -1 : 1; D[o] = q.distance; N[o * 3] = q.face.normal.dot(right) * s; N[o * 3 + 1] = q.face.normal.y * s; N[o * 3 + 2] = -q.face.normal.dot(dir) * s }
  }
  // depth round each point, for the shade that gathers in what lies deeper
  const px = Buffer.alloc(W * H * 4), R = [2, 6, 14].map((r) => Math.max(1, Math.round((r * k) / 16)))
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const o = j * W + i, d = D[o]!; if (d === Infinity) continue
    lamp.set(-0.5, 0.62, 0.6).normalize(); const lit = clamp(N[o * 3]! * lamp.x + N[o * 3 + 1]! * lamp.y + N[o * 3 + 2]! * lamp.z)
    let deep = 0, edge = 0; for (const r of R) for (const [a, b] of [[r, 0], [-r, 0], [0, r], [0, -r], [r, r], [-r, -r], [r, -r], [-r, r]]) { const u = i + a!, v = j + b!; if (u < 0 || v < 0 || u >= W || v >= H) continue; const e = D[v * W + u]!; if (e < d) deep += clamp((d - e) / (0.25 + r / k)) * (d - e < 6 ? 1 : 0.35) }
    for (const [a, b] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const u = i + a!, v = j + b!; if (u < 0 || v < 0 || u >= W || v >= H) continue; const e = D[v * W + u]!, w = (v * W + u) * 3; if (e - d > 0.3 + d * 0.012) edge = Math.max(edge, 0.62); else if (Math.abs(e - d) < 1 && N[o * 3]! * N[w]! + N[o * 3 + 1]! * N[w + 1]! + N[o * 3 + 2]! * N[w + 2]! < 0.75) edge = Math.max(edge, 0.2) }
    const far = clamp((d - 25) / haze) * 0.8, t = clamp(0.22 + 0.9 * lit) * (1 - 0.6 * clamp(deep / 14)); let c = lerp([104, 82, 62], [250, 240, 219], t); c = lerp(c, [58, 45, 35], edge * (1 - far)); c = lerp(c, [226, 218, 203], far)
    px.set([...c.map(Math.round), 255], o * 4)
  }
  const png = await sharp(px, { raw: { width: W, height: H, channels: 4 } }).png({ palette: true, colours: 128, quality: 82, effort: 8 }).toBuffer()
  return { rock, edges, image: `data:image/png;base64,${png.toString('base64')}`, box: [h0, y0, h1, y1], solid, far: (h, y) => D[Math.floor((y1 - y) * k) * W + Math.floor((h - h0) * k)] ?? Infinity }
}
/** Fewer points, none further off than `e` metres. */
function thinned(q: [number, number][], e: number): [number, number][] {
  const keep = new Uint8Array(q.length), todo: [number, number][] = [[0, q.length - 1]]; keep[0] = keep[q.length - 1] = 1
  while (todo.length) { const [a, b] = todo.pop()!, A = q[a]!, B = q[b]!, dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy); let best = e, at = -1; for (let i = a + 1; i < b; i++) { const P = q[i]!, d = l < 1e-6 ? Math.hypot(P[0] - A[0], P[1] - A[1]) : Math.abs(dx * (P[1] - A[1]) - dy * (P[0] - A[0])) / l; if (d > best) { best = d; at = i } } if (at > 0) { keep[at] = 1; todo.push([a, at], [at, b]) } }
  return q.filter((_, i) => keep[i])
}
