/**
 * After a whole bake: the mountain from the air on every side, close above each opening in its roof, the water's mirror with the hall in it, and the carving within reach.
 *   node scripts/look/whole.mjs <out folder> [tier]
 */
import fs from 'node:fs'
import path from 'node:path'
import * as P from '../../src/stone/world/plan.ts'
import { eye, PERCHES } from '../../src/stone/aloft/perch.ts'
import { jpeg, open, stand } from './browser.mjs'
import { VIEWS } from './views-room.mjs'
const [out = 'out', tier = 'high'] = process.argv.slice(2), { page, close } = await open(tier); fs.mkdirSync(out, { recursive: true })
const m = PERCHES.find((p) => p.id === 'mountain'), over = (x, z, y, dx = 28, up = 42, dz = 30) => [[x + dx, y + up, z + dz], [x, y, z]], H = P.HALL
/** From below: standing as far as six metres from the middle of an opening, where there is a floor to stand on. */
const below = (x, z) => { const y0 = P.groundY(x, z, 0); for (let r = 6.4; r >= 0; r -= 0.8) for (let k = 0; k < 16; k++) { const a = 0.9 + (k * Math.PI) / 8, X = x + r * Math.cos(a), Z = z + r * Math.sin(a), y = P.floorsAt(X, Z).find((v) => Math.abs(v - y0) < 3); if (y !== undefined) return ['day', [X, y + P.EYE, Z], [x, y + 12, z]] } return ['day', [x + 5, y0 + P.EYE, z + 4], [x, y0 + 12, z]] }
/** The middle of every hole in the roof, found by asking the plan metre by metre what lies under the sky. */
function openings() {
  const R = P.REACH, open = new Set(), out = []; for (let x = Math.floor(R.x0); x <= R.x1; x++) for (let z = Math.floor(R.z0); z <= R.z1; z++) if (P.underSky(x, z)) open.add(`${x},${z}`)
  while (open.size) { const [k] = open, heap = [k], all = []; open.delete(k); while (heap.length) { const [x, z] = heap.pop().split(',').map(Number); all.push([x, z]); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = `${x + a},${z + b}`; if (open.delete(n)) heap.push(n) } } out.push([0, 1].map((q) => all.reduce((s, p) => s + p[q], 0) / all.length)) }
  return out
}
const SEEN = {
  ...Object.fromEntries([320, 50, 140, 230].map((yaw) => [`air-${yaw}`, ['day', eye(m, { yaw, down: m.down, far: m.far[1] }), m.mid]])), 'air-steep': ['day', eye(m, { yaw: 320, down: 75, far: m.far[1] }), m.mid],
  // over and under every opening in the roof, and in every room from where one arrives: all as the plan has them
  ...Object.fromEntries(openings().flatMap(([x, z], i) => [[`over-${i}`, ['day', ...over(x, z, Math.min(P.mountainY(x, z), 40) - 4, 26, 44, 32)]], [`under-${i}`, below(x, z)]])),
  ...Object.fromEntries(P.ZONES.flatMap((q) => { const [x, z, yaw] = q.arrive, y = (q.floor ?? 0) + P.EYE; return [0, 120].map((t) => { const a = ((yaw + t) * Math.PI) / 180; return [`in-${q.id}-${t}`, ['day', [x, y, z], [x + Math.sin(a) * 10, y + (q.id === 'rim' && !t ? -2.1 : 0.6), z - Math.cos(a) * 10]]] }) })),
  'mirror-moat': ['day', [12.8, 1.7, 13], [2, 0, H.z0]], 'mirror-moat-low': ['night', [12.6, 0.9, -2], [2, 0.6, H.z0]], 'mirror-well': ['day', [0, P.WELL.water + 2.7, P.WELL.zc - 12], [0, -4, H.z1 + 4]],
  petals: ['day', [4.75, 1.65, H.z0 - 14.6], [3.9, 1.62, H.z0 - 12.4]], 'petals-up': ['day', ...VIEWS.up], foot: ['day', ...VIEWS.foot], corner: ['day', ...VIEWS.corner], 'corner-night': ['night', ...VIEWS.corner],
}
await page.setViewport({ width: 1536, height: 864, deviceScaleFactor: 1.25 }); await page.evaluate(() => { S.e.scale = 1; S.e.resize() })
try { for (const [n, [hour, at, to]] of Object.entries(SEEN)) { fs.writeFileSync(path.join(out, `${n}-${tier}.jpg`), jpeg(await stand(page, hour, at, to))); console.log(n, JSON.stringify(await page.evaluate(() => ({ triangles: S.e.stats.triangles, calls: S.e.stats.calls, mirror: S.e.water.some((w) => w.u.uMirrorOn.value > 0), lit: [...S.e.lits.values()].filter((l) => l.ready).length, pillars: (S.e.lits.get('hall')?.group.children ?? []).reduce((a, c) => a + (c.visible ? c.geometry.instanceCount : 0), 0) })))) } } finally { await close() }
