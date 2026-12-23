/**
 * White points on polished works seen from afar: how many single pixels stand far brighter than all round them, still and as the head turns.
 * Measured on one build, with the sculptures' gloss as it is and as it was, at the same instant.   node scripts/look/glint.mjs <out folder> [tier]
 */
import fs from 'node:fs'
import path from 'node:path'
import { jpeg, open, stand } from './browser.mjs'
const [out = 'out', tier = 'medium'] = process.argv.slice(2), { page, close } = await open(tier), report = {}; fs.mkdirSync(out, { recursive: true })
const WAS = [['\\+min\\(\\.3,lost\\)', ''], ['min\\(\\.45,\\.5\\*\\(', 'min(.2,.3*('], ['\\{float nv=dot\\(N,V\\);if\\(nv<\\.12\\).*?\\}', '']]
try {
  await page.setViewport({ width: 1536, height: 864, deviceScaleFactor: 1.25 }); await page.evaluate(() => { S.e.scale = 1; S.e.resize() })
  for (const id of ['battle-axe', 'fish-vessel', 'ulua-vase']) for (const far of [4, 8, 14]) {
    const s = await page.evaluate((id) => { const q = S.e.placed.get(id) ?? [...S.e.placed.values()].find((x) => x.piece.id === id); return { x: q.slot.x, y: q.slot.y, z: q.slot.z, yaw: q.slot.yaw, h: q.piece.height } }, id), a = (s.yaw * Math.PI) / 180, mid = [s.x, s.y + s.h / 2, s.z]
    await stand(page, 'day', [s.x + Math.sin(a) * far, s.y + 0.9 + far * 0.04, s.z - Math.cos(a) * far], mid)
    const r = await page.evaluate((id, WAS, h, far) => {
      const e = S.e, g = e.gl.getContext(), W = g.drawingBufferWidth, H = g.drawingBufferHeight, R = Math.min(300, Math.round((h * 1.1 * H) / (2 * Math.tan((e.camera.fov * Math.PI) / 360) * far))), w = 2 * R, root = [...e.placed.values()].find((x) => x.piece.id === id).root
      const mats = []; root.traverse((o) => { if (o.material?.fragmentShader?.includes('uPolish')) mats.push([o, o.material]) })
      const old = mats.map(([, m]) => { let f = m.fragmentShader; for (const [a, b] of WAS) { const n = f.replace(new RegExp(a), b); if (n === f) throw new Error('not in the shader: ' + a); f = n } const x = m.clone(); x.uniforms = m.uniforms; x.fragmentShader = f; return x })
      const grab = () => { e.frame(1 / 60); const a = new Uint8Array(w * w * 4); g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels((W >> 1) - R, (H >> 1) - R, w, w, g.RGBA, g.UNSIGNED_BYTE, a); return a }
      const points = (a) => { let n = 0; const l = (x, y) => { const i = (y * w + x) * 4; return a[i] * 0.3 + a[i + 1] * 0.55 + a[i + 2] * 0.15 }; for (let y = 2; y < w - 2; y++) for (let x = 2; x < w - 2; x++) { const c = l(x, y); if (c < 90) continue; const ring = []; for (let k = -2; k <= 2; k++) ring.push(l(x + k, y - 2), l(x + k, y + 2), l(x - 2, y + k), l(x + 2, y + k)); ring.sort((p, q) => p - q); if (c - ring[15] > 40) n++ } return n }
      const diff = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 45) n++; return n }
      const one = () => { const q = e.camera.quaternion.clone(), axis = e.camera.up.clone(), t = q.clone(); for (let k = 0; k < 4; k++) e.frame(1 / 60); const url = (() => { e.frame(1 / 60); const c = document.createElement('canvas'); c.width = c.height = 480; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(e.canvas, (W >> 1) - R, (H >> 1) - R, w, w, 0, 0, 480, 480); return c.toDataURL('image/jpeg', 0.95) })(); let was = null, n = 0, turn = 0; for (let k = 0; k < 9; k++) { e.camera.quaternion.copy(q).premultiply(t.setFromAxisAngle(axis, 0.0002 * k)); e.camera.updateMatrixWorld(); const a = grab(); n += points(a) / 9; if (was) turn += diff(was, a) / 8; was = a } e.camera.quaternion.copy(q); e.camera.updateMatrixWorld(); return { points: +n.toFixed(1), turn: +turn.toFixed(1), url } }
      const now = one(); mats.forEach(([o], i) => { o.material = old[i] }); const was = one(); mats.forEach(([o, m]) => { o.material = m }); return { was, now, size: w, parts: mats.length }
    }, id, WAS, s.h, far)
    for (const k of ['was', 'now']) { fs.writeFileSync(path.join(out, `glint-${id}-${far}-${tier}-${k}.jpg`), jpeg(r[k].url)); delete r[k].url }
    report[`${id} ${far} m`] = r; console.log(tier, id, far, 'm', JSON.stringify(r))
  }
} finally { fs.writeFileSync(path.join(out, `glint-${tier}.json`), JSON.stringify(report, null, 1)); await close() }
