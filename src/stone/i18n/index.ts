/**
 * The visitor's language in the browser.
 *   const { t, room } = useT()     in a component
 *   tr().t('photo.saved')          anywhere else
 *   const g = useT().part(games)   the words of one part, which brings its own English (more/)
 * The words and letters of a language are downloaded only when someone chooses it.
 */
import { createContext, useContext, useSyncExternalStore } from 'react'
import { stand } from '../sutradhar/settings'
import { ENGLISH, isLang, load, tongue, type Lang, type Tongue } from './core'

const HOME = tongue('en', ENGLISH), subs = new Set<() => void>()
let now = HOME, asked: Lang = 'en'
export const tr = () => now
/** The pages that are read know their language from the address and hand it down (Speak.tsx). */
export const Given = createContext<Tongue | null>(null)
export const useT = (): Tongue => { const w = useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f) } }, tr, () => HOME); return useContext(Given) ?? w }
/** Resolves once the words are here. If they cannot be fetched the page stays in the language it has. */
export async function speakIn(l: Lang): Promise<boolean> {
  asked = l; if (now.lang === l) return true
  try { const next = await load(l); if (asked === l) { now = next; stand({ lang: l }); subs.forEach((f) => f()) } return true } catch { return false }
}
/** `?lang=hi` in a link wins over what was chosen before. */
export const langInLink = (): Lang | null => { const l = new URLSearchParams(location.search).get('lang'); return isLang(l) ? l : null }
export { LANGS, isLang, bcp47, filmIn } from './core'
export type { Lang, Tongue } from './core'
export type { Key } from './en'
