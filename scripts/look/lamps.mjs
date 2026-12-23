/**
 * The lamps on the works: two works of every room by day and by night, how much of each is burnt out to white, and its mean colour.
 *   npx tsx scripts/look/lamps.mjs <out folder> <tier>
 */
import fs from 'node:fs'
import path from 'node:path'
import * as P from '../../src/stone/world/plan.ts'
import { jpeg, open, stand } from './browser.mjs'
const [out = 'out', tier = 'high'] = process.argv.slice(2), { page, close } = await open(tier), rows = []; fs.mkdirSync(out, { recursive: true })
try {
  await page.setViewport({ width: 900, height: 900, deviceScaleFactor: 1 }); await page.evaluate(() => { S.e.scale = 1; S.e.resize(); S.set({ rain: false }) })
  const works = await page.evaluate(() => { const by = {}; for (const q of S.e.placed.values()) (by[q.slot.zone] ??= []).push([q.piece.id, q.slot.x, q.slot.y, q.slot.z, q.slot.yaw, q.piece.height]); return by })
  for (const [zone, all] of Object.entries(works)) for (const [id, x, y, z, yaw, h] of [all[0], all[all.length >> 1]].filter((w, i, l) => l.indexOf(w) === i)) for (const hour of ['day', 'night']) {
    const a = (yaw * Math.PI) / 180, d = Math.max(1.6, h * 1.5), eye = [x + Math.sin(a) * d, y + h * 0.55, z - Math.cos(a) * d], url = await stand(page, hour, eye, [x, y + h * 0.5, z])
    // the work is what changes when its stone is taken for black
    const got = await page.evaluate((id) => { const e = S.e, q = e.placed.get(id), g = e.gl.getContext(), X = g.drawingBufferWidth, Y = g.drawingBufferHeight, grab = () => { e.frame(0); const a = new Uint8Array(X * Y * 4); g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, X, Y, g.RGBA, g.UNSIGNED_BYTE, a); return a }, a = grab(); const was = q.uniforms.uHas.value.clone(), tint = q.uniforms.uTint.value.clone(), mats = []; q.root.traverse((o) => { if (o.isMesh) mats.push([o.material.uniforms, o.material.uniforms.uMap?.value]) }); for (const [u] of mats) if (u.uTint) u.uTint.value.set(0, 0, 0); const b = grab(); q.uniforms.uTint.value.copy(tint); q.uniforms.uHas.value.copy(was); let n = 0, burnt = 0, sum = [0, 0, 0]; for (let i = 0; i < a.length; i += 4) { if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) < 24) continue; n++; if (Math.min(a[i], a[i + 1], a[i + 2]) > 247) burnt++; for (let k = 0; k < 3; k++) sum[k] += a[i + k] } return { share: +(n / (X * Y)).toFixed(3), burnt: n ? +((burnt / n) * 100).toFixed(2) : null, mean: sum.map((s) => Math.round(s / (n || 1))) } }, id)
    rows.push({ zone, id, hour, ...got }); fs.writeFileSync(path.join(out, `lamp-${zone}-${id}-${hour}.jpg`), jpeg(url)) }
  console.table(rows.map((r) => ({ ...r, mean: r.mean.join(' ') })))
} finally { fs.writeFileSync(path.join(out, 'lamps.json'), JSON.stringify(rows, null, 1)); await close() }
