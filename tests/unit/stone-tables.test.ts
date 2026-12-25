import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import zlib from 'node:zlib'
import { after, test } from 'node:test'
import { strange } from '../../scripts/deploy/tables'
// @ts-expect-error a plain script, without types
import { nameOf } from '../../scripts/world/touch.mjs'
import { stoneName } from '../../src/stone/engine/sight'

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tables-')), at = (f: string) => path.join(dir, f); after(() => fs.rmSync(dir, { recursive: true }))
const man = { sight: true, stone: { court: 'a1' }, chunks: { court: { file: 'court-stone.00000001.glb' } } }, name = stoneName(man)
const headed = (h: object) => { const t = Buffer.from(JSON.stringify(h)), n = Buffer.alloc(4); n.writeUInt32LE(t.length); return Buffer.concat([n, t]) }
const lay = (sight: string | null, rained: string | null, m = man) => {
  fs.writeFileSync(at('manifest.json'), JSON.stringify(m)); for (const f of ['touch.bin', 'touch-first.bin']) fs.writeFileSync(at(f), zlib.gzipSync(headed({ stone: nameOf(m.stone) }))); for (const f of ['sight.bin', 'rained-1024.bin', 'rained-2048.bin']) fs.rmSync(at(f), { force: true })
  if (sight !== null) fs.writeFileSync(at('sight.bin'), zlib.gzipSync(headed({ stone: sight, rooms: [], cells: 0 }))); if (rained !== null) for (const n of [1024, 2048]) fs.writeFileSync(at(`rained-${n}.bin`), headed({ stone: rained, rooms: {} }))
}
test('tables of the stone that is shipped let the build through', async () => { lay(name, name); assert.deepEqual(await strange(dir, true, name), []) })
test('one table of another stone stops it, whichever it is', async () => {
  lay('court b2', name); assert.match((await strange(dir, false, name)).join(), /^sight\.bin is of another stone/)
  lay(name, 'court b2'); assert.equal((await strange(dir, false, name)).filter((l) => /^rained-\d+\.bin is of another stone/.test(l)).length, 2)
  lay(name, name); assert.match((await strange(dir, false, 'court b2')).join(), /^src\/stone\/engine\/rays\.json is of another stone/)
  lay(name, name, { ...man, chunks: { court: { file: 'court-stone.00000002.glb' } } }); assert.equal((await strange(dir, false, name)).length, 4)
})
test('one that cannot be read, or that the manifest promises and nobody laid down, stops it as well', async () => {
  lay(name, name); fs.writeFileSync(at('sight.bin'), 'torn'); assert.match((await strange(dir, false, name)).join(), /nothing that can be read/)
  lay(null, null); assert.deepEqual((await strange(dir, false, name)).length, 1); assert.equal((await strange(dir, true, name)).length, 3)
  lay(name, name, { ...man, sight: false }); assert.deepEqual(await strange(dir, false, name), []); assert.match((await strange(dir, true, name)).join(), /does not name sight\.bin/)
})
test('one wrong name in one file: the build is red and names that very file, whichever it is', async () => {
  const good = () => { lay(name, name); for (const f of ['frames.bin', 'shows.bin']) fs.writeFileSync(at(f), zlib.gzipSync(headed({ stone: name }))); fs.writeFileSync(at('later.bin'), headed({ stone: name })) }
  good(); assert.deepEqual(await strange(dir, true, name), [])
  for (const f of ['sight.bin', 'frames.bin', 'shows.bin', 'touch.bin', 'rained-1024.bin', 'rained-2048.bin', 'later.bin']) {
    good(); const b = headed({ stone: 'court b2', rooms: [], cells: 0 }); fs.writeFileSync(at(f), f.startsWith('rained') || f === 'later.bin' ? b : zlib.gzipSync(b)); const bad = await strange(dir, true, name); assert.equal(bad.length, 1, f); assert.ok(bad[0]!.startsWith(`${f} is of another stone`), bad[0])
  }
  good(); const bad = await strange(dir, true, 'court b2'); assert.equal(bad.length, 1); assert.ok(bad[0]!.startsWith('src/stone/engine/rays.json is of another stone')); for (const f of ['frames.bin', 'shows.bin', 'touch.bin', 'later.bin']) fs.rmSync(at(f), { force: true })
})
