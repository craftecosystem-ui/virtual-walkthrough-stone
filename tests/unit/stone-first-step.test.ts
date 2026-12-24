/** The first moment after a click, before the way is known: one goes straight on where the floor is open, and joins the way when it is found, on foot and dry. */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import { Body, REST } from '../../src/stone/world/body'
import { standing } from '../../src/stone/content/fit'
import { bundledContent } from '../../src/stone/content/seed'
import * as P from '../../src/stone/world/plan'
import { Stroll, Way, type Spot } from '../../src/stone/world/way'
import { stone } from './stone'

const c = await stone(); c.posts = [...standing(bundledContent().pieces), ...P.STATIONS.filter((s) => s.kind === 'making').map((s) => ({ x: s.x, z: s.z, r: s.r, y0: -0.2, y1: 2.6 }))]
const way = new Way(c), rooms = P.ZONES.map((z) => ({ x: z.arrive[0], y: P.MEANT.groundY(z.arrive[0], z.arrive[1]), z: z.arrive[1], id: z.id })).filter((z) => z.id !== 'rim')
const go = (b: Body, s: Stroll, seconds: number) => { for (let t = 0; t < seconds; t += 1 / 30) { const ask = { ...REST }, is = s.step(b, 1 / 30, ask); if (is !== 'go') return is; b.step(1 / 30, ask); if (b.wet !== 'dry' || b.fell || b.lost) return 'wet or fallen' } return 'go' }

test('one sets off straight before the way is known, and joins it wherever one is by then', () => {
  const bad: string[] = []; let off = 0
  rooms.forEach((a, i) => { for (const k of [1, 4, 9]) { const to = rooms[(i + k) % rooms.length], b = new Body(c); b.place(a.x, a.y, a.z); const from: Spot = { x: b.p.x, y: b.p.y, z: b.p.z }, on = way.straight(from, to); if (!on) continue; off++
    const s = new Stroll([on], b.p), at = `${a.id} to ${to.id}`; const first = go(b, s, 0.4 + 0.4 * k); if (first === 'wet or fallen') { bad.push(`${at}: ${first} at once`); continue }
    const r = way.find(from, to); if (!r?.whole) { bad.push(`${at}: no way`); continue }
    const j = way.join(b.p, from, r.path), end = go(b, new Stroll([...j.pre, ...r.path.slice(j.k)], b.p, s.time), 240); if (end !== 'there' || Math.hypot(b.p.x - to.x, b.p.z - to.z) > 0.5) bad.push(`${at}: ${end} at ${[b.p.x, b.p.y, b.p.z].map((v) => v.toFixed(1))}`) } })
  console.log(`${off} set off`); assert.ok(off > rooms.length, String(off)); assert.deepEqual(bad, [])
})
test('straight on goes nowhere a foot cannot', () => {
  const m = P.MONO, a = { x: m.moatOut + 1, y: 0, z: m.z }, on = way.straight(a, { x: 0, y: 0, z: m.z }, 20); assert.ok(!on || on.x > m.moatOut, JSON.stringify(on))
})
test('all helpers begin with one file, or the browser may hand one the work of another', () => {
  const dir = 'src/stone/engine', files = fs.readdirSync(dir).flatMap((f) => [...fs.readFileSync(`${dir}/${f}`, 'utf8').matchAll(/new Worker\(\s*new URL\('([^']+)'/g)].map((m) => m[1]))
  assert.ok(files.length >= 2); assert.deepEqual([...new Set(files)], ['./helper.worker.ts'])
})
