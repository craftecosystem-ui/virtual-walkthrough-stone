/**
 * What the visitor can touch: the palace, the mountain's skin and its boulders as one simplified mesh with its search
 * tree already built (scripts/world/collide.mjs), and an upright cylinder for every sculpture. No page and no renderer in
 * here, so the robot that walks the museum before every release (scripts/world/roam.mjs) meets exactly the same stone.
 */
import * as THREE from 'three'
import { ExtendedTriangle, MeshBVH, type SerializedBVH } from 'three-mesh-bvh'

const V = THREE.Vector3
export interface Post { x: number; z: number; r: number; y0: number; y1: number }
export interface Touch { /** out of the stone, unit length */ n: THREE.Vector3; depth: number }
/** Steeper than this is a wall, not a floor (cosine of about 50 degrees). */
export const FLOOR = 0.64

export async function openCollider(buf: ArrayBuffer): Promise<Collider> {
  const raw = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  const n = new DataView(raw).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, n))) as { lo: number[]; ext: number; verts: number; tris: number; nodes: number; version: number }
  let o = 4 + n; const idx = new Uint32Array(raw, o, h.tris * 3); o += idx.byteLength; const root = raw.slice(o, o + h.nodes); o += h.nodes
  const q = new Uint16Array(raw, o, h.verts * 3), pos = new Float32Array(h.verts * 3); for (let i = 0; i < pos.length; i++) pos[i] = h.lo[i % 3] + (q[i] / 65535) * h.ext
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1))
  return new Collider(MeshBVH.deserialize({ version: h.version, roots: [root], index: idx, indirectBuffer: null } as unknown as SerializedBVH, g))
}

export class Collider {
  posts: Post[] = []
  private ray = new THREE.Ray()
  private seg = new THREE.Line3()
  private box = new THREE.Box3()
  private a = new V()
  private b = new V()
  private fn = new V()
  constructor(readonly bvh: MeshBVH) {}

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
   * Says what it touched. `p` is moved.
   */
  push(p: THREE.Vector3, lo: number, hi: number, r: number, out: Touch[], turns = 4): void {
    const s = this.seg, bx = this.box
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
      for (const c of this.posts) { // nobody stands on a sculpture: its cylinder only ever pushes sideways
        if (p.y + hi < c.y0 || p.y > c.y1) continue
        const dx = p.x - c.x, dz = p.z - c.z, q = Math.hypot(dx, dz), dep = c.r + r - q; if (dep > best) { best = dep; if (q > 1e-4) { nx = dx / q; nz = dz / q } else { nx = 1; nz = 0 } ny = 0 }
      }
      if (best <= 1e-4) return
      p.x += nx * best; p.y += ny * best; p.z += nz * best; out.push({ n: new V(nx, ny, nz), depth: best })
    }
  }
  /** Whether a capsule standing there would touch anything by more than a hair. */
  free(x: number, y: number, z: number, lo: number, hi: number, r: number): boolean { const t: Touch[] = []; this.push(this.fnp.set(x, y, z), lo, hi, r, t, 1); return !t.length || t[0].depth < 0.02 }
  private fnp = new V()
}
const DOWN = new V(0, -1, 0)
