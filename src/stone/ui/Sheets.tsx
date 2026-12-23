'use client'
import { useMemo, useState, type ReactNode } from 'react'
import { useStone } from '../engine/state'
import { useT } from '../i18n'
import { GATHERINGS, gatheringOf, type Gathering } from '../world/collection'
import { ZONES } from '../world/plan'
import { placesOf } from '../world/twins'
import { AccountSheet } from './Account'
import { onView } from './content'
import { useDesk } from './desk'
import { SheetFrame } from './Frame'
import { BookSheet } from './GuestBook'
import { Help } from './Help'
import { MapSheet } from './Map'
import { PassportSheet } from './PassportSheet'
import { getPage, visitPiece, type Sheet } from './session'
import { TodoSheet } from './Todo'

const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
function WorksSheet() {
  const pieces = useStone((s) => s.pieces), [q, setQ] = useState(''), [mine, setMine] = useState(() => getPage().kept), [from, setFrom] = useState<Gathering | ''>(''), { kept } = useDesk(), { t, room } = useT()
  const rooms = useMemo(() => { const k = plain(q.trim()), list = onView(pieces).filter((p) => (!mine || kept.has(p.id)) && (!from || gatheringOf(p) === from) && (!k || plain(`${p.title} ${p.place} ${p.date} ${p.material}`).includes(k))); return ZONES.map((z) => ({ z, list: list.filter((p) => placesOf(p, pieces)[0].zone === z.id) })).filter((r) => r.list.length) }, [pieces, q, mine, kept, from])
  const n = rooms.reduce((a, r) => a + r.list.length, 0)
  return (
    <SheetFrame title={t('works.title')} wide>
      <div className="st-find"><label htmlFor="st-q">{t('works.find')}</label><input id="st-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" /><p role="status">{n === 1 ? t('count.work') : t('count.works', { n })}</p></div>
      <div className="st-seg" role="group" aria-label={t('works.from')}>{(['', ...GATHERINGS] as const).map((g) => <button key={g} type="button" aria-pressed={from === g} onClick={() => setFrom(g)}>{t(g ? `works.${g}` : 'works.all')}</button>)}</div>
      <Switch on={mine} set={setMine}>{t('works.kept')}</Switch>
      {n === 0 && <p className="st-none">{mine && !q && !from ? t('works.nokept') : t('works.none', { q })}</p>}
      {rooms.map(({ z, list }) => (
        <section key={z.id} className="st-works" aria-labelledby={`st-w-${z.id}`}>
          <h3 id={`st-w-${z.id}`}>{room(z.id).name}</h3>
          <ul>{list.map((p) => <li key={p.id}><button type="button" className="st-work" onClick={() => visitPiece(p.id, true)}><span>{p.title}</span><small>{[p.place, p.date].filter(Boolean).join(', ') || p.credit}{kept.has(p.id) && `. ${t('work.kept')}`}</small></button></li>)}</ul>
        </section>
      ))}
    </SheetFrame>
  )
}

export function Switch({ on, set, children, note, disabled }: { on: boolean; set: (v: boolean) => void; children: ReactNode; note?: string; disabled?: boolean }) {
  return <label className="st-switch"><input type="checkbox" role="switch" checked={on} disabled={disabled} onChange={(e) => set(e.target.checked)} /><span aria-hidden="true" /><b>{children}{note && <small>{note}</small>}</b></label>
}
export function Sheets({ sheet, live }: { sheet: Sheet; live?: ReactNode }) {
  switch (sheet) {
    case 'map': return <MapSheet />
    case 'works': return <WorksSheet />
    case 'todo': return <TodoSheet />
    case 'passport': return <PassportSheet />
    case 'book': return <BookSheet />
    case 'account': return <AccountSheet />
    case 'options': return <Help live={live} />
    default: return null
  }
}
