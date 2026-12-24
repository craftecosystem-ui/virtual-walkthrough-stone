/**
 * What each part of the stone's shading costs, and whether leaving it out can be seen: room by room, by turns with the shader as it is, on the slowest of six headings.
 * Parts whose work comes to nothing in a room show a difference of 0 there. Middle and quartiles of many turns.
 *   npx tsx scripts/look/shade.mjs <file> <tier> [room,room …] [turns]
 */
import fs from 'node:fs'
import * as P from '../../src/stone/world/plan.ts'
import { open, stand } from './browser.mjs'
const [file = 'shade.json', tier = 'low', some = 'court,dawn,moon,nave,stepwell,rim,hall,marble,sanctum,upper', turns = '15'] = process.argv.slice(2)
const CUT = {
  // work that ought to come to nothing in most rooms
  wet: [['float wet=wetness(vW),foot=splashed(vW);', 'float wet=0.,foot=0.;']], tide: [['float th=tide(vW);', 'float th=99.;']], jali: [['float j=jali(vW,jl);', 'float j=0.;jl=vec3(0.,1.,0.);']],
  reliefs: [['if(reliefs&&M==1', 'if(false&&M==1']], hallJoints: [['if(vCut.x<-.5&&', 'if(false&&']], crust: [['if(vRind>.004&&', 'if(false&&']], blocks: [['if((M==12||M==6)&&!raw', 'if(false&&!raw']], street: [['if(M==4&&gN.y>.7){', 'if(false){']],
  torch: [['if(uTorch.w>0.&&M!=11)', 'if(false)']], faintSecond: [['on=ow>0.;oL=M==6', 'on=ow>.02;oL=M==6']], grainFar: [['if(dist<5.)', 'if(dist<4.9)']],
  // what the eye does see, to know what it costs
  secondStone: [['Rock over=R;if(on)', 'Rock over=R;if(false)']], shuffled: [['K.x,land||K.w>.5,land', 'K.x,false,land']], oneSide: [['b=max(b-(LITE==1?.14:.06),0.);', 'b=step(max(b.x,max(b.y,b.z)),b);']], veins: [['if(M==3&&!slab||inlaid)', 'if(false)']], floorInlay: [['if(M==8&&abs(N.y)>.7)', 'if(false)']],
  carving: [['if(vCut.x>-.5&&vCut.x<21.5&&vMap', 'if(false&&vMap']], slabs: [['if(vCut.x>21.5&&vCut.x<22.5){', 'if(false){']], sun: [['float s=shadowOf(uMapD,uShD,vW,gN,SUN_D);', 'float s=0.;']], mirrorRoom: [['if(shiny&&uCubeOn>.5)', 'if(false)']], everything: [['void main(){int M=vM;', 'void main(){o=vec4(.02);if(vW.y>-1e3)return;int M=vM;']],
}
const { page, close } = await open(tier), all = {}
try {
  await page.evaluate((CUT) => { const { e } = S, g = e.gl.getContext(), X = g.drawingBufferWidth, Y = g.drawingBufferHeight, one = new Uint8Array(4), made = new Map()
    const stones = () => { const l = []; for (const c of [...e.chunks.map((q) => q.mesh), ...[...e.lits.values()].map((q) => q.group)]) c.traverse((m) => { if (m.isMesh && m.material.fragmentShader?.includes('Rock over=R;')) l.push(m) }); return l }
    const put = (n) => { if (!n) return () => {}; const l = stones().map((m) => { const old = m.material, k = n + old.uuid; let x = made.get(k); if (!x) { let f = old.fragmentShader; for (const [a, b] of CUT[n]) { if (!f.includes(a)) throw new Error('not in the shader: ' + n); f = f.replace(a, b) } x = old.clone(); x.uniforms = old.uniforms; x.fragmentShader = f; made.set(k, x) } m.material = x; return [m, old] }); return () => { for (const [m, old] of l) m.material = old } }
    const frame = () => { e.mirrored = null; e.frame(0) }, done = () => { g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, one) }, time = () => { frame(); done(); const t = []; for (let k = 0; k < 3; k++) { const a = performance.now(); frame(); done(); t.push(performance.now() - a) } return t.sort((a, b) => a - b)[1] }
    const take = () => { frame(); const p = new Uint8Array(X * Y * 4); g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, X, Y, g.RGBA, g.UNSIGNED_BYTE, p); return p }, face = (x, y, z, k) => { const a = (k * Math.PI) / 3; e.camera.lookAt(x + Math.sin(a) * 10, y, z - Math.cos(a) * 10); e.camera.updateMatrixWorld() }
    const q = (l, k) => +[...l].sort((a, b) => a - b)[Math.floor(k * (l.length - 1))].toFixed(2)
    window.go = async (x, y, z, turns) => { let best = [0, 0]; for (let k = 0; k < 6; k++) { face(x, y, z, k); for (let i = 0; i < 2000; i++) { e.stream(); e.frame(0); if (i > 2 && !e.busy && !e.lacking(S.get().zone)) break; await new Promise((r) => setTimeout(r, 12)) } const t = time(); if (t > best[0]) best = [t, k] }
      face(x, y, z, best[1]); frame(); const names = Object.keys(CUT), out = {}, was = take(), base = []
      for (const n of names) { const off = put(n); frame(); const p = take(); off(); let seen = 0, most = 0; for (let i = 0; i < p.length; i += 4) { const d = Math.max(Math.abs(p[i] - was[i]), Math.abs(p[i + 1] - was[i + 1]), Math.abs(p[i + 2] - was[i + 2])); if (d > 2) seen++; if (d > most) most = d } out[n] = { l: [], seen, most }; await new Promise((r) => setTimeout(r)) }
      for (let r = 0; r < turns; r++) { for (const n of r & 1 ? [...names].reverse() : names) { const a = time(), off = put(n), t = time(); off(); const b = time(); base.push(a); out[n].l.push((a + b) / 2 - t) } await new Promise((r) => setTimeout(r)) }
      return { turn: best[1] * 60, ms: [q(base, 0.25), q(base, 0.5), q(base, 0.75)], parts: Object.fromEntries(names.map((n) => [n, { saves: [q(out[n].l, 0.25), q(out[n].l, 0.5), q(out[n].l, 0.75)], seen: out[n].seen, most: out[n].most }])) } } }, CUT)
  for (const z of P.ZONES.filter((q) => some.split(',').includes(q.id))) { const [x, w] = z.arrive, y = (z.floor ?? 0) + P.EYE; await stand(page, 'day', [x, y, w], [x, y, w - 10]); const r = (all[z.id] = await page.evaluate((x, y, z, n) => { S.e.film.playing = false; return go(x, y, z, n) }, x, y, w, Number(turns)))
    console.log(`${tier} ${z.id.padEnd(9)} ${r.turn} degrees, ${r.ms.join(' / ')} ms`); for (const [n, p] of Object.entries(r.parts)) console.log(`${tier} ${z.id.padEnd(9)}   ${n.padEnd(12)} saves ${p.saves.join(' / ')} ms; differs in ${p.seen} points, by ${p.most} at most`) }
} finally { fs.writeFileSync(file, JSON.stringify(all, null, 1)); await close() }
