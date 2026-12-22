'use client'
import { useCallback, useEffect, useState } from 'react'
import { PIECE_BY_ID } from '../../world/collection'
import { best, noise, score } from '../kit'
import { Choice, Fact, Range, Table, useScene, type GameProps } from '../ui'
import { TOOLS, type Tool } from './block'
import { CarveScene, type Rock } from './scene'

const MASTERS = ['ganesha-red', 'buddha-meditation', 'krishna'].map((id) => PIECE_BY_ID[id]).filter((p) => p && !p.held)
const NAME: Record<Tool, { name: string; note: string; fact: string }> = {
  point: { name: 'Point', note: 'roughs out', fact: 'The point comes first. One sharp tip breaks away the bulk of the stone and leaves deep furrows behind it.' },
  claw: { name: 'Claw', note: 'finds the form', fact: 'The claw has teeth. It takes down the furrows and leaves fine parallel lines, which you can still see on many old statues.' },
  flat: { name: 'Flat', note: 'clears the marks', fact: 'The flat chisel shaves away the lines the claw left. Not every carver used a claw; some went straight from point to flat.' },
  abrasive: { name: 'Abrasive', note: 'smooths, then shines', fact: 'Rasps, then stone and grit, rub the surface smooth. Polish comes last and brings up the colour of the stone.' },
}
export default function Carve({ onDone }: GameProps) {
  const { host, scene, trouble, again } = useScene((h) => new CarveScene(h)), [tool, setTool] = useState<Tool>('point'), [rock, setRock] = useState<Rock>('marble'), [who, setWho] = useState('free'), [size, setSize] = useState(1), [light, setLight] = useState({ x: -0.62, y: 0.5 }), [turn, setTurn] = useState(0), [steady, setSteady] = useState(true), [show, setShow] = useState(false), [like, setLike] = useState({ there: 0, over: 0 }), [steps, setSteps] = useState(0), [busy, setBusy] = useState(false), [done, setDone] = useState(false), [said, say] = useState(''), [top, setTop] = useState(0)
  useEffect(() => { if (!scene) return; scene.onChange = () => { setSteps(scene.block.steps); setSize(scene.size); setBusy(scene.busy); if (scene.block.guide) setLike(scene.block.likeness()) }; void scene.master(null) }, [scene])
  useEffect(() => { if (!busy || !scene) return; const t = setInterval(() => setLike(scene.block.likeness()), 500); return () => clearInterval(t) }, [busy, scene])
  const pick = useCallback((t: Tool) => { setTool(t); scene?.pick(t) }, [scene]), grow = (v: number) => { setSize(v); if (scene) { scene.size = v; scene.stage.invalidate() } }, lamp = (x: number, y: number) => { setLight({ x, y }); if (scene) { scene.light = { x, y }; scene.stage.invalidate() } }, spin = (v: number) => { setTurn(v); if (scene) { scene.turn = v; scene.stage.invalidate() } }
  const master = who === 'free' ? null : MASTERS.find((p) => p.id === who) ?? null
  const follow = (v: string) => { setWho(v); setDone(false); setShow(false); setLike({ there: 0, over: 0 }); setTop(best()[`carve-${v}`] ?? 0); if (scene) { scene.show = false; scene.master(v === 'free' ? null : v).catch(() => { setWho('free'); say('That drawing could not be fetched.') }) } }
  const finish = () => { if (!scene) return; scene.busy = false; setDone(true); setShow(false); scene.show = false; noise.done(); if (master) { const l = scene.block.likeness(); setLike(l); if (score(`carve-${master.id}`, Math.round(l.there * 100))) setTop(Math.round(l.there * 100)) } onDone() }
  const keys = (e: KeyboardEvent) => {
    if (!scene) return false; const k = e.key, d = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] } as Record<string, [number, number]>)[k]
    if (d) { scene.nudge(...d); if (e.shiftKey) scene.blow() } else if (k === ' ' || k === 'Enter') scene.blow(); else if (/^[1-4]$/.test(k)) pick(TOOLS[+k - 1]); else if (k === '+' || k === '=') grow(Math.min(2.2, size + 0.15)); else if (k === '-') grow(Math.max(0.45, size - 0.15)); else if (k.toLowerCase() === 'z') scene.undo(); else return false
    return true
  }
  const pct = Math.round(like.there * 100), over = Math.round(like.over * 100)
  return (
    <Table host={host} scene={scene} keys={keys} trouble={trouble} again={again}
      how={master ? 'There is a figure inside, drawn in chalk. Drag to carve down to it: point first, then claw, flat and abrasive.' : 'Drag across the stone to carve it. Stay in one place to go deeper.'}
      foot={<><button type="button" className="st-btn" disabled={!steps} onClick={() => scene?.undo()}>Undo</button><button type="button" className="st-btn" onClick={() => void scene?.save().then((ok) => say(ok ? 'Picture saved.' : 'The picture could not be saved.'))}>Save picture</button><button type="button" className="st-btn st-btn--lit" disabled={!steps} onClick={finish}>Lay down the tools</button></>}
      bench={<>
        <Choice label="Tool" value={tool} set={pick} of={TOOLS.map((v) => ({ v, name: NAME[v].name, note: NAME[v].note }))} />
        <Range label="Size of the tool" min={0.45} max={2.2} step={0.05} value={size} set={grow} />
        {master && <section className="gm-set"><h4 className="gm-num">{pct}% at the master’s line</h4><div className="gm-meter" aria-hidden="true"><i style={{ transform: `scaleX(${like.there})` }} /></div>
          <p className="gm-soft">{over > 0 ? `${over}% is cut too deep. ` : ''}{top ? `Your best is ${top}%.` : ''}</p>
          <div className="gm-row"><button type="button" className="st-btn" aria-pressed={show} onClick={() => { setShow(!show); if (scene) scene.show = !show }}>Show what is left</button><button type="button" className="st-btn" onClick={() => { if (!scene) return; if (scene.busy) { scene.busy = false; scene.block.end(); scene.onChange() } else { setDone(false); scene.help() } }}>{busy ? 'Stop the apprentice' : 'Ask the apprentice'}</button></div>
          {show && <p className="gm-soft">Orange is stone still to remove. Blue stripes are too deep.</p>}
          <label className="st-switch"><input type="checkbox" checked={steady} onChange={(e) => { setSteady(e.target.checked); if (scene) scene.block.steady = e.target.checked }} /><span aria-hidden="true" /><b>Steady hand<br /><small className="gm-soft">The tools stop before they spoil the figure</small></b></label></section>}
        <Fact>{NAME[tool].fact}</Fact>
        <Choice label="What to carve" value={who} set={follow} of={[{ v: 'free', name: 'Free hand' }, ...MASTERS.map((p) => ({ v: p.id, name: p.title }))]} />
        {!master && <Choice label="Stone" value={rock} set={(v) => { setRock(v); void scene?.dress(v) }} of={[{ v: 'marble', name: 'Marble' }, { v: 'sandstone', name: 'Sandstone' }]} />}
        <section className="gm-set"><Range label="Lamp, left to right" min={-0.95} max={0.95} step={0.05} value={light.x} set={(v) => lamp(v, light.y)} /><Range label="Lamp, low to high" min={-0.9} max={0.9} step={0.05} value={light.y} set={(v) => lamp(light.x, v)} /><Range label="Turn the block" min={-0.75} max={0.75} step={0.05} value={turn} set={spin} /></section>
        <button type="button" className="st-btn" onClick={() => { setDone(false); scene?.fresh(); setSteps(0) }}>Take a fresh block</button>
      </>}>
      <p className="st-vh" role="status">{said}</p>
      {done && <div className="gm-card" role="status"><h3>{master ? (pct >= 80 ? 'The master would nod' : pct >= 40 ? 'The figure is in there' : 'A good beginning') : 'It is yours'}</h3>
        <p>{master ? `${pct}% of the stone has reached the surface of “${master.title}”, a piece from the workshop’s own collection. The drawing you followed was measured from its scan.` : 'No stone can be put back, so every carver learns to stop. Turn the lamp low from one side to see your marks.'}</p>
        <div className="gm-row"><button type="button" className="st-btn" onClick={() => setDone(false)}>Keep carving</button><button type="button" className="st-btn" onClick={() => { let a = 0; const t = setInterval(() => { a += 0.06; lamp(-0.85 * Math.cos(a), 0.55 * Math.sin(a) + 0.1); if (a > Math.PI) clearInterval(t) }, 40) }}>Walk the lamp round it</button></div></div>}
    </Table>
  )
}
