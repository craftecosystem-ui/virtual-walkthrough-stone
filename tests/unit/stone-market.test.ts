/** The Bazaar end to end on a throwaway SQLite file: real handlers, real sessions, nothing mocked. */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { after, before, describe, it } from 'node:test'

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stone-market-'))
process.env.DB_PATH = path.join(dir, 'stone.sqlite')
process.env.MEDIA_DIR = path.join(dir, 'media')
for (const k of ['DATABASE_URL', 'USE_REMOTE', 'S3_BUCKET', 'VERCEL']) delete process.env[k]
// on GitHub the same tests run again on a real Postgres, which is stricter than SQLite (deploy.yml, test-postgres)
if (process.env.TEST_DATABASE_URL) Object.assign(process.env, { DATABASE_URL: process.env.TEST_DATABASE_URL, STONE_REMOTE_DB: 'postgres@localhost:5432/postgres' })

const { services } = await import('../../src/server/services')
const { createUser, startSession } = await import('../../src/server/auth')
const { upsertArtisan } = await import('../../src/server/artisanSeed')
const m = await import('../../src/server/handlers/market')
const stone = await import('../../src/server/handlers/stone')
const media = await import('../../src/server/handlers/media')
const { PIECES } = await import('../../src/stone/world/collection')
const { pieceRefusal } = await import('../../src/stone/market/rules')
const { seedListings } = await import('../../src/stone/market/seed')

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- bodies are checked field by field
type Any = any
let db: import('../../src/server/db').Db, visitor = 0
const who: Record<'curator' | 'visitor' | 'none', string> = { curator: '', visitor: '', none: '' }
async function raw(h: unknown, o: { as?: keyof typeof who; method?: string; params?: object; body?: unknown; q?: string; stamp?: string; ip?: string } = {}) {
  const headers: Record<string, string> = { cookie: who[o.as ?? 'curator'], 'x-forwarded-for': o.ip ?? `10.0.${visitor >> 8}.${visitor++ & 255}`, ...(o.stamp ? { 'x-expected-updated-at': o.stamp } : {}), ...(o.body !== undefined ? { 'content-type': 'application/json' } : {}) }
  return (h as (r: Request, c: Any) => Promise<Response>)(new Request(`http://museum.test/x${o.q ?? ''}`, { method: o.method ?? (o.body !== undefined ? 'POST' : 'GET'), headers, body: o.body === undefined ? undefined : JSON.stringify(o.body) }), { params: Promise.resolve(o.params ?? {}) })
}
const call = async (...a: Parameters<typeof raw>) => { const r = await raw(...a); return { status: r.status, body: (await r.json()) as Any } }
const pub = async (): Promise<Any[]> => (await call(m.publicMarket, { as: 'none' })).body.listings
const base = { title: 'A Bowl', description: 'A bowl.', category: 'vessel', photos: [], material: '', size: '', confirmed: false, availability: 'ask', leadTime: '' }
const save = (id: string, o: object = {}, stamp?: string) => call(m.putListing, { method: 'PUT', params: { id }, body: { ...base, ...o }, stamp })
const act = (id: string, action: string, stamp?: string) => call(m.setListingState, { params: { id }, body: { action }, stamp })
const hello = { purpose: 'ask', name: 'Test Visitor', email: 'visitor@example.org', phone: '', message: 'Is this for sale?', items: [], consent: true }
const send = (o: object = {}, ip?: string) => call(m.sendEnquiry, { as: 'none', body: { ...hello, ...o }, ip })
const inbox = async (): Promise<Any[]> => (await call(m.listEnquiries)).body.enquiries

before(async () => {
  db = (await services()).db
  for (const role of ['curator', 'visitor'] as const) {
    const u = await createUser(db, `${role}@example.org`, null, role, { manualRole: role, emailVerified: true }), h = new Headers()
    await startSession(db, h, u.id); who[role] = h.get('set-cookie')!.split(';')[0]
  }
})
after(async () => { await db.close(); fs.rmSync(dir, { recursive: true, force: true }) })

describe('the opening stock', () => {
  it('is the workshop’s own pieces and claims nothing', async () => {
    const list = await pub(), own = PIECES.filter((p) => p.license === 'Workshop' && !p.held).map((p) => p.id)
    assert.deepEqual(list.map((l) => l.id), own); assert.ok(own.length === 15)
    for (const l of list) { assert.ok(l.price.minor > 0 && l.guide === true && !l.payNow); assert.equal(l.maker, undefined); assert.deepEqual([l.availability, l.material, l.size, l.leadTime], ['ask', '', '', '']); assert.ok(l.model.src) }
  })
  it('never offers a held piece or a museum’s scan', () => {
    const ids = new Set(seedListings().map((l) => l.id))
    for (const p of PIECES) if (p.held || p.license !== 'Workshop') { assert.ok(!ids.has(p.id), p.id); assert.ok(pieceRefusal(p.id, p as Any), p.id) }
    for (const id of ['elephant', 'owl', 'peacock']) assert.ok(ids.has(id)); for (const id of ['senenmut', 'amenhotep', 'amun-horemheb']) assert.ok(!ids.has(id))
  })
})

describe('what may be listed', () => {
  it('refuses every museum’s piece, whatever the draft says', async () => {
    for (const piece of ['amenhotep', 'senenmut', 'nandi', 'gudea', 'no-such-piece']) {
      const r = await save('try', { piece })
      assert.deepEqual([r.status, r.body.field], [400, 'piece'], piece)
    }
    assert.equal((await call(m.studioMarket)).body.pieces.some((p: Any) => ['amenhotep', 'nandi'].includes(p.id)), false)
  })
  it('is not fooled by relabelling a museum’s scan, or by a copy that uses its model', async () => {
    const pieces = (await call(stone.studio)).body.pieces, nandi = pieces.find((p: Any) => p.id === 'nandi')
    const put = (id: string, body: object) => call(stone.putPiece, { method: 'PUT', params: { id }, body })
    assert.equal((await put('nandi', { ...nandi, license: 'Workshop' })).status, 200); assert.equal((await save('try', { piece: 'nandi' })).status, 400)
    await put('nandi', nandi)
    assert.equal((await put('bull-copy', { ...nandi, id: 'bull-copy', license: 'Workshop', visible: false })).status, 200); assert.equal((await save('try', { piece: 'bull-copy' })).status, 400)
  })
  it('keeps a held piece out, and one said to be ivory', () => { const p = PIECES.find((x) => x.id === 'owl')!; assert.equal(pieceRefusal('owl', p as Any), null); assert.ok(pieceRefusal('owl', { ...p, held: true } as Any)); assert.ok(pieceRefusal('owl', { ...p, material: 'Ivory' } as Any)); assert.ok(pieceRefusal('owl', { ...p, title: 'Ivory Owl' } as Any)) })
  it('takes a listing down the moment its piece is held', async () => {
    const durga = (await call(stone.studio)).body.pieces.find((p: Any) => p.id === 'durga')
    await call(stone.putPiece, { method: 'PUT', params: { id: 'durga' }, body: { ...durga, held: true } })
    assert.ok(!(await pub()).some((l) => l.id === 'durga'))
    assert.deepEqual([(await send({ purpose: 'buy', items: [{ id: 'durga', qty: 1 }] })).body.gone], [['durga']])
    assert.equal((await act('durga', 'publish')).status, 400)
  })
  it('refuses ivory in words, materials that are not stone, and photographs from elsewhere', async () => {
    for (const [o, field] of [[{ title: 'Ivory Owl' }, 'title'], [{ description: 'Carved in ivory.' }, 'description'], [{ material: 'Bone' }, 'material'], [{ photos: [{ src: 'https://example.org/a.jpg', alt: 'x' }] }, 'photos[0]'], [{ photos: [{ src: '/media/../secret.jpg', alt: 'x' }] }, 'photos[0]'], [{ price: { minor: 10.5, currency: 'INR' } }, 'price'], [{ price: { minor: 0, currency: 'INR' } }, 'price'], [{ maker: 'nobody' }, 'maker']] as const) { const r = await save('try', o); assert.deepEqual([r.status, r.body.field], [400, field], JSON.stringify(o)) }
    for (const id of ['basket', 'commission', 'Big Id']) assert.equal((await save(id)).status, 400)
  })
})

describe('the studio', () => {
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64')
  it('is closed to everyone but curators', async () => {
    const all: [unknown, object][] = [[m.studioMarket, {}], [m.putListing, { method: 'PUT', params: { id: 'x' }, body: {} }], [m.setListingState, { params: { id: 'x' }, body: {} }], [m.listingHistory, { params: { id: 'x' } }], [m.orderListings, { body: {} }], [m.listEnquiries, {}], [m.exportEnquiries, {}], [m.patchEnquiry, { params: { id: 'x' }, body: {} }], [m.deleteEnquiry, { method: 'DELETE', params: { id: 'x' } }]]
    for (const [h, o] of all) { assert.equal((await call(h, { ...o, as: 'none' })).status, 401); assert.equal((await call(h, { ...o, as: 'visitor' })).status, 403) }
  })
  it('keeps a draft private until it is complete and published, and an edit private until published again', async () => {
    const f = new FormData(); f.append('folder', 'artworks'); f.append('file', new File([new Uint8Array(png)], 'bowl.png', { type: 'image/png' }))
    const up: Any = await (await (media.uploadMedia as Any)(new Request('http://museum.test/x', { method: 'POST', headers: { cookie: who.curator }, body: f }), { params: Promise.resolve({}) })).json()
    const seen = async () => (await pub()).find((l) => l.id === 'bowl'), photos = [{ src: up.url, alt: 'A bowl on a table' }]
    assert.equal((await save('bowl', {}, 'new')).status, 200); assert.equal(await seen(), undefined)
    assert.equal((await act('bowl', 'publish')).status, 422)
    assert.deepEqual((await save('bowl', { photos, material: 'Soapstone' })).body.error, undefined)
    assert.deepEqual((await act('bowl', 'publish')).body.field, 'confirmed', 'an unconfirmed material cannot be published')
    await save('bowl', { photos, material: 'Soapstone', confirmed: true, price: { minor: 125050, currency: 'INR' } })
    assert.equal((await act('bowl', 'publish')).status, 200); assert.deepEqual([(await seen()).material, (await seen()).price.minor], ['Soapstone', 125050])
    const r = await save('bowl', { photos, title: 'A Better Bowl' }); assert.deepEqual([r.body.live, r.body.changed], [true, true]); assert.equal((await seen()).title, 'A Bowl')
    assert.ok((await call(m.listingHistory, { params: { id: 'bowl' } })).body.revisions.length >= 5)
  })
  it('refuses a stale save, and a second listing at one address', async () => {
    const a = await save('jar', {}, 'new'); assert.equal((await save('jar', { title: 'One' }, a.body.updatedAt)).status, 200)
    const late = await save('jar', { title: 'Two' }, a.body.updatedAt); assert.deepEqual([late.status, late.body.error, late.body.current.title], [409, 'conflict', 'One'])
    assert.equal((await save('jar', {}, 'new')).status, 409); assert.equal((await act('jar', 'archive', a.body.updatedAt)).status, 409)
  })
  it('archives, and orders', async () => {
    assert.equal((await act('krishna', 'archive')).status, 200); assert.ok(!(await pub()).some((l) => l.id === 'krishna'))
    assert.equal((await save('krishna')).status, 409); assert.equal((await act('krishna', 'publish')).status, 409)
    await call(m.orderListings, { method: 'PUT', body: { ids: ['shiva', 'bowl'] } }); assert.deepEqual((await pub()).slice(0, 2).map((l) => l.id), ['shiva', 'bowl'])
  })
  it('names a maker only when the profile is real', async () => {
    const v = { name: 'Stand-in', cluster: '', craft: '', bio: '', portrait: '', contact: '', website: '', shop_url: '', commission_url: '', verified: 0, placeholder: 1, sort: 0 }
    await upsertArtisan(db, 'someone', v); await save('shiva', { piece: 'shiva', category: 'sculpture', maker: 'someone' }); await act('shiva', 'publish')
    const seen = async () => (await pub()).find((l) => l.id === 'shiva').maker
    assert.equal(await seen(), undefined); await upsertArtisan(db, 'someone', { ...v, name: 'A Test Name', placeholder: 0 }); assert.equal((await seen()).name, 'A Test Name')
  })
})

describe('an enquiry', () => {
  it('needs a name, one way to answer, and consent', async () => {
    for (const [o, field] of [[{ name: ' ' }, 'name'], [{ email: '' }, 'email'], [{ email: 'nonsense' }, 'email'], [{ email: '', phone: '12' }, 'phone'], [{ consent: false }, 'consent'], [{ message: '' }, 'message'], [{ message: 'x'.repeat(2001) }, 'message'], [{ purpose: 'buy' }, 'items'], [{ purpose: 'give' }, 'purpose'], [{ items: [{ id: 'shiva', qty: 0 }] }, 'items'], [{ purpose: 'commission', wish: { kind: 'figure', stone: 'marble', finish: 'smooth', height: 900, inscription: '' } }, 'wish.height']] as const) { const r = await send(o); assert.deepEqual([r.status, r.body.field], [400, field], JSON.stringify(o)) }
    assert.equal((await send({ email: '', phone: '+44 20 7946 0000' })).status, 201)
  })
  it('stores what the server knows, not what the browser claims', async () => {
    const r = await send({ purpose: 'buy', message: '', items: [{ id: 'bowl', qty: 2, title: 'Free Bowl', price: { minor: 1, currency: 'INR' } }, { id: 'bowl', qty: 1 }] })
    assert.equal(r.status, 201); assert.match(r.body.ref, /^CM-[2-9A-Z]{6}$/); assert.deepEqual(r.body.next, { kind: 'reply' }); assert.deepEqual(Object.keys(r.body).sort(), ['next', 'ref'])
    const e = (await inbox()).find((x) => x.ref === r.body.ref); assert.deepEqual(e.items, [{ id: 'bowl', title: 'A Bowl', qty: 3, price: { minor: 125050, currency: 'INR' } }]); assert.equal(e.state, 'new')
  })
  it('cannot buy what is sold, but can ask about it', async () => {
    await save('ganesha-red', { piece: 'ganesha-red', category: 'sculpture', availability: 'sold' }); await act('ganesha-red', 'publish')
    const items = [{ id: 'ganesha-red', qty: 1 }]; assert.equal((await send({ purpose: 'buy', items })).status, 400); assert.equal((await send({ items })).status, 201)
  })
  it('keeps nothing from a robot, and stops a flood and an oversized body', async () => {
    const n = (await inbox()).length; assert.equal((await send({ website: 'http://spam.example' })).status, 201); assert.equal((await inbox()).length, n)
    const codes: number[] = []; for (let i = 0; i < 6; i++) codes.push((await send({}, '10.9.9.9')).status); assert.deepEqual(codes, [201, 201, 201, 201, 201, 429])
    assert.equal((await send({ message: 'x'.repeat(20_000) })).status, 413)
  })
  it('is answered, noted, exported safely, and deleted for good, leaving no personal data in the log', async () => {
    const { ref } = (await send({ name: '=HYPERLINK("http://x")', email: 'secret@example.org', message: 'Line one\nwith "quotes"' })).body, e = (await inbox()).find((x) => x.ref === ref)
    const p = (o: object, stamp?: string) => call(m.patchEnquiry, { method: 'PATCH', params: { id: e.id }, body: o, stamp })
    const a = await p({ state: 'answered', note: 'Rang back' }, e.updatedAt); assert.deepEqual([a.status, a.body.state, a.body.note], [200, 'answered', 'Rang back'])
    assert.equal((await p({ state: 'closed' }, e.updatedAt)).status, 409); assert.equal((await p({ state: 'lost' })).status, 400)
    const res = await raw(m.exportEnquiries), csv = await res.text(); assert.equal(res.headers.get('cache-control'), 'no-store'); assert.ok(csv.includes(`"'=HYPERLINK(""http://x"")"`)); assert.ok(csv.includes('with ""quotes""'))
    assert.equal((await call(m.deleteEnquiry, { method: 'DELETE', params: { id: e.id } })).status, 200); assert.ok(!(await inbox()).some((x) => x.id === e.id))
    const log = JSON.stringify(await db.query('SELECT * FROM audit_log')); assert.ok(log.includes(ref)); for (const s of ['secret@example.org', 'HYPERLINK', 'Rang back', 'visitor@example.org\\",']) assert.ok(!log.includes(s), s)
  })
})
