/**
 * Light for the faces brows.mjs lays, worked out once for one bake. They read a corner of the ceiling's own piece of the light map which no face read before, and which the bake left black but for a hand's breadth
 * along the edges. There the light of the ceiling's edge runs on: each point the middle of its neighbours, held by the points the ceiling itself reads. Only the blocks of four by four points under these faces are
 * packed anew, by the bake's own tool, and written to browlight.json; settle.mjs lays them into the sheets (browlight.mjs), so that no other point of them changes.
 *   npx tsx scripts/world/browfill.mjs <world folder>        needs Khronos' ktx on the path
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'
import sharp from 'sharp'
import { browed } from './brows.mjs'
import { exchanged } from './browlight.mjs'
await MeshoptDecoder.ready; await MeshoptEncoder.ready
const at = path.join(import.meta.dirname, '../../node_modules/three/examples/jsm/libs/basis')
const basis = async () => { const mod = { exports: {} }; new Function('module', 'exports', 'require', '__dirname', '__filename', fs.readFileSync(path.join(at, 'basis_transcoder.js'), 'utf8'))(mod, mod.exports, createRequire(import.meta.url), at, ''); const b = await mod.exports({ wasmBinary: fs.readFileSync(path.join(at, 'basis_transcoder.wasm')) }); b.initializeBasis(); return b }
const RGBA = 13
/** All pictures of a sheet, coarseness by coarseness and layer by layer, a byte a channel. */
export async function seen(ktx, B) { B ??= await basis(); const f = new B.KTX2File(new Uint8Array(ktx)); if (!f.isValid() || !f.startTranscoding()) throw new Error('not a sheet that can be read'); const out = []; for (let l = 0; l < f.getLevels(); l++) { const i = f.getImageLevelInfo(l, 0, 0), one = []; for (let y = 0; y < Math.max(1, f.getLayers()); y++) { const d = new Uint8Array(f.getImageTranscodedSizeInBytes(l, y, 0, RGBA)); if (!f.transcodeImage(d, l, y, 0, RGBA, 0, -1, -1)) throw new Error('a picture of the sheet cannot be read'); one.push(d) } out.push({ w: i.origWidth, h: i.origHeight, layers: one }) } f.close(); f.delete(); return out }
const inside = (tri, x, y, e) => { const [[ax, ay], [bx, by], [cx, cy]] = tri, D = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (Math.abs(D) < 1e-9) return false; const b = ((x - ax) * (cy - ay) - (cx - ax) * (y - ay)) / D, c = ((bx - ax) * (y - ay) - (x - ax) * (by - ay)) / D; return 1 - b - c >= -e && b >= -e && c >= -e }
const off = (tri, x, y) => { if (inside(tri, x, y, 0)) return 0; let m = 1e9; for (let k = 0; k < 3; k++) { const [ax, ay] = tri[k], [bx, by] = tri[(k + 1) % 3], dx = bx - ax, dy = by - ay, t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); m = Math.min(m, Math.hypot(x - ax - dx * t, y - ay - dy * t)) } return m }
const dir = process.argv[2], man = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8')), c = man.chunks.court, { pieces } = browed(fs.readFileSync(path.join(dir, c.file)), c), B = await basis(), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'brow-')), list = {}
if (!pieces?.length) throw new Error('these faces are laid already, or not wanted')
for (const file of [man.rooms.court.light, man.rooms.court.lightSmall]) { const ktx = fs.readFileSync(path.join(dir, file)), told = { points: [] }; list[file] = []
  for (const [l, { w, h, layers: want }] of (await seen(ktx, B)).entries()) { const bw = Math.ceil(w / 4), touched = new Set()
    for (const { face, ceiling } of pieces) { const on = ([u, v]) => [u * w - 0.5, v * h - 0.5], T = face.map(on), C = ceiling.map((t) => t.map(on)), xs = [...T, ...C.flat()].map((p) => p[0]), ys = [...T, ...C.flat()].map((p) => p[1]), x0 = Math.round(Math.min(...xs)), x1 = Math.round(Math.max(...xs)), y0 = Math.round(Math.min(...ys)), y1 = Math.round(Math.max(...ys)), W = x1 - x0 + 1, H = y1 - y0 + 1, state = new Uint8Array(W * H) // 1 read by the ceiling, 2 to be filled
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) state[y * W + x] = C.some((t) => inside(t, x + x0, y + y0, 1e-3)) ? 1 : off(T, x + x0, y + y0) <= 2.5 ? 2 : 0
      const todo = []; for (let k = 0; k < state.length; k++) if (state[k] === 2) todo.push(k); const near = todo.map((k) => { const x = k % W, y = (k / W) | 0; return [x > 0 ? k - 1 : -1, x < W - 1 ? k + 1 : -1, y > 0 ? k - W : -1, y < H - 1 ? k + W : -1].filter((q) => q >= 0 && state[q]) })
      told.points.push(todo.length)
      for (const p of want) for (let c = 0; c < 4; c++) { const val = new Float32Array(W * H); let mean = 0, n = 0; for (let k = 0; k < state.length; k++) if (state[k] === 1) { val[k] = p[((((k / W) | 0) + y0) * w + x0 + (k % W)) * 4 + c]; mean += val[k]; n++ } for (const k of todo) val[k] = mean / n
        for (let it = 0; it < 1500; it++) todo.forEach((k, i) => { const q = near[i]; if (!q.length) return; let s = 0; for (const j of q) s += val[j]; val[k] += 1.7 * (s / q.length - val[k]) })
        for (const k of todo) { const o = ((((k / W) | 0) + y0) * w + x0 + (k % W)) * 4 + c, v = Math.max(0, Math.min(255, Math.round(val[k]))); p[o] = v } }
      for (const k of todo) touched.add((((((k / W) | 0) + y0) >> 2) * bw + ((x0 + (k % W)) >> 2))) }
    ;(told.want ??= []).push(want); const at = [...touched].sort((a, b) => a - b), row = 64, W = row * 4, H = Math.ceil(at.length / row) * 4, data = []
    for (const [y, p] of want.entries()) { const d = new Uint8Array(W * H * 4); at.forEach((b, k) => { for (let j = 0; j < 4; j++) for (let i = 0; i < 16; i++) d[((((k / row) | 0) * 4 + j) * W + (k % row) * 4) * 4 + i] = p[((((b / bw) | 0) * 4 + j) * w + (b % bw) * 4) * 4 + i] })
      const png = path.join(tmp, `${l}-${y}.png`), out = path.join(tmp, `${l}-${y}.ktx2`); await sharp(d, { raw: { width: W, height: H, channels: 4 } }).png().toFile(png); execFileSync('ktx', ['create', '--format', 'R8G8B8A8_UNORM', '--assign-tf', 'linear', '--encode', 'uastc', '--uastc-quality', '4', png, out], { stdio: 'inherit' })
      const k = fs.readFileSync(out), from = Number(k.readBigUInt64LE(80)); if (k.readUInt32LE(44)) throw new Error('packed twice'); data.push(k.subarray(from, from + at.length * 16)) }
    list[file].push({ at, blocks: Buffer.concat(data).toString('base64') }) }
  // how near the sheet comes to what is wanted, read back as the museum reads it; and that nothing else has changed
  const now = await seen(exchanged(ktx, list[file]), B), old = await seen(ktx, B); for (const [l, { w, layers }] of now.entries()) { const on = new Set(list[file][l].at), bw = Math.ceil(w / 4); let other = 0, most = 0, sum = 0, n = 0; layers.forEach((p, y) => { for (let v = 0; v < p.length / 4; v++) { const mine = on.has(((v / w) >> 2) * bw + ((v % w) >> 2)); for (let q = 0; q < 4; q++) { if (!mine) { if (p[v * 4 + q] !== old[l].layers[y][v * 4 + q]) other++ } else { const d = Math.abs(p[v * 4 + q] - told.want[l][y][v * 4 + q]); sum += d; n++; most = Math.max(most, d) } } } }); console.log(`${file}, ${l}: ${told.points.slice(l * pieces.length, (l + 1) * pieces.length).join(' ')} points filled, ${on.size} blocks; beside what was wanted ${(sum / n).toFixed(2)} of 255, at most ${most}; ${other} points elsewhere changed`); if (other) throw new Error('something else has changed') } }
fs.writeFileSync(path.join(import.meta.dirname, 'browlight.json'), JSON.stringify(list))
