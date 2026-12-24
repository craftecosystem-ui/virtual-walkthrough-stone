import { inEnglish, type MarketKey, type Vars } from '../stone/market/words'
import { HttpError } from './util'

/** Refuses with a sentence a visitor reads: in English in `error`, and by its key, so that the page can say it in the visitor's language. */
export const tell = (status: number, key: MarketKey, { vars, ...more }: { vars?: Vars; [k: string]: unknown } = {}): never => { throw new HttpError(status, inEnglish(key, vars), { ...more, key, ...(vars ? { vars } : {}) }) }
