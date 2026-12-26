/**
 * A gamepad, for a visitor on a sofa or a kiosk. Left stick walks (pushed to the edge it runs), right stick looks, A opens what is in front,
 * B goes back, X jumps. Nothing runs until a pad has said it is there. It asks the page through the same keys as a keyboard does.
 */
import type { Engine } from './engine'
import { get } from './state'
import { passed } from './time'
import { setting } from '../sutradhar/lines'

/** Rest zone of a worn stick, and the curve past it: exact near the middle, quick at the edge. */
const soft = (v: number) => { const a = Math.abs(v); return a < 0.14 ? 0 : Math.sign(v) * ((a - 0.14) / 0.86) ** 1.6 }
const LOOK = 2.4
export function openPad(e: Engine): () => void {
  let raf = 0, was = performance.now(), used = false; const down = new Map<number, boolean>()
  const press = (key: string, code: string) => (document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent('keydown', { key, code, bubbles: true, cancelable: true }))
  const loop = () => {
    const pad = [...navigator.getGamepads()].find((p) => p?.connected && p.mapping === 'standard'), now = performance.now(), dt = passed((now - was) / 1000), v = e.visitor; was = now
    if (!pad) { if (used) { v.stick.x = v.stick.y = 0; v.hop = false } raf = 0; used = false; return }
    raf = requestAnimationFrame(loop); const [x, y, lx, ly] = pad.axes.map(soft), phase = get().phase
    const on = (n: number) => !!pad.buttons[n]?.pressed, hit = (n: number) => { const d = on(n), h = d && !down.get(n); down.set(n, d); return h }
    const open = hit(0), back = hit(1), jump = on(2), jumped = down.get(2) ?? false; down.set(2, jump)
    if (phase === 'walk') {
      const move = Math.hypot(x, y) > 0; if (move || used) { v.stick.x = x; v.stick.y = y; used = move } // a thumb on the glass keeps its own stick while the pad rests
      if (lx || ly) { const k = LOOK * dt * setting('walking', 'look'); v.look(lx * k, -ly * 0.7 * k) }
      if (jump !== jumped) v.hop = jump
    } else if (phase === 'inspect') { if (lx || ly) e.orbit(-lx * 2.2 * dt, ly * 1.4 * dt); if (y) e.zoom(Math.exp(y * 1.2 * dt)) }
    if (open) press('e', 'KeyE'); if (back) press('Escape', 'Escape')
  }
  const start = () => { if (!raf) { was = performance.now(); raf = requestAnimationFrame(loop) } }
  addEventListener('gamepadconnected', start); if (typeof navigator.getGamepads === 'function' && [...navigator.getGamepads()].some(Boolean)) start()
  return () => { cancelAnimationFrame(raf); removeEventListener('gamepadconnected', start) }
}
