/** What the studio edits and the gallery shows. Shared by the browser and the server; no imports with side effects. */
import type { Row } from '../sutradhar/reach'
import type { Piece } from '../world/collection'

export type Hour = 'day' | 'gold' | 'night'
/** 'local' follows the visitor's own clock. */
export type OpeningHour = Hour | 'local'
export type License = NonNullable<Piece['license']>
export const LICENSES: readonly License[] = ['CC0', 'CC BY 4.0', 'Workshop']

/** Size of a model as its file states it (metres; only the proportions matter once `height` is set). */
export interface Dims { w: number; h: number; d: number; triangles: number; bytes: number; /** the outermost points it rests on, seen from above, x and z, for a work one metre high (measure.mjs) */ foot?: number[][] }

/** A sculpture as the museum shows it: the renderer's own `Piece`, so it goes to `engine.setPieces` unchanged. */
export interface StonePiece extends Piece {
  kind: 'stone-piece'
  /** Off = kept in the studio, not shown. */
  visible: boolean
  /** Uploaded models only; measured by the server from the stored file. */
  dims?: Dims
  /** Who confirmed what a held piece is made of, and how. Required before a hold can be lifted. */
  releaseNote?: string
}

/** One camera key of the film: seconds, eye, look-at; optionally a spoken line and a change of hour. */
export interface FilmStop {
  t: number
  p: [number, number, number]
  l: [number, number, number]
  say?: string
  /** The lasting name of the spoken line; its translations are kept under it. */
  id?: string
  hour?: Hour
}

export interface StoneTexts { title: string; subtitle: string; intro: string }

/** One published state of the museum. */
export interface StoneContent {
  /** 0 = the build's own collection; 1, 2, 3… = what curators published. */
  release: number
  source: 'bundled' | 'published' | 'draft'
  publishedAt: string | null
  /** Only pieces visitors may see: visible, not held, in a slot, with licence and credit. */
  pieces: StonePiece[]
  film: FilmStop[]
  opening: OpeningHour
  texts: StoneTexts | null
  /** What the curators set in Sutradhar (sutradhar/settings.ts), when it is asked at all. */
  values?: readonly Row[]
}

export interface Problem {
  level: 'block' | 'warn'
  /** Piece id, or 'film', 'route'. */
  on: string
  field?: string
  message: string
}
