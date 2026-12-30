/**
 * What the White Gallery holds in the page's memory, and whether anything is seen, struck or photographed otherwise for it. As on a device held in the hand, which lets go of files it has unpacked.
 *   npx tsx scripts/look/held.mjs <out folder> [low|medium|high]
 * TOUCH=1: as a device held in the hand, on which the scans' pictures are packed as well.
 * In the tree of another commit it says the same of that one: set the pictures and the numbers side by side with scripts/look/held.mjs <a> <b> apart
 */
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import * as P from '../../src/stone/world/plan.ts'
import { open, stand } from './browser.mjs'
const [out = 'held', tier = 'high', what] = process.argv.slice(2)
if (what === 'apart') {
  let bad = 0; for (const f of fs.readdirSync(out).filter((n) => n.endsWith('.png'))) { const [a, b] = await Promise.all([out, tier].map((d) => sharp(path.join(d, f)).removeAlpha().raw().toBuffer())); let n = 0, most = 0, sum = 0, all = 0, seen = 0; for (let i = 0; i < a.length; i += 3) { const d = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])); if (d) n++; if (d > 4) seen++; all += d; most = Math.max(most, d); sum += a[i] - b[i] } console.log(`${f}: ${n} points differ, by ${most} at most; mean of red ${(sum / (a.length / 3)).toFixed(4)} apart; all dots ${(all / (a.length / 3)).toFixed(3)} apart, more than 4 in ${((300 * seen) / a.length).toFixed(3)} of 100`); if (a.length !== b.length) bad++ }
  const [x, y] = [out, tier].map((d) => JSON.parse(fs.readFileSync(path.join(d, 'told.json'), 'utf8'))); for (const k of Object.keys(x)) console.log(`${k}: struck the same: ${JSON.stringify(x[k].struck) === JSON.stringify(y[k].struck)} (${x[k].struck.filter(Boolean).length} of ${x[k].struck.length} rays meet a work), works shown the same: ${JSON.stringify(x[k].shown) === JSON.stringify(y[k].shown)}\n   ${JSON.stringify(x[k].held)}\n   ${JSON.stringify(y[k].held)}`)
  process.exit(bad ? 1 : 0)
}
fs.mkdirSync(out, { recursive: true }); const { page, close } = await open(tier, { helpers: true, ...(process.env.TOUCH ? { before: `{ const was = matchMedia.bind(window); window.matchMedia = (q) => (/pointer: *coarse/.test(q) ? { matches: true, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} } : was(q)) }` } : {}) }), told = {}, png = async (name, take) => fs.writeFileSync(path.join(out, `${name}.png`), Buffer.from((await page.evaluate(take)).split(',')[1], 'base64'))
const z = P.ZONES.find((q) => q.id === 'marble'), M = P.MARBLE, nave = P.ZONES.find((q) => q.id === 'nave'), ease = (ms) => new Promise((k) => setTimeout(k, ms))
await page.evaluate(() => { S.e.rooms.sparing?.() })
const look = async (name, at, to) => {
  await stand(page, 'day', at, to); await ease(2500); await stand(page, 'day', at, to); for (let k = 0; k < 120; k++) { if (await page.evaluate(() => { S.e.film.playing = false; S.e.stream(); return !S.e.busy && (S.e.packer?.idle ?? true) })) break; await ease(500) }
  told[name] = await page.evaluate(() => { const { e } = S; e.u.uTime.value = 50; e.frame(0); let copies = 0, near = 0, full = 0; const lists = new Set(), shown = []
    for (const q of e.placed.values()) { if (q.near) near++; if (q.full) full++; if (q.far) shown.push([q.piece.id, q.full?.visible ? 'whole' : q.near?.visible ? 'near' : 'light']); for (const o of [q.near, q.full]) o?.traverse((m) => { if (m.isMesh) for (const g of [m.geometry, ...(m.userData.steps ?? []).map((s) => s[1])]) for (const a of [...Object.values(g.attributes), g.index]) if (a) lists.add((a.isInterleavedBufferAttribute ? a.data : a).array.buffer) }) }
    for (const b of lists) copies += b.byteLength; const C = e.camera.position.constructor, struck = []; for (let i = 1; i < 32; i++) for (let j = 1; j < 18; j++) { const v = new C(i / 16 - 1, j / 9 - 1, 0); struck.push(e.pick(v)?.piece.id ?? 0) }
    return { shown: shown.sort(), struck, held: { 'near copies': near, 'whole scans': full, 'their lists on the page, MB': Math.round(copies / 1e6), 'packed files, MB': Math.round([...e.rooms.kept.values()].reduce((n, b) => n + b.byteLength, 0) / 1e6), 'files packed': e.rooms.kept.size, 'pictures packed on the chip': e.packer?.done.pictures ?? 0, 'MB before': Math.round((e.packer?.done.was ?? 0) / 1e6), 'MB so': Math.round((e.packer?.done.is ?? 0) / 1e6), 'ms each': Math.round((e.packer?.done.ms ?? 0) / Math.max(1, e.packer?.done.pictures ?? 0)) } } })
  await png(`${name}-walk`, () => { S.e.u.uTime.value = 50; S.e.frame(0); return S.e.canvas.toDataURL('image/png') })
  await page.evaluate(() => { S.e.u.uTime.value = 50; window.job = { over: false }; void S.e.photograph({ samples: 16 }).then((b) => { const r = new FileReader(); r.onload = () => { window.job = { over: true, url: r.result } }; r.readAsDataURL(b) }, (x) => { window.job = { over: true, why: x.message } }) })
  for (;;) { await ease(500); const j = await page.evaluate(() => ({ over: job.over, why: job.why })); if (j.why) throw new Error(j.why); if (j.over) break } await png(`${name}-photograph`, () => job.url); console.log(name, JSON.stringify(told[name].held)) }
try {
  const at = [z.arrive[0], P.EYE, z.arrive[1]], c = [M.domeX, P.EYE, M.domeZ]
  await look('gallery', at, c); await look('dome', c, at)
  await look('nave', [nave.arrive[0], P.EYE, nave.arrive[1]], [nave.arrive[0] + 10, P.EYE, nave.arrive[1]]); await look('gallery-again', at, c) // away, and back to what had been let go of
  // a run in which nothing was packed says nothing of the packing
  const chip = await page.evaluate(() => (S.e.packer === undefined ? 'none' : S.e.packer ? (S.e.packer.on ? S.e.packer.done.pictures : 'none') : 0)); if (chip !== 'none' && !!process.env.TOUCH !== chip > 0) { console.log(`WRONG: ${chip} pictures packed ${process.env.TOUCH ? 'as in the hand' : 'where a mouse is'}`); process.exitCode = 1 }
  fs.writeFileSync(path.join(out, 'told.json'), JSON.stringify(told))
} finally { await close() }
