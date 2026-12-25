'use client'
import { useCallback, useEffect, useState } from 'react'
import { PIECE_BY_ID } from '../../world/collection'
import { best, score } from '../kit'
import { Choice, Fact, Range, Table, useScene, useWords, type GameProps } from '../ui'
import type { Answer, Level } from './rules'
import { MendScene } from './scene'
import { setting } from '../../sutradhar/lines'
import { chosen } from '../../sutradhar/shown'

const FIGURES = [['cycladic-figure', 7], ['octavia', 9], ['mourner', 10], ['gudea', 12]] as const
const LEVELS: Level[] = ['gentle', 'steady', 'patient'], FACTS = ['mend.fact.dry', 'mend.fact.faces', 'mend.fact.undone', 'mend.fact.worn'] as const
const SAY = { joined: 'mend.joined', far: 'mend.far', turned: 'mend.turned', nothing: 'mend.nothing', back: null } as const satisfies Record<Answer | 'back', string | null>
export default function Mend({ onDone }: GameProps) {
  const figures = chosen(FIGURES, setting('games', 'mendFigures'), (f) => f[0]), begin = figures[0]?.[0] ?? FIGURES[0][0], { w, g } = useWords(), { host, scene, trouble, again } = useScene((h) => new MendScene(h)), [id, setId] = useState<string>(begin), [level, setLevel] = useState<Level>('gentle'), [left, setLeft] = useState(-1), [held, setHeld] = useState(-1), [said, say] = useState<(typeof SAY)[keyof typeof SAY] | 'mend.shown'>(null), [shown, setShown] = useState(0), [fail, setFail] = useState(false), [lamp, setLamp] = useState(-0.8), p = w.work(PIECE_BY_ID[id]), n = FIGURES.find((f) => f[0] === id)![1]
  const open = useCallback((i: string, l: Level) => { if (!scene) return; setShown(0); setLeft(-1); say(null); setFail(false); scene.open(i, l).catch((e) => { console.error('[stone] mend', e); setFail(true) }) }, [scene])
  useEffect(() => { if (!scene) return; scene.onChange = () => { setLeft(scene.left); setHeld(scene.held) }; scene.onSay = (a) => say(SAY[a]); open(begin, 'gentle') }, [scene, open, begin])
  const done = left === 0 && !!scene?.total, key = `mend-${id}-${level}`
  useEffect(() => { if (done) { score(key, n - 1 - shown); onDone() } }, [done]) // eslint-disable-line react-hooks/exhaustive-deps
  const help = () => { setShown((s) => s + 1); scene?.show(); say('mend.shown') }
  const keys = (e: KeyboardEvent) => {
    if (!scene) return false; const k = e.key.toLowerCase(), d = ({ arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, 1], arrowdown: [0, -1] } as Record<string, [number, number]>)[k]
    if (d) { if (scene.held < 0) scene.next(); scene.move(...d) } else if (k === 'n') scene.next(e.shiftKey ? -1 : 1); else if (k === 'q') scene.turn('y', -1); else if (k === 'e') scene.turn('y', 1); else if (k === 'r') scene.turn('x', -1); else if (k === 'f') scene.turn('x', 1); else if (k === 'enter' || k === ' ') scene.set(); else if (k === 'h') help(); else return false
    return true
  }
  const T = ({ a, d, children }: { a: 'x' | 'y' | 'z'; d: number; children: string }) => <button type="button" className="st-btn" disabled={held < 0} onClick={() => scene?.turn(a, d)}>{children}</button>
  const top = best()[key]
  return (
    <Table host={host} scene={scene} keys={keys} trouble={trouble || fail} again={fail ? () => open(id, level) : again}
      how={level === 'gentle' ? g('mend.how.gentle') : g('mend.how.turned')}
      foot={<><button type="button" className="st-btn" disabled={left <= 0} onClick={help}>{g('mend.show')}</button><button type="button" className="st-btn" onClick={() => { setShown(0); say(null); scene?.again() }}>{w.t('walk.again')}</button></>}
      bench={<>
        <div><h4 className="gm-num" role="status">{left < 0 ? g('mend.fetching') : done ? g('mend.whole') : g('mend.left', { n: left, all: n })}</h4><p className="gm-soft" role="status">{said ? g(said) : done ? '' : g('mend.lowest')}</p></div>
        {level !== 'gentle' && <section className="gm-set"><p className="gm-soft">{held < 0 ? g('mend.pick') : g('mend.hold')}</p><div className="gm-row"><T a="y" d={-1}>{w.t('lamp.turnLeft')}</T><T a="y" d={1}>{w.t('lamp.turnRight')}</T></div>{level === 'patient' && <div className="gm-row"><T a="x" d={-1}>{g('mend.tip.back')}</T><T a="x" d={1}>{g('mend.tip.forward')}</T></div>}</section>}
        <Choice label={g('mend.level')} value={level} set={(v) => { setLevel(v); open(id, v) }} of={LEVELS.map((v) => ({ v, name: g(`mend.${v}`), note: g(`mend.${v}.note`) }))} cols={1} />
        <Choice label={g('mend.figure')} value={id} set={(v) => { setId(v); open(v, level) }} of={figures.map(([v, k]) => ({ v: v as string, name: g('mend.pieces', { title: w.line(PIECE_BY_ID[v].title), n: k }), art: <img src={`/games/thumb/${v}.webp`} alt="" width={320} height={320} loading="lazy" /> }))} />
        <Fact>{g(FACTS[Math.max(0, FIGURES.findIndex((f) => f[0] === id))])}</Fact>
        <Range label={g('mend.lamp')} min={-2} max={2} step={0.1} value={lamp} set={(v) => { setLamp(v); scene?.light(v) }} />
        <p className="gm-credit">{g('mend.copy')} {p.credit}. {p.license}.</p>
      </>}>
      {done && <div className="gm-card" role="status"><h3>{g('mend.whole')}</h3><p><b>{p.title}</b>. {[p.place, p.date, p.material].filter(Boolean).join(', ')}.</p><p>{p.text}</p><p className="gm-soft">{shown ? g('mend.helped', { n: shown, all: n - 1 }) : g('mend.alone')}{top !== undefined && shown > 0 && top > n - 1 - shown ? ` ${g('game.best', { n: top })}` : ''}</p>
        <div className="gm-row"><button type="button" className="st-btn" onClick={() => void scene?.save()}>{g('game.save')}</button><button type="button" className="st-btn st-btn--lit" onClick={() => { const i = figures[(figures.findIndex((f) => f[0] === id) + 1) % figures.length][0]; setId(i); open(i, level) }}>{g('mend.another')}</button></div></div>}
    </Table>
  )
}
