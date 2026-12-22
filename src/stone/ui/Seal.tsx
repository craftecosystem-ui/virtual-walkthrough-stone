import { STATION_BY_ID } from '../world/plan'
import { edge, MOTIF } from './seals'

/** One seal of the passport, pressed in red; or, not yet earned, the blank it will be cut into. */
export function Seal({ id, on = true }: { id: string; on?: boolean }) {
  const m = MOTIF[id]; if (!m) return null
  return (
    <svg className="st-seal" data-on={on || undefined} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <path className="st-seal__body" d={edge(id, !!STATION_BY_ID[id])} /><path className="st-seal__f" fillRule="evenodd" d={m.f} /><path className="st-seal__s" d={m.s} />
    </svg>
  )
}
