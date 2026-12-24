/**
 * The map wall in the first court, and the partners on its twin across the entrance, as in the two earlier museums. The outline is the official
 * Government of India depiction (see indiaGeometry.ts): never redraw, clip or replace it.
 * The land is cut in relief by scripts/world/rooms/court.mjs; what is printed round it is drawn by engine/panels.ts. Both read this layout.
 */
import { INDIA_BOUNDS as B } from './indiaGeometry'
import { C1, COURT } from './plan'
import { outline } from './outline'

/** The two walls of the court's star that face due north, either side of the way in: the straight pieces from the shut points to the next folds. West for the map, east for the partners. */
export const FACES = [225, 135].map((az) => { const q = outline({ k: 'star', c: C1, r: COURT.r, turns: COURT.turns }).rings()[0], k = Math.round((az / 360) * q.length), [a, b] = [q[k], q[(k + (az > 180 ? -1 : 1) + q.length) % q.length]]; return { x: (a[0] + b[0]) / 2, z: a[1], w: Math.abs(a[0] - b[0]), level: Math.abs(a[1] - b[1]) } })
/** Panels on those walls. x is the middle; the visitor faces +z, so the panel's right is -x. */
export const MAP = { x: FACES[0].x, w: 8.4, h: 5.34, bottom: 1.05, z: FACES[0].z - 0.3, relief: 0.06 }
export const PARTNERS = { x: FACES[1].x, w: 2.2, h: 3.67, bottom: 1.6, z: FACES[1].z - 0.3 }

const K = MAP.h - 0.74, SY = B.maxLatitude - B.minLatitude, k = K / SY, LON = Math.cos((((B.minLatitude + B.maxLatitude) / 2) * Math.PI) / 180)
export const LAND = { right: MAP.w / 2 - 0.5, left: MAP.w / 2 - 0.5 - (B.maxLongitude - B.minLongitude) * LON * k, top: MAP.h / 2 - 0.36, metresPerDegree: k }
/** Longitude and latitude to metres on the panel, from its middle: x to the visitor's right, y up. */
export const project = (lon: number, lat: number): [number, number] => [LAND.left + (lon - B.minLongitude) * LON * k, LAND.top - (B.maxLatitude - lat) * k]
/** The same point in the world. `out`: metres proud of the printed face. */
export const onWall = (x: number, y: number, out = 0): [number, number, number] => [MAP.x - x, MAP.bottom + MAP.h / 2 + y, MAP.z - out]

/** Places in India that a label in this museum names, each with the pieces that come from there. `side`: where the name is written. */
export interface Place { name: string; at: [number, number]; pieces: string[]; side?: 'l' | 'r' }
export const PLACES: Place[] = [
  { name: 'Mathura', at: [77.673, 27.492], pieces: ['empty-throne', 'mathura-jina'] },
  { name: 'Sarnath', at: [83.025, 25.376], pieces: ['sarnath-buddha'] },
  { name: 'Tetravan', at: [85.62, 25.1], pieces: ['pala-buddha'] },
  { name: 'Bharhut', at: [80.846, 24.446], pieces: ['bharhut-rail'], side: 'l' },
  { name: 'Udaipur', at: [73.69, 24.58], pieces: ['mother-goddess'] },
  { name: 'Cambay', at: [72.62, 22.31], pieces: ['cambay-gravestone'] },
  { name: 'Konark', at: [86.095, 19.887], pieces: ['rahu'], side: 'l' },
  { name: 'Nagarjunakonda', at: [79.245, 16.523], pieces: ['fiery-pillar'], side: 'l' },
  { name: 'Amaravati', at: [80.357, 16.576], pieces: ['amaravati-drum-frieze'] },
  { name: 'Hampi', at: [76.462, 15.335], pieces: ['hampi-elephant'] },
  { name: 'Pattadakal', at: [75.817, 15.949], pieces: ['ardhanarishvara'], side: 'l' },
  { name: 'Halebidu', at: [75.995, 13.213], pieces: ['hoysala-ganesha', 'halebidu-ganesha'] },
  { name: 'Mysore', at: [76.65, 12.3], pieces: ['mysore-nandi'] },
  { name: 'Palangarai', at: [77.27, 11.19], pieces: ['kali-palangarai'] }, // Coimbatore lies three centimetres away on this wall, so its memorial stone has no name here
  { name: 'Cheruthuruty', at: [76.279, 10.75], pieces: ['kerala-nandi'], side: 'l' },
]
