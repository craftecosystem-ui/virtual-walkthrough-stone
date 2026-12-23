'use client'
import { followClock, holdTime, useDaylight } from './daylight'
import { atHour, riseSet, sunHeight } from '../sky/sun'
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react'
import { set, useStone, type Hour } from '../engine/state'
import { useT, type Key } from '../i18n'
import { STATION_BY_ID } from '../world/plan'
import { MiniPlan } from './MiniPlan'
import { Keys } from './Frame'
import { onStamp, SEALS, stamp } from './passport'
import { MarkSign } from './PassportSheet'
import { findMark, foundMarks, onMarks } from '../games/marks'
import { MARKS } from '../world/marks'
import { onMoment } from '../engine/events'
import { setPrefs, usePrefs } from './prefs'
import { Seal } from './Seal'
import { canPhotograph, clock, current, facing, filmEnd, getPage, leaveFilm, nearest, onPage, openPiece, openStation, photograph, playFilm, seekFilm, setHour, setPage, stairs, stationHere, takeStairs } from './session'
import { useStamps } from './Todo'
import { enterHeadset } from '../xr/Headset'

export const usePage = () => useSyncExternalStore(onPage, getPage, getPage)

const CHIPS: { v: Hour; name: Key }[] = [{ v: 'day', name: 'hour.day' }, { v: 'gold', name: 'hour.gold' }, { v: 'night', name: 'hour.night' }]
const DX = (h: number) => 6 + (h / 24) * 188, DY = (el: number) => 52 - Math.max(-28, Math.min(90, el)) * 0.5
const clockText = (h: number) => `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.floor((h % 1) * 60)).padStart(2, '0')}`
/** Today's real sun over the visitor's own place. It moves with their clock; take hold of it to choose another time. */
export function HourDial() {
  const d = useDaylight(), name = useStone((s) => s.hour), svg = useRef<SVGSVGElement>(null), { t } = useT(), { lat, lon } = d.place, date = new Date(), day = date.toDateString()
  const curve = useMemo(() => { const at = new Date(day), pts = Array.from({ length: 97 }, (_, i) => `${DX(i / 4).toFixed(1)} ${DY(sunHeight(atHour(at, i / 4), lat, lon)).toFixed(1)}`); return { path: 'M' + pts.join('L'), ...riseSet(at, lat, lon) } }, [day, lat, lon])
  const el = sunHeight(atHour(date, d.hours), lat, lon), text = clockText(d.hours), held = useRef(false)
  const drag = (e: ReactPointerEvent) => { const r = svg.current!.getBoundingClientRect(); holdTime(Math.round((((e.clientX - r.left) / r.width) * 200 - 6) / 188 * 288) / 12) }
  const key = (e: ReactKeyboardEvent) => { const by = ({ ArrowRight: 0.25, ArrowUp: 0.25, ArrowLeft: -0.25, ArrowDown: -0.25, PageUp: 1, PageDown: -1 } as Record<string, number>)[e.key], to = by ? d.hours + by : e.key === 'Home' ? curve.rise : e.key === 'End' ? curve.set : null; if (to === null) return; e.preventDefault(); e.stopPropagation(); holdTime((to + 24) % 24) }
  return (
    <div className="st-hour" data-ui data-hour={name} role="group" aria-label={t('hour.label')}>
      <p className="st-hour__now"><b>{text}</b><span>{d.live ? (d.place.exact ? t('hour.here') : d.place.name ? t('hour.near', { place: d.place.name }) : t('hour.yours')) : t('hour.chosen')}</span></p>
      <svg ref={svg} viewBox="0 0 200 74" role="slider" tabIndex={0} aria-label={t('hour.sun')} aria-valuemin={0} aria-valuemax={24} aria-valuenow={Math.round(d.hours * 100) / 100} aria-valuetext={text} onKeyDown={key}
        onPointerDown={(e) => { held.current = true; e.currentTarget.setPointerCapture(e.pointerId); drag(e) }} onPointerMove={(e) => { if (held.current) drag(e) }} onPointerUp={() => { held.current = false }} onPointerCancel={() => { held.current = false }}>
        <path d={curve.path} /><line x1="6" x2="194" y1="52" y2="52" />{[curve.rise, curve.set].map((h, i) => h !== null && <path key={i} className="st-hour__tick" d={`M${DX(h)} 49v6`} />)}
        <circle cx={DX(d.hours)} cy={DY(el)} r="6" data-down={el < -0.8 || undefined} />
      </svg>
      <div><button type="button" aria-pressed={d.live} onClick={followClock}>{t('hour.now')}</button>{CHIPS.map((q) => <button key={q.v} type="button" aria-pressed={d.fixed === q.v} onClick={() => setHour(q.v)}>{t(q.name)}</button>)}</div>
    </div>
  )
}

/** The room's name as you come into it. */
function RoomName() {
  const id = useStone((s) => s.zone), z = useT().room(id)
  return <div className="st-where" key={id} role="status"><p className="st-where__name">{z.name}</p><p className="st-where__line">{z.line}</p></div>
}

const VERB = { making: 'near.watch', game: 'near.play', market: 'near.browse' } as const
/** What stands in front of you, a work or something to do, and the way to open it. */
function Label() {
  const id = useStone((s) => s.near), p = useStone((s) => s.pieces.find((x) => x.id === s.near)), { labels } = usePrefs(), { near } = usePage(), { t, station } = useT()
  useEffect(() => { // for keys and touch there is no pointer to say what is meant: take what is faced
    let keys = matchMedia('(pointer: coarse)').matches
    const k = () => { keys = true }, m = (e: PointerEvent) => { if (e.pointerType === 'mouse' && (e.movementX || e.movementY)) keys = false }
    addEventListener('keydown', k); addEventListener('pointermove', m)
    const tick = setInterval(() => { if (keys) set({ near: facing() }); const at = stationHere()?.id ?? null; if (at !== getPage().near) setPage({ near: at }) }, 180)
    return () => { removeEventListener('keydown', k); removeEventListener('pointermove', m); clearInterval(tick); setPage({ near: null }) }
  }, [])
  const what = nearest(), s = what && 'station' in what && near ? STATION_BY_ID[near] : null
  if (s) { const w = station(s.id); return (
    <div className="st-label st-label--do" data-ui role="status" key={s.id}>
      <button type="button" aria-keyshortcuts="Enter" onClick={() => openStation(s.id)}><b>{w.name}</b><small>{w.line}</small><em>{t(VERB[s.kind])}<kbd>Enter</kbd></em></button>
    </div>) }
  if (!labels || !p || p.held) return <div role="status" className="st-vh" />
  return (
    <div className="st-label" data-ui role="status" key={id}>
      <button type="button" aria-keyshortcuts="Enter" onClick={() => openPiece(p.id)}><b>{p.title}</b>{(p.place || p.date) && <small>{[p.place, p.date].filter(Boolean).join(', ')}</small>}<em>{t('near.look')}</em></button>
    </div>
  )
}

/** The way up to the rim and down again. */
function Stairs() {
  const [way, setWay] = useState<'up' | 'down' | null>(null), { t } = useT()
  useEffect(() => { const k = setInterval(() => setWay(stairs()), 200); return () => clearInterval(k) }, [])
  return <div role="status" className="st-stairs" data-ui>{way && <button type="button" className="st-btn st-btn--lit" aria-keyshortcuts="E" onClick={takeStairs}>{t(way === 'up' ? 'stairs.up' : 'stairs.down')}<kbd>E</kbd></button>}</div>
}

/** The mark in the middle of the view while the mouse turns the head, and how to get the pointer back. */
function Aim() {
  const on = useStone((s) => s.locked), hit = useStone((s) => !!s.near), { near } = usePage(), { t } = useT()
  return on ? <><i className="st-aim" aria-hidden="true" data-hit={hit || near ? '' : undefined} /><p className="st-free"><Keys text={t('look.free')} /></p></> : null
}
/** Shown in the water: the keys that matter there. */
function Swim() {
  const wet = useStone((s) => s.wet === 'swim' || s.wet === 'under'), { t } = useT(), [touch] = useState(() => matchMedia('(pointer: coarse)').matches)
  return wet && !touch ? <p className="st-first" role="status"><Keys text={t('swim.hint')} /></p> : null
}
/** Jump, and up in the water; for touch. */
function Hop() {
  const { t } = useT(), put = (on: boolean) => { const v = current()?.visitor; if (v) v.hop = on }
  useEffect(() => () => { const v = current()?.visitor; if (v) v.hop = false }, [])
  return <button type="button" className="st-hop" data-ui onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); put(true) }} onPointerUp={() => put(false)} onPointerCancel={() => put(false)} onContextMenu={(e) => e.preventDefault()}>{t('jump.button')}</button>
}
/** A thumb stick, for touch only. */
function Stick() {
  const ref = useRef<HTMLDivElement>(null), [k, setK] = useState({ x: 0, y: 0 }), id = useRef(-1)
  const put = (x: number, y: number) => { setK({ x, y }); const v = current()?.visitor; if (v) { v.stick.x = x; v.stick.y = y } }
  const at = (e: React.PointerEvent) => { const r = ref.current!.getBoundingClientRect(), R = r.width / 2, x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R, l = Math.max(1, Math.hypot(x, y)); put(x / l, y / l) }
  useEffect(() => () => { const v = current()?.visitor; if (v) v.stick.x = v.stick.y = 0 }, [])
  return (
    <div ref={ref} className="st-stick" aria-hidden="true" onPointerDown={(e) => { id.current = e.pointerId; ref.current!.setPointerCapture(e.pointerId); at(e) }} onPointerMove={(e) => { if (e.pointerId === id.current) at(e) }} onPointerUp={() => { id.current = -1; put(0, 0) }} onPointerCancel={() => { id.current = -1; put(0, 0) }}>
      <i style={{ transform: `translate(${k.x * 30}px, ${k.y * 30}px)` }} />
    </div>
  )
}

function FirstSteps() {
  const { seen } = usePrefs(), [touch] = useState(() => matchMedia('(pointer: coarse)').matches), { t } = useT()
  useEffect(() => { if (seen) return; const k = setTimeout(() => setPrefs({ seen: true }), 14000); return () => clearTimeout(k) }, [seen])
  if (seen) return null
  return <p className="st-first" role="status">{t(touch ? 'first.touch' : 'first.mouse')}</p>
}

/** A room's seal is cut once the visitor has stood in it for a few seconds, on foot. */
function RoomSeals() {
  const zone = useStone((s) => s.zone), on = useStone((s) => s.phase === 'walk' || s.phase === 'inspect')
  useEffect(() => { if (!on) return; const k = setTimeout(() => stamp(zone), 4000); return () => clearTimeout(k) }, [zone, on])
  return null
}
/** Masons' marks: a word when one is close, and how many there are once one is found. */
export function MarkFinds() {
  const [got, setGot] = useState<{ n: number; id: string } | null>(null), [close, setClose] = useState(false), { t } = useT(), walking = useStone((s) => s.phase === 'walk')
  useEffect(() => { const m = current()?.marks; if (m) m.found = foundMarks(); return onMarks(() => { const w = current()?.marks; if (w && !foundMarks().length) w.found = [] }) }, [walking])
  useEffect(() => onMoment((m) => { if (m.k === 'mark' && findMark(m.id)) setGot({ n: foundMarks().length, id: m.id }) }), [])
  useEffect(() => { if (!got) return; const k = setTimeout(() => setGot(null), 5200); return () => clearTimeout(k) }, [got])
  useEffect(() => { if (!walking) return; const k = setInterval(() => setClose((current()?.marks?.near ?? Infinity) < 9), 400); return () => { clearInterval(k); setClose(false) } }, [walking])
  const mark = got && MARKS.find((m) => m.id === got.id)
  return <div className="st-markline" role="status">{mark ? <p key={mark.id}><MarkSign lines={mark.lines} /><span>{got.n === MARKS.length ? t('mark.all') : t('mark.found', { n: got.n, all: MARKS.length })}</span></p> : close && walking ? <p className="st-markline__near">{t('mark.near')}</p> : null}</div>
}
/** The seal just cut, for a moment, out of the way. One at a time. */
export function NewSeal() {
  const [ids, setIds] = useState<string[]>([]), { t, room, station } = useT(), id = ids[0]
  useEffect(() => onStamp((n) => setIds((q) => [...q, n])), [])
  useEffect(() => { if (!id) return; const k = setTimeout(() => setIds((q) => q.slice(1)), 4600); return () => clearTimeout(k) }, [id])
  const s = id ? SEALS.find((q) => q.id === id) : null
  return <div className="st-newseal" role="status">{s && <p key={id}><Seal id={s.id} /><span>{t('pass.new', { name: s.room ? room(s.room.id).name : station(s.id).name })}</span></p>}</div>
}

export function Hud({ touch, hush, headset }: { touch: boolean; hush: boolean; headset: boolean }) {
  const phase = useStone((s) => s.phase), prefs = usePrefs(), { station } = usePage(), { t } = useT(), n = Object.keys(useStamps()).length
  return (
    <>
      {phase === 'walk' && <RoomName />}
      <nav className="st-bar" data-ui aria-label={t('bar.label')}>
        <button type="button" className="st-btn" aria-keyshortcuts="M" onClick={() => setPage({ sheet: 'map' })}>{t('bar.plan')}</button>
        <button type="button" className="st-btn" aria-keyshortcuts="L" onClick={() => setPage({ sheet: 'works' })}>{t('bar.works')}</button>
        <button type="button" className="st-btn" aria-keyshortcuts="T" onClick={() => setPage({ sheet: 'todo' })}>{t('bar.todo')}</button>
        <button type="button" className="st-btn" aria-keyshortcuts="K" aria-label={`${t('bar.passport')}. ${t('pass.count', { n, all: SEALS.length })}`} onClick={() => setPage({ sheet: 'passport' })}>{t('bar.passport')}</button>
        <button type="button" className="st-btn st-bar__wide" onClick={playFilm}>{t('bar.film')}</button>
        {canPhotograph() && <button type="button" className="st-btn st-bar__wide" aria-keyshortcuts="P" onClick={() => void photograph()}>{t('bar.photo')}</button>}
        {!hush && <button type="button" className="st-btn st-bar__wide" aria-pressed={prefs.sound} onClick={() => setPrefs({ sound: !prefs.sound })}>{t('bar.sound')}</button>}
        <button type="button" className="st-btn" aria-keyshortcuts="H" onClick={() => setPage({ sheet: 'options' })}>{t('bar.more')}</button>
        {headset && <button type="button" className="st-btn st-btn--lit st-bar__wide" onClick={() => void enterHeadset()}>{t('vr.enter')}</button>}
      </nav>
      {phase === 'walk' && <><div className="st-foot" hidden={!!station}><FirstSteps /><Swim /><Stairs /><Label /></div><HourDial />{touch ? <><Stick /><Hop /></> : <Aim />}{prefs.plan && !station && <MiniPlan />}</>}
      {!hush && <><RoomSeals /><MarkFinds /></>}
    </>
  )
}

export function FilmBar() {
  const line = useStone((s) => s.caption), at = useStone((s) => Math.round(s.filmT * filmEnd())), { captions } = usePrefs(), { film, paused } = usePage(), w = useT(), { t } = w, say = line && w.say(line)
  return (
    <>
      <div className="st-film" data-ui>
        {film === 'tour' && <><button type="button" className="st-btn" onClick={() => setPage({ paused: !paused })}>{t(paused ? 'film.play' : 'film.pause')}</button>
          <input type="range" min={0} max={Math.round(filmEnd())} value={at} aria-label={t('film.place')} aria-valuetext={t('film.time', { at: clock(at), end: clock(filmEnd()) })} onChange={(e) => seekFilm(+e.target.value / filmEnd())} /><span aria-hidden="true">{clock(at)}</span></>}
        <button type="button" className="st-btn" onClick={leaveFilm}>{t(film === 'arrival' ? 'film.skip' : 'film.walk')}</button>
      </div>
      <p className={captions ? 'st-caption' : 'st-vh'} aria-live="polite">{say && <span key={say}>{say}</span>}</p>
    </>
  )
}
