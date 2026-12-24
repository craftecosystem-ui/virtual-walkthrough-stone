/** The stone the tests walk on: the carved palace, or, while a new plan waits for its carving, the same plan in plain volumes (scripts/world/plain.ts). */
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import * as THREE from 'three'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { MeshoptDecoder } from 'meshoptimizer'
import { MeshBVH } from 'three-mesh-bvh'
import { plain } from '../../scripts/world/plain'
import { Collider, openCollider } from '../../src/stone/world/collide'

/** Say true again once public/world is baked from the plan as it stands (docs/ARCHITECTURE.md, stage 3). */
export const CARVED = false

export interface Palace { pos: Float32Array; idx: Uint32Array; own: string[] }
const LEAF = 0.1
/** Windows refuses when another test has just put the same file there: then that one is taken. */
const put = (from: string, to: string) => { try { fs.renameSync(from, to) } catch (e) { if (!fs.existsSync(to)) throw e; fs.rmSync(from, { force: true }) } }
function volumes(): Palace {
  // cut once for all the tests of a run: the same plan gives the same stone
  const key = createHash('sha1'); for (const f of ['src/stone/world/plan.ts', 'src/stone/world/base.ts', 'src/stone/world/north.ts', 'scripts/world/plain-north.ts', 'src/stone/world/layout.ts', 'src/stone/world/outline.ts', 'scripts/world/plain.ts']) key.update(fs.readFileSync(f)); const file = path.join(os.tmpdir(), `stone-plain-${key.digest('hex').slice(0, 16)}-${LEAF}`)
  if (!fs.existsSync(file + '.json')) { const p = plain({ leaf: LEAF }), part = `${file}.${process.pid}`, runs: [string, number][] = []; for (const z of p.own) if (runs.at(-1)?.[0] === z) runs.at(-1)![1]++; else runs.push([z, 1]); fs.writeFileSync(part, new Uint8Array(p.pos.buffer)); put(part, file + '.bin'); fs.writeFileSync(part, JSON.stringify(runs)); put(part, file + '.json') }
  const raw = fs.readFileSync(file + '.bin'), pos = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)), own = (JSON.parse(fs.readFileSync(file + '.json', 'utf8')) as [string, number][]).flatMap(([z, n]) => Array<string>(n).fill(z))
  return { pos, idx: Uint32Array.from({ length: pos.length / 3 }, (_, i) => i), own }
}
const geometry = ({ pos, idx }: Palace) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1)); return g }
/** What a body touches. */
export const stone = async (): Promise<Collider> => (CARVED ? openCollider(new Uint8Array(fs.readFileSync('public/world/touch.bin')).buffer) : new Collider(new MeshBVH(geometry(volumes()))))
/** What is drawn, each triangle with the room whose file it is in. */
export async function palace(): Promise<Palace> {
  if (!CARVED) return volumes()
  await MeshoptDecoder.ready
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder }), man = JSON.parse(fs.readFileSync('public/world/manifest.json', 'utf8')), pos: number[] = [], idx: number[] = [], own: string[] = []
  for (const [zone, m] of Object.entries<{ file: string; lo: number[]; ext: number }>(man.chunks)) {
    if (zone === 'land' || zone === 'plinth' || !fs.existsSync(`public/world/${m.file}`)) continue
    const doc = await io.read(`public/world/${m.file}`)
    for (const p of doc.getRoot().listMeshes().slice(0, 1).flatMap((x) => x.listPrimitives())) {
      const a = p.getAttribute('POSITION')!, I = p.getIndices()!, base = pos.length / 3, v = [0, 0, 0]
      for (let i = 0; i < a.getCount(); i++) { a.getElement(i, v); pos.push(m.lo[0] + v[0] * m.ext, m.lo[1] + v[1] * m.ext, m.lo[2] + v[2] * m.ext) }
      for (let i = 0; i < I.getCount(); i++) idx.push(base + I.getScalar(i)); for (let i = 0; i < I.getCount() / 3; i++) own.push(zone === 'pillars' ? 'hall' : zone.replace('+', '')) // kept in a file of their own, seen with the hall
    }
  }
  return { pos: new Float32Array(pos), idx: new Uint32Array(idx), own }
}
export { geometry }
