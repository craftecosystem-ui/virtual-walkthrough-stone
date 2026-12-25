/**
 * What the visitor can touch: the palace, the mountain's skin and its boulders as one simplified mesh with its search
 * tree already built (scripts/world/collide.mjs), and an upright cylinder for every sculpture. No page and no renderer in
 * here, so the robot that walks the museum before every release (scripts/world/roam.mjs) meets exactly the same stone.
 */
import * as THREE from 'three'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { ExtendedTriangle, MeshBVH, type SerializedBVH } from 'three-mesh-bvh'

const V = THREE.Vector3
export interface Post { x: number; z: number; r: number; y0: number; y1: number }
export interface Touch { /** out of the stone, unit length */ n: THREE.Vector3; depth: number }
/** Steeper than this is a wall, not a floor (cosine of about 50 degrees). */
export const FLOOR = 0.64

/**
 * The search tree is not sent whole. Its shape is one byte a box, in the order the tree is walked (which way it was cut, or 4 and the number of
 * triangles in it); the boxes themselves follow from the triangles, which lie in the tree's own order. A tenth of a millimetre wider than the triangles, so that no rounding lets a ray slip past the edge of a flat floor.
 */
const WIDER = 1e-4
export function grown(shape: Uint8Array, idx: Uint32Array, pos: Float32Array): ArrayBuffer {
  const n = shape.length, out = new ArrayBuffer(n * 32), f = new Float32Array(out), u = new Uint32Array(out), s = new Uint16Array(out), open: number[] = []
  // a box's first half is the next one; where its second half begins is known once the first is through
  for (let k = 0, at = 0; k < n; k++) {
    if (shape[k] < 4) { u[k * 8 + 7] = shape[k]; open.push(k); continue }
    u[k * 8 + 6] = at; s[k * 16 + 14] = shape[k] - 4; s[k * 16 + 15] = 0xffff; at += shape[k] - 4; const up = open.pop(); if (up !== undefined) u[up * 8 + 6] = k + 1 - up
  }
  for (let k = n - 1; k >= 0; k--) { const o = k * 8
    for (let a = 0; a < 3; a++) { let lo = Infinity, hi = -Infinity
      if (shape[k] < 4) { const l = o + 8 + a, r = o + u[o + 6] * 8 + a; lo = Math.min(f[l], f[r]); hi = Math.max(f[l + 3], f[r + 3]) }
      else { for (let i = u[o + 6] * 3, e = i + (shape[k] - 4) * 3; i < e; i++) { const v = pos[idx[i] * 3 + a]; if (v < lo) lo = v; if (v > hi) hi = v }
        lo -= WIDER; hi += WIDER }
      f[o + a] = lo; f[o + a + 3] = hi } }
  return out
}

interface Head { lo: number[]; ext: number; verts: number; tris: number; nodes: number; version: number; /** packed: the bytes of the triangles and of the places */ idx?: number; pos?: number }
/** The stone round the way in, cut out of the whole (scripts/world/touch-first.mjs): what one can meet between the cleft and the far side of the court. The rest follows while one is there. */
export const PART = { x: 50, z0: -5, z1: 165 }
/** `by`: metres one keeps from its edge. */
export const inPart = (x: number, z: number, by = 3) => Math.abs(x) < PART.x - by && z > PART.z0 + by && z < PART.z1 - by

/** What the file holds, unpacked: the places, the triangles and the tree over them. */
export interface Unpacked { pos: Float32Array<ArrayBuffer>; idx: Uint32Array<ArrayBuffer>; root: ArrayBuffer; version: number }
export const openCollider = async (buf: ArrayBuffer): Promise<Collider> => colliderOf(await unpacked(buf))
export async function unpacked(buf: ArrayBuffer): Promise<Unpacked> {
  const raw = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  const n = new DataView(raw).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, n))) as Head, pos = new Float32Array(h.verts * 3)
  let o = 4 + n, idx: Uint32Array<ArrayBuffer>, root: ArrayBuffer
  if (h.idx) {
    await MeshoptDecoder.ready; idx = new Uint32Array(h.tris * 3); const at = new Uint8Array(h.verts * 8), q = new Uint16Array(at.buffer)
    MeshoptDecoder.decodeIndexBuffer(new Uint8Array(idx.buffer), h.tris * 3, 4, new Uint8Array(raw, o, h.idx)); o += h.idx!; MeshoptDecoder.decodeVertexBuffer(at, h.verts, 8, new Uint8Array(raw, o, h.pos)); o += h.pos!
    for (let i = 0; i < h.verts; i++) for (let a = 0; a < 3; a++) pos[i * 3 + a] = h.lo[a] + (q[i * 4 + a] / 65535) * h.ext
    root = grown(new Uint8Array(raw, o, h.nodes), idx, pos)
  } else { // as it was written before the tree was packed
    idx = new Uint32Array(raw, o, h.tris * 3); o += idx.byteLength; root = raw.slice(o, o + h.nodes); o += h.nodes
    const q = new Uint16Array(raw, o, h.verts * 3); for (let i = 0; i < pos.length; i++) pos[i] = h.lo[i % 3] + (q[i] / 65535) * h.ext
  }
  return { pos, idx, root, version: h.version }
}
export function colliderOf({ pos, idx, root, version }: Unpacked): Collider {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1))
  return new Collider(MeshBVH.deserialize({ version, roots: [root], index: idx, indirectBuffer: null } as unknown as SerializedBVH, g))
}

/** Less than this is no touch. */
const HAIR = 0.02
export class Collider {
  posts: Post[] = []
  private ray = new THREE.Ray()
  private seg = new THREE.Line3()
  private box = new THREE.Box3()
  private a = new V()
  private b = new V()
  private fn = new V()
  private way = new V()
  constructor(public bvh: MeshBVH) {}

  /** First stone from `o` along `d`: how far, and which way its face looks (turned towards the ray). */
  cast(o: THREE.Vector3, d: THREE.Vector3, far: number, n?: THREE.Vector3): number {
    this.ray.origin.copy(o); this.ray.direction.copy(d); const h = this.bvh.raycastFirst(this.ray, THREE.DoubleSide, 0, far); if (!h || !h.face) return Infinity
    if (n) { n.copy(h.face.normal); if (n.dot(d) > 0) n.negate() }
    return h.distance
  }
  /** The floor under a point, no lower than `drop` below it. Walls and steep rock do not count. */
  floor(x: number, y: number, z: number, drop: number): number {
    this.a.set(x, y, z); const d = this.cast(this.a, DOWN, drop, this.fn); return d === Infinity || this.fn.y < FLOOR ? -Infinity : y - d
  }
  /**
   * Push an upright capsule (feet at p, from `lo` to `hi` above them, radius r) out of whatever it stands in.
   * Says what it touched. `p` is moved. `slide`: how far the sculptures may move it at most. What is returned: how deep it still stands in one of them.
   * The stone comes last, so that it has the last word.
   */
  push(p: THREE.Vector3, lo: number, hi: number, r: number, out: Touch[], turns = 4, slide = Infinity): number {
    const s = this.seg, bx = this.box, deep = this.aside(p, lo, hi, r, out, turns, slide)
    for (let k = 0; k < turns; k++) {
      s.start.set(p.x, p.y + lo + r, p.z); s.end.set(p.x, p.y + hi - r, p.z); bx.makeEmpty(); bx.expandByPoint(s.start); bx.expandByPoint(s.end); bx.expandByScalar(r)
      let best = 1e-4, nx = 0, ny = 0, nz = 0
      this.bvh.shapecast({
        intersectsBounds: (q) => q.intersectsBox(bx),
        intersectsTriangle: (t: ExtendedTriangle) => {
          const d = t.closestPointToSegment(s, this.a, this.b); if (d >= r) return false
          const dep = r - d; if (dep <= best) return false
          if (d > 1e-5) { const w = this.b.sub(this.a); nx = w.x / d; ny = w.y / d; nz = w.z / d } else { t.getNormal(this.fn); const c = this.fn.dot(this.b.set(p.x - this.a.x, p.y + (lo + hi) / 2 - this.a.y, p.z - this.a.z)) < 0 ? -1 : 1; nx = this.fn.x * c; ny = this.fn.y * c; nz = this.fn.z * c }
          best = dep; return false
        },
      })
      if (best <= 1e-4) return deep
      p.x += nx * best; p.y += ny * best; p.z += nz * best; out.push({ n: new V(nx, ny, nz), depth: best })
    }
    return deep
  }
  /**
   * Nobody stands on a sculpture: its cylinders only ever push sideways, no further than `left` in all, and never through stone. Many stand for one large work, and whoever
   * came down on top of the winged lion beside the Ambulatory's wall was once pushed out of all ten in one step, into the inside of that wall. Where stone is in the way one slides along it.
   */
  private aside(p: THREE.Vector3, lo: number, hi: number, r: number, out: Touch[], turns: number, left: number): number {
    let nx = 0, nz = 0, sx = 0, sz = 0
    const deepest = () => { let best = 1e-4; sx = sz = 0; for (const c of this.posts) {
      if (p.y + hi < c.y0 || p.y > c.y1) continue
      const dx = p.x - c.x, dz = p.z - c.z, q = Math.hypot(dx, dz), dep = c.r + r - q; if (dep <= 1e-4) continue
      const x = q > 1e-4 ? dx / q : 1, z = q > 1e-4 ? dz / q : 0; sx += x * dep; sz += z * dep; if (dep > best) { best = dep; nx = x; nz = z }
    } return best > 1e-4 ? best : 0 }
    let deep = deepest()
    for (let k = 0; k < turns && deep && left > 1e-5; k++) {
      const want = Math.min(deep, left), go = this.room(p, nx, nz, want, lo + r, hi - r, r), wx = this.fn.x, wz = this.fn.z; p.x += nx * go; p.z += nz * go; left -= go; out.push({ n: new V(nx, 0, nz), depth: deep })
      if (go < want - 1e-4) { // along the stone, to the side where less of the work stands
        const l = Math.hypot(wx, wz); if (l > 0.2) { const side = -wz * sx + wx * sz < 0 ? -1 : 1, tx = (-wz / l) * side, tz = (wx / l) * side, on = this.room(p, tx, tz, Math.min(left, want - go), lo + r, hi - r, r); p.x += tx * on; p.z += tz * on }
        return deepest()
      }
      deep = deepest()
    }
    return deep
  }
  /** How far of `want` an upright body can go that way before it touches stone; the face it would meet is left in `fn`. */
  private room(p: THREE.Vector3, dx: number, dz: number, want: number, low: number, high: number, r: number): number {
    let go = want; const w = this.b.set(0, 0, 0); this.way.set(dx, 0, dz)
    for (const y of [low, (low + high) / 2, high]) { const q = this.cast(this.a.set(p.x, p.y + y, p.z), this.way, want + r, this.fn) - r; if (q < go) { go = Math.max(0, q); w.copy(this.fn) } }
    this.fn.copy(w); return go
  }
  /**
   * How much of the way from one place to another an upright body may go, 0 to 1, before its middle would enter stone: looked at the knees, the waist and the head. Only the front of a
   * face shuts the way. Who stands with the middle in a boulder meets the backs of its faces, and that is the way out.
   */
  open(x: number, y: number, z: number, to: THREE.Vector3, lo: number, hi: number, r: number): number {
    const d = this.way.set(to.x - x, to.y - y, to.z - z), l = d.length(); if (l < 1e-6) return 1
    d.divideScalar(l); let far = l; for (const h of [lo + r, (lo + hi) / 2, hi - r]) for (let at = 0, k = 0; k < 6 && at < far; k++) {
      this.ray.origin.set(x + d.x * at, y + h + d.y * at, z + d.z * at); this.ray.direction.copy(d); const q = this.bvh.raycastFirst(this.ray, THREE.DoubleSide, 0, far - at); if (!q || !q.face) break
      if (q.face.normal.dot(d) < 0) { far = Math.max(0, at + q.distance - 0.02); break } at += q.distance + 1e-3
    }
    return far / l
  }
  /**
   * Whether a capsule standing there would touch anything by more than a hair: what `push` would say, but done at the first thing that is deep
   * enough, and without measuring triangles that lie beside the capsule's box. `posts`: those near enough to matter, if one knows them. The search for a way asks this tens of thousands of times.
   */
  free(x: number, y: number, z: number, lo: number, hi: number, r: number, posts: readonly Post[] = this.posts): boolean {
    for (const c of posts) if (y + hi >= c.y0 && y <= c.y1 && c.r + r - Math.hypot(x - c.x, z - c.z) >= HAIR) return false
    const s = this.seg, bx = this.box; s.start.set(x, y + lo + r, z); s.end.set(x, y + hi - r, z); bx.makeEmpty(); bx.expandByPoint(s.start); bx.expandByPoint(s.end); bx.expandByScalar(r); const { min, max } = bx
    return !this.bvh.shapecast({
      intersectsBounds: (q) => q.intersectsBox(bx),
      intersectsTriangle: (t: ExtendedTriangle) => { const { a, b, c } = t
        if ((a.x < min.x && b.x < min.x && c.x < min.x) || (a.x > max.x && b.x > max.x && c.x > max.x) || (a.z < min.z && b.z < min.z && c.z < min.z) || (a.z > max.z && b.z > max.z && c.z > max.z) || (a.y < min.y && b.y < min.y && c.y < min.y) || (a.y > max.y && b.y > max.y && c.y > max.y)) return false
        return r - t.closestPointToSegment(s, this.a, this.b) >= HAIR
      },
    })
  }
}
const DOWN = new V(0, -1, 0)
