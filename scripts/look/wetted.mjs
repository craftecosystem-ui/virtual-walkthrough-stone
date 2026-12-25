/**
 * Where the time of rain goes: one place in full rain, and one thing after another left out by turns in one browser (wrong pictures, for the time only). Each line says what a picture saves without it.
 *   npx tsx scripts/look/wetted.mjs <file> <tier> <room:degrees,...> [turns]
 * ONLY=water: what the puddles and films are made of, by itself.
 */
import fs from 'node:fs'
import * as P from '../../src/stone/world/plan.ts'
import { open, stand } from './browser.mjs'
const [file, tier, views, turns = '5'] = process.argv.slice(2), { page, close } = await open(tier), all = {}
/** Name, and what is changed in the wet stone's program; each of these words stands in it once. */
const WATER = [
  ['puddles and films', [['running(vW,gN,rw,dist,A,rough,R.nd);', '']]], ['the hollows of the ground worked out', [['hollow(w.xz)', '.5']]], ['the film that runs down the walls', [['else if(abs(n.y)<=.7){vec2 u=vec2(dot(w.xz', 'else if(false){vec2 u=vec2(dot(w.xz']]], ['the drops\' rings on the floor', [['if(d<14.){vec2 g=vec2(0.),q=w.xz*3.1;', 'if(false){vec2 g=vec2(0.),q=w.xz*3.1;']]],
]
const CUTS = process.env.ONLY === 'water' ? WATER : [
  ['puddles and films', [['running(vW,gN,rw,dist,A,rough,R.nd);', '']]], ['the drops\' rings on the floor', [['if(d<14.){vec2 g=vec2(0.),q=w.xz*3.1;', 'if(false){vec2 g=vec2(0.),q=w.xz*3.1;']]], ['four more looks at the room on wet floors', [['if(rw>.04&&gN.y>.8){vec3 to=', 'if(false){vec3 to=']]],
  ['the room in the gloss at all', [['if(shiny&&uCubeOn>.5){', 'if(false){']]], ['the way followed over the museum', [['if(rd>0.&&gN.y>.2){vec3 n2=normalize(mix(mix(gN,N,.35)', 'if(false){vec3 n2=normalize(mix(mix(gN,N,.35)']]], ['asking at the point where rain comes', [['if(gWet<0.)gWet=rained(w,n);k=gWet;', '']]],
  ['streaks where water ran down', [['if(hills){if(IS(6))A=mix(', 'if(false){if(IS(6))A=mix(']]], ['haze between near things', [['if(L<40.&&uRain<=0.)return c;', 'if(L<40.)return c;']]],
]
try {
  for (const v of views.split(',')) {
    const [id, deg] = v.split(':'), z = P.ZONES.find((q) => q.id === id), [x, w] = z.arrive, y = (z.floor ?? 0) + P.EYE, a = (Number(deg) * Math.PI) / 180; await stand(page, 'day', [x, y, w], [x + Math.sin(a) * 10, y, w - Math.cos(a) * 10], 'rain')
    const r = await page.evaluate(async (turns, CUTS, only) => {
      const { e, get } = window.S, g = e.gl.getContext(), px = new Uint8Array(4), mid = (l) => [...l].sort((p, q) => p - q)[l.length >> 1], f = (q) => +q.toFixed(2), rest = (ms) => new Promise((s) => setTimeout(s, ms)), odd = []; e.film.playing = false
      const on = (o) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true }, wet = () => { const l = []; e.scene.traverse((o) => { if (o.isMesh && 'RAIN' in (o.material.defines ?? {}) && on(o)) l.push(o) }); return l }
      if (!get().rain) throw new Error('no rain was asked for'); for (let k = 0; k < 1500; k++) { e.stream(); e.frame(k < 600 ? 0.1 : 1 / 60); await rest(8); if (k > 700 && !e.busy) break }
      if (!(e.u.uRain.value > 0.99) || !wet().length) throw new Error(`the rain is not there: ${e.u.uRain.value}, ${wet().length} wet stones`)
      const still = e.drenched.update; e.drenched.update = () => {} // or it would put each changed stone back
      const one = () => { const t = performance.now(); e.mirrored = null; e.frame(0); const c = performance.now() - t; g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); return [performance.now() - t, c] }
      const time = async () => { const l = []; for (let k = 0; k < 9; k++) { const t = one(); if (k > 2) l.push(t); if (k % 3 === 2) await rest(30) } return [mid(l.map((q) => q[0])), mid(l.map((q) => q[1]))] }
      const stones = wet().map((o) => [o, o.material]), kinds = [...new Set(stones.map((q) => q[1]))], ways = {}
      const swap = (to) => ({ on: () => { for (const [o, m] of stones) if (to.has(m)) o.material = to.get(m) }, off: () => { for (const [o, m] of stones) o.material = m } }), hide = (l) => { const was = l.map((m) => m.visible); return { on: () => l.forEach((m) => (m.visible = false)), off: () => l.forEach((m, i) => (m.visible = was[i])) } }
      const other = (name, change) => { const to = new Map(); for (const m of kinds) { const fs = change(m.fragmentShader, m); if (fs === m.fragmentShader) continue; const u = m.uniforms; m.uniforms = {}; const c = m.clone(); m.uniforms = u; c.uniforms = u; c.fragmentShader = fs; to.set(m, c) } if (to.size) ways[name] = swap(to); odd.push(`${name}: ${to.size} of ${kinds.length} programs`) }
      const cut = (s, l) => l.reduce((t, [was, now]) => { const n = t.split(was).length - 1; if (n !== 1) { odd.push(`NOT FOUND ONCE but ${n} times: ${was}`); return t } return t.replace(was, () => now) }, s), dry = (m) => e.drenched.dry.get(m)
      { const to = new Map(kinds.filter(dry).map((m) => [m, dry(m)])); if (to.size) ways['the dry program, in the rain'] = swap(to); odd.push(`the dry program: ${to.size} of ${kinds.length} programs`) }
      // each wet program with only those parts in it that the room's dry one has
      other('parts this room never needs', (s, m) => (dry(m) ? [...dry(m).fragmentShader.matchAll(/^#define (KINDS|CUTS|AREAS|RIND|FITS|\w+) .*$/gm)].reduce((t, [line, n]) => (/^(IS|AT|raining|raked|SET|SLIP|DULL|uRain)$/.test(n) || line.includes('(') ? t : t.replace(new RegExp(`^#define ${n} .*$`, 'm'), () => line)), s) : s))
      for (const [n, l] of CUTS) other(n, (s) => cut(s, l)); other('all of these things in the stone', (s) => CUTS.reduce((t, [n, l]) => (/room in the gloss|four more/.test(n) ? t : cut(t, l)), s)); other('all colour of the stone (one flat colour)', (s) => s.replace(/void main\(\)\{/, 'void main(){if(vW.x<1e6){o=vec4(.1,.08,.06,1.);return;}'))
      const drops = [e.rain.parts, ['far curtains', 'drops at some distance', 'water off the eaves', 'near drops', 'splashes']]; drops[0].forEach((m, i) => { ways[`${drops[1][i] ?? 'part ' + i} (${m.geometry.instanceCount})`] = hide([m.material]) }); ways['all that falls'] = hide(drops[0].map((m) => m.material))
      const water = new Set(e.water.map((q) => q.mesh.material)); if (water.size) ways['the pools'] = hide([...water]); { const s = e.strain; if (e.mirror) ways['the mirror'] = { on: () => (e.strain = 2), off: () => (e.strain = s) } }
      if (only) for (const n of Object.keys(ways)) if (!CUTS.some((q) => q[0] === n)) delete ways[n]
      for (const [n, m] of Object.entries(ways)) { m.on(); const t = performance.now(); try { await e.gl.compileAsync(e.scene, e.camera); await time() } finally { m.off() } const s = (performance.now() - t) / 1000; if (s > 5) odd.push(`${n}: ready after ${Math.round(s)} s`) }
      await time(); const base = [], cpu = [], got = Object.fromEntries(Object.keys(ways).map((n) => [n, []])); let was = await time()
      for (let k = 0; k < turns; k++) for (const [n, m] of Object.entries(ways)) { m.on(); let less; try { less = await time() } finally { m.off() } const now = await time(); base.push(now[0]); cpu.push(now[1]); got[n].push((was[0] + now[0]) / 2 - less[0]); was = now }
      const info = { faces: e.gl.info.render.triangles, calls: e.gl.info.render.calls, wet: stones.length, rain: e.u.uRain.value, lost: g.isContextLost() }; e.drenched.update = still
      return { ms: f(mid(base)), script: f(mid(cpu)), ...info, odd, saves: Object.fromEntries(Object.entries(got).map(([n, l]) => [n, [f(mid(l)), f(Math.min(...l)), f(Math.max(...l))]])) }
    }, Number(turns), CUTS, process.env.ONLY ?? '')
    all[v] = r; fs.writeFileSync(file, JSON.stringify(all, null, 1)); console.log(`${tier} ${v} in the rain: ${r.ms} ms, ${r.script} of them in the script; ${r.wet} wet stones, ${(r.faces / 1e6).toFixed(2)} million faces in ${r.calls} calls${r.lost ? '; GRAPHICS LOST' : ''}`); for (const q of r.odd) console.log(`  (${q})`); for (const [n, l] of Object.entries(r.saves)) console.log(`  without ${n.padEnd(46)} saves ${l[0]} (${l[1]} to ${l[2]})`)
  }
} finally { await close() }
