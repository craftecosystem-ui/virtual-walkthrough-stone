/**
 * This museum's side of Sutradhar (src/museum/sutradhar, src/server/sutradhar.ts): `?review` and signed `?preview`. Nothing of it is
 * there unless it is configured, and the studio's own `?preview=1` stays what it was. Real route handler, throwaway SQLite.
 */
import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { after, before, beforeEach, it } from 'node:test'

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stone-sutradhar-'))
process.env.DB_PATH = path.join(dir, 'museum.sqlite'); process.env.MEDIA_DIR = path.join(dir, 'media')
const OURS = ['SUTRADHAR_PREVIEW_SECRET', 'NEXT_PUBLIC_SUTRADHAR_ORIGIN', 'SUTRADHAR_URL']
for (const k of ['DATABASE_URL', 'USE_REMOTE', 'S3_BUCKET', 'VERCEL', ...OURS]) delete process.env[k]
const { SITE } = await import('../../src/site'), { services } = await import('../../src/server/services'), { publicStone } = await import('../../src/server/handlers/stone')
const { defaultExhibitionRow } = await import('../../src/server/contentStore'), { officeAround, switchesOf } = await import('../../src/museum/sutradhar/switches'), page = await import('../../src/museum/sutradhar/page')
const { readContent } = await import('../../src/stone/content/load'), config = (await import('../../next.config')).default

type Rec = Record<string, unknown>
type Doc = Rec & { pieces: (Rec & { id: string })[]; film: Rec[]; texts: Rec | null; preview?: string }
const SECRET = 'a-secret-only-for-this-test-0123456789', ORIGIN = 'https://sutradhar.example.org', db = (await services()).db, EX = (await defaultExhibitionRow(db))!.id
const ask = (q = '') => publicStone(new Request(`http://museum.test/api/stone/content${q}`)), get = async (q = '') => (await (await ask(q)).json()) as Doc
const sign = (p: Rec, secret = SECRET) => { const b = Buffer.from(JSON.stringify(p)).toString('base64url'); return `v1.${b}.${createHmac('sha256', secret).update(`sutradhar-preview.v1.${b}`).digest('base64url')}` }
const soon = () => Math.floor(Date.now() / 1000) + 600, good = () => `?preview=${sign({ m: SITE.id, e: EX, exp: soon() })}`
const change = (type: string, item: string, at: string, value: unknown, op = 'set', state = 'draft', museum: string = SITE.id) => db.run('INSERT INTO sd_changes (museum, exhibition, type, item, path, after, op, state) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)', [museum, EX, type, item, at, JSON.stringify(value ?? null), op, state])
before(async () => { await db.run('CREATE TABLE sd_changes (id INTEGER PRIMARY KEY, museum TEXT, exhibition TEXT, type TEXT, item TEXT, path TEXT, after TEXT, op TEXT, state TEXT)') })
beforeEach(async () => { for (const k of OURS) delete process.env[k]; await db.run('DELETE FROM sd_changes') })
after(async () => { await db.close(); fs.rmSync(dir, { recursive: true, force: true }) })

it('is not there unless it is configured', async () => {
  await change('introduction', 'introduction', 'title', 'A draft')
  const whole = async (q: string) => { const r = await ask(q); return [r.status, [...r.headers].sort(), await r.text()] }, was = await whole('')
  const asked: string[] = [], query = db.query; db.query = ((sql: string, p?: never) => (asked.push(sql), query.call(db, sql, p))) as typeof db.query
  try { for (const q of ['?review', good(), '?preview=1', '?preview=x']) assert.deepEqual(await whole(q), was, q) } finally { db.query = query }
  assert.ok(asked.length); assert.ok(!asked.some((s) => /sd_/.test(s)))
  for (const o of [undefined, '', '*', ORIGIN + '/', 'http://sutradhar.example.org']) assert.equal(switchesOf(o, '?review&preview=v1.a.b', true), null, String(o))
  assert.equal(switchesOf(ORIGIN, '', true), null); assert.equal(switchesOf(ORIGIN, '?preview=1', true), null); assert.equal(switchesOf(ORIGIN, '?review', false), null)
  assert.deepEqual(switchesOf(ORIGIN, '?review&preview=v1.a.b', true), { origin: ORIGIN, review: true, preview: 'v1.a.b' })
  assert.equal(officeAround({ parent: { location: { origin: 'https://m.org', pathname: '/admin' } }, location: { origin: 'https://m.org' } } as never, '/sutradhar'), false)
  const heads = await config.headers!(); assert.ok(!heads.some((h) => h.source.startsWith('/gallery'))); process.env.NEXT_PUBLIC_SUTRADHAR_ORIGIN = ORIGIN
  const now = await config.headers!(); assert.deepEqual(now.filter((h) => !h.source.startsWith('/gallery')), heads); assert.equal(now.find((h) => h.source === '/gallery/:path*')!.headers[0].value, `frame-ancestors 'self' ${ORIGIN}`)
})
it('shows drafts to a signed link, over what is on show, and keeps nothing', async () => {
  process.env.SUTRADHAR_PREVIEW_SECRET = SECRET
  const was = await get(), [a, b, c] = was.pieces
  await change('sculptures', a.id, 'title', 'Another title'); await change('sculptures', a.id, 'title', 'Not decided', 'set', 'proposed'); await change('sculptures', a.id, 'title', 'Elsewhere', 'set', 'draft', 'elsewhere')
  await change('sculptures', b.id, '', null, 'delete'); await change('sculptures', c.id, 'visible', false); await change('introduction', 'introduction', 'title', 'A draft title'); await change('opening', 'opening', 'hour', 'night'); await change('film', 'film', 'stops[0].say', 'Said anew')
  const r = await ask(good()), d = (await r.json()) as Doc
  assert.equal(d.preview, 'drafts'); assert.equal(r.headers.get('cache-control'), 'no-store')
  assert.equal(d.pieces.find((p) => p.id === a.id)!.title, 'Another title'); assert.equal(d.pieces.length, was.pieces.length - 2); assert.ok(!d.pieces.some((p) => p.id === b.id || p.id === c.id))
  assert.deepEqual(d.pieces.slice(1), was.pieces.slice(3)); assert.equal(d.texts!.title, 'A draft title'); assert.equal(d.opening, 'night'); assert.equal(d.film[0].say, 'Said anew')
  const page2 = readContent(d); assert.equal(page2!.source, 'draft'); assert.equal(page2!.pieces.length, d.pieces.length)
  for (const t of [sign({ m: 'clay', e: EX, exp: soon() }), sign({ m: SITE.id, e: 'x', exp: soon() }), sign({ m: SITE.id, e: EX, exp: soon() - 700 }), sign({ m: SITE.id, e: EX, exp: soon() + 86400 }), sign({ m: SITE.id, e: EX, exp: soon() }, SECRET + 'x'), 'v1.a.b']) assert.deepEqual(await get(`?preview=${t}`), { ...was, preview: 'ended' })
  assert.deepEqual(await get('?preview=1'), was, 'the studio’s own switch, by somebody who is not signed in'); assert.deepEqual(await get(), was)
})
it('says where one stands and looks, and hands the signed link on', async () => {
  const cam = (yaw: number) => { const s = Math.sin((yaw * Math.PI) / 180), k = Math.cos((yaw * Math.PI) / 180); return { matrixWorld: { elements: [k, 0, s, 0, 0, 1, 0, 0, -s, 0, k, 0, 0, 0, 0, 1] } } }
  const eng = (yaw: number) => ({ camera: cam(yaw), visitor: { pos: { x: 1.234, y: 8, z: -3 }, marks: null } }) as never, s = { phase: 'walk', zone: 'court', hour: 'gold', tier: 'high', open: 'nandi' } as const
  for (const yaw of [0, 90, 180, 270]) assert.equal(page.viewOf(eng(yaw), s)!.look.yawDeg, yaw)
  assert.deepEqual(page.viewOf(eng(90), s), { room: 'court', place: [1.23, 8, -3], look: { yawDeg: 90, pitchDeg: 0 }, hour: 'gold', quality: 'high', record: { type: 'sculptures', id: 'nandi' }, picture: null })
  assert.equal(page.viewOf(null, s), null); assert.equal(page.viewOf(eng(0), { ...s, phase: 'loading' }), null)
  const asked: string[] = [], g = globalThis as Rec, words: string[] = [], el = () => ({ style: {}, setAttribute() {}, append() {}, prepend(x: { textContent: string }) { words.push(x.textContent) } })
  g.document = { createElement: el, body: { append() {} } }
  try { await page.asking({ origin: ORIGIN, review: false, preview: 'v1.a.b' }, async (u) => { asked.push(String(u)); return new Response('{"preview":"ended"}') })('/api/stone/content?exhibition=x') } finally { delete g.document }
  assert.deepEqual(asked, ['/api/stone/content?exhibition=x&preview=v1.a.b']); assert.match(words[0], /cannot be shown/)
})
it('leaves Escape to the museum while something of it is open, and not for a panel that is closed but in the page', async () => {
  const { holdsEscape } = await import('../../src/museum/sutradhar/page')
  const el = (closed: boolean, shown = true) => ({ closest: () => (closed ? {} : null), getClientRects: () => (shown ? [1] : []) })
  const d = (l: object[], more = {}) => ({ querySelectorAll: () => l, ...more }) as unknown as Document
  assert.equal(holdsEscape(d([el(true)])), false)
  assert.equal(holdsEscape(d([el(false, false)])), false)
  assert.equal(holdsEscape(d([el(true), el(false)])), true)
  assert.equal(holdsEscape(d([], { pointerLockElement: {} })), true)
})
