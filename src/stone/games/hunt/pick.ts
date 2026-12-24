/** Which five are asked for, and which way they stand. Plain sums: no page, no store. */
import type { Piece } from '../../world/collection'
import { SLOT_BY_ID, ZONES, type ZoneId } from '../../world/plan'
import EYES from './eyes.json'

export const FIVE = 5
export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const seeded = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296 } }
export const shuffled = <T,>(a: readonly T[], rnd: () => number): T[] => { const o = a.slice(); for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [o[i], o[j]] = [o[j], o[i]] } return o }
/** Works that can be asked for: on show, standing somewhere, with a detail prepared. */
export const askable = (pieces: readonly Piece[]) => { const ok = new Set(EYES); return pieces.filter((p) => !p.held && SLOT_BY_ID[p.slot] && ok.has(p.id)) }
/** Five for a seed, spread over the rooms: no room twice until every room has had its turn. */
export function choose(pieces: readonly Piece[], seed: string, n = FIVE): string[] {
  const rest = shuffled(askable(pieces).sort((a, b) => (a.id < b.id ? -1 : 1)), seeded(seed)), out: string[] = []; let seen = new Set<ZoneId>()
  while (out.length < n && rest.length) { let i = rest.findIndex((p) => !seen.has(SLOT_BY_ID[p.slot].zone)); if (i < 0) { seen = new Set(); i = 0 } const [p] = rest.splice(i, 1); seen.add(SLOT_BY_ID[p.slot].zone); out.push(p.id) }
  return out
}

export const roomOf = (p: Piece) => { const s = SLOT_BY_ID[p.slot]; return ZONES.find((z) => z.id === s?.zone) }
type Way = 'hunt.here' | 'hunt.ahead' | 'hunt.behind' | 'hunt.left' | 'hunt.right.way' | `hunt.${'ahead' | 'behind'}.${'left' | 'right'}`
/** Which way and how far, from where the visitor stands and looks. yaw in radians, 0 north, clockwise. */
export function bearing(from: { x: number; z: number; yaw: number }, to: { x: number; z: number }) {
  const dx = to.x - from.x, dz = to.z - from.z, d = Math.hypot(dx, dz); let a = Math.atan2(dx, -dz) - from.yaw; a = Math.atan2(Math.sin(a), Math.cos(a))
  const k = Math.abs(a), right = a > 0, way: Way = d < 3 ? 'hunt.here' : k < 0.4 ? 'hunt.ahead' : k > 2.6 ? 'hunt.behind' : k < 1.1 ? (right ? 'hunt.ahead.right' : 'hunt.ahead.left') : k > 2 ? (right ? 'hunt.behind.right' : 'hunt.behind.left') : right ? 'hunt.right.way' : 'hunt.left'
  return { a, d, way, steps: Math.max(1, Math.round(d / 0.75 / 5) * 5) }
}
