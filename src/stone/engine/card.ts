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

/** Whether this card builds a program only at its first drawing, however ready the program says it is. Apple's do, under each of its browsers (`ANGLE Metal Renderer: Apple M1`, `Apple GPU`). */
export function late(g: Pick<WebGL2RenderingContext, 'getExtension' | 'getParameter'>): boolean { const x = g.getExtension('WEBGL_debug_renderer_info'); return !!x && /\bmetal\b|\bapple\b/i.test(String(g.getParameter(x.UNMASKED_RENDERER_WEBGL))) }
