import assert from 'node:assert/strict'
import test from 'node:test'
// @ts-expect-error plain JavaScript
import { aim, frame, G, mouths, through, worth } from '../../scripts/world/rays.mjs'
import { ZONES } from '../../src/stone/world/plan'

type M = { c: number[]; n: number[]; u: number[]; v: number[] }
test('looks aimed at a mouth stand for just as much as the looks all round that go through it', () => {
  let tried = 0
  for (const room of ZONES.map((z) => z.id)) for (const m of mouths(room) as M[]) for (const [away, side, up] of [[9, 1, 0.5], [6, -3, -1], [-14, 4, 2]]) {
    const O = [0, 1, 2].map((i) => m.c[i] + m.n[i] * away + m.u[i] * side + m.v[i] * up); if (!worth(m, O)) continue; tried++
    const to = m.c.map((x: number, i: number) => x - O[i]), l = Math.hypot(...to), N = to.map((x: number, i: number) => x / l + [0.3, 0.2, -0.4][i]), q = Math.hypot(...N); N.forEach((x: number, i: number) => (N[i] = x / q)); const [T, B] = frame(N)
    let plain = 0; const n = 60000; for (let k = 0; k < n; k++) { const u = (k + 0.5) / n, a = 2 * Math.PI * k * G, r = Math.sqrt(u), z = Math.sqrt(1 - u), x = Math.cos(a) * r, y = Math.sin(a) * r, d = [0, 1, 2].map((i) => T[i] * x + B[i] * y + N[i] * z); if (through(m, O, { x: d[0], y: d[1], z: d[2] })) plain++ }
    let own = 0; for (let j = 0; j < 32; j++) { const e = aim(m, O, j, 32, 1.3), z = e.d[0] * N[0] + e.d[1] * N[1] + e.d[2] * N[2]; assert.ok(through(m, O, { x: e.d[0], y: e.d[1], z: e.d[2] })); if (z > 0) own += e.m * z }
    assert.ok(Math.abs(own / (plain / n) - 1) < 0.02 + 1.5 / Math.sqrt(plain), `${room}: ${own} for ${plain / n}`)
  }
  assert.ok(tried > 30, `${tried} mouths`)
})
