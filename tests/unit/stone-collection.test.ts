import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import { PIECES, gatheringOf } from '../../src/stone/world/collection'
import { MEANT, RIM, SHARED, SLOT_BY_ID, SLOTS, zoneAt, ZONES } from '../../src/stone/world/plan'

const root = path.resolve(import.meta.dirname, '../..')
const SOURCES: Record<string, { url: string; author: string; license: string; licenseUrl: string; note?: string; cleared?: string }> = JSON.parse(fs.readFileSync(path.join(root, 'src/stone/world/sources.json'), 'utf8'))
const plain = (s: string) => s.normalize('NFKD').toLowerCase().replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
const shown = PIECES.filter((p) => !p.held), world = PIECES.filter((p) => p.license !== 'Workshop'), workshop = PIECES.filter((p) => p.license === 'Workshop')

test('every id, model and slot is used once', () => {
  for (const k of ['id', 'model', 'slot'] as const) assert.equal(new Set(PIECES.map((p) => p[k])).size, PIECES.length, k)
  assert.equal(new Set(SLOTS.map((s) => s.id)).size, SLOTS.length, 'slot ids')
})

test('every piece stands on a slot that exists', () => {
  for (const p of PIECES) assert.ok(SLOT_BY_ID[p.slot], `${p.id}: ${p.slot}`)
})

test('stands are in their own room and do not touch', () => {
  for (const s of SLOTS) if (s.zone !== 'sanctum') assert.equal(zoneAt(s.x, s.z, s.y), s.zone, s.id)
  for (const [i, a] of SLOTS.entries()) for (const b of SLOTS.slice(i + 1)) assert.ok(Math.abs(a.y - b.y) > 4 || SHARED.some((q) => q.ids.includes(a.id) && q.ids.includes(b.id)) || Math.hypot(a.x - b.x, a.z - b.z) > a.r + b.r + 0.6, `${a.id} and ${b.id}`)
})

test('every room can be reached with all the pieces standing, and each piece can be walked up to', () => {
  const obstacles = SLOTS.map((s) => ({ x: s.x, z: s.z, r: s.r * 1.9 * 1.15 })) // the widest a piece may make its stand (engine.obstacles)
 , step = 0.4, seen = new Set<string>(), rim = ZONES.find((z) => z.id === 'rim')!
  // on foot from the cleft; the rim is a separate floor, entered by its door in the court
  const q: [number, number][] = [[0, 80], [Math.round(rim.arrive[0] / step), Math.round(rim.arrive[1] / step)]]
  const key = (i: number, j: number) => `${i},${j}`
  for (const [i, j] of q) seen.add(key(i, j))
  for (let n = 0; n < q.length; n++) {
    const [i, j] = q[n]
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = key(i + a, j + b); if (!seen.has(k) && MEANT.walkable((i + a) * step, (j + b) * step, obstacles)) { seen.add(k); q.push([i + a, j + b]) } }
  }
  const near = (x: number, z: number, d: number) => q.some(([i, j]) => Math.hypot(i * step - x, j * step - z) < d)
  for (const z of ZONES) assert.ok(near(z.arrive[0], z.arrive[1], 0.8), `room ${z.id}`)
  assert.ok(near(RIM.door[0], RIM.door[1], 1.2), 'the door to the rim')
  for (const p of shown) { const s = SLOT_BY_ID[p.slot]; assert.ok(near(s.x, s.z, s.r * 2.2 + 1.6), `${p.id} at ${p.slot}`) }
})

test('labels are complete', () => {
  for (const p of PIECES) { assert.ok(p.title && p.text && p.credit, p.id); assert.ok(p.height > 0.2 && p.height < 5, p.id); if (p.real) assert.ok(p.real > 0, p.id) }
  for (const p of world) assert.ok(p.material, p.id)
})

test('world pieces are CC0 or CC BY, link to their page and name its author', () => {
  assert.deepEqual(Object.keys(SOURCES).sort(), world.map((p) => p.id).sort())
  for (const p of world) {
    const s = SOURCES[p.id]
    assert.match(p.source ?? '', /^https:\/\/sketchfab\.com\/3d-models\/[a-z0-9-]+-[0-9a-f]{32}$/, p.id)
    assert.equal(p.source, s.url, p.id); assert.equal(p.license, s.license, p.id); assert.ok(['CC0', 'CC BY 4.0'].includes(s.license), p.id)
    assert.match(s.licenseUrl, s.license === 'CC0' ? /publicdomain\/zero\/1\.0/ : /licenses\/by\/4\.0/, p.id)
    if (s.license === 'CC BY 4.0') assert.ok(plain(p.credit).includes(plain(s.author)), `${p.id}: "${p.credit}" does not name ${s.author}`)
  }
})

test('the three once named ivory are stated to be stone, and a page whose text limits its use is held until that is cleared in writing', () => {
  for (const id of ['elephant', 'owl', 'peacock']) { const p = PIECES.find((x) => x.id === id)!; assert.deepEqual([p.material, p.confirmed, !!p.held], ['Stone', true, false], id) }
  for (const p of world) { const s = SOURCES[p.id]; assert.equal(!!p.held, !!s.note && !s.cleared, p.id); if (s.cleared) assert.match(s.cleared, /20\d\d/) }
})

test('the three gatherings stand apart: the workshop’s in the Bazaar and the Sanctum, India and its neighbours east and north, the world west and down', () => {
  const both = ['court', 'ring', 'frieze', 'cells', 'dawn', 'moon', 'quarry'], guests = ['bodhisattva-marble', 'maitreya-563'] // the small rooms are laid out by theme; two works from China are guests among the marbles and on the western side
  const where = { workshop: ['bazaar', 'sanctum'], india: ['hall', 'nave', 'upper', 'lotus', ...both], world: ['marble', 'stepwell', 'star', ...both] }, n = { workshop: 0, india: 0, world: 0 }
  for (const p of PIECES) { const g = gatheringOf(p), s = SLOT_BY_ID[p.slot]; n[g]++; if (guests.includes(p.id)) continue; assert.ok(where[g].includes(s.zone), `${p.id} (${g}) stands in ${s.zone}`); if (s.id.startsWith('cloister-')) assert.equal(s.id[9], g === 'india' ? 'e' : 'w', p.id) }
  assert.equal(n.workshop, 15); assert.ok(n.india > 45 && n.world > 60)
})

test('the workshop’s pieces claim nothing the workshop has not confirmed', () => {
  for (const p of workshop.filter((p) => !p.confirmed)) {
    assert.equal(p.material + p.date + p.place, '', p.id); assert.equal(p.source, undefined, p.id)
    assert.doesNotMatch(`${p.title} ${p.text}`, /ivory|granite|marble|soapstone|schist|sandstone|century|dynasty|antique/i, p.id)
  }
})

test('every piece has its near and far models', () => {
  for (const p of PIECES) for (const e of ['.glb', '.far.glb']) assert.ok(fs.existsSync(path.join(root, 'public', p.model + e)), p.model + e)
})

test('README and the museum guide give the numbers of works, licences and sizes as they are', () => {
  const all = PIECES, n = (l: string) => all.filter((p) => p.license === l).length, read = (f: string) => fs.readFileSync(f, 'utf8'), guide = read('docs/MUSEUM.md'), kit = read('docs/readme-kit/kit.json'), readme = read('README.md')
  for (const t of [`among ${all.length} scanned works`, `It shows ${all.length} scanned works`, `| ${all.length} works to open`]) assert.ok(readme.includes(t), t)
  for (const t of [`${all.length} scanned works`, `${all.length} scans to open`, `${all.length - n('Workshop')} works from India`]) assert.ok(kit.includes(t), t)
  for (const t of [`the ${all.length} works`, `| CC BY 4.0 | ${n('CC BY 4.0')} |`, `| CC0 | ${n('CC0')} |`, `| Workshop | ${n('Workshop')} |`]) assert.ok(guide.includes(t), t)
  const said = [...guide.matchAll(/^\| `(\w+)` \|.*\| (\d+) \|$/gm)].reduce((s, m) => s + Number(m[2]), 0); assert.equal(said, all.length, 'the works of all rooms together')
  const mb = (end: RegExp) => fs.readdirSync('public/pieces').filter((f) => end.test(f)).reduce((s, f) => s + fs.statSync(`public/pieces/${f}`).size, 0) / 1e6
  for (const [end, row] of [[/\.far\.glb$/, /far\.glb`, light copy \| ([\d,]+) MB/], [/^[^.]+\.glb$/, /<id>\.glb`, close copy \| ([\d,]+) MB/], [/\.full\.glb$/, /every triangle of the scan \| ([\d,]+) MB/]] as const) { const is = Number(row.exec(guide)?.[1].replace(',', '')); assert.ok(Math.abs(is - mb(end)) < 0.05 * mb(end), `${row}: ${is}, on disk ${mb(end).toFixed(0)}`) }
})
