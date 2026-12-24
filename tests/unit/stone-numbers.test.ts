/** Several hands draw sheets of carving and set up works at the same time: one number or name must never stand for two things once their work is joined. */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import * as P from '../../src/stone/world/plan'

const text = fs.readFileSync('scripts/world/pillar.mjs', 'utf8'), from = text.indexOf('export const TILE = '), to = text.indexOf('/** In place of a sheet')
test('every sheet of carving has a number of its own', () => {
  assert.ok(from > 0 && to > from, 'the list of sheets is where it was')
  const twice: string[] = [], list = new Function('watch', text.slice(from, to).replace('export const TILE = ', 'const FIRST = ').replace(/(\n(?:\/\/[^\n]*\n)*)(;|TILE|for)/, '\n;const TILE = watch(FIRST)$1$2') + '\n;return TILE')((a: unknown[]) =>
    new Proxy(a, { set(t, k, v) { if (k in t) twice.push(`${String(k)}: ${JSON.stringify(t[Number(k)])} and ${JSON.stringify(v)}`); return Reflect.set(t, k, v) } })) as [number, number, string?][]
  assert.ok(Object.keys(list).length > 37); assert.deepEqual(twice, [], `one number stands for two sheets of carving: ${twice.join('; ')}`)
})
test('no script draws two different sheets under one number', () => {
  const twice: string[] = []; for (const f of fs.readdirSync('scripts/world').filter((n) => n.endsWith('.py'))) {
    const s = fs.readFileSync(`scripts/world/${f}`, 'utf8'), i = s.search(/^SHEETS = \{/m); if (i < 0) continue
    const seen = new Set<string>(); let deep = 0; for (const m of s.slice(s.indexOf('{', i)).matchAll(/[{([]|[})\]]|(?<=[{,\s])\d+(?=:)/g)) { if ('{(['.includes(m[0])) deep++; else if ('})]'.includes(m[0])) { if (!--deep) break } else if (deep === 1) { if (seen.has(m[0])) twice.push(`${f}: ${m[0]}`); seen.add(m[0]) } }
    assert.ok(seen.size, f)
  }
  assert.deepEqual(twice, [])
})
test('every room, stand and place of work has a name of its own, and no two lamps hang in one place', () => {
  for (const [what, l] of [['room', P.ZONES.map((z) => z.id)], ['stand', P.SLOTS.map((s) => s.id)], ['station', P.STATIONS.map((s) => s.id)], ['lamp', P.LAMPS.map((q) => q.p.map((v) => v.toFixed(2)).join())]] as [string, string[]][]) assert.deepEqual(l.filter((x, k) => l.indexOf(x) !== k), [], `one name for two: ${what}`)
})
