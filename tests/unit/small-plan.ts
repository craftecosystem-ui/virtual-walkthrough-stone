/** Small museums on several levels for the tests, and somebody who walks them with the visitor's own body. */
import { Body, REST } from '../../src/stone/world/body'
import { lay, type Layout, type Place } from '../../src/stone/world/layout'
import { polar, type Pt, type Shape } from '../../src/stone/world/outline'
import { Stroll, Way } from '../../src/stone/world/way'
import { stoneOf } from './stone-of'

/* A small museum away from the water of the real one: a ring round a court, a hall behind a door turned 33 degrees, the ring again 4.6 m up, and a bridge over the court. */
export const C: Pt = [90, 90], T = 33, on = (r: number, az: number) => polar(C, r, az), ring: Shape = { k: 'ring', c: C, r0: 14, r1: 19 }
export const SMALL: Layout = {
  rooms: [
    { id: 'court', zone: 'court', shape: { k: 'star', c: C, r: 12, turns: 2 } }, { id: 'ring', zone: 'ring', shape: ring, h: 3.6 }, { id: 'hall', zone: 'hall', shape: { k: 'poly', p: [[-6, 22], [6, 22], [6, 34], [-6, 34]].map(([q, t]): Pt => { const a = on(t, T), b = polar([0, 0], q, T + 90); return [a[0] + b[0], a[1] + b[1]] }) }, h: 4 },
    { id: 'upper', zone: 'upper', level: 'upper', shape: ring, y: 4.6, h: 3 },
  ],
  doors: [
    { a: 'court', b: 'ring', p: on(11.2, 180), q: on(14.2, 180), w: 2.4, h: 3, pad: 0.35 }, { a: 'ring', b: 'hall', p: on(19, T), q: on(22, T), w: 2.4, h: 3, pad: 0.35 },
    { a: 'upper', b: 'upper', p: on(14, 90), q: on(14, 270), w: 2.6, y: [4.6, 4.6], pad: 0.35 },
  ],
  stairs: [{ id: 'up', a: 'ring', b: 'upper', c: on(21.6, 250), r: 1.8, y0: 0, y1: 4.6, foot: 70, head: 70 }],
}
export interface Walked { bad: string; path: Place[]; whole: boolean; end: Place; low: number; high: number; /** how near the middle of the small court it came */ mid: number }
/** The same with a third floor over the second, and a tighter stair that winds past the second on its way there: its turns lie as near over one another as a plan allows. */
export const STOREYS: Layout = {
  ...SMALL, rooms: [...SMALL.rooms, { id: 'loft', zone: 'loft', level: 'loft', shape: ring, y: 9.2, h: 3 }],
  stairs: [...SMALL.stairs!, { id: 'wind', a: 'ring', b: 'loft', c: on(21.6, 130), r: 1.8, y0: 0, y1: 9.2, foot: 310, head: 310 }],
}
/** From one place to another as a click has it: the way is found, and the body walks it, never off the plan's floor and never through it. */
export function walker(l: Layout) {
  const g = lay(l), c = stoneOf(g), way = new Way(c, g)
  return { g, c, way, walk(from: Place, to: Place, dt = 1 / 30): Walked {
    const b = new Body(c); b.place(from.x, from.y, from.z); const r = way.find({ x: b.p.x, y: b.p.y, z: b.p.z }, to), out: Walked = { bad: '', path: r?.path ?? [], whole: !!r?.whole, end: from, low: b.p.y, high: b.p.y, mid: Infinity }; if (!r) return { ...out, bad: 'no way' }
    const s = new Stroll(r.path, b.p), say = () => [b.p.x, b.p.y, b.p.z].map((v) => v.toFixed(1)).join(', ')
    for (let t = 0; t < 400; t += dt) {
      const ask = { ...REST }, is = s.step(b, dt, ask); out.mid = Math.min(out.mid, Math.hypot(b.p.x - C[0], b.p.z - C[1])); if (is !== 'go') { out.bad = is === 'there' ? '' : 'stuck at ' + say(); break }
      b.step(dt, ask); out.low = Math.min(out.low, b.p.y); out.high = Math.max(out.high, b.p.y)
      const f = g.groundY(b.p.x, b.p.z, b.p.y); if (b.fell || b.lost || Math.abs(f - b.p.y) > 0.45) { out.bad = `off the floor at ${say()}, where the plan has ${f.toFixed(1)}`; break }
      out.bad = 'too long'
    }
    return { ...out, end: { x: b.p.x, y: b.p.y, z: b.p.z } }
  } }
}
export const spot = ([x, z]: Pt, y = 0): Place => ({ x, y, z }), off = (w: Walked, to: Place) => Math.hypot(w.end.x - to.x, w.end.y - to.y, w.end.z - to.z)
