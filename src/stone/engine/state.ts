/** What the page and the renderer share. A tiny store: the renderer reads it every frame, React subscribes. */
import { useSyncExternalStore } from 'react'
import type { Wet } from './events'
import type { ZoneId } from '../world/plan'
import type { Piece } from '../world/collection'

export type Hour = 'day' | 'gold' | 'night'
export type Tier = 'low' | 'medium' | 'high'
export type Phase = 'loading' | 'ready' | 'film' | 'walk' | 'inspect'
export interface State {
  phase: Phase
  progress: number
  hour: Hour
  zone: ZoneId
  tier: Tier
  /** Piece under the crosshair or pointer, and the one opened. */
  near: string | null
  /** The mouse turns the head (pointer lock), and whether a click on the scene asks for that. */
  locked: boolean
  mouse: boolean
  /** How quickly the head follows the mouse, 1 as designed. */
  sense: number
  wet: Wet
  /** Test tools only: the body stays where it is put. */
  ghost: boolean
  open: string | null
  caption: string
  filmT: number
  sound: boolean
  /** It rains, and the visitor carries a lamp. */
  rain: boolean
  torch: boolean
  map: boolean
  help: boolean
  still: boolean
  pieces: Piece[]
  studio: boolean
  error: string
}
let state: State = { phase: 'loading', progress: 0, hour: 'day', zone: 'cleft', tier: 'medium', near: null, locked: false, mouse: true, sense: 1, wet: 'dry', ghost: false, open: null, caption: '', filmT: 0, sound: false, rain: false, torch: false, map: false, help: false, still: false, pieces: [], studio: false, error: '' }
const subs = new Set<() => void>()
export const get = () => state
export function set(p: Partial<State>) {
  let same = true
  for (const k in p) if (state[k as keyof State] !== p[k as keyof State]) same = false
  if (same) return
  state = { ...state, ...p }
  for (const s of subs) s()
}
export const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }
export const useStone = <T,>(pick: (s: State) => T): T => useSyncExternalStore(subscribe, () => pick(state), () => pick(state))
