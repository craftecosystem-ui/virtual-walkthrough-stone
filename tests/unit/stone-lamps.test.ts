import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { DUSK, noFlame } from '../../src/stone/engine/alight'
import { BOWL_LIGHT, bowlLight, LAMP, lampColour } from '../../src/stone/engine/lamps'
import { turning } from '../../src/stone/world/layout'
import * as P from '../../src/stone/world/plan'
import { LAST, ROW, WAY, wayIn } from '../../src/stone/world/wayin'
import { PLACE, places } from '../../src/stone/engine/parts'
const { SEES, ZONES } = P

test('every room of the plan has its own strength for the lamps on its works, and none is left over', () => {
  const zones = [...new Set([...Object.keys(SEES), ...ZONES.map((z) => z.id)])].sort()
  assert.deepEqual(Object.keys(LAMP).sort(), zones)
  for (const [z, k] of Object.entries(LAMP)) assert.ok(k > 0 && k < 2, z)
})
test('grey stone under a work’s lamp looks grey, whatever white balance the room has', () => {
  for (const w of [[1, 1, 1], [0.87, 1, 1.3], [1.06, 1, 0.92]]) { const seen = lampColour(w).map((c, i) => c * w[i]); assert.ok(Math.max(...seen) - Math.min(...seen) < 1e-9) }
  const c = lampColour([0.87, 1, 1.3]); assert.ok(Math.abs(0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2] - 1) < 1e-9)
})

test('all turning stairs, the hidden one in the tower too, have a lamp every half turn, in a niche that fits, and daylight where only a wall parts them from the court', () => {
  const bad: string[] = [], off = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180)
  for (const s of P.STAIRS) {
    const t = turning(s), q = P.course(s), niches = P.NICHES.filter((n) => n.stair === s.id), slits = P.SLITS.filter((n) => n.stair === s.id), bowls = P.LAMPS.filter((l) => l.reach && Math.hypot(l.p[0] - s.c[0], l.p[2] - s.c[1]) < s.r)
    assert.equal(bowls.length, niches.length); assert.ok(niches.length >= 5, s.id); if (s.a === 'ring') assert.ok(slits.length >= 2, s.id)
    for (const n of [...niches, ...slits]) {
      const say = `${s.id} at ${n.az}, ${n.y0.toFixed(2)}`, turns: number[] = []; for (let u = (((n.az - s.foot) * t.dir) % 360 + 360) % 360; u < t.sweep + 30; u += 360) turns.push(u)
      if (n.az % P.COURSE || [n.y0, n.y1].some((y) => Math.abs((y - s.y0) / q - Math.round((y - s.y0) / q)) > 1e-6)) bad.push(`${say} is off the courses`)
      // over one step's floor and under what is overhead there, over both its columns
      if (!turns.some((u) => n.y0 > t.y(u + P.COURSE) + 0.6 && n.y1 < t.y(u - P.COURSE) + 2.35)) bad.push(`${say} is cut by the steps or the ceiling`)
      for (const [az, y] of [[s.foot, s.y0], [s.head, s.y1]]) if (off(n.az, az) < 35 && n.y1 > y - 0.1 && n.y0 < y + 2.45) bad.push(`${say} is in a door`)
      for (const o of [...niches, ...slits]) if (o !== n && off(o.az, n.az) < 3 * P.COURSE && o.y1 > n.y0 - 0.2 && o.y0 < n.y1 + 0.2) bad.push(`${say} runs into another`)
    }
    // nobody stands farther from the next flame than a turn's half and a little
    for (let u = 60; u < t.sweep - (s.b === 'rim' ? 480 : 60); u += 15) { const y = t.y(u); if (!bowls.some((l) => Math.abs(l.p[1] - 1.3 - y) < (0.62 * 180 * (s.y1 - s.y0)) / (t.sweep - 60) + 0.35)) bad.push(`${s.id} is dark at ${y.toFixed(1)}`) }
  }
  assert.deepEqual(bad, [])
})

test('the lamps along the way in stand clear of the path, and a point finds its two nearest by one root', () => {
  const l = wayIn(), root = (z: number) => (WAY.first - Math.sqrt(WAY.first ** 2 - 4 * WAY.less * (WAY.from - z))) / (2 * WAY.less)
  assert.equal(l.length, ROW)
  const c = DUSK.cleft!; assert.ok(c.day! > 0, 'before the door the day does not come down either'); assert.deepEqual(l.slice(-c.stands.length).map(([x, , z]) => [x, z]), c.stands, 'only the standing lamps, the last of the row, burn by day')
  l.slice(0, WAY.bowls).forEach(([x, , z, k], i) => {
    assert.ok(Math.abs(root(z) - i) < 1e-6, `the ${i + 1}. bowl is not where the program looks for it`)
    const off = Math.abs(x - P.cleftX(z)); assert.ok(off > 0.9 && off < P.cleftHalf(z) - 0.25, `the ${i + 1}. bowl stands in the way or in the rock: ${off.toFixed(2)} of ${P.cleftHalf(z).toFixed(2)}`)
    if (i > 2) assert.ok(k > l[i - 1]![3], 'they grow stronger towards the door')
  })
  assert.ok(Math.abs(root(WAY.end) - LAST) < 1e-6 && l.slice(WAY.bowls).every(([, , z, k]) => z === WAY.end && k > l[WAY.bowls - 1]![3]))
})

test('a room without a lamp of its own has no flame anywhere', () => {
  assert.deepEqual(noFlame().toArray(), [0, 0, 0, 0])
  const made = readFileSync('src/stone/engine/engine.ts', 'utf8').split(/\r?\n/).find((l) => l.includes('u.uGlow = {'))!
  assert.ok(/u\.uRow = /.test(made) && !/new THREE\.Vector4\(\)/.test(made), 'a strength of 1 is what three gives where none is told')
})
test('the low bowl of the Sanctum is brass within as well as without, and not cream', () => {
  // the camera's film curve (post.ts), and brass as shaders.ts paints it under a lamp of the flames' colour, at the Sanctum's exposure
  const film = (c: number[]) => { const m = [[0.84248, 0.04233, 0.04238], [0.07843, 0.87847, 0.07843], [0.07922, 0.07917, 0.87914]], n = [[1.19688, -0.0529, -0.05297], [-0.09802, 1.1519, -0.09804], [-0.09903, -0.09896, 1.15107]], by = (q: number[][], v: number[]) => [0, 1, 2].map((i) => q[0][i] * v[0] + q[1][i] * v[1] + q[2][i] * v[2])
    return by(n, by(m, c).map((x) => { const v = Math.min(1, Math.max(0, (Math.log2(x) + 12.47393) / 16.5)); return Math.max(0, 15.5 * v ** 6 - 40.14 * v ** 5 + 31.96 * v ** 4 - 6.868 * v ** 3 + 0.4298 * v * v + 0.1191 * v - 0.00232) ** 1.08 })) }
  const brass = (l: number, expo: number) => film([1.158, 0.928, 0.739].map((e, i) => expo * (l * e * [0.62, 0.4, 0.17][i] * 0.26 + 0.02 * [0.8, 0.5, 0.19][i]))), yellow = (c: number[]) => 1 - c[2] / c[0]
  for (const expo of [11.5, 12, 15]) { const tall = brass(0.06, expo); assert.ok(yellow(brass(1.2, expo)) < 0.3, 'as it was: cream'); for (const l of [0.95, 1.2, 1.44]) { const c = brass(bowlLight(l), expo); assert.ok(yellow(c) > 0.33 && yellow(tall) - yellow(c) < 0.15, `${l}, ${expo}: ${yellow(c)} beside ${yellow(tall)}`); assert.ok(c[0] > tall[0], 'the flame still shows in it') } }
  let was = -1; for (let l = 0; l < 1.6; l += 0.01) { const b = bowlLight(l); assert.ok(b >= was && b <= Math.min(l + 1e-9, BOWL_LIGHT.most)); was = b }
})
test('only the stone round the low bowl knows of it', () => {
  const [x, y, z] = P.LOW_LAMP, box = (x0: number, z0: number) => places([[x0 - 1, 0, z0 - 1], [x0 + 1, y, z0 + 1]]) & PLACE.lamp
  assert.ok(box(x, z)); assert.ok(!box(-x + 1, z)); assert.ok(P.LAMPS.some((l) => l.p === P.LOW_LAMP))
})
