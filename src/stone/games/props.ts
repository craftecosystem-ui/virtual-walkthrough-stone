/**
 * What lies on the games' tables and the Bazaar's counter, so that one sees from across the room what is done there.
 * Lit and drawn like everything else that moves in the museum (engine/live.ts); quiet, and still when stillness is asked for.
 */
import * as THREE from 'three'
import type { Live, LiveKit, LiveMaker } from '../engine/live'
import { get } from '../engine/state'
import { PIECES as FLOWER, SECTORS } from '../making/design'
import { Bag, box, chisel, hammer, Rig, rigid, turned, type Look } from '../making/kitbag'
import { seedListings } from '../market/seed'
import { PIECE_BY_ID } from '../world/collection'

const BRASS: Look = { color: '#b08a45', kind: 2, polish: 0.75 }, TEAK: Look = { color: '#7a4c2b', kind: 1, polish: 0.3 }
/** `move` gets seconds since the thing was first seen; with reduced motion it is called once, with `rest`. */
function prop(root: THREE.Object3D, move?: (s: number) => void, rest = 0): Live {
  let s = rest, posed = false
  return { root, t: 0, playing: true, seconds: 1, steps: [], update: (dt) => { if (get().still && posed) return; posed = true; if (!get().still) s += Math.min(dt, 0.1); move?.(s) },
    dispose: () => { root.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; m.geometry.dispose(); for (const x of ([] as THREE.Material[]).concat(m.material)) { const u = (x as THREE.RawShaderMaterial).uniforms; (u?.uMap?.value as THREE.Texture | null)?.dispose(); (u?.uNrm?.value as THREE.Texture | null)?.dispose(); x.dispose() } }); root.removeFromParent() } }
}
/** Tools that lie still: every part stays where the bag put it. */
const lying = (kit: LiveKit, fill: (b: Bag) => void) => { const b = new Bag(); fill(b); const m = rigid(kit, b, new Rig(1)); return m }
/** A tool built standing on its edge, laid on the table at x, z and turned. */
const laid = (x: number, z: number, turn: number, r: number) => new THREE.Matrix4().makeTranslation(x, r, z).multiply(new THREE.Matrix4().makeRotationY(turn)).multiply(new THREE.Matrix4().makeRotationZ(-Math.PI / 2))
const put = (b: Bag, build: (t: Bag) => void, at: THREE.Matrix4) => { const t = new Bag(); build(t); b.join(t, at) }
const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!] as const }
const texture = (c: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t }
/** Scans come with an ordinary material; here they get the museum's. */
function dress(kit: LiveKit, o: THREE.Object3D, polish: number, color?: (m: THREE.MeshStandardMaterial) => string | undefined) {
  o.traverse((n) => { const m = n as THREE.Mesh; if (!m.isMesh) return; const s = m.material as THREE.MeshStandardMaterial, uv = !!m.geometry.getAttribute('uv'), c = color?.(s); if (!m.geometry.getAttribute('normal')) m.geometry.computeVertexNormals(); m.material = kit.surface({ map: uv && !c ? s.map : null, normalMap: uv && !c ? s.normalMap : null, color: c, polish }); s.dispose() })
  o.updateMatrixWorld(true); return new THREE.Box3().setFromObject(o)
}

/** Carve: a slab with a head coming out of it, and the tools just put down. */
const carve: LiveMaker = async (_, kit) => {
  const root = new THREE.Group(), img = new Image(); img.src = '/games/relief/buddha-meditation.webp'; await img.decode()
  const N = 150, [, g] = canvas(N, N); g.drawImage(img, 0, 0, N, N); const px = g.getImageData(0, 0, N, N).data, W = 0.5, D = 0.055, geo = new THREE.PlaneGeometry(W, W, N - 1, N - 1), P = geo.getAttribute('position') as THREE.BufferAttribute
  for (let i = 0; i < P.count; i++) { const x = i % N, y = Math.floor(i / N), edge = Math.min(x, y, N - 1 - x, N - 1 - y) / 9; P.setZ(i, edge < 1 ? 0 : (px[i * 4] / 255 - 1) * D * Math.min(1, edge - 1)) } // a frame of the old face is left standing
  geo.computeVertexNormals(); geo.deleteAttribute('uv')
  const slab = new THREE.Group(), face = new THREE.Mesh(geo, kit.surface({ color: '#d8cbb8', polish: 0.12 })); face.position.z = 0.055; slab.add(face)
  slab.add(lying(kit, (b) => { const s: Look = { color: '#d8cbb8' }; for (const x of [-1, 1]) { b.add(box(0.02, W + 0.04, 0.11, 0.004), s, 0, [x * (W / 2 + 0.01), 0, 0]); b.add(box(W + 0.04, 0.02, 0.11, 0.004), s, 0, [0, x * (W / 2 + 0.01), 0]) } b.add(box(W + 0.03, W + 0.03, 0.04, 0.004), s, 0, [0, 0, -0.034]) }))
  slab.rotation.x = -0.3; slab.position.set(0, 0.285, -0.12); root.add(slab)
  root.add(lying(kit, (b) => { b.add(box(0.4, 0.05, 0.05), TEAK, 0, [0, 0.025, -0.33]); put(b, (t) => chisel(t, 'claw', 0), laid(0.18, 0.34, 0.5, 0.013)); put(b, (t) => chisel(t, 'flat', 0), laid(0.04, 0.42, 0.25, 0.013)); put(b, (t) => hammer(t, 'mallet', 0), new THREE.Matrix4().makeTranslation(-0.36, 0.045, 0.3).multiply(new THREE.Matrix4().makeRotationY(0.5)).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2))) }))
  const c = kit.contact(0.36, 0.2); c.position.z = -0.12; root.add(c); return prop(root)
}

/** The Mason's Eye: a carved ball under a glass. */
const hunt: LiveMaker = async (_, kit) => {
  const root = new THREE.Group(), ball = await kit.load('/pieces/carved-ball.far.glb'), b0 = dress(kit, ball, 0.15), k = 0.24 / (b0.max.y - b0.min.y), hold = new THREE.Group(); ball.scale.multiplyScalar(k); ball.position.y = -((b0.min.y + b0.max.y) / 2) * k; hold.add(ball); hold.position.y = 0.17; root.add(hold)
  root.add(lying(kit, (b) => {
    b.add(turned([[0, 0], [0.12, 0], [0.125, 0.008], [0.1, 0.018], [0.05, 0.026], [0.045, 0.045], [0.075, 0.062]], 40), BRASS, 0)
    const at = new THREE.Matrix4().makeTranslation(0.3, 0.016, 0.16).multiply(new THREE.Matrix4().makeRotationY(-0.7)).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)); put(b, (t) => { t.add(new THREE.TorusGeometry(0.1, 0.01, 12, 48), BRASS, 0); t.add(turned([[0, -0.3], [0.014, -0.295], [0.016, -0.2], [0.011, -0.14], [0.012, -0.108]], 16), TEAK, 0) }, at)
  }))
  root.add(kit.contact(0.19, 0.19)); return prop(root, (s) => { hold.rotation.y = s * 0.25 }, 1)
}

/** Mend: a figure in pieces that drift apart and find each other again. */
const mend: LiveMaker = async (_, kit) => {
  const root = new THREE.Group(), g = await kit.load('/games/mend/octavia.glb'), box0 = dress(kit, g, 0.2, (m) => (m.name === 'break' ? '#efe9df' : undefined)), h = box0.max.y - box0.min.y, k = 0.62 / h, mid = box0.getCenter(new THREE.Vector3())
  const bits = [...g.children].map((o, i) => { const home = o.position.clone(), up = (home.y - box0.min.y) / h, out = new THREE.Vector3(home.x - mid.x, 0, home.z - mid.z); if (out.lengthSq() < 1e-6) out.set(Math.sin(i * 2.4), 0, Math.cos(i * 2.4)); out.normalize().multiplyScalar(0.2 * up * h); out.y = up * 0.34 * h; return { o, home, out, spin: (i % 2 ? 1 : -1) * 0.5 * up } })
  g.scale.setScalar(k); g.position.set(-mid.x * k, -box0.min.y * k + 0.002, -mid.z * k); root.add(g); root.add(kit.contact(0.24, 0.2))
  return prop(root, (s) => { const c = 0.5 - 0.5 * Math.cos(s * 0.42), a = c * c * (3 - 2 * c); for (const b of bits) { b.o.position.copy(b.home).addScaledVector(b.out, a); b.o.rotation.y = b.spin * a } }, 4.2)
}

/** The Inlay Table: a finished roundel, and stones waiting beside it. */
const inlay: LiveMaker = async (_, kit) => {
  const root = new THREE.Group(), S = 1024, [c, g] = canvas(S, S), COLOR = ['#a63a1c', '#1f3f8f', '#4c7a4e', '#8c2a1d', '#3a9a94', '#1b1a1c']
  g.fillStyle = '#ece6da'; g.fillRect(0, 0, S, S); g.lineWidth = 1.5; g.strokeStyle = '#6d6254'
  for (let s = 0; s < SECTORS; s++) { g.setTransform(1, 0, 0, 1, S / 2, S / 2); g.rotate((s / SECTORS) * Math.PI * 2); g.scale(S / 1.31, -S / 1.31); g.lineWidth = 0.0016; for (const p of FLOWER) { if (p.once && s) continue; g.beginPath(); p.p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fillStyle = COLOR[p.other !== undefined && s % 2 ? p.other : p.stone]; g.fill(); g.stroke() } }
  const top = new THREE.Mesh(new THREE.CircleGeometry(0.52, 96).rotateX(-Math.PI / 2), kit.surface({ map: texture(c), polish: 0.85 })); top.position.y = 0.034; root.add(top)
  root.add(lying(kit, (b) => { b.add(turned([[0.5, 0], [0.545, 0], [0.55, 0.012], [0.545, 0.034], [0.52, 0.036], [0.519, 0.03]], 96), { color: '#ddd6c8', polish: 0.7 }, 0); COLOR.forEach((color, i) => { const a = 0.35 + i * 0.16; b.add(new THREE.IcosahedronGeometry(0.028 + (i % 3) * 0.006, 0).scale(1.2, 0.7, 1), { color, polish: 0.8 }, 0, [Math.sin(a) * 0.67, 0.02, Math.cos(a) * 0.67], [0, i * 1.3, 0]) }) }))
  root.add(kit.contact(0.64, 0.64)); root.scale.setScalar(0.76); const all = new THREE.Group(); all.add(root); return prop(all) // the table's top is 58 cm to the edge
}

/** Where in the World: a globe of dark stone, the land in sandstone. */
const atlas: LiveMaker = async (_, kit) => {
  const root = new THREE.Group(), w = (await (await fetch('/games/world.json')).json()) as { q: number; land: number[][]; lakes: number[][] }, W = 2048, H = 1024, [c, g] = canvas(W, H)
  const path = (l: number[][]) => { g.beginPath(); for (const p of l) { let x = 0, y = 0; for (let i = 0; i < p.length; i += 2) { x += p[i]; y += p[i + 1]; const a = (x / w.q / 360 + 0.5) * W, b = (0.5 - y / w.q / 180) * H; if (i) g.lineTo(a, b); else g.moveTo(a, b) } g.closePath() } }
  g.fillStyle = '#16262e'; g.fillRect(0, 0, W, H); g.strokeStyle = '#8a744855'; g.lineWidth = 1.5; for (let i = 0; i < 24; i++) { g.beginPath(); g.moveTo((i / 24) * W, 0); g.lineTo((i / 24) * W, H); g.stroke() } for (let i = 1; i < 12; i++) { g.beginPath(); g.moveTo(0, (i / 12) * H); g.lineTo(W, (i / 12) * H); g.stroke() }
  g.fillStyle = '#b98a5c'; path(w.land); g.fill('evenodd'); g.strokeStyle = '#e2c18e'; g.lineWidth = 1.6; g.stroke(); g.fillStyle = '#16262e'; path(w.lakes); g.fill()
  const R = 0.27, tilt = new THREE.Group(), ball = new THREE.Mesh(new THREE.SphereGeometry(R, 72, 48), kit.surface({ map: texture(c), polish: 0.6 })); tilt.add(ball); tilt.rotation.z = -0.41; tilt.position.y = 0.42; root.add(tilt)
  root.add(lying(kit, (b) => {
    b.add(turned([[0, 0], [0.17, 0], [0.175, 0.012], [0.14, 0.026], [0.045, 0.045], [0.028, 0.07], [0.03, 0.1], [0.02, 0.125], [0, 0.125]], 40), BRASS, 0)
    b.add(new THREE.TorusGeometry(R + 0.022, 0.009, 10, 72, Math.PI).rotateZ(-Math.PI / 2 - 0.41 + Math.PI), BRASS, 0, [0, 0.42, 0]); for (const s of [1, -1]) b.add(new THREE.SphereGeometry(0.014, 12, 8), BRASS, 0, [Math.sin(0.41) * (R + 0.014) * s, 0.42 + Math.cos(0.41) * (R + 0.014) * s, 0])
  }))
  root.add(kit.contact(0.24, 0.24)); return prop(root, (s) => { ball.rotation.y = 3.3 + s * 0.12 })
}

/** What the workshop lists today; without the server, what the Bazaar opened with. Only pieces that may be listed at all. */
async function stock(): Promise<string[]> {
  const may = seedListings().map((l) => l.piece!)
  try { const r = await fetch('/api/market'); if (r.ok) return ((await r.json()) as { listings: { piece?: string }[] }).listings.map((l) => l.piece ?? '').filter((id) => may.includes(id)) } catch { /* no server */ }
  return may
}

/** The Bazaar's counter: three of the workshop's own pieces. Never a museum's scan: nothing on a counter may look for sale that is not. */
const market: LiveMaker = async (_, kit) => {
  const root = new THREE.Group(), own = (await stock()).map((id) => PIECE_BY_ID[id]).filter(Boolean).slice(0, 3)
  await Promise.all(own.map(async (p, i) => { const g = await kit.load(`${p.model}.far.glb`), b = dress(kit, g, p.polish ?? 0.1), s = [0.34, 0.44, 0.34][i] / (b.max.y - b.min.y), m = b.getCenter(new THREE.Vector3()), o = new THREE.Group(), x = (i - 1) * 0.72; g.position.set(-m.x, -b.min.y, -m.z); o.add(g); o.scale.setScalar(s); o.position.set(x, 0, 0); o.rotation.y = (i - 1) * -0.22; root.add(o); const c = kit.contact(((b.max.x - b.min.x) / 2) * s * 1.35, ((b.max.z - b.min.z) / 2) * s * 1.35); c.position.x = x; root.add(c) }))
  return prop(root)
}

export const PROPS: Record<string, LiveMaker> = { 'game-carve': carve, 'game-hunt': hunt, 'game-mend': mend, 'game-inlay': inlay, 'game-atlas': atlas, 'market-desk': market }
