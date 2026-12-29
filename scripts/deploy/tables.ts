/**
 * Before every build: what was worked out for one stone (which rooms show from where and how much of each direction they fill, which patches of a wall show, where sun and rain come in, where rain reaches a face, what the visitor touches) must bear the name of the stone that is shipped. The museum
 * would run with another one's too, but silently without it: every room drawn, every shadow asked for, and every timing and picture taken so would be of a slower museum than ours.
 * Besides the tables known by name, every file in the world's folder that says which stone it is of is asked, so that a table added later cannot be forgotten here.
 *   tsx scripts/deploy/tables.ts [--release]     red on any that is of another stone; with --release also if one is missing
 */
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import rays from '../../src/stone/engine/rays.json'
import { sightOf, stoneName } from '../../src/stone/engine/sight'
// @ts-expect-error a plain script, without types
import { nameOf } from '../world/touch.mjs'

/** A table that was made for one stone and carried to another says so. One pair of names is let through, that of scripts/world/carried.json, whose proof tests/unit/stone-carried.test.ts runs; every other is a fault. */
type Made = { stone?: string; by?: string }
const fair = (made: Made | undefined, stone: string | undefined) => { if (!made) return true; const f = path.resolve(import.meta.dirname, '../world/carried.json'); if (!fs.existsSync(f)) return false; const k = JSON.parse(fs.readFileSync(f, 'utf8')) as { was: { name?: string }; now: { name?: string } }; return !!k.was.name && made.by === 'scripts/world/carried.mjs' && made.stone === k.was.name && stone === k.now.name }
/** What a table says of itself: its first four bytes are the length of the words that follow, packed or not. */
const head = (f: string): { stone?: string; of?: number; made?: Made } => { try { let b = fs.readFileSync(f); if (b[0] === 0x1f && b[1] === 0x8b) b = zlib.gunzipSync(b); return JSON.parse(b.toString('utf8', 4, 4 + b.readUInt32LE(0))) as { stone?: string; made?: Made } } catch { return { stone: 'nothing that can be read' } } }
/** Tables not every tree has yet; where the engine asks for one, a release has to have it. */
const MORE: Record<string, string> = { 'frames.bin': 'npx tsx scripts/world/stepped.mjs', 'shows.bin': 'npx tsx scripts/world/shows.mjs', 'touch.bin': 'npx tsx scripts/world/collide.mjs', 'touch-first.bin': 'npx tsx scripts/world/touch-first.mjs' }
const ENGINE = path.resolve(import.meta.dirname, '../../src/stone/engine'), asked = (f: string) => fs.readdirSync(ENGINE).some((q) => q.endsWith('.ts') && fs.readFileSync(path.join(ENGINE, q), 'utf8').includes(`'/world/${f}'`))
/** The walls bear the stone's prints alone, without the names of its files (scripts/world/touch.mjs, nameOf). */
const prints = (man: Man) => nameOf(man.stone ?? {}) as string
const bytes = (f: string) => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer }
interface Man { sight?: boolean; stone?: Record<string, string>; chunks: Record<string, { file: string }> }
/** What is wrong, a line each; nothing if all of it fits. */
export async function strange(world = 'public/world', release = false, sun: string = rays.stone): Promise<string[]> {
  const at = (f: string) => path.join(world, f), man = JSON.parse(fs.readFileSync(at('manifest.json'), 'utf8')) as Man, name = stoneName(man), bad: string[] = []
  const of = (what: string, says: string | undefined, how: string, due = name) => { if (says !== due) bad.push(`${what} is of another stone: ${how}\n  it says      ${String(says).slice(0, 160)}\n  the stone is ${due.slice(0, 160)}`) }
  if (fs.existsSync(at('sight.bin'))) of('sight.bin', await sightOf(bytes(at('sight.bin'))).then((s) => s.stone, () => 'nothing that can be read'), 'npx tsx scripts/look/sees.mjs')
  else if (man.sight || release) bad.push('sight.bin is missing: npx tsx scripts/look/sees.mjs')
  if (release && !man.sight) bad.push('manifest.json does not name sight.bin, so nobody would fetch it')
  for (const n of [1024, 2048]) { const f = `rained-${n}.bin`; if (fs.existsSync(at(f))) of(f, head(at(f)).stone, 'npx tsx scripts/look/charts.mjs'); else if (release) bad.push(`${f} is missing: npx tsx scripts/look/charts.mjs`) }
  for (const [f, how] of Object.entries(MORE)) { if (fs.existsSync(at(f))) of(f, head(at(f)).stone, how, f.startsWith('touch') ? prints(man) : name); else if (release && asked(f)) bad.push(`${f} is missing: ${how}`) }
  for (const f of fs.readdirSync(world)) if (f.endsWith('.bin') && f !== 'sight.bin' && !/^rained-(1024|2048)\.bin$/.test(f) && !(f in MORE)) { const h = head(at(f)); if (h.stone && h.stone !== 'nothing that can be read') of(f, h.stone, 'whatever made it') }
  for (const [f, h] of [...['sight.bin', 'rained-1024.bin', 'rained-2048.bin', ...Object.keys(MORE)].filter((q) => fs.existsSync(at(q))).map((q) => [q, head(at(q))] as const), ['src/stone/engine/rays.json', rays as { stone: string; made?: Made }] as const]) if (!fair(h.made, h.stone)) bad.push(`${f} was carried over from another stone, and not by the one pair that is proved (scripts/world/carried.json)`)
  of('src/stone/engine/rays.json', sun, 'npx tsx scripts/look/rays.mjs on low, medium and high, then rays.mjs --table')
  return bad
}
if (path.basename(process.argv[1] ?? '') === 'tables.ts') {
  const bad = await strange(undefined, process.argv.includes('--release'))
  if (bad.length) { console.error(`The build stops.\n${bad.join('\n')}`); process.exit(1) }
  console.log('Every table is of the stone that is shipped.')
}
