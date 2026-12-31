import assert from 'node:assert/strict'
import fs from 'node:fs'
import { test } from 'node:test'
import { EARLY, LATEST, Lettering } from '../../src/stone/ui/lettering'

test('the opening page is unseen for three seconds at the most, whatever language comes meanwhile', () => {
  const l = new Lettering(); assert.equal(LATEST, 3000); assert.equal(l.of('en'), 'waits', 'English is no exception'); assert.equal(l.of('ne'), 'waits')
  assert.equal(l.left(1000), 3000); assert.equal(l.left(2500), 1500, 'the page that takes over, or another language, goes on with the same wait'); assert.equal(l.left(60000), 0)
  l.settle('ne', 'here'); assert.equal(l.left(60000), 3000, 'it was seen meanwhile'); assert.equal(new Lettering().left(2600, 600), 1000, 'the time the first page has waited by itself counts')
})
test('letters that come after the page can be read change it no more', () => {
  const l = new Lettering(); assert.equal(l.settle('ml', 'plain'), 'plain'); assert.equal(l.settle('ml', 'here'), 'plain'); assert.equal(l.settle('ta', 'here'), 'here'); assert.equal(l.settle('ta', 'plain'), 'here')
})
test('while they are waited for the lines are laid out unseen, for what is not laid out asks for no letters', () => {
  const css = fs.readFileSync('src/stone/ui/entry.css', 'utf8'), rule = css.match(/\.ui-entry\.is-lettering \.ui-entry__inner \{([^}]*)\}/)?.[1] ?? ''; assert.match(rule, /opacity: 0/); assert.doesNotMatch(rule, /display|visibility/)
})
/** The first page as the few lines find it, with letters that come when `ready` does. */
const first = async (ready: Promise<unknown>, meanwhile: (late: () => void) => Promise<void> | void, room = 600) => {
  const has = new Set(['ui-entry', 'is-lettering']), w: { __letters?: { how?: string } } = {}; const style: { zoom?: string } = {}; let late = () => {}, after = 0
  const e = { classList: { add: (c: string) => has.add(c), remove: (c: string) => has.delete(c) }, getBoundingClientRect: () => ({}), clientHeight: room + 100, querySelector: () => ({ style, getBoundingClientRect: () => ({ height: 480 * Number(style.zoom || 1) }) }) }
  new Function('window', 'document', 'getComputedStyle', 'setTimeout', EARLY)(w, { querySelector: () => e, fonts: { ready } }, () => ({ paddingTop: '60px', paddingBottom: '40px' }), (f: () => void, ms: number) => { late = f; after = ms })
  assert.ok(has.has('is-lettering')); await meanwhile(() => late()); await new Promise((r) => setImmediate(r)); return { classes: [...has].join(' '), how: w.__letters?.how, after, ...(style.zoom ? { zoom: Number(style.zoom) } : {}) }
}
test('the page the server sends shows itself when its letters are here, or after three seconds in those of the device, and stays so', async () => {
  assert.deepEqual(await first(Promise.resolve(), () => {}), { classes: 'ui-entry', how: 'here', after: LATEST })
  let come = () => {}; const ready = new Promise<void>((r) => { come = r })
  assert.deepEqual(await first(ready, (late) => { late(); come() }), { classes: 'ui-entry is-plain', how: 'plain', after: LATEST })
})
test('in a short window it is made to fit before it is seen', async () => {
  assert.deepEqual(await first(Promise.resolve(), () => {}, 384), { classes: 'ui-entry', how: 'here', after: LATEST, zoom: 0.8 })
})
test('once the museum itself sees to the letters, those lines keep out of it', async () => {
  assert.match(EARLY, /if\(l\.how\|\|l\.over\)return;l\.how=how/); assert.match(fs.readFileSync('src/stone/ui/letters.ts', 'utf8'), /from = early\?\.over \|\| early\?\.how \? undefined : early\?\.from.*early\.over = true/)
})
test('every page that opens the museum brings those lines, behind the block they show', () => {
  for (const f of ['app/gallery/page.tsx', 'app/gallery/[slug]/page.tsx']) assert.match(fs.readFileSync(f, 'utf8'), /<StoneClient[^\n]*<EarlyLetters \/>/, f)
})
