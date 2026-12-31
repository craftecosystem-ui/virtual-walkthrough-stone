/** Everything the page asks of the renderer. React components call these; none of them touches three.js. */
import { MOMENTS, type MomentId } from '../world/moments'
import { faced, wayAt } from '../world/faced'
import { placesOf, plainId } from '../world/twins'
import { daylight, holdHour, shine } from './daylight'
import { Vector3 } from 'three'
import type { Engine } from '../engine/engine'
import { KEYS } from '../engine/film'
import { get, set, setWeather, subscribe, weatherOf, type Hour, type Weather } from '../engine/state'
import type { Piece } from '../world/collection'
import { lookFrom, spotOn } from './mapSpot'
import { sheetAt, sheetOf } from './plan2d'
import { groundY, MUSEUM, parted, poolAt, RIM, SLOT_BY_ID, STATION_BY_ID, walkable, ZONES, zoneAt, type Station, type ZoneId } from '../world/plan'
import { alongside, beside } from '../world/along'
import { beforeStation, beforeWork, readPose, written, type Pose } from '../world/before'
import { SITE } from '../../site'
import { anyClosed, arriveAt, closed, hoursOffered, nearestSky, pressOf, stationShown, stationsShown } from '../sutradhar/shown'
import { onView } from './content'
import { getPrefs } from './prefs'
import type { Cue } from '../sound'
import { tr } from '../i18n'
import { house } from '../i18n/more/house'
import type { Guide } from '../tour/guide'
import type { PerchId } from '../aloft/perch'

let engine: Engine | null = null
export const current = () => engine
/** Seconds; curators can change the film, so it is read when needed. */
/** The lasting name of the line that is being said. */
export const saidAs = (line: string) => KEYS.find((k) => k.say === line)?.id
export const filmEnd = () => KEYS[KEYS.length - 1].t
/** Why a photograph could not be made. The engine's own words stay in the console. */
export function photoFailed(x: unknown) { const m = x instanceof Error ? x.message : '', h = tr().part(house); return tr().t('photo.failed', { why: h(/ran out of time/.test(m) ? 'photo.why.time' : /could not save/.test(m) ? 'photo.why.save' : 'photo.why.other') }) }
export const clock = (t: number) => tr().figures(`${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`)
/** The arrival is the film's first leg: from the air, through the cleft, into the court. */
const ARRIVED = 58

/* ---- the page's own state: which sheet is open, what the film is doing, the station in front and the one in use */
export type Sheet = 'menu' | 'live' | 'hunt' | 'trail' | 'staff' | 'map' | 'works' | 'todo' | 'passport' | 'book' | 'account' | 'options' | null
export interface Shot { stage: 'preparing' | 'tracing' | 'stopping' | 'done'; k: number; url: string; room: string; name: string }
export interface Card { url: string; name: string; title: string; link: string; blob: Blob }
export interface Page { sheet: Sheet; film: 'arrival' | 'tour' | null; paused: boolean; toast: string; photo: Shot | null; /** Station within reach, and the one whose panel is open. */ near: string | null; station: string | null; card: Card | null; /** Photo mode: everything steps out of the picture. */ shoot: boolean; /** The list of works opens on the ones the visitor kept. */ kept: boolean; /** The guided tour on foot (src/stone/tour). */ guide: Guide | null; /** The close look at the work that is open (src/stone/closer). */ closer: boolean; /** The framed view one stands in, in photo mode, and the light being traced live there: how far, 0 to 1. */ view: string | null; live: { k: number } | null; /** The place in the air one has been lifted to (src/stone/aloft). */ aloft: PerchId | null }
let page: Page = { aloft: null, view: null, live: null, closer: false, guide: null, shoot: false, kept: false, sheet: null, film: null, paused: false, toast: '', photo: null, near: null, station: null, card: null }
/** Something lies over the rooms: the museum's own keys wait. */
/** These lie over the museum and hold the visitor. The others open in the side panel, and one can walk on beside it. */
export const modal = (s: Sheet) => s === 'map' || s === 'options' || s === 'account'
export const covered = () => modal(page.sheet) || !!(page.photo || page.card)
const subs = new Set<() => void>()
export const getPage = () => page
export const onPage = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }
export function setPage(p: Partial<Page>) { page = { ...page, ...p }; subs.forEach((f) => f()) }
let toastT = 0
export function toast(t: string, ms = 3200) { window.clearTimeout(toastT); setPage({ toast: t }); toastT = window.setTimeout(() => setPage({ toast: '' }), ms) }

/** Set by the page once the soundscape is connected. */
let noise: ((c: Cue) => void) | null = null
export const onCue = (f: ((c: Cue) => void) | null) => { noise = f }
export const cue = (c: Cue) => { if (getPrefs().sound) noise?.(c) }

/* ---- lifecycle */
let idle = 0
export function attach(e: Engine) {
  engine = e; e.visitor.onStation = openStation; if (hurried) e.hurry()
  // The film as the page needs it: it can be paused, and with motion reduced it is shown as a sequence of still views.
  const step = e.film.update.bind(e.film); let clock = 0
  e.film.update = (dt) => {
    if (get().phase === 'ready' || get().phase === 'loading') { idle += dt; e.film.t = 1.6 - 1.6 * Math.cos(idle * 0.09); return step(0) } // behind the entry screen: a slow drift over the mountain
    if (page.paused) return step(0)
    if (!get().still) { clock = e.film.t; return step(dt) }
    if (Math.abs(clock - e.film.t) > 14) clock = e.film.t
    clock += dt; if (clock >= e.film.end) { e.film.t = e.film.end; return step(0) }
    let at = 0; for (const k of KEYS) if (k.say && k.t <= clock) at = k.t
    e.film.t = at; step(0)
  }
  let was = get()
  const off = subscribe(() => { const s = get(); if (s.open !== was.open) { cue(s.open ? 'inspect-open' : 'inspect-close'); if (s.open && pressOf(s.open) === 'closer') setPage({ closer: true }) }
     if (page.closer && s.phase !== 'inspect') setPage({ closer: false }); if (page.aloft && s.phase !== 'walk') land(); if (s.hour !== was.hour && s.phase !== 'loading') cue('hour'); was = s; if (e.film.hours && !e.film.playing) { e.film.hours = false; shine() } if (page.film && get().phase !== 'film') { setPage({ film: null, paused: false }); if (!waiting && !pending && !dark) e.aim(null) } })
  return () => { off(); shutter?.abort(); closePhoto(); cancelAnimationFrame(fading); pending = null; stay(); if (engine === e) engine = null; setPage({ aloft: null, view: null, live: null, closer: false, guide: null, shoot: false, film: null, sheet: null, paused: false, station: null, near: null }) }
}
/** The view behind the entry screen. */
export function backdrop() { if (engine) engine.entering = false; engine?.film.play(0, filmEnd()); set({ phase: 'ready' }) }
let passing = false
/** So many milliseconds somebody who has pressed "Enter" is kept at the opening page for the flight, whose rooms stand before the button is there; then they begin on foot. */
const PATIENT = 1200
/** Somebody at the opening page will not wait. It may be said before there is an engine, and holds for the next one if the picture's quality changes meanwhile. */
let hurried = false
export function hurry() { hurried = true; engine?.hurry() }
/** Whether they are at the opening page still and on the way nowhere; then the work behind it goes on. */
export function remains() { const e = engine, out = !!e && !passing && !waiting && !pending && get().phase === 'ready'; if (out) e.entering = false; return out }
/** From the opening page into the museum. What the card has been asked for behind it is done first: one stays where one is, with the button pressed, and never sees a room or a change that stands still. */
export async function through(change: () => void, flies = false) {
  const e = engine; if (!e || passing) return; passing = true; e.entering = true
  try {
    // the flight is a few seconds away: the opening page stays for them, and the work behind it goes on
    if (flies && !getPrefs().still && e.nearing && !e.aired) { e.entering = false; const t0 = performance.now(); while (e === engine && e.nearing && !e.aired && performance.now() - t0 < PATIENT) await new Promise((k) => setTimeout(k, 50)); e.entering = true }
    await e.answered()
  } finally { passing = false }
  if (e === engine) change()
}

let fading = 0, began = 0, /** since when the eyes are shut on a new place; 0 when they are not */ dark = 0, pending: (() => void) | null = null
/** Dip to black, change, come back: the only way the view ever jumps. A second request before the dark replaces the first. The eyes open on a room only when everything seen from there stands in it. */
export function cut(change: () => void) {
  const e = engine; if (!e) return
  if (waiting) stay() // something else was asked for meanwhile
  shutter?.abort()
  if (document.hidden) { cancelAnimationFrame(fading); pending = null; dark = 0; if (get().bringing) set({ bringing: false }); e.post.fade = 1; change(); return }
  if (pending) { pending = change; return }
  cancelAnimationFrame(fading); pending = change; began = performance.now() - (1 - e.post.fade) * 240
  const run = () => {
    const t = (performance.now() - began) / 240
    if (t >= 1 && pending) { const f = pending; pending = null; dark = performance.now(); f(); dark = performance.now() }
    if (t >= 1 && dark) {
      const waited = performance.now() - dark
      if (!e.opens(waited) && e === engine) { e.post.fade = 0; began = performance.now() - 240; if (waited > 600) set({ bringing: true }); fading = requestAnimationFrame(run); return }
      dark = 0; if (get().bringing) set({ bringing: false }); if (!waiting && !landing && e === engine) e.aim(null)
    }
    e.post.fade = t < 1 ? 1 - t : Math.min(1, t - 1)
    if (t < 2) fading = requestAnimationFrame(run); else e.post.fade = 1
  }
  run()
}
/** Where somebody is about to stand. */
export type Goal = { zone: ZoneId; x: number; z: number }
export const goalAt = (at: Readonly<Pose>, zone: ZoneId = zoneAt(at[0], at[1], at[4])): Goal => ({ zone, x: at[0], z: at[1] })
interface Wait { bell: ReturnType<typeof setInterval>; off?: () => void }
let waiting: Wait | null = null
/** The visitor stays where they are after all. */
export function stay() { const w = waiting; if (!w) return; waiting = null; clearInterval(w.bell); set({ coming: null }); engine?.aim(null); w.off?.() }
/** Goes there as soon as the place is whole. Until then one is not in the dark but goes on where one is, and a sign says how far the room has come. `off`: they stayed. */
export function go(goal: Goal, change: () => void, off?: () => void) {
  const e = engine; if (!e) return
  stay(); e.aim(goal); if (e.coming().ready) return cut(change)
  const look = () => {
    if (waiting !== w || e !== engine) return clearInterval(w.bell)
    const { k, ready, silent } = e.coming(), was = get().coming
    if (ready) { waiting = null; clearInterval(w.bell); set({ coming: null }); return cut(change) }
    const c = Math.floor(k * 100) / 100; if (!was || was.k !== c || was.silent !== silent) set({ coming: { zone: goal.zone, k: c, silent } })
  }
  const w = (waiting = { bell: setInterval(look, 100), off }); look()
}
/** Behind the opening page: until the place a link leads to is whole, or the line has gone silent (then the sign says the rest). */
export async function awaitGoal(goal: Goal, onProgress: (k: number) => void) {
  const e = engine; if (!e) return
  e.film.play(0, filmEnd()); e.start(); e.aim(goal)
  while (e === engine) { const { k, ready, silent } = e.coming(); if (ready || silent) return; onProgress(k); await new Promise((r) => setTimeout(r, 100)) }
}
/** Somebody may go there next: it is fetched before the rest. None: no longer. */
export const wish = (goal: Goal | null) => engine?.aim(goal, false)
export const wishRoom = (z: ZoneId | null) => wish(z && !closed(z) ? goalAt(arriveAt(z, engine?.obstacles()), z) : null)
let landing: (() => void) | null = null
/** Go somewhere by the plan. Near by it is a cut; farther off one is lifted out of the mountain and set down again, and so sees where the room lies. */
function travel(goal: Goal, change: () => void, then?: () => void) {
  const e = engine; if (!e) return
  go(goal, () => {
    const from = { x: e.visitor.pos.x, z: e.visitor.pos.z }, walking = get().phase === 'walk' && !e.eyes
    land(); walk(); change(); const to = { x: e.visitor.pos.x, z: e.visitor.pos.z }, far = Math.hypot(to.x - from.x, to.z - from.z)
    if (!walking || get().still || far < 34 || document.hidden || !e.clear(from, to)) { then?.(); return }
    const T = Math.min(3.4, 1.9 + far / 110), up = 34 + far * 0.28, V = e.camera.position.clone(), L = V.clone(); let t = 0
    const down = () => { if (!pending) cut(() => { land(); then?.() }) } // somewhere else chosen on the way: that is where one goes
    e.flight = zoneAt(to.x, to.z, e.visitor.pos.y); landing = down
    e.rig = (dt) => {
      t += dt; const k = Math.min(1, t / T), q = k * k * (3 - 2 * k), h = 54 + up * Math.sin(Math.PI * Math.min(1, 0.22 + q * 0.7)), x = from.x + (to.x - from.x) * q, z = from.z + (to.z - from.z) * q
      e.camera.position.set(x + 10 * (1 - q), h, z + 44 - 16 * q); e.camera.up.set(0, 1, 0); e.camera.lookAt(L.set(x + (to.x - x) * 0.35, 0, z + (to.z - z) * 0.35)); e.camera.updateMatrixWorld()
      if (t > T - 0.24 && landing === down) { landing = null; down() }
    }
  })
}
function land() { const e = engine; landing = null; if (page.aloft) setPage({ aloft: null }); if (e?.flight) { e.flight = null; e.rig = null; e.post.snap = true } }
/** Any key or press sets the visitor down at once. */
export function skipFlight() { if (!engine?.flight || page.aloft) return false; const f = landing; landing = null; f?.(); return true }

function walk() { const e = engine!; if (page.station) setPage({ station: null }); if (e.film.playing) e.film.stop(); if (get().phase === 'inspect') e.closePiece(); set({ phase: 'walk', caption: '' }) }

export interface Link { piece?: string; station?: string; zone?: ZoneId; at?: Pose; hour?: Hour; sky?: Weather }
/** `#object=<id>`, `#zone=<id>`, `#do=<station>` (printed QR labels and curators' links) and `?at=x,z,yaw,pitch&hour=gold`; a fifth number is the height of the floor, where it is not the one the plan means for the spot. */
export function readLink(): Link {
  const out: Link = {}, q = new URLSearchParams(location.search), h = new URLSearchParams(location.hash.replace(/^#\/?/, ''))
  const id = h.get('object') ?? h.get('piece') ?? q.get('piece'), z = h.get('zone') ?? q.get('room'), hr = q.get('hour')
  if (id) out.piece = id
  const act = h.get('do'); if (act && STATION_BY_ID[act]) out.station = act
  if (z && ZONES.some((k) => k.id === z)) out.zone = z as ZoneId
  for (const h of hoursOffered()) if (hr === h) out.hour = h
  const sky = q.get('sky'); if (sky === 'rain' || sky === 'storm') { const near = nearestSky(sky); if (near !== 'clear') out.sky = near }
  const at = (q.get('at') ?? '').split(',').map(Number)
  if (!out.piece && !out.zone && !out.station) out.at = readPose(at) ?? undefined
  // into a room that is closed, or to what is not offered now, no link leads
  if (out.station && !stationShown(out.station)) delete out.station
  if (anyClosed()) {
    if (out.zone && closed(out.zone)) delete out.zone
    if (out.at && closed(zoneAt(out.at[0], out.at[1], out.at[4]))) delete out.at
    const p = out.piece && get().pieces.find((q) => q.id === out.piece); if (p && placesOf(p, get().pieces).every((s) => closed(s.zone))) delete out.piece
  }
  return out
}
/**
 * While somebody still reads the opening page: the place where they are set down who skip the flight is tried out behind it, a few thousandths of a second at a time. Left to the flight, it was not done when
 * they skipped at once, and a machine without a graphics chip then kept them in the dark for half a minute. Nothing is fetched for it: it begins once the flight could, for then the Court is here.
 */
export function beforehand() {
  const e = engine; if (!e || getPrefs().still) return; let on = false
  const k = setInterval(() => { if (e !== engine || get().phase !== 'ready' || waiting || pending) return clearInterval(k); if (e.entering || !e.aired) return; if (!on) { on = true; e.aim(goalOf({ zone: 'court' })) } if (e.coming().ready) { clearInterval(k); e.aim(null) } }, 100)
}
export function enter({ arrival = true }: { arrival?: boolean } = {}) {
  const e = engine; if (!e) return; hurried = false
  const l = readLink(); if (l.hour) holdHour(l.hour)
  if (l.sky) setWeather(l.sky)
  if (l.at || l.piece || l.zone || l.station) return go(goalOf(l), () => { walk(); if (l.at) e.teleport(...l.at); else if (l.piece && get().pieces.some((p) => p.id === l.piece)) { standBefore(l.piece); e.openPiece(l.piece) } else if (l.station) standAt(l.station); else goRoom(l.zone ?? 'court') })
  // on a slow line one begins on foot, in the room that stands, and does not wait in the dark for the flight over all the others
  if (!arrival || getPrefs().still || !e.aired) return go(goalOf({ zone: 'cleft' }), () => { walk(); goRoom('cleft') })
  setPage({ film: 'arrival', paused: false }); e.film.play(Math.min(e.film.t, 4), Math.min(ARRIVED, filmEnd()))
  // while they fly, the place where they are set down who skip the flight is made ready: that took up to fifteen seconds after the press
  e.aim(goalOf({ zone: 'court' }), true, true); const k = setInterval(() => { if (e !== engine || page.film !== 'arrival' || waiting || e.coming().ready) clearInterval(k) }, 100)
}
/** So many milliseconds somebody who skips the flight waits for the Court; then they begin at the mouth of the Cleft, which has stood since before the doors opened. */
const SOON = 1200
/** The wait of whoever has skipped the flight. */
let landed: Wait | null = null
/** Whether "Enter" begins with the flight. */
export const airborne = () => !!engine?.aired
export function playFilm() { const e = engine; if (!e) return; cut(() => { walk(); setPage({ film: 'tour', paused: false, sheet: null }); e.film.hours = true; e.film.play(0, filmEnd()) }) }
/** Have a moment again, in its own light. The clock stays where the moment put it until the visitor chooses "Now". */
export function relive(id: MomentId) {
  const e = engine, m = MOMENTS.find((q) => q.id === id); if (!e || !m) return
  setPage({ sheet: null })
  if (id === 'arrival' && !getPrefs().still) return cut(() => { walk(); holdHour(m.hour); setPage({ film: 'arrival', paused: false }); e.film.hours = false; e.film.play(0, Math.min(ARRIVED, filmEnd())) })
  travel(m.at ? goalAt(m.at) : goalOf({ zone: id === 'rim' ? 'rim' : 'cleft' }), () => { holdHour(m.hour); if (id === 'pigeons') e.life?.settle(0); if (m.at) e.teleport(...m.at); else goRoom(id === 'rim' ? 'rim' : 'cleft') })
}
/** The studio's "play from here". */
export function playFrom(t: number) { const e = engine; if (!e) return; cut(() => { walk(); setPage({ film: 'tour', paused: false, sheet: null }); e.film.hours = true; e.film.play(Math.max(0, Math.min(t, filmEnd() - 1)), filmEnd()) }) }
export function leaveFilm() { const e = engine; if (!e?.film.playing || (landed && landed === waiting) /* pressed again: they are on the way */) return; const arrived = page.film === 'arrival'; if (arrived) { go(goalOf({ zone: 'court' }), () => { walk(); goRoom('court') }); const w = (landed = waiting); if (w) setTimeout(() => { if (waiting === w && e === engine) go(goalOf({ zone: 'cleft' }), () => { walk(); goRoom('cleft') }) }, SOON) } else cut(() => e.film.leave()) }
export function seekFilm(k: number) { if (engine?.film.playing) engine.film.t = Math.max(0, Math.min(filmEnd() - 0.2, k * filmEnd())) }

function goRoom(z: ZoneId) { engine!.visitor.goTo(z) }
/** "The Descent: closed at the moment". True when it is. */
export function shut(z: ZoneId): boolean { if (!closed(z)) return false; toast(tr().t('room.closed', { room: tr().room(z).name })); return true }
/** The keys belong to the museum again: true when the 3D view has them. Not while a sheet, a card or the opening page has them. */
export function toView() { const c = engine?.gl.domElement; if (!c || get().phase !== 'walk' || covered()) return false; c.focus({ preventScroll: true }); return true }
/** After a jump from the small map or the toolbar by keyboard the focus stayed there: arrows neither turned nor walked, and Enter jumped again. */
const handsFree = () => { if (document.activeElement?.closest('.ui-map, .ui-hud__actions')) toView() }
export function visitRoom(z: ZoneId) { if (shut(z)) return; travel(goalOf({ zone: z }), () => goRoom(z)); setPage({ sheet: null }); handsFree() }
/** A click on the map: to the very spot that was clicked, or as near to it as one can stand. Without a spot, to where one arrives in that room. */
export function visitOnMap(z: ZoneId, spot?: { x: number; y: number } | null, sheet: string = sheetOf(z)) {
  const e = engine; if (!e || !spot) return visitRoom(z); if (shut(z)) return
  const at = spotOn(MUSEUM, z, spot.x, spot.y, (x, w, f) => { const pool = poolAt(x, w, f); return sheetAt(x, w, f) === sheet && !closed(zoneAt(x, w, f)) && !(pool && pool.y - f > WADE) }, e.obstacles())
  if (at) visitSpot(at.x, at.z, lookFrom(MUSEUM, at, (e.visitor.yaw * 180) / Math.PI), 0, at.y); else visitRoom(z)
}
/** So deep, in metres, a map sets one down in water; who wants to swim walks in. */
const WADE = 0.6
/** A place with no room or work of its own. */
export function visitSpot(...at: Pose) { travel(goalAt(at), () => engine?.teleport(...at)); setPage({ sheet: null }); handsFree() }

/** The way up or down that E takes here. */
export function stairs(): 'up' | 'down' | null { const e = engine; return e && get().phase === 'walk' ? wayAt(e.visitor.pos, get().zone, !!nearest()) : null }
export function takeStairs() {
  const way = stairs(); if (!way || (way === 'up' && shut('rim'))) return
  go(goalOf({ zone: way === 'up' ? 'rim' : 'ring' }), () => {
    if (way === 'up') return goRoom('rim')
    const [x, z] = RIM.door, obs = engine!.obstacles()
    for (const [dx, dz] of [[0, 0], [-0.6, -0.4], [-1, -0.8], [-1.6, -1.2]]) if (walkable(x + dx, z + dz, 0, obs)) return engine!.teleport(x + dx, z + dz, 300, 0, groundY(x + dx, z + dz, 0))
    goRoom('ring')
  })
}

/** Stand in front of a work, as far back as its size asks for and the room allows. */
export function standBefore(id: string) { const f = workAt(id); if (f) face(...f) }
function workAt(id: string): [Pose | null, ZoneId] | null { const p = get().pieces.find((x) => x.id === id), at = p && placesOf(p, get().pieces), s = at && (at.find((q) => !closed(q.zone)) ?? at[0]); return p && s ? [beforeWork(engine!.obstacles(), s, p.height), s.zone] : null }
function stationAt(id: string): [Pose | null, ZoneId] | null { const s = STATION_BY_ID[id]; return s ? [beforeStation(engine!.obstacles(), id), s.zone] : null }
/** Where a link leads. */
export function goalOf(l: Link): Goal {
  if (l.at) return goalAt(l.at)
  const f = (l.piece && workAt(l.piece)) || (l.station && stationAt(l.station)); if (f) return goalAt(f[0] ?? arriveAt(f[1], engine?.obstacles()), f[1])
  const z = l.zone ?? 'court'; return goalAt(arriveAt(z, engine?.obstacles()), z)
}
/** Stand in front of a demonstration, a game or the market desk. */
function standAt(id: string) { const f = stationAt(id); if (f) face(...f) }
/** Stand there, or in the middle of the room if there is nowhere to stand before it. */
function face(at: Pose | null, zone: ZoneId) { if (at) engine!.teleport(...at); else goRoom(zone) }
export function visitPiece(id: string, open = false) { const at = workAt(id); if (at && shut(at[1])) return; travel(goalOf({ piece: id }), () => standBefore(id), open ? () => engine?.openPiece(id) : undefined); setPage({ sheet: null }); handsFree() }
/** One step of walking along with somebody: on foot when they are near and in sight, by a cut when they are not, or are on another floor. */
let jumped = 0
export function walkWith(to: { x: number; y: number; z: number }) {
  const e = engine, now = performance.now(); if (!e || get().phase !== 'walk' || covered() || page.station || page.guide) return // on a tour of one's own nobody else leads
  const v = e.visitor.pos, obs = e.obstacles(), step = alongside(v, to, obs, MUSEUM); if (step === 'here') return
  if (step) return e.visitor.walkTo(step)
  if (now - jumped < 4000 || waiting) return
  const at = beside(to, obs, MUSEUM); if (at) { jumped = now; return go(goalAt(at), () => { walk(); e.teleport(...at) }) }
}
/** "Take me there". */
export function visitStation(id: string) { const s = STATION_BY_ID[id]; if ((s && shut(s.zone)) || !stationShown(id)) return; travel(goalOf({ station: id }), () => standAt(id)); setPage({ sheet: null }); handsFree() }
/** Opens the work in front, or walks up to one that is farther off and opens it there. */
export function openPiece(id: string) { if (pressOf(id) === 'none') return; setPage({ station: null }); engine?.visitor.approach(id) }

/* ---- things to do */
const REACH = 2.4
/** The station the visitor stands at and is turned towards. */
export function stationHere(): Station | null {
  const e = engine; if (!e || get().phase !== 'walk') return null
  const { pos, yaw } = e.visitor; let best: Station | null = null, d0 = 1e9
  for (const s of stationsShown()) { const dx = s.x - pos.x, dz = s.z - pos.z, d = Math.hypot(dx, dz); if (d < s.r + REACH && d < d0 && s.zone === get().zone && !parted(pos, s) && (dx * Math.sin(yaw) - dz * Math.cos(yaw)) / d > 0.35) { best = s; d0 = d } }
  return best
}
/** Metres from the visitor to a station's edge. */
export const stationAway = (s: Station) => { const p = engine?.visitor.pos; return p ? Math.hypot(s.x - p.x, s.z - p.z) - s.r : 1e9 }
/** What Enter means here: the nearer of the station and the work in front. */
export function nearest(): { station: string } | { piece: string } | null {
  const w = get().near, over = engine?.visitor.aim, st = page.near ? STATION_BY_ID[page.near] : null, p = w ? get().pieces.find((x) => x.id === w && !x.held) : null, v = engine?.visitor.pos
  if (over?.k === 'station' && over.id === page.near) return { station: over.id }
  if (!st || (p && over?.k === 'work' && over.id === p.id)) return p ? { piece: p.id } : null // what the pointer is on comes before what merely stands near
  const s = p && engine?.stood(p.id)?.slot; if (!p || !s || !v) return { station: st.id }
  return Math.hypot(s.x - v.x, s.z - v.z) - s.r < stationAway(st) ? { piece: p.id } : { station: st.id }
}
export function openStation(id: string) { if (STATION_BY_ID[id] && stationShown(id) && get().phase === 'walk') { cue('inspect-open'); setPage({ station: id, sheet: null }) } }
export function closeStation() { if (page.station) { cue('inspect-close'); setPage({ station: null }) } }
let turning = 0
/** Turn, without hurry, to look at a point on the floor plan. */
export function turnTo(x: number, z: number, pitch = -0.12) {
  const e = engine; if (!e) return
  cancelAnimationFrame(turning); const v = e.visitor, y0 = v.yaw, p0 = v.pitch; let d = (Math.atan2(x - v.pos.x, -(z - v.pos.z)) - y0) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2
  if (get().still) { v.yaw = y0 + d; v.pitch = pitch; return }
  const t0 = performance.now(), run = () => { const k = Math.min(1, (performance.now() - t0) / 700), q = k * k * (3 - 2 * k); if (get().phase !== 'walk') return; v.yaw = y0 + d * q; v.pitch = p0 + (pitch - p0) * q; if (k < 1) turning = requestAnimationFrame(run) }
  run()
}
export const stopTurning = () => cancelAnimationFrame(turning)
/** The work one stands before, close to at once. */
export function lookClosely() { const id = get().near; if (!id || !engine) return; setPage({ sheet: null, station: null }); engine.openPiece(id); setPage({ closer: true }) }
export function closePiece() { engine?.closePiece() }
/** The works of one room in the order they stand, for "next" and "previous". */
export function neighbours(id: string): [Piece, Piece] | null {
  const all = onView(get().pieces), p = all.find((x) => x.id === id); if (!p) return null
  const z = engine?.stood(id)?.slot.zone ?? SLOT_BY_ID[p.slot].zone, room = all.filter((x) => placesOf(x, all).some((s) => s.zone === z)), i = room.indexOf(p)
  return room.length < 2 ? null : [room[(i + room.length - 1) % room.length], room[(i + 1) % room.length]]
}
export function setHour(h: Hour) { holdHour(h) }

/** Which works have a full-detail file (written by the export; the browser already has it from the renderer's own request). */
/** True while the scan's every triangle is still on its way; false once it is here, or where this device or work has none. */
export const detailComing = (id: string) => { const e = engine, q = e?.stood(id); return !!q && !q.full && e!.tier !== 'low' && !!e!.fullSize[q.piece.model.split('/').pop() ?? ''] }

/** The work one stands before: near, on the side one looks to, with no wall between. The nearer and the straighter ahead wins, as in the museum of clay. */
const eye = new Vector3(), dir = new Vector3()
export function facing(): string | null {
  const e = engine, c = e?.visitor.body?.c; if (!e || !c || get().phase !== 'walk') return null
  const v = e.visitor, works = [...e.placed.values()].filter((q) => pressOf(plainId(q.piece.id)) !== 'none').map((q) => ({ id: q.piece.id, slot: q.slot, height: q.piece.height, radius: q.radius }))
  const q = faced({ x: v.pos.x, z: v.pos.z, yaw: v.yaw }, get().zone, works, (o) => { eye.set(v.pos.x, v.pos.y + 1.66, v.pos.z); dir.set(o.slot.x, o.slot.y + o.height / 2, o.slot.z).sub(eye); const l = dir.length(); return c.cast(eye, dir.divideScalar(l), Math.max(0.1, l - o.radius - 0.2)) === Infinity })
  return q && plainId(q.id)
}

/* ---- taking something home */
export const save = (b: Blob, name: string) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000) }
/** The picture exactly as it is on the screen, at once; `sign` writes the museum's name in its corner. */
export function saveView(sign?: (c: HTMLCanvasElement) => Promise<HTMLCanvasElement>) {
  const e = engine; if (!e || page.photo) return
  const m = e.visitor.marks; if (m) { m.veiled = true; m.update(0) } e.frame(1e-4); const s = get(), done = (b: Blob | null) => { if (b) { save(b, `${SITE.fileStem}-${s.open ?? s.zone}.jpg`); toast(tr().t('photo.saved')) } else toast(tr().t('photo.unsaved')) }, blob = (c: HTMLCanvasElement) => c.toBlob(done, 'image/jpeg', 0.94)
  if (sign) void sign(e.canvas).then(blob, () => done(null)); else blob(e.canvas)
  dispatchEvent(new Event('stone-shot')); if (m) m.veiled = false
}
let shutter: AbortController | null = null, taken: Blob | null = null
/** The light tier's graphics cards are too slow to trace a picture. */
export const canPhotograph = () => !!engine && engine.tier !== 'low'
/** Holds the view and traces its light. On the light tier, and with a work open under the lamp, it saves the view as it is. */
export async function photograph() {
  const e = engine; if (!e || page.photo || pending) return
  if (!canPhotograph() || get().phase !== 'walk') return saveView()
  const stop = (shutter = new AbortController()), zone = get().zone, room = tr().room(zone).name
  setPage({ sheet: null, photo: { stage: 'preparing', k: 0, url: '', room, name: `${SITE.fileStem}-${zone}.png` } })
  const m = e.visitor.marks; e.visitor.halt(); m?.clear()
  try {
    const b = await e.photograph({ signal: stop.signal, type: 'image/png', onProgress: (k, ready) => { const now = getPage().photo; if (k > 0 && now && !stop.signal.aborted) setPage({ photo: { ...now, stage: ready ? 'tracing' : 'preparing', k } }) } })
    const now = getPage().photo
    if (stop.signal.aborted || engine !== e || !now) { if (engine === e) closePhoto(); return }
    taken = b; setPage({ photo: { ...now, stage: 'done', k: 1, url: URL.createObjectURL(b) } })
  } catch (x) {
    if (engine !== e) return
    closePhoto()
    const why = x instanceof Error ? x.message : String(x)
    if (stop.signal.aborted) return
    if (why === 'cancelled') toast(tr().t('photo.resized')) // the engine stops by itself when its picture changes size
    else { console.warn('photograph', x); toast(photoFailed(x)) }
  } finally { if (shutter === stop) shutter = null }
}
export function stopPhoto() { if (!shutter || !page.photo) return; shutter.abort(); setPage({ photo: { ...page.photo, stage: 'stopping' } }) }
export function closePhoto() { if (page.photo?.url) URL.revokeObjectURL(page.photo.url); taken = null; if (page.photo) setPage({ photo: null }) }
export function downloadPhoto() { if (taken && page.photo) save(taken, page.photo.name) }
/** The address of this spot, or of the work that is open. */
export function hereLink(): string {
  const e = engine; if (!e) return location.href
  const s = get(), v = e.visitor, deg = (r: number) => Math.round((r * 180) / Math.PI), u = new URL('/gallery', location.origin)
  if (!daylight().live) u.searchParams.set('hour', s.hour)
  if (s.rain) u.searchParams.set('sky', weatherOf(s))
  if (s.open) u.hash = `object=${encodeURIComponent(s.open)}`; else u.searchParams.set('at', written([v.pos.x, v.pos.z, ((deg(v.yaw) % 360) + 360) % 360, deg(v.pitch), v.pos.y]).map((n, i) => (i === 2 || i === 3 ? n : n.toFixed(1))).join(','))
  return u.href
}
export async function copyLink(href = hereLink()) { try { await navigator.clipboard.writeText(href); toast(tr().t('link.copied')) } catch { toast(href) } }
