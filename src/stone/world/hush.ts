/**
 * Work that nobody sees or hears yet gives way while somebody waits for something they asked for: rooms out of sight, sounds still being made.
 * Half a second at the most, so that nothing is ever kept waiting for good.
 */
const MOST = 500
let until = 0
/** Somebody waits: `hush(true)` when they ask, `hush(false)` when they have it. */
export function hush(on: boolean) { until = on ? performance.now() + MOST : 0 }
/** Whether somebody waits. */
export const waited = () => performance.now() < until
/** Resolves as soon as nobody waits. */
export async function given(): Promise<void> { while (performance.now() < until) await new Promise((r) => setTimeout(r, 30)) }
