'use client'
/** The frame each game is drawn in: the picture, the bench of tools beside it, a line on how to play, and a pause. */
import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { still, type Stage } from './kit'

export interface GameProps { onDone: () => void }
export type Keys = (e: KeyboardEvent) => boolean | void

/** Makes a game's scene once its box is on the page, and frees it again. React's strict mode runs this twice, so it must hold no state outside. */
export function useScene<T extends { stage: Stage; dispose: () => void }>(make: (host: HTMLElement) => T): { host: RefObject<HTMLDivElement | null>; scene: T | null; trouble: boolean; again: () => void } {
  const host = useRef<HTMLDivElement>(null), [scene, set] = useState<T | null>(null), [trouble, setTrouble] = useState(false), [round, setRound] = useState(0), maker = useRef(make)
  useEffect(() => {
    let s: T | null = null
    try { s = maker.current(host.current!); s.stage.lost = () => setTrouble(true); set(s) } catch (e) { console.error('[stone] game', e); setTrouble(true) }
    return () => { s?.dispose(); set(null) }
  }, [round])
  return { host, scene, trouble, again: useCallback(() => { setTrouble(false); setRound((n) => n + 1) }, []) }
}

/** Keys pressed in a game stay in the game. Caught at the window, before the museum hears them, because focus falls back to the page when a pressed button goes away. Escape is left to the dialog. */
export function useKeys(keys: Keys | undefined, off = false) {
  const on = useRef(keys); useEffect(() => { on.current = keys })
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return
      e.stopPropagation(); const t = e.target instanceof HTMLElement ? e.target : document.body
      if (e.metaKey || e.altKey || (e.ctrlKey && e.key.toLowerCase() !== 'z') || /^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName) || (/^(Enter| |Spacebar)$/.test(e.key) && t.closest('button, a, summary'))) return
      if (!off && on.current?.(e)) e.preventDefault()
    }
    window.addEventListener('keydown', f, true); return () => window.removeEventListener('keydown', f, true)
  }, [off])
}

export function Table({ host, scene, how, keys, bench, children, trouble, again, foot }: { host: RefObject<HTMLDivElement | null>; scene: { stage: Stage } | null; how: ReactNode; keys?: Keys; bench: ReactNode; children?: ReactNode; trouble?: boolean; again?: () => void; /** always visible at the foot of the bench */ foot?: ReactNode }) {
  const side = useRef<HTMLElement>(null), [rest, setRest] = useState(false), go = useRef<HTMLButtonElement>(null)
  useKeys(keys, rest)
  useEffect(() => { scene?.stage.pause(rest); if (rest) go.current?.focus() }, [scene, rest])
  useEffect(() => { // the bench covers part of the picture
    const el = side.current; if (!el || !scene) return
    const f = () => { const s = scene.stage, wide = el.offsetWidth < s.w - 8; s.inset = wide ? { x: el.offsetWidth, y: 0 } : { x: 0, y: el.offsetHeight }; s.fit() }
    const ro = new ResizeObserver(f); ro.observe(el); f(); return () => ro.disconnect()
  }, [scene])
  return (
    <div className="gm" data-still={still() || undefined}>
      <div className="gm-stage" ref={host} />
      {children}
      <aside className="gm-bench" ref={side} aria-label="Tools">
        <div className="gm-bench__in"><p className="gm-how">{how}</p>{bench}</div>
        <div className="gm-foot">{foot}<button type="button" className="st-btn" onClick={() => setRest(true)}>Pause</button></div>
      </aside>
      {rest && <div className="gm-rest" role="group" aria-label="Paused"><div><h3>Resting</h3><p>{how}</p><p>Nothing here is timed. Your work stays on the bench.</p><button ref={go} type="button" className="st-go" onClick={() => { setRest(false); scene?.stage.canvas.focus({ preventScroll: true }) }}>Carry on</button></div></div>}
      {trouble && <div className="gm-rest" role="alert"><div><h3>The picture stopped</h3><p>This browser let go of the 3D drawing. It usually comes back at once.</p><button type="button" className="st-go" onClick={again}>Try again</button></div></div>}
    </div>
  )
}

/** One choice out of several, as buttons in a row. */
export function Choice<T extends string>({ label, value, of, set, cols }: { label: string; value: T; of: readonly { v: T; name: string; note?: string; art?: ReactNode }[]; set: (v: T) => void; cols?: number }) {
  return (
    <fieldset className="gm-set"><legend>{label}</legend>
      <div className="gm-choice" style={cols ? { gridTemplateColumns: `repeat(${cols}, 1fr)` } : undefined}>{of.map((q) => <button key={q.v} type="button" aria-pressed={value === q.v} data-art={q.art ? '' : undefined} onClick={() => set(q.v)}>{q.art}<span>{q.name}</span>{q.note && <small>{q.note}</small>}</button>)}</div>
    </fieldset>
  )
}
export const Range = ({ label, value, min, max, step, set, text }: { label: string; value: number; min: number; max: number; step: number; set: (v: number) => void; text?: string }) => <label className="gm-range"><span>{label}</span><input type="range" min={min} max={max} step={step} value={value} aria-valuetext={text} onChange={(e) => set(+e.target.value)} /></label>
/** Something true, learned by doing. */
export const Fact = ({ children }: { children: ReactNode }) => <p className="gm-fact">{children}</p>
