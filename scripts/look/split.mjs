/**
 * Where the time of a picture goes, told the same way in any tree of this museum, the one that is live too: its points (the picture drawn with a quarter of them), its looks at edges, and each kind of thing in it.
 *   npx tsx scripts/look/split.mjs <file> <tier> <room:degrees,...> [turns]     a word `tour` in the list visits every room: nave:90,tour,nave:90 tells the Nave entered directly from the Nave with all loaded
 * All by turns in one browser, the picture as it is before and after each change; the middle of the turns, with the least and the most.
 */
import fs from 'node:fs'
import * as P from '../../src/stone/world/plan.ts'
import { open, stand } from './browser.mjs'
/** Which rooms open on which, for the pictures with nothing but one's own room and those beside it. */
const BESIDE = { nave: ['ring', 'quarry'], workshop: ['ring', 'quarry'], court: ['ring', 'upper', 'sanctum', 'cleft'], hall: ['ring', 'stepwell', 'moon', 'dawn'] }
const [file, tier, views, turns = '5'] = process.argv.slice(2), { page, close } = await open(tier), all = {}
try {
  for (const [i, v] of views.split(',').entries()) {
    if (v === 'tour') { for (const z of P.ZONES) { const [x, w] = z.arrive, y = (z.floor ?? 0) + 1.65; await stand(page, 'day', [x, y, w], [x, y, w - 10]) } console.log(tier, 'every room visited'); continue }
    const [id, deg] = v.split(':'), z = P.ZONES.find((q) => q.id === id), [x, w] = z.arrive, y = (z.floor ?? 0) + 1.65, a = (Number(deg) * Math.PI) / 180, to = [x + Math.sin(a) * 10, y, w - Math.cos(a) * 10]
    await stand(page, 'day', [x, y, w], to)
    const r = await page.evaluate(async (turns, id, beside) => {
      const { e } = window.S, g = e.gl.getContext(), px = new Uint8Array(4), mid = (l) => [...l].sort((p, q) => p - q)[l.length >> 1]; e.film.playing = false
      for (let k = 0; k < 2000; k++) { e.stream(); e.frame(0); if (k > 40 && !e.busy) break; await new Promise((s) => setTimeout(s, 12)) }
      const one = () => { const t = performance.now(); e.mirrored = null; e.frame(0); const cpu = performance.now() - t; g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); return [performance.now() - t, cpu] }
      const time = async () => { const l = []; for (let k = 0; k < 9; k++) { const t = one(); if (k > 2) l.push(t); if (k % 3 === 2) await new Promise((s) => setTimeout(s, 30)) } return [mid(l.map((q) => q[0])), mid(l.map((q) => q[1]))] }
      const mats = (list) => { const l = new Set(); for (const o of list) o?.traverse?.((q) => { for (const m of [q.material].flat()) if (m) l.add(m) }); return [...l] }, named = (...n) => e.scene.children.filter((o) => n.includes(o.name))
      const kinds = { stone: mats(e.chunks.map((c) => c.mesh)), 'pillars and set-in stone': mats([...(e.lits?.values() ?? [])].map((l) => l.group)), works: mats([...e.placed.values()].map((q) => q.root)), plants: mats(e.props.flatMap((p) => p.meshes)), water: mats(e.water.map((q) => q.mesh)), 'falls and mist': mats(named('fall', 'mist')), 'shafts and dust': mats(named('shafts', 'dust', 'drops', 'prints')), 'flames, life': mats(named('flames', 'life')), 'all that is drawn': mats(e.scene.children) }
      const hide = (l) => { const was = l.map((m) => m.visible); return { on: () => l.forEach((m) => (m.visible = false)), off: () => l.forEach((m, i) => (m.visible = was[i])) } }
      const ways = { 'a quarter of the points': { on: () => e.fit(0.5), off: () => e.fit(1) } }
      const t = e.post?.scene; if (t?.samples) { const n = t.samples; ways['one look at edges, not ' + n] = { on: () => { t.dispose(); t.samples = 0 }, off: () => { t.dispose(); t.samples = n } } }
      if (e.mirror) { const s = e.strain; ways['no mirror'] = { on: () => (e.strain = 2), off: () => (e.strain = s) } }
      if (typeof e.first === 'boolean') { const s = e.first; ways[s ? 'stone not drawn twice (depth first)' : 'stone drawn twice (depth first)'] = { on: () => (e.first = !s), off: () => (e.first = s) } }
      { // a room's stone and its first drawing for depth are put on a layer the camera does not see
        const room = (q) => (q === 'pillars' ? 'hall' : q.replace(/\+$/, '')), hidden = (stay) => { const l = []; for (const c of e.chunks) { const q = room(c.zone); if (q === 'terrain' || q === 'land' ? stay.includes('+mountain') : stay.includes(q)) continue; c.mesh.traverse((o) => l.push(o)) } for (const q of e.lits?.values() ?? []) if (!stay.includes(q.id)) for (const g of [q.group, q.first]) g?.traverse?.((o) => l.push(o)); return { on: () => l.forEach((o) => o.layers.set(9)), off: () => l.forEach((o) => o.layers.set(0)) } }
        ways['stone of this room and those beside it only'] = hidden([id, ...beside, '+mountain']); ways['stone of this room only'] = hidden([id]) }
      for (const [n, l] of Object.entries(kinds)) if (l.length) ways['without ' + n] = hide(l)
      await time(); const base = [], cpu = [], got = Object.fromEntries(Object.keys(ways).map((n) => [n, []])), info = { faces: e.gl.info.render.triangles, calls: e.gl.info.render.calls, size: [t?.width, t?.height], packed: ['EXT_texture_compression_bptc', 'WEBGL_compressed_texture_astc', 'WEBGL_compressed_texture_s3tc'].filter((q) => g.getExtension(q)).join(' ') }; let was = await time()
      for (let k = 0; k < turns; k++) for (const [n, m] of Object.entries(ways)) { m.on(); let less; try { less = await time() } finally { m.off() } const now = await time(); base.push(now[0]); cpu.push(now[1]); got[n].push((was[0] + now[0]) / 2 - less[0]); was = now }
      const f = (q) => +q.toFixed(2); return { ms: f(mid(base)), 'of it in the script': f(mid(cpu)), ...info, saves: Object.fromEntries(Object.entries(got).map(([n, l]) => [n, [f(mid(l)), f(Math.min(...l)), f(Math.max(...l))]])) }
    }, Number(turns), id, BESIDE[id] ?? [])
    all[`${i} ${v}`] = r; console.log(`${tier} ${v}: ${r.ms} ms, ${r['of it in the script']} of them in the script; ${(r.faces / 1e6).toFixed(2)} million faces in ${r.calls} calls, ${r.size.join(' x ')} points; packed pictures the card can read: ${r.packed}`); for (const [n, l] of Object.entries(r.saves)) console.log(`  ${n.padEnd(34)} saves ${l[0]} (${l[1]} to ${l[2]})`)
  }
} finally { fs.writeFileSync(file, JSON.stringify(all)); await close() }
