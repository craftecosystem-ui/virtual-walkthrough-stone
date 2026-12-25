/** The time shown: the visitor's own, moving with their clock, or one they have chosen. Place and choice stay on this device. */
import { useSyncExternalStore } from 'react'
import type { Engine } from '../engine/engine'
import type { Hour } from '../engine/state'
import { placeOf, type Place } from '../sky/place'
import { setting } from '../sutradhar/lines'
import { atHour, hourAt, hoursOf, lightAt, sunHeight } from '../sky/sun'

/** Places the curators may name for those of whom none is known. */
const HOMES: Record<string, Place> = { kolkata: { lat: 22.6, lon: 88.4, name: 'Kolkata' }, delhi: { lat: 28.6, lon: 77.2, name: 'New Delhi' }, mumbai: { lat: 19.1, lon: 72.9, name: 'Mumbai' }, chennai: { lat: 13.1, lon: 80.3, name: 'Chennai' }, jaipur: { lat: 26.9, lon: 75.8, name: 'Jaipur' }, guwahati: { lat: 26.1, lon: 91.7, name: 'Guwahati' }, bhubaneswar: { lat: 20.3, lon: 85.8, name: 'Bhubaneswar' }, srinagar: { lat: 34.1, lon: 74.8, name: 'Srinagar' } }
const home = (): Place => HOMES[setting('sky', 'home')] ?? placeOf()
export interface Daylight { live: boolean; /** hours on the visitor's clock */ hours: number; /** one of the three finished lights, exactly */ fixed: Hour | null; place: Place }
const KEY = 'stone.place'
let engine: Engine | null = null, tick: ReturnType<typeof setInterval> | 0 = 0
let state: Daylight = { live: true, hours: 12, fixed: null, place: { lat: 23, lon: 88, name: '' } }
const subs = new Set<() => void>(), put = (p: Partial<Daylight>) => { state = { ...state, ...p }; subs.forEach((f) => f()) }
export const useDaylight = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f) } }, () => state, () => state)
export const daylight = () => state
const height = () => sunHeight(state.live ? new Date() : atHour(new Date(), state.hours), state.place.lat, state.place.lon)
/** Light the museum as the state says; `slow` turns to it over three seconds. */
export function shine(slow = true) { if (!engine) return; if (state.fixed) return engine.setHour(state.fixed); const h = height(); engine.shine(lightAt(h), hourAt(h), slow) }
/** The light one had, to be kept by the next openDaylight('keep'), also in a page loaded anew. */
export function bringBack(was: Pick<Daylight, 'live' | 'fixed' | 'hours'>) { put({ live: was.live, fixed: was.fixed, hours: was.live ? hoursOf(new Date()) : was.hours }) }
export function openDaylight(e: Engine, fixed: Hour | null | 'keep') {
  engine = e; let place = home()
  if (setting('sky', 'place')) try { const p = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Place | null; if (p && Math.abs(p.lat) <= 90 && Math.abs(p.lon) <= 180) place = { lat: p.lat, lon: p.lon, name: '', exact: true } } catch { /* storage blocked */ }
  put(fixed === 'keep' ? { place } : { live: !fixed, fixed, hours: hoursOf(new Date()), place }); shine(false)
  clearInterval(tick); tick = setInterval(() => { if (state.live && !e.film.hours) { put({ hours: hoursOf(new Date()) }); shine(false) } }, 20000)
  return () => { clearInterval(tick); if (engine === e) engine = null }
}
/** Back to a light one had before. */
export function recall(was: Daylight) { put(was.live ? { live: true, fixed: null, hours: hoursOf(new Date()) } : { live: false, fixed: was.fixed, hours: was.hours }); shine() }
export function followClock() { put({ live: true, fixed: null, hours: hoursOf(new Date()) }); shine() }
export function holdHour(h: Hour) { put({ live: false, fixed: h, hours: h === 'day' ? 13 : h === 'gold' ? 17.25 : 21.5 }); shine() }
export function holdTime(hours: number) { put({ live: false, fixed: null, hours: Math.min(23.98, Math.max(0, hours)) }); shine(false) }
/** Ask the device where it is. The answer is rounded to a tenth of a degree, kept here and sent nowhere. */
export const canLocate = () => setting('sky', 'place') && typeof navigator !== 'undefined' && !!navigator.geolocation && window.isSecureContext
/** Whether anything of hour, weather and place can be chosen. */
export const skyOffered = () => setting('sky', 'hourChoice') || setting('sky', 'rain') || canLocate()
export const locate = () => new Promise<boolean>((done) => navigator.geolocation.getCurrentPosition((g) => {
  const r = (x: number) => Math.round(x * 10) / 10, place = { lat: r(g.coords.latitude), lon: r(g.coords.longitude), name: '', exact: true }
  try { localStorage.setItem(KEY, JSON.stringify({ lat: place.lat, lon: place.lon })) } catch { /* storage blocked */ }
  put({ place }); shine(); done(true) }, () => done(false), { maximumAge: 3600000, timeout: 12000 }))
export function forgetPlace() { try { localStorage.removeItem(KEY) } catch { /* storage blocked */ } put({ place: home() }); shine() }
