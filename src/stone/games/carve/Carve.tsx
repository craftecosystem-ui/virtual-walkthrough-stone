'use client'
import { useCallback, useEffect, useState } from 'react'
import { PIECE_BY_ID } from '../../world/collection'
import { best, noise, score } from '../kit'
import { Choice, Fact, Range, Table, useScene, useWords, type GameProps } from '../ui'
import { TOOLS, type Tool } from './block'
import { CarveScene, type Rock } from './scene'

const MASTERS = ['ganesha-red', 'buddha-meditation', 'krishna'].map((id) => PIECE_BY_ID[id]).filter((p) => p && !p.held)
export default function Carve({ onDone }: GameProps) {
  const { w, g } = useWords(), { host, scene, trouble, again } = useScene((h) => new CarveScene(h)), [tool, setTool] = useState<Tool>('point'), [rock, setRock] = useState<Rock>('marble'), [who, setWho] = useState('free'), [size, setSize] = useState(1), [light, setLight] = useState({ x: -0.62, y: 0.5 }), [turn, setTurn] = useState(0), [steady, setSteady] = useState(true), [show, setShow] = useState(false), [like, setLike] = useState({ there: 0, over: 0 }), [steps, setSteps] = useState(0), [busy, setBusy] = useState(false), [done, setDone] = useState(false), [said, say] = useState(''), [top, setTop] = useState(0)
  useEffect(() => { if (!scene) return; scene.onChange = () => { setSteps(scene.block.steps); setSize(scene.size); setBusy(scene.busy); if (scene.block.guide) setLike(scene.block.likeness()) }; void scene.master(null) }, [scene])
  useEffect(() => { if (!busy || !scene) return; const t = setInterval(() => setLike(scene.block.likeness()), 500); return () => clearInterval(t) }, [busy, scene])
  const pick = useCallback((t: Tool) => { setTool(t); scene?.pick(t) }, [scene]), grow = (v: number) => { setSize(v); if (scene) { scene.size = v; scene.stage.invalidate() } }, lamp = (x: number, y: number) => { setLight({ x, y }); if (scene) { scene.light = { x, y }; scene.stage.invalidate() } }, spin = (v: number) => { setTurn(v); if (scene) { scene.turn = v; scene.stage.invalidate() } }
  const master = who === 'free' ? null : MASTERS.find((p) => p.id === who) ?? null
  const follow = (v: string) => { setWho(v); setDone(false); setShow(false); setLike({ there: 0, over: 0 }); setTop(best()[`carve-${v}`] ?? 0); if (scene) { scene.show = false; scene.master(v === 'free' ? null : v).catch(() => { setWho('free'); say(g('carve.unfetched')) }) } }
  const finish = () => { if (!scene) return; scene.busy = false; setDone(true); setShow(false); scene.show = false; noise.done(); if (master) { const l = scene.block.likeness(); setLike(l); if (score(`carve-${master.id}`, Math.round(l.there * 100))) setTop(Math.round(l.there * 100)) } onDone() }
  const keys = (e: KeyboardEvent) => {
    if (!scene) return false; const k = e.key, d = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] } as Record<string, [number, number]>)[k]
    if (d) { scene.nudge(...d); if (e.shiftKey) scene.blow() } else if (k === ' ' || k === 'Enter') scene.blow(); else if (/^[1-4]$/.test(k)) pick(TOOLS[+k - 1]); else if (k === '+' || k === '=') grow(Math.min(2.2, size + 0.15)); else if (k === '-') grow(Math.max(0.45, size - 0.15)); else if (k.toLowerCase() === 'z') scene.undo(); else return false
    return true
  }
  const pct = Math.round(like.there * 100), over = Math.round(like.over * 100)
  return (
    <Table host={host} scene={scene} keys={keys} trouble={trouble} again={again}
      how={master ? g('carve.how.master') : g('carve.how.free')}
      foot={<><button type="button" className="st-btn" disabled={!steps} onClick={() => scene?.undo()}>{g('game.undo')}</button><button type="button" className="st-btn" onClick={() => void scene?.save().then((ok) => say(ok ? w.t('photo.saved') : w.t('photo.unsaved')))}>{g('game.save')}</button><button type="button" className="st-btn st-btn--lit" disabled={!steps} onClick={finish}>{g('carve.finish')}</button></>}
      bench={<>
        <Choice label={g('carve.tool')} value={tool} set={pick} of={TOOLS.map((v) => ({ v, name: g(`carve.${v}`), note: g(`carve.${v}.note`) }))} />
        <Range label={g('carve.size')} min={0.45} max={2.2} step={0.05} value={size} set={grow} />
        {master && <section className="gm-set"><h4 className="gm-num">{g('carve.like', { n: pct })}</h4><div className="gm-meter" aria-hidden="true"><i style={{ transform: `scaleX(${like.there})` }} /></div>
          <p className="gm-soft">{over > 0 ? `${g('carve.over', { n: over })} ` : ''}{top ? g('carve.best', { n: top }) : ''}</p>
          <div className="gm-row"><button type="button" className="st-btn" aria-pressed={show} onClick={() => { setShow(!show); if (scene) scene.show = !show }}>{g('carve.left')}</button><button type="button" className="st-btn" onClick={() => { if (!scene) return; if (scene.busy) { scene.busy = false; scene.block.end(); scene.onChange() } else { setDone(false); scene.help() } }}>{busy ? g('carve.stop') : g('carve.ask')}</button></div>
          {show && <p className="gm-soft">{g('carve.left.key')}</p>}
          <label className="st-switch"><input type="checkbox" checked={steady} onChange={(e) => { setSteady(e.target.checked); if (scene) scene.block.steady = e.target.checked }} /><span aria-hidden="true" /><b>{g('carve.steady')}<br /><small className="gm-soft">{g('carve.steady.note')}</small></b></label></section>}
        <Fact>{g(`carve.${tool}.fact`)}</Fact>
        <Choice label={g('carve.what')} value={who} set={follow} of={[{ v: 'free', name: g('carve.free') }, ...MASTERS.map((p) => ({ v: p.id, name: w.line(p.title) }))]} />
        {!master && <Choice label={w.t('work.stone')} value={rock} set={(v) => { setRock(v); void scene?.dress(v) }} of={[{ v: 'marble', name: g('carve.marble') }, { v: 'sandstone', name: g('carve.sandstone') }]} />}
        <section className="gm-set"><Range label={g('carve.lamp.x')} min={-0.95} max={0.95} step={0.05} value={light.x} set={(v) => lamp(v, light.y)} /><Range label={g('carve.lamp.y')} min={-0.9} max={0.9} step={0.05} value={light.y} set={(v) => lamp(light.x, v)} /><Range label={g('carve.turn')} min={-0.75} max={0.75} step={0.05} value={turn} set={spin} /></section>
        <button type="button" className="st-btn" onClick={() => { setDone(false); scene?.fresh(); setSteps(0) }}>{g('carve.fresh')}</button>
      </>}>
      <p className="st-vh" role="status">{said}</p>
      {done && <div className="gm-card" role="status"><h3>{master ? (pct >= 80 ? g('carve.great') : pct >= 40 ? g('carve.good') : g('carve.fair')) : g('carve.yours')}</h3>
        <p>{master ? g('carve.done.master', { n: pct, title: w.line(master.title) }) : g('carve.done.free')}</p>
        <div className="gm-row"><button type="button" className="st-btn" onClick={() => setDone(false)}>{g('carve.keep')}</button><button type="button" className="st-btn" onClick={() => { let a = 0; const t = setInterval(() => { a += 0.06; lamp(-0.85 * Math.cos(a), 0.55 * Math.sin(a) + 0.1); if (a > Math.PI) clearInterval(t) }, 40) }}>{g('carve.walk')}</button></div></div>}
    </Table>
  )
}
