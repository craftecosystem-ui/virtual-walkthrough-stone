/** The landing page's pictures: every room has one, and no camera stands in the rock. */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { test } from 'node:test'
import { Vector3 } from 'three'
import { ROOM_SHOTS, SHOTS } from '../../docs/tools/landing-shots'
import * as P from '../../src/stone/world/plan'
import { stone } from './stone'

test('every room has its picture, taken from its own floor', () => {
  assert.deepEqual(ROOM_SHOTS.map((s) => s.name), P.ZONES.map((z) => z.id)); const bad: string[] = []
  for (const { name, eye: [x, y, z] } of ROOM_SHOTS) { const g = P.groundY(x, z, y); if (P.zoneIn(x, y, z) !== name || !P.walkable(x, z, g) || Math.abs(y - P.EYE - g) > 0.05) bad.push(`${name}: in ${P.zoneIn(x, y, z)}, ${(y - g).toFixed(2)} m over the floor`) }
  assert.deepEqual(bad, [])
})
test('every camera has air round it and sees at least two metres', async () => {
  const c = await stone(), bad: string[] = []
  for (const { name, eye: [x, y, z], look } of SHOTS) { const d = look.map((v, k) => v - [x, y, z][k]), l = Math.hypot(...d), far = c.cast(new Vector3(x, y, z), new Vector3(...d).divideScalar(l), 3); if (!c.free(x, y - 0.35, z, 0, 0.7, 0.3, []) || far < 2) bad.push(`${name}: ${far.toFixed(1)} m`) }
  assert.deepEqual(bad, [])
})
// deploy.yml runs the tests for main and for whatever wants to become main
test('what is released shows a picture of every room', { skip: process.env.GITHUB_BASE_REF !== 'main' && process.env.GITHUB_REF !== 'refs/heads/main' && 'only on the way to main' }, () => {
  const have = new Set((JSON.parse(fs.readFileSync('app/landing/captured.json', 'utf8')) as { files: string[] }).files); assert.deepEqual(P.ZONES.map((z) => z.id).filter((id) => !have.has(`${id}.webp`)), [])
})
