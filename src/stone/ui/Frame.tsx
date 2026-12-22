'use client'
import { useEffect, useRef, type ReactNode } from 'react'
import { useT } from '../i18n'
import { setPage } from './session'

/** A native modal dialog: the browser keeps focus inside it, closes it on Escape and gives focus back afterwards. */
export function SheetFrame({ title, children, wide, onClose = () => setPage({ sheet: null }) }: { title: string; children: ReactNode; wide?: boolean; onClose?: () => void }) {
  const ref = useRef<HTMLDialogElement>(null), { t } = useT()
  useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal(); return () => d?.close() }, [])
  return (
    <dialog ref={ref} data-ui className={`st-sheet${wide ? ' st-sheet--wide' : ''}`} aria-labelledby="st-sheet-title" onClose={(e) => { if (e.target === ref.current && !ref.current?.open) onClose() }} onClick={(e) => { if (e.target === ref.current) onClose() }}>
      <div className="st-sheet__in">
        <header className="st-sheet__head"><h2 id="st-sheet-title">{title}</h2><button type="button" className="st-btn" onClick={onClose}>{t('sheet.close')}</button></header>
        {children}
      </div>
    </dialog>
  )
}
/** Draws `[W]` in a sentence as a key. */
export const Keys = ({ text }: { text: string }) => <>{text.split(/\[([^\]]+)\]/).map((s, i) => (i % 2 ? <kbd key={i}>{s}</kbd> : s))}</>
