/** Rooms are built one after another; one that somebody waits for in the dark comes before those asked for earlier. */
import assert from 'node:assert/strict'
import test from 'node:test'
import { Turns } from '../../src/stone/engine/turns'

test('whoever is waited for comes next, the others in the order they were asked for, and a fault holds up nobody', async () => {
  let first: string[] = []; const t = new Turns<string>(() => first), done: string[] = [], tick = () => new Promise((r) => setTimeout(r, 1))
  const all = ['ante', 'bazaar', 'cells', 'court', 'upper'].map((id) => t.take(id, async () => { await tick(); if (id === 'cells') throw new Error('not here'); done.push(id); if (id === 'ante') first = ['upper', 'court'] }).catch((e: Error) => { done.push(e.message) }))
  await Promise.all(all); assert.deepEqual(done, ['ante', 'court', 'upper', 'bazaar', 'not here'])
  await t.take('late', async () => { done.push('late') }); assert.equal(done.at(-1), 'late')
})
