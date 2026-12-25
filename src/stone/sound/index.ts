/**
 * The museum's sound. Nothing is made until start() is called from a click; until then, and where a browser has no
 * Web Audio, every method does nothing. Sounds stand where their causes stand in plan.ts and reach the visitor through
 * the doorways; each room answers with an echo worked out from its own size and stone (rooms.ts).
 */
import type { Moment, Surface } from '../engine/events'
import { CH, COURT_FALLS, FALL, HALL, LAMPS, MONO, POOLS, WATERS, WELL, parted, zoneUnder, ZONES, type Vec3, type ZoneId } from '../world/plan'
import { setting, settingsTurn } from '../sutradhar/lines'
import { BACK, CRICKETS, letIn, SHY, single, singing, STILL, swell } from './crickets'
import { after, aside, blown, driven, falls, filled, flashOf, GUTTERS, HUSH, nearing, over, RAIN, STORM, through, type Flash } from './storm'
import { AIR, hear, roomAt, rooms, trace, type Room, type RoomId } from './rooms'
import { events, recorded, type Takes } from './recorded'
import { LOOPS, impulse, rest, singles, slices, tools, type Cue, type LoopId, type Work } from './synth'
import { Weather } from './weather'

export { WORK } from './synth'
export { NARRATION, Narrator } from './narration'
export type { Cue, Work } from './synth'
type Hour = 'day' | 'gold' | 'night'
export interface Listener { x: number; y: number; z: number; /** radians, 0 north, clockwise, as Visitor.yaw */ yaw: number; zone: ZoneId; hour: Hour; /** metres a second over the floor; 0 while the film plays */ speed: number; dt: number; /** how hard it rains, 0 to 1 */ rain?: number; /** rain or a storm has been chosen, though no drop may fall yet */ chosen?: boolean; /** a storm, 0 to 1, and how hard its gust blows just now */ storm?: number; gust?: number; /** a work and its story are open, or the film plays: the crickets keep back */ told?: boolean }
export interface Options {
  /** 'low' shortens the echoes and drops head-related panning, for phones. */
  quality?: 'low' | 'high'
  /** An OfflineAudioContext, to render a visit to a file for checking. */
  context?: BaseAudioContext
}
interface Voice { id: string; loop: LoopId | 'eaves'; at: Vec3; room: RoomId; /** loudness at one metre */ level: number; /** half-width of a broad source: no louder than this from close by */ wide: number; hours?: Partial<Record<Hour, number>>; reach: number; /** at this speed; or at one by chance */ rate?: number; /** a living thing: its number, it swells, and falls silent when somebody comes near */ alive?: number; /** it runs only in the wet */ wet?: boolean }
interface Live { v: Voice; src: AudioBufferSourceNode; dry: GainNode; send: GainNode; shelf: BiquadFilterNode; pan: PannerNode; on: boolean }
interface Echo { room: RoomId; input: GainNode; nodes: AudioNode[]; out: GainNode; until: number; /** the curators want more or less of it */ set?: boolean }

/** The volume the mix is made for. */
const USUAL = 0.8
const db = (d: number) => 10 ** (d / 20)
/** How much open air is overhead: wind and birds belong to these. */
const SKY: Record<RoomId, number> = { cleft: 1, court: 0.62, ring: 0.16, upper: 0.3, stepwell: 0.7, hall: 0.10, nave: 0.07, marble: 0.05, workshop: 0.06, bazaar: 0.06, rotunda: 0.05, sanctum: 0.012, rim: 1, frieze: 0.06, colossus: 0.7, star: 0.04, dawn: 0.7, moon: 0.7, quarry: 0.75, lotus: 0.72, cells: 0.05, ante: 0.015 }
const WIND: Record<Hour, number> = { day: 0.75, gold: 1, night: 0.4 }

/** How far a room's own steady sounds are raised, measured on the finished mix: a quiet room should still be heard on a laptop. The well has
 *  its river and the sanctum is meant to be almost silent, so those two stay. Steps, splashes and tools are not touched. */
const LIFT: Record<RoomId, number> = { cleft: 1.6, court: 1.6, ring: 1.8, upper: 1.7, stepwell: 1, hall: 1.8, nave: 1.8, marble: 1.8, workshop: 1.8, bazaar: 2, rotunda: 1.8, sanctum: 1, rim: 1.4, frieze: 1.8, colossus: 1.6, star: 1.8, dawn: 1.6, moon: 1.6, quarry: 1.6, lotus: 1.6, cells: 1.6, ante: 1 }
/** The air of a room under a roof, on top of the wind that finds its way in. */
const AIR_IN: Record<RoomId, number> = { cleft: 1.4, court: 1.5, ring: 3, upper: 2, stepwell: 1, hall: 3, nave: 3.5, marble: 4, workshop: 4, bazaar: 8, rotunda: 3, sanctum: 1, rim: 1.2, frieze: 4, colossus: 1.4, star: 3, dawn: 1.5, moon: 1.5, quarry: 1.5, lotus: 1.5, cells: 2, ante: 1 }

/** What falls loudly enough to stand in a clap's way. */
const FALLING = new Set<Voice['loop']>(['deep', 'body', 'spray', 'plunge', 'thread'])
/** Where the water is heard mostly by its long echo: there the echo itself steps back, for what already rings in the room would outlast the clap's first seconds. */
const RINGING = new Set<RoomId>(['stepwell', 'cells'])

export class Soundscape {
  private ctx: BaseAudioContext | null = null
  private master!: GainNode
  private duckNode!: GainNode
  private dry!: GainNode
  private sendBus!: GainNode
  /** Everything passes this; under water it closes to a murmur. */
  private ears!: BiquadFilterNode
  /** Before the limiter, at the usual volume; the visitor's own volume comes after it. */
  private pre!: GainNode
  /** The thunder's own way out; under water it closes too. */
  private boom!: BiquadFilterNode
  private takes: Promise<Takes> | null = null
  private heard: Takes = {}
  private deepG: GainNode | null = null
  private wind: { src: AudioBufferSourceNode; g: GainNode; f: BiquadFilterNode }[] = []
  private live: Live[] = []
  /** Real rain and thunder, once somebody has chosen them. */
  private weather: Weather | null = null
  private wetted = false
  /** The museum's own rain, here since the doors opened, has been asked to begin. */
  private begun = false
  /** The recordings have had their turn to take its place. */
  private real = false
  private drops: { src: AudioBufferSourceNode; g: GainNode; f: BiquadFilterNode } | null = null
  /** The rain on water, on leaves, and as it is heard from within. */
  private beds: { src: AudioBufferSourceNode; g: GainNode; f: BiquadFilterNode }[] | null = null
  /** How full the gutters are, 0 to 1, and when that was last reckoned. */
  private full = 0
  private fullAt = 0
  /** The claps on their way or rolling. */
  private claps = new Set<{ g: GainNode; f: BiquadFilterNode; e: GainNode; p: PannerNode; loud: number; over: number; yaw: number; wide: number; from: number }>()
  private loops = new Map<LoopId, Promise<AudioBuffer>>()
  private echoes = new Map<RoomId, Promise<AudioBuffer[]>>()
  private want: RoomId | null = null
  private echo: Echo | null = null
  private old: Echo[] = []
  private one: Awaited<ReturnType<typeof singles>> | null = null
  private tools: ReturnType<typeof tools> | null = null
  private specs = Object.fromEntries(rooms().map((r) => [r.id, r])) as Record<RoomId, Room>
  private voices: Voice[]
  private last: Listener | null = null
  private wait = 0
  private lastTake: Record<string, number> = {}
  private nextBird = 0
  private nextChirp = 0
  private chirpAt = 0
  /** Somebody is speaking. */
  private spoken = false
  private chirps: AudioBuffer[] | null = null
  /** Until when each cricket that was walked up to stays silent. */
  private still = new Map<number, number>()
  private gust = 0
  private clock = 0
  private vol = 0.8
  private quiet = false
  private dead = false
  private stopTimer: ReturnType<typeof setTimeout> | 0 = 0
  /** Resolves when the first room's sounds exist. */
  ready: Promise<void> = Promise.resolve()

  constructor(private o: Options = {}) {
    const z = FALL.z, V = (id: string, loop: Voice['loop'], at: Vec3, room: RoomId, level: number, wide: number, reach: number, hours?: Voice['hours']): Voice => ({ id, loop, at, room, level, wide, reach, hours })
    this.voices = [
      V('fall-deep', 'deep', [0, 2, z + 8], 'stepwell', 15, 7, 400),
      V('fall-left', 'body', [-4.5, FALL.ledgeY, z + FALL.ledge], 'stepwell', 9, 5, 400), V('fall-right', 'body', [4.5, 4, z + 6], 'stepwell', 9, 5, 400),
      V('fall-spray', 'spray', [0, 1.5, z + 7], 'stepwell', 4.2, 6, 160), V('fall-pool', 'plunge', [0, FALL.foot, z + 21], 'stepwell', 7, 5, 120),
      ...COURT_FALLS.flatMap(({ x, z: q }, i) => [V(`court-${i}`, 'thread', [x, 0.9, q], 'court', 2.4, 1, 130), V(`court-spray-${i}`, 'spray', [x, 1.4, q], 'court', 0.9, 1.6, 90)]),
      V('pool', 'lap', [0, FALL.foot, WELL.zc + 9], 'stepwell', 0.9, 4, 45), V('moat', 'lap', [0, -0.4, MONO.z + MONO.moatOut + 3], 'court', 0.35, 1.5, 22),
...CRICKETS.map((q, k): Voice => ({ ...V(q.id, q.loop, q.at, q.room, q.level, 2, 90, { day: 0, gold: singing(q, 'gold'), night: 1 }), rate: q.rate, alive: k })),
      ...GUTTERS.map((q): Voice => ({ ...V(q.id, 'eaves', q.at, q.room, q.level, 1.2, 60), rate: q.rate, wet: true })),
      ...WATERS.map((w): Voice => { const p = POOLS.find((q) => q.id === w.id)!, m: Vec3 = w.id === 'dawn' || w.id === 'moon' ? [Math.sign(p.x) * (HALL.r + 14), 0.1, CH[1]] : [p.x, 0.1, p.z]; return V(`lap-${w.id}`, 'lap', m, w.zone, 0.4, 3, 26) }),
      ...LAMPS.filter((l) => !l.ledge).map((l, i) => V(`lamp-${i}`, 'flame', l.p, roomAt(zoneUnder(l.p[0], l.p[2], l.p[1]), l.p[0], l.p[2]), l.hang ? 0.34 : Math.abs(l.p[0]) < 1 ? 0.06 : 0.24, 0.5, 11) /* the sanctum's one flame is small, and the room should be almost silent */),
    ]
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', this.seen)
  }
  get running() { return this.ctx?.state === 'running' }

  /** Call from a click or key press. Safe to call again. */
  async start(): Promise<void> {
    if (this.dead) return
    if (!this.ctx) {
      const AC = typeof AudioContext !== 'undefined' ? AudioContext : (globalThis as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      try { this.ctx = this.o.context ?? (AC ? new AC({ latencyHint: 'playback' }) : null) } catch { this.ctx = null }
      if (!this.ctx) return
      this.build(this.ctx)
      this.ready = this.prepare(this.last ?? { x: ZONES[0].arrive[0], y: 8, z: ZONES[0].arrive[1], yaw: 0, zone: 'cleft', hour: 'day', speed: 0, dt: 0 }).catch(() => {})
    }
    if (!this.o.context && !this.quiet) await (this.ctx as AudioContext).resume().catch(() => {})
  }
  private build(c: BaseAudioContext) {
    this.master = c.createGain(); this.duckNode = c.createGain(); this.dry = c.createGain(); this.sendBus = c.createGain()
    this.master.gain.value = 0; this.master.gain.setTargetAtTime(this.quiet ? 0 : this.loud, c.currentTime, 0.8)
    const lim = c.createDynamicsCompressor(), trim = c.createGain(); lim.threshold.value = -9; lim.knee.value = 8; lim.ratio.value = 12; lim.attack.value = 0.003; lim.release.value = 0.3; trim.gain.value = 0.6 // undo the limiter's own make-up
    this.pre = c.createGain(); this.pre.gain.value = USUAL; this.boom = c.createBiquadFilter(); this.ears = c.createBiquadFilter(); this.ears.type = 'lowpass'; this.ears.frequency.value = 20000; this.ears.Q.value = 0.4; this.takes = recorded(c); this.dry.connect(this.duckNode); this.duckNode.connect(this.ears).connect(this.pre).connect(lim).connect(trim).connect(this.master)
    // thunder goes past the limiter, which would press the rain and the clap down together; behind it all stands one that only keeps the sum from being cut off
    this.boom.type = 'lowpass'; this.boom.frequency.value = 20000; this.boom.Q.value = 0.4; const part = c.createGain(), end = c.createDynamicsCompressor(), back = c.createGain(); part.gain.value = USUAL * 0.6; this.boom.connect(part).connect(this.master)
    end.threshold.value = -1; end.knee.value = 0; end.ratio.value = 20; end.attack.value = 0.002; end.release.value = 0.15; back.gain.value = 10 ** (-0.0285) /* undo its make-up: 0.6 of the 0.95 dB it takes from full scale */; this.master.connect(end).connect(back).connect(c.destination)
    this.nextBird = c.currentTime + 5
  }
  private loop(id: LoopId) { let p = this.loops.get(id); if (!p) this.loops.set(id, (p = (this.takes ?? Promise.resolve({} as Takes)).then((t) => t[id]?.[0] ?? LOOPS[id](this.ctx!.sampleRate)))); return p }
  private impulse(id: RoomId) { let p = this.echoes.get(id); if (!p) this.echoes.set(id, (p = trace(this.specs[id], this.o.quality === 'low' ? 2.5 : 8, this.o.quality === 'low' ? 700 : 1400, rest).then((a) => impulse(a, this.ctx!.sampleRate)).then((b) => slices(b)))); return p }

  /** Nearest things first; the rest arrives while the visitor is already walking. */
  private async prepare(l: Listener) {
    const c = this.ctx!; await this.enter(roomAt(l.zone, l.x, l.z, l.y))
    this.one = await singles(c.sampleRate); this.heard = (await this.takes) ?? {}
    for (const g of ['stone', 'marble', 'grit', 'wet'] as const) { const t = this.heard['step-' + g]; if (t && t.length > 2) this.one.steps[g] = t }
    { const src = c.createBufferSource(), g = (this.deepG = c.createGain()), f = c.createBiquadFilter(); src.buffer = this.heard.under?.[0] ?? (await this.loop('deep')); src.loop = true; src.playbackRate.value = this.heard.under ? 1 : 0.6; f.type = 'lowpass'; f.frequency.value = this.heard.under ? 3000 : 260; g.gain.value = 0; src.connect(f).connect(g).connect(this.pre); src.start() }
    for (let k = 0; k < 2; k++) { const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), p = c.createStereoPanner(); src.buffer = await this.loop('wind'); src.loop = true; src.playbackRate.value = k ? 0.93 : 1; f.type = 'lowpass'; f.frequency.value = 600; f.frequency.automationRate = 'k-rate'; g.gain.value = 0; p.pan.value = k ? 0.75 : -0.75; src.connect(f).connect(g).connect(p).connect(this.dry); src.start(0, k * 5); this.wind.push({ src, g, f }) }
    if (this.dead) return
    for (const v of this.voices.filter((q) => !q.wet).sort((a, b) => this.gap(a, l) - this.gap(b, l))) { const buffer = await this.loop(v.loop as LoopId); if (this.dead) return; this.stand(v, buffer) }
    for (const r of Object.keys(this.specs) as RoomId[]) { await this.impulse(r); if (this.dead) return }
  }
  /** A sound takes its place in the museum and goes round from now on. */
  private stand(v: Voice, buffer: AudioBuffer) {
    const c = this.ctx!
    const src = c.createBufferSource(), dry = c.createGain(), send = c.createGain(), shelf = c.createBiquadFilter(), pan = c.createPanner()
    src.buffer = buffer; src.loop = true; src.playbackRate.value = v.rate ?? 0.96 + 0.08 * Math.random(); shelf.type = 'highshelf'; shelf.frequency.value = 1400; dry.gain.value = 0; send.gain.value = 0
    pan.panningModel = this.o.quality === 'low' || v.wide >= 1.5 ? 'equalpower' : 'HRTF' // a broad source has no single point for the ear to place
    pan.rolloffFactor = 0 // distance is worked out here, along the path the sound really takes
    shelf.connect(dry).connect(pan); shelf.connect(send)
    for (const q of [pan.positionX, pan.positionY, pan.positionZ, shelf.gain]) if (q) q.automationRate = 'k-rate' // a sound a room away needs no per-sample geometry
    this.live.push({ v, src, dry, send, shelf, pan, on: false }); src.start(0, Math.random() * buffer.duration)
    if (this.last) this.mix(this.last, 0.8)
  }
  /** Somebody has chosen rain or a storm: fetch their sounds. Does nothing while the sound is off. */
  gather() {
    if (!this.ctx || this.quiet || this.dead || this.weather) return; const w = (this.weather = new Weather(this.ctx))
    void w.ready.then(() => { if (this.dead) return; this.wetted = true; const b = w.rain['rain-eaves']; if (b) for (const v of this.voices) if (v.wet) this.stand(v, b) })
  }
  /** May the first drop fall? Only a sound that is on and still on its way holds it up. */
  get gathered() { return !this.ctx || this.quiet || this.dead || this.wetted }
  /** A floor between two places counts for as much as a room. */
  private gap(v: Voice, l: Listener) { return Math.hypot(v.at[0] - l.x, v.at[1] - l.y, v.at[2] - l.z) + (parted({ x: v.at[0], y: v.at[1], z: v.at[2] }, l) ? 20 : 0) }

  /** Change the room that answers. The one just left goes on ringing until it has died away. */
  private async enter(room: RoomId) {
    if (this.want === room) return
    this.want = room; const c = this.ctx!, parts = await this.impulse(room), stale = () => this.dead || this.want !== room, nodes: AudioNode[] = [], input = c.createGain(), out = c.createGain()
    const undo = () => { for (const n of [input, ...nodes, out]) n.disconnect() }
    for (let k = 0; k < parts.length; k++) {
      if (stale()) return undo()
      const conv = c.createConvolver(); conv.normalize = false; conv.buffer = parts[k] // already in real units: against the same sound at one metre
      if (k) { const d = c.createDelay(12); d.delayTime.value = (k * parts[0].length) / c.sampleRate; input.connect(d).connect(conv); nodes.push(d) } else input.connect(conv)
      conv.connect(out); nodes.push(conv); await rest()
    }
    if (stale()) return undo()
    const t = c.currentTime; input.gain.value = 0; input.gain.setTargetAtTime(1, t, 0.25); this.sendBus.connect(input); out.connect(this.duckNode)
    if (this.echo) { const e = this.echo; e.input.gain.cancelScheduledValues(t); e.input.gain.setTargetAtTime(0, t, 0.25); e.out.gain.setTargetAtTime(0, t + 0.3, 0.9); e.until = t + 5; this.old.push(e) }
    this.echo = { room, input, nodes, out, until: Infinity }
  }

  /** How loud the curators want a kind of sound, where the visitor is now. */
  private wish: { turn: number; room: string; k: { own: number; water: number; wind: number; birds: number; crickets: number; rain: number; thunder: number; hush: number; echo: number } } | null = null
  private set(l: Listener) {
    const w = this.wish; if (w && w.turn === settingsTurn() && w.room === l.zone + l.hour) return w.k
    const at = { room: l.zone, hour: l.hour }, own = setting('sound', 'quietHours').includes(l.hour) ? 0 : setting('rooms', 'sounds', at)
    const k = { own, water: own * setting('sound', 'water', at), wind: own * setting('sound', 'wind', at), birds: own * setting('sound', 'birds', at), crickets: own * setting('sound', 'crickets', at), rain: setting('sound', 'rain', at), thunder: setting('sound', 'thunder', at), hush: setting('sound', 'hush'), echo: setting('rooms', 'echo', at) }
    this.wish = { turn: settingsTurn(), room: l.zone + l.hour, k }; return k
  }
  /** Lower while a story is read: as made, not at all, or further. */
  private lower(to: number, l: Listener) { return Math.max(0, 1 - (1 - to) * this.set(l).hush) }
  /** Every frame. Costs next to nothing between the twenty times a second it sets levels. */
  update(l: Listener) {
    const fresh = !this.last; this.last = { ...l }; const c = this.ctx; if (!c || this.dead || this.quiet) return
    this.clock += l.dt
    this.wait -= l.dt; if (this.wait > 0 && !fresh) return; this.wait = 0.05
    const room = roomAt(l.zone, l.x, l.z, l.y); if (this.want && this.want !== room) void this.enter(room)
    this.old = this.old.filter((e) => { if (c.currentTime < e.until) return true; this.sendBus.disconnect(e.input); e.input.disconnect(); for (const n of e.nodes) n.disconnect(); e.out.disconnect(); return false })
    this.mix(l, 0.09)
  }
  private mix(l: Listener, tau: number) {
    const c = this.ctx!, t = c.currentTime, room = roomAt(l.zone, l.x, l.z, l.y), me: Vec3 = [l.x, l.y, l.z], back = this.back(t, room), ringing = RINGING.has(room), own = this.set(l); if ((ringing || own.echo !== 1 || this.echo?.set) && this.echo?.room === room) { this.echo.set = own.echo !== 1; this.echo.out.gain.setTargetAtTime((ringing ? back : 1) * own.echo, t, tau) }
    { const s = Math.min(1, Math.max(0, this.clock - this.fullAt)); this.fullAt = this.clock; this.full = filled(this.full, l.rain ?? 0, l.storm ?? 0, s) }
    for (const q of this.live) {
      const { v } = q, h = hear(me, room, v.at, v.room), hr = v.wet ? (this.full < 0.02 ? 0 : this.full * back * (l.told ? this.lower(HUSH, l) : 1) * own.rain) : (v.hours?.[l.hour] ?? 1) * (FALLING.has(v.loop) ? back : 1) * (v.alive !== undefined ? own.crickets : v.loop === 'flame' ? own.own : own.water)
      if (!h || h.dist > v.reach || hr === 0) { if (q.on) { q.dry.gain.setTargetAtTime(0, t, 0.3); q.send.gain.setTargetAtTime(0, t, 0.3); if (q.dry.gain.value < 1e-4) this.wire(q, false) } continue }
      if (!q.on) this.wire(q, true)
      if (v.alive !== undefined) { const amp = v.level * LIFT[v.room] * hr * db(-h.low) * this.alive(v, l, h.dist) * letIn(room), near = Math.hypot(h.dist, v.wide), slow = Math.max(tau, amp ? 0.7 : 0.12); q.dry.gain.setTargetAtTime((amp / near) * Math.min(1, (v.reach - h.dist) / (v.reach * 0.25)), t, slow); q.send.gain.setTargetAtTime(amp * h.send, t, slow); q.shelf.gain.setTargetAtTime(Math.max(-40, h.low - h.high - 4.34 * AIR[5] * h.dist), t, tau); this.place(q.pan, h.at, l, tau); continue }
      const amp = v.level * LIFT[v.room] * hr * db(-h.low), near = Math.hypot(h.dist, v.wide), edge = Math.min(1, (v.reach - h.dist) / (v.reach * 0.25))
      q.dry.gain.setTargetAtTime((amp / near) * edge, t, tau); q.send.gain.setTargetAtTime((amp * h.send * edge) / (ringing && (v.wet || FALLING.has(v.loop)) ? back : 1), t, tau)
      q.shelf.gain.setTargetAtTime(Math.max(-40, h.low - h.high - 4.34 * AIR[5] * h.dist), t, tau)
      this.place(q.pan, h.at, l, tau)
    }
    // wind: wanders by itself, stronger under open sky, high up, and in the narrow of the cleft
    this.gust += (0.5 + 0.5 * Math.sin(this.clock * 0.21 + 1.7 * Math.sin(this.clock * 0.083)) * Math.sin(this.clock * 0.047 + 1) - this.gust) * 0.05
    const high = Math.min(1, Math.max(0, (l.y - 10) / 40)), w = (SKY[room] * (1 - high) + 1.25 * high) * WIND[l.hour] * (0.45 + 0.9 * this.gust)
    this.pour(l, room, t); for (const q of this.claps) this.carry(q, l, room, 0.12)
    const push = blown(l.storm ?? 0, l.gust ?? 0)
    this.wind.forEach((q, k) => { q.g.gain.setTargetAtTime(0.30 * AIR_IN[room] * w * push * own.wind * (k ? 0.92 : 1), t, l.storm ? 0.3 : 0.5); q.f.frequency.setTargetAtTime(260 + 900 * w * Math.min(2, push), t, 0.5) })
    if (this.one && l.hour !== 'night' && t > this.nextBird) { this.nextBird = t + (l.hour === 'day' ? 9 : 16) + Math.random() * 24; if (SKY[room] > 0.03 && !(l.rain && l.rain > 0.2) && this.running !== false) this.bird(l, room) }
    if (this.one && l.hour !== 'day' && t > this.nextChirp) { this.nextChirp = t + (l.hour === 'night' ? 5 : 20) + Math.random() * (l.hour === 'night' ? 11 : 30); if (single(room) && !(l.rain && l.rain > 0.2) && this.running !== false) void this.chirp(l, room) }
  }
  /** How loud a cricket is just now, 0 to 1. */
  private alive(v: Voice, l: Listener, dist: number) {
    const k = v.alive!; if (l.speed > 0.4 && dist < SHY) this.still.set(k, this.clock + STILL + 5 * Math.random())
    return this.clock < (this.still.get(k) ?? 0) ? 0 : swell(k, this.clock) * (l.told || this.spoken ? this.lower(BACK, l) : 1) * (1 - Math.min(1, 1.4 * (l.rain ?? 0)))
  }
  /** A single one, not far, from another side than the last. */
  private async chirp(l: Listener, room: RoomId) {
    if (!this.chirps) { const c = this.ctx!, b = await this.loop('chirps'), r = b.sampleRate, d = b.getChannelData(0), list: AudioBuffer[] = [], one = events(d, r); for (let k = 0; k + 3 < one.length && list.length < 8; k += 3) { const m = 1 + (list.length % 3), from = Math.floor(one[k][0] * r), n = Math.min(d.length, Math.ceil(one[k + m - 1][1] * r)) - from; if (n > r * 2.2) continue; const q = c.createBuffer(1, n, r); q.getChannelData(0).set(d.subarray(from, from + n)); list.push(q); await rest() } this.chirps = list /* one, two or three chirps of the same cricket */ }
    if (this.dead || this.quiet || !this.chirps.length) return
    this.chirpAt += Math.PI * (0.55 + 0.9 * Math.random()); const d = 9 + 10 * Math.random(), at: Vec3 = [l.x + Math.sin(this.chirpAt) * d, l.y - 1 + 3 * Math.random(), l.z - Math.cos(this.chirpAt) * d], a = single(room) * LIFT[room] * (l.told || this.spoken ? this.lower(BACK, l) : 1) * this.set(l).crickets * (0.6 + 0.4 * Math.random())
    this.play(this.chirps[Math.floor(Math.random() * this.chirps.length)], a / d, a * 0.5, 0.96 + 0.09 * Math.random(), at, l)
  }
  /** How far rain and falling water have stepped back for the claps in the air. */
  private back(t: number, room: RoomId) { let k = 1; for (const q of this.claps) k = Math.min(k, aside(t - q.from, q.over * Math.min(1, through(room)[0]))); return k }
  /** Rain on open stone, on water, on leaves, and from within the rock. The first three are one recording, heard brighter over water and duller over leaves. */
  private pour(l: Listener, room: RoomId, t: number) {
    const strength = setting('sky', 'rainStrength'), rain = nearing((l.rain ?? 0) / strength, !!l.chosen) * strength, c = this.ctx!, k = rain * driven(l.storm ?? 0, l.gust ?? 0) * RAIN * (l.told ? this.lower(HUSH, l) : 1) * this.set(l).rain * this.back(t, room), tau = this.claps.size || (l.rain ?? 0) < rain ? 0.15 : 0.6; if (rain > 0) this.gather()
    const round = (b: AudioBuffer, type: BiquadFilterType, hz: number, rate: number) => { const src = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(); g.gain.value = 0; f.type = type; f.frequency.value = hz; f.Q.value = 0.4; src.buffer = b; src.loop = true; src.playbackRate.value = rate; src.connect(f).connect(g).connect(this.dry); src.start(0, Math.random() * b.duration); return { src, g, f } }
    /** All four ways rain is heard, made of these two; what sounded until now fades out. */
    const lay = (open: AudioBuffer, within: AudioBuffer) => {
      const t = c.currentTime; for (const q of [...(this.drops ? [this.drops] : []), ...(this.beds ?? [])]) { q.g.gain.cancelScheduledValues(t); q.g.gain.setTargetAtTime(0, t, 0.8); q.src.onended = () => { for (const n of [q.src, q.f, q.g]) n.disconnect() }; q.src.stop(t + 6) }
      this.drops = round(open, 'lowpass', 400, 1); this.beds = [round(open, 'highpass', 900, 1.17), round(open, 'lowpass', 2600, 0.83), round(within, 'lowpass', 2200, 1)]
    }
    // the museum's own rain answers at once; the recordings take its place when they have come, or it goes on without them
    if (rain > 0 && !this.begun) { this.begun = true; void this.loop('rain').then((b) => { if (!this.dead && !this.drops) lay(b, b) }) }
    if (rain > 0 && this.wetted && !this.real) { this.real = true; const w = this.weather!.rain, open = w['rain-stone']; if (open) lay(open, w['rain-within'] ?? open) }
    if (this.drops) { this.drops.g.gain.setTargetAtTime(k * (0.12 + 1.5 * SKY[room]), t, tau); this.drops.f.frequency.setTargetAtTime(500 + 15000 * SKY[room] ** 2 * (0.4 + 0.6 * rain) /* from afar it is duller */, t, 0.4) }
    if (this.beds) { const on = falls(room); this.beds.forEach((q, i) => q.g.gain.setTargetAtTime(k * on[i], t, tau)) }
  }
  /** Thunder after its flash: a recorded clap, unpacked while the sound is on its way; whoever has gone indoors by then hears it from there. */
  private async thunder(q: Flash) {
    if (!this.set(this.last!).thunder) return // rain and falls would step aside for nothing
    this.gather(); const c = this.ctx!, due = c.currentTime + after(q.away), got = await this.weather?.clap(q.away); if (!got || this.dead || this.quiet || !this.last) return
    const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), e = c.createGain(), p = c.createPanner(), more = over(q.away, q.power), it = { g, f, e, p, loud: db(STORM + more - got.loud) / (USUAL * 0.6), over: more, yaw: q.yaw, wide: Math.min(1, q.away / 1500), from: Math.max(due, c.currentTime) }
    src.buffer = got.sound; f.type = 'lowpass'; f.Q.value = 0.4; p.panningModel = 'equalpower'; p.rolloffFactor = 0; src.connect(f).connect(g).connect(p).connect(this.boom); f.connect(e).connect(this.sendBus)
    this.claps.add(it); this.carry(it, this.last, roomAt(this.last.zone, this.last.x, this.last.z, this.last.y), 0.001)
    src.onended = () => { this.claps.delete(it); for (const n of [src, f, g, e, p]) n.disconnect() }; src.start(it.from)
  }
  private carry(q: { g: GainNode; f: BiquadFilterNode; e: GainNode; p: PannerNode; loud: number; yaw: number; wide: number }, l: Listener, room: RoomId, tau: number) {
    const [part, hertz] = through(room), t = this.ctx!.currentTime, a = q.loud * part * (l.told || this.spoken ? this.lower(HUSH, l) : 1) * this.set(l).thunder, d = 1.4 - 0.7 * q.wide // the farther, the wider it lies along the sky
    q.g.gain.setTargetAtTime(a, t, tau); q.e.gain.setTargetAtTime(a * (hertz >= 16000 ? 0.35 : 0.2) * (RINGING.has(room) ? 1.6 : 1), t, tau); q.f.frequency.setTargetAtTime(hertz, t, tau); this.place(q.p, [l.x + Math.sin(q.yaw) * d, l.y + 0.4 * d, l.z - Math.cos(q.yaw) * d], l, tau)
  }
  /** Silent voices are unplugged, so they cost nothing. */
  private wire(q: Live, on: boolean) { q.on = on; if (on) { q.src.connect(q.shelf); q.pan.connect(this.dry); q.send.connect(this.sendBus) } else { q.src.disconnect(); q.pan.disconnect(); q.send.disconnect() } }
  private place(p: PannerNode, at: Vec3, l: Listener, tau: number) {
    const dx = at[0] - l.x, dy = at[1] - l.y, dz = at[2] - l.z, s = Math.sin(l.yaw), k = Math.cos(l.yaw), r = dx * k + dz * s, f = dx * s - dz * k, d = Math.hypot(r, f, dy) || 1, c = Math.min(1, d / 1.5), t = this.ctx!.currentTime
    const x = (r / d) * c, y = (dy / d) * c, z = -(f / d) * c - (1 - c)
    if (p.positionX) { p.positionX.setTargetAtTime(x, t, tau * 0.5); p.positionY.setTargetAtTime(y, t, tau * 0.5); p.positionZ.setTargetAtTime(z, t, tau * 0.5) } else (p as unknown as { setPosition(x: number, y: number, z: number): void }).setPosition(x, y, z)
  }
  private play(b: AudioBuffer, gain: number, send: number, rate = 1, at?: Vec3, l?: Listener, cut = 0) {
    const c = this.ctx!, s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = gain
    let from: AudioNode = s, f: BiquadFilterNode | null = null; if (cut) { f = c.createBiquadFilter(); f.type = 'highshelf'; f.frequency.value = 1400; f.gain.value = -cut; s.connect(f); from = f }
    const e = c.createGain(); e.gain.value = send; from.connect(g); from.connect(e).connect(this.sendBus)
    let p: PannerNode | null = null; if (at && l) { p = c.createPanner(); p.panningModel = this.o.quality === 'low' ? 'equalpower' : 'HRTF'; p.rolloffFactor = 0; this.place(p, at, l, 0.001); g.connect(p).connect(this.dry) } else g.connect(this.dry)
    s.onended = () => { for (const n of [s, f, g, e, p]) n?.disconnect() }; s.start()
  }
  private bird(l: Listener, room: RoomId) {
    const spots: [Vec3, RoomId][] = [[[-30, 30, -20], 'court'], [[26, 33, 30], 'court'], [[5, 15, 88], 'cleft'], [[-4, 13, 116], 'cleft'], [[-30, 19, WELL.zc + 14], 'stepwell'], [[31, 19, WELL.zc - 8], 'stepwell']], [p, home] = spots[Math.floor(Math.random() * spots.length)], h = hear([l.x, l.y, l.z], room, p, home); if (!h) return
    const a = 1.5 * db(-h.low) * (0.5 + 0.5 * Math.random()) * this.set(l).birds; if (!a) return; const song = this.heard.birds; this.play(song ? song[Math.floor(Math.random() * song.length)] : this.one!.birds[Math.floor(Math.random() * 6)], a / Math.hypot(h.dist, 2), a * h.send, 0.9 + 0.2 * Math.random(), h.at, l, Math.min(40, h.high - h.low))
  }
  /** What the visitor's body does, as it happens: a step falls when the foot does. */
  moment(m: Moment) {
    const flash = flashOf(m); if (flash) { if (this.ctx && this.last && !this.quiet && !this.dead) void this.thunder(flash); return }
    const l = this.last, one = this.one; if (!l || !one || !this.ctx || this.quiet || this.dead) return
    /** Never the same take twice running. */
    const pick = (name: string, set: AudioBuffer[]) => { let n = Math.floor(Math.random() * Math.max(1, set.length - 1)); if (n >= (this.lastTake[name] ?? -1)) n++; this.lastTake[name] = n % set.length; return set[n % set.length] }
    const steps = setting('sound', 'steps', { room: l.zone }), foot = (g: Surface, loud: number, side: number, rate = 1) => { const a = loud * steps; if (!a) return; const set = (g === 'earth' && this.heard['step-earth']) || one.steps[g === 'earth' ? 'grit' : g]; this.play(pick('step-' + g, set), a, a * 1.4, rate * (0.94 + 0.12 * Math.random()), [l.x + Math.cos(l.yaw) * side, l.y - 1.6, l.z + Math.sin(l.yaw) * side], l) }
    const say = (name: string, a: number) => { const t = this.heard[name]; if (t) this.play(pick(name, t), a, a, 0.94 + 0.12 * Math.random()); return !!t }
    const water = (size: number, a: number) => { if (!say(size < 0.34 ? 'splash-small' : size < 0.67 ? 'splash-mid' : 'splash-big', a * 1.3)) this.play(one.splash[Math.min(5, Math.floor(size * 3) * 2 + (Math.random() < 0.5 ? 0 : 1))], a, a, 0.92 + 0.16 * Math.random()) }
    if (m.k === 'under') { const t = this.ctx.currentTime; this.ears.frequency.cancelScheduledValues(t); this.ears.frequency.setTargetAtTime(m.on ? 420 : 20000, t, m.on ? 0.05 : 0.12); this.boom.frequency.cancelScheduledValues(t); this.boom.frequency.setTargetAtTime(m.on ? 220 : 20000, t, m.on ? 0.05 : 0.12); this.deepG?.gain.setTargetAtTime(m.on ? (this.heard.under ? 0.8 : 1.6) : 0, t, m.on ? 0.25 : 0.1); return }
    if (m.k === 'step') { if (m.depth > 0.12) { if (!say('wade', 0.3)) water(0.1, 0.10 + 0.05 * Math.min(2, m.speed / 3)) } else foot(m.surface, 0.22 * Math.min(1.5, 0.65 + m.speed * 0.13) * (0.85 + 0.3 * Math.random()), m.foot ? 0.16 : -0.16) }
    else if (m.k === 'jump') foot(m.surface, 0.13, 0, 1.12)
    else if (m.k === 'land') { const a = Math.min(0.75, 0.12 + m.speed * 0.035); if (m.depth > 0.12) water(0.4, a); else if (m.speed > 5 && say('land', a * 1.4)) { /* one heavy landing */ } else { foot(m.surface, a, -0.14, 0.84); foot(m.surface, a * 0.8, 0.14, 0.8) } }
    else if (m.k === 'splash') water(m.out ? 0.3 : Math.min(0.99, 0.15 + m.speed / 14), m.out ? 0.16 : Math.min(0.8, 0.2 + m.speed * 0.05))
    else if (m.k === 'stroke') { if (m.under || !say('stroke', 0.3)) water(0.05, m.under ? 0.05 : 0.13) }
    else if (m.k === 'flock') { const t = this.heard.wings, d = Math.hypot(m.x - l.x, m.z - l.z); if (t) for (let i = 0; i < 3; i++) setTimeout(() => { if (!this.dead && !this.quiet) this.play(pick('wings', t), 0.9 / Math.max(2, d), 0.25 / Math.max(2, d) + 0.05, 0.92 + 0.16 * Math.random(), [m.x, m.y + i * 2, m.z], this.last ?? l) }, i * 260) }
    else if (m.k === 'climb') { if (!say('climb', 0.35)) foot('grit', 0.16, 0.1, 0.8) }
  }

  /** A sound for something the visitor did. */
  cue(name: Cue) { const l = this.last; if (!this.ctx || !this.one || this.quiet || this.dead) return; const real = name === 'hour' ? this.heard.bell?.[0] : name === 'seal' ? this.heard.find?.[0] : undefined; if (real) { this.play(real, 0.35, 0.5); if (name === 'hour') this.nextBird = Math.max(this.nextBird, this.ctx.currentTime + 6); return } if (name === 'seal') name = 'select'; this.play(this.one.cues[name], name === 'hour' ? 0.3 : name === 'select' ? 0.1 : 0.2, name.startsWith('lamp') ? 0.2 : 0.45); if (name === 'hour' && l) this.nextBird = Math.max(this.nextBird, this.ctx.currentTime + 6) }
  /** A tool at work at `at`. Made when the first demonstration needs them. */
  work(name: Work, at: Vec3) {
    const l = this.last, c = this.ctx; if (!l || !c || this.quiet || this.dead) return
    const h = hear([l.x, l.y, l.z], roomAt(l.zone, l.x, l.z, l.y), at, roomAt(zoneUnder(at[0], at[2], at[1]), at[0], at[2])); if (!h || h.dist > 45) return
    void (this.tools ??= tools(c.sampleRate)).then((t) => {
      const set = t[name]; if (!set || this.dead || this.quiet) return
      const a = (name === 'split' ? 1.6 : name === 'chisel' ? 0.75 : 0.55) * setting('sound', 'work', { hour: l.hour }) * db(-h.low) * (0.8 + 0.4 * Math.random()); this.play(set[Math.floor(Math.random() * set.length)], a / Math.hypot(h.dist, 1.5), a * h.send, 0.93 + 0.14 * Math.random(), h.at, l, Math.min(40, Math.max(0, h.high - h.low)))
    })
  }
  private get loud() { return (this.vol * setting('sound', 'all')) / USUAL }
  /** 0 to 1. */
  setVolume(v: number) { this.vol = Math.min(1, Math.max(0, Number.isFinite(v) ? v : 0)); if (this.ctx && !this.quiet) this.master.gain.setTargetAtTime(this.loud, this.ctx.currentTime, 0.08) }
  /** Lower everything under a speaking voice. */
  duck(on: boolean) { this.spoken = on; if (this.ctx) this.duckNode.gain.setTargetAtTime(on ? 0.42 : 1, this.ctx.currentTime, on ? 0.15 : 0.6) }
  mute(on = true) {
    this.quiet = on; const c = this.ctx; if (!c) return; if (this.stopTimer) clearTimeout(this.stopTimer); this.stopTimer = 0
    if (on) { this.master.gain.setTargetAtTime(0, c.currentTime, 0.12); this.stopTimer = setTimeout(() => this.sleep(), 900) } else { this.wake(); this.master.gain.setTargetAtTime(this.loud, c.currentTime, 0.25) }
  }
  private sleep() { const c = this.ctx as AudioContext | null; if (c && !this.o.context && c.state === 'running') void c.suspend().catch(() => {}) }
  private wake() { const c = this.ctx as AudioContext | null; if (c && !this.o.context && !this.quiet && !this.dead && c.state !== 'closed' && !document.hidden) void c.resume().catch(() => {}) }
  private seen = () => { if (document.hidden) this.sleep(); else this.wake() }
  dispose() {
    this.dead = true; if (this.stopTimer) clearTimeout(this.stopTimer); if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', this.seen)
    for (const q of [...this.live, ...this.wind, ...(this.drops ? [this.drops] : []), ...(this.beds ?? [])]) { try { q.src.stop() } catch { /* never started */ } q.src.disconnect() }
    const c = this.ctx as AudioContext | null; if (c && !this.o.context && c.state !== 'closed') void c.close().catch(() => {}); this.ctx = null; this.live = []; this.wind = []; this.drops = null; this.beds = null; this.claps.clear(); this.loops.clear(); this.echoes.clear(); this.one = null
  }
}
