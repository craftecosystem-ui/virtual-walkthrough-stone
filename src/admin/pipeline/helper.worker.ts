/// <reference lib="webworker" />
/**
 * The one file every helper of the studio begins with; its name says what it is for: `tiles` cuts a photograph for the deep zoom (dziTiler.worker.ts),
 * `scan` makes a scan light (scanOptimize.worker.ts). One file for all, because the bundler tells a helper what to load in the part of its address after
 * the #, and Chrome hands a second helper the address of the first one it has in store: after a scan the photograph would have gone to another scan's
 * helper. The museum's helpers do the same (stone/engine/helper.worker.ts).
 */
declare const self: DedicatedWorkerGlobalScope

// what is said while its own part is still on the way is kept for it
const early: MessageEvent[] = []
self.onmessage = (e) => { early.push(e) }
;(self.name === 'tiles' ? import('./dziTiler.worker') : import('./scanOptimize.worker')).then(
  () => { for (const e of early) (self.onmessage as ((e: MessageEvent) => void) | null)?.(e) },
  // as an error of the helper itself: whoever started it hears of it and does the work in the page
  (e) => { setTimeout(() => { throw e }) },
)
