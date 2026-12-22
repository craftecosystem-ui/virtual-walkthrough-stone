/** The guest book's one promise: no visitor's line is public until a curator has read it. Real handlers on a throwaway SQLite file. */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { after, before, it } from 'node:test'

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stone-guestbook-'))
process.env.DB_PATH = path.join(dir, 'stone.sqlite')
process.env.MEDIA_DIR = path.join(dir, 'media')
for (const k of ['DATABASE_URL', 'USE_REMOTE', 'S3_BUCKET', 'VERCEL']) delete process.env[k]

const { services } = await import('../../src/server/services')
const { createUser, startSession } = await import('../../src/server/auth')
const c = await import('../../src/server/handlers/comments')

let db: import('../../src/server/db').Db
const cookie: Record<string, string> = {}
type Handler = (r: Request, x: unknown) => Promise<Response>
const call = async (h: unknown, as: string | null, body?: unknown) => {
  const r = await (h as Handler)(new Request('http://museum.test/api/comments', { method: body ? 'POST' : 'GET', headers: { ...(as ? { cookie: cookie[as] } : {}), 'content-type': 'application/json', host: 'museum.test', origin: 'http://museum.test' }, body: body ? JSON.stringify(body) : undefined }), { params: Promise.resolve({}) })
  return { status: r.status, body: await r.json() }
}

before(async () => {
  db = (await services()).db
  for (const [name, role, emailVerified] of [['verified', 'visitor', true], ['unverified', 'visitor', false], ['curator', 'curator', true]] as const) {
    const u = await createUser(db, `${name}@example.org`, null, role, { manualRole: role, emailVerified }), h = new Headers()
    await startSession(db, h, u.id); cookie[name] = h.get('set-cookie')!.split(';')[0]
  }
})
after(async () => { await db.close(); fs.rmSync(dir, { recursive: true, force: true }) })

for (const [who, waits] of [['verified', true], ['unverified', true], ['curator', false]] as const)
  it(`a line from ${who === 'curator' ? 'a curator appears at once' : `${who === 'verified' ? 'a verified' : 'an unverified'} visitor waits`}`, async () => {
    const line = `Written by ${who}`, sent = await call(c.postComment, who, { body: line })
    assert.equal(sent.status, 201)
    assert.equal(sent.body.pending, waits)
    const seen = JSON.stringify((await call(c.listComments, null)).body)
    assert.equal(seen.includes(line), !waits)
  })
