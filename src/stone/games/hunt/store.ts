/**
 * The Mason's Eye while walking: five details a day, and whether each has been found. No drawing and no three.js of its own, so the
 * museum's page can carry it at no cost. It listens to which work is opened, so it keeps working while panels come and go.
 */
import { useSyncExternalStore } from 'react'
import { get, subscribe as onMuseum } from '../../engine/state'
import { stamp } from '../../ui/passport'
import { setting } from '../../sutradhar/lines'
import EYES from './eyes.json'
import { choose, today } from './pick'
export * from './pick'

export interface Hunt { on: boolean; day: string; ids: string[]; at: number; /** found in this round, in order */ found: string[]; /** how many of them without a hint */ bare: number; hint: 0 | 1 | 2; /** the work last opened that was not the one */ miss: string | null; /** the present one has been found and its name may be shown */ got: boolean }
const NONE: Hunt = { on: false, day: '', ids: [], at: 0, found: [], bare: 0, hint: 0, miss: null, got: false }, KEY = 'stone.hunt.v1'
let hunt: Hunt = NONE, read = false, off: (() => void) | null = null
const subs = new Set<() => void>()

function load() {
  if (read || typeof window === 'undefined') return; read = true
  try { const h = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Hunt | null; if (h && h.on && h.day === today() && Array.isArray(h.ids) && h.ids.every((i) => EYES.includes(i)) && h.at < h.ids.length) { hunt = { ...NONE, ...h }; listen() } } catch { /* storage blocked or spoiled */ }
}
export const getHunt = () => { load(); return hunt }
export const onHunt = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }
export const useHunt = () => useSyncExternalStore(onHunt, getHunt, () => NONE)
function put(p: Partial<Hunt>) { hunt = { ...hunt, ...p }; try { if (hunt.on) localStorage.setItem(KEY, JSON.stringify(hunt)); else localStorage.removeItem(KEY) } catch { /* storage blocked: it lasts for this visit */ } subs.forEach((f) => f()) }
function listen() { let was = get().open; off?.(); off = onMuseum(() => { const id = get().open; if (id === was) return; was = id; if (id) opened(id) }) }
/** A work has been opened under the lamp. */
export function opened(id: string) {
  if (!hunt.on || hunt.got) return
  if (id !== hunt.ids[hunt.at]) { if (hunt.miss !== id) put({ miss: id }); return }
  const found = [...hunt.found, id]; put({ found, got: true, miss: null, bare: hunt.bare + (hunt.hint ? 0 : 1) })
  if (found.length === hunt.ids.length) stamp('game-hunt')
}
/** How many are asked for. The museum's texts say five; with another number the lines that name it are left out. */
export const many = () => setting('games', 'hunt')
export function start(seed = today()) { const ids = choose(get().pieces, seed, many()); if (!ids.length) return false; read = true; hunt = { ...NONE, on: true, day: today(), ids }; put({}); listen(); return true }
export function next() { if (hunt.at + 1 >= hunt.ids.length) { stamp('game-hunt'); return stop() } put({ at: hunt.at + 1, hint: 0, miss: null, got: false }) }
/** Leaves this one unfound and goes on. */
export const skip = next
export function stop() { off?.(); off = null; put({ ...NONE }) }
export const hint = () => { if (hunt.hint < 2) put({ hint: (hunt.hint + 1) as 1 | 2 }) }
