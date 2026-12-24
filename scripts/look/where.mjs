/**
 * Where the milliseconds of a picture go, room by room: one thing is left out at a time and the picture timed again, in turns, so that a slow minute of the
 * machine falls on all of them alike. Beside it, what only the processor does, in how many strokes the stone is drawn, and how much hangs on the number of points.
 *   npx tsx scripts/look/where.mjs <out folder> <tier> [room,room …]
 */
import fs from 'node:fs'
import path from 'node:path'
import * as P from '../../src/stone/world/plan.ts'
import { open, stand } from './browser.mjs'
const [out = 'out', tier = 'low', some = 'court,ring,upper,hall,dawn,moon,stepwell,bazaar,nave,marble,workshop,star,rim'] = process.argv.slice(2), { page, close } = await open(tier), all = {}; fs.mkdirSync(out, { recursive: true })
const SHADER = { flat: ['void main(){int M=vM;', 'void main(){o=vec4(.02);if(vW.y>-1e3)return;int M=vM;'], noShadow: ['float s=shadowOf(uMapD,uShD,vW,gN,SUN_D);', 'float s=0.;'], oneStone: ['Rock over=R;if(on)', 'Rock over=R;if(false)'], noGrain: ['if(dist<5.)', 'if(false)'], noRelief: ['if(vCut.x>-.5&&', 'if(false&&'], noJoints: ['if(vCut.x<-.5&&', 'if(false&&'] }
try {
  await page.evaluate((SHADER) => { const { e } = S, W = (window.W = { off: () => {} }), g = e.gl.getContext(), px = new Uint8Array(4), many = g.getExtension('WEBGL_multi_draw')
    const stones = () => { const l = []; for (const c of [...e.chunks.map((q) => q.mesh), ...[...e.lits.values()].map((q) => q.group)]) c.traverse((m) => { if (m.isMesh && m.material.fragmentShader?.includes('Rock over=R;')) l.push(m) }); return l }, made = new Map()
    const shader = (n) => { const [a, b] = SHADER[n], l = stones().map((m) => { const old = m.material, k = n + old.uuid; let x = made.get(k); if (!x) { const f = old.fragmentShader.replace(a, b); if (f === old.fragmentShader) throw new Error('not in the shader: ' + n); x = old.clone(); x.uniforms = old.uniforms; x.fragmentShader = f; made.set(k, x) } m.material = x; return [m, old] }); return () => { for (const [m, old] of l) m.material = old } }
    const hide = (list) => { const was = list.map((m) => [m, m.visible]); for (const [m] of was) m.visible = false; return () => { for (const [m, v] of was) m.visible = v } }, mats = (l) => { const s = new Set(); for (const o of l) o.traverse((q) => { for (const m of [q.material].flat()) if (m) s.add(m) }); return [...s] }
    W.how = { asItIs: () => () => {}, ...Object.fromEntries(Object.keys(SHADER).map((n) => [n, () => shader(n)])), noWallsFirst: () => { e.first = false; return () => { e.first = true } },
      noPost: () => { const r = e.post.run; e.post.run = () => {}; return () => { e.post.run = r } }, noMirror: () => { e.reflect = () => {}; return () => delete e.reflect }, noWorks: () => hide(mats([...e.placed.values()].map((q) => q.root))), noPlants: () => hide(mats(e.props.flatMap((q) => q.meshes))), noPillars: () => hide(mats([...e.lits.values()].map((l) => l.group))), noAir: () => hide(mats(e.scene.children.filter((o) => ['fall', 'mist', 'shafts', 'dust', 'drops', 'flames'].includes(o.name)))),
      noWalls: () => hide([...new Set(e.chunks.flatMap((c) => mats([c.mesh])))]), halfPoints: () => { const w = e.post.scene.width, h = e.post.scene.height; e.post.size(w * 0.7071, h * 0.7071); return () => e.post.size(w, h) } }
    const frame = () => { e.mirrored = null; e.frame(0) }, done = () => { g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px) }
    W.time = () => { frame(); done(); const t = []; for (let k = 0; k < 5; k++) { const a = performance.now(); frame(); done(); t.push(performance.now() - a) } return t.sort((a, b) => a - b)[2] }
    W.look = async (x, y, z) => { let best = [0, 0]; for (let k = 0; k < 12; k++) { const a = (k * Math.PI) / 6; e.camera.lookAt(x + Math.sin(a) * 10, y, z - Math.cos(a) * 10); e.camera.updateMatrixWorld(); for (let q = 0; q < 2000; q++) { e.stream(); e.frame(0); if (q > 2 && !e.busy && !e.lacking(S.get().zone)) break; await new Promise((r) => setTimeout(r, 12)) } const t = W.time(); if (t > best[0]) best = [t, k] }
      const a = (best[1] * Math.PI) / 6; e.camera.lookAt(x + Math.sin(a) * 10, y, z - Math.cos(a) * 10); e.camera.updateMatrixWorld(); const names = Object.keys(W.how); for (const n of names) { const off = W.how[n](); frame(); frame(); off() } done()
      const rel = Object.fromEntries(names.map((n) => [n, []])), base = []; for (let r = 0; r < 9; r++) { let b = 0; for (const n of names) { const off = W.how[n](), t = W.time(); off(); if (n === 'asItIs') { b = t; base.push(t) } else rel[n].push(b - t) } }
      const mid = (l) => +[...l].sort((x, y) => x - y)[l.length >> 1].toFixed(1); let strokes = 0, draws = 0; const one = many.multiDrawElementsWEBGL, D = g.drawElements, I = g.drawElementsInstanced; many.multiDrawElementsWEBGL = function (...q) { strokes += q[7] ?? q[6]; draws++; return one.apply(this, q) }; g.drawElements = function (...q) { draws++; return D.apply(this, q) }; g.drawElementsInstanced = function (...q) { draws++; return I.apply(this, q) }; frame(); many.multiDrawElementsWEBGL = one; delete g.drawElements; delete g.drawElementsInstanced
      const cpu = []; for (let k = 0; k < 9; k++) { done(); const a = performance.now(); frame(); cpu.push(performance.now() - a); done() }
      return { turn: best[1] * 30, ms: mid(base), processor: mid(cpu), draws, strokes, points: `${e.post.scene.width} x ${e.post.scene.height}`, saves: Object.fromEntries(names.slice(1).map((n) => [n, mid(rel[n])])) } }
  }, SHADER)
  for (const z of P.ZONES.filter((q) => some.split(',').includes(q.id))) { const [x, w] = z.arrive, y = (z.floor ?? 0) + P.EYE; await stand(page, 'day', [x, y, w], [x, y, w - 10]); all[z.id] = await page.evaluate((x, y, z) => { S.e.film.playing = false; return W.look(x, y, z) }, x, y, w); console.log(tier, z.id.padEnd(9), JSON.stringify(all[z.id])) }
} finally { fs.writeFileSync(path.join(out, `where-${tier}.json`), JSON.stringify(all, null, 1)); await close() }
