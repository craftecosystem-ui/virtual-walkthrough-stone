/**
 * Photographs the workshop's pieces for the bazaar's cards: `node src/stone/market/stills/make.mjs [id ...]`.
 * Uses the bazaar's own turntable, on a clear ground. Run it again after a model changes, then list new files in index.ts.
 */
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { buildSync } from 'esbuild'
import pp from 'puppeteer-core'

const here = import.meta.dirname, root = path.resolve(here, '../../../..'), pub = path.join(root, 'public') + path.sep
const src = `import { openStage } from './src/stone/market/stage.ts'
import { seedListings } from './src/stone/market/seed.ts'
import { PIECE_BY_ID } from './src/stone/world/collection.ts'
window.ids = seedListings().map((l) => l.id)
window.shoot = async (id) => { const p = PIECE_BY_ID[id], s = await openStage({ src: p.model, polish: p.polish, tint: p.tint }); s.size(640, 800); const c = document.createElement('canvas'); c.width = 640; c.height = 800; c.getContext('2d').drawImage(s.canvas, 0, 0, 640, 800); s.dispose(); return c.toDataURL('image/webp', 0.82) }`
const js = buildSync({ stdin: { contents: src, resolveDir: root, loader: 'ts' }, bundle: true, write: false, format: 'esm', logLevel: 'error' }).outputFiles[0].text
const srv = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(pub, u)
  if (u === '/') { r.setHeader('content-type', 'text/html'); return r.end('<script type=module src=/main.js></script>') }
  if (u === '/main.js') { r.setHeader('content-type', 'text/javascript'); return r.end(js) }
  if (!f.startsWith(pub) || !fs.existsSync(f)) { r.statusCode = 404; return r.end() }
  fs.createReadStream(f).pipe(r)
})
await new Promise((k) => srv.listen(0, '127.0.0.1', k))
const win = process.platform === 'win32', b = await pp.launch({ executablePath: process.env.CHROME_PATH ?? (win ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : '/usr/bin/google-chrome'), headless: true, args: [...(win ? ['--use-angle=d3d11'] : []), '--enable-gpu', '--ignore-gpu-blocklist'] })
try {
  const p = await b.newPage(); p.on('pageerror', (e) => console.log('page error', e.message))
  await p.goto(`http://127.0.0.1:${srv.address().port}/`); await p.waitForFunction('window.shoot')
  const want = process.argv.slice(2), ids = want.length ? want : await p.evaluate('ids')
  for (const id of ids) { const buf = Buffer.from((await p.evaluate((x) => window.shoot(x), id)).split(',')[1], 'base64'); fs.writeFileSync(path.join(here, `${id}.webp`), buf); console.log(id, Math.round(buf.length / 1024), 'KB') }
} finally { await b.close(); srv.close() }
