/**
 * How many of the faces that are sent stand in patches of which not one point is seen, because other stone hides them: room by room, and by how coarse their list is. For measuring only.
 *   npx tsx scripts/look/hidden.mjs <out folder> <tier> [room@degrees …]
 */
import fs from 'node:fs'
import path from 'node:path'
import * as P from '../../src/stone/world/plan.ts'
import { open } from './browser.mjs'
const [out = 'out', tier = 'low', ...want] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true })
const views = (want.length ? want : ['court@0', 'court@180', 'nave@270', 'nave@90', 'hall@0', 'marble@90', 'marble@60', 'workshop@60']).map((v) => { const [id, turn] = v.split('@'), z = P.ZONES.find((q) => q.id === id), [x, w] = z.arrive; return { name: v, x, y: (z.floor ?? 0) + P.EYE, z: w, turn: Number(turn) } })
const VS = `#extension GL_ANGLE_multi_draw : require
precision highp float;precision highp int;in vec3 position;in vec4 aAt;uniform vec3 uLo;uniform float uExt;uniform mat4 viewMatrix;uniform mat4 projectionMatrix;uniform float uFrom;flat out float vI;
vec3 turn(vec3 p){return vec3(aAt.w*p.x+aAt.z*p.z,p.y,aAt.w*p.z-aAt.z*p.x);}void main(){vI=uFrom<0.?0.:uFrom+float(gl_DrawID);gl_Position=projectionMatrix*viewMatrix*vec4(turn(uLo+position*uExt)+vec3(aAt.x,0.,aAt.y),1.);}`
const FS = `precision highp float;flat in float vI;out vec4 o;void main(){float i=floor(vI+.5);o=vec4(mod(i,256.),mod(floor(i/256.),256.),floor(i/65536.),255.)/255.;}`
const { page, close } = await open(tier), all = {}
try {
  await page.evaluate(() => { const { e } = S; e.sparing = false; e.setHour('day'); e.mix = 0.999; e.visitor.update = () => {}; e.film.update = () => {}; e.film.playing = false; e.scale = 1; e.resize() })
  for (const v of views) { const r = await page.evaluate(async (v, VS, FS) => { const { e } = S, a = (v.turn * Math.PI) / 180, c = e.camera; c.position.set(v.x, v.y, v.z); c.up.set(0, 1, 0); c.lookAt(v.x + Math.sin(a) * 10, v.y, v.z - Math.cos(a) * 10); c.updateMatrixWorld()
      for (let q = 0; q < 1500; q++) { e.stream(); e.frame(0); if (q > 25 && !e.busy && !e.cubeJobs.length && !e.lacking(S.get().zone)) break; await new Promise((r) => setTimeout(r, 12)) } e.mirrored = null; e.frame(0)
      const probe = e.chunks.find((q) => q.mesh.children.some((o) => o.userData.patches)).mesh.children.find((o) => o.userData.patches), Mesh = Object.getPrototypeOf(probe.constructor.prototype) && probe.constructor, Mat = probe.material.constructor, Target = e.post.scene.constructor, Scene = e.scene.constructor
      e.patches(c); const scene = new Scene(), list = [], made = []; let next = 1; const firsts = new Set(); for (const q of e.chunks) for (const o of q.mesh.children) if (o.userData.first) firsts.add(o.userData.first)
      for (const q of e.chunks) { if (!q.mesh.visible) continue; q.mesh.traverseVisible((o) => { if (!o.isMesh || firsts.has(o) || !o.material.uniforms?.uExt || !o.geometry.getAttribute('position')) return; const t = o.userData.patches, m = new Mesh(o.geometry, null), u = o.material.uniforms; m.matrixAutoUpdate = false; m.frustumCulled = false
          if (t) { const at = t.from[o.userData.all.indexOf(o.geometry)], b = t.box, s = new Int32Array(t.n), k = new Int32Array(t.n); let n = 0; for (let p = 0; p < t.n; p++) { if (at[p] === at[p + 1] || (t.own && t.own.pick[p] !== t.level)) continue; let is = true; for (let f = 0, i = p * 6; is && f < 6; f++) { const { normal: w, constant: d } = e.frustum.planes[f]; is = w.x * b[w.x > 0 ? i + 3 : i] + w.y * b[w.y > 0 ? i + 4 : i + 1] + w.z * b[w.z > 0 ? i + 5 : i + 2] + d >= 0 } if (!is) continue
              s[n] = at[p] * 4; k[n++] = at[p + 1] - at[p]; list.push({ zone: q.zone, level: t.own ? t.level : o.userData.all.indexOf(o.geometry), faces: (at[p + 1] - at[p]) / 3 }) }
            if (!n) return; Object.assign(m, { isBatchedMesh: true, _multiDrawStarts: s, _multiDrawCounts: k, _multiDrawCount: n, _colorsTexture: null }) ; m.material = new Mat({ vertexShader: VS, fragmentShader: FS, glslVersion: '300 es', side: o.material.side, uniforms: { uLo: u.uLo, uExt: u.uExt, uFrom: { value: next } } }); next += n }
          else m.material = new Mat({ vertexShader: VS.replace(/^#ext.*\n/, '').replace('float(gl_DrawID)', '0.'), fragmentShader: FS, glslVersion: '300 es', side: o.material.side, uniforms: { uLo: u.uLo, uExt: u.uExt, uFrom: { value: -1 } } })
          made.push(m.material); scene.add(m) }) }
      const W = 1440, H = 810, rt = new Target(W, H, { depthBuffer: true }), px = new Uint8Array(W * H * 4), was = e.gl.getRenderTarget(); e.gl.setRenderTarget(rt); e.gl.setClearColor(0, 1); e.gl.clear(); e.gl.render(scene, c); e.gl.readRenderTargetPixels(rt, 0, 0, W, H, px); e.gl.setRenderTarget(was); rt.dispose(); made.forEach((m) => m.dispose())
      const hit = new Uint32Array(next + 1); for (let i = 0; i < px.length; i += 4) hit[px[i] + px[i + 1] * 256 + px[i + 2] * 65536]++
      const by = {}; list.forEach((p, i) => { const b = (by[p.zone] ??= { sent: 0, seen: 0, few: 0, level: [0, 0, 0, 0, 0] }); b.sent += p.faces; b.level[p.level] += p.faces; if (hit[i + 1]) b.seen += p.faces; if (hit[i + 1] > 0 && hit[i + 1] < 9) b.few += p.faces }); return { faces: e.stats.triangles, patches: list.length, ground: hit[0] / (W * H), by } }, v, VS, FS)
    all[v.name] = r; const k = (n) => Math.round(n / 1e3), l = Object.entries(r.by), sum = (f) => k(l.reduce((n, [, b]) => n + b[f], 0)); console.log(`${tier} ${v.name}: ${k(r.faces)} thousand faces in all; stone sent ${sum('sent')}, in patches one sees something of ${sum('seen')}, of those with fewer than nine points ${sum('few')}; ${r.patches} patches, ${(100 * r.ground).toFixed(1)} % no patch`)
    for (const [z, b] of l.sort((a, b) => b[1].sent - a[1].sent)) if (b.sent > 5e3) console.log(`${tier}    ${z.padEnd(10)} sent ${String(k(b.sent)).padStart(5)}  seen ${String(k(b.seen)).padStart(5)}  by list ${b.level.map(k).join(' ')}`) }
} finally { fs.writeFileSync(path.join(out, `hidden-${tier}.json`), JSON.stringify(all)); await close() }
