/**
 * Pictures for the games, taken from the museum's own scans (never from held pieces):
 *   node scripts/games/pictures.mjs thumbs|crops|reliefs [--only id,id] [--sheet file.jpg]
 * thumbs   public/games/thumb/<id>.webp   the whole piece, on nothing
 * crops    public/games/eye/<id>.webp     one close detail for The Mason's Eye; the window is chosen where the carving is busiest
 * reliefs  public/games/relief/<id>.webp  depth from the front, 16 bits in two channels, for Carve
 */
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import { tsImport } from 'tsx/esm/api'
import { bytes, OUT, ROOT, three } from './page.mjs'
const { PIECES } = await tsImport('../../src/stone/world/collection.ts', import.meta.url)
const what = process.argv[2], opt = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : '' }, only = opt('--only').split(',').filter(Boolean)
const shown = PIECES.filter((p) => !p.held && (!only.length || only.includes(p.id)))
/** After looking at every detail: null = leave this piece out; otherwise look here instead, [x, y, size, degrees round] of the view. */
const HAND = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'eye.json'), 'utf8'))
const RELIEFS = { 'ganesha-red': {}, 'buddha-meditation': {}, krishna: {} }

const MODULE = `
import * as T from 'three'; import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'; import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
const r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.toneMapping = T.ACESFilmicToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; document.body.append(r.domElement)
const L = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), pm = new T.PMREMGenerator(r), env = pm.fromScene(new RoomEnvironment(), 0.04).texture
let o = null, box, c, z
const scene = new T.Scene(); scene.environment = env; scene.environmentIntensity = 0.42
const key = new T.DirectionalLight('#ffe2bd', 4.2); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.004; scene.add(key, key.target)
const rim = new T.DirectionalLight('#bcd0ff', 1.3); scene.add(rim)
window.load = async (url, turn, polish, tint) => {
  if (o) { scene.remove(o); o.traverse((m) => { if (m.isMesh) { m.geometry.dispose(); m.material.map?.dispose(); m.material.normalMap?.dispose(); m.material.dispose() } }) }
  o = (await L.loadAsync(url)).scene; o.traverse((m) => { if (!m.isMesh) return; const k = m.material; if (!m.geometry.attributes.normal) m.geometry.computeVertexNormals(); k.vertexColors = false; k.metalness = 0; k.roughness = 0.82 - 0.4 * polish; k.side = T.DoubleSide; if (!k.map) k.color.set(tint || '#a89a88'); k.needsUpdate = true; m.castShadow = m.receiveShadow = true })
  o.rotation.y = 0; scene.add(o); o.updateMatrixWorld(true); box = new T.Box3().setFromObject(o); c = box.getCenter(new T.Vector3()); z = box.getSize(new T.Vector3())
  const R = z.length() * 0.6, s = key.shadow.camera; s.left = s.bottom = -R; s.right = s.top = R; s.near = 0.01; s.far = R * 6; s.updateProjectionMatrix(); return [z.x, z.y, z.z]
}
const lights = (az, side, up) => { const R = z.length(), q = (a, e) => new T.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)); key.target.position.copy(c); key.position.copy(c).addScaledVector(q(az + side, up), R * 1.6); rim.position.copy(c).addScaledVector(q(az + 2.5, 0.5), R) ; key.updateMatrixWorld(); key.target.updateMatrixWorld() }
// a window of the front view: x, y from the middle in units of the view's half size, s = share of the view
const cam = new T.OrthographicCamera(), aim = (az, x, y, s, pad = 1.06, aspect = 1) => { const a = Math.abs(Math.sin(az)), b = Math.abs(Math.cos(az)), W = z.x * b + z.z * a, H = Math.max(z.y, W / aspect) / 2 * pad, D = z.length() * 2; const d = new T.Vector3(Math.sin(az), 0, Math.cos(az)); cam.position.copy(c).addScaledVector(d, D); cam.up.set(0, 1, 0); cam.lookAt(c); cam.left = (x - s) * H * aspect; cam.right = (x + s) * H * aspect; cam.bottom = (y - s) * H; cam.top = (y + s) * H; cam.near = 0.01; cam.far = D * 2; cam.updateProjectionMatrix(); return H }
const shot = (w, h = w) => { r.setSize(w, h); r.setClearColor(0, 0); r.render(scene, cam) }
window.thumb = (deg, w) => { const az = deg * Math.PI / 180; lights(az, -0.85, 0.75); aim(az, 0, 0, 1); shot(w); return r.domElement.toDataURL('image/png') }
window.find = (deg) => { // where the carving is busiest and there is no background: summed gradients over a window
  const az = deg * Math.PI / 180, N = 360; lights(az, -1.05, 0.5); aim(az, 0, 0, 1); shot(N); const k = document.createElement('canvas'); k.width = k.height = N; const g = k.getContext('2d', { willReadFrequently: true }); g.drawImage(r.domElement, 0, 0); const d = g.getImageData(0, 0, N, N).data, Y = new Float32Array(N * N), A = new Float32Array((N + 1) * (N + 1)), E = A.slice(), M = A.slice(), Q = A.slice()
  for (let i = 0; i < N * N; i++) Y[i] = d[i * 4 + 3] > 250 ? (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.6 + d[i * 4 + 2] * 0.1) / 255 : -1
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, on = Y[i] >= 0, e = on && x > 1 && y > 1 && x < N - 2 && y < N - 2 && Y[i - 2] >= 0 && Y[i + 2] >= 0 && Y[i - 2 * N] >= 0 && Y[i + 2 * N] >= 0 ? Math.min(0.35, Math.hypot(Y[i + 2] - Y[i - 2], Y[i + 2 * N] - Y[i - 2 * N])) : 0, S = (T, v) => { T[(y + 1) * (N + 1) + x + 1] = v + T[y * (N + 1) + x + 1] + T[(y + 1) * (N + 1) + x] - T[y * (N + 1) + x] }; S(A, on ? 1 : 0); S(E, e); S(M, on ? Y[i] : 0); S(Q, on ? Y[i] * Y[i] : 0) }
  let best = [-1, 0, 0, 0.2]; for (const w of [62, 72, 84]) for (let y = 4; y + w < N - 4; y += 3) for (let x = 4; x + w < N - 4; x += 3) { const sum = (T) => T[(y + w) * (N + 1) + x + w] - T[y * (N + 1) + x + w] - T[(y + w) * (N + 1) + x] + T[y * (N + 1) + x], a = sum(A) / w / w; if (a < 0.995) continue; const m = sum(M) / w / w, v = Math.sqrt(Math.max(0, sum(Q) / w / w - m * m)), s = (sum(E) / w / w) * 3 + v * 1.6 - Math.max(0, 0.22 - m) * 2 - Math.max(0, m - 0.75) + (y < N * 0.55 ? 0.05 : 0); if (s > best[0]) best = [s, ((x + w / 2) / N) * 2 - 1, 1 - ((y + w / 2) / N) * 2, w / N] }
  return best
}
window.crop = (deg, x, y, s, w) => { const az = deg * Math.PI / 180; lights(az, -1.05, 0.5); aim(az, x, y, s); shot(w); return r.domElement.toDataURL('image/png') }
window.relief = (w, h) => { // distance from the front of the piece, 0 to 1 over its depth
  aim(0, 0, 0, 1, 1.1, w / h); const m = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { a: { value: box.max.z }, b: { value: box.min.z } }, vertexShader: 'varying float v; void main(){ vec4 p = modelMatrix*vec4(position,1.); v = p.z; gl_Position = projectionMatrix*viewMatrix*p; }', fragmentShader: 'varying float v; uniform float a,b; void main(){ float d = clamp((a-v)/(a-b),0.,1.)*65535.; float h = floor(d/256.); gl_FragColor = vec4(h/255., floor(d-h*256.)/255., 0., 1.); }' })
  const t = new T.WebGLRenderTarget(w, h, { samples: 0 }), bg = scene.environment; scene.overrideMaterial = m; r.setRenderTarget(t); r.setClearColor(0xffff00, 1); r.toneMapping = T.NoToneMapping; r.clear(); r.render(scene, cam); const px = new Uint8Array(w * h * 4); r.readRenderTargetPixels(t, 0, 0, w, h, px); r.setRenderTarget(null); r.toneMapping = T.ACESFilmicToneMapping; scene.overrideMaterial = null; scene.environment = bg; t.dispose()
  let s = ''; for (let i = 0; i < px.length; i += 8192) s += String.fromCharCode(...px.subarray(i, i + 8192)); return { data: btoa(s), aspect: [z.x, z.y, z.z] }
}
window.ready = true`

const { page, close } = await three(MODULE), sheet = []
const dir = (d) => { const f = path.join(OUT, d); fs.mkdirSync(f, { recursive: true }); return f }
try {
  for (const p of shown) {
    const front = p.turn ?? 0
    if (what === 'thumbs') {
      const f = path.join(dir('thumb'), p.id + '.webp'); if (!fs.existsSync(f) || only.length) { await page.evaluate((u, t, q, c) => window.load(u, t, q, c), `/pieces/${p.id}.glb`, front, p.polish ?? 0.1, p.tint ?? ''); await sharp(bytes(await page.evaluate(() => window.thumb(12, 640)))).resize(320).webp({ quality: 80, alphaQuality: 80 }).toFile(f) }
      sheet.push([p.id, await sharp(f).flatten({ background: '#3a332c' }).resize(200).toBuffer()])
    } else if (what === 'crops') {
      const f = path.join(dir('eye'), p.id + '.webp'); if (HAND[p.id] === null) { fs.rmSync(f, { force: true }); continue }
      if (!fs.existsSync(f) || only.length) {
        const big = path.join(ROOT, 'public/pieces', p.id + '.full.glb'), url = `/pieces/${p.id}${fs.existsSync(big) && fs.statSync(big).size < 14e6 ? '.full' : ''}.glb`
        await page.evaluate((u, t, q, c) => window.load(u, t, q, c), url, front, p.polish ?? 0.1, p.tint ?? '')
        const h = HAND[p.id], [x, y, s, deg] = h ?? [...(await page.evaluate(() => window.find(0))).slice(1), 0]
        await sharp(bytes(await page.evaluate((a) => window.crop(...a), [deg ?? 0, x, y, s, 1024]))).flatten({ background: '#1a1613' }).resize(480).webp({ quality: 78 }).toFile(f)
        console.log(p.id.padEnd(24), url.includes('full') ? 'full' : 'near', [x, y, s].map((v) => v.toFixed(2)).join(' '))
      }
      sheet.push([p.id, await sharp(f).resize(200).toBuffer()])
    } else if (what === 'reliefs' && RELIEFS[p.id]) {
      await page.evaluate((u) => window.load(u, 0, 0, ''), `/pieces/${p.id}.glb`)
      const W = 480, H = 600, q = await page.evaluate((w, h) => window.relief(w, h), W, H), b = Buffer.from(q.data, 'base64'), rgb = Buffer.alloc(W * H * 3)
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = ((H - 1 - y) * W + x) * 4, k = (y * W + x) * 3, v = Math.round((b[i] * 256 + b[i + 1]) / 16); rgb[k] = v >> 4; rgb[k + 1] = (v & 15) * 16 }
      const f = path.join(dir('relief'), p.id + '.webp'); await sharp(rgb, { raw: { width: W, height: H, channels: 3 } }).webp({ lossless: true, effort: 6 }).toFile(f); console.log(p.id, q.aspect.map((v) => v.toFixed(2)).join('x'), fs.statSync(f).size)
      sheet.push([p.id, await sharp(rgb, { raw: { width: W, height: H, channels: 3 } }).extractChannel(0).resize(200, 200, { fit: 'contain' }).png().toBuffer()])
    }
  }
} finally { await close() }
if (what === 'crops') fs.writeFileSync(path.join(ROOT, 'src/stone/games/hunt/eyes.json'), JSON.stringify(fs.readdirSync(path.join(OUT, 'eye')).map((f) => f.slice(0, -5)).sort()) + '\n')
if (opt('--sheet') && sheet.length) {
  const n = 9, H = Math.ceil(sheet.length / n), cap = (t) => Buffer.from(`<svg width="200" height="20"><rect width="200" height="20" fill="#000"/><text x="4" y="14" font-size="13" fill="#fff" font-family="sans-serif">${t}</text></svg>`)
  await sharp({ create: { width: n * 200, height: H * 220, channels: 3, background: '#222' } }).composite(sheet.flatMap(([id, b], i) => [{ input: b, left: (i % n) * 200, top: Math.floor(i / n) * 220 }, { input: cap(id), left: (i % n) * 200, top: Math.floor(i / n) * 220 + 200 }])).jpeg({ quality: 82 }).toFile(opt('--sheet'))
}
const size = (d) => (fs.existsSync(d) ? fs.readdirSync(d, { recursive: true }).reduce((n, f) => { const s = fs.statSync(path.join(d, f)); return n + (s.isFile() ? s.size : 0) }, 0) : 0)
console.log('public/games', (size(OUT) / 1e6).toFixed(2), 'MB')
