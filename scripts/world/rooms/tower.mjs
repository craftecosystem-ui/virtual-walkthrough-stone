/**
 * THE MONOLITH: a tower left standing when everything round it was taken away. Four storeys, each a ring of shrines under an eave with a row of little houses on it, and a ribbed
 * dome with its vase. What one can walk up to is cut deep and close: from the water, and again from the terrace on the first storey.
 */
import * as P from '../../../src/stone/world/plan.ts'
import { Face, bracket, finer, house, pilaster, shrineNiche } from '../kit/face.mjs'
import { flat, round, run, Way, worn } from '../kit/lines.mjs'
import { ratha } from '../kit/plans.mjs'
import { gold, paving, sandstone } from '../kit/stone.mjs'
import { floor } from '../kit/floors.mjs'
import { hash } from '../kit/vec.mjs'

const M = P.MONO, B = P.BRIDGE, [CX, CZ] = P.C1
/** The tower's outline at a scale, as a way with the air to its left hand, and its faces from the reader's left to the right. */
const plan = (half) => { const q = ratha(half).map(([x, z]) => [CX + x, CZ + z]); let s = 0; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; s += (a[0] - CX) * (b[1] - CZ) - (b[0] - CX) * (a[1] - CZ) } return s > 0 ? q : q.reverse() }
const square = (h) => [[CX - h, CZ - h], [CX + h, CZ - h], [CX + h, CZ + h], [CX - h, CZ + h]]
function storey(half) { const q = plan(half), way = new Way(q, true); if (way.legs[0].F[0] * (way.legs[0].a[0] - CX) + way.legs[0].F[1] * (way.legs[0].a[1] - CZ) < 0) throw new Error('the tower is inside out'); return { way, faces: way.legs.map((g, k) => Object.assign(new Face(g.b, g.a), { k, wide: g.l, s: g.s })) } }
/** Which way a face looks: 0 north, 1 east, 2 south, 3 west; and whether it is the middle one of its side. */
const looks = (f) => (Math.abs(f.F[0]) > 0.5 ? (f.F[0] > 0 ? 1 : 3) : f.F[1] > 0 ? 2 : 0)

export function tower(Z) {
  const c = Z.court
  /* ---- the storey on the water */
  { const { way, faces } = storey(M.half * 0.965), y1 = 5.1, door = (g) => { const f = faces.find((f) => f.s === g.s); return looks(f) === 2 && g.l > 5 }, gaps = way.legs.filter(door), g = gaps[0], mid = g.s + g.l / 2, free = [[mid + M.doorW + 0.55, way.long], [0, mid - M.doorW - 0.55]]
    const all = (line, o) => run(c, way, line, o), low = (line, o) => free.forEach(([from, to]) => run(c, way, line, { ...o, from, to }))
    low(finer(finer(worn([[0, -0.03], [0.42, -0.03], [0.42, 0.22], [0.36, 0.26], ...round(0.22, 0.44, 0.17, -85, 85, 6), [0.16, 0.64], [0.16, 0.7], [0.22, 0.72], [0.22, 1.12], [0.3, 1.15], [0.3, 1.24], [0.12, 1.32], [0.12, 1.38], [0.2, 1.4], [0.2, 1.62], [0, 1.7]], 0.018, 1), 0.74, 1.1, 0.06), 1.41, 1.61, 0.05), { step: 0.18, rough: 0.012, thin: 0.008, band: [{ name: 'blocks', y0: 0.73, y1: 1.11 }, { name: 'scroll-b', y0: 1.405, y1: 1.615 }] })
    all(finer(finer(finer(worn([[0, y1], [0.12, y1 + 0.03], [0.12, y1 + 0.33], [0.2, y1 + 0.36], [0.4, y1 + 0.32], [0.74, y1 + 0.2, 0.012], [0.76, y1 + 0.27, 0.012], [0.66, y1 + 0.55], [0.42, y1 + 0.76], [0.24, y1 + 0.82], [0.24, y1 + 0.88], [0.14, y1 + 0.9], [0.14, y1 + 1.14], [0.3, y1 + 1.18], [0.3, y1 + 1.4], [0, y1 + 1.42]], 0.018, 1), y1 + 0.05, y1 + 0.32, 0.05), y1 + 0.4, y1 + 0.78, 0.06), y1 + 0.91, y1 + 1.13, 0.05), { step: 0.18, rough: 0.01, thin: 0.01, band: [{ name: 'ganas', y0: y1 + 0.04, y1: y1 + 0.325 }, { name: 'cornice', y0: y1 + 0.37, y1: y1 + 0.81 }, { name: 'scroll-a', y0: y1 + 0.905, y1: y1 + 1.135 }] })
    for (const f of faces) {
      const side = looks(f), m = f.l / 2, near = true
      if (f.l > 5 && side === 2) { // the door: three frames one within the other, watched from either side
        const W = M.doorW, T = M.doorH; f.hole(m - W, -1, m + W, T)
        for (const [i, [o, d]] of [[0, 0.1], [0.24, 0.18], [0.5, 0.3]].entries()) { const q = W + o, line = finer(worn([[0, 0], [d, 0], [d, 0.2 + (i === 2 ? 0.06 : 0)], [d - 0.06, 0.24 + (i === 2 ? 0.06 : 0)], [0, 0.25 + (i === 2 ? 0.08 : 0)]].map(([a, b]) => [a, b]), 0.012, 2), 0.02, 0.2, 0.05)
          for (const s of [-1, 1]) { const at = (u, [e, t]) => f.at(m + s * (q + t), u, e), n = 34, name = ['scroll-c', 'scroll-a', 'scroll-b'][i]; c.patch((_, __, a, b) => at((T + o) * (a / n), line[b]), n, line.length - 1, sandstone, { flip: s > 0, thin: 0.003 }) }
          c.patch((_, __, a, b) => f.at(m - q - 0.2 + (2 * q + 0.4) * (a / 20), T + o + line[b][1], line[b][0]), 20, line.length - 1, sandstone, { thin: 0.003 }) }
        for (const s of [-1, 1]) shrineNiche(c, f, m + s * (W + 1.28), 1.02, 0.84, s < 0 ? 'dancer-a' : 'dancer-b', { deep: 0.3, gable: false, head: 'flat', seed: 71 + s })
        eave(c, f, m)
      } else if (f.l > 5) { shrineNiche(c, f, m, 1.98, 1.24, ['half', 'shiva', '', 'vishnu'][side], { deep: 0.55, seed: side + 80, gable: false }); for (const s of [-1, 1]) { shrineNiche(c, f, m + s * 2.12, 2.0, 0.82, ['mother', 'dancer-a', 'dancer-b', 'harihara', 'dancer-g', 'mother', 'shiva', 'dancer-b'][side * 2 + (s > 0 ? 1 : 0)], { deep: 0.4, seed: side * 3 + s, gable: false, head: 'flat' }) } }
      else if (f.l > 1.5) shrineNiche(c, f, m, 2.0, 0.78, ['yogini', 'ganesha-h', 'teacher', 'uma', 'earth', 'ganesha-j', 'rahu', 'steles'][(f.k * 5) % 8], { deep: 0.36, seed: f.k, gable: true, head: f.k % 2 ? 'flat' : 'cusp' })
      if (f.l > 1) for (const s of [-1, 1]) pilaster(c, f, m + s * (m - 0.24), 1.68, y1 + 0.04, 0.34, 0.14, { kind: f.k % 3, seed: f.k + s, near })
      f.wall(c, 0, B.y1 - 0.5, sandstone, { step: 1.2 }) // up into the terrace, behind the brackets
    }
    // brackets like lions' forelegs carry the terrace out over them
    const ground = plan(M.half * 0.965), inside = ([x, z]) => ground.reduce((is, p, k) => { const q = ground[(k + 1) % ground.length]; return p[1] > z !== q[1] > z && x < p[0] + ((z - p[1]) * (q[0] - p[0])) / (q[1] - p[1]) ? !is : is }, false), behind = (f, at) => { let d = 0.04; while (d < 2.3 && !inside(f.xz(at, -d))) d += 0.04; return d + 0.12 } // into the wall and no further: the stair turns behind it
    for (const f of [0, 1, 2, 3].map((k) => { const q = square(M.half * 0.965 + 0.2); return [q[(k + 1) % 4], q[k]] }).map(([a, b]) => Object.assign(new Face(a, b), { other: new Face(b, a) }))) for (let i = 0; i <= 11; i++) { const at = 0.35 + (i * (f.l - 0.7)) / 11, free = i < 2 || i > 9, o = [B.y1 - 0.62, 0.17, B.ledge - M.half * 0.965 - 0.36, 0.95]; bracket(c, f, at, ...o, { back: free ? 0 : behind(f, at) }); if (free) bracket(c, f.other, f.l - at, ...o, { back: 0 }) } // where the corners of the storey step far back there is no wall behind them: there they hang from the terrace, with a roll to either side
  }
  /* ---- the terrace: its edge, floor and parapet, open where the bridge comes in */
  { const e = B.ledge, y = B.y1, way = new Way([...square(e)].reverse().reverse(), true), north = way.legs.find((g) => g.F[1] < -0.5), mid = north.s + north.l / 2, half = B.w / 2 + 0.3, open = [[mid + half, way.long], [0, mid - half]]
    run(c, way, finer(worn([[-0.3, y - 0.62], [0, y - 0.6], [0, y - 0.3], [0.08, y - 0.27], [0.08, y - 0.04], [0, y], [-0.02, y]], 0.018, 2), y - 0.58, y - 0.31, 0.05), { step: 0.14, rough: 0.008, thin: 0.004, band: { name: 'creeper', y0: y - 0.59, y1: y - 0.305 } })
    floor(c, square(e - 0.02), [square(4.6), [[-1.6, CZ - 8.0], [1.6, CZ - 8.0], [1.6, CZ - 4.65], [-1.6, CZ - 4.65]]], y, paving, 1, true); { const w = new Way(square(e - 0.3), true); flat(c, w, y - 0.62, 0, -0.42, 'scroll-b', { up: -1 }); flat(c, w, y - 0.62, -0.42, -0.8, 'creeper', { up: -1 }); flat(c, w, y - 0.62, -0.8, -1.24, 'scroll-a', { up: -1 }) } floor(c, square(e - 1.54), [square(4.6), [[-1.6, CZ - 8.0], [1.6, CZ - 8.0], [1.6, CZ - 4.65], [-1.6, CZ - 4.65]]], y - 0.62, sandstone, -1) // in over the walls, which step back
    for (const [from, to] of open) { run(c, way, finer(worn([[-0.02, y], [-0.02, y + 0.1], [-0.05, y + 0.14], [-0.05, y + 0.8], [0.03, y + 0.84], [0.03, y + 0.98], [-0.01, y + 1.05], [-0.31, y + 1.05], [-0.35, y + 0.98], [-0.35, y + 0.84], [-0.27, y + 0.8], [-0.27, y + 0.14], [-0.31, y + 0.1], [-0.31, y]], 0.016, 2), y + 0.16, y + 0.78, 0.07), { step: 0.12, rough: 0.008, from, to, thin: 0.005, band: { name: 'scroll-b', y0: y + 0.22, y1: y + 0.72 } }) } }
  /* ---- three storeys, each smaller and quieter */
  const UP = [{ half: 8.45, y0: B.y1, wall: 12.0, y1: 13.75, next: 7.0, near: true, w: [1.2, 0.86] }, { half: 7.0, y0: 13.75, wall: 18.9, y1: 20.9, next: 4.95, near: false, w: [1.25, 0.85] }, { half: 4.95, y0: 20.9, wall: 25.0, y1: 26.6, next: 3.2, near: false, w: [1.0, 0.6] }]
  for (const [n, S] of UP.entries()) {
    const { way, faces } = storey(S.half), y = S.y0, t = S.wall, o = S.near ? { step: 0.2, rough: 0.01, thin: 0.01 } : { step: 0.45, rough: 0.014, thin: 0.02 }, head = faces.find((f) => looks(f) === 0 && f.l > S.half * 0.6), hs = head.s + head.l / 2
    if (n) { const under = UP[n - 1].wall + 1.36; floor(c, plan(UP[n - 1].half), [], under, sandstone); run(c, way, worn([[0.02, under - 0.02], [0.236, under - 0.02], [0.236, y + 0.02]], 0.004, 1), { ...o, step: 1.5 }) } // its foot goes down to the roof below it, or one would look in between them
    for (const [from, to] of n ? [[0, way.long]] : [[hs + 1.0, way.long], [0, hs - 1.0]]) run(c, way, finer(worn([[0, y], [0.24, y], [0.24, y + 0.16], ...round(0.12, y + 0.3, 0.12, -80, 80, 4), [0.08, y + 0.46], [0.08, y + 0.8], [0.16, y + 0.83], [0.16, y + 0.93], [0, y + 0.98]], 0.018, 1), y + 0.47, y + 0.79, 0.07), { ...o, from, to, band: { name: 'blocks', y0: y + 0.46, y1: y + 0.8 } })
    run(c, way, finer(finer(worn([[0, t], [0.12, t + 0.03], [0.12, t + 0.33], [0.24, t + 0.36], [0.46, t + 0.32], [0.86, t + 0.16, 0.014], [0.88, t + 0.24, 0.014], [0.76, t + 0.58], [0.48, t + 0.82], [0.26, t + 0.9], [0.26, t + 0.98], [0.16, t + 1.0], [0.16, t + 1.24], [0.28, t + 1.27], [0.28, t + 1.4], [S.next - S.half - 0.3, t + 1.42]], 0.018, 1), t + 0.05, t + 0.32, S.near ? 0.09 : 0.14), t + 0.4, t + 0.84, S.near ? 0.14 : 0.22), { ...o, band: [{ name: 'ganas', y0: t + 0.04, y1: t + 0.325 }, { name: 'cornice', y0: t + 0.37, y1: t + 0.87 }, { name: 'scroll-c', y0: t + 1.005, y1: t + 1.235 }] })
    for (const f of faces) {
      const side = looks(f), m = f.l / 2, big = f.l > S.half * 0.6, set = { near: S.near, deep: 0.45, seed: f.k + n * 40, ...(S.near ? {} : { fine: 0.06, error: 0.018 }) }
      if (big && side === 0 && n === 0) { // the head of the stair
        f.hole(m - 0.75, y - 1, m + 0.75, y + 2.35); for (const s of [-1, 1]) pilaster(c, f, m + s * 0.95, y, y + 2.5, 0.3, 0.2, { kind: 1, seed: 90 + s }); run(c, f.round(m - 1.2, m + 1.2, 0), finer(worn([[0, y + 2.35], [0.22, y + 2.37], [0.22, y + 2.66], [0.3, y + 2.7], [0.3, y + 2.82], [0, y + 2.86]], 0.014, 2), y + 2.39, y + 2.65, 0.05), { step: 0.12, rough: 0.006, ends: false, thin: 0.004, band: { name: 'scroll-a', y0: y + 2.38, y1: y + 2.655 } }); for (const s of [-1, 1]) shrineNiche(c, f, m + s * 2.05, y + 1.35, 0.8, s < 0 ? 'mother' : 'shiva', { ...set, gable: false })
      } else if (big) { shrineNiche(c, f, m, y + 1.32, S.w[0], ['', 'harihara', 'dancer-g', 'half', 'vishnu', 'mother', 'shiva', 'harihara', 'dancer-a', 'half', 'vishnu', 'dancer-b'][n * 4 + side], { ...set, gable: n > 0 && t - y > 5 }); if (f.l > 4) for (const s of [-1, 1]) shrineNiche(c, f, m + s * (0.9 + S.w[0] * 0.95), y + 1.32, S.w[1], ['dancer-b', 'dancer-a', 'mother', 'shiva', 'dancer-g'][(side * 2 + n + (s > 0 ? 1 : 0)) % 5], { ...set, gable: false, head: 'flat' }) }
      else if (f.l > 0.24 * S.half) shrineNiche(c, f, m, y + 1.35, S.w[1] * 0.85, ['yogini', 'uma', 'earth', 'ganesha-h', 'teacher', 'rahu', 'steles', 'ganesha-j'][(f.k * 3 + n * 5) % 8], { ...set, gable: n < 2, head: f.k % 2 ? 'flat' : 'cusp' })
      if (f.l > 0.9) for (const s of [-1, 1]) pilaster(c, f, m + s * (m - 0.2), y + 0.96, t + 0.04, 0.28, 0.12, { kind: (f.k + n) % 3, seed: f.k + s, near: S.near })
      f.wall(c, y - 0.05, t + 0.1, sandstone, { step: 1.4 })
      // the row of little houses on the eave: long ones in the middle of a side, square ones at the corners
      const L = 1.05 - n * 0.12, cnt = big ? (f.l > 5 ? 3 : 1) : f.l > 0.24 * S.half ? 1 : 0; for (let i = 0; i < cnt; i++) { const q = cnt === 1 ? m : m + (i - 1) * 2.0, p = f.xz(q, -0.42); house(c, p[0], p[1], t + 1.4, L * (0.95 + 0.1 * hash(f.k + i)), f.F, big && i === (cnt - 1) / 2 ? 1.7 : 1) }
    }
  }
  /* ---- the dome: eight ribs, a ring of petals at its foot, a vase that has kept some of its gold */
  { const y = 28.6, a8 = (a) => { const q = ((a % (Math.PI / 4)) + Math.PI / 4) % (Math.PI / 4) - Math.PI / 8; return 0.94 + 0.075 * Math.cos(q * 4) ** 2 }, petal = (a) => 1 + 0.045 * Math.abs(Math.cos(a * 12))
    c.lathe(CX, CZ, [[3.15, y - 2.2], [3.15, y - 1.7], [2.8, y - 1.6], [2.62, y - 0.4], [2.7, y + 0.6], [2.95, y + 0.99]], 48, sandstone, { rad: a8 }); c.lathe(CX, CZ, [[2.5, y + 0.97], [2.95, y + 1.0], [3.5, y + 1.06], [3.62, y + 1.2], [3.3, y + 1.42], [3.0, y + 1.48], [2.5, y + 1.5]] /* its leaves run on into the neck and the crown: these are ribbed, and between two ribs one would look past them into the hollow */, 96, sandstone, { rad: petal })
    c.lathe(CX, CZ, [[2.95, 1.46], [3.2, 1.7], [3.3, 2.1], [3.18, 2.6], [2.85, 3.05], [2.3, 3.45], [1.7, 3.72], [1.2, 3.86], [1.25, 3.95], [1.42, 4.05], [1.3, 4.2], [0.8, 4.3]].map(([r, t]) => [r, y + t]), 96, sandstone, { rad: a8 })
    for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4, F = [Math.sin(a), Math.cos(a)]; house(c, CX + F[0] * 2.95, CZ + F[1] * 2.95, y + 1.3, 0.8, F) }
    c.lathe(CX, CZ, [[0.62, 4.24], [0.95, 4.5], [0.86, 4.85], [0.34, 5.05], [0.46, 5.22], [0.3, 5.36], [0.02, 6.1]].map(([r, t]) => [r, y + t]), 24, gold); Z.towerTop = y + 6.1 }
}
/** The eave over the door, on two leaning brackets. */
function eave(c, f, m) { const y = M.doorH + 0.86, q0 = m - 2.35, q1 = m + 2.35; run(c, f.round(q0, q1, 0), finer(worn([[0, y - 0.24], [0.4, y - 0.16], [0.7, y - 0.3, 0.012], [0.72, y - 0.22, 0.012], [0.46, y + 0.06], [0.2, y + 0.16], [0, y + 0.2]], 0.014, 2), y - 0.2, y + 0.1, 0.06), { step: 0.12, rough: 0.008, ends: false, thin: 0.005 }); for (const s of [-1, 1]) bracket(c, f, m + s * 2.0, y - 0.18, 0.1, 0.55, 0.7) }
