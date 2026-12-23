/**
 * Downloads originals. The `glb` in the answer is a cut-down copy (its pictures are 1024 px); `gltf`, a zip, is the full one.
 *   node scripts/pieces/fetch/download.mjs <env file> <detail.json> <raw dir> [--as gltf|glb] key key ...
 */
import { createWriteStream, existsSync, readFileSync, renameSync } from 'node:fs'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
const [env, det, dir, ...K] = process.argv.slice(2), tok = readFileSync(env, 'utf8').match(/^SKETCHFAB_API_TOKEN=["']?([^"'\r\n]+)/m)[1], D = JSON.parse(readFileSync(det))
const kind = K[0] === '--as' ? K.splice(0, 2)[1] : 'gltf', wait = (s) => new Promise((r) => setTimeout(r, s * 1000)); let i = 0, ok = 0
await Promise.all([0, 1].map(async () => {
  while (i < K.length) {
    const k = K[i++], m = D[k], f = `${dir}/${k}.${kind === 'gltf' ? 'zip' : 'glb'}`; if (existsSync(f)) { ok++; continue }
    if (!m || !m.dl || !['cc0', 'by'].includes(m.license) || !/^http:\/\/creativecommons.org\/(licenses\/by\/4.0|publicdomain\/zero\/1.0)/.test(m.licenseUrl || '')) { console.log(k, 'REFUSED licence', m?.license, m?.licenseUrl); continue }
    for (let t = 0; t < 4; t++) {
      try {
        const r = await fetch(`https://api.sketchfab.com/v3/models/${m.uid}/download`, { headers: { Authorization: 'Token ' + tok }, signal: AbortSignal.timeout(20000) })
        if (r.status === 429) { await wait(Math.min(120, Number(r.headers.get('retry-after')) || 30)); continue }
        if (!r.ok) { console.log(k, 'HTTP', r.status); break }
        const u = (await r.json())[kind]?.url; if (!u) { console.log(k, 'no', kind); break }
        const d = await fetch(u, { signal: AbortSignal.timeout(500000) }); if (!d.ok) { console.log(k, 'file HTTP', d.status); break }
        await pipeline(Readable.fromWeb(d.body), createWriteStream(f + '.part')); renameSync(f + '.part', f); ok++; console.log(k, 'ok'); break
      } catch (e) { console.log(k, 'retry', e.name) }
    }
  }
}))
console.log('DONE', ok, 'of', K.length)
