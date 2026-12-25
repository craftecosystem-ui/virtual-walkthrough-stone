import assert from 'node:assert/strict'
import { test } from 'node:test'
import { whole } from '../../src/stone/engine/drenched'
import { asks, PLACE, worded, type Asks } from '../../src/stone/engine/parts'
import { FALLS, falls, raysIn, shone, type Rays } from '../../src/stone/engine/rays'
import table from '../../src/stone/engine/rays.json'
import { STONE_FS } from '../../src/stone/engine/shaders'

const own = (sheets: number, n: Asks, r: Rays | null) => shone(worded(STONE_FS.replace('#define MAPPED 0', '#define MAPPED 1').replace('#define SHEETS 0', `#define SHEETS ${sheets}`), n), r)
/** A program's words as its compiler has them in the end. */
function words(fs: string) {
  const has = new Map<string, string>(), open: boolean[] = [], val = (e: string) => Number(has.get(e) ?? e)
  for (const l of fs.split('\n')) {
    const m = l.match(/^#(if|ifdef|else|endif|define|undef)\b\s*(.*)$/); if (!m) continue
    if (m[1] === 'if') open.push(val(m[2]!) !== 0); else if (m[1] === 'ifdef') open.push(has.has(m[2]!)); else if (m[1] === 'else') open.push(!open.pop()!); else if (m[1] === 'endif') open.pop()
    else if (open.every(Boolean)) { const [, name, rest] = m[2]!.match(/^(\w+)(.*)$/)!; if (m[1] === 'undef') has.delete(name!); else has.set(name!, rest!.replace(/^\(\w+(,\w+)*\)/, '').replace(/\/\/.*$/, '').trim()) }
  }
  assert.equal(open.length, 0); return has
}
const NUMBERS = ['KINDS', 'CUTS', 'RIND', 'PLACES'], LIGHTS = ['DAYS', 'GOLDS', 'RAINS'], P = [0, 1, 2]
/** Whether a light's word says yes at a place, reckoned as the chip does. */
function says(word: string, w: number[], u: ReturnType<typeof falls>) {
  if (word === 'true' || word === 'false') return word === 'true'
  const corner = (s: string) => { const k = s.match(/^uFalls\[(\d+)\]$/); return k ? u[Number(k[1])]!.toArray() : s.match(/-?\d+\.\d+/g)!.map(Number) }, all = [...word.matchAll(/fallsIn\(w,(uFalls\[\d+\]|vec3\([^)]*\)),(uFalls\[\d+\]|vec3\([^)]*\))\)/g)]
  assert.ok(all.length > 0); return all.some(([, a, b]) => P.every((k) => Math.fround(w[k]!) > Math.fround(corner(a!)[k]!) && Math.fround(w[k]!) < Math.fround(corner(b!)[k]!)))
}

test('the one program for all rooms is told by each stone what the stone\'s own program has in its words', () => {
  const texts = new Set<string>()
  for (const n of [{ kinds: 2, cuts: 1, rind: 0, places: 0 }, { kinds: (1 << 4) | 2, cuts: 5, rind: 1, places: PLACE.nave | PLACE.beam }, { kinds: 8191, cuts: 7, rind: 1, places: 4095 }]) {
    const mine = own(1, n, null), a = words(mine), all = whole(mine), b = words(all); texts.add(all)
    assert.deepEqual(NUMBERS.map((w) => Number(a.get(w))), asks(n)); assert.deepEqual(NUMBERS.map((w) => b.get(w)), ['x', 'y', 'z', 'w'].map((c) => `uAsks.${c}`)); assert.equal(whole(all), all, 'once is enough')
  }
  assert.equal(texts.size, 1); assert.notEqual(whole(own(0, { kinds: 2, cuts: 0, rind: 0, places: 0 }, null)), [...texts][0]); assert.equal(asks({ kinds: 16, cuts: 0, rind: 0, places: PLACE.nave })[0], 16 | 32, 'the Nave is paved in black')
})
test('sun, evening and rain fall for it in the same boxes, at their very edges too', () => {
  for (const [room, r] of [...Object.keys(table.rooms).map((z) => [z, raysIn(z, table.stone)] as const), ['unknown', null] as const]) {
    const mine = own(1, { kinds: 2, cuts: 1, rind: 0, places: 0 }, r), a = words(mine), b = words(whole(mine)), u = falls(r); assert.equal(u.length, 6 * FALLS)
    const at = [[0, 0, 0], [-60, 3, 30], [1e4, 0, 1e4]]; for (const [lo, hi] of [r?.day, r?.gold, r?.rain].flatMap((l) => l ?? [])) for (const e of [-1e-3, 0, 1e-3]) at.push(lo.map((v, k) => (v + hi[k]!) / 2), lo.map((v) => v + e), hi.map((v) => v + e), [lo[0]! + e, (lo[1]! + hi[1]!) / 2, (lo[2]! + hi[2]!) / 2])
    for (const w of at) for (const l of LIGHTS) assert.equal(says(b.get(l)!, w, u), says(a.get(l)!, w, u), `${room}, ${l}, ${w}`)
  }
  assert.throws(() => falls({ day: Array(FALLS + 1).fill([[0, 0, 0], [1, 1, 1]]), gold: [], rain: [] }))
})
test('a program of its own asks nothing, and stone without a map of its light is left as it was', () => {
  assert.equal(words(own(1, { kinds: 2, cuts: 1, rind: 0, places: 0 }, null)).get('ASKED'), '0'); assert.equal(whole(STONE_FS), STONE_FS); assert.equal(words(STONE_FS).get('PLACES'), '4095')
})
