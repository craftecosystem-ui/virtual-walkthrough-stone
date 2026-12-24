/**
 * A first look at a room without a graphics card (SOFT=1 LOAD_MS=1500000): few frames, no measuring, for a runner that is free at once.
 *   node scripts/look/peek.mjs <out folder> [tier] [view:hour ...], a view by its name or as six numbers
 */
import fs from 'node:fs'
import path from 'node:path'
import { jpeg, open } from './browser.mjs'
import * as P from '../../src/stone/world/plan.ts'
import { VIEWS } from './views-room.mjs'
const [out = 'out', tier = 'medium', ...want] = process.argv.slice(2), { page, close } = await open(tier); fs.mkdirSync(out, { recursive: true })
await page.setViewport({ width: 1280, height: 720, deviceScaleFactor: 1 })
const at = (v) => { if (VIEWS[v]) return VIEWS[v]; const m = /^([a-z]+)@(-?\d+)(?:\^(-?\d+))?$/.exec(v); if (m) { const z = P.ZONES.find((q) => q.id === m[1]), a = (m[2] * Math.PI) / 180, [x, w] = z.arrive, y = (z.floor ?? 0) + P.EYE; return [[x, y, w], [x + Math.sin(a) * 10, y + Math.tan(((m[3] ?? 0) * Math.PI) / 180) * 10, w - Math.cos(a) * 10]] }
  const n = v.split(',').map(Number); return [n.slice(0, 3), n.slice(3)] } // or room@degrees^up from where one arrives in it, or x,y,z of the eye and x,y,z of what it looks at
try {
  for (const w of want.length ? want : ['corner:day', 'close:day', 'foot:day', 'up:day', 'wall:day', 'aisle:day', 'side:gold', 'corner:night', 'close:night']) {
    const [v, hour, air = ''] = w.split(':'), t0 = Date.now()
    const url = await page.evaluate(async (hour, [pos, look], air) => {
      const { e, set } = window.S; await e.kindle?.(); e.scale = 1; e.resize(); set({ rain: air === 'rain', torch: air === 'torch' }); for (const [k, n] of [['uSky', 'sky'], ['uSunCol', 'sun'], ['uGoldCol', 'gold'], ['uLampCol', 'lamp']]) { const u = e.u[k]; u.own ??= u.value; const own = u.own, off = /^only/.test(air) && air !== 'only' + n; Object.defineProperty(u, 'value', { configurable: true, enumerable: true, get: () => (off ? own.clone().set(0, 0, 0) : own), set: (v) => own.copy(v) }) } /* 'onlysky', 'onlysun', 'onlygold', 'onlylamp': that light alone */ e.setHour(hour); e.mix = 0.999; /* 'before': rain marks wherever some sky is seen, as they once were */ if (air === 'before') { e.peekR ??= e.u.uMapR.value; e.u.uMapR.value = new e.peekR.constructor(1, 1) } else if (e.peekR) e.u.uMapR.value = e.peekR; for (const q of e.placed.values()) q.root.scale.setScalar(air === 'empty' ? 1e-4 : 1); if (e.stands) e.stands.scale.setScalar(air === 'empty' ? 1e-4 : 1); /* 'empty': no works, no stands */ e.visitor.update = () => {}; e.film.update = () => {}
      e.camera.position.set(...pos); e.camera.up.set(0, 1, 0); e.camera.lookAt(...look); e.camera.updateMatrixWorld(); e.frame(0.1)
      for (let k = 0; k < 3000; k++) { e.stream(); await new Promise((r) => setTimeout(r, 40)); if (k > 25 && !e.busy && !e.lacking(S.get().zone) && [...e.placed.values()].every((q) => q.far || q.lost > 0 || q.slot.zone !== S.get().zone)) break } // every work of the room stands
      for (let k = 0; k < 3; k++) { await new Promise((r) => setTimeout(r)); e.frame(1 / 60) } e.frame(0); /* the eye has settled: else two pictures of one place differ by what was looked at before */ return e.canvas.toDataURL('image/jpeg', 0.92)
    }, hour, at(v), air)
    fs.writeFileSync(path.join(out, `${v}-${hour}${air}.jpg`), jpeg(url)); console.log(w, ((Date.now() - t0) / 1000).toFixed(0), 's')
  }
} finally { await close() }
