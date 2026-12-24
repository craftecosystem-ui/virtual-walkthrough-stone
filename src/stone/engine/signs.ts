/** The names on the boards beside the doors and stairs, in the visitor's language: they only darken the stone they are cut into, and so take its light. */
import * as THREE from 'three'
import type { ZoneId } from '../world/plan'
import { BOARD, SIGNS } from '../world/signs'
import { HEAD } from './shaders'
import { brush } from '../i18n/paint'
import type { Lang } from '../i18n/languages'

const WIDE = 512, HIGH = 128, COLS = 2, ROWS = Math.ceil(SIGNS.length / COLS)
const VS = /* glsl */ `${HEAD}in vec3 position;in vec2 uv;uniform mat4 viewMatrix;uniform mat4 projectionMatrix;out vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`
const FS = /* glsl */ `${HEAD}in vec2 vU;out vec4 o;uniform sampler2D uText;void main(){float a=texture(uText,vU).r;if(a<.01)discard;o=vec4(mix(vec3(1.),vec3(.16,.12,.10),a),1.);}`

export class Signs {
  private canvas = document.createElement('canvas')
  private map = new THREE.CanvasTexture(this.canvas)
  private mesh: THREE.Mesh
  private zones: ZoneId[] = []
  constructor(scene: THREE.Scene, raw: (vs: string, fs: string, u: Record<string, THREE.IUniform>, o?: THREE.ShaderMaterialParameters) => THREE.RawShaderMaterial, smooth: number) {
    this.canvas.width = WIDE * COLS; this.canvas.height = HIGH * ROWS; this.map.colorSpace = THREE.NoColorSpace; this.map.anisotropy = smooth
    const p: number[] = [], uv: number[] = [], ix: number[] = [], w = BOARD.w / 2 - 0.05, h = (w * 2 * HIGH) / WIDE / 2
    for (const [i, s] of SIGNS.entries()) {
      const a = (s.yaw * Math.PI) / 180, R = [-Math.cos(a), -Math.sin(a)], F = [Math.sin(a), -Math.cos(a)], d = s.proud - BOARD.sunk + 0.002, c = i % COLS, r = Math.floor(i / COLS)
      for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.push(s.x + R[0] * x * w + F[0] * d, s.y + y * h, s.z + R[1] * x * w + F[1] * d); uv.push((c + (x + 1) / 2) / COLS, 1 - (r + (1 - y) / 2) / ROWS) }
      ix.push(...[0, 1, 2, 0, 2, 3].map((k) => i * 4 + k))
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix)
    this.mesh = new THREE.Mesh(g, raw(VS, FS, { uText: { value: this.map } }, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }))
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 2; this.mesh.name = 'signs'; scene.add(this.mesh)
  }
  /** Writes them all; `name` in the language of the moment, `font` one that is loaded and has its letters. */
  write(name: (z: ZoneId) => string, font: string, lang: Lang = 'en') {
    const g = this.canvas.getContext('2d'); if (!g) return
    brush(g, lang)
    g.fillStyle = '#000'; g.fillRect(0, 0, this.canvas.width, this.canvas.height); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'
    for (const [i, s] of SIGNS.entries()) {
      const x = ((i % COLS) + 0.5) * WIDE, y = (Math.floor(i / COLS) + 0.5) * HIGH, up = s.id.endsWith('.foot') ? '↑ ' : s.id.endsWith('.head') ? '↓ ' : '', said = up + name(s.to); let size = 66
      let m: TextMetrics; do { g.font = `600 ${size}px ${font}`; m = g.measureText(said) } while ((m.width > WIDE - 36 || m.actualBoundingBoxAscent + m.actualBoundingBoxDescent > HIGH - 14) && (size -= 3) > 24)
      // the letters themselves in the middle of the board: scripts hang and rise by very different heights
      g.fillText(said, x, lang === 'en' ? y + 3 : y + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2)
    }
    this.map.needsUpdate = true
  }
  /** Only those of rooms that are drawn. */
  show(zones: readonly ZoneId[]) {
    if (zones.length === this.zones.length && zones.every((z, i) => z === this.zones[i])) return
    this.zones = [...zones]; const g = this.mesh.geometry; g.clearGroups(); const ix = SIGNS.flatMap((s, i) => (zones.includes(s.zone) ? [0, 1, 2, 0, 2, 3].map((k) => i * 4 + k) : [])); g.setIndex(ix); this.mesh.visible = ix.length > 0
  }
  dispose() { this.map.dispose(); this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose() }
}
