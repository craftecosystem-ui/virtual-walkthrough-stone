/** What the games share: one small renderer that draws only when something changed, a few sounds, best results, and a way to save a picture. */
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { get } from '../engine/state'
import { SITE } from '../../site'
import { getPrefs } from '../ui/prefs'
import { parsed } from '../engine/again'
import { texture } from '../engine/texture'

/** With motion reduced nothing flies, drifts or swings: things arrive. */
export const still = () => get().still || getPrefs().still
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v)
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const ease = (t: number) => { const k = clamp(t); return k * k * (3 - 2 * k) }

let latest: Stage | null = null
const setLatest = (s: Stage) => { latest = s }
/** The running stage, for the test tools. */
export const last = () => latest
export class Stage {
  readonly renderer: THREE.WebGLRenderer
  readonly canvas = document.createElement('canvas')
  readonly scene = new THREE.Scene()
  readonly camera = new THREE.PerspectiveCamera(32, 1, 0.05, 60)
  w = 1; h = 1
  /** Pixels covered by the tools at the right or the foot: the picture is centred in what is left. */
  inset = { x: 0, y: 0 }
  paused = false
  /** Called before each drawing; true asks for another. */
  tick: (dt: number) => boolean | void = () => false
  resized: () => void = () => {}
  lost: () => void = () => {}
  /** Frames handed to the graphics card and not finished: never more than two, or a slow card falls seconds behind the hand. */
  private flying: WebGLSync[] = []; private slow = 0; private seen = 0; private scale = 1; private top = 1
  private raf = 0; private want = true; private last = 0; private dead = false; private ro: ResizeObserver
  constructor(private host: HTMLElement, o: { shadows?: boolean; dpr?: number; label: string }) {
    const c = this.canvas; c.tabIndex = 0; c.className = 'gm-canvas'; c.setAttribute('role', 'application'); c.setAttribute('aria-label', o.label); host.append(c)
    const low = get().tier === 'low', r = (this.renderer = new THREE.WebGLRenderer({ canvas: c, antialias: !low, powerPreference: 'high-performance' }))
    this.top = Math.min(devicePixelRatio || 1, low ? 1.25 : (o.dpr ?? 1.75)); r.setPixelRatio(this.top); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1
    if (o.shadows) { r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap }
    c.addEventListener('webglcontextlost', this.gone); c.addEventListener('contextmenu', this.menu); document.addEventListener('visibilitychange', this.invalidate)
    this.ro = new ResizeObserver(() => this.fit()); this.ro.observe(host); this.fit(); setLatest(this)
  }
  private gone = (e: Event) => { e.preventDefault(); if (!this.dead) this.lost() }
  private menu = (e: Event) => e.preventDefault()
  fit() {
    this.w = Math.max(1, this.host.clientWidth); this.h = Math.max(1, this.host.clientHeight); this.renderer.setSize(this.w, this.h, false); this.camera.aspect = this.w / this.h
    if (this.inset.x || this.inset.y) this.camera.setViewOffset(this.w, this.h, this.inset.x / 2, this.inset.y / 2, this.w, this.h); else this.camera.clearViewOffset()
    this.camera.updateProjectionMatrix(); this.resized(); this.invalidate()
  }
  /** Free width and height, for framing. */
  get open() { return { w: Math.max(80, this.w - this.inset.x), h: Math.max(80, this.h - this.inset.y) } }
  invalidate = () => { this.want = true; if (!this.raf && !this.dead && !document.hidden) this.raf = requestAnimationFrame(this.run) }
  private run = (t: number) => {
    this.raf = 0; if (this.dead || document.hidden || this.paused) { this.last = 0; return }
    const gl = this.renderer.getContext() as WebGL2RenderingContext
    while (this.flying.length && gl.getSyncParameter(this.flying[0], gl.SYNC_STATUS) === gl.SIGNALED) gl.deleteSync(this.flying.shift()!)
    if (this.flying.length > 1) { this.slow += 1; this.raf = requestAnimationFrame(this.run); return }
    const dt = this.last ? Math.min(0.05, (t - this.last) / 1000) : 1 / 60; this.last = t; this.want = false
    if (this.tick(dt) || this.want) this.want = true
    this.draw(); const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); if (f) this.flying.push(f); gl.flush()
    // a card that cannot keep up gets fewer pixels, in small steps
    if (++this.seen >= 40) { if (this.slow > 30 && this.scale > 0.7) { this.scale *= 0.86; this.sharp(false); this.want = true } this.seen = this.slow = 0 }
    if (this.want) { clearTimeout(this.calm); if (this.full && this.scale < 1) { this.sharp(false); } this.raf = requestAnimationFrame(this.run) } else { this.last = 0; if (this.scale < 1 && !this.full) { clearTimeout(this.calm); this.calm = window.setTimeout(() => { if (!this.dead && !this.raf) { this.sharp(true); this.draw() } }, 260) } }
  }
  private calm = 0; private full = true
  /** Every pixel while the picture is at rest, fewer while it moves on a slow card. */
  private sharp(on: boolean) { this.full = on; this.renderer.setPixelRatio(this.top * (on ? 1 : this.scale)); this.renderer.setSize(this.w, this.h, false); this.resized() }
  draw() { this.renderer.render(this.scene, this.camera) }
  pause(on: boolean) { this.paused = on; if (!on) this.invalidate() }
  /** Where a pointer is, -1 to 1, y up. */
  ndc(e: { clientX: number; clientY: number }) { const r = this.canvas.getBoundingClientRect(); return new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2) }
  save(name: string): Promise<boolean> { if (!this.full) this.sharp(true); this.draw(); return new Promise((ok) => this.canvas.toBlob((b) => { if (b) keepFile(b, `${SITE.fileStem}-${name}.jpg`); ok(!!b) }, 'image/jpeg', 0.94)) }
  dispose() {
    if (this.dead) return; this.dead = true; if (latest === this) latest = null; cancelAnimationFrame(this.raf); clearTimeout(this.calm); this.ro.disconnect(); document.removeEventListener('visibilitychange', this.invalidate); this.canvas.removeEventListener('webglcontextlost', this.gone); this.canvas.removeEventListener('contextmenu', this.menu)
    drop(this.scene); this.scene.environment?.dispose(); if (this.scene.background instanceof THREE.Texture) this.scene.background.dispose(); this.renderer.dispose(); this.renderer.forceContextLoss(); this.canvas.remove()
  }
}
/** Frees everything under an object. */
export function drop(o: THREE.Object3D) {
  o.traverse((m) => { const x = m as THREE.Mesh; if (!x.geometry) return; x.geometry.dispose(); for (const k of [x.material].flat()) { for (const v of Object.values(k as unknown as Record<string, unknown>)) if (v instanceof THREE.Texture) v.dispose(); if (k instanceof THREE.ShaderMaterial) for (const u of Object.values(k.uniforms)) if (u.value instanceof THREE.Texture) u.value.dispose(); k.dispose() } })
}
export const keepFile = (b: Blob, name: string) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000) }

let loader: GLTFLoader | null = null
export async function model(url: string) { await MeshoptDecoder.ready; loader ??= new GLTFLoader().setMeshoptDecoder(MeshoptDecoder); const s = (await parsed(loader, url)).scene; if (url.includes('/pieces/')) { const seen = new Set<THREE.MeshStandardMaterial>(); s.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (m?.normalMap && !seen.has(m)) { seen.add(m); m.normalScale.y *= -1 } }) } /* the sculptures' files read green as down (scripts/pieces) */; return s }
/** One of the museum's scanned stones (public/world/s<k>c|n|h), tiling. */
export async function stone(k: number, map: 'c' | 'n' | 'h') { const t = await texture(`/world/s${k}${map}.1k.webp`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (map === 'c') t.colorSpace = THREE.SRGBColorSpace; return t }

/** A dark wall with a pool of warm light on it, for behind things. x, y: where the light falls, 0 to 1. */
export function wall(x = 0.36, y = 0.4, warm: [number, number, number] = [96, 70, 48]): THREE.Texture {
  const W = 512, c = document.createElement('canvas'), g = c.getContext('2d')!; c.width = c.height = W; const d = g.createImageData(W, W)
  for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) { const u = i / W - x, v = j / W - y, k = Math.exp(-(u * u * 5 + v * v * 7)), n = (Math.random() - 0.5) * 3, o = (j * W + i) * 4; d.data[o] = 16 + warm[0] * k + n; d.data[o + 1] = 13 + warm[1] * k + n; d.data[o + 2] = 11 + warm[2] * k + n; d.data[o + 3] = 255 }
  g.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t
}
/** A quiet studio for reflections: a warm window to the left, a cool one behind, a low glow, the rest dark. */
export function studio(r: THREE.WebGLRenderer, warm = '#ffd9a8'): THREE.Texture {
  const s = new THREE.Scene(), g = new THREE.BoxGeometry(), box = (c: string, k: number, p: [number, number, number], z: [number, number, number]) => { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(...p); m.scale.set(...z); s.add(m) }
  box('#3a322a', 0.5, [0, 0, 0], [20, 12, 20]); box(warm, 14, [-9, 3.5, 3], [0.2, 5, 5]); box('#ffe9cc', 7, [0, 5.8, 2], [5, 0.1, 3]); box('#a9c2ff', 4, [8.5, 2.5, -5], [0.2, 4, 3]); box('#6b4c30', 1.4, [0, -5.9, 0], [18, 0.1, 18])
  const p = new THREE.PMREMGenerator(r), t = p.fromScene(s, 0.03).texture; p.dispose(); g.dispose(); return t
}

/* ---- sound: a few struck and rubbed stones, made on the spot. Silent unless the visitor has sound on. */
let ctx: AudioContext | null = null, hiss: AudioBuffer | null = null
const live = () => { const p = getPrefs(); if (!p.sound || p.volume <= 0) return null; try { ctx ??= new AudioContext(); if (ctx.state === 'suspended') void ctx.resume(); if (!hiss) { hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1 } return ctx } catch { return null } }
function burst(freq: number, q: number, len: number, level: number, ring = 0) {
  const c = live(); if (!c) return
  const t = c.currentTime, out = c.createGain(), v = level * getPrefs().volume, n = c.createBufferSource(), f = c.createBiquadFilter(); out.connect(c.destination); n.buffer = hiss; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; n.connect(f).connect(out)
  out.gain.setValueAtTime(0.0001, t); out.gain.exponentialRampToValueAtTime(v, t + 0.004); out.gain.exponentialRampToValueAtTime(0.0001, t + len); n.start(t, Math.random() * 0.5, len + 0.05)
  if (ring) for (const [m, a] of [[1, 1], [2.76, 0.4], [5.4, 0.18]]) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = ring * m; g.gain.setValueAtTime(v * 0.35 * a, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len * (2.4 / m + 0.6)); o.connect(g).connect(c.destination); o.start(t); o.stop(t + len * 3 + 0.1) }
}
export const noise = {
  point: () => burst(2300 + Math.random() * 900, 1.2, 0.07, 0.5, 1350 + Math.random() * 120), claw: () => burst(1900 + Math.random() * 700, 1.1, 0.06, 0.36, 1050 + Math.random() * 90), flat: () => burst(3300 + Math.random() * 900, 1.4, 0.05, 0.26, 1700 + Math.random() * 150),
  rub: () => burst(4200 + Math.random() * 1200, 0.6, 0.16, 0.07), set: () => burst(900, 1.5, 0.09, 0.5, 620), join: () => { burst(700, 1.2, 0.12, 0.6, 392); setTimeout(() => burst(1200, 1, 0.1, 0.14, 588), 90) }, done: () => [392, 494, 588].forEach((f, i) => setTimeout(() => burst(1500, 1, 0.2, 0.2, f), i * 150)),
}

/* ---- best results, on this device only */
const KEY = 'stone.games.v1'
type Best = Record<string, number>
export function best(): Best { try { const v = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, unknown>; return Object.fromEntries(Object.entries(v ?? {}).filter((e): e is [string, number] => typeof e[1] === 'number' && Number.isFinite(e[1]))) } catch { return {} } }
/** Keeps the higher one; true when this is it. */
export function score(id: string, v: number): boolean { const b = best(); if (b[id] !== undefined && b[id] >= v) return false; try { localStorage.setItem(KEY, JSON.stringify({ ...b, [id]: v })) } catch { /* storage blocked */ } return true }
