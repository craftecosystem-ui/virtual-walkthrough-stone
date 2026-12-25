/**
 * The moon of the night: large, nearly full, where the night's shadows say it stands. The photographed night has its own moon there, a white glare a little higher up; the sky about it
 * is turned down by those degrees and fades back into its place, so that its glow lies round this one. All the rest of the sky, and all the light it gives, stay as they are. Drawn with the
 * sky, in no pass of its own.
 */
import * as THREE from 'three'
import skies from '../world/skies.json'
import { SUN_DAY } from '../world/plan'
import { SKY_FS } from './shaders'
import { setting } from '../sutradhar/lines'
import { phaseAt, shaded } from '../sutradhar/tweak'

const f = (n: number) => { const s = String(+n.toFixed(6)); return /[.e]/.test(s) ? s : s + '.' }
/** Its width in degrees. The real one is half a degree wide. */
export const MOON = 9
/** How much higher the photograph's moon stands than the shadows allow, in radians. */
const TURN = (skies.night.el * Math.PI) / 180 - Math.asin(SUN_DAY[1])

const FACE = /* glsl */ `
uniform sampler2D uMoon;uniform vec2 uMoonW;uniform mat4 viewMatrix;
const vec3 MOON_R=normalize(cross(SUN_D,vec3(0.,1.,0.)));
float mh(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float mn(vec3 p){vec3 i=floor(p),w=fract(p);w=w*w*(3.-2.*w);return mix(mix(mix(mh(i),mh(i+vec3(1,0,0)),w.x),mix(mh(i+vec3(0,1,0)),mh(i+vec3(1,1,0)),w.x),w.y),mix(mix(mh(i+vec3(0,0,1)),mh(i+vec3(1,0,1)),w.x),mix(mh(i+vec3(0,1,1)),mh(i+1.),w.x),w.y),w.z);}
/** The place in the photograph that is seen in the direction d by night. */
vec3 moonward(vec3 d){float a=acos(clamp(dot(d,SUN_D),-1.,1.));if(a>.96)return d;float t=${f(TURN)}*(1.-smoothstep(.14,.96,a))*smoothstep(.55,1.,uW.z),c=cos(t),s=sin(t);return d*c+cross(MOON_R,d)*s+MOON_R*dot(MOON_R,d)*(1.-c);}
/** The night's sky c with the moon in it. Rain hides it but for a faint glow. */
vec3 moonIn(vec3 c,vec3 d){float a=degrees(acos(clamp(dot(d,SUN_D),-1.,1.)));if(a>16.)return c;float w=uMoonW.x,clear=1.-smoothstep(.1,.6,uRain),k=uSkyK.z;
vec3 F=-vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z),U=cross(MOON_R,SUN_D);float z=max(dot(SUN_D,F),.1);U-=F*dot(U,F);U/=max(length(U),1e-4);vec3 o=d*(z/max(dot(d,F),.05))-SUN_D;/* round on the screen, where the lens would draw it out towards the corners */
vec2 p=vec2(dot(o,cross(F,U)),dot(o,U))*sqrt(z)/(tan(radians(w*.5))*2.06);float e=max(length(p)*2.06-1.,0.)*w*.5,thin=.68+.64*(mn(d*11.+vec3(uTime*.006,1.3,0.))*.65+mn(d*31.+vec3(0.,uTime*.01,4.7))*.35);/* thin haze, never quite even */
vec3 glow=(vec3(.20,.345,.575)+(vec3(.42,.47,.51)*exp(-a/7.)+vec3(.55,.52,.45)*exp(-e/2.3)+vec3(.22,.11,.02)*exp(-(e-.7)*(e-.7)/1.69))*thin)*k;glow=mix(glow,vec3(dot(uSky,vec3(.3,.55,.15)))*vec3(.95,1.,1.08)*(.72+.75*max(d.y,0.)),uRain*.94)*(1.-.72*uRain*uW.z);/* greyed by the rain as the sky is */c=mix(c*(1.+.35*exp(-a/5.)*(1.-clear)),glow,(1.-smoothstep(9.,16.,a))*clear);/* the glare goes, and with it the stars close by */
vec3 q=vec3(d.x,d.y*3.4,d.z)*9.+vec3(uTime*.012,3.7,uTime*.007);float veil=smoothstep(.45,.85,mn(q)*.6+mn(q*2.3+4.1)*.28+mn(q*5.1+1.7)*.12);
vec3 m=texture(uMoon,vec2(p.x,-p.y)+.5).rgb;float r=length(p)*2.06,edge=r<1.4?clamp((1.-r)/max(fwidth(r),1e-5)+.5,0.,1.):0.;/* farther out a neighbour may have left this program already, and what fwidth says is anything */
if(edge>0.)c=mix(c,(pow(m,vec3(3.))*vec3(1.08,.98,.80)*uMoonW.y*(1.-.4*veil))*k+c*.85,edge*clear);return c;}
/** How much brighter this place of the sky was without the moon, for the eye alone (post.ts): it sets its opening by the sky as it was, so that nothing on the ground is less lit. In steps of light, far above what anything else writes there. */
float asBefore(vec3 c,vec3 more,vec3 d){if(uRain>.02||dot(d,SUN_D)<.57)return 1.;/* drops and veils before the sky would thin it */vec3 was=mix(skyAt(normalize(vec3(d.x,.03,d.z)),5.),skyAt(vec3(d.xz,max(d.y,0.)).xzy,0.),smoothstep(0.,.045,d.y))+more;const vec3 L=vec3(.3,.55,.15);return 100.+4.*clamp(log2(max(dot(was,L),1e-6)/max(dot(c,L),1e-6)),-5.,5.);}
`

export interface Moon { fs: string; uniforms: { uMoon: { value: THREE.Texture | null }; uMoonW: { value: THREE.Vector2 } } }
/** The sky's own program with the moon in its night. Until its picture is here (`uMoonW.x` is 0 as long) the night is the photograph alone. */
export function moon(): Moon {
  const night = 'skyAt(vec3(d.x,max(d.y,0.),d.z),0.)', fs = SKY_FS.replace('void main(){', `${FACE}void main(){`).replace(night, 'skyAt(up,0.)').replace('vec3 d=normalize(vD);', 'vec3 d=normalize(vD);bool moon=uW.z>.003&&uMoonW.x>0.;vec3 up=vec3(d.x,max(d.y,0.),d.z);if(moon)up=moonward(up);').replace('if(uRain<.5)', 'vec3 turned=c;if(uRain<.5)').replace('/*moon*/', 'vec3 bare=c;float eye=1.;if(moon){c=mix(c,moonIn(c,d),smoothstep(.55,1.,uW.z));if(uRain<.6)eye=asBefore(c,bare-turned,d);/* drops drawn over it would thin the figure, and cloud hides the moon by then */}').replace(/o=vec4\(c,1\.\);\}\s*$/, 'o=vec4(c,eye);}')
  if (!SKY_FS.includes(night) || fs.split('moonIn(').length !== 3 || fs.split('moonward(').length !== 3 || !fs.includes('o=vec4(c,eye)') || !fs.includes('skyAt(up,0.),smoothstep(0.,.045,d.y));vec3 turned=c;')) throw new Error('the sky has changed')
  return { fs: setting('sky', 'moonPhase') === 'tonight' ? shaded(fs, phaseAt(new Date())) : fs, uniforms: { uMoon: { value: null }, uMoonW: { value: new THREE.Vector2() } } }
}
/** Its picture, fine enough for every line of a large screen. */
export async function face(read: (url: string, w: number, h: number) => Promise<Uint8ClampedArray>, fine: boolean) {
  const n = fine ? 1024 : 512, a = await read(`/world/moon.${fine ? '1k' : '512'}.webp`, n, n), t = new THREE.DataTexture(new Uint8Array(a.buffer, a.byteOffset, a.length), n, n)
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t
}
