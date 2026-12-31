/**
 * The one unpacker of packed pictures (KTX2). Each has workers of its own and its own copy of the program they run, so everybody who unpacks borrows the same one;
 * when the last has given it back, its workers end. Rooms, their finer light and the far clouds come at the same time while one walks.
 */
import type * as THREE from 'three'
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js'
import { Crew, Signs } from './patience'

/** A chip's own packed forms are all left out with ?unpacked in the address: for finding out, on one device, whether it reads them right (ui/check.ts). */
const UNPACKED = typeof location !== 'undefined' && new URLSearchParams(location.search).has('unpacked')
const opener = (gl: THREE.WebGLRenderer) => { const k = new KTX2Loader().setTranscoderPath('/basis/').detectSupport(gl); if (UNPACKED) { const c = (k as unknown as { workerConfig: Record<string, boolean> }).workerConfig; for (const n of Object.keys(c)) c[n] = false } return k }

const crews = new WeakMap<object, Crew>(), signs = new Signs()
/** One packed picture. The unpacker keeps what it is given, so it gets a copy. Workers that give no answer are sent away, and others are asked. */
export function picture<T extends THREE.Texture>(ktx: Pick<KTX2Loader, 'parse'>, b: ArrayBuffer, what: string): Promise<T> {
  let crew = crews.get(ktx); if (!crew) crews.set(ktx, (crew = new Crew(() => (ktx as unknown as { workerPool?: { dispose(): void } }).workerPool?.dispose(), undefined, undefined, signs)))
  return crew.again(() => new Promise<T>((yes, no) => ktx.parse(b.slice(0), (t) => yes(t as unknown as T), no)), what)
}

const lent = new Map<object, { ktx: KTX2Loader; to: number }>()
/** Lends the unpacker for one renderer. `back` gives it back, and is asked for once everything handed to it is unpacked. */
export function borrow(gl: THREE.WebGLRenderer, make: (gl: THREE.WebGLRenderer) => KTX2Loader = opener): { ktx: KTX2Loader; back: () => void } {
  let on = lent.get(gl); if (!on) lent.set(gl, (on = { ktx: make(gl), to: 0 })); const mine = on; mine.to++; let given = false
  return { ktx: mine.ktx, back: () => { if (given) return; given = true; if (!--mine.to) { lent.delete(gl); mine.ktx.dispose() } } }
}
