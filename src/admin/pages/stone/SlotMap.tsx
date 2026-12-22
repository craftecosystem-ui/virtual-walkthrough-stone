/** The building from above, one dot per place. Click a dot to stand the piece there; taken places say by whom. */
import { COURT, HALL, MARBLE, MONO, NAVE, SLOTS, WELL } from '../../../stone/world/plan'
import type { StonePiece } from '../../../stone/content/types'

const box = (x0: number, z0: number, x1: number, z1: number) => ({ x: Math.min(x0, x1), y: Math.min(z0, z1), width: Math.abs(x1 - x0), height: Math.abs(z1 - z0) })
const ROOMS = [box(-COURT.x, -COURT.z, COURT.x, COURT.z), box(-HALL.x, HALL.z1, HALL.x, HALL.z0), box(NAVE.x0, NAVE.zc - NAVE.half, NAVE.x1, NAVE.zc + NAVE.half), box(MARBLE.x1, MARBLE.zc - MARBLE.half, MARBLE.x0, MARBLE.zc + MARBLE.half), box(-WELL.half, WELL.zc - WELL.half, WELL.half, WELL.zc + WELL.half)]

export function SlotMap({ pieces, current, value, onPick }: { pieces: StonePiece[]; current: string; value: string; onPick: (slot: string) => void }) {
  const by = new Map(pieces.filter((p) => p.visible && !p.held).map((p) => [p.slot, p]))
  return (
    <svg className="stone-map" viewBox="-124 -174 224 218" role="group" aria-label="Plan of the building, north at the top">
      <g className="rooms">
        {ROOMS.map((r, i) => <rect key={i} {...r} rx={1} />)}
        <circle cx={MARBLE.domeX} cy={MARBLE.zc} r={MARBLE.domeR} />
        <rect className="solid" {...box(-MONO.half, MONO.z - MONO.half, MONO.half, MONO.z + MONO.half)} />
        <rect className="water" {...box(-WELL.pit, WELL.zc - WELL.pit, WELL.pit, WELL.zc + WELL.pit)} />
      </g>
      {SLOTS.map((s) => {
        const o = by.get(s.id), mine = s.id === value, other = !!o && o.id !== current, label = `${s.id}${other ? `, taken by ${o.title}` : mine ? ', here now' : ', free'}`
        return (
          <g key={s.id} role="button" tabIndex={0} aria-label={label} aria-pressed={mine} className={`slot${mine ? ' mine' : other ? ' taken' : ''}`} onClick={() => onPick(s.id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(s.id) } }}>
            <title>{label}</title>
            <circle className="hit" cx={s.x} cy={s.z} r={3.4} />
            <circle className="dot" cx={s.x} cy={s.z} r={mine ? 2.6 : 1.7} />
          </g>
        )
      })}
    </svg>
  )
}
