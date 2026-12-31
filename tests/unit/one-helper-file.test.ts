import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import test from 'node:test'

// two kinds of helper that begin with files of their own differ only behind the # of their addresses, and Chrome gives the second one the first one's work
for (const part of ['stone', 'admin']) test(`every helper of src/${part} begins with one file and has a name`, () => {
  const root = path.join(import.meta.dirname, '../../src', part), begun: string[] = []
  for (const f of readdirSync(root, { recursive: true }) as string[]) if (/\.tsx?$/.test(f)) for (const [, file, rest] of readFileSync(path.join(root, f), 'utf8').matchAll(/new Worker\(\s*new URL\('([^']+)', import\.meta\.url\)([^)]*)\)/g)) {
    assert.match(rest!, /name: '\w+'/, `${f}: a helper without a name`); begun.push(path.join(path.dirname(f), file!))
  }
  assert.ok(begun.length > 1); assert.equal(new Set(begun).size, 1, [...new Set(begun)].join(', '))
})
