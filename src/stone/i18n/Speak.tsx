'use client'
/** Hands the words of a page down to its parts that run in the browser, so that they are in the right language from the first letter. */
import { createContext, useContext, useMemo, type ReactNode } from 'react'
import { Given } from '.'
import { ENGLISH, tongue, type Lang, type Words } from './core'
import { linkIn } from './link'

export interface Some { text: Record<string, string>; more: Record<string, string>; works: Record<string, string>; own?: Words['own'] }
export interface Speech { lang: Lang; /** what the address asked for */ chosen: Lang | null; words: Some | null; digits?: string }
const Chosen = createContext<Lang | null>(null)
export function Speak({ lang, chosen, words, digits, children }: Speech & { children: ReactNode }) {
  const w = useMemo(() => tongue(lang, words ? { ...ENGLISH, text: words.text as never, more: words.more, works: words.works, own: words.own, digits } : ENGLISH), [lang, words, digits])
  return <Given value={w}><Chosen value={chosen}>{children}</Chosen></Given>
}
export const useLink = () => linkIn(useContext(Chosen))
