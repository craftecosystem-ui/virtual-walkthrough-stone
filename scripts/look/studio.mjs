/**
 * Do both kinds of the studio's helpers do their own work, one after the other in one page of a real build? A scan is made light, then a photograph is cut for the deep zoom (Capture does both).
 *   node scripts/look/studio.mjs page            before the build: lays down a page that no release has, app/helpers-trial (only on a trial machine)
 *   node scripts/look/studio.mjs <address>       opens it
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
const at = process.argv[2]
if (at === 'page') {
  fs.mkdirSync('app/helpers-trial', { recursive: true }); fs.writeFileSync('app/helpers-trial/page.tsx', `'use client'
import { useEffect } from 'react'
import { createDeepZoom } from '../../src/admin/pipeline/deepZoomUpload'
import { runScanOptimize } from '../../src/admin/pipeline/runScan'
export default function Page() {
  useEffect(() => { Object.assign(window, { trial: {
    scan: async () => { const said: string[] = [], b = await (await fetch('/pieces/sati-stone.far.glb')).blob(); const r = await runScanOptimize([new File([b], 'a.glb')], { targetTriangles: 1000, maxTexture: 256, textureQuality: 0.8, height: 1, upAxis: 'y' }, (m) => said.push(m)); return 'glb of ' + r.glb.byteLength + ' bytes; ' + said.join(' ') },
    tiles: async () => { const c = document.createElement('canvas'); c.width = 900; c.height = 700; c.getContext('2d')!.fillRect(9, 9, 99, 99); const b = await new Promise<Blob>((k) => c.toBlob((x) => k(x!), 'image/png')); let size = ''; await createDeepZoom(new File([b], 'a.png'), {}, (p) => { if (p.info) size = p.originalWidth + ' x ' + p.originalHeight + ', ' + p.total + ' tiles' }).catch((e) => { if (!size) throw e /* nobody is signed in here, so nothing can be put away */ }); return size },
  } }) }, [])
  return <p>trial</p>
}
`); process.exit(0)
}
const { default: pp } = await import('puppeteer-core'), b = await pp.launch({ executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome', headless: true, userDataDir: fs.mkdtempSync(path.join(os.tmpdir(), 'studio-')), args: ['--no-sandbox'] }), p = await b.newPage()
p.on('console', (m) => console.log('  said:', m.text().slice(0, 300))); p.on('pageerror', (e) => console.log('  page error:', String(e).slice(0, 300)))
let bad = 0; await p.goto(at + '/helpers-trial'); await p.waitForFunction(() => window.trial, { timeout: 60000 })
for (const [first, k] of [['', 'scan'], ['after a scan, ', 'tiles'], ['and again, ', 'scan']]) { const r = await p.evaluate((k) => Promise.race([window.trial[k]().then((s) => ({ ok: !!s, s })), new Promise((d) => setTimeout(() => d({ ok: false, s: 'no word in 60 s' }), 60000))]).catch((e) => ({ ok: false, s: String(e) })), k); if (!r.ok || /page itself/.test(r.s)) bad = 1; console.log(`${!r.ok || /page itself/.test(r.s) ? 'WRONG' : 'ok   '} ${first}${k === 'scan' ? 'a scan is made light' : 'a photograph is cut'} by its own helper: ${r.s.slice(0, 300)}`) }
await b.close(); process.exit(bad)
