/** What the demonstrations share: a clock that is a pure function of t, and the museum's stone with work marks painted on it. */
import * as THREE from 'three'
import type { Live, LiveKit, Surface } from '../engine/live'
import { get } from '../engine/state'
import { setting } from '../sutradhar/lines'
import { clamp, METAL, SEAM } from './sums'
import { SCRIPT, stepAt, stepEnd } from './words'

export * from './sums'
export interface Demo { root: THREE.Object3D; /** Set everything from t (0 to 1) and s (seconds into the run). Must not allocate. */ pose: (t: number, s: number) => void; /** [t, cue] in order */ cues?: [number, string][]; dispose?: () => void }
/** Hold the finished work, then run quickly back to the raw stone: the loop never jumps. */
const REST = 9, BACK = 5
export function live(id: string, kit: LiveKit, d: Demo): Live {
  const { seconds, steps } = SCRIPT[id], own: Live = { root: d.root, t: get().still ? 1 : 0, playing: true, seconds, steps, update, dispose }
  let drawn = -1, mine = own.t, rest = 0, first = true
  function update(dt: number) {
    const still = get().still
    if (first) { first = false; if (still && own.t === 0) own.t = 1 }
    if (Math.abs(own.t - mine) > 1e-9) rest = 0 // somebody moved the slider
    if (own.playing && !still && dt > 0) {
      const step = Math.min(dt, 0.1)
      if (own.t >= 1 || rest > 0) {
        rest += step
        if (rest > REST) { const k = clamp((rest - REST) / BACK); own.t = 1 - k * k * (3 - 2 * k); if (k >= 1) { rest = 0; own.t = 0 } }
      } else {
        const was = own.t; own.t = Math.min(1, own.t + (step * setting('walks', 'makingFilms')) / seconds)
        if (d.cues) for (const [at, cue] of d.cues) if (at > was && at <= own.t) kit.sound(cue)
      }
    }
    mine = own.t = clamp(own.t)
    const t = still ? stepEnd(steps, stepAt(steps, own.t)) : own.t
    if (t === drawn) return
    drawn = t; d.pose(t, t * seconds)
  }
  function dispose() {
    d.dispose?.()
    d.root.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; m.geometry.dispose(); for (const x of ([] as THREE.Material[]).concat(m.material)) x.dispose() })
    d.root.removeFromParent()
  }
  return own
}

/* ---- stone */
/**
 * The kit's material changes shape through `bend`. Work marks, washes and drawn lines are finer than any mesh, so they are painted:
 * `paint` may change A (colour), N (normal), kC (occlusion, key, rim), kP (polish), kM (1 for bare metal, whose reflections take its colour) and sees vP (`p` before the object was moved, or
 * whatever `bend` leaves in kO), vO (its normal) and vK (a vec4 `bend` can fill as kV). It is spliced into the museum's own shader; if that shader ever
 * loses the two seams used here the stone simply shows without its paint (tests/unit/stone-making.test.ts watches the seams).
 */
export interface Painted extends Surface { paint?: string; paintHead?: string }
const OUT = 'out vec3 vP;out vec3 vO;out vec4 vK;'
/** Scanned stone from the museum's own set, laid on from three sides: 0 cliff, 1 rock face, 2 red sandstone, 3 white marble, 5 black marble, 6 worn limestone, 8 quarry wall. */
export const ROCK = /* glsl */ `
vec4 rk(vec3 p,vec3 n,float L){vec3 b=pow(abs(n),vec3(5.));b/=b.x+b.y+b.z;vec4 c=texture(uRock,vec3(p.zy,L))*b.x+texture(uRock,vec3(p.xz,L))*b.y+texture(uRock,vec3(p.xy,L))*b.z;c.rgb=c.rgb*(c.rgb*(c.rgb*.305306+.682171)+.012523);return c;}
vec3 rn(vec3 p,vec3 n,float L){vec3 b=pow(abs(n),vec3(5.));b/=b.x+b.y+b.z;vec3 d=vec3(0.);vec2 m;m=texture(uRockN,vec3(p.zy,L)).rg*2.-1.;d+=vec3(0.,m.y,m.x)*b.x;m=texture(uRockN,vec3(p.xz,L)).rg*2.-1.;d+=vec3(m.x,0.,-m.y)*b.y;m=texture(uRockN,vec3(p.xy,L)).rg*2.-1.;d+=vec3(m.x,m.y,0.)*b.z;return d;}
float h1(float n){return fract(sin(n*127.1+311.7)*43758.5453);}
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
/** A height painted on the surface, felt by the light. */
vec3 bump(vec3 N,float h){vec3 dx=dFdx(vW),dy=dFdy(vW);vec3 r1=cross(dy,N),r2=cross(N,dx);float d=dot(dx,r1);vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(abs(d)*N-g);}
/** The same from a slope worked out exactly, in the object's own space: no blocks, however close. */
vec3 dent(vec3 N,vec3 g){g=mat3(modelMatrix)*g;return normalize(N-(g-dot(g,N)*N));}
/** Parallel tool strokes in short patches, each at its own slant. Gives the height (0 to 1) and its slope along u. */
vec3 strokes(vec2 u,float w,float turn,float cell){u+=.22*cell*vec2(n3(vec3(u*1.7/cell,1.)),n3(vec3(u*1.7/cell,5.)));vec2 c=floor(u/cell),f=fract(u/cell);float a=turn+(h1(c.x*7.+c.y*13.)-.5)*1.3;vec2 d=vec2(cos(a),sin(a));vec2 e=smoothstep(vec2(0.),vec2(.22),f)*smoothstep(vec2(1.),vec2(.78),f);float k=e.x*e.y,q=dot(u,d)/w*6.2832+h1(c.x+c.y*31.)*6.;return vec3((.5+.5*sin(q))*k,d*cos(q)*3.1416/w*k);}
vec2 face2(vec3 p,vec3 n){vec3 b=abs(n);return b.z>.55?p.xy:b.x>b.y?p.zy:p.xz;}
vec3 face3(vec2 g,vec3 n){vec3 b=abs(n);return b.z>.55?vec3(g,0.):b.x>b.y?vec3(0.,g.y,g.x):vec3(g.x,0.,g.y);}`
export function stone(kit: LiveKit, s: Painted): THREE.RawShaderMaterial {
  const { paint, paintHead, ...o } = s
  const m = kit.surface({ ...o, head: `${OUT}vec3 kO;vec3 kN;vec4 kV;${o.head ?? ''}`, bend: `kO=p;kN=n;kV=vec4(0.);${o.bend ?? ''};vP=kO;vO=kN;vK=kV;` }) as THREE.RawShaderMaterial
  const fs = m.fragmentShader, at = fs?.indexOf(SEAM[0]) ?? -1
  if (paint && at > 0 && fs.includes(SEAM[1])) {
    const body = fs.slice(at + SEAM[0].length).replace(SEAM[1], () => `{${paint}}\n${SEAM[1]}`).replace(SEAM[2], 'vec3 p=vP*2.6;').replace(METAL[0], 'sp*=mix(1.,14.,kM);fr=mix(fr,.95,kM);if(kM>.01){vec3 mr=reflect(-V,N);float band=smoothstep(-.15,.55,mr.y)*.9+2.6*smoothstep(.45,.95,mr.y)+1.5*pow(max(0.,sin(mr.x*4.1+mr.z*2.3)),5.);sp+=kM*(amb+uKey*kC.g*.10)*(.10+band)*cav;}if(uCubeOn>.5)sp+=').replace(METAL[1], 'haze(col*(1.-.92*kM)+sp*mix(vec3(1.),A,kM),').replace(/\bvC\b/g, 'kC').replace(/\buPolish\b/g, 'kP')
    m.fragmentShader = `${fs.slice(0, at)}in vec3 vP;in vec3 vO;in vec4 vK;uniform mat4 modelMatrix;float kP;float kM=0.;\n${ROCK}\n${paintHead ?? ''}\n${SEAM[0]}vec3 kC=vC;kP=uPolish;${body}`
    Object.assign(m.uniforms, o.uniforms)
  }
  return m
}
export const polish = (m: THREE.Material, v: number) => { (m as THREE.RawShaderMaterial).uniforms.uPolish.value = v }
export function mesh(g: THREE.BufferGeometry, m: THREE.Material, r = 2.2): THREE.Mesh {
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), r); return new THREE.Mesh(g, m) // shapes move in the shader: one generous bound for all
}
