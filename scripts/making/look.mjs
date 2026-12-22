/**
 * Contact sheets of the Workshop's demonstrations, in the real engine, without the site around it.
 *   node scripts/making/look.mjs <out folder> [station,station] [--t 0,.1,...] [--angles front,left] [--w 480] [--hour day] [--tier medium] [--cost] [--pieces durga,krishna]
 * One Chrome, one sheet per station and angle set. --cost also prints triangles, draw calls and the time of a frame.
 */
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { buildSync } from 'esbuild'
import pp from 'puppeteer-core'
const ROOT = path.resolve(import.meta.dirname, '../..'), arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d }, has = (k) => process.argv.includes('--' + k)
const out = path.resolve(process.argv[2] ?? '.'), ids = (process.argv[3] && !process.argv[3].startsWith('--') ? process.argv[3] : 'making-quarry,making-figure,making-jali,making-lathe,making-inlay').split(',')
const ts = arg('t', [...Array(10)].map((_, i) => (i / 9).toFixed(3)).join(',')).split(',').map(Number), angles = arg('angles', 'front,left').split(','), W = +arg('w', 480), H = Math.round(W * +arg('ratio', 0.85)), hour = arg('hour', 'day'), tier = arg('tier', 'medium'), cols = +arg('cols', 5), show = arg('pieces', '')
/** Where the visitor stands, in the station's own space: [x, eye height, z], [look at], field of view. */
const VIEW = { front: [[0.25, 1.31, 3.6], [0, 0.85, 0], 44], left: [[-2.9, 1.31, 2.3], [0, 0.85, 0], 44], right: [[2.9, 1.31, 2.3], [0, 0.85, 0], 44], close: [[0.5, 1.31, 2.1], [0, 1.1, 0], 44], back: [[-1.4, 1.6, -3.4], [0, 0.9, 0], 44], high: [[0.3, 2.5, 2.6], [0, 0.8, 0], 44], tight: [[0.2, 1.4, 1.75], [0, 1.1, 0], 34] }
if (arg('view')) VIEW.own = JSON.parse(arg('view'))
const ENTRY = `import { Engine } from './src/stone/engine/engine.ts'
import { PIECES } from './src/stone/world/collection.ts'
import { STATION_BY_ID, STATION_TOP } from './src/stone/world/plan.ts'
import { set, get } from './src/stone/engine/state.ts'
import { MAKERS } from './src/stone/making/index.ts'
import * as THREE from 'three'
const q = new URLSearchParams(location.search), e = new Engine(document.querySelector('canvas'), q.get('tier')); e.fixedScale = true
window.S = { e, set, get, THREE, MAKERS, STATION_BY_ID, STATION_TOP, ready: false }; const want = q.get('pieces').split(',')
e.makers = MAKERS
e.load(PIECES.filter((p) => want.includes(p.id)), () => {}).then(() => { set({ phase: 'walk' }); S.ready = true }).catch((x) => { S.err = String(x.stack) })`
const js = buildSync({ stdin: { contents: ENTRY, resolveDir: ROOT, loader: 'ts' }, bundle: true, write: false, format: 'esm', logLevel: 'error' }).outputFiles[0].text
const pub = path.join(ROOT, 'public') + path.sep, TYPE = { '.glb': 'model/gltf-binary', '.json': 'application/json', '.webp': 'image/webp' }
const srv = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0])
  if (u === '/') { r.setHeader('content-type', 'text/html'); return r.end(`<body style="margin:0"><div style="width:${W}px;height:${H}px"><canvas style="width:100%;height:100%"></canvas></div><script type=module src=/main.js></script>`) }
  if (u === '/main.js') { r.setHeader('content-type', 'text/javascript'); return r.end(js) }
  const f = path.join(pub, u); if (!f.startsWith(pub) || !fs.existsSync(f)) { r.statusCode = 404; return r.end() }
  r.setHeader('content-type', TYPE[path.extname(f)] ?? 'application/octet-stream'); fs.createReadStream(f).pipe(r)
})
await new Promise((k) => srv.listen(0, '127.0.0.1', k)); fs.mkdirSync(out, { recursive: true })
const b = await pp.launch({ executablePath: process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, protocolTimeout: 300000, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'], defaultViewport: { width: W, height: H } })
try {
  const p = await b.newPage()
  p.on('console', (m) => { const t = m.text(); if (/ERROR|\[stone\]/.test(t)) console.log(t.slice(0, 1500)); else if (!/X3595|X4000|X3571/.test(t) && /error|warn|fail|Shader/i.test(t) && !/404/.test(t)) console.log(t.slice(0, 1800)) }); p.on('pageerror', (x) => console.log('page error', x.message.slice(0, 600)))
  await p.goto(`http://127.0.0.1:${srv.address().port}/?tier=${tier}&pieces=${show}`)
  await p.waitForFunction('window.S&&(S.ready||S.err)', { timeout: 120000, polling: 100 }); const err = await p.evaluate('S.err'); if (err) throw new Error(err)
  for (const id of ids) {
    const r = await p.evaluate(async (id, ts, angles, VIEW, W, H, hour, cols, cost) => {
      const { e, set, STATION_BY_ID, STATION_TOP, THREE } = S, s = STATION_BY_ID[id], t0 = performance.now()
      if (!e.live.get(id)) { if (!e.asked.has(id)) await e.bring(s); else for (let i = 0; i < 300 && !e.live.get(id); i++) await new Promise((r) => setTimeout(r, 50)) }
      const v = e.live.get(id); if (!v) return { err: 'not loaded' }
      const load = Math.round(performance.now() - t0), M = v.root.matrixWorld; e.film.playing = false; e.visitor.update = () => {}; set({ hour }); e.mix = 0.999; e.frame(0.1); v.playing = false
      const sheet = document.createElement('canvas'), n = ts.length * angles.length; sheet.width = W * cols; sheet.height = H * Math.ceil(n / cols); const x = sheet.getContext('2d'); x.font = '16px sans-serif'; let k = 0; const costs = []
      for (const a of angles) { const [eye, at, fov] = VIEW[a], c = e.camera; c.fov = fov; c.aspect = W / H; c.updateProjectionMatrix(); c.position.set(...eye).applyMatrix4(M); c.up.set(0, 1, 0); c.lookAt(new THREE.Vector3(...at).applyMatrix4(M)); c.updateMatrixWorld()
        for (let i = 0; i < (k ? 3 : 90); i++) { e.stream?.(); e.frame(0); await new Promise((r) => setTimeout(r, 4)) }
        for (const t of ts) { v.t = t; v.playing = false; v.update(0.016); e.frame(0); e.frame(0); x.drawImage(e.canvas, (k % cols) * W, Math.floor(k / cols) * H, W, H); x.fillStyle = '#fff'; x.fillText(t.toFixed(3), (k % cols) * W + 8, Math.floor(k / cols) * H + 20); k++
          if (cost) { let tri = 0, calls = 0; v.root.traverseVisible((o) => { if (o.isMesh) { calls++; const g = o.geometry; tri += ((g.index ? g.index.count : g.attributes.position.count) / 3) * (g.isInstancedBufferGeometry ? g.instanceCount : 1) } }); costs.push([t, calls, Math.round(tri)]) } } }
      let ms = 0; if (cost) { const g = e.gl.getContext(), px = new Uint8Array(4), run = (on) => { v.root.visible = on; const a = performance.now(); for (let i = 0; i < 12; i++) { v.t = 0.5 + i * 0.004; if (on) v.update(0.016); e.frame(0); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px) } return (performance.now() - a) / 12 }; run(true); ms = +run(true).toFixed(2) }
      return { load, ms, costs, url: sheet.toDataURL('image/jpeg', 0.88) }
    }, id, ts, angles, VIEW, W, H, hour, cols, has('cost'))
    if (r.err) { console.log(id, r.err); continue }
    fs.writeFileSync(path.join(out, id + '.jpg'), Buffer.from(r.url.split(',')[1], 'base64')); console.log(id, 'ready in', r.load, 'ms', has('cost') ? `frame ${r.ms} ms ${JSON.stringify(r.costs)}` : '')
  }
} finally { await b.close(); srv.close() }
