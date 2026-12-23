/** The present museum as outlines, from the plan it is carved from, for the drawings and the scorecard. */
import * as P from './plan-before.ts'
import fs from 'node:fs'
import { box, circle } from '../../.claude/skills/walkthrough-architecture/scripts/plan-lib.mjs'
const FILM_STOPS = JSON.parse(fs.readFileSync(new URL('./before.json', import.meta.url), 'utf8')).film
const { COURT: C, HALL: H, NAVE: N, MARBLE: M, WELL: W, SIDE: S, FRIEZE: F, COLOSSUS: K, STAR: T, CLEFT, RIM } = P
const cleft = () => { const l = [], r = []; for (let z = CLEFT.z0; z >= CLEFT.z1 + 0.1; z -= 2) { l.push([P.cleftX(z) - P.cleftHalf(z), z]); r.unshift([P.cleftX(z) + P.cleftHalf(z), z]) } return [...l, ...r] }
export const NOW = {
  name: 'Stone today', entrance: 'cleft', levels: 2, works: P.SLOTS.length, also: ['The Sanctum', 'The Rim'],
  voids: [
    { id: 'cleft', name: 'The Cleft', shape: 'winding', poly: cleft() }, { id: 'court', name: 'Court of the Monolith', shape: 'rectangle', poly: box(-C.x, -C.z, C.x, C.z) }, { id: 'hall', name: 'Hall of Pillars', shape: 'rectangle', h: H.h, poly: box(-H.x, H.z1, H.x, H.z0) },
    { id: 'nave', name: 'The Nave', shape: 'rectangle', h: 14.9, poly: box(N.x0, N.zc - N.half, N.x1, N.zc + N.half) }, { id: 'marble', name: 'The White Gallery', shape: 'rectangle and drum', h: M.h, joins: 'dome', poly: box(M.domeX + Math.sqrt(M.domeR ** 2 - M.half ** 2), M.zc - M.half, M.x0, M.zc + M.half) }, { id: 'dome', name: 'The White Gallery', shape: 'rectangle and drum', h: 16.6, poly: circle([M.domeX, M.zc], M.domeR, 64) },
    ...[['workshop', 'The Workshop', 1], ['bazaar', 'The Bazaar', -1]].map(([id, name, s]) => ({ id, name, shape: 'rectangle', h: S.h, poly: box(Math.min(s * S.x0, s * S.x1), S.zc - S.half, Math.max(s * S.x0, s * S.x1), S.zc + S.half) })),
    { id: 'stepwell', name: 'The Descent', shape: 'rectangle', poly: box(-W.half, W.zc - W.half, W.half, W.zc + W.half) }, { id: 'frieze', name: 'The Gallery of Reliefs', shape: 'rectangle', h: F.h, poly: box(F.x0, F.zc - F.half, F.x1, F.zc + F.half) },
    { id: 'colossus', name: 'Court of the Colossus', shape: 'rectangle and apse', poly: [[K.x0, K.zc - K.half], [K.x1, K.zc - K.half], ...[...Array(17)].map((_, k) => { const a = (k / 16) * Math.PI; return [K.x1 + Math.sin(a) * (K.back - K.x1), K.zc - Math.cos(a) * K.niche] }), [K.x1, K.zc + K.half], [K.x0, K.zc + K.half]] }, { id: 'star', name: 'The Star Chamber', shape: 'drum', h: 12.6, poly: circle([T.x, T.zc], T.r, 72) },
  ],
  doors: [
    { a: 'cleft', b: 'court', p: [0, 41], q: [0, 39], w: 4.2 }, { a: 'court', b: 'hall', p: [0, -39], q: [0, -47], w: 10 }, { a: 'court', b: 'nave', p: [33, N.zc], q: [41, N.zc], w: 4 }, { a: 'court', b: 'marble', p: [-33, M.zc], q: [-41, M.zc], w: 6 }, { a: 'court', b: 'workshop', p: [33, S.zc], q: [41, S.zc], w: 3.8 }, { a: 'court', b: 'bazaar', p: [-33, S.zc], q: [-41, S.zc], w: 3.8 },
    { a: 'hall', b: 'stepwell', p: [0, -99], q: [0, -107], w: 6 }, { a: 'stepwell', b: 'frieze', p: [31, F.zc], q: [39, F.zc], w: 3.8 }, { a: 'frieze', b: 'colossus', p: [85, F.zc], q: [91, F.zc], w: 6 }, { a: 'stepwell', b: 'star', p: [-31, T.zc], q: [-43, T.zc], w: 3.8 }, { a: 'marble', b: 'dome', p: [M.domeX + 9.4, M.zc], q: [M.domeX + 5, M.zc], w: 13 },
  ],
  links: [['court', 'sanctum'], ['court', 'rim']], solids: [box(-9, P.MONO.z - 9, 9, P.MONO.z + 9)],
  route: FILM_STOPS.filter((s) => s.p[1] < 9 && s.p[2] < 134).map((s) => [s.p[0], s.p[2]]),
}
export const NOW_RIM = box(RIM.x0, RIM.z0, RIM.x1, RIM.z1)
