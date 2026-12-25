/**
 * When the graphics card gives up, everything drawn is gone, the stone included: what the browser hands back is an empty card. So the museum is built again, once, where the visitor stood: in this page if the browser gives
 * the graphics back within a few seconds, else by loading the page anew. A second loss on the way back, or within two minutes of standing there again, is not answered by itself any more: the page says so and offers one step lighter.
 */
import type { Tier } from '../engine/state'
import type { Daylight } from './daylight'

/** Where somebody stands and looks, in which light and weather. */
export interface Place { x: number; y: number; z: number; yaw: number; pitch: number; light?: Pick<Daylight, 'live' | 'fixed' | 'hours'>; rain?: boolean; /** where the museum knows storms */ storm?: boolean; torch?: boolean }
export interface Kept { /** when the graphics were last lost, or when the museum stood again after it */ at: number; place: Place | null; /** the page was loaded anew for it, and nobody has read this yet */ anew: boolean }
export const SOON = 120000, PATIENCE = 4000
/** By itself, or only if the visitor says so. A clock set back counts as long ago. */
export const byItself = (last: Kept | null, now: number) => !last || now - last.at > SOON || now < last.at
export const lighter = (t: Tier): Tier | null => (t === 'high' ? 'medium' : t === 'medium' ? 'low' : null)

const KEY = 'stone.regain', sane = (k: unknown): Kept | null => {
  const v = k as Kept | null; if (!v || typeof v !== 'object' || !Number.isFinite(v.at)) return null
  const p = v.place, l = p?.light; return { at: v.at, anew: v.anew === true, place: p && [p.x, p.y, p.z, p.yaw, p.pitch].every(Number.isFinite) ? { ...p, light: l && Number.isFinite(l.hours) && (l.fixed === null || ['day', 'gold', 'night'].includes(l.fixed)) ? { live: l.live === true, fixed: l.fixed, hours: l.hours } : undefined, rain: p.rain === true, ...(p.storm === true ? { storm: true } : {}), torch: p.torch === true } : null }
}
/** It lives as long as the tab. Where storage is blocked the window's own name carries it, which a new load of the page leaves alone: without that a page could load itself for ever. */
export function read(): Kept | null {
  try { const s = sessionStorage.getItem(KEY); if (s) return sane(JSON.parse(s)) } catch { /* storage blocked */ }
  try { return window.name.startsWith(KEY) ? sane(JSON.parse(window.name.slice(KEY.length))) : null } catch { return null }
}
/** False if it could not be kept anywhere: then the page must not load itself. */
export function keep(k: Kept): boolean {
  const s = JSON.stringify(k)
  try { sessionStorage.setItem(KEY, s); if (sessionStorage.getItem(KEY) === s) return true } catch { /* storage blocked */ }
  try { if (window.name && !window.name.startsWith(KEY)) return false; window.name = KEY + s; return window.name === KEY + s } catch { return false }
}
/** The place to go back to after the page was loaded anew, handed out once. */
export function anew(): Kept | null { const k = read(); if (!k?.anew) return null; keep({ ...k, anew: false }); return k }
/** The museum stands again: the two minutes are counted from here. Counted from the loss, a slow computer would have used them up on the way back, and could lose and load for ever. */
export function stands(now: number) { const k = read(); if (k) keep({ ...k, at: now }) }
/** Resolves true when the browser gives this canvas its graphics back, false when it has not for `ms` of looking on: a page in the background waits. */
export const givenBack = (canvas: HTMLCanvasElement, ms = PATIENCE) => new Promise<boolean>((done) => {
  let left = ms; const tick = 200, end = (ok: boolean) => { clearInterval(bell); canvas.removeEventListener('webglcontextrestored', back); done(ok) }, back = () => end(true)
  const bell = setInterval(() => { if (!document.hidden && (left -= tick) <= 0) end(false) }, tick); canvas.addEventListener('webglcontextrestored', back)
})
