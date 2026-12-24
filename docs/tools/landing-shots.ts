/**
 * Every picture of the home page: what is photographed, from where, in which light. docs/tools/capture-landing.mjs takes them, app/page.tsx
 * shows them, and tests/unit/stone-landing.test.ts holds the two together. The places are reckoned from the plan, so that a room that moves takes its picture along.
 */
import { MAP } from '../../src/stone/world/atlas.ts'
import * as P from '../../src/stone/world/plan.ts'

type Pt = readonly number[]
type Hour = 'day' | 'gold' | 'night'
/** x, z, the way one looks (compass), up or down, the floor, the lens, and how far the eye is above the floor. */
interface Shot { name: string; hour: Hour; at: readonly [number, number, number, number, number]; lens: number; eye?: number; air?: 'rain' | 'torch'; w: number; h: number }
const round = (c: Pt) => (r: number, az: number): [number, number] => [c[0] + r * Math.sin((az * Math.PI) / 180), c[1] - r * Math.cos((az * Math.PI) / 180)]
const on = round(P.C1), onH = round(P.CH), on2 = round(P.C2), wk = (a: number, b: number) => P.inWing('workshop', a, b), bz = (a: number, b: number) => P.inWing('bazaar', a, b)
/** From one place towards another. */
const see = ([x, z]: Pt, [X, Z]: Pt, pitch: number, floor = 0): Shot['at'] => [x, z, (Math.atan2(X - x, z - Z) * 180) / Math.PI, pitch, floor]
const room = (name: string, hour: Hour, at: Shot['at'], lens = 58, o: Partial<Shot> = {}): Shot => ({ name, hour, at, lens, w: 1600, h: 900, ...o }), card = (name: string, hour: Hour, at: Shot['at'], lens = 58, o: Partial<Shot> = {}) => room(name, hour, at, lens, { h: 1000, ...o })
const L = P.LOOKOUT, OUT: Shot['at'] = [L.x + 0.3, L.z + 0.62, 340, -23, P.RIM.y], F = P.FALL, up = P.RING.up

export const SHOTS: Shot[] = [
  // the first picture: evening from the look-out; and the same place at night
  ...(['gold', 'night'] as const).flatMap((h) => [room(`hero-${h}`, h, OUT, 56, { w: 1920, h: 1080 }), room(`hero-${h}-tall`, h, [OUT[0], OUT[1], 340, -20, OUT[4]], 74, { w: 900, h: 1400 })]),
  // the rooms
  room('cleft', 'day', [P.cleftX(66), 66, 12, 9, 1]), room('court', 'gold', [17, 24, 328, 21, 0], 62), room('ring', 'day', [...on(46.5, 197), 287, 1, 0]), room('upper', 'day', [...on(47.6, 238), 338, 0, up]),
  room('sanctum', 'day', [0, 1.9, 0, 6, 0]), room('rim', 'gold', [13.5, 44, 128, -7, P.RIM.y], 62),
  room('hall', 'day', [0, -58.6, 0, 7, 0], 62), room('nave', 'gold', [55, P.NAVE.zc, 90, 6, 0]), room('marble', 'day', [...on(61, 267.5), 4, 4, 0]), room('workshop', 'day', [...wk(54.5, 0), P.SIDE.workshop, 4, 0]), room('bazaar', 'day', [...bz(54.5, 0), P.SIDE.bazaar, 4, 0]),
  room('stepwell', 'day', [0, -115.4, 0, 6, 0], 66), room('cells', 'day', [...on2(37.4, 294), 316, 4, 0], 62), room('frieze', 'day', [...on2(51, 45), 132, 5, 0]), room('ante', 'day', [45.6, -115, 62, 8, 0], 70), room('star', 'day', [P.STAR.x + 9.8, P.STAR.zc - 4.4, 246, 16, 0], 70),
  room('colossus', 'gold', [59.4, -113, 90, 14, 0], 62), room('dawn', 'day', [...onH(33, 45), 138, 6, 0], 62), room('moon', 'gold', [...onH(34, 318), 208, 5, 0], 62), room('quarry', 'day', [94.6, 5.6, 222, 4, 0], 62), room('lotus', 'day', [...bz(78.5, 13.6), 318, 2, 0], 66),
  // places to look for
  card('f-lookout', 'gold', see([L.x + 1, P.RIM.z0 + 4.6], [L.x - 3, L.z], -9, P.RIM.y), 62), card('f-stairs', 'day', [-25, -139.5, 42, -22, 0], 66), card('f-dive', 'day', see([3.4, F.z - 0.4], [0, F.z + F.ledge + F.tongue], -17, F.ledgeY), 70),
  card('f-floor-dawn', 'day', [...onH(33.5, 62), 150, -26, 0], 66), card('f-floor-moon', 'gold', [...onH(33.8, 296), 205, -26, 0], 66), card('f-sledge', 'day', see([P.SLEDGE.c[0] + 4.4, P.SLEDGE.c[1] - 3.6], P.SLEDGE.c, -7), 50),
  card('f-window', 'gold', see(on(47.4, 77), [P.WINDOW.x + 30, P.WINDOW.z], -2, up), 62), card('f-beam', 'day', [P.STAR.x + 7.5, P.STAR.zc + 5.4, 300, 14, 0], 72),
  card('f-pattern', 'day', see(wk(82.4, 0.8), wk(90, 0), 5), 54), card('f-inlay', 'day', see([-60.2, -18.7], [-66.56, -20.2], 2), 46), card('f-headset', 'day', [0, -45.5, 180, 6, up], 72), card('f-india', 'day', see([MAP.x + 1.2, MAP.z - 9.4], [MAP.x, MAP.z], 9), 56),
  // light and weather
  card('f-rain', 'day', [9, 33, 344, 15, 0], 58, { air: 'rain' }), card('f-lamp', 'night', [5, -72, 120, 5, 0], 50, { air: 'torch' }), card('f-photo', 'gold', [-7, 24.5, 21, 14, 0], 58, { eye: 0.6 }),
]
/** With the museum's own panels over the picture: how the museum is opened, and what is done there. */
export const PANELS: [name: string, link: string, act?: string][] = [
  ['f-walk', '?at=9,33,-22,6&hour=gold&lang=en'], ['f-piece', '?hour=day&lang=en#object=marcus-aurelius', 'lit'], ['f-new', '?hour=day&lang=en#object=rama', 'lit'], ['f-hindi', '?hour=day&lang=hi#object=durga'], ['f-making', '?hour=day&lang=en#do=making-figure', 'e'], ['f-game', '?hour=day&lang=en#do=game-inlay', 'inlay'], ['f-passport', '?hour=day&lang=en#zone=court', 'k'], ['f-swim', '?hour=day&lang=en#zone=stepwell', 'swim'], ['f-film', '?hour=day&lang=en&tour', 'film'],
  ['f-guide', '?hour=day&lang=en&guided=3', 'stop'], ['f-closer', '?hour=day&lang=en#object=cosmic-buddha', 'closer'], ['f-views', '?hour=day&lang=en#zone=court', 'views'], ['f-aloft', '?hour=gold&lang=en#zone=court', 'aloft'], ['f-trail', '?hour=day&lang=en#object=lamassu', 'trail'],
]
