/** The masons' marks as they stand in the world: a cut sign that glows a little, and brightens as one comes near. */
import * as THREE from 'three'
import { MARKS } from '../world/marks'
import { tell } from './events'
import { HEAD } from './shaders'

const MAX = 6
const VS = /* glsl */ `${HEAD}in vec3 position;in vec4 aA;in vec2 aB;uniform mat4 viewMatrix;uniform mat4 projectionMatrix;uniform vec3 cameraPosition;out vec2 vU;flat out int vI;out float vG;
void main(){vec3 d=cameraPosition-aA.xyz;vec2 h=normalize(d.xz+vec2(1e-4,0.));vec3 r=vec3(h.y,0.,-h.x);float s=.46*aB.x;vU=position.xy*1.6;vI=int(aA.w+.5);vG=aB.y;
gl_Position=projectionMatrix*viewMatrix*vec4(aA.xyz+r*position.x*s+vec3(0.,position.y*s,0.),1.);}`
const FS = /* glsl */ `${HEAD}in vec2 vU;flat in int vI;in float vG;out vec4 o;uniform vec4 uSeg[${MARKS.length * MAX}];uniform float uTime;uniform float uExpo;
float seg(vec2 p,vec2 a,vec2 b){p-=a;b-=a;return length(p-b*clamp(dot(p,b)/max(dot(b,b),1e-6),0.,1.));}
void main(){float r=length(vU);if(r>1.6)discard;float d=9.;for(int k=0;k<${MAX};k++){vec4 s=uSeg[vI*${MAX}+k]*.62;if(s.x>50.)break;d=min(d,seg(vU,s.xy,s.zw));}
float w=fwidth(vU.x)+.004,cut=smoothstep(.055+w,.055-w,d),ring=smoothstep(.03+w,.03-w,abs(r-.86)),halo=exp(-d*7.)*.35+exp(-abs(r-.86)*9.)*.18,fade=smoothstep(1.6,.9,r),pulse=.82+.18*sin(uTime*1.7+float(vI));
o=vec4(vec3(1.,.66,.24)*(cut*1.5+ring*.9+halo*fade)*pulse*vG/uExpo,0.);}`

export class Marks {
  private taken = new Set<string>()
  private mesh: THREE.Mesh
  private b: THREE.InstancedBufferAttribute
  private going = new Map<number, number>()
  private expo = { value: 1 }
  constructor(scene: THREE.Scene, u: Record<string, THREE.IUniform>, raw: (vs: string, fs: string, u: Record<string, THREE.IUniform>, o?: THREE.ShaderMaterialParameters) => THREE.RawShaderMaterial) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3])
    g.setAttribute('aA', new THREE.InstancedBufferAttribute(new Float32Array(MARKS.flatMap((m, i) => [...m.at, i])), 4)); this.b = new THREE.InstancedBufferAttribute(new Float32Array(MARKS.length * 2), 2); this.b.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aB', this.b); g.instanceCount = MARKS.length
    const seg = MARKS.flatMap((m) => Array.from({ length: MAX }, (_, k) => (m.lines[k] ? new THREE.Vector4(...(m.lines[k] as [number, number, number, number])) : new THREE.Vector4(99, 99, 99, 99))))
    this.mesh = new THREE.Mesh(g, raw(VS, FS, { uTime: u.uTime, uSeg: { value: seg }, uExpo: this.expo }, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthWrite: false, side: THREE.DoubleSide }))
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 21; this.mesh.name = 'marks'; scene.add(this.mesh)
  }
  /** Those found before; they are gone from the world. */
  set found(ids: readonly string[]) { this.taken = new Set(ids) }
  /** How near the nearest one still hidden is, for the hint; Infinity when all are found. */
  near = Infinity
  update(dt: number, eye: THREE.Vector3, expo: number, walking: boolean, shown: boolean) {
    this.expo.value = Math.max(0.05, expo); this.mesh.visible = shown; this.near = Infinity
    MARKS.forEach((m, i) => {
      const d = Math.hypot(eye.x - m.at[0], eye.y - m.at[1], eye.z - m.at[2]), out = this.going.get(i)
      if (out !== undefined) { const k = out + dt / 0.9; if (k >= 1) { this.going.delete(i); this.b.setXY(i, 0, 0) } else { this.going.set(i, k); this.b.setXY(i, 1 + k * 2.2, 4 * (1 - k) ** 2) } return }
      if (this.taken.has(m.id)) { this.b.setXY(i, 0, 0); return }
      this.near = Math.min(this.near, d); this.b.setXY(i, d > 70 ? 0 : 1, 0.25 + 0.95 * Math.min(1, Math.max(0, (16 - d) / 13)))
      if (walking && d < 1.7) { this.taken.add(m.id); this.going.set(i, 0); tell({ k: 'mark', id: m.id }) }
    })
    this.b.needsUpdate = true
  }
}
