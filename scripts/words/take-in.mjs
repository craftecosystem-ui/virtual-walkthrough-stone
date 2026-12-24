/**
 * Takes a translated language into the museum: node scripts/words/take-in.mjs <language> [--show] [--new 649,…] [--from <folder>]
 * Reads <folder>/<language>/part-*.json, { "number": "translation" }, with the English of <folder>/all.json and part-*.txt, and writes src/stone/i18n/words/<language>.json,
 * app/landing/home/<language>.json and src/stone/i18n/made-from/<language>.json: the exact English each text was made from, so that a test can name what has to be translated again.
 *   --show   offers the language to visitors: only when nothing is missing
 *   --new    numbers whose English changed after it was given out and that were translated from the new one
 * Nothing is written when a text has a fault. The folder is WORDS_FROM, or the one of the translators.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { LANGUAGES } from '../../src/stone/i18n/languages.ts'
import { faults } from './faults.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), args = process.argv.slice(2), after = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined)
const id = args[0], show = args.includes('--show'), from = after('--from') ?? process.env.WORDS_FROM ?? 'D:/agent/work/languages/kit/stone', fresh = new Set((after('--new') ?? '').split(',').filter(Boolean).map(Number))
const stop = (say) => { console.error(say); process.exit(1) }
const l = LANGUAGES.find((x) => x.id === id && x.id !== 'en') ?? stop(`which language? ${LANGUAGES.filter((x) => x.id !== 'en').map((x) => x.id).join(' ')}`)
const json = (f) => JSON.parse(fs.readFileSync(f, 'utf8')), all = json(`${from}/all.json`), by = new Map(all.map((r) => [r.n, r])), names = (dir, like) => fs.readdirSync(dir).filter((f) => like.test(f)).sort()
/** What the translators were given, which may be older than what the museum says today. */
const given = new Map(names(from, /^part-\d+\.txt$/).flatMap((f) => fs.readFileSync(`${from}/${f}`, 'utf8').split('\n').flatMap((s) => (/^\d+\t/.test(s) ? [[+s.split('\t')[0], s.split('\t').at(-1)]] : []))))
if (!fs.existsSync(`${from}/${id}`)) stop(`${from}/${id} is not there`)

const got = new Map(), bad = []
for (const f of names(`${from}/${id}`, /^part-\d+\.json$/)) for (const [n, t] of Object.entries(json(`${from}/${id}/${f}`))) {
  const r = by.get(+n)
  if (got.has(+n)) bad.push(`${n} stands twice, the second time in ${f}`)
  else if (!r) console.log(`${n} is no longer in the museum, left out`)
  else { got.set(+n, t); for (const say of faults(r.en, t, l)) bad.push(`${n} [${r.key.slice(0, 40)}] ${say} | ${r.en.slice(0, 70)} | ${String(t).slice(0, 70)}`) }
}
if (bad.length) stop(`${l.name}: ${bad.length} faults, nothing written\n${bad.join('\n')}`)
// Hindi and Bengali were here first: what they have in hi.ts and bn.ts need not come again
const lacks = all.filter((r) => !got.has(r.n) && !r[id]), old = all.filter((r) => got.has(r.n) && given.has(r.n) && given.get(r.n) !== r.en && !fresh.has(r.n))
if (show && lacks.length) stop(`${l.name} lacks ${lacks.length} of ${all.length} texts and cannot be shown: ${lacks.slice(0, 40).map((r) => r.n).join(' ')}`)
if (old.length) stop(`the English of these changed after it was given out. If the translation follows the new one, add --new ${old.map((r) => r.n).join(',')}; if not, translate again:\n${old.map((r) => `${r.n} ${r.en}\n   ${got.get(r.n)}`).join('\n')}`)

const PART = { interface: 'text', rooms: 'rooms', stations: 'stations', film: 'film', home: 'home', titles: 'works', places: 'works', dates: 'works', stones: 'works', works: 'works' }, words = {}, home = {}, made = {}
/** 'visit.steps.0.1' in its place; numbers make lists. */
const put = (into, key, value) => { const way = key.split('.'); let at = into; way.slice(0, -1).forEach((k, i) => { at = at[k] ??= /^\d+$/.test(way[i + 1]) ? [] : {} }); at[way.at(-1)] = value }
for (const r of all) {
  const part = PART[r.group] ?? 'more', t = got.get(r.n)
  if (t === undefined && !r[id]) continue
  ;(made[part] ??= {})[r.key] = t !== undefined && fresh.has(r.n) ? r.en : given.get(r.n) ?? r.en
  if (t === undefined) continue
  if (part === 'home') put(home, r.key, t)
  else if (part === 'rooms' || part === 'stations') put((words[part] ??= {}), r.key, t)
  else (words[part] ??= {})[r.key] = t
}
const write = (f, o) => { fs.mkdirSync(path.dirname(path.join(root, f)), { recursive: true }); fs.writeFileSync(path.join(root, f), JSON.stringify(o, null, 1) + '\n'); console.log(`  ${f}`) }
console.log(`${l.name}: ${got.size} texts taken in, ${lacks.length} missing`)
write(`src/stone/i18n/words/${id}.json`, words); write(`app/landing/home/${id}.json`, home); write(`src/stone/i18n/made-from/${id}.json`, made)
if (show && !l.shown) { const f = path.join(root, 'src/stone/i18n/languages.ts'), was = fs.readFileSync(f, 'utf8'), now = was.replace(new RegExp(`(\\{ id: '${id}',.*shown: )false`), '$1true'); if (now === was) stop('its line in languages.ts was not found'); fs.writeFileSync(f, now); console.log('  shown to visitors from now on') }
else if (!l.shown) console.log(lacks.length ? '  not shown to visitors' : '  complete, not shown yet: add --show')
