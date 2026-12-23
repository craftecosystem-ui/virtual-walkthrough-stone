/**
 * Carves the museum out of the plan: every surface as a tessellated patch, so that light can be baked for each point of it. Each room has a file of
 * its own in rooms/, and all of them share the mouldings, arches, pillars and stones of kit/. This file only says what is carved, and in which order.
 */
import * as P from '../../src/stone/world/plan.ts'
import { Chunk } from './kit/chunk.mjs'
import { terrain } from './kit/land.mjs'
import { carve as ante } from './rooms/ante.mjs'
import { carve as bazaar } from './rooms/bazaar.mjs'
import { carve as cells } from './rooms/cells.mjs'
import { carve as cleft } from './rooms/cleft.mjs'
import { carve as colossus } from './rooms/colossus.mjs'
import { carve as court } from './rooms/court.mjs'
import { carve as dawn } from './rooms/dawn.mjs'
import { carve as frieze } from './rooms/frieze.mjs'
import { carve as gate } from './rooms/gate.mjs'
import { carve as hall } from './rooms/hall.mjs'
import { carve as kerbs } from './rooms/kerbs.mjs'
import { carve as lotus } from './rooms/lotus.mjs'
import { carve as marble } from './rooms/marble.mjs'
import { carve as moon } from './rooms/moon.mjs'
import { carve as nave } from './rooms/nave.mjs'
import { carve as plinth } from './rooms/plinth.mjs'
import { carve as quarry } from './rooms/quarry.mjs'
import { ORDER, taken, ways } from './kit/ways.mjs'
import { basalt, limestone, marble as marbleStone } from './kit/stone.mjs'
import { carve as rim } from './rooms/rim.mjs'
import { carve as ring } from './rooms/ring.mjs'
import { carve as star } from './rooms/star.mjs'
import { carve as stations } from './rooms/stations.mjs'
import { carve as stepwell } from './rooms/stepwell.mjs'
import { carve as upper } from './rooms/upper.mjs'
import { carve as workshop } from './rooms/workshop.mjs'
import { boards } from './kit/boards.mjs'
import { lips } from './kit/lip.mjs'
export { ALBEDO, MAT } from './kit/stone.mjs'
export { Chunk } from './kit/chunk.mjs'
export { landY } from './kit/land.mjs'
export { ratha } from './kit/plans.mjs'

/** The rooms in the order they are carved; what a later one adds to an earlier one's stone comes after it. `terrain`: the mountain itself and what stands on it. */
const ROOMS = [
  ['cleft', cleft],
  ['court', court],
  ['ring', ring],
  ['upper', upper],
  ['hall', hall],
  ['nave', nave],
  ['marble', marble],
  ['workshop', workshop],
  ['bazaar', bazaar],
  ['frieze', frieze],
  ['ante', ante],
  ['colossus', colossus],
  ['star', star],
  [null, stations],
  ['terrain', rim],
  ['terrain', (Z) => lips(Z.terrain)],
  ['cleft', gate],
  ['stepwell', stepwell],
  ['cells', cells],
  ['dawn', dawn],
  ['moon', moon],
  ['lotus', lotus],
  ['quarry', quarry],
]

const WAY_OF = { moon: { mat: limestone, ground: marbleStone }, star: { mat: basalt }, ante: { mat: basalt } }

/** Every room's stone. `plain`: rooms whose carving no longer fits the plan, left out here (stones.mjs builds those from the plan itself). */
export function build(plain = new Set()) {
  const Z = Object.fromEntries(['terrain', 'land', ...P.ZONES.flatMap((z) => (z.id === 'rim' ? [] : z.id === 'hall' ? ['hall', 'pillars'] : [z.id]))].map((n) => [n, new Chunk(n)]))
  for (const [zone, carve] of ROOMS) if (!plain.has(zone)) carve(Z)
  // behind the court the ways from room to room are carved whole, by one of the two; no room keeps the plan's stone in them
  for (const zone of ORDER) if (!plain.has(zone)) ways(Z[zone], zone, WAY_OF[zone])
  for (const c of Object.values(Z)) if (c.leave) { const leave = c.leave; c.leave = (x, y, z, o) => !taken(x, y, z, plain) && leave(x, y, z, o) }
  boards(Z, plain)
  terrain(Z.land, P.mountainY, true)
  if (!plain.has('terrain')) kerbs(Z)
  plinth(Z)
  return Z
}
