'use client'
/** The map at the bottom left, as in the museum of clay: the whole mountain or only what is round the visitor, and a full-screen plan. All three are one drawing. */
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { get, useStone } from '../engine/state'
import { useT, type Key } from '../i18n'
import { en } from '../i18n/en'
import { live, useLive } from '../live-visitors/live'
import { setting } from '../sutradhar/lines'
import { closed, roomsShown, stationsShown } from '../sutradhar/shown'
import { PILLARS, POOLS, type ZoneId } from '../world/plan'
import { placesOf } from '../world/twins'
import { gatheringOf } from '../world/collection'
import { onView } from './content'
import { SheetFrame } from './Frame'
import { IconMap, IconMinus } from './icons'
import { outline } from '../world/outline'
import { FLOORS, GROUND, fewNamesOn, namesOn, ROOMS, roomsOver, sheetAt, sheetOf, TERRACES, VIEW } from './plan2d'
import { LEAD, northOf } from './planNames'
import { house } from '../i18n/more/house'
import { pointOn } from './mapSpot'
import { planShown, setPrefs, usePrefs } from './prefs'
import { current, setPage, visitOnMap, visitPiece, visitRoom, visitStation, wishRoom } from './session'
import { useStamps } from './Todo'

type Kind = 'whole' | 'round' | 'full'
const [VX, VZ, VW, VH] = VIEW.split(' ').map(Number)
/** Metres of the museum the round map shows from side to side. */
const span = () => setting('map', 'span')
/** The size of the names on each map, in metres of the plan; planNames.ts finds their places by it. */
const LETTERS = { whole: 8.6, round: 4.6, full: 5.4 }, lettersOf = (kind: Kind) => LETTERS[kind] * setting('map', 'letters')
const SHORT = (id: ZoneId) => `map.short.${id}` as Key, hasShort = (id: ZoneId) => SHORT(id) in en
const CONE = 34, HALF = (32 * Math.PI) / 180, cone = (l: number) => `M0 0L${(-Math.sin(HALF) * l).toFixed(2)} ${(-Math.cos(HALF) * l).toFixed(2)}A${l} ${l} 0 0 1 ${(Math.sin(HALF) * l).toFixed(2)} ${(-Math.cos(HALF) * l).toFixed(2)}Z`

interface Other { id: string; x: number; y: number; z: number; docent: boolean }
const NOBODY: Other[] = []
function useOthers(): Other[] {
  const on = !!useLive(), [list, setList] = useState(NOBODY)
  useEffect(() => {
    if (!on) return
    const k = setInterval(() => { const s = live(), next = s ? [...s.peers.values()].filter((p) => p.placed).map(({ id, x, y, z, docent }) => ({ id, x, y, z, docent })) : NOBODY; setList((was) => (was.length || next.length ? next : was)) }, 700)
    return () => clearInterval(k)
  }, [on])
  return on ? list : NOBODY
}

function Plan({ kind, hot, onHot, go }: { kind: Kind; hot?: ZoneId | null; onHot?: (z: ZoneId | null) => void; go: (z: ZoneId, spot?: { x: number; y: number } | null, sheet?: string) => void }) {
  const zone = useStone((s) => s.zone), pieces = useStone((s) => s.pieces), done = useStamps(), w = useT(), { t, room, station, work } = w, others = useOthers(), north = northOf(w.part(house)('wall.north')), SPAN = span(), size = lettersOf(kind)
  // the map follows the visitor from floor to floor; another floor can be looked at, until one walks to a new floor oneself. A room pointed at in the list shows its own
  const [here, setHere] = useState(() => { const p = current()?.visitor.pos; return p ? sheetAt(p.x, p.z, p.y) : GROUND }), [other, setOther] = useState<{ from: string; to: string } | null>(null)
  // the floor chosen stays while the room pointed at is drawn on it: a click belongs to the floor one looks at. Only for a room that is not there does the sheet turn to that room's own
  const chosen = other?.from === here ? other.to : here, sheet = hot && !roomsOver(chosen).some((r) => r.id === hot) ? (FLOORS.includes(sheetOf(hot)) ? sheetOf(hot) : here) : chosen
  const base = useRef<SVGSVGElement>(null), me = useRef<SVGSVGElement>(null), full = kind === 'full', round = kind === 'round', k = round ? 0.45 : full ? 0.7 : 1
  useEffect(() => {
    let raf = 0, x = NaN, y = 0, z = 0, yaw = 0
    const tick = () => {
      raf = requestAnimationFrame(tick); const v = current()?.visitor; if (!v || !me.current || (v.pos.x === x && v.pos.y === y && v.pos.z === z && v.yaw === yaw)) return
      x = v.pos.x; y = v.pos.y; z = v.pos.z; yaw = v.yaw; setHere(sheetAt(x, z, y))
      // the drawing itself never changes while one walks: only layers move, which costs the page nothing
      const turn = `rotate(${(yaw * 180 / Math.PI).toFixed(1)}deg)`
      if (round) { me.current.style.transform = turn; if (base.current) base.current.style.transform = `translate(${((-(x - SPAN / 2 - VX) / VW) * 100).toFixed(3)}%, ${((-(z - SPAN / 2 - VZ) / VH) * 100).toFixed(3)}%)` }
      else me.current.style.transform = `translate(${(((x - VX) / VW) * 100).toFixed(3)}%, ${(((z - VZ) / VH) * 100).toFixed(3)}%) ${turn}`
    }
    tick(); return () => cancelAnimationFrame(raf)
  }, [round, SPAN])
  const works = useMemo(() => onView(pieces).flatMap((p) => placesOf(p, pieces).map((s) => ({ key: p.id + s.id, id: p.id, title: work(p).title, x: s.x, z: s.z, g: gatheringOf(p), sheet: sheetAt(s.x, s.z, s.y) }))), [pieces, work])
  // on a level that lies over other rooms, its own drawing is laid over theirs
  const over = roomsOver(sheet), rooms = over.length ? over : ROOMS
  const names = useMemo(() => (full ? namesOn : fewNamesOn)(size, (id) => (full ? room(id).name : setting('map', 'label', { room: id, lang: w.lang }) || (hasShort(id) ? t(SHORT(id)) : room(id).name)), sheet), [size, full, room, t, w.lang, sheet])
  const fixed = useMemo(() => <>
    <rect x={VX - SPAN} y={VZ - SPAN} width={VW + SPAN * 2} height={VH + SPAN * 2} fill={`url(#st-rock-${kind})`} />
    {ROOMS.map((r) => <path key={r.id} d={r.d} className={`ui-map__floor st-floor--${r.id}`} />)}
    {POOLS.map((p, i) => p.shape.k === 'circle' ? <circle key={i} cx={p.x} cy={p.z} r={p.half} className="st-water" /> : <path key={i} className="st-water" fillRule="evenodd" d={outline(p.shape).d()} />)}
    <path d={TERRACES} className="st-terrace" />
    {PILLARS.map(([x, z]) => <circle key={`${x},${z}`} cx={x} cy={z} r={1.05} className="st-pillar" />)}
  </>, [kind, SPAN])
  return (
    <div className={round ? 'st-disc' : `st-planbox${full ? ' st-planbox--full' : ''}`} data-kind={kind} style={{ '--map-aspect': (VW / VH).toFixed(3) } as CSSProperties}>
    <svg ref={base} className={round ? 'st-disc__plan' : full ? 'st-plan' : 'ui-map__svg'} viewBox={VIEW} style={round ? { width: `${(VW / SPAN) * 100}%` } : undefined} role="group" aria-label={t('map.group')}>
      <defs>
        <radialGradient id={`st-cone-${kind}`} cx="0" cy="0" r={CONE * k} gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#8f3520" stopOpacity=".55" /><stop offset="1" stopColor="#8f3520" stopOpacity="0" /></radialGradient>
        <pattern id={`st-rock-${kind}`} width={5 * k} height={5 * k} patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><rect width={5 * k} height={5 * k} fill="#d9cbb6" /><path d={`M0 0H${5 * k}`} stroke="#a8917a" strokeWidth={0.7 * k} /></pattern>
      </defs>
      {over.length ? <g opacity={0.35}>{fixed}</g> : fixed}
      {over.map((r) => <path key={`over-${r.id}`} d={r.d} className={`ui-map__floor st-floor--${r.id}`} />)}
      {rooms.map((r) => { const name = room(r.id).name, on = zone === r.id, off = closed(r.id), label = off ? t('room.closed', { room: name }) : t('map.goTo', { room: name }); return (
        <path key={r.id} data-room={r.id} className={`ui-map__zone${on ? ' is-current' : ''}`} data-hot={hot === r.id || undefined} d={r.d} role="button" tabIndex={full ? -1 : 0} aria-label={label} aria-disabled={off || undefined} aria-current={on ? 'location' : undefined}
          onClick={(e) => go(r.id, pointOn(base.current, e), sheet)} onPointerEnter={() => { onHot?.(r.id); wishRoom(r.id) }} onPointerLeave={() => { onHot?.(null); wishRoom(null) }} onFocus={() => wishRoom(r.id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); go(r.id) } }}><title>{label}</title></path>) })}
      {works.filter((w) => w.sheet === sheet).map((w) => <circle key={w.key} cx={w.x} cy={w.z} r={(full ? 1.7 : 1.9) * (round ? 0.55 : 1)} className="st-dot" data-g={w.g} {...(full ? { onClick: () => visitPiece(w.id, true) } : {})}>{full && <title>{w.title}</title>}</circle>)}
      {stationsShown().filter((s) => sheetAt(s.x, s.z, s.y) === sheet).map((s) => { const r = (full ? 2.6 : 3.2) * (round ? 0.6 : 1); return <path key={s.id} d={`M${s.x} ${s.z - r}l${r} ${r}-${r} ${r}-${r}-${r}Z`} className="st-do" data-done={s.id in done || undefined} {...(full ? { onClick: () => visitStation(s.id) } : {})}>{full && <title>{station(s.id).name}</title>}</path> })}
      {names.map((n) => n.curve ? <g key={n.id}><path id={`st-arc-${kind}-${n.id}`} d={n.curve} fill="none" /><text dominantBaseline="middle" className={`ui-map__label st-name${zone === n.id ? ' is-current' : ''}`} style={{ fontSize: `${size}px` }}><textPath href={`#st-arc-${kind}-${n.id}`} startOffset="50%">{n.lines[0]}</textPath></text></g> : <text key={n.id} x={n.x} y={n.z - ((n.lines.length - 1) * LEAD * size) / 2} dominantBaseline="middle" className={`ui-map__label st-name${zone === n.id ? ' is-current' : ''}`} style={{ fontSize: `${size}px` }}>{n.lines.map((l, i) => <tspan key={i} x={n.x} dy={i ? LEAD * size : 0}>{l}</tspan>)}</text>)}
      {others.filter((o) => sheetAt(o.x, o.z, o.y) === sheet).map((o) => <circle key={o.id} cx={o.x} cy={o.z} r={2.6 * k} className="st-other" data-docent={o.docent || undefined}><title>{t(o.docent ? 'live.guide' : 'live.visitor')}</title></circle>)}
      {!round && <g transform={`translate(${VX + 13} ${VZ + 16})`} aria-hidden="true"><path d="M0 -9L4 3 0 .6 -4 3Z" fill="#6f665c" />{north > 0 && <text className="ui-map__north" y="12" style={{ fontSize: `${north}px` }}>{w.part(house)('wall.north')}</text>}</g>}
    </svg>
    <svg ref={me} className={round ? 'st-me st-me--round' : 'st-me'} data-away={sheet !== here || undefined} viewBox={round ? `${-SPAN / 2} ${-SPAN / 2} ${SPAN} ${SPAN}` : `0 0 ${VW} ${VH}`} aria-hidden="true"><path d={cone(CONE * k)} fill={`url(#st-cone-${kind})`} /><circle className="ui-map__dot" r={3.6 * k} /></svg>
    {!round && FLOORS.length > 1 && <span className="st-mapseg st-floors" role="group" aria-label={t('map.floors')}>{[...FLOORS].reverse().map((f) => <button key={f} type="button" data-floor={f} data-here={f === here || undefined} aria-pressed={sheet === f} onClick={() => setOther(f === here ? null : { from: here, to: f })}>{t(`map.floor.${f}` as Key)}</button>)}</span>}
    </div>
  )
}

export const narrow = () => innerWidth <= 720
export { planShown }
export function MapCard({ yields }: { yields: boolean }) {
  const { plan, map } = usePrefs(), open = planShown(plan), w = useT(), { t } = w, [small, setSmall] = useState(narrow)
  useEffect(() => { const f = () => setSmall(narrow()); addEventListener('resize', f); return () => removeEventListener('resize', f) }, [])
  const go: typeof visitOnMap = (z, spot, sheet) => { visitOnMap(z, spot, sheet); if (small) setPrefs({ plan: false }) }
  return (
    <div className="ui-map" hidden={small && yields} data-open={open || undefined}>
      {open ? (
        <div className="ui-map__card ui-panel ui-interactive" style={{ '--map-aspect': (VW / VH).toFixed(3) } as CSSProperties}>
          <div className="ui-map__head">
            <span className="ui-kicker">{t('map.button')}</span>
            <span className="st-mapseg" role="group" aria-label={t('map.kind')}>{(['whole', 'round'] as const).map((k) => <button key={k} type="button" data-map={k} aria-pressed={map === k} onClick={() => setPrefs({ map: k })}>{t(`map.${k}`)}</button>)}</span>
            <button type="button" className="ui-icon-btn" data-map="full" aria-label={t('map.full')} title={t('map.full')} aria-keyshortcuts="Shift+M" onClick={() => setPage({ sheet: 'map' })}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7" /></svg></button>
            <button type="button" className="ui-icon-btn" aria-label={t('hud.mapHide')} title={t('hud.mapHide')} onClick={() => setPrefs({ plan: false })}><IconMinus /></button>
          </div>
          {map === 'round' ? <div className="st-round"><Plan kind="round" go={go} /><b aria-hidden="true">{w.part(house)('wall.north')}</b></div> : <Plan kind="whole" go={go} />}
        </div>
      ) : <button type="button" className="ui-map__toggle ui-panel" aria-label={t('hud.mapShow')} onClick={() => setPrefs({ plan: true })}><IconMap /><span>{t('map.button')}</span></button>}
    </div>
  )
}

/** The whole plan over the screen, with a list of the rooms beside it. */
export function MapSheet() {
  const zone = useStone((s) => s.zone), pieces = useStone((s) => s.pieces), [hot, setHot] = useState<ZoneId | null>(null), { t, room } = useT(), others = useOthers()
  const count = useMemo(() => { const n: Partial<Record<ZoneId, number>> = {}; for (const p of onView(pieces)) for (const s of placesOf(p, get().pieces)) n[s.zone] = (n[s.zone] ?? 0) + 1; return n }, [pieces])
  return (
    <SheetFrame title={t('plan.title')} kicker={t('map.button')} full>
      <div className="st-map">
        <Plan kind="full" hot={hot} onHot={setHot} go={visitOnMap} />
        <div className="st-map__side">
          <ul className="st-legend"><li><i className="st-key-me" />{t('plan.here')}</li><li><i className="st-key-work" />{t('bar.works')}</li><li><i className="st-key-do" />{t('bar.todo')}</li>{others.length > 0 && <li><i className="st-key-other" />{t('live.title')}</li>}</ul>
          <p className="st-hint">{t('plan.key')}</p>
          <ol className="st-rooms">
            {roomsShown().map((z) => {
              const n = count[z.id] ?? 0, k = stationsShown().filter((s) => s.zone === z.id).length, w = room(z.id)
              const what = [n === 1 ? t('count.work') : n ? t('count.works', { n }) : '', k === 1 ? t('count.todo') : k ? t('count.todos', { n: k }) : ''].filter(Boolean).join(', ')
              return (
                <li key={z.id}><button type="button" className="st-room" aria-current={zone === z.id ? 'location' : undefined} data-hot={hot === z.id || undefined} onClick={() => visitRoom(z.id)} onPointerEnter={() => { setHot(z.id); wishRoom(z.id) }} onPointerLeave={() => { setHot(null); wishRoom(null) }} onFocus={() => { setHot(z.id); wishRoom(z.id) }} onBlur={() => setHot(null)}>
                  <span className="st-room__name">{w.name}</span><span className="st-room__line">{w.line}</span><span className="st-room__n">{zone === z.id ? t('plan.here') : what}</span>
                </button></li>
              )
            })}
          </ol>
        </div>
      </div>
    </SheetFrame>
  )
}
