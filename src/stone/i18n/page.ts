/** The language of a page that is read and not walked: the address says it, `?lang=hi`, and every link on the page passes it on. */
import type { Metadata } from 'next'
import type { Speech } from './Speak'
import type { Row } from '../sutradhar/reach'
import { ENGLISH, isLang, langsOffered, relaid, tongue, wordsOf, type Key, type Lang, type Own, type Tongue, type Words } from './core'
import { SITE } from '../../site'
import { linkIn } from './link'
import { house } from './more/house'
import { market } from './more/market'

export type Search = Promise<Record<string, string | string[] | undefined>>
export interface Spoken { w: Tongue; lang: Lang; chosen: Lang | null; /** a link of this site, in the language chosen here */ to: (href: string) => string; words: Words; /** what the curators have set, for `settingIn` */ rows: readonly Row[] }
export async function spoken(search: Search): Promise<Spoken> {
  const { lang: q } = await search, rows = await (await import('../../server/sutradhar')).pageValues(), at = isLang(q) && langsOffered(rows, SITE.defaultExhibitionId).some((l) => l.id === q) ? q : null, lang = at ?? 'en', words = relaid(await wordsOf(lang), rows, lang, SITE.defaultExhibitionId)
  return { w: tongue(lang, words), lang, chosen: at, words, rows, to: linkIn(at ?? undefined) }
}
/** The words of text that the bazaar's parts use beside their own. A test keeps this list whole. */
export const LENT: readonly Key[] = ['work.stone', 'lamp.turnLeft', 'lamp.turnRight', 'guide.see', 'shared.back', 'sheet.close', 'account.email']
/** What the bazaar's parts need in the browser, and no more: not the labels of the whole museum. */
export function forBazaar({ lang, chosen, words }: Spoken, lines: readonly string[] = []): Speech {
  if (words === ENGLISH) return { lang, chosen, words: null }
  const pick = (from: Record<string, string> | undefined, of: readonly string[]) => Object.fromEntries(of.flatMap((k) => (from?.[k] ? [[k, from[k]]] : [])))
  // of a maker the shelves say only the name
  const shelf = Object.entries(words.own ?? {}).flatMap(([k, v]): [string, Own][] => (k.startsWith('listings/') ? [[k, v]] : k.startsWith('makers/') && v.spelled ? [[k, { spelled: v.spelled }]] : []))
  return { lang, chosen, words: { text: pick(words.text, LENT), more: pick(words.more, [...Object.keys(market), ...Object.keys(house)]), works: pick(words.works, lines), ...(shelf.length ? { own: Object.fromEntries(shelf) } : {}) }, ...(words.digits ? { digits: words.digits } : {}) }
}
/** A page's title under the museum's name, in the page's language. */
export const titled = (w: Tongue, title: string): Metadata['title'] => ({ absolute: `${title} · ${w.part(house)('site.name')}` })
/** The same page in every language there is to choose, for search engines. */
export const alternates = (path: string, rows: readonly Row[] = []): Metadata['alternates'] => ({ canonical: path, languages: Object.fromEntries(langsOffered(rows, SITE.defaultExhibitionId).map((l) => [l.bcp47, l.id === 'en' ? path : `${path}?lang=${l.id}`])) })
