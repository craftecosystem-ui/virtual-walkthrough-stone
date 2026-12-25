/**
 * What the light of the rooms weighs on the graphics chip when it is held for every room that can be seen from within so many metres' walk, over all floors a visitor can stand on: the finest step alone, then the coarser rest. From the files alone.
 *   npx tsx scripts/look/reach.mjs [metres,metres,...]
 */
import fs from 'node:fs'
import path from 'node:path'
import * as P from '../../src/stone/world/plan.ts'
import { Sight } from '../../src/stone/engine/sight.ts'
import { ROOT } from './browser.mjs'
const W = path.join(ROOT, 'public/world'), man = JSON.parse(fs.readFileSync(path.join(W, 'manifest.json'), 'utf8')), reach = (process.argv[2] ?? '0,8,12,16,20,24,32').split(',').map(Number), name = fs.readdirSync(W).find((f) => /^sight.*\.bin$/.test(f)), raw = fs.readFileSync(path.join(W, name)), sight = new Sight(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length))
const size = (f) => { const b = fs.readFileSync(path.join(W, f)); return [b.readUInt32LE(20), b.readUInt32LE(24), Math.max(1, b.readUInt32LE(32))] }, mb = {}
for (const [id, r] of Object.entries(man.rooms)) { const [w, h, d] = size(r.light), c = r.relief ? size(r.relief) : [0, 0, 0]; mb[id] = [(w * h * d + c[0] * c[1] * c[2]) / 1e6, ((w * h * d + c[0] * c[1] * c[2]) / 1e6) * 0.333] }
const sum = (s, k) => [...s].reduce((n, z) => n + (mb[z]?.[k] ?? 0), 0), pct = (l, p) => [...l].sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor(l.length * p))].toFixed(0).padStart(6), net = sight.laid(); await sight.learn(async () => {})
console.log('metres      ', reach.map((r) => String(r).padStart(6)).join('')); for (const id of ['cleft', 'court', 'ring', 'upper', 'nave', 'hall', 'stepwell', 'dawn', 'marble', 'frieze', 'workshop', 'colossus']) { const z = P.ZONES.find((q) => q.id === id); const m = sight.soon(z.arrive[0], z.arrive[1], z.floor ?? 0); console.log(id.padEnd(12), reach.map((r) => sum([...m].filter(([, d]) => d <= r).map(([q]) => q), 0).toFixed(0).padStart(6)).join(''), ' ', [...m].filter(([, d]) => d <= 40).sort((a, b) => a[1] - b[1]).map(([q, d]) => `${q} ${d.toFixed(0)}`).join(', ')) }
console.log('\nas it is today, a disc through walls and over all floors: the rooms within 18 and 32 m, beside those within 18 and 32 m on foot'); for (const z of P.ZONES) { if (!mb[z.id]) continue; const [x, w] = z.arrive, m = sight.soon(x, w, z.floor ?? 0), foot = (r) => [...m].filter(([, d]) => d <= r).map(([q]) => q); for (const r of [18, 32]) { const disc = [...(sight.around(x, w, r) ?? [])]; console.log('ROOMS', JSON.stringify({ at: z.id, metres: r, disc, foot: foot(r), discMB: +sum(disc, 0).toFixed(0), footMB: +sum(foot(r), 0).toFixed(0) })) } }
{ const l = []; for (let q = 0; q < net.x.length; q += 7) l.push(sum(sight.around(net.x[q] + 0.5, net.z[q] + 0.5, 32) ?? [], 0)); console.log('the finest step, the disc of 32 m, over all floors', pct(l, 0.5), pct(l, 0.9), pct(l, 1)) }
for (const k of [0, 1]) { console.log(k ? 'the coarser rest' : 'the finest step', 'MB over all floors: half, 90, 100 of 100 places'); for (const r of reach) { const l = []; for (let q = 0; q < net.x.length; q += 7) l.push(sum([...sight.soon(net.x[q] + 0.5, net.z[q] + 0.5, net.y[q])].filter(([, d]) => d <= r).map(([z]) => z), k)); console.log(String(r).padStart(4), 'm', pct(l, 0.5), pct(l, 0.9), pct(l, 1)) } }
