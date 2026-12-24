/** Words only staff see. A language without them shows English, so they are no gap in a visitor's dictionary (en.ts, words/). */
import type { Lang } from './languages'

const OPEN: Partial<Record<Lang, string>> & { en: string } = { en: 'Open in Sutradhar', hi: 'सूत्रधार में खोलें', bn: 'সূত্রধারে খুলুন' }
/** The words, and the language they are in. */
export const openInSutradhar = (l: Lang): { words: string; lang: Lang } => { const own = OPEN[l]; return own ? { words: own, lang: l } : { words: OPEN.en, lang: 'en' } }
