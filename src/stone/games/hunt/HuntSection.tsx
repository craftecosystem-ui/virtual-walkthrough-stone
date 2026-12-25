'use client'
/** While a hunt is on: the detail being looked for, hints that get warmer, and what was found. A part of the side panel. */
import { useEffect, useState } from 'react'
import { useT } from '../../i18n'
import { roomIn } from '../../i18n/core'
import { games } from '../../i18n/more/games'
import { useStone } from '../../engine/state'
import { SLOT_BY_ID } from '../../world/plan'
import { current, getPage, setPage, toast, visitRoom } from '../../ui/session'
import { bearing, FIVE, hint, next, roomOf, skip, stop, useHunt } from './store'
import './hunt.css'

/** Opens the panel when a new detail is asked for, and says at once when it is found. */
export function HuntWatch() {
  const w = useT(), h = useHunt(), walking = useStone((s) => s.phase === 'walk'), pieces = useStone((s) => s.pieces), id = h.ids[h.at]
  useEffect(() => { if (h.on && walking && !getPage().sheet && !getPage().station) setPage({ sheet: 'hunt' }) }, [h.on, h.at, h.got, walking])
  useEffect(() => { if (h.got) toast(w.part(games)('hunt.found.title', { title: w.line(pieces.find((p) => p.id === id)?.title ?? '') })) }, [h.got, id, pieces]) // eslint-disable-line react-hooks/exhaustive-deps -- said once, in the language of the moment
  return null
}
export function HuntSection() {
  const w = useT(), g = w.part(games), h = useHunt(), phase = useStone((s) => s.phase), zone = useStone((s) => s.zone), pieces = useStone((s) => s.pieces), [big, setBig] = useState(false), [way, setWay] = useState<ReturnType<typeof bearing> | null>(null)
  const id = h.ids[h.at], p = pieces.find((x) => x.id === id), slot = p && SLOT_BY_ID[p.slot], room = p && roomOf(p), ask = h.on && h.hint > 0 && !h.got && phase === 'walk', /* a doorway may still belong to the room before it */ here = room?.id === zone || (ask && !!way && way.d < 28), live = ask && h.hint === 2 && here
  useEffect(() => { if (!ask || !slot) return; const f = () => { const v = current()?.visitor; if (v) setWay(bearing({ x: v.pos.x, z: v.pos.z, yaw: v.yaw }, slot)) }; f(); const t = setInterval(f, 250); return () => clearInterval(t) }, [ask, slot])
  if (!h.on) return null
  const last = h.at + 1 >= h.ids.length, miss = pieces.find((x) => x.id === h.miss), go = () => { visitRoom(room!.id); if (innerWidth > 720) setPage({ sheet: 'hunt' }) }
  // a work taken off show while the hunt was on is passed over, not asked for
  if (!p || !room) return <div className="hc"><p>{g('hunt.gone')}</p><p className="st-row"><button type="button" className="st-btn" onClick={skip}>{last ? g('hunt.finish') : g('hunt.next')}</button></p></div>
  return (
    <div className="hc" lang={g.lang} data-got={h.got || undefined}>
      <button type="button" className="hc-eye" data-big={big || undefined} aria-pressed={big} aria-label={big ? g('hunt.smaller') : g('hunt.closer')} onClick={() => setBig(!big)}><img src={`/games/eye/${id}.webp`} alt={g('hunt.looking')} width={480} height={480} /></button>
      <div role="status">{h.got ? <><p className="hc-t">{g('hunt.found')}</p><p>{w.line(p.title)}</p>{last && <p>{h.bare ? g('hunt.today.bare', { n: h.found.length, all: h.ids.length, bare: h.bare }) : g('hunt.today', { n: h.found.length, all: h.ids.length })}{h.ids.length === FIVE && ` ${g('hunt.tomorrow')}`}</p>}</>
        : <><p className="hc-t">{h.hint === 0 ? g('hunt.whose') : here ? (way && way.d < 8 ? g('hunt.near') : live ? g('hunt.this') : g('hunt.right')) : w.room(room.id).name} <small>{g('hunt.count', { n: h.at + 1, all: h.ids.length })}</small></p>
          {h.hint === 0 && <p>{miss ? g('hunt.not.worth', { title: w.line(miss.title) }) : g('hunt.find')}</p>}
          {h.hint > 0 && !here && <p>{miss ? `${g('hunt.not', { title: w.line(miss.title) })} ` : ''}{g('hunt.stands', { room: roomIn(w, room.id) })}{h.hint === 2 ? ` ${g('hunt.arrow')}` : ''}</p>}{h.hint === 1 && here && <p>{miss ? g('hunt.not', { title: w.line(miss.title) }) : g('hunt.around')}</p>}
          {live && way && <p className="hc-way"><svg viewBox="-12 -12 24 24" aria-hidden="true" style={{ transform: `rotate(${way.a}rad)` }}><path d="M0-10L7 8L0 4L-7 8Z" /></svg><span>{g(way.way, { n: way.steps })}</span></p>}</>}</div>
      <p className="st-row">{h.got ? <button type="button" className="st-btn st-btn--lit" onClick={next}>{last ? w.t('shared.done') : g('hunt.next')}</button> : <>
        {h.hint < 2 && <button type="button" className="st-btn" onClick={hint}>{h.hint ? g('hunt.way') : w.t('trail.where')}</button>}
        {h.hint > 0 && !here && <button type="button" className="st-btn" onClick={go}>{w.t('again.go')}</button>}
        <button type="button" className="st-btn" onClick={skip}>{last ? g('hunt.finish') : g('hunt.pass')}</button><button type="button" className="st-btn" onClick={stop}>{g('hunt.stop')}</button></>}</p>
    </div>
  )
}
