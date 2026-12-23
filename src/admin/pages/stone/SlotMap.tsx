/** The building from above, one dot per place. Click a dot to stand the piece there; taken places say by whom. */
import { outline, type Shape } from '../../../stone/world/outline'
import { C1, LAYOUT, SLOTS, TIERS, WATERS } from '../../../stone/world/plan'
import type { StonePiece } from '../../../stone/content/types'

/** The rooms that are drawn; the tower is solid but for its sanctum. */
const VIEW = '-114 -202 236 262', ROOMS = ['ring', 'court', 'hall', 'nave', 'marble', 'workshop', 'bazaar', 'stepwell', 'frieze', 'colossus', 'star', 'dome', 'dawn', 'moon', 'quarry', 'lotus', 'ante', ...[...Array(9)].map((_, k) => `cell${k + 1}`)].map((id) => LAYOUT.rooms.find((r) => r.id === id)!), TOWER = LAYOUT.rooms.find((r) => r.id === 'sanctum')!.drawn!
/** The Upper Walk lies right over the Ambulatory, so it is drawn by itself beside the building: where its middle is, and how small. */
const UP = { x: -76, z: -168, k: 0.42, rooms: LAYOUT.rooms.filter((r) => r.zone === 'upper') }
const onMap = (s: { x: number; z: number; zone: string }) => (s.zone === 'upper' ? { x: UP.x + (s.x - C1[0]) * UP.k, z: UP.z + (s.z - C1[1]) * UP.k } : s)
function Outlined({ shape, className, rx }: { shape: Shape; className?: string; rx?: number }) {
  const o = outline(shape), { x0, x1, z0, z1 } = o.box
  return shape.k === 'box' || shape.k === 'block' ? <rect className={className} x={x0} y={z0} width={x1 - x0} height={z1 - z0} rx={rx} /> : <path className={className} d={o.d()} />
}

export function SlotMap({ pieces, current, value, onPick }: { pieces: StonePiece[]; current: string; value: string; onPick: (slot: string) => void }) {
  const by = new Map(pieces.filter((p) => p.visible && !p.held).map((p) => [p.slot, p]))
  return (
    <svg className="stone-map" viewBox={VIEW} role="group" aria-label="Plan of the building, north at the top">
      <g className="rooms">
        {ROOMS.map((r) => <Outlined key={r.id} shape={r.shape} rx={1} />)}
        <Outlined className="solid" shape={TOWER} />
        <Outlined className="water" shape={TIERS[0]} />
        {WATERS.map((w) => <Outlined key={w.id} className="water" shape={w.shape(0)} />)}
        <g transform={`translate(${UP.x - C1[0] * UP.k} ${UP.z - C1[1] * UP.k}) scale(${UP.k})`}><title>One storey up: the Upper Walk</title>{UP.rooms.map((r) => <Outlined key={r.id} shape={r.shape} />)}</g>
      </g>
      {SLOTS.map((s) => {
        const o = by.get(s.id), mine = s.id === value, other = !!o && o.id !== current, at = onMap(s), label = `${s.id}${other ? `, taken by ${o.title}` : mine ? ', here now' : ', free'}`
        return (
          <g key={s.id} role="button" tabIndex={0} aria-label={label} aria-pressed={mine} className={`slot${mine ? ' mine' : other ? ' taken' : ''}`} onClick={() => onPick(s.id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(s.id) } }}>
            <title>{label}</title>
            <circle className="hit" cx={at.x} cy={at.z} r={3.4} />
            <circle className="dot" cx={at.x} cy={at.z} r={mine ? 2.6 : 1.7} />
          </g>
        )
      })}
    </svg>
  )
}
