/**
 * What the picture in the water costs, and what of it could be drawn more cheaply: one thing after another changed in the mirror alone, the visitor's own picture as it is. By turns in one browser; wrong pictures, for the time only.
 *   npx tsx scripts/look/pond.mjs <file> <tier> <room:degrees[:rain],...> [turns]
 */
import fs from 'node:fs'
import * as P from '../../src/stone/world/plan.ts'
import { open, stand } from './browser.mjs'
const [file, tier, views, turns = '5'] = process.argv.slice(2), { page, close } = await open(tier), all = {}
/** What is laid on the rock, as in split.mjs (STONE=surface): words of the stone's program, and what stands there instead. */
const LAID = eval(/const less = (\[\[[^]*?\]\])\n/.exec(fs.readFileSync(new URL('./split.mjs', import.meta.url), 'utf8'))[1])
try {
  for (const v of views.split(',')) {
    const [id, deg, air = ''] = v.split(':'), z = P.ZONES.find((q) => q.id === id), [x, w] = z.arrive, y = (z.floor ?? 0) + P.EYE, a = (Number(deg) * Math.PI) / 180; await stand(page, 'day', [x, y, w], [x + Math.sin(a) * 10, y, w - Math.cos(a) * 10], air)
    const r = await page.evaluate(async (turns, LAID, raining) => {
      const { e } = window.S, g = e.gl.getContext(), px = new Uint8Array(4), mid = (l) => [...l].sort((p, q) => p - q)[l.length >> 1], f = (q) => +q.toFixed(2), rest = (ms) => new Promise((s) => setTimeout(s, ms)), odd = []; e.film.playing = false
      for (let k = 0; k < 1500; k++) { e.stream(); e.frame(raining ? (k < 600 ? 0.1 : 1 / 60) : 0); await rest(8); if (k > (raining ? 700 : 40) && !e.busy) break }
      if (raining && !(e.u.uRain.value > 0.99)) throw new Error('the rain is not there'); const still = e.drenched?.update; if (still) e.drenched.update = () => {}
      const one = () => { const t = performance.now(); e.mirrored = null; e.frame(0); g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); return performance.now() - t }
      const time = async () => { const l = []; for (let k = 0; k < 9; k++) { const t = one(); if (k > 2) l.push(t); if (k % 3 === 2) await rest(30) } return mid(l) }
      if (!e.mirror) return { none: 'no mirror on this level' }; const real = e.gl.render, on = (o) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true }
      // what is drawn into the water, found by looking on
      let into = null, faces = 0, calls = 0; const stones = []; const watch = (sc, cam) => { into = cam; sc.traverse((o) => { if (o.isMesh && on(o) && o.material.fragmentShader?.includes('uRockN') && o.layers.test(cam.layers)) stones.push([o, o.material]) }) }
      const inside = (before, after) => ({ on: () => { e.gl.render = function (sc, cam) { if (this.getRenderTarget() !== e.mirror) return real.call(this, sc, cam); before(sc, cam); try { real.call(this, sc, cam) } finally { after?.(sc, cam) } } }, off: () => { if (Object.hasOwn(e.gl, 'render')) e.gl.render = real } })
      { const w = inside(watch, () => { faces = e.gl.info.render.triangles; calls = e.gl.info.render.calls }); w.on(); one(); w.off() } if (!into) return { none: 'no water in this view has a mirror' }
      const of = (list) => { const l = new Set(); for (const o of list) o?.traverse?.((q) => { for (const m of [q.material].flat()) if (m) l.add(m) }); return [...l] }, kinds = [...new Set(stones.map((q) => q[1]))], ways = {}, s = e.strain; ways['no mirror at all'] = { on: () => (e.strain = 2), off: () => (e.strain = s) }
      const gone = (list) => { let was; return inside(() => { was = list.map((m) => m.visible); list.forEach((m) => (m.visible = false)) }, () => list.forEach((m, i) => (m.visible = was[i]))) }, swap = (to) => inside(() => { for (const [o, m] of stones) if (o.material === m && to.has(m)) o.material = to.get(m) }, () => { for (const [o, m] of stones) o.material = m })
      const other = (n, change) => { const to = new Map(); for (const m of kinds) { const fs = change(m.fragmentShader, m); if (fs === m.fragmentShader) continue; const u = m.uniforms; m.uniforms = {}; const c = m.clone(); m.uniforms = u; c.uniforms = u; c.fragmentShader = fs; to.set(m, c) } odd.push(`${n}: ${to.size} of ${kinds.length} programs`); if (to.size) ways[n] = swap(to) }
      const none = (s, l) => l.reduce((t, [n, c, w]) => { if (t.split(c).length !== 2) { odd.push(`NOT FOUND ONCE: ${n}`); return t } return t.replace(c, () => w) }, s), soft = (s) => none(s, LAID), flat = 'vec4 noRead(vec3 a,vec2 b,vec2 c){return vec4(.5,.5,.8,.9);}\n', plain = (s) => s.replace(/([;\n])R=rockLod\(/, '$1on=false;R=rockLod(').replace(/(void tap\([^)]*\)\{)/, '$1mixIt=false;'), even = (s) => s.replace('uniform sampler2DArray uRock;', flat + 'uniform sampler2DArray uRock;').replace(/textureGrad\(uRockN,/g, 'noRead(')
      other('stone in one flat colour', (s) => s.replace(/void main\(\)\{/, 'void main(){if(vW.x<1e6){o=vec4(.1,.08,.06,1.);return;}')); other('nothing laid on the rock', soft); other('one rock, not shuffled', plain); other('no relief of the rock', even); other('all three of these', (s) => even(plain(soft(s))))
      if (raining && e.drenched) { const to = new Map(kinds.filter((m) => e.drenched.dry.has(m)).map((m) => [m, e.drenched.dry.get(m)])); odd.push(`dry programs: ${to.size} of ${kinds.length}`); if (to.size) { ways['the dry program'] = swap(to); const lean = new Map([...to].map(([m, d]) => { const u = d.uniforms; d.uniforms = {}; const c = d.clone(); d.uniforms = u; c.uniforms = u; c.fragmentShader = even(plain(soft(d.fragmentShader))); return [m, c] })); ways['the dry program and all three'] = swap(lean) } }
      ways['no works'] = gone(of([...e.placed.values()].map((q) => q.root))); ways['no pillars'] = gone(of([...(e.lits?.values() ?? [])].map((l) => l.group))); ways['no stone'] = gone(kinds)
      if (e.coarse !== undefined) for (const k of [2, 4]) { const had = Object.hasOwn(e, 'fineness'), was = e.fineness; ways[`steps for a picture ${k} times as coarse`] = { on: () => (e.fineness = function (c, part) { return was.call(this, c, c === e.mcam ? part / k : part) }), off: () => { if (had) e.fineness = was; else delete e.fineness } } }
      for (const m of Object.values(ways)) { m.on(); try { await e.gl.compileAsync(e.scene, e.camera); await time(); await rest(50); await time() } finally { m.off() } }
      const base = [], got = Object.fromEntries(Object.keys(ways).map((n) => [n, []])); let was = await time()
      for (let k = 0; k < turns; k++) for (const [n, m] of Object.entries(ways)) { m.on(); let less; try { less = await time() } finally { m.off() } const now = await time(); base.push(now); got[n].push((was + now) / 2 - less); was = now }
      if (still) e.drenched.update = still; const at = e.mirror.viewport; return { ms: f(mid(base)), faces, calls, piece: [at.z, at.w, e.mirror.width, e.mirror.height].map(Math.round), odd, lost: g.isContextLost(), saves: Object.fromEntries(Object.entries(got).map(([n, l]) => [n, [f(mid(l)), f(Math.min(...l)), f(Math.max(...l))]])) }
    }, Number(turns), LAID, !!air)
    all[v] = r; fs.writeFileSync(file, JSON.stringify(all, null, 1)); if (r.none) { console.log(`${tier} ${v}: ${r.none}`); continue }
    console.log(`${tier} ${v}: ${r.ms} ms; the water's picture has ${(r.faces / 1e6).toFixed(2)} million faces in ${r.calls} calls, ${r.piece[0]} x ${r.piece[1]} points of ${r.piece[2]} x ${r.piece[3]}${r.lost ? '; GRAPHICS LOST' : ''}`); for (const q of r.odd) console.log(`  (${q})`); for (const [n, l] of Object.entries(r.saves)) console.log(`  in the water ${n.padEnd(42)} saves ${l[0]} (${l[1]} to ${l[2]})`)
  }
} finally { await close() }
