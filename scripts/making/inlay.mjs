/** Bakes one sector of the inlay design: red = distance to the nearest outline (128 is on it, darker is inside), green = that piece's place round the sector, blue = its ring. Run: node --import tsx scripts/making/inlay.mjs */
import sharp from 'sharp'
import { HALF, PIC, PIECES, turnOf } from '../../src/stone/making/design.ts'
const W = PIC.px, H = Math.round((W * PIC.h) / PIC.w), out = Buffer.alloc(W * H * 3), all = []
for (const s of [-1, 0, 1]) for (const q of PIECES) { const a = s * 2 * HALF, c = Math.cos(a), n = Math.sin(a), p = q.p.map(([x, y]) => [x * c + y * n, -x * n + y * c]); all.push({ p, f: turnOf(q.p, 0) * 8, ring: q.ring, box: [Math.min(...p.map((v) => v[0])), Math.max(...p.map((v) => v[0])), Math.min(...p.map((v) => v[1])), Math.max(...p.map((v) => v[1]))] }) }
for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
  const x = ((i + 0.5) / W - 0.5) * PIC.w, y = ((j + 0.5) / H) * PIC.h - 0.03; let d = PIC.near, own = null
  for (const q of all) { const b = q.box; if (x < b[0] - d || x > b[1] + d || y < b[2] - d || y > b[3] + d) continue
    let m = 1e9, inside = false; for (let e = 0, n = q.p.length, k = n - 1; e < n; k = e++) { const a = q.p[e], c = q.p[k], vx = c[0] - a[0], vy = c[1] - a[1], wx = x - a[0], wy = y - a[1], t = Math.max(0, Math.min(1, (wx * vx + wy * vy) / (vx * vx + vy * vy || 1))); m = Math.min(m, Math.hypot(wx - vx * t, wy - vy * t)); if (a[1] > y !== c[1] > y && x < ((c[0] - a[0]) * (y - a[1])) / (c[1] - a[1]) + a[0]) inside = !inside }
    const s = inside ? -m : m; if (s < d) { d = s; own = q } }
  const o = (j * W + i) * 3; out[o] = Math.round(Math.max(0, Math.min(255, 128 + (d / PIC.near) * 127))); out[o + 1] = own ? Math.round(Math.max(0, Math.min(1, own.f)) * 255) : 0; out[o + 2] = own ? own.ring * 100 : 200
}
const r = await sharp(out, { raw: { width: W, height: H, channels: 3 } }).webp({ lossless: true, effort: 6 }).toFile('public/making/inlay.webp'); console.log(PIECES.length * 8 - 7, 'pieces', r.size, 'bytes')
if (process.argv[2]) await sharp(out, { raw: { width: W, height: H, channels: 3 } }).extractChannel(0).png().toFile(process.argv[2]) // to look at
