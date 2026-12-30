/** The rooms' files at the CDN (scripts/deploy/world.mjs): a build stops, and not a visitor, if one of them is missing there or is another. */
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import http from 'node:http'
import type { AddressInfo } from 'node:net'
import os from 'node:os'
import path from 'node:path'
import { after, before, test } from 'node:test'
import zlib from 'node:zlib'
// @ts-expect-error a script without types
import { refused } from '../../scripts/deploy/world.mjs'

const SCRIPT = path.resolve('scripts/deploy/world.mjs'), FILES: Record<string, Buffer> = { 'a.01234567.glb': Buffer.from('shape '.repeat(200)), 'a.01234567.ktx2': Buffer.from('light'), 'b.webp': Buffer.from('picture') }, sha = (b: Buffer) => createHash('sha256').update(b).digest('hex')
const TYPE: Record<string, string> = { glb: 'model/gltf-binary', ktx2: 'image/ktx2', webp: 'image/webp', json: 'application/json' }
const GOOD = () => new Map(Object.entries(FILES).map(([f, b]) => { const br = f.endsWith('.glb'), body = br ? zlib.brotliCompressSync(b) : b; return [f, { body, head: { 'content-type': TYPE[path.extname(f).slice(1)], 'access-control-allow-origin': '*', 'cache-control': 'public, max-age=31536000, immutable', 'content-length': String(body.length), ...(br ? { 'content-encoding': 'br' } : {}) } as Record<string, string> }] }))
const list = (m: ReturnType<typeof GOOD>) => Object.fromEntries(Object.entries(FILES).map(([f, b]) => [f, { sha: sha(b), sent: m.get(f)!.body.length, br: f.endsWith('.glb') }]))
let dir = '', lies = GOOD(), told: object | null = null, cdn: http.Server
before(async () => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'world-')); fs.mkdirSync(path.join(dir, 'public/world'), { recursive: true }); for (const [f, b] of Object.entries({ ...FILES, 'manifest.json': Buffer.from('{}') })) fs.writeFileSync(path.join(dir, 'public/world', f), b)
  cdn = http.createServer((q, r) => { const f = path.posix.basename(q.url!); if (f === 'complete.json') { r.statusCode = told ? 200 : 403; return void r.end(JSON.stringify(told)) } const x = lies.get(f); if (!x) { r.statusCode = 403; return void r.end() } r.writeHead(200, x.head); r.end(q.method === 'HEAD' ? undefined : x.body) }); await new Promise<void>((f) => cdn.listen(0, '127.0.0.1', f))
})
after(() => { cdn.close(); fs.rmSync(dir, { recursive: true, force: true }) })
const run = (what: string, more = {}) => new Promise<{ code: number; said: string; assets: { base?: string; world?: string } }>((ok) => { fs.writeFileSync(path.join(dir, 'assets.json'), '{"base":"x"}'); execFile(process.execPath, [SCRIPT, what], { cwd: dir, env: { ...process.env, S3_PREFIX: 'stone/', WORLD: '', S3_PUBLIC_BASE_URL: `http://127.0.0.1:${(cdn.address() as AddressInfo).port}/`, ...more } }, (e, out, err) => ok({ code: e ? Number(e.code) : 0, said: out + err, assets: JSON.parse(fs.readFileSync(path.join(dir, 'assets.json'), 'utf8')) })) })

test('a build whose rooms are all on the CDN notes their address, and keeps them in the deployment', async () => {
  lies = GOOD(); told = list(lies); const r = await run('build'); assert.equal(r.code, 0, r.said); assert.match(r.assets.world!, /\/stone\/assets\/[0-9a-f]{12}\/world$/); assert.equal(r.assets.base, 'x'); assert.ok(fs.existsSync(path.join(dir, 'public/world/a.01234567.glb'))); const c = await run('check'); assert.equal(c.code, 0, c.said)
})
test('it stops if one is missing, cut short, of another kind, not said to be packed, or not to be read from another address', async () => {
  const bad: [string, (m: ReturnType<typeof GOOD>) => void, RegExp][] = [['missing', (m) => m.delete('b.webp'), /b\.webp: the CDN answers 403/], ['short', (m) => { m.get('b.webp')!.head['content-length'] = '3'; m.get('b.webp')!.body = Buffer.from('pic') }, /b\.webp: 3 bytes lie there, not 7/], ['kind', (m) => { m.get('b.webp')!.head['content-type'] = 'text/html' }, /its type is "text\/html"/], ['packed', (m) => { delete m.get('a.01234567.glb')!.head['content-encoding'] }, /not said to be packed/], ['read', (m) => { delete m.get('a.01234567.ktx2')!.head['access-control-allow-origin'] }, /no other address may read it/]]
  for (const [name, spoil, says] of bad) { const good = GOOD(); told = list(good); lies = GOOD(); spoil(lies); const r = await run('build'); assert.equal(r.code, 1, name); assert.match(r.said, says); assert.match(r.said, /STOPPED/); assert.equal(r.assets.world, undefined) }
})
test('it stops if the release is not closed, or its list names another file; asked to, it builds without the CDN', async () => {
  lies = GOOD(); told = null; let r = await run('build'); assert.equal(r.code, 1); assert.match(r.said, /answers 403 for its complete\.json/); r = await run('build', { WORLD: 'inside' }); assert.equal(r.code, 0); assert.equal(r.assets.world, undefined)
  told = { ...list(lies), 'b.webp': { sha: 'other', sent: 7, br: false } }; r = await run('build'); assert.equal(r.code, 1); assert.match(r.said, /b\.webp: not the same/); r = await run('build', { S3_PUBLIC_BASE_URL: '' }); assert.equal(r.code, 1)
})
test('the comparison after sending reads every file and finds one that is another', async () => {
  told = list(GOOD()); lies = GOOD(); lies.get('b.webp')!.body = Buffer.from('pictur!'); const r = await run('check'); assert.equal(r.code, 1); assert.match(r.said, /b\.webp: another file lies there/); assert.equal((await run('build')).code, 0, 'of the same length: that is what the comparison is for')
})
test('nothing but an addition to this release’s own folder is ever let through', () => {
  const at = 'stone/assets/0123456789ab/'; assert.equal(refused(['cp', 'd', `s3://b/${at}world`, '--no-overwrite'], at), ''); for (const a of [['rm', `s3://b/${at}world`], ['sync', 'd', `s3://b/${at}world`, '--delete'], ['cp', 'd', `s3://b/${at}world`], ['cp', 'd', `s3://b/${at}pieces`, '--no-overwrite'], ['cp', 'd', 's3://b/clay/world', '--no-overwrite'], ['cp', 's3://b/x', `s3://b/${at}world`, '--no-overwrite']]) assert.ok(refused(a, at), a.join(' '))
})
