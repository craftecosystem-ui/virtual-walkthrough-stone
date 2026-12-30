/**
 * The side views of the museum as it stands: the long section A-A, the cross sections B-B and C-C, and four more (D to G) for the rooms those three do not meet.
 *   npx tsx scripts/architecture/live-sections.ts [long cross north south]
 * writes docs/architecture/section-{long,cross,north,south}-live.svg and .png. No height or length is written here by hand: the cuts lie where src/stone/world puts the rooms, the rock and what
 * is seen beyond it are asked of the plan and of the finished stone (section-stone.ts), and every figure in the drawing is worked out from the plan's numbers, or measured on the stone where it says so.
 * The drawings of the design of 23 December 2026 are sections.mjs's, and stay as they were. Run it again when the building changes.
 */
import path from 'node:path'
import * as K from '../../.claude/skills/walkthrough-architecture/scripts/draw-lib.mjs'
import { outline } from '../../src/stone/world/outline'
import * as P from '../../src/stone/world/plan'
import type { ZoneId } from '../../src/stone/world/plan'
import { CUTS, reach } from './section-lines'
import { look, tipOf, type Seen } from './section-stone'
import { FRAME, person, T, thin, up } from './sections.mjs'

const OUT = path.join(import.meta.dirname, '../../docs/architecture'), { INK, DEEP, RED } = K, want = process.argv.slice(2)
type V = ReturnType<typeof up>; type At = [number, number]
const wrong: string[] = []
const name = (id: ZoneId) => P.ZONES.find((z) => z.id === id)!.name.toUpperCase()
const num = (y: number) => `${y > 0.005 ? '+' : y < -0.005 ? '−' : '±'}${Math.abs(+y.toFixed(1))}`, len = (m: number) => `${+m.toFixed(1)}`
const TIP = tipOf(...P.C1, 1)

/** Words of one panel: each must lie wholly on rock or wholly off it, clear of every other. */
function words(v: V, seen: Seen, title: string) {
  const boxes: { s: string; b: [number, number, number, number] }[] = [], wide = (s: string, size: number, track: number) => [...s].reduce((w, c) => w + (/[A-Z]/.test(c) ? 0.72 : /[ .,·]/.test(c) ? 0.28 : 0.5) * size + track, 0)
  return (at: At, s: string, size: number, o: { anchor?: 'start' | 'middle' | 'end'; track?: number; italic?: boolean; on?: 'rock' | 'sky' | 'any'; fill?: string } = {}) => {
    const { anchor = 'middle', track = 0, italic, on = 'rock', fill } = o, w = wide(s, size, track) / v.k, h = (size * 0.72) / v.k, x0 = anchor === 'start' ? at[0] : anchor === 'end' ? at[0] - w : at[0] - w / 2, b: [number, number, number, number] = [x0 - 0.3, at[1] - 0.35, x0 + w + 0.3, at[1] + h + 0.35]
    for (const q of boxes) if (b[0] < q.b[2] && q.b[0] < b[2] && b[1] < q.b[3] && q.b[1] < b[3]) wrong.push(`${title}: “${s}” meets “${q.s}”`)
    if (on !== 'any') { let bad = 0; for (let x = b[0]; x <= b[2]; x += 0.4) for (let y = b[1]; y <= b[3]; y += 0.4) if (seen.solid(x, y) !== (on === 'rock')) bad++; if (bad) wrong.push(`${title}: “${s}” is not wholly on ${on} (${bad})`) }
    boxes.push({ s, b }); const pale = on === 'rock'
    return v.text(at, s, size, { textAnchor: anchor, fill: fill ?? (pale ? '#fbf3e2' : INK), ...(track ? { letterSpacing: track } : {}), ...(italic ? { fontStyle: 'italic' } : {}), ...(on === 'any' ? { halo: '#f6efe2' } : {}) })
  }
}

let uid = 0
/** The cut and what lies beyond it, in the hand of the old drawings. */
function ground(v: V, seen: Seen, between = '') {
  const id = ++uid, [h0, y0, h1, y1] = seen.box, d = seen.rock.map((q) => v.d(q)).join(''), e = seen.edges.map((q) => v.d(q, true)).join('')
  const strata = (K.contours((x: number, y: number) => y + 1.1 * Math.sin(x * 0.05) + 0.7 * Math.sin(x * 0.13 + y * 0.2) + 0.35 * Math.sin(x * 0.31 + y * 0.5), [h0, y0, h1, y1], 1.5, [...Array(40)].map((_, i) => y0 + 2 + i * 2.3)) as { line: At[] }[]).map((l) => l.line)
  return `<defs><clipPath id="rock${id}"><path d="${d}" clip-rule="evenodd"/></clipPath></defs><image href="${seen.image}" x="${K.f(v.X(h0))}" y="${K.f(v.U(y1))}" width="${K.f((h1 - h0) * v.k)}" height="${K.f((y1 - y0) * v.k)}" preserveAspectRatio="none"/>${between}<g clip-path="url(#rock${id})"><path d="${d}" fill="#a48d72" fill-rule="evenodd"/>${v.lines(strata, { stroke: '#7d6850', strokeWidth: 1.1, opacity: 0.7 })}${[[1.5, '#7c6751', 0.5], [0.8, '#54463a', 0.75], [0.3, '#2c241e', 1]].map(([w, c, o]) => `<path d="${e}" fill="none" stroke="${c}" stroke-width="${K.f((w as number) * 2 * v.k)}" stroke-linejoin="round" opacity="${o}"/>`).join('')}</g>`
}
/** Water where the cut meets a pool, from its bed to its top. */
function water(v: V, seen: Seen, at: (h: number) => readonly [number, number]) {
  let s = ''; const [h0, , h1] = seen.box, step = 0.05
  for (const p of P.POOLS) { const o = outline(p.shape) /* also under what crosses it */; let from: number | null = null; for (let h = h0; h <= h1; h += step) { const [x, z] = at(h), open = o.holds(x, z) && (!seen.solid(h, p.y - 0.15) || !seen.solid(h, (p.y + p.bed) / 2)); if (open && from === null) from = h; if ((!open || h + step > h1) && from !== null) { let top = p.y; while (top > p.bed && seen.solid((from + h) / 2, top - 0.1)) top -= 0.1 // the underside of the causeway
      const bed = (q: number) => { let y = top; while (y > p.bed && !seen.solid(q, y - 0.1)) y -= 0.1; return Math.max(p.bed, y) }, n = Math.max(1, Math.round((h - from) / 0.4)), foot = [...Array(n + 1)].map((_, i): At => { const q = from! + ((h - from!) * i) / n; return [q, bed(Math.min(h - 0.1, Math.max(from! + 0.1, q)))] })
    s += v.path([[from, top], ...foot, [h, top]], { fill: DEEP, opacity: 0.82 }) + v.line([[from, top], [h, top]], { stroke: '#e6f2f2', strokeWidth: 2.4 }); from = null } } }
  return s
}
/** The great fall seen from the front: over the lip to the ledge, to the basin on the terrace, and as a narrow stream down the corner of the well. */
const fallFront = (v: V, low: number) => { const F = P.FALL, q = F.half * 1.3, lines = [...Array(27)].map((_, i) => { const u = (i / 26) * 2 - 1; return [[F.x + u * F.half, F.top], [F.x + u * q, F.ledgeY], [F.x + u * F.half * 1.1, 0]] as At[] })
  return v.path([[F.x - F.half, F.top], [F.x + F.half, F.top], [F.x + q, F.ledgeY], [F.x + F.half * 1.1, 0], [F.x - F.half * 1.1, 0], [F.x - q, F.ledgeY]], { fill: '#fbfdfc', opacity: 0.66 }) + v.lines(lines, { stroke: DEEP, strokeWidth: 1.1, opacity: 0.55 }) + (low < 0 ? v.path([[-1.3, 0], [1.3, 0], [1, low], [-1, low]], { fill: '#fbfdfc', opacity: 0.8, stroke: DEEP, strokeWidth: 0.8 }) : '') }
/** A height at the drawing's right side. */
const level = (v: V, x: number, y: number, s: string, z: number) => v.line([[x, y], [x + 3, y]], thin(2)) + v.path([[x, y], [x + 0.9, y + 1.1], [x - 0.9, y + 1.1]], { fill: INK }) + v.text([x + 3.8, y], num(y), z, { textAnchor: 'start', dy: z * 0.33 }) + v.text([x + 3.8, y], s, z * 0.74, { textAnchor: 'start', dy: z * 1.05, fontStyle: 'italic', fill: '#5e4f42' })
const span = (v: V, put: ReturnType<typeof words>, a: number, b: number, y: number, z: number) => v.line([[a, y], [b, y]], thin(2, '#fbf3e2')) + v.lines([a, b].map((x) => [[x, y - 0.8], [x, y + 0.8]]), thin(2.4, '#fbf3e2')) + put([(a + b) / 2, y + 0.7], `${len(b - a)} m`, z)
const save = (file: string, W: number, H: number, body: string, px = 3600) => K.save(path.join(OUT, file), W, H, body, px)
/** The sky, over as much as is drawn. */
const sky = (v: V, seen: Seen) => { const [a, b, c, d] = seen.box; return v.path([[a, b], [c, b], [c, d], [a, d]], { fill: '#dfe3dc' }) }

const F = P.FALL, W0 = P.WELL, R = P.RING, on = (id: 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G') => { const c = CUTS[id]; return { c, at: (h: number) => (c.legs.find((l) => h < l.h1) ?? c.legs.at(-1)!).at(h) } }

/* ------------------------------------------------------------------ the long section */
async function long() {
  const k = 11, W = 4470, H = 1400, v = up(k, -149, 69), { c, at } = on('A'), seen = await look(c.legs, [-28, 62], { k: 16 }), put = words(v, seen, 'A'), Z = 40, S = 32
  const lip = -F.z, edge = -(F.z + F.ledge), sheet = v.path([[lip + 1.4, F.top], [lip, F.top + 0.1], [lip - 1.5, F.top - 5], [edge + 0.7, F.ledgeY], [edge - 0.4, F.ledgeY - 1], [edge - 0.9, 0], [edge + 0.1, 0], [edge + 0.4, F.ledgeY], [lip - 0.3, F.ledgeY + 0.3], [lip - 0.4, F.top - 5]], { fill: '#fbfdfc', stroke: DEEP, strokeWidth: 1.4, opacity: 0.93 })
  const thread = v.line([[-P.COURT_FALLS[0]!.z, P.COURT.wall - 0.6], [-P.COURT_FALLS[0]!.z - 0.5, 20], [-P.COURT_FALLS[0]!.z - 0.8, 0.6]], { stroke: '#fff', strokeWidth: 9, opacity: 0.8 })
  const people = ([[-118, null], [-84, null], [-46.5, 0], [-26, 0], [30, 0], [50.5, 0], [66, 0], [101, 0], [116.5, 0], [-46.5, R.up], [50.5, R.up], [P.HALL.z0 * -1 + 14, 0], [185.8, 0], [191.5, 0], [190.8, F.ledgeY]] as [number, number | null][]).map(([h, y]) => person(v, h, y ?? P.groundY(...(at(h) as [number, number]), 7))).join('')
  const cy = P.C1[1], names = [
    put([-91, -7], name('cleft'), Z, { track: 3 }), put([-46.5, -4.6], name('ring'), S, { track: 2 }), put([-cy, -9.6], name('court'), Z, { track: 3 }), ...name('sanctum').split(' ').map((s, i) => put([-cy, 12.4 - i * 2.3], s, 22, { track: 1 })), put([-P.CH[1], -4.6], name('hall'), Z, { track: 3 }), put([-P.C2[1] - 41, -11], name('stepwell'), Z, { track: 3, anchor: 'end' }),
    put([54.4, 19.4], 'THE UPPER', 23, { track: 1 }), put([54.4, 16.8], 'WALK', 23, { track: 1 }), put([lip - 7, 30], 'THE FALL', S, { on: 'any', track: 2, anchor: 'end' }), put([lip + 15.5, 11], 'LEDGE', S, { track: 2 }), put([lip + 15.5, 7.4], num(F.ledgeY), S)]
  const marks = [v.line([[-cy, TIP + 0.6], [-cy, 45]], thin(1.8)), put([-cy, 46], `the tower, ${len(TIP)} m to its gilded tip, one piece of rock`, S, { on: 'sky', italic: true }),
    put([-136, P.CLEFT.y0 - 5.4], `${num(P.CLEFT.y0)}, the way in`, S, { anchor: 'start' })]
  const dims = [[-P.CLEFT.z0, -P.CLEFT.end], [-cy - P.COURT.r, -cy + P.COURT.r], [-P.HALL.z0, -P.HALL.z1], [-P.C2[1] - W0.r1, -P.C2[1] + W0.r1]].map(([a, b]) => span(v, put, a!, b!, -24.6, S)).join('')
  const right = [[F.top, 'the lip of the fall'], [P.COURT.wall, 'the court’s walls'], [P.HALL.dome.top, 'the hall’s dome'], [P.HALL.h, 'its ceiling'], [R.up, 'the Upper Walk'], [0, 'the floor'], [W0.water, 'the water'], [W0.bed, 'its bed']].filter(([y]) => y !== P.HALL.h).map(([y, s]) => level(v, 219, y as number, s as string, 36)).join('')
  await save('section-long-live', W, H, sky(v, seen) + ground(v, seen, thread) + water(v, seen, at) + sheet + people + names.join('') + marks.join('') + dims + right + FRAME(W, H)
    + T(110, H - 210, 'LONG SECTION A–A, LOOKING WEST: THE MUSEUM AS IT STANDS', 56, { letterSpacing: 4 }) + T(112, H - 150, 'From the mouth of the Cleft to the great fall. In the Cleft the cut follows its winding; from there on it is one straight line.', 38, { fontStyle: 'italic' }) + T(112, H - 98, 'Heights and lengths in metres, from the numbers the museum is built from.', 38, { fontStyle: 'italic' }) + K.scaleBar(3380, H - 130, k, [0, 10, 20, 30, 50], 38))
}

/* ------------------------------------------------------------------ the others: two to a sheet */
interface Panel { id: 'B' | 'C' | 'D' | 'E' | 'F' | 'G'; y: [number, number]; words: string; draw: (v: V, put: ReturnType<typeof words>, seen: Seen, at: (h: number) => readonly [number, number]) => { behind?: string; front: string }; right: [number, string][] }
async function sheet(file: string, panels: Panel[], foot: string) {
  const k = 13, W = 3640; let y = 84, body = ''
  for (const p of panels) {
    const v = up(k, -127, p.y[1] + y / k), { c, at } = on(p.id), seen = await look(c.legs, p.y), put = words(v, seen, p.id), { behind = '', front } = p.draw(v, put, seen, at), h = (p.y[1] - p.y[0]) * k
    const steps = c.legs.slice(1).map((l) => v.line([[l.h0, p.y[1] - 1], [l.h0, p.y[1] - 7]], { ...thin(3, RED), strokeDasharray: '14 8' }) + v.line([[l.h0, p.y[0] - 0.4], [l.h0, p.y[0] - 3.2]], { ...thin(3, RED), strokeDasharray: '14 8' })).join('')
    body += sky(v, seen) + ground(v, seen, behind) + water(v, seen, at) + front + steps + p.right.map(([q, s]) => level(v, 125.5, q, s, 38)).join('')
    body += T(110, y + h + 74, `SECTION ${p.id}–${p.id}, LOOKING NORTH`, 50, { letterSpacing: 4 }) + T(112, y + h + 128, p.words, 38, { fontStyle: 'italic' }); y += h + 180
  }
  const H = y + 90; await save(file, W, H, body + FRAME(W, H) + T(112, H - 92, foot, 36, { fontStyle: 'italic' }) + K.scaleBar(2880, H - 104, k, [0, 10, 20, 30, 40], 38), 2900)
}
const BIG = 42, MID = 34, big = { track: 3 }, mid = { track: 2 }
const folk = (v: V, l: At[]) => l.map(([x, y]) => person(v, x, y)).join('')
/** The two thin falls in the court, as far down as nothing stands before them. */
const threads = (v: V, seen: Seen, z: number) => P.COURT_FALLS.map((f) => { let y = P.COURT.wall - 0.6; while (y > 0.6 && seen.far(f.x, y) > z - f.z - 1.5) y -= 0.1; return v.line([[f.x, P.COURT.wall - 0.6], [f.x, y]], { stroke: '#fff', strokeWidth: 11, opacity: 0.8 }) }).join('')
const galleries = (v: V, put: ReturnType<typeof words>) => put([R.r0 + 1, R.up + R.uh + 3.4], name('upper'), MID, { ...mid, anchor: 'start' }) + put([-52.6, -4.8], name('ring'), MID, { ...mid, anchor: 'start' })

const Bee: Panel = { id: 'B', y: [-18, 58], words: 'The White Gallery, the court with the tower and the Sanctum in it, and the Nave. The cut steps north once, to the middle of the Nave.', right: [[P.COURT.wall, 'the court’s walls'], [P.NAVE.spring + P.NAVE.col, 'the Nave’s vault'], [R.up, 'the Upper Walk'], [0, 'the floor']],
  draw: (v, put, seen, at) => { const nx = (P.NAVE.x0 + P.NAVE.x1) / 2
    return { behind: threads(v, seen, at(0)[1]), front: v.line([[0, TIP + 0.6], [0, 48]], thin(2)) + put([0, 49], `the tower, ${len(TIP)} m to its gilded tip`, MID, { on: 'any', italic: true }) + put([-55.6, -4.8], name('marble'), MID, { ...mid, anchor: 'end' }) + galleries(v, put) + put([0, -9.4], name('court'), BIG, big) + put([0, 10.4], name('sanctum'), MID * 0.56, { track: 1 }) + put([nx, -4.8], name('nave'), BIG, big)
      + span(v, put, -P.MARBLE.r1, -P.MARBLE.r0, -15.6, MID) + span(v, put, -P.COURT.r, P.COURT.r, -15.6, MID) + put([-(P.MONO.moatIn + P.MONO.moatOut) / 2 * Math.SQRT2 + 6.4, P.MONO.bed + 0.2], num(P.MONO.bed), MID * 0.8) + span(v, put, P.NAVE.x0, P.NAVE.x1, -15.6, MID) + folk(v, [[-64, 0], [-46, 0], [-46, R.up], [-26, 0], [27, 0], [46, 0], [46, R.up], [62, 0], [90, 0]]) } } }
const Cee: Panel = { id: 'C', y: [-26, 62], words: 'The Nine Cells, the Descent under the fall, the Gallery of Reliefs and the Court of the Colossus. The cut steps at the cells and at the Colossus.', right: [[F.top, 'the lip of the fall'], [P.COLOSSUS.nicheH, 'the niche'], [W0.h, 'the cloister'], [0, 'the floor'], [W0.water, 'the water'], [W0.bed, 'its bed']],
  draw: (v, put) => { const C = P.COLOSSUS, fx = (P.FRIEZE.r0 + P.FRIEZE.r1) / 2; return { behind: '', front: fallFront(v, W0.water) + put([-49, 6], name('cells'), MID, { ...mid, anchor: 'end' }) + put([-34, -10], name('stepwell'), BIG, { ...big, anchor: 'end' }) + put([fx - 1, -8.4], name('frieze'), MID * 0.8, { track: 1 }) + put([82.5, -5], name('colossus'), MID, mid) + put([10, 40], 'THE FALL', MID, { on: 'any', track: 2, anchor: 'start' }) + put([102, 9], `the figure, ${len(C.tall)} m,`, MID * 0.8, { italic: true, anchor: 'start' }) + put([102, 6.4], `on a base of ${len(C.baseH)} m`, MID * 0.8, { italic: true, anchor: 'start' })
    + span(v, put, -W0.r1, W0.r1, -24, MID) + span(v, put, P.FRIEZE.r0, P.FRIEZE.r1, -13, MID) + span(v, put, C.x0, C.x1, -13, MID) + folk(v, [[-38, 0], [38.5, 0], [51, 0], [66, 0], [84, 0]]) } } }
const Dee: Panel = { id: 'D', y: [-13, 60], words: 'The Court of the Moon, the Hall of Pillars under its dome, and the Court of the Morning; the crag of the great fall behind.', right: [[P.HALL.dome.top, 'the hall’s dome'], [P.HALL.h, 'its ceiling'], [0, 'the floor']],
  draw: (v, put) => { const q = reach('dawn', P.CH[1]), m = (q[0] + q[1]) / 2; return { front: put([-m, -5], name('moon'), MID * 0.92, mid) + put([m, -5], name('dawn'), MID * 0.92, mid) + put([0, -5], name('hall'), BIG, big) + span(v, put, -q[1], -q[0], -10.4, MID) + span(v, put, -P.HALL.r, P.HALL.r, -10.4, MID) + span(v, put, q[0], q[1], -10.4, MID) + folk(v, [[-34, 0], [-21, 0], [4, 0], [21, 0], [33, 0]]) } } }
const Eee: Panel = { id: 'E', y: [-13, 62], words: 'The Star Chamber, the southern side of the Descent, the Dark Room and the Court of the Colossus. The cut steps south once, by a corner of the Court of the Morning.', right: [[F.top, 'the lip of the fall'], [P.COLOSSUS.nicheH, 'the niche'], [P.STAR.h + P.STAR.rise, 'the Star Chamber'], [0, 'the floor']],
  draw: (v, put) => { const S = P.STAR, A = P.ANTE, C = P.COLOSSUS; return { front: fallFront(v, 0) + put([S.x, -5], name('star'), MID, mid) + put([0, -10], name('stepwell'), BIG, big) + put([A.c[0], -5], name('ante'), MID * 0.8, { track: 1 }) + put([82, -5], name('colossus'), MID, mid) + span(v, put, S.x - S.r, S.x + S.r, -10.4, MID) + span(v, put, A.c[0] - A.r, A.c[0] + A.r, -10.4, MID) + span(v, put, C.x0, C.x1, -10.4, MID) + folk(v, [[-57, 0], [-46, 0], [-24, 0], [24, 0], [50, 0], [68, 0]]) } } }
const Eff: Panel = { id: 'F', y: [-13, 64], words: 'The Bazaar and the Workshop, cut at a slant; between them the Ambulatory, the Upper Walk over it and the Rim on top, and a turning stair between these two. At either side a far corner of the Lotus Court and of the Quarry.', right: [[P.RIM.y, 'the Rim'], [P.SIDE.top.bazaar, 'the Bazaar’s dome'], [P.SIDE.top.workshop, 'the Workshop'], [R.up, 'the Upper Walk'], [0, 'the floor']].filter(([y]) => y !== P.SIDE.top.workshop) as [number, string][],
  draw: (v, put) => ({ front: put([-64, -5], name('bazaar'), MID, mid) + put([0, -5], name('ring'), MID, mid) + put([64, -5], name('workshop'), MID, mid) + put([0, 17.4], name('upper'), MID, mid) + put([(P.RIM.x0 + P.RIM.x1) / 2 - 2, 51], name('rim'), MID, { on: 'any', track: 2 }) + folk(v, [[14, P.RIM.y], [28, P.RIM.y]]) }) }
const Gee: Panel = { id: 'G', y: [-13, 60], words: 'The Lotus Court, the end of the White Gallery, the court with the tower seen from the south, and the Quarry; the crag of the great fall behind.', right: [[P.COURT.wall, 'the court’s walls'], [R.up, 'the Upper Walk'], [0, 'the floor']],
  draw: (v, put, seen, at) => ({ behind: threads(v, seen, at(0)[1]), front: put([-83, -5], name('lotus'), MID, mid) + put([-62, -9.6], name('marble'), MID, mid) + put([-43, -5], name('ring'), MID, mid) + put([0, -9.6], name('court'), BIG, big) + put([75, -5], name('quarry'), MID, mid) + folk(v, [[-71, 0], [-61, 0], [-42.5, 0], [-15, 0], [18, 0], [60, 0]]) }) }

const jobs: Record<string, () => Promise<void>> = {
  long, cross: () => sheet('section-cross-live', [Bee, Cee], 'Broken marks: where the cut steps sideways, as on the floor plan. Heights and lengths in metres.'),
  north: () => sheet('section-north-live', [Dee, Eee], 'Broken marks: where the cut steps sideways, as on the floor plan. Heights and lengths in metres.'),
  south: () => sheet('section-south-live', [Eff, Gee], 'Cut as marked on the floor plan. Heights and lengths in metres.'),
}
for (const [id, job] of Object.entries(jobs)) if (!want.length || want.includes(id)) await job()
console.log(`tip of the tower, measured on the stone: ${TIP.toFixed(2)}`); if (wrong.length) { console.log(wrong.join('\n')); process.exitCode = 1 }
