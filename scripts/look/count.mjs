/**
 * What the graphics chip is asked for in one picture, and what it has to keep: counted at the browser's own door, so that the same file tells it of any tree of this museum. No clock in it: a machine without a card will do.
 *   npx tsx scripts/look/count.mjs <folder> <tier> <room:degrees,...>       writes count.json and the stone's programs (*.frag)
 * First view: entered directly. Then every room is visited, and the views are counted again: what is kept for far rooms shows in the difference.
 */
import fs from 'node:fs'
import pp from 'puppeteer-core'
import * as P from '../../src/stone/world/plan.ts'
import { open } from './browser.mjs'
const [out, tier, views] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true })

const HOOK = () => {
  const G = WebGL2RenderingContext.prototype, NAME = {}; for (const k of Object.getOwnPropertyNames(WebGL2RenderingContext)) if (typeof WebGL2RenderingContext[k] === 'number') (NAME[WebGL2RenderingContext[k]] ??= []).push(k)
  const EXTRA = { 0x8e8c: ['BC7', 1], 0x8e8d: ['BC7 srgb', 1], 0x8e8e: ['BC6H signed', 1], 0x8e8f: ['BC6H', 1], 0x83f0: ['BC1', 0.5], 0x83f1: ['BC1a', 0.5], 0x83f3: ['BC3', 1], 0x8c4c: ['BC1 srgb', 0.5], 0x8c4f: ['BC3 srgb', 1], 0x93b0: ['ASTC4x4', 1], 0x93d0: ['ASTC4x4 srgb', 1], 0x9278: ['ETC2a', 1], 0x9279: ['ETC2a srgb', 1], 0x9274: ['ETC2', 0.5], 0x9275: ['ETC2 srgb', 0.5], 0x8dbb: ['BC4', 0.5], 0x8dbd: ['BC5', 1] }
  const SIZE = { R8: 1, RG8: 2, RGB8: 4, RGBA8: 4, SRGB8: 4, SRGB8_ALPHA8: 4, R16F: 2, RG16F: 4, RGB16F: 8, RGBA16F: 8, R32F: 4, RG32F: 8, RGBA32F: 16, R11F_G11F_B10F: 4, RGB9_E5: 4, RGB10_A2: 4, DEPTH_COMPONENT16: 2, DEPTH_COMPONENT24: 4, DEPTH_COMPONENT32F: 4, DEPTH24_STENCIL8: 4, DEPTH32F_STENCIL8: 8, R32UI: 4, RGBA8UI: 4, R8UI: 1, RGBA: 4, RGB: 4, RED: 1, ALPHA: 1, LUMINANCE: 1 }
  const fmt = (n) => { if (EXTRA[n]) return EXTRA[n]; const s = (NAME[n] ?? []).find((k) => k in SIZE) ?? NAME[n]?.[0] ?? String(n); return [s, SIZE[s] ?? 4] }
  let ids = 0; const T = new Map(), B = new Map(), RB = new Map(), FB = new Map(), PR = new Map(), S = { unit: 0, tex: {}, buf: {}, rb: null, fb: null, read: null, prog: null, view: [0, 0, 0, 0] }, C = (window.COUNT = { rec: null })
  const wrap = (o, n, f) => { const was = o[n]; if (was) o[n] = function (...a) { const r = was.apply(this, a); try { f(a, r, this) } catch (x) { C.wrong = String(x) } return r } }
  const face = (t) => (t >= 0x8515 && t <= 0x851a ? 0x8513 : t), bound = (t) => S.tex[S.unit + ':' + face(t)]
  C.lost = 0; window.addEventListener('webglcontextlost', () => { C.lost++; for (const m of [T, B, RB]) m.clear() }, true)
  wrap(G, 'activeTexture', ([u]) => { S.unit = u })
  wrap(G, 'bindTexture', ([t, x]) => { S.tex[S.unit + ':' + t] = x; if (C.rec) C.rec.binds++ })
  const tex = (t, f, w, h, d, l, level = 0) => { const x = bound(t); if (!x) return; const [name, by] = fmt(f), q = T.get(x) ?? { id: ++ids, name, w, h, d, bytes: 0, seen: {} }; const cube = face(t) === 0x8513, k = (cube ? t : 0) + ':' + level; let b = 0; for (let i = 0; i < l; i++) b += Math.max(1, w >> i) * Math.max(1, h >> i) * (t === 0x806f ? Math.max(1, d >> i) : d) * by; if (t === 0x8513) b *= 6; q.seen[k] = b; if (!level) Object.assign(q, { name, w, h, d }); q.cube = cube; q.bytes = Object.values(q.seen).reduce((m, n) => m + n, 0); T.set(x, q) }
  wrap(G, 'texStorage2D', ([t, l, f, w, h]) => { tex(t, f, w, h, 1, l); const q = T.get(bound(t)); if (q) q.stored = true }); wrap(G, 'texStorage3D', ([t, l, f, w, h, d]) => { tex(t, f, w, h, d, l); const q = T.get(bound(t)); if (q) q.stored = true })
  wrap(G, 'texImage2D', (a) => (a.length > 6 ? tex(a[0], a[2], a[3], a[4], 1, 1, a[1]) : tex(a[0], a[2], a[5]?.width ?? a[5]?.videoWidth ?? 0, a[5]?.height ?? 0, 1, 1, a[1])))
  wrap(G, 'texImage3D', (a) => tex(a[0], a[2], a[3], a[4], a[5], 1, a[1])); wrap(G, 'compressedTexImage2D', (a) => tex(a[0], a[2], a[3], a[4], 1, 1, a[1])); wrap(G, 'compressedTexImage3D', (a) => tex(a[0], a[2], a[3], a[4], a[5], 1, a[1]))
  wrap(G, 'generateMipmap', ([t]) => { const q = T.get(bound(t)); if (q && !q.stored && !q.mips) { q.mips = true; q.bytes *= 4 / 3 } })
  wrap(G, 'deleteTexture', ([x]) => T.delete(x))
  wrap(G, 'bindBuffer', ([t, b]) => { S.buf[t] = b }); wrap(G, 'bufferData', ([t, d]) => { const b = S.buf[t]; if (b) B.set(b, { kind: t === 0x8893 ? 'faces' : t === 0x8892 ? 'corners' : 'other', bytes: typeof d === 'number' ? d : (d?.byteLength ?? 0) }) }); wrap(G, 'deleteBuffer', ([b]) => B.delete(b))
  wrap(G, 'bindRenderbuffer', ([, r]) => { S.rb = r }); const rb = (n, f, w, h) => { if (S.rb) { const [name, by] = fmt(f); RB.set(S.rb, { name, samples: n, w, h, bytes: w * h * by * Math.max(1, n) }) } }
  wrap(G, 'renderbufferStorage', ([, f, w, h]) => rb(0, f, w, h)); wrap(G, 'renderbufferStorageMultisample', ([, n, f, w, h]) => rb(n, f, w, h)); wrap(G, 'deleteRenderbuffer', ([r]) => RB.delete(r))
  const at = (t) => (t === 0x8ca8 ? S.read : S.fb), put = (t, a, v) => { const f = at(t); if (f) (FB.has(f) || FB.set(f, {}), FB.get(f))[a] = v }
  wrap(G, 'bindFramebuffer', ([t, f]) => { if (t !== 0x8ca8) S.fb = f; if (t !== 0x8ca9) S.read = f })
  wrap(G, 'framebufferTexture2D', ([t, a, , x, l]) => put(t, a, { x, l })); wrap(G, 'framebufferTextureLayer', ([t, a, x, l]) => put(t, a, { x, l })); wrap(G, 'framebufferRenderbuffer', ([t, a, , r]) => put(t, a, { r }))
  wrap(G, 'viewport', (a) => { S.view = a }); wrap(G, 'useProgram', ([p]) => { S.prog = p; if (C.rec) C.rec.uses++ })
  const sources = new Map(); wrap(G, 'shaderSource', ([s, t]) => sources.set(s, t)); wrap(G, 'attachShader', ([p, s], _r, g) => { if (g.getShaderParameter(s, 0x8b4f) === 0x8b30) PR.set(p, { id: PR.size + 1, frag: sources.get(s) }) })
  for (const n of Object.getOwnPropertyNames(G)) if (/^uniform(\d|M)/.test(n)) wrap(G, n, () => { if (C.rec) C.rec.uniforms++ })
  const target = (f) => (f ? Object.entries(FB.get(f) ?? {}).map(([a, v]) => { const q = v.x ? T.get(v.x) : v.r ? RB.get(v.r) : null; return q ? `${a === '36096' || a === '33306' ? 'depth ' : ''}${q.name} ${q.w}x${q.h}${q.samples ? ' by ' + q.samples : ''}` : '' }).filter(Boolean).join(' + ') || 'empty' : 'the screen')
  const pass = () => { const r = C.rec, l = r.passes.at(-1); if (l && l.f === S.fb) return l; const n = { f: S.fb, to: target(S.fb), view: S.view.slice(2).join('x'), draws: 0, faces: 0, clears: 0, by: new Map() }; r.passes.push(n); return n }
  // what is read of corners and faces: every different corner once, with all that its program takes of it
  const VA = new Map([[null, {}]]); let va = null; const IX = new Map(); wrap(G, 'bindVertexArray', ([v]) => { va = v; VA.has(v) || VA.set(v, {}); S.buf[0x8893] = VA.get(v).faces })
  wrap(G, 'bindBuffer', ([t, b]) => { if (t === 0x8893) VA.get(va).faces = b }); const at_ = (i) => ((VA.get(va).at ??= {})[i] ??= {})
  const WIDE = { 0x1400: 1, 0x1401: 1, 0x1402: 2, 0x1403: 2, 0x1404: 4, 0x1405: 4, 0x1406: 4, 0x140b: 2 }, ptr = ([i, n, ty, x, st]) => { const own = n * (WIDE[ty] ?? 4), stride = typeof x === 'boolean' ? st : x; Object.assign(at_(i), { own, stride: stride || own, b: S.buf[0x8892] }) }
  wrap(G, 'vertexAttribPointer', ptr); wrap(G, 'vertexAttribIPointer', ptr); wrap(G, 'enableVertexAttribArray', ([i]) => { at_(i).on = true }); wrap(G, 'disableVertexAttribArray', ([i]) => { at_(i).on = false }); wrap(G, 'vertexAttribDivisor', ([i, d]) => { at_(i).each = d })
  const wide = () => Object.values(VA.get(va)?.at ?? {}).filter((q) => q.on && !q.each).reduce((m, q) => [m[0] + q.own, m[1] + q.stride], [0, 0])
  const corners = (g, n, ty, off) => { const f = VA.get(va)?.faces; if (!f) return n; let m = IX.get(f); if (!m) IX.set(f, (m = {})); const k = off + ':' + n; if (m[k] === undefined) { const l = ty === 0x1405 ? new Uint32Array(n) : ty === 0x1403 ? new Uint16Array(n) : new Uint8Array(n); G.getBufferSubData.call(g, 0x8893, off, l); let top = 0; for (const i of l) if (i > top) top = i; const seen = new Uint8Array(top + 1); let u = 0; for (const i of l) if (!seen[i]) { seen[i] = 1; u++ } m[k] = u } return m[k] }
  const W = window.Worker; C.workers = 0; window.Worker = class extends W { constructor(...a) { super(...a); C.workers++ } }
  const draw = (mode, n, many = 1, g = null, ty = 0, off = 0, own_ = 0) => { if (!C.rec) return; const p = pass(), f = mode === 4 ? (n / 3) * many : mode === 5 || mode === 6 ? Math.max(0, n - 2) * many : 0; p.draws++; p.faces += f; const id = PR.get(S.prog)?.id ?? 0, q = p.by.get(id) ?? [0, 0]; q[0]++; q[1] += f; p.by.set(id, q); const u = own_ || (g ? corners(g, n, ty, off) : n), [own, all] = wide(); p.corners = (p.corners ?? 0) + u * many; p.read = (p.read ?? 0) + u * many * own + (ty ? n * (WIDE[ty] ?? 2) : 0); p.span = (p.span ?? 0) + u * many * all }
  wrap(G, 'drawElements', ([m, n, ty, off], _r, g) => draw(m, n, 1, g, ty, off)); wrap(G, 'drawArrays', ([m, , n]) => draw(m, n)); wrap(G, 'drawElementsInstanced', ([m, n, ty, off, k], _r, g) => draw(m, n, k, g, ty, off)); wrap(G, 'drawArraysInstanced', ([m, , n, k]) => draw(m, n, k)); wrap(G, 'drawRangeElements', ([m, , , n]) => draw(m, n))
  wrap(G, 'getExtension', ([n], x, gl) => { if (n === 'WEBGL_multi_draw' && x && !x.seen) { x.seen = true; const o = Object.getPrototypeOf(x); wrap(o, 'multiDrawElementsWEBGL', ([m, c, o2, ty, w, w2, k]) => { if (!C.rec) return; let s = 0, u = 0; for (let i = 0; i < k; i++) { const n = c[(typeof o2 === 'number' ? o2 : 0) + i]; s += n; u += corners(gl, n, ty, w[(w2 ?? 0) + i]) } draw(m, s, 1, null, ty, 0, u) }) } })
  wrap(G, 'clear', () => { if (C.rec) pass().clears++ }); wrap(G, 'blitFramebuffer', (a) => { if (C.rec) C.rec.passes.push({ f: {}, to: `copy, ${a[2] - a[0]}x${a[3] - a[1]}, ${a[8] & 0x4000 ? 'colour' : ''}${a[8] & 0x100 ? ' depth' : ''}`, view: '', draws: 0, faces: 0, clears: 0, by: new Map() }) })
  wrap(G, 'texSubImage2D', () => { if (C.rec) C.rec.sent++ }); wrap(G, 'texSubImage3D', () => { if (C.rec) C.rec.sent++ }); wrap(G, 'bufferSubData', () => { if (C.rec) C.rec.sent++ })
  C.start = () => { C.rec = { passes: [], binds: 0, uses: 0, uniforms: 0, sent: 0 } }
  C.stop = () => { const r = C.rec; C.rec = null; return { ...r, passes: r.passes.map(({ to, view, draws, faces, clears, by, corners = 0, read = 0, span = 0 }) => ({ corners, read, span, to, view, draws, faces: Math.round(faces), clears, by: Object.fromEntries([...by].map(([k, v]) => [k, [v[0], Math.round(v[1])]])) })) } }
  C.kept = () => { const sum = (m) => [...m.values()].reduce((s, q) => s + q.bytes, 0), like = new Map(); for (const q of T.values()) { const k = `${q.name} ${q.w}x${q.h}${q.d > 1 ? 'x' + q.d : ''}${q.cube ? ' cube' : ''}`, o = like.get(k) ?? { what: k, many: 0, bytes: 0 }; o.many++; o.bytes += q.bytes; like.set(k, o) }
    for (const q of RB.values()) { const k = `renderbuffer ${q.name} ${q.w}x${q.h} by ${q.samples}`, o = like.get(k) ?? { what: k, many: 0, bytes: 0 }; o.many++; o.bytes += q.bytes; like.set(k, o) } for (const q of B.values()) { const k = `buffers, ${q.kind}`, o = like.get(k) ?? { what: k, many: 0, bytes: 0 }; o.many++; o.bytes += q.bytes; like.set(k, o) }
    return { textures: [T.size, sum(T)], buffers: [B.size, sum(B)], renderbuffers: [RB.size, sum(RB)], list: [...like.values()].sort((a, b) => b.bytes - a.bytes).slice(0, 45) } }
  C.programs = () => [...PR.values()]
}
const launch = pp.launch.bind(pp); pp.launch = async (o) => { const b = await launch({ ...o, protocolTimeout: 3600000, args: [...(o.args ?? []), ...(process.env.SOFT ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-watchdog'] : [])] }), n = b.newPage.bind(b); b.newPage = async () => { const p = await n(); await p.evaluateOnNewDocument(`(${HOOK})()`); return p }; return b }

const { page, close } = await open(tier), all = { views: [], kept: {} }, MB = (n) => (n / 1048576).toFixed(0).padStart(6)
const place = (v) => { const [id, deg = '0'] = v.split(':'), z = P.ZONES.find((q) => q.id === id), [x, w] = z.arrive, y = (z.floor ?? 0) + 1.65, a = (Number(deg) * Math.PI) / 180; return [[x, y, w], [x + Math.sin(a) * 10, y, w - Math.cos(a) * 10]] }
/** Loads all that belongs to a place in a tiny picture, for a machine without a card; the counted pictures have their full size. */
const stand = (_p, _h, pos, look) => page.evaluate(async (pos, look) => {
  const { e, set } = window.S; await e.kindle?.(); e.fit(0.12); set({ rain: false }); e.setHour('day'); e.mix = 0.999; e.frame(0.1); e.visitor.update = () => {}; e.film.playing = false; e.film.update = () => {}; e.camera.position.set(...pos); e.camera.up.set(0, 1, 0); e.camera.lookAt(...look); e.camera.updateMatrixWorld()
  const t = performance.now(); let k = 0; for (; k < 6000 && performance.now() - t < 420000; k++) { e.stream(); e.frame(0); await new Promise((r) => setTimeout(r, 12)); if (k > 25 && !e.busy && !e.cubeJobs.length && !e.lacking?.(window.S.get().zone)) break } e.fit(1); return { pictures: k, busy: !!e.busy }
}, pos, look)
const kept = async (when) => { const k = await page.evaluate(() => COUNT.kept()); all.kept[when] = k; console.log(`\nKEPT, ${when}: textures ${k.textures[0]}, ${MB(k.textures[1])} MB; buffers ${k.buffers[0]}, ${MB(k.buffers[1])} MB; renderbuffers ${k.renderbuffers[0]}, ${MB(k.renderbuffers[1])} MB`); for (const q of k.list.slice(0, 28)) console.log(`  ${MB(q.bytes)} MB  ${String(q.many).padStart(4)} x ${q.what}`) }
const count = async (v, when) => {
  await stand(page, 'day', ...place(v)); const r = await page.evaluate(async () => { const { e } = window.S; e.film.playing = false; const l = []; e.frame(0); for (let k = 0; k < 4; k++) { COUNT.start(); if (k === 3) e.mirrored = null; e.frame(k === 3 ? 0 : 1 / 60); e.gl.getContext().finish(); l.push(COUNT.stop()) } return { l, wrong: COUNT.wrong, info: { lost: COUNT.lost, programs: e.gl.info.programs.length, workers: COUNT.workers } } })
  all.views.push({ v, when, ...r }); console.log(`\n${tier} ${v}, ${when}${r.wrong ? ', COUNTED WRONG: ' + r.wrong : ''}${r.info.lost ? `; GRAPHICS LOST ${r.info.lost} times` : ''}; programs kept ${r.info.programs}, workers begun ${r.info.workers}`)
  for (const [i, f] of r.l.entries()) { const s = (k) => f.passes.reduce((m, p) => m + p[k], 0); console.log(`  picture ${i + 1}${i === 3 ? ' (mirror asked for)' : ''}: ${f.passes.length} passes, ${s('draws')} draws, ${(s('faces') / 1e6).toFixed(2)} million faces, ${(s('corners') / 1e6).toFixed(2)} million corners, ${MB(s('read')).trim()} MB of corners and faces read (lying in ${MB(s('span')).trim()} MB), ${f.uses} changes of program, ${f.binds} textures bound, ${f.uniforms} uniforms, ${f.sent} sendings`)
    if (i === 0 || i === 3) for (const p of f.passes) console.log(`     ${p.to.padEnd(62)} ${p.view.padEnd(10)} ${String(p.draws).padStart(4)} draws ${(p.faces / 1e6).toFixed(3)} M, ${(p.corners / 1e6).toFixed(2)} M corners, ${MB(p.read).trim()} MB read${p.clears ? ', cleared' : ''}   ${Object.entries(p.by).sort((a, b) => b[1][1] - a[1][1]).slice(0, 6).map(([k, q]) => `#${k}:${q[0]}/${(q[1] / 1e6).toFixed(2)}M`).join(' ')}`) }
}
try {
  const list = views.split(','); await count(list[0], 'entered directly'); await kept('first room, entered directly')
  if (!process.env.FIRST) { for (const z of P.ZONES.filter((q) => q.id !== 'hidden')) { const t = Date.now(); const r = await stand(page, 'day', ...place(z.id)); console.log('visited', z.id, Math.round((Date.now() - t) / 1000), 's', JSON.stringify(r)) } await kept('after every room'); for (const v of list) await count(v, 'after every room') }
  const used = await page.evaluate(() => COUNT.programs()); fs.writeFileSync(`${out}/count.json`, JSON.stringify(all)); console.log('\nPROGRAMS'); for (const p of used) if (p.frag) { fs.writeFileSync(`${out}/${p.id}.frag`, p.frag); console.log(`  #${p.id}: ${p.frag.length} letters, ${[...new Set(p.frag.match(/uniform\s+(?:highp\s+|lowp\s+)?sampler\w+\s+\w+/g) ?? [])].length} samplers written; ${/uRockN/.test(p.frag) ? (/uLit/.test(p.frag) ? 'STONE or works' : 'rock') : (p.frag.match(/uniform sampler\w+ \w+/)?.[0] ?? '')}`) }
} finally { await close() }
process.exit(process.exitCode ?? 0)
