import { noise } from '../kit'
import type { Tool } from './block'
let last = 0
/** A blow has a sound only when it bites, and never more than the ear can part. */
export function cueTool(t: Tool, gone: number) { const now = performance.now(), gap = t === 'abrasive' ? 130 : 75; if (now - last < gap || (t !== 'abrasive' && gone < 0.01)) return; last = now; if (t === 'point') noise.point(); else if (t === 'claw') noise.claw(); else if (t === 'flat') noise.flat(); else noise.rub() }
