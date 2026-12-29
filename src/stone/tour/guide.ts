/**
 * The guided tour on foot: leads the visitor from stop to stop, tells what is there, and goes on. Whoever takes a step of their own pauses
 * it; it waits until they ask it to go on, and then leads them back. The visitor's legs are asked through the same call a live guide's
 * group uses (Visitor.walkTo); the way is found by world/way.ts.
 */
import type { Engine } from '../engine/engine'
import { get, set } from '../engine/state'
import { passed } from '../engine/time'
import { tr } from '../i18n'
import { anyClosed, closed } from '../sutradhar/shown'
import { MUSEUM, zoneAt } from '../world/plan'
import type { Spot } from '../world/way'
import type { Quest } from '../engine/router'
import { getPrefs } from '../ui/prefs'
import { current, covered, getPage, go, goalAt, setPage, wish } from '../ui/session'
import { readOut } from '../ui/voice'
import { by, Lead } from './lead'
import { mainStops, placesFor, recordingAt, stayAt, staying, STOPS, wordsAt, type Place, type Stop } from './stops'

export interface Guide { i: number; n: number; stage: 'walk' | 'look' | 'done'; /** why it waits: asked to, or the visitor walked off */ held: 'asked' | 'strayed' | null; place: Place; /** seconds this stop lasts, for the bar */ stay: number }
/** Milliseconds of a frame for finding the way; how often the point ahead is moved; how near is there. */
const THINK = 4, EVERY = 0.12, THERE = 0.3
/** Farther than this from the stop, one has gone off by oneself. */
const DRIFT = 0.6
const around = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), RAD = Math.PI / 180

let places: Place[] = [], /** the walk one is on, or was on last */ walk: readonly Stop[] = STOPS, raf = 0, last = 0, search: Quest | null = null, /** the way to the next stop, looked for while this one is told */ early: Quest | null = null, lead: Lead | null = null, asked = 0, stuck = 0, tries = 0, seen: Spot = { x: 0, y: 0, z: 0 }
/** Being set down by a cut; the point last asked for; the head has turned to the stop; how long one has been here, and what is being said. */
let jumping = false, goal: Spot | null = null, turned = false, spent = 0, hush: (() => void) | null = null, talking = false, said = -1, off: (() => void) | null = null

const put = (g: Partial<Guide>) => { const was = getPage().guide; if (was) setPage({ guide: { ...was, ...g } }) }
const quiet = () => { hush?.(); hush = null; talking = false }
const drop = () => { for (const q of [search, early]) if (q) current()?.visitor.router?.drop(q); search = early = null; lead = null; goal = null }
export const guiding = () => !!getPage().guide

export function startGuide(from = 0, stops: readonly Stop[] = mainStops()) {
  const e = current(); if (!e?.visitor.body) return
  stopGuide(); walk = stops; places = placesFor(get().pieces, e.obstacles(), stops); if (!places.length) return
  const i = Math.max(0, Math.min(places.length - 1, from)), begin = () => {
    setPage({ sheet: null, station: null, guide: { i, n: places.length, stage: 'walk', held: null, place: places[i], stay: 9 } })
    const c = e.canvas, touch = () => { turned = true }; c.addEventListener('pointerdown', touch); off = () => c.removeEventListener('pointerdown', touch) // a hand on the picture: the head is the visitor's own
    last = performance.now(); raf = requestAnimationFrame(tick)
  }
  // the first stop is where the tour begins, wherever one was
  go(goalAt(places[i].pose, places[i].zone), () => { if (e.film.playing) e.film.stop(); if (get().phase === 'inspect') e.closePiece(); set({ phase: 'walk', caption: '' }); e.teleport(...places[i].pose); begin(); arrive() })
}
/** The same walk from its beginning. */
export const againGuide = () => startGuide(0, walk)
export function stopGuide() { cancelAnimationFrame(raf); raf = 0; off?.(); off = null; quiet(); const v = current()?.visitor; if (guiding() && getPage().guide!.stage === 'walk' && get().phase === 'walk') v?.halt(); drop(); jumping = false; if (guiding()) setPage({ guide: null }) }

/** To stop number `i`: on foot, or at once. */
function to(i: number, now = false) {
  const e = current(), p = places[i]; if (!e || !p) return
  const ready = early; early = null; quiet(); drop(); if (get().phase === 'inspect') e.closePiece(); setPage({ station: null }); put({ i, place: p, stage: 'walk', held: null }); tries = stuck = 0
  if (now || get().still || p.zone === 'rim' || get().zone === 'rim') jump(p); else { const b = e.visitor.body!.p; if (ready && Math.hypot(ready.from.x - b.x, ready.from.z - b.z) < 0.05 && Math.hypot(ready.to.x - p.pose[0], ready.to.z - p.pose[1]) < 0.01 && Math.abs(ready.to.y - p.pose[4]) < 0.01) { seen = { ...ready.from }; search = ready } else { if (ready) e.visitor.router?.drop(ready); look(e, p) } }
}
/** Whether a way leads through a room that is closed: then one is set down at the stop instead. */
function barred(from: Spot, path: readonly Spot[]): boolean {
  if (!anyClosed()) return false
  return path.some((b, i) => { const a = i ? path[i - 1] : from, n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.5) || 1; for (let k = 1; k <= n; k++) if (closed(zoneAt(a.x + ((b.x - a.x) * k) / n, a.z + ((b.z - a.z) * k) / n, a.y + ((b.y - a.y) * k) / n))) return true; return false })
}
const foot = (p: Place): Spot => ({ x: p.pose[0], y: p.pose[4], z: p.pose[1] })
function look(e: Engine, p: Place) { const b = e.visitor.body!.p; seen = { x: b.x, y: b.y, z: b.z }; search = e.visitor.router!.ask(seen, foot(p)) }
function jump(p: Place) { drop(); jumping = true; go(goalAt(p.pose, p.zone), () => { if (getPage().guide?.place !== p) return; current()?.teleport(...p.pose); jumping = false; arrive() }, () => { jumping = false; if (getPage().guide?.place === p) holdGuide() }) }
function arrive() { const g = getPage().guide; if (!g) return; drop(); turned = false; spent = 0; said = -1; const next = places[g.i + 1]; if (next) wish(goalAt(next.pose, next.zone)); put({ stage: 'look', stay: stayAt(g.place) || staying(wordsAt(g.place, get().pieces, tr()).text) }) }

export function nextStop() { const g = getPage().guide; if (!g) return; if (g.stage === 'walk' && !g.held) return jumping ? undefined : to(g.i, true); if (g.i < places.length - 1) to(g.i + 1); else done() }
export function lastStop() { const g = getPage().guide; if (g && g.i > 0) to(g.stage === 'done' ? g.i : g.i - 1) }
export function holdGuide() { const g = getPage().guide; if (!g || g.stage === 'done') return; if (g.held) return goOn(); quiet(); if (g.stage === 'walk') { current()?.visitor.halt(); drop() } put({ held: 'asked' }) }
/** From wherever one has got to. */
export function goOn() {
  const g = getPage().guide, e = current(); if (!g || !e) return
  const p = g.place, near = by(e.visitor.pos, foot(p), DRIFT, MUSEUM)
  if (g.stage === 'look' && near) { said = -1; put({ held: null }) } else to(g.i)
}
function stray() { quiet(); drop(); put({ held: 'strayed' }) }
function done() { quiet(); drop(); put({ stage: 'done', held: null }) }

/** Turns the head a little nearer to where it should look; says when it is there. */
function face(e: Engine, yaw: number, pitch: number, dt: number, k: number) {
  const v = e.visitor, dy = around(yaw - v.yaw), dp = pitch - v.pitch, q = 1 - Math.exp(-dt * k); v.look(dy * q, dp * q); return Math.abs(dy) < 0.03 && Math.abs(dp) < 0.03
}
function tick(t: number) {
  raf = requestAnimationFrame(tick); const e = current(), dt = passed((t - last) / 1000), g = getPage().guide; last = t
  if (!e || !g) return stopGuide()
  const s = get(), v = e.visitor, p = g.place, page = getPage(); if (s.phase === 'film' || s.phase === 'loading' || s.phase === 'ready') return stopGuide()
  // with a work, a demonstration, a map or a photograph open the tour waits, and goes on by itself afterwards
  if (s.phase === 'inspect' || page.station || page.shoot || covered()) { if (hush) { quiet(); said = -1 } if (g.stage === 'walk' && !g.held && !jumping) { v.halt(); goal = null; drop(); search = null } return }
  if (g.held || g.stage === 'done' || jumping) return
  const at = v.body!.p
  if (g.stage === 'walk') {
    if (v.stick.x || v.stick.y) return stray()
    if (search) { search.look(THINK); const r = search.way; if (r === undefined) return; search = null; if (!r?.whole || barred(seen, r.path)) return jump(p); lead = new Lead(v.router!.near, r.path); asked = 0; stuck = 0 }
    if (!lead) return look(e, p) // the page was in the way for a while: from here, then
    if (by(at, lead.end, THERE, MUSEUM)) return arrive()
    // the legs went elsewhere, or stood still because the visitor asked
    const to = v.going; if (goal && (!to || Math.abs(to.x - goal.x) + Math.abs(to.z - goal.z) > 0.01) && Math.hypot(at.x - goal.x, at.z - goal.z) > 0.2) return stray()
    asked -= dt; if (asked <= 0) { asked = EVERY; goal = lead.next(at); v.walkTo(goal) }
    stuck += dt; if (Math.hypot(at.x - seen.x, at.z - seen.z) > 0.25) { seen = { x: at.x, y: at.y, z: at.z }; stuck = 0 }
    if (stuck > 2.5) { v.halt(); drop(); if (tries++) return jump(p); return look(e, p) }
    if (goal && Math.hypot(goal.x - at.x, goal.z - at.z) > 0.8) face(e, Math.atan2(goal.x - at.x, -(goal.z - at.z)), -0.03, dt, 2)
    return
  }
  if (!by(at, foot(p), DRIFT, MUSEUM) && !e.flight) return stray()
  if (!turned) turned = get().still ? (face(e, p.pose[2] * RAD, p.pose[3] * RAD, 1, 99), true) : face(e, p.pose[2] * RAD, p.pose[3] * RAD, dt, 3.2)
  if (e.post.fade < 0.6) return // the eyes are still shut
  if (said !== g.i) { said = g.i; const w = wordsAt(p, s.pieces, tr()), q = p.piece && s.pieces.find((k) => k.id === p.piece); quiet(); if (getPrefs().voice && getPrefs().sound) { hush = readOut(recordingAt(p, tr().lang), `${w.title}. ${w.text}`, q ? tr().reads(q.text || q.title, q) : tr().lang, () => { talking = false; const until = getPage().guide!.stay - 1.6; spent = stayAt(p) ? Math.min(spent, until) : Math.max(spent, until) }); talking = !!hush } }
  const next = places[g.i + 1]; if (next && next.zone !== 'rim' && !get().still && spent > 1 && v.body!.onFloor && Math.hypot(v.body!.v.x, v.body!.v.z) < 0.01) { early ??= v.router!.ask(at, foot(next)); early.look(THINK / 2) }
  spent += dt; if (!talking && spent >= g.stay) { if (g.i < places.length - 1) to(g.i + 1); else done() }
}
/** The voice was turned on or off: say this stop again from its start, or fall silent. */
export function heed() { if (!getPrefs().voice || !getPrefs().sound) quiet(); else said = -1 }
