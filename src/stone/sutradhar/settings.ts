/**
 * Every line of lines.ts and, beside them, every text of the walk, the pages and the home page, each with what it says as made.
 * For the server, the tests and Sutradhar's ledger. The museum's page takes lines.ts: these texts would weigh on its opening.
 */
import { FEATURE_GROUPS } from '../../../app/landing/cards'
import { SAID } from '../../../app/landing/words'
import { FILM_STOPS } from '../content/film'
import { en } from '../i18n/en'
import { more } from '../i18n/more'
import { ZONES } from '../world/plan'
import * as walk from './lines'
import type { Any, Field, Reach } from './lines'
import type { Row } from './reach'

export * from './lines'

const short = (t: string) => (t.length > 70 ? `${t.slice(0, 68)}…` : t)
const text = (t: string): Field<string> => ({ kind: 'text', label: short(t), built: '', most: Math.max(40, Math.ceil(t.length * 2.5)), says: t, ...(t.length > 90 ? { long: true } : {}) })
const said = (texts: readonly (readonly [string, string])[]): Record<string, Field<string>> => Object.fromEntries(texts.map(([k, t]) => [k, t ? text(t) : { ...text(t), label: `Empty as made (${k})`, says: 'the words of the walk' }]))
const pictures = (of: readonly (readonly [string, string])[]): Record<string, Field<string>> => Object.fromEntries(of.map(([k, name]) => [k, { kind: 'picture', label: `Picture: ${name}`, built: '', says: 'its own' } satisfies Field<string>]))
const features = FEATURE_GROUPS.flat().map((f) => [`picture.${f.id}`, SAID.find(([k]) => k === `features.${f.id}.0`)![1]] as const)

/** The lines of the film by their lasting names, as they were made: from these a translator starts. */
const FILM: Readonly<Record<string, string>> = Object.fromEntries(FILM_STOPS.flatMap((s) => (s.say ? [[s.id!, s.say]] : [])))

export const SETTINGS = {
  ...walk.SETTINGS,
  walks: { ...walk.SETTINGS.walks, fields: { ...walk.SETTINGS.walks.fields, filmLines: { ...walk.SETTINGS.walks.fields.filmLines, built: FILM } } },
  words: { ...walk.SETTINGS.words, fields: said(Object.entries({ ...en, ...more })) },
  front: { ...walk.SETTINGS.front, fields: { ...said(SAID), ...pictures([...ZONES.map((z) => [`picture.${z.id}`, z.name] as const), ...features]) } },
}
const LANG: readonly Reach[] = ['lang']
export const REACH: Partial<Record<string, readonly Reach[]>> = {
  ...walk.REACH,
  ...Object.fromEntries([...Object.keys(SETTINGS.words.fields).map((k) => [`words.${k}`, LANG]), ...SAID.map(([k]) => [`front.${k}`, LANG])]),
}
export const LINES: ReadonlyMap<string, Any> = new Map(Object.entries(SETTINGS).flatMap(([g, { fields }]) => Object.entries(fields as unknown as Record<string, Any>).map(([f, x]) => [`${g}.${f}`, x] as const)))
/** A line of the film left as it was made is not a translation: it is as if nobody had written it. */
const written = (r: Row): Row => (r.key === 'walks.filmLines' ? { ...r, json: Object.fromEntries(Object.entries(r.json as Record<string, string>).filter(([k, v]) => v.trim() && v !== FILM[k])) } : r)
/** Of the texts too, only those there are. */
export const cleanRows = (raw: unknown): Row[] | undefined => walk.cleanRows(raw, (key) => LINES.get(key))?.map(written)
