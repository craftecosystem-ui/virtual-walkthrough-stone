'use client'

import { preload } from 'react-dom'
import type { Lang } from '../../src/stone/i18n/core'

/** The files of letters that the first screen is written with. Fetched with the page and not after its style sheet, so that no line is set twice and nothing moves. */
const FILES: Record<Lang, string[]> = {
  en: [
    new URL('../../node_modules/@fontsource/cormorant-garamond/files/cormorant-garamond-latin-400-normal.woff2', import.meta.url).href,
    new URL('../../node_modules/@fontsource/cormorant-garamond/files/cormorant-garamond-latin-400-italic.woff2', import.meta.url).href,
    new URL('../../node_modules/@fontsource/inter/files/inter-latin-400-normal.woff2', import.meta.url).href,
    new URL('../../node_modules/@fontsource/inter/files/inter-latin-500-normal.woff2', import.meta.url).href,
  ],
  hi: [
    new URL('../../src/stone/i18n/fonts/tiro-devanagari-hindi-400.woff2', import.meta.url).href,
    new URL('../../src/stone/i18n/fonts/mukta-devanagari-400.woff2', import.meta.url).href,
    new URL('../../src/stone/i18n/fonts/mukta-devanagari-500.woff2', import.meta.url).href,
  ],
  bn: [
    new URL('../../src/stone/i18n/fonts/tiro-bangla-400.woff2', import.meta.url).href,
    new URL('../../src/stone/i18n/fonts/hind-siliguri-bengali-400.woff2', import.meta.url).href,
    new URL('../../src/stone/i18n/fonts/hind-siliguri-bengali-500.woff2', import.meta.url).href,
  ],
}

export function Letters({ lang }: { lang: Lang }) {
  for (const href of FILES[lang]) preload(href, { as: 'font', type: 'font/woff2', crossOrigin: 'anonymous' })
  return null
}
