/**
 * The finished stone without its light, for looking through it (sees.mjs, rays.mjs): the shapes alone, under the very names they are shipped by, so that whatever is worked out on them is known to be of this stone.
 *   npx tsx scripts/world/bare.mjs <world folder> <new folder>
 */
import fs from 'node:fs'
import path from 'node:path'
const [from, to] = process.argv.slice(2), man = JSON.parse(fs.readFileSync(path.join(from, 'manifest.json'), 'utf8')), { version, stone, light, albedo, tower, probes } = man; fs.mkdirSync(to, { recursive: true })
const chunks = Object.fromEntries(Object.entries(man.chunks).map(([k, { corners: _, patches: __, ...c }]) => [k, c])); for (const c of Object.values(chunks)) fs.copyFileSync(path.join(from, c.file), path.join(to, c.file))
fs.writeFileSync(path.join(to, 'manifest.json'), JSON.stringify({ version, stone, light, albedo, tower, chunks, probes })); console.log(`${Object.keys(chunks).length} parts laid bare`)
