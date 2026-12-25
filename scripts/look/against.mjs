/**
 * What a change of STONE_FS saves: the program as it is against the ones of before, by turns in one browser, so that two openings of the museum cannot be told apart by it.
 *   npx tsx scripts/look/against.mjs <file> <tier> <before.ts,...> <room:degrees[:hour[:down]],...> [turns]
 */
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import * as P from '../../src/stone/world/plan.ts'
import { STONE_FS } from '../../src/stone/engine/shaders.ts'
import { open, stand } from './browser.mjs'
const [file, tier, befores, views, turns = '5'] = process.argv.slice(2), A = STONE_FS.split('\n')
const differ = async (before) => { const B = (await import(pathToFileURL(path.resolve(before)).href)).STONE_FS.split('\n'), hunks = [], L = Array.from({ length: A.length + 1 }, () => new Uint16Array(B.length + 1)); for (let i = A.length - 1; i >= 0; i--) for (let j = B.length - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1])
  let i = 0, j = 0; while (i < A.length || j < B.length) { if (i < A.length && j < B.length && A[i] === B[j]) { i++; j++; continue } const a = i, b = j; while ((i < A.length || j < B.length) && !(i < A.length && j < B.length && A[i] === B[j])) { if (j >= B.length || (i < A.length && L[i + 1][j] >= L[i][j + 1])) i++; else j++ } if (i === a) throw new Error('a line only the old program has: it cannot be put back by itself'); hunks.push([A.slice(a, i).join('\n'), B.slice(b, j).join('\n')]) }
  if (!hunks.length) throw new Error(before + ' is the same'); return hunks }
const olds = {}; for (const b of befores.split(',')) olds[path.basename(b, '.ts')] = await differ(b)
const { page, close } = await open(tier), all = {}
try {
  for (const v of views.split(',')) {
    const [room, deg, hour = 'day', down = '0'] = v.split(':'), z = P.ZONES.find((q) => q.id === room), a = (Number(deg) * Math.PI) / 180, eye = [z.arrive[0], (z.floor ?? 0) + P.EYE, z.arrive[1]]; await stand(page, hour, eye, [eye[0] + Math.sin(a), eye[1] - Math.tan((Number(down) * Math.PI) / 180), eye[2] - Math.cos(a)])
    const r = await page.evaluate(async (olds, turns) => { const { e } = S, g = e.gl.getContext(), px = new Uint8Array(4), mid = (l) => [...l].sort((p, q) => p - q)[l.length >> 1], made = (window.made ??= {}), said = new Set(), wrong = e.gl.debug.onShaderError; e.film.playing = false; e.gl.debug.onShaderError = () => said.add('a program does not compile')
      for (let k = 0; k < 2000; k++) { e.stream(); e.frame(0); if (k > 40 && !e.busy) break; await new Promise((s) => setTimeout(s, 12)) }
      const one = () => { const t = performance.now(); e.mirrored = null; e.frame(0); g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); return performance.now() - t }
      const time = async () => { const l = []; for (let k = 0; k < 12; k++) { const t = one(); if (k > 2) l.push(t); if (k % 3 === 2) await new Promise((s) => setTimeout(s, 30)) } return mid(l) }
      const ways = {}; for (const [n, hunks] of Object.entries(olds)) { const of = (made[n] ??= new Map()), swaps = [], add = (o) => o.traverse((m) => { if (m.isMesh && hunks.every(([q]) => m.material.fragmentShader?.includes(q))) swaps.push(m) }); for (const c of e.chunks) add(c.mesh); for (const l of e.lits.values()) add(l.group); if (!swaps.length) throw new Error(n + ': no program to change')
        const was = swaps.map((m) => m.material), by = was.map((o) => { let x = of.get(o.uuid); if (!x) { const u = o.uniforms; o.uniforms = {}; x = o.clone(); o.uniforms = u; x.uniforms = u; x.fragmentShader = hunks.reduce((s, [q, b]) => s.replace(q, () => b), o.fragmentShader); of.set(o.uuid, x) } return x })
        ways[n] = { on: () => swaps.forEach((m, i) => (m.material = by[i])), off: () => swaps.forEach((m, i) => (m.material = was[i])), got: [] }; ways[n].on(); try { await e.gl.compileAsync(e.scene, e.camera); await time() } finally { ways[n].off() } }
      await time(); let was = await time(); const base = []
      for (let k = 0; k < turns; k++) for (const w of Object.values(ways)) { w.on(); let t; try { t = await time() } finally { w.off() } const now = await time(); base.push(now); w.got.push(t - (was + now) / 2); was = now }
      e.gl.debug.onShaderError = wrong; if (said.size) throw new Error([...said].join()); if (g.isContextLost()) throw new Error('the browser has lost its graphics')
      const f = (q) => +q.toFixed(2); return { ms: f(mid(base)), saves: Object.fromEntries(Object.entries(ways).map(([n, w]) => [n, [f(mid(w.got)), f(Math.min(...w.got)), f(Math.max(...w.got))]])) } }, olds, Number(turns))
    all[v] = r; fs.writeFileSync(file, JSON.stringify(all, null, 1)); console.log(tier, v, r.ms, 'ms;', Object.entries(r.saves).map(([n, l]) => `beside ${n} it saves ${l[0]} (${l[1]} to ${l[2]})`).join(', ')) }
} finally { await close() }
