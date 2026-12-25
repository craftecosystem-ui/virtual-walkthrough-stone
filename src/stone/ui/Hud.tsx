'use client'
/** What lies over the rooms: the name of the room, the toolbar, the invitation to look closer, the hints and the controls for thumbs. The layout is that of the museum of clay. */
import { useEffect, useRef, useState, useSyncExternalStore, type PointerEvent as ReactPointerEvent } from 'react'
import { buzz } from '../engine/buzz'
import { set, useStone } from '../engine/state'
import { useT } from '../i18n'
import { setting } from '../sutradhar/lines'
import { offered, pressOf } from '../sutradhar/shown'
import { skyOffered } from './daylight'
import { STATION_BY_ID } from '../world/plan'
import { MARKS } from '../world/marks'
import { onMoment } from '../engine/events'
import { findMark, foundMarks, onMarks } from '../games/marks'
import { IconCamera, IconClose, IconFullscreen, IconFullscreenExit, IconHelp, IconInfo, IconMap, IconMore, IconReset, IconSoundOff, IconSoundOn, IconTour } from './icons'
import { useClearOfJump, useHintHeight, useNameBox } from './column'
import { Keys } from './Frame'
import { planShown } from './Map'
import { AccountMenu, AtmosphereMenu, LanguageMenu, QualityMenu } from './Menus'
import { onStamp, SEALS, stamp } from './passport'
import { MarkSign } from './PassportSheet'
import { setPrefs, usePrefs } from './prefs'
import { Seal } from './Seal'
import { current, facing, getPage, leaveFilm, modal, nearest, onPage, openPiece, openStation, playFilm, setPage, stairs, stationHere, takeStairs, visitRoom } from './session'
import { IconFilm, IconMouse, IconPanel, IconPassport, IconPeople, IconStairs, IconTodo, IconVR } from './stoneIcons'
import { enterHeadset } from '../xr/Headset'
import { startGuide, stopGuide } from '../tour/guide'

export const usePage = () => useSyncExternalStore(onPage, getPage, getPage)
export const coarse = () => matchMedia('(pointer: coarse)').matches

/** The room's name and its line: the one place where the museum's own letters are used. */
function RoomName() {
  const id = useStone((s) => s.zone), z = useT().room(id), ref = useRef<HTMLDivElement>(null); useNameBox(ref)
  return <div ref={ref} className="ui-hud__title st-where" role="status"><p className="st-where__name" key={id}>{z.name}</p><p className="st-where__line" key={id + '-line'}>{z.line}</p></div>
}

function useFullscreen() {
  const [can] = useState(() => !!document.documentElement.requestFullscreen && document.fullscreenEnabled !== false), [on, setOn] = useState(() => !!document.fullscreenElement)
  useEffect(() => { const f = () => setOn(!!document.fullscreenElement); document.addEventListener('fullscreenchange', f); return () => document.removeEventListener('fullscreenchange', f) }, [])
  return { can, on, turn: () => { if (document.fullscreenElement) void document.exitFullscreen().catch(() => {}); else void document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}) } }
}
/** On a phone the bar keeps four buttons; the rest fold under the last of them. */
function useFold() {
  const [open, setOpen] = useState(false), ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const down = (e: PointerEvent) => { const nav = ref.current?.closest('nav'); if (nav && !nav.contains(e.target as Node)) setOpen(false) }, key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    addEventListener('pointerdown', down, true); addEventListener('keydown', key)
    return () => { removeEventListener('pointerdown', down, true); removeEventListener('keydown', key) }
  }, [open])
  return { open, setOpen, ref }
}
/** What stands within reach, looked for a few times a second. */
function useReach() {
  const [way, setWay] = useState<'up' | 'down' | null>(null)
  useEffect(() => { // what the mouse is on, or else what one stands before; walking by keys or by thumb, always the latter
    let keys = coarse()
    const k = () => { keys = true }, m = (e: PointerEvent) => { if (e.pointerType === 'mouse' && (e.movementX || e.movementY)) keys = false }
    addEventListener('keydown', k); addEventListener('pointermove', m)
    const tick = setInterval(() => { set({ near: (keys ? null : current()?.visitor.over) ?? facing() }); const at = stationHere()?.id ?? null; if (at !== getPage().near) setPage({ near: at }); setWay(stairs()) }, 180)
    return () => { removeEventListener('keydown', k); removeEventListener('pointermove', m); clearInterval(tick); setPage({ near: null }) }
  }, [])
  return way
}

export function Hud({ hush, company }: { hush: boolean; company: boolean }) {
  const phase = useStone((s) => s.phase), prefs = usePrefs(), { sheet, guide } = usePage(), { t } = useT(), fold = useFold(), fs = useFullscreen(), way = useReach()
  const held = useStone((s) => s.held), [mouse] = useState(() => matchMedia('(pointer: fine)').matches && 'requestPointerLock' in Element.prototype)
  const filming = phase === 'film', map = planShown(prefs.plan)
  const sound = <>{prefs.sound ? <IconSoundOn /> : <IconSoundOff />}</>, soundName = t(prefs.sound ? 'hud.soundMute' : 'hud.soundPlay'), turnSound = () => setPrefs({ sound: !prefs.sound }), turnMap = () => setPrefs({ plan: !map })
  return (
    <div className="ui-hud is-visible">
      {!filming && <RoomName />}
      <div className="ui-hud__right">
        <AccountMenu />
        <nav className="ui-hud__actions ui-panel ui-interactive" aria-label={t('hud.controls')}>
          {(guide || offered('guide')) && <button type="button" className="ui-icon-btn ui-hud__primary" aria-label={t(guide ? 'walk.end' : 'walk.start')} data-tip={t(guide ? 'walk.end' : 'walk.start')} aria-pressed={!!guide} onClick={() => (guide ? stopGuide() : startGuide())}><IconTour /></button>}
          {setting('map', 'side') && <button type="button" className="ui-icon-btn ui-hud__primary" data-panel aria-label={t('panel.title')} data-tip={t('panel.tip')} aria-haspopup="dialog" aria-expanded={!!sheet && !modal(sheet)} onClick={() => setPage({ sheet: sheet && !modal(sheet) ? null : 'menu' })}><IconPanel /></button>}
          <button type="button" className="ui-icon-btn ui-hud__primary ui-hud__phone-only" aria-label={t(map ? 'hud.mapHide' : 'hud.mapShow')} aria-pressed={map} onClick={turnMap}><IconMap /></button>
          {!hush && <button type="button" className="ui-icon-btn ui-hud__primary ui-hud__phone-only" aria-label={soundName} aria-pressed={prefs.sound} onClick={turnSound}>{sound}</button>}
          <button type="button" className="ui-icon-btn ui-hud__primary ui-hud__phone-only" aria-label={t(fold.open ? 'hud.less' : 'hud.more')} aria-expanded={fold.open} onClick={() => fold.setOpen(!fold.open)}><IconMore /></button>
          <div ref={fold.ref} className={`ui-hud__fold${fold.open ? ' is-open' : ''}`}>
            {(filming || offered('film')) && <button type="button" className="ui-icon-btn" aria-label={t(filming ? 'hud.filmEnd' : 'hud.film')} data-tip={t(filming ? 'hud.filmEnd' : 'hud.film')} aria-pressed={filming} onClick={() => (filming ? leaveFilm() : playFilm())}><IconFilm /></button>}
            {way && <button type="button" className="ui-icon-btn" aria-label={t(way === 'up' ? 'stairs.up' : 'stairs.down')} data-tip={`${t(way === 'up' ? 'stairs.up' : 'stairs.down')} · E`} onClick={takeStairs}><IconStairs down={way === 'down'} /></button>}
            {!hush && offered('passport') && <button type="button" className="ui-icon-btn" aria-label={t('pass.title')} data-tip={`${t('pass.title')} · K`} aria-keyshortcuts="K" aria-haspopup="dialog" onClick={() => setPage({ sheet: 'passport' })}><IconPassport /></button>}
            {company && <button type="button" className="ui-icon-btn" aria-label={t('live.title')} data-tip={t('live.title')} aria-haspopup="dialog" onClick={() => setPage({ sheet: 'live' })}><IconPeople /></button>}
            <button type="button" className="ui-icon-btn" aria-label={t('vr.enter')} data-tip={t('vr.enter')} onClick={() => void enterHeadset()}><IconVR /></button>
            {mouse && <button type="button" className="ui-icon-btn" aria-label={t('hud.mouseLook')} data-tip={`${t('hud.mouseLook')} · V`} aria-keyshortcuts="V" aria-pressed={held} onClick={() => current()?.visitor.hold(!held)}><IconMouse /></button>}
            {skyOffered() && <AtmosphereMenu />}
            {offered('photo') && <button type="button" className="ui-icon-btn" aria-label={t('hud.photo')} data-tip={t('hud.photo')} aria-keyshortcuts="P" onClick={() => setPage({ shoot: true, sheet: null })}><IconCamera /></button>}
            <button type="button" className="ui-icon-btn" aria-label={t('hud.help')} data-tip={t('hud.help')} aria-keyshortcuts="H" aria-pressed={sheet === 'options'} onClick={() => setPage({ sheet: 'options' })}><IconHelp /></button>
            {!hush && <button type="button" className="ui-icon-btn ui-hud__wide-only" aria-label={soundName} data-tip={t(prefs.sound ? 'hud.soundOn' : 'hud.soundOff')} aria-pressed={prefs.sound} onClick={turnSound}>{sound}</button>}
            {fs.can && <button type="button" className="ui-icon-btn" aria-label={t(fs.on ? 'hud.fullscreenExit' : 'hud.fullscreen')} data-tip={t(fs.on ? 'hud.fullscreenExit' : 'hud.fullscreen')} aria-pressed={fs.on} onClick={fs.turn}>{fs.on ? <IconFullscreenExit /> : <IconFullscreen />}</button>}
            <button type="button" className="ui-icon-btn" aria-label={t('hud.reset')} data-tip={t('hud.reset')} onClick={() => visitRoom('cleft')}><IconReset /></button>
            <button type="button" className="ui-icon-btn ui-hud__wide-only" aria-label={t(map ? 'hud.mapHide' : 'hud.mapShow')} data-tip={`${t('map.button')} · M`} aria-keyshortcuts="M" aria-pressed={map} onClick={turnMap}><IconMap /></button>
            <LanguageMenu />
            <span className="ui-hud__sep" aria-hidden="true" />
            <QualityMenu />
          </div>
        </nav>
      </div>
    </div>
  )
}

const VERB = { making: 'near.watch', game: 'near.play', market: 'near.browse' } as const
/** The pill at the bottom: what stands in front of one, and how to open it. */
export function Prompt() {
  const p = useStone((s) => s.pieces.find((x) => x.id === s.near)), { labels } = usePrefs(), { near } = usePage(), { t, station, work } = useT(), [touch] = useState(coarse), [way, setWay] = useState<'up' | 'down' | null>(null)
  useEffect(() => { const k = setInterval(() => setWay(stairs()), 200); return () => clearInterval(k) }, [])
  const what = nearest(), s = what && 'station' in what && near ? STATION_BY_ID[near] : null
  const show = way ? { title: t(way === 'up' ? 'stairs.up' : 'stairs.down'), act: null, icon: <IconStairs down={way === 'down'} />, go: takeStairs }
    : s ? { title: station(s.id).name, act: t(VERB[s.kind]), icon: <IconTodo />, go: () => openStation(s.id) }
      : labels && p && !p.held && pressOf(p.id) !== 'none' ? { title: work(p).title, act: touch ? t('prompt.tap') : null, icon: <IconInfo />, go: () => openPiece(p.id) } : null
  const ref = useRef<HTMLButtonElement>(null); useClearOfJump(ref, !!show)
  return (
    <div role="status" className="st-prompt">{show && <button ref={ref} type="button" className="ui-prompt ui-panel is-visible" aria-keyshortcuts={way ? 'E' : 'E Enter'} onClick={show.go}>
      <span className="ui-prompt__mark" aria-hidden="true">{show.icon}</span><span className="ui-prompt__title">{show.title}</span>
      {(show.act || !touch) && <><span className="ui-prompt__sep" aria-hidden="true">·</span><span className="ui-prompt__action">{show.act ? <>{show.act}{!touch && <kbd className="ui-kbd">E</kbd>}</> : <Keys text={t(way ? 'prompt.key' : 'prompt.press')} />}</span></>}
    </button>}</div>
  )
}

/** A strip that says how to move, once; then only what a moment calls for, in the water. */
export function Hint() {
  const { seen } = usePrefs(), wet = useStone((s) => s.wet === 'swim' || s.wet === 'under'), { t } = useT(), [touch] = useState(coarse), [first, setFirst] = useState(false)
  useEffect(() => { if (seen || first) return; const a = setTimeout(() => setFirst(true), 1300); return () => clearTimeout(a) }, [seen, first])
  const line = touch ? null : wet ? t('swim.hint') : null, start = !seen && first && !line && setting('map', 'hints')
  const items: [string, string, boolean][] = touch ? [[t('help.drag'), t('hint.look'), false], [t('hint.tapFloor'), t('hint.there'), false], [t('help.joystick'), t('hint.walk'), false], [t('hint.tapWork'), t('hint.work'), false]] : [[t('help.drag'), t('hint.look'), false], [t('hint.clickFloor'), t('hint.there'), false], ['W A S D', t('hint.walk'), true], [t('hint.clickWork'), t('hint.work'), false], ['H', t('hint.help'), true]]
  const ref = useRef<HTMLDivElement>(null), left = useRef(12700); useHintHeight(ref, !!(line || start))
  // only the time it can be read is counted: not while a room on its way or an open list covers it, and a picture that takes long counts as half a second
  useEffect(() => {
    if (!start) return
    let last = performance.now()
    const k = setInterval(() => { const now = performance.now(), dt = Math.min(500, now - last); last = now; if (document.hidden || !ref.current || getComputedStyle(ref.current).visibility === 'hidden') return; if ((left.current -= dt) <= 0) setPrefs({ seen: true }) }, 250)
    return () => clearInterval(k)
  }, [start])
  return (
    <div ref={ref} className={`ui-hint ui-panel${line || start ? ' is-visible' : ''}`} role="status" aria-hidden={!(line || start) || undefined}>
      <div className="ui-hint__items">{line ? <span><Keys text={line} /></span> : start && items.map(([k, v, key]) => <span key={k}>{key ? <kbd className="ui-kbd">{k}</kbd> : <strong>{k}</strong>}{v}</span>)}</div>
      {start && <button type="button" className="ui-icon-btn" aria-label={t('hint.dismiss')} onClick={() => setPrefs({ seen: true })}><IconClose /></button>}
    </div>
  )
}

/** Jump, and up in the water; for touch. */
export function Hop() {
  const { t } = useT(), wet = useStone((s) => s.wet === 'swim' || s.wet === 'under'), put = (on: boolean) => { const v = current()?.visitor; if (v) v.hop = on }
  useEffect(() => () => { const v = current()?.visitor; if (v) v.hop = false }, [])
  if (!wet && !setting('walking', 'jump')) return null
  return <button type="button" className="st-hop" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); put(true) }} onPointerUp={() => put(false)} onPointerCancel={() => put(false)} onContextMenu={(e) => e.preventDefault()}>{t('jump.button')}</button>
}
/** A thumb stick, for touch only. */
export function Stick() {
  const ref = useRef<HTMLDivElement>(null), knob = useRef<HTMLDivElement>(null), id = useRef(-1), fast = useRef(false), [active, setActive] = useState(false)
  const put = (x: number, y: number) => { const v = current()?.visitor; if (v) { v.stick.x = x; v.stick.y = y } }
  const at = (e: ReactPointerEvent) => {
    const r = ref.current!.getBoundingClientRect(), R = (r.width / 2) * 0.62; let x = (e.clientX - r.left - r.width / 2) / R, y = (e.clientY - r.top - r.height / 2) / R; const l = Math.max(1, Math.hypot(x, y)); x /= l; y /= l
    if (knob.current) knob.current.style.transform = `translate(${x * R}px, ${y * R}px)`
    const m = Math.hypot(x, y), k = m < 0.08 ? 0 : (m - 0.08) / 0.92 / m; put(x * k, y * k); if (m > 0.97 !== fast.current) { fast.current = m > 0.97; if (fast.current) buzz('run') } // the edge of the ring is where one starts to run
  }
  const stop = () => { id.current = -1; fast.current = false; put(0, 0); if (knob.current) knob.current.style.transform = ''; setActive(false) }
  useEffect(() => () => { const v = current()?.visitor; if (v) v.stick.x = v.stick.y = 0 }, [])
  return (
    <div ref={ref} className={`ui-joy ui-interactive${active ? ' is-active' : ''}`} aria-hidden="true" onContextMenu={(e) => e.preventDefault()} onPointerDown={(e) => { if (id.current !== -1) return; id.current = e.pointerId; ref.current!.setPointerCapture(e.pointerId); setActive(true); at(e) }} onPointerMove={(e) => { if (e.pointerId === id.current) at(e) }} onPointerUp={stop} onPointerCancel={stop}>
      <div className="ui-joy__base" /><div className="ui-joy__knob" ref={knob} />
    </div>
  )
}

/** A room's seal is cut once the visitor has stood in it for a few seconds, on foot. */
export function RoomSeals() {
  const { aloft } = usePage(), zone = useStone((s) => s.zone), on = useStone((s) => s.phase === 'walk' || s.phase === 'inspect') && !aloft // seen from the air is not having been there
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
  useEffect(() => onStamp((n) => { buzz('seal'); setIds((q) => [...q, n]) }), [])
  useEffect(() => { if (!id) return; const k = setTimeout(() => setIds((q) => q.slice(1)), 4600); return () => clearTimeout(k) }, [id])
  const s = id ? SEALS.find((q) => q.id === id) : null
  return <div className="st-newseal" role="status">{s && <p key={id}><Seal id={s.id} /><span>{t('pass.new', { name: s.room ? room(s.room.id).name : station(s.id).name })}</span></p>}</div>
}
