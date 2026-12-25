/**
 * Two tables of what is seen (sight.bin), one beside the other: from how many places a room is seen no longer, or only now. When holes in the stone are closed, only what showed through them may go.
 *   npx tsx scripts/look/tables.mjs <old sight.bin> <new sight.bin>        ends with 1 if the places are not the same
 */
import fs from 'node:fs'
import zlib from 'node:zlib'
import * as P from '../../src/stone/world/plan.ts'
const read = (f) => { const b = zlib.gunzipSync(fs.readFileSync(f)), n = b.readUInt32LE(0), head = JSON.parse(b.subarray(4, 4 + n)), size = (head.eye ? 18 : 14) + (head.pools ? 2 : 0), at = new Map()
  for (let k = 0; k < head.cells; k++) { const o = 4 + n + k * size, p = [b.readInt16LE(o), b.readInt16LE(o + 2), b.readInt16LE(o + 4)]; at.set(p.join(), { p, any: b.readUInt32LE(o + 6), plain: b.readUInt32LE(o + 10), eye: head.eye ? b.readUInt32LE(o + 14) : 0 }) }
  return { head, at } }
const [old, now] = process.argv.slice(2).map(read), only = (a, b) => [...a.at.keys()].filter((k) => !b.at.has(k)).length, gone = only(old, now), come = only(now, old); if (old.head.rooms.join() !== now.head.rooms.join()) throw new Error('the two tables name other rooms')
console.log(`${old.at.size} and ${now.at.size} places; ${gone} only in the old table, ${come} only in the new one`)
for (const [what, key] of [['at all', 'any'], ['plainly', 'plain'], ['by the eye itself, without water', 'eye']]) { const sum = new Map(); let same = 0
  for (const [k, n] of now.at) { const o = old.at.get(k); if (!o) continue; if (o[key] === n[key]) { same++; continue } const zone = P.zoneIn(n.p[0] + 0.5, n.p[2] / 100 + P.EYE, n.p[1] + 0.5); old.head.rooms.forEach((r, b) => { const x = (o[key] >>> b) & 1, y = (n[key] >>> b) & 1; if (x === y) return; const q = `${zone} ${y ? 'now sees' : 'no longer sees'} ${r}`, s = sum.get(q) ?? { n: 0, at: n.p }; s.n++; sum.set(q, s) }) }
  console.log(`${what}: ${same} places the same`); for (const [q, s] of [...sum].sort((a, b) => b[1].n - a[1].n)) console.log(`   ${q}: ${s.n} places, one at ${s.at[0]},${s.at[2] / 100},${s.at[1]}`) }
if (gone || come) process.exitCode = 1
