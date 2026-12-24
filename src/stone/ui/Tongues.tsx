'use client'
/** The choice of a language: every one by its own name, in its own letters, with the English name beside it. */
import { useEffect, useRef, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { LANGS, useT, type Lang } from '../i18n'
import { languageOf } from '../i18n/languages'
import { house } from '../i18n/more/house'
import { setPrefs, usePrefs } from './prefs'

export const IconGlobe = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5" /><path d="M3.5 12h17M12 3.5c2.4 2.6 3.6 5.4 3.6 8.5s-1.2 5.9-3.6 8.5c-2.4-2.6-3.6-5.4-3.6-8.5S9.6 6.1 12 3.5z" /></svg>
/** Which of `n` names, in `cols` columns, a key leads to from the `i`th; a letter leads to the next English name that begins with it. */
export function stepTo(key: string, i: number, cols: number, names: readonly string[]): number | null {
  const n = names.length, by = ({ ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols } as Record<string, number>)[key]
  if (by) { const to = i + by; return to >= 0 && to < n ? to : Math.abs(by) === 1 ? (to + n) % n : i }
  if (key === 'Home') return 0
  if (key === 'End') return n - 1
  if (!/^[a-z]$/i.test(key)) return null
  for (let k = 1; k <= n; k++) if (names[(i + k) % n].toLowerCase().startsWith(key.toLowerCase())) return (i + k) % n
  return null
}
/** A line under the names while the chosen language is one no fluent reader has gone through. */
export function DraftNote({ className }: { className: string }) {
  const w = useT(); return languageOf(w.lang).draft ? <p className={className}>{w.part(house)('language.draft')}</p> : null
}
export function Tongues({ onPick }: { onPick: () => void }) {
  const { lang } = usePrefs(), { t } = useT(), box = useRef<HTMLDivElement>(null)
  useEffect(() => { const b = box.current?.querySelector<HTMLButtonElement>('[aria-checked="true"]'); b?.focus({ preventScroll: true }); b?.scrollIntoView({ block: 'nearest' }) }, [])
  const key = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    const all = [...e.currentTarget.querySelectorAll('button')], cols = getComputedStyle(e.currentTarget).gridTemplateColumns.split(' ').length, to = stepTo(e.key, Math.max(0, all.indexOf(document.activeElement as HTMLButtonElement)), cols, LANGS.map((l) => l.name))
    if (to === null) return
    e.preventDefault(); e.stopPropagation(); all[to].focus()
  }
  const choose = (l: Lang) => { setPrefs({ lang: l }); onPick() }
  return <>
    <div ref={box} className="ui-tongues" role="menu" aria-label={t('more.language')} onKeyDown={key}>{LANGS.map((l) => (
      <button key={l.id} type="button" role="menuitemradio" aria-checked={lang === l.id} tabIndex={lang === l.id ? 0 : -1} className="ui-tongues__one" onClick={() => choose(l.id)}><span className="ui-tongues__own" lang={l.tag} dir={l.dir}>{l.native}</span>{l.id !== 'en' && <small lang="en">{l.name}</small>}</button>))}</div>
    <DraftNote className="ui-tongues__draft" />
  </>
}
