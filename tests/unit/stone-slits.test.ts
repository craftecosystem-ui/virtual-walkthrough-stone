/**
 * The floor one walks on. The walls file is coarser than the stone one sees, and here and there two of its faces leave a slit. Each is crossed by the real body in eight directions, walking and
 * running, twice with the start a little moved. Who sinks more than a step, falls, is lost or sticks is a fault. The harmless ones are written down by place (slits.json): one more is a fault too.
 */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import * as THREE from 'three'
import { Body, REST, STEP } from '../../src/stone/world/body'
import * as P from '../../src/stone/world/plan'
import { CARVED, stone } from './stone'

const KNOWN = 'tests/unit/slits.json', DOWN = new THREE.Vector3(0, -1, 0)
type Slit = { zone: string; x: number; g: number; z: number }
const name = (s: Slit) => `${s.zone} ${s.x.toFixed(1)},${s.g.toFixed(1)},${s.z.toFixed(1)}`

test('every slit in the walked floor is known, and is crossed without sinking or sticking', { skip: !CARVED && 'the plain volumes have none' }, async () => {
  const c = await stone(), open = (x: number, z: number, g: number) => c.cast(new THREE.Vector3(x, g + 1.4, z), DOWN, 3) === Infinity, slits: Slit[] = [], seen = new Set<string>()
  const add = (x: number, g: number, z: number) => { const s = { zone: P.zoneAt(x, z, g + 1), x, g, z }, k = name(s); if (!seen.has(k)) { seen.add(k); slits.push(s) } }
  // broader than 6 cm, on a net of 10 cm
  for (let x = P.REACH.x0; x <= P.REACH.x1; x += 0.1) for (let z = P.REACH.z0; z <= P.REACH.z1; z += 0.1) for (const g of P.floorsAt(x, z)) if (P.walkable(x, z, g) && open(x, z, g) && [[0.06, 0], [-0.06, 0], [0, 0.06], [0, -0.06]].filter(([a, b]) => open(x + a, z + b, g)).length >= 2) add(x, g, z)
  // and every place on the net of the plan's floors where the floor is not met at its height
  for (let x = P.REACH.x0; x <= P.REACH.x1; x += 0.7) for (let z = P.REACH.z0; z <= P.REACH.z1; z += 0.7) for (const g of P.floorsAt(x, z)) if (!(Math.abs(c.floor(x, g + 1.4, z, 3) - g) < 0.32)) add(x, g, z)

  const bad: string[] = [], ray = new THREE.Vector3(), way = new THREE.Vector3(); let walks = 0
  for (const s of slits) for (const run of [false, true]) for (const seed of [0, 1]) for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4 + seed * 0.19, dx = Math.sin(a), dz = Math.cos(a), off = seed * 0.07, x0 = s.x - dx + dz * off, z0 = s.z - dz - dx * off
    if (!P.walkable(x0, z0, s.g) || open(x0, z0, s.g)) continue // from a floor one can stand on, not from inside a wall
    const b = new Body(c); b.place(x0, s.g, z0); if (Math.abs(b.p.y - s.g) > 0.32 || !c.free(b.p.x, b.p.y, b.p.z, STEP, 1.78, 0.27)) continue
    walks++; let how = '', still = 0
    for (let t = 0; t < (run ? 0.5 : 0.9) && !how; t += 1 / 30) {
      const x = b.p.x, z = b.p.z; b.step(1 / 30, { ...REST, x: dx, z: dz, run })
      if (b.lost) how = 'is lost'; else if (b.fell) how = 'falls'
      else if (P.walkable(b.p.x, b.p.z, s.g) && Math.hypot(b.p.x - s.x, b.p.z - s.z) < 0.6 && b.p.y < s.g - STEP) how = `sinks to ${b.p.y.toFixed(2)}`
      still = Math.hypot(b.p.x - x, b.p.z - z) < 0.004 ? still + 1 : 0
    }
    // stands still at the slit though nothing is in the way there, and does not get on by themselves within a second
    if (!how && still > 5 && Math.hypot(b.p.x - s.x, b.p.z - s.z) < 0.45 && [STEP + 0.05, 0.9, 1.6].every((h) => c.cast(ray.set(b.p.x, b.p.y + h, b.p.z), way.set(dx, 0, dz), 0.6) === Infinity)) { const x = b.p.x, z = b.p.z; for (let t = 0; t < 1; t += 1 / 30) b.step(1 / 30, { ...REST, x: dx, z: dz, run }); if (Math.hypot(b.p.x - x, b.p.z - z) < 0.3) how = `sticks at ${x.toFixed(2)},${b.p.y.toFixed(2)},${z.toFixed(2)}` }
    // whoever stands there gets away again, one way or another, without a jump
    if (!how) { const { x, y, z } = b.p; let free = false; for (let q = 0; q < 8 && !free; q++) { const e = new Body(c), w = a + Math.PI + (q * Math.PI) / 4; e.place(x, y, z); e.p.set(x, y, z); for (let t = 0; t < 1; t += 1 / 30) e.step(1 / 30, { ...REST, x: Math.sin(w), z: Math.cos(w), run }); free = !e.lost && Math.hypot(e.p.x - x, e.p.z - z) > 0.6 } if (!free) how = `cannot get away from ${x.toFixed(2)},${y.toFixed(2)},${z.toFixed(2)}` }
    if (how) bad.push(`${name(s)}: ${run ? 'running' : 'walking'} ${k * 45}, ${seed}: ${how}`)
  }
  if (process.env.SLITS) fs.writeFileSync(process.env.SLITS, JSON.stringify(slits.map(name).sort(), null, 0))
  console.log(`${slits.length} places, ${walks} walks, ${bad.length} faults`); if (bad.length) console.log(bad.slice(0, 80).join('\n'))
  const known = new Set<string>(fs.existsSync(KNOWN) ? JSON.parse(fs.readFileSync(KNOWN, 'utf8')) : [])
  assert.deepEqual(bad, []); assert.deepEqual(slits.map(name).filter((n) => !known.has(n)), [], 'places not written down in slits.json')
})
