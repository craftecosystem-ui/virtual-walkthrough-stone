import assert from 'node:assert/strict'
import test from 'node:test'
import { mediaUsage } from '../../src/server/handlers/media'

test('a photograph used by the bazaar, in the draft or on show, counts as used', async () => {
  const listing = (id: string, draft: string[], live: string[] | null) => ({ id, draft: JSON.stringify({ title: `T ${id}`, photos: draft.map((src) => ({ src })) }), live: live && JSON.stringify({ photos: live.map((src) => ({ src })) }) })
  const db = { query: async (sql: string) => (/market_listings/.test(sql) ? [listing('a', ['/media/artworks/x.webp'], null), listing('b', [], ['/media/artworks/x.webp']), listing('c', [], [])] : []) }
  const { usage } = await mediaUsage(db as never, { folder: 'artworks', stored_name: 'x.webp' })
  assert.deepEqual(usage.map((u) => [u.collection, u.id, u.field]), [['market', 'a', 'photos[0].src'], ['market', 'b', 'photos[0].src']])
})
