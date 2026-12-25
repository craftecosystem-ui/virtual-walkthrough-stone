/**
 * The one call the gallery makes for its content. It never throws and never waits longer than `timeoutMs`: if the server
 * is missing, slow, or answers with something that does not pass the rules, the visitor gets the build's own museum.
 */
import { isOpening, isShown, normalizeFilm, normalizePiece } from './check'
import { bundledContent } from './seed'
import type { StoneContent, StonePiece } from './types'
import { cleanRows } from '../sutradhar/settings'

export interface LoadOptions {
  /** Exhibition id or slug; omitted = the default one. */
  exhibition?: string
  /** The unpublished draft. Curators only; anyone else gets what is published. */
  preview?: boolean
  timeoutMs?: number
  signal?: AbortSignal
  fetch?: typeof fetch
}

/** Checks an answer from the server; null when it cannot be used. A single bad piece is dropped, not the museum. */
export function readContent(v: unknown): StoneContent | null {
  const c = v as Partial<StoneContent> | null
  if (!c || typeof c !== 'object' || !Array.isArray(c.pieces) || typeof c.release !== 'number') return null
  const pieces = c.pieces.flatMap((p): StonePiece[] => { try { const q = normalizePiece(p); return isShown(q) && q.model && q.slot && (c.source === 'draft' || (q.license && q.credit)) ? [q] : [] } catch { return [] } })
  if (!pieces.length) return null
  const base = bundledContent()
  let film = base.film
  try { film = normalizeFilm(c.film) } catch { /* the build's own film */ }
  const t = c.texts
  return { release: c.release, source: c.source === 'draft' ? 'draft' : c.release > 0 ? 'published' : 'bundled', publishedAt: typeof c.publishedAt === 'string' ? c.publishedAt : null, pieces, film, opening: isOpening(c.opening) ? c.opening : base.opening, texts: t && typeof t.title === 'string' && typeof t.subtitle === 'string' && typeof t.intro === 'string' ? t : null, ...(Array.isArray(c.values) ? { values: cleanRows(c.values) ?? [] } : {}) }
}

export async function loadStoneContent(o: LoadOptions = {}): Promise<StoneContent> {
  const q = new URLSearchParams()
  if (o.exhibition) q.set('exhibition', o.exhibition)
  if (o.preview) q.set('preview', '1')
  const stop = AbortSignal.timeout(o.timeoutMs ?? 4000)
  try {
    const r = await (o.fetch ?? fetch)(`/api/stone/content${q.size ? `?${q}` : ''}`, { credentials: 'same-origin', signal: o.signal ? AbortSignal.any([o.signal, stop]) : stop })
    return (r.ok ? readContent(await r.json()) : null) ?? bundledContent()
  } catch {
    return bundledContent()
  }
}
