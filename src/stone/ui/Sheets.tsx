'use client'
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { useStone, type Tier } from '../engine/state'
import { LANGS, useT, type Key } from '../i18n'
import { canLocate, forgetPlace, locate, useDaylight } from './daylight'
import { GATHERINGS, gatheringOf, type Gathering } from '../world/collection'
import { STATIONS, ZONES, type ZoneId } from '../world/plan'
import { placesOf } from '../world/twins'
import { AccountSheet } from './Account'
import { makeCard } from './Card'
import { onView } from './content'
import { signOut, useDesk } from './desk'
import { Keys, SheetFrame } from './Frame'
import { BookSheet } from './GuestBook'
import { PassportSheet } from './PassportSheet'
import { ROOMS, TERRACES, VIEW } from './plan2d'
import { setPrefs, usePrefs, type Prefs } from './prefs'
import { canPhotograph, clock, copyLink, current, filmEnd, photograph, playFilm, saveView, setPage, visitPiece, visitRoom, type Sheet } from './session'
import { TodoSheet, useStamps } from './Todo'
import { hasVoice, onVoices, Speaker } from './voice'

function MapSheet() {
  const zone = useStone((s) => s.zone), pieces = useStone((s) => s.pieces), me = useRef<SVGGElement>(null), [hot, setHot] = useState<ZoneId | null>(null), { t, room } = useT(), done = useStamps()
  useEffect(() => {
    let raf = 0
    const tick = () => { const v = current()?.visitor; if (v && me.current) me.current.setAttribute('transform', `translate(${v.pos.x.toFixed(2)} ${v.pos.z.toFixed(2)}) rotate(${((v.yaw * 180) / Math.PI).toFixed(1)})`); raf = requestAnimationFrame(tick) }
    tick(); return () => cancelAnimationFrame(raf)
  }, [])
  const dots = useMemo(() => onView(pieces).flatMap((p) => placesOf(p, pieces).map((s) => ({ id: p.id + s.id, s, g: gatheringOf(p) }))), [pieces])
  return (
    <SheetFrame title={t('plan.title')} wide>
      <div className="st-map">
        <div className="st-map__draw">
          <svg viewBox={VIEW} aria-hidden="true" focusable="false">
            {ROOMS.map((r) => <path key={r.id} d={r.d} className="st-map__room" data-on={zone === r.id || undefined} data-hot={hot === r.id || undefined} onClick={() => visitRoom(r.id)} onPointerEnter={() => setHot(r.id)} onPointerLeave={() => setHot(null)} />)}
            <path d={TERRACES} className="st-map__lines" />
            {dots.map(({ id, s, g }) => <circle key={id} cx={s.x} cy={s.z} r="1.1" className="st-map__dot" data-g={g} />)}
            {STATIONS.map((s) => <path key={s.id} d={`M${s.x} ${s.z - 2.7}l2.7 2.7-2.7 2.7-2.7-2.7Z`} className="st-map__do" data-done={s.id in done || undefined} />)}
            <g ref={me} className="st-map__me"><path d="M0 -15L7 -4A9 9 0 0 0 -7 -4Z" opacity=".45" /><circle r="3.4" /></g>
          </svg>
          <p className="st-hint">{t('plan.key')}</p>
        </div>
        <ol className="st-rooms">
          {ZONES.map((z) => {
            const n = dots.filter((d) => d.s.zone === z.id).length, k = STATIONS.filter((s) => s.zone === z.id).length, w = room(z.id)
            const what = [n === 1 ? t('count.work') : n ? t('count.works', { n }) : '', k === 1 ? t('count.todo') : k ? t('count.todos', { n: k }) : ''].filter(Boolean).join(', ')
            return (
              <li key={z.id}>
                <button type="button" className="st-room" aria-current={zone === z.id ? 'location' : undefined} data-hot={hot === z.id || undefined} onClick={() => visitRoom(z.id)} onPointerEnter={() => setHot(z.id)} onPointerLeave={() => setHot(null)} onFocus={() => setHot(z.id)} onBlur={() => setHot(null)}>
                  <span className="st-room__name">{w.name}</span><span className="st-room__line">{w.line}</span>
                  <span className="st-room__n">{zone === z.id ? t('plan.here') : what}</span>
                </button>
              </li>
            )
          })}
        </ol>
      </div>
    </SheetFrame>
  )
}

const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
function WorksSheet() {
  const pieces = useStone((s) => s.pieces), [q, setQ] = useState(''), [mine, setMine] = useState(false), [from, setFrom] = useState<Gathering | ''>(''), { kept } = useDesk(), { t, room } = useT()
  const rooms = useMemo(() => { const k = plain(q.trim()), list = onView(pieces).filter((p) => (!mine || kept.has(p.id)) && (!from || gatheringOf(p) === from) && (!k || plain(`${p.title} ${p.place} ${p.date} ${p.material}`).includes(k))); return ZONES.map((z) => ({ z, list: list.filter((p) => placesOf(p, pieces)[0].zone === z.id) })).filter((r) => r.list.length) }, [pieces, q, mine, kept, from])
  const n = rooms.reduce((a, r) => a + r.list.length, 0)
  return (
    <SheetFrame title={t('works.title')} wide>
      <div className="st-find"><label htmlFor="st-q">{t('works.find')}</label><input id="st-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" /><p role="status">{n === 1 ? t('count.work') : t('count.works', { n })}</p></div>
      <div className="st-seg" role="group" aria-label={t('works.from')}>{(['', ...GATHERINGS] as const).map((g) => <button key={g} type="button" aria-pressed={from === g} onClick={() => setFrom(g)}>{t(g ? `works.${g}` : 'works.all')}</button>)}</div>
      <Switch on={mine} set={setMine}>{t('works.kept')}</Switch>
      {n === 0 && <p className="st-none">{mine && !q && !from ? t('works.nokept') : t('works.none', { q })}</p>}
      {rooms.map(({ z, list }) => (
        <section key={z.id} className="st-works" aria-labelledby={`st-w-${z.id}`}>
          <h3 id={`st-w-${z.id}`}>{room(z.id).name}</h3>
          <ul>{list.map((p) => <li key={p.id}><button type="button" className="st-work" onClick={() => visitPiece(p.id, true)}><span>{p.title}</span><small>{[p.place, p.date].filter(Boolean).join(', ') || p.credit}{kept.has(p.id) && `. ${t('work.kept')}`}</small></button></li>)}</ul>
        </section>
      ))}
    </SheetFrame>
  )
}

const Q: { v: Prefs['quality']; name: Key; note: Key }[] = [
  { v: 'auto', name: 'more.auto', note: 'more.auto.note' }, { v: 'low', name: 'more.low', note: 'more.low.note' },
  { v: 'medium', name: 'more.medium', note: 'more.medium.note' }, { v: 'high', name: 'more.high', note: 'more.high.note' },
]
const TIER: Record<Tier, Key> = { low: 'more.low', medium: 'more.medium', high: 'more.high' }
const KEYS: [Key, Key][] = [['keys.look', 'keys.look.how'], ['keys.walk', 'keys.walk.how'], ['keys.jump', 'keys.jump.how'], ['keys.swim', 'keys.swim.how'], ['keys.open', 'keys.open.how'], ['keys.stairs', 'keys.stairs.how'], ['keys.work', 'keys.work.how'], ['keys.hour', 'keys.hour.how'], ['keys.sheets', 'keys.sheets.how'], ['keys.sheets2', 'keys.sheets2.how']]
export function Switch({ on, set, children, note, disabled }: { on: boolean; set: (v: boolean) => void; children: ReactNode; note?: string; disabled?: boolean }) {
  return <label className="st-switch"><input type="checkbox" role="switch" checked={on} disabled={disabled} onChange={(e) => set(e.target.checked)} /><span aria-hidden="true" /><b>{children}{note && <small>{note}</small>}</b></label>
}
function MoreSheet({ live }: { live?: ReactNode }) {
  const p = usePrefs(), tier = useStone((s) => s.tier), { t, lang } = useT(), { online, user } = useDesk(), voice = useSyncExternalStore(onVoices, () => hasVoice(lang), () => false), shut = () => setPage({ sheet: null })
  return (
    <SheetFrame title={t('more.title')}>
      <fieldset className="st-set"><legend>{t('more.language')}</legend>
        <div className="st-langs">{LANGS.map((l) => <label key={l.id}><input type="radio" name="st-lang" checked={p.lang === l.id} onChange={() => setPrefs({ lang: l.id })} /><span lang={l.id} className="st-native">{l.native}</span></label>)}</div>
      </fieldset>
      {online && <div className="st-set"><h3>{t('book.title')}</h3><p className="st-row"><button type="button" className="st-btn" onClick={() => setPage({ sheet: 'book' })}>{t('bar.book')}</button>{user ? <><span className="st-hint">{t('account.as', { name: user.displayName })}</span><button type="button" className="st-btn" onClick={() => void signOut()}>{t('account.out')}</button></> : <button type="button" className="st-btn" onClick={() => setPage({ sheet: 'account' })}>{t('account.in')}</button>}</p></div>}
      {live}
      <div className="st-set"><h3>{t('more.take')}</h3><p className="st-row">{canPhotograph() && <button type="button" className="st-btn" onClick={() => void photograph()}>{t('more.photo')}</button>}<button type="button" className="st-btn" onClick={() => void makeCard()}>{t('more.card')}</button><button type="button" className="st-btn" onClick={() => { shut(); saveView() }}>{t('more.view')}</button><button type="button" className="st-btn" onClick={() => { shut(); void copyLink() }}>{t('more.link')}</button><button type="button" className="st-btn" onClick={() => { shut(); playFilm() }}>{t('door.film', { time: clock(filmEnd()) })}</button></p></div>
      <SunSet />
      <fieldset className="st-set"><legend>{t('more.sound')}</legend>
        <Switch on={p.sound} set={(sound) => setPrefs({ sound })} note={t('more.rooms.note')}>{t('more.rooms')}</Switch>
        <label className="st-range">{t('more.volume')}<input type="range" min="0" max="1" step="0.05" value={p.volume} disabled={!p.sound} onChange={(e) => setPrefs({ volume: +e.target.value })} /></label>
        {Speaker.available && <Switch on={p.voice} set={(voice) => setPrefs({ voice })} note={t(voice ? 'more.voice.note' : 'more.voice.none')}>{t('more.voice')}</Switch>}
      </fieldset>
      <fieldset className="st-set"><legend>{t('more.comfort')}</legend>
        <Switch on={p.still} set={(still) => setPrefs({ still })} note={t('more.still.note')}>{t('more.still')}</Switch>
        <Switch on={p.captions} set={(captions) => setPrefs({ captions })}>{t('more.captions')}</Switch>
        <Switch on={p.labels} set={(labels) => setPrefs({ labels })}>{t('more.labels')}</Switch>
        <Switch on={p.plan} set={(plan) => setPrefs({ plan })}>{t('more.plan')}</Switch>
        <Switch on={p.mouse} set={(mouse) => setPrefs({ mouse })} note={t('more.mouse.note')}>{t('more.mouse')}</Switch>
        <label className="st-range">{t('more.sense')}<input type="range" min="0.3" max="2.5" step="0.1" value={p.sense} disabled={!p.mouse} onChange={(e) => setPrefs({ sense: +e.target.value })} /></label>
      </fieldset>
      <fieldset className="st-set"><legend>{t('more.picture')}</legend>
        <div className="st-quality">{Q.map((q) => <label key={q.v}><input type="radio" name="st-quality" checked={p.quality === q.v} onChange={() => setPrefs({ quality: q.v })} /><span><b>{t(q.name)}</b><small>{t(q.note, { tier: t(TIER[tier]) })}</small></span></label>)}</div>
        <p className="st-hint">{t('more.reload')}</p>
      </fieldset>
      <div className="st-set"><h3>{t('more.about')}</h3><dl className="st-keys">{KEYS.map(([a, b]) => <div key={a}><dt>{t(a)}</dt><dd><Keys text={t(b)} /></dd></div>)}</dl></div>
      <p className="st-hint"><a href={lang === 'en' ? '/guide' : `/guide?lang=${lang}`}>{t('trouble.read')}</a> <a href="/credits">{t('more.credits')}</a></p>
    </SheetFrame>
  )
}
function SunSet() {
  const { place } = useDaylight(), { t } = useT(), [no, setNo] = useState(false); if (!canLocate()) return null
  return <div className="st-set"><h3>{t('sun.title')}</h3><p className="st-hint">{t('sun.note')}</p><p className="st-row"><button type="button" className="st-btn" onClick={() => { if (place.exact) forgetPlace(); else void locate().then((ok) => setNo(!ok)) }}>{t(place.exact ? 'sun.forget' : 'sun.use')}</button></p><p role="status">{no ? t('sun.none') : ''}</p></div>
}
export function Sheets({ sheet, live }: { sheet: Sheet; live?: ReactNode }) {
  switch (sheet) {
    case 'map': return <MapSheet />
    case 'works': return <WorksSheet />
    case 'todo': return <TodoSheet />
    case 'passport': return <PassportSheet />
    case 'book': return <BookSheet />
    case 'account': return <AccountSheet />
    case 'options': return <MoreSheet live={live} />
    default: return null
  }
}
