/**
 * Whether teeth still stand at the shelf of the Descent's pool, asked of the finished file and not of the carving. Two questions, each on its own:
 *   named: the teeth of the old stone (teeth-stepwell.json), found by the places of their corners and the height of their tip, wherever their feet end,
 *          as long as the other half of their tile is missing (a whole tile in the same place is no tooth);
 *   alone: an upright face at the shelf that stands on a level foot and whose two edges to its tip belong to no other face. This finds teeth nobody has named;
 *          asked of the fine list only, since thinning leaves such faces by itself.
 *   npx tsx scripts/world/teeth.mjs [folder with manifest.json] [file, if not the one the list names]
 * Ends with 1 when either finds one. The stone laid before the pool's shelf was mended (1ac0b766) must be red here.
 */
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { MeshoptDecoder } from 'meshoptimizer'
import { opened } from './patches.mjs'

/** The shelf's heights: the old teeth stood from -15.04 up to between -14.93 and -14.88. */
const LOW = -15.1, HIGH = -14.84, NEAR = 0.015
const rows = JSON.parse(fs.readFileSync(new URL('./teeth-stepwell.json', import.meta.url), 'utf8')).map((r) => { const q = r.flat(); return [q.slice(0, 3), q.slice(3, 6), q.slice(6)] })
const top = (q) => Math.max(...q.map((p) => p[1])), same = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]) < NEAR
const tip = (q) => q.reduce((a, b) => (b[1] > a[1] ? b : a))
const known = (q) => rows.some((r) => Math.abs(top(r) - top(q)) < NEAR && same(tip(r), tip(q)) && q.every((p) => r.some((o) => same(p, o))) && r.every((o) => q.some((p) => same(p, o))))

/** The teeth among the faces `l` of the corners `pos` (three metres each). */
export function teeth(pos, l) {
  const P = (v) => [pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]], key = (p) => p.map((v) => Math.round(v * 500)).join(), edge = (a, b) => [key(a), key(b)].sort().join('/'), near = [], uses = new Map()
  for (let t = 0; t < l.length; t += 3) { if (l[t] === l[t + 1]) continue; const q = [P(l[t]), P(l[t + 1]), P(l[t + 2])]; if (q.every((p) => p[1] < LOW) || q.every((p) => p[1] > HIGH)) continue
    for (let e = 0; e < 3; e++) { const w = edge(q[e], q[(e + 1) % 3]); uses.set(w, (uses.get(w) ?? 0) + 1) }
    if (q.every((p) => p[1] > LOW && p[1] < HIGH)) near.push(q) }
  const alone = near.filter((q) => { const [t, a, b] = [...q].sort((x, y) => y[1] - x[1]), u = [0, 1, 2].map((i) => a[i] - t[i]), w = [0, 1, 2].map((i) => b[i] - t[i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]
    return Math.abs(a[1] - b[1]) < 0.004 && t[1] - a[1] > 0.04 && Math.abs(n[1]) < 0.3 * Math.hypot(...n) && uses.get(edge(t, a)) === 1 && uses.get(edge(t, b)) === 1 })
  return { near: near.length, named: near.filter((q) => { const [t, a, b] = [...q].sort((x, y) => y[1] - x[1]), far = same(a, t) ? b : a; return t[1] - a[1] > 0.04 && uses.get(edge(t, far)) === 1 && known(q) }), alone }
}
export const told = (found) => Object.entries(found).flatMap(([what, f]) => f.slice(0, 5).map((q) => `   ${what}: ${q.map((p) => p.map((v) => v.toFixed(3)).join(' ')).join(' | ')}`)).join('\n')

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  await MeshoptDecoder.ready
  const dir = path.resolve(process.argv[2] ?? path.join(import.meta.dirname, '../../public/world')), chunk = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8')).chunks.stepwell, file = path.resolve(dir, process.argv[3] ?? chunk.file)
  const { pos, lists } = opened(fs.readFileSync(file), chunk); let bad = 0
  lists.forEach((l, k) => { const { near, named, alone } = teeth(pos, l), f = k ? { named } : { named, alone }; bad += Object.values(f).flat().length
    console.log(`${k ? `coarser list ${k}` : 'fine list'}: ${l.length / 3} faces, ${near} of them at the shelf; teeth named ${named.length}${k ? '' : `, standing alone ${alone.length}`}`); if (Object.values(f).flat().length) console.log(told(f)) })
  console.log(`${path.basename(file)}: ${bad ? 'TEETH STAND AT THE SHELF' : 'no teeth at the shelf'}`); process.exitCode = bad ? 1 : 0
}
