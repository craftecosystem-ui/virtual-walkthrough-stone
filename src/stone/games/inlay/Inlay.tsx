'use client'
import { useEffect, useState } from 'react'
import { score } from '../kit'
import { Choice, Fact, Table, useScene, type GameProps } from '../ui'
import { BORDERS, empty, GROUNDS, outline, read, SHAPES, STARTS, STONES, type Border, type Ground, type Shape, type Stone, type Turn } from './design'
import { InlayScene, type Mode, type Stagey } from './scene'

const KEPT = 'stone.inlay.v1', NAMES: Record<Stone, string> = { carnelian: 'Carnelian', lapis: 'Lapis', jade: 'Jade', jet: 'Jet', pearl: 'Pearl shell', malachite: 'Malachite', honey: 'Yellow marble', turquoise: 'Turquoise', white: 'White marble', agate: 'Banded agate' }, FORM: Record<Shape, string> = { petal: 'Petal', ogee: 'Tulip', leaf: 'Leaf', drop: 'Drop', round: 'Round', lozenge: 'Lozenge', wedge: 'Wedge', stem: 'Stem' }, GROUND: Record<Ground, string> = { white: 'White', jet: 'Black', red: 'Red' }, EDGE: Record<Border, string> = { none: 'None', line: 'Bands', teeth: 'Teeth', beads: 'Beads' }
const Form = ({ k }: { k: Shape }) => <svg viewBox="-0.1 -0.42 1.2 0.84" aria-hidden="true"><path fill="currentColor" d={`M${outline({ k, a: [0.02, 0], b: k === 'round' ? [0.66, 0] : [0.98, 0], s: 'jet', w: k === 'leaf' ? 0.42 : 0.62, c: 0 }).map(([x, y]) => `${(x + (k === 'round' ? 0.16 : 0)).toFixed(3)} ${(-y).toFixed(3)}`).join('L')}Z`} /></svg>
const FACTS = ['In India this work is called parchin kari; in Florence, commesso, which means fitted together. The stones are cut to sit so close that the joins almost vanish.', 'Each stone is cut for its own place in the picture. In a mosaic the pieces are small and much alike. Here a whole petal can be one stone.', 'In Florence they called it painting in stone. Nothing is painted, though. Every colour is a different stone.', 'Rough stone looks pale because its surface scatters the light. Polish lets you see into it.']
export default function Inlay({ onDone }: GameProps) {
  const { host, scene, trouble, again } = useScene((h) => new InlayScene(h)), [, bump] = useState(0), [shape, setShape] = useState<Shape>('petal'), [stone, setStone] = useState<Stone>('carnelian'), [mode, setMode] = useState<Mode>('set'), [arts, setArts] = useState<string[]>([]), [note, setNote] = useState('')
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
  const start = (v: string) => { const s = STARTS.find((q) => q.v === v); if (s) { scene?.load(s.d); setNote(s.note) } else { scene?.load(empty(d.turn, d.ground)); setNote('') } }
  return (
    <Table host={host} scene={scene} keys={keys} trouble={trouble} again={again}
      how={at === 'lay' ? 'Drag across the table, from the foot of a stone to its tip. It is cut and set all the way round.' : at === 'rub' ? 'Rub the stones until the whole table shines.' : 'Drag to walk round it. The evening sky comes in through the screen behind.'}
      foot={at === 'lay' ? <><button type="button" className="st-btn" disabled={!scene?.canUndo} onClick={() => scene?.undo()}>Undo</button><button type="button" className="st-btn st-btn--lit" disabled={n < 1} onClick={() => scene?.polish()}>Polish it</button></> : at === 'rub' ? <><button type="button" className="st-btn" onClick={() => scene?.back()}>Back to the design</button><button type="button" className="st-btn st-btn--lit" onClick={() => scene?.finish()}>Rub it all for me</button></> : <><button type="button" className="st-btn" onClick={() => scene?.back()}>Change the design</button><button type="button" className="st-btn st-btn--lit" onClick={() => void scene?.save()}>Save picture</button></>}
      bench={at === 'lay' ? <>
        <Choice label="Hand" value={mode} set={setMode} cols={3} of={[{ v: 'set', name: 'Set' }, { v: 'swap', name: 'Swap' }, { v: 'lift', name: 'Lift out' }]} />
        {mode !== 'set' && <p className="gm-soft">{mode === 'swap' ? 'Tap a stone to cut it from the one you have chosen below.' : 'Tap a stone to take it out.'}</p>}
        {mode === 'set' && <div className="gi-form"><Choice label="Cut" value={shape} set={setShape} cols={4} of={SHAPES.map((v) => ({ v, name: FORM[v], art: <Form k={v} /> }))} /></div>}
        {mode !== 'lift' && <div className="gi-stone"><Choice label="Stone" value={stone} set={setStone} cols={5} of={STONES.map((v, i) => ({ v, name: NAMES[v], art: arts[i] ? <img src={arts[i]} alt="" width={64} height={64} /> : <i /> }))} /></div>}
        {scene?.full && <p role="status">The table is full. Lift a stone out to make room.</p>}
        <Choice label="Repeat" value={d.turn} set={(turn: Turn) => scene?.change({ turn })} of={[{ v: 'eight', name: 'Eight times round' }, { v: 'mirror', name: 'Mirrored' }]} />
        <Choice label="Table" value={d.ground} set={(ground) => scene?.change({ ground })} cols={3} of={GROUNDS.map((v) => ({ v, name: GROUND[v] }))} />
        <Choice label="Border" value={d.border} set={(border) => scene?.change({ border, edge: border === d.border ? d.edge : [d.edge[0], stone] })} cols={4} of={BORDERS.map((v) => ({ v, name: EDGE[v] }))} />
        <fieldset className="gm-set"><legend>Start from</legend><div className="gm-choice">{STARTS.map((s) => <button key={s.v} type="button" onClick={() => start(s.v)}>{s.name}</button>)}<button type="button" onClick={() => start('')}>A bare table</button></div></fieldset>
        {note && <p className="gm-soft" role="status">{note} Drawn for this game, not copied from a real table.</p>}
        <Fact>{FACTS[n % 3]}</Fact><p className="gm-credit">The stones are painted by the computer to look like the real ones.</p></>
        : at === 'rub' ? <><div role="status"><h4>Bringing up the colour</h4></div><div className="gm-meter" role="progressbar" aria-label="Polished" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((scene?.rubbed ?? 0) * 100)}><i style={{ transform: `scaleX(${Math.min(1, (scene?.rubbed ?? 0) / 0.9)})` }} /></div><Fact>{FACTS[3]}</Fact></>
        : <div role="status"><h3>Your table</h3><p>{n} {n === 1 ? 'cut' : 'different cuts'}, laid {d.turn === 'eight' ? 'eight times round' : 'in mirror'}.</p><p className="gm-soft">It stays here for you on this device.</p></div>}>
      {null}
    </Table>
  )
}
