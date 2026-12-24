/**
 * A first look at a room without a graphics card (SOFT=1 LOAD_MS=1500000): few frames, no measuring, for a runner that is free at once.
 *   node scripts/look/peek.mjs <out folder> [tier] [view:hour ...], a view by its name or as six numbers
 */
import fs from 'node:fs'
import path from 'node:path'
import { jpeg, open } from './browser.mjs'
import { VIEWS } from './views-room.mjs'
const [out = 'out', tier = 'medium', ...want] = process.argv.slice(2), { page, close } = await open(tier); fs.mkdirSync(out, { recursive: true })
await page.setViewport({ width: 1280, height: 720, deviceScaleFactor: 1 })
const at = (v) => { if (VIEWS[v]) return VIEWS[v]; const n = v.split(',').map(Number); return [n.slice(0, 3), n.slice(3)] } // or x,y,z of the eye and x,y,z of what it looks at
try {
  for (const w of want.length ? want : ['corner:day', 'close:day', 'foot:day', 'up:day', 'wall:day', 'aisle:day', 'side:gold', 'corner:night', 'close:night']) {
    const [v, hour, air = ''] = w.split(':'), t0 = Date.now()
    const url = await page.evaluate(async (hour, [pos, look], air) => {
      const { e, set } = window.S; await e.kindle?.(); e.scale = 1; e.resize(); set({ rain: air === 'rain', torch: air === 'torch' }); e.setHour(hour); e.mix = 0.999; e.visitor.update = () => {}; e.film.update = () => {}
      e.camera.position.set(...pos); e.camera.up.set(0, 1, 0); e.camera.lookAt(...look); e.camera.updateMatrixWorld(); e.frame(0.1)
      for (let k = 0; k < 400; k++) { e.stream(); await new Promise((r) => setTimeout(r, 40)); if (k > 25 && !e.busy) break }
      for (let k = 0; k < 3; k++) { await new Promise((r) => setTimeout(r)); e.frame(1 / 60) } return e.canvas.toDataURL('image/jpeg', 0.92)
    }, hour, at(v), air)
    fs.writeFileSync(path.join(out, `${v}-${hour}${air}.jpg`), jpeg(url)); console.log(w, ((Date.now() - t0) / 1000).toFixed(0), 's')
  }
} finally { await close() }
