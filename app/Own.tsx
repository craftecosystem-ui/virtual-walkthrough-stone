'use client'
/** For the pages that cannot see their address on the server, such as a missing one: they turn to the visitor's language once they are open. */
import { useEffect } from 'react'
import { langInLink, speakIn, useT, type Tongue } from '../src/stone/i18n'
import { linkIn } from '../src/stone/i18n/link'
import { getPrefs } from '../src/stone/ui/prefs'

export function useOwn(): { w: Tongue; to: (href: string) => string } {
  const w = useT()
  useEffect(() => { void speakIn(langInLink() ?? getPrefs().lang) }, [])
  return { w, to: linkIn(w.lang === 'en' ? null : w.lang) }
}
