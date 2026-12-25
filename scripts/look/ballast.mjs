/**
 * Whether a full graphics card is what makes a picture slow: the same view as it is, with so many megabytes of ballast that nobody reads, without the first pass, and with everything taken off the chip that this picture does not use.
 * It says as well how many faces the chip is given for one picture while time runs, target by target, and what stands differently in the engine after another way there. The same in any tree of this museum, the live one too.
 *   npx tsx scripts/look/ballast.mjs <file> <tier> <room,room,...:degrees[;the next way]> [turns] [megabytes]      a browser of its own for every way; the last room of a way is measured
 */
import fs from 'node:fs'
import * as P from '../../src/stone/world/plan.ts'
import { open, stand } from './browser.mjs'
const HOOK = (soft) => {
  const G = WebGL2RenderingContext.prototype, first = {}, H = (window.HOOK = { on: false, size: new Map(), tex: new Set(), list: new Set(), buf: new Set(), fb: new Set(), faces: new Map(), parts: new Map(), of: new Map() })
  const at = {}, unit = new Map(); let u = 0, vao = null, fb = null, rb = null; const face = (t) => (t >= 0x8515 && t <= 0x851a ? 0x8513 : t)
  const half = new Set([0x9274, 0x9275, 0x83f0, 0x8dbb, 0x9270]), whole = new Set([0x8e8c, 0x8e8d, 0x8e8e, 0x8e8f, 0x93b0, 0x93d0, 0x9278, 0x9279, 0x83f3, 0x8dbd, 0x9272]), wide = { 0x881a: 8, 0x8814: 16, 0x81a5: 2, 0x8229: 1, 0x822b: 2, 0x823c: 8, 0x8d70: 16, 0x822d: 2, 0x8230: 8, 0x8232: 1, 0x8238: 2 }
  const one = (f, w, h) => (half.has(f) || whole.has(f) ? Math.ceil(w / 4) * Math.ceil(h / 4) * (half.has(f) ? 8 : 16) : w * h * (wide[f] ?? 4)), chain = (f, w, h, d, l) => { let s = 0; for (let i = 0; i < l; i++) s += one(f, Math.max(1, w >> i), Math.max(1, h >> i)) * d; return s }
  const wrap = (n, f) => { const was = G[n]; first[n] = was; G[n] = function (...a) { f(...a); return was.apply(this, a) } }, bound = (t) => unit.get(u * 0x10000 + face(t)), put = (o, n) => { if (o) H.size.set(o, n) }
  wrap('activeTexture', (t) => (u = t)); wrap('bindTexture', (t, x) => { unit.set(u * 0x10000 + t, x); if (H.on && x) H.tex.add(x) })
  wrap('texStorage2D', (t, l, f, w, h) => put(bound(t), chain(f, w, h, t === 0x8513 ? 6 : 1, l))); wrap('texStorage3D', (t, l, f, w, h, d) => put(bound(t), chain(f, w, h, d, l))); wrap('texImage2D', (...a) => { if (a.length === 9 && a[1] === 0) put(bound(a[0]), one(a[2], a[3], a[4]) * (a[0] !== face(a[0]) ? 6 : 1)) })
  // lists hang on the arrangement of a shape: whoever draws with that uses them all
  const hang = (b) => { if (!b) return; const k = vao; let s = H.of.get(k); if (!s) H.of.set(k, (s = new Set())); s.add(b) }
  wrap('bindVertexArray', (x) => { vao = x; if (H.on) H.list.add(x) }); wrap('bindBuffer', (t, x) => { at[t] = x; if (t === 0x8893) hang(x); if (H.on && x) H.buf.add(x) }); wrap('vertexAttribPointer', () => hang(at[0x8892])); wrap('vertexAttribIPointer', () => hang(at[0x8892]))
  wrap('bufferData', (t, d) => put(at[t], typeof d === 'number' ? d : (d?.byteLength ?? 0)))
  const part = (x) => { if (!x) return; let s = H.parts.get(fb); if (!s) H.parts.set(fb, (s = new Set())); s.add(x) }
  wrap('bindFramebuffer', (t, x) => { if (t !== 0x8ca8) fb = x; if (H.on) H.fb.add(x) }); wrap('framebufferTexture2D', (t, a, k, x) => part(x)); wrap('framebufferTextureLayer', (t, a, x) => part(x)); wrap('framebufferRenderbuffer', (t, a, k, x) => part(x))
  wrap('bindRenderbuffer', (_, x) => (rb = x)); wrap('renderbufferStorageMultisample', (_, s, f, w, h) => put(rb, one(f, w, h) * Math.max(1, s))); wrap('renderbufferStorage', (_, f, w, h) => put(rb, one(f, w, h)))
  for (const n of ['deleteTexture', 'deleteBuffer', 'deleteRenderbuffer']) wrap(n, (x) => H.size.delete(x))
  const add = (n, m) => { if (H.on && m === 4) { const q = H.faces.get(fb) ?? [0, 0]; q[0] += n / 3; q[1]++; H.faces.set(fb, q) } }, draw = (o, n, f) => { const was = o[n]; if (o === G) first[n] = was; o[n] = function (...a) { f(...a); if (!soft) return was.apply(this, a) } }
  draw(G, 'drawArrays', (m, _, n) => add(n, m)); draw(G, 'drawElements', (m, n) => add(n, m)); draw(G, 'drawArraysInstanced', (m, _, n, k) => add(n * k, m)); draw(G, 'drawElementsInstanced', (m, n, _, __, k) => add(n * k, m))
  const ext = G.getExtension, seen = new WeakSet(); G.getExtension = function (n) { const x = ext.call(this, n); if (n === 'WEBGL_multi_draw' && x && !seen.has(x)) { seen.add(x); const sum = (c, o, k) => { let s = 0; for (let i = 0; i < k; i++) s += c[o + i]; return s }; draw(x, 'multiDrawElementsWEBGL', (m, c, o, _, __, ___, k) => add(sum(c, o, k), m)); draw(x, 'multiDrawArraysWEBGL', (m, _, __, c, o, k) => add(sum(c, o, k), m)) } return x }
  H.off = () => { H.on = false; for (const n of ['activeTexture', 'bindTexture', 'bindVertexArray', 'bindBuffer', 'vertexAttribPointer', 'bindFramebuffer', ...(soft ? [] : ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced'])]) G[n] = first[n] }
}
const [file = 'ballast.json', tier = 'medium', ways = 'court:0;nave,court:0', turns = '7', mega = '300'] = process.argv.slice(2), soft = !!process.env.SOFT, all = {}; let bad = false
for (const way of ways.split(';')) {
  const [rooms, deg = '0'] = way.split(':'), a = (Number(deg) * Math.PI) / 180, { page, close } = await open(tier, { before: `(${HOOK})(${soft})` })
  try {
    for (const id of rooms.split(',')) { const z = P.ZONES.find((q) => q.id === id), [x, w] = z.arrive, y = (z.floor ?? 0) + 1.65; await stand(page, 'day', [x, y, w], [x + Math.sin(a) * 10, y, w - Math.cos(a) * 10])
      await page.evaluate(async (soft) => { const { e } = S, t = performance.now(); e.film.playing = false; for (let k = 0; k < 4000; k++) { e.stream(); if (!soft || k % 10 === 0) e.frame(0); await new Promise((r) => setTimeout(r, 12)); if (performance.now() - t > 6000 && !e.busy && !e.waker?.busy && !e.cubeJobs?.length) break } }, soft) }
    const r = await page.evaluate(async (turns, mega, soft) => {
      const { e, get } = S, three = e.gl, g = three.getContext(), H = HOOK, px = new Uint8Array(4), mid = (l) => [...l].sort((p, q) => p - q)[l.length >> 1], f = (q) => +q.toFixed(2), rest = (ms) => new Promise((s) => setTimeout(s, ms)), mb = (l) => f([...l].reduce((n, o) => n + (H.size.get(o) ?? 0), 0) / 1e6)
      const one = () => { const t = performance.now(); e.mirrored = null; e.frame(0); const cpu = performance.now() - t; g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); return [performance.now() - t, cpu] }
      const time = async () => { const l = []; for (let k = 0; k < (soft ? 2 : 12); k++) { const t = one(); if (k > (soft ? 0 : 5)) l.push(t); if (k % 3 === 2) await rest(30) } return [mid(l.map((q) => q[0])), mid(l.map((q) => q[1]))] }
      const shot = () => { one(); const w = g.drawingBufferWidth, h = g.drawingBufferHeight, d = new Uint8Array(w * h * 4); e.mirrored = null; e.frame(0); g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, d); return d }, differ = (p, q) => { let n = 0, most = 0; for (let i = 0; i < p.length; i += 4) { const k = Math.max(Math.abs(p[i] - q[i]), Math.abs(p[i + 1] - q[i + 1]), Math.abs(p[i + 2] - q[i + 2])); if (k) n++; if (k > most) most = k } return { points: n, most } }
      // how the engine stands: what may differ after another way here
      const state = { zone: get().zone, held: mb(H.size.keys()), objects: 0, programs: three.info.programs?.length, textures: three.info.memory.textures, lists: three.info.memory.geometries, 'rooms with their light': [...(e.lits?.values() ?? [])].filter((l) => l.ready && !l.asleep).map((l) => l.id + (l.refined ? '' : ' coarse')).sort().join(' '), 'stone asleep': e.chunks.filter((c) => c.asleep).map((c) => c.zone).sort().join(' '), 'works near': [...e.placed.values()].filter((q) => q.near).length, 'works whole': [...e.placed.values()].filter((q) => q.full).length, reflections: e.cubes?.size, 'reflections to draw': e.cubeJobs?.length ?? 0, busy: !!e.busy, scale: e.scale }; e.scene.traverse(() => state.objects++)
      // what the chip is given while time runs, and what the picture uses: every arrangement asked for anew, so that none that stays bound is missed
      const name = new Map(), call = (t, n) => { const x = t && three.properties.get(t).__webglFramebuffer; for (const q of [x].flat(2)) if (q) name.set(q, n); const m = t && three.properties.get(t).__webglMultisampledFramebuffer; if (m) name.set(m, n) }
      call(e.post.scene, 'the picture'); call(e.mirror, 'mirror'); for (const [z, t] of e.cubes ?? []) call(t, `reflection of ${z}`); for (const s of e.suns ?? []) call(s.rt, 'sun map'); for (const k of ['a', 'b', 'behind']) call(e.wet?.[k], k === 'behind' ? 'behind the water' : 'waves')
      three.resetState(); H.on = true; const N = soft ? 12 : 90; for (let k = 0; k < N; k++) { e.frame(1 / 60); if (k % 3 === 2) await rest(16) } const given = {}; for (const [b, [n, c]] of H.faces) { const k = b ? (name.get(b) ?? 'other targets') : 'the screen', q = (given[k] ??= [0, 0]); q[0] += n / N; q[1] += c / N } for (const q of Object.values(given)) { q[0] = Math.round(q[0]); q[1] = f(q[1]) }
      for (let k = 0; k < 6; k++) one(); H.on = false
      const used = new Set([...H.tex, ...H.buf]); for (const x of H.list) for (const o of H.of.get(x) ?? []) used.add(o); for (const x of H.fb) for (const o of H.parts.get(x) ?? []) used.add(o); const idle = [...H.size.keys()].filter((o) => !used.has(o)), uses = mb([...used].filter((o) => H.size.has(o))), spare = mb(idle); H.off()
      const load = () => { const l = []; for (let s = 0; s < mega; s += 16.777) { const t = g.createTexture(), b = g.createFramebuffer(); g.bindTexture(g.TEXTURE_2D, t); g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA8, 2048, 2048); g.bindFramebuffer(g.FRAMEBUFFER, b); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0); g.disable(g.SCISSOR_TEST); g.colorMask(true, true, true, true); g.clearColor(Math.random(), 0.5, 0.2, 1); g.clear(g.COLOR_BUFFER_BIT); g.deleteFramebuffer(b); l.push(t) } g.bindFramebuffer(g.FRAMEBUFFER, null); g.finish(); three.resetState(); return () => l.forEach((t) => g.deleteTexture(t)) } // written once, so that it really lies there
      const mats = new Set(); for (const l of e.lits?.values() ?? []) l.first?.traverse((o) => { if (o.material) mats.add(o.material) }); const got = {}, note = async (n) => (got[n] ??= []).push(await time()); await time()
      const as = shot(), again = shot(); let bare = null
      for (let k = 0; k < turns; k++) { await note('as it is'); const off = load(); await note(`with ${mega} MB of ballast`); off(); three.resetState(); await note('as it is'); if (mats.size) { for (const m of mats) m.visible = false; await note('without the first pass'); bare ??= shot(); for (const m of mats) m.visible = true } }
      // and now what this picture does not use goes for good: the engine is not asked for anything but this picture any more
      while (g.getError()); for (const o of idle) if (o instanceof WebGLTexture) g.deleteTexture(o); else if (o instanceof WebGLBuffer) g.deleteBuffer(o); else g.deleteRenderbuffer(o); three.resetState(); g.finish(); await time(); const lean = shot()
      for (let k = 0; k < turns; k++) { await note('without what is not used'); const off = load(); await note(`without it, with ${mega} MB of ballast`); off(); three.resetState() }
      const say = (l) => [f(mid(l.map((q) => q[0]))), f(Math.min(...l.map((q) => q[0]))), f(Math.max(...l.map((q) => q[0]))), f(mid(l.map((q) => q[1])))], wrong = g.getError()
      return { state, given, uses, spare, rows: Object.fromEntries(Object.entries(got).map(([n, l]) => [n, say(l)])), same: { 'twice as it is': differ(as, again), ...(bare ? { 'without the first pass': differ(as, bare) } : {}), 'without what is not used': differ(as, lean) }, wrong, lost: g.isContextLost() }
    }, Number(turns), Number(mega), soft)
    all[way] = r; bad ||= r.lost || !!r.wrong
    console.log(`\n${tier} ${way}: ${(r.uses + r.spare).toFixed(0)} MB held, ${r.uses} MB used by this picture${r.lost ? '; GRAPHICS LOST' : ''}${r.wrong ? `; WRONG CALL ${r.wrong}` : ''}`)
    for (const [n, l] of Object.entries(r.rows)) console.log(`  ${n.padEnd(40)} ${l[0]} ms (${l[1]} to ${l[2]}), script ${l[3]}`); for (const [n, l] of Object.entries(r.same)) console.log(`  points of the picture that differ, ${n.padEnd(26)} ${l.points}, by at most ${l.most} of 255`)
    console.log(`  faces given for one picture while time runs: ${(Object.values(r.given).reduce((n, q) => n + q[0], 0) / 1e6).toFixed(2)} million`); for (const [n, l] of Object.entries(r.given).sort((p, q) => q[1][0] - p[1][0])) console.log(`    ${n.padEnd(26)} ${(l[0] / 1e6).toFixed(3)} million in ${l[1]} draws`)
    for (const [n, v] of Object.entries(r.state)) console.log(`  ${n}: ${v}`)
  } finally { fs.writeFileSync(file, JSON.stringify(all)); await close() }
}
{ const l = Object.entries(all); if (l.length > 1) { console.log('\nwhat stands differently'); for (const n of Object.keys(l[0][1].state)) if (new Set(l.map(([, r]) => String(r.state[n]))).size > 1) for (const [w, r] of l) console.log(`  ${n}, ${w}: ${r.state[n]}`) } }
if (bad) process.exitCode = 1
