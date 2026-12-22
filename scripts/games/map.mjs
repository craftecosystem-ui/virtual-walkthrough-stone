/**
 * The world for "Where in the World": Natural Earth coastlines, lakes and great rivers (public domain, 1:50m), simplified.
 *   node scripts/games/map.mjs <dir with ne_50m_land.json, ne_50m_lakes.json, ne_50m_rivers_lake_centerlines.json>
 * public/games/world.json: { q, land, lakes, rivers }, each line a list of whole numbers, x0, y0, then steps, in 1/q degrees.
 */
import fs from 'node:fs'
import path from 'node:path'
import { OUT } from './page.mjs'
const dir = process.argv[2], Q = 20, read = (n) => JSON.parse(fs.readFileSync(path.join(dir, n + '.json'), 'utf8')).features
const thin = (p, tol) => { // Douglas-Peucker
  const keep = new Uint8Array(p.length); keep[0] = keep[p.length - 1] = 1; const todo = [[0, p.length - 1]]
  while (todo.length) { const [a, b] = todo.pop(); let m = 0, k = -1; const [ax, ay] = p[a], dx = p[b][0] - ax, dy = p[b][1] - ay, L = Math.hypot(dx, dy); for (let i = a + 1; i < b; i++) { const x = p[i][0] - ax, y = p[i][1] - ay, d = L > 1e-9 ? Math.abs(x * dy - y * dx) / L : Math.hypot(x, y); if (d > m) { m = d; k = i } } if (m > tol) { keep[k] = 1; todo.push([a, k], [k, b]) } }
  return p.filter((_, i) => keep[i])
}
const pack = (p) => { const o = []; let x = 0, y = 0; for (const [a, b] of p) { const u = Math.round(a * Q), v = Math.round(b * Q); if (o.length && u === x && v === y) continue; o.push(u - x, v - y); x = u; y = v } return o }
const area = (p) => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1] } return Math.abs(s / 2) }
const rings = (fs) => fs.flatMap((f) => (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates)).flat()
const inside = (p, x, y) => p.some(([a, b]) => Math.abs(a - x) < 1 && Math.abs(b - y) < 1)
const land = rings(read('ne_50m_land')).filter((r) => area(r) > 0.12 || inside(r, -109.35, -27.12)).map((r) => pack(thin(r, 0.07))).filter((r) => r.length >= 6)
const lakes = rings(read('ne_50m_lakes')).filter((r) => area(r) > 0.6).map((r) => pack(thin(r, 0.07))).filter((r) => r.length >= 6)
const rivers = read('ne_50m_rivers_lake_centerlines').filter((f) => f.geometry && f.properties.scalerank <= 4).flatMap((f) => (f.geometry.type === 'LineString' ? [f.geometry.coordinates] : f.geometry.coordinates)).map((r) => pack(thin(r, 0.08))).filter((r) => r.length >= 6)
const f = path.join(OUT, 'world.json'); fs.writeFileSync(f, JSON.stringify({ q: Q, land, lakes, rivers })); console.log(land.length, 'coasts', lakes.length, 'lakes', rivers.length, 'rivers', (fs.statSync(f).size / 1e3).toFixed(0), 'kB')
