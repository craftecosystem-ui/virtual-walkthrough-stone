import { useLayoutEffect, useState, type RefObject } from 'react'
import { Lettering, type Letters } from './lettering'

const all = new Lettering()
/**
 * Whether the letters of the visitor's language are here. The opening page fits its lines to the window, and in the letters of the device they are of another height: when the true ones came later, the title moved under the visitor's eyes.
 * English shows at once, as the server sends it, in letters that need no download to be read.
 */
export function useLetters(lang: string, inner: RefObject<HTMLElement | null>): Letters {
  const [, again] = useState(0)
  useLayoutEffect(() => {
    if (all.of(lang) !== 'waits') return
    let on = true; const done = (how: 'here' | 'plain') => { if (!on) return; on = false; clearTimeout(k); all.settle(lang, how); again((n) => n + 1) }
    const k = setTimeout(() => done('plain'), all.left(lang, performance.now()))
    inner.current?.getBoundingClientRect(); if (document.fonts) void document.fonts.ready.then(() => done('here'), () => done('here')); else done('here')
    return () => { on = false; clearTimeout(k) }
  }, [lang, inner])
  return all.of(lang)
}
