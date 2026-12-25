/** What is sent to the visitor, as it lies in public/world: the walls one sees, the floor one walks on and the table of what is seen are of one stone, and there is a floor under every start and before every work. */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import zlib from 'node:zlib'
// @ts-expect-error a script without types
import { nameOf } from '../../scripts/world/touch.mjs'
import { rainedOf } from '../../src/stone/engine/rained'
import { sightOf, stoneName } from '../../src/stone/engine/sight'
import { bundledContent } from '../../src/stone/content/seed'
import { standing } from '../../src/stone/content/fit'
import { placesOf } from '../../src/stone/world/twins'
import { arrival, beforeStation, beforeWork, type Pose } from '../../src/stone/world/before'
import { Body, REST } from '../../src/stone/world/body'
import { openCollider } from '../../src/stone/world/collide'
import { filmAt } from '../../src/stone/content/film'
import { KEYS } from '../../src/stone/engine/film'
import { FRAMES, standFor } from '../../src/stone/world/frames'
import { MOMENTS } from '../../src/stone/world/moments'
import * as P from '../../src/stone/world/plan'
import { CARVED } from './stone'
import rays from '../../src/stone/engine/rays.json'
import { raysIn, shone } from '../../src/stone/engine/rays'
import { STONE_FS } from '../../src/stone/engine/shaders'

const W = 'public/world/', skip = !CARVED && process.env.GITHUB_REF !== 'refs/heads/main' && process.env.GITHUB_BASE_REF !== 'main' && 'a new plan waits for its light'
const bytes = (f: string) => { const b = fs.readFileSync(W + f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer }
interface Man { sight?: boolean; stone?: Record<string, string>; chunks: Record<string, { file: string; corners?: string }>; rooms?: Record<string, { files: { file: string }[] }> }
const man = () => JSON.parse(fs.readFileSync(W + 'manifest.json', 'utf8')) as Man

test('walls, light, floor and the table of what is seen are of one stone', { skip }, async () => {
  const m = man(), raw = zlib.gunzipSync(new Uint8Array(bytes('touch.bin'))), head = JSON.parse(raw.subarray(4, 4 + raw.readUInt32LE(0)).toString()) as { stone?: string }
  assert.ok(m.stone, 'manifest.json does not say of which stone the light is'); assert.equal(head.stone, nameOf(m.stone), 'touch.bin is of another stone than the light: npx tsx scripts/world/collide.mjs')
  assert.equal((await sightOf(bytes('sight.bin'))).stone, stoneName(m), 'sight.bin is of another stone: scripts/look/sees.mjs'); assert.ok(m.sight, 'manifest.json does not name sight.bin, so nobody would fetch it')
  const all = [...Object.values(m.chunks).flatMap((c) => [c.file, c.corners ?? c.file]), ...Object.values(m.rooms ?? {}).flatMap((r) => r.files.map((f) => f.file))]; assert.deepEqual(all.filter((f) => !fs.existsSync(W + f)), [])
  assert.deepEqual(P.ZONES.filter((z) => z.id !== 'rim' && !m.rooms?.[z.id]).map((z) => z.id), [], 'rooms without light')
})
test('where sun and rain come in was worked out for the stone that is shipped', { skip }, () => {
  // with another stone nothing breaks, but every room pays again for a sun and a rain that never come in
  assert.equal(rays.stone, stoneName(man()), 'src/stone/engine/rays.json is of another stone: scripts/look/rays.mjs on low, medium and high, then rays.mjs --table')
})
test('a room no light reaches is told so, and any other stone leaves nothing out', () => {
  assert.equal(raysIn('nave', 'another stone'), null); assert.equal(shone(STONE_FS, null), STONE_FS)
  const s = shone(STONE_FS, { day: [], gold: [[[0, 1, 2], [3, 4, 5.5]]], rain: [] }); assert.match(s, /#define DAYS\(w\) false\n/); assert.match(s, /#define GOLDS\(w\) \(fallsIn\(w,vec3\(0\.0,1\.0,2\.0\),vec3\(3\.0,4\.0,5\.5\)\)\)\n/); assert.match(s, /#define RAINS\(w\) false\n/)
  // a variable of the same name further down hid the function, no program compiled, and all stone was black
  assert.equal(STONE_FS.match(/\b(?:bool|float|int|vec[234]) fallsIn\b/g)?.length, 1)
})
test('a floor holds the visitor at every start, before every work and at every place of making', { skip }, async () => {
  const pieces = bundledContent().pieces, obs = standing(pieces), c = await openCollider(bytes('touch.bin')); c.posts = [...obs, ...P.STATIONS.filter((s) => s.kind === 'making').map((s) => ({ x: s.x, z: s.z, r: s.r, y0: -0.2, y1: 2.6 }))]
  const at: [string, Pose | null][] = [...P.ZONES.map((z): [string, Pose | null] => [`start of ${z.id}`, arrival(z.id)]), ...pieces.flatMap((p) => placesOf(p, pieces).map((s): [string, Pose | null] => [`before ${p.id} on ${s.id}`, beforeWork(obs, s, p.height)])), ...P.STATIONS.map((s): [string, Pose | null] => [`at ${s.id}`, beforeStation(obs, s.id)])]
  assert.ok(at.length > 60, String(at.length)); const bad: string[] = []
  for (const [what, pose] of at) { if (!pose) { bad.push(`${what}: nowhere to stand`); continue }
    const b = new Body(c); b.place(pose[0], pose[4], pose[1]); for (let t = 0; t < 60; t++) b.step(1 / 30, { ...REST })
    if (b.fell || b.lost || Math.abs(b.p.y - pose[4]) > 0.6) bad.push(`${what}: ${b.p.y.toFixed(1)} instead of ${pose[4].toFixed(1)}`) }
  assert.deepEqual(bad, [])
})
test('every place that a moment, a framed view, the way out of the film or a check in Chrome sets one down on has a floor', { skip }, async () => {
  const pieces = bundledContent().pieces, obs = standing(pieces), c = await openCollider(bytes('touch.bin')); c.posts = [...obs]
  const at: [string, Pose | null, P.ZoneId?][] = [...MOMENTS.filter((m) => m.at).map((m): [string, Pose | null] => [`moment ${m.id}`, m.at as Pose]), ...FRAMES.map((f): [string, Pose | null] => [`view ${f.id}`, standFor(f, pieces, obs)])], end = KEYS[KEYS.length - 1].t
  for (let t = 0; t <= end; t += 0.5) { const [x, h, z] = filmAt(KEYS, t).p, y = P.groundY(x, z, h - P.EYE); if (h <= 14 && P.walkable(x, z, y)) at.push([`the film left at ${t} s`, [x, z, 0, 0, y], P.zoneAt(x, z, y)]) }
  for (const f of ['play', 'trace', 'sky', 'engines']) for (const m of fs.readFileSync(`scripts/look/${f}.mjs`, 'utf8').matchAll(/(?:\bgo|teleport)\((-?[\d.]+), (-?[\d.]+)/g)) at.push([`${f}.mjs ${m[0]}`, [+m[1], +m[2], 0, 0, P.MUSEUM.meant.groundY(+m[1], +m[2])]])
  assert.ok(at.length > 300, String(at.length)); const bad: string[] = []
  for (const [what, pose, room] of at) { const b = new Body(c); if (pose) b.place(pose[0], pose[4], pose[1])
    if (room && b.nowhere) { const to = arrival(room); b.place(to[0], to[4], to[1]) } // as the visitor does (at 288.5 s the film flies through a pier of the Descent)
    if (!pose || b.nowhere) bad.push(`${what}: ${pose?.join() ?? 'nowhere to stand'}`) }
  assert.deepEqual(bad, [])
})
test('the charts of where rain comes to the stone, where they are shipped, are of this stone and of every room into which rain comes', { skip }, async () => {
  const m = man()
  for (const f of ['rained-1024.bin', 'rained-2048.bin']) { if (!fs.existsSync(W + f)) continue; const get = rainedOf(bytes(f), stoneName(m)); for (const id of Object.keys(m.rooms ?? {})) if (raysIn(id, stoneName(m))?.rain.length !== 0) /* the Cells and the Ambulatory never get wet: they have none (engine.ts asks for none) */ assert.ok(await get(id), `${f} is of another stone, or lacks ${id}: scripts/look/charts.mjs`) }
})
