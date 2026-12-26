import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'

const text = fs.readFileSync(new URL('../../src/stone/engine/post.ts', import.meta.url), 'utf8')

test('the soft shade in corners is never worked out for the sky, where some chips divide by nought and show black', () => {
  assert.match(text, /if\(uAO>\.5&&deep<\.9999\)/)
  assert.match(text, /if\(!\(a>=0\.&&a<=1\.\)\)a=1\.;/)
  assert.match(text, /if\(!\(-p\.z<=uNF\)\)/)
})

test('the last steps read depth and colour with full numbers', () => assert.match(text, /precision highp sampler2D;/))

test('all that has shade lies well before the limit', () => {
  const near = 0.12, far = 14000, at = (z: number) => ((far + near) / (far - near) - (2 * far * near) / (far - near) / z + 1) / 2
  assert.ok(at(45) < 0.9999, 'shade ends at 45 m')
  assert.ok(at(far) > 0.9999)
})
