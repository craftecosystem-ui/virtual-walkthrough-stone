/**
 * Puts a finished bake into the repository: the artifact `world-7` of the `light` workflow takes the place of the rooms in public/world, and from then on the
 * tests walk on the carved stone. Stops before anything is changed if a room is missing, a file is missing, or the bake is of another stone than this tree lays.
 *   gh run download <run> -n world-7 -D ../baked && npx tsx scripts/world/land.mjs ../baked        --try: only looks
 * after.yml does the same on a runner, with every check that follows a bake; then this is run once here and committed. Prints the figures the documents name.
 */
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import * as P from '../../src/stone/world/plan.ts'
import { sightOf, stoneName } from '../../src/stone/engine/sight.ts'
import { agree, printOf, stones } from './stones.mjs'
import { madeBy, nameOf } from './touch.mjs'
const [from, only] = process.argv.slice(2), ROOT = path.resolve(import.meta.dirname, '../..'), TO = path.join(ROOT, 'public/world'), read = (d) => JSON.parse(fs.readFileSync(path.join(d, 'manifest.json'), 'utf8'))
if (!from) throw new Error('Name the folder with the bake')
const now = read(from), was = read(TO), files = (m) => new Set([...Object.values(m.chunks).flatMap((c) => [c.file, c.corners].filter(Boolean)), ...Object.values(m.rooms ?? {}).flatMap((r) => r.files.map((f) => f.file))]), mine = files(now)
const lack = [...mine, 'touch.bin', 'sight.bin'].filter((f) => !fs.existsSync(path.join(from, f))); if (lack.length) throw new Error(`the bake lacks ${lack.join(', ')}`)
const dark = P.ZONES.filter((z) => !now.rooms?.[z.id] && z.id !== 'rim').map((z) => z.id); if (dark.length) throw new Error(`not lit point by point: ${dark.join(', ')}`)
if (!now.stone) throw new Error('the bake does not say which stone it is of')
agree(printOf(await stones()), now.stone, 'landing')
{ const b = fs.readFileSync(path.join(from, 'sight.bin')); if ((await sightOf(b.buffer.slice(b.byteOffset, b.byteOffset + b.length))).stone !== stoneName(now)) throw new Error('sight.bin was worked out for another stone') }
{ const b = zlib.gunzipSync(fs.readFileSync(path.join(from, 'touch.bin'))), h = JSON.parse(b.subarray(4, 4 + b.readUInt32LE(0))), by = madeBy()
  if (h.stone !== nameOf(now.stone)) throw new Error('touch.bin was worked out for another stone'); if (h.by !== by) throw new Error(`the walls in ${from} are of an older collide.mjs (${h.by ?? 'without a name'}, this tree has ${by}): npx tsx scripts/world/collide.mjs --unbaked, and put public/world/touch.bin into ${from}`) }
if (only === '--try') { console.log('all of it is here'); process.exit(0) }
for (const f of files(was)) if (!mine.has(f)) fs.rmSync(path.join(TO, f), { force: true })
for (const f of [...mine, 'touch.bin', 'sight.bin', 'manifest.json']) fs.copyFileSync(path.join(from, f), path.join(TO, f))
{ const f = path.join(ROOT, 'tests/unit/stone.ts'), s = fs.readFileSync(f, 'utf8'); if (!/export const CARVED = (true|false)/.test(s)) throw new Error('tests/unit/stone.ts has no CARVED'); fs.writeFileSync(f, s.replace('export const CARVED = false', 'export const CARVED = true')) }
const mb = (l) => ([...l].reduce((n, f) => n + fs.statSync(path.join(TO, f)).size, 0) / 1e6).toFixed(1), big = [...mine].filter((f) => fs.statSync(path.join(TO, f)).size > 95e6); if (big.length) throw new Error(`too large for GitHub: ${big.join(', ')}`)
console.log(`landed: ${mine.size} files, ${mb(mine)} MB, touch.bin ${mb(['touch.bin'])} MB, sight.bin ${mb(['sight.bin'])} MB; triangles ${Math.round(Object.values(now.chunks).reduce((n, c) => n + c.indices / 3, 0)).toLocaleString('en')}. What a visit fetches: npx tsx scripts/world/budget.mjs --says`)
