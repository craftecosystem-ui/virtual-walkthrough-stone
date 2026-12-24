import assert from 'node:assert/strict'
import { execFile, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import http from 'node:http'
import type { AddressInfo } from 'node:net'
import os from 'node:os'
import path from 'node:path'
import { test } from 'node:test'

const SCRIPT = path.resolve('scripts/deploy/pieces.mjs')

/** The step before a build, in a folder of its own with two small sculptures, against a CDN that answers as told. */
async function build(answer: { status: number; body: string } | null, more: Record<string, string> = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pieces-')), asked: string[] = []
  fs.mkdirSync(path.join(dir, 'public/pieces'), { recursive: true }); for (const f of ['a.glb', 'a.far.glb']) fs.writeFileSync(path.join(dir, 'public/pieces', f), f)
  const cdn = http.createServer((q, r) => { asked.push(q.url ?? ''); r.statusCode = answer?.status ?? 404; r.end(answer?.body) }); await new Promise<void>((f) => cdn.listen(0, '127.0.0.1', f))
  const env = { ...process.env, S3_PREFIX: 'stone/', SCULPTURES: '', S3_PUBLIC_BASE_URL: answer ? `http://127.0.0.1:${(cdn.address() as AddressInfo).port}/` : '', ...more }
  try {
    const { code, said } = await new Promise<{ code: number; said: string }>((f) => execFile(process.execPath, [SCRIPT, 'build'], { cwd: dir, env }, (e, out, err) => f({ code: e ? Number(e.code) : 0, said: out + err })))
    const j = path.join(dir, 'assets.json')
    return { code, said, asked, files: fs.existsSync(path.join(dir, 'public/pieces')), assets: fs.existsSync(j) ? (JSON.parse(fs.readFileSync(j, 'utf8')) as { base: string }).base : null }
  } finally { cdn.close(); fs.rmSync(dir, { recursive: true, force: true }) }
}

test('a build whose sculptures are on the CDN leaves them out of the deployment', async () => {
  const r = await build({ status: 200, body: '2\n' }); assert.equal(r.code, 0, r.said); assert.equal(r.files, false)
  assert.match(r.assets ?? '', /\/stone\/assets\/[0-9a-f]{12}$/); assert.match(r.asked[0], /^\/stone\/assets\/[0-9a-f]{12}\/complete\.txt$/)
})
test('a build whose sculptures are not on the CDN stops and says what to do', async () => {
  for (const [answer, why] of [[{ status: 404, body: '' }, /answers 404/], [{ status: 200, body: '1' }, /counts 1 files, here are 2/], [{ status: 503, body: '' }, /answers 503/], [null, /S3_PUBLIC_BASE_URL is not set/]] as const) {
    const r = await build(answer); assert.equal(r.code, 1, r.said); assert.match(r.said, /STOPPED/); assert.match(r.said, why); assert.match(r.said, /pieces\.mjs send/); assert.equal(r.files, true); assert.equal(r.assets, null)
    assert.equal(r.asked.length, answer?.status === 503 ? 3 : answer ? 1 : 0)
  }
})
test('only on request do they go into the deployment', async () => {
  const r = await build({ status: 404, body: '' }, { SCULPTURES: 'inside' }); assert.equal(r.code, 0, r.said); assert.equal(r.files, true); assert.equal(r.assets, null)
})
test('every sculpture of this commit has its five files, each whole and under a name an address can carry', () => {
  // the same rules as `pieces.mjs dry`, which also asks the aws command what it would send
  const all = fs.readdirSync('public/pieces'), ids = new Set(all.filter((f) => f.endsWith('.far.glb')).map((f) => f.slice(0, -8))); assert.ok(ids.size >= 186)
  assert.deepEqual(all.filter((f) => !/^[a-z0-9][a-z0-9-]*(\.(far|full))?\.(glb|steps)$|^[a-z]+\.json$/.test(f)), [])
  for (const id of ids) for (const k of ['.far.glb', '.glb', '.full.glb', '.steps', '.full.steps']) assert.ok(all.includes(id + k), id + k)
  for (const f of all.filter((x) => x.endsWith('.glb'))) { const h = Buffer.alloc(12), d = fs.openSync(`public/pieces/${f}`, 'r'); fs.readSync(d, h, 0, 12, 0); fs.closeSync(d); assert.equal(h.toString('latin1', 0, 4), 'glTF', f); assert.equal(h.readUInt32LE(8), fs.statSync(`public/pieces/${f}`).size, f) }
})
const AWS = spawnSync('aws', ['--version']).status === 0
/** The real copy against a bucket of our own on this machine that, like the real one, refuses a taken name when asked to. */
async function sent(prefix: string, had: (release: string) => Record<string, string>) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'send-')), held = new Map<string, string>(), touched: string[] = []; fs.mkdirSync(path.join(dir, 'public/pieces'), { recursive: true }); for (const f of ['a.glb', 'a.far.glb', 'a.steps']) fs.writeFileSync(path.join(dir, 'public/pieces', f), `new ${f}`)
  const s3 = http.createServer((q, r) => {
    q.resume(); q.on('end', () => {
      const p = (q.url ?? '').split('?')[0]; if (p.startsWith('/cdn/')) { const k = held.get(`/b/${p.slice(5)}`); r.statusCode = k === undefined ? 404 : 200; return r.end(k) }
      if (q.method === 'PUT' && q.headers['if-none-match'] === '*' && held.has(p)) { r.statusCode = 412; return r.end('<?xml version="1.0"?><Error><Code>PreconditionFailed</Code><Message>taken</Message></Error>') }
      touched.push(`${q.method} ${p}`); if (q.method === 'PUT') { held.set(p, p.endsWith('complete.txt') ? '3' : 'new'); r.setHeader('ETag', '"e"') } else r.statusCode = 404
      r.end()
    })
  })
  await new Promise<void>((f) => s3.listen(0, '127.0.0.1', f)); const at = `http://127.0.0.1:${(s3.address() as AddressInfo).port}`
  const env = { ...process.env, AWS_ENDPOINT_URL: at, AWS_ACCESS_KEY_ID: 'x', AWS_SECRET_ACCESS_KEY: 'x', AWS_REGION: 'us-east-1', AWS_EC2_METADATA_DISABLED: 'true', S3_BUCKET: 'b', S3_PREFIX: prefix, S3_PUBLIC_BASE_URL: `${at}/cdn` }, run = (what: string) => new Promise<{ code: number; said: string }>((f) => execFile(process.execPath, [SCRIPT, what], { cwd: dir, env }, (e, out, err) => f({ code: e ? Number(e.code) : 0, said: out + err })))
  try { const release = (await run('name')).said.trim(); for (const [k, v] of Object.entries(had(release))) held.set(k, v); return { ...(await run('send')), held, touched, release } } finally { s3.close(); fs.rmSync(dir, { recursive: true, force: true }) }
}
test('sending sculptures only ever adds: a file that is there stays as it is, and what is missing comes', { skip: !AWS && 'no aws command' }, async () => {
  const r = await sent('stone/', (n) => ({ [`/b/stone/assets/${n}/pieces/a.glb`]: 'in use', '/b/clay/x.glb': 'clay' })), K = `/b/stone/assets/${r.release}/`; assert.equal(r.code, 0, r.said)
  assert.equal(r.held.get(`${K}pieces/a.glb`), 'in use'); assert.equal(r.held.get('/b/clay/x.glb'), 'clay'); assert.deepEqual(r.touched.sort(), ['complete.txt', 'pieces/a.far.glb', 'pieces/a.steps'].map((f) => `PUT ${K}${f}`))
})
test('sending refuses a release that is closed, and every place outside stone/', { skip: !AWS && 'no aws command' }, async () => {
  const closed = await sent('stone/', (n) => ({ [`/b/stone/assets/${n}/complete.txt`]: '2' })); assert.notEqual(closed.code, 0); assert.match(closed.said, /REFUSED/); assert.deepEqual(closed.touched, [])
  for (const p of ['clay/', '', 'stone/../clay/']) { const r = await sent(p, () => ({})); assert.notEqual(r.code, 0, p); assert.deepEqual(r.touched, [], p) }
})
