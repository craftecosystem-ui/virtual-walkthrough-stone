'use client'
/** The map at the bottom left, as in the museum of clay: the whole mountain or only what is round the visitor, and a full-screen plan. All three are one drawing. */
import { useEffect, useMemo, useRef, useState } from 'react'
import { get, useStone } from '../engine/state'
import { useT } from '../i18n'
import { live, useLive } from '../live-visitors/live'
import { HALL, PILLARS, POOLS, STATIONS, ZONES, type ZoneId } from '../world/plan'
import { placesOf } from '../world/twins'
import { gatheringOf } from '../world/collection'
import { onView } from './content'
import { SheetFrame } from './Frame'
import { IconMap, IconMinus } from './icons'
import { ROOMS, TERRACES, VIEW } from './plan2d'
import { setPrefs, usePrefs } from './prefs'
import { current, setPage, visitPiece, visitRoom, visitStation } from './session'
import { useStamps } from './Todo'

type Kind = 'whole' | 'round' | 'full'
const [VX, VZ, VW, VH] = VIEW.split(' ').map(Number), ASPECT = VW / VH
/** Metres of the museum the round map shows from side to side. */
const SPAN = 88
/** Where each room's name is written, clear of what stands in it. */
const AT: Record<ZoneId, [number, number]> = { cleft: [20, 98], court: [0, -27], sanctum: [0, -4], hall: [0, HALL.z0 - 27], nave: [67, -4], marble: [-74, -4], workshop: [58, 18.9], bazaar: [-58, 18.9], stepwell: [0, -138], rim: [21, 49.4] }
const CONE = 34, HALF = (32 * Math.PI) / 180, cone = (l: number) => `M0 0L${(-Math.sin(HALF) * l).toFixed(2)} ${(-Math.cos(HALF) * l).toFixed(2)}A${l} ${l} 0 0 1 ${(Math.sin(HALF) * l).toFixed(2)} ${(-Math.cos(HALF) * l).toFixed(2)}Z`

interface Other { id: string; x: number; z: number; docent: boolean }
const NOBODY: Other[] = []
function useOthers(): Other[] {
  const on = !!useLive(), [list, setList] = useState(NOBODY)
  useEffect(() => {
    if (!on) return
    const k = setInterval(() => { const s = live(), next = s ? [...s.peers.values()].filter((p) => p.placed).map(({ id, x, z, docent }) => ({ id, x, z, docent })) : NOBODY; setList((was) => (was.length || next.length ? next : was)) }, 700)
    return () => clearInterval(k)
  }, [on])
  return on ? list : NOBODY
}

function Plan({ kind, hot, onHot, go }: { kind: Kind; hot?: ZoneId | null; onHot?: (z: ZoneId | null) => void; go: (z: ZoneId) => void }) {
  const zone = useStone((s) => s.zone), pieces = useStone((s) => s.pieces), done = useStamps(), { t, room, station } = useT(), others = useOthers()
  const svg = useRef<SVGSVGElement>(null), me = useRef<SVGGElement>(null), full = kind === 'full', round = kind === 'round', k = round ? 0.45 : full ? 0.7 : 1
  useEffect(() => {
    let raf = 0, x = NaN, z = 0, yaw = 0
    const tick = () => {
      raf = requestAnimationFrame(tick); const v = current()?.visitor; if (!v || !me.current || (v.pos.x === x && v.pos.z === z && v.yaw === yaw)) return
      x = v.pos.x; z = v.pos.z; yaw = v.yaw; me.current.setAttribute('transform', `translate(${x.toFixed(2)} ${z.toFixed(2)}) rotate(${((yaw * 180) / Math.PI).toFixed(1)})`)
      if (round) svg.current?.setAttribute('viewBox', `${(x - SPAN / 2).toFixed(2)} ${(z - SPAN / 2).toFixed(2)} ${SPAN} ${SPAN}`)
    }
    tick(); return () => cancelAnimationFrame(raf)
  }, [round])
  const works = useMemo(() => onView(pieces).flatMap((p) => placesOf(p, pieces).map((s) => ({ key: p.id + s.id, id: p.id, title: p.title, x: s.x, z: s.z, g: gatheringOf(p) }))), [pieces])
  const fixed = useMemo(() => <>
    <rect x={VX - 60} y={VZ - 60} width={VW + 120} height={VH + 120} fill={`url(#st-rock-${kind})`} />
    {ROOMS.map((r) => <path key={r.id} d={r.d} className={`ui-map__floor st-floor--${r.id}`} />)}
    {POOLS.map((p, i) => p.id === 'moat' ? <path key={i} className="st-water" fillRule="evenodd" d={`M-15 -19H15V11H-15ZM-10.5 -14.5V6.5H10.5V-14.5Z`} /> : p.id === 'pool' ? <rect key={i} x={p.x - p.half} y={p.z - p.half} width={p.half * 2} height={p.half * 2} className="st-water" /> : <circle key={i} cx={p.x} cy={p.z} r={p.half} className="st-water" />)}
    <path d={TERRACES} className="st-terrace" />
    {PILLARS.map(([x, z]) => <circle key={`${x},${z}`} cx={x} cy={z} r={1.05} className="st-pillar" />)}
  </>, [kind])
  return (
    <svg ref={svg} className={round ? 'st-disc' : full ? 'st-plan' : 'ui-map__svg'} viewBox={round ? `0 0 ${SPAN} ${SPAN}` : VIEW} style={round ? undefined : { aspectRatio: String(ASPECT), ['--map-aspect' as string]: String(ASPECT) }} role="group" aria-label={t('map.group')} data-kind={kind}>
      <defs>
        <radialGradient id={`st-cone-${kind}`} cx="0" cy="0" r={CONE * k} gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#8f3520" stopOpacity=".55" /><stop offset="1" stopColor="#8f3520" stopOpacity="0" /></radialGradient>
        <pattern id={`st-rock-${kind}`} width={5 * k} height={5 * k} patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><rect width={5 * k} height={5 * k} fill="#d9cbb6" /><path d={`M0 0H${5 * k}`} stroke="#a8917a" strokeWidth={0.7 * k} /></pattern>
      </defs>
      {fixed}
      {ROOMS.map((r) => { const name = room(r.id).name, on = zone === r.id; return (
        <path key={r.id} data-room={r.id} className={`ui-map__zone${on ? ' is-current' : ''}`} data-hot={hot === r.id || undefined} d={r.d} role="button" tabIndex={full ? -1 : 0} aria-label={t('map.goTo', { room: name })} aria-current={on ? 'location' : undefined}
          onClick={() => go(r.id)} onPointerEnter={() => onHot?.(r.id)} onPointerLeave={() => onHot?.(null)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); go(r.id) } }}><title>{t('map.goTo', { room: name })}</title></path>) })}
      {works.map((w) => <circle key={w.key} cx={w.x} cy={w.z} r={(full ? 1.7 : 1.9) * (round ? 0.55 : 1)} className="st-dot" data-g={w.g} {...(full ? { onClick: () => visitPiece(w.id, true) } : {})}>{full && <title>{w.title}</title>}</circle>)}
      {STATIONS.map((s) => { const r = (full ? 2.6 : 3.2) * (round ? 0.6 : 1); return <path key={s.id} d={`M${s.x} ${s.z - r}l${r} ${r}-${r} ${r}-${r}-${r}Z`} className="st-do" data-done={s.id in done || undefined} {...(full ? { onClick: () => visitStation(s.id) } : {})}>{full && <title>{station(s.id).name}</title>}</path> })}
      {ROOMS.map((r) => <text key={r.id} x={AT[r.id][0]} y={AT[r.id][1]} dominantBaseline="middle" className={`ui-map__label st-name${zone === r.id ? ' is-current' : ''}`}>{full ? room(r.id).name : t(`map.short.${r.id}`)}</text>)}
      {others.map((o) => <circle key={o.id} cx={o.x} cy={o.z} r={2.6 * k} className="st-other" data-docent={o.docent || undefined}><title>{t(o.docent ? 'live.guide' : 'live.visitor')}</title></circle>)}
      <g ref={me} className="st-me"><path d={cone(CONE * k)} fill={`url(#st-cone-${kind})`} /><circle className="ui-map__dot" r={3.6 * k} /></g>
      {!round && <g transform={`translate(${VX + 13} ${VZ + 16})`} aria-hidden="true"><path d="M0 -9L4 3 0 .6 -4 3Z" fill="#6f665c" /><text className="ui-map__north" y="12">N</text></g>}
    </svg>
  )
}

export const narrow = () => innerWidth <= 720
/** Shown or not until the visitor says otherwise: open where there is room for it. */
export const planShown = (plan: boolean | null) => plan ?? innerWidth > 900
export function MapCard({ yields }: { yields: boolean }) {
  const { plan, map } = usePrefs(), open = planShown(plan), { t } = useT(), [small, setSmall] = useState(narrow)
  useEffect(() => { const f = () => setSmall(narrow()); addEventListener('resize', f); return () => removeEventListener('resize', f) }, [])
  const go = (z: ZoneId) => { visitRoom(z); if (small) setPrefs({ plan: false }) }
  return (
    <div className="ui-map" hidden={small && yields} data-open={open || undefined}>
      {open ? (
        <div className="ui-map__card ui-panel ui-interactive">
          <div className="ui-map__head">
            <span className="ui-kicker">{t('map.button')}</span>
            <span className="st-mapseg" role="group" aria-label={t('map.kind')}>{(['whole', 'round'] as const).map((k) => <button key={k} type="button" data-map={k} aria-pressed={map === k} onClick={() => setPrefs({ map: k })}>{t(`map.${k}`)}</button>)}</span>
            <button type="button" className="ui-icon-btn" data-map="full" aria-label={t('map.full')} title={t('map.full')} aria-keyshortcuts="Shift+M" onClick={() => setPage({ sheet: 'map' })}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7" /></svg></button>
            <button type="button" className="ui-icon-btn" aria-label={t('hud.mapHide')} title={t('hud.mapHide')} onClick={() => setPrefs({ plan: false })}><IconMinus /></button>
          </div>
          {map === 'round' ? <div className="st-round"><Plan kind="round" go={go} /><b aria-hidden="true">N</b></div> : <Plan kind="whole" go={go} />}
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
        <Plan kind="full" hot={hot} onHot={setHot} go={visitRoom} />
        <div className="st-map__side">
          <ul className="st-legend"><li><i className="st-key-me" />{t('plan.here')}</li><li><i className="st-key-work" />{t('bar.works')}</li><li><i className="st-key-do" />{t('bar.todo')}</li>{others.length > 0 && <li><i className="st-key-other" />{t('live.title')}</li>}</ul>
          <p className="st-hint">{t('plan.key')}</p>
          <ol className="st-rooms">
            {ZONES.map((z) => {
              const n = count[z.id] ?? 0, k = STATIONS.filter((s) => s.zone === z.id).length, w = room(z.id)
              const what = [n === 1 ? t('count.work') : n ? t('count.works', { n }) : '', k === 1 ? t('count.todo') : k ? t('count.todos', { n: k }) : ''].filter(Boolean).join(', ')
              return (
                <li key={z.id}><button type="button" className="st-room" aria-current={zone === z.id ? 'location' : undefined} data-hot={hot === z.id || undefined} onClick={() => visitRoom(z.id)} onPointerEnter={() => setHot(z.id)} onPointerLeave={() => setHot(null)} onFocus={() => setHot(z.id)} onBlur={() => setHot(null)}>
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
