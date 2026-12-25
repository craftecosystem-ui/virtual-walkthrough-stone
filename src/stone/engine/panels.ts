/**
 * What is printed on the first court's south wall: the map of India's face, the places' names, and the partners' logos.
 * A logo must keep its own colours at every hour, so each pixel is carried backwards through the lens: the room's exposure and
 * the film curve are undone here. Only its brightness follows the hour, evenly, as a painted slab's would; nothing is tinted.
 */
import * as THREE from 'three'
import { MAP, PARTNERS, PLACES, project } from '../world/atlas'
import { indiaRings } from '../world/indiaGeometry'
import { setting } from '../sutradhar/lines'
import { airy, brush } from '../i18n/paint'
import type { Lang } from '../i18n/languages'
import { HEAD } from './shaders'
import { image } from './again'

/** What the wall says, in the language of the moment: `t` by the keys of i18n/more/house.ts, and who presents the museum. */
export interface WallWords { lang: Lang; t: (k: string) => string; by: string }

type Raw = (vs: string, fs: string, u: Record<string, THREE.IUniform>, o?: THREE.ShaderMaterialParameters) => THREE.RawShaderMaterial
const curve = (x: number) => { const a = x * x, b = a * a; return 15.5 * b * a - 40.14 * b * x + 31.96 * b - 6.868 * a * x + 0.4298 * a + 0.1191 * x - 0.00232 }
/** The film curve read backwards, at 65 even steps. */
export const BACK = Array.from({ length: 65 }, (_, i) => { let lo = 0, hi = 1; for (let k = 0; k < 30; k++) { const m = (lo + hi) / 2; if (curve(m) < i / 64) lo = m; else hi = m } return (lo + hi) / 2 })
const inv = (m: number[]) => new THREE.Matrix3().fromArray(m).invert().toArray().map((v) => v.toFixed(8)).join(',')
const IN = inv([0.842479062253094, 0.0423282422610123, 0.0423756549057051, 0.0784335999999992, 0.878468636469772, 0.0784336, 0.0792237451477643, 0.0791661274605434, 0.879142973793104])
const OUT = inv([1.19687900512017, -0.0528968517574562, -0.0529716355144438, -0.0980208811401368, 1.15190312990417, -0.0980434501171241, -0.0990297440797205, -0.0989611768448433, 1.15107367264116])
const VS = /* glsl */ `${HEAD}in vec3 position;in vec2 uv;uniform mat4 viewMatrix;uniform mat4 projectionMatrix;out vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`
const FS = /* glsl */ `${HEAD}in vec2 vU;out vec4 o;uniform sampler2D uT;uniform sampler2D uEye;uniform float uExpo;uniform float uLit;uniform vec3 uWB;uniform float uBack[65];
float back(float x){float f=clamp(x,0.,1.)*64.;int i=int(min(f,63.));return mix(uBack[i],uBack[i+1],f-float(i));}
void main(){vec4 t=texture(uT,vU);if(t.a<.01)discard;vec3 c=t.rgb/max(t.a,.01);c=mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c))*uLit; // as shown -> linear
c=max(mat3(${OUT})*pow(min(c,vec3(.93)),vec3(1./2.2)),0.);c=pow(c,vec3(1./1.08));float l=dot(c,vec3(.2126,.7152,.0722));c=l+(c-l)/1.10;
c=vec3(back(c.x),back(c.y),back(c.z));c=max(mat3(${IN})*exp2(c*(4.026069+12.47393)-12.47393),0.);
float adapt=clamp(pow(.17/max(exp2(texture(uEye,vec2(.5)).r)*uExpo,1e-4),.55),1.,2.3); // an eye narrowed by brightness still sees the slab dimmer; undoing that too would make it glow
o=vec4(c/(uExpo*adapt*uWB),t.a);}`

const INK = '#2b2621', RED = '#8a4a32', BLUE = '#2c3f6b', PAPER = '#efeae0', GROUND = '#efece5'
const placeKey = (name: string) => `place.${name.toLowerCase()}`
/** The faces the earlier museums' walls are lettered in, by whatever name this page loaded them. */
async function faces(w: WallWords) {
  const said = [w.by, ...['kicker', 'title', 'line', 'text', 'outline', 'north', 'together'].map((k) => w.t(`wall.${k}`)), ...PLACES.map((p) => w.t(placeKey(p.name)))].join(' ')
  const css = getComputedStyle(document.documentElement), one = (k: string, d: string) => (css.getPropertyValue(k).trim() ? `${css.getPropertyValue(k).trim()}, ${d}` : d), serif = one('--font-display', '"Cormorant Garamond", Georgia, serif'), sans = one('--font-ui', 'Inter, "Helvetica Neue", Arial, sans-serif')
  await Promise.race([Promise.all([`400 64px ${serif}`, `italic 400 40px ${serif}`, `500 32px ${sans}`, `400 32px ${sans}`].map((f) => document.fonts.load(f, said).catch(() => []))), new Promise((r) => setTimeout(r, 4000))])
  return { serif, sans }
}
const sheet = (w: number, h: number, px: number) => { const c = document.createElement('canvas'); c.width = px; c.height = Math.round((px * h) / w); const g = c.getContext('2d')!; return { c, g, s: px / w } }
const wrap = (g: CanvasRenderingContext2D, text: string, w: number) => { const out: string[] = []; let line = ''; for (const q of text.split(' ')) { const t = line ? `${line} ${q}` : q; if (line && g.measureText(t).width > w) { out.push(line); line = q } else line = t } return [...out, line] }
const picture = (src: string) => image(src).catch(() => null)
interface Logo { i: HTMLImageElement | null; a: number; own: boolean }
/** Another partner's mark may be tall or wide: it stays this low, so that it never reaches the line under it. */
const OWN_HIGH = 0.8
/** The mark a curator chose, or the museum's own when there is none or it cannot be had. `a`: how many times wider than high. */
async function logoOf(which: 'logo' | 'logoSecond', made: string, a: number): Promise<Logo> {
  const src = setting('look', which), i = src ? await picture(src) : null
  return i?.naturalWidth ? { i, a: i.naturalWidth / i.naturalHeight, own: true } : { i: await picture(made), a, own: false }
}

/** The official outline, whole, as one path. */
const coast = (X: (x: number) => number, Y: (y: number) => number) => { const land = new Path2D(); for (const poly of indiaRings()) for (const ring of poly) { ring.forEach(([lon, lat], i) => { const [x, y] = project(lon, lat); if (i) land.lineTo(X(x), Y(y)); else land.moveTo(X(x), Y(y)) }); land.closePath() } return land }
async function mapFace(px: number, w: WallWords) {
  const { serif, sans } = await faces(w), { c, g, s } = sheet(MAP.w, MAP.h, px), X = (x: number) => (x + MAP.w / 2) * s, Y = (y: number) => (MAP.h / 2 - y) * s
  g.fillStyle = PAPER; g.fillRect(0, 0, c.width, c.height)
  // veins of the marble it is written on
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < 26; i++) { let x = rnd() * c.width, y = rnd() * c.height, a = rnd() * 7; g.strokeStyle = `rgba(96,92,96,${0.02 + rnd() * 0.05})`; g.lineWidth = s * (0.004 + rnd() * 0.02); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 14; k++) { a += (rnd() - 0.5) * 0.7; x += Math.cos(a) * s * 0.18; y += Math.sin(a) * s * 0.18; g.lineTo(x, y) } g.stroke() }
  g.strokeStyle = 'rgba(43,38,33,.22)'; g.lineWidth = s * 0.004; g.strokeRect(s * 0.16, s * 0.16, c.width - s * 0.32, c.height - s * 0.32)
  g.save(); g.beginPath(); g.rect(X(project(68, 0)[0] - 0.2), s * 0.24, c.width, c.height - s * 0.48); g.clip(); g.strokeStyle = 'rgba(44,63,107,.14)'; g.lineWidth = s * 0.0025; g.setLineDash([s * 0.014, s * 0.014])
  for (let lon = 68; lon <= 98; lon += 4) { const x = X(project(lon, 0)[0]); g.beginPath(); g.moveTo(x, 0); g.lineTo(x, c.height); g.stroke() } for (let lat = 8; lat <= 36; lat += 4) { const y = Y(project(0, lat)[1]); g.beginPath(); g.moveTo(0, y); g.lineTo(c.width - s * 0.16, y); g.stroke() } g.restore()
  const land = coast(X, Y)
  g.lineJoin = 'round'; for (let i = 5; i >= 1; i--) { g.strokeStyle = `rgba(44,63,107,${0.07 + (5 - i) * 0.02})`; g.lineWidth = s * 0.034 * i; g.stroke(land); g.strokeStyle = PAPER; g.lineWidth = s * 0.034 * i - s * 0.008; g.stroke(land) }
  g.fillStyle = '#9a5b42'; g.fill(land, 'evenodd')
  const left = X(-MAP.w / 2 + 0.55), wide = X(project(68.2, 0)[0] - 0.5) - left, y = Y(MAP.h / 2 - 0.78); g.textBaseline = 'alphabetic'; const spaced = (v: string) => { if ('letterSpacing' in g) (g as unknown as { letterSpacing: string }).letterSpacing = v }
  const en = w.lang === 'en', tall = airy(w.lang), { rtl } = brush(g, w.lang), at = rtl ? left + wide : left; g.textAlign = 'start'
  g.font = `400 ${s * 0.046}px ${sans}`; const foot = wrap(g, w.t('wall.outline'), wide), low = s * 0.066 * tall, end = c.height - s * 0.42 - Math.max(0, foot.length - 3) * low
  /** The column from the kicker down to the text, its letters `k` times their size; how far down it comes. */
  const column = (k: number, ink: boolean) => {
    let v = y; const put = (text: string, font: string, step: number) => { g.font = font; for (const l of wrap(g, text, wide)) { if (ink) g.fillText(l, at, v); v += step } }
    g.fillStyle = RED; g.font = `500 ${s * 0.062 * (en ? 1 : 1.25)}px ${sans}`; if (en) spaced(`${s * 0.014}px`); if (ink) g.fillText(w.t('wall.kicker'), at, v); spaced('0px'); v += s * 0.42 * (rtl ? 1.8 : 1)
    g.fillStyle = INK; put(w.t('wall.title'), `400 ${s * 0.36 * k}px ${serif}`, s * 0.36 * k * tall)
    g.fillStyle = 'rgba(43,38,33,.78)'; put(w.t('wall.line'), `${en ? 'italic ' : ''}400 ${s * 0.13 * k}px ${serif}`, s * 0.15 * k * tall)
    if (ink) { g.fillStyle = RED; g.fillRect(rtl ? at - s * 0.48 : at, v - s * 0.02, s * 0.48, s * 0.006) } v += s * 0.24
    g.fillStyle = INK; put(w.t('wall.text'), `400 ${s * 0.088 * k}px ${sans}`, s * 0.138 * k * tall); return v
  }
  let k = 1; while (!en && k > 0.55 && column(k, false) > end - s * 0.2) k -= 0.05
  column(k, true)
  g.fillStyle = 'rgba(43,38,33,.6)'; g.font = `400 ${s * 0.046}px ${sans}`; let q = end; for (const l of foot) { g.fillText(l, at, q); q += low }
  const [nx, ny] = [MAP.w / 2 - 0.62, MAP.h / 2 - 0.6]; g.fillStyle = INK; g.beginPath(); g.moveTo(X(nx), Y(ny + 0.14)); g.lineTo(X(nx + 0.055), Y(ny - 0.05)); g.lineTo(X(nx), Y(ny)); g.lineTo(X(nx - 0.055), Y(ny - 0.05)); g.closePath(); g.fill(); g.font = `500 ${s * 0.07}px ${sans}`; g.textAlign = 'center'; g.fillText(w.t('wall.north'), X(nx), Y(ny - 0.15)); void BLUE
  return c
}
async function names(px: number, w: WallWords) {
  const { sans } = await faces(w), { c, g, s } = sheet(MAP.w, MAP.h, px); g.globalAlpha = 0.72; g.fillStyle = '#a8603f'; g.fill(coast((x) => (x + MAP.w / 2) * s, (y) => (MAP.h / 2 - y) * s), 'evenodd'); g.globalAlpha = 1 // a wash of red earth over the raised stone, which lies in shade all day
  g.font = `500 ${s * 0.078}px ${sans}`; g.textBaseline = 'middle'; g.fillStyle = '#fff6e6'; g.strokeStyle = '#3a1e12'; g.lineWidth = s * 0.03; g.lineJoin = 'round'; brush(g, w.lang)
  if (setting('map', 'india')) for (const p of PLACES) { const [x, y] = project(...p.at), l = p.side === 'l'; g.textAlign = l ? 'right' : 'left'; for (const draw of ['strokeText', 'fillText'] as const) g[draw](w.t(placeKey(p.name)), (x + MAP.w / 2 + (l ? -0.075 : 0.075)) * s, (MAP.h / 2 - y) * s) }
  return c
}
async function partners(px: number, w: WallWords) {
  const [{ sans }, dc, iit] = await Promise.all([faces(w), logoOf('logo', '/brand/dc-handicrafts.png', 642 / 240), logoOf('logoSecond', '/brand/iit-kharagpur.svg', 268 / 300)]), { c, g, s } = sheet(PARTNERS.w, PARTNERS.h, px); g.fillStyle = GROUND; g.fillRect(0, 0, c.width, c.height); g.textAlign = 'center'; g.imageSmoothingQuality = 'high'; brush(g, w.lang)
  const head = (t: string, y: number) => { g.fillStyle = 'rgba(43,38,33,.8)'; g.font = `500 ${s * 0.078}px ${sans}`; g.fillText(t, c.width / 2, y * s) }, logo = ({ i, a, own }: Logo, room: number, y: number) => { const wide = own ? Math.min(room, OWN_HIGH * a) : room; if (i) g.drawImage(i, ((PARTNERS.w - wide) / 2) * s, y * s, wide * s, (wide / a) * s) }
  head(w.by, 0.36); logo(dc, 1.76, 0.56); g.fillStyle = 'rgba(43,38,33,.25)'; g.fillRect(c.width / 2 - s * 0.24, s * 1.5, s * 0.48, s * 0.004); head(w.t('wall.together'), 1.76); logo(iit, 1.28, 1.94)
  return c
}

export class Panels {
  private u = { uEye: { value: null as THREE.Texture | null }, uExpo: { value: 1 }, uLit: { value: 1 }, uWB: { value: new THREE.Vector3(1, 1, 1) }, uBack: { value: BACK } }
  readonly group = new THREE.Group()
  private turn = 0
  constructor(scene: THREE.Scene, private raw: Raw, private low: boolean, private sharp: number) { this.group.name = 'panels'; scene.add(this.group) }
  /** Prints all three; called again when the visitor changes the language. */
  write(w: WallWords) {
    const k = this.low ? 0.5 : 1, turn = ++this.turn
    void Promise.all([mapFace(3072 * k, w), names(3072 * k, w), partners(1024 * k, w)]).then((c) => {
      if (turn !== this.turn) return
      this.clear(); this.put(c[0], MAP, 0); this.put(c[1], MAP, MAP.relief + 0.004); this.put(c[2], PARTNERS, 0)
    }).catch(() => {}) // a wall without print is still a wall
  }
  private clear() { for (const m of [...this.group.children] as THREE.Mesh<THREE.BufferGeometry, THREE.RawShaderMaterial>[]) { this.group.remove(m); m.geometry.dispose(); (m.material.uniforms.uT.value as THREE.Texture).dispose(); m.material.dispose() } }
  dispose() { this.turn++; this.clear() }
  private put(c: HTMLCanvasElement, p: { x: number; w: number; h: number; bottom: number; z: number }, out: number) {
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.premultiplyAlpha = true; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = this.sharp
    const g = new THREE.BufferGeometry(), a = p.x + p.w / 2, b = p.x - p.w / 2, z = p.z - out; g.setAttribute('position', new THREE.Float32BufferAttribute([a, p.bottom, z, b, p.bottom, z, b, p.bottom + p.h, z, a, p.bottom + p.h, z], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3])
    this.group.add(new THREE.Mesh(g, this.raw(VS, FS, { uT: { value: t }, ...this.u }, out ? { transparent: true, depthWrite: false } : {})))
  }
  update(expo: number, lit: number, wb: THREE.Vector3, eye: THREE.Texture, shown: boolean) { this.group.visible = shown; this.u.uExpo.value = Math.max(0.05, expo); this.u.uLit.value = lit; this.u.uWB.value.copy(wb); this.u.uEye.value = eye }
}
