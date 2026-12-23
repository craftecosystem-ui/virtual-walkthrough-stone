'use client'
import { useEffect, useMemo, useRef } from 'react'
import { useStone } from '../engine/state'
import { useT } from '../i18n'
import { POOLS, STATIONS } from '../world/plan'
import { placesOf } from '../world/twins'
import { onView } from './content'
import { ROOMS, TERRACES } from './plan2d'
import { current, setPage } from './session'
import { useStamps } from './Todo'

/** Metres of the museum the small plan shows from side to side. */
const SPAN = 84
/** The plan in the corner: north is up, the visitor in the middle, the wedge is what they can see. A press opens the whole plan. */
export function MiniPlan() {
  const zone = useStone((s) => s.zone), pieces = useStone((s) => s.pieces), svg = useRef<SVGSVGElement>(null), me = useRef<SVGGElement>(null), done = useStamps(), { t, room } = useT()
  useEffect(() => {
    let raf = 0, x = NaN, z = 0, yaw = 0
    const tick = () => {
      raf = requestAnimationFrame(tick); const v = current()?.visitor; if (!v || !svg.current || !me.current || (v.pos.x === x && v.pos.z === z && v.yaw === yaw)) return
      x = v.pos.x; z = v.pos.z; yaw = v.yaw; svg.current.setAttribute('viewBox', `${(x - SPAN / 2).toFixed(2)} ${(z - SPAN / 2).toFixed(2)} ${SPAN} ${SPAN}`); me.current.setAttribute('transform', `translate(${x.toFixed(2)} ${z.toFixed(2)}) rotate(${((yaw * 180) / Math.PI).toFixed(1)})`)
    }
    tick(); return () => cancelAnimationFrame(raf)
  }, [])
  const dots = useMemo(() => onView(pieces).flatMap((p) => placesOf(p, pieces).map((s) => ({ id: p.id + s.id, s }))), [pieces])
  return (
    <button type="button" className="st-mini" data-ui aria-keyshortcuts="M" aria-label={`${t('bar.plan')}. ${room(zone).name}`} onClick={() => setPage({ sheet: 'map' })}>
      <svg ref={svg} viewBox="0 0 84 84" aria-hidden="true">
        {ROOMS.map((r) => <path key={r.id} d={r.d} className="st-map__room" data-on={zone === r.id || undefined} />)}
        {POOLS.map((p, i) => p.id === 'moat' ? null : p.id === 'pool' ? <rect key={i} x={p.x - p.half} y={p.z - p.half} width={p.half * 2} height={p.half * 2} className="st-mini__water" /> : <circle key={i} cx={p.x} cy={p.z} r={p.half} className="st-mini__water" />)}
        <path d={TERRACES} className="st-map__lines" />
        {dots.map(({ id, s }) => <circle key={id} cx={s.x} cy={s.z} r=".8" className="st-map__dot" />)}
        {STATIONS.map((s) => <path key={s.id} d={`M${s.x} ${s.z - 1.9}l1.9 1.9-1.9 1.9-1.9-1.9Z`} className="st-map__do" data-done={s.id in done || undefined} />)}
        <g ref={me} className="st-map__me"><path d="M0 0L11 -19A22 22 0 0 0 -11 -19Z" opacity=".28" /><path d="M0 -3.2L2.3 2.4 0 1.2 -2.3 2.4Z" /></g>
      </svg>
      <b aria-hidden="true">N</b>
    </button>
  )
}
