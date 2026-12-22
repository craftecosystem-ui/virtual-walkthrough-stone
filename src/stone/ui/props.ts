/** Things on the games' tables and the counter: one small file, fetched when the first of their rooms comes near. */
import { STATIONS } from '../world/plan'
import type { LiveMaker } from '../engine/live'
export const PROP_MAKERS: Record<string, () => Promise<LiveMaker>> = Object.fromEntries(STATIONS.filter((s) => s.kind !== 'making').map((s) => [s.id, () => import('../games/props').then((m) => m.PROPS[s.id])]))
