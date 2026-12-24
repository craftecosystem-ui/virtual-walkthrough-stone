/** Lays sheets of light packed anew (repack.mjs) into a world here, for looking at them: node scripts/world/lay.mjs <folder with <room>.json and files> [public/world]. Says what it takes away and what a visit weighs more. */
import fs from 'node:fs'
import path from 'node:path'
const [from, world = 'public/world'] = process.argv.slice(2), f = path.join(world, 'manifest.json'), man = JSON.parse(fs.readFileSync(f, 'utf8')); let more = 0
for (const j of fs.readdirSync(from).filter((n) => n.endsWith('.json'))) { const id = j.slice(0, -5), r = man.rooms[id], got = JSON.parse(fs.readFileSync(path.join(from, j), 'utf8'))
  for (const [name, key] of [['light', 'light'], ['light-small', 'lightSmall']]) if (got[name]) { const was = r[key], old = fs.statSync(path.join(world, was)).size, now = got[name].file; fs.copyFileSync(path.join(from, now), path.join(world, now)); if (was !== now) fs.rmSync(path.join(world, was)); r[key] = now; for (const x of r.files ?? []) if (x.file === was) Object.assign(x, { file: now, bytes: got[name].bytes }); more += got[name].bytes - old; console.log(`${was} (${old}) -> ${now} (${got[name].bytes})`) } }
fs.writeFileSync(f, JSON.stringify(man)); console.log(`${(more / 1e6).toFixed(2)} MB more`)
