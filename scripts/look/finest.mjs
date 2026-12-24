/**
 * A room's light drawn from its coarse sheet alone and with its finest points, from one place, with what the machine was given: a step or a patch that only one of them has is that sheet's.
 *   npx tsx scripts/look/finest.mjs <folder> <tier> room@degrees:hour …
 */
import fs from 'node:fs'
import * as P from '../../src/stone/world/plan.ts'
import { jpeg, open } from './browser.mjs'
const [out = 'out', tier = 'medium', ...want] = process.argv.slice(2), { page, close } = await open(tier); fs.mkdirSync(out, { recursive: true })
await page.setViewport({ width: 1280, height: 720, deviceScaleFactor: 1 })
try {
  for (const w of want) { const [, id, deg, hour] = /^([a-z]+)@(-?\d+):(\w+)$/.exec(w), z = P.ZONES.find((q) => q.id === id), a = (deg * Math.PI) / 180, [x, d] = z.arrive, y = (z.floor ?? 0) + P.EYE
    const r = await page.evaluate(async (id, hour, pos, look) => { const { e } = S, l = e.lits.get(id), hold = e.refine; e.refine = async (k) => (k === id ? undefined : hold.call(e, k)); e.scale = 1; e.resize(); e.film.playing = false; e.setHour(hour); e.mix = 0.999; e.camera.position.set(...pos); e.camera.up.set(0, 1, 0); e.camera.lookAt(...look); e.camera.updateMatrixWorld()
      const settle = async (done) => { for (let k = 0; k < 2500; k++) { e.stream(); e.frame(1 / 60); await new Promise((r) => setTimeout(r, 40)); if (k > 40 && done()) break } e.frame(0); return e.canvas.toDataURL('image/jpeg', 0.93) }
      const was = l.refined, coarse = await settle(() => l.ready && !e.busy); e.refine = hold; if (l.fine.length) await e.refine(id); const fine = await settle(() => !e.busy); return { was, files: l.files, fines: l.fine, refined: l.refined, coarse, fine } }, id, hour, [x, y, d], [x + Math.sin(a) * 10, y, d - Math.cos(a) * 10])
    fs.writeFileSync(`${out}/${tier}-${id}-${deg}-${hour}-coarse.jpg`, jpeg(r.coarse)); fs.writeFileSync(`${out}/${tier}-${id}-${deg}-${hour}-fine.jpg`, jpeg(r.fine)); console.log(tier, w, r.was ? 'WAS FINE ALREADY' : 'coarse first', 'then fine:', r.refined, r.files.join(' '), '|', r.fines.join(' ') || 'none given to this machine') }
} finally { await close() }
