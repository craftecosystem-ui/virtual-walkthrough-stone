'use client'
/** While a hunt is on: the detail being looked for, hints that get warmer, and what was found. A part of the side panel. */
import { useEffect, useState } from 'react'
import { useStone } from '../../engine/state'
import { SLOT_BY_ID } from '../../world/plan'
import { current, getPage, setPage, toast, visitRoom } from '../../ui/session'
import { bearing, hint, next, roomOf, skip, stop, useHunt } from './store'
import './hunt.css'

/** Opens the panel when a new detail is asked for, and says at once when it is found. */
export function HuntWatch() {
  const h = useHunt(), walking = useStone((s) => s.phase === 'walk'), pieces = useStone((s) => s.pieces), id = h.ids[h.at]
  useEffect(() => { if (h.on && walking && !getPage().sheet && !getPage().station) setPage({ sheet: 'hunt' }) }, [h.on, h.at, h.got, walking])
  useEffect(() => { if (h.got) toast(`Found it: ${pieces.find((p) => p.id === id)?.title ?? ''}`) }, [h.got, id, pieces])
  return null
}
export function HuntSection() {
  const h = useHunt(), phase = useStone((s) => s.phase), zone = useStone((s) => s.zone), pieces = useStone((s) => s.pieces), [big, setBig] = useState(false), [way, setWay] = useState<{ a: number; d: number; words: string } | null>(null)
  const id = h.ids[h.at], p = pieces.find((x) => x.id === id), slot = p && SLOT_BY_ID[p.slot], room = p && roomOf(p), ask = h.on && h.hint > 0 && !h.got && phase === 'walk', /* a doorway may still belong to the room before it */ here = room?.id === zone || (ask && !!way && way.d < 28), live = ask && h.hint === 2 && here
  useEffect(() => { if (!ask || !slot) return; const f = () => { const v = current()?.visitor; if (v) setWay(bearing({ x: v.pos.x, z: v.pos.z, yaw: v.yaw }, slot)) }; f(); const t = setInterval(f, 250); return () => clearInterval(t) }, [ask, slot])
  if (!h.on) return null
  const last = h.at + 1 >= h.ids.length, miss = pieces.find((x) => x.id === h.miss), go = () => { visitRoom(room!.id); if (innerWidth > 720) setPage({ sheet: 'hunt' }) }
  // a work taken off show while the hunt was on is passed over, not asked for
  if (!p || !room) return <div className="hc"><p>That one has just left the floor.</p><p className="st-row"><button type="button" className="st-btn" onClick={skip}>{last ? 'Finish' : 'Next detail'}</button></p></div>
  return (
    <div className="hc" data-got={h.got || undefined}>
      <button type="button" className="hc-eye" data-big={big || undefined} aria-pressed={big} aria-label={big ? 'Make the detail smaller' : 'Look at the detail closely'} onClick={() => setBig(!big)}><img src={`/games/eye/${id}.webp`} alt="The detail you are looking for" width={480} height={480} /></button>
      <div role="status">{h.got ? <><p className="hc-t">Found it</p><p>{p.title}</p>{last && <p>{h.found.length} of {h.ids.length} found today{h.bare ? `, ${h.bare} without a hint` : ''}. Five new ones tomorrow.</p>}</>
        : <><p className="hc-t">{h.hint === 0 ? 'Whose detail is this?' : here ? (way && way.d < 8 ? 'Very close now' : live ? 'This way' : 'The right room') : room.name} <small>{h.at + 1} of {h.ids.length}</small></p>
          {h.hint === 0 && <p>{miss ? `Not ${miss.title}. Worth the stop, though.` : 'Find it in the palace and open it.'}</p>}
          {h.hint > 0 && !here && <p>{miss ? `Not ${miss.title}. ` : ''}It stands in {room.name.replace(/^The /, 'the ')}.{h.hint === 2 ? ' Go in, and an arrow will show the way.' : ''}</p>}{h.hint === 1 && here && <p>{miss ? `Not ${miss.title}.` : 'It is somewhere around you.'}</p>}
          {live && way && <p className="hc-way"><svg viewBox="-12 -12 24 24" aria-hidden="true" style={{ transform: `rotate(${way.a}rad)` }}><path d="M0-10L7 8L0 4L-7 8Z" /></svg><span>{way.words[0].toUpperCase() + way.words.slice(1)}</span></p>}</>}</div>
      <p className="st-row">{h.got ? <button type="button" className="st-btn st-btn--lit" onClick={next}>{last ? 'Done' : 'Next detail'}</button> : <>
        {h.hint < 2 && <button type="button" className="st-btn" onClick={hint}>{h.hint ? 'Which way?' : 'Which room?'}</button>}
        {h.hint > 0 && !here && <button type="button" className="st-btn" onClick={go}>Take me there</button>}
        <button type="button" className="st-btn" onClick={skip}>{last ? 'Finish' : 'Pass'}</button><button type="button" className="st-btn" onClick={stop}>Stop</button></>}</p>
    </div>
  )
}
