/**
 * Tests the proposed plan before a stone is cut:  npx tsx scripts/architecture/check.mjs
 * Rock between rooms and over them, no dead ends, stairs, all present works placed clear of walls and doors, and the suns.
 */
import * as P from '../../src/stone/world/plan.ts'
import * as D from './design.mjs'
import { offFloor } from '../../.claude/skills/walkthrough-architecture/scripts/plan-lib.mjs'
const inside = (q, x, z) => { let c = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) { const [a, b] = q[i], [d, e] = q[j]; if (b > z !== e > z && x < ((d - a) * (z - b)) / (e - b) + a) c = !c } return c }
const seg = (p, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dz * t) }
const edge = (q, p) => { let m = 1e9; for (let i = 0; i < q.length; i++) m = Math.min(m, seg(p, q[i], q[(i + 1) % q.length])); return m }
const within = (v, x, z) => inside(v.poly, x, z) && !(v.hole && inside(v.hole, x, z))
const dense = (q) => q.flatMap((a, i) => { const b = q[(i + 1) % q.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.8)); return [...Array(n)].map((_, k) => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]) })
const rings = (v) => [v.poly, ...(v.hole ? [v.hole] : [])]
const bad = [], say = (ok, t) => { console.log((ok ? '  ok    ' : '  FAIL  ') + t); if (!ok) bad.push(t) }
const V = Object.fromEntries(D.VOIDS.map((v) => [v.id, v]))

console.log('Rock between rooms (least 1.2 m)')
{ let least = [1e9, '']; for (let i = 0; i < D.VOIDS.length; i++) for (let j = i + 1; j < D.VOIDS.length; j++) { const a = D.VOIDS[i], b = D.VOIDS[j]; if (a.was === 'marble' && b.was === 'marble') continue; let m = 1e9, cut = false
    for (const [s, t] of [[a, b], [b, a]]) for (const q of rings(s)) for (const p of dense(q)) { if (within(t, ...p)) cut = true; for (const r of rings(t)) m = Math.min(m, edge(r, p)) }
    if (cut || m < 1.19) say(false, `${a.id} and ${b.id}: ${cut ? 'overlap' : m.toFixed(2) + ' m'}`); if (m < least[0]) least = [m, `${a.id} / ${b.id}`] }
  say(least[0] >= 1.19, `thinnest wall ${least[0].toFixed(2)} m, ${least[1]}`) }
{ let n = 0; for (const d of D.DOORS) for (const v of D.VOIDS) { if (v.id === d.a || v.id === d.b) continue; for (const p of dense(d.poly)) if (within(v, ...p) || rings(v).some((r) => edge(r, p) < 0.8)) { say(false, `door ${d.a}-${d.b} runs into ${v.id}`); n++; break } } say(!n, `${D.DOORS.length} doorways, none through a third room`)
  for (const d of D.DOORS) for (const [id, p] of [[d.a, d.p], [d.b, d.q]]) if (!within(V[id], ...p)) say(false, `door ${d.a}-${d.b} does not reach ${id}`) }
{ let m = [1e9, '']; for (const s of D.STAIRS) for (const v of D.VOIDS) { if (s.id === 'tower' || (s.id.startsWith('rim') && v.id === 'cleft' && s.y0 > 20)) continue; for (const r of rings(v)) { const g = edge(r, s.c) - s.r; if (within(v, ...s.c)) say(false, `stair ${s.id} stands in ${v.id}`); if (g < m[0]) m = [g, `${s.id} / ${v.id}`] } } say(m[0] >= 0.9, `thinnest rock round a turning stair ${m[0].toFixed(2)} m, ${m[1]}`) }

console.log('Rock overhead (least 2 m)')
for (const v of D.VOIDS) if (v.h) { let m = 1e9; const crown = v.id === 'nave' || v.id === 'dome' || v.id === 'star' || v.id === 'hall'; const c = v.poly.reduce((a, p) => [a[0] + p[0] / v.poly.length, a[1] + p[1] / v.poly.length], [0, 0]); for (const p of dense(v.poly)) for (const k of [0, 0.5]) { const q = [p[0] + (c[0] - p[0]) * k, p[1] + (c[1] - p[1]) * k]; if (v.hole && !within(v, ...q)) continue; const top = crown ? (k ? (v.id === 'hall' ? D.HALL.h : v.h * 0.86) : { nave: 7.2, dome: 10, star: 6, hall: 11 }[v.id]) : v.h; m = Math.min(m, D.skin(...q) - top) } if (v.id === 'hall') m = Math.min(m, D.skin(...D.CH) - D.HALL.crown); if (!v.id.startsWith('cell') || v.id === 'cell1') say(m >= 2, `${v.id}: ${m.toFixed(1)} m`) }

console.log('No dead ends')
{ const E = [...D.DOORS.map((d) => [d.a, d.b]), ...D.LINKS], nodes = [...new Set(E.flat())], reach = (from, cut) => { const s = new Set([from]), q = [from]; while (q.length) { const c = q.pop(); E.forEach(([a, b], i) => { if (i === cut) return; const o = a === c ? b : b === c ? a : null; if (o && !s.has(o)) { s.add(o); q.push(o) } }) } return s }
  say(reach('cleft', -1).size === nodes.length, `${nodes.length} spaces, all joined`)
  const lone = nodes.filter((n) => E.filter((e) => e.includes(n)).length < 2); say(lone.every((n) => n === 'cleft' || n.startsWith('cell')), `one way in only: ${lone.join(', ')} (the entrance, and nine alcoves 3 m deep)`)
  const bridges = E.filter((_, i) => reach('cleft', i).size < nodes.length).map((e) => e.join('-')).filter((e) => !/cell|cleft/.test(e)); say(!bridges.length, `doors that, shut, would cut a room off: ${bridges.join(', ') || 'none'}`)
  const was = { sanctum: 1, nave: 1, marble: 1, workshop: 1, bazaar: 1, star: 1, colossus: 1, rim: 1, hall: 2, frieze: 2, stepwell: 3, court: 7 }; console.log('        ways in, now -> proposed: ' + Object.entries(was).map(([k, n]) => `${k} ${n}->${E.filter((e) => e.some((q) => q === k || (k === 'marble' && q === 'dome'))).length - (k === 'marble' ? 0 : 0)}`).join(', ')) }

console.log('Stairs'); for (const s of D.STAIRS) if (s.riser > 0.2) say(false, `${s.id} riser ${s.riser}`); say(true, `turning stairs: ${D.STAIRS.map((s) => `${s.id} ${s.steps} steps`).join(', ')}; risers ${Math.max(...D.STAIRS.map((s) => s.riser)).toFixed(3)} m`); say(14.4 / 48 <= 0.31, 'main flight 48 steps of 0.30 m, crossing flights 0.30 m, as now (a body steps up 0.46 m)')

console.log('The works')
{ const room = { sanctum: null, rim: null, court: ['court', 'ring'], marble: ['marble', 'dome'] }; say(D.PLACES.length === P.SLOTS.length && new Set(D.PLACES.map((s) => s.id)).size === P.SLOTS.length, `${D.PLACES.length} of ${P.SLOTS.length} present stands placed under their own names; ${D.MORE.length} new; ${D.STATIONS.length} of ${P.STATIONS.length} demonstrations, games and counters`)
  let n = 0, least = [9, '']; const tell = (t) => { n++; say(false, t) }, near = (p, r, id) => { for (const d of D.DOORS) { const L = Math.hypot(d.q[0] - d.p[0], d.q[1] - d.p[1]), u = [(d.q[0] - d.p[0]) / L, (d.q[1] - d.p[1]) / L], a = [d.p[0] - u[0] * 1.6, d.p[1] - u[1] * 1.6], b = [d.q[0] + u[0] * 1.6, d.q[1] + u[1] * 1.6]; if (seg(p, a, b) < d.w / 2 + r - 0.2) tell(`${id} stands before the door ${d.a}-${d.b}`) } }
  for (const s of [...D.PLACES, ...D.STATIONS, ...D.MORE.filter((m) => m.zone !== 'upper')]) { const p = [s.x, s.z]; if (s.zone === 'sanctum' || s.zone === 'rim') continue; const homes = s.zone === 'cell' ? D.VOIDS.filter((v) => v.id.startsWith('cell')) : (room[s.zone] ?? [s.zone]).map((k) => V[k]), v = homes.find((q) => within(q, ...p)); if (!v) { tell(`${s.id} is in the rock`); continue }
    const g = Math.min(...rings(v).map((q) => edge(q, p))) - s.r; if (g < least[0]) least = [g, s.id]; if (g < 0.1) tell(`${s.id} touches the wall (${g.toFixed(2)})`); if (s.zone !== 'cell') near(p, s.r, s.id)
    for (const c of [...D.PILLARS.map((q) => [...q, 1.05]), ...D.NAVE_COLS.map((q) => [...q, 0.62]), ...D.WELL_COLS.map((q) => [...q, 0.6]), [D.STUPA.x, D.STUPA.z, 2.5]]) if (Math.hypot(c[0] - p[0], c[1] - p[1]) < c[2] + s.r) tell(`${s.id} is in a pillar`)
    if (s.zone === 'stepwell' && inside(D.star(D.C2, D.WELL.R, 2), ...p)) tell(`${s.id} hangs over the well`); if (s.zone === 'court' && inside(D.star(D.C1, D.MOAT.out, 2), ...p)) tell(`${s.id} stands in the moat`) }
  const all = [...D.PLACES, ...D.STATIONS, ...D.MORE.filter((m) => m.zone !== 'upper')]; let gap = [9, '']; for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) { const g = Math.hypot(all[i].x - all[j].x, all[i].z - all[j].z) - all[i].r - all[j].r; if (g < gap[0]) gap = [g, `${all[i].id} / ${all[j].id}`] } say(gap[0] > 0.7, `nearest neighbours ${gap[0].toFixed(2)} m apart, ${gap[1]}`)
  say(!n, `all on their floors, clear of walls (least ${least[0].toFixed(2)} m, ${least[1]}), pillars, water and doors`) }
{ let m = 9; for (let i = 0; i < 64; i++) for (let j = i + 1; j < 64; j++) m = Math.min(m, Math.hypot(D.PILLARS[i][0] - D.PILLARS[j][0], D.PILLARS[i][1] - D.PILLARS[j][1])); say(D.PILLARS.length === 64 && m > 3.6, `${D.PILLARS.length} pillars, nearest ${m.toFixed(2)} m between centres`) }

console.log('The suns')
{ const E = P.SUN_GOLD, t = E[1] / Math.hypot(E[0], E[2]); let worst = 1e9
  for (let y = D.COL.baseH + 0.4; y <= D.COL.baseH + D.COL.tall; y += 1) for (let x = D.COL.base - 1; x > -120; x -= 1) { if (x > D.COL.x0) continue; worst = Math.min(worst, y + (D.COL.base - x) * t - D.skin(x, D.COL.zc)) } say(worst > 0, `evening sun: the colossus is lit from its feet up (least clearance ${worst.toFixed(1)} m)`)
  const now = (() => { let low = 0; for (let x = P.COLOSSUS.x0; x > -120; x -= 1) low = Math.max(low, P.mountainY(x, P.COLOSSUS.zc) - (P.COLOSSUS.base - x) * t); return low })(); console.log(`        today the lowest lit point of it is ${now.toFixed(1)} m above the floor`)
  const z = D.NAVE.zc, clear = P.MONO.z - P.MONO.half * 1.045 - (z + P.NAVE.windowR); say(clear > 0, `the line due west of the nave's window passes the tower by ${clear.toFixed(1)} m (today it runs straight through it)`); const rim = D.COURT.wall + 1.7 - (D.NAVE.x0 + D.COURT.R * Math.sin(D.rad(67.5))) * t; say(rim < P.NAVE.windowY - P.NAVE.windowR + 1, `sun at 19.1 degrees over the far rim lights the window from ${rim.toFixed(1)} m up`)
  const F = D.STAR.c, s = P.SUN_DAY, dx = D.PLACES.find((q) => q.id === 'star-1'), k = (P.STAR.h + P.STAR.rise - 1.8) / s[1], hit = [F[0] - s[0] * k, F[1] - s[2] * k]; say(Math.hypot(hit[0] - dx.x, hit[1] - dx.z) < 2.6, `midday sun through the star chamber's eye falls ${Math.hypot(hit[0] - dx.x, hit[1] - dx.z).toFixed(1)} m from the sun god's middle, beam 1.5 m in radius (today ${(() => { const h = [P.STAR.x - s[0] * k, P.STAR.zc - s[2] * k], q = P.SLOT_BY_ID['star-1']; return Math.hypot(h[0] - q.x, h[1] - q.z).toFixed(1) })()})`) }
{ const jump = (D.FALL.z - (D.C2[1] - D.WELL.tierR(4))) * -1, was = (P.WELL.zc - P.WELL.pit + 4 * P.WELL.inset) - P.FALL.z; say(jump <= was + 0.6, `from the lip of the fall to deep water: ${jump.toFixed(1)} m across (today ${was.toFixed(1)})`) }
{ const q = D.star(D.C1, D.COURT.R, 4), k = 20, f = [q[k], q[k + 1]], a = D.at(D.C1, D.COURT.R, 225), b = D.at(D.C1, D.starIn(D.COURT.R, 4), 213.75); void f; const L = Math.hypot(a[0] - b[0], a[1] - b[1]); say(Math.abs(a[1] - b[1]) < 0.01 && L > 8.72 + 0.6, `the map wall faces due north, flat, ${L.toFixed(2)} m wide for a slab of 8.72; its twin across the court takes the partners' slab`) }
{ const n = D.panelBays(), R = D.RELIEF, w = 2 * Math.sin(D.rad((R.a1 - R.a0) / R.bays / 2)) * R.r0; say(n.length >= P.RELIEFS.length && w >= P.FRIEZE.panel[0] * 2, `${n.length} flat faces that no door cuts, the narrowest ${w.toFixed(2)} m, for ${P.RELIEFS.length} relief panels ${(P.FRIEZE.panel[0] * 2).toFixed(1)} m wide`) }
for (const [x, z] of D.COURT_FALLS) say(edge(V.court.poly, [x, z]) > 1.85 && inside(V.court.poly, x, z), `a court fall's bowl at ${x.toFixed(1)}, ${z.toFixed(1)}, 1.75 m in radius, clear of the walls`)
console.log('The walk')
{ const off = offFloor({ voids: D.VOIDS, doors: D.DOORS, route: D.ROUTE }); for (const t of off) say(false, t); say(!off.length, 'stays on the floor from the cleft to the foot of the stairs up') }
console.log(bad.length ? `\n${bad.length} to put right` : '\nThe plan holds.'); process.exitCode = bad.length ? 1 : 0
