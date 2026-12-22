import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import { test } from 'node:test'
import { deal, km, PLACES, points } from '../../src/stone/games/atlas/places'
import { askable, bearing, choose, seeded, today } from '../../src/stone/games/hunt/pick'
import EYES from '../../src/stone/games/hunt/eyes.json'
import { border, copies, inside, outline, read, SHAPES, snap, STARTS, under } from '../../src/stone/games/inlay/design'
import { Block, H, toGuide, W, type Tool } from '../../src/stone/games/carve/block'
import { ANGLE, away, muddle, mul, neighbours, about, STEP, answer } from '../../src/stone/games/mend/rules'
import { PIECE_BY_ID, PIECES } from '../../src/stone/world/collection'
import { SLOT_BY_ID } from '../../src/stone/world/plan'

const dir = (d: string) => fs.readdirSync(`public/games/${d}`).map((f) => f.replace(/\.\w+$/, ''))
const NEVER = ['elephant', 'owl', 'peacock', 'senenmut', 'amenhotep', 'amun-horemheb']

test('no held piece is named or pictured in any game', () => {
  const all = new Set([...EYES, ...Object.keys(PLACES), ...['thumb', 'eye', 'relief', 'mend'].flatMap(dir)])
  for (const id of all) { assert.ok(PIECE_BY_ID[id], `${id} is in the collection`); assert.ok(!PIECE_BY_ID[id].held, `${id} is not held`); assert.ok(!NEVER.includes(id), id) }
})
test('every picture a game asks for exists', () => {
  const thumbs = new Set(dir('thumb')), eyes = new Set(dir('eye')); assert.deepEqual([...eyes].sort(), [...EYES].sort())
  for (const p of askable(PIECES)) assert.ok(thumbs.has(p.id), p.id); for (const id of Object.keys(PLACES)) assert.ok(thumbs.has(id), id)
})
test('mended figures are free to change', () => { for (const id of dir('mend')) assert.match(PIECE_BY_ID[id].license ?? '', /CC0|public domain/i, id) })

test('places lie on land, or within a few kilometres of a simplified coast', () => {
  const w = JSON.parse(fs.readFileSync('public/games/world.json', 'utf8')) as { q: number; land: number[][] }, rings = w.land.map((l) => { let x = 0, y = 0; const o: [number, number][] = []; for (let i = 0; i < l.length; i += 2) { x += l[i]; y += l[i + 1]; o.push([x / w.q, y / w.q]) } return o })
  const land = (lon: number, lat: number) => rings.reduce((n, r) => n + (inside([lon, lat], r) ? 1 : 0), 0) % 2 === 1
  for (const [id, p] of Object.entries(PLACES)) { let ok = false; for (let k = 0; k < 9 && !ok; k++) ok = land(p.lon + ((k % 3) - 1) * 0.35, p.lat + (Math.floor(k / 3) - 1) * 0.35); assert.ok(ok, `${id} at ${p.lat}, ${p.lon}`) }
  assert.ok(!land(-30, 30) && land(80, 20))
})
test('distance and points', () => { assert.ok(Math.abs(km({ lat: 0, lon: 0 }, { lat: 0, lon: 180 }) - 20015) < 5); assert.ok(Math.abs(km({ lat: 51.5, lon: -0.12 }, { lat: 48.86, lon: 2.35 }) - 343) < 5); assert.equal(points(10), 100); assert.ok(points(1200) > 45 && points(1200) < 56 && points(9000) < 2) })
test('a round never asks for one site twice', () => { for (let i = 0; i < 40; i++) { const r = deal(PIECES.map((p) => p.id), 6, seeded(`r${i}`)); assert.equal(r.length, 6); assert.equal(new Set(r.map((x) => PLACES[x].site)).size, 6) } })

test('five a day: the same all day, new tomorrow, from different rooms', () => {
  const a = choose(PIECES, '2026-12-23'), z = a.map((i) => SLOT_BY_ID[PIECE_BY_ID[i].slot].zone); assert.deepEqual(a, choose([...PIECES].reverse(), '2026-12-23')); assert.notDeepEqual(a, choose(PIECES, '2026-12-24')); assert.equal(new Set(a).size, 5); assert.equal(new Set(z).size, 5)
  assert.equal(today(new Date(2026, 0, 5, 23, 59)), '2026-01-05')
})
test('the hunt follows what is opened', () => {
  // the store uses a hook, which the server's React (the condition these tests run under) does not have: it gets a process of its own
  const code = `import { set } from './src/stone/engine/state.ts'; import { PIECES } from './src/stone/world/collection.ts'; import { getHunt, opened, start, stop } from './src/stone/games/hunt/store.ts'
    const out = []; set({ pieces: PIECES, open: null }); start('x'); const [a, b] = getHunt().ids; set({ open: b }); out.push(getHunt().miss === b, !getHunt().got); set({ open: null }); set({ open: a }); out.push(getHunt().got, getHunt().found.length === 1); opened(a); out.push(getHunt().found.length === 1); stop(); out.push(!getHunt().on); console.log(JSON.stringify(out))`
  const env = { ...process.env, NODE_OPTIONS: '' }; assert.deepEqual(JSON.parse(execFileSync(process.execPath, ['--import', 'tsx', '--input-type=module', '-e', code], { env, encoding: 'utf8' }).trim().split('\n').pop()!), Array(6).fill(true))
})
test('directions are as the visitor sees them', () => { const o = { x: 0, z: 0, yaw: 0 }; assert.match(bearing(o, { x: 0, z: -10 }).words, /^straight ahead/); assert.match(bearing(o, { x: 10, z: 0 }).words, /^to the right/); assert.match(bearing(o, { x: 0, z: 10 }).words, /^behind you/); assert.match(bearing({ ...o, yaw: Math.PI / 2 }, { x: 0, z: -10 }).words, /^to the left/); assert.equal(bearing(o, { x: 1, z: 1 }).words, 'right here') })

test('any muddle can be undone with the buttons', () => {
  for (const level of ['steady', 'patient'] as const) for (let i = 0; i < 40; i++) {
    const q = muddle(level, seeded(level + i)); assert.ok(away(q) > ANGLE, 'starts turned'); let ok = false
    for (let y = 0; y < 8 && !ok; y++) for (let x = 0; x < 8 && !ok; x++) for (let z = 0; z < 8 && !ok; z++) { if (level === 'steady' && (x || z)) continue; ok = away(mul(about('y', z * STEP), mul(about('x', x * STEP), mul(about('y', y * STEP), q)))) < 1e-3 } assert.ok(ok)
  }
  assert.deepEqual(muddle('gentle', Math.random), [0, 0, 0, 1])
})
test('a piece joins only what is standing, near and turned right', () => { assert.equal(answer('gentle', 0.05, 0, true), 'joined'); assert.equal(answer('gentle', 0.05, 0, false), 'nothing'); assert.equal(answer('steady', 0.05, 0.8, true), 'turned'); assert.equal(answer('patient', 0.5, 0, true), 'far'); const f = new Float32Array(Array.from({ length: 30 }, (_, i) => i)); assert.deepEqual(neighbours([f, f.map((v) => v + 0.001), f.map((v) => v + 90)], 0.1), [[false, true, false], [true, false, false], [false, false, false]]) })

test('stones repeat round the table without falling on each other', () => {
  const q = { k: 'petal', a: [0, 0.2], b: [0, 0.6], s: 'jade', w: 0.5, c: 0 } as const; assert.equal(copies(q, 'eight').length, 8); assert.equal(copies({ ...q, a: [0.05, 0.2] }, 'eight').length, 16); assert.equal(copies(q, 'mirror').length, 1); assert.equal(copies({ ...q, k: 'round', a: [0, -0.1], b: [0, 0.1] }, 'eight').length, 1)
  assert.deepEqual(snap([0.01, 0.5], 'mirror'), [0, 0.5]); assert.ok(Math.hypot(...snap([3, 3], 'eight')) <= 1.0001)
  for (const k of SHAPES) { const o = outline({ ...q, k }); assert.ok(o.length > 2 && o.every((p) => p.every(Number.isFinite)), k); assert.ok(inside([0, 0.38], o), k) }
})
test('starting patterns can be read back, picked and bordered', () => { for (const { d, v } of STARTS) { assert.equal(JSON.stringify(read(JSON.parse(JSON.stringify(d)))), JSON.stringify(d), v); assert.ok(under(d, d.bits[d.bits.length - 1].a.map((x, i) => (x + d.bits[d.bits.length - 1].b[i]) / 2) as [number, number]) >= 0); assert.ok(border(d).length >= 0) } assert.equal(read({ bits: [{}] }), null); assert.equal(read(null), null) })

test('a stroke takes stone away and undo puts it all back', () => { const b = new Block(), was = b.d.slice(); for (const t of ['point', 'claw', 'flat'] as Tool[]) { for (let x = 100; x < 400; x += 12) b.strike(t, x, 300, 24, 1, 0); b.end() } assert.ok(b.at(250, 300) > was[300 * W + 250] + 0.01); assert.ok(b.d.every((v, i) => v >= was[i])); assert.equal(b.steps, 3); while (b.undo()) { /* all the way */ } assert.deepEqual(b.d, was) })
test('with a steady hand the figure cannot be spoiled, and it can be finished', () => {
  const b = new Block(), w = 48, h = 60, px = new Uint8ClampedArray(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const r = Math.hypot(x - 24, y - 30) / 18; px[(y * w + x) * 4] = r < 1 ? 20 + r * 180 : 0 } b.guide = toGuide(px, w, h)
  const pass = (t: Tool, r: number, n: number) => { for (let k = 0; k < n; k++) for (let y = 0; y < H; y += r * 0.7) for (let x = 0; x < W; x += r * 0.7) b.strike(t, x, y, r, k % 2 ? 1 : 0, k % 2 ? 0 : 1) }
  pass('point', 26, 30); const rough = b.likeness(); pass('claw', 24, 8); pass('flat', 22, 8); pass('abrasive', 26, 8); const fine = b.likeness(); assert.ok(rough.there < 0.4, 'the point alone does not finish it'); assert.ok(fine.there > 0.93, `reached ${fine.there}`); assert.ok(fine.over < 0.01, `spoiled ${fine.over}`)
})
