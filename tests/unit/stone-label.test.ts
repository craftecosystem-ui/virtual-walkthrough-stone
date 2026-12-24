/** Before every work, on the very place "take me there" leads to, its own name is read and E opens it; and the ways up and down answer from their own places. */
import assert from 'node:assert/strict'
import test from 'node:test'
import * as THREE from 'three'
import { footprint, standing } from '../../src/stone/content/fit'
import { bundledContent } from '../../src/stone/content/seed'
import { arrival, beforeWork, type Pose } from '../../src/stone/world/before'
import { EYE } from '../../src/stone/world/plan'
import * as P from '../../src/stone/world/plan'
import { faced, wayAt, type Stood } from '../../src/stone/world/faced'
import { placesOf } from '../../src/stone/world/twins'
import { stone } from './stone'

const pieces = bundledContent().pieces, obs = [...standing(pieces), ...P.STATIONS.filter((s) => s.kind === 'making').map((s) => ({ x: s.x, z: s.z, r: s.r, y0: s.y - 0.2, y1: s.y + 2.6 }))]
const works: Stood[] = pieces.flatMap((p) => placesOf(p, pieces).map((slot) => ({ id: p.id, slot, height: p.height, radius: footprint(p, slot)?.r ?? 0.6 }))), c = await stone(), eye = new THREE.Vector3(), dir = new THREE.Vector3()
/** What one reads there: a work, or a way up or down, which E would take first. */
function reads([x, z, yaw, , y]: Pose) {
  const zone = P.zoneAt(x, z, y), q = faced({ x, z, yaw: (yaw * Math.PI) / 180 }, zone, works, (o) => { eye.set(x, y + EYE, z); dir.set(o.slot.x, o.slot.y + o.height / 2, o.slot.z).sub(eye); const l = dir.length(); return c.cast(eye, dir.divideScalar(l), Math.max(0.1, l - o.radius - 0.2)) === Infinity })
  return wayAt({ x, y, z }, zone, !!q) ?? q
}
test('before every work one reads its own name, and no way leads off in its place', () => {
  const bad: string[] = []; let n = 0
  for (const w of works) { const at = beforeWork(obs, w.slot, w.height); if (!at) { bad.push(`${w.id} on ${w.slot.id}: nowhere to stand`); continue } n++; const r = reads(at); if (r !== w) bad.push(`${w.id} on ${w.slot.id}: ${typeof r === 'string' ? `the way ${r}` : r ? `the name of ${r.id}` : 'no name'}`) }
  assert.ok(n >= 190, String(n)); assert.deepEqual(bad, [])
})
test('the ways up and down answer from their own places', () => {
  assert.equal(reads(arrival('rim')), 'down'); const [x, z] = P.RIM.door, y = P.groundY(x, z, 0); assert.equal(wayAt({ x, y, z }, P.zoneAt(x, z, y), true), 'up')
  assert.equal(wayAt({ x: x + 5, y, z }, P.zoneAt(x + 5, z, y), false), null, 'and not from five metres off')
})
