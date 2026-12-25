/**
 * Every picture that stood longer than a tenth of a second, and what was done in it: standing a second after entering and a minute after it, then walking to the Court and on to the Nave. Runs in a tree of the live museum too.
 *   npx tsx scripts/look/stutter.mjs <tier> <name of this tree>
 * WITHOUT=reflections,charts,rooms,fine,mirror leaves some of the work out, to find what a wait hangs on: the reflections, the charts of where rain comes to a room, all rooms that light up after the doors, their finest points, the picture in the water.
 * STAND=1 ends after the seventy-second second. With every wait stands what was asked of the card in it and in the half second before.
 */
import * as P from '../../src/stone/world/plan.ts'
import { open } from './browser.mjs'
const [tier = 'medium', tree = 'ours'] = process.argv.slice(2), rest = (ms) => new Promise((k) => setTimeout(k, ms)), at = (id) => { const z = P.ZONES.find((q) => q.id === id); return { x: z.arrive[0], y: z.floor ?? 0, z: z.arrive[1] } }
const { page, close } = await open(tier, { helpers: true, before: () => { const G = WebGL2RenderingContext.prototype, M = (window.ASKED = []); for (const [k, n] of [['linkProgram', 'program'], ['compressedTexSubImage3D', 'MB of light'], ['texSubImage2D', 'picture'], ['texImage2D', 'picture'], ['bufferData', 'MB of stone'], ['drawArraysInstanced', 'stroke'], ['drawElementsInstanced', 'stroke'], ['drawElements', 'stroke']]) { const f = G[k]; G[k] = function (...a) { const d = n.startsWith('MB') ? (a.findLast((x) => x?.byteLength)?.byteLength ?? 0) / 1e6 : 1; M.push([performance.now(), n, d]); if (M.length > 400000) M.splice(0, 200000); return f.apply(this, a) } } } })
try {
  await page.evaluate((without) => {
    const { e, get } = S, gl = e.gl, now = () => performance.now(), w = (window.W = { log: [], gaps: [], naps: 0, sides: 0 })
    const hook = (o, k, name, more = () => '') => { const f = o?.[k]; if (typeof f !== 'function') return; o[k] = function (...a) { const what = String(more.call(this, ...a)), i = gl.info, p = i.programs?.length ?? 0, { textures: t, geometries: g } = i.memory, at = now(), r = f.apply(this, a), d = now() - at; if (d >= 4) { const n = [(i.programs?.length ?? 0) - p, i.memory.textures - t, i.memory.geometries - g]; w.log.push([at, d, `${name} ${what}${n.some(Boolean) ? ` (+${n[0]} programs, ${n[1]} textures, ${n[2]} shapes)` : ''}`]) } return r } }
    const on = () => { const t = gl.getRenderTarget(); return t ? `${t.isWebGLCubeRenderTarget ? 'reflection ' : ''}${t.width}x${t.height}` : 'screen' }
    const draw = gl.render; gl.render = function (...a) { if (gl.getRenderTarget()?.isWebGLCubeRenderTarget) w.sides++; return draw.apply(this, a) }
    hook(gl, 'render', 'draw', (s) => `${on()}, ${s.children.length} in it`); hook(gl, 'initTexture', 'texture', (t) => `${t.image?.width}x${t.image?.height}x${t.image?.depth ?? 1}`); hook(gl, 'compile', 'programs')
    for (const k of ['cubeStep', 'show', 'sunMaps', 'applyHour', 'reflect', 'stream', 'tidy', 'liveStep', 'lacking', 'veil']) hook(e, k, k, (z) => (typeof z === 'string' ? z : ''))
    for (const [id, l] of e.lits ?? []) hook(l, 'wake', 'wake', () => id)
    if (without.includes('reflections')) e.cubeStep = () => {}
    if (without.includes('fine')) e.refine = async () => {}
    if (without.includes('mirror')) e.reflect = () => {}
    if (without.includes('charts')) for (const l of e.lits.values()) { let c = l.rain; if (c) c.draw = async () => {}; Object.defineProperty(l, 'rain', { get: () => c, set: (v) => { c = v; if (v) v.draw = async () => {} } }) }
    if (without.includes('rooms')) e.kindle = async () => {}
    const dark = () => [...(e.lits?.values() ?? [])].filter((l) => !l.ready).map((l) => l.id); let was = dark(); w.lit = []
    const sleep = new Map(), f = e.frame.bind(e); let last = 0
    e.frame = (...a) => { const s = now(); if (last) w.gaps.push([last, s]); last = s; f(...a); { const d = dark(); for (const k of was) if (!d.includes(k)) w.lit.push([s, k]); was = d } for (const [id, l] of e.lits ?? []) { if (sleep.has(id) && sleep.get(id) !== l.asleep) w.naps++; sleep.set(id, l.asleep) } }
    window.TAKE = (what) => { const g = w.gaps, s = g.map(([a, b]) => b - a).sort((a, b) => a - b), long = g.filter(([a, b]) => b - a > 100), out = { what, zone: get().zone, pictures: g.length, seconds: Math.round(s.reduce((a, b) => a + b, 0) / 1000), middle: Math.round(s[s.length >> 1] ?? 0), over: long.length, longest: Math.round(s.at(-1) ?? 0), together: Math.round(long.reduce((k, [a, b]) => k + b - a, 0)), sides: w.sides, naps: w.naps, late: e.late?.size ?? 0, dark: [...(e.lits?.values() ?? [])].filter((l) => !l.ready).length,
      holds: long.map(([a, b]) => `${Math.round(b - a)} ms: ${w.log.filter((q) => q[0] < b && q[0] + q[1] > a).sort((x, y) => y[1] - x[1]).slice(0, 5).map((q) => `${Math.round(q[1])} ${q[2]}`).join(' | ')} [asked: ${Object.entries(ASKED.filter((q) => q[0] > a - 500 && q[0] < b).reduce((o, q) => { o[q[1]] = (o[q[1]] ?? 0) + q[2]; return o }, {})).map(([k, v]) => `${+v.toFixed(1)} ${k}`).join(', ')}]${w.lit.filter((q) => q[0] > a - 2000 && q[0] <= b).map((q) => ` lit: ${q[1]}`).join('')}`) }; w.gaps = []; w.log = []; w.lit = []; w.naps = w.sides = 0; return out }
    S.set({ phase: 'walk' }); e.start()
  }, process.env.WITHOUT ?? '')
  const t0 = Date.now(), till = (s) => rest(Math.max(0, t0 + s * 1000 - Date.now())), tell = async (what) => { const { holds, ...r } = await page.evaluate((w) => TAKE(w), what); console.log(`STUTTER ${tree} ${tier} ${what}: ${r.over} over 0.1 s, longest ${r.longest} ms, together ${r.together} ms`, JSON.stringify(r)); for (const h of holds) console.log(`  ${tree} ${what}`, h) }
  await till(1); await page.evaluate(() => TAKE('')); await till(13); await tell('stand, 1 s after'); await till(60); await tell('stand, 13 to 60 s'); await till(72); await tell('stand, 60 s after')
  if (!process.env.STAND) for (const id of ['court', 'nave']) { await page.evaluate((to) => S.e.visitor.set({ to, quiet: true }), at(id)); await rest(1500); for (const t = Date.now(); Date.now() - t < 60000 && (await page.evaluate(() => !!S.e.visitor.going)); ) await rest(500); await tell(`walk to the ${id}`); await rest(12000); await tell(`stand in the ${id}`) }
} catch (x) { console.log('STUTTER stopped', tree, String(x.stack ?? x).slice(0, 500)); process.exitCode = 1 } finally { await close() }
