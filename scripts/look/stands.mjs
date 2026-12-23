/**
 * Pictures of things where they stand: the second stands of the workshop pieces, and a demonstration at moments of its run.
 *   node scripts/look/stands.mjs <out folder> [making id] [day|gold|night]
 */
import fs from 'node:fs'
import path from 'node:path'
import { jpeg, open, stand } from './browser.mjs'
import { PIECES } from '../../src/stone/world/collection.ts'
import { TWIN, twinId } from '../../src/stone/world/twins.ts'
import { EYE, groundY, SLOT_BY_ID, STATIONS, STATION_TOP } from '../../src/stone/world/plan.ts'
const [out, making = 'making-gold', hour = 'day'] = process.argv.slice(2)
fs.mkdirSync(out, { recursive: true }); const { page, close } = await open('high')
try {
  await page.setViewport({ width: 1100, height: 760 })
  for (const [id, slot] of Object.entries(TWIN)) {
    const p = PIECES.find((q) => q.id === id), s = SLOT_BY_ID[slot], a = (s.yaw * Math.PI) / 180, d = Math.max(1.6, p.height * 1.3 + s.r * 0.7), mid = s.y + p.height / 2, y = Math.max(groundY(s.x, s.z, s.y) + 1.2, Math.min(groundY(s.x, s.z, s.y) + EYE, mid + 0.3))
    fs.writeFileSync(path.join(out, `${slot}-${id}.jpg`), jpeg(await stand(page, hour, [s.x + Math.sin(a + 0.25) * d, y, s.z - Math.cos(a + 0.25) * d], [s.x, mid, s.z])))
    console.log(twinId(id), await page.evaluate((k) => !!S.e.man.probes[k], slot))
  }
  for (const id of ['owl', 'durga', 'moai', 'high-cross']) { const f = await page.evaluate((i) => window.quickLook(i), id); console.log(id, 'for Quick Look:', JSON.stringify(f)); if (!f.zip || f.size < 1e5) throw new Error('the file for Quick Look is not right') }
  const s = STATIONS.find((q) => q.id === making), a = (s.yaw * Math.PI) / 180, top = STATION_TOP.making, eye = (d, h, o = 0) => [s.x + Math.sin(a + o) * d, groundY(s.x, s.z, s.y) + h, s.z - Math.cos(a + o) * d]
  await stand(page, hour, eye(3, 1.7), [s.x, top + 0.8, s.z]); await page.waitForFunction((k) => { S.e.liveStep(0, 'workshop'); return S.e.live.has(k) }, { timeout: 60000, polling: 200 }, making)
  for (const t of [0.04, 0.15, 0.24, 0.34, 0.455, 0.54, 0.63, 0.73, 0.83, 0.9, 1]) {
    await page.evaluate((k, t) => { const l = S.e.live.get(k); l.playing = false; l.t = t; l.update(0) }, making, t)
    for (const [n, d, h, o, look] of [['a', 2.7, 1.75, 0.1, 0.95], ['b', 1.25, 1.65, 0.42, 1.08], ['c', 0.62, 1.32, 0.42, 1.1]]) fs.writeFileSync(path.join(out, `${making}-${String(t).padEnd(5, '0')}${n}.jpg`), jpeg(await stand(page, hour, eye(d, h, o), [s.x, top + look, s.z])))
  }
  // the living things: pigeons on the floor, then going up, the flock over the tower, and the fish
  const life = async (name, eye, look, secs, walk) => { const f = await page.evaluate(async (eye, look, secs, walk) => { const { e } = window.S; e.camera.position.set(...eye); e.camera.lookAt(...look); e.camera.updateMatrixWorld(); const T = e.visitor.pos.constructor; for (let k = 0; k < secs * 30; k++) { e.life.update(1 / 30, 1, walk ? new T(walk[0], 0.1, walk[1] - k * 0.05) : null, eye[2] > -90, eye[2] < -90, false); e.u.uTime.value += 1 / 30 } const up = e.life.update; e.life.update = () => {}; e.frame(0); const u = e.canvas.toDataURL('image/jpeg', 0.9); e.life.update = up; return u }, eye, look, secs, walk); fs.writeFileSync(path.join(out, `life-${name}.jpg`), jpeg(f)) }
  await stand(page, hour, [-7, 1.2, 34.5], [-7, 0.3, 30]); await life('floor', [-7, 1.2, 34.5], [-7, 0.3, 30], 3)
  await stand(page, hour, [-7, 1.7, 36], [-4, 4, 20]); await life('up', [-7, 1.7, 36], [-5, 4, 22], 1.6, [-7, 34]); await life('up2', [-7, 1.7, 36], [-3, 12, 10], 2.5)
  for (const [n, h, eye, look] of [['bazaar', 'day', [-45.89, 1.7, 27.4], [-59.4, 3.2, 38.44]], ['bazaar-up', 'day', [-54.91, 1.7, 30.91], [-56.87, 6.6, 42.05]], ['bazaar-night', 'night', [-45.49, 1.7, 30.41], [-60.89, 4, 36.31]]]) { await stand(page, h, eye, look); await life(n, eye, look, 1, [eye[0], eye[2]]) }
  await stand(page, hour, [12, 1.7, 32], [0, 20, -4]); await life('flock', [12, 1.7, 32], [0, 24, -4], 3)
  await stand(page, hour, [5, -17, -146], [0, -16.5, -156]); await life('fish', [5, -17, -146], [0, -16.6, -156], 3)
  await stand(page, hour, [0, 1.7, -28.5], [0, 1.4, -25]); await life('mark', [0, 1.7, -28.2], [0, 1.5, -25], 0.1); await stand(page, hour, [-9.5, 1.7, -181], [-7.6, 1.4, -184]); await life('mark-fall', [-8.4, 1.7, -181.2], [-7.6, 1.4, -184], 0.1)
  for (const id of ['pala-vishnu', 'one-faced-linga', 'moai', 'high-cross']) { const p = PIECES.find((q) => q.id === id), s = SLOT_BY_ID[p.slot], a = (s.yaw * Math.PI) / 180, d = Math.max(1.6, p.height * 1.4), mid = s.y + p.height / 2; fs.writeFileSync(path.join(out, `arch-${id}.jpg`), jpeg(await stand(page, hour, [s.x + Math.sin(a + 0.2) * d, mid + 0.3, s.z - Math.cos(a + 0.2) * d], [s.x, mid, s.z]))) }
} finally { await close() }
