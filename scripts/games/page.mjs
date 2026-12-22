/** A headless Chrome page with three.js ready and the museum's public files served beside it. Shared by the picture scripts here. */
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import pp from 'puppeteer-core'

export const ROOT = path.resolve(import.meta.dirname, '../..')
export const OUT = path.join(ROOT, 'public/games')
const TYPE = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.glb': 'model/gltf-binary', '.json': 'application/json', '.webp': 'image/webp', '.woff2': 'font/woff2' }

export async function serve(routes = {}) {
  const pub = path.join(ROOT, 'public') + path.sep, nm = path.join(ROOT, 'node_modules') + path.sep
  const srv = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split('?')[0])
    const own = routes[u]; if (own !== undefined) { r.setHeader('content-type', TYPE[path.extname(u)] ?? 'text/html'); return r.end(typeof own === 'function' ? own() : own) }
    const f = u.startsWith('/nm/') ? path.join(nm, u.slice(4)) : path.join(pub, u)
    if (!(f.startsWith(pub) || f.startsWith(nm)) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.statusCode = 404; return r.end() }
    r.setHeader('content-type', TYPE[path.extname(f)] ?? 'application/octet-stream'); fs.createReadStream(f).pipe(r)
  })
  await new Promise((k) => srv.listen(0, '127.0.0.1', k))
  return { url: `http://127.0.0.1:${srv.address().port}`, stop: () => srv.close() }
}
export async function chrome(viewport = { width: 1440, height: 810 }, args = []) {
  const win = process.platform === 'win32'
  return pp.launch({ executablePath: process.env.CHROME_PATH ?? (win ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : '/usr/bin/google-chrome'), headless: true, protocolTimeout: 180000, args: [...(win ? ['--use-angle=d3d11'] : []), '--enable-gpu', '--ignore-gpu-blocklist', ...args], defaultViewport: viewport })
}
const IMPORTS = '<script type=importmap>{"imports":{"three":"/nm/three/build/three.module.js","three/addons/":"/nm/three/examples/jsm/"}}</script>'
/** Runs `module` (source text of an ES module that sets window.ready) in a page. */
export async function three(module) {
  const s = await serve({ '/': `<body style="margin:0;background:#222">${IMPORTS}<script type=module>${module}</script>` }), b = await chrome({ width: 900, height: 700 }), p = await b.newPage()
  p.on('pageerror', (x) => console.log('page error', x.message)); p.on('console', (m) => { if (m.type() === 'error') console.log(m.text().slice(0, 500)) })
  await p.goto(s.url); await p.waitForFunction('window.ready', { timeout: 60000 })
  return { page: p, close: async () => { await b.close(); s.stop() } }
}
export const bytes = (url) => Buffer.from(url.split(',')[1], 'base64')
