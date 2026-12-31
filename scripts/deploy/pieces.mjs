/**
 * The sculptures (public/pieces, more than a gigabyte) are served from the museum's CDN, not from the site's own deployment.
 *   node scripts/deploy/pieces.mjs name     the release these files belong to: a hash of their names and contents
 *   node scripts/deploy/pieces.mjs send     copies them to s3://S3_BUCKET/S3_PREFIX assets/<release>/ (GitHub Actions)
 *   node scripts/deploy/pieces.mjs dry      sends nothing: looks into every file, has the same copy commands say what they would send, and compares; needs
 *                                           the aws command, but no key and no setting
 *   node scripts/deploy/pieces.mjs build    before `next build` on Vercel: leaves the files out of the deployment and writes
 *                                           assets.json, which next.config.ts reads. If the CDN does not hold this release the build
 *                                           STOPS: well over a gigabyte would go into the deployment. The site that is live stays
 *                                           live. SCULPTURES=inside puts them in all the same
 * A release never changes once it is complete, so its files can be cached for ever and an older deployment keeps working.
 * Two live museums share the bucket: `send` can only add. Every command goes through allowed(), which refuses anything but a copy of new files
 * into stone/…assets/<release>/, and every copy carries --no-overwrite, with which the bucket itself refuses a name that is taken.
 */
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { spare } from './spare.mjs'

const DIR = 'public/pieces', files = fs.existsSync(DIR) ? fs.readdirSync(DIR, { recursive: true }).map(String).filter((f) => fs.statSync(path.join(DIR, f)).isFile()).sort() : []
const h = createHash('sha256'); for (const f of files) h.update(`${f.replace(/\\/g, '/')}\0`).update(createHash('sha256').update(fs.readFileSync(path.join(DIR, f))).digest())
const release = h.digest('hex').slice(0, 12), { S3_BUCKET, S3_PREFIX = '', S3_PUBLIC_BASE_URL = '' } = process.env, key = `${S3_PREFIX}assets/${release}`, base = `${S3_PUBLIC_BASE_URL.replace(/\/$/, '')}/${key}`
/** Nothing if this release is complete on the CDN, else why not. A CDN that does not answer is asked three times. */
const lacking = async () => {
  if (!S3_PUBLIC_BASE_URL) return 'S3_PUBLIC_BASE_URL is not set'
  let why = ''
  for (let k = 0; k < 3; k++) {
    if (k) await new Promise((f) => setTimeout(f, 1500))
    try {
      const r = await fetch(`${base}/complete.txt`), n = (await r.text()).trim()
      if (r.ok) return n === String(files.length) ? '' : `the CDN counts ${n.slice(0, 20)} files, here are ${files.length}`
      why = `the CDN answers ${r.status} for its complete.txt`; if (r.status < 500) break
    } catch { why = 'the CDN does not answer' }
  }
  return why
}
const ONCE = ['--no-overwrite', '--only-show-errors', '--cache-control', 'public, max-age=31536000, immutable']
/** Why this command must not be run, or nothing. */
export function refused([verb, from, to, ...flags], at = `${S3_PREFIX}assets/${release}/`) {
  if (verb !== 'cp') return `"${verb}" is not a copy: files are only ever added`
  if (/^s3:/.test(from)) return 'it would copy out of the bucket'
  const key = /^s3:\/\/[^/]+\/(.*)$/.exec(to)?.[1]
  if (!key || !/^stone\/([\w-]+\/)*assets\/[0-9a-f]{12}\/$/.test(at) || !key.startsWith(at) || !/^(pieces|complete\.txt)$/.test(key.slice(at.length))) return `${to} is not inside this release's own folder under stone/`
  if (!flags.includes('--no-overwrite')) return 'it could overwrite a file that is there'
  return ''
}
/** Runs a copy, or with `dry` has the aws command only say what it would do. */
function copy(from, to, flags, dry = false) {
  const a = ['cp', from, to, ...flags, ...ONCE.filter((f) => !dry || f !== '--only-show-errors')], no = refused(a, dry ? `stone/assets/${release}/` : undefined); if (no) throw new Error(`REFUSED: aws s3 ${a.slice(0, 3).join(' ')}: ${no}`)
  return spawnSync('aws', ['s3', ...a, ...(dry ? ['--dryrun', '--no-sign-request'] : [])], dry ? { encoding: 'utf8', maxBuffer: 1e8 } : { stdio: 'inherit' })
}
/** The two copies a release is sent with: the models with their type, then everything else. */
const COPIES = [['--exclude', '*', '--include', '*.glb', '--content-type', 'model/gltf-binary'], ['--exclude', '*.glb']]
/** What is wrong with a file, or nothing: a model must be whole, have its three grades and the coarser faces of two of them, and every name must do for an address. */
function wrong(f) {
  const b = fs.readFileSync(path.join(DIR, f)), id = f.replace(/\..*$/, ''), out = []
  if (!/^[a-z0-9][a-z0-9-]*(\.(far|full))?\.(glb|steps)$|^[a-z]+\.json$/.test(f)) out.push('its name is not one of a sculpture')
  if (f.endsWith('.glb') && (b.length < 20 || b.toString('latin1', 0, 4) !== 'glTF' || b.readUInt32LE(8) !== b.length)) out.push('not a whole GLB')
  else if (f.endsWith('.json')) { try { JSON.parse(b.toString()) } catch { out.push('not JSON') } } else if (!b.length) out.push('empty')
  if (b.length > 100e6) out.push('over the 100 MB that GitHub takes')
  if (!f.endsWith('.json')) for (const k of ['.far.glb', '.glb', '.full.glb', '.steps', '.full.steps']) if (!files.includes(id + k)) out.push(`${id}${k} is missing`)
  return out
}
const [what] = process.argv.slice(2)
if (what === 'name') console.log(release)
else if (what === 'send') {
  if (!/^stone\//.test(S3_PREFIX) || !S3_BUCKET) throw new Error('S3_BUCKET and S3_PREFIX=stone/ are needed: other museums share this bucket')
  const why = await lacking()
  if (!why) console.log(`release ${release}: already on the CDN`)
  else if (/counts/.test(why)) throw new Error(`REFUSED: release ${release} is closed and in use, and ${why}`)
  else {
    const send = (...a) => { if (copy(...a).status !== 0) process.exit(1) }
    for (const c of COPIES) send(DIR, `s3://${S3_BUCKET}/${key}/pieces`, ['--recursive', ...c])
    fs.writeFileSync('complete.txt', String(files.length)); send('complete.txt', `s3://${S3_BUCKET}/${key}/complete.txt`, []); fs.rmSync('complete.txt')
    console.log(`release ${release}: ${files.length} files sent`)
  }
} else if (what === 'dry') {
  const bad = files.flatMap((f) => wrong(f.replace(/\\/g, '/')).map((w) => `${f}: ${w}`)), sent = new Map(), to = `s3://dry-run/stone/assets/${release}/pieces`
  for (const c of COPIES) {
    const r = copy(DIR, to, ['--recursive', ...c], true); if (r.status !== 0) throw new Error(`the aws command: ${r.error?.message ?? r.stderr}`)
    for (const m of r.stdout.matchAll(/^\(dryrun\) upload: .* to (s3:\S+)\s*$/gm)) sent.set(m[1], (sent.get(m[1]) ?? 0) + 1)
  }
  for (const f of files) { const n = sent.get(`${to}/${f.replace(/\\/g, '/')}`) ?? 0; if (n !== 1) bad.push(`${f}: would be sent ${n} times`) }
  if (sent.size !== files.length) bad.push(`${sent.size} would be sent, here are ${files.length}`)
  const size = files.reduce((n, f) => n + fs.statSync(path.join(DIR, f)).size, 0); console.log(`release ${release}: ${files.length} files, ${(size / 1e6).toFixed(0)} MB, ${sent.size} would be sent; nothing was`)
  // what must never happen is tried on the guard: each of these has to be refused
  const mine = `s3://b/stone/assets/${release}/pieces`, at = `stone/assets/${release}/`, NEVER = [['rm', mine], ['mv', DIR, mine, '--no-overwrite'], ['sync', DIR, mine, '--delete'], ['cp', 's3://b/x', mine, '--no-overwrite'], ['cp', DIR, mine], ['cp', DIR, 's3://b/clay/assets/x/pieces', '--no-overwrite'], ['cp', DIR, 's3://b/pieces', '--no-overwrite'], ['cp', DIR, 's3://b/stone/assets/000000000000/pieces', '--no-overwrite'], ['cp', DIR, `s3://b/${at}../../other`, '--no-overwrite']]
  for (const a of NEVER) if (!refused(a, at)) bad.push(`the guard would let this through: ${a.join(' ')}`)
  for (const p of ['clay/', '', 'stone/../clay/', 'stones/']) if (!refused(['cp', DIR, `s3://b/${p}assets/${release}/pieces`, '--no-overwrite'], `${p}assets/${release}/`)) bad.push(`the guard would send to "${p}"`)
  console.log(`${NEVER.length + 4} commands that must never run: ${bad.some((b) => /guard/.test(b)) ? 'NOT all' : 'all'} refused`)
  if (bad.length) { console.error(bad.join('\n')); process.exit(1) }
} else if (what === 'build') {
  const why = await lacking()
  if (!why) { const kept = spare(release); fs.writeFileSync('assets.json', JSON.stringify({ ...(fs.existsSync('assets.json') ? JSON.parse(fs.readFileSync('assets.json', 'utf8')) : {}), base, spare: kept.at })); fs.rmSync(DIR, { recursive: true }); console.log(`sculptures: from the CDN, release ${release}; ${kept.files} small files, ${(kept.bytes / 1e6).toFixed(1)} MB, also in the deployment, for where that does not answer`) }
  else if (process.env.SCULPTURES === 'inside') console.log(`sculptures: release ${release} goes into the deployment, as asked (${why})`)
  else { console.error(`STOPPED: the sculptures of release ${release} are not on the CDN: ${why}.\nRun "node scripts/deploy/pieces.mjs send" first (the job "sculptures to the CDN" in GitHub Actions), then build again. The site that is live is not changed.\nTo put them into the deployment itself, set SCULPTURES=inside.`); process.exitCode = 1 }
} else throw new Error('name, send, dry or build')
