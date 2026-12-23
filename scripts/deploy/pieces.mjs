/**
 * The sculptures (public/pieces, more than a gigabyte) are served from the museum's CDN, not from the site's own deployment.
 *   node scripts/deploy/pieces.mjs name     the release these files belong to: a hash of their names and contents
 *   node scripts/deploy/pieces.mjs send     copies them to s3://S3_BUCKET/S3_PREFIX assets/<release>/ (GitHub Actions)
 *   node scripts/deploy/pieces.mjs build    before `next build` on Vercel: leaves the files out of the deployment and writes
 *                                           assets.json, which next.config.ts reads. If the CDN does not hold this release the build
 *                                           STOPS: well over a gigabyte would go into the deployment. The site that is live stays
 *                                           live. SCULPTURES=inside puts them in all the same
 * A release never changes once it is complete, so its files can be cached for ever and an older deployment keeps working.
 */
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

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
const [what] = process.argv.slice(2)
if (what === 'name') console.log(release)
else if (what === 'send') {
  if (!/^stone\//.test(S3_PREFIX) || !S3_BUCKET) throw new Error('S3_BUCKET and S3_PREFIX=stone/ are needed: other museums share this bucket')
  if (!(await lacking())) console.log(`release ${release}: already on the CDN`)
  else {
    const aws = (...a) => { const r = spawnSync('aws', ['s3', ...a, '--only-show-errors', '--cache-control', 'public, max-age=31536000, immutable'], { stdio: 'inherit' }); if (r.status !== 0) process.exit(1) }
    aws('cp', DIR, `s3://${S3_BUCKET}/${key}/pieces`, '--recursive', '--exclude', '*', '--include', '*.glb', '--content-type', 'model/gltf-binary')
    aws('cp', DIR, `s3://${S3_BUCKET}/${key}/pieces`, '--recursive', '--exclude', '*.glb')
    fs.writeFileSync('complete.txt', String(files.length)); aws('cp', 'complete.txt', `s3://${S3_BUCKET}/${key}/complete.txt`); fs.rmSync('complete.txt')
    console.log(`release ${release}: ${files.length} files sent`)
  }
} else if (what === 'build') {
  const why = await lacking()
  if (!why) { fs.writeFileSync('assets.json', JSON.stringify({ base })); fs.rmSync(DIR, { recursive: true }); console.log(`sculptures: from the CDN, release ${release}`) }
  else if (process.env.SCULPTURES === 'inside') console.log(`sculptures: release ${release} goes into the deployment, as asked (${why})`)
  else { console.error(`STOPPED: the sculptures of release ${release} are not on the CDN: ${why}.\nRun "node scripts/deploy/pieces.mjs send" first (the job "sculptures to the CDN" in GitHub Actions), then build again. The site that is live is not changed.\nTo put them into the deployment itself, set SCULPTURES=inside.`); process.exitCode = 1 }
} else throw new Error('name, send or build')
