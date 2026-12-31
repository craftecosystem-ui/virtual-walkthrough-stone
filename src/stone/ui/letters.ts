import { useLayoutEffect, useState, type RefObject } from 'react'
import { Lettering, type Early, type Letters } from './lettering'

const all = new Lettering()
/**
 * Whether the letters of the visitor's language are here. The opening page fits its lines to the window, and in the letters of the device they are of another height: when the true ones came later, the title moved under the visitor's eyes.
 * The server's page, which is in English, does the same before any of this has come (EARLY); what it found out stands.
 */
export function useLetters(lang: string, inner: RefObject<HTMLElement | null>): Letters {
  const [, again] = useState(0)
  useLayoutEffect(() => {
    if (all.of(lang) !== 'waits') return
    const early = (window as { __letters?: Early }).__letters, from = early?.over || early?.how ? undefined : early?.from /* handed over once: a language chosen later has a wait of its own */; if (early) early.over = true; if (lang === 'en' && early?.how) { all.settle(lang, early.how); again((n) => n + 1); return }
    let on = true; const done = (how: 'here' | 'plain') => { if (!on) return; on = false; clearTimeout(k); all.settle(lang, how); again((n) => n + 1) }
    const k = setTimeout(() => done('plain'), all.left(performance.now(), from))
    inner.current?.getBoundingClientRect(); if (document.fonts) void document.fonts.ready.then(() => done('here'), () => done('here')); else done('here')
    return () => { on = false; clearTimeout(k) }
  }, [lang, inner])
  return all.of(lang)
}
