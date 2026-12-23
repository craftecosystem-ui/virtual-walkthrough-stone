/**
 * What the proposal costs, against what the museum costs today:  npx tsx scripts/architecture/cost.mjs
 * Today's figures were counted from geometry.mjs's chunks. The proposal's are ESTIMATES: areas from design.mjs, and today's own cost of
 * each carved part, times how many there will be. No carving was generated for them.
 */
import { SEES } from '../../src/stone/world/plan.ts'
import * as D from './design.mjs'
import { NOW as TODAY } from './now.mjs'
import { area } from '../../.claude/skills/walkthrough-architecture/scripts/plan-lib.mjs'
const NOW = { cleft: [20861, 28990, 8239], court: [421110, 475846, 45340], sanctum: [9468, 10158, 448], hall: [217861, 245548, 17458], nave: [37742, 47860, 4846], marble: [38194, 59534, 6836], workshop: [21706, 35210, 3725], bazaar: [37871, 58664, 3571], stepwell: [121918, 151298, 22801], frieze: [129240, 233596, 4458], colossus: [108544, 180960, 5893], star: [82850, 91908, 2646] }
const NOWV = Object.fromEntries(TODAY.voids.map((v) => [v.id, v]))
const round = (n, k = 100) => Math.round(n / k) * k, long = (q) => q.reduce((s, a, i) => { const b = q[(i + 1) % q.length]; return s + Math.hypot(b[0] - a[0], b[1] - a[1]) }, 0), V = Object.fromEntries(D.VOIDS.map((v) => [v.id, v]))
/** Triangles of one of each, as carved today, and new ones by the same standard. */
const ONE = { plain: 5, pillar: 944, column: 560, cusp: 976, balcony: 2754, chhatri: 2684, merlon: 60, corbel: 42, niche: 48, jali: 1500, tree: 1500, ceiling: 600, lamp: 280 }
const plain = (id, h, roof) => { const v = V[id], a = area(v.poly) - (v.hole ? area(v.hole) : 0), l = long(v.poly) + (v.hole ? long(v.hole) : 0); return { m2: a * (roof ? 2 : 1) + l * h, low: a, wall: l } }
/** Carved parts, steps, tower and arches have surface too. Today's measured surface over today's bare floor, walls and ceiling says how much. */
const bare = (id, h, roof, more = 0) => { const v = NOWV[id]; return area(v.poly) * (roof ? 2 : 1) + long(v.poly) * h + more }, EXTRA = { court: 45340 / bare('court', 36), hall: 17458 / bare('hall', 11, true), stepwell: 22801 / bare('stepwell', 17), marble: 6836 / (bare('marble', 10, true) + bare('dome', 12, true)) }
const LIKE = { ring: 'marble', upper: 'marble', dawn: 'marble', moon: 'marble', quarry: 'marble', lotus: 'marble' }
const NEXT = {}, add = (id, geo, parts, extra = 0) => { NEXT[id] = { ...geo, tris: geo.m2 * ONE.plain + Object.entries(parts).reduce((s, [k, n]) => s + n * ONE[k], 0) + extra } }
const kept = (id, k = 1) => { NEXT[id] = { m2: NOW[id][2] * k, low: V[id] ? area(V[id].poly) * k : 50, wall: V[id] ? long(V[id].poly) * k : 30, tris: NOW[id][1] * k } }
kept('cleft'); kept('sanctum')
add('court', plain('court', 36), { cusp: 14, balcony: 14, chhatri: 8, niche: 384, merlon: 256, corbel: 700 }, 150000 + 6000) // the tower as it is, with its balcony, and the bridges
add('ring', plain('ring', 6.4, true), { cusp: 22, column: 64, ceiling: 32 }); add('upper', plain('ring', 5.6, true), { cusp: 14, column: 32, ceiling: 32 })
add('hall', plain('hall', 11, true), { pillar: 64, cusp: 8, jali: 8, ceiling: 32 }, 30000) // the dome and its pendant
add('dawn', plain('dawn', 16), { tree: 5, column: 12, cusp: 4 }); add('moon', plain('moon', 16), { tree: 5, column: 12, cusp: 5 })
kept('nave', 1.05); { const a = plain('marble', 10, true), b = plain('dome', 12, true); NEXT.marble = { m2: a.m2 + b.m2, low: a.low + b.low, wall: a.wall + b.wall } } NEXT.marble = { ...NEXT.marble, tris: NOW.marble[1] * 1.2 }; kept('workshop', 1.03); kept('bazaar', 1.02)
add('quarry', plain('quarry', 14), { cusp: 2 }, 3000); add('lotus', plain('lotus', 14), { cusp: 2, tree: 3 }, 2500)
add('stepwell', plain('stepwell', 17), { column: 48, cusp: 24, chhatri: 8, ceiling: 24 }, 160 * 60 + 10400 + 20000) // crossing stairs, the bed of the fall, the walls of the tiers
kept('frieze', 1.03); kept('colossus', 1.03); kept('star')
for (const k in NEXT) { const x = EXTRA[k] ?? EXTRA[LIKE[k]]; if (x) { NEXT[k].bare = NEXT[k].m2; NEXT[k].m2 *= x } }
console.log('surface today over bare surface:', Object.entries(EXTRA).map(([k, x]) => `${k} ${x.toFixed(2)}`).join(', '))
const total = (o, f) => Object.values(o).reduce((s, q) => s + f(q), 0), nowT = total(NOW, (q) => q[1]), nextT = total(NEXT, (q) => q.tris)
/** What each place would draw. Doors turn, screens and the Dark Room stand between, so fewer rooms are ever in sight together. */
const SEE = { cleft: ['cleft', 'ring', 'upper', 'court'], court: ['court', 'ring', 'upper', 'sanctum', 'cleft', 'hall', 'marble', 'nave'], sanctum: ['sanctum', 'court', 'ring', 'cleft'], ring: ['ring', 'court', 'nave', 'hall', 'marble'], upper: ['upper', 'court', 'cleft', 'nave', 'sanctum'], hall: ['hall', 'ring', 'court', 'dawn', 'moon', 'stepwell'], nave: ['nave', 'upper', 'ring', 'court', 'quarry'], marble: ['marble', 'ring', 'court', 'moon', 'lotus'], workshop: ['workshop', 'ring', 'court', 'quarry'], bazaar: ['bazaar', 'ring', 'court', 'marble', 'lotus'], stepwell: ['stepwell', 'hall', 'frieze', 'star'], frieze: ['frieze', 'stepwell', 'colossus'], colossus: ['colossus', 'dawn', 'frieze'], star: ['star', 'stepwell', 'moon'], rim: ['court', 'upper', 'cleft', 'stepwell', 'dawn', 'moon', 'quarry', 'lotus', 'colossus'] }
const fmt = (n) => Math.round(n).toLocaleString('en-GB')
console.log('| Chunk | Triangles today | Proposed, bones | Surface, m² |\n|---|---:|---:|---:|'); for (const k in NEXT) console.log(`| ${k} | ${NOW[k] ? fmt(NOW[k][1]) : 'new'} | ${fmt(round(NEXT[k].tris))} | ${fmt(round(NEXT[k].m2))} |`); console.log(`| **all** | **${fmt(nowT)}** | **${fmt(round(nextT))}** | **${fmt(round(total(NEXT, (q) => q.m2)))}** |`)
console.log('\n| Standing in | Drawn today | Bones | Room left for carving under today\'s own figure |\n|---|---:|---:|---:|'); let worst = [0, 0]
for (const k in SEE) { const n = SEES[k] ? SEES[k].reduce((s, z) => s + (NOW[z]?.[1] ?? 0), 0) : 0, m = SEE[k].reduce((s, z) => s + NEXT[z].tris, 0); worst = [Math.max(worst[0], n), Math.max(worst[1], m)]; console.log(`| ${k} | ${n ? fmt(n) : 'new'} | ${fmt(round(m))} | ${n ? fmt(round(n - m)) : fmt(round(1379000 - m))} |`) } console.log('worst', worst.map((q) => fmt(round(q))))
const v = 0.748, b = 9.95; console.log(`\nvertices ${fmt(round(nextT * v, 1000))}, file ${(nextT * v * b / 1e6).toFixed(1)} MB (today 13.18 MB)`)
// light: 5 cm where a hand could touch, 10 cm to the head of a door, 25 cm above
let near = 0, mid = 0, far = 0; const per = {}; for (const [k, q0] of Object.entries(NEXT)) { const B = q0.bare ?? q0.m2, up = q0.m2 / B, q = { m2: B, low: q0.low, wall: q0.wall }; let a = q.low + q.wall * 2.5, m = Math.max(0, Math.min(q.m2 - a, q.wall * 2 + (['ring', 'upper', 'hall', 'marble', 'workshop', 'bazaar', 'frieze', 'star'].includes(k) ? q.low : 0))), f = Math.max(0, q.m2 - a - m); a *= up; m *= up; f *= up; near += a; mid += m; far += f; per[k] = (a * 400 + m * 100 + f * 16) * 1.25 }
const tx = Object.values(per).reduce((s, q) => s + q, 0), mip = 4 / 3, two = 2; console.log(`light: ${fmt(near)} m² at 5 cm, ${fmt(mid)} at 10, ${fmt(far)} at 25: ${(tx / 1e6).toFixed(1)} M texels with a quarter lost to packing = ${(tx / 2048 ** 2).toFixed(1)} sheets of 2048²`)
console.log(`graphics memory, two block-compressed textures (1 byte a texel each) with mip levels: ${(tx * two * mip / 1e6).toFixed(0)} MB for all, biggest view ${Math.max(...Object.values(SEE).map((l) => l.reduce((s, z) => s + per[z], 0))) * two * mip / 1e6 | 0} MB; files before their own packing ${(tx * two * mip / 1e6).toFixed(0)} MB`)
console.log('by chunk, M texels:', Object.entries(per).map(([k, q]) => `${k} ${(q / 1e6).toFixed(1)}`).join(', '))
const used = tx / 1.25, one = (3.5 * 8 / 4) * (used / 1324408) * 2; console.log(`bake: ${(used / 1324408).toFixed(1)} times as many points, 128 rays for 64, 4 threads for 8 = ${Math.round(one)} min on one runner, ${Math.round(one / 10)}-${Math.round(one / 6)} min on ten or six`)
