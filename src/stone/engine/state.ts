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
  /** the mouse is held by the view and turns it without a button; Esc lets it go */
  held: boolean
  /** a jump waits in the dark for its room */
  bringing: boolean
  /** The room that is waited for. */
  toward: ZoneId | null
  /** Nothing has come for a while. */
  mute: boolean
  /** How much of a room that was met before it is here has come, from 0 to 1. */
  brought: number
  /** a room somebody has asked for is on its way, and they walk on where they are: how much is here, 0 to 1, and whether the line has gone silent */
  coming: { zone: ZoneId; k: number; silent: boolean } | null
  /** Works that would show from here could not be had; they are asked for again. */
  lost: boolean
  /** Works of the room one stands in that are still on their way. */
  owing: number
  tier: Tier
  /** Piece under the pointer, or in front of whoever walks by keys, and the one opened. */
  near: string | null
  /** How quickly the head follows a drag, 1 as designed; and whether the device may tremble. */
  sense: number
  buzz: boolean
  wet: Wet
  /** Test tools only: the body stays where it is put. */
  ghost: boolean
  open: string | null
  caption: string
  filmT: number
  sound: boolean
  /** It rains, and the visitor carries a lamp. */
  rain: boolean
  /** The rain is a monsoon storm, with gusts, lightning and thunder; only together with `rain`. */
  storm: boolean
  torch: boolean
  map: boolean
  help: boolean
  still: boolean
  pieces: Piece[]
  studio: boolean
  error: string
}
let state: State = { phase: 'loading', progress: 0, held: false, bringing: false, toward: null, mute: false, brought: 0, coming: null, lost: false, owing: 0, hour: 'day', zone: 'cleft', tier: 'medium', near: null, sense: 1, buzz: true, wet: 'dry', ghost: false, open: null, caption: '', filmT: 0, sound: false, rain: false, storm: false, torch: false, map: false, help: false, still: false, pieces: [], studio: false, error: '' }
const subs = new Set<() => void>()
export const get = () => state
export function set(p: Partial<State>) {
  let same = true
  for (const k in p) if (state[k as keyof State] !== p[k as keyof State]) same = false
  if (same) return
  state = { ...state, ...p }
  for (const s of subs) s()
}
export type Weather = 'clear' | 'rain' | 'storm'
export const WEATHERS: readonly Weather[] = ['clear', 'rain', 'storm']
export const weatherOf = (s: { rain: boolean; storm: boolean }): Weather => (s.storm && s.rain ? 'storm' : s.rain ? 'rain' : 'clear')
export const setWeather = (w: Weather) => set({ rain: w !== 'clear', storm: w === 'storm' })
export const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }
export const useStone = <T,>(pick: (s: State) => T): T => useSyncExternalStore(subscribe, () => pick(state), () => pick(state))
