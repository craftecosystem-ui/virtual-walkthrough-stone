/**
 * What the graphics chip holds, room after room, as a visitor who goes through the whole museum fills it, and what fills it. Runs in a tree of the live museum too.
 *   npx tsx scripts/look/chip.mjs <file> <tier>
 */
import fs from 'node:fs'
import * as P from '../../src/stone/world/plan.ts'
import { open, stand } from './browser.mjs'
import { HOOK } from './chip-hook.mjs'
const [file = 'chip.json', tier = 'high'] = process.argv.slice(2), { page, close } = await open(tier, { before: HOOK }), all = {}
try {
  for (const z of P.ZONES) { const [x, w] = z.arrive, y = (z.floor ?? 0) + P.EYE; await stand(page, 'day', [x, y, w], [x, y, w - 10]); all[z.id] = await page.evaluate(async (soft) => { const { e } = S, M = window.MEM; e.film.playing = false
      for (let k = 0; k < 1500; k++) { e.stream(); if (!soft || k % 40 === 0) e.frame(0); /* without a graphics card a picture takes seconds, and what the chip would hold is the same */ await new Promise((r) => setTimeout(r, 12)); if (k > 120 && !e.busy) break }
      const mb = (n) => Math.round(n / 1e6), seen = new Set(), size = (t) => { if (!t?.isTexture || seen.has(t)) return 0; seen.add(t); return M.live.get(e.gl.properties.get(t).__webglTexture) ?? 0 }, inside = (o) => { let n = 0; o?.traverse((m) => { for (const a of [m.material].flat()) if (a) { for (const v of Object.values(a)) n += size(v); for (const u of Object.values(a.uniforms ?? {})) if (u?.value?.isTexture && !/uRock|uSky|uCube|uLit|uCut|uSh|uPanel|uMirror/.test(Object.keys(a.uniforms).find((k) => a.uniforms[k] === u))) n += size(u.value) } }); return n }, arrays = new Set(), buffers = (o) => { let n = 0; o?.traverse((m) => { for (const g of [m.geometry, ...(m.userData.all ?? [])]) if (g) for (const a of [g.index, ...Object.values(g.attributes)]) { const b = (a?.data ?? a)?.array; if (b && !arrays.has(b)) { arrays.add(b); n += b.byteLength } } }); return n }
      const works = [...e.placed.values()], by = {}; for (const k of ['far', 'near', 'full']) { const l = works.filter((q) => q[k]); by[k] = `${l.length}: ${mb(l.reduce((n, q) => n + inside(q[k]), 0))} pictures, ${mb(l.reduce((n, q) => n + buffers(q[k]), 0))} shapes` }
      by.light = mb([...(e.lits?.values() ?? [])].reduce((n, l) => n + size(l.own?.uLit?.value) + size(l.own?.uCut?.value), 0)); by.stones = mb(['uRock', 'uRockN', 'uSkyT', 'uPanel'].reduce((n, k) => n + size(e.u[k]?.value), 0)); by.rooms = mb((e.chunks ?? []).reduce((n, c) => n + buffers(c.mesh), 0)); by.plants = `${mb((e.props ?? []).reduce((n, q) => n + (q.meshes ?? []).reduce((a, m) => a + inside(m), 0), 0))} pictures, ${mb((e.props ?? []).reduce((n, q) => n + (q.meshes ?? []).reduce((a, m) => a + buffers(m), 0), 0))} shapes`
      return { all: mb(M.tex + M.comp + M.buf + M.rb), pictures: mb(M.tex), packed: mb(M.comp), shapes: mb(M.buf), targets: mb(M.rb), by } }, !!process.env.SOFT); console.log(tier, z.id.padEnd(9), JSON.stringify(all[z.id])) }
} finally { fs.writeFileSync(file, JSON.stringify(all, null, 1)); await close() }
