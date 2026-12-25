/** What the bazaar offers to choose from. The curators can leave some of it out (Sutradhar); as made it is everything. */
import { chosen } from '../sutradhar/shown'
import { CATEGORIES, FINISHES, KINDS, STONES, TALL, type Wish } from './types'

export interface Offer { categories: typeof CATEGORIES; kinds: typeof KINDS; stones: typeof STONES; finishes: typeof FINISHES; tallest: number; /** questions and orders are taken */ asks: boolean }
export const ALL: Offer = { categories: CATEGORIES, kinds: KINDS, stones: STONES, finishes: FINISHES, tallest: TALL.max, asks: true }
/** As the lines of Sutradhar say it: the ids in their order, all when there are none. */
export interface Said { categories: readonly string[]; orders: readonly string[]; stones: readonly string[]; finishes: readonly string[]; tallest: number; asks: boolean }
const some = <T extends { id: string }>(all: T[], ids: readonly string[]) => chosen(all, ids, (x) => x.id) as T[]
export const offerOf = (r: Said): Offer => ({ categories: some(CATEGORIES, r.categories), kinds: some(KINDS, r.orders), stones: some(STONES, r.stones), finishes: some(FINISHES, r.finishes), tallest: r.tallest, asks: r.asks })
const among = <T extends string>(v: T, list: readonly { id: T }[]): T => (list.some((x) => x.id === v) ? v : (list[0]?.id ?? v))
/** A wish with nothing in it that is no longer offered. */
export const fitting = (w: Wish, o: Offer): Wish => ({ ...w, kind: among(w.kind, o.kinds), stone: among(w.stone, o.stones), finish: among(w.finish, o.finishes), height: Math.min(w.height, o.tallest) })
