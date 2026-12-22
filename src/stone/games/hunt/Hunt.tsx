'use client'
import { useMemo, useState } from 'react'
import { useStone } from '../../engine/state'
import { SLOT_BY_ID } from '../../world/plan'
import { best, noise, score, still } from '../kit'
import { useKeys, type GameProps } from '../ui'
import { askable, choose, roomOf, seeded, shuffled, start, today, useHunt } from './store'

const Eye = ({ id }: { id: string }) => <div className="he-eye"><img src={`/games/eye/${id}.webp`} alt="A close detail of one carving" width={480} height={480} /></div>
export default function Hunt({ onDone, onClose }: GameProps & { onClose: () => void }) {
  const pieces = useStone((s) => s.pieces), h = useHunt(), [seed, setSeed] = useState(today), [play, setPlay] = useState(false), [at, setAt] = useState(0), [out, setOut] = useState<string[]>([]), [won, setWon] = useState<string | null>(null), [tally, setTally] = useState<number[]>([]), [room, setRoom] = useState(false)
  const ids = useMemo(() => choose(pieces, seed), [pieces, seed]), id = ids[at], p = pieces.find((x) => x.id === id), over = play && at >= ids.length
  const six = useMemo(() => { if (!p) return []; const all = askable(pieces).filter((x) => x.id !== p.id), rnd = seeded(seed + p.id), zone = SLOT_BY_ID[p.slot].zone, near = shuffled(all.filter((x) => SLOT_BY_ID[x.slot].zone === zone), rnd), far = shuffled(all.filter((x) => SLOT_BY_ID[x.slot].zone !== zone), rnd); return shuffled([p, ...near.slice(0, 2), ...far].slice(0, 6), rnd) }, [p, pieces, seed])
  const guess = (g: string) => { if (won || out.includes(g)) return; if (g === id) { setWon(g); noise.join(); const t = [...tally, out.length + (room ? 1 : 0)]; setTally(t); if (t.length === ids.length) { score('hunt', t.filter((v) => !v).length); onDone() } } else { setOut([...out, g]); noise.set() } }
  const on = () => { setAt(at + 1); setWon(null); setOut([]); setRoom(false) }, begin = (s: string) => { setSeed(s); setPlay(true); setAt(0); setWon(null); setOut([]); setTally([]); setRoom(false) }
  useKeys((e) => { if (play && !over) { if (/^[1-6]$/.test(e.key) && six[+e.key - 1]) { guess(six[+e.key - 1].id); return true } if (won && e.key === 'Enter') { on(); return true } } return false })
  if (!ids.length) return <div className="he"><p>No details are ready just now.</p></div>
  const walk = () => { if (h.on || start()) onClose() }, bare = tally.filter((v) => !v).length, top = best().hunt
  return (
    <div className="gm he" data-still={still() || undefined}>
      {!play ? <div className="he-door"><Eye id={ids[0]} />
        <div className="he-text"><h3>One small detail, somewhere in the palace</h3><p>Each picture shows a small part of a sculpture that is standing here now. Find the sculpture it belongs to.</p><p className="gm-soft">There are five a day. Look at the colour and grain of the stone, the marks of the tool, and how deep the carving goes.</p>
          <p className="gm-row"><button type="button" className="st-go" onClick={walk}>{h.on ? 'Go on looking' : 'Walk and look'}</button></p><p className="gm-soft">The detail stays at the side of your view. When you think you have it, open the sculpture.</p>
          <p className="gm-row he-alt"><button type="button" className="st-btn" onClick={() => begin(today())}>Play from pictures instead</button></p></div></div>
      : over ? <div className="he-text he-end" role="status"><h3>{bare === ids.length ? 'A mason’s eye' : 'All five found'}</h3><p>{bare} of {ids.length} at the first look{top !== undefined && top > bare ? `. Your best is ${top}` : ''}.</p><ul className="he-five">{ids.map((i, k) => { const q = pieces.find((x) => x.id === i); return <li key={i}><img src={`/games/eye/${i}.webp`} alt="" width={480} height={480} /><b>{q?.title}</b><small>{q && roomOf(q)?.name}{tally[k] ? '' : ', first look'}</small></li> })}</ul>
          <div className="gm-row"><button type="button" className="st-btn st-btn--lit" onClick={() => begin(`${Date.now()}`)}>Five more</button><button type="button" className="st-btn" onClick={onClose}>Back to the museum</button></div><p className="gm-soft">The five of the day change at midnight.</p></div>
      : p && <div className="he-play"><div className="he-left"><Eye id={id} /><p className="gm-num gm-soft">{at + 1} of {ids.length}</p></div>
          <div className="he-text"><div role="status">{won ? <><h3>{p.title}</h3><p>{[p.place, p.date, p.material].filter(Boolean).join(', ')}</p><p>{p.text}</p><p className="gm-credit">{p.credit}{p.license && p.license !== 'Workshop' ? `. ${p.license}` : ''}. In {roomOf(p)?.name.replace(/^The /, 'the ')}.</p></> : <><h3>Which one is it from?</h3><p className="gm-soft">{out.length ? 'Not that one. Look at the stone itself: its colour, its grain, how sharp the edges are.' : room ? `It stands in ${roomOf(p)?.name.replace(/^The /, 'the ')}.` : 'Choose the sculpture this detail belongs to.'}</p></>}</div>
            <ul className="he-six">{six.map((q, k) => <li key={q.id}><button type="button" disabled={out.includes(q.id) || (!!won && q.id !== won)} data-won={won === q.id || undefined} aria-keyshortcuts={`${k + 1}`} onClick={() => guess(q.id)}><img src={`/games/thumb/${q.id}.webp`} alt="" width={320} height={320} /><span>{q.title}</span></button></li>)}</ul>
            <div className="gm-row he-foot">{won ? <button type="button" className="st-btn st-btn--lit" onClick={on}>{at + 1 < ids.length ? 'Next detail' : 'See all five'}</button> : <button type="button" className="st-btn" disabled={room} onClick={() => setRoom(true)}>Which room?</button>}</div></div></div>}
    </div>
  )
}
