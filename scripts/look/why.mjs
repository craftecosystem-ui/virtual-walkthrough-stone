/**
 * Whether a slow picture is slow for what it draws or for what lies unused on the graphics chip: each place is timed as a visitor finds it who has been everywhere,
 * then once more after everything that this place does not draw has been taken off the chip. Runs in a tree of the live museum too.
 *   npx tsx scripts/look/why.mjs <file> <tier>
 */
import fs from 'node:fs'
import * as P from '../../src/stone/world/plan.ts'
import { open, stand } from './browser.mjs'
import { HOOK } from './chip-hook.mjs'
const [file = 'why.json', tier = 'low'] = process.argv.slice(2), { page, close } = await open(tier, { before: HOOK }), all = {}
try {
  await page.evaluate(() => { const { e } = S, g = e.gl.getContext(), px = new Uint8Array(4), M = window.MEM
    const once = () => { const a = performance.now(); e.mirrored = null; e.frame(0); g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); return performance.now() - a }, mid = () => { once(); once(); const t = []; for (let k = 0; k < 7; k++) t.push(once()); return +t.sort((a, b) => a - b)[3].toFixed(1) }
    const held = () => Math.round((M.tex + M.comp + M.buf + M.rb) / 1e6)
    const clear = () => { const G = new Set(), T = new Set(), roots = [e.scene, ...(e.chunks ?? []).flatMap((c) => [c.mesh, c.depth, c.source && { traverse() {}, geometry: c.source }]), ...[...e.placed.values()].flatMap((q) => [q.root, q.far, q.near, q.full])].filter(Boolean)
      for (const r of roots) { if (r.geometry) G.add(r.geometry); r.traverse?.((m) => { for (const q of [m.geometry, ...(m.userData?.all ?? [])]) if (q?.isBufferGeometry) G.add(q); for (const a of [m.material].flat()) if (a) for (const v of [...Object.values(a), ...Object.values(a.uniforms ?? {}).map((u) => u?.value)]) if (v?.isTexture && !v.isRenderTargetTexture && !v.isDepthTexture) T.add(v) }) }
      for (const q of G) q.dispose(); for (const t of T) if (t.image && t.source?.data) t.dispose() }
    window.go = async (x, y, z) => { const r = { ms: [], triangles: [], held: held() }; const turn = (k) => { const a = (k * Math.PI) / 3; e.camera.lookAt(x + Math.sin(a) * 10, y, z - Math.cos(a) * 10); e.camera.updateMatrixWorld() }
      for (let k = 0; k < 6; k++) { turn(k); for (let q = 0; q < 1500; q++) { e.stream(); e.frame(0); if (q > 2 && !e.busy && !e.lacking?.(S.get().zone)) break; await new Promise((w) => setTimeout(w, 12)) } r.ms.push(mid()); r.triangles.push(+(e.stats.triangles / 1e6).toFixed(2)) }
      clear(); r.alone = []; for (let k = 0; k < 6; k++) { turn(k); once(); r.alone.push(mid()) } r.heldAlone = held(); return r } })
  for (const z of P.ZONES) { const [x, w] = z.arrive, y = (z.floor ?? 0) + P.EYE; await stand(page, 'day', [x, y, w], [x, y, w - 10]); all[z.id] = await page.evaluate((x, y, z) => { S.e.film.playing = false; return go(x, y, z) }, x, y, w); console.log(tier, z.id.padEnd(9), JSON.stringify(all[z.id])) }
} finally { fs.writeFileSync(file, JSON.stringify(all, null, 1)); await close() }
