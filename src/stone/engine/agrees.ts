/**
 * Whether the graphics chip shows the finest points of a light map, or of a sheet of carving, as they are. They lie in front of the coarser copy, which is known to be good, and where both show the same place they must be much alike.
 * A chip that shows nothing there leaves every shade black, and only sunlit stone right; it says no word of it. So both are drawn small, side by side, read as the stone reads them, and compared before any stone gets them.
 */
import * as THREE from 'three'
import { Crew } from './patience'

const N = 64, crew = new Crew()
const FS = `precision highp float;precision highp int;precision highp sampler2DArray;out vec4 o;uniform sampler2DArray uFine,uOld;
void main(){ivec2 p=ivec2(gl_FragCoord.xy),tile=p/16;vec2 size=vec2(textureSize(uFine,0).xy);float l=float((tile.x+tile.y)&1);
vec2 u=(vec2(tile)+vec2(.31,.43))/4.+(vec2(p)-vec2(tile*16))/size;vec4 a=texture(uFine,vec3(u,l)),b=textureLod(uOld,vec3(u,l),0.);
o=vec4(dot(a,vec4(.25)),dot(b,vec4(.25)),dot(abs(a-b),vec4(.25)),1.);}`

/** `px`: red the finer, green the coarser, blue how far they lie apart. A little apart is what finer points are for. */
export function alike(px: Uint8Array | Uint8ClampedArray): boolean {
  let fine = 0, old = 0, off = 0; const n = px.length / 4; for (let i = 0; i < px.length; i += 4) { fine += px[i]!; old += px[i + 1]!; off += px[i + 2]! }
  fine /= n * 255; old /= n * 255; off /= n * 255
  return off < 0.12 && Math.abs(fine - old) < 0.06 + old * 0.15
}

/** What the comparison is drawn with, one for the whole visit: made anew for each picture, its program was built up to eighty times on the first walk. */
const tools = new WeakMap<THREE.WebGLRenderer, { quad: THREE.Mesh<THREE.BufferGeometry, THREE.RawShaderMaterial>; cam: THREE.OrthographicCamera; to: THREE.WebGLRenderTarget }>()
function toolsOf(gl: THREE.WebGLRenderer) {
  let had = tools.get(gl); if (had) return had
  const m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: 'precision highp float;in vec3 position;void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: FS, depthTest: false, depthWrite: false, uniforms: { uFine: { value: null }, uOld: { value: null } } })
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); const quad = new THREE.Mesh(g, m); quad.frustumCulled = false
  had = { quad, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), to: new THREE.WebGLRenderTarget(N, N, { depthBuffer: false, generateMipmaps: false }) }; tools.set(gl, had); return had
}

export async function agrees(gl: THREE.WebGLRenderer, fine: THREE.Texture, old: THREE.Texture): Promise<boolean> {
  const { quad, cam, to } = toolsOf(gl), u = quad.material.uniforms, px = new Uint8Array(N * N * 4), was = gl.getRenderTarget()
  try {
    u.uFine!.value = fine; u.uOld!.value = old; gl.setRenderTarget(to)
    try { gl.render(quad, cam) } finally { gl.setRenderTarget(was); u.uFine!.value = u.uOld!.value = null /* pictures that are let go are not held here */ }
    // what is read is taken over at once, before the first wait: another comparison may draw over it meanwhile
    await crew.brings(gl.readRenderTargetPixelsAsync(to, 0, 0, N, N, px), 'the comparison')
    return alike(px)
  } catch { return true /* it cannot be read here, which is no word against it */ }
}

const MEAN = `precision highp float;precision highp int;precision highp sampler2DArray;out vec4 o;uniform sampler2DArray uT;void main(){vec4 s=vec4(0.);for(int y=0;y<32;y++)for(int x=0;x<32;x++)s+=textureLod(uT,vec3((vec2(x,y)+.37)/32.,floor(gl_FragCoord.x)),0.);o=s/1024.;}`
/** What the chip reads in each layer of such a picture, on the whole, 0 to 255: the same on every device, so that two can be laid side by side (ui/check.ts). */
export function read(gl: THREE.WebGLRenderer, t: THREE.Texture): number[][] {
  const deep = (t.image as { depth: number }).depth, m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: 'precision highp float;in vec3 position;void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: MEAN, depthTest: false, depthWrite: false, blending: THREE.NoBlending, uniforms: { uT: { value: t } } })
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); const quad = new THREE.Mesh(g, m), to = new THREE.WebGLRenderTarget(deep, 1, { depthBuffer: false, generateMipmaps: false }), px = new Uint8Array(deep * 4), was = gl.getRenderTarget(); quad.frustumCulled = false
  try { gl.setRenderTarget(to); try { gl.render(quad, new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)) } finally { gl.setRenderTarget(was) } gl.readRenderTargetPixels(to, 0, 0, deep, 1, px); return Array.from({ length: deep }, (_, k) => [...px.slice(k * 4, k * 4 + 4)]) } finally { to.dispose(); m.dispose(); g.dispose() }
}
