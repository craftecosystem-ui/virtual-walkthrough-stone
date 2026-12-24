/** Work that nobody has to notice, cut into pieces: a few milliseconds of it in a frame, and none while somebody waits for what they have just asked for. */
import * as THREE from 'three'
import { given } from '../world/hush'

/** Milliseconds of such work in one frame. */
const BIT = 5
/** Called between two pieces: goes straight on while there is time left in this frame, or with `now` lets the next frame come first. */
export type Pace = (now?: boolean) => Promise<void>
/** `urgent`: the picture is dark until this is done, and there is no frame to disturb. */
export function pace(urgent: () => boolean): Pace {
  let since = performance.now(), row: Promise<void> = Promise.resolve()
  const wait = async () => {
    if (urgent()) await new Promise((r) => setTimeout(r, 0))
    // a page that lies behind another draws no frames, but goes on loading
    else { await new Promise<void>((r) => { const t = setTimeout(r, 100); requestAnimationFrame(() => { clearTimeout(t); r() }) }); await given() }
    since = performance.now()
  }
  // one after another: two such works never share a frame
  return (now = false) => (!now && performance.now() - since < BIT ? Promise.resolve() : (row = row.then(wait)))
}
/** Hands a picture of several layers to the graphics chip, a layer at a time. It must not be in use before this has ended. */
export async function layered(gl: THREE.WebGLRenderer, t: THREE.CompressedArrayTexture | THREE.DataArrayTexture, step: Pace) {
  const n = t.image.depth
  if (n < 2 || ('isCompressedArrayTexture' in t && (t.format as number) === THREE.RGBAFormat)) { t.needsUpdate = true; gl.initTexture(t); return step(true) }
  for (let k = 0; k < n; k++) { t.addLayerUpdate(k); t.needsUpdate = true; gl.initTexture(t); await step(true) }
}
