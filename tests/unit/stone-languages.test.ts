/** Every language in the menu, whichever they are by now, has every text the visitor can meet: nothing is joined or released with a gap that would be seen in English. */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import { FILM_STOPS } from '../../src/stone/content/film'
import { LANGS, WORDS } from '../../src/stone/i18n/core'
import { en } from '../../src/stone/i18n/en'
import { PIECES } from '../../src/stone/world/collection'
import { STATIONS, ZONES } from '../../src/stone/world/plan'

const others = LANGS.map((l) => l.id).filter((id) => id !== 'en')
test('the menu, the loader and the files name the same languages', () => {
  assert.ok(others.length >= 2); assert.deepEqual(Object.keys(WORDS).sort(), [...others].sort()); assert.equal(new Set(others).size, others.length)
  for (const f of fs.readdirSync('src/stone/i18n')) { const id = /^works\.([a-z]{2,3})\.ts$/.exec(f)?.[1]; if (id) assert.ok((others as string[]).includes(id), `${f}: a language that is not in the menu`) }
})
const need = { text: Object.keys(en), rooms: ZONES.map((z) => z.id), stations: STATIONS.map((s) => s.id), film: FILM_STOPS.flatMap((s) => (s.say ? [s.say] : [])), works: PIECES.flatMap((p) => [p.title, p.text, p.place, p.date, p.material]).filter((v): v is string => Boolean(v)) }
for (const id of others) test(`${id}: nothing is missing, nothing is left over`, async () => {
  const w = (await WORDS[id]()) as unknown as Record<string, Record<string, unknown>>, gaps: string[] = []
  for (const [part, keys] of Object.entries(need)) { const has = w[part] ?? {}, want = new Set<string>(keys); for (const k of want) { const v = has[k]; if (v === undefined || (typeof v === 'string' && !v.trim())) gaps.push(`${part} lacks: ${k.slice(0, 90)}`) } for (const k of Object.keys(has)) if (!want.has(k)) gaps.push(`${part} has too much: ${k.slice(0, 90)}`) }
  assert.deepEqual(gaps, [], `${id}: ${gaps.length} texts do not fit the English`)
})
