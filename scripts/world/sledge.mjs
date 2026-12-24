/**
 * The sledge in the Quarry and what belongs to it: two hewn runners, cross-logs, the ropes that hold the block, two ropes to pull by, levers, wedges and a mallet. One light GLB, like the
 * scanned things that lie about. The timber is a scan (Rough Wood by Rob Tuytel, Poly Haven, CC0); the rope's strands are drawn here.
 *   npx tsx scripts/world/sledge.mjs <folder with rough_wood_diff.jpg and rough_wood_nor_gl.jpg>
 * Its own axes: x forwards, to the nose; y up; the middle of the block over the origin. Where it stands says scatter.mjs.
 */
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { Document, Logger, NodeIO } from '@gltf-transform/core'
import { EXTMeshoptCompression, EXTTextureWebP, KHRMeshQuantization } from '@gltf-transform/extensions'
import { meshopt } from '@gltf-transform/functions'
import { MeshoptEncoder } from 'meshoptimizer'
import sharp from 'sharp'
import * as P from '../../src/stone/world/plan.ts'
import { hash } from './kit/vec.mjs'

const src = process.argv[2], OUT = path.join(import.meta.dirname, '../../public/world'), PX = 1024, ROPE = 192, WOOD = PX - ROPE, { half: [hx, hz], y0, h } = P.SLEDGE, top = y0 + h
/* the picture: timber on the left, its grain upright; a strip of rope on the right, whose strands meet above and below */
async function sheet() {
  const wood = await sharp(path.join(src, 'rough_wood_diff.jpg')).resize(PX, PX).extract({ left: 0, top: 0, width: WOOD, height: PX }).modulate({ brightness: 1.45, saturation: 1.35 }).removeAlpha().raw().toBuffer(), nor = await sharp(path.join(src, 'rough_wood_nor_gl.jpg')).resize(PX, PX).extract({ left: 0, top: 0, width: WOOD, height: PX }).removeAlpha().raw().toBuffer()
  const col = Buffer.alloc(PX * PX * 3), nrm = Buffer.alloc(PX * PX * 3)
  for (let y = 0; y < PX; y++) for (let x = 0; x < PX; x++) {
    const o = (y * PX + x) * 3; if (x < WOOD) { const i = (y * WOOD + x) * 3; for (let k = 0; k < 3; k++) { col[o + k] = wood[i + k]; nrm[o + k] = nor[i + k] } continue }
    // three strands laid round one another, each of many yarns
    const u = (x - WOOD) / ROPE, s = u * 3 + (y / PX) * 12, f = ((s % 1) + 1) % 1, round = Math.sin(Math.PI * f), yarn = 0.5 + 0.5 * Math.sin((f * 7 - (y / PX) * 60) * 2 * Math.PI), hair = hash(x * 3.7 + Math.floor(y / 3) * 11.3), v = (0.34 + 0.62 * round ** 0.7) * (0.86 + 0.14 * yarn) * (0.88 + 0.2 * hair)
    for (let k = 0; k < 3; k++) col[o + k] = Math.min(255, [226, 196, 148][k] * v ** 0.75); nrm[o] = 128 + 80 * Math.cos(Math.PI * f); nrm[o + 1] = 128 - 26 * Math.cos(Math.PI * f); nrm[o + 2] = 220
  }
  return [col, nrm].map((b) => sharp(b, { raw: { width: PX, height: PX, channels: 3 } }).webp({ quality: 86 }).toBuffer())
}
/** A thing drawn out along a line: `line` its middle, `ring(t, a)` how far its skin lies from it. uv: [left, right, metres to one height of the sheet]. */
function mesh(fine) {
  const pos = [], nor = [], uv = [], ix = [], sub = (a, b) => a.map((v, k) => v - b[k]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l) }
  const tube = (line, N, ring, [u0, u1, long], { v0 = 0, caps = true, up = [0, 1, 0] } = {}) => {
    const n = line.length, first = pos.length / 3; let far = 0, side = null; const all = [0]; for (let i = 1; i < n; i++) all.push((far += Math.hypot(...sub(line[i], line[i - 1]))))
    const at = []; for (let i = 0; i < n; i++) {
      const T = unit(sub(line[Math.min(n - 1, i + 1)], line[Math.max(0, i - 1)])); side = unit(side ? sub(side, T.map((v) => v * dot(side, T))) : cross(Math.abs(dot(up, T)) > 0.95 ? [1, 0, 0] : up, T)); const V = cross(T, side)
      at.push([...Array(N + 1)].map((_, j) => { const a = ((j % N) / N) * 2 * Math.PI, r = ring(all[i] / far, a), c = Math.cos(a) * r, s = Math.sin(a) * r; return line[i].map((v, k) => v + side[k] * c + V[k] * s) }))
    }
    // the sheet goes up and down again, so that it never jumps
    const fold = (v) => { const q = (((v % 2) + 2) % 2); return 0.004 + 0.992 * (q > 1 ? 2 - q : q) }
    for (let i = 0; i < n; i++) for (let j = 0; j <= N; j++) { const a = sub(at[Math.min(n - 1, i + 1)][j], at[Math.max(0, i - 1)][j]), b = sub(at[i][(j + 1) % N], at[i][(j - 1 + N) % N]); pos.push(...at[i][j]); nor.push(...unit(cross(b, a)).map((v) => -v)); uv.push(u0 + (u1 - u0) * (j / N), fold(v0 + all[i] / long)) }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < N; j++) { const a = first + i * (N + 1) + j, b = a + N + 1; ix.push(a, a + 1, b, a + 1, b + 1, b) }
    if (caps) for (const i of [0, n - 1]) { const T = unit(sub(line[i], line[i ? i - 1 : 1])), c = pos.length / 3; pos.push(...line[i]); nor.push(...T); uv.push((u0 + u1) / 2, fold(v0)); for (let j = 0; j <= N; j++) { pos.push(...at[i][j]); nor.push(...T); uv.push((u0 + u1) / 2 + ((u1 - u0) / 2) * Math.cos((j / N) * 6.2832), fold(v0) * 0.5 + 0.2 + 0.05 * Math.sin((j / N) * 6.2832)) } for (let j = 0; j < N; j++) ix.push(...(i ? [c, c + 1 + j, c + 2 + j] : [c, c + 2 + j, c + 1 + j])) }
  }
  const W = (k, w = 0.2) => { const u = hash(k * 3.3) * (WOOD / PX - w - 0.01) + 0.003; return [u, u + w, 1.5] }, R = [(WOOD + 2) / PX, (PX - 2) / PX, 0.42], box = (a, b, soft = 5) => (t, q) => (Math.abs(Math.cos(q) / a) ** soft + Math.abs(Math.sin(q) / b) ** soft) ** (-1 / soft), step = (n, f) => [...Array(n + 1)].map((_, i) => f(i / n)), k = (n) => Math.max(1, Math.round(n * fine)), N = (n) => Math.max(4, Math.round(n * Math.sqrt(fine)))
  const log = (a, b, r, seed) => tube(step(k(6), (t) => a.map((v, i) => v + (b[i] - v) * t + (i === 1 ? 0.012 : 0.02) * Math.sin(t * 3.1 + seed) * Math.min(1, t * 4, (1 - t) * 4))), N(12), (t, q) => r * (1 + 0.06 * Math.sin(q * 3 + seed) + 0.05 * Math.sin(t * 9 + seed + q)) * (t < 0.01 || t > 0.99 ? 0.93 : 1), W(seed, 0.3), { v0: hash(seed) })
  // the runners, squared with the adze, their noses turned up
  for (const g of [-1, 1]) tube(step(k(18), (t) => { const x = -1.52 + 3.12 * t, e = Math.max(0, x - 0.98); return [x, 0.125 + 0.62 * e * e + 0.005 * Math.sin(x * 5 + g), g * (hz - 0.13) + 0.012 * Math.sin(x * 2.3 + g)] }), N(16), (t, q) => { const s = 1 - 0.32 * Math.max(0, (t - 0.86) / 0.14); return box(0.105, 0.12)(t, q) * s * (1 + 0.025 * Math.sin(t * 40 + q * 2) + 0.02 * Math.sin(t * 13 + g)) }, W(4 + g, 0.34), { v0: g * 0.3 })
  // the logs across them, on which the block lies
  for (const [i, x] of [-0.86, -0.42, 0.03, 0.47, 0.88].entries()) log([x, y0 - 0.085, -hz - 0.16 + 0.05 * hash(i)], [x + 0.03 * (hash(i * 3) - 0.5), y0 - 0.085, hz + 0.18 - 0.06 * hash(i + 9)], 0.078 + 0.01 * hash(i * 5), 10 + i)
  log([1.42, 0.3, -hz - 0.1], [1.42, 0.3, hz + 0.1], 0.05, 21)
  // rope: round the block and the runners twice, once along it, each a little slack at the corners
  const rope = (line, r = 0.017) => tube(line, N(8), () => r, R, { caps: true }), round = (pts, m) => { const out = []; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], n = Math.max(1, k(m)); for (let j = 0; j < n; j++) out.push(a.map((v, q) => v + ((b[q] - v) * j) / n)) } return out }
  const loop = (c, u, v, tilt) => { const s = 0.05, [a, b] = [u + 0.03, v], p = [[-a, b - s], [-a + s, b], [a - s, b], [a, b - s], [a, -b + s], [a - s, -b], [-a + s, -b], [-a, -b + s]]; const l = round(p, 4).map(([q, w]) => c(q, w + 0, tilt * (q / a))); return [...l, l[0], l[1]] }
  // they go under the cross-logs and over the runners, so that these slide free
  const low = 0.25, high = top + 0.012, mid = (high + low) / 2; for (const [x, t] of [[-0.6, 0.05], [0.52, -0.06], [0.58, -0.02]]) rope(loop((q, w, o) => [x + o, mid + w, q], hz, (high - low) / 2, t))
  rope(loop((q, w, o) => [q, (high + y0) / 2 - 0.01 + w, 0.1 + o], hx, (high - y0) / 2 + 0.01, 0.08))
  // a knot on the top, its ends hanging
  for (const [a, b] of [[0, 1], [2.1, -1]]) rope(step(k(10), (t) => [0.54 + 0.05 * Math.cos(a + t * 5.5) * (1 - t * 0.4) + 0.05 * t, top + 0.034 + 0.018 * Math.sin(t * 6 + a), 0.1 + 0.05 * Math.sin(a + t * 5.5) + b * 0.12 * t * t]))
  // two ropes to pull by, from the noses out over the floor, one ending in a coil
  for (const g of [-1, 1]) { const y = (s) => Math.max(0.019, 0.31 - 0.75 * s); rope(step(k(34), (t) => { const s = t * 2.1; return [1.42 + s * (0.98 - 0.06 * g), y(s), g * (hz - 0.16 - 0.2 * Math.min(1, s)) + 0.13 * Math.sin(s * 2.4 + g) * Math.min(1, s * 1.2)] })); if (g > 0) rope(step(k(90), (t) => { const a = t * 4.4 * 2 * Math.PI, r = 0.34 - 0.036 * (a / 6.283) + 0.012 * Math.sin(a * 1.7); return [3.58 + r * Math.cos(a), 0.019 + 0.012 * Math.sin(a * 0.9) ** 2 + (t > 0.72 ? 0.03 : 0), 0.62 + r * Math.sin(a)] })) }
  // two levers, one under the block's heel; wedges and the mallet on the floor beside it
  log([-1.95, 0.72, 0.28], [-0.95, 0.3, 0.16], 0.036, 31); log([-1.3, 0.045, -hz - 0.52], [0.75, 0.045, -hz - 0.36], 0.04, 33)
  for (let i = 0; i < 7; i++) { const a = hash(i * 7.1) * 6.28, c = [-0.35 + 0.13 * i + 0.05 * hash(i), 0.022, hz + 0.44 + 0.2 * hash(i * 3.3)], d = [Math.cos(a) * 0.09, 0, Math.sin(a) * 0.09]; tube([c.map((v, q) => v - d[q]), c.map((v, q) => v + d[q])], 4, (t, q) => (t > 0.5 ? 0.007 : 0.026) * (1 + 0.1 * Math.sin(q + i)), W(40 + i, 0.09)) }
  { const c = [0.72, 0.075, hz + 0.6]; tube([[c[0] - 0.12, c[1], c[2] - 0.03], [c[0] + 0.12, c[1], c[2] + 0.03]], N(12), () => 0.072, W(60, 0.3)); log(c, [c[0] + 0.1, 0.03, c[2] - 0.42], 0.018, 61) }
  return { pos, nor, uv, ix }
}
await MeshoptEncoder.ready; const doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene(); doc.createExtension(EXTTextureWebP).setRequired(true)
const [col, nrm] = await Promise.all(await sheet()), tex = (b) => doc.createTexture().setImage(b).setMimeType('image/webp'), mat = doc.createMaterial('timber').setBaseColorTexture(tex(col)).setNormalTexture(tex(nrm)); let r = 0
for (const [name, fine] of [['near', 1], ['far1', 0.42], ['far2', 0.14]]) {
  const { pos, nor, uv, ix } = mesh(fine), acc = (type, A, T = Float32Array) => doc.createAccessor().setType(type).setArray(T.from(A)).setBuffer(buffer); for (let k = 0; k < pos.length; k += 3) r = Math.max(r, Math.hypot(pos[k], pos[k + 1] - 0.5, pos[k + 2]))
  scene.addChild(doc.createNode(name).setMesh(doc.createMesh(`sledge-${name}`).addPrimitive(doc.createPrimitive().setMaterial(mat).setIndices(acc('SCALAR', ix, Uint32Array)).setAttribute('POSITION', acc('VEC3', pos)).setAttribute('NORMAL', acc('VEC3', nor)).setAttribute('TEXCOORD_0', acc('VEC2', uv))))); console.log('sledge', name, ix.length / 3)
}
doc.setLogger(new Logger(Logger.Verbosity.ERROR)); await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'medium' }))
const bin = Buffer.from(await new NodeIO().registerExtensions([EXTMeshoptCompression, EXTTextureWebP, KHRMeshQuantization]).registerDependencies({ 'meshopt.encoder': MeshoptEncoder }).writeBinary(doc)), file = `prop-sledge.${crypto.createHash('sha1').update(bin).digest('hex').slice(0, 8)}.glb`
for (const f of fs.readdirSync(OUT)) if (f.startsWith('prop-sledge.')) fs.rmSync(path.join(OUT, f)); fs.writeFileSync(path.join(OUT, file), bin); console.log(file, (bin.length / 1024) | 0, 'KB', 'r', r.toFixed(2))
