'use client'
import { useMemo, useState } from 'react'
import { roomIn } from '../../i18n/core'
import { useStone } from '../../engine/state'
import { SLOT_BY_ID } from '../../world/plan'
import { best, noise, score, still } from '../kit'
import { useKeys, useWords, type GameProps } from '../ui'
import { askable, choose, FIVE, many, roomOf, seeded, shuffled, start, today, useHunt } from './store'

const Eye = ({ id }: { id: string }) => { const { g } = useWords(); return <div className="he-eye"><img src={`/games/eye/${id}.webp`} alt={g('hunt.eye')} width={480} height={480} /></div> }
export default function Hunt({ onDone, onClose }: GameProps & { onClose: () => void }) {
  const n = many(), five = n === FIVE, kept = five ? 'hunt' : `hunt-${n}`, { w, g } = useWords(), stock = useStone((s) => s.pieces), pieces = useMemo(() => stock.map((p) => w.work(p)), [stock, w]), h = useHunt(), [seed, setSeed] = useState(today), [play, setPlay] = useState(false), [at, setAt] = useState(0), [out, setOut] = useState<string[]>([]), [won, setWon] = useState<string | null>(null), [tally, setTally] = useState<number[]>([]), [room, setRoom] = useState(false)
  const ids = useMemo(() => choose(pieces, seed, n), [pieces, seed, n]), id = ids[at], p = pieces.find((x) => x.id === id), over = play && at >= ids.length
  const six = useMemo(() => { if (!p) return []; const all = askable(pieces).filter((x) => x.id !== p.id), rnd = seeded(seed + p.id), zone = SLOT_BY_ID[p.slot].zone, near = shuffled(all.filter((x) => SLOT_BY_ID[x.slot].zone === zone), rnd), far = shuffled(all.filter((x) => SLOT_BY_ID[x.slot].zone !== zone), rnd); return shuffled([p, ...near.slice(0, 2), ...far].slice(0, 6), rnd) }, [p, pieces, seed])
  const guess = (g: string) => { if (won || out.includes(g)) return; if (g === id) { setWon(g); noise.join(); const t = [...tally, out.length + (room ? 1 : 0)]; setTally(t); if (t.length === ids.length) { score(kept, t.filter((v) => !v).length); onDone() } } else { setOut([...out, g]); noise.set() } }
  const on = () => { setAt(at + 1); setWon(null); setOut([]); setRoom(false) }, begin = (s: string) => { setSeed(s); setPlay(true); setAt(0); setWon(null); setOut([]); setTally([]); setRoom(false) }
  useKeys((e) => { if (play && !over) { if (/^[1-6]$/.test(e.key) && six[+e.key - 1]) { guess(six[+e.key - 1].id); return true } if (won && e.key === 'Enter') { on(); return true } } return false })
  if (!ids.length) return <div className="he"><p>{g('hunt.none')}</p></div>
  const stands = (q: (typeof pieces)[number]) => { const z = roomOf(q); return z ? g('hunt.stands', { room: roomIn(w, z.id) }) : '' }
  const walk = () => { if (h.on || start()) onClose() }, bare = tally.filter((v) => !v).length, top = best()[kept]
  return (
    <div className="gm he" lang={g.lang} data-still={still() || undefined}>
      {!play ? <div className="he-door"><Eye id={ids[0]} />
        <div className="he-text"><h3>{g('hunt.title')}</h3><p>{g('hunt.lead')}</p>{five && <p className="gm-soft">{g('hunt.how')}</p>}
          <p className="gm-row"><button type="button" className="st-go" onClick={walk}>{h.on ? g('hunt.resume') : g('hunt.walk')}</button></p><p className="gm-soft">{g('hunt.side')}</p>
          <p className="gm-row he-alt"><button type="button" className="st-btn" onClick={() => begin(today())}>{g('hunt.pictures')}</button></p></div></div>
      : over ? <div className="he-text he-end" role="status"><h3>{bare === ids.length ? g('hunt.great') : five ? g('hunt.good') : g('hunt.found')}</h3><p>{g('hunt.sum', { n: bare, all: ids.length })}{top !== undefined && top > bare ? ` ${g('game.best', { n: top })}` : ''}</p><ul className="he-five">{ids.map((i, k) => { const q = pieces.find((x) => x.id === i); return <li key={i}><img src={`/games/eye/${i}.webp`} alt="" width={480} height={480} /><b>{q?.title}</b><small>{q && (() => { const z = roomOf(q), name = z ? w.room(z.id).name : ''; return tally[k] ? name : g('hunt.first', { room: name }) })()}</small></li> })}</ul>
          <div className="gm-row"><button type="button" className="st-btn st-btn--lit" onClick={() => begin(`${Date.now()}`)}>{five ? g('hunt.more') : w.t('walk.again')}</button><button type="button" className="st-btn" onClick={onClose}>{w.t('photo.back')}</button></div>{five && <p className="gm-soft">{g('hunt.midnight')}</p>}</div>
      : p && <div className="he-play"><div className="he-left"><Eye id={id} /><p className="gm-num gm-soft">{g('hunt.count', { n: at + 1, all: ids.length })}</p></div>
          <div className="he-text"><div role="status">{won ? <><h3>{p.title}</h3><p>{[p.place, p.date, p.material].filter(Boolean).join(', ')}</p><p>{p.text}</p><p className="gm-credit">{p.credit}{p.license && p.license !== 'Workshop' ? `. ${p.license}` : ''}{stands(p) && ` · ${stands(p)}`}</p></> : <><h3>{g('hunt.which')}</h3><p className="gm-soft">{out.length ? g('hunt.wrong') : room ? stands(p) : g('hunt.choose')}</p></>}</div>
            <ul className="he-six">{six.map((q, k) => <li key={q.id}><button type="button" disabled={out.includes(q.id) || (!!won && q.id !== won)} data-won={won === q.id || undefined} aria-keyshortcuts={`${k + 1}`} onClick={() => guess(q.id)}><img src={`/games/thumb/${q.id}.webp`} alt="" width={320} height={320} /><span>{q.title}</span></button></li>)}</ul>
            <div className="gm-row he-foot">{won ? <button type="button" className="st-btn st-btn--lit" onClick={on}>{at + 1 < ids.length ? g('hunt.next') : five ? g('hunt.all') : g('atlas.end')}</button> : <button type="button" className="st-btn" disabled={room} onClick={() => setRoom(true)}>{w.t('trail.where')}</button>}</div></div></div>}
    </div>
  )
}
