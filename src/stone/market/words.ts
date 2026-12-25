/** The bazaar's words outside a component, and prices, sizes and wishes in the visitor's language. */
import { fill, type Own, type Part, type Tongue } from '../i18n/core'
import { market } from '../i18n/more/market'
import { minorDigits, type Price, type PublicListing, type Wish } from './types'

export type MarketKey = keyof typeof market
export type Vars = Record<string, string | number>
export type Say = Part<typeof market>
/** In English, for the server's answers and the studio. */
export const inEnglish = (key: MarketKey, vars?: Vars) => fill(market[key], vars, 'en')
export const isMarketKey = (k: unknown): k is MarketKey => typeof k === 'string' && Object.hasOwn(market, k)

/** What went wrong: a sentence of ours by its key, or the words as they came. */
export interface Told { message: string; key?: string; vars?: Vars }
export function toldIn(w: Tongue, { message, key, vars }: Told): string {
  return isMarketKey(key) ? w.part(market)(key, vars && typeof vars.title === 'string' ? { ...vars, title: w.line(vars.title) } : vars) : message
}
export function priceIn(w: Tongue, p?: Price, guide?: boolean): string {
  const g = w.part(market); if (!p) return g('market.price.none')
  if (guide) return g('market.price.about', { price: priceIn(w, p) })
  const d = minorDigits(p.currency), v = p.minor / 10 ** d
  return new Intl.NumberFormat(`${p.currency === 'INR' ? 'en-IN' : 'en-GB'}-u-nu-${w.digits}`, { style: 'currency', currency: p.currency, minimumFractionDigits: Number.isInteger(v) ? 0 : d }).format(v)
}
export const tallIn = (w: Tongue, cm: number) => (cm < 100 ? w.length(cm, 'cm') : w.length(cm / 100, 'm'))
export function wishIn(w: Tongue, x: Wish): string {
  const g = w.part(market)
  return `${g(`market.kind.${x.kind}`)} · ${[
    x.stone === 'advise' ? g('wish.line.stone.advise') : g('wish.line.stone', { stone: g(`market.stone.${x.stone}`) }), g('wish.line.height', { height: tallIn(w, x.height) }),
    x.finish === 'advise' ? g('wish.line.finish.advise') : g('wish.line.finish', { finish: g(`market.finish.${x.finish}`) }), ...(x.inscription ? [g('wish.line.words', { words: x.inscription })] : []),
  ].join(' ')}`
}
/** Material and size come only once the workshop has confirmed them; what is not told is not told in another language either. */
const ownFacts = (l: PublicListing, own: Own) => ({ material: l.material && (own.material || l.material), size: l.size && (own.size || l.size), leadTime: l.leadTime && (own.time || l.leadTime) })
/** A listing with its words in the visitor's language, line by line as far as there is one. */
export const listingIn = <L extends PublicListing>(w: Tongue, l: L): L => { const own = w.ownOf(`listings/${l.id}`), called = l.maker && w.ownOf(`makers/${l.maker.id}`)?.spelled, k = w.lang === 'en' ? l : { ...l, title: w.line(l.title), description: w.line(l.description), material: w.line(l.material), size: w.line(l.size), leadTime: w.line(l.leadTime), photos: l.photos.map((p) => ({ ...p, alt: w.line(p.alt) })) }; const mine = own ? { ...k, title: own.title || k.title, description: own.text || k.description, ...ownFacts(k, own) } : k; return called ? { ...mine, maker: { ...l.maker!, name: called } } : mine }
/** The lines of listings that may have been translated. */
export const linesOf = (list: readonly PublicListing[]) => list.flatMap((l) => [l.title, l.description, l.material, l.size, l.leadTime, ...l.photos.map((p) => p.alt)])
