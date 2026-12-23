/** The family trail while walking: which animals have been found. Opening the right work finds it. Kept on this device only. */
import { useSyncExternalStore } from 'react'
import { get, subscribe } from '../engine/state'
import { isBeast, NONE, restore, type Trail } from './beasts'
export { present, type Beast } from './beasts'

const KEY = 'stone.trail.v1', subs = new Set<() => void>()
let trail = NONE, read = false, off: (() => void) | null = null
function load() { if (read || typeof window === 'undefined') return; read = true; try { trail = restore(localStorage.getItem(KEY)) } catch { /* storage blocked */ } if (trail.on) listen() }
export const getTrail = () => { load(); return trail }
export const onTrail = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }
export const useTrail = () => useSyncExternalStore(onTrail, getTrail, () => NONE)
function put(p: Partial<Trail>) { trail = { ...trail, ...p }; try { localStorage.setItem(KEY, JSON.stringify({ on: trail.on, found: trail.found })) } catch { /* it lasts for this visit */ } subs.forEach((f) => f()) }
function listen() { let was = get().open; off?.(); off = subscribe(() => { const id = get().open; if (id === was) return; was = id; if (id) seen(id) }) }
/** A work was opened. True when it was one of the animals still hidden. */
export function seen(id: string) { load(); if (!trail.on || !isBeast(id) || trail.found.includes(id)) return false; put({ found: [...trail.found, id], last: id }); return true }
export function startTrail() { load(); put({ on: true, last: null }); listen() }
export function stopTrail() { off?.(); off = null; put({ on: false, last: null }) }
export function againTrail() { put({ found: [], last: null }) }
export const told = () => { if (trail.last) put({ last: null }) }
