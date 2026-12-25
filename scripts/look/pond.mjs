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
      // the lens narrowed to where water really shows in the visitor's picture, and as far round it as its waves lean; found by leaving the water out
      { const W = g.drawingBufferWidth, H = g.drawingBufferHeight, take = () => { one(); const l = new Uint8Array(W * H * 4); g.readPixels(0, 0, W, H, g.RGBA, g.UNSIGNED_BYTE, l); return l }, now = take(), mats = e.water.map((q) => q.mesh.material), had = mats.map((m) => m.visible); mats.forEach((m) => (m.visible = false)); const dry = take(); mats.forEach((m, i) => (m.visible = had[i])); let x0 = W, y0 = H, x1 = -1, y1 = -1, n = 0
        for (let i = 0; i < W * H; i++) { const k = i * 4; if (now[k] === dry[k] && now[k + 1] === dry[k + 1] && now[k + 2] === dry[k + 2]) continue; const x = i % W, y = (i / W) | 0; n++; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) }
        const mw = e.mirror.width, mh = e.mirror.height, lean = raining ? 2.2 : 0.25, by = lean / Math.hypot(1, lean), gx = Math.ceil(by * 0.22 * mw) + 2, gy = Math.ceil(by * 0.3 * mh) + 2, v = e.mirror.viewport, box = [Math.max(v.x, Math.floor((1 - (x1 + 1) / W) * mw) - gx), Math.max(v.y, Math.floor((y0 / H) * mh) - gy), Math.min(v.x + v.z, Math.ceil((1 - x0 / W) * mw) + gx), Math.min(v.y + v.w, Math.ceil(((y1 + 1) / H) * mh) + gy)], keep = v.clone(), P0 = into.projectionMatrix.clone()
        // both boxes in points of the mirror; the lens is already narrowed to the first, and is narrowed once more within it
        const cut = (l) => [Math.max(v.x, l[0]), Math.max(v.y, l[1]), Math.min(v.x + v.z, l[2]), Math.min(v.y + v.w, l[3])]
        const narrow = (name, box) => {
          if (!n || !(box[2] > box[0] && box[3] > box[1])) { odd.push(`${name}: no piece`); return }
          const lens = (P) => { const e = P.elements, w = keep.z, h = keep.w, l = box[0] - keep.x, r = box[2] - keep.x, b = box[1] - keep.y, t = box[3] - keep.y, cx = (l + r) / w - 1, cy = (b + t) / h - 1, kx = w / (r - l), ky = h / (t - b); for (let c = 0; c < 4; c++) { const q = e[c * 4 + 3]; e[c * 4] = (e[c * 4] - cx * q) * kx; e[c * 4 + 1] = (e[c * 4 + 1] - cy * q) * ky } }
          const w = (ways[name] = inside((_, cam) => { P0.copy(cam.projectionMatrix); lens(cam.projectionMatrix); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); e.mirror.viewport.set(box[0], box[1], box[2] - box[0], box[3] - box[1]); e.mirror.scissor.copy(e.mirror.viewport); e.gl.setRenderTarget(e.mirror) }, (_, cam) => { cam.projectionMatrix.copy(P0); cam.projectionMatrixInverse.copy(P0).invert() }))
          w.on(); let other; try { other = take() } finally { w.off() } let some = 0, many = 0; for (let k = 0; k < now.length; k += 4) { const m = Math.max(Math.abs(now[k] - other[k]), Math.abs(now[k + 1] - other[k + 1]), Math.abs(now[k + 2] - other[k + 2])); if (m) some++; if (m > 4) many++ }
          odd.push(`${name}: ${box[2] - box[0]} x ${box[3] - box[1]}; ${some} points of the picture differ, ${many} by more than 4`)
        }
        narrow('only the piece where water shows', box)
        // the same with the tenth that Medium adds, because it keeps a mirror for a second picture; and today's piece, by the pool's outline, without that tenth
        const mx = Math.ceil(mw * 0.1), my = Math.ceil(mh * 0.1); narrow('where water shows, a tenth wider', cut([box[0] - mx, box[1] - my, box[2] + mx, box[3] + my]))
        const pool = e.mirrored; if (pool) { const { min, max } = pool.mesh.geometry.boundingBox, X = [], Y = []; let back = false; for (let i = 0; i < 8; i++) { const q = min.clone().set(i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z).applyMatrix4(pool.mesh.matrixWorld).applyMatrix4(into.matrixWorldInverse), P = e.camera.projectionMatrix.elements; if (-q.z < into.near) { back = true; break } X.push((q.x * P[0] + q.z * P[8]) / -q.z / 2 + 0.5); Y.push((q.y * P[5] + q.z * P[9]) / -q.z / 2 + 0.5) }
          if (back) odd.push('the outline reaches past the eye'); else narrow("today's piece without the tenth", cut([Math.floor(Math.min(...X) * mw) - gx, Math.floor(Math.min(...Y) * mh) - gy, Math.ceil(Math.max(...X) * mw) + gx, Math.ceil(Math.max(...Y) * mh) + gy])) }
        odd.push(`water changes ${n} points of ${W} x ${H}, within ${x0} to ${x1} and ${y0} to ${y1}`) }
      for (const m of Object.values(ways)) { m.on(); try { await e.gl.compileAsync(e.scene, e.camera); await time(); await rest(50); await time() } finally { m.off() } }
      const base = [], got = Object.fromEntries(Object.keys(ways).map((n) => [n, []])); let was = await time()
      for (let k = 0; k < turns; k++) for (const [n, m] of Object.entries(ways)) { m.on(); let less; try { less = await time() } finally { m.off() } const now = await time(); base.push(now); got[n].push((was + now) / 2 - less); was = now }
      if (still) e.drenched.update = still; const at = e.mirror.viewport; return { ms: f(mid(base)), faces, calls, piece: [at.z, at.w, e.mirror.width, e.mirror.height].map(Math.round), odd, lost: g.isContextLost(), saves: Object.fromEntries(Object.entries(got).map(([n, l]) => [n, [f(mid(l)), f(Math.min(...l)), f(Math.max(...l))]])) }
    }, Number(turns), LAID, !!air)
    all[v] = r; fs.writeFileSync(file, JSON.stringify(all, null, 1)); if (r.none) { console.log(`${tier} ${v}: ${r.none}`); continue }
    console.log(`${tier} ${v}: ${r.ms} ms; the water's picture has ${(r.faces / 1e6).toFixed(2)} million faces in ${r.calls} calls, ${r.piece[0]} x ${r.piece[1]} points of ${r.piece[2]} x ${r.piece[3]}${r.lost ? '; GRAPHICS LOST' : ''}`); for (const q of r.odd) console.log(`  (${q})`); for (const [n, l] of Object.entries(r.saves)) console.log(`  in the water ${n.padEnd(42)} saves ${l[0]} (${l[1]} to ${l[2]})`)
  }
} finally { await close() }
