/**
 * Re-reads every world piece's own page record (every list) and writes src/stone/world/sources.json: link, author, licence.
 *   node scripts/pieces/sources.mjs [--only id,id]          (public API, no token; --only leaves every other entry as it is, and also writes down the licence's own words and the day they were read)
 */
import fs from 'node:fs'
import path from 'node:path'
import { ALL } from './all.mjs'
const FILE = path.resolve(import.meta.dirname, '../../src/stone/world/sources.json'), k = process.argv.indexOf('--only'), only = k > 0 ? process.argv[k + 1].split(',') : null
const all = ALL.filter((p) => p.source), list = all.filter((p) => !only || only.includes(p.id)), out = only ? JSON.parse(fs.readFileSync(FILE)) : {}, bad = []
/** What a reader of the record should know besides, in our words. */
const REMARK = {
  'huaxtec-figure': 'The same scanner has an older upload of this figure (https://sketchfab.com/3d-models/huaxtec-figure-british-museum-6323ca055f0a47aab8554c67c2b7d39a) whose text names a non-commercial, share-alike licence (BY-NC-SA). It is not used here.',
}
let i = 0
await Promise.all([0, 1, 2, 3, 4].map(async () => {
  while (i < list.length) {
    const p = list[i++], uid = p.source.split('-').pop()
    let ok = false
    for (let t = 0; t < 5 && !ok; t++) {
      try {
        const r = await fetch(`https://api.sketchfab.com/v3/models/${uid}`, { headers: { 'user-agent': 'asset-browser' }, signal: AbortSignal.timeout(15000) })
        if (r.status === 429) { await new Promise((f) => setTimeout(f, 3000)); continue }
        if (!r.ok) { bad.push(`${p.id}: HTTP ${r.status}`); break }
        const j = await r.json(), limits = /non-?commercial|study purposes|(?:educational|personal)(?: purposes| use) only|not for commercial|\bnc-|all rights reserved/i.test(j.description ?? '')
        out[p.id] = { url: j.viewerUrl, title: j.name, author: j.user.displayName, profile: j.user.profileUrl, license: { cc0: 'CC0', by: 'CC BY 4.0' }[j.license?.slug] ?? j.license?.slug ?? null, licenseUrl: j.license?.url ?? null, ...(only ? { licenseText: [j.license?.label, j.license?.requirements].filter(Boolean).join('. '), read: new Date().toISOString().slice(0, 10) } : {}), ...(REMARK[p.id] ? { remark: REMARK[p.id] } : {}), ...(limits ? { note: 'The page text asks for non-commercial, study use only.' } : {}) }; ok = true
      } catch { /* again */ }
    }
    if (!ok && !bad.some((b) => b.startsWith(p.id))) bad.push(`${p.id}: no answer`)
  }
}))
if (bad.length) { console.error(bad.join('\n')); process.exitCode = 1 }
else fs.writeFileSync(FILE, JSON.stringify(Object.fromEntries(all.map((p) => [p.id, out[p.id]])), null, 1) + '\n')
for (const p of list) { const s = out[p.id]; if (s && (s.url !== p.source || s.license !== p.license || s.note)) console.log(p.id, s.url === p.source ? '' : 'URL ' + s.url, s.license, s.note ?? '') }
console.log(Object.keys(out).length, 'of', all.length)
