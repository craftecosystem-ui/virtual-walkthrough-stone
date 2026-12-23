/** The building from above, one dot per place. Click a dot to stand the piece there; taken places say by whom. */
import { outline, type Shape } from '../../../stone/world/outline'
import { LAYOUT, SLOTS, TIERS } from '../../../stone/world/plan'
import type { StonePiece } from '../../../stone/content/types'

/** The rooms that are drawn; the tower is solid but for its sanctum. */
const VIEW = '-100 -192 220 252', ROOMS = ['ring', 'court', 'hall', 'nave', 'marble', 'workshop', 'bazaar', 'stepwell', 'frieze', 'colossus', 'star', 'dome'].map((id) => LAYOUT.rooms.find((r) => r.id === id)!), TOWER = LAYOUT.rooms.find((r) => r.id === 'sanctum')!.drawn!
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
