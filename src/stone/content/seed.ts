/** The build's own museum: what the studio starts from, and what visitors see when no server answers. */
import { PIECES } from '../world/collection'
import { isShown } from './check'
import { FILM_STOPS } from './film'
import { dimsOf } from './fit'
import type { StoneContent, StonePiece } from './types'

/**
 * Every bundled piece as a studio item, held ones included. A piece whose model has not been exported and measured yet
 * (measure.mjs) is left out: it would be an empty stand. Once it is, the studio offers it as "new in this build".
 */
export const bundledPieces = (): StonePiece[] => PIECES.map((p): StonePiece => ({ ...p, kind: 'stone-piece', visible: true })).filter((p) => dimsOf(p))
/** Pieces in the collection that have no measured model in this build. */
export const missingModels = (): string[] => PIECES.filter((p) => !dimsOf(p)).map((p) => p.id)

/** A fresh copy each time: callers may keep and change it. */
export const bundledContent = (): StoneContent => ({ release: 0, source: 'bundled', publishedAt: null, pieces: bundledPieces().filter(isShown), film: structuredClone(FILM_STOPS), opening: 'local', texts: null })
