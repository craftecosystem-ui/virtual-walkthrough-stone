/**
 * The family trail's eight animals, each hidden in a work and each with a clue. An animal is a work's id and nothing else, so the trail follows
 * the works wherever they stand; one that is put away is left out. No React in here.
 */
import type { Piece } from '../world/collection'

/** Clues are in the words files as `trail.<id>`; every one of them says only what the work's own label says. */
export const BEASTS = ['nandi', 'lamassu', 'elephant', 'fish-palette', 'shang-jade', 'serpent-yoke', 'dionysos-base', 'khepri-scarab'] as const
export type Beast = (typeof BEASTS)[number]
export interface Trail { on: boolean; found: readonly Beast[]; /** the one just found */ last: Beast | null }
export const NONE: Trail = { on: false, found: [], last: null }, isBeast = (v: unknown): v is Beast => (BEASTS as readonly unknown[]).includes(v)
/** Those that can be found today. */
export const present = (pieces: readonly Piece[]) => BEASTS.filter((id) => pieces.some((p) => p.id === id && !p.held))
export function restore(raw: string | null): Trail { try { const v = JSON.parse(raw ?? 'null') as Partial<Trail> | null; return v ? { on: v.on === true, found: Array.isArray(v.found) ? [...new Set(v.found.filter(isBeast))] : [], last: null } : NONE } catch { return NONE } }
