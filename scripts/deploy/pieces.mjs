/**
 * The sculptures (public/pieces, about 780 MB) are served from the museum's CDN, not from the site's own deployment.
 *   node scripts/deploy/pieces.mjs name     the release these files belong to: a hash of their names and contents
 *   node scripts/deploy/pieces.mjs send     copies them to s3://S3_BUCKET/S3_PREFIX assets/<release>/ (GitHub Actions)
 *   node scripts/deploy/pieces.mjs build    before `next build` on Vercel: if the CDN holds this release, leaves the files
 *                                           out of the deployment and writes assets.json, which next.config.ts reads
 * A release never changes once it is complete, so its files can be cached for ever and an older deployment keeps working.
 */
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

const DIR = 'public/pieces', files = fs.existsSync(DIR) ? fs.readdirSync(DIR, { recursive: true }).map(String).filter((f) => fs.statSync(path.join(DIR, f)).isFile()).sort() : []
const h = createHash('sha256'); for (const f of files) h.update(`${f.replace(/\\/g, '/')}\0`).update(createHash('sha256').update(fs.readFileSync(path.join(DIR, f))).digest())
const release = h.digest('hex').slice(0, 12), { S3_BUCKET, S3_PREFIX = '', S3_PUBLIC_BASE_URL = '' } = process.env, key = `${S3_PREFIX}assets/${release}`, base = `${S3_PUBLIC_BASE_URL.replace(/\/$/, '')}/${key}`
const there = async () => { if (!S3_PUBLIC_BASE_URL) return false; const r = await fetch(`${base}/complete.txt`).catch(() => null); return !!r?.ok && (await r.text()).trim() === String(files.length) }
const [what] = process.argv.slice(2)
if (what === 'name') console.log(release)
else if (what === 'send') {
  if (!/^stone\//.test(S3_PREFIX) || !S3_BUCKET) throw new Error('S3_BUCKET and S3_PREFIX=stone/ are needed: other museums share this bucket')
  if (await there()) console.log(`release ${release}: already on the CDN`)
  else {
    const aws = (...a) => { const r = spawnSync('aws', ['s3', ...a, '--only-show-errors', '--cache-control', 'public, max-age=31536000, immutable'], { stdio: 'inherit' }); if (r.status !== 0) process.exit(1) }
    aws('cp', DIR, `s3://${S3_BUCKET}/${key}/pieces`, '--recursive', '--exclude', '*', '--include', '*.glb', '--content-type', 'model/gltf-binary')
    aws('cp', DIR, `s3://${S3_BUCKET}/${key}/pieces`, '--recursive', '--exclude', '*.glb')
    fs.writeFileSync('complete.txt', String(files.length)); aws('cp', 'complete.txt', `s3://${S3_BUCKET}/${key}/complete.txt`); fs.rmSync('complete.txt')
    console.log(`release ${release}: ${files.length} files sent`)
  }
} else if (what === 'build') {
  if (await there()) { fs.writeFileSync('assets.json', JSON.stringify({ base })); fs.rmSync(DIR, { recursive: true }); console.log(`sculptures: from the CDN, release ${release}`) }
  else console.log(`sculptures: release ${release} is not on the CDN, so they go into the deployment`)
} else throw new Error('name, send or build')
