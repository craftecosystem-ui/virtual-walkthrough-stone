/**
 * The stored light of one room in two worlds, corner by corner: how much another it is at the corners both have, by the distance from a place that was changed.
 *   npx tsx scripts/world/beside.mjs <world before> <world after> <room> [x,z of the change] [metres round it left out]
 */
import fs from 'node:fs'
import path from 'node:path'
import { MeshoptDecoder } from 'meshoptimizer'
import { corners } from './stand.mjs'
await MeshoptDecoder.ready
const [was, now, room, at = '1e9,1e9', out = '0'] = process.argv.slice(2), [x0, z0] = at.split(',').map(Number)
const read = (dir) => { const c = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8')).chunks[room]; return corners(fs.readFileSync(path.join(dir, c.file)), fs.readFileSync(path.join(dir, c.corners))) }
const key = (P, i) => `${Math.round(P[i * 3] * 100)},${Math.round(P[i * 3 + 1] * 100)},${Math.round(P[i * 3 + 2] * 100)}`, gather = ({ P, L, count }) => { const m = new Map(); for (let i = 0; i < count; i++) { const k = key(P, i), l = L.subarray(i * 4, i * 4 + 4), o = m.get(k); if (o) { for (let q = 0; q < 4; q++) o[q] += l[q]; o[4]++ } else m.set(k, [...l, 1]) } return m }
const a = gather(read(was)), b = gather(read(now)), names = ['sky', 'day', 'evening', 'lamps'], d = names.map(() => []), far = []; let left = 0
for (const [k, l] of a) { const [x, y, z] = k.split(',').map((v) => v / 100); if (Math.hypot(x - x0, z - z0) < Number(out)) continue; const n = b.get(k); if (!n) { left++; continue } for (let q = 0; q < 4; q++) { const g = l[q] / l[4], h = n[q] / n[4]; d[q].push(h - g); if (Math.abs(h - g) > 0.01) far.push([names[q], x, y, z, +g.toFixed(4), +h.toFixed(4)]) } }
console.log(`${room}: ${a.size} places before, ${b.size} after, ${d[0].length} in both and compared, ${left} no longer there`)
names.forEach((n, q) => { const s = d[q].map(Math.abs).sort((x, y) => x - y), p = (k) => s[Math.floor(s.length * k)]?.toFixed(5); console.log(`  ${n.padEnd(8)} half differ by at most ${p(0.5)}, 99 of 100 by ${p(0.99)}, the most ${s.at(-1)?.toFixed(5)}`) })
far.sort((x, y) => Math.abs(y[5] - y[4]) - Math.abs(x[5] - x[4])); console.log(`  over 0.01: ${far.length}`); for (const f of far.slice(0, 12)) console.log('   ', f.join('  '))
