import assert from 'node:assert/strict'
import fs from 'node:fs'
import { test } from 'node:test'
import { LATEST, Lettering } from '../../src/stone/ui/lettering'

test('the opening page is unseen for three seconds at the most, once for each language', () => {
  const l = new Lettering(); assert.equal(LATEST, 3000); assert.equal(l.of('en'), 'here'); assert.equal(l.of('ne'), 'waits')
  assert.equal(l.left('ne', 1000), 3000); assert.equal(l.left('ne', 2500), 1500, 'the page that takes over goes on with the same wait'); assert.equal(l.left('ne', 60000), 0); assert.equal(l.left('ta', 60000), 3000)
})
test('letters that come after the page can be read change it no more', () => {
  const l = new Lettering(); assert.equal(l.settle('ml', 'plain'), 'plain'); assert.equal(l.settle('ml', 'here'), 'plain'); assert.equal(l.settle('ta', 'here'), 'here'); assert.equal(l.settle('ta', 'plain'), 'here')
})
test('while they are waited for the lines are laid out unseen, for what is not laid out asks for no letters', () => {
  const css = fs.readFileSync('src/stone/ui/entry.css', 'utf8'), rule = css.match(/\.ui-entry\.is-lettering \.ui-entry__inner \{([^}]*)\}/)?.[1] ?? ''; assert.match(rule, /opacity: 0/); assert.doesNotMatch(rule, /display|visibility/)
})
