/**
 * The rooms' files (public/world), served from the museum's CDN. They stay in the site's own deployment as well: if the CDN does not answer a visitor, they come from there (src/stone/engine/home.ts).
 *   node scripts/deploy/world.mjs name     the release these files belong to: a hash of their names and contents, and of how they are packed
 *   node scripts/deploy/world.mjs dry      packs them, has the same copy commands say what they would send, and compares. Sends nothing; needs the aws command, but no key and no setting
 *   node scripts/deploy/world.mjs send     copies them to s3://S3_BUCKET/S3_PREFIX assets/<release>/world/, then does `check`, and only then writes complete.json there: from then on the release is closed
 *   node scripts/deploy/world.mjs check    fetches every file as a visitor's browser would and compares its fingerprint, its type and what it is packed with. Needs no key
 *   node scripts/deploy/world.mjs build    before `next build` on Vercel: asks the CDN for every one of these files and notes the address in assets.json, which next.config.ts reads. If one is missing, or is another, the build
 *                                          STOPS and the site that is live stays live. WORLD=inside builds without the CDN all the same
 * Shapes (.glb) are packed once, here, with brotli at its best: the site's host packs them anew for every visitor and brings them five times slower for it. What packing does not make smaller goes as it is.
 * .json files are not sent: they are the lists that name the rest, small, and must be this build's own.
 * Four live museums share the bucket: `send` can only add. Every command goes through refused(), and every copy carries --no-overwrite, with which the bucket itself refuses a name that is taken.
 */
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { promisify } from 'node:util'
import zlib from 'node:zlib'

const DIR = 'public/world', STAGE = '.next/world-to-send', TYPES = { glb: 'model/gltf-binary', ktx2: 'image/ktx2', webp: 'image/webp', bin: 'application/octet-stream' }, YEAR = 'public, max-age=31536000, immutable', RECIPE = 'glb br11 w24'
const ONCE = ['--no-overwrite', '--only-show-errors', '--cache-control', YEAR], sha = (b) => createHash('sha256').update(b).digest('hex'), kind = (f) => path.extname(f).slice(1)
const { S3_BUCKET, S3_PREFIX = '', S3_PUBLIC_BASE_URL = '' } = process.env

/** Every file that is sent, with the fingerprint of what a visitor must get. */
function read() { return new Map((fs.existsSync(DIR) ? fs.readdirSync(DIR).filter((f) => kind(f) !== 'json').sort() : []).map((f) => { const b = fs.readFileSync(path.join(DIR, f)); return [f, { size: b.length, sha: sha(b) }] })) }
export function releaseOf(files) { const h = createHash('sha256').update(RECIPE); for (const [f, x] of files) h.update(`${f}\0${x.sha}\0`); return h.digest('hex').slice(0, 12) }
/** Why this command must not be run, or nothing. `at`: this release's own folder in the bucket. */
export function refused([verb, from, to, ...flags], at) {
  if (verb !== 'cp') return `"${verb}" is not a copy: files are only ever added`
  if (/^s3:/.test(from)) return 'it would copy out of the bucket'
  const key = /^s3:\/\/[^/]+\/(.*)$/.exec(to)?.[1]
  if (!key || !/^stone\/([\w-]+\/)*assets\/[0-9a-f]{12}\/$/.test(at) || !key.startsWith(at) || !/^(world|complete\.json)$/.test(key.slice(at.length))) return `${to} is not inside this release's own folder under stone/`
  if (!flags.includes('--no-overwrite')) return 'it could overwrite a file that is there'
  return ''
}
function copy(from, to, flags, at, dry = false) {
  const a = ['cp', from, to, ...flags, ...ONCE.filter((f) => !dry || f !== '--only-show-errors')], no = refused(a, at); if (no) throw new Error(`REFUSED: aws s3 ${a.slice(0, 3).join(' ')}: ${no}`)
  return spawnSync('aws', ['s3', ...a, ...(dry ? ['--dryrun', '--no-sign-request'] : [])], dry ? { encoding: 'utf8', maxBuffer: 1e8 } : { stdio: 'inherit' })
}
/** So many at once. */
async function each(list, n, f) { const l = [...list]; await Promise.all(Array.from({ length: n }, async () => { while (l.length) await f(l.shift()) })) }
/** Lays the files out as they are sent, a folder for each kind, and adds to each what it weighs on the way. What was packed for this release before is taken again. */
async function stage(files, release) {
  const top = path.join(STAGE, release), squeeze = promisify(zlib.brotliCompress); let n = 0
  await each(files, 4, async ([f, x]) => {
    const b = fs.readFileSync(path.join(DIR, f)), tried = path.join(top, 'tried', f); let z = null
    if (kind(f) === 'glb') { z = fs.existsSync(tried) ? fs.readFileSync(tried) : null; if (z) { try { if (sha(zlib.brotliDecompressSync(z)) !== x.sha) z = null } catch { z = null } }
      if (!z) { z = await squeeze(b, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11, [zlib.constants.BROTLI_PARAM_LGWIN]: 24, [zlib.constants.BROTLI_PARAM_SIZE_HINT]: b.length } }); fs.mkdirSync(path.dirname(tried), { recursive: true }); fs.writeFileSync(tried + '.part', z); fs.renameSync(tried + '.part', tried); if (sha(zlib.brotliDecompressSync(z)) !== x.sha) throw new Error(`${f}: what was packed does not unpack to the same`) }
      if (z.length > b.length * 0.97) z = null; if (process.stdout.isTTY) process.stdout.write(`\rpacked ${++n}   `) }
    x.br = !!z; x.sent = z ? z.length : b.length; const to = path.join(top, z ? 'br' : 'plain', kind(f)); fs.mkdirSync(to, { recursive: true }); fs.writeFileSync(path.join(to, f), z ?? b)
  })
  return ['br', 'plain'].flatMap((how) => Object.keys(TYPES).map((k) => ({ how, k, dir: path.join(top, how, k) }))).filter((g) => fs.existsSync(g.dir)).map((g) => ({ ...g, flags: ['--recursive', '--content-type', TYPES[g.k], ...(g.how === 'br' ? ['--content-encoding', 'br'] : [])] }))
}
const ask = async (u, o = {}) => { let e; for (let k = 0; k < 3; k++) { if (k) await new Promise((ok) => setTimeout(ok, 1000 * k)); try { const r = await fetch(u, { ...o, headers: { origin: 'https://carved-mountain.vercel.app', 'accept-encoding': 'br', ...o.headers } }); if (r.status < 500) return r; e = new Error(`answers ${r.status}`) } catch (x) { e = x } } throw e }
/** What is wrong with the head of an answer: a browser must be let have it, know what it is, and keep it. */
export function askew(f, r, br) {
  const h = (k) => r.headers.get(k) ?? '', out = []
  if (r.status !== 200) return [`${f}: the CDN answers ${r.status}`]
  if (h('content-type').split(';')[0] !== TYPES[kind(f)]) out.push(`${f}: its type is "${h('content-type')}"`)
  if ((h('content-encoding') === 'br') !== br) out.push(`${f}: ${br ? 'not said to be packed' : `said to be packed with "${h('content-encoding')}"`}`)
  if (h('access-control-allow-origin') !== '*') out.push(`${f}: no other address may read it`)
  if (!/immutable/.test(h('cache-control'))) out.push(`${f}: not kept for a year`)
  return out
}
/** All of it, fetched and compared. */
async function compare(files, at, told) {
  const bad = []; let got = 0
  await each(files, 6, async ([f, x]) => { try { const r = await ask(`${at}/${f}`), head = askew(f, r, told ? told[f]?.br : x.br); if (head.length) { bad.push(...head); return } const b = Buffer.from(await r.arrayBuffer()); if (sha(b) !== x.sha) bad.push(`${f}: another file lies there`); else got++ } catch (e) { bad.push(`${f}: ${e.message}`) } })
  return { bad, got }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [what] = process.argv.slice(2), files = read(), release = releaseOf(files), key = `${S3_PREFIX}assets/${release}`, at = `${S3_PUBLIC_BASE_URL.replace(/\/$/, '')}/${key}/world`, own = `${key}/`, mb = (l) => (l.reduce((n, x) => n + x, 0) / 1e6).toFixed(1)
  const complete = async () => { const r = await ask(`${at.slice(0, -6)}/complete.json`); if (r.status !== 200) return { why: `the CDN answers ${r.status} for its complete.json` }; return { told: await r.json() } }
  const matches = (told) => { const names = new Set([...files.keys(), ...Object.keys(told)]); return [...names].filter((f) => told[f]?.sha !== files.get(f)?.sha) }
  if (!files.size) throw new Error(`no files in ${DIR}`)
  if (what === 'name') console.log(release)
  else if (what === 'dry' || what === 'send') {
    if (what === 'send' && (!/^stone\//.test(S3_PREFIX) || !S3_BUCKET || !S3_PUBLIC_BASE_URL)) throw new Error('S3_BUCKET, S3_PREFIX=stone/ and S3_PUBLIC_BASE_URL are needed: other museums share this bucket')
    if (what === 'send') { const c = await complete(); if (c.told) { if (matches(c.told).length) throw new Error(`REFUSED: release ${release} is closed and in use, and holds other files`); console.log(`release ${release}: already on the CDN`); process.exit(0) } }
    const groups = await stage(files, release), odd = [...files.keys()].filter((f) => !/^[a-z0-9][\w.-]*$/i.test(f) || !TYPES[kind(f)]), n = (g) => fs.readdirSync(g.dir)
    if (odd.length) { console.error(`these cannot be sent, their names or kinds are not known: ${odd.join(', ')}`); process.exit(1) }
    if (what === 'dry') {
      const bad = [], sent = new Map(), to = `s3://dry-run/stone/assets/${release}/world`, stone = `stone/assets/${release}/`
      for (const g of groups) { const r = copy(g.dir, to, g.flags, stone, true); if (r.status !== 0) throw new Error(`the aws command: ${r.error?.message ?? r.stderr}`); const l = [...r.stdout.matchAll(/^\(dryrun\) upload: .* to (s3:\S+)\s*$/gm)].map((m) => m[1]); for (const m of l) sent.set(m, (sent.get(m) ?? 0) + 1); console.log(`${String(l.length).padStart(4)} files  ${mb(n(g).map((f) => files.get(f).sent)).padStart(6)} MB  ${TYPES[g.k]}${g.how === 'br' ? `, packed with brotli (${mb(n(g).map((f) => files.get(f).size))} MB unpacked)` : ''}`) }
      for (const f of files.keys()) if (sent.get(`${to}/${f}`) !== 1) bad.push(`${f}: would be sent ${sent.get(`${to}/${f}`) ?? 0} times`)
      if (sent.size !== files.size) bad.push(`${sent.size} would be sent, here are ${files.size}`)
      const mine = `s3://b/${stone}world`, NEVER = [['rm', mine], ['mv', DIR, mine, '--no-overwrite'], ['sync', DIR, mine, '--delete'], ['cp', 's3://b/x', mine, '--no-overwrite'], ['cp', DIR, mine], ['cp', DIR, 's3://b/clay/assets/x/world', '--no-overwrite'], ['cp', DIR, 's3://b/world', '--no-overwrite'], ['cp', DIR, 's3://b/stone/assets/000000000000/world', '--no-overwrite'], ['cp', DIR, `s3://b/${stone}../../other`, '--no-overwrite'], ['cp', DIR, `s3://b/${stone}pieces`, '--no-overwrite']]
      for (const a of NEVER) if (!refused(a, stone)) bad.push(`the guard would let this through: ${a.join(' ')}`)
      for (const p of ['clay/', '', 'stone/../clay/', 'stones/']) if (!refused(['cp', DIR, `s3://b/${p}assets/${release}/world`, '--no-overwrite'], `${p}assets/${release}/`)) bad.push(`the guard would send to "${p}"`)
      console.log(`release ${release}: ${files.size} files, ${mb([...files.values()].map((x) => x.size))} MB, ${mb([...files.values()].map((x) => x.sent))} MB on the way; to <bucket>/${stone}world/. Nothing was sent, and ${NEVER.length + 4} commands that must never run are ${bad.some((b) => /guard/.test(b)) ? 'NOT all' : 'all'} refused`)
      if (bad.length) { console.error(bad.join('\n')); process.exit(1) }
    } else {
      for (const g of groups) if (copy(g.dir, `s3://${S3_BUCKET}/${key}/world`, g.flags, own).status !== 0) { console.error('the copy ended with an error; what is there stays, and the same command goes on from it'); process.exit(1) }
      const { bad, got } = await compare(files, at); if (bad.length) { console.error(`${bad.join('\n')}\nNOT closed: ${got} of ${files.size} files are as they should be. No build uses this release.`); process.exit(1) }
      fs.writeFileSync('complete.json', JSON.stringify(Object.fromEntries([...files].map(([f, x]) => [f, { sha: x.sha, sent: x.sent, br: x.br }])))); const ok = copy('complete.json', `s3://${S3_BUCKET}/${key}/complete.json`, ['--content-type', 'application/json'], own).status === 0; fs.rmSync('complete.json'); if (!ok) process.exit(1)
      console.log(`release ${release}: ${files.size} files sent, fetched again and found the same`)
    }
  } else if (what === 'check') {
    const c = await complete(); if (!c.told) { console.error(`release ${release}: ${c.why}`); process.exit(1) }
    const other = matches(c.told), { bad, got } = await compare(files, at, c.told); bad.push(...other.map((f) => `${f}: not the same on the list`)); if (bad.length) { console.error(bad.join('\n')); process.exit(1) } console.log(`release ${release}: ${got} files, all the same`)
  } else if (what === 'build') {
    let bad
    if (!S3_PUBLIC_BASE_URL) bad = ['S3_PUBLIC_BASE_URL is not set']
    else try { const c = await complete(); if (!c.told) bad = [c.why]; else { bad = matches(c.told).map((f) => `${f}: not the same on the CDN's list`); if (!bad.length) await each(files.keys(), 16, async (f) => { try { const r = await ask(`${at}/${f}`, { method: 'HEAD' }), n = r.headers.get('content-length'); bad.push(...askew(f, r, c.told[f].br)); if (r.status === 200 && Number(n) !== c.told[f].sent) bad.push(`${f}: ${n} bytes lie there, not ${c.told[f].sent}`) } catch (e) { bad.push(`${f}: ${e.message}`) } }) } } catch (e) { bad = [`the CDN does not answer (${e.message})`] }
    const had = fs.existsSync('assets.json') ? JSON.parse(fs.readFileSync('assets.json', 'utf8')) : {}
    if (!bad.length) { fs.writeFileSync('assets.json', JSON.stringify({ ...had, world: at })); console.log(`rooms: from the CDN, release ${release}, ${files.size} files, all there; and in the deployment, for when it does not answer`) }
    else if (process.env.WORLD === 'inside') console.log(`rooms: from the deployment alone, as asked (${bad[0]})`)
    else { console.error(`STOPPED: the rooms of release ${release} are not whole on the CDN:\n${bad.slice(0, 20).join('\n')}\nRun "node scripts/deploy/world.mjs send" first, then build again. The site that is live is not changed.\nTo build without the CDN, set WORLD=inside.`); process.exitCode = 1 }
  } else throw new Error('name, dry, send, check or build')
}
