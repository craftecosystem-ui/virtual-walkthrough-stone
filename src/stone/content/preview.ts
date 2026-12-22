/**
 * Live preview: the studio holds the museum in a frame and sends it every edit, saved or not. Messages are accepted only
 * from the same origin and the frame's own parent.
 */
import { readContent } from './load'
import type { FilmStop, StoneContent } from './types'

export type StudioMessage =
  | { stone: 'content'; content: StoneContent }
  /** Stand in front of a piece. */
  | { stone: 'show'; id: string }
  /** Play the film from a time in seconds. */
  | { stone: 'film'; from: number }
export type PreviewMessage = { stone: 'ready' } | { stone: 'picked'; id: string } | { stone: 'error'; message: string }

export interface PreviewHandlers { onContent(c: StoneContent): void; onShow?(id: string): void; onFilm?(from: number): void }

/** In the framed museum. Returns `send` (to the studio) and `close`. */
export function connectStudio(h: PreviewHandlers): { send(m: PreviewMessage): void; close(): void } {
  const on = (e: MessageEvent) => {
    if (e.origin !== window.location.origin || e.source !== window.parent || window.parent === window) return
    const m = e.data as StudioMessage | null
    if (m?.stone === 'content') { const c = readContent(m.content); if (c) h.onContent(c) }
    else if (m?.stone === 'show' && typeof m.id === 'string') h.onShow?.(m.id)
    else if (m?.stone === 'film' && Number.isFinite(m.from)) h.onFilm?.(m.from)
  }
  window.addEventListener('message', on)
  const send = (m: PreviewMessage) => { if (window.parent !== window) window.parent.postMessage(m, window.location.origin) }
  return { send, close: () => window.removeEventListener('message', on) }
}

/** Puts published stops into the renderer's own list, in place (engine/film.ts reads KEYS on every frame). */
export function applyFilm(keys: FilmStop[], stops: readonly FilmStop[]) { keys.splice(0, keys.length, ...stops) }
