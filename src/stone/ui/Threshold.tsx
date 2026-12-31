'use client'
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import type { Key } from '../i18n/en'
import { useStone } from '../engine/state'
import { useFit } from '../../museum/ui/useFit'
import { useT } from '../i18n'
import { setting } from '../sutradhar/lines'
import { offered } from '../sutradhar/shown'
import { languageOf } from '../i18n/languages'
import { useLetters } from './letters'
import { LanguageSwitch } from './Menus'
import { setPrefs, usePrefs } from './prefs'
import { DraftNote } from './Tongues'
import { airborne, clock, enter, filmEnd, hurry, playFilm, readLink, remains, through } from './session'
import { startGuide } from '../tour/guide'

/** A tower comes out of its block from the top down, which is how such temples are made. */
const Motif = () => (
  <svg className="ui-throw st-cutting" viewBox="0 0 220 100" aria-hidden="true" focusable="false">
    <ellipse className="ui-throw__shadow" cx="110" cy="92" rx="78" ry="6" /><path className="st-cutting__ground" d="M44 90V64l14-10 10 36zM176 90V58l-16-8-8 40z" />
    <g className="st-cutting__tower"><path d="M88 90V66h4v-7h4v-7h3v-7h4v-7h3v-6h2l2-7 2 7h2v6h3v7h4v7h3v7h4v7h4v24z" /><path className="st-cutting__line" d="M92 66h36M96 59h28M99 52h22M103 45h14M106 38h8M82 90h56M84 85h52" /><path className="st-cutting__door" d="M105 90V77a5 5 0 0 1 10 0v13z" /></g>
    <rect className="st-cutting__rock" x="80" y="16" width="60" height="74" />
  </svg>
)
/** The server does not know what the curators have set for this exhibition, so the first picture is the made one, and the page takes over from there. */
const awake = () => () => {}
const useAwake = () => useSyncExternalStore(awake, () => true, () => false)
function useLogos() { const on = useAwake(); return on ? [setting('look', 'logo'), setting('look', 'logoSecond')] : ['', ''] }
function Frame({ state = '', children, label = 'ui-entry-title' }: { state?: string; children: ReactNode; label?: string }) {
  const { t, lang } = useT(), box = useRef<HTMLDivElement>(null), inner = useRef<HTMLDivElement>(null), [one, two] = useLogos(), letters = useLetters(lang, inner)
  useFit(box, inner)
  return (
    <div ref={box} className={`ui-entry${state}${letters === 'waits' ? ' is-lettering' : letters === 'plain' ? ' is-plain' : ''}`} data-ui role="group" aria-labelledby={label}>
      <div className="ui-entry__motif" aria-hidden="true"><svg preserveAspectRatio="xMidYMid slice"><defs><pattern id="ui-entry-pattern" width="72" height="72" patternUnits="userSpaceOnUse"><g fill="none" stroke="currentColor" strokeWidth="1"><path d="M36 16l20 20-20 20-20-20zM36 26l10 10-10 10-10-10zM0-10L10 0 0 10-10 0zM72-10L82 0 72 10 62 0zM0 62l10 10L0 82l-10-10zM72 62l10 10-10 10-10-10z" /></g></pattern></defs><rect width="100%" height="100%" fill="url(#ui-entry-pattern)" /></svg></div>
      <header className="ui-entry__brand" aria-label={t('entry.presentedBy')}><img className="ui-entry__logo ui-entry__logo--dc" src={one || '/brand/dc-handicrafts.png'} width={one ? undefined : 642} height={one ? undefined : 240} alt={one ? '' : 'DC Handicrafts'} decoding="async" draggable={false} /><img className="ui-entry__logo ui-entry__logo--iit" src={two || '/brand/iit-kharagpur.svg'} width={two ? undefined : 268} height={two ? undefined : 300} alt={two ? '' : t('entry.logoIit')} decoding="async" draggable={false} /></header>
      <div ref={inner} className="ui-entry__inner">{children}</div>
      <LanguageSwitch className="ui-entry__lang" />
      <div className="ui-entry__footer">{t('entry.footer')}</div>
    </div>
  )
}
/** What may be said below the tip when it takes longer. */
const LATE: Key[] = ['entry.slow', 'entry.slower', 'door.soon']
/** Not to be seen, read out or pressed, but its place is kept. */
const held = (on: boolean) => ({ 'data-held': on || undefined, 'aria-hidden': on || undefined })
/** The room of the buttons that come when all is here. */
function HeldActions() {
  const { t } = useT(), on = useAwake(), { still } = usePrefs(), may = (id: string) => !on || offered(id)
  return <div className="ui-entry__actions" {...held(true)}><span className="ui-btn ui-entry__wide">{t('door.enter')}</span>{may('guide') && <span className="ui-btn ui-btn--ghost ui-entry__wide">{t('walk.start')}</span>}{may('film') && <span className="ui-btn ui-btn--ghost ui-entry__wide">{t('door.film', { time: clock(filmEnd()) })}</span>}<p className="ui-entry__ready-note">{t(still ? 'door.still' : 'door.arrive')}</p><span className="st-switch st-entry__sound"><span /><b>{t('door.sound')}</b></span></div>
}
const LABELS: Key[] = ['door.opening', 'entry.works', 'entry.light', 'entry.step.ready']
const STEPS: Key[] = ['entry.step.rooms', 'entry.step.light', 'entry.step.ready']
/** The door. Server-rendered first, so there is something to read while the mountain loads. */
export function Shell({ progress, children, leaving, soon, onSoon }: { progress: number; children?: ReactNode; leaving?: boolean; /** they will go in by themselves */ soon?: boolean; /** the way in for whoever will not wait */ onSoon?: () => void }) {
  const { t, lang, site, num } = useT(), pct = Math.round(progress * 100), step = progress >= 1 ? 2 : progress > 0.9 ? 1 : 0, said = progress >= 1 ? 3 : step ? 2 : progress > 0.3 ? 1 : 0, label = t(LABELS[said]), { still } = usePrefs(), [touch, setTouch] = useState(false), [slow, setSlow] = useState(0), open = progress >= 1, late: Key | null = soon ? 'door.soon' : !slow ? null : slow > 1 && progress > 0.8 ? 'entry.slower' : 'entry.slow'
  useEffect(() => { const a = setTimeout(() => setTouch(matchMedia('(pointer: coarse)').matches), 0), b = setTimeout(() => setSlow(1), 9000), c = setTimeout(() => setSlow(2), 22000); return () => { clearTimeout(a); clearTimeout(b); clearTimeout(c) } }, [])
  return (
    <Frame state={`${leaving ? ' is-leaving' : ''}${open ? ' is-ready' : ''}${still ? ' is-still' : ''}`}>
      <Motif />
      <div className="ui-kicker">{t('entry.kicker')}</div>
      <h1 id="ui-entry-title" className="ui-entry__title">{site}</h1>
      <p className="ui-entry__subtitle">{t('door.line')}</p>
      <div className="ui-entry__rule" />
      <div className="ui-entry__status">
        <p className="ui-sr-live" aria-live="polite" aria-atomic="true">{label}</p>
        <div className="ui-entry__stage">{children ?? <HeldActions />}<div className="ui-entry__loading" {...held(!!children)} inert={!!children || undefined}>
          <div className="ui-progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-valuetext={`${label} ${num(pct)}%`} aria-label={t('door.opening')}>
            <div className="ui-progress__meta" aria-hidden="true"><span className="ui-progress__label ui-entry__pile">{LABELS.map((k, i) => <span key={k} {...held(i !== said)}>{t(k)}</span>)}</span><span className="ui-progress__pct ui-entry__pile"><span>{num(pct)}%</span><span {...held(true)}>{num(100)}%</span></span></div>
            <div className="ui-progress__track"><div className="ui-progress__bar" style={{ transform: `scaleX(${Math.max(0.02, progress)})`, transition: 'transform .4s' }} /></div>
            <ol className="ui-progress__steps" aria-hidden="true">{STEPS.map((k, i) => <li key={k} className={i < step ? 'is-done' : i === step ? 'is-current' : undefined}>{t(k)}</li>)}</ol>
          </div>
          {/* all that may stand here later has its place from the first moment: the page is fitted to its own height (useFit.ts), and the title would else shrink and grow with every tip and every late line */}
          <Tip shown={pct > 0} />
          <div className="ui-entry__pile" role="status">{LATE.map((k) => <p key={k} className="ui-entry__wait" {...held(k !== late)}>{t(k)}</p>)}</div>
          <button type="button" className="ui-btn ui-btn--ghost ui-entry__now" {...held(!slow || soon || !onSoon || open)} onClick={onSoon}>{t('door.now')}</button>
        </div></div>
        <p className="ui-entry__note">{t(touch ? 'entry.note.touch' : 'entry.note.desk')}</p>
        <p className="ui-entry__hint">{t(touch ? 'entry.hint.touch' : 'entry.hint.desk')}</p>
        <a className="ui-entry__guide" href={lang === 'en' ? '/guide' : `/guide?lang=${lang}`}>{t('trouble.read')}</a>
        <DraftNote className="ui-entry__draft" />
      </div>
    </Frame>
  )
}
const TIPS = ['1', '2', '3', '4', '5', '6', '7', '8']
/** Something worth knowing while the mountain loads; another every few seconds. */
function Tip({ shown }: { shown: boolean }) {
  const { t, lang } = useT(), own = setting('home', 'tips', { lang }), all = own.length ? own : TIPS, [i, setI] = useState(0), at = i % all.length
  useEffect(() => { const a = setTimeout(() => setI(Math.floor(Math.random() * TIPS.length)), 0), k = setInterval(() => setI((n) => n + 1), 5200); return () => { clearTimeout(a); clearInterval(k) } }, [])
  return <p className="ui-entry__tip" {...held(!shown)}><span className="ui-entry__tip-label">{t('entry.tip')}</span><span className="ui-entry__pile">{all.map((k, n) => <span className="ui-entry__tip-text" key={k} {...held(!shown || n !== at)}>{t(`tip.${k}` as Key)}</span>)}</span></p>
}
/** Pressed: the buttons are gone at once, and a bar moves until one is inside. */
function Entering() {
  const { t, figures } = useT(), k = useStone((s) => s.coming?.k ?? null), pct = k === null ? null : Math.round(k * 100)
  return <div className="ui-entry__loading"><div className="ui-progress st-entering" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct ?? undefined} aria-label={t('door.opening')}>
    <div className="ui-progress__meta" aria-hidden="true"><span className="ui-progress__label">{t('door.opening')}</span>{pct !== null && <span className="ui-progress__pct">{figures(`${pct}%`)}</span>}</div>
    <div className="ui-progress__track"><div className="ui-progress__bar" data-runs={pct === null || undefined} style={pct === null ? undefined : { transform: `scaleX(${Math.max(0.02, k!)})` }} /></div>
  </div></div>
}
export function Threshold({ leaving }: { leaving: boolean }) {
  const ready = useStone((s) => s.phase !== 'loading'), n = useStone((s) => s.progress), { still, sound } = usePrefs(), go = useRef<HTMLButtonElement>(null), { t } = useT(), [heard, setHeard] = useState('')
  /** The button shows at once that it was pressed, and goes on showing it until one is inside. */
  const way = (id: string, change: () => void) => ({ 'data-heard': heard === id || undefined, onClick: () => { setHeard(id); void through(change, id === 'enter') } })
  const [flies, setFlies] = useState(false), [soon, setSoon] = useState(false), linked = useMemo(() => { const l = readLink(); return !!(l.at || l.piece || l.zone || l.station) }, [])
  // one press is enough: whoever would not wait goes in by themselves, on foot, for the rooms under the flight are not there yet
  // the place was still on its way and they chose to stay out after all, or nothing led anywhere: the buttons come back
  useEffect(() => { if (!ready || leaving || (!heard && !soon)) return; let n = 0; const k = setInterval(() => { n = remains() ? n + 1 : 0; if (n > 2) { setHeard(''); setSoon(false) } }, 200); return () => clearInterval(k) }, [ready, leaving, heard, soon])
  useEffect(() => { if (soon && ready && !leaving) void through(() => enter({ arrival: false })) }, [soon, ready, leaving])
  useEffect(() => { if (!ready || leaving) return; const see = () => setFlies(airborne()), k = setInterval(see, 500), a = setTimeout(see, 0); return () => { clearInterval(k); clearTimeout(a) } }, [ready, leaving])
  useEffect(() => { if (ready && !leaving && !heard && !soon) go.current?.focus({ preventScroll: true }) }, [ready, leaving, heard, soon])
  return (
    <Shell progress={ready && !soon ? 1 : Math.min(n, 0.99)} leaving={leaving} soon={soon} onSoon={linked ? undefined : () => { setSoon(true); hurry() }}>
      {ready && heard ? <><Entering /><HeldActions /></> : ready && !soon ? <div className="ui-entry__actions">
        <button ref={go} type="button" className="ui-btn ui-entry__enter" disabled={leaving} {...way('enter', () => enter())}>{t('door.enter')}</button>
        {offered('guide') && <button type="button" className="ui-btn ui-btn--ghost ui-entry__tour" disabled={leaving} {...way('guide', () => startGuide())}>{t('walk.start')}</button>}
        {offered('film') && <button type="button" className="ui-btn ui-btn--ghost ui-entry__tour" disabled={leaving} {...way('film', playFilm)}>{t('door.film', { time: clock(filmEnd()) })}</button>}
        <p className="ui-entry__ready-note ui-entry__pile" role="status"><span>{still ? t('door.still') : heard ? t('door.opening') : flies ? t('door.arrive') : '\u00a0'}</span><span {...held(true)}>{t(still ? 'door.still' : 'door.arrive')}</span></p>
        <label className="st-switch st-entry__sound"><input type="checkbox" role="switch" checked={sound} onChange={(e) => setPrefs({ sound: e.target.checked })} /><span aria-hidden="true" /><b>{t('door.sound')}</b></label>
      </div> : undefined}
    </Shell>
  )
}
/** The museum is being loaded again with another picture quality: no door, only a moment's wait. */
export const Applying = ({ lost }: { lost?: boolean }) => { const { t } = useT(); return <div className="ui-boot st-applying" role="status"><p>{lost ? <>{t('trouble.lost')}<br />{t('room.coming')}</> : t('hud.applying')}</p></div> }
/** When the rooms cannot be drawn, the works can still be read. */
export function Trouble({ kind, least, retry }: { kind: 'nogl' | 'lost' | 'load'; /** there is no lighter picture to offer */ least?: boolean; retry: () => void }) {
  const { t, lang, site } = useT()
  return (
    <main className="st" lang={languageOf(lang).tag} dir={languageOf(lang).dir}><div className="ui-root"><Frame state=" is-ready" label="st-trouble">
      <div className="ui-kicker">{site}</div><div role="alert"><h1 id="st-trouble" className="ui-entry__title st-trouble">{t(`trouble.${kind}`)}</h1>{!(kind === 'lost' && least) && <p className="st-trouble__text">{t(`trouble.${kind}.text`)}</p>}</div><div className="ui-entry__rule" />
      <div className="ui-entry__actions"><a className="ui-btn" href={lang === 'en' ? '/guide' : `/guide?lang=${lang}`}>{t('trouble.read')}</a><button type="button" className="ui-btn ui-btn--ghost" onClick={retry}>{t(kind === 'nogl' ? 'trouble.check' : 'trouble.again')}</button></div>
    </Frame></div></main>
  )
}
