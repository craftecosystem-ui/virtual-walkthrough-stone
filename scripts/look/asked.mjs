/**
 * Which parts of the stone's program a picture asks for, and which are only carried along: each part leaves a mark where a point goes into it, and each block of stone its number. Said for each part:
 * the share of the stone's points that go into it, and the share that lie in blocks of which any point does. What is left over could be drawn by a program without that part, to the same picture.
 *   npx tsx scripts/look/asked.mjs <file> <tier> <room:degrees,...>
 */
import fs from 'node:fs'
import * as P from '../../src/stone/world/plan.ts'
import { open, stand } from './browser.mjs'
/** Name, and the words behind which the mark is put; a mark before a single read stands in brackets of its own. */
const PARTS = [
  ['a second rock over the first', 'if(on)over=rockLod(bedW,N,oL', 'if(on){#}'], ['squared blocks', 'if((IS(12)||IS(6))&&!raw&&abs(N.y)<.6){'], ['whether rain comes is asked', 'if(ex>0.){wash=raining(vW,gN);', 'if(ex>0.){#}'], ['traces of rain', 'if(ex>0.){float s=broad(', 'if(ex>0.){#}'],
  ['the grain within 5 m', 'if(dist<5.){Rock g=', 'if(dist<5.){#}'], ['the carved sheet', 'else if((CUTS&1)!=0&&vCut.x>-.5&&vCut.x<21.5&&vMap.w>-.02&&vMap.w<1.02){'], ['marks of tools', 'else if((CUTS&4)!=0&&vCut.x>22.5){'], ['marks of tools near enough to show', 'if(k>0.){if(vMap.w<.5){', 'if(k>0.){#}'],
  ["the Nave's paint", 'if(IS(1)&&inNave(vW)&&!(vCut.x>22.5&&vMap.w>1.)){'], ['its fine edge', 'if(fine>0.)f1=', 'if(fine>0.){#}'], ['its finest edge', 'if(near>0.)f2=', 'if(near>0.){#}'], ['marble', 'if(IS(3)||IS(8)){float l=', 'if(IS(3)||IS(8)){#}'], ['crystals in the marble', 'if((IS(3)||IS(8))&&fw<.0011){'],
  ['gilding', 'if(gilt>0.){', 'if(gilt>0.){#}'], ['feet on the floor of the Nave', 'if(IS(4)&&gN.y>.7&&inNave(vW)){float way=', 'if(IS(4)&&gN.y>.7&&inNave(vW)){#}'], ['the room in the gloss', 'if(shiny&&uCubeOn>.5){'],
]
const [file, tier, views] = process.argv.slice(2), { page, close } = await open(tier), all = {}; let bad = 0
try {
  for (const v of views.split(',')) {
    const [id, deg] = v.split(':'), z = P.ZONES.find((q) => q.id === id), [x, w] = z.arrive, y = (z.floor ?? 0) + P.EYE, a = (Number(deg) * Math.PI) / 180
    await stand(page, 'day', [x, y, w], [x + Math.sin(a) * 10, y, w - Math.cos(a) * 10])
    const r = await page.evaluate((PARTS) => {
      const { e } = window.S, HEAD = 'void main(){int M=vM;', own = e.post.scene.clone(), W = own.width, H = own.height, odd = new Set(), list = [], swap = [], gone = [], px = new Uint16Array(W * H * 4); own.samples = 0
      const num = (h) => { const m = h & 1023, x = (h >> 10) & 31; return h & 32768 ? 0 : x ? 2 ** (x - 15) * (1 + m / 1024) : 0 }, on = (o) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true }
      e.scene.traverse((o) => { if (!o.isMesh || !o.material.fragmentShader?.includes(HEAD)) return
        const m = o.material, u = m.uniforms; m.uniforms = {}; const c = m.clone(); m.uniforms = u; let s = m.fragmentShader
        PARTS.forEach(([n, words, mark], k) => { const times = s.split(words).length - 1; if (times !== 1) { odd.add(`${n}: its words stand there ${times} times`); return } s = s.replace(words, () => (mark ? mark.replace('#', `ask|=${1 << k};`) + words : `${words}ask|=${1 << k};`)) })
        c.fragmentShader = s.replace(HEAD, `uniform float uAskId;int ask=0;void main0(){int M=vM;`) + '\nvoid main(){main0();o=vec4(float(ask&1023),float(ask>>10),uAskId,32.+float(vM));}'; list.push(o); c.uniforms = { ...u, uAskId: { value: list.length } }; swap.push([o, m, c]) })
      const mine = new Set(swap.map((q) => q[2])); for (const q of e.lits.values()) q.first.traverse((o) => { if (o.isMesh) mine.add(o.material) }); for (const [o, , c] of swap) o.material = c
      e.scene.traverse((o) => { for (const t of [o.material].flat()) if (t && t.visible && !mine.has(t)) { t.visible = false; gone.push(t) } })
      const run = e.post.run, scene = e.post.scene, reflect = e.reflect; e.post.scene = own; e.post.run = () => {}; e.reflect = () => {}
      try { e.frame(0); e.gl.readRenderTargetPixels(own, 0, 0, W, H, px) } finally { for (const [o, m] of swap) o.material = m; for (const t of gone) t.visible = true; e.post.run = run; e.post.scene = scene; e.reflect = reflect; own.dispose() }
      const blocks = new Map(); let points = 0; for (let i = 0; i < W * H; i++) { const k = i * 4, kind = num(px[k + 3]) - 32, b = num(px[k + 2]); if (kind < 0 || !(b > 0)) continue; points++; const bits = num(px[k]) | (num(px[k + 1]) << 10); let q = blocks.get(b); if (!q) blocks.set(b, (q = { n: 0, any: 0, sum: PARTS.map(() => 0), kinds: 0 })); q.n++; q.any |= bits; q.kinds |= 1 << kind; for (let j = 0; j < PARTS.length; j++) if ((bits >> j) & 1) q.sum[j]++ }
      const eye = e.camera.position, l = [...blocks].map(([b, q]) => { const o = list[b - 1], g = o.geometry; let far = 0; if (g.boundingBox && on(o)) { o.updateMatrixWorld(); far = g.boundingBox.clone().applyMatrix4(o.matrixWorld).distanceToPoint(eye) } return { ...q, far } })
      return { W, H, points, blocks: l, odd: [...odd] }
    }, PARTS)
    const share = (n) => ((n / r.points) * 100).toFixed(1).padStart(5) + ' %', over = (f) => r.blocks.reduce((n, b) => n + (f(b) ? b.n : 0), 0); for (const q of r.odd) { console.log(`(${q})`); bad++ }
    console.log(`${tier} ${v}: ${r.points} points of stone of ${r.W * r.H}, ${r.blocks.length} blocks; in blocks of one kind of stone ${share(over((b) => (b.kinds & (b.kinds - 1)) === 0))}; in blocks that begin beyond 5 m ${share(over((b) => b.far > 5))}`)
    console.log('   part: points that go into it, and points in blocks where any does'); PARTS.forEach(([n], j) => console.log(`   ${n.padEnd(36)} ${share(r.blocks.reduce((s, b) => s + b.sum[j], 0))} ${share(over((b) => (b.any >> j) & 1))}`))
    all[v] = { ...r, parts: PARTS.map((q) => q[0]) }; fs.writeFileSync(file, JSON.stringify(all))
  }
} finally { await close() }
process.exitCode = bad ? 1 : 0
