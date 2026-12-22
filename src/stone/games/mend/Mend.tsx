'use client'
import { useCallback, useEffect, useState } from 'react'
import { PIECE_BY_ID } from '../../world/collection'
import { best, score } from '../kit'
import { Choice, Fact, Range, Table, useScene, type GameProps } from '../ui'
import type { Answer, Level } from './rules'
import { MendScene } from './scene'

const FIGURES = [['cycladic-figure', 7], ['octavia', 9], ['mourner', 10], ['gudea', 12]] as const
const LEVELS: { v: Level; name: string; note: string }[] = [{ v: 'gentle', name: 'Gentle', note: 'the right way round, with an outline' }, { v: 'steady', name: 'Steady', note: 'pieces are turned' }, { v: 'patient', name: 'Patient', note: 'any way up' }]
const FACTS = ['Conservators often join fragments dry first, without any glue, to be sure of the order. One wrong join early on can leave the last piece with no room.', 'Broken faces are not trimmed to fit. The rough surface is what locks two pieces together, so it is kept clean and is handled as little as possible.', 'Modern repairs are planned so that they can be undone. Someone later may know better.', 'Broken faces wear like any other stone. When old ones have eroded, the fragments often no longer fit closely.']
const SAY: Record<Answer | 'back', string> = { joined: 'It holds.', far: 'Not there. The piece is back on the table.', turned: 'Close, but it wants turning.', nothing: 'Nothing to hold it yet. Build up from what is standing.', back: '' }
export default function Mend({ onDone }: GameProps) {
  const { host, scene, trouble, again } = useScene((h) => new MendScene(h)), [id, setId] = useState<string>('cycladic-figure'), [level, setLevel] = useState<Level>('gentle'), [left, setLeft] = useState(-1), [held, setHeld] = useState(-1), [said, say] = useState(''), [shown, setShown] = useState(0), [fail, setFail] = useState(false), [lamp, setLamp] = useState(-0.8), p = PIECE_BY_ID[id], n = FIGURES.find((f) => f[0] === id)![1]
  const open = useCallback((i: string, l: Level) => { if (!scene) return; setShown(0); setLeft(-1); say(''); setFail(false); scene.open(i, l).catch((e) => { console.error('[stone] mend', e); setFail(true) }) }, [scene])
  useEffect(() => { if (!scene) return; scene.onChange = () => { setLeft(scene.left); setHeld(scene.held) }; scene.onSay = (a) => say(SAY[a]); open('cycladic-figure', 'gentle') }, [scene, open])
  const done = left === 0 && !!scene?.total, key = `mend-${id}-${level}`
  useEffect(() => { if (done) { score(key, n - 1 - shown); onDone() } }, [done]) // eslint-disable-line react-hooks/exhaustive-deps
  const help = () => { setShown((s) => s + 1); scene?.show(); say('That is where it goes.') }
  const keys = (e: KeyboardEvent) => {
    if (!scene) return false; const k = e.key.toLowerCase(), d = ({ arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, 1], arrowdown: [0, -1] } as Record<string, [number, number]>)[k]
    if (d) { if (scene.held < 0) scene.next(); scene.move(...d) } else if (k === 'n') scene.next(e.shiftKey ? -1 : 1); else if (k === 'q') scene.turn('y', -1); else if (k === 'e') scene.turn('y', 1); else if (k === 'r') scene.turn('x', -1); else if (k === 'f') scene.turn('x', 1); else if (k === 'enter' || k === ' ') scene.set(); else if (k === 'h') help(); else return false
    return true
  }
  const T = ({ a, d, children }: { a: 'x' | 'y' | 'z'; d: number; children: string }) => <button type="button" className="st-btn" disabled={held < 0} onClick={() => scene?.turn(a, d)}>{children}</button>
  const top = best()[key]
  return (
    <Table host={host} scene={scene} keys={keys} trouble={trouble || fail} again={fail ? () => open(id, level) : again}
      how={level === 'gentle' ? 'Drag each piece to its place in the figure. Start from the base and work up.' : 'Turn each piece until it matches, then drag it to its place. Start from the base and work up.'}
      foot={<><button type="button" className="st-btn" disabled={left <= 0} onClick={help}>Show me one</button><button type="button" className="st-btn" onClick={() => { setShown(0); say(''); scene?.again() }}>Start again</button></>}
      bench={<>
        <div><h4 className="gm-num" role="status">{left < 0 ? 'Fetching the pieces…' : done ? 'Whole again' : `${left} of ${n} still to set`}</h4><p className="gm-soft" role="status">{said || (done ? '' : 'The lowest piece is standing already.')}</p></div>
        {level !== 'gentle' && <section className="gm-set"><p className="gm-soft">{held < 0 ? 'Pick up a piece to turn it.' : 'Turn the piece you hold'}</p><div className="gm-row"><T a="y" d={-1}>Turn left</T><T a="y" d={1}>Turn right</T></div>{level === 'patient' && <div className="gm-row"><T a="x" d={-1}>Tip back</T><T a="x" d={1}>Tip forward</T></div>}</section>}
        <Choice label="How hard" value={level} set={(v) => { setLevel(v); open(id, v) }} of={LEVELS} cols={1} />
        <Choice label="Figure" value={id} set={(v) => { setId(v); open(v, level) }} of={FIGURES.map(([v, k]) => ({ v: v as string, name: `${PIECE_BY_ID[v].title}, ${k} pieces`, art: <img src={`/games/thumb/${v}.webp`} alt="" width={320} height={320} loading="lazy" /> }))} />
        <Fact>{FACTS[Math.max(0, FIGURES.findIndex((f) => f[0] === id))]}</Fact>
        <Range label="Lamp" min={-2} max={2} step={0.1} value={lamp} set={(v) => { setLamp(v); scene?.light(v) }} />
        <p className="gm-credit">We broke a copy of the scan. The real one is not broken like this. {p.credit}. {p.license}.</p>
      </>}>
      {done && <div className="gm-card" role="status"><h3>Whole again</h3><p><b>{p.title}</b>. {[p.place, p.date, p.material].filter(Boolean).join(', ')}.</p><p>{p.text}</p><p className="gm-soft">{shown ? `You were shown ${shown} of ${n - 1}.` : 'You set every piece yourself.'}{top !== undefined && shown > 0 && top > n - 1 - shown ? ` Your best is ${top}.` : ''}</p>
        <div className="gm-row"><button type="button" className="st-btn" onClick={() => void scene?.save()}>Save picture</button><button type="button" className="st-btn st-btn--lit" onClick={() => { const i = (FIGURES.findIndex((f) => f[0] === id) + 1) % FIGURES.length; setId(FIGURES[i][0]); open(FIGURES[i][0], level) }}>Mend another</button></div></div>}
    </Table>
  )
}
