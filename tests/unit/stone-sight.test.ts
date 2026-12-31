import assert from 'node:assert/strict'
import test from 'node:test'
import fs from 'node:fs'
import { Sight, sightFor, sightOf, stoneName } from '../../src/stone/engine/sight.ts'
import { awaited, missed, Onward, OUTSET, pastBy, shown, stands, works } from '../../src/stone/engine/ahead.ts'
import { FILM_STOPS, filmAt } from '../../src/stone/content/film.ts'
import { SEES, ZONES, zoneUnder, type ZoneId } from '../../src/stone/world/plan.ts'

test('what shows from a few steps beside counts too, and a place nobody looked from is not known', () => {
  const head = Buffer.from(JSON.stringify({ stone: 'x', rooms: ['a', 'b', 'c'], cells: 4 })), n = 4 + head.length, b = Buffer.alloc(n + 56); b.writeUInt32LE(head.length); head.copy(b, 4)
  const put = (k: number, x: number, z: number, y: number, seen: number) => { const o = n + k * 14; b.writeInt16LE(x, o); b.writeInt16LE(z, o + 2); b.writeInt16LE(y * 100, o + 4); b.writeUInt32LE(seen, o + 6); b.writeUInt32LE(seen & 0b001, o + 10) }
  put(0, -3, 5, 0, 0b011); put(1, -3, 5, 4, 0b001); put(2, 30, 5, 0, 0b001); put(3, 33, 5, 0, 0b100)
  const s = new Sight(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer), at = (x: number, z: number, m: number) => [...(s.around(x, z, m) ?? '?')].join('')
  assert.equal(at(-2.5, 5.5, 4), 'ab'); assert.equal(at(30.5, 5.5, 4), 'ac'); assert.equal(at(30.5, 5.5, 2), 'a'); assert.deepEqual([...s.around(30.5, 5.5, 4, true)!], ['a']); assert.equal(at(60, 5.5, 4), '?')
  assert.deepEqual([[-2.5, 1.66, 5.5], [-2.5, 0.6, 5.5], [-2.5, 3.5, 5.5], [-2.5, 5.7, 5.5], [60, 1.66, 5.5]].map(([x, y, z]) => s.knows(x, y, z)), [true, true, false, true, false])
})

test('a room stands behind walls only where the eye was looked from and met nothing of it on that floor', () => {
  const head = Buffer.from(JSON.stringify({ stone: 'x', rooms: ['a', 'b', 'c'], cells: 3, eye: true })), n = 4 + head.length, b = Buffer.alloc(n + 54); b.writeUInt32LE(head.length); head.copy(b, 4)
  const put = (k: number, x: number, y: number, seen: number, eye: number) => { const o = n + k * 18; b.writeInt16LE(x, o); b.writeInt16LE(0, o + 2); b.writeInt16LE(y * 100, o + 4); b.writeUInt32LE(seen, o + 6); b.writeUInt32LE(eye, o + 14) }
  put(0, 0, 0, 0b111, 0b001); put(1, 6, 0, 0b111, 0b011); put(2, 0, 8, 0b111, 0b100)
  const s = new Sight(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer), at = (y: number, m: number) => [...s.behind(0.5, y, 0.5, m)].join('')
  assert.equal(at(1.6, 8), 'c'); assert.equal(at(1.6, 3), 'bc'); assert.equal(at(9.6, 3), 'ab'); assert.equal(at(5, 8), '', 'in the air'); assert.equal([...s.around(0.5, 0.5, 1)!].join(''), 'abc', 'water still sees them all')
})

test('what shows only in directions the picture does not reach can be left out, to the eye and in the water', () => {
  const file = (round: boolean) => { const head = Buffer.from(JSON.stringify({ stone: 'x', rooms: ['a', 'b', 'c'], cells: 2, eye: true, pools: ['p'], ...(round ? { round } : {}) })), cells = Buffer.alloc(40), len = Buffer.alloc(4); len.writeUInt32LE(head.length)
    const put = (k: number, x: number, seen: number, eye: number) => { const o = k * 20; cells.writeInt16LE(x, o); cells.writeUInt32LE(seen, o + 6); cells.writeUInt32LE(eye, o + 14) }; put(0, 0, 0b111, 0b011); put(1, 6, 0b101, 0b001)
    // the first place: a to the north, b to the south; in the water c to the east. The second: a to the west; no water
    const tail = [1 << 0, 1 << 8, 0b100, 0, 1 << 4, 1 << 12, 0, 0], t = Buffer.alloc(tail.length * 2); tail.forEach((v, i) => t.writeUInt16LE(v, i * 2)); const b = Buffer.concat([len, head, cells, ...(round ? [t] : [])]); return new Sight(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer) }
  const s = file(true), eye = (m: number, sectors: number, by: 'eye' | 'water' = 'eye') => [...s.hidden(0.5, 1.6, 0.5, m, sectors, by)].join('')
  assert.equal(eye(1, 1 << 0), 'bc'); assert.equal(eye(1, 1 << 8), 'ac'); assert.equal(eye(1, 1 << 4), 'abc'); assert.equal(eye(1, 1 << 15), 'bc', 'one direction beside, over the north'); assert.equal(eye(1, 1 << 1), 'bc')
  assert.equal(eye(1, 1 << 12), 'abc'); assert.equal(eye(6, 1 << 12), 'bc', 'from a place within the metres it does show there')
  assert.equal(eye(1, 1 << 4, 'water'), 'ab'); assert.equal(eye(1, 1 << 0, 'water'), 'abc'); assert.equal(eye(1, 0), 'abc', 'a picture that reaches nowhere')
  assert.equal(eye(6, 0xffff), [...s.behind(0.5, 1.6, 0.5, 6)].join(''), 'all round it says what it always said'); assert.equal(s.hidden(0.5, 9, 0.5, 4, 1, 'eye').size, 0, 'nobody looked from there')
  const old = file(false); assert.equal([...old.hidden(0.5, 1.6, 0.5, 1, 1, 'eye')].join(''), 'c', 'a table without directions'); assert.equal(old.hidden(0.5, 1.6, 0.5, 1, 1, 'water').size, 0)
})

test('the table of what is seen from where was worked out for the stone that is shipped', async () => {
  const man = JSON.parse(fs.readFileSync('public/world/manifest.json', 'utf8')) as { stone?: Record<string, string>; chunks: Record<string, { file: string; patches?: unknown }> }, file = 'public/world/sight.bin'
  if (!fs.existsSync(file)) return assert.ok(!Object.values(man.chunks).some((c) => c.patches), 'the stone lies there in patches, and no table with it: scripts/look/sees.mjs')
  const b = fs.readFileSync(file); assert.equal((await sightOf(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer)).stone, stoneName(man), 'the stone has changed since: scripts/look/sees.mjs')
})

test('stone whose shapes were changed after the bake has another name, though it is carved from the same plan', () => {
  const man = (file: string) => ({ stone: { court: '407b0b1dec9d' }, chunks: { court: { file } } })
  assert.notEqual(stoneName(man('court-stone.8b1574d0.glb')), stoneName(man('court-stone.566379c4.glb')), 'ten holes closed, and the old table still fits'); assert.equal(stoneName(man('court-stone.8b1574d0.glb')), 'court 407b0b1dec9d 8b1574d0')
})

test('a table that is missing, late, broken or of other stone keeps nobody waiting: the museum opens on the first room and its neighbours', async () => {
  const man = { sight: true, stone: { a: '1' } }, table = async (stone: string) => { const h = Buffer.from(JSON.stringify({ stone, rooms: ['cleft', 'court'], cells: 1 })), b = Buffer.alloc(4 + h.length + 14); b.writeUInt32LE(h.length); h.copy(b, 4); b.writeUInt32LE(3, 4 + h.length + 6); return new Response(new Blob([b]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer() }
  const good = await table(stoneName(man)), none: [string, () => Promise<Response>][] = [['not there', async () => new Response('', { status: 404 })], ['no line', () => Promise.reject(new Error('offline'))], ['cut short', async () => new Response(good.slice(0, good.byteLength >> 1))], ['not a table', async () => new Response('<html>')], ['of other stone', async () => new Response(await table('b 2'))]]
  const warn = console.warn; console.warn = () => {}
  for (const [what, bring] of none) assert.equal(await sightFor(man, bring, 2000, () => assert.fail(what)), undefined, what)
  console.warn = warn; assert.ok(await sightFor(man, async () => new Response(good), 2000, () => assert.fail('in time')))
  let came: (s: Sight) => void; const after = new Promise<Sight>((k) => (came = k)), t = performance.now(), first = await sightFor(man, () => new Promise((k) => setTimeout(() => k(new Response(good)), 300)), 50, (s) => came(s))
  assert.equal(first, undefined); assert.ok(performance.now() - t < 280, 'it was waited for'); assert.equal((await after).stone, stoneName(man))
  for (const z of ZONES) { const w = awaited(undefined, z.arrive[0], z.arrive[1], z.id, SEES); assert.ok(w.includes(z.id)); assert.ok(w.length < ZONES.length, `${z.id} waits for every room`) }
  const cleft = ZONES.find((z) => z.id === 'cleft')!; assert.deepEqual(shown(undefined, cleft, OUTSET, SEES), SEES.cleft); assert.deepEqual(awaited(undefined, cleft.arrive[0], cleft.arrive[1], 'cleft' as ZoneId, SEES), SEES.cleft); assert.ok(SEES.cleft.length <= 6)
})

test('rooms are fetched by how far one walks until they are missed, round the walls, and nobody waits below for what shows from high above', async () => {
  // a passage of twenty metres from the cleft, a corner, ten more; a wall between its two arms; a gallery forty metres over its beginning
  const cells: [x: number, z: number, y: number, seen: number][] = []; for (let x = 0; x <= 20; x++) cells.push([x, 0, 0, x < 20 ? 0b0001 : 0b0011]); for (let z = 1; z <= 10; z++) cells.push([20, z, 0, z < 10 ? 0b0010 : 0b0110]); for (let x = 0; x < 4; x++) cells.push([x, 1, 40, 0b1000])
  const head = Buffer.from(JSON.stringify({ stone: 'x', rooms: ['cleft', 'court', 'hall', 'star'], cells: cells.length })), n = 4 + head.length, b = Buffer.alloc(n + cells.length * 14); b.writeUInt32LE(head.length); head.copy(b, 4)
  cells.forEach(([x, z, y, seen], k) => { const o = n + k * 14; b.writeInt16LE(x, o); b.writeInt16LE(z, o + 2); b.writeInt16LE(y * 100, o + 4); b.writeUInt32LE(seen, o + 6); b.writeUInt32LE(seen, o + 10) })
  const s = new Sight(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer), way = new Onward(), soon = way.from(s, 0.5, 0.5, 0)
  assert.deepEqual([...soon], [['cleft', 0], ['court', 20], ['hall', 29.4]]) // the star shows from the gallery alone, which nobody walks to
  { const t = new Sight(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer); let halts = 0; await t.learn(async () => { halts++ }, 0); assert.ok(halts > 1); for (const x of [0.5, 2.5, 10.5, 30.5]) assert.deepEqual([...t.soon(x, 0.5, 0)].sort(), [...s.soon(x, 0.5, 0)].sort(), 'once learnt, the ways are the same') }
  assert.equal(way.from(s, 2, 0.5, 0), soon); assert.equal(way.from(s, 10.5, 0.5, 0).get('hall'), 19.4)
  const rank = (id: string, left = 0) => missed(id, 'cleft', soon, () => 0, () => left)
  assert.ok(rank(stands('cleft'))! < rank(stands('court'))!); assert.ok(rank(stands('court'))! < rank(stands('hall'))!); assert.ok(rank(stands('hall'), 20)! < rank(stands('court'))!, 'what is heavy is begun sooner')
  assert.equal(rank(stands('star')), undefined); assert.equal(rank('hall'), undefined); assert.equal(missed(works('hall'), 'cleft', new Map(), () => 0), undefined)
  assert.ok(missed(works('court'), 'cleft', soon, () => 300)! > rank(works('hall'))!, 'works too far to show wait for the stone of all that is met before')
  const waits = (y?: number) => awaited(s, 1.5, 0.5, 'cleft', SEES, y); assert.deepEqual(waits(0), ['cleft']); assert.ok(waits().includes('star')); assert.ok(waits(40).includes('star'))
})

test('the pools that show are named with those of the places round, on floors at this height; an older table says nothing of them', () => {
  const made = (pools?: string[]) => { const head = Buffer.from(JSON.stringify({ stone: 'x', rooms: ['a'], cells: 3, eye: true, pools })), n = 4 + head.length, size = pools ? 20 : 18, b = Buffer.alloc(n + 3 * size); b.writeUInt32LE(head.length); head.copy(b, 4)
    ;[[0, 0, 0b01], [2, 0, 0b10], [0, 9, 0b10]].forEach(([x, y, wet], k) => { const o = n + k * size; b.writeInt16LE(x, o); b.writeInt16LE(y * 100, o + 4); b.writeUInt32LE(1, o + 6); b.writeUInt32LE(1, o + 14); if (pools) b.writeUInt16LE(wet, o + 18) }); return new Sight(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer) }
  const s = made(['moat', 'dawn']), at = (y: number, m: number) => { const l = s.pools(0.5, y, 0.5, m); return l && [...l].join() }
  assert.equal(at(1.66, 0.5), 'moat'); assert.equal(at(1.66, 3), 'moat,dawn'); assert.equal(at(10.66, 3), 'dawn'); assert.equal(at(6, 3), undefined); assert.equal(s.behind(0.5, 1.66, 0.5, 3).size, 0)
  assert.equal(made().pools(0.5, 1.66, 0.5, 3), undefined)
})

test('what the arrival comes past before it sets one down is known when it begins: the Bazaar and the Workshop', async () => {
  const b = fs.readFileSync('public/world/sight.bin'), s = await sightOf(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer), way = Array.from({ length: 117 }, (_, k) => filmAt(FILM_STOPS, k / 2).p).filter(([x, y, z]) => y < 48 && s.knows(x, y, z))
  const [x, z] = ZONES.find((q) => q.id === 'court')!.arrive, had = awaited(s, x, z, 'court', SEES, 0); assert.ok(way.length > 4)
  const more = pastBy(way, ([x, y, z]) => awaited(s, x, z, zoneUnder(x, z, y), SEES, y - 1.6), had); assert.ok(more.includes('bazaar') && more.includes('workshop'), more.join()); assert.ok(!more.some((q) => had.includes(q)) && more.length < 5, more.join())
  const e = fs.readFileSync('src/stone/ui/session.ts', 'utf8'); assert.ok(e.includes("e.aim(goalOf({ zone: 'court' }), true, true)"))
})
