/**
 * What crawls when the head turns by a hair, and where the milliseconds of a frame go: one part of the hall's stone, or of the frame, is taken away
 * at a time and the rest measured again, in turns, so that a slow minute of the machine falls on all of them alike.
 *   node scripts/look/turn.mjs <out folder> <name> <tier> [flicker,cost | plain] [variant,variant …]
 * plain: only the numbers of the room as it is, in every view, for a version that knows nothing of the parts.
 */
import fs from 'node:fs'
import path from 'node:path'
import { jpeg, open, stand } from './browser.mjs'
import { VIEWS } from './views-room.mjs'
const [out = 'out', name = 'here', tier = 'medium', what = 'flicker,cost', some] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true })
// name: [what to look for in the shader, what to put there] …, or a word the page knows
const RELIEF = "cutN=(gT*n.x+gB*vCut.y*n.y)", SHADE = /R\.ao\*=mix\(1\.,\.30\+\.70\*s\.a,in_\);\nA\*=mix\(1\.,mix\(\.90,1\.06[^\n]*?\*\.6\);\}\}/.source, DU = 'vec2(du.x,-du.y),vec2(du.z,-du.w)'
const AT = 'vec3(vMap.z,1.-vMap.w,vCut.x)', NORMAL = `vec2 n=textureGrad(uCut,${AT},vec2(du.x,-du.y)*2.,vec2(du.z,-du.w)*2.).rg*2.-1.;float in_`, JOINT = '*smoothstep(0.,.002+fw,min(e.x,e.y))*near', GLOSS = 'G=normalize(mix(N,gN,.7*smoothstep(.55,.9,1.-dot(gN,V))));', RAKED = 'return smoothstep(0.,.14,dot(n,l));', soft = (k) => `vec2 n=textureGrad(uCut,${AT},vec2(du.x,-du.y)*${k.toFixed(2)},vec2(du.z,-du.w)*${k.toFixed(2)}).rg*2.-1.;float in_`
const FOUR = `vec2 n=vec2(0.);for(int i=0;i<4;i++){vec2 f=vec2(i&1,i>>1)*.5-.25;f=vec2(f.x*.9-f.y*.45,f.x*.45+f.y*.9)*1.3;n+=textureGrad(uCut,${AT}+vec3(vec2(du.x,-du.y)*f.x+vec2(du.z,-du.w)*f.y,0.),vec2(du.x,-du.y),vec2(du.z,-du.w)).rg*.5;}n-=1.;float in_`
const ROCKN = 'n=textureGrad(uRockN,vec3(u+e,l),dx,dy);', WIDE = 'min(.25,.35*('
const FLICKER = {
  noRelief: [['if(vCut.x>-.5&&', 'if(false&&']], noReliefNormal: [[RELIEF, '0.*' + RELIEF.slice(5), 'cutN=']], noReliefShade: [[new RegExp(SHADE), '}}']], reliefSofter: [[DU, 'vec2(du.x,-du.y)*1.5,vec2(du.z,-du.w)*1.5']], reliefSoft: [[DU, 'vec2(du.x,-du.y)*2.,vec2(du.z,-du.w)*2.']],
  noJoints: [['if(vCut.x<-.5&&', 'if(false&&']], noGrain: [['if(dist<5.)', 'if(false)']], noRock: [['N=normalize(N+R.nd*relief*grit+cutN)', 'N=normalize(N+cutN)']], noLean: [['if(mapped){vec3 q=vec3(dot(N,gT)', 'if(false){vec3 q=vec3(dot(N,gT)']], noShine: [['else col+=sp*mao;', '']],
  // cures: the relief's leaning read a little coarser than its shading, or from four places in the pixel; the stone's own grain likewise; highlights widened more
  calm5: [[GLOSS, 'G=normalize(mix(N,gN,max(gN.y>.7?.5:0.,.7*smoothstep(.55,.9,1.-dot(gN,V)))));']], calm7: [[GLOSS, 'G=normalize(mix(N,gN,max(gN.y>.7?.75:0.,.7*smoothstep(.55,.9,1.-dot(gN,V)))));']], dull: [[GLOSS, GLOSS + 'if(gN.y>.7)rough=max(rough,.55);']], calmDull: [[GLOSS, 'G=normalize(mix(N,gN,max(gN.y>.7?.6:0.,.7*smoothstep(.55,.9,1.-dot(gN,V)))));if(gN.y>.7)rough=max(rough,.5);']], capped: [[/return min\(a2(.*?),24\.\);/, 'return min(a2/(PI*d*d)*vis*fr*nl*PI,1.5);']], noSun: [['rough);}}\nif(uW.y', 'rough)*0.;}}\nif(uW.y']], noSheen: [['else sp+=E*fr*(1.-rough)*.6;', 'else sp+=vec3(0.);']],
  gritty: [[GLOSS, 'G=N;']], matte: [[GLOSS, 'G=normalize(mix(N,gN,smoothstep(.45,.85,1.-dot(gN,V))));']],
  // the rock's own grit as it lies near by, everywhere (it is laid lower where a pixel is wider than it)
  grit: [['R.nd*relief*grit', 'R.nd*relief']],
  sharp: [[NORMAL, soft(1)]], hardJoint: [[JOINT, '*near']], flash: [[RAKED, 'return 1.;']], raked: [[RAKED, 'return smoothstep(0.,.25,dot(n,l));']], sun0: [[RAKED, 'return 0.;']], soft3: [[NORMAL, soft(3)]],
  lean15: [[NORMAL, soft(1.5)]], lean175: [[NORMAL, soft(1.75)]], four: [[NORMAL, FOUR]], rock15: [[ROCKN, 'n=textureGrad(uRockN,vec3(u+e,l),dx*1.6,dy*1.6);']], wide: [[WIDE, 'min(.5,1.1*(']], cure: [[ROCKN, 'n=textureGrad(uRockN,vec3(u+e,l),dx*1.6,dy*1.6);'], [WIDE, 'min(.5,1.1*(']],
  bare: [['N=normalize(N+R.nd*relief*grit+cutN);', 'N=gN;A=vec3(.2);R.ao=1.;']], outline: [['o=vec4(clamp(haze(', 'col=vec3(.02);o=vec4(clamp(haze(']], fineCopies: 'fine', plainCopies: 'coarse',
}
const COST = { nothing: [['void main(){int M=vM;', 'void main(){o=vec4(.02);if(vW.y>-1e3)return;int M=vM;']], noShadow: [['float s=shadowOf(uMapD,uShD,vW,gN,SUN_D);', 'float s=0.;']], oneBed: [['Rock over=R;if(on)', 'Rock over=R;if(false)']], noGrain: FLICKER.noGrain, noRelief: FLICKER.noRelief, noTorchJali: [['float j=jali(vW,jl);', 'float j=0.;']], noLightMap: 'flat', depthFirst: 'depth', depthPillars: 'depthp', noFirst: 'first', thin: [['on=ow>0.;oL=M==6?6:1', 'on=ow>.03;oL=M==6?6:1'], ['if(dist<5.)', 'if(dist<4.6)']], sharp: FLICKER.sharp, four: FLICKER.four, noMirror: 'mirror', allWorks: 'hidden', allFine: 'blocks', noPost: 'post', noWorks: 'works', noPillars: 'pillars', fineCopies: 'fine', plainCopies: 'coarse' }
const pick = (o) => Object.fromEntries(Object.entries(o).filter(([k]) => !some || some.split(',').includes(k)))
const { page, close } = await open(tier); const report = { tier, name, flicker: {}, cost: {} }
try {
  await page.setViewport({ width: 1536, height: 864, deviceScaleFactor: 1.25 }); await page.evaluate(() => { S.e.scale = 1; S.e.resize() })
  await page.evaluate(() => {
    const e = S.e, T = (window.T = { made: {}, off: null, hall: () => e.lits?.get('hall') ?? e.lit }), mine = () => { const a = []; for (const c of e.chunks) if (c.zone === 'hall') a.push(...c.mesh.children); return [...a, ...(T.hall()?.group.children ?? [])] }
    T.make = (n, v) => { const by = new Map(); T.made[n] = mine().map((m) => { const old = m.material; if (!by.has(old)) { let f = old.fragmentShader; for (let [a, b, keep] of v) { if (a.re) a = new RegExp(a.re); const g = f.replace(a, (keep ?? '') + b); if (g === f) throw new Error('not in the shader: ' + n); f = g } const x = old.clone(); x.uniforms = old.uniforms; x.fragmentShader = f; by.set(old, x) } return [m, old, by.get(old)] }) }
    const show = e.show, word = {
      fine: () => { const s = T.hall().show; T.hall().show = function (on, cam, lens) { s.call(this, on, cam, lens); const c = this.kinds?.[0].copies ?? this.copies, all = []; c.forEach((k) => { for (let i = 0; i < k.g.instanceCount; i++) all.push([[...k.at.array.slice(i * 4, i * 4 + 4)], [...k.off.array.slice(i * 2, i * 2 + 2)]]) }); all.forEach(([a, o], i) => { c[T.want].at.array.set(a, i * 4); c[T.want].off.array.set(o, i * 2) }); c.forEach((k, i) => { k.g.instanceCount = i === T.want ? all.length : 0; k.mesh.visible = i === T.want && all.length > 0; k.at.needsUpdate = k.off.needsUpdate = true }) }; T.want = 0; return () => delete T.hall().show }, coarse: () => { const u = word.fine(); T.want = 2; return u },
      blocks: () => { e.coarse = false; return () => { e.coarse = true } },
      hidden: () => { if (e.hidden) e.hidden.off = true; return () => { if (e.hidden) e.hidden.off = false } },
      mirror: () => { e.reflect = () => {}; return () => delete e.reflect }, post: () => { e.post.run = () => {}; return () => delete e.post.run }, flat: () => () => {},
      works: () => { e.show = function (...a) { show.apply(this, a); for (const q of this.placed.values()) q.root.visible = false }; return () => delete e.show }, pillars: () => { e.show = function (...a) { show.apply(this, a); T.hall().group.visible = false }; return () => delete e.show },
      first: () => { const show = T.hall().show; T.hall().show = function (...a) { show.apply(this, a); this.first.visible = false }; return () => { delete T.hall().show } }, depthp: () => word.depth(true),
      depth: (only) => { const add = [], mats = new Map(); for (const m of only ? T.hall().group.children.slice() : mine()) { const old = m.material; if (!mats.has(old)) { const vs = old.vertexShader.replace('void main(){vW=', 'invariant gl_Position;void main(){vW='), d = old.clone(), x = old.clone(); d.uniforms = x.uniforms = old.uniforms; d.vertexShader = x.vertexShader = vs; d.fragmentShader = 'precision highp float;out vec4 o;void main(){o=vec4(0.);}'; d.colorWrite = false; mats.set(old, [d, x]) } const [d, x] = mats.get(old), k = m.clone(false); k.geometry = m.geometry; k.material = d; k.renderOrder = -5; k.frustumCulled = m.frustumCulled; m.parent.add(k); m.material = x; add.push([m, old, k]) } const s = T.hall().show; T.hall().show = function (...a) { s.apply(this, a); for (const [m, , k] of add) k.visible = m.visible }; return () => { delete T.hall().show; for (const [m, old, k] of add) { m.material = old; k.removeFromParent() } } },
    }
    T.use = (n, w) => { T.off?.(); T.off = null; if (n === 'base') return; if (w) { T.off = word[w](); return } const l = T.made[n]; for (const [m, , x] of l) m.material = x; T.off = () => { for (const [m, old] of l) m.material = old } }
    const g = e.gl.getContext(), px = new Uint8Array(4)
    T.turn = (heat) => { const W = g.drawingBufferWidth, H = g.drawingBufferHeight, w = Math.min(1100, W), h = Math.min(800, H), grab = () => { e.frame(1 / 60); const a = new Uint8Array(w * h * 4); g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels((W - w) >> 1, (H - h) >> 1, w, h, g.RGBA, g.UNSIGNED_BYTE, a); return a }
      const map = heat ? new Float32Array(w * h) : null, diff = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 45) { n++; if (map) map[i >> 2]++ } return (n / (w * h)) * 100 }
      for (let k = 0; k < 6; k++) e.frame(1 / 60); let still = 0, turn = 0; for (let k = 0; k < 2; k++) still = Math.max(still, diff(grab(), grab())); map?.fill(0)
      const q = e.camera.quaternion.clone(), axis = e.camera.up.clone(), r = q.clone(), at = (a) => { e.camera.quaternion.copy(q).premultiply(r.setFromAxisAngle(axis, a)); e.camera.updateMatrixWorld() }; let was = null; for (let k = 0; k < 9; k++) { at(0.0002 * k); const c = grab(); if (was) turn += diff(was, c) / 8; was = c } at(0)
      let url = null; if (map) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), im = x.createImageData(w, h); for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) { const s = ((h - 1 - y) * w + i), l = (was[s * 4] + was[s * 4 + 1] + was[s * 4 + 2]) / 5, t = (y * w + i) * 4; let m = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) m = Math.max(m, map[s + a + b * w] || 0); im.data[t] = m ? 255 : l; im.data[t + 1] = m ? 255 - m * 30 : l; im.data[t + 2] = m ? 0 : l; im.data[t + 3] = 255 } x.putImageData(im, 0, 0); url = c.toDataURL('image/jpeg', 0.9) }
      return { still: +still.toFixed(3), turn: +turn.toFixed(3), url } }
    T.time = (n) => { const t = []; for (let k = 0; k < n + 2; k++) { const a = performance.now(); e.frame(1 / 60); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); if (k > 1) t.push(performance.now() - a) } t.sort((a, b) => a - b); return t[t.length >> 1] }
  })
  await stand(page, 'day', ...VIEWS.corner)
  const words = {}, make = async (o) => { for (const [n, v] of Object.entries(o)) { if (typeof v === 'string') words[n] = v; else if (!words[n]) { await page.evaluate((n, v) => T.make(n, v), n, v.map(([a, ...r]) => [a instanceof RegExp ? { re: a.source } : a, ...r])); words[n] = '' } } }
  const save = async (url, f) => url && fs.writeFileSync(path.join(out, f), jpeg(url))
  const cases = what === 'plain' ? {} : what.includes('flicker') ? pick(FLICKER) : {}; await make(cases)
  const only = process.env.ONLY?.split(',') // some views of the day alone, while a cure is looked for
  if (what === 'plain' || what.includes('flicker')) for (const hour of only ? ['day'] : ['night', 'day']) for (const [v, [eye, look]] of Object.entries(VIEWS)) {
    if (only && !only.includes(v)) continue
    await stand(page, hour, eye, look); const key = `${v} ${hour}`, R = (report.flicker[key] = {})
    const heat = ['corner night', 'side night', 'aisle night', 'corner day', 'side day', 'screen day', 'wall day'].includes(key), r = await page.evaluate((h) => T.turn(h), heat); await save(r.url, `turn-${v}-${hour}-${tier}-${name}.jpg`); R.base = [r.still, r.turn]
    for (const n of Object.keys(cases)) R[n] = await page.evaluate((n, w) => { T.use(n, w); const r = T.turn(false); T.use('base'); return r.turn }, n, words[n])
    if (what.includes('pictures') && /corner|side|aisle|close|wall|foot/.test(v)) for (const n of ['base', ...Object.keys(cases)]) await save(await page.evaluate((n, w) => { T.use(n, w); for (let k = 0; k < 4; k++) S.e.frame(1 / 60); const u = S.e.canvas.toDataURL('image/jpeg', 0.93); T.use('base'); return u }, n, words[n]), `look-${v}-${hour}-${tier}-${n}.jpg`)
    console.log(name, tier, key, JSON.stringify(R))
  }
  // does a saving leave the picture as it was? The same instant twice, point by point; 'base' against itself shows what the clock alone does
  if (what.includes('same')) { const parts = pick(COST); delete parts.noLightMap; await make(parts); report.same = {}
    for (const [v, hour] of [['aisle', 'day'], ['corner', 'night'], ['side', 'day'], ['screen', 'day'], ['close', 'day'], ['up', 'day']]) { await stand(page, hour, ...VIEWS[v]); const R = (report.same[`${v} ${hour}`] = {})
      for (const n of ['base', ...Object.keys(parts)]) R[n] = await page.evaluate((n, w) => { const e = S.e, g = e.gl.getContext(), W = g.drawingBufferWidth, H = g.drawingBufferHeight, grab = () => { for (let k = 0; k < 3; k++) e.frame(0); const a = new Uint8Array(W * H * 4); g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, W, H, g.RGBA, g.UNSIGNED_BYTE, a); return a }
        T.use('base'); const a = grab(); T.use(n, w); const b = grab(); T.use('base'); let some = 0, plain = 0, most = 0; for (let i = 0; i < a.length; i += 4) { const d = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])); if (d) some++; if (d > 8) plain++; if (d > most) most = d } return { differ: +((some / (W * H)) * 100).toFixed(3), over8: +((plain / (W * H)) * 100).toFixed(3), most } }, n, words[n])
      console.log(name, tier, v, hour, 'same', JSON.stringify(R)) }
    // and while walking: the same thirty steps with every work drawn and with the hidden ones left out, each step compared
    for (const [v, side] of [['aisle', 0], ['corner', 1], ['side', 0]]) { await stand(page, 'day', ...VIEWS[v]); const r = await page.evaluate((side) => { const e = S.e, g = e.gl.getContext(), W = g.drawingBufferWidth, H = g.drawingBufferHeight, c = e.camera, p0 = c.position.clone(), q0 = c.quaternion.clone(), up = c.up.clone(), d = c.getWorldDirection(p0.clone()); d.y = 0; d.normalize(); if (side) d.crossVectors(d.clone(), up)
        const walk = () => { const all = []; let out = 0; for (let k = 0; k < 30; k++) { c.position.copy(p0).addScaledVector(d, k * 0.12); c.quaternion.copy(q0).premultiply(q0.clone().setFromAxisAngle(up, 0.02 * k)); c.updateMatrixWorld(); e.frame(0); out = Math.max(out, e.hidden?.count ?? 0); const a = new Uint8Array(W * H * 4); g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, W, H, g.RGBA, g.UNSIGNED_BYTE, a); all.push(a) } return [all, out] }
        T.use('base'); walk(); const [a, left] = walk(); T.off = null; e.hidden.off = true; const [b] = walk(); e.hidden.off = false; c.position.copy(p0); c.quaternion.copy(q0); let some = 0, most = 0; a.forEach((x, k) => { for (let i = 0; i < x.length; i++) { const m = Math.abs(x[i] - b[k][i]); if (m) some++; if (m > most) most = m } }); return { steps: a.length, worksLeftOut: left, valuesThatDiffer: some, most } }, side); report.same[`walk ${v}`] = r; console.log(name, tier, 'walk', v, JSON.stringify(r)) } }
  if (what === 'plain' || what.includes('cost')) { const parts = what === 'plain' ? {} : pick(COST); delete parts.noLightMap; await make(parts)
    for (const [v, hour] of [['aisle', 'day'], ['corner', 'day'], ['side', 'night'], ['close', 'day']]) { await stand(page, hour, ...VIEWS[v]); const all = ['base', ...Object.keys(parts)], t = Object.fromEntries(all.map((k) => [k, []])), rel = Object.fromEntries(all.map((k) => [k, []]))
      for (const n of all) await page.evaluate((n, w) => { T.use(n, w); for (let k = 0; k < 3; k++) S.e.frame(1 / 60); T.use('base') }, n, words[n]) // built before the clock runs
      for (let round = 0; round < 11; round++) { let b = 0; for (const n of all) { const x = await page.evaluate((n, w) => { T.use(n, w); const x = T.time(7); T.use('base'); return x }, n, words[n]); if (n === 'base') b = x; t[n].push(x); rel[n].push(x - b) } }
      const mid = (a) => +[...a].sort((x, y) => x - y)[a.length >> 1].toFixed(2); report.cost[`${v} ${hour}`] = Object.fromEntries(all.map((k) => [k, k === 'base' ? mid(t[k]) : mid(rel[k])])); console.log(name, tier, v, hour, 'ms', JSON.stringify(report.cost[`${v} ${hour}`])) }
  }
} finally { fs.writeFileSync(path.join(out, `turn-${name}-${tier}.json`), JSON.stringify(report, null, 1)); await close() }
