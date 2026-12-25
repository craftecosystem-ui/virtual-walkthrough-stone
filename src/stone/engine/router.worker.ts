/**
 * Finds the ways away from the frame loop: the same search over the same stone (world/way.ts), with the thread to itself. While nobody asks it
 * gets to know the floor round the visitor, so that the next search is short. In: Asked. Out: Said.
 */
import './worker-window'
import { colliderOf, type Post, type Unpacked, unpacked } from '../world/collide'
import { Way, type Route, type Spot } from '../world/way'

export type Asked = { k: 'open'; stone: ArrayBuffer; /** the page wants it too, unpacked */ back?: boolean } | { k: 'posts'; posts: Post[] } | { k: 'ask'; id: number; from: Spot; to: Spot } | { k: 'drop'; id: number } | { k: 'learn'; at: Spot }
export type Said = { k: 'up' } | { k: 'ready' } | { k: 'stone'; stone: Unpacked } | { k: 'lost'; why: string } | { k: 'head'; id: number; head: Spot[] } | { k: 'way'; id: number; way: Route | null }
/** Milliseconds between two looks at the post, and the rest after each while only learning: a good third of a thread, no more. */
const SPELL = 8, REST = 12
const me = self as unknown as { postMessage(m: Said, give?: Transferable[]): void; onmessage: ((e: MessageEvent<Asked>) => void) | null }
let way: Way | null = null, posts: Post[] = [], learn: Generator<void, void> | null = null, going = false, resting: ReturnType<typeof setTimeout> | undefined, here: Spot | null = null
const jobs: { id: number; run: () => Generator<Spot[] | void, Route | null>; s?: Generator<Spot[] | void, Route | null> }[] = []

function spell() {
  going = false; resting = undefined; if (!way) return; const job = jobs.at(-1), t0 = performance.now() // who asked last waits now
  if (job) {
    job.s ??= job.run()
    while (performance.now() - t0 < SPELL) { const r = job.s.next(); if (r.done) { jobs.splice(jobs.indexOf(job), 1); me.postMessage({ k: 'way', id: job.id, way: r.value }); break } if (r.value) me.postMessage({ k: 'head', id: job.id, head: r.value }) }
  } else if (learn) { while (performance.now() - t0 < SPELL) if (learn.next().done) { learn = null; break } }
  on(job ? 0 : REST)
}
// a timer without a delay still waits 4 ms once it follows itself, a third of the helper's time; a message to oneself does not
const again = new MessageChannel(); again.port1.onmessage = () => { if (going) spell() }
function on(ms = 0) { if (!way || (!jobs.length && !learn) || (going && !resting)) return; if (going && !jobs.length) return; clearTimeout(resting); resting = undefined; going = true; if (ms) resting = setTimeout(spell, ms); else again.port2.postMessage(0) }

me.onmessage = async ({ data: m }) => {
  if (m.k === 'open') { try { const u = await unpacked(m.stone); if (m.back) { const stone = { ...u, pos: u.pos.slice(), idx: u.idx.slice(), root: u.root.slice(0) }; me.postMessage({ k: 'stone', stone }, [stone.pos.buffer, stone.idx.buffer, stone.root]) }
    const c = colliderOf(u); c.posts = posts; way = new Way(c); me.postMessage({ k: 'ready' }) } catch (e) { me.postMessage({ k: 'lost', why: String(e) }) } }
  else if (m.k === 'posts') { posts = m.posts; if (way) { way.stone.posts = posts; if (here) learn = way.learn(here) /* what was learned was the floor between the old ones */ } }
  else if (m.k === 'ask') { const { id, from, to } = m; jobs.push({ id, run: () => way!.search(from, to) }) }
  else if (m.k === 'drop') { const n = jobs.findIndex((j) => j.id === m.id); if (n >= 0) jobs.splice(n, 1) }
  else if (way) learn = way.learn((here = m.at))
  on()
}
// what was said before this file had loaded would have been said to nobody
me.postMessage({ k: 'up' })
