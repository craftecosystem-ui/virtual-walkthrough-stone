/**
 * The one place that waits for the graphics card. A card that builds a program at its first drawing, or has much handed to it, falls behind, and until it has caught up nothing new can be
 * seen. Asked in this way the page itself never stands still for it.
 */
type Card = Pick<WebGL2RenderingContext, 'fenceSync' | 'flush' | 'clientWaitSync' | 'deleteSync' | 'SYNC_GPU_COMMANDS_COMPLETE' | 'TIMEOUT_EXPIRED'>

/** Milliseconds until the card has done all it was asked for so far, `most` at the longest; nothing where it cannot be asked. */
export async function answered(g: Partial<Card> | null | undefined, most: number): Promise<number | undefined> {
  const from = performance.now(), s = g?.fenceSync?.(g.SYNC_GPU_COMMANDS_COMPLETE!, 0)
  if (!g || !s) { await new Promise((r) => setTimeout(r)); return undefined }
  g.flush!(); while (g.clientWaitSync!(s, 0, 0) === g.TIMEOUT_EXPIRED && performance.now() - from < most) await new Promise((r) => setTimeout(r, 4))
  g.deleteSync!(s); return performance.now() - from
}

/**
 * The pictures the card has not finished yet. A page that draws at every tick of the screen, whether or not the card has caught up, runs half a second ahead of a slow one: whatever is sent
 * to it then waits for all those pictures at once, and a step shows that much too late. So a new one is begun only while fewer than `most` are on their way. The card is asked, never waited
 * for; and one that does not answer within a second, or cannot be asked, is drawn on as if there were no such rule.
 */
export class Ahead {
  private way: { s: WebGLSync; at: number }[] = []
  constructor(private g: Partial<Card> | null | undefined, public most = 2) {}
  full(now = performance.now()) {
    for (let w = this.way[0]; w && !(now - w.at < 1000 && this.g!.clientWaitSync!(w.s, 0, 0) === this.g!.TIMEOUT_EXPIRED); w = this.way[0]) { this.g!.deleteSync!(w.s); this.way.shift() }
    return this.way.length >= this.most
  }
  drawn(now = performance.now()) { const s = this.g?.fenceSync?.(this.g.SYNC_GPU_COMMANDS_COMPLETE!, 0); if (s) { this.g!.flush!(); this.way.push({ s, at: now }) } }
}

/** Whether this card builds a program only at its first drawing, however ready the program says it is. Apple's do, under each of its browsers (`ANGLE Metal Renderer: Apple M1`, `Apple GPU`). */
export function late(g: Pick<WebGL2RenderingContext, 'getExtension' | 'getParameter'>): boolean { const x = g.getExtension('WEBGL_debug_renderer_info'); return !!x && /\bmetal\b|\bapple\b/i.test(String(g.getParameter(x.UNMASKED_RENDERER_WEBGL))) }
