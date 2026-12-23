/** The Workshop's six demonstrations, each fetched when its room comes near. */
import type { LiveMaker } from '../engine/live'
export const MAKERS: Record<string, () => Promise<LiveMaker>> = {
  'making-quarry': () => import('./quarry').then((m) => m.make),
  'making-figure': () => import('./figure').then((m) => m.make),
  'making-jali': () => import('./jali').then((m) => m.make),
  'making-lathe': () => import('./lathe').then((m) => m.make),
  'making-inlay': () => import('./inlay').then((m) => m.make),
  'making-gold': () => import('./gold').then((m) => m.make),
}
