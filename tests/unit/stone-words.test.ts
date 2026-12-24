/** The words of the museum in every language: each text has a key, each translation belongs to the English of today, and a half language is never shown. */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { test } from 'node:test'
// @ts-expect-error a plain script
import { faults as faultsOf } from '../../scripts/words/faults.mjs'
// @ts-expect-error a plain script
import { loose } from '../../scripts/words/loose.mjs'
import { pageWords, WORDS as HOME } from '../../app/landing/words'
import { FILM_STOPS } from '../../src/stone/content/film'
import { ENGLISH, isLang, LANGS, WORDS } from '../../src/stone/i18n/core'
import { isLanguage, LANGUAGES, OTHERS, type AltLang, type Language } from '../../src/stone/i18n/languages'
import { PARTS } from '../../src/stone/i18n/more'
import { NOTES } from '../../src/stone/i18n/more/notes'
import { LENT } from '../../src/stone/i18n/page'
import { PIECES } from '../../src/stone/world/collection'

const faults = faultsOf as (en: string, t: unknown, l: Language) => string[]
type Flat = Record<string, string>
const flat = (o: unknown, at = '', out: Flat = {}): Flat => { if (typeof o === 'string') { if (o.trim()) out[at] = o } else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) flat(v, at ? `${at}.${k}` : k, out); return out }
const same = (list: readonly (string | null | undefined)[]): Flat => Object.fromEntries(list.flatMap((s) => (s && /\p{L}/u.test(s) ? [[s, s]] : [])))
/** Every text a translator is given, by part and key, as it stands today. */
const TODAY: Record<string, Flat> = {
  text: flat(Object.fromEntries(Object.entries(ENGLISH.text).map(([k, v]) => [k, v]))), rooms: flat(ENGLISH.rooms), stations: flat(ENGLISH.stations), film: same(FILM_STOPS.map((s) => s.say)),
  works: same(PIECES.flatMap((p) => [p.title, p.place, p.date, p.material, p.text])), more: Object.assign({}, ...Object.values(PARTS)) as Flat, home: flat(HOME.en),
}
const file = (f: string) => (fs.existsSync(f) ? (JSON.parse(fs.readFileSync(f, 'utf8')) as Record<string, unknown>) : null)
/** One level of keys for what holds its texts by name, all levels for the rest. */
const byPart = (words: Record<string, unknown>, home: unknown): Record<string, Flat> => ({ ...Object.fromEntries(['text', 'film', 'works', 'more'].map((p) => [p, { ...(words[p] as Flat | undefined) }])), rooms: flat(words.rooms), stations: flat(words.stations), home: flat(home) })
/** Translated before their English changed, and waiting for their translator: allowed until words/<language>.json brings the text. */
const LATE: Partial<Record<AltLang, readonly string[]>> = { hi: ['rooms moon.about'], bn: ['rooms moon.about'] }
/** What only one of the first two has: a sentence of its own on the home page. */
const OWN = ['home access.draft', 'home title']

test('every text a visitor sees has a key', () => assert.deepEqual(loose(process.cwd()), []))
test('no key stands in two parts, and every note belongs to a text', () => {
  const keys = Object.values(PARTS).flatMap((p) => Object.keys(p)); assert.equal(new Set(keys).size, keys.length)
  assert.deepEqual(Object.keys(NOTES).filter((k) => !keys.includes(k) && !(k in ENGLISH.text)), [])
})
test('the bazaar takes along every word of the museum it uses', () => {
  const used = fs.readdirSync('src/stone/market').filter((f) => /\.tsx?$/.test(f)).flatMap((f) => [...fs.readFileSync(`src/stone/market/${f}`, 'utf8').matchAll(/\bw\.t\('([\w.]+)'/g)].map((m) => m[1]))
  assert.deepEqual([...new Set(used)].filter((k) => !(LENT as readonly string[]).includes(k)), [])
})
test('the list has English and the twenty-two languages of the Eighth Schedule, and the visitor meets only those that are shown', () => {
  assert.equal(LANGUAGES.length, 23); assert.equal(OTHERS.length, 22); assert.equal(new Set(LANGUAGES.map((l) => l.id)).size, 23)
  assert.deepEqual(LANGS.map((l) => l.id), LANGUAGES.filter((l) => l.shown).map((l) => l.id))
  for (const l of LANGUAGES) { assert.ok(isLanguage(l.id)); assert.equal(isLang(l.id), l.shown, l.id); assert.doesNotThrow(() => new Intl.NumberFormat(`en-u-nu-${l.digits}`).format(12), l.id) }
  assert.ok(!isLanguage('fr')); assert.ok(!isLanguage(null))
})
for (const l of OTHERS as readonly (Language & { id: AltLang })[]) {
  const here = file(`src/stone/i18n/words/${l.id}.json`), home = file(`app/landing/home/${l.id}.json`), made = file(`src/stone/i18n/made-from/${l.id}.json`) as Record<string, Flat> | null
  if (!here && !l.shown) continue
  test(`${l.name}: its three files are there`, () => { assert.ok(here, 'words'); assert.ok(home, 'home'); assert.ok(made, 'made-from') })
  test(`${l.name}: its words are whole, clean and made from the English of today`, async () => {
    const has = l.shown ? byPart((await WORDS[l.id]()) as unknown as Record<string, unknown>, await pageWords(l.id)) : byPart(here!, home), wrong: string[] = [], changed: string[] = []
    // Hindi and Bengali stood here before more/ did: until those words are taken in, that part of the museum speaks English to them
    const early = (l.id === 'hi' || l.id === 'bn') && !here!.more
    for (const [part, today] of Object.entries(TODAY)) {
      if (part === 'more' && early) continue
      for (const [k, en] of Object.entries(today)) {
        const t = has[part][k], name = `${part} ${k.slice(0, 60)}`
        if (t === undefined) { if (l.shown) wrong.push(`${name}: missing`); continue }
        for (const f of faults(en, t, l)) wrong.push(`${name}: ${f}`)
        if (made?.[part]?.[k] !== en) changed.push(`${part} ${k}`)
      }
      for (const k of Object.keys(has[part])) if (!(k in today) && !OWN.includes(`${part} ${k}`)) wrong.push(`${part} ${k.slice(0, 60)}: no longer in the museum`)
    }
    assert.deepEqual(wrong, [], `${l.name}: ${wrong.length} texts`)
    const late = (LATE[l.id] ?? []).filter((name) => { const [part, ...key] = name.split(' '); return !byPart(here!, home)[part]?.[key.join(' ')] })
    assert.deepEqual(changed, late, `${l.name}: the English of these has changed since they were translated`)
  })
}
test('the faults that are looked for are found', () => {
  const te = OTHERS.find((l) => l.id === 'te')!, mr = OTHERS.find((l) => l.id === 'mr')!, one = (en: string, t: string, l: Language = te) => faults(en, t, l).join('; ')
  assert.equal(one('Enter the mountain', 'పర్వతంలోకి రండి'), ''); assert.match(one('Enter', ' '), /empty/); assert.match(one('Enter the mountain', 'Enter the mountain'), /left in English/)
  assert.match(one('Watch the film, {time}', 'చిత్రం చూడండి'), /placeholders/); assert.match(one('Enter the mountain', 'पर्वत में आइए'), /another script/); assert.match(one('Room 12 is open', 'खोली 12 उघडी आहे', mr), /figures/)
  assert.match(one('Close', 'మూసివేయండి '.repeat(6).trim()), /too long/); assert.match(one('Open the carved door', 'తలుపు carved'), /English words left/)
  assert.equal(one('All in {inter} by Rasmus Andersson, under the SIL Open Font License.', 'అన్నీ {inter}, Rasmus Andersson, SIL Open Font License కింద.'), '') // makers and licences keep their names
  assert.equal(one('N', 'ఉత్తరం'), '') // painted on a wall: a whole short word is right where a language has no letter for it
})
