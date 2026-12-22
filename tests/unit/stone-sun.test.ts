import assert from 'node:assert/strict'
import test from 'node:test'
import { placeOf } from '../../src/stone/sky/place'
import { HOURS, hourAt, lightAt, sunHeight } from '../../src/stone/sky/sun'

test('the sun stands where the almanac has it', () => {
  const near = (a: number, b: number, e = 0.6) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`)
  near(sunHeight(new Date('2026-06-21T12:02:00Z'), 51.48, 0), 61.96); near(sunHeight(new Date('2026-12-21T11:58:00Z'), 51.48, 0), 15.14)
  near(sunHeight(new Date('2026-03-20T12:07:00Z'), 0, 0), 90, 1); near(sunHeight(new Date('2026-06-21T18:30:00Z'), 23, 88), 23 + 23.44 - 90, 3); near(sunHeight(new Date('2026-12-21T00:00:00Z'), 90, 0), -23.44)
})
test('the finished lights are met exactly, and nothing jumps between them', () => {
  assert.deepEqual(lightAt(60).w, HOURS.day.w); lightAt(60).sun.forEach((v, i) => assert.ok(Math.abs(v - HOURS.day.sun[i]) < 1e-9)); assert.deepEqual(lightAt(12).w, HOURS.gold.w); lightAt(12).gold.forEach((v, i) => assert.ok(Math.abs(v - HOURS.gold.gold[i]) < 1e-9)); lightAt(-20).sky.forEach((v, i) => assert.ok(Math.abs(v - HOURS.night.sky[i]) < 1e-9))
  for (let el = -25; el < 89; el += 0.05) { const a = lightAt(el), b = lightAt(el + 0.05); assert.ok(Math.abs(a.w.reduce((x, y) => x + y) - 1) < 1e-9)
    for (const k of ['w', 'sky', 'sun', 'gold'] as const) a[k].forEach((v, i) => { assert.ok(v >= 0); assert.ok(Math.abs(v - b[k][i]) < 0.09 * Math.max(1, HOURS.day.sun[0], HOURS.gold.gold[0]), `${k} at ${el}`) })
    assert.ok(!(a.sun[0] > 1e-6 && a.gold[0] > 1e-6), `two suns at ${el}`) }
  assert.deepEqual([50, 10, -20].map(hourAt), ['day', 'gold', 'night'])
})
test('a time zone gives a place, listed or not', () => {
  assert.equal(placeOf('Asia/Calcutta').name, 'Kolkata'); assert.equal(placeOf('Asia/Ho_Chi_Minh').name, 'Ho Chi Minh'); assert.equal(placeOf('America/Argentina/Buenos_Aires').name, 'Buenos Aires')
  const p = placeOf('Nowhere/At_All'); assert.ok(Math.abs(p.lat) <= 90 && Math.abs(p.lon) <= 180)
})
