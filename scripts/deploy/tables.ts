/**
 * Before every build: what was worked out for one stone (which rooms show from where, where sun and rain come in, where rain reaches a face) must bear the name of the stone that is shipped. The museum
 * would run with another one's too, but silently without it: every room drawn, every shadow asked for, and every timing and picture taken so would be of a slower museum than ours.
 *   tsx scripts/deploy/tables.ts [--release]     red on any that is of another stone; with --release also if one is missing
 */
import fs from 'node:fs'
import path from 'node:path'
import rays from '../../src/stone/engine/rays.json'
import { sightOf, stoneName } from '../../src/stone/engine/sight'

const bytes = (f: string) => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer }
interface Man { sight?: boolean; stone?: Record<string, string>; chunks: Record<string, { file: string }> }
/** What is wrong, a line each; nothing if all of it fits. */
export async function strange(world = 'public/world', release = false, sun: string = rays.stone): Promise<string[]> {
  const at = (f: string) => path.join(world, f), man = JSON.parse(fs.readFileSync(at('manifest.json'), 'utf8')) as Man, name = stoneName(man), bad: string[] = []
  const of = (what: string, says: string | undefined, how: string) => { if (says !== name) bad.push(`${what} is of another stone: ${how}\n  it says      ${String(says).slice(0, 160)}\n  the stone is ${name.slice(0, 160)}`) }
  if (fs.existsSync(at('sight.bin'))) of('sight.bin', await sightOf(bytes(at('sight.bin'))).then((s) => s.stone, () => 'nothing that can be read'), 'npx tsx scripts/look/sees.mjs')
  else if (man.sight || release) bad.push('sight.bin is missing: npx tsx scripts/look/sees.mjs')
  if (release && !man.sight) bad.push('manifest.json does not name sight.bin, so nobody would fetch it')
  for (const n of [1024, 2048]) { const f = `rained-${n}.bin`; if (!fs.existsSync(at(f))) { if (release) bad.push(`${f} is missing: npx tsx scripts/look/charts.mjs`); continue } const b = fs.readFileSync(at(f)); of(f, (() => { try { return (JSON.parse(b.toString('utf8', 4, 4 + b.readUInt32LE(0))) as { stone: string }).stone } catch { return 'nothing that can be read' } })(), 'npx tsx scripts/look/charts.mjs') }
  of('src/stone/engine/rays.json', sun, 'npx tsx scripts/look/rays.mjs on low, medium and high, then rays.mjs --table')
  return bad
}
if (path.basename(process.argv[1] ?? '') === 'tables.ts') {
  const bad = await strange(undefined, process.argv.includes('--release'))
  if (bad.length) { console.error(`The build stops.\n${bad.join('\n')}`); process.exit(1) }
  console.log('Every table is of the stone that is shipped.')
}
