/** Text painted on a canvas: signs, cards, sheets. The page's own rules for language and direction do not reach a canvas that is not in the page. */
import { languageOf, type Lang } from './languages'

export interface Brush { rtl: boolean; /** where a line begins that stands `x` from the starting edge of a sheet `w` wide */ from: (x: number, w: number) => number }
/** Call it after the canvas has its size, which resets everything. Text aligned `start` and `end` then runs the right way. */
export function brush(g: CanvasRenderingContext2D, lang: Lang): Brush {
  const l = languageOf(lang), rtl = l.dir === 'rtl'
  g.direction = l.dir; if ('lang' in g) (g as { lang: string }).lang = l.tag
  return { rtl, from: (x, w) => (rtl ? w - x : x) }
}
/** Nastaliq hangs far below and stands far above its line. How much more a line of headings needs, for a language set in it. */
export const airy = (lang: Lang) => (lang === 'ur' || lang === 'ks' ? 1.55 : lang === 'en' ? 1 : 1.18)
/** The faces of the page, loaded for exactly this text. */
export async function letters(text: string, ...fonts: string[]) { await Promise.all(fonts.map((f) => document.fonts.load(f, text))).catch(() => []) }
/** A name in Latin letters inside a line that runs from right to left keeps its own order. */
export const apart = (s: string) => `\u2068${s}\u2069`
