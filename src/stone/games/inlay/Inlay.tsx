'use client'
import { useEffect, useState } from 'react'
import { score } from '../kit'
import { Choice, Fact, Table, useScene, useWords, type GameProps } from '../ui'
import { BORDERS, empty, GROUNDS, outline, read, SHAPES, STARTS, STONES, type Shape, type Stone, type Turn } from './design'
import { InlayScene, type Mode, type Stagey } from './scene'
import { setting } from '../../sutradhar/lines'
import { chosen } from '../../sutradhar/shown'

const KEPT = 'stone.inlay.v1'
const Form = ({ k }: { k: Shape }) => <svg viewBox="-0.1 -0.42 1.2 0.84" aria-hidden="true"><path fill="currentColor" d={`M${outline({ k, a: [0.02, 0], b: k === 'round' ? [0.66, 0] : [0.98, 0], s: 'jet', w: k === 'leaf' ? 0.42 : 0.62, c: 0 }).map(([x, y]) => `${(x + (k === 'round' ? 0.16 : 0)).toFixed(3)} ${(-y).toFixed(3)}`).join('L')}Z`} /></svg>
const FACTS = ['inlay.fact.name', 'inlay.fact.whole', 'inlay.fact.paint'] as const
export default function Inlay({ onDone }: GameProps) {
  const { w, g } = useWords(), { host, scene, trouble, again } = useScene((h) => new InlayScene(h)), [, bump] = useState(0), [shape, setShape] = useState<Shape>('petal'), [stone, setStone] = useState<Stone>('carnelian'), [mode, setMode] = useState<Mode>('set'), [arts, setArts] = useState<string[]>([]), [note, setNote] = useState<(typeof STARTS)[number]['v'] | null>(null)
  useEffect(() => {
    if (!scene) return; let was: Stagey = 'lay'; scene.onChange = () => { bump((n) => n + 1); try { localStorage.setItem(KEPT, JSON.stringify(scene.design)) } catch { /* storage blocked */ } if (scene.at === 'done' && was !== 'done') { score('inlay', scene.design.bits.length); onDone() } was = scene.at }
    let kept = null; try { kept = read(JSON.parse(localStorage.getItem(KEPT) ?? 'null')) } catch { /* spoiled or blocked */ } if (kept?.bits.length) scene.load(kept, false); setArts(scene.swatches()) }, [scene]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (scene) { scene.shape = shape; scene.stone = stone; scene.mode = mode; scene.shade() } }, [scene, shape, stone, mode])
  const d = scene?.design ?? empty(), at = scene?.at ?? 'lay', n = d.bits.length
  const keys = (e: KeyboardEvent) => {
    if (!scene) return false; const k = e.key, a = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] } as Record<string, [number, number]>)[k]
    if (scene.at === 'done') { if (a) { scene.walk(a[0] * 0.12, -a[1] * 0.06); return true } return false }
    if (scene.at === 'rub') { if (a) { const [x, y] = scene.padAt; for (let i = 1; i <= 4; i++) scene.rubAt([x + a[0] * 0.03 * i, y + a[1] * 0.03 * i]); return true } if (k === 'Enter') { scene.finish(); return true } return false }
    if (a) scene.nudge(...a); else if (k === 'q') scene.nudge(0, 0, 1); else if (k === 'e') scene.nudge(0, 0, -1); else if (k === '+' || k === '=') scene.nudge(0, 0, 0, 1.15); else if (k === '-') scene.nudge(0, 0, 0, 0.87); else if (k === 'Enter' || k === ' ') { setMode('set'); scene.setNow() } else if (k === 'Delete' || k === 'Backspace') scene.liftLast(); else if ((e.ctrlKey && k.toLowerCase() === 'z') || k === 'u') scene.undo(); else return false
    return true
  }
  const start = (v: string) => { const s = STARTS.find((q) => q.v === v); if (s) { scene?.load(s.d); setNote(s.v) } else { scene?.load(empty(d.turn, d.ground)); setNote(null) } }
  return (
    <Table host={host} scene={scene} keys={keys} trouble={trouble} again={again}
      how={at === 'lay' ? g('inlay.how.lay') : at === 'rub' ? g('inlay.how.rub') : g('inlay.how.done')}
      foot={at === 'lay' ? <><button type="button" className="st-btn" disabled={!scene?.canUndo} onClick={() => scene?.undo()}>{g('game.undo')}</button><button type="button" className="st-btn st-btn--lit" disabled={n < 1} onClick={() => scene?.polish()}>{g('inlay.polish')}</button></> : at === 'rub' ? <><button type="button" className="st-btn" onClick={() => scene?.back()}>{g('inlay.back')}</button><button type="button" className="st-btn st-btn--lit" onClick={() => scene?.finish()}>{g('inlay.rub')}</button></> : <><button type="button" className="st-btn" onClick={() => scene?.back()}>{g('inlay.change')}</button><button type="button" className="st-btn st-btn--lit" onClick={() => void scene?.save()}>{g('game.save')}</button></>}
      bench={at === 'lay' ? <>
        <Choice label={g('inlay.hand')} value={mode} set={setMode} cols={3} of={[{ v: 'set', name: g('inlay.set') }, { v: 'swap', name: g('inlay.swap') }, { v: 'lift', name: g('inlay.lift') }]} />
        {mode !== 'set' && <p className="gm-soft">{mode === 'swap' ? g('inlay.swap.how') : g('inlay.lift.how')}</p>}
        {mode === 'set' && <div className="gi-form"><Choice label={g('inlay.cut')} value={shape} set={setShape} cols={4} of={SHAPES.map((v) => ({ v, name: g(`inlay.shape.${v}`), art: <Form k={v} /> }))} /></div>}
        {mode !== 'lift' && <div className="gi-stone"><Choice label={w.t('work.stone')} value={stone} set={setStone} cols={5} of={STONES.map((v, i) => ({ v, name: g(`inlay.stone.${v}`), art: arts[i] ? <img src={arts[i]} alt="" width={64} height={64} /> : <i /> }))} /></div>}
        {scene?.full && <p role="status">{g('inlay.full')}</p>}
        <Choice label={g('inlay.repeat')} value={d.turn} set={(turn: Turn) => scene?.change({ turn })} of={[{ v: 'eight', name: g('inlay.eight') }, { v: 'mirror', name: g('inlay.mirror') }]} />
        <Choice label={g('inlay.table')} value={d.ground} set={(ground) => scene?.change({ ground })} cols={3} of={GROUNDS.map((v) => ({ v, name: g(`inlay.ground.${v}`) }))} />
        <Choice label={g('inlay.border')} value={d.border} set={(border) => scene?.change({ border, edge: border === d.border ? d.edge : [d.edge[0], stone] })} cols={4} of={BORDERS.map((v) => ({ v, name: g(`inlay.border.${v}`) }))} />
        <fieldset className="gm-set"><legend>{g('inlay.start')}</legend><div className="gm-choice">{chosen(STARTS, setting('games', 'inlay'), (s) => s.v).map((s) => <button key={s.v} type="button" onClick={() => start(s.v)}>{g(`inlay.start.${s.v}`)}</button>)}<button type="button" onClick={() => start('')}>{g('inlay.bare')}</button></div></fieldset>
        {note && <p className="gm-soft" role="status">{g(`inlay.start.${note}.note`)} {g('inlay.drawn')}</p>}
        <Fact>{g(FACTS[n % 3])}</Fact><p className="gm-credit">{g('inlay.painted')}</p></>
        : at === 'rub' ? <><div role="status"><h4>{g('inlay.rubbing')}</h4></div><div className="gm-meter" role="progressbar" aria-label={g('inlay.polished')} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((scene?.rubbed ?? 0) * 100)}><i style={{ transform: `scaleX(${Math.min(1, (scene?.rubbed ?? 0) / 0.9)})` }} /></div><Fact>{g('inlay.fact.polish')}</Fact></>
        : <div role="status"><h3>{g('inlay.yours')}</h3><p>{n === 1 ? g(`inlay.one.${d.turn}`) : g(`inlay.many.${d.turn}`, { n })}</p><p className="gm-soft">{g('inlay.stays')}</p></div>}>
      {null}
    </Table>
  )
}
