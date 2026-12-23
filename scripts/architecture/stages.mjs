/** Do the half-built museums hold? Stages 3 to 6 of docs/ARCHITECTURE.md, with today's other rooms slid outward but not reshaped:  npx tsx scripts/architecture/stages.mjs */
import * as D from './design.mjs'
import { NOW } from './now.mjs'
import { verify } from '../../.claude/skills/walkthrough-architecture/scripts/plan-lib.mjs'
const N = Object.fromEntries(NOW.voids.map((v) => [v.id, v])), final = D.VOIDS.map((v) => ({ ...v, joins: v.id === 'marble' ? 'dome' : undefined, kind: v.id.startsWith('cell') ? 'alcove' : 'room' }))
const slide = (id, dz) => ({ ...N[id], poly: N[id].poly.map(([x, z]) => [x, z + dz]) }), door = (a, b, p, q, w) => ({ a, b, p, q, w }), built = (ids) => ({ voids: final.filter((v) => ids.includes(v.id)), doors: D.DOORS.filter((d) => ids.includes(d.a) && ids.includes(d.b)) })
const court = ['cleft', 'court', 'ring', 'marble', 'dome', 'nave', 'workshop', 'bazaar'], well = ['stepwell', 'frieze', 'ante', 'colossus', 'star', ...D.CELLS.map((_, k) => `cell${k + 1}`)], z = -140.5
const hall = [slide('hall', -10)], toHall = door('ring', 'hall', [0, -52.8], [0, -57], 7)
const S = {
  3: [built(court), [...hall, ...['stepwell', 'frieze', 'colossus', 'star'].map((k) => slide(k, -16))], [toHall, door('hall', 'stepwell', [0, -109], [0, -123], 6), door('stepwell', 'frieze', [31, z], [39, z], 3.8), door('frieze', 'colossus', [85, z], [91, z], 6), door('stepwell', 'star', [-31, z], [-43, z], 3.8)]],
  4: [built([...court, ...well]), hall, [toHall, door('hall', 'stepwell', [0, -109], [0, -114], 6)]],
  5: [built([...court, ...well, 'hall', 'dawn', 'moon']), [], []],
  6: [built(final.map((v) => v.id)), [], []],
}
let bad = 0
for (const [k, [b, voids, doors]] of Object.entries(S)) { const all = verify({ voids: [...b.voids, ...voids], doors: [...b.doors, ...doors], entrance: 'cleft' }, { wall: 1.2 }), dead = all.filter((t) => t.endsWith('dead end')), wrong = all.filter((t) => !t.endsWith('dead end')); bad += wrong.length; console.log(`stage ${k}: ${wrong.length ? wrong.join('; ') : 'every room reached, 1.2 m of rock between any two, no door through a third'}; one way in: ${dead.map((t) => t.split(' ')[0]).join(', ') || 'none'}`) }
process.exitCode = bad ? 1 : 0
