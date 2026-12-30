/**
 * A picture packed on the visitor's own graphics chip: every 4 by 4 dots become one block of ASTC, a quarter of the memory, with the size and all the levels it had. The download stays what it was.
 * Each block is a line between two colours, 192 steps to a colour, and every dot stands on one of 16 places along it: the plainest of UASTC's forms, which stone, that has one colour lighter or darker, fits best.
 * The chip reckons the blocks itself, by drawing them as whole numbers; they go through a buffer on the chip into the packed picture and never through the page.
 */
export const RGBA_ASTC_4x4 = 0x93b0, SRGB_ASTC_4x4 = 0x93d0

/** What a colour's number (0 to 191, as the block keeps it) stands for. The low six bits as they are, the third above them. */
export function unpack192(m: number, trit: number): number { const a = m & 1 ? 0x1ff : 0, x = m >> 1, b = (x << 4) | (x >> 4); return (a & 0x80) | (((trit * 5 + b) ^ a) >> 2) }
/** The five thirds of a byte T. */
export function trits(T: number): number[] {
  let C: number, t3: number, t4: number, t0: number, t1: number, t2: number
  if (((T >> 2) & 7) === 7) { C = (((T >> 5) & 7) << 2) | (T & 3); t4 = t3 = 2 } else { C = T & 31; if (((T >> 5) & 3) === 3) { t4 = 2; t3 = (T >> 7) & 1 } else { t4 = (T >> 7) & 1; t3 = (T >> 5) & 3 } }
  if ((C & 3) === 3) { t2 = 2; t1 = (C >> 4) & 1; const c3 = (C >> 3) & 1; t0 = (c3 << 1) | (((C >> 2) & 1) & (c3 ^ 1)) } else if (((C >> 2) & 3) === 3) { t2 = 2; t1 = 2; t0 = C & 3 } else { t2 = (C >> 4) & 1; t1 = (C >> 2) & 3; const c1 = (C >> 1) & 1; t0 = (c1 << 1) | ((C & 1) & (c1 ^ 1)) }
  return [t0, t1, t2, t3, t4]
}
/** For each colour 0 to 255 the nearest number: its low six bits, and its third above. */
const NEAREST = Array.from({ length: 256 }, (_, v) => { let best = 0, d = 999; for (let t = 0; t < 3; t++) for (let m = 0; m < 64; m++) { const e = Math.abs(unpack192(m, t) - v); if (e < d) { d = e; best = m | (t << 6) } } return best })
const FIVE = (() => { const l = new Array<number>(243).fill(-1); for (let T = 0; T < 256; T++) { const t = trits(T), k = t[0]! + 3 * t[1]! + 9 * t[2]! + 27 * t[3]! + 81 * t[4]!; if (l[k]! < 0) l[k] = T } return l })()
const words = (l: number[]) => Array.from({ length: Math.ceil(l.length / 4) }, (_, i) => `${((l[i * 4]! | ((l[i * 4 + 1] ?? 0) << 8) | ((l[i * 4 + 2] ?? 0) << 16) | ((l[i * 4 + 3] ?? 0) << 24)) >>> 0)}u`)
const table = (name: string, l: number[]) => { const w = words(l); return `const uint ${name}[${w.length}]=uint[${w.length}](${w.join()});` }

export const PACK_VS = `#version 300 es
void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}`
export const PACK_FS = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;uniform sampler2D uFrom;uniform int uLevel;uniform bool uCurve;out uvec4 o;
${table('NEAREST', NEAREST)}${table('FIVE', FIVE)}
uint near(float v){int i=int(clamp(v,0.,255.)+.5);return(NEAREST[i>>2]>>uint((i&3)*8))&255u;}
float back(uint c){uint m=c&63u,a=(m&1u)*511u,x=m>>1;return float((a&128u)|((((c>>6)*5u+((x<<4)|(x>>4)))^a)>>2));}
vec3 back(uvec3 c){return vec3(back(c.x),back(c.y),back(c.z));}
uvec3 near(vec3 v){return uvec3(near(v.x),near(v.y),near(v.z));}
float place(float k){return k*4.+floor(k/4.)+(k>7.5?1.:0.);} // of 64
uvec4 bits;void put(uint v,int at){int w=at>>5,s=at&31;bits[w]|=v<<uint(s);if(s>0&&w<3)bits[w+1]|=v>>uint(32-s);}
vec3 dots[16];float steps[16];
/** How far the block lies off with these two colours, each dot on its best place. */
float fit(vec3 a,vec3 b){vec3 d=b-a;float q=dot(d,d),e=0.;for(int i=0;i<16;i++){float k=q<.5?0.:clamp(floor(dot(dots[i]-a,d)/q*15.+.5),0.,15.),best=1e9,at=k;for(int j=-1;j<2;j++){float n=clamp(k+float(j),0.,15.);vec3 c=floor(a+d*place(n)/64.+.5)-dots[i];float m=dot(c,c);if(m<best){best=m;at=n;}}steps[i]=at;e+=best;}return e;}
void main(){ivec2 z=textureSize(uFrom,uLevel)-1,at=ivec2(gl_FragCoord.xy)*4;vec3 mid=vec3(0.);
for(int i=0;i<16;i++){vec3 c=clamp(texelFetch(uFrom,min(at+ivec2(i&3,i>>2),z),uLevel).rgb,0.,1.);if(uCurve)c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));c=floor(c*255.+.5);dots[i]=c;mid+=c/16.;}
mat3 m=mat3(0.);for(int i=0;i<16;i++){vec3 d=dots[i]-mid;m+=outerProduct(d,d);}
vec3 v=vec3(m[0][0],m[1][1],m[2][2]);v=v.x>=v.y&&v.x>=v.z?m[0]:v.y>=v.z?m[1]:m[2];for(int k=0;k<8;k++){float n=max(max(abs(v.x),abs(v.y)),abs(v.z));if(n<1e-6)break;v=m*(v/n);}
float n=length(v);v=n<1e-6?vec3(.57735):v/n;float lo=1e9,hi=-1e9;for(int i=0;i<16;i++){float t=dot(dots[i]-mid,v);lo=min(lo,t);hi=max(hi,t);}
vec3 a=mid+v*lo,b=mid+v*hi;uvec3 A,B,bestA=uvec3(0),bestB=uvec3(0);float least=1e9,kept[16];
for(int k=0;k<4;k++){A=near(a);B=near(b);float e=fit(back(A),back(B));if(e<least){least=e;bestA=A;bestB=B;kept=steps;}
// the two colours that serve these places best
float p=0.,q=0.,r=0.;vec3 x=vec3(0.),y=vec3(0.);for(int i=0;i<16;i++){float t=place(steps[i])/64.,s=1.-t;p+=s*s;q+=s*t;r+=t*t;x+=s*dots[i];y+=t*dots[i];}float det=p*r-q*q;if(abs(det)<1e-4)break;a=clamp((x*r-y*q)/det,0.,255.);b=clamp((y*p-x*q)/det,0.,255.);}
// the lighter colour comes second, or the block would be read another way
vec3 one=back(bestA),two=back(bestB);bool turn=one.x+one.y+one.z>two.x+two.y+two.z;if(turn){uvec3 t=bestA;bestA=bestB;bestB=t;}
bits=uvec4(0u);put(0x242u|(8u<<13),0);uint c[6]=uint[6](bestA.x,bestB.x,bestA.y,bestB.y,bestA.z,bestB.z);uint five=(c[0]>>6)+3u*(c[1]>>6)+9u*(c[2]>>6)+27u*(c[3]>>6)+81u*(c[4]>>6),T=(FIVE[five>>2]>>((five&3u)*8u))&255u;
put(c[0]&63u,17);put(T&3u,23);put(c[1]&63u,25);put((T>>2)&3u,31);put(c[2]&63u,33);put((T>>4)&1u,39);put(c[3]&63u,40);put((T>>5)&3u,46);put(c[4]&63u,48);put((T>>7)&1u,54);put(c[5]&63u,55);put(c[5]>>6,61);
for(int i=0;i<16;i++){uint k=uint(kept[i]);if(turn)k=15u-k;k=((k&1u)<<3)|((k&2u)<<1)|((k&4u)>>1)|((k&8u)>>3);put(k,124-i*4);}
o=bits;}`

/** The sixteen dots of a block, read back in plain code: what the tests hold the chip's own reading against. Only for blocks of the one form that is written here. */
export function read(b: Uint32Array | number[]): number[][] {
  const bit = (at: number, n: number) => { let v = 0; for (let i = 0; i < n; i++) v |= ((b[(at + i) >> 5]! >>> ((at + i) & 31)) & 1) << i; return v }
  if (bit(0, 17) !== (0x242 | (8 << 13))) throw new Error('another form of block: ' + bit(0, 17))
  const t = trits(bit(23, 2) | (bit(31, 2) << 2) | (bit(39, 1) << 4) | (bit(46, 2) << 5) | (bit(54, 1) << 7)), m = [17, 25, 33, 40, 48, 55].map((at) => bit(at, 6)), v = m.map((x, i) => unpack192(x, i < 5 ? t[i]! : trits(bit(61, 2))[0]!))
  if (v[1]! + v[3]! + v[5]! < v[0]! + v[2]! + v[4]!) throw new Error('its colours lie the wrong way round')
  return Array.from({ length: 16 }, (_, i) => { let k = 0; for (let j = 0; j < 4; j++) k |= bit(127 - i * 4 - j, 1) << j; const w = k * 4 + (k >> 2) + (k > 7 ? 1 : 0); return [0, 1, 2].map((c) => (((v[c * 2]! * 256 + 128) * (64 - w) + (v[c * 2 + 1]! * 256 + 128) * w + 32) >> 6) >> 8) })
}

/** Whether this browser's chip reads such pictures. */
export const packs = (gl: WebGL2RenderingContext) => !!gl.getExtension('WEBGL_compressed_texture_astc')
const programs = new WeakMap<WebGL2RenderingContext, { p: WebGLProgram; from: WebGLUniformLocation | null; level: WebGLUniformLocation | null; curve: WebGLUniformLocation | null }>()
const begun = new WeakMap<WebGL2RenderingContext, [WebGLProgram, WebGLShader[]]>()
/** Has the packer's program built while other things are done: asking for it later does not wait. */
export function prepare(gl: WebGL2RenderingContext) { if (gl.isProgram(begun.get(gl)?.[0] ?? null)) return; /* after lost graphics the same canvas gives the same chip back, without what it held */ programs.delete(gl); const p = gl.createProgram()!, l = ([[gl.VERTEX_SHADER, PACK_VS], [gl.FRAGMENT_SHADER, PACK_FS]] as const).map(([k, s]) => { const x = gl.createShader(k)!; gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x); return x }); gl.linkProgram(p); begun.set(gl, [p, l]) }
function program(gl: WebGL2RenderingContext) {
  prepare(gl); const had = programs.get(gl); if (had) return had; const [p, l] = begun.get(gl)!
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(l.map((x) => gl.getShaderInfoLog(x)).join(' ') || (gl.getProgramInfoLog(p) ?? 'the packer does not link')); l.forEach((x) => gl.deleteShader(x))
  const r = { p, from: gl.getUniformLocation(p, 'uFrom'), level: gl.getUniformLocation(p, 'uLevel'), curve: gl.getUniformLocation(p, 'uCurve') }; programs.set(gl, r); return r
}
/**
 * Packs `from`, a picture of w by h dots with all its levels, into a new one; `from` stays. A step draws at most about `most` blocks, and `pause` is waited for between two of them; `given`: it is no longer wanted.
 * The chip is not asked whether all went well: that question stops the page. `proves` asks it, once.
 * It leaves the chip's state changed: whoever calls it sets it anew. Null where the chip refuses.
 */
export async function pack(gl: WebGL2RenderingContext, from: WebGLTexture, w: number, h: number, srgb: boolean, pause: () => Promise<void> = async () => {}, most: number | (() => number) = 131072, given = () => false): Promise<WebGLTexture | null> {
  const levels = Math.floor(Math.log2(Math.max(w, h))) + 1, W = Math.ceil(w / 4), H = Math.ceil(h / 4), { p, from: uFrom, level, curve } = program(gl), format = srgb ? SRGB_ASTC_4x4 : RGBA_ASTC_4x4
  const blocks = gl.createTexture()!, frame = gl.createFramebuffer()!, buffer = gl.createBuffer()!, to = gl.createTexture()!
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, blocks); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32UI, W, H); gl.bindTexture(gl.TEXTURE_2D, to); gl.texStorage2D(gl.TEXTURE_2D, levels, format, w, h)
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buffer); gl.bufferData(gl.PIXEL_PACK_BUFFER, W * H * 16, gl.STREAM_COPY); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null)
  const off = (r: WebGLTexture | null) => { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(frame); gl.deleteTexture(blocks); gl.deleteBuffer(buffer); if (!r) gl.deleteTexture(to); return r }
  for (let l = 0; l < levels; l++) {
    const lw = Math.max(1, w >> l), lh = Math.max(1, h >> l), bw = Math.ceil(lw / 4), bh = Math.ceil(lh / 4)
    for (let y = 0; y < bh;) {
      const rows = Math.max(1, Math.floor((typeof most === 'number' ? most : most()) / bw))
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, blocks, 0); gl.useProgram(p); gl.bindVertexArray(null); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, from); gl.bindSampler(0, null)
      for (const k of [gl.BLEND, gl.DEPTH_TEST, gl.CULL_FACE, gl.STENCIL_TEST, gl.RASTERIZER_DISCARD, gl.SAMPLE_ALPHA_TO_COVERAGE]) gl.disable(k); gl.colorMask(true, true, true, true); gl.enable(gl.SCISSOR_TEST); gl.viewport(0, 0, bw, bh); gl.scissor(0, y, bw, Math.min(rows, bh - y)); gl.uniform1i(uFrom, 0); gl.uniform1i(level, l); gl.uniform1i(curve, srgb ? 1 : 0); gl.drawArrays(gl.TRIANGLES, 0, 3)
      y += rows; if (rows < bh) await pause(); /* the last one too: the level's bytes go over in a frame of their own */ if (gl.isContextLost()) return null; if (given()) return off(null)
    }
    // a level goes over whole
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buffer); gl.pixelStorei(gl.PACK_ROW_LENGTH, 0); gl.pixelStorei(gl.PACK_ALIGNMENT, 4); gl.readPixels(0, 0, bw, bh, gl.RGBA_INTEGER, gl.UNSIGNED_INT, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null)
    gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, buffer); gl.bindTexture(gl.TEXTURE_2D, to); gl.compressedTexSubImage2D(gl.TEXTURE_2D, l, 0, 0, lw, lh, format, bw * bh * 16, 0); gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null)
    if (l < 3) { await pause(); if (given()) return off(null) }
  }
  return off(gl.isContextLost() ? null : to)
}

/**
 * Whether this chip packs and reads back what it should, tried once on a small picture of 64 dots with stone's lighter and darker colours, on its first three levels; and how many blocks it packs in a millisecond.
 * 0 where anything is wrong: then every picture stays as it came.
 */
export async function proves(gl: WebGL2RenderingContext): Promise<number> {
  if (!packs(gl) || gl.isContextLost()) return 0; const N = 64, d = trial(N), T = gl.TEXTURE_2D
  let good = true, speed = 0; const spent: (() => void)[] = []
  try {
    while (gl.getError() !== gl.NO_ERROR && !gl.isContextLost()); // what was wrong before is not the packer's
    const { p, from, level, curve } = program(gl)
    for (const srgb of [true, false]) {
      const a = gl.createTexture()!; spent.push(() => gl.deleteTexture(a)); gl.activeTexture(gl.TEXTURE0); gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null); for (const [k, v] of [[gl.UNPACK_FLIP_Y_WEBGL, 0], [gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 0], [gl.UNPACK_ALIGNMENT, 4], [gl.UNPACK_ROW_LENGTH, 0], [gl.UNPACK_SKIP_ROWS, 0], [gl.UNPACK_SKIP_PIXELS, 0]] as const) gl.pixelStorei(k, v)
      gl.bindTexture(T, a); gl.texStorage2D(T, 7, srgb ? gl.SRGB8_ALPHA8 : gl.RGBA8, N, N); gl.texSubImage2D(T, 0, 0, 0, N, N, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.generateMipmap(T)
      const b = await pack(gl, a, N, N, srgb, async () => { // in small steps, and something else is drawn between them, as in the museum
        gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(null); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(T, null); gl.viewport(0, 0, 1, 1); gl.disable(gl.SCISSOR_TEST); gl.enable(gl.DEPTH_TEST); gl.colorMask(false, false, false, false)
      }, 64); if (!b) return 0; spent.push(() => gl.deleteTexture(b))
      for (let l = 0; l < 3; l++) { const [x, y] = [a, b].map((t) => seen(gl, t, N >> l, l)), off = x!.map((v, i) => Math.abs(v - y![i]!)); if (Math.max(...off) > 12 || off.reduce((q, v) => q + v, 0) / off.length > 2 || Math.max(...x!) < 60) good = false }
      if (srgb && good) { // as many blocks as a picture of 2048 dots has, four times, and the best counts: at first the chip is still waking up
        const W = 512, to = gl.createTexture()!, f = gl.createFramebuffer()!, px = new Uint32Array(4); spent.push(() => { gl.deleteFramebuffer(f); gl.deleteTexture(to) }); gl.bindTexture(T, to); gl.texStorage2D(T, 1, gl.RGBA32UI, W, W); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T, to, 0); gl.bindTexture(T, a); gl.useProgram(p); gl.uniform1i(from, 0); gl.uniform1i(level, 0); gl.uniform1i(curve, 1); gl.disable(gl.SCISSOR_TEST); gl.viewport(0, 0, W, W)
        for (let k = 0; k < 4; k++) { gl.readPixels(0, 0, 1, 1, gl.RGBA_INTEGER, gl.UNSIGNED_INT, px); const t = performance.now(); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(0, 0, 1, 1, gl.RGBA_INTEGER, gl.UNSIGNED_INT, px); speed = Math.max(speed, (W * W) / Math.max(0.5, performance.now() - t)) } gl.bindFramebuffer(gl.FRAMEBUFFER, null) }
    }
    return good && gl.getError() === gl.NO_ERROR && !gl.isContextLost() ? speed : 0
  } catch (e) { console.warn('[stone] pictures stay unpacked', e); return 0 } finally { spent.forEach((f) => f()) }
}
/** Hands the rows from `y` on, `rows` of them, of a picture of `w` dots across over to the texture that is bound: only these are read. */
export function strip(gl: WebGL2RenderingContext, im: ImageBitmap, w: number, y: number, rows: number) {
  gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null); for (const [k, v] of [[gl.UNPACK_FLIP_Y_WEBGL, 0], [gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 0], [gl.UNPACK_ALIGNMENT, 4], [gl.UNPACK_ROW_LENGTH, 0], [gl.UNPACK_SKIP_PIXELS, 0], [gl.UNPACK_SKIP_ROWS, y]] as const) gl.pixelStorei(k, v)
  gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, w, rows, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0)
}
/** Whether a picture that is handed over in strips is the same, dot for dot, as one that goes whole. Tried once; where not, all go whole. */
export async function stripped(gl: WebGL2RenderingContext): Promise<boolean> {
  if (typeof createImageBitmap === 'undefined' || typeof ImageData === 'undefined' || gl.isContextLost()) return false; const N = 64, T = gl.TEXTURE_2D, made: WebGLTexture[] = []
  const im = await createImageBitmap(new ImageData(new Uint8ClampedArray(trial(N)), N, N), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })
  try {
    while (gl.getError() !== gl.NO_ERROR && !gl.isContextLost()); gl.activeTexture(gl.TEXTURE0)
    const [a, b] = [N, 16].map((rows) => { const t = gl.createTexture()!; made.push(t); gl.bindTexture(T, t); gl.texStorage2D(T, 1, gl.RGBA8, N, N); for (let y = 0; y < N; y += rows) strip(gl, im, N, y, rows); return seen(gl, t, N, 0) })
    return Math.max(...a!) > 100 && a!.every((v, i) => v === b![i]) && gl.getError() === gl.NO_ERROR
  } finally { im.close(); made.forEach((t) => gl.deleteTexture(t)) }
}
/** The trial's picture: soft swellings between a stone's shade and its light, every value well inside what a dot can hold. */
export function trial(n: number) { const d = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { const x = i % n, y = (i / n) | 0, k = 0.55 + 0.25 * Math.sin(x * 0.11) + 0.15 * Math.sin(y * 0.17 + x * 0.05); d.set([230 * k, 190 * k + 12, 140 * k + 24, 255], i * 4) } return d }
/** A level of a picture as the chip reads it, n dots square, each colour as its number. */
function seen(gl: WebGL2RenderingContext, t: WebGLTexture, n: number, level: number): Uint8Array {
  const p = gl.createProgram()!, to = gl.createTexture()!, f = gl.createFramebuffer()!, px = new Uint8Array(n * n * 4), T = gl.TEXTURE_2D
  for (const [k, s] of [[gl.VERTEX_SHADER, PACK_VS], [gl.FRAGMENT_SHADER, `#version 300 es\nprecision highp float;uniform sampler2D a;out vec4 o;void main(){o=vec4(texelFetch(a,ivec2(gl_FragCoord.xy),${level}).rgb,1.);}`]] as const) { const x = gl.createShader(k)!; gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x); gl.deleteShader(x) } gl.linkProgram(p)
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(T, to); gl.texStorage2D(T, 1, gl.RGBA8, n, n); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T, to, 0); gl.bindTexture(T, t); gl.bindSampler(0, null); gl.bindVertexArray(null); gl.useProgram(p)
  for (const k of [gl.BLEND, gl.DEPTH_TEST, gl.CULL_FACE, gl.SCISSOR_TEST, gl.STENCIL_TEST]) gl.disable(k); gl.colorMask(true, true, true, true); gl.viewport(0, 0, n, n); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.readPixels(0, 0, n, n, gl.RGBA, gl.UNSIGNED_BYTE, px)
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); gl.deleteTexture(to); gl.deleteProgram(p); return px
}
