'use client'
/** The museum page: one canvas made by the engine, and a thin layer of HTML over it. */
import { PROP_MAKERS } from './props'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { Engine } from '../engine/engine'
import { onMoment } from '../engine/events'
import { get, set, setWeather, subscribe, useStone, weatherOf, type Tier } from '../engine/state'
import { dress, speakIn, langInLink, tr, useT } from '../i18n'
import { languageOf } from '../i18n/languages'
import { en } from '../i18n/en'
import { house } from '../i18n/more/house'
import { switches } from '../../museum/sutradhar/switches'
import { MEANT, STATION_BY_ID, ZONES, type ZoneId } from '../world/plan'
import { liveExists, openLive } from '../live-visitors/live'
import { HuntWatch } from '../games/hunt/HuntSection'
import { LiveSection, LiveWatch } from '../live-visitors/Panels'
import { CardSheet } from './Card'
import { getDesk, openDesk } from './desk'
import { Closer } from '../closer/Closer'
import { Film } from './Film'
import { GuideCard } from '../tour/GuideCard'
import { holdGuide, lastStop, nextStop, startGuide, stopGuide } from '../tour/guide'
import { Hint, Hop, Hud, MarkFinds, NewSeal, Prompt, RoomSeals, Stick, usePage } from './Hud'
import { Inspect, nextPiece } from './Inspect'
import { MapCard } from './Map'
import { begunTooHigh, getPrefs, gradeOf, planShown, setPrefs, usePrefs } from './prefs'
import { bringBack, daylight, openDaylight } from './daylight'
import * as Regain from './regain'
import { loadStoneContent } from '../content/load'
import { hold as holdValues, setting, touched } from '../sutradhar/lines'
import { dressPanels } from '../sutradhar/look'
import { closed, hoursOffered, nearestSky, offered, onDays, signOf } from '../sutradhar/shown'
import { brought } from './brought'
import { applyFilm, connectStudio } from '../content/preview'
import { hourAt, lightAt } from '../sky/sun'
import { attach, awaitGoal, backdrop, closePiece, closeStation, covered, current, enter, getPage, goalAt, goalOf, leaveFilm, nearest, onCue, openPiece, openStation, playFilm, playFrom, readLink, setHour, skipFlight, setPage, stairs, stay, takeStairs, toast, visitPiece } from './session'
import { Photo, PhotoMode } from './Photo'
import { Aloft } from '../aloft/Aloft'
import { lift } from '../aloft/lift'
import { isStaff } from '../staff/needs'
import { TrailWatch } from '../trail/TrailSheet'
import { Heard } from './Heard'
import { atWork } from './sound'
import { capture, frame, framesHere, still } from './framed'
import { Drawers, Modals } from './Sheets'
import { HeadsetSection, useHeadset } from '../xr/Headset'
import { StationPanel } from './StationPanel'
import { openSound, type Sound } from './sound'
import { Applying, Threshold, Trouble } from './Threshold'

/** Said over the dark when a room is met before it is here; and, in the full picture, while one that was asked for is on its way. */
function Bringing() {
  const on = useStone((s) => s.bringing), k = useStone((s) => s.brought), mute = useStone((s) => s.mute), at = useStone((s) => s.toward ?? s.zone), c = useStone((s) => s.coming), { t, room, figures } = useT()
  if (!c) return <div className="st-bringing" role="status">{on && (k > 0 ? <div className="st-coming ui-panel"><p><b>{room(at).name}</b><span>{t(mute ? 'live.lost' : 'room.coming')}</span></p><span className="st-coming__k" aria-hidden="true">{figures(`${Math.round(k * 100)}%`)}</span><i aria-hidden="true" style={{ transform: `scaleX(${k})` }} /></div> : <span>{t('room.coming')}</span>)}</div>
  return (
    <div className="st-coming ui-panel ui-interactive" data-silent={c.silent || undefined}>
      <p role="status"><b>{room(c.zone).name}</b><span>{t(c.silent ? 'live.lost' : 'room.coming')}</span></p>
      <span className="st-coming__k" aria-hidden="true">{figures(`${Math.round(c.k * 100)}%`)}</span>
      <button type="button" className="ui-atmos__chip" onClick={stay}>{t('photo.cancel')}</button>
      <i aria-hidden="true" style={{ transform: `scaleX(${c.k})` }} />
    </div>
  )
}
/** Stands with nothing on them say nothing by themselves: whoever sees them is told, until the works are there; also while a room is being brought in, which is told at the other end of the picture. */
function Missing() {
  const lost = useStone((s) => s.lost && s.phase === 'walk'), n = useStone((s) => (s.phase === 'walk' && !s.bringing ? s.owing : 0)), { t, figures } = useT()
  return <div className="st-missing"><div className="ui-sr-live" role="status">{lost ? t('works.lost') : ''}</div>{(lost || n > 0) && <span className="ui-panel" aria-hidden={lost || undefined}>{lost ? t('works.lost') : t('works.coming', { n: figures(String(n)) })}</span>}</div>
}
type Handle = { gl?: unknown; store: { getState: () => Record<string, unknown>; setState: typeof set; subscribe: typeof subscribe }; teleport: (x: number, z: number, yaw?: number, pitch?: number, y?: number) => void; engine?: Engine; /** the light with the sun this many degrees up */ sky?: (el: number) => void }
/** The hook the performance and screenshot tools drive (walkthrough-performance, references/harness.md). */
const handle = (e: Engine): Handle => ({
  gl: e.gl, engine: e, teleport: (x, z, yaw = 0, pitch = 0, y = MEANT.groundY(x, z)) => e.teleport(x, z, yaw, pitch, y),
  sky: (el) => e.shine(lightAt(el), hourAt(el), false),
  store: { getState: () => { const s = get(); return { ...s, stage: s.phase, phase: s.phase === 'walk' || s.phase === 'inspect' ? 'entered' : s.phase, sceneCompiled: s.phase !== 'loading', setTimeOfDay: (h: string) => e.setHour(h === 'night' ? 'night' : h === 'evening' || h === 'gold' ? 'gold' : 'day') } }, setState: set, subscribe },
})
const hasGL = () => { try { const g = document.createElement('canvas').getContext('webgl2'); g?.getExtension('WEBGL_lose_context')?.loseContext(); return !!g } catch { return false } }
const report = (e: unknown, stage: string) => void import('../../museum/utils/errorReporter').then((m) => m.reportError(e, { extra: { stage } })).catch(() => {})
if (typeof window !== 'undefined') void import('../../museum/utils/errorReporter').then((m) => m.installErrorReporting()).catch(() => {})
/** Where to stand again when the picture quality changes, or the graphics were lost, and the museum is loaded afresh. */
let back: Regain.Place | null = null
/** The graphics were lost and the museum does not stand again yet: another loss now is not answered by itself, however long the way back takes. */
let returning = false
/** Null while nobody is inside yet: then there is no place to go back to. */
const standing = (): Regain.Place | null => { const v = current()?.visitor, p = get().phase; if (!v || p === 'ready' || p === 'loading') return null; const { live, fixed, hours } = daylight(), { rain, torch, storm } = get() as ReturnType<typeof get> & { storm?: boolean }; return { x: v.pos.x, y: v.pos.y, z: v.pos.z, yaw: (v.yaw * 180) / Math.PI, pitch: (v.pitch * 180) / Math.PI, light: { live, fixed, hours }, rain, ...(storm ? { storm } : {}), torch } }

export default function StoneApp({ exhibition }: { exhibition?: string }) {
  const host = useRef<HTMLDivElement>(null), phase = useStone((s) => s.phase), prefs = usePrefs(), page = usePage(), { t, lang, site } = useT()
  const [q] = useState(() => new URLSearchParams(location.search)), forced = q.get('quality') as Tier | null
  const [tier, setTier] = useState<Tier>(() => (forced && ['low', 'medium', 'high'].includes(forced) ? forced : gradeOf(prefs.quality))), /* a setting the visitor picked is drawn as picked; only the museum's own choice may give way to a slow machine */ pinned = !!forced || prefs.quality !== 'auto', [after] = useState(() => { const k = Regain.anew(); if (k) returning = true; if (k?.place) { back = k.place; if (k.place.light) bringBack(k.place.light); const sky = { rain: !!k.place.rain, torch: !!k.place.torch, ...(k.place.storm ? { storm: true } : {}) }; set(sky) } return k }), [again, setAgain] = useState<false | 'quality' | 'lost'>(after?.place ? 'lost' : false), was = useRef(pinned), hold = useRef(pinned)
  const [trouble, setTrouble] = useState<'none' | 'nogl' | 'lost' | 'load'>(() => (hasGL() ? 'none' : after ? 'lost' : 'nogl')), [round, setRound] = useState(0), [sound, setSound] = useState<Sound | null>(null), [touch] = useState(() => matchMedia('(pointer: coarse)').matches)
  const shots = q.has('shots'), hush = q.has('preview') // the curator's studio frames this page beside the form: it stays silent

  useEffect(() => {
    if (trouble !== 'none') return
    const box = host.current!; let dead = false, engine: Engine | null = null, off = () => {}, uncount = () => {}, unpace = () => {}, uncheck = () => {}, noise: Sound | null = null
    const canvas = document.createElement('canvas'); canvas.tabIndex = 0; canvas.setAttribute('role', 'application'); canvas.setAttribute('aria-label', tr().t('canvas.label'))
    box.append(canvas)
    const lost = (ev: Event) => {
      ev.preventDefault(); if (dead || canvas.dataset.lost) return; canvas.dataset.lost = '1'; report(new Error('WebGL context lost'), 'context')
      const now = Date.now(), alone = !returning && Regain.byItself(Regain.read(), now), place = standing() ?? back /* lost again on the way back */; back = place; returning = true; if (place) setAgain('lost')
      setPage({ sheet: null, station: null, shoot: false, closer: false }); engine?.hold(true)
      const kept = Regain.keep({ at: now, place, anew: false }); if (!alone) return setTrouble('lost')
      // the old engine never draws again: its stone was let go of when the card had it, and what the browser gives back is empty
      void Regain.givenBack(canvas).then((ok) => { if (dead) return; if (ok) setRound((n) => n + 1); else if (kept && navigator.onLine && Regain.keep({ at: now, place, anew: true })) location.reload(); else setTrouble('lost') })
    }
    canvas.addEventListener('webglcontextlost', lost)
    set({ phase: 'loading', bringing: false, progress: 0, tier, still: getPrefs().still, error: '', open: null, near: null })
    void (async () => {
      try {
        // a page Sutradhar opened with ?review or a signed ?preview; null for every visitor
        const asked = switches(), office = asked && (await import('../../museum/sutradhar/page')); if (asked) office?.begin(asked, () => [current(), get()], /* what Escape closes here */ () => { const p = getPage(); return covered() || p.shoot || !!p.station || !!p.guide })
        const [{ Engine: E }, { KEYS }, content] = await Promise.all([brought(() => import('../engine/engine'), () => dead), brought(() => import('../engine/film'), () => dead), loadStoneContent({ exhibition, preview: q.has('preview') && !asked?.preview, ...(asked && office ? { fetch: office.asking(asked) } : {}) })])
        if (dead) return
        if (content.values) { holdValues(content.values); dress(); dressPanels() } // with a curator's drafts in them, or newer than the page
        const e = (engine = new E(canvas, tier)); e.fixedScale = hold.current; e.tooMuch = () => { if (!hold.current && !forced && !shots) begunTooHigh(tier) }
        e.onSound = (c) => { atWork(); noise?.work(c) }
        // the demonstrations load their makers when their room comes near
        e.makersDue = true; void import(/* turbopackOptional: true */ '../making').then((m) => { if (!dead) e.makers = { ...m.MAKERS, ...PROP_MAKERS } }).catch(() => {}).finally(() => { e.makersDue = false })
        applyFilm(KEYS, content.film); const pieces = onDays(content.pieces) as typeof content.pieces, detach = attach(e)
        // the curator's studio shows this page in a frame and sends every edit
        const studio = connectStudio({ onContent: (c) => { applyFilm(KEYS, c.film); const l = onDays(c.pieces) as typeof c.pieces; set({ pieces: l }); e.setPieces(l) }, onShow: (id) => { if (get().phase !== 'loading') visitPiece(id) }, onFilm: (t) => { if (get().phase !== 'loading') playFrom(t) } })
        const dusk = openDaylight(e, back ? 'keep' : readLink().hour ?? (content.opening === 'local' ? null : content.opening)); off = () => { detach(); studio.close(); dusk() }; set({ pieces }); window.__museum = handle(e) as never; if (q.has('check')) void import('./check').then((m) => { if (!dead) uncheck = m.check(e) }).catch(() => {})
        const l = readLink(), goal = !!back || !!(l.at || l.piece || l.zone || l.station) // a link into a room: that room comes before all others, behind the opening page
        await e.load(pieces, (n) => { if (!dead) set({ progress: goal ? n * 0.6 : n }) }, goal)
        if (dead) return
        if (goal) { await awaitGoal(back ? goalAt([back.x, back.z, 0, 0, back.y]) : goalOf(l), (k) => { if (!dead) set({ progress: 0.6 + 0.4 * k }) }); if (dead) return }
        studio.send({ stone: 'ready' })
        if (!hush && !shots && setting('visitors', 'counting')) void import('../visits').then((v) => { if (!dead) uncount = v.countVisit(e) }).catch((x) => report(x, 'visits'))
        // how fast the rooms run, for the museums' office: numbers only, from one visit in ten
        if (!hush && !shots && setting('visitors', 'counting')) void import('../../museum/sutradhar/pace').then((m) => { if (!dead) unpace = m.startPace(() => { const s = get(); return s.phase === 'walk' && s.zone ? { room: s.zone, tier: s.tier } : null }) }).catch(() => {})
        if (!hush) void openSound(e).then((s) => { if (dead) s.dispose(); else { noise = s; onCue(s.cue); setSound(s) } }).catch((x) => report(x, 'sound'))
        if (back) { const b = back; back = null; set({ phase: 'walk' }); e.teleport(b.x, b.z, b.yaw, b.pitch, b.y); if (b.rain) { setWeather(nearestSky(weatherOf(get()))); if (get().rain) e.already = 300 } e.start(); setAgain(false) }
        else { backdrop(); e.start(); if (q.has('autostart') && q.has('guided') && offered('guide')) startGuide(+(q.get('guided') || 1) - 1); else if (q.has('autostart')) { enter({ arrival: !q.has('noarrival') && !shots && !(q.has('tour') && offered('film')) }); if (q.has('tour') && offered('film')) playFilm() } }
        if (returning) { returning = false; Regain.stands(Date.now()) }
      } catch (x) {
        if (dead) return
        console.error(x); report(x, 'load')
        // the graphics were lost while the museum was still coming: what was being handed over then fails, often before the browser says why. That is `lost`'s to mend, which builds it again
        if (canvas.dataset.lost) return
        if (canvas.getContext('webgl2')?.isContextLost()) return lost(new Event('webglcontextlost')) // asked of the canvas: the engine itself may have failed to stand
        setTrouble(hasGL() ? 'load' : 'lost')
      }
    })()
    return () => { dead = true; canvas.removeEventListener('webglcontextlost', lost); uncount(); unpace(); uncheck(); off(); onCue(null); noise?.dispose(); setSound(null); if (engine) { engine.dispose(); engine.gl.forceContextLoss() } canvas.remove(); delete window.__museum }
  }, [tier, trouble, round, exhibition, forced, q, shots, hush])

  // the language: a link's wins, then the one chosen before; the words arrive a moment later
  useEffect(() => { const l = langInLink(); if (l && l !== getPrefs().lang) setPrefs({ lang: l }) }, [])
  useEffect(() => onMoment((m) => { if (m.k === 'noway') toast(tr().t(m.nearer ? 'way.nearest' : 'way.none'), 4200); if (m.k === 'looking') toast(tr().t('way.looking'), 2600); if (m.k === 'shut') toast(tr().t('room.closed', { room: tr().room(m.zone).name })) }), [])
  useEffect(() => { let on = true; void speakIn(prefs.lang).then((ok) => { if (on && !ok) setPrefs({ lang: tr().lang }) }); return () => { on = false } }, [prefs.lang])
  useEffect(() => { host.current?.querySelector('canvas')?.setAttribute('aria-label', t('canvas.label')) }, [t, trouble, tier, round])
  useEffect(() => { if (!hush && !shots) void openDesk() }, [hush, shots])
  // other visitors, where a live service exists and one has not chosen to be alone
  const [company] = useState(() => liveExists() && !hush && !shots), here = phase === 'walk' || phase === 'inspect'
  useEffect(() => {
    const e = current(); if (!company || !prefs.company || !here || !e) return
    let shut: (() => void) | null = null, gone = false
    void openLive(e).then((f) => { if (gone) f(); else shut = f }).catch((x) => report(x, 'live'))
    return () => { gone = true; shut?.() }
  }, [company, prefs.company, here, tier, round])
  const headset = useHeadset()
  // choices that reach the engine
  useEffect(() => { set({ still: prefs.still, sense: prefs.sense, buzz: prefs.buzz }) }, [prefs.still, prefs.sense, prefs.buzz])
  useEffect(() => {
    if (forced) return
    const want = gradeOf(prefs.quality); if (want === tier && was.current === pinned) return
    // one grade held at full resolution differs from the same grade that gives way to a slow machine, so both ways the museum is loaded again
    was.current = hold.current = pinned
    const at = standing(); if (at) { back = at; setAgain('quality') }
    setPage({ sheet: null }); setTier(want); if (want === tier) setRound((n) => n + 1)
  }, [prefs.quality, forced, tier, pinned])
  // choices that belong to the whole document: clay's stylesheet reads them there
  useEffect(() => { const h = document.documentElement, was = h.lang, l = languageOf(lang); h.lang = l.tag; h.dir = l.dir; return () => { h.lang = was; h.removeAttribute('dir') } }, [lang])
  useEffect(() => { document.title = `${t('door.enter')} · ${site}` }, [t, site])
  useEffect(() => { const c = document.documentElement.classList; c.toggle('a11y-contrast', prefs.contrast); c.toggle('a11y-large', prefs.large); c.toggle('a11y-reduce-motion', prefs.still); c.toggle('own-pointer', prefs.pointer); return () => c.remove('a11y-contrast', 'a11y-large', 'a11y-reduce-motion', 'own-pointer') }, [prefs.contrast, prefs.large, prefs.still, prefs.pointer])
  // the rooms' names on the boards beside their doors, once the letters they are cut in are there
  const built = phase !== 'loading', barred = useStone(() => (touched() ? setting('rooms', 'closed').join() : ''))
  useEffect(() => {
    const el = host.current, signs = current()?.signs; if (!built || !el || !signs) return
    const wall = tr(), h = wall.part(house); current()?.panels?.write({ lang: h.lang === 'en' ? 'en' : wall.lang, t: (k) => h(k as keyof typeof house), by: h.lang === 'en' ? en['entry.presentedBy'] : wall.t('entry.presentedBy') })
    let on = true; const w = tr(), cut = getComputedStyle(el).getPropertyValue('--cut').trim() || 'serif', name = (z: ZoneId) => { const own = signOf(z, w.lang, w.room(z).name); return closed(z) ? w.t('room.closed', { room: own }) : own }
    void document.fonts.load(`600 60px ${cut}`, ZONES.map((z) => name(z.id)).join(' ')).catch(() => []).then(() => { if (on) signs.write(name, cut, w.lang) })
    return () => { on = false }
  }, [t, built, tier, round, barred])
  // the door stays a moment longer than the wait for it, to fade
  const outside = phase === 'loading' || phase === 'ready', [door, setDoor] = useState(true)
  useEffect(() => { const k = setTimeout(() => setDoor(outside), outside ? 0 : 1150); return () => clearTimeout(k) }, [outside])
  useEffect(() => { if (!sound || phase === 'loading' || phase === 'ready') return; if (prefs.sound) sound.start(); sound.quiet(!prefs.sound); set({ sound: prefs.sound }) }, [sound, prefs.sound, phase])
  useEffect(() => { sound?.volume(prefs.volume); sound?.speak(prefs.voice && prefs.sound) }, [sound, prefs.volume, prefs.voice, prefs.sound])
  // after a panel, a room change or a click on a control, the keys belong to the museum again
  useEffect(() => { if (phase === 'walk' && !page.sheet && !page.photo && !page.card && !page.station) host.current?.querySelector('canvas')?.focus({ preventScroll: true }) }, [phase, page.sheet, page.photo, page.card, page.station])
  // a second QR label scanned, or a link followed, while the museum is open
  useEffect(() => { const f = () => { if (get().phase === 'walk' || get().phase === 'inspect') { const l = readLink(); if (l.piece || l.zone || l.station) enter({ arrival: false }) } }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])

  const keys = useCallback((ev: KeyboardEvent) => {
    if (skipFlight()) { ev.preventDefault(); ev.stopPropagation(); return }
    const el = ev.target as HTMLElement, ui = !!el.closest?.('[data-ui]'), s = get().phase
    // the engine listens on window and swallows arrows and space; controls need them for themselves
    if (ui && /^(Arrow|Space|Enter|Page|Home|End)/.test(ev.code)) { ev.stopPropagation(); if (ev.key !== 'Escape') return }
    if (ev.ctrlKey || ev.metaKey || ev.altKey || /INPUT|TEXTAREA|SELECT/.test(el.tagName) || covered()) return
    if (getPage().shoot) { if (k0(ev) === 'enter') { ev.preventDefault(); void capture() } else if (k0(ev) === 'escape' || k0(ev) === 'p') setPage({ shoot: false }); else if (k0(ev) === 'r' && !ev.repeat && s === 'walk') still(!getPage().live); else if ((k0(ev) === '[' || k0(ev) === ']') && !ev.repeat && s === 'walk') { const l = framesHere(), i = l.findIndex((f) => f.id === getPage().view), n = k0(ev) === ']' ? i + 1 : i < 0 ? l.length - 1 : i - 1; if (l.length) frame(l[(n + l.length) % l.length].id) }
      return }
    const at = getPage().station; if (at && STATION_BY_ID[at].kind !== 'making') return // a game or the market has the keys
    const e = current(), k = k0(ev)
    if (s === 'film') { if (k === 'escape') leaveFilm(); else if (k === ' ') { ev.preventDefault(); setPage({ paused: !getPage().paused }) } return }
    if (s === 'inspect') {
      const d = ({ arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, 1], arrowdown: [0, -1] } as Record<string, [number, number]>)[k]
      if (k === 'escape') closePiece(); else if (k === '+' || k === '=') e?.zoom(0.88); else if (k === '-') e?.zoom(1.14); else if (k === 'n') nextPiece(1); else if (k === 'c') setPage({ closer: true }); else if (k === 'p') { if (offered('photo')) setPage({ shoot: true }) }
      else if (d) { ev.preventDefault(); if (ev.shiftKey) { lampAt.x = Math.max(-0.95, Math.min(0.95, lampAt.x + d[0] * 0.1)); lampAt.y = Math.max(-0.95, Math.min(0.95, lampAt.y + d[1] * 0.1)); e?.lamp(lampAt.x, lampAt.y) } else e?.orbit(d[0] * 0.12, d[1] * 0.08) }
      return
    }
    // on the guided tour these are its own; the browser's space would jump and stop the legs
    if (s === 'walk' && getPage().guide && !at && (k === ' ' || k === '[' || k === ']' || k === 'pageup' || k === 'pagedown' || k === 'escape')) {
      ev.preventDefault(); if (k === ' ' || k.startsWith('page')) ev.stopPropagation() /* the legs and the head would take them as well */; if (ev.repeat) return; if (k === ' ') holdGuide(); else if (k === 'escape') stopGuide(); else if (k === ']' || k === 'pagedown') nextStop(); else lastStop()
      return
    }
    if (s !== 'walk' || (ev.repeat && k !== 'escape')) return // a key held down asks once
    if (k === 'enter') { const n = nearest(); if (n) { if ('piece' in n) openPiece(n.piece); else openStation(n.station) } }
    else if (k === 'escape') closeStation()
    else if (k === 'e') { if (stairs()) takeStairs(); else { const n = nearest(); if (n) { if ('piece' in n) openPiece(n.piece); else openStation(n.station) } } }
    else if (k === 'v') { if (!ev.repeat && matchMedia('(pointer: fine)').matches) e?.visitor.hold(!get().held) }
    else if (k === 'f') { if (!ev.repeat) set({ torch: !get().torch }) }
    else if (k === '1' || k === '2' || k === '3') { const h = (['day', 'gold', 'night'] as const)[+k - 1]; if (hoursOffered().includes(h)) setHour(h) }
    else if (k === 'm') { if (ev.shiftKey) setPage({ sheet: 'map' }); else setPrefs({ plan: !planShown(getPrefs().plan) }) } else if (k === 'l') setPage({ sheet: 'works', kept: false }); else if (k === 's' && ev.shiftKey && isStaff(getDesk().user?.role)) setPage({ sheet: 'staff' }); else if (k === 'u') lift(); else if (k === 't') { if (offered('todo')) setPage({ sheet: 'todo' }) } else if (k === 'k') { if (offered('passport')) setPage({ sheet: 'passport' }) } else if (k === 'g') { if (getDesk().online && offered('book')) setPage({ sheet: 'book' }) } else if (k === 'p') { if (offered('photo')) setPage({ shoot: true }) } else if (k === '?' || k === 'h') setPage({ sheet: 'options' })
  }, [])
  useEffect(() => { document.addEventListener('keydown', keys); return () => document.removeEventListener('keydown', keys) }, [keys])

  // without a connection the page still opens, out of its own store, and then its rooms cannot come: once the connection is back they are asked for again
  useEffect(() => {
    if (trouble !== 'load') return
    const back = () => { setTrouble('none'); setRound((n) => n + 1) }
    window.addEventListener('online', back); return () => window.removeEventListener('online', back)
  }, [trouble])

  if (trouble !== 'none') return <Trouble kind={trouble} least={tier === 'low'} retry={() => {
    if (trouble === 'lost') { const less = Regain.lighter(tier); if (less) { if (!forced) { was.current = hold.current = true; setPrefs({ quality: less }) } setTier(less); toast(t('trouble.lighter')) } }
    if (trouble === 'nogl') return location.reload()
    if (trouble === 'lost' && !hasGL()) { Regain.keep({ at: Date.now(), place: back, anew: true }); return location.reload() } // no graphics in this page any more: a page loaded anew may get them
    setTrouble('none'); setRound(round + 1) }} />
  const inside = phase === 'walk' || phase === 'inspect'
  return (
    <main className="st" lang={languageOf(lang).tag} dir={languageOf(lang).dir} data-phase={phase} data-shoot={page.shoot || undefined}>
      <div ref={host} className="st-canvas" onPointerDownCapture={(e) => { if (skipFlight()) e.stopPropagation() }} />
      {!shots && <>
        <div className={`ui-root${page.shoot ? ' is-photo' : page.closer ? ' is-closer' : ''}`} data-ui onClick={(e) => { if (e.detail && (e.target as Element).closest('.ui-hud__actions > .ui-icon-btn, .ui-hud__fold > .ui-icon-btn, .ui-map')) host.current?.querySelector('canvas')?.focus({ preventScroll: true }) }}>
          {(inside || (phase === 'film' && page.film === 'tour')) && <Hud hush={hush} company={company} />}
          {inside && <MapCard yields={phase === 'inspect' || !!page.station || !!page.sheet} />}
          {phase === 'walk' && !page.station && page.guide && <GuideCard />}
          {phase === 'walk' && page.aloft && <Aloft />}
          {phase === 'walk' && !page.station && !page.aloft && <>{!page.guide && <Prompt />}{!page.photo && !page.guide && <Hint />}{touch && <>{setting('walking', 'touch') && <Stick />}<Hop /></>}</>}
          {phase === 'walk' && page.station && <StationPanel id={page.station} />}
          {phase === 'inspect' && <Inspect />}
          {phase === 'inspect' && page.closer && <Closer />}
          {phase === 'walk' && !page.station && <Drawers sheet={page.sheet} company={company} />}
          {phase === 'film' && <Film />}
          <Bringing /><Missing />
          {page.shoot && <PhotoMode />}
          {again ? <Applying lost={again === 'lost'} /> : (door || outside) && <Threshold leaving={!outside} />}
        </div>
        {!hush && inside && offered('passport') && <><RoomSeals />{!page.aloft && <MarkFinds />}</>}
        {inside && !hush && offered('trail') && <TrailWatch />}{inside && !page.shoot && prefs.heard && <Heard />}
        {inside && !hush && offered('eye') && <HuntWatch />}
        <Modals sheet={page.sheet} live={<>{headset && <HeadsetSection />}{company && <LiveSection />}</>} />
        {company && inside && <LiveWatch />}
        <Photo />
        {page.card && <CardSheet />}
        {inside && !hush && <NewSeal />}
        <p className="st-toast" role="status" data-on={page.toast ? '' : undefined}>{page.toast}</p>
      </>}
    </main>
  )
}
const k0 = (ev: KeyboardEvent) => ev.key.toLowerCase()
const lampAt = { x: -0.62, y: 0.42 }
