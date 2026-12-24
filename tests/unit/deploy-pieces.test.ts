import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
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
