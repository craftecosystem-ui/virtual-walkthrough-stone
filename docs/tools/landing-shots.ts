/**
 * Every picture of the home page: what is photographed, from where, in which light. docs/tools/capture-landing.mjs takes them, app/page.tsx
 * shows them, and tests/unit/stone-landing.test.ts holds the two together. The places are reckoned from the plan, so that a room that moves takes its picture along.
 */
import { MAP } from '../../src/stone/world/atlas.ts'
import * as P from '../../src/stone/world/plan.ts'

type Pt = readonly number[]
type Hour = 'day' | 'gold' | 'night'
/** x, z, the way one looks (compass), up or down, the floor, the lens, and how far the eye is above the floor. */
interface Shot { name: string; hour: Hour; at: readonly [number, number, number, number, number]; lens: number; eye?: number; air?: 'rain' | 'storm' | 'torch'; /** how high the sun stands, where the hour's own height is not the one meant */ sun?: number; w: number; h: number }
const round = (c: Pt) => (r: number, az: number): [number, number] => [c[0] + r * Math.sin((az * Math.PI) / 180), c[1] - r * Math.cos((az * Math.PI) / 180)]
const on = round(P.C1), onH = round(P.CH), on2 = round(P.C2), wk = (a: number, b: number) => P.inWing('workshop', a, b), bz = (a: number, b: number) => P.inWing('bazaar', a, b)
/** From one place towards another. */
const see = ([x, z]: Pt, [X, Z]: Pt, pitch: number, floor = 0): Shot['at'] => [x, z, (Math.atan2(X - x, z - Z) * 180) / Math.PI, pitch, floor]
const before = (slot: string, d: number, off: number, pitch = 0): Shot['at'] => { const s = P.SLOT_BY_ID[slot]!, a = ((s.yaw + off) * Math.PI) / 180; return see([s.x + Math.sin(a) * d, s.z - Math.cos(a) * d], [s.x, s.z], pitch, up) }
/** The width of a picture: what is shown two columns wide is taken larger. */
const LARGE = ['cleft', 'court', 'hall', 'workshop', 'bazaar', 'stepwell', 'star', 'frieze', 'colossus', 'quarry', 'lotus', 'f-film', 'f-guide', 'f-new', 'f-piece', 'f-rain', 'f-storm', 'f-moon', 'f-walk', 'f-hindi']
export const wide = (name: string) => (LARGE.includes(name) ? 1920 : 1600)
const room = (name: string, hour: Hour, at: Shot['at'], lens = 58, o: Partial<Shot> = {}): Shot => ({ name, hour, at, lens, w: wide(name), h: (wide(name) * 9) / 16, ...o }), card = (name: string, hour: Hour, at: Shot['at'], lens = 58, o: Partial<Shot> = {}) => room(name, hour, at, lens, { h: (wide(name) * 10) / 16, ...o })
/** Above the edge of the Descent, before the great fall: where the film of scripts/look/hero-film.mjs begins. */
const OUT: Shot['at'] = [-17, -125.5, 22.7, -5.5, 0], L = P.LOOKOUT, F = P.FALL, up = P.RING.up

export const SHOTS: Shot[] = [
  // the first picture: evening over the Descent; and the same place at night. hero-film.mjs takes these four, with the film
  ...(['gold', 'night'] as const).flatMap((h) => [room(`hero-${h}`, h, OUT, 70, { eye: 12.5, w: 1920, h: 1080 }), room(`hero-${h}-tall`, h, [OUT[0], OUT[1], 16.6, -5, OUT[4]], 78, { eye: 12.5, w: 900, h: 1400 })]),
  // the rooms
  room('cleft', 'day', [P.cleftX(66), 66, 12, 9, 1]), room('court', 'gold', [17, 24, 328, 21, 0], 62), room('ring', 'day', [...on(46.5, 197), 287, 1, 0]), room('upper', 'day', [...on(45, 236), 60, -3, up], 62),
  room('sanctum', 'day', [0, 1.9, 0, 6, 0]), room('rim', 'gold', [13.5, 44, 128, 2, P.RIM.y], 66),
  room('hall', 'day', see(onH(7, 200), onH(20, 20), 24), 74), room('nave', 'gold', [55, P.NAVE.zc, 90, 6, 0]), room('marble', 'day', [...on(61, 250), 346, 5, 0], 62), room('workshop', 'day', [...wk(54.5, 0), P.SIDE.workshop, 4, 0]), room('bazaar', 'day', see(bz(62, 0), bz(86, 0), 9), 66),
  room('stepwell', 'day', [0, -124, 0, -4, P.groundY(0, -124, 0)], 66), room('cells', 'day', [...on2(37.4, 294), 316, 4, 0], 62), room('frieze', 'day', [...on2(51, 45), 132, 5, 0]), room('ante', 'day', [46.5, -113, 88, 12, 0], 66), room('star', 'day', see([P.STAR.x + 10, P.STAR.zc], [P.STAR.x, P.STAR.zc], 18), 78),
  room('colossus', 'gold', [59.4, -113, 90, 14, 0], 62), room('dawn', 'day', see(onH(33, 60), onH(40, 110), 1), 72), room('moon', 'gold', see(onH(33, 300), onH(40, 250), 1), 72), room('quarry', 'day', [94.6, 5.6, 222, 4, 0], 62), room('lotus', 'day', see([P.LOTUS.c[0] + 9, P.LOTUS.c[1] + 7], P.LOTUS.c, -5), 66),
  // places to look for
  card('f-lookout', 'gold', see([L.x + 0.8, L.z + 1.1], [-3, 4], -19, P.RIM.y), 78, { eye: 1.75 }), card('f-stairs', 'day', [-1.4, -143.2, 168, 14, -13], 74), card('f-dive', 'day', [0.6, F.z + F.ledge + 6.6, -8, 4, F.ledgeY], 78),
  card('f-floor-dawn', 'day', see(onH(38, 92), onH(32, 84), -16), 66), card('f-floor-moon', 'gold', see(onH(37, 296), onH(33.8, 292), -19), 66), card('f-sledge', 'day', see([P.SLEDGE.c[0] + 4.4, P.SLEDGE.c[1] - 3.6], P.SLEDGE.c, -7), 50),
  card('f-window', 'gold', see([P.WINDOW.x - 4.2, P.WINDOW.z], [P.WINDOW.x, P.WINDOW.z], 4, up), 68), card('f-beam', 'day', [P.STAR.x + 7.5, P.STAR.zc + 5.4, 300, 14, 0], 72),
  card('f-pattern', 'day', see(wk(85.2, 0.2), wk(90, 0.3), 6), 44), card('f-inlay', 'day', [-65.6, -21.6, -98, 8, 0], 44), card('f-new', 'day', before('upper-4', 4.4, 10, 2), 44), card('f-headset', 'day', [0, -45.5, 180, 6, up], 72), card('f-india', 'day', see([MAP.x + 1.2, MAP.z - 9.4], [MAP.x, MAP.z], 9), 56),
  // light and weather
  card('f-rain', 'day', see([14, 26], [0, -4], 14), 66, { air: 'rain' }),
  card('f-storm', 'night', [13.1, 35.94, 340, 7, P.RIM.y], 62, { air: 'storm' }), card('f-moon', 'night', [...on(31, 15), 191, 30, 0], 74), // a bolt over the mountain, from the Rim; and the moon beside the tower, where the night's shadows say it stands
  card('f-lamp', 'night', see([-0.8, -58.2], [1.4, -60.9], 4), 50, { air: 'torch' }), card('f-photo', 'gold', [-7, 24.5, 21, 14, 0], 58, { eye: 0.6 }),
]
/** With the museum's own panels over the picture: how the museum is opened, and what is done there. */
export const PANELS: [name: string, link: string, act?: string][] = [
  ['f-walk', '?at=9,33,-22,6&hour=gold&lang=en'], ['f-piece', '?hour=day&lang=en#object=marcus-aurelius', 'lit'], ['f-hindi', '?hour=day&lang=hi#object=durga'], ['f-making', '?hour=day&lang=en#do=making-figure', 'e'], ['f-game', '?hour=day&lang=en#do=game-inlay', 'inlay'], ['f-passport', '?hour=day&lang=en#zone=stepwell', 'k'], ['f-swim', '?hour=day&lang=en#zone=stepwell', 'swim'], ['f-film', '?hour=day&lang=en&tour', 'film'],
  ['f-guide', '?hour=day&lang=en&guided=3', 'stop'], ['f-closer', '?hour=day&lang=en#object=cosmic-buddha', 'closer'], ['f-views', '?hour=day&lang=en#zone=court', 'views'], ['f-aloft', '?hour=gold&lang=en#zone=court', 'aloft'], ['f-trail', '?hour=day&lang=en#object=lamassu', 'trail'],
]
