/**
 * The most triangles any picture draws: from where one arrives in every room and from both sides of every door, turning all the way round, mirrors counted in.
 *   npx tsx scripts/look/crowded.mjs <out folder> <tier>
 */
import fs from 'node:fs'
import path from 'node:path'
import * as P from '../../src/stone/world/plan.ts'
import { jpeg, open, stand } from './browser.mjs'
const [out = 'out', tier = 'high'] = process.argv.slice(2), { page, close } = await open(tier), rows = [], zone = new Map(P.LAYOUT.rooms.map((r) => [r.id, r])); fs.mkdirSync(out, { recursive: true })
const at = P.ZONES.map((z) => [z.id, z.arrive[0], (z.floor ?? 0) + P.EYE, z.arrive[1]])
for (const d of P.LAYOUT.doors) for (const s of [d.a, d.b]) { const r = zone.get(s), [x, z] = d.p; if (!r) continue; for (let k = 0; k < 24; k++) { const a = (k * Math.PI) / 12, u = x + Math.sin(a) * 1.6, w = z - Math.cos(a) * 1.6, y = P.groundY(u, w, typeof r.y === 'number' ? r.y : (d.y ?? 0)); if (P.zoneIn(u, y + P.EYE, w) === r.zone && P.walkable(u, w, y)) { at.push([`${d.a}-${d.b} in ${r.zone}`, u, y + P.EYE, w]); break } } }
try {
  for (const [name, x, y, z] of at) { await stand(page, 'day', [x, y, z], [x, y, z - 10])
    const [n, k, calls, works, first] = await page.evaluate(async (x, y, z) => { let best = [0]; const e = S.e; for (let k = 0; k < 12; k++) { const a = (k * Math.PI) / 6; e.camera.lookAt(x + Math.sin(a) * 10, y, z - Math.cos(a) * 10); e.camera.updateMatrixWorld(); for (let q = 0; q < 30; q++) { e.stream(); e.frame(0); if (!e.busy && q > 2) break; await new Promise((r) => setTimeout(r, 12)) } const t = e.stats.triangles; if (t > best[0]) { let w = 0, f = 0; for (const q of e.placed.values()) if (q.root.visible) q.root.traverse((o) => { if (o.isMesh && o.visible) w += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3 }); for (const l of e.lits.values()) if (l.first.visible) f++; best = [t, k, e.stats.calls, Math.round(w), f] } } return best }, x, y, z)
    rows.push({ name, triangles: n, turn: k * 30, calls, works, first, x: +x.toFixed(1), y: +y.toFixed(1), z: +z.toFixed(1) }) }
  rows.sort((a, b) => b.triangles - a.triangles); console.log(tier, 'places', rows.length, 'over 1.1 million', rows.filter((r) => r.triangles > 1.1e6).length); console.table(rows)
  for (const [i, r] of rows.slice(0, 3).entries()) { const a = (r.turn * Math.PI) / 180; fs.writeFileSync(path.join(out, `crowded-${tier}-${i}.jpg`), jpeg(await stand(page, 'day', [r.x, r.y, r.z], [r.x + Math.sin(a) * 10, r.y, r.z - Math.cos(a) * 10]))) }
} finally { fs.writeFileSync(path.join(out, `crowded-${tier}.json`), JSON.stringify(rows, null, 1)); await close() }
