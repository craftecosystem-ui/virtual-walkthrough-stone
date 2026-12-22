/**
 * The passport: one carved seal for every room walked into and everything done. Kept on this device only.
 *   stamp('making-jali')   from a panel, when its demonstration or game has been finished. Asking twice does no harm.
 * No React and no three.js in here, so panels, the page and tests can all call it.
 */
import { STATIONS, ZONES, type Station, type Zone } from '../world/plan'

export type Seal = { id: string; room: Zone; station?: undefined } | { id: string; station: Station; room?: undefined }
/** Every seal there is: the rooms in the order one meets them, then the things to do. */
export const SEALS: Seal[] = [...ZONES.map((room): Seal => ({ id: room.id, room })), ...STATIONS.map((station): Seal => ({ id: station.id, station }))]
const KNOWN = new Set(SEALS.map((s) => s.id)), KEY = 'stone.passport.v1'

/** When each seal was earned (milliseconds). Replaced, never changed in place, so React can compare it. */
let held: Readonly<Record<string, number>> = {}, read = false
const NONE: Readonly<Record<string, number>> = {}, subs = new Set<() => void>(), news = new Set<(id: string) => void>()
function load() {
  if (read || typeof window === 'undefined') return
  read = true
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, unknown>
    held = Object.fromEntries(Object.entries(v ?? {}).filter((e): e is [string, number] => KNOWN.has(e[0]) && typeof e[1] === 'number' && Number.isFinite(e[1])))
  } catch { /* storage blocked or spoiled: start a new one */ }
}
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(held)) } catch { /* storage blocked: it lasts for this visit */ } }

/** Press a seal. True when it is new; false when it was there already or the id means nothing. */
export function stamp(id: string): boolean {
  load()
  if (!KNOWN.has(id) || id in held) return false
  held = { ...held, [id]: Date.now() }; keep()
  subs.forEach((f) => f()); news.forEach((f) => f(id))
  return true
}
/** Seals so far, by id. */
export const stamps = (): Readonly<Record<string, number>> => { load(); return held }
export const noStamps = () => NONE
export const complete = () => SEALS.every((s) => s.id in stamps())
export const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }
/** Told once for each new seal: the toast and the visit count. */
export const onStamp = (f: (id: string) => void) => { news.add(f); return () => { news.delete(f) } }
export function clearPassport() { load(); held = {}; keep(); subs.forEach((f) => f()) }
