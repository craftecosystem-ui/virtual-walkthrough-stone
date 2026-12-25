/**
 * The moon's face for the night (src/stone/engine/moon.ts): NASA's map of it seen from the earth, a little past full.
 *   node scripts/world/moon.mjs <lroc_color_poles_4k>      makes public/world/moon.1k.webp and moon.512.webp
 * The map: NASA's Scientific Visualization Studio, CGI Moon Kit (Ernie Wright, Noah Petro), from the LRO camera's mosaic. https://svs.gsfc.nasa.gov/4720
 */
import path from 'node:path'
import sharp from 'sharp'
const OUT = path.join(import.meta.dirname, '../../public/world'), D = Math.PI / 180
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
async function face(map, N, name) {
  const { data, info } = await sharp(map).removeAlpha().raw().toBuffer({ resolveWithObject: true }), out = Buffer.alloc(N * N * 3), T = 24 * D, sun = [Math.sin(24 * D), 0.06, Math.cos(24 * D)], at = (x, y, c) => data[(Math.min(info.height - 1, Math.max(0, y)) * info.width + ((x + info.width) % info.width)) * info.channels + c]
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const X = ((i + 0.5) / N * 2 - 1) * 1.03, Y = (1 - (j + 0.5) / N * 2) * 1.03, r = Math.hypot(X, Y), o = (j * N + i) * 3, k = Math.min(1, 0.999 / Math.max(r, 1e-6)), x = X * k, y = Y * k, z = Math.sqrt(Math.max(0, 1 - x * x - y * y)), n = [x * Math.cos(T) + y * Math.sin(T), -x * Math.sin(T) + y * Math.cos(T), z] // it leans as it does after midnight
    const lon = Math.atan2(n[0], n[2]), lat = Math.asin(n[1]), fx = (lon / (2 * Math.PI) + 0.5) * info.width - 0.5, fy = (0.5 - lat / Math.PI) * info.height - 0.5, x0 = Math.floor(fx), y0 = Math.floor(fy), light = ss(-0.02, 0.22, x * sun[0] + y * sun[1] + z * sun[2])
    for (let c = 0; c < 3; c++) { const v = (at(x0, y0, c) * (1 - fx + x0) + at(x0 + 1, y0, c) * (fx - x0)) * (1 - fy + y0) + (at(x0, y0 + 1, c) * (1 - fx + x0) + at(x0 + 1, y0 + 1, c) * (fx - x0)) * (fy - y0); out[o + c] = Math.min(255, Math.round((((v / 255) ** 1.9 * 1.75 * (0.03 + 0.97 * light)) ** (1 / 2.2)) * 255)) }
  }
  return sharp(out, { raw: { width: N, height: N, channels: 3 } }).webp({ quality: 90, effort: 6 }).toFile(`${OUT}/${name}`)
}
for (const [n, name] of [[1024, 'moon.1k.webp'], [512, 'moon.512.webp']]) console.log(name, (await face(process.argv[2], n, name)).size)
