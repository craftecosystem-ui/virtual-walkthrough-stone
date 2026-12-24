/**
 * Pictures of the plan in plain volumes (plain.ts): what the proportions are judged by before anything is carved. Rays on the processor, no
 * browser: sun, sky and the light the stone throws back, one colour for each kind of thing, people of 1.7 m for scale, every work as a block.
 *   npx tsx scripts/world/plain-look.mjs [view …] [--w 1600] [--spp 16] [--out dir] [--list]
 *   … --only a,b  with --stone: these rooms alone, which is quicker
 *   … --stone    the stone as it is carved (stones.mjs), with its sheets of relief: a first look long before the light is baked
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import * as THREE from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { KIND, plain } from './plain.ts'
import * as P from '../../src/stone/world/plan.ts'
import { dye, rind } from './kit/skin.mjs'
import { SHOTS } from '../../docs/tools/landing-shots.ts'

const on = (r, az) => [P.C1[0] + r * Math.sin((az * Math.PI) / 180), P.C1[1] - r * Math.cos((az * Math.PI) / 180)], onH = (r, az) => [P.CH[0] + r * Math.sin((az * Math.PI) / 180), P.CH[1] - r * Math.cos((az * Math.PI) / 180)], on2 = (r, az) => [P.C2[0] + r * Math.sin((az * Math.PI) / 180), P.C2[1] - r * Math.cos((az * Math.PI) / 180)], [WX, WZ] = P.inWing('workshop', 54.5), [BX, BZ] = P.inWing('bazaar', 54.5)
/** From one place towards another: x, z, compass yaw, and then pitch and floor. */
const see = ([x, z], [X, Z], pitch, floor = 0) => [x, z, (Math.atan2(X - x, z - Z) * 180) / Math.PI, pitch, floor], bz = (x, z) => P.inWing('bazaar', x, z), mg = (r, az) => [P.C1[0] + r * Math.sin((az * Math.PI) / 180), P.C1[1] - r * Math.cos((az * Math.PI) / 180)]
/** at: x, z, compass yaw, pitch and floor, as everywhere; seen from the eye of a visitor. light: the eye settled on what is brighter. people: x, z, floor. cut: the stone beyond a plane taken away, [axis, place]; flat: drawn to scale, `flat` metres wide. */
export const VIEWS = {
  approach: { at: [P.cleftX(66), 66, 12, 9, 1], lens: 70, people: [[P.cleftX(57), 57, 0]] },
  door: { at: [0, 48.5, 0, 15, 0], lens: 72, light: 0.62, people: [[-2.4, 33, 0], [3, 24, 0], [-9, 16, 0]] },
  'cleft-wall': { at: [P.cleftX(92) - 0.6, 92, 318, 4, 3], lens: 70, people: [[P.cleftX(87), 87, P.groundY(P.cleftX(87), 87, 3)]] },
  'cleft-floor': { at: [P.cleftX(76), 76, 350, -22, 2], lens: 74, people: [[P.cleftX(70), 70, P.groundY(P.cleftX(70), 70, 2)]] },
  portal: { at: [P.cleftX(63), 63, 356, 9, 0], lens: 70, people: [[P.cleftX(54) - 0.6, 54, 0]] },
  rim: { at: [13.5, 44, 128, -7, P.RIM.y + 1.65], lens: 74, people: [[24, 50, P.RIM.y], [30, 56, P.RIM.y]] },
  lookout: { at: [12.5, 35.92, 342, -20, P.RIM.y + P.EYE], lens: 60 },
  'bazaar-street': { at: see(bz(54, 0), bz(80, 0), 7), lens: 74 }, 'bazaar-bay': { at: see(bz(67, 1.5), bz(66.5, -9), 8), lens: 72 }, 'bazaar-end': { at: see(bz(60.5, 0.5), bz(52, -1.5), 5), lens: 74 }, 'bazaar-far': { at: see(bz(82, 0), bz(89, 0.5), 8), lens: 76 }, 'bazaar-ring': { at: see([-38.4, 23], bz(56, 0), 3), lens: 70 },
  'bazaar-marble': { at: see(bz(61.4, 4.2), bz(60.5, 10), 4), lens: 74 }, 'bazaar-lotus': { at: see([-67.3, 34], [-71.5, 30.7], 4), lens: 74 }, 'lotus-marble': { at: see([-69.6, 12], [-62, 10], -8), lens: 74 }, 'marble-bazaar': { at: see([-60.4, 14], [-55, 22.5], 3), lens: 74 },
  'marble-long': { at: see(mg(62, 296), mg(62, 268), 8), lens: 74 }, 'marble-bay': { at: see(mg(62.5, 283), mg(68.5, 281), 12), lens: 70 }, 'marble-near': { at: see(mg(66.6, 283), mg(68.5, 281.6), 0), lens: 50 }, 'marble-inlay': { at: see(mg(67.5, 283.75), mg(68.8, 283.0), 2), lens: 62 }, 'marble-spray': { at: see(mg(64.6, 284), mg(68.8, 282.4), 42), lens: 54 }, 'marble-screen': { at: see(mg(66.2, 279.8), mg(68.8, 278.6), 22), lens: 66 }, 'marble-ring': { at: see([-48.2, -3.2], [-55, -6], 6), lens: 74 }, 'marble-dome': { at: see([-49.7, -40], [-49.7, -54], 18), lens: 80 }, 'marble-floor': { at: see(mg(61, 281), mg(62, 276), -30), lens: 66 },
  'lookout-stone': { at: [12.9, 38.6, 335, -24, P.RIM.y + 1.5], lens: 50 },
  'lookout-court': { at: [1, 14, 160, 38, P.EYE], lens: 60 },
  collars: { at: [32.4, 46.4, 62, -15, P.RIM.y + P.EYE], lens: 60 },
  collar: { at: [45.6, 41.6, 48, -16, 41.2], lens: 66 },
  'rim-back': { at: [38, 66, 322, -4, P.RIM.y + 1.3], lens: 70, people: [[24, 50, P.RIM.y]] },
  court: { at: [-27, 21, 47, 13, 0], lens: 74, people: [[-14, 14, 0], [-13.2, 13.4, 0], [14, 14, 0], [0, 17, 0]] },
  'court-wall': { at: [-16, 8, 300, 20, 0], lens: 74, people: [[...on(33, 285), 0], [...on(32, 296), 0]] },
  'court-near': { at: [...on(31.5, 290), 283, 7, 0], lens: 66, people: [[...on(36, 288), 0]] },
  tower: { at: [17, 24, 328, 21, 0], lens: 62, people: [[1.2, 13, 0], [-1, 9, 0], [9.6, -4, 7.3]] },
  sanctum: { at: [0, -0.9, 0, 9, 0], lens: 84 },
  'sanctum-over': { at: [0.9, -2.6, 330, 62, 0], lens: 88 },
  'way-hall': { at: [-1.92, -51.9, 65, 4, 0], lens: 78 }, 'way-moon': { at: [-28.98, -42.4, 352, 4, 0], lens: 78 }, 'way-ante': { at: [48.37, -137.42, 200, 4, 0], lens: 78 }, 'way-dawn': { at: [25.5, -83.93, 122, 4, 0], lens: 78 }, 'way-nave': { at: [97.82, -14.3, 200, 4, 0], lens: 78 },
  'sanctum-side': { at: [1.9, -2.6, 262, 8, 0], lens: 82 },
  'sanctum-out': { at: [-1.7, -6.9, 158, 8, 0], lens: 84 },
  'sanctum-way': { at: [0.5, 4.4, 344, 6, 0], lens: 82 },
  terrace: { at: [-9.9, 5.6, 18, 8, 7.3], lens: 72, people: [[-9.8, -3, 7.3]] },
  ring: { at: [...on(46.5, 197), 287, 1, 0], lens: 68, people: [[...on(47, 212), 0], [...on(46, 222), 0]] },
  'ring-ends': { at: see(on(44.6, 13), on(48.8, 5.5), 6), lens: 74 }, 'ring-stair': { at: see(on(46.6, 30.5), on(41, 33.4), 12), lens: 74 }, 'ring-portal': { at: see(on(46, 61), on(41, 66), 5), lens: 74 }, 'ante-ends': { at: see([P.ANTE.c[0] - 1.6, P.ANTE.c[1] - 1.6], P.LAYOUT.doors.find((d) => d.a === 'ante' && d.b === 'dawn' || d.a === 'dawn' && d.b === 'ante')[P.LAYOUT.doors.some((d) => d.a === 'ante' && d.b === 'dawn') ? 'p' : 'q'], 8), lens: 74 },
  'upper-eye': { at: [...on(44.2, 66), 96, 8, P.RING.up], lens: 78, people: [] }, 'cleft-first': { at: [...P.ZONES[0].arrive, 6, 6], lens: 60, people: [] }, 'cleft-lip': { at: see([0.8, 127.8], [-1.9, 122.9], -3, 6.1), lens: 74, people: [] }, 'nave-eye': { at: [70, -18.4, 270, 14, 0], lens: 60, people: [] },
  'upper-walk': { at: [...on(47.6, 238), 338, 0, P.RING.up], lens: 74, people: [[...on(47.2, 251), P.RING.up], [...on(44.5, 258), P.RING.up]] },
  'upper-bay': { at: [...on(48, 246), 48, -1, P.RING.up], lens: 74, people: [[...on(38.6, 258.75), P.RING.up], [...on(46, 262), P.RING.up]] },
  'upper-lord': { at: [...on(44.3, 187.5), 214, 6, P.RING.up], lens: 78, people: [[...on(47, 183), P.RING.up]] },
  'upper-over': { at: [...on(46.4, 262), 352, 38, P.RING.up], lens: 78, people: [] },
  'rim-wall': { at: [13.6, 56.6, 212, -38, P.RIM.y + P.EYE], lens: 66 }, 'rim-wall-side': { at: [31.6, 48.6, 118, -34, P.RIM.y + P.EYE], lens: 66 },
  'court-foot': { at: see([28.7, -25.6], [29.6, -30.6], -13), lens: 58 }, 'court-foot-near': { at: see([28.5, -28.3], [29.7, -28.3], -42), lens: 80 }, 'court-foot-west': { at: see([-28.5, -28.3], [-29.7, -28.3], -42), lens: 80 }, 'court-creeper': { at: see([28.2, -26.4], [29.8, -27.5], 4), lens: 74 }, 'court-bay': { at: see([25.2, -27.4], [29.8, -27.4], 6), lens: 74 }, 'dome-bays': { at: see([P.DOME[0] + 1.5, P.DOME[1] + 1.5], [P.DOME[0] - 5, P.DOME[1] - 4], 4), lens: 74 }, 'dome-plant': { at: see([P.DOME[0] - 6.4, P.DOME[1] + 3.6], [P.DOME[0] - 8.8, P.DOME[1] + 5.2], 2), lens: 66 },
  'rim-floor': { at: [30.4, 42.6, 222, -14, P.RIM.y + P.EYE], lens: 72, people: [[27.6, 48.5, P.RIM.y]] },
  'upper-prow': { at: [...on(47, 238), 40, 12, P.RING.up], lens: 76, people: [[...on(38.6, 236.25), P.RING.up]] },
  'bay-over': { at: [...on(45, 236.25), 56, 42, P.RING.up], lens: 80, people: [] },
  'upper-court': { at: [12, 24, 326, 16, 0], lens: 68, people: [[...on(37, 303.75), P.RING.up], [...on(35.6, 303.75), P.RING.up], [2, 8, 0]] },
  'upper-out': { at: [...on(45.5, 202.5), 22.5, 4, P.RING.up], lens: 76, sun: 'gold', people: [[...on(41, 199), P.RING.up], [0, -36, P.RING.up], [-10, 17, 0]] },
  bridge: { at: [0, -45.5, 180, 6, P.RING.up], lens: 70, people: [[0.4, -27, 7.8], [-0.4, -36, P.RING.up]] },
  'bridge-side': { at: [-16.5, -20, 62, 14, 0], lens: 78, people: [[0.4, -27, 7.8], [0.2, -35, P.RING.up], [-8, -26, 0]] },
  'bridge-below': { at: [-19, -31, 118, 11, 0], lens: 72, people: [[0.4, -27, 7.8], [-8, -28, 0]] },
  'nave-door': { at: [43.2, P.NAVE.zc, 90, 6, 0], lens: 62, sun: 'gold', people: [[60, P.NAVE.zc - 1, 0], [74, P.NAVE.zc + 1, 0]] },
  nave: { at: [55, P.NAVE.zc, 90, 6, 0], lens: 64, sun: 'gold', people: [[66, P.NAVE.zc - 1.6, 0], [84, P.NAVE.zc + 1, 0]] },
  white: { at: [...on(61, 267.5), 4, 4, 0], lens: 68, people: [[...on(61, 272), 0], [...on(64, 281), 0]] },
  workshop: { at: [WX, WZ, P.SIDE.workshop, 4, 0], lens: 68, people: [[...P.inWing('workshop', 64, 1), 0], [...P.inWing('workshop', 78, -1), 0]] },
  bazaar: { at: [BX, BZ, P.SIDE.bazaar, 4, 0], lens: 68, people: [[...P.inWing('bazaar', 64, 1), 0], [...P.inWing('bazaar', 78, -1), 0]] },
  'workshop-side': { at: [...P.inWing('workshop', 57, -5), 152 - 62, 5, 0], lens: 74, people: [[...P.inWing('workshop', 66, 1), 0]] },
  'market-cross': { at: [...P.inWing('bazaar', 63, -1.5), P.SIDE.bazaar + 6, 14, 0], lens: 78, people: [[...P.inWing('bazaar', 74, 2), 0], [...P.inWing('bazaar', 70, -3), 0]] },
  hall: { at: [0, -58.6, 0, 7, 0], lens: 74, people: [[-2.2, -68, 0], [1.4, -76, 0], [6.4, -84, 0]] },
  'hall-aisle': { at: [...onH(18.8, 200), 118, 6, 0], lens: 74, people: [[...onH(18.6, 168), 0], [...onH(12.2, 158), 0]] },
  'hall-dome': { at: [1.5, -79, 340, 52, 0], lens: 84 },
  dawn: { at: [...onH(33, 45), 138, 8, 0], lens: 74, people: [[...onH(33.5, 62), 0], [...onH(35, 78), 0]] },
  'dawn-near': { at: [...onH(43.6, 86), 104, 8, 0], lens: 70, people: [[...onH(48.6, 97), 0]] },
  'dawn-back': { at: [...onH(47, 104), 296, 6, 0], lens: 78, people: [[...onH(33.5, 92), 0], [...onH(33, 76), 0]] },
  moon: { at: [...onH(34, 318), 208, 7, 0], lens: 74, sun: 'gold', people: [[...onH(33.8, 296), 0], [...onH(35.4, 280), 0]] },
  descent: { at: [0, -115.4, 0, 6, 0], lens: 78, people: [[-2, -121, 0], [6.5, -122.4, 0], [1, -134, -7]] },
  'descent-down': { at: [-25, -139.5, 42, -22, 0], lens: 80, people: [[-14, -135.6, 0], [2, -134, -7], [16, -140, -6]] },
  'descent-up': { at: [-1.4, -143.2, 168, 14, -13], lens: 84, people: [[-1.4, -136, -8.4], [-12.6, -138, -6]] },
  cloister: { at: [...on2(38.4, 252), 330, 2, 0], lens: 72, people: [[...on2(38, 268), 0], [...on2(39.4, 281), 0]] },
  'behind-fall': { at: [...on2(38.4, 338), 66, 5, 0], lens: 76, people: [[...on2(38, 358), 0]] },
  ledge: { at: [2.6, -186.6, 187, -30, 9.5], lens: 84, people: [[0, -181.4, 9.5]] },
  'ledge-in': { at: [0.7, -180.4, 352, 4, 9.5], lens: 78, people: [[4.6, -188.6, 9.5]] },
  'ledge-below': { at: [...on2(27, 12), 338, 18, 0], lens: 78 },
  'cell-doors': { at: [...on2(37.4, 294), 316, 4, 0], lens: 74, people: [[...on2(39, 304), 0]] },
  'well-near': { at: [...on2(31, 100), 262, -20, 0], lens: 74, people: [[-14, -135.6, 0]] },
  'well-rock': { at: [...on2(27.5, 157.5), 352, 16, 0], lens: 74 },
  'fall-lip': { at: [6, -140, 353, 41, 0], lens: 26 },
  cell: { at: [...on2(39.4, 300), 300, 0, 0], lens: 66, people: [[...on2(39, 304), 0]] },
  'cell-in': { at: [...on2(41.9, 300.6), 300, -6, 0], lens: 78 },
  reliefs: { at: [...on2(51, 45), 132, 5, 0], lens: 72, people: [[...on2(49.5, 56), 0], [...on2(53, 66), 0]] },
  'dark-walls': { at: [51.6, -110.6, 296, 6, 0], lens: 84, people: [[46.6, -114.6, 0]] },
  dark: { at: [45.6, -115, 62, 8, 0], lens: 84, people: [[50.4, -111.4, 0]] },
  colossus: { at: [59.4, -113, 90, 14, 0], lens: 74, sun: 'gold', people: [[70, -118, 0], [84, -109, 0]] },
  'colossus-side': { at: [64, -101.4, 122, 14, 0], lens: 74, sun: 'gold', people: [[82, -107, 0], [74, -103, 0]] },
  stars: { at: [...[P.STAR.x + 9.8, P.STAR.zc - 4.4], 246, 14, 0], lens: 80, people: [[P.STAR.x - 3, P.STAR.zc + 2.4, 0]] },
  'quarry-row': { at: [P.BEDS[7].c[0] - 3.4, P.BEDS[7].c[1] - 2.4, 122, 2, 0], lens: 74 },
  quarry: { at: [94.6, 5.6, 222, 4, 0], lens: 74, people: [[85, 14, 0], [78, 24, 0]] },
  'quarry-long': { at: [...P.inWing('workshop', 60.4, 15.4), 112, 6, 0], lens: 74, people: [[...P.inWing('workshop', 69, 16), 0]] },
  lotus: { at: [...P.inWing('bazaar', 78.5, 13.6), 318, 4, 0], lens: 78, people: [[-84, 21, 0], [-74.5, 11, 0]] },
  'north-above': { at: [64, -30, 338, -42, 104], lens: 62 },
  'north-open': { at: [52, -34, 338, -50, 112], lens: 66, cut: ['y', 8.4] },
  'plan-north': { flat: 172, mid: [16, -122], cut: ['y', 2.2], size: [2720, 2500] },
  'section-north': { flat: 172, mid: [16, -124], cut: ['x', 0], size: [3000, 1180] },
  'section-well': { flat: 190, mid: [24, 14], cut: ['z', -147], size: [3000, 1180] },
  shoulder: { at: [92, 98, 322, -14, 58], lens: 56 },
  above: { at: [58, 96, 330, -44, 98], lens: 58 },
  'above-open': { at: [66, 112, 332, -47, 128], lens: 62, cut: ['y', 6.2] },
  'plan-ground': { flat: 268, mid: [-3, -40], cut: ['y', 2.2], size: [2620, 3560] },
  'plan-upper': { flat: 150, mid: [0, -2], cut: ['y', P.RING.up + 2.2], size: [2200, 2200] },
  'section-long': { flat: 330, mid: [30, -52], cut: ['x', 0], size: [3300, 1000] },
  'section-cross': { flat: 250, mid: [30, 0], cut: ['z', P.C1[1]], size: [2500, 1000] },
}
// the pictures of the home page, to see before the light is made whether each shows what it should: home-f-sledge …
for (const { name, at: [x, z, yaw, pitch, y], lens, hour } of SHOTS) VIEWS[`home-${name}`] = { at: [x, z, yaw, pitch, y > 40 ? y + P.EYE : y], lens, sun: hour === 'gold' ? 'gold' : undefined }
const COLOUR = { [KIND.rock]: [0.72, 0.58, 0.43], [KIND.floor]: [0.76, 0.67, 0.54], [KIND.pillar]: [0.79, 0.62, 0.45], [KIND.skin]: [0.6, 0.48, 0.36], [KIND.tower]: [0.62, 0.45, 0.33], [KIND.bridge]: [0.84, 0.72, 0.54], [KIND.stand]: [0.42, 0.43, 0.45], [KIND.work]: [0.3, 0.46, 0.52], [KIND.bench]: [0.5, 0.33, 0.2] }
const WHITE = 20, MAN = 21, LEAF = 22, CUT = [0.13, 0.11, 0.1], SKYLIGHT = (y) => [0.42 + 0.22 * (1 - y), 0.58 + 0.16 * (1 - y), 0.86]
COLOUR[WHITE] = [0.86, 0.85, 0.82]; COLOUR[MAN] = [0.1, 0.09, 0.11]; COLOUR[LEAF] = [0.2, 0.27, 0.11]

/** The carved stone, laid out triangle by triangle: which way each corner faces, what it is cut from, and its place on a sheet of relief. */
async function stone(only) {
  const { stones, chunksOf, PLACES } = await import('./stones.mjs'), { ALBEDO } = await import('./geometry.mjs'), { RELIEFS, TILE } = await import('./pillar.mjs'), sharp = (await import('sharp')).default, Z = only ? (await import('./geometry.mjs')).build(new Set(PLACES.filter((z) => !only.includes(z)))) : await stones(), ks = [...chunksOf(Z).filter((k) => k !== 'land')], n = ks.reduce((s, k) => s + Z[k].i.length, 0)
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), mat = new Uint8Array(n / 3), tan = new Float32Array(n * 3), orn = new Float32Array(n * 4).fill(-1); let a = 0
  for (const k of ks) { const c = Z[k], M = c.map; console.log(k.padEnd(10), c.i.length / 3); c.i.forEach((v, j) => { const q = a + j; for (let e = 0; e < 3; e++) { pos[q * 3 + e] = c.p[v * 3 + e]; nor[q * 3 + e] = c.n[v * 3 + e]; if (M && v < M.of.length) tan[q * 3 + e] = M.tan[v * 3 + e] } if (M && v < M.of.length) for (let e = 0; e < 4; e++) orn[q * 4 + e] = M.orn[v * 4 + e]; else orn[q * 4 + 2] = -1; if (j % 3 === 0) mat[q / 3] = c.m[v] }); a += c.i.length }
  const S = 1024, sheets = new Uint8Array(TILE.length * S * S * 4); for (let k = 0; k < TILE.length; k++) { const f = path.join(RELIEFS, `relief-${k}.png`); if (fs.existsSync(f)) sheets.set(await sharp(f).ensureAlpha().raw().toBuffer(), k * S * S * 4) }
  return { pos, nor, mat, tan, orn, sheets, tint: ALBEDO }
}
async function body(carved, only) {
  const { bundledContent } = await import('../../src/stone/content/seed.ts'), { dimsOf, standUnder } = await import('../../src/stone/content/fit.ts'), { placesOf } = await import('../../src/stone/world/twins.ts')
  const all = bundledContent().pieces, stands = all.flatMap((p) => placesOf(p, all).map((s) => { const d = dimsOf(p), k = d ? p.height / d.h / 2 : 0, a = ((p.turn ?? 0) * Math.PI) / 180, c = Math.abs(Math.cos(a)) * k, n = Math.abs(Math.sin(a)) * k; return { x: s.x, z: s.z, yaw: s.yaw, y: s.y, zone: s.zone, ...standUnder(p, s), tall: p.height, wide: d ? d.w * c + d.d * n : s.r, deep: d ? d.w * n + d.d * c : s.r } })).concat(P.SLOTS.filter((s) => P.EMPTY_NORTH.includes(s.id)).map((s) => ({ ...s, along: s.r, across: s.r, tall: 0, wide: 0, deep: 0 }))), blocks = [], what = []
  const cut = carved ? await stone(only) : null, m = cut ? { pos: cut.pos, own: [], kind: new Uint8Array(cut.pos.length / 9) } : plain({ leaf: 0.1 }), people = Object.values(VIEWS).flatMap((v) => v.people ?? []), man = []
  for (const [x, z, y] of people) for (const [g, at] of [[new THREE.CylinderGeometry(0.2, 0.13, 1.42, 10), 0.71], [new THREE.SphereGeometry(0.115, 10, 8), 1.585]]) { const f = P.groundY(x, z, y + 0.4), q = (g.toNonIndexed()).translate(x, f + at, z).attributes.position.array; for (const v of q) man.push(v) }
  for (const s of stands) { const f = P.groundY(s.x, s.z, s.y), a = (s.yaw * Math.PI) / 180, put = (w, d, y0, y1, k) => { if (y1 > y0 + 0.02) for (const v of new THREE.BoxGeometry(2 * w, y1 - y0, 2 * d).toNonIndexed().rotateY(-a).translate(s.x, (y0 + y1) / 2, s.z).attributes.position.array) { if (blocks.length % 9 === 0) what.push(k); blocks.push(v) } }; put(s.along, s.across, f, s.y, KIND.stand); put(s.wide, s.deep, s.y, s.y + s.tall, KIND.work) }
  // the trees of the open courts, as three rounds of leaves each
  for (const t of P.TREES) for (const [dx, y, dz, k] of [[0, 3.9, 0, 0.8], [0.4, 3.1, 0.3, 0.62], [-0.45, 3.2, -0.25, 0.6]]) for (const v of new THREE.IcosahedronGeometry(t.r * k, 2).translate(t.x + dx * t.r, y, t.z + dz * t.r).attributes.position.array) { if (blocks.length % 9 === 0) what.push(LEAF); blocks.push(v) }
  const share = (A, a) => { const s = new A(new SharedArrayBuffer(a.length * A.BYTES_PER_ELEMENT)); s.set(a); return s }, n0 = m.idx ? m.idx.length / 3 : m.pos.length / 9, pos = new Float32Array(n0 * 9 + blocks.length + man.length)
  for (let i = 0; i < n0 * 3; i++) { const j = m.idx ? m.idx[i] : i; for (let c = 0; c < 3; c++) pos[i * 3 + c] = m.pos[j * 3 + c] }
  pos.set(blocks, n0 * 9); pos.set(man, n0 * 9 + blocks.length); const kind = new Uint8Array(pos.length / 9).fill(MAN); for (let t = 0; t < n0; t++) kind[t] = m.own[t] === 'marble' && m.kind[t] < KIND.skin ? WHITE : m.kind[t]
  kind.set(what, n0); const skin = cut && { nor: share(Float32Array, cut.nor), mat: share(Uint8Array, cut.mat), tan: share(Float32Array, cut.tan), orn: share(Float32Array, cut.orn), sheets: share(Uint8Array, cut.sheets), tint: cut.tint, n0 }
  return { pos: share(Float32Array, pos), kind: share(Uint8Array, kind), skin }
}

function trace({ pos, kind, skin, name, W, H, spp, from, step }) {
  const v = VIEWS[name], geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const bvh = new MeshBVH(geo, { maxLeafTris: 6 }), ix = geo.index?.array
  const ray = new THREE.Ray(), S = v.sun === 'gold' ? P.SUN_GOLD : P.SUN_DAY, SUN = v.sun === 'gold' ? [3.1, 2.1, 1.25] : v.flat ? [0.75, 0.68, 0.56] : [2.7, 2.45, 2.05], DIM = v.sun === 'gold' ? 0.72 : 1, up = new THREE.Vector3(), N = new THREE.Vector3(), T = new THREE.Vector3(), B = new THREE.Vector3(), q = new THREE.Vector3()
  let seed = 7919 * (from + 1); const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
  const first = (o, d, side = THREE.DoubleSide, far = 900) => { ray.origin.copy(o); ray.direction.copy(d); return bvh.raycastFirst(ray, side, 0, far) }, whose = (h) => kind[ix ? Math.floor(ix[h.faceIndex * 3] / 3) : h.faceIndex]
  const sunD = new THREE.Vector3(), lit = (p, n) => { sunD.set(S[0] + (rnd() - 0.5) * 0.012, S[1] + (rnd() - 0.5) * 0.012, S[2] + (rnd() - 0.5) * 0.012).normalize(); const c = n.dot(sunD); if (c <= 0) return 0; return first(q.copy(p).addScaledVector(n, 0.004), sunD) ? 0 : c }
  const eye = new THREE.Vector3(), f = new THREE.Vector3(), r = new THREE.Vector3(), tan = v.flat ? 0 : Math.tan((v.lens * Math.PI) / 360)
  if (v.at) { const [x, z, yaw, pitch, y] = v.at, a = (yaw * Math.PI) / 180, e = (pitch * Math.PI) / 180; eye.set(x, y > 40 ? y : P.groundY(x, z, y + 1) + P.EYE, z); f.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); r.set(Math.cos(a), 0, Math.sin(a)); up.crossVectors(r, f) }
  else { const k = v.cut[0]; if (k === 'y') { f.set(0, -1, 0); r.set(1, 0, 0); up.set(0, 0, -1) } else if (k === 'x') { f.set(1, 0, 0); r.set(0, 0, 1); up.set(0, 1, 0) } else { f.set(0, 0, -1); r.set(1, 0, 0); up.set(0, 1, 0) } }
  const o = new THREE.Vector3(), d = new THREE.Vector3(), p = new THREE.Vector3(), nn = new THREE.Vector3(), h2 = new THREE.Vector3(), out = []
  /** The way a carved stone faces at a point, its relief among it, and its colour, a little different from bed to bed. */
  const wave = (x, y, z) => Math.sin(x * 1.3 + 2.1 * Math.sin(y * 0.7)) * Math.sin(z * 1.1 + 1.7 * Math.sin(x * 0.6)) * Math.sin(y * 2.9 + Math.sin(x * 0.5 + z * 0.4)), rough = (x, y, z) => wave(x * 7, y * 7, z * 7) * 0.5 + wave(x * 23, y * 23, z * 23) * 0.5
  const V = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], bary = new THREE.Vector3()
  const dress = (hit, dir) => {
    const t = ix ? Math.floor(ix[hit.faceIndex * 3] / 3) : hit.faceIndex, n = hit.face.normal.clone(); if (n.dot(dir) > 0) n.negate(); if (!skin || t >= skin.n0) return { n, c: COLOUR[kind[t]] }
    V.forEach((v, k) => v.fromArray(pos, t * 9 + k * 3)); THREE.Triangle.getBarycoord(hit.point, ...V, bary); const b = [bary.x, bary.y, bary.z], mix = (A, w, e) => b[0] * A[(t * 3) * w + e] + b[1] * A[(t * 3 + 1) * w + e] + b[2] * A[(t * 3 + 2) * w + e], g = n.clone()
    n.set(mix(skin.nor, 3, 0), mix(skin.nor, 3, 1), mix(skin.nor, 3, 2)).normalize(); if (n.dot(g) < 0) n.negate(); let dark = 1; const k = skin.orn[t * 12 + 2]
    if (k >= 32 && k < 35) { const u = mix(skin.orn, 4, 0), v = mix(skin.orn, 4, 1), q = (k * 1024 * 1024 + Math.min(1023, Math.floor((1 - v) * 1024)) * 1024 + Math.floor((((u % 1) + 1) % 1) * 1024)) * 4; return { n, c: v > 0 && v < 1 && skin.sheets[q + 3] > 127 ? [0, 1, 2].map((e) => (skin.sheets[q + e] / 255) ** 2) : skin.tint[3] } } // coloured stones let into marble
    if (k >= 0 && k < 100) {
      const u = mix(skin.orn, 4, 0), v = mix(skin.orn, 4, 1), T = new THREE.Vector3(mix(skin.tan, 3, 0), mix(skin.tan, 3, 1), mix(skin.tan, 3, 2)).normalize(), side = skin.orn[t * 12 + 3], B2 = new THREE.Vector3().crossVectors(n, T)
      if (v > 0 && v < 1 && T.lengthSq() > 0.5) { const px = Math.floor((((u % 1) + 1) % 1) * 1024), py = Math.min(1023, Math.floor((1 - v) * 1024)), q = (k * 1024 * 1024 + py * 1024 + px) * 4, x = skin.sheets[q] / 127.5 - 1, y = skin.sheets[q + 1] / 127.5 - 1; dark = 0.35 + 0.65 * (skin.sheets[q + 3] / 255); n.multiplyScalar(Math.sqrt(Math.max(0.05, 1 - x * x - y * y))).addScaledVector(T, x).addScaledVector(B2, y * side).normalize() }
    }
    const p3 = hit.point, m = skin.tint[skin.mat[t]], s = (0.93 + 0.12 * wave(p3.x * 0.6, p3.y * 1.4, p3.z * 0.6) + 0.1 * rough(p3.x, p3.y, p3.z)) * dark; const r = rind(skin.mat[t], p3.x, p3.y, p3.z); return { n, c: (r > 0 || skin.mat[t] === 10 ? dye(m, r, n.y, p3.x, p3.y, p3.z, skin.mat[t] === 10) : m).map((x) => Math.min(0.9, x * s)) }
  }
  /** What comes back from a point: [r, g, b]. */
  const shade = (at, n, c, rays) => {
    const s = lit(at, n), L = [s * SUN[0], s * SUN[1], s * SUN[2]]; T.set(Math.abs(n.y) < 0.9 ? 0 : 1, Math.abs(n.y) < 0.9 ? 1 : 0, 0).cross(n).normalize(); B.crossVectors(n, T); const bx = B.clone(), tx = T.clone(), nx = n.clone(), a0 = at.clone()
    for (let i = 0; i < rays; i++) {
      const u = rnd(), w = rnd() * Math.PI * 2, m = Math.sqrt(u); h2.copy(nx).multiplyScalar(Math.sqrt(1 - u)).addScaledVector(tx, m * Math.cos(w)).addScaledVector(bx, m * Math.sin(w)); const dir = h2.clone(), hit = first(q.copy(a0).addScaledVector(nx, 0.004), dir)
      if (!hit) { const k = SKYLIGHT(Math.max(0, dir.y)); for (let j = 0; j < 3; j++) L[j] += (k[j] * 1.15 * DIM) / rays; continue }
      const t = hit.distance, hp = hit.point.clone(), hn = hit.face.normal.clone(); if (hn.dot(dir) > 0) hn.negate(); const b = lit(hp, hn), a = skin && !v.flat ? dress(hit, dir).c : COLOUR[whose(hit)], g = v.flat ? 0.15 + 0.75 * (t / (t + 2)) : 0.03 + 0.3 * (t / (t + 2.6)) // the lamps of the rooms and what the stone hands on, less of it in corners
      for (let j = 0; j < 3; j++) L[j] += (a[j] * (b * SUN[j] * 0.9) + g * [1, 0.93, 0.82][j]) / rays
    }
    return [c[0] * L[0], c[1] * L[1], c[2] * L[2]]
  }
  const seen = (org, dir) => {
    let start = org, inRock = false
    if (v.cut) { const k = v.cut[0], at = v.cut[1] + (v.flat && k === 'y' && v.cut[1] < 3 ? P.CLEFT.y0 * Math.min(1, Math.max(0, (org.z - P.CLEFT.z1 - 4) / (P.CLEFT.z0 - P.CLEFT.z1 - 10))) : 0), t = (at - org[k]) / dir[k]; if (t > 0) { start = org.clone().addScaledVector(dir, t); if (!v.flat && P.mountainY(start.x, start.z) < start.y) inRock = false } }
    const hit = first(start, dir)
    if (v.cut && start !== org) { const under = P.mountainY(start.x, start.z) > start.y; if (under && (!hit || hit.face.normal.dot(dir) > 0)) inRock = true; if (inRock) return CUT }
    if (!hit) { if (v.flat) return [0.93, 0.93, 0.91]; const k = SKYLIGHT(Math.max(0, dir.y)); return k.map((x) => x * 1.05 * DIM) }
    let t = hit.distance, wet = null; for (const w of P.POOLS) { const s = (w.y - start.y) / dir.y; if (s > 0 && s < t && w.inside(start.x + dir.x * s, start.z + dir.z * s)) { t = s; wet = w } }
    if (wet) { p.copy(start).addScaledVector(dir, t); nn.set(0, 1, 0); const base = shade(p.clone(), nn.clone(), [0.16, 0.3, 0.32], 2), m = dir.clone(); m.y = -m.y; const F = 0.06 + 0.7 * Math.pow(1 - Math.abs(dir.y), 4), g = first(p.clone().addScaledVector(nn, 0.01), m); let c = SKYLIGHT(Math.max(0, m.y)); if (g) { const gn = g.face.normal.clone(); if (gn.dot(m) > 0) gn.negate(); c = shade(g.point.clone(), gn, COLOUR[whose(g)], 1) } return base.map((x, j) => x * (1 - F) + c[j] * F) }
    const D = dress(hit, dir), c = shade(hit.point.clone(), D.n, D.c, 3)
    if (!v.flat) { const k = 1 - Math.exp(-Math.max(0, t - 60) / 900), s = SKYLIGHT(0.1); return c.map((x, j) => x * (1 - k) + s[j] * k) } return c
  }
  for (let y = from; y < H; y += step) {
    const row = new Float32Array(W * 3)
    for (let x = 0; x < W; x++) {
      const c = [0, 0, 0]
      for (let s = 0; s < spp; s++) {
        const g = Math.ceil(Math.sqrt(spp)), u = (x + ((s % g) + rnd()) / g) / W * 2 - 1, w = 1 - (y + (Math.floor(s / g) + rnd()) / g) / H * 2
        if (v.flat) { const hw = v.flat / 2, hh = (hw * H) / W, [mx, mz] = v.mid; if (v.cut[0] === 'y') o.set(mx, 400, mz); else if (v.cut[0] === 'x') o.set(-300, mx, mz); else o.set(mz, mx, 400); o.addScaledVector(r, u * hw).addScaledVector(up, w * hh); d.copy(f) }
        else { o.copy(eye); d.copy(f).addScaledVector(r, u * tan * (W / H)).addScaledVector(up, w * tan).normalize() }
        const k = seen(o.clone(), d.clone()); for (let j = 0; j < 3; j++) c[j] += Math.min(k[j], 4) / spp
      }
      for (let j = 0; j < 3; j++) row[x * 3 + j] = c[j]
    }
    out.push([y, row])
  }
  return out
}

const tone = (y) => { const a = (y * (2.51 * y + 0.03)) / (y * (2.43 * y + 0.59) + 0.14); return Math.round(255 * Math.pow(Math.min(1, Math.max(0, a)), 1 / 2.2)) }
/** Names, a north arrow and a measure, over a drawing to scale: [words, x, z]. */
const [C1X, C1Z] = P.C1, mid = (w) => P.inWing(w, 71), NORTH = [['THE DESCENT', 0, P.WELL.zc + 2], ['COURT OF THE MORNING', ...onH(39, 78)], ['COURT OF THE MOON', ...onH(39, 282)], ['GALLERY OF RELIEFS', ...on2(63, 70)], ['DARK ROOM', 49, -119.6], ['COLOSSUS', 78, P.COLOSSUS.zc + 9], ['STAR CHAMBER', P.STAR.x, P.STAR.zc + 14.5], ['NINE CELLS', ...on2(53, 300)], ['THE QUARRY', ...P.inWing('workshop', 80, 27)], ['THE LOTUS COURT', -83, 26]], NAMES = {
  'plan-ground': [['THE CLEFT', P.cleftX(92) + 13, 92], ['COURT OF THE MONOLITH', C1X, C1Z + 25], ['THE AMBULATORY', ...on(56, 203)], ['HALL OF PILLARS', 0, -79], ['THE NAVE', 80, P.NAVE.zc], ['THE WHITE GALLERY', ...on(76, 270)], ['ROTUNDA', P.MARBLE.domeX, P.MARBLE.domeZ - 13], ['THE WORKSHOP', ...mid('workshop')], ['THE BAZAAR', ...mid('bazaar')], ...NORTH],
  'plan-upper': [['THE UPPER WALK', ...on(53.5, 203)], ['BRIDGE', 7, -27], ['TERRACE', 0, 9], ['LEDGE', 14, -190], ['STAIRS TO THE RIM', ...on(62, 160)], ...[33.75, 146.25, 213.75, 326.25].map((a, i) => [`STAIR ${i + 1}`, ...on(34.5, a)])],
  'plan-north': [['HALL OF PILLARS', 0, -79], ...NORTH],
}
const over = (name, W, H) => { const v = VIEWS[name], k = W / v.flat, [mx, mz] = v.mid, y = v.cut[0] === 'y', t = (s, x, z, o = '') => `<text x="${x}" y="${z}" font-family="DejaVu Sans, Arial" font-size="${W / 120}" letter-spacing="${W / 900}" text-anchor="middle" fill="#1b1512" stroke="#f4ead8" stroke-width="${W / 420}" paint-order="stroke" ${o}>${s}</text>`
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${(NAMES[name] ?? []).map(([s, x, z]) => t(s, W / 2 + (x - mx) * k, H / 2 + (z - mz) * k)).join('')}<path d="M${W * 0.05} ${H - W * 0.03}h${20 * k}" stroke="#f4ead8" stroke-width="${W / 300}"/>${t('20 m', W * 0.05 + 10 * k, H - W * 0.038)}${y ? t('N ↑', W * 0.95, W * 0.04) : ''}</svg>`) }

if (!isMainThread) parentPort.postMessage(trace(workerData))
else {
  const args = process.argv.slice(2), take = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : args.splice(i, 2)[1] }
  if (args.includes('--list')) { console.log(Object.keys(VIEWS).join('\n')); process.exit() }
  const only = take('--only', '')?.split(',').filter(Boolean), carved = args.includes('--stone') && args.splice(args.indexOf('--stone'), 1).length > 0, width = +take('--w', 1600), spp = +take('--spp', 16), dir = take('--out', 'plain-look'), want = args.length ? args : Object.keys(VIEWS).filter((n) => !n.startsWith('home-')), sharp = (await import('sharp')).default; fs.mkdirSync(dir, { recursive: true })
  let t = Date.now(); const b = await body(carved, only.length ? only : null); console.log(`${b.kind.length} triangles in ${((Date.now() - t) / 1000).toFixed(0)} s`)
  for (const name of want) {
    const v = VIEWS[name]; if (!v) throw new Error(`no view ${name}`); t = Date.now()
    const W = v.size ? Math.round((v.size[0] * width) / 1600) : width, H = v.size ? Math.round((v.size[1] * width) / 1600) : Math.round((width * 9) / 16), n = Math.max(1, Math.min(4, os.availableParallelism() - (process.env.CI ? 0 : 2))), img = Buffer.alloc(W * H * 3), raw = new Float32Array(W * H * 3)
    const rows = (await Promise.all([...Array(n)].map((_, i) => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { ...b, name, W, H, spp, from: i, step: n }, execArgv: process.execArgv }); w.on('message', ok); w.on('error', no) })))).flat()
    for (const [y, r] of rows) raw.set(r, y * W * 3)
    const bright = []; for (let i = 0; i < raw.length; i += 3 * 7) bright.push(raw[i] * 0.3 + raw[i + 1] * 0.6 + raw[i + 2] * 0.1); bright.sort((a, b) => a - b)
    const gain = (v.light ?? 1) * Math.min(v.flat ? 1.9 : 1.6, 0.85 / bright[Math.floor(bright.length * (v.flat ? 0.97 : 0.95))]); for (let i = 0; i < raw.length; i++) img[i] = tone(raw[i] * gain) // as an eye would settle
    await sharp(img, { raw: { width: W, height: H, channels: 3 } }).composite(v.flat ? [{ input: over(name, W, H) }] : []).png().toFile(path.join(dir, `${name}.png`)); console.log(name, `${W} × ${H}`, `${((Date.now() - t) / 1000).toFixed(0)} s`)
  }
}
