/**
 * How long a picture takes in every room, turning round where one arrives: run in this tree and in one of the museum that is live, on the same machine.
 *   npx tsx scripts/look/versus.mjs <file> <tier> [parts]      then      ... --table <live> <now> <live again>
 * `parts`: for the slowest places also what each layer costs, by leaving it out.
 */
import fs from 'node:fs'
import * as P from '../../src/stone/world/plan.ts'
import { open, stand } from './browser.mjs'
const [file, tier, parts, last] = process.argv.slice(2)
if (file === '--table') { const [a, b, c] = [tier, parts, last].map((f) => JSON.parse(fs.readFileSync(f, 'utf8'))); let slower = 0; const worst = Math.max(...Object.values(a).map((r) => r.mid)); for (const [z, n] of Object.entries(b)) { const o = a[z], q = c[z], live = o ? (o.mid + q.mid) / 2 : worst, bad = n.mid > live * 1.05; slower += bad; console.log(z.padEnd(10), 'middle', String(n.mid).padStart(6), 'live', o ? `${o.mid} / ${q.mid}` : `(new room; the slowest live one ${worst})`, ' worst', String(n.worst).padStart(6), 'live', o ? `${o.worst} / ${q.worst}` : '-', bad ? '  SLOWER' : '') } console.log(slower, 'rooms slower than the live museum'); process.exit(0) }
const { page, close } = await open(tier), all = {}
try {
  for (const z of P.ZONES) { const [x, w] = z.arrive, y = (z.floor ?? 0) + P.EYE; await stand(page, 'day', [x, y, w], [x, y, w - 10]); all[z.id] = await page.evaluate(async (x, y, z) => { const { e } = S, g = e.gl.getContext(), px = new Uint8Array(4), ms = []; e.film.playing = false
      window.time ??= () => { const t = []; for (let k = 0; k < 7; k++) { const a = performance.now(); e.mirrored = null; e.frame(0); g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); if (k > 1) t.push(performance.now() - a) } return +t.sort((a, b) => a - b)[2].toFixed(1) }
      for (let k = 0; k < 12; k++) { const a = (k * Math.PI) / 6; e.camera.lookAt(x + Math.sin(a) * 10, y, z - Math.cos(a) * 10); e.camera.updateMatrixWorld(); for (let q = 0; q < 2000; q++) { e.stream(); e.frame(0); if (q > 2 && !e.busy && !e.lacking?.(S.get().zone)) break; await new Promise((r) => setTimeout(r, 12)) } ms.push(window.time()) }
      const s = [...ms].sort((a, b) => a - b); return { mid: +((s[5] + s[6]) / 2).toFixed(1), worst: s[11], turn: ms.indexOf(s[11]) * 30, at: [x, y, z] } }, x, y, w); console.log(tier, z.id.padEnd(10), JSON.stringify(all[z.id])) }
  if (parts) for (const [id, r] of Object.entries(all).sort((a, b) => b[1].worst - a[1].worst).slice(0, 7)) { const a = (r.turn * Math.PI) / 180, [x, y, z] = r.at; await stand(page, 'day', r.at, [x + Math.sin(a) * 10, y, z - Math.cos(a) * 10]); console.log(tier, 'without', id, r.turn, JSON.stringify(await page.evaluate(() => { const { e } = S; e.film.playing = false; const with0 = time(), got = { asItIs: with0 }
      const mats = (list) => { const l = new Set(); for (const o of list) o.traverse((q) => { for (const m of [q.material].flat()) if (m) l.add(m) }); return [...l] }, named = (n) => e.scene.children.filter((o) => o.name === n)
      const layers = { fall: mats(named('fall')), mist: mats(named('mist')), shafts: mats(named('shafts')), dust: mats([...named('dust'), ...named('drops'), ...named('prints')]), flames: mats(named('flames')), life: mats(named('life')), water: mats(e.water.map((w) => w.mesh)), plants: mats(e.props.flatMap((p) => p.meshes)), works: mats([...e.placed.values()].map((q) => q.root)), pillars: mats([...e.lits.values()].map((l) => l.group)), stone: mats(e.chunks.map((c) => c.mesh)) }
      for (const [n, l] of Object.entries(layers)) { const was = l.map((m) => m.visible); l.forEach((m) => (m.visible = false)); const without = time(); l.forEach((m, i) => (m.visible = was[i])); got[n] = +(time() - without).toFixed(1) }
      const s = e.strain; e.strain = 2; const dry = time(); e.strain = s; got.mirror = +(time() - dry).toFixed(1); return got }))) }
} finally { fs.writeFileSync(file, JSON.stringify(all)); await close() }
