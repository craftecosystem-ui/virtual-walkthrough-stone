/**
 * Whose scans the walls are carved from -> src/stone/world/carving.json, for the credits page: every work with its title, author, licence and link, the pieces taken from it, and the
 * rooms where they are found. Read from the stone itself: a piece counts where a wall really carries it. A scan that was cut and that no wall carries stops the script.
 *   npx tsx scripts/world/carving.mjs            after a room has been carved anew
 * cutScans() names every scan the carvers' scripts read, for tests/unit/stone-credits.test.ts.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = import.meta.dirname, read = (f) => fs.readFileSync(path.join(here, f), 'utf8')
/** A line of figures.py that cuts a figure free: its name and the scan it is from. */
const CUT_FREE = /^    '([\w-]+)': \('([\w-]+)', \[/gm
/** Every scan that carving was cut from: the sheets of scans.py, cuts.py, beasts.py and figures.py, the sixteen panels of the Gallery of Reliefs, and the colossus. */
export function cutScans() {
  const list = [...read('scans.py').matchAll(/'[\w-]+': \('([\w-]+)', \d/g), ...read('cuts.py').match(/GRID = \{([^}]*)\}/)[1].matchAll(/'([\w-]+)':/g), ...read('cuts.py').matchAll(/\bcut\('([\w-]+)'/g), ...read('figures.py').matchAll(CUT_FREE).map((m) => [m[0], m[2]]),
    ...read('../../src/stone/world/plan.ts').match(/RELIEFS = \[([^\]]*)\]/)[1].matchAll(/'([\w-]+)'/g), ...read('colossus.mjs').matchAll(/pieces\/([\w-]+?)\.(?:full\.)?glb/g)]
  return [...new Set([...list.map((m) => m[1]), 'hazara-rama-wall', 'angkor-elephant'])].sort() // the last two: beasts.py, scans that are not among the museum's works
}
/** Which scan lies where on the sheets of cuts.py, beasts.py and tales.py: sheet, from and to upwards. */
const CUTS = [['aihole-door', 20, 0, 0.475], ['temple-wall', 20, 0.475, 0.725], ['mughal-irises', 20, 0.725, 1], ['aihole-door', 21, 0, 1], ['mughal-irises', 22, 0, 1], ['temple-column', 23, 0, 1], ['bharhut-rail', 24, 0, 1], ['aihole-door', 25, 0, 1], ['bharhut-rail', 26, 0, 1], ['aihole-door', 27, 0, 1], ['amaravati', 29, 0, 1], ['baphuon-relief', 30, 0, 1],
  ...[31, 43].flatMap((k) => [['great-departure', k, 0, 0.592], ['birth-of-buddha', k, 0.602, 1]]), ['bharhut-rail', 44, 0, 1], ['hazara-rama-wall', 65, 0, 1], ['angkor-elephant', 65, 0, 1], ['hazara-rama-wall', 67, 0, 1]], ON = new Set(CUTS.map((q) => q[1]))

async function write() {
  const { build } = await import('./geometry.mjs'), { plainOnes, repeatsOf } = await import('./stones.mjs'), P = await import('../../src/stone/world/plan.ts'), { bundledPieces } = await import('../../src/stone/content/seed.ts')
  const WHERE = JSON.parse(read('data/scans/where.json')), SOURCES = { ...JSON.parse(read('../../src/stone/world/sources.json')), ...JSON.parse(read('../../src/stone/world/carved-from.json')) } /* the second: scans that no work of the museum shows */, OURS = Object.fromEntries(bundledPieces().filter((p) => p.license === 'Workshop').map((p) => [p.id, p])), out = {}
  const FROM = Object.fromEntries([...read('scans.py').matchAll(/'([\w-]+)': \('([\w-]+)', \d/g)].map((m) => [m[1], m[2]]))
  // the sheets of figures.py: sixteen faces of the pillar heads, four to a sheet, and the single figures of the niches
  const FREE = Object.fromEntries([...read('figures.py').matchAll(CUT_FREE)].map((m) => [m[1], m[2]])), HEADS = read('figures.py').match(/^FACES = \[([\s\S]*?)^\]/m)[1].match(/\[\('.*?\)\]/g).map((l) => [...l.matchAll(/\('([\w-]+)'/g)].map((m) => m[1]))
  const ALONE = Object.entries(JSON.parse(read('data/figures/alone.json')))
  const ALIVE = new Set([45, 60, 61, 62, 63, 64]) // the sheets of figures.py
  const free = (k, u, w) => k === 63 || k === 64 ? ALONE.filter(([, o]) => o.sheet === k && u * 3.2 >= o.from && u * 3.2 <= o.to).map(([n]) => n) : HEADS[[60, 61, 62, 45].indexOf(k) * 4 + Math.min(1, Math.floor(((1 - w) * 1024 - 34) / 495)) * 2 + (u < 0.5 ? 0 : 1)] ?? []
  const put = (work, name, room) => {
    const s = SOURCES[work] ?? (OURS[work] && { title: OURS[work].title, author: 'The workshop', license: 'Workshop' }); if (!s) throw new Error(`no source for ${work}`); if (!/^(CC(0| BY 4\.0)|Workshop)$/.test(s.license)) throw new Error(`${work}: ${s.license}`)
    const o = (out[work] ??= { title: s.title, author: s.author, license: s.license, ...(s.url ? { url: s.url } : {}), pieces: [], rooms: [] }); if (!o.pieces.includes(name)) o.pieces.push(name); if (!o.rooms.includes(room)) o.rooms.push(room)
  }
  // O: for every corner its place on a sheet and the sheet's number, W numbers each; `of`: how many corners have one
  const look = (c, room, O = c.map.orn, W = 4, of = c.map.of.length) => {
    const seen = new Set()
    for (let t = 0; t < c.i.length; t += 3) {
      const v = c.i[t]; if (v >= of) continue; const k = O[v * W + 2]; if (k < 8 || (k > 27 && !ALIVE.has(k) && !ON.has(k))) continue; let u = 0, w = 0; for (const e of [0, 1, 2]) { u += O[c.i[t + e] * W] / 3; w += O[c.i[t + e] * W + 1] / 3 } u -= Math.floor(u)
      if (ALIVE.has(k)) { for (const n of free(k, u, w)) seen.add(`${FREE[n]}|figure ${n === 'queen' ? 'Queen Maya' : n}`); continue }
      if (k >= 20) { for (const [work, s, v0, v1] of CUTS) if (s === k && w >= v0 && w < v1 + 1e-6) seen.add(`${work}|sheet ${k}`) } else for (const [name, [s, u0, v0, u1, v1]] of Object.entries(WHERE)) if (s === k && FROM[name] && u >= u0 && u <= u1 && w >= v0 && w <= v1) seen.add(`${FROM[name]}|${name}`)
    }
    for (const q of seen) put(...q.split('|'), room)
  }
  const Z = build(plainOnes()), name = (zone) => ({ terrain: 'rim', pillars: 'hall' })[zone] ?? zone.replace('+', '')
  for (const [zone, c] of Object.entries(Z)) if (c?.map) look(c, name(zone))
  for (const room of P.ZONES.map((z) => z.id)) for (const r of repeatsOf(Z, room)) { const c = await r.make({ col: 0.3, row: 0.4, error: 0.01, carve: false }); look(c, room, c.orn, 3, c.orn.length / 3) }
  P.RELIEFS.forEach((work, k) => put(work, `panel ${k + 1}`, 'frieze')); put('gandhara-buddha', 'the figure', 'colossus'); put('column-base', 'dancer', 'workshop') // the dancer is cut free by herself, on no sheet (kit/dancer.mjs)
  const lost = cutScans().filter((id) => !out[id]); if (lost.length) throw new Error(`cut from, and on no wall: ${lost}`)
  const sorted = Object.fromEntries(Object.keys(out).sort().map((k) => [k, { ...out[k], pieces: out[k].pieces.sort(), rooms: out[k].rooms.sort() }]))
  fs.writeFileSync(path.join(here, '../../src/stone/world/carving.json'), JSON.stringify(sorted, null, 1) + '\n'); for (const [k, o] of Object.entries(sorted)) console.log(k, o.license, o.pieces.join(), '|', o.rooms.join())
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await write()
