'use client'
/** What lies over the rooms: the name of the room, the toolbar, the invitation to look closer, the hints and the controls for thumbs. The layout is that of the museum of clay. */
import { useEffect, useRef, useState, useSyncExternalStore, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { set, useStone } from '../engine/state'
import { useT } from '../i18n'
import { STATION_BY_ID } from '../world/plan'
import { MARKS } from '../world/marks'
import { onMoment } from '../engine/events'
import { findMark, foundMarks, onMarks } from '../games/marks'
import { enterHeadset } from '../xr/Headset'
import { live, useLive } from '../live-visitors/live'
import { useDesk } from './desk'
import { IconCamera, IconClose, IconFullscreen, IconFullscreenExit, IconHelp, IconInfo, IconMap, IconMore, IconMouseLook, IconReset, IconSoundOff, IconSoundOn, IconTour } from './icons'
import { Keys } from './Frame'
import { planShown } from './Map'
import { AccountMenu, AtmosphereMenu, LanguageMenu, QualityMenu } from './Menus'
import { onStamp, SEALS, stamp } from './passport'
import { MarkSign } from './PassportSheet'
import { setPrefs, usePrefs } from './prefs'
import { Seal } from './Seal'
import { current, facing, getPage, leaveFilm, nearest, onPage, openPiece, openStation, playFilm, setPage, stairs, stationHere, takeStairs, toast, visitRoom } from './session'
import { useStamps } from './Todo'

export const usePage = () => useSyncExternalStore(onPage, getPage, getPage)
export const coarse = () => matchMedia('(pointer: coarse)').matches

/** The room's name and its line: the one place where the museum's own letters are used. */
function RoomName() {
  const id = useStone((s) => s.zone), z = useT().room(id)
  return <div className="ui-hud__title st-where" role="status"><p className="st-where__name" key={id}>{z.name}</p><p className="st-where__line" key={id + '-line'}>{z.line}</p></div>
}

const Line = ({ children }: { children: ReactNode }) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{children}</svg>
const IconWorks = () => <Line><path d="M8 20h8M9.5 20v-3h5v3M12 17c-3.4 0-5-2.6-5-5.4C7 8.4 9 6.5 9.6 4h4.8c.6 2.5 2.6 4.4 2.6 7.6 0 2.8-1.6 5.4-5 5.4z" /></Line>
const IconTodo = () => <Line><path d="M14.5 4.5l5 5M12 7l5 5M13.2 8.2L4.5 17l2.5 2.5 8.8-8.7M4 21h7" /></Line>
const IconPassport = () => <Line><rect x="4.5" y="3.5" width="15" height="17" rx="2.5" /><circle cx="12" cy="11" r="3.6" /><path d="M12 9.2v3.6M10.2 11h3.6M8.5 17h7" /></Line>
const IconLive = () => <Line><circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none" /><path d="M8.2 8.2a5.4 5.4 0 0 0 0 7.6M15.8 8.2a5.4 5.4 0 0 1 0 7.6M5.4 5.4a9.3 9.3 0 0 0 0 13.2M18.6 5.4a9.3 9.3 0 0 1 0 13.2" /></Line>
const IconVR = () => <Line><path d="M3.5 8.5c0-1.1.9-2 2-2h13a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-3.2l-1.9-2.4a1.8 1.8 0 0 0-2.8 0L8.7 16.5H5.5a2 2 0 0 1-2-2z" /><circle cx="8.3" cy="11.3" r="1.6" /><circle cx="15.7" cy="11.3" r="1.6" /></Line>
const IconStairs = ({ down }: { down: boolean }) => <Line><path d="M5 20h4v-4h4v-4h4V8h3" /><path d={down ? 'M8 4v6M5.5 7.5L8 10l2.5-2.5' : 'M8 10V4M5.5 6.5L8 4l2.5 2.5'} /></Line>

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
  useEffect(() => { // for keys and touch there is no pointer to say what is meant: take what is faced
    let keys = coarse()
    const k = () => { keys = true }, m = (e: PointerEvent) => { if (e.pointerType === 'mouse' && (e.movementX || e.movementY)) keys = false }
    addEventListener('keydown', k); addEventListener('pointermove', m)
    const tick = setInterval(() => { if (keys) set({ near: facing() }); const at = stationHere()?.id ?? null; if (at !== getPage().near) setPage({ near: at }); setWay(stairs()) }, 180)
    return () => { removeEventListener('keydown', k); removeEventListener('pointermove', m); clearInterval(tick); setPage({ near: null }) }
  }, [])
  return way
}

export function Hud({ hush, headset, company }: { hush: boolean; headset: boolean; company: boolean }) {
  const phase = useStone((s) => s.phase), locked = useStone((s) => s.locked), prefs = usePrefs(), { sheet } = usePage(), { t } = useT(), n = Object.keys(useStamps()).length, fold = useFold(), fs = useFullscreen(), [touch] = useState(coarse), way = useReach()
  const lv = useLive(), { user } = useDesk(), leads = company && !!lv && lv.status === 'online' && !!user && user.role !== 'visitor', filming = phase === 'film', map = planShown(prefs.plan)
  const sound = <>{prefs.sound ? <IconSoundOn /> : <IconSoundOff />}</>, soundName = t(prefs.sound ? 'hud.soundMute' : 'hud.soundPlay'), turnSound = () => setPrefs({ sound: !prefs.sound }), turnMap = () => setPrefs({ plan: !map })
  return (
    <div className="ui-hud is-visible">
      {!filming && <RoomName />}
      <div className="ui-hud__right">
        <AccountMenu />
        <nav className="ui-hud__actions ui-panel ui-interactive" aria-label={t('hud.controls')}>
          <button type="button" className="ui-icon-btn ui-hud__primary" aria-label={t(filming ? 'hud.filmEnd' : 'hud.film')} data-tip={t(filming ? 'hud.filmEnd' : 'hud.film')} aria-pressed={filming} onClick={() => (filming ? leaveFilm() : playFilm())}><IconTour /></button>
          <button type="button" className="ui-icon-btn ui-hud__primary ui-hud__phone-only" aria-label={t(map ? 'hud.mapHide' : 'hud.mapShow')} aria-pressed={map} onClick={turnMap}><IconMap /></button>
          {!hush && <button type="button" className="ui-icon-btn ui-hud__primary ui-hud__phone-only" aria-label={soundName} aria-pressed={prefs.sound} onClick={turnSound}>{sound}</button>}
          <button type="button" className="ui-icon-btn ui-hud__primary ui-hud__phone-only" aria-label={t(fold.open ? 'hud.less' : 'hud.more')} aria-expanded={fold.open} onClick={() => fold.setOpen(!fold.open)}><IconMore /></button>
          <div ref={fold.ref} className={`ui-hud__fold${fold.open ? ' is-open' : ''}`}>
            <button type="button" className="ui-icon-btn" aria-label={t('bar.works')} data-tip={`${t('bar.works')} · L`} aria-keyshortcuts="L" aria-pressed={sheet === 'works'} onClick={() => setPage({ sheet: 'works', kept: false })}><IconWorks /></button>
            <button type="button" className="ui-icon-btn" aria-label={t('bar.todo')} data-tip={`${t('bar.todo')} · T`} aria-keyshortcuts="T" aria-pressed={sheet === 'todo'} onClick={() => setPage({ sheet: 'todo' })}><IconTodo /></button>
            <button type="button" className="ui-icon-btn" aria-label={`${t('bar.passport')}. ${t('pass.count', { n, all: SEALS.length })}`} data-tip={`${t('bar.passport')} · ${n}/${SEALS.length} · K`} aria-keyshortcuts="K" aria-pressed={sheet === 'passport'} onClick={() => setPage({ sheet: 'passport' })}><IconPassport /></button>
            {way && <button type="button" className="ui-icon-btn" aria-label={t(way === 'up' ? 'stairs.up' : 'stairs.down')} data-tip={`${t(way === 'up' ? 'stairs.up' : 'stairs.down')} · E`} onClick={takeStairs}><IconStairs down={way === 'down'} /></button>}
            {leads && !lv.leading && <button type="button" className="ui-icon-btn" aria-label={t('live.host')} data-tip={t('live.host')} disabled={lv.starting} onClick={() => void live()?.lead().then((ok) => { if (!ok) toast(t('live.refused')) })}><IconLive /></button>}
            {headset && <button type="button" className="ui-icon-btn" aria-label={t('vr.enter')} data-tip={t('vr.enter')} onClick={() => void enterHeadset()}><IconVR /></button>}
            {!touch && <button type="button" className="ui-icon-btn" aria-label={t('hud.mouse')} data-tip={t('hud.mouse')} aria-pressed={locked} onClick={() => { const v = current()?.visitor; if (locked) v?.unlock(); else { setPrefs({ mouse: true }); void v?.lock() } }}><IconMouseLook /></button>}
            <AtmosphereMenu />
            <button type="button" className="ui-icon-btn" aria-label={t('hud.photo')} data-tip={t('hud.photo')} aria-keyshortcuts="P" onClick={() => setPage({ shoot: true, sheet: null })}><IconCamera /></button>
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
  const p = useStone((s) => s.pieces.find((x) => x.id === s.near)), { labels } = usePrefs(), { near } = usePage(), { t, station } = useT(), [touch] = useState(coarse), [way, setWay] = useState<'up' | 'down' | null>(null)
  useEffect(() => { const k = setInterval(() => setWay(stairs()), 200); return () => clearInterval(k) }, [])
  const what = nearest(), s = what && 'station' in what && near ? STATION_BY_ID[near] : null
  const show = way ? { title: t(way === 'up' ? 'stairs.up' : 'stairs.down'), act: null, icon: <IconStairs down={way === 'down'} />, go: takeStairs }
    : s ? { title: station(s.id).name, act: t(VERB[s.kind]), icon: <IconTodo />, go: () => openStation(s.id) }
      : labels && p && !p.held ? { title: p.title, act: touch ? t('prompt.tap') : null, icon: <IconInfo />, go: () => openPiece(p.id) } : null
  return (
    <div role="status" className="st-prompt">{show && <button type="button" className="ui-prompt ui-panel is-visible" aria-keyshortcuts={way ? 'E' : 'E Enter'} onClick={show.go}>
      <span className="ui-prompt__mark" aria-hidden="true">{show.icon}</span><span className="ui-prompt__title">{show.title}</span>
      {(show.act || !touch) && <><span className="ui-prompt__sep" aria-hidden="true">·</span><span className="ui-prompt__action">{show.act ? <>{show.act}{!touch && <kbd className="ui-kbd">E</kbd>}</> : <Keys text={t(way ? 'prompt.key' : 'prompt.press')} />}</span></>}
    </button>}</div>
  )
}

/** The ring in the middle of the view while the mouse turns the head. */
export function Aim() {
  const on = useStone((s) => s.locked), hit = useStone((s) => !!s.near), { near } = usePage()
  return <i className={`ui-crosshair${on ? ' is-on' : ''}`} data-hit={hit || near ? '' : undefined} aria-hidden="true" />
}

/** A strip that says how to move, once; then only what a moment calls for: in the water, or when the pointer has gone. */
export function Hint() {
  const { seen } = usePrefs(), wet = useStone((s) => s.wet === 'swim' || s.wet === 'under'), locked = useStone((s) => s.locked), { t } = useT(), [touch] = useState(coarse), [told, setTold] = useState(false), [first, setFirst] = useState(false)
  useEffect(() => { if (seen) return; const a = setTimeout(() => setFirst(true), 1300), b = setTimeout(() => setPrefs({ seen: true }), 14000); return () => { clearTimeout(a); clearTimeout(b) } }, [seen])
  useEffect(() => { if (!locked) return; const a = setTimeout(() => setTold(true), 5000); return () => { clearTimeout(a); setTold(false) } }, [locked])
  const line = touch ? null : wet ? t('swim.hint') : locked && !told ? t('look.free') : null, start = !seen && first && !line
  const items: [string, string, boolean][] = touch ? [[t('help.drag'), t('hint.look'), false], [t('help.joystick'), t('hint.walk'), false], [t('help.tap'), t('hint.work'), false]] : [[t('hint.click'), t('hint.look'), false], ['W A S D', t('hint.walk'), true], ['E', t('hint.work'), true], ['H', t('hint.help'), true]]
  return (
    <div className={`ui-hint ui-panel${line || start ? ' is-visible' : ''}`} role="status" aria-hidden={!(line || start) || undefined}>
      <div className="ui-hint__items">{line ? <span><Keys text={line} /></span> : start && items.map(([k, v, key]) => <span key={k}>{key ? <kbd className="ui-kbd">{k}</kbd> : <strong>{k}</strong>}{v}</span>)}</div>
      {start && <button type="button" className="ui-icon-btn" aria-label={t('hint.dismiss')} onClick={() => setPrefs({ seen: true })}><IconClose /></button>}
    </div>
  )
}

/** Jump, and up in the water; for touch. */
export function Hop() {
  const { t } = useT(), put = (on: boolean) => { const v = current()?.visitor; if (v) v.hop = on }
  useEffect(() => () => { const v = current()?.visitor; if (v) v.hop = false }, [])
  return <button type="button" className="st-hop" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); put(true) }} onPointerUp={() => put(false)} onPointerCancel={() => put(false)} onContextMenu={(e) => e.preventDefault()}>{t('jump.button')}</button>
}
/** A thumb stick, for touch only. */
export function Stick() {
  const ref = useRef<HTMLDivElement>(null), knob = useRef<HTMLDivElement>(null), id = useRef(-1), [active, setActive] = useState(false)
  const put = (x: number, y: number) => { const v = current()?.visitor; if (v) { v.stick.x = x; v.stick.y = y } }
  const at = (e: ReactPointerEvent) => {
    const r = ref.current!.getBoundingClientRect(), R = (r.width / 2) * 0.62; let x = (e.clientX - r.left - r.width / 2) / R, y = (e.clientY - r.top - r.height / 2) / R; const l = Math.max(1, Math.hypot(x, y)); x /= l; y /= l
    if (knob.current) knob.current.style.transform = `translate(${x * R}px, ${y * R}px)`
    const m = Math.hypot(x, y), k = m < 0.08 ? 0 : (m - 0.08) / 0.92 / m; put(x * k, y * k)
  }
  const stop = () => { id.current = -1; put(0, 0); if (knob.current) knob.current.style.transform = ''; setActive(false) }
  useEffect(() => () => { const v = current()?.visitor; if (v) v.stick.x = v.stick.y = 0 }, [])
  return (
    <div ref={ref} className={`ui-joy ui-interactive${active ? ' is-active' : ''}`} aria-hidden="true" onContextMenu={(e) => e.preventDefault()} onPointerDown={(e) => { if (id.current !== -1) return; id.current = e.pointerId; ref.current!.setPointerCapture(e.pointerId); setActive(true); at(e) }} onPointerMove={(e) => { if (e.pointerId === id.current) at(e) }} onPointerUp={stop} onPointerCancel={stop}>
      <div className="ui-joy__base" /><div className="ui-joy__knob" ref={knob} />
    </div>
  )
}

/** A room's seal is cut once the visitor has stood in it for a few seconds, on foot. */
export function RoomSeals() {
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
