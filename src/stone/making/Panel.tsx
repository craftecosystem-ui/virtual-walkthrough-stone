'use client'
/** Beside a demonstration: its steps, its clock, and what is in the maker's hand. The work itself stays in view. */
import { useEffect, useRef, useState } from 'react'
import { useT } from '../i18n'
import { making } from '../i18n/more/making'
import { useStone } from '../engine/state'
import type { Station } from '../world/plan'
import { stamp } from '../ui/passport'
import { current } from '../ui/session'
import { SCRIPT, stepAt } from './words'
import './making.css'

const PLAY = 'M4 2.5v15l13-7.5Z', PAUSE = 'M4 3h4.5v14H4ZM11.5 3H16v14h-4.5Z', BACK = 'M3 3h2.6v14H3ZM17 3v14L6.5 10Z', NEXT = 'M14.4 3H17v14h-2.6ZM3 3l10.5 7L3 17Z', AGAIN = 'M10 3a7 7 0 1 1-6.7 5l2.4.7A4.5 4.5 0 1 0 10 5.5V9L4.6 4.4 10 0Z'
const Icon = ({ d }: { d: string }) => <svg viewBox="0 0 20 20" aria-hidden="true"><path d={d} /></svg>
const EPS = 1e-4

export default function Panel({ station }: { station: Station; onClose: () => void }) {
  const w = useT(), g = w.part(making), script = SCRIPT[station.id], still = useStone((s) => s.still), [t, setT] = useState(0), [playing, setPlaying] = useState(true), [ready, setReady] = useState(false), held = useRef(false)
  const live = () => current()?.live.get(station.id)
  useEffect(() => {
    let last = -1, seen = false, on: boolean | null = null
    const look = () => { const l = current()?.live.get(station.id); if (!l) return; setReady(true); if (l.t !== last) { last = l.t; setT(l.t) } if (!held.current && l.playing !== on) { on = l.playing; setPlaying(on) } if (l.t < 0.99) seen = true; else if (seen && l.t > 0.995) stamp(station.id) }
    const k = setInterval(look, 80); look()
    return () => { clearInterval(k); const l = current()?.live.get(station.id); if (l) l.playing = true } // nobody is holding it now
  }, [station.id])
  if (!script) return null
  const steps = script.steps, i = stepAt(steps, t), done = t > 0.995, last = steps.length - 1
  const go = (to: number, play?: boolean) => { const l = live(); if (!l) return; l.t = Math.min(1, Math.max(0, to)); if (play !== undefined) l.playing = play; setT(l.t); setPlaying(l.playing) }
  // where motion is reduced a step is shown finished, and the last one finished is the end of the work
  const toStep = (n: number) => go(still && n >= last ? 1 : n <= 0 ? 0 : steps[Math.min(n, last)].at + EPS)
  return (
    <div className="mk" lang={g.lang}>
      {!ready && <p className="st-hint" role="status">{g('making.wait')}</p>}
      <div className="mk-play" role="group" aria-label={g('making.playing')}>
        <button type="button" className="st-btn" aria-label={g('making.back')} disabled={!ready || t <= 0} onClick={() => toStep(!still && (t - steps[i].at) * script.seconds > 1.5 ? i : i - 1)}><Icon d={BACK} /></button>
        {still ? <button type="button" className="st-btn mk-go" disabled={!ready} onClick={() => toStep(done ? 0 : i + 1)}>{done ? g('making.start') : g('making.show')}</button>
          : <button type="button" className="st-btn st-btn--lit mk-go" disabled={!ready} onClick={() => (done ? go(0, true) : go(t, !playing))}><Icon d={done ? AGAIN : playing ? PAUSE : PLAY} />{done ? g('making.again') : playing ? w.t('shared.pause') : w.t('shared.play')}</button>}
        <button type="button" className="st-btn" aria-label={g('making.forward')} disabled={!ready || done} onClick={() => (i >= last ? go(1) : toStep(i + 1))}><Icon d={NEXT} /></button>
      </div>
      <div className="mk-time">
        <input type="range" min={0} max={1000} step={still ? 20 : 2} value={Math.round(t * 1000)} disabled={!ready} aria-label={g('making.move')} aria-valuetext={g('making.at', { n: i + 1, all: steps.length, name: g(steps[i].key) })}
          onChange={(e) => go(+e.target.value / 1000)} onPointerDown={() => { const l = live(); if (l?.playing) { held.current = true; l.playing = false } }}
          onPointerUp={() => { const l = live(); if (held.current && l) l.playing = true; held.current = false }} onPointerCancel={() => { const l = live(); if (held.current && l) l.playing = true; held.current = false }} />
        {steps.slice(1).map((s) => <i key={s.at} style={{ left: `calc(8px + (100% - 16px) * ${s.at})` }} />)}
      </div>
      {still && <p className="st-hint">{g('making.still')}</p>}
      <ol className="mk-steps" aria-label={g('making.steps')}>{steps.map((s, n) => (
        <li key={s.key} data-on={n === i || undefined}>
          <button type="button" className="mk-step" aria-current={n === i ? 'step' : undefined} aria-expanded={n === i} disabled={!ready} onClick={() => toStep(n)}><span>{w.num(n + 1)}</span>{g(s.key)}</button>
          {n === i && <div><p>{g(`${s.key}.text`)}</p>{s.hand.length > 0 && <p className="mk-tools">{g('making.hand', { tools: s.hand.map((t) => g(t)).join(', ').toLowerCase() })}</p>}</div>}
        </li>))}</ol>
    </div>
  )
}
