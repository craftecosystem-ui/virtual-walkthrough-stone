/**
 * Lays the light of the small oil bowls on the niches' sills (nightbowls.ts) into the finished light sheets, without a bake: each point of stone within a bowl's reach looks at its flame, past the stone that
 * stands between, and what it gets is added to the light of the lamps that lies there. Floors are left as they are. Only the blocks of four by four points under it are packed anew (browlight.mjs); no other point changes.
 * A bake lights these bowls by itself (DIYAS), so this is for the sheets of the bake before them, and once: the room's `bowls` in the list says how many its sheet holds.
 * The rooms of OLDER have bowls whose light the bake of December 2026 counted without writing from which side it comes; they are given the side, and their light stays as it is.
 *   npx tsx scripts/world/bowlfill.mjs <world folder> [count] [rooms, by comma]        count: change nothing; needs Khronos' ktx on the path
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import * as THREE from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import sharp from 'sharp'
import * as P from '../../src/stone/world/plan.ts'
import { exchanged } from './browlight.mjs'
import { seen, stone } from './sheet.mjs'
const [dir, ...more] = process.argv.slice(2), count = more[0] === 'count' && !!more.shift(), OLDER = { upper: P.WALK_BOWLS.map((b) => [...b, 0.2]), dawn: P.DAWN_BOWLS, moon: P.MOON_BOWLS, sanctum: P.ALTAR_BOWLS }, MAN = path.join(dir, 'manifest.json'), man = JSON.parse(fs.readFileSync(MAN, 'utf8')), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bowl-')), sha = (b) => createHash('sha1').update(b).digest('hex').slice(0, 8)
const REACH = Math.sqrt(12), LOOKS = 12, total = {}
for (const room of more[0]?.split(',') ?? [...new Set(P.NIGHT_BOWLS.map((b) => b[4]))]) {
  const r = man.rooms[room], bowls = P.NIGHT_BOWLS.filter((b) => b[4] === room); if (r.bowls || r.sided) throw new Error(`the sheet of ${room} has been given its bowls already`)
  const older = OLDER[room] ?? []
  const own = fs.readdirSync(dir).filter((f) => new RegExp(`^${room}-(stone|plain)\\.[0-9a-f]+\\.glb$`).test(f)).map((f) => stone(path.join(dir, f))), tri = [] // the faces within reach, for the light and for the shadows
  for (const g of own) for (let f = 0; f < g.faces.length; f += 3) { const v = [g.faces[f], g.faces[f + 1], g.faces[f + 2]], c = [0, 1, 2].map((q) => v.map((k) => g.at[k * 3 + q])); if ([...bowls, ...older].some((b) => [0, 1, 2].every((q) => Math.min(...c[q]) < b[q] + REACH && Math.max(...c[q]) > b[q] - REACH))) tri.push({ g, v }) }
  const pos = new Float32Array(tri.length * 9); tri.forEach(({ g, v }, i) => v.forEach((k, j) => { for (let q = 0; q < 3; q++) pos[i * 9 + j * 3 + q] = g.at[k * 3 + q] })); const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const bvh = new MeshBVH(geo, { indirect: true }), ray = new THREE.Ray()
  /** What the bowls give a point of stone that faces along N: straight, as light.mjs reckons a small flame, each look to another place of it; and a little that comes back from the stone about. */
  const given = (O, N, T, bowls) => { let L = 0; const U = [N[1] * T[2] - N[2] * T[1], N[2] * T[0] - N[0] * T[2], N[0] * T[1] - N[1] * T[0]], side = [0, 0]; for (const [bx, by, bz, power] of bowls) { const e = [bx - O[0], by + 0.2 - O[1], bz - O[2]], q2 = e[0] ** 2 + e[1] ** 2 + e[2] ** 2; if (q2 > 12) continue; const q = Math.sqrt(q2), c = (N[0] * e[0] + N[1] * e[1] + N[2] * e[2]) / q, full = (power / (4 * Math.PI * (q2 + 0.12))) * (1 - q2 / 12); let open = 0
    if (c > 0) for (let k = 0; k < LOOKS; k++) { const a = k * 2.39996, w = 0.03 * Math.sqrt((k + 0.5) / LOOKS), to = [e[0] + Math.cos(a) * w, e[1] + 0.05 * ((k * 0.618) % 1) - 0.025, e[2] + Math.sin(a) * w], l = Math.hypot(...to); ray.origin.set(O[0] + N[0] * 0.012, O[1] + N[1] * 0.012, O[2] + N[2] * 0.012); ray.direction.set(to[0] / l, to[1] / l, to[2] / l); if (!bvh.raycastFirst(ray, THREE.DoubleSide, 0, l - 0.06)) open++ }
    const w = full * Math.max(0, c) * (open / LOOKS); L += w + full * 0.05 * (0.6 + 0.4 * c); if (w) [T, U].forEach((t, k) => (side[k] += ((w / Math.max(c, 0.25)) * (t[0] * e[0] + t[1] * e[1] + t[2] * e[2])) / q)) } return [L, side] }
  const next = {}; for (const which of ['light', 'lightSmall']) { const file = r[which], ktx = fs.readFileSync(path.join(dir, file)), want = await seen(ktx), before = want.map((l) => l.layers.map((p) => p.slice())), list = [], top = r.most[3]
    for (const [l, { w, h, layers }] of want.entries()) { const got = new Map() // point: [how far outside its face, light]
      for (const { g, v } of tri) { const uv = v.map((k) => [g.map[k * 4] * w - 0.5, g.map[k * 4 + 1] * h - 0.5]), n0 = v.reduce((s, k) => s + g.facing[k * 3 + 1], 0) / 3, y0 = Math.min(...v.map((k) => g.at[k * 3 + 1])); if (n0 > 0.9 && [...bowls, ...older].every((b) => y0 < b[1] - 0.6)) continue // the floor
        const [[ax, ay], [bx, by], [cx, cy]] = uv, D = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (Math.abs(D) < 1e-9) continue
        for (let y = Math.max(0, Math.floor(Math.min(ay, by, cy) - 1)); y <= Math.min(h - 1, Math.ceil(Math.max(ay, by, cy) + 1)); y++) for (let x = Math.max(0, Math.floor(Math.min(ax, bx, cx) - 1)); x <= Math.min(w - 1, Math.ceil(Math.max(ax, bx, cx) + 1)); x++) {
          let b = ((x - ax) * (cy - ay) - (cx - ax) * (y - ay)) / D, c = ((bx - ax) * (y - ay) - (x - ax) * (by - ay)) / D, a = 1 - b - c; const [A, B, C] = [a, b, c].map((k) => Math.max(0, k)), s = A + B + C, out = Math.hypot((ax * A + bx * B + cx * C) / s - x, (ay * A + by * B + cy * C) / s - y); if (out > 1.5) continue; const id = y * w + x, had = got.get(id); if (had && had[0] <= out) continue
          const on = (src, q) => (src[v[0] * 3 + q] * A + src[v[1] * 3 + q] * B + src[v[2] * 3 + q] * C) / s, O = [0, 1, 2].map((q) => on(g.at, q)), N = [0, 1, 2].map((q) => on(g.facing, q)), len = Math.hypot(...N) || 1; const n = N.map((k) => k / len), t = [0, 1, 2].map((q) => (g.along[v[0] * g.wide + q] * A + g.along[v[1] * g.wide + q] * B + g.along[v[2] * g.wide + q] * C) / s), k = t[0] * n[0] + t[1] * n[1] + t[2] * n[2], f = t.map((x, q) => x - n[q] * k), m = Math.hypot(...f); if (m < 0.2) { got.set(id, [out, given(O, n, [0, 0, 0], bowls), null]); continue } const T = f.map((x) => x / m); got.set(id, [out, given(O, n, T, bowls), older.length ? given(O, n, T, older) : null]) } }
      const p = layers[1], bw = Math.ceil(w / 4), touched = new Set(); let most = 0; for (const [id, [, [L, side], old]] of got) { const was = p[id * 4 + 2], had = (was / 255) ** 2 * top, now = Math.min(255, Math.round(255 * Math.sqrt((had + L) / top))); let turned = false; if (had + L > 1e-6) for (const k of [0, 1]) { const at = id * 4 + 2 + k, s0 = (layers[2][at] / 255 - 0.5) * 4, s1 = (s0 * had + side[k] + (old ? old[1][k] : 0)) / (had + L), q = Math.max(0, Math.min(255, Math.round((0.5 + s1 / 4) * 255))); if (Math.abs(q - layers[2][at]) > 1) { layers[2][at] = q; turned = true } } // from which side: light.mjs, `into`
        if (now === was && !turned) continue; p[id * 4 + 2] = now; most = Math.max(most, now); touched.add(((id / w) >> 2) * bw + ((id % w) >> 2)) }
      total[`${room} ${which} ${l}`] = `${bowls.length} bowls, ${got.size} points looked at, ${touched.size} blocks of ${bw * Math.ceil(h / 4)}, brightest ${most} of 255`; console.log(`${room} ${which} ${l}: ${total[`${room} ${which} ${l}`]}`); if (count) continue
      const at = [...touched].sort((a, b) => a - b), row = 64, W = row * 4, H = Math.ceil(at.length / row) * 4, data = []
      for (const [y, q] of layers.entries()) { const d = new Uint8Array(W * H * 4); at.forEach((b, k) => { for (let j = 0; j < 4; j++) for (let i = 0; i < 16; i++) d[((((k / row) | 0) * 4 + j) * W + (k % row) * 4) * 4 + i] = q[((((b / bw) | 0) * 4 + j) * w + (b % bw) * 4) * 4 + i] ?? 0 })
        const png = path.join(tmp, `${room}-${which}-${l}-${y}.png`), out = png.replace('.png', '.ktx2'); await sharp(d, { raw: { width: W, height: H, channels: 4 } }).png().toFile(png); execFileSync('ktx', ['create', '--format', 'R8G8B8A8_UNORM', '--assign-tf', 'linear', '--encode', 'uastc', '--uastc-quality', '4', png, out], { stdio: 'inherit' }); const k = fs.readFileSync(out), from = Number(k.readBigUInt64LE(80)); if (k.readUInt32LE(44)) throw new Error('packed twice'); data.push(k.subarray(from, from + at.length * 16)) }
      list.push({ at, blocks: Buffer.concat(data).toString('base64') }) }
    if (count) continue; const b = exchanged(ktx, list)
    // read back as the museum reads it: how near it comes, and that nothing else has changed
    for (const [l, { w, layers }] of (await seen(b)).entries()) { const on = new Set(list[l].at), bw = Math.ceil(w / 4); let other = 0, most = 0, sum = 0, n = 0; layers.forEach((p, y) => { for (let v = 0; v < p.length / 4; v++) { const mine = on.has(((v / w) >> 2) * bw + ((v % w) >> 2)); for (let q = 0; q < 4; q++) if (!mine) { if (p[v * 4 + q] !== before[l][y][v * 4 + q]) other++ } else { const d = Math.abs(p[v * 4 + q] - want[l].layers[y][v * 4 + q]); sum += d; n++; most = Math.max(most, d) } } }); console.log(`  read back: beside what was wanted ${(sum / Math.max(1, n)).toFixed(2)} of 255, at most ${most}; ${other} numbers elsewhere changed`); if (other) throw new Error('something else has changed') }
    next[which] = [file, b] }
  if (count) continue
  for (const [which, [old, b]] of Object.entries(next)) { const name = old.replace(/[0-9a-f]{8}(?=[.]ktx2$)/, sha(b)); for (const o of Object.values(man.rooms)) for (const e of o.files) if (e.file === old) Object.assign(e, { file: name, bytes: b.length }); fs.unlinkSync(path.join(dir, old)); fs.writeFileSync(path.join(dir, name), b); r[which] = name; console.log(`${room}: ${old} is now ${name}`) }
  if (bowls.length) r.bowls = bowls.length; if (older.length) r.sided = older.length
}
if (!count) fs.writeFileSync(MAN, JSON.stringify(man))
