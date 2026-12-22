/**
 * Scanned stone and photographed skies -> public/world. All CC0 (Poly Haven, ambientCG).
 *   node scripts/world/textures.mjs <dir with tex/ hdr/> <ambientCG dir> [stone|sky|all]
 * Stone: three images per layer and size: c = colour as scanned, n = normal x, y + roughness, h = height + crevice shade.
 * Sky: upper half of the HDR as a power-coded WebP with the sun's disc cut out; the sun and the sky's light are measured
 * from the photograph and written to src/stone/world/skies.json, so light on the stone and the picture of the sky agree.
 */
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
const [ph, acg, what = 'all'] = process.argv.slice(2), root = path.resolve(import.meta.dirname, '../..'), OUT = path.join(root, 'public/world')
const P = (n) => ({ c: `${ph}/tex/${n}_d.jpg`, n: `${ph}/tex/${n}_n.jpg`, r: `${ph}/tex/${n}_r.jpg`, h: `${ph}/tex/${n}_h.jpg`, a: `${ph}/tex/${n}_a.jpg` })
const A = (n) => ({ c: `${acg}/${n}/${n}_2K-JPG_Color.jpg`, n: `${acg}/${n}/${n}_2K-JPG_NormalGL.jpg`, r: `${acg}/${n}/${n}_2K-JPG_Roughness.jpg`, h: `${acg}/${n}/${n}_2K-JPG_Displacement.jpg` })
/** Order = layer number in the shader. */
export const LAYERS = [['cliff_side', P], ['rock_face_03', P], ['red_sand', P], ['Marble012', A], ['red_sandstone_pavement', P], ['Marble016', A], ['worn_rock_natural_01', P], ['rocky_trail', P], ['quarry_wall_02', P]]
const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }

async function stone() {
  const mean = await Promise.all(LAYERS.map(async ([name, F], k) => {
    const f = F(name), one = (p, s, ch) => sharp(p).resize(s, s).removeAlpha().toColourspace(ch === 1 ? 'b-w' : 'srgb').raw().toBuffer()
    for (const s of [2048, 1024]) {
      const N = s * s, [n, r, h, a] = await Promise.all([one(f.n, s, 3), one(f.r, s, 1), one(f.h, s, 1), f.a && fs.existsSync(f.a) ? one(f.a, s, 1) : null]), nr = Buffer.alloc(N * 3), ha = Buffer.alloc(N * 3)
      for (let i = 0; i < N; i++) { nr[i * 3] = n[i * 3]; nr[i * 3 + 1] = n[i * 3 + 1]; nr[i * 3 + 2] = r[i]; ha[i * 3] = h[i]; ha[i * 3 + 1] = a ? a[i] : 255 }
      const raw = { raw: { width: s, height: s, channels: 3 } }, t = s === 2048 ? '2k' : '1k'
      await Promise.all([sharp(f.c).resize(s, s).webp({ quality: 88, smartSubsample: true }).toFile(`${OUT}/s${k}c.${t}.webp`), sharp(nr, raw).webp({ quality: 88, smartSubsample: true }).toFile(`${OUT}/s${k}n.${t}.webp`), sharp(ha, raw).webp({ quality: 82 }).toFile(`${OUT}/s${k}h.${t}.webp`)])
    }
    const c = await one(f.c, 256, 3), m = [0, 0, 0]; for (let i = 0; i < c.length; i++) m[i % 3] += lin(c[i]) / (c.length / 3)
    return m.map((v) => +v.toFixed(4))
  }))
  fs.writeFileSync(path.join(root, 'src/stone/world/layers.json'), JSON.stringify(Object.fromEntries(LAYERS.map(([n], k) => [n, { layer: k, mean: mean[k] }])), null, 1))
  LAYERS.forEach(([n], k) => console.log(k, n.padEnd(26), mean[k].join(' ')))
}

function hdr(f) {
  const b = fs.readFileSync(f); let p = 0; const line = () => { let s = ''; while (b[p] !== 10) s += String.fromCharCode(b[p++]); p++; return s }; while (line() !== '');
  const m = line().split(' '), H = +m[1], W = +m[3], o = new Float32Array(W * H * 3), r = new Uint8Array(W * 4)
  for (let y = 0; y < H; y++) { p += 4; for (let c = 0; c < 4; c++) { let x = 0; while (x < W) { let n = b[p++]; if (n > 128) { n -= 128; const v = b[p++]; while (n--) r[c * W + x++] = v } else while (n--) r[c * W + x++] = b[p++] } } for (let x = 0; x < W; x++) { const e = r[3 * W + x], s = e ? 2 ** (e - 136) : 0; for (let c = 0; c < 3; c++) o[(y * W + x) * 3 + c] = r[c * W + x] * s } }
  return { W, H, o }
}
const RANGE = 3
async function sky(hour, file) {
  const { W, H, o } = hdr(`${ph}/hdr/${file}.hdr`), at = (x, y, c) => o[(y * W + ((x + W) % W)) * 3 + c]; let mx = 0, mi = 0
  for (let i = 0; i < (W * H) / 2; i++) { const v = o[i * 3] + o[i * 3 + 1] + o[i * 3 + 2]; if (v > mx) { mx = v; mi = i } }
  const sy = Math.floor(mi / W), sx = mi % W, el = 90 - ((sy + 0.5) / H) * 180, D = Math.PI / 180, dir = (x, y) => { const a = ((x + 0.5) / W) * 2 * Math.PI, t = ((y + 0.5) / H) * Math.PI; return [Math.sin(t) * Math.cos(a), Math.cos(t), Math.sin(t) * Math.sin(a)] }, S = dir(sx, sy), sun = [0, 0, 0], sk = [0, 0, 0], hz = [0, 0, 0]; let nh = 0
  const rows = H / 2, out = Buffer.alloc(W * rows * 3); void D
  for (let y = 0; y < rows; y++) { const t = ((y + 0.5) / H) * Math.PI, dw = Math.sin(t) * (Math.PI / H) * ((2 * Math.PI) / W)
    for (let x = 0; x < W; x++) { const d = dir(x, y), c0 = d[0] * S[0] + d[1] * S[1] + d[2] * S[2], disc = c0 > 0.99925
      for (let c = 0; c < 3; c++) { const v = at(x, y, c); if (c0 > 0.9975) sun[c] += v * dw; else sk[c] += (v * dw * Math.cos(t)) / Math.PI; if (y > rows * 0.93) { hz[c] += Math.min(v, 2); if (!c) nh++ } const q = Math.min(1, (disc ? RANGE : v) / RANGE) ** (1 / 2.4) * 255; out[(y * W + x) * 3 + c] = Math.max(0, Math.min(255, Math.round(q + Math.random() - 0.5))) } } }
  for (const [w, t] of [[4096, '4k'], [2048, '2k']]) await sharp(out, { raw: { width: W, height: rows, channels: 3 } }).resize(w, w / 4, { fit: 'fill' }).webp({ quality: 99, smartSubsample: true, effort: 6 }).toFile(`${OUT}/sky-${hour}.${t}.webp`)
  const r = (a, k = 1) => a.map((v) => +(v * k).toFixed(4)); console.log(hour, 'el', el.toFixed(1), 'sun', r(sun), 'sky', r(sk), 'horizon', r(hz, 1 / nh)); return { file, el: +el.toFixed(2), u: +((sx + 0.5) / W).toFixed(5), range: RANGE, sun: r(sun), sky: r(sk), horizon: r(hz, 1 / nh) }
}
if (what !== 'sky') await stone()
if (what !== 'stone') { const [day, gold, night] = await Promise.all([sky('day', 'kloofendal_48d_partly_cloudy_puresky'), sky('gold', 'qwantani_late_afternoon_puresky'), sky('night', 'qwantani_moon_noon_puresky')]); fs.writeFileSync(path.join(root, 'src/stone/world/skies.json'), JSON.stringify({ day, gold, night }, null, 1)) }
