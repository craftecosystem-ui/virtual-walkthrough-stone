/** Where the names go on the plan: in the room when there is space, on two lines when that helps, else below or above it; never over another name or the frame. */
import type { ZoneId } from '../world/plan'

export interface Box { x0: number; x1: number; z0: number; z1: number }
export interface Wanted { id: ZoneId; name: string; /** chosen by hand */ at?: readonly [number, number]; /** the room, when the place is to be found */ box?: Box }
export interface Name { id: ZoneId; x: number; z: number; lines: string[]; box: Box }
export const LEAD = 1.02
/** A cautious width in units of the letters' size: Cormorant is narrow, the Indic faces are wider, and their signs above and below take no width. */
export const widthOf = (s: string, size: number) => size * [...s].reduce((w, c) => w + (/\p{M}/u.test(c) ? (/\p{Mc}/u.test(c) ? 0.3 : 0) : c === ' ' ? 0.25 : /[ऀ-৿]/.test(c) ? 0.66 : /[A-Z]/.test(c) ? 0.68 : 0.49), 0)
const two = (s: string) => { const w = s.split(' '); let best = [s]; for (let i = 1; i < w.length; i++) { const l = [w.slice(0, i).join(' '), w.slice(i).join(' ')]; if (Math.max(l[0].length, l[1].length) < Math.max(...best.map((x) => x.length))) best = l } return best }
export const meet = (a: Box, b: Box, gap = 0) => a.x0 < b.x1 + gap && b.x0 < a.x1 + gap && a.z0 < b.z1 + gap && b.z0 < a.z1 + gap
const within = (a: Box, b: Box, m: number) => a.x0 >= b.x0 + m && a.x1 <= b.x1 - m && a.z0 >= b.z0 + m && a.z1 <= b.z1 - m

export function placeNames(list: readonly Wanted[], size: number, frame: Box): Name[] {
  const done: Name[] = [], put = (id: ZoneId, lines: string[], x: number, z: number): Name => { const w = Math.max(...lines.map((l) => widthOf(l, size))) / 2, h = (lines.length * LEAD * size) / 2; return { id, lines, x, z, box: { x0: x - w, x1: x + w, z0: z - h, z1: z + h } } }
  for (const r of list) if (r.at) done.push(put(r.id, [r.name], r.at[0], r.at[1]))
  for (const { id, name, box: b } of list) {
    if (!b) continue
    const x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2, one = [name], split = two(name), off = (l: string[]) => (l.length * LEAD * size) / 2 + size * 0.3
    const inside = [one, split].map((l) => put(id, l, x, z)).filter((n) => within(n.box, b, 1.6))
    const near = (l: string[]) => { const w = Math.max(...l.map((q) => widthOf(q, size))) / 2 + 2.1; return Math.max(frame.x0 + w, Math.min(frame.x1 - w, x)) } // moved in from the edge if it must be
    const beside = [one, split].flatMap((l) => [put(id, l, near(l), b.z1 + off(l)), put(id, l, near(l), b.z0 - off(l))]), free = (n: Name) => within(n.box, frame, 2) && !done.some((o) => meet(n.box, o.box, 1))
    // beside the room it may be as wide as it likes, but a short pair of lines sits better than a long one past the walls
    const wide = (n: Name) => Math.max(0, n.box.x1 - n.box.x0 - (b.x1 - b.x0))
    done.push([...inside, ...beside.sort((p, q) => wide(p) - wide(q))].find(free) ?? put(id, split, x, z))
  }
  return done
}
