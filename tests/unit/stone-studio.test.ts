/** The studio end to end on a throwaway SQLite file: real route handlers, real uploads, real sessions. */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { after, before, describe, it } from 'node:test'

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stone-studio-'))
process.env.DB_PATH = path.join(dir, 'stone.sqlite')
process.env.MEDIA_DIR = path.join(dir, 'media')
for (const k of ['DATABASE_URL', 'USE_REMOTE', 'S3_BUCKET', 'VERCEL']) delete process.env[k]

const { services } = await import('../../src/server/services')
const { createUser, startSession } = await import('../../src/server/auth')
const stone = await import('../../src/server/handlers/stone')
const content = await import('../../src/server/handlers/content')
const media = await import('../../src/server/handlers/media')
const ex = await import('../../src/server/handlers/exhibitions')
const { isolationProblem } = await import('../../src/server/isolation')

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- bodies are checked field by field
type Any = any
type Handler = (req: Request, ctx?: Any) => Promise<Response>
let db: import('../../src/server/db').Db
const who: Record<'curator' | 'admin' | 'none', string> = { curator: '', admin: '', none: '' }

async function call(h: unknown, o: { as?: keyof typeof who; method?: string; params?: object; body?: unknown; q?: string; stamp?: string; form?: FormData } = {}) {
  const headers: Record<string, string> = { cookie: who[o.as ?? 'curator'], ...(o.stamp ? { 'x-expected-updated-at': o.stamp } : {}), ...(o.body !== undefined ? { 'content-type': 'application/json' } : {}) }
  const r = await (h as Handler)(new Request(`http://museum.test/x${o.q ?? ''}`, { method: o.method ?? (o.body !== undefined || o.form ? 'POST' : 'GET'), headers, body: o.form ?? (o.body !== undefined ? JSON.stringify(o.body) : undefined) }), { params: Promise.resolve(o.params ?? {}) })
  return { status: r.status, body: (await r.json()) as Any }
}
const studio = async () => (await call(stone.studio)).body
const pub = async (as: keyof typeof who = 'none', q = '') => (await call(stone.publicStone, { as, q })).body
const piece = async (id: string) => (await studio()).pieces.find((p: Any) => p.id === id)
const save = async (id: string, patch: object, o: { as?: keyof typeof who; stamp?: string } = {}) => call(stone.putPiece, { method: 'PUT', params: { id }, body: { ...(await piece(id)), ...patch, id }, ...o })
const publish = async (note = '') => call(stone.publishStone, { body: { digest: (await studio()).digest, note } })
function glb(size = [1, 2, 1]) {
  let s = JSON.stringify({ asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0 }], meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }], accessors: [{ count: 36, componentType: 5126, type: 'VEC3', min: [0, 0, 0], max: size }] }); while (s.length % 4) s += ' '
  const b = Buffer.alloc(20 + s.length); b.writeUInt32LE(0x46546c67, 0); b.writeUInt32LE(2, 4); b.writeUInt32LE(b.length, 8); b.writeUInt32LE(s.length, 12); b.writeUInt32LE(0x4e4f534a, 16); b.write(s, 20)
  return b
}
async function upload(bytes: Buffer, name = 'lion.glb') { const f = new FormData(); f.append('folder', 'models'); f.append('file', new File([new Uint8Array(bytes)], name)); return call(media.uploadMedia, { form: f }) }

before(async () => {
  db = (await services()).db
  for (const role of ['curator', 'admin'] as const) {
    const u = await createUser(db, `${role}@example.org`, null, role, { manualRole: role, emailVerified: true }), h = new Headers()
    await startSession(db, h, u.id); who[role] = h.get('set-cookie')!.split(';')[0]
  }
})
after(async () => { await db.close(); fs.rmSync(dir, { recursive: true, force: true }) })

describe('the studio', () => {
  it('starts from the build’s collection, unpublished, with nothing in the way', async () => {
    const s = await studio()
    assert.ok(s.pieces.length >= 67); assert.equal(s.live, 0); assert.equal(s.broken.length, 0)
    assert.deepEqual(s.problems.filter((p: Any) => p.level === 'block'), [])
    assert.equal((await pub()).source, 'bundled')
    assert.equal(Number((await db.one<{ n: number }>('SELECT COUNT(*) AS n FROM artisans'))!.n), 0, 'no makers of the other museums')
  })
  it('is closed to visitors, and so is the draft', async () => {
    for (const h of [stone.studio, stone.publishStone, stone.putFilm, stone.inspectModel]) assert.equal((await call(h, { as: 'none', ...(h === stone.studio ? {} : { body: {} }) })).status, 401)
    assert.notEqual((await pub('none', '?preview=1')).source, 'draft')
    assert.equal((await pub('curator', '?preview=1')).source, 'draft')
    assert.equal((await call(content.publicContent, { as: 'none' })).body.objects.length, 0, 'the older content route does not leak drafts')
    assert.ok((await call(content.publicContent)).body.objects.length > 0)
  })
  it('shows an edit to visitors only once it is published', async () => {
    assert.equal((await save('durga', { title: 'Durga, Victorious', light: 1.4 })).status, 200)
    const seen = async () => (await pub()).pieces.find((p: Any) => p.id === 'durga').title
    assert.equal(await seen(), 'Durga Slaying Mahisha')
    assert.equal((await studio()).unpublished, true)
    const r = await publish('First opening')
    assert.deepEqual([r.status, r.body.release], [200, 1])
    assert.equal(await seen(), 'Durga, Victorious'); assert.equal((await studio()).unpublished, false)
  })
  it('refuses a stale save and a stale publish', async () => {
    const s = await studio(), stamp = s.stamps.durga.updatedAt
    assert.equal((await save('durga', { text: 'One' }, { stamp })).status, 200)
    assert.equal((await save('durga', { text: 'Two' }, { stamp })).status, 409)
    assert.equal((await call(stone.publishStone, { body: { digest: s.digest } })).status, 409)
  })
  it('names the field when a value is wrong', async () => { const r = await save('durga', { height: 99 }); assert.deepEqual([r.status, r.body.field], [400, 'height']) })
  it('blocks publishing two pieces in one place, and names them', async () => {
    const was = (await piece('shiva')).slot
    await save('shiva', { slot: 'hall-w1' })
    const r = await publish()
    assert.equal(r.status, 422); assert.ok(r.body.problems.some((p: Any) => p.on === 'shiva' && p.field === 'slot'))
    await save('shiva', { slot: was }); assert.equal((await publish()).status, 200)
  })
})

describe('an uploaded sculpture', () => {
  it('goes live only with a licence and a credit, and is measured by the server', async () => {
    const m = (await upload(glb([2, 4, 1]))).body, free = 'hall-ww1'
    const taken = (await studio()).pieces.find((p: Any) => p.slot === free); if (taken) await save(taken.id, { visible: false })
    const put = (o: object) => call(stone.putPiece, { method: 'PUT', params: { id: 'new-lion' }, body: { title: 'New Lion', slot: free, height: 1.4, model: m.url, text: 'A lion.', dims: { w: 9, h: 9, d: 9, triangles: 1, bytes: 1 }, ...o } })
    const a = await put({}); assert.equal(a.status, 200); assert.deepEqual([a.body.piece.dims.w, a.body.piece.dims.h], [2, 4])
    const r = await publish(); assert.equal(r.status, 422); assert.deepEqual(r.body.problems.map((p: Any) => p.field).sort(), ['credit', 'license'])
    await put({ license: 'Workshop', credit: 'The workshop' }); assert.equal((await publish()).status, 200)
    assert.ok((await pub()).pieces.some((p: Any) => p.id === 'new-lion'))
    assert.equal((await call(media.deleteMedia, { method: 'DELETE', params: { id: m.id } })).status, 409, 'a file on show cannot be deleted')
  })
  it('is refused when it is not one of ours, or not a model', async () => {
    const put = (model: string) => call(stone.putPiece, { method: 'PUT', params: { id: 'bad' }, body: { title: 'Bad', height: 1, model } })
    assert.equal((await put('https://example.org/a.glb')).body.field, 'model')
    const junk = (await upload(Buffer.from('not a model at all, just some text'), 'junk.glb')).body
    assert.match((await put(junk.url)).body.error, /not a GLB/)
  })
})

describe('a held piece', () => {
  it('leaves the public museum at once and no release brings it back', async () => {
    const shown = async (id: string) => (await pub()).pieces.some((p: Any) => p.id === id)
    assert.ok(await shown('nandi')); const n = (await studio()).live
    await save('nandi', { held: true }); assert.ok(!(await shown('nandi')))
    assert.equal((await call(stone.restoreRelease, { params: { n: String(n) }, body: { target: 'live' } })).status, 200); assert.ok(!(await shown('nandi')))
    assert.equal((await call(stone.restoreRelease, { params: { n: String(n) }, body: { target: 'draft' } })).status, 200); assert.equal((await piece('nandi')).held, true)
  })
  it('is released only by an admin, with the reason, by any route', async () => {
    const lift = { held: false, material: 'Alabaster', confirmed: true, releaseNote: 'Lab report 114, January 2027' }
    await save('elephant', { held: true, material: '', confirmed: false })
    assert.equal((await save('elephant', { held: false }, { as: 'admin' })).status, 400)
    assert.equal((await save('elephant', lift)).status, 403)
    const generic = await call(content.putContentItem, { method: 'PUT', params: { collection: 'objects', id: 'elephant' }, body: { ...(await piece('elephant')), ...lift } })
    assert.equal(generic.status, 403)
    const disguised = await call(content.putContentItem, { method: 'PUT', params: { collection: 'objects', id: 'elephant' }, body: { id: 'elephant', title: 'x', kind: 'sign' } })
    assert.notEqual(disguised.status, 200)
    assert.equal((await save('elephant', lift, { as: 'admin' })).status, 200); assert.equal((await piece('elephant')).held, undefined)
    await save('elephant', { held: true })
  })
})

describe('releases', () => {
  it('go back under a new number, or into the draft', async () => {
    const before = (await studio()).live
    await save('khachkar', { title: 'Renamed' }); await publish()
    const back = await call(stone.restoreRelease, { params: { n: String(before) }, body: { target: 'live' } })
    assert.deepEqual([back.status, back.body.release, back.body.restoredFrom], [200, before + 2, before])
    assert.equal((await pub()).pieces.find((p: Any) => p.id === 'khachkar').title, 'Khachkar'); assert.equal((await piece('khachkar')).title, 'Renamed')
    await call(stone.restoreRelease, { params: { n: String(before) }, body: { target: 'draft' } }); assert.equal((await piece('khachkar')).title, 'Khachkar')
    await call(stone.restoreRelease, { params: { n: String(before + 2) }, body: { target: 'draft' } }); assert.equal((await studio()).unpublished, false, 'the live release loaded into the draft is no change')
    assert.equal((await call(stone.restoreRelease, { params: { n: '9999' }, body: { target: 'live' } })).status, 404)
  })
  it('survive a reset of the draft and are not copied to a duplicate', async () => {
    const live = (await studio()).live
    assert.equal((await call(content.resetContent, { as: 'admin', body: {} })).status, 200); assert.equal((await studio()).live, live)
    const row = (await call(ex.adminListExhibitions, { as: 'admin' })).body[0]
    const dup = await call(ex.adminDuplicateExhibition, { as: 'admin', params: { id: row.id }, body: { title: 'Second', slug: 'second' } })
    assert.equal(dup.status, 201)
    const s = (await call(stone.studio, { q: '?exhibition=second' })).body; assert.equal(s.live, 0); assert.ok(s.pieces.length >= 67)
    assert.equal((await call(stone.publicStone, { as: 'none', q: '?exhibition=second' })).status, 404)
  })
})

describe('film, opening hour and new pieces', () => {
  it('are published with the rest', async () => {
    const film = (await studio()).film.slice(0, 3).map((s: Any, i: number) => (i ? s : { ...s, say: 'A new first line.' }))
    assert.equal((await call(stone.putFilm, { method: 'PUT', body: { stops: film } })).status, 200)
    assert.equal((await call(stone.putFilm, { method: 'PUT', body: { stops: [film[1], film[0]] } })).body.field, 'film[0].t')
    assert.equal((await call(stone.putOpening, { method: 'PUT', body: { hour: 'gold' } })).status, 200); assert.equal((await call(stone.putOpening, { method: 'PUT', body: { hour: 'noon' } })).status, 400)
    await publish(); const c = await pub(); assert.deepEqual([c.film.length, c.film[0].say, c.opening], [3, 'A new first line.', 'gold'])
  })
  it('adds what a newer build brought, but never what a curator deleted', async () => {
    await call(content.deleteContentItem, { method: 'DELETE', params: { collection: 'objects', id: 'moai' } }); assert.deepEqual((await studio()).newInBuild, [])
    await db.run("DELETE FROM content_items WHERE collection = 'objects' AND id = 'metate' AND exhibition_id = 'stone-mountain'"); await db.run("DELETE FROM content_revisions WHERE item_id = 'metate'")
    assert.deepEqual((await studio()).newInBuild.map((p: Any) => p.id), ['metate']); assert.equal((await call(stone.syncBuild, { body: {} })).body.added, 1); assert.ok(await piece('metate'))
  })
})

describe('this museum’s data stays its own', () => {
  it('refuses every remote setting that was not turned on for it', () => {
    const p = isolationProblem
    assert.equal(p('database', '', '', {}), null)
    assert.match(p('database', 'postgres://shared', '', {})!, /STONE_REMOTE_DB/); assert.match(p('database', '', '', { USE_REMOTE: '1' })!, /USE_REMOTE/)
    assert.match(p('database', 'postgres://x', '', { USE_REMOTE: '1', STONE_REMOTE_DB: 'x' })!, /USE_REMOTE/)
    const own = 'postgres://stone:secret@db.example:5432/stone', named = { STONE_REMOTE_DB: 'stone@db.example:5432/stone' }
    assert.equal(p('database', own, '', named), null); assert.match(p('database', own, '', { STONE_REMOTE_DB: 'allow' })!, /must name/)
    const other = p('database', 'postgres://clay:secret@db.example:5432/clay', '', named)!; assert.match(other, /different/); assert.doesNotMatch(other, /secret/)
    assert.match(p('media', 'bucket', '', {})!, /STONE_REMOTE_MEDIA/); assert.match(p('media', 'bucket', 'clay/', { STONE_REMOTE_MEDIA: 'bucket' })!, /S3_PREFIX/); assert.equal(p('media', 'bucket', 'stone/', { STONE_REMOTE_MEDIA: 'bucket' }), null)
    assert.match(p('database', '', '', {}, 'clay')!, /site/)
  })
})
