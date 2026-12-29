/**
 * A room carved for a trial (bake.mjs --only <room>) laid into the committed museum, lit by its corners alone, so that the real engine shows it minutes after a change of its stone. For looking, never for release.
 *   npx tsx scripts/look/lay-room.mjs <folder with the trial's manifest and files> <room>
 */
import fs from 'node:fs'
import path from 'node:path'
const [from, room] = process.argv.slice(2), world = path.resolve(import.meta.dirname, '../../public/world'), read = (d) => JSON.parse(fs.readFileSync(path.join(d, 'manifest.json'), 'utf8')), now = read(world), trial = read(from)
if (JSON.stringify(now.albedo) !== JSON.stringify(trial.albedo)) throw new Error('stone is of another shade')
console.log(room, 'triangles', now.chunks[room].cells?.at(-1), now.chunks[room].indices / 3, '->', trial.chunks[room].indices / 3)
now.chunks[room] = trial.chunks[room]; delete now.rooms[room]; for (const f of [trial.chunks[room].file, trial.chunks[room].corners].filter(Boolean)) fs.copyFileSync(path.join(from, f), path.join(world, f))
fs.writeFileSync(path.join(world, 'manifest.json'), JSON.stringify(now))
