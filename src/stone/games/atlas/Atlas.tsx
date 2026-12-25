'use client'
import { useCallback, useEffect, useState } from 'react'
import { useStone } from '../../engine/state'
import { best, noise, score } from '../kit'
import { Fact, Table, useScene, useWords, type GameProps } from '../ui'
import { about, deal, km, PLACES, points } from './places'
import { AtlasScene, type LL } from './scene'
import { setting } from '../../sutradhar/lines'

const SIX = 6
export default function Atlas({ onDone }: GameProps) {
  const N = setting('games', 'atlas'), kept = N === SIX ? 'atlas' : `atlas-${N}`, { w, g } = useWords(), say = (d: number) => { const n = about(d); return n === null ? g('atlas.spot') : g('atlas.far', { km: w.num(n) }) }
  const { host, scene, trouble, again } = useScene((h) => new AtlasScene(h)), pieces = useStone((s) => s.pieces), [round, setRound] = useState<string[]>([]), [at, setAt] = useState(0), [pin, setPin] = useState<LL | null>(null), [out, setOut] = useState<number[]>([]), [shown, setShown] = useState(false), [hinted, setHinted] = useState(false), [fail, setFail] = useState(false), [ready, setReady] = useState(false)
  const id = round[at], q0 = pieces.find((x) => x.id === id), p = q0 && w.work(q0), home = PLACES[id], over = round.length > 0 && at >= round.length, sum = out.reduce((a, d) => a + points(d), 0), last = out[out.length - 1]
  const begin = useCallback(() => { setRound(deal(pieces.filter((x) => !x.held).map((x) => x.id), N, Math.random)); setAt(0); setOut([]); setPin(null); setShown(false); setHinted(false); scene?.clear() }, [pieces, scene, N])
  useEffect(() => { if (!scene) return; setFail(false); scene.load().then(() => setReady(true)).catch((e) => { console.error('[stone] atlas', e); setFail(true) }) }, [scene])
  useEffect(() => { if (scene && !round.length && pieces.length) begin() }, [scene, pieces, round.length, begin])
  const place = (q: LL) => { if (shown || over || !home) return; setPin(q); scene?.put(q); noise.set() }
  useEffect(() => { if (scene) scene.onPick = place })
  const set = () => { if (!pin || shown || !home) return; const d = km(pin, home); setOut([...out, d]); setShown(true); scene?.reveal(pin, home, d); if (d < 500) noise.join(); else noise.set() }
  const next = () => { scene?.clear(); setPin(null); setShown(false); setHinted(false); setAt(at + 1); if (at + 1 >= round.length) { score(kept, sum); noise.done(); onDone() } }
  const keys = (e: KeyboardEvent) => {
    if (!scene) return false; const k = e.key, d = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] } as Record<string, [number, number]>)[k]
    if (d) scene.turn(...d); else if (k === '+' || k === '=') scene.zoom(1.25); else if (k === '-') scene.zoom(0.8); else if (k === 'Enter' || k === ' ') { if (shown) next(); else if (pin && Math.abs(pin.lat - scene.middle().lat) + Math.abs(pin.lon - scene.middle().lon) < 0.01) set(); else place(scene.middle()) } else return false
    return true
  }
  const top = best()[kept]
  return (
    <Table host={host} scene={scene} keys={keys} trouble={trouble || fail} again={() => { if (fail && scene) { setFail(false); scene.load().then(() => setReady(true)).catch(() => setFail(true)) } else again() }}
      how={g('atlas.how')}
      foot={over ? <button type="button" className="st-btn st-btn--lit" onClick={begin}>{N === SIX ? g('atlas.more') : w.t('walk.again')}</button> : shown ? <button type="button" className="st-btn st-btn--lit" onClick={next}>{at + 1 < round.length ? g('atlas.next') : g('atlas.end')}</button> : <><button type="button" className="st-btn" disabled={hinted || !ready} onClick={() => { setHinted(true); scene?.hint(home, at * 2.1) }}>{g('atlas.narrow')}</button><button type="button" className="st-btn st-btn--lit" disabled={!pin} onClick={set}>{g('atlas.set')}</button></>}
      bench={over ? <><div role="status"><h3>{sum >= 80 * round.length ? g('atlas.great') : sum * 6 >= 280 * round.length ? g('atlas.good') : g('atlas.fair')}</h3><p className="gm-num">{g('atlas.sum', { n: sum, all: round.length * 100 })}{top !== undefined && top > sum ? ` ${g('game.best', { n: top })}` : ''}</p></div>
          <ul className="ga-list">{round.map((i, k) => { const at = pieces.find((x) => x.id === i), q = at && w.work(at); return <li key={i}><img src={`/games/thumb/${i}.webp`} alt="" width={320} height={320} /><span><b>{q?.title}</b><small>{q?.place}</small><small className="gm-num">{say(out[k])}</small></span></li> })}</ul></>
        : p ? <><div className="ga-piece"><img src={`/games/thumb/${p.id}.webp`} alt="" width={320} height={320} /><p className="gm-soft gm-num">{g('atlas.count', { n: at + 1, all: round.length })}</p><h3>{p.title}</h3>{!shown && p.material && <p className="gm-soft">{p.material}</p>}</div>
          <div role="status">{shown ? <><h4>{p.place}</h4><p className="ga-far gm-num">{say(last)} · {points(last) === 1 ? g('atlas.point') : g('atlas.points', { n: points(last) })}</p><p>{p.text}</p><p className="gm-soft">{[p.date, p.material].filter(Boolean).join(' · ')}</p><p className="gm-credit">{p.credit}. {p.license}.</p></> : pin ? <p>{g('atlas.happy')}</p> : hinted ? <p>{g('atlas.ring')}</p> : null}</div>
          {!shown && <Fact>{g('atlas.fact')}</Fact>}</> : <p className="gm-soft">{g('atlas.fetching')}</p>}>
      {!ready && !fail && <p className="gm-wait ga-wait" role="status">{g('atlas.carving')}</p>}
      <p className="gm-note">{g('atlas.source')}</p>
    </Table>
  )
}
