/** The crossing stairs of the Descent: flat against their walls, all alike, none in another's way, the same on either side, and every terrace reached. */
import assert from 'node:assert/strict'
import test from 'node:test'
import { outline, starPoints, type Pt } from '../../src/stone/world/outline'
import { C2, CROSSINGS, DEEP, LANE, tierR, WELL, WELL_STAIR, type Crossing } from '../../src/stone/world/north'
import { FLIGHTS } from '../../src/stone/world/plan'

const KERB = 0.12, RISERS = 13, far = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]), name = (c: Crossing) => `terrace ${c.tier + 1}, face ${c.face}`
const wall = (c: Crossing) => { const v = starPoints(C2, tierR(c.tier), WELL.turns), a = v[c.face]!, b = v[(c.face + 1) % 16]!, l = far(a, b); return { a, l, u: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] as Pt } }
/** Along the wall and out from it. */
const on = (c: Crossing, p: Pt): Pt => { const { a, u } = wall(c), x = p[0] - a[0], z = p[1] - a[1]; return [x * u[0] + z * u[1], x * c.out[0] + z * c.out[1]] }
const way = (c: Crossing) => { const l = far(c.p, c.q); return { l, D: [(c.q[0] - c.p[0]) / l, (c.q[1] - c.p[1]) / l] as Pt } }
/** What a flight covers with the kerb on its open side, from `from` to `to` metres after the edge of its landing. */
function body(c: Crossing, from = 0, to?: number): Pt[] {
  const { l, D } = way(c), t = l / RISERS, a = t / 2 + from, b = t / 2 + (to ?? l - t), h = c.w / 2, at = (s: number, o: number): Pt => [c.p[0] + D[0] * s + c.out[0] * o, c.p[1] + D[1] * s + c.out[1] * o]
  return [at(a, -h), at(b, -h), at(b, h + KERB), at(a, h + KERB)]
}
const turn = (p: readonly Pt[]) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]!; return s + a[0] * b[1] - b[0] * a[1] }, 0) / 2
/** The square metres two outlines without hollows have in common. */
function common(p: readonly Pt[], q: readonly Pt[]) {
  const c = turn(q) < 0 ? [...q].reverse() : q; let o = turn(p) < 0 ? [...p].reverse() : [...p]
  c.forEach((a, i) => { const b = c[(i + 1) % c.length]!, side = (r: Pt) => (b[0] - a[0]) * (r[1] - a[1]) - (b[1] - a[1]) * (r[0] - a[0]), n: Pt[] = []; o.forEach((r, k) => { const s = o[(k + 1) % o.length]!, m = side(r), j = side(s); if (m >= 0) n.push(r); if (m >= 0 !== j >= 0) n.push([r[0] + ((s[0] - r[0]) * m) / (m - j), r[1] + ((s[1] - r[1]) * m) / (m - j)]) }); o = n })
  return o.length > 2 ? Math.abs(turn(o)) : 0
}
const none = (l: string[]) => assert.deepEqual(l, [])

test('every flight runs along its wall, within half a degree, and lies against it', () => {
  none(CROSSINGS.flatMap((c) => { const { D } = way(c), { u } = wall(c), off = (Math.asin(Math.min(1, Math.abs(D[0] * u[1] - D[1] * u[0]))) * 180) / Math.PI, gap = on(c, c.p)[1] - c.w / 2; return off > 0.5 || Math.abs(gap) > 0.01 ? [`${name(c)}: ${off.toFixed(1)} degrees, ${gap.toFixed(2)} m from the wall`] : [] }))
})
test('all flights have one width, one rise and one tread, and a body steps up them', () => {
  const kinds = new Set(CROSSINGS.map((c) => [c.w, c.y0 - c.y1, far(c.p, c.q)].map((v) => v.toFixed(3)).join(' '))); assert.equal(kinds.size, 1, `${kinds.size} kinds: ${[...kinds].join(' | ')}`)
  const c = CROSSINGS[0]!, rise = (c.y0 - c.y1) / RISERS, tread = far(c.p, c.q) / RISERS; assert.ok(rise < 0.24 && tread >= 0.25 - 1e-9 && c.w >= 1, `${rise} up, ${tread} deep, ${c.w} wide`)
})
test('no flight, kerb or landing of a terrace lies in another, and none in the main flight or the deep', () => {
  const bad: string[] = [], S = WELL_STAIR, main: Pt[] = [[-WELL.stair, S.z1], [WELL.stair, S.z1], [WELL.stair, S.z0], [-WELL.stair, S.z0]]
  for (const [i, a] of CROSSINGS.entries()) {
    if (common(body(a), a.top) > 1e-4) bad.push(`${name(a)}: in its own landing`); if (common(body(a), main) + common(a.top, main) > 1e-4) bad.push(`${name(a)}: in the main flight`)
    for (const s of [DEEP, LANE]) if (a.tier === WELL.tiers - 1 && [...body(a), ...a.top].some((p) => outline(s).depth(...p) > 0.01)) bad.push(`${name(a)}: over the deep`)
    for (const b of CROSSINGS.slice(i + 1)) if (a.tier === b.tier) { const m = common(body(a), body(b)) + common(body(a), b.top) + common(body(b), a.top) + common(a.top, b.top); if (m > 1e-4) bad.push(`${name(a)} and ${b.face}: ${m.toFixed(2)} m2`) }
  }
  none(bad)
})
test('west is the mirror of east, the two of a face that of each other, and those of a point too', () => {
  const key = (p: Pt, q: Pt, t: number) => [t, ...p, ...q].map((v) => (Math.round(v * 100) / 100 + 0).toFixed(2)).join(), all = new Set(CROSSINGS.map((c) => key(c.p, c.q, c.tier)))
  none(CROSSINGS.filter((c) => !all.has(key([-c.p[0], c.p[1]], [-c.q[0], c.q[1]], c.tier))).map(name))
  const bad: string[] = [], pairs = new Map<string, Crossing[]>(); for (const c of CROSSINGS) pairs.set(name(c), [...(pairs.get(name(c)) ?? []), c]); let n = 0
  for (const [k, l] of pairs) if (l.length > 1) { n++; const { l: long } = wall(l[0]!), [a, b] = l as [Crossing, Crossing]; if (l.length > 2 || Math.abs(on(a, a.p)[0] + on(b, b.p)[0] - long) > 0.01 || Math.abs(on(a, a.q)[0] + on(b, b.q)[0] - long) > 0.01) bad.push(`${k}: not the same on either side of its middle`) }
  assert.ok(n >= 40, `${n} faces with two`); none(bad)
  const north = CROSSINGS.filter((c) => c.tier < 4).flatMap((c) => { const e = c.face % 2 ? 0 : 1, tip = starPoints(C2, tierR(c.tier), WELL.turns)[(c.face + 1 - e) % 16]!, r = far(tip, C2), d: Pt = [(tip[0] - C2[0]) / r, (tip[1] - C2[1]) / r], over = (p: Pt): Pt => { const x = p[0] - C2[0], z = p[1] - C2[1], k = 2 * (x * d[0] + z * d[1]); return [C2[0] + d[0] * k - x, C2[1] + d[1] * k - z] }; return all.has(key(over(c.p), over(c.q), c.tier)) ? [] : [name(c)] }); none(north)
})
test('at the foot of each there is room to step off, and before each landing to step on', () => {
  const bad: string[] = []
  for (const c of CROSSINGS) {
    const { l } = way(c), run = l - l / RISERS, off = body(c, run + 0.02, run + 0.42), deep = c.tier === WELL.tiers - 1 ? DEEP : { k: 'star', c: C2, r: tierR(c.tier + 1), turns: WELL.turns } as const
    if (off.some((p) => outline(deep).holds(...p))) bad.push(`${name(c)}: its foot hangs over the next edge`)
    for (const b of CROSSINGS) if (b !== c && b.tier === c.tier && common(off, body(b)) + common(off, b.top) > 1e-4) bad.push(`${name(c)}: ${b.face} stands at its foot`)
    if (common(off, [[-WELL.stair, WELL_STAIR.z1], [WELL.stair, WELL_STAIR.z1], [WELL.stair, WELL_STAIR.z0], [-WELL.stair, WELL_STAIR.z0]]) > 1e-4) bad.push(`${name(c)}: the main flight stands at its foot`)
  }
  none(bad); assert.equal(FLIGHTS.length, CROSSINGS.length, 'one can be sent down every one')
})
test('every terrace is reached by crossing stairs in all of its quarters', () => {
  for (let t = 0; t < WELL.tiers; t++) for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) assert.ok(CROSSINGS.filter((c) => c.tier === t && c.q[0] * x! > 0 && (c.q[1] - C2[1]) * z! > 0).length >= 3, `terrace ${t + 1}`)
})
