/**
 * The masons' marks: twelve small signs hidden across the mountain, for whoever goes looking. Some want a swim, a climb or a walk
 * behind the water. Masons did cut signs of their own into blocks; these twelve are this museum's, and stand for nobody.
 * Clues are in the words files as `mark.<id>`. No three.js in here.
 */
import { polar } from './outline'
import { CH, cleftX, groundY, HALL, inWing, MARBLE, MONO, NAVE, RIM, SIDE, WELL } from './plan'

/** `lines` are strokes [x0, y0, x1, y1] in a square from -1 to 1, y up. At most six. */
export interface Mark { id: string; at: [number, number, number]; /** has to be swum to */ wet?: true; lines: number[][] }
/** At the height of the eyes over the floor near `y`. */
const on = (x: number, z: number, y: number): [number, number, number] => [x, groundY(x, z, y) + 1.35, z]
export const MARKS: Mark[] = [
  { id: 'cleft', at: on(cleftX(84), 84, 3), lines: [[-0.6, -0.7, 0, 0.7], [0, 0.7, 0.6, -0.7], [-0.36, -0.1, 0.36, -0.1]] },
  { id: 'tower', at: on(0, -29.5, 0), lines: [[0, -0.8, 0, 0.8], [-0.6, 0.3, 0.6, 0.3], [-0.6, 0.3, -0.6, -0.2], [0.6, 0.3, 0.6, -0.2]] },
  { id: 'moat', at: [-12.75, MONO.water - 1.9, MONO.z - 6], wet: true, lines: [[-0.7, 0.4, -0.2, -0.1], [-0.2, -0.1, 0.2, 0.4], [0.2, 0.4, 0.7, -0.1], [-0.7, -0.3, 0.7, -0.3]] },
  { id: 'cella', at: on(-2.6, MONO.z - 2.6, 0), lines: [[-0.6, -0.6, 0.6, -0.6], [-0.6, -0.6, 0, 0.7], [0.6, -0.6, 0, 0.7], [0, 0.7, 0, -0.6]] },
  { id: 'hall', at: on(...polar(CH, HALL.r - 0.7, 9.5), 0), lines: [[-0.5, -0.7, -0.5, 0.7], [0.5, -0.7, 0.5, 0.7], [-0.7, 0.7, 0.7, 0.7]] },
  { id: 'nave', at: on(NAVE.x1 - 1.2, NAVE.zc - NAVE.half + 1.2, 0), lines: [[-0.7, 0, 0, 0.7], [0, 0.7, 0.7, 0], [0.7, 0, 0, -0.7], [0, -0.7, -0.7, 0], [-0.35, 0, 0.35, 0]] },
  { id: 'marble', at: on(MARBLE.domeX - 7.6, MARBLE.domeZ + 3, 0), lines: [[0, -0.8, 0, 0.8], [-0.7, -0.4, 0.7, 0.4], [-0.7, 0.4, 0.7, -0.4]] },
  { id: 'workshop', at: on(...inWing('workshop', SIDE.x1 - 1, -2.7), 0), lines: [[-0.6, 0.6, 0.6, 0.6], [0.6, 0.6, -0.6, -0.6], [-0.6, -0.6, 0.6, -0.6]] },
  { id: 'bazaar', at: on(...inWing('bazaar', SIDE.x1 - 1.3, SIDE.half - 1.3), 0), lines: [[-0.7, 0.5, 0.7, 0.5], [0, 0.5, 0, -0.7], [-0.7, 0.5, -0.7, 0], [0.7, 0.5, 0.7, 0]] },
  { id: 'fall', at: on(-4.4, WELL.zc - WELL.r1 + 1.1, 0), lines: [[-0.5, 0.8, -0.5, -0.6], [0, 0.8, 0, -0.3], [0.5, 0.8, 0.5, -0.6], [-0.7, -0.8, 0.7, -0.8]] },
  { id: 'pool', at: [4.5, WELL.bed + 1.1, WELL.zc + 4.5], wet: true, lines: [[-0.7, -0.2, 0, 0.5], [0, 0.5, 0.7, -0.2], [0, 0.5, 0, -0.8]] },
  { id: 'rim', at: on(RIM.x0 + 1.6, RIM.z1 - 1.6, RIM.y), lines: [[-0.8, -0.4, -0.2, 0.5], [-0.2, 0.5, 0.2, -0.1], [0.2, -0.1, 0.45, 0.25], [0.45, 0.25, 0.8, -0.4]] },
]
