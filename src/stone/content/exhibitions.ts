/** The published exhibitions as the server lists them, checked. */
export interface Exhibition { id: string; title: string; subtitle: string; path: string }
const text = (v: unknown) => (typeof v === 'string' ? v : '')
/** Only what can be shown and followed: a name, and a path inside the gallery. */
export function readExhibitions(v: unknown): Exhibition[] { return Array.isArray(v) ? v.flatMap((e) => { const q = e as Record<string, unknown> | null, path = text(q?.path); return q && text(q.title) && /^\/gallery(\/[a-z0-9-]+)?$/i.test(path) ? [{ id: text(q.id), title: text(q.title), subtitle: text(q.subtitle), path }] : [] }) : [] }
