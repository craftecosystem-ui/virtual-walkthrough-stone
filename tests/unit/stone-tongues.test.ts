import assert from 'node:assert/strict'
import fs from 'node:fs'
import { test } from 'node:test'
import { LANGUAGES } from '../../src/stone/i18n/languages'
import { TYPEFACES } from '../../src/stone/i18n/typefaces'
import { northOf } from '../../src/stone/ui/planNames'
import { stepTo } from '../../src/stone/ui/stepTo'

test('the list of languages is walked with the arrows, and a letter leads to the next name that begins with it', () => {
  const names: string[] = LANGUAGES.map((l) => l.name), at = (n: string) => names.indexOf(n), last = names.length - 1
  assert.equal(stepTo('ArrowRight', 0, 2, names), 1); assert.equal(stepTo('ArrowDown', 1, 2, names), 3); assert.equal(stepTo('ArrowUp', 1, 2, names), 1)
  assert.equal(stepTo('ArrowRight', last, 2, names), 0); assert.equal(stepTo('ArrowLeft', 0, 2, names), last); assert.equal(stepTo('Home', 9, 2, names), 0); assert.equal(stepTo('End', 0, 2, names), last)
  assert.equal(stepTo('m', at('Maithili'), 2, names), at('Malayalam')); assert.equal(stepTo('M', at('Marathi'), 2, names), at('Maithili')); assert.equal(stepTo('x', 0, 2, names), null); assert.equal(stepTo('Escape', 0, 2, names), null)
})
test('every language has letters to be read in, a file for each face, and a credit', () => {
  const css = fs.readFileSync('src/stone/i18n/fonts.css', 'utf8')
  for (const [, f] of css.matchAll(/url\(['"]?\.\/fonts\/([^'")]+)/g)) assert.ok(fs.existsSync(`src/stone/i18n/fonts/${f}`), f)
  for (const l of LANGUAGES) if (l.id !== 'en') { assert.match(css, new RegExp(`:lang\\(${l.id}\\)`), l.name); assert.ok(TYPEFACES.some((t) => (t.for as readonly string[]).includes(l.id)), `${l.name} has no typeface in the credits`) }
})
test('the word for north stands under its arrow, or the arrow stands alone', () => { assert.equal(northOf('N'), 6.5); assert.equal(northOf('उ'), 6.5); assert.ok(northOf('വടക്ക്') > 4.5); assert.ok(northOf('ਉੱਤਰ') > 4.5); assert.equal(northOf('a very long word'), 0) })
