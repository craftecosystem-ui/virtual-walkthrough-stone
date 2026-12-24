/** Saving a sculpture loses nothing it had: every work of the build goes through the studio's own save and is read again. */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { after, before, describe, it } from 'node:test'

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stone-keeps-'))
process.env.DB_PATH = path.join(dir, 'stone.sqlite')
process.env.MEDIA_DIR = path.join(dir, 'media')
for (const k of ['DATABASE_URL', 'USE_REMOTE', 'S3_BUCKET', 'VERCEL']) delete process.env[k]

const { services } = await import('../../src/server/services')
const { createUser, startSession } = await import('../../src/server/auth')
const { putPiece, studio } = await import('../../src/server/handlers/stone')
const { FieldError, guardPiece } = await import('../../src/stone/content/check')
const { bundledPieces, missingModels } = await import('../../src/stone/content/seed')
const { PIECES } = await import('../../src/stone/world/collection')

type Handler = (req: Request, ctx: object) => Promise<Response>
const all = bundledPieces(), plain = <T>(v: T): T => JSON.parse(JSON.stringify(v))
let db: import('../../src/server/db').Db, cookie = ''
const call = async (h: unknown, params = {}, body?: unknown) => {
  const r = await (h as Handler)(new Request('http://museum.test/x', { method: body ? 'PUT' : 'GET', headers: { cookie, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }), { params: Promise.resolve(params) })
  return { status: r.status, body: await r.json() }
}

before(async () => {
  db = (await services()).db
  const u = await createUser(db, 'curator@example.org', null, 'curator', { manualRole: 'curator', emailVerified: true }), h = new Headers()
  await startSession(db, h, u.id); cookie = h.get('set-cookie')!.split(';')[0]
})
after(async () => { await db.close(); fs.rmSync(dir, { recursive: true, force: true }) })

describe('a work that is saved', () => {
  it('keeps every field, for every work of the collection', () => {
    assert.equal(all.length + missingModels().length, PIECES.length)
    for (const p of all) for (const before of [null, plain(p) as unknown]) assert.deepEqual(plain(guardPiece(before as Record<string, unknown> | null, plain(p) as never, false)), plain(p), p.id)
    // the two that used to go: what holds a work that cannot stand by itself, and the colour of a scan without one
    assert.ok(all.some((p) => p.mount) && all.some((p) => p.grey))
  })
  it('reads the same again from the database, saved through the studio', async () => {
    for (const p of all) { const r = await call(putPiece, { id: p.id }, p); assert.equal(r.status, 200, `${p.id}: ${JSON.stringify(r.body)}`) }
    const now = new Map(((await call(studio)).body.pieces as { id: string }[]).map((p) => [p.id, p]))
    for (const p of all) assert.deepEqual(now.get(p.id), plain(p), p.id)
  })
  it('takes no cup of a size that is none', () => { for (const mount of [0, 5, '0.1']) assert.throws(() => guardPiece(null, { ...plain(all[0]), mount }, false), (e) => e instanceof FieldError && e.field === 'mount') })
})
