/**
 * Every shader in the museum. Everything renders in linear HDR; exposure and the film curve are applied once, in post.ts.
 * There are no engine lights: two sun maps drawn once, bounced light traced offline into the vertices, the sky a photograph
 * whose own sun and brightness light the stone. The number of compiled programs is fixed, so nothing stalls on a walk.
 */
import { C1, C2, COURT, FALL, FRIEZE, HALL, JALI, JALIS, LOW_LAMP, MARBLE, MONO, NAVE, NAVE_BEAM, inWing, PANELS, RIM, RING, SIDE, STAIRS, STAR, STATIONS, SUN_DAY, SUN_GOLD, WELL, WINDOW } from '../world/plan'
import { FALL_FOOT } from '../world/lip'
import { BOWL_LIGHT } from './lamps'
import { ANTE, FLIGHT, WATERS } from '../world/north'
import { outline } from '../world/outline'
import { LAST, ROW, WAY } from '../world/wayin'
import skies from '../world/skies.json'

const TOWER = STAIRS.find((s) => s.id === 'tower')!
const f = (n: number) => (Number.isInteger(n) ? `${n}.` : n.toFixed(5))
const v3 = (v: readonly number[]) => `vec3(${v.map(f).join(',')})`
/** The Bazaar's own axes: from the middle of the court out along the street, and across it. */
const axes = (w: 'bazaar' | 'workshop') => { const c = inWing(w, 0), a = inWing(w, 1), b = inWing(w, 0, 1); return { c, out: [a[0] - c[0], a[1] - c[1]], side: [b[0] - c[0], b[1] - c[1]] } }, MARKET = axes('bazaar'), QUARRY = axes('workshop')
/** The middle of the round hall, and the way out through the two screens of one quarter of it. */
const HC = `vec2(${HALL.c.map(f).join()})`, SCREENS = JALIS.filter((j) => j.out[0] > 0 && j.out[1] > 0).map((j) => `vec2(${j.out.map(f).join()})`).join()
/** Narrow lines of white marble in the floors: in the borders of the waters under the open sky, as boxes, half a metre and a bit out from each water (the basin in the stepwell has none); in the Dark Room's round; either side of the way through the Reliefs; and round the work in the Hall's middle. */
const LINED = WATERS.filter((w) => w.id !== 'basin').map((w) => { const b = outline(w.shape(0)).box; return `all(lessThan(abs(vW.xz-vec2(${f((b.x0 + b.x1) / 2)},${f((b.z0 + b.z1) / 2)})),vec2(${f((b.x1 - b.x0) / 2 + 0.8)},${f((b.z1 - b.z0) / 2 + 0.8)})))` }).concat(`distance(vW.xz,vec2(${ANTE.c.map(f).join()}))<1.4`, `abs(abs(distance(vW.xz,vec2(${FRIEZE.c.map(f).join()}))-${f((FRIEZE.r0 + FRIEZE.r1) / 2)})-1.76)<.12`, `distance(vW.xz,${HC})<2.3`).join('||')
const CHANNEL = (() => { const b = outline(WATERS.find((w) => w.id === 'channel')!.shape(0)).box; return { mid: `vec2(${f((b.x0 + b.x1) / 2)},${f((b.z0 + b.z1) / 2)})`, half: `vec2(${f((b.x1 - b.x0) / 2)},${f((b.z1 - b.z0) / 2)})` } })()
const BAY = (FRIEZE.a1 - FRIEZE.a0) / FRIEZE.bays, CHORD = Math.cos((BAY * Math.PI) / 360)
/** Where the White Gallery is, as the shader reckons it (and tests/unit/stone-outline.test.ts over every floor): the ring's piece as far as the passages out of it, but not beyond the inner door, where the Bazaar begins, and the round under the dome. */
const [GU, GV, GM, GN] = [SIDE.bazaar, MARBLE.a1].flatMap((a) => [Math.sin((a * Math.PI) / 180), -Math.cos((a * Math.PI) / 180)]), R0 = `length(vec2(w.x-(${f(C1[0])}),w.z-(${f(C1[1])})))`
/** The old path in the Cleft, nowhere more than six metres up: south of the Ambulatory and near the middle, for the far corners of the Bazaar and the Workshop lie as far south (tests/unit/stone-outline.test.ts). */
export const PATH = `M==4&&vW.y<7.5&&vW.z>${f(C1[1] + RING.r1 + 0.4)}&&abs(vW.x)<45.`
export const IN_NAVE = `w.x>${f(WINDOW.x + 1.5)}&&w.x<${f(NAVE.x1 + 3)}&&abs(w.z-(${f(NAVE.zc)}))<${f(NAVE.half + 2.6)}&&w.y<14.5`
export const GALLERY = `(1.-smoothstep(17.,19.,w.y))*max(smoothstep(${f(MARBLE.r0 - 1.6)},${f(MARBLE.r0 - 0.4)},${R0})*(1.-smoothstep(${f(MARBLE.r1 + 0.4)},${f(MARBLE.r1 + 1.6)},${R0}))*smoothstep(11.5,14.2,(w.z-(${f(C1[1])}))*(${f(GU)})-(w.x-(${f(C1[0])}))*(${f(GV)}))*(1.-smoothstep(3.,8.,(w.x-(${f(C1[0])}))*(${f(-GN)})+(w.z-(${f(C1[1])}))*(${f(GM)})))*step(w.x,${f(MARBLE.x0 + 14)}),1.-smoothstep(${f(MARBLE.domeR + 0.6)},${f(MARBLE.domeR + 1.8)},length(vec2(w.x-(${f(MARBLE.domeX)}),w.z-(${f(MARBLE.domeZ)})))))`
export const HEAD = `precision highp float;precision highp int;precision highp sampler2DArray;precision highp sampler2DShadow;\n#define LITE 1\n#define PHOTO 0\n#define MAPPED 0\n#define SHEETS 0\n#define KINDS 8191\n#define CUTS 7\n#define RIND 1\n#define PLACES 8191\n#define DAYS(w) true\n#define GOLDS(w) true\n#define RAINS(w) true\n#define FITS 1\n#define POLISHED 1\n#define AT(b) ((PLACES&(b))!=0)\n`

/** Light shared by stone, sculpture and water. uW = weights of day, evening, night (they sum to 1). */
export const LIGHT = /* glsl */ `
uniform vec3 uW;uniform vec3 uSunCol;uniform vec3 uGoldCol;uniform vec3 uSky;uniform vec3 uLampCol;uniform float uTime;uniform vec3 uSkyK;uniform float uHaze;
uniform vec4 uWater;uniform vec4 uSimBox;uniform sampler2D uSim;uniform float uRain;uniform float uSoak;uniform vec4 uStorm;uniform vec4 uBolt;uniform float uFlare;uniform vec4 uTorch;
uniform mat4 uShD;uniform mat4 uShG;uniform sampler2DShadow uMapD;uniform sampler2DShadow uMapG;uniform sampler2DArray uSkyT;
const vec3 SUN_D=${v3(SUN_DAY)};const vec3 SUN_G=${v3(SUN_GOLD)};const vec3 BEAM=${v3(NAVE_BEAM)};const float PI=3.14159265;
/** The photographed sky, turned so its sun stands where the shadows say it does. */
vec3 skyAt(vec3 d,float lod){float a=atan(d.x,-d.z)/6.2831853;float v=clamp(acos(clamp(d.y,-1.,1.))/1.5707963,0.,.985);vec3 c=vec3(0.);
if(uW.x>.003){vec3 q=textureLod(uSkyT,vec3(a-(${f(Math.atan2(SUN_DAY[0], -SUN_DAY[2]) / (2 * Math.PI))})+${f(skies.day.u)},v,0.),lod).rgb;c+=pow(q,vec3(2.4))*vec3(.90,1.05,.97)*${f(skies.day.range)}*uSkyK.x*uW.x;}
if(uW.y>.003){vec3 q=textureLod(uSkyT,vec3(a-(${f(Math.atan2(SUN_GOLD[0], -SUN_GOLD[2]) / (2 * Math.PI))})+${f(skies.gold.u)},v,1.),lod).rgb;c+=pow(q,vec3(2.4))*${f(skies.gold.range)}*uSkyK.y*uW.y;}
if(uW.z>.003){vec3 q=textureLod(uSkyT,vec3(a-(${f(Math.atan2(SUN_DAY[0], -SUN_DAY[2]) / (2 * Math.PI))})+${f(skies.night.u)},v,2.),lod).rgb;c+=pow(q,vec3(2.4))*${f(skies.night.range)}*uSkyK.z*uW.z;}
if(uRain>.001){vec3 g=vec3(dot(uSky,vec3(.3,.55,.15)))*vec3(.95,1.,1.08)*(.72+.75*max(d.y,0.))*mix(vec3(1.),vec3(.16,.195,.245),max(uStorm.x,.85*uW.z));c=mix(mix(c,min(c,g*1.5),uRain),g,uRain*.94)*(1.-.72*uRain*uW.z);} // cloud from edge to edge, brighter overhead; no white fair-weather cloud shines through it
return c;}
/** The lamp in the visitor's hand. */
vec3 torch(vec3 w,out vec3 l){vec3 d=uTorch.xyz-w;float q=dot(d,d);l=d/sqrt(max(q,1e-4));return vec3(1.,.66,.36)*uTorch.w/(q+.5)*smoothstep(260.,60.,q);}
/** Metres of water over a point: the moat round the monolith, the pool at the stepwell's foot. */
float under(vec3 w){if(w.y>${f(MONO.water)})return 0.;float m=max(abs(w.x),abs(w.z-(${f(MONO.z)})));if(m>${f(MONO.moatIn - 0.05)}&&m<${f(MONO.moatOut + 0.05)})return ${f(MONO.water)}-w.y;return w.y<${f(WELL.water)}&&max(abs(w.x),abs(w.z-(${f(WELL.zc)})))<${f(WELL.pit - (WELL.tiers - 1) * WELL.inset + 0.05)}?${f(WELL.water)}-w.y:0.;}
/** Sunlight gathered into a net by the moving surface: folds of the same few sines, bright where they cross. */
float net(vec2 p,float t){vec2 q=mod(p,6.2831853)-250.,i=q;float c=1.;for(int n=0;n<4;n++){float a=t*(1.-3.5/float(n+1));i=q+vec2(cos(a-i.x)+sin(a+i.y),sin(a-i.y)+cos(a+i.x));c+=1./length(vec2(q.x/(sin(i.x+a)/.005),q.y/(cos(i.y+a)/.005)));}c=1.17-pow(c/4.,1.4);return pow(abs(c),8.);}
/** What the water overhead does to the sun: 1 in the dry. Ripples a visitor makes move the light on the bed. */
float gather(vec3 w,vec3 l){float d=under(w);if(d<=0.)return 1.;vec2 p=w.xz+l.xz/max(l.y,.3)*d*.72;float k=smoothstep(0.,.6,d),c=net(p*1.9,uTime*.75)*1.7+net(p*1.2+2.,uTime*.55)*1.0;
vec2 u=(p-uSimBox.xy)/(2.*uSimBox.z)+.5;if(uSimBox.z>0.&&abs(${f(0)}+w.y+d-uSimBox.w)<.1){float e=.012,h=textureLod(uSim,u,0.).r;c-=(textureLod(uSim,u+vec2(e,0.),0.).r+textureLod(uSim,u-vec2(e,0.),0.).r+textureLod(uSim,u+vec2(0.,e),0.).r+textureLod(uSim,u-vec2(0.,e),0.).r-4.*h)*9.;}
return mix(1.,max(0.,.62+c),k)*exp(-d*.06);}
/** A fine, still grain for a work that comes or goes. */
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
/** A shadow's edge, five texels wide and perfectly smooth: a tent over the map, weighed so that nine looks do for twenty-five. No noise, so nothing in it can crawl. */
float soft(sampler2DShadow m,vec3 p){vec2 z=vec2(textureSize(m,0)),q=p.xy*z+.5,b=floor(q),f=q-b;b=(b-.5)/z;
#if LITE
vec2 w0=3.-2.*f,w1=1.+2.*f,u0=((2.-f)/w0-1.)/z,u1=(f/w1+1.)/z;
return (w0.x*w0.y*textureLod(m,vec3(b+vec2(u0.x,u0.y),p.z),0.)+w1.x*w0.y*textureLod(m,vec3(b+vec2(u1.x,u0.y),p.z),0.)+w0.x*w1.y*textureLod(m,vec3(b+vec2(u0.x,u1.y),p.z),0.)+w1.x*w1.y*textureLod(m,vec3(b+vec2(u1.x,u1.y),p.z),0.))/16.;
#else
vec2 w0=4.-3.*f,w2=1.+3.*f,u0=((3.-2.*f)/w0-2.)/z,u1=((3.+f)/7.)/z,u2=(f/w2+2.)/z;float s=0.;
s+=w0.x*w0.y*textureLod(m,vec3(b+vec2(u0.x,u0.y),p.z),0.)+7.*w0.y*textureLod(m,vec3(b+vec2(u1.x,u0.y),p.z),0.)+w2.x*w0.y*textureLod(m,vec3(b+vec2(u2.x,u0.y),p.z),0.);
s+=7.*(w0.x*textureLod(m,vec3(b+vec2(u0.x,u1.y),p.z),0.)+7.*textureLod(m,vec3(b+u1,p.z),0.)+w2.x*textureLod(m,vec3(b+vec2(u2.x,u1.y),p.z),0.));
s+=w0.x*w2.y*textureLod(m,vec3(b+vec2(u0.x,u2.y),p.z),0.)+7.*w2.y*textureLod(m,vec3(b+vec2(u1.x,u2.y),p.z),0.)+w2.x*w2.y*textureLod(m,vec3(b+vec2(u2.x,u2.y),p.z),0.);return s/144.;
#endif
}
/** Where in this room the sun and the rain can fall at all, for DAYS, GOLDS and RAINS: rays.ts. */
bool fallsIn(vec3 w,vec3 a,vec3 b){return all(greaterThan(w,a))&&all(lessThan(w,b));}
float shadowOf(sampler2DShadow m,mat4 M,vec3 w,vec3 n,vec3 l){float c=dot(n,l);if(c<=0.)return 0.;vec4 q=M*vec4(w+n*(.07+.15*(1.-c)),1.);vec3 p=q.xyz*.5+.5;if(any(lessThan(p,vec3(0.)))||any(greaterThan(p,vec3(1.))))return 1.;
float s=soft(m,p);return s>0.?s*gather(w,l):0.;}
/** Evening light through the nave's horseshoe window, worked out exactly rather than from a map. */
float naveBeam(vec3 w){if(!AT(2048)||w.x<${f(WINDOW.x + 1)})return 0.;vec2 a=w.yz+BEAM.yz*(${f(WINDOW.x)}-w.x)/BEAM.x,b=w.yz+BEAM.yz*(${f(NAVE.x0)}-w.x)/BEAM.x,c=vec2(${f(WINDOW.y)},${f(WINDOW.z)});float q=max(length(a-c),w.x>${f(NAVE.x0)}?length(b-c):0.);float s=smoothstep(${f(WINDOW.r + 1.3)},${f(WINDOW.r * 0.1)},q);return .13*s*s;}
/** In the nave and its window: there the evening comes in by that alone. */
bool inNave(vec3 w){return AT(1)&&${IN_NAVE};}
/** How far one is in the White Gallery and under its dome: 1 inside, 0 in every other room, running out in the doorways between. */
float gallery(vec3 w){if(!AT(2))return 0.;return ${GALLERY};}
/** Daylight through the hall's carved screens: the lattice itself is the mask, softer the further it has fallen. Each quarter of the hall has two, and the light of one never crosses into the next quarter. */
const vec2 OUT[2]=vec2[2](${SCREENS});
float jali(vec3 w,out vec3 l){l=vec3(0.,1.,0.);if(!AT(4))return 0.;vec2 p=w.xz-${HC};if(w.y>${f(JALI.y1 + 0.2)}||dot(p,p)>${f((HALL.r + 0.4) ** 2)}||dot(p,p)<${f((HALL.r - 14.5) ** 2)})return 0.;vec2 g=vec2(p.x<0.?-1.:1.,p.y<0.?-1.:1.),q=p*g;float all=0.;vec3 m=vec3(0.);
for(int i=0;i<2;i++){float run=${f(HALL.r)}-dot(q,OUT[i]),dz=q.x*OUT[i].y-q.y*OUT[i].x,y=w.y+run*${f(JALI.slope)},k=.03+run*.012;if(run<-.1||run>14.)continue;
float win=smoothstep(${f(JALI.half)}+k,${f(JALI.half)}-k,abs(dz))*smoothstep(${f(JALI.y0)}-k,${f(JALI.y0)}+k,y)*smoothstep(${f(JALI.y1)}+k,${f(JALI.y1)}-k,y);if(win<=0.)continue;
float c=${f(JALI.pitch * Math.SQRT2)},a=dz+${f(JALI.half)}-(y-${f(JALI.y0)}),b=-dz+${f(JALI.half)}-(y-${f(JALI.y0)});a=abs(fract(a/c+.5)-.5)*c;b=abs(fract(b/c+.5)-.5)*c;float h=${f((JALI.bar * Math.SQRT2) / 2)};
win*=smoothstep(h-k,h+k,a)*smoothstep(h-k,h+k,b)*exp(-run*.07);all+=win;m+=win*vec3(OUT[i]*g,${f(JALI.slope)}).xzy;}
if(all>0.)l=normalize(m);return all;}

const vec3 SOAK=vec3(.26,.058,.070);
/** The light water scatters back: green in the moat, bluer in the well. */
vec3 murk(vec3 d){vec3 l=uSky*.6+uSunCol*.16+uGoldCol*.12+uLampCol*.012;return l*vec3(.016,.075,.066)*(.55+.45*max(d.y,0.)+.2*d.y);}
/** The moon behind cloud: as much light as before, but from all of the sky, a little more from its own side. A court has little sky and much of the moon that slants in, hence the root. uFlare: how much of the light is lightning, which stays sharp. */
float veiled(float open,vec3 n){float o=clamp(open,0.,1.),r=sqrt(o);return o*r*max(.30+.55*n.y,.12)+.75*r*max(dot(n,SUN_D),0.)*(1.-n.y*n.y);}
vec3 haze(vec3 c,vec3 w,vec3 eye){vec3 d=w-eye;float L=length(d);
if(uWater.x>.5&&eye.y<uWater.y){vec3 n=d/max(L,1e-4);float q=n.y>1e-3?min(L,(uWater.y-eye.y)/n.y):L;vec3 m=eye+n*min(q,3.5)*.5;float ray=net((m.xz+SUN_D.xz/SUN_D.y*(uWater.y-m.y))*.7,uTime*.6);return c*exp(-q*SOAK)+murk(n)*(1.-exp(-q*.16))*(1.+(uW.x+uW.y)*.55*min(ray,1.5));}
if(L<40.&&uRain<=0.)return c;d/=L;float off=L-40.;if(uRain>0.){float x=max(L-6.,0.);off=mix(max(off,0.),.75*x*x/(x+30.),uRain);} /* rain hangs between near things too, a little */float k=1.-exp(-off*uHaze);vec3 h=skyAt(normalize(vec3(d.x,max(d.y,.03),d.z)),5.);float s=max(dot(d,SUN_G),0.);return mix(c,h*(1.+uW.y*pow(s,8.)*.8),k);}
float ggx(vec3 n,vec3 v,vec3 l,float r){vec3 h=normalize(v+l);float a=r*r,a2=a*a,nh=max(dot(n,h),0.),nl=max(dot(n,l),0.),nv=max(dot(n,v),.05),d=nh*nh*(a2-1.)+1.;float k=(r+1.)*(r+1.)*.125;float vis=.25/((nl*(1.-k)+k)*(nv*(1.-k)+k));float fr=.04+.96*pow(1.-max(dot(v,h),0.),5.);return min(a2/(PI*d*d)*vis*fr*nl*PI,24.);}
/** How high over the well's water this stands, along a ragged line; far from the well, very high. */
float tide(vec3 w){return AT(16)&&length(w.xz-vec2(0.,${f(WELL.zc)}))<${f(WELL.half + 0.9)}?w.y-(${f(WELL.water)})+.13*sin(w.x*.8+1.7*sin(w.z*.31))+.07*sin(w.z*2.3+w.x*1.9):99.;}
/** Drenched all the time by the great fall: the floor and the foot of the walls about its basin. */
float splashed(vec3 w){return !AT(16)||w.y<-.6||w.y>3.?0.:smoothstep(6.6,2.4,length(vec2(max(abs(w.x)-7.4,0.),w.z-(${f(FALL_FOOT)})))+.8*sin(w.x*1.9)*sin(w.z*1.3+w.x*.7))*smoothstep(3.,.9,w.y);}
float wetness(vec3 w){if(!AT(16))return 0.;float wl=tide(w);wl=max(smoothstep(1.05,.55,wl),.38*smoothstep(4.,1.3,wl));float a=smoothstep(15.,5.,length(vec2(max(abs(w.x)-${f(FALL.half)},0.),max(abs(w.z-(${f(FALL.z + 11)}))-11.,0.))));if(w.y<.13){vec2 c=abs(vec2(w.x,w.z-(${f(MONO.z)})));float m=min(max(c.x,c.y),(c.x+c.y)*.70711),out_=abs(m-${f((MONO.moatIn + MONO.moatOut) / 2)})-${f((MONO.moatOut - MONO.moatIn) / 2)},rag=.30*sin(w.x*1.7+w.z*.9)+.22*sin(w.z*3.1-w.x*2.3)+.12*sin(w.x*7.3+w.z*5.9);a=a+step(out_,.3)*smoothstep(.1,-.15,w.y)+.55*smoothstep(1.15+rag,.1,out_)*step(abs(w.y),.12);} /* higher up the moat wets nothing */return clamp(a+wl,0.,1.);}
`

export const STONE_VS = /* glsl */ `${HEAD}
in vec3 position;in vec3 normal;in vec4 _surface;in vec4 _light;in vec4 _tint;uniform vec3 uLo;uniform float uExt;uniform mat4 viewMatrix;uniform mat4 projectionMatrix;
#if MAPPED
in vec4 _map;in vec4 _tan;in vec4 aAt;in vec2 aOff;uniform vec2 uSpan; // a room lit point by point: place on its light map and on the carving, the way across, and for pillars where each stands and its turn (the walls have none, and read 0,0,0,1)
invariant gl_Position;out vec4 vMap;centroid out vec2 vLit;out vec3 vTan;flat out vec3 vCut;vec3 turn(vec3 p){return vec3(aAt.w*p.x+aAt.z*p.z,p.y,aAt.w*p.z-aAt.z*p.x);}
#else
vec3 turn(vec3 p){return p;}
#endif
// centroid: taken inside the triangle. At its edge a pixel's middle can lie beyond it, and light carried on past the edge of a hair-thin moulding and then squared stands there as a white spark
out vec3 vW;out vec3 vN;centroid out vec4 vL;centroid out vec4 vT;centroid out float vAO;centroid out float vRind;flat out int vM;
void main(){vRind=_surface.w/255.;vW=turn(uLo+position*uExt);vN=turn(normal);vAO=_surface.y/255.;vL=_light;vT=vec4(_tint.rgb,_surface.z/255.);vM=int(_surface.x+.5);
#if MAPPED
vW+=vec3(aAt.x,0.,aAt.y);vTan=turn(_tan.xyz);vMap=vec4(_map.xy*uSpan+aOff,_map.z*32.,_map.w*3.-1.);vLit=vMap.xy;vCut=vec3(floor(abs(_tan.w)*127./5.+.5)-1.,sign(_tan.w),fract(sin(dot(aAt.xy,vec2(12.98,78.2)))*437.5));
#endif
gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`

export const STONE_FS = /* glsl */ `${HEAD}
in vec3 vW;in vec3 vN;centroid in vec4 vL;centroid in vec4 vT;centroid in float vAO;centroid in float vRind;flat in int vM;out vec4 o;uniform float uOnRock;uniform vec4 uGlow;uniform vec4 uRow[${ROW}]; // uOnRock: 1 where one stands on the open rock, 0 in the rooms and courts
// MAPPED: a room lit point by point. SHEETS: its carving is laid on by the stone's own points
#if MAPPED
in vec4 vMap;centroid in vec2 vLit;in vec3 vTan;flat in vec3 vCut;uniform sampler2DArray uLit;uniform vec4 uMost;
#endif
#if SHEETS
uniform sampler2DArray uCut;
#endif
uniform sampler2DArray uPanel;
${LIGHT}
#if PHOTO
uniform sampler2D uRtE;uniform sampler2D uRtR;uniform sampler2D uRtS;
#endif
uniform sampler2DArray uRock;uniform sampler2DArray uRockN;uniform samplerCube uCube;uniform vec3 uCubeP;uniform vec3 uBoxLo;uniform vec3 uBoxHi;uniform float uCubeOn;uniform vec3 cameraPosition;
// cliff, dressed red sandstone, basalt, marble, paving, black stone, limestone, screen, inlay, gold, ground, far country
const int LAY[13]=int[13](0,2,8,3,4,5,6,2,3,1,7,0,2);
const vec4 LOOK[13]=vec4[13](vec4(.546,1.15,1.,1.),vec4(.71,1.35,1.1,1.),vec4(.555,1.3,1.,1.),vec4(.40,2.0,.25,0.),vec4(.465,1.5,1.,0.),vec4(.5,1.,.2,0.),vec4(.5,1.,1.,1.),vec4(.9,1.35,.8,1.),vec4(.40,1.85,.15,0.),vec4(1.4,1.,.5,1.),vec4(.5,1.,1.,1.),vec4(.1,1.,1.,1.),vec4(.71,1.3,1.1,1.)); // 1/metres, gain, relief, may be shuffled
vec3 toLin(vec3 c){return c*(c*(c*.305306+.682171)+.012523);}
void tap(vec2 u,int L,bool mixIt,vec2 dx,vec2 dy,out vec4 c,out vec4 n){float l=float(L);
if(!mixIt){c=textureGrad(uRock,vec3(u,l),dx,dy);n=textureGrad(uRockN,vec3(u,l),dx,dy);}
else{float k=textureLod(uRock,vec3(u*.043+.17,6.),3.).a*9.,i=floor(k),t=smoothstep(LITE==1?.40:.25,LITE==1?.60:.75,k-i);vec2 a=sin(vec2(3.,7.)*i)*7.3,b=sin(vec2(3.,7.)*(i+1.))*7.3;
if(t<.01||t>.99){vec2 e=t<.5?a:b;c=textureGrad(uRock,vec3(u+e,l),dx,dy);n=textureGrad(uRockN,vec3(u+e,l),dx,dy);}
else{vec4 c0=textureGrad(uRock,vec3(u+a,l),dx,dy),c1=textureGrad(uRock,vec3(u+b,l),dx,dy);float w=clamp(t+(c1.a-c0.a)*1.6*t*(1.-t)*4.,0.,1.);c=mix(c0,c1,w);n=mix(textureGrad(uRockN,vec3(u+a,l),dx,dy),textureGrad(uRockN,vec3(u+b,l),dx,dy),w);}}
c.rgb=toLin(c.rgb);}
struct Rock{vec3 c;float h;vec3 nd;float r;float ao;};
/** One scanned stone laid on from three sides at its true size. */
vec3 gX,gY; // how far one pixel reaches, taken once, outside every branch
Rock rock(vec3 w,vec3 N,int L,float sc,bool m){vec3 p=w*sc,dx=gX*sc,dy=gY*sc,b=abs(N);
#if MAPPED
// carved stone: first whether from the side or from above, and that not at 45 degrees, where every moulding has a face and the choice would tip from one triangle to the next, but where a face lies nearer to level than to upright; then from which side
float up=pow(b.y*.62,LITE==1?14.:8.),al=max(length(b.xz),1e-4);up/=up+pow(al,LITE==1?14.:8.);b.xz=pow(b.xz/al,vec2(LITE==1?14.:8.));b.xz*=(1.-up)/max(b.x+b.z,1e-6);b.y=up;
#else
b=pow(b,vec3(LITE==1?14.:8.));b/=b.x+b.y+b.z;
#endif
b=max(b-(LITE==1?.14:.06),0.);b/=b.x+b.y+b.z;Rock R=Rock(vec3(0.),0.,vec3(0.),0.,0.);vec4 c,n;
if(b.x>0.){tap(vec2(p.z,-p.y),L,m,vec2(dx.z,-dx.y),vec2(dy.z,-dy.y),c,n);R.c+=c.rgb*b.x;R.h+=c.a*b.x;R.nd+=vec3(0.,n.g*2.-1.,n.r*2.-1.)*b.x;R.r+=n.b*b.x;R.ao+=n.a*b.x;}
if(b.y>0.){tap(p.xz,L==0?1:L,m,dx.xz,dy.xz,c,n);R.c+=c.rgb*b.y;R.h+=c.a*b.y;R.nd+=vec3(n.r*2.-1.,0.,1.-n.g*2.)*b.y;R.r+=n.b*b.y;R.ao+=n.a*b.y;}
if(b.z>0.){tap(vec2(p.x,-p.y),L,m,vec2(dx.x,-dx.y),vec2(dy.x,-dy.y),c,n);R.c+=c.rgb*b.z;R.h+=c.a*b.z;R.nd+=vec3(n.r*2.-1.,n.g*2.-1.,0.)*b.z;R.r+=n.b*b.z;R.ao+=n.a*b.z;}return R;}
Rock lerp(Rock a,Rock b,float t){return Rock(mix(a.c,b.c,t),mix(a.h,b.h,t),mix(a.nd,b.nd,t),mix(a.r,b.r,t),mix(a.ao,b.ao,t));}
/** Close to, true size; far off, the same stone read larger, so a cliff is never wallpaper. */
Rock rockLod(vec3 w,vec3 N,int L,float sc,bool m,float dist){float k=log2(max(dist,1.)/14.)/2.2;float i=floor(max(k,0.)),t=smoothstep(LITE==1?.80:.55,1.,max(k,0.)-i);Rock a=rock(w,N,L,sc*pow(.31,i),m);if(t>0.)a=lerp(a,rock(w,N,L,sc*pow(.31,i+1.),m),t);return a;}
float broad(vec2 u){return textureLod(uRock,vec3(u,6.),0.).a;}
#define IS(k) (((KINDS>>k)&1)==1&&M==k)
float gL; // how fine the points of the picture lie on the stone here, as a level of the grain at one repeat to the metre
/** The same grain for a pattern of s repeats to the metre, read at the level that still has a value of its own for every point: finer ones would only be skipped over, which flickers and makes the chip fetch each from afar. */
float broad(vec2 u,float s){return textureLod(uRock,vec3(u,6.),FITS==1?max(0.,floor(gL+log2(s))):0.).a;}
uniform sampler2D uMapR;uniform mat4 uShR; // the museum seen from straight above (engine.ts, sunMaps; rain.ts ends its drops by it)
/** Whether nothing stands over a place: 1 under the open sky, nought under a roof, soft between. */
float bare(vec3 p){vec4 a=uShR*vec4(p,1.);vec2 q=(a.xy*.5+.5)*vec2(textureSize(uMapR,0))-.5,f=fract(q);ivec2 i=ivec2(floor(q)),m=textureSize(uMapR,0)-1;if(any(lessThan(i,ivec2(0)))||any(greaterThanEqual(i,m)))return 1.;
vec4 d=step(vec4(a.z*.5+.5-.002),vec4(texelFetch(uMapR,i,0).r,texelFetch(uMapR,i+ivec2(1,0),0).r,texelFetch(uMapR,i+ivec2(0,1),0).r,texelFetch(uMapR,i+1,0).r));return mix(mix(d.x,d.y,f.x),mix(d.z,d.w,f.x),f.y);}
/** Whether rain comes to a face: straight down before it, or slanting in by 25 degrees with nothing in its way. Sky seen through a door or a window brings none. */
float rained(vec3 w,vec3 n){float up=abs(n.y),side=length(n.xz),t=240./float(textureSize(uMapR,0).x);if(up>.8)return n.y<0.?0.:bare(w);vec2 h=n.xz/max(side,1e-3);w.xz+=h*(.12+1.5*t);float r=bare(w);if(r>.99)return r;
float k=1.;for(int i=0;i<4&&k>r;i++){float s=i==0?.45:i==1?1.1:i==2?2.4:5.;k=min(k,bare(w+vec3(h.x*s,s*2.14,h.y*s)));}return max(r,k);}
float gWet;
#if MAPPED
uniform sampler2D uRained;float raining(vec3 w,vec3 n){float k=textureLod(uRained,vLit,0.).r;if(k>.002&&k<.998){if(gWet<0.)gWet=rained(w,n);k=gWet;}return k;} // worked out once with rained, for every place on the room's chart (charted.ts); only in the seam between wet and dry, which is finer than the chart, at the point itself
#else
float raining(vec3 w,vec3 n){if(gWet<0.)gWet=rained(w,n);return gWet;} // asked at most once for a point
#endif
#define raining(w,n) (RAINS(w)?raining(w,n):0.)
#ifdef RAIN
/** Rain on the stone itself: puddles where a floor lies a little low, rings in them, and a film that runs down whatever stands. k: how wet the rain makes it here. */
float dent(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 h=fract(sin(vec4(dot(i,vec2(12.98,78.23)),dot(i+vec2(1.,0.),vec2(12.98,78.23)),dot(i+vec2(0.,1.),vec2(12.98,78.23)),dot(i+1.,vec2(12.98,78.23))))*437.5);return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);}
float hollow(vec2 p){p=mat2(.83,.56,-.56,.83)*p;return dent(p*.45)*.60+dent(p*1.15+7.)*.29+dent(p*2.9+3.)*.11;} // how low a floor lies, without its grain: water has soft edges and no pattern
float gPool=0.,gLow=0.; // gLow: where the film is thicker; how much of a puddle stands here: water lies level, whatever the stone under it does
void running(vec3 w,vec3 n,float k,float d,inout vec3 A,inout float r,inout vec3 nd){float s=k*(.55+.45*uStorm.x);
if(n.y>.7){float q_=.8*s*smoothstep(.70,.92,n.y);r=mix(r,.13,q_);nd*=1.-.6*q_; // the whole floor stands under a thin film and mirrors softly, the puddles clearly
float lie=hollow(w.xz)+.07*uStorm.x,flat_=s*smoothstep(.965,.992,n.y),p=smoothstep(.635,.725,lie)*flat_;gPool=p;gLow=smoothstep(.38,.62,lie)*(1.-p)*flat_;A*=1.-(.30-.12*uW.z)*smoothstep(.55,.65,lie)*flat_;A*=1.-(.50-.22*uW.z)*p; // a damp dark rim, then the water
r=mix(r,.05,p);nd*=1.-.92*p;
if(d<14.){vec2 g=vec2(0.),q=w.xz*3.1;for(int i=0;i<2;i++){q=q*1.6+3.7;vec2 c=floor(q),f=fract(q)-.5;float h=fract(sin(dot(c,vec2(12.98,78.23))+float(i))*437.5),t=uTime*(1.3+h)+h*9.,e=fract(t),l=max(length(f),.001);g+=f/l*sin((l-e*.45)*55.)*exp(-abs(l-e*.45)*22.)*(1.-e)*step(fract(h*7.+floor(t)*.37),.6);}nd+=vec3(g.x,0.,g.y)*(.10+.55*p)*s*smoothstep(14.,5.,d);}}
else if(abs(n.y)<=.7){vec2 u=vec2(dot(w.xz,normalize(vec2(-n.z,n.x)+1e-4)),w.y);float f=smoothstep(.752,.795,broad(vec2(u.x*.9,u.y*.045+uTime*.035))*.65+broad(vec2(u.x*3.1,u.y*.11+uTime*.12))*.35)*min(1.,s*2.6);A*=1.-.22*f;r=mix(r,.09,f);nd*=1.-.6*f;}}
/** What wet ground outside mirrors, where no picture of a room is at hand: the way of the mirrored look is followed over the museum as it is seen from above, and meets the mountain or the cloud. */
vec3 beyond(vec3 w,vec3 d){float s=1.5,near=1.,tall=2./max(abs(uShR[1][2]),1e-6);vec3 at=w+d*50.;
for(int i=0;i<8;i++,s*=1.65){vec3 p=w+d*s,q=(uShR*vec4(p,1.)).xyz*.5+.5;if(any(lessThan(q.xy,vec2(0.)))||any(greaterThan(q.xy,vec2(1.))))break;float over=(textureLod(uMapR,q.xy,0.).r-q.z)*tall/s;if(over<near){near=over;at=p;if(over<-.03)break;}}
float rock=1.-smoothstep(-.03,.02,near);vec3 c=vec3(0.);if(rock<1.)c=skyAt(d,4.);if(rock>0.){vec3 a=mix(vec3(.235,.112,.068),vec3(.105,.068,.054),smoothstep(.35,.70,broad(vec2((at.x+at.z)*.05,at.y*.031))))*.55;
c=mix(c,a*(uSky*.8+uSunCol*(uFlare*max(dot(normalize(vec3(-d.x,.35,-d.z)),SUN_D),0.)+.35*uW.z*(1.-uFlare))),rock);}return c;}
#endif
/** One mountain, one stone: red-brown beds inside; outside what sun and rain made of them, paler and greyer on top, varnish running dark down the faces, sand where it is hollow. d: the grain of the scan about 1; st: how upright; r: how much of the old crust is left (scripts/world/kit/skin.mjs, rind). */
vec3 crusted(vec3 inner,float d,float st,float r,float ao,vec2 wall){
vec3 top=inner,bed=inner;if(st>0.){float band=broad(vec2(vW.y*.031,.5+vW.y*.0047+vW.x*.00003)),b2=broad(vec2(vW.y*.0071,.2+vW.z*.00005));bed=mix(vec3(.265,.112,.060),vec3(.43,.215,.125),smoothstep(.35,.72,band))*(.74+.5*b2);
float s=broad(vec2(wall.x*.047,wall.y*.004+.3)),s2=broad(vec2(wall.x*.19,wall.y*.009));bed=mix(bed,vec3(.070,.049,.044),smoothstep(.44,.70,s*.62+s2*.42)*.82*smoothstep(.82,.48,abs(vN.y))*smoothstep(.36,.58,broad(vec2(wall.x*.011+.6,wall.y*.006))));} // only on what stands upright, and in some places more than in others
if(st<1.){float big=broad(vW.xz*.013+.13,.013),sand=smoothstep(.46,.66,broad(vW.xz*.052,.052)*.55+big*.3+(1.-ao)*.45);top=mix(mix(vec3(.272,.184,.136),vec3(.232,.136,.093),smoothstep(.40,.70,big)),vec3(.330,.200,.126),sand*.8);}
return mix(inner,mix(top,bed,st)*d,r);}
/** White marble's veins, long, grey and mostly one way, coming and going: the line, and the shade it lies in. gap: metres between two, wide: how thick one is. */
vec2 veins(vec2 u,float gap,float wide,float k,float fw){float l=log2(float(textureSize(uRock,0).x))-6.,n=textureLod(uRock,vec3(u*vec2(.21,.33)+vec2(k,.3),6.),l).a-.64,m=textureLod(uRock,vec3(u*vec2(.9,1.1)+vec2(k,0.),6.),l-1.).a-.64;
float s=(u.y+.23*sin(u.x*1.13+k*9.+1.7*sin(u.y*.61+k))+.09*sin(u.x*3.1+2.2*sin(u.y*1.9+k*5.))+.16*n+.035*m)/gap,i=floor(s),one=fract(sin(i*12.9898+k*4.1)*437.585),d=abs(s-i-.22-.56*one)*gap;
float on=smoothstep(.52,.80,textureLod(uRock,vec3(u.x*.071+one*3.7,i*.37+k,6.),l+1.).a+.10*sin(u.x*2.3+one*40.)),w=wide*(.35+1.3*on)*max(.2,1.+2.2*m);return on*vec2((1.-smoothstep(w*.35,w+fw*1.1,d))*w/(w+fw*.35),1.-smoothstep(0.,.05,d));}
vec3 veined(vec3 A,vec2 u,float k,float fw){vec2 a=veins(mat2(.814,.581,-.581,.814)*u,.62,.0045,k,fw),b=veins(mat2(.390,.921,-.921,.390)*u,.41,.0017,k+.44,fw);A*=(1.-.40*a.x*vec3(1.,.97,.92))*(1.-.10*a.y)*(1.-.30*b.x)*(1.-.05*b.y);
float near=smoothstep(.0030,.0012,fw);if(near>0.){vec2 c=veins(mat2(.616,.788,-.788,.616)*u*3.1,.29,.0021,k+.71,fw*3.1);A*=(1.-.26*near*c.x*vec3(1.,.98,.94))*(1.-.04*near*c.y);} // within reach, others as fine as a hair
return A;}
/** Marble's crystals, a millimetre and a half across, each with a face and a shade of its own: which way it leans, and how light it is, both about nought. */
vec4 crystal(vec3 w){vec3 p=w/.0015,b=floor(p-.5);float best=9.;uvec3 won=uvec3(0u);for(int i=0;i<8;i++){vec3 c=b+vec3(float(i&1),float((i>>1)&1),float(i>>2));uvec3 h=uvec3(ivec3(c));h=h*1664525u+1013904223u;h.x+=h.y*h.z;h.y+=h.z*h.x;h.z+=h.x*h.y;h^=h>>16u;h.x+=h.y*h.z;h.y+=h.z*h.x;h.z+=h.x*h.y;
vec3 d=c+.5+(vec3(h>>8u)/16777216.-.5)*.8-p;float l=dot(d,d);if(l<best){best=l;won=h;}}return vec4(won.yzx&1023u,won.x>>22u)/511.5-1.;}
// the floor as Agra's masons laid it: slabs of two whites, a star and cross drawn in slips of black stone two fingers wide, and small lozenges
// of red and green stone at the crossings. Every slip is its own piece, a little lighter or darker than the next, and no line is quite true.
vec3 inlay(vec2 u,vec3 base,float fw){vec2 wob=(vec2(broad(u*.9,.5),broad(u.yx*.9+.4,.5))-.5)*.0022,c=fract(u*.5)-.5+wob,a=abs(c);vec2 id=floor(u*.5);float sq=max(a.x,a.y),di=(a.x+a.y)*.7071,star=min(sq,di),r=length(c);vec2 k=.5-a;float cor=(k.x+k.y)*.7071;
float w=fw*.5+.0006,vein=clamp(dot(base,vec3(.33))/.62,.35,1.25),an=floor((atan(c.y,c.x)/6.2831853+.5)*16.),one=fract(sin(dot(id,vec2(12.98,78.2))+an*37.7)*4375.5);
#define SET(d,e,col) o=mix(o,col,smoothstep(w,-w,(d)-(e)))
#define SLIP(d,e,t,col) o=mix(o,col,smoothstep(w,-w,abs((d)-(e))-(t))*min(1.,(t)/w))
vec3 slab=base*(.93+.12*fract(sin(dot(id,vec2(39.3,11.1))+step(star,.27)*7.)*917.3)),o=slab,jet=vec3(.030,.031,.033)*(.7+.9*one)*vein,red=vec3(.155,.062,.040)*(.7+.6*one)*vein,green=vec3(.040,.058,.043)*(.75+.6*one)*vein;
SET(star,.27,slab*vec3(.93,.925,.91));SLIP(star,.270,.0062,jet);SLIP(star,.247,.0016,jet);
float q=min(max(a.x,a.y),(a.x+a.y)*.7071);SET(q,.066,jet);SET(q,.060,slab*.98);SET(q,.038,red);
SET(cor,.090,jet);SET(cor,.084,slab*.96);SET(cor,.052,green);
SLIP(min(abs(c.x),abs(c.y)),0.,.0004,slab*.45);SLIP(min(k.x,k.y),0.,.0004,slab*.45);
return mix(o,base*.86,smoothstep(.10,.45,fw));}
vec3 boxed(vec3 w,vec3 r){r=mix(r,vec3(1e-4),lessThan(abs(r),vec3(1e-4)));vec3 a=(uBoxHi-w)/r,b=(uBoxLo-w)/r,m=max(a,b);float t=min(min(m.x,m.y),m.z);return w+r*t-uCubeP;}
/** A face the sun only just grazes: its carving would stand in its own shadow, not flash point by point. */
#if MAPPED
float raked(vec3 n,vec3 l){return smoothstep(0.,.14,dot(n,l));}
#else
#define raked(n,l) 1.
#endif
void main(){int M=vM;float gilt=0.,joint=0.;bool black=POLISHED==1&&IS(4)&&abs(vN.y)>.7&&inNave(vW);if(black)M=5; // the Nave's floor is polished black stone with pale veins, laid in slabs
gX=dFdx(vW);gY=dFdy(vW);float lx=length(gX),ly=length(gY),fw=max(lx,ly);gWet=-1.;gL=IS(11)||IS(10)||distance(vW,cameraPosition)>90.?-30.:log2(max(min(lx,ly),1e-6)*float(textureSize(uRock,0).x)); // the open country is read at its finest, as ever: from the Rim its sand and scrub would lie a little otherwise

// The back of the mountain's skin (engine.ts, addChunk). Through a joint one meets it from within: there it is darker than any dark corner, and as much darker again as the hour is,
// or a hair of a joint under a ceiling is a row of bright dots to an eye opened wide. Out on the rock a thin flake can show its back by accident: that is stone like its front, in the shade
vec3 within=vec3(.0004,.00024,.00016)*min(1.,dot(uSky,vec3(.3,.55,.15))*${f(1 / (0.3 * skies.day.sky[0]! + 0.55 * skies.day.sky[1]! + 0.15 * skies.day.sky[2]!))});bool back=!gl_FrontFacing;if(back&&uOnRock<.01){o=vec4(within,1.);return;}
// in a room lit point by point the light comes from its map, with the side it leans from; everywhere else from the stone's corners
const bool mapped=MAPPED==1,sheets=SHEETS==1;bool unlaid=true;vec2 cp=vW.xz-vec2(${C2.map(f).join()});float cr=length(cp),az=degrees(atan(cp.x,-cp.y)),star=length(vW.xz-vec2(${f(STAR.x)},${f(STAR.zc)}));bool reliefs=AT(8)&&cr>${f(FRIEZE.r0 - 0.7)}&&cr<${f(FRIEZE.r1 + 0.7)}&&az>${f(FRIEZE.a0)}&&az<${f(FRIEZE.a1)};float pAO=vAO;vec4 pL=vL,pT=vT,lean=vec4(0.);vec3 gT=vec3(1.,0.,0.),gB=vec3(0.,1.,0.);
#if MAPPED
unlaid=vCut.x<-.5;vec4 du=vec4(dFdx(vMap.zw),dFdy(vMap.zw));{vec4 a=texture(uLit,vec3(vLit,0.)),b=texture(uLit,vec3(vLit,1.));lean=(texture(uLit,vec3(vLit,2.))-.5)*4.;pL=vec4(a.r,a.b*sqrt(uMost.y*2.),a.a*sqrt(uMost.z*2.),b.b*sqrt(uMost.w/1.6));vec3 c=max(vec3(b.rg,1.-b.r-b.g),0.);pT=vec4(sqrt(c/max(c.r,max(c.g,c.b))),a.g*sqrt(uMost.x));pAO=b.a;}
#endif
vec3 gN=normalize(back?-vN:vN),N=gN,V=cameraPosition-vW;float dist=length(V);V/=dist;
#if SHEETS
float turns=(dot(dFdx(gN),gX)+dot(dFdy(gN),gY))/max(dot(gX,gX)+dot(gY,gY),1e-8); // how sharply the stone turns, in one over metres: above nought on an edge, below it in a fold
#endif
// (a room whose carving is laid on point by point says itself where its gold is; the hall's rule holds for its pillars)
// gold leaf laid on open-air arches four hundred monsoons ago: stone again, with a little left in the hollows
if(!sheets&&((KINDS>>9)&1)==1&&vM==9&&abs(vW.x)<${f(COURT.x + 0.6)}&&abs(vW.z)<${f(COURT.z + 1)}&&vW.y>1.6&&vW.y<34.5&&max(abs(vW.x),abs(vW.z-(${f(MONO.z)})))>1.2){M=1;gilt=1.;}
// indoors too the leaf has mostly gone from the carving; in the White Gallery the arches are left as cut marble
else if(IS(9)){if(!sheets&&vW.x<${f(MARBLE.x0)}&&vW.z>${f(MARBLE.zc - MARBLE.half - 4)}&&vW.z<${f(MARBLE.zc + MARBLE.half + 4)}){if(vW.y>.44&&(abs(vW.z-(${f(MARBLE.zc)}))>${f(MARBLE.half - 1)}||vW.x<${f(MARBLE.x1 - 1.5)}&&length(vW.xz-vec2(${f(MARBLE.domeX)},${f(MARBLE.zc)}))>4.))M=3;}
else if(length(vW.xz-${HC})<${f(HALL.r)}){if(vW.y>3.&&abs(vW.x)>1.9){M=1;gilt=1.;}}
else if(!sheets&&(reliefs||vW.y<5.&&star>${f(STAR.r - 1.3)}&&star<${f(STAR.r + 1)})){M=1;gilt=1.;}}
vec4 K=LOOK[M];vec3 T=pT.rgb*pT.rgb;T=mix(vec3(dot(T,vec3(.3,.55,.15))),T,.62);vec4 L=pL*pL;float open=L.x,bsky=pT.a*pT.a;
#if MAPPED
gT=normalize(vTan-gN*dot(vTan,gN)+vec3(1e-6));gB=cross(gN,gT);
#endif
Rock R;vec3 A;float relief=K.z,gloss=0.;
vec2 wall=vec2(vW.x+vW.z,vW.y);float up=N.y;float m1=broad(vW.xz*.019+wall.yx*.011,.019),m2=broad(vec2(wall.x*.0061,wall.y*.013)+.31,.0061);
// Each pixel is one stone, with at most one other laid over it. Both are named first and looked up once here: written out in
// every branch instead, the lookup is compiled a dozen times over, and Windows keeps the visitor waiting for each copy.
bool land=!sheets&&(IS(11)||IS(10)),on;float afar=land?smoothstep(50.,180.,dist):0.;vec3 bedW=vW;if(land)bedW.y+=smoothstep(150.,420.,length(vW.xz))*(26.*(broad(vW.xz*.0011)-.5)+9.*(broad(vW.zx*.0043+.3)-.5)); // far off the beds dip and swell
int oL=1;float oS=.31,oD=dist,ow=0.;on=false;
if(land){ow=(.90-N.y)*3.4+(m1-.47)*2.3+(broad(vW.zx*.0023+.7)-.5)*1.3;on=ow>-.9;oL=0;oS=.15;oD=dist*.65;}
else if(!sheets&&IS(0)){ow=smoothstep(LITE==1?.50:.42,LITE==1?.60:.66,m1*.7+m2*.35);on=ow>0.;}
else if(IS(1)||IS(7)||IS(6)||IS(12)||IS(2)&&vW.z>${f(HALL.z0)}){ow=smoothstep(LITE==1?.57:.50,LITE==1?.67:.72,m1*.65+m2*.45+(1.-pAO)*.25);on=ow>0.;oL=IS(6)?6:1;oS=.37;}
if(!sheets&&IS(1)&&vW.y>40.){K.x*=3.4;relief*=mix(.34,.18,smoothstep(.5,.9,N.y));oS=1.2;} // on the Rim one leans on it: a fine sandstone, and its tops rubbed smooth by hands and sand
bool path=AT(512)&&${PATH};bool flags=IS(4)&&(sheets||vW.y>30.);if(flags){K.x=.71;K.w=1.;} // slabs that are carved or laid one by one: the scan of a pavement has joints of its own, so they are cut from a stone without any, in the pavement's colour
bool hid=land&&ow>1.08;/* a face so steep shows nothing of what lies on level ground (st, below, is one whatever the two scans say): it is not looked up */R=Rock(vec3(0.),0.,vec3(0.),0.,0.);if(!hid)R=rockLod(vW,N,land?7:flags?2:LAY[M],land?.5:K.x,land||K.w>.5,land||K.w>.5?dist:0.);if(flags)R.c*=vec3(.616,1.,1.178);Rock over=R;if(on)over=rockLod(bedW,N,oL,oS,true,oD);
if(on&&afar>0.)over=lerp(over,rockLod(bedW+vec3(37.,11.3,19.),N,oL,oS*.437,true,oD),.55*afar); // the scan's own beds come again every few metres: far off, where one sees many at once, a second size of them lies in between
if(land){ // country rock: scree and desert floor where it lies flat, banded cliff where it stands
float st=hid?1.:on?smoothstep(-.12,.18,ow+(over.h-R.h)*.9):0.,grain=mix(pow(dot(R.c,vec3(.3,.55,.15))/.222,.85),pow(dot(over.c,vec3(.3,.55,.15))/.118,.8),st);R=lerp(R,over,st);
grain=mix(clamp(grain,.35,1.9),1.,.5*afar*st);A=crusted(vec3(.300,.136,.080)*grain*(.80+.42*m2),grain,st,smoothstep(.12,.88,vRind+(R.h-.5)*.45),pAO,wall);
float sh=broad(vW.xz*.11)*broad(vW.zx*.37+.4);float veg=smoothstep(.36,.44,sh)*(1.-st)*smoothstep(140.,320.,length(vW.xz));A=mix(A,vec3(.045,.055,.026),veg*.75);
}else{A=R.c*K.y;
if(!sheets&&IS(0)){if(on){R=lerp(R,over,ow);A=mix(A,over.c*1.25,ow);}}
else if(IS(1)||IS(7)||IS(6)||IS(12)||IS(2)&&vW.z>${f(HALL.z0)}){if(on){over.c*=IS(6)?.8:IS(2)?.7:1.15;R=lerp(R,over,ow*.45);A=mix(A,over.c,ow*.45);}A*=.80+.42*m2;}
if(!sheets&&IS(0))A=mix(vec3(dot(A,vec3(.3,.55,.15))),A,.68)*mix(vec3(1.),mix(vec3(1.08,.95,.88),vec3(.86,.97,1.08),broad(vec2(vW.y*.045+m1*.09,.7))),.7)*(.72+.6*m2);
bool old6=IS(6)&&length(vW.xz-vec2(0.,${f(WELL.zc)}))<${f(WELL.r1 + 6)}; // the well's stone has stood there longest: quieter, and greyer where people walk
if(IS(6))A=mix(vec3(dot(A,vec3(.3,.55,.15))),A,old6?mix(.4,.16,smoothstep(.75,.95,N.y)*smoothstep(.30,.62,m1*.5+pAO*.35)):.6)*vec3(1.32,1.18,1.02)*(old6?.8:1.);
#if SHEETS
bool raw=vCut.x>-.5||!old6; // no blocks are drawn over a sheet of carving: a dressed wall has joints of its own, and pilasters, mouldings and figures are cut from one piece
#else
const bool raw=false;
#endif
if((IS(12)||IS(6))&&!raw&&abs(N.y)<.6){ // squared blocks, each from its own bed, with worn open joints
float cy=vW.y/.62,row=floor(cy),len=1.25+.5*fract(sin(row*17.3)*43.7),cx=(vW.x+vW.z)/len+fract(sin(row*91.7)*437.5)*7.;float id=fract(sin(row*12.9+floor(cx)*78.2)*437.58);vec2 e=vec2(min(fract(cx),1.-fract(cx))*len,min(fract(cy),1.-fract(cy))*.62);float d=min(e.x,e.y)+(R.h-.5)*.014,near=smoothstep(.10,.012,fw);
float jn=(1.-smoothstep(.0015,.008+fw,d))*clamp(.009/max(fw,.001),.2,1.)*mix(.45,1.,smoothstep(.35,.6,m1)); // a finger's breadth, here and there filled with dust
A*=(old6?.70+.56*id:mix(1.,.74+.46*id,.8))*mix(vec3(1.),mix(vec3(1.07,.96,.90),vec3(.95,1.,1.04),fract(id*7.1)),.8);A*=1.-.62*jn*near;R.ao*=1.-.6*jn*near;float ed=(1.-smoothstep(.0,.035,d))*near;R.nd+=(e.y<e.x?vec3(0.,fract(cy)<.5?-1.:1.,0.):(fract(cx)<.5?-1.:1.)*vec3(abs(gN.z),0.,abs(gN.x)))*ed*.45;}
if(IS(2)||IS(4))A*=.75+.5*m1;
if(path){ // the old path in the Cleft: slabs from the same hills, greyer than the rock but no colour of their own, their grain worn open, and the wind's sand lying on them in ragged tongues
float g=dot(A,vec3(.3,.55,.15)),worn=broad(vW.xz*2.3,2.3)*.6+broad(vW.zx*6.1+.3,6.1)*.4;A=vec3(1.52,.90,.62)*g*(.35+1.3*R.h)*(.62+.76*worn);A=mix(A,vec3(.29,.165,.105)*(.7+.6*R.h),.85*smoothstep(.36,.56,broad(vW.xz*.9+3.,.9)*.65+broad(vW.zx*3.7,3.7)*.35+(.5-R.h)*.25));}
if(!sheets&&IS(2)&&AT(256)&&star<${f(STAR.r + 0.3)}&&vW.y>5.)A=vec3(.030,.062,.20)*(.55+.9*R.h)*(.7+.6*m2); // the Star Chamber's sky, in lapis
if(M<3||IS(6)||IS(7)||IS(12)){ // rain has run down these walls for centuries
float ex=AT(256)&&star<${f(STAR.r + 0.3)}||reliefs?0.:smoothstep(.02,.22,open)*smoothstep(.55,.15,abs(N.y));float wash=1.;
#if MAPPED
if(ex>0.){wash=raining(vW,gN);if(wash<=0.)ex=0.;} // mostly one look here, so it is asked first: where no rain comes the streaks need not be looked up
#endif
if(ex>0.){float s=broad(vec2(wall.x*.21,wall.y*.012+.3),.05),s2=broad(vec2(wall.x*.63,wall.y*.02),.11);ex*=smoothstep(.46,.76,s*.7+s2*.35);if(ex>.01)A*=mix(vec3(1.),vec3(.42,.42,.44),ex*(mapped?wash:raining(vW,gN))*.85);}
A=mix(A,A*.5+vec3(.115,.088,.062)*.6,smoothstep(.75,1.,N.y)*.35);A*=mix(mapped?.92:.70,1.,smoothstep(.15,.75,pAO));}}
if(RIND==1&&vRind>.004&&(IS(0)||IS(12))){float left=smoothstep(.12,.88,vRind+(R.h-.5)*.45);if(left>0.){float d=clamp(pow(dot(R.c,vec3(.3,.55,.15))/.12,.85),.35,1.9);A=crusted(A,d*mix(.8,1.,pAO),smoothstep(.86,.62,N.y),left,pAO,wall);}} // a wall under the open sky, near its upper edge
#if SHEETS
bool slab=(CUTS&2)!=0&&vCut.x>21.5&&vCut.x<22.5,inlaid=IS(8)&&(CUTS&1)!=0&&vCut.x>-.5&&vCut.x<21.5&&length(vW.xz-${HC})>${f(HALL.r + 0.4)}; // the pale band of the Hall is laid in worn slabs: its sheet holds their relief, not flowers
#else
const bool slab=false,inlaid=false;
#endif
bool rimline=IS(8)&&!inlaid&&abs(gN.y)>.9&&abs(vW.y)<.05&&(${LINED}); // a line in the floor is marble let into the stone, not a strip out of the Agra floor
if(IS(3)||IS(8)){float l=dot(A,vec3(.3,.55,.15));A*=pow(.84/max(l,.12),mix(.72,.95,smoothstep(3.5,1.2,dist)));A=min(mix(vec3(dot(A,vec3(.3,.55,.15))),A,.38)*vec3(1.02,1.,.965),vec3(.86)); // the scan's dark blots would look like mould on a wall: they stay as a breath, within reach not even that, and the veins are drawn
if(IS(3)&&!slab||inlaid||rimline)A=veined(A,vW.xz+vec2(vW.y,-vW.y)*.7,.37,fw);}
if(rimline){ // strips as long as a mason's arm, each of its own white, trodden and warmed by the dust of the place
vec2 q=vW.xz-${CHANNEL.mid},h=${CHANNEL.half};bool on=abs(q.x)<h.x+1.&&abs(q.y)<h.y+1.;float al=(on?(abs(q.y)>h.y?q.x:q.y):vW.x*.8+vW.z*.6)/1.15,id=floor(al),one=fract(sin(id*12.9898+(q.y>0.?.37:4.1))*437.585),d=min(fract(al),1.-fract(al))*1.15;
A*=(.66+.16*one)*mix(vec3(1.05,1.,.92),vec3(1.,.985,.95),fract(one*7.1))*(.86+.28*broad(vW.xz*.7));if(on)A*=1.-.5*(1.-smoothstep(.0008,.0016+fw,d))*clamp(.0024/max(fw,.001),.15,1.);}
else if(IS(8)&&abs(N.y)>.7){vec2 iu=vW.xz*.55;A=inlay(iu,A,fw*.55);}
float cut=0.,gem=0.,leaf=0.;vec3 cutN=vec3(0.); // gem: coloured stone let into the marble; leaf: gold among it
#if SHEETS
if(IS(1)){A*=1.02+.18*vCut.z;A=mix(A,A*mix(vec3(1.10,.94,.84),vec3(.93,1.02,1.08),fract(vCut.z*7.3)),.6); // every pillar is its own block from the quarry
vec2 hp=vW.xz-${HC};float hr=length(hp);
if(vCut.x<-.5&&vCut.z<.001&&abs(gN.y)<.35&&hr<${f(HALL.r + 0.3)}){ // the walls are laid in courses, each block a little its own colour, the joints fine and rubbed: along the round, or on a side face outwards
vec2 hu=hp/max(hr,1e-3);bool round_=abs(dot(gN.xz,hu))>.7;vec2 way=round_?vec2(-hu.y,hu.x):hu;float al=round_?atan(hp.x,hp.y)*${f(-HALL.r)}:hr,cy=vW.y/.94,row=floor(cy),len=1.9+.7*fract(sin(row*17.3)*43.7),cx=al/len+fract(sin(row*91.7)*437.5)*7.;float id=fract(sin(row*12.9+floor(cx)*78.2)*437.58);vec2 e=vec2(min(fract(cx),1.-fract(cx))*len,min(fract(cy),1.-fract(cy))*.94);float d=min(e.x,e.y)+(R.h-.5)*.006,near=smoothstep(.06,.008,fw),jn=1.-smoothstep(.0015,.005+fw,d);
A*=.86+.26*id;A*=1.-.62*jn*near;float ed=(1.-smoothstep(0.,.014,d))*smoothstep(0.,.002+fw,min(e.x,e.y))*near; // the two rounded edges meet softly in the joint
R.nd+=(e.y<e.x?vec3(0.,fract(cy)<.5?-1.:1.,0.):(fract(cx)<.5?-1.:1.)*vec3(way.x,0.,way.y))*ed*.55;}
if(dist<5.){Rock g=rock(vW+3.7,gN,LAY[1],K.x*4.6,false);float k=smoothstep(5.,2.,dist);R.nd+=g.nd*.55*k;A*=mix(1.,.72+.56*g.h,k*.7);}} // the grain itself, for a face within reach
if(inlaid){if(vMap.w>0.&&vMap.w<1.){vec4 s=textureGrad(uCut,vec3(vMap.z,1.-vMap.w,vCut.x),vec2(du.x,-du.y),vec2(du.z,-du.w)); // scripts/world/inlay.py: the root of the stone's colour, and how far it is to the marble, so that the edge stays sharp however near one comes
gem=clamp((s.a-.5)/clamp(fw*85.,.02,1.)+.5,0.,1.);float wide=max(1.,.009/max(max(length(du.xz),length(du.yw)),1e-5));vec3 g=s.rgb*s.rgb,d=textureGrad(uCut,vec3(vMap.z,1.-vMap.w,vCut.x),vec2(du.x,-du.y)*wide,vec2(du.z,-du.w)*wide).rgb;g=mix(g,d*d,g.r>.6?0.:.24); // a little of the light goes through the thin stones and comes out beside
leaf=gem*smoothstep(.60,.72,g.r)*smoothstep(.30,.20,g.b);A=mix(A,g*mix(.86+.28*R.h,1.,leaf),gem);A=mix(A,A*.45,leaf);}}
else if((CUTS&1)!=0&&vCut.x>-.5&&vCut.x<21.5&&vMap.w>-.02&&vMap.w<1.02){vec4 s=textureGrad(uCut,vec3(vMap.z,1.-vMap.w,vCut.x),vec2(du.x,-du.y),vec2(du.z,-du.w));
// which way the carving leans is read an octave coarser than how deep it lies: a chisel's edge a pixel wide would flash as the head turns
// a polished floor hardly leans, and what tells there are its joints: the second look goes wide instead, and what lies deeper than the stone around it is a joint
vec4 s2=black?textureGrad(uCut,vec3(vMap.z,1.-vMap.w,vCut.x),vec2(du.x,-du.y)+vec2(.05,0.),vec2(du.z,-du.w)+vec2(0.,.05)):textureGrad(uCut,vec3(vMap.z,1.-vMap.w,vCut.x),vec2(du.x,-du.y)*2.,vec2(du.z,-du.w)*2.);
vec2 n=black?(s.rg*2.-1.)*.6:s2.rg*2.-1.;float in_=smoothstep(-.02,.0,vMap.w)*smoothstep(1.02,1.,vMap.w);if(black){joint=smoothstep(.06,.28,s2.a-s.a)*in_;A*=1.-.3*joint;}cutN=(gT*n.x+gB*vCut.y*n.y)/max(.45,sqrt(max(0.,1.-dot(n,n))))*in_;R.ao*=mix(1.,.30+.70*s.a,in_);
A*=mix(1.,mix(.90,1.06,smoothstep(.15,.8,s.a)),in_);A=mix(A,A*1.10+.008,smoothstep(.70,.86,s.b)*in_*.6);} // dust lies in the hollows, hands have paled what stands proud
else if(slab){ // a slab laid by itself: _map.zw is its number and the place on it from edge to edge; how large it is follows from how fast that runs over the picture
float id=floor(vMap.z);vec2 s=clamp(vec2((fract(vMap.z)-.05)/.9,vMap.w),0.,1.),size=vec2(abs(du.x)>abs(du.z)?dot(gX,gT)/du.x:dot(gY,gT)/du.z,abs(du.y)>abs(du.w)?dot(gX,gB)/du.y:dot(gY,gB)/du.w)*vec2(.9,1.);
vec2 e=min(s,1.-s)*abs(size);float d=min(e.x,e.y),one=fract(sin(id*12.9898+.37)*437.585),near=smoothstep(.03,.004,fw),jn=1.-smoothstep(.0007,.0012+fw,d);
A*=.93+.13*one;A=mix(A,A*mix(vec3(1.03,.99,.95),vec3(.97,1.,1.03),fract(one*7.1)),.7);A*=1.-.55*jn*near;
A=veined(A,(vW.xz+vec2(vW.y,-vW.y)*.7)*mat2(cos(one),-sin(one),sin(one),cos(one))+one*17.,one,fw);} // its veins are its own and end at the joint
else if((CUTS&4)!=0&&vCut.x>22.5){ // tool marks, along the way the stone's tangent points: below .5 the flat chisel's strokes, above it the pick's pits and the bright faces where a wedge split the bed; above 1.5 no tool but red ochre
if(vMap.w>1.5)A=mix(A,vec3(.20,.038,.018)*(.75+.5*R.h),.88); // a line drawn in red ochre
else if(vMap.w>1.){vec2 q=vec2(dot(vW,gT),dot(vW,gB));A=vec3(.188,.098,.05)*(.55+.55*R.h+.5*broad(vec2(q.x*.11,q.y*2.3),.5));} // the ribs of the Nave's vault, cut after beams of teak: a darker, warmer bed, its grain along the rib
else if(vMap.w>.5&&vMap.w<.99){ // the claw chisel's teeth, five millimetres apart: planes laid slantwise through the figure, so that its lines go round thigh and arm, and where the mason turned round the one set crosses the other; towards .97 rubbed smooth
vec3 side=vec3(${QUARRY.side.map(f).join(',0.,')}),out_=vec3(${QUARRY.out.map(f).join(',0.,')});float k=smoothstep(.0030,.0010,fw)*smoothstep(.95,.80,vMap.w),turn=broad(vec2(dot(vW,side)*1.9,vW.y*1.6),1.6),deep=0.,wave=k>0.?.35*broad(vW.xy*2.3,2.3):0.;if(k>0.)
for(int e=0;e<2;e++){vec3 d=e==0?normalize(vec3(0.,.86,0.)+side*.42+out_*.55):normalize(vec3(0.,.62,0.)-side*.74+out_*.35);float on=e==0?smoothstep(.56,.49,turn):smoothstep(.45,.52,turn),t=dot(vW,d),l=t/.0052+wave,row=on<=0.?0.:broad(vec2(dot(vW,cross(d,out_))*5.,floor(l)*.37)),w=abs(fract(l)-.5)*2.,bite=on*smoothstep(.30,.46,row);cutN+=(d-gN*dot(d,gN))*(fract(l)<.5?-1.:1.)*.52*k*bite*smoothstep(.12,.6,w);deep=max(deep,bite*(1.-w));}
A*=1.-.17*deep*k;A*=mix(1.05,1.,smoothstep(.95,.80,vMap.w));}
else{vec2 q=vec2(dot(vW,gT),dot(vW,gB));float k=smoothstep(.012,.002,fw);if(k>0.){if(vMap.w<.5){float row=floor(q.y/.085),l=q.x/.014+broad(q*.6,.6)*3.+fract(sin(row*17.3)*43.7)*9.,w=abs(fract(l)-.5)*2.,end=smoothstep(0.,.12,abs(fract(q.y/.085)-.5)*2.);cutN=gT*(fract(l)<.5?-1.:1.)*.20*k*smoothstep(.05,.5,w)*(1.-.5*end);A*=1.-.10*k*(1.-w);}
else{vec2 c=q/vec2(.055,.042),i=floor(c),j=vec2(fract(sin(dot(i,vec2(12.98,78.2)))*437.5),fract(sin(dot(i,vec2(39.3,11.1)))*917.3)),p=fract(c)-.5-(j-.5)*.5;float r=length(p*vec2(1.,.7)),deep=smoothstep(.34,.08,r)*step(.25,j.x);cutN=-(gT*p.x+gB*p.y)*deep*1.1*k;A*=1.+k*(.22*deep-.05);R.ao*=1.-.25*deep*k;}}}}
if(IS(1)&&inNave(vW)&&!(vCut.x>22.5&&vMap.w>1.)){ // the oldest hall was painted once: what is left of a wash of ochre, whole in hollows and high up, gone from every edge and from as far as hands reach; the foot of its walls dark from shoulders, the upper stone brown from the lamps
vec2 q=vec2(vW.x+vW.z,vW.y+vW.x*.31);float hi=smoothstep(1.2,3.4,vW.y),bend=clamp(turns/26.,-1.,1.)*smoothstep(.012,.004,fw), // how sharply the stone turns: above nought on an edge, below it in a fold
near=smoothstep(.006,.0015,fw),fine=smoothstep(.03,.008,fw),hollow=clamp(1.15*(1.-R.ao)+.55*(1.-pAO)-.16,0.,.75);
float f1=0.,f2=0.;if(fine>0.)f1=broad(q*8.3+5.2,8.3);if(near>0.)f2=broad(q*23.+2.9,23.); // from far off these count for nothing, and are not looked up
float cover=.62*(broad(q*.19,.19)-.5)+.34*(broad(q*.83+3.1,.83)-.5)+.34*(broad(q*3.1+1.7,3.1)-.5)+.36*(f1-.5)*fine+.34*(f2-.5)*near+.16*(.5-R.h)+.95*hollow-.42*bend+.46*hi+.30*(vCut.z>.001?fract(vCut.z*11.3)-.5:0.)-.30,
crack=near>0.&&cover<.20?near*smoothstep(.010,.004,abs(broad(q*5.3+9.1,5.3)-.5)*.35)*smoothstep(.20,.05,cover):0.,paint=smoothstep(-.012-3.*fw,.012+3.*fw,cover)*(1.-.8*crack)*(gN.y>.6?.25:gN.y<-.6?.5:1.); // paint goes in flakes: first from edges and from where hands and shoulders pass, last from hollows, folds and the ground of the carving; no two pillars have kept the same share of it, and overhead it is quieter
A=mix(A,vec3(.355,.180,.066)*(.72+.56*R.h),.5*paint);
float sill=vW.y-4.69;if(abs(sill)<.14&&(vCut.x<-.5||vCut.x>22.5)&&abs(gN.z)>.9&&abs(abs(vW.z-(${f(NAVE.zc)}))-${f(NAVE.half)})<.05){ // drawn, after no one pattern: under the string course of the aisles, where nothing touches the wall, a trace of a painted creeper between two lines
float a=vW.x/.44*6.28318,wave=abs(sill-.05*sin(a))-.006,half_=floor(a/3.14159)+.5,leaf_=length(vec2((a-half_*3.14159)*.07,sill+.022*(fract(half_*.5+.25)<.5?1.:-1.)))-.026,line_=abs(abs(sill)-.105)-.006,ink=min(min(wave,leaf_),line_);
float left=smoothstep(.50,.60,broad(vec2(vW.x*.13+7.3,vW.z),.13)*.8+.35*broad(q*1.7,1.7)-.30*(R.h-.5)-.06);A=mix(A,vec3(.215,.058,.032)*(.7+.6*R.h),.5*left*smoothstep(fw,-fw,ink));}
vec3 worn=mix(vec3(1.),vec3(.52,.47,.43),gN.y<.75&&vW.y<1.96?smoothstep(1.5,.2,vW.y+.9*broad(q*.4,.4)-.45)*(.55+.45*R.h):0.),smoke=mix(vec3(1.),vec3(.50,.44,.38),(vW.y>3.59?smoothstep(5.,11.5,vW.y+2.8*broad(q*.13,.13)-1.4):0.)*(.75+.25*max(0.,-gN.y)));A*=worn*worn*smoke*smoke;}
#endif
if((IS(3)||IS(8))&&fw<.0011){vec4 c=crystal(vW);float k=smoothstep(.0011,.0004,fw)*(1.-gem);A*=1.+.075*k*c.w;R.nd+=c.xyz*.22*k;}
// the great panels, each after one sculpture (scripts/world/reliefs.py): the mesh gives the masses, the sheet the chisel's last inch. Seven stand on the gallery's inner wall and nine on its outer (PANELS)
if(reliefs&&IS(1)&&unlaid&&vW.y>${f(FRIEZE.panel[1] + 0.004)}&&vW.y<${f(FRIEZE.panel[2] - 0.004)}){float b=floor((az-${f(FRIEZE.a0)})/${f(BAY)}),mid=radians(${f(FRIEZE.a0)}+${f(BAY)}*(b+.5));bool inner=cr<${f((FRIEZE.r0 + FRIEZE.r1) / 2)};vec2 u=vec2(sin(mid),-cos(mid));
float off=dot(cp,vec2(cos(mid),sin(mid))),flat_=dot(cp,u)-(inner?${f(FRIEZE.r0 * CHORD)}:${f(FRIEZE.r1 * CHORD)});int k=int(b)+(inner?(b>7.5?-2:-1):${PANELS.filter((p) => p.inner).length});
if(abs(off)<${f(FRIEZE.panel[0] - 0.004)}&&abs(flat_)<.6&&(!inner||b>.5&&b!=7.)){vec2 o2=inner?u:-u;N=vec3(o2.x,0.,o2.y);vec3 t=vec3(N.z,0.,-N.x);float e=float(k%4),tall=${f((FRIEZE.panel[0] * 2) / (FRIEZE.panel[2] - FRIEZE.panel[1]))},wide=${f(FRIEZE.panel[0] * 4)};
vec3 at=vec3((mod(e,2.)+(inner?-off:off)/${f(FRIEZE.panel[0] * 2)}+.5)*.5,(floor(e*.5)+1.-(vW.y-${f(FRIEZE.panel[1])})/${f(FRIEZE.panel[2] - FRIEZE.panel[1])})*.5,float(k/4));vec2 dx=vec2(dot(gX,t),-gX.y*tall)/wide,dy=vec2(dot(gY,t),-gY.y*tall)/wide;vec4 s=textureGrad(uPanel,at,dx,dy);vec2 n=s.rg*2.-1.;
cut=1.;cutN=(t*n.x+vec3(0.,1.,0.)*n.y)/max(.3,sqrt(max(0.,1.-dot(n,n))));A*=mix(.66,1.14,smoothstep(.0,.55,s.b));A=mix(A,A*vec3(.84,.80,.78),(1.-smoothstep(.0,.3,s.b))*.5);R.nd*=.45;
// the gallery is lit from the slot in its roof: what turns up and outward catches it, and what lies deeper than its surroundings loses it
vec3 pn=normalize(N+cutN),pl=normalize(vec3(N.x*.60,.80,N.z*.60));float deep=s.b-textureLod(uPanel,at,5.).b;R.ao*=clamp(mix(1.,max(dot(pn,pl),0.)/.60,.85),.22,1.75)*clamp(1.+deep*4.5,.35,1.3);}}
if(gilt>0.){float g=smoothstep(.50,.66,broad(vW.xy*.31+vW.zy*.23,.31)*.6+R.h*.45);A=mix(A,vec3(.30,.19,.075)*(.7+.5*R.h),g*.55);R.r=mix(R.r,.42,g*.6);}
bool old=!sheets&&IS(3)&&open>.02&&vW.y>20.&&raining(vW,gN)>.5;if(old){float s=broad(vec2(vW.x+vW.z,vW.y*.16)*.17,.068),d=broad(vW.xz*.09+vW.y*.05,.09);A*=mix(vec3(.80,.77,.71),vec3(.34,.33,.31),clamp(smoothstep(.42,.74,s*.7+d*.4)*(1.25-.5*N.y),0.,1.));} // old marble under open sky is never white
if(sheets&&IS(3)&&N.y>.7){float yard=smoothstep(.22,.40,open);if(yard>0.)yard*=raining(vW,gN);if(yard>0.)A*=mix(vec3(1.),mix(vec3(.74,.70,.63),vec3(.47,.44,.385),smoothstep(.42,.70,broad(vW.xz*.043,.043)*.6+broad(vW.xz*.21,.21)*.4)),yard);} // nor is a floor of it in a courtyard: rain, dust and feet have been over it
float rough=clamp(R.r,.05,1.);
if(old)rough=.85;else if(IS(3))rough=mix(.34,.55,m1)*(.7+.6*R.r);else if(rimline)rough=mix(.38,.6,m1)*(.7+.6*R.r);else if(IS(8)||IS(5))rough=.09+.16*m1+.10*R.r;else if(IS(4))rough=path?clamp(.55+.5*R.r,.7,1.):clamp(R.r*.8,.2,1.);else if(IS(9))rough=.30+.25*R.h+.2*m1;
bool worked=AT(1024)&&vW.y<${f(TOWER.y1)}&&length(vW.xz-vec2(${TOWER.c.map(f).join()}))<${f(TOWER.r + 0.25)};if(worked)rough=max(rough,.62+.25*R.r); // the turning stair in the tower was left as the pick left it, and is dry: polished or wet, each of its narrow faces would be a mirror of its own
float trodden=0.;
// the middle of the market street, rubbed smooth by those who walk it
if(IS(4)&&gN.y>.7){vec2 q=vW.xz-vec2(${MARKET.c.map(f).join()});float out_=dot(q,vec2(${MARKET.out.map(f).join()})),off=abs(dot(q,vec2(${MARKET.side.map(f).join()}))),way=AT(32)&&off<2.16&&out_>=${f(SIDE.x0 - 1)}&&out_<=${f(SIDE.x1)}?smoothstep(1.9,1.1,off+.5*broad(vW.xz*.7,.7)-.25):0.;rough=mix(rough,rough*.5+.03,way);trodden=way;R.nd*=1.-.5*way;}
if(IS(4)&&gN.y>.7&&inNave(vW)){float mid=abs(vW.z-(${f(NAVE.zc)})),way=mid>2.91?0.:smoothstep(2.6,1.,mid+.6*broad(vW.xz*.7,.7)-.3);rough=mix(min(1.,rough*1.2+.08),rough*.6+.04,way);trodden=max(trodden,way);R.nd*=1.-.4*way;} // feet have polished the middle of the Nave
if(AT(64)&&IS(1)&&gN.y>.9&&vW.y>-.03&&vW.y<.01){vec2 q=vW.xz-vec2(${QUARRY.c.map(f).join()});float out_=dot(q,vec2(${QUARRY.out.map(f).join()})),off=abs(dot(q,vec2(${QUARRY.side.map(f).join()})));if(out_>${f(SIDE.x0 - 0.7)}&&out_<91.&&off<10.5){float b=broad(vW.xz*.31,.31),near=9.;${STATIONS.filter((s) => s.zone === 'workshop' && s.kind === 'making').map((s) => `near=min(near,distance(vW.xz,vec2(${f(s.x)},${f(s.z)})));`).join('')}float walk=smoothstep(3.,1.1,off+1.2*b-.6)*smoothstep(1.7,2.8,near),dusty=clamp((1.-walk)*.35+.75*smoothstep(4.4,1.7,near+1.6*b-.8),0.,1.)*(.45+1.1*broad(vW.xz*.9,.9));A=mix(A*mix(1.,.74,walk),vec3(.40,.345,.27)*(.7+.6*R.h),clamp(.7*dusty,0.,.8));}} // the Workshop's floor: dark where people walk, pale with the dust of the stone round every place of work and thinner towards the walls
if(AT(128)&&IS(1)&&gN.y>.72&&vW.y>${f(RIM.y + 0.35)}&&vW.y<${f(RIM.y + 1.2)})rough=mix(rough,min(rough,.44),smoothstep(.72,.95,gN.y)*smoothstep(.30,.62,broad(vW.xz*.8,.8))); // the terrace's coping, where every hand lies: rubbed to a dull shine, here more, there less
if(inlaid)rough=mix(mix(.34,.55,m1)*(.7+.6*R.r),mix(.13+.08*R.h,.26,leaf),gem); // the stones take a higher polish than the marble
if(AT(16)&&IS(6)&&gN.y<.7&&gN.y>-.97&&vW.y<-.02&&cr<${f(WELL.pit)}&&(cp.y<0.||abs(cp.x)>${f(WELL.stair + 0.25)})){ // the risers and the sides of the crossing stairs are darker and warmer than the terrace walls behind them, as stone that many have touched and that dries last; the edge of every tread keeps the wall's tone. From the terraces each pair stands out as a stepped pyramid by it
float t=floor(-vW.y/${f(WELL.tierH)}),r=${f(WELL.pit)}-${f(WELL.inset)}*t,a=(r-abs(cp.x)-abs(cp.y))*.70711,b=r*.70711-max(abs(cp.x),abs(cp.y)),d=max(a,b); // a tier is two squares laid crosswise: so far the spot stands out from its wall
vec2 n=a>b?sign(cp)*.70711:abs(cp.x)>abs(cp.y)?vec2(1.,0.):vec2(0.,1.);float along=abs(dot(gN.xz,n)),flight=step(d,${f(FLIGHT.deep + 0.15)})*max(step(.6,d),step(along,.6)*smoothstep(.10,.16,d)),h=${f(WELL.tierH / FLIGHT.risers)},w=max(.004,fw*.5),edge=mix(1.-smoothstep(.07-w,.07+w,mod(mod(-vW.y,${f(WELL.tierH)}),h)),.07/h,smoothstep(.06,.16,fw));
float ax=abs(cp.x);if(cp.y>0.&&(t<1.5&&ax<6.95&&cp.y>18.2&&(along>.6||(ax-cp.y)*.70711<2.8*t-15.4)||t>1.5&&t<2.5&&ax>6.3&&ax<10.9&&cp.y>14.2&&(along>.6||ax<6.6)))edge=.07/h; // the blocks beside the great stair, with niches and a creeper, have plain walls without courses: there it is one even tone
A*=mix(vec3(1.),vec3(.66,.58,.48),flight*(1.-edge)*smoothstep(.7,.5,gN.y)*smoothstep(-.97,-.87,gN.y));} // the slanted underside of a moulding belongs to its face: cut off at one tilt, the tone ended in the middle of its triangles, in hard patches
if(AT(16)&&(IS(6)||IS(2))&&gN.y>.7&&vW.y<-.1&&cr<${f(WELL.pit)}){float q=mod(-vW.y,${f(WELL.tierH)});float tread=smoothstep(.05,.10,min(q,${f(WELL.tierH)}-q));A=mix(A,A*vec3(1.26,1.24,1.18),tread);rough=mix(rough,rough*.9,tread);} // feet have worn the treads of the Descent paler than their risers and than the terraces between them: so its stairs are read from across the water
#ifdef RAIN
float wild=IS(10)||IS(11)?1.-smoothstep(.965,.992,gN.y):0.; // the mountain's own rough rock, not its level ground: wet it is dark, and only dully bright
float wet=wetness(vW),foot=splashed(vW),rw=0.;if(IS(11))wet=uSoak;else if(uSoak>.0){float k=uSoak*smoothstep(.02,.13,open)*(.3+.7*max(gN.y,0.));if(k>wet){rw=k*(IS(10)&&vW.z<${f(C1[1] + RING.r1 + 0.4)}?1.:raining(vW,gN));wet=max(wet,rw);}}if(worked)wet=rw=0.;if(wet>0.){bool hills=IS(10)||IS(11)||vW.z>${f(C1[1] + RING.r1 + 0.4)}&&vW.y<30.;wet=max(wet*(hills?.84+.16*broad(vW.xz*.05,.05):.55+.45*broad(vW.xz*.05,.05)),foot);float rain_=IS(11)?1.:step(.001,rw);
if(hills){if(IS(6))A=mix(A,vec3(1.52,.86,.56)*dot(A,vec3(.3,.55,.15))*.75,.8*wet*rain_); /* red silt washes over the pale slabs of the path: dry they are a pattern in it, wet they would be sheets of water with straight sides */A*=1.-.34*(1.-.5*uW.z)*wet*rain_*smoothstep(.75,.35,abs(gN.y))*smoothstep(.44,.66,broad(vec2((vW.x+vW.z)*.42,vW.y*.028)));} // dark streaks where water runs down
A*=mix(vec3(1.),mix(vec3(1.),pow(A/max(dot(A,vec3(.3,.55,.15)),1e-4),vec3(.35)),rain_)*mix(.45,mix(hills?mix(.19,.72-.32*smoothstep(.70,.95,gN.y),uW.z)*(IS(6)?.8:1.):.36+.32*uW.z,.42,uFlare),rain_),wet); /* out of doors cloud gives the shade more light than the clear sky did, and wet rock takes it away again */rough=mix(rough,mix(.14,.07,foot*max(gN.y,0.)),wet*.9);relief*=1.-mix(.5,.12,wild)*wet;if(rw>.04){if(IS(3)&&!old)A*=1.-.30*rw;running(vW,gN,rw,dist,A,rough,R.nd);rough=max(rough,.34*smoothstep(.12,.30,gN.y)*(1.-smoothstep(.78,.90,gN.y)));}rough=mix(rough,max(rough,.45),wild);} // a sloping ledge is wet but no mirror: it would answer lightning as a white bar
float rd=max(rw,wet*uSoak*smoothstep(.02,.13,open)),dull=1.-.80*uFlare*min(1.,rd*1.2)*smoothstep(.7,.95,gN.y); // how wet under the open sky, from rain or from a pool; a wet floor answers lightning with its gloss, not with a pale face
#else
float wet=wetness(vW),foot=splashed(vW);if(IS(11))wet=uSoak*.45;else if(uSoak>.0){float k=uSoak*smoothstep(.22,.6,open)*(.3+.7*max(gN.y,0.));if(k>wet)wet=max(wet,k*(IS(10)?1.:raining(vW,gN)));}if(worked)wet=0.;if(wet>0.){wet=max(wet*(.55+.45*broad(vW.xz*.05,.05)),foot);A*=mix(1.,.45,wet);rough=mix(rough,mix(.14,.07,foot*max(gN.y,0.)),wet*.9);relief*=1.-.5*wet;}
#endif
float th=tide(vW);if(th<2.){float ra=(R.h-.5)*.12,line=smoothstep(1.02,1.12,th+ra)*smoothstep(1.44,1.30,th-ra);if(line>0.)line*=.45+.55*broad(wall*.13,.13); // what the water leaves behind: a pale line, and moss under it
A=mix(A,vec3(.42,.39,.33),line*.5);float moss=smoothstep(1.0,.7,th+ra)*smoothstep(-3.,-.4,th);if(moss>0.)moss*=smoothstep(.47,.60,broad(wall*.09+.4,.09)*.65+(1.-R.h)*.35);A=mix(A,vec3(.030,.044,.014)*(.6+.9*R.h),moss*.7);rough=mix(rough,.7,moss*.7);}
float grit=mapped?1.-.6*smoothstep(.003,.009,fw):1.; // where a pixel is wider than the stone's grit, the grit would only crawl as the head turns: it lies lower there, the carving stays
N=normalize(N+R.nd*relief*grit+cutN);
vec3 G=N; // the face the gloss sees
#if MAPPED
G=normalize(mix(N,gN,.7*smoothstep(.55,.9,1.-dot(gN,V)))); // edge on, the grit of floor and walls is finer than a pixel and would only glitter
#endif
// highlights that would sparkle are widened instead
vec3 nx=dFdx(N),ny=dFdy(N);rough=min(1.,sqrt(rough*rough+min(.25,.35*(dot(nx,nx)+dot(ny,ny)))));
// dry slabs are matt, near as far: close by their grit shows grain by grain, and each grain that leans the right way would shine by itself as if the floor were wet and scratched
float dry=IS(4)&&gN.y>.7?(1.-trodden)*(1.-smoothstep(.0,.25,wet)):0.;if(dry>0.){float nv=max(dot(gN,V),0.);rough=mix(rough,min(1.,sqrt(rough*rough+.30+1.5*(1.-max(dot(gN,N),0.))+.15*(1.-nv)*(1.-nv))),dry);G=normalize(mix(G,gN,.75*dry));}
float mao=mix(1.,R.ao,relief>.3?1.:0.),cav=mix(.35+.65*mao,1.,.35);
float leanA=1.,leanL=1.;if(mapped){vec3 q=vec3(dot(N,gT),dot(N,gB),dot(N,gN));leanA=clamp(.45+.55*q.z+dot(q.xy,lean.xy),.22,2.);leanL=clamp(.2+.8*q.z+dot(q.xy,lean.zw),.15,2.2);}
vec3 hemi=mix(vec3(.80,.84,.92),vec3(1.06,1.03,1.),N.y*.5+.5);float tilt=mapped?1.:1.+.45*dot(N-gN,vec3(0.,1.,0.));
vec3 lampF=vec3(0.);if(pL.w>0.)lampF=mix(vec3(dot(uLampCol,vec3(.3,.55,.15))),uLampCol,.46)*(.96+.04*sin(uTime*7.3+vW.x*.7+sin(uTime*3.1+vW.z)));
vec3 skyC=uSky;if(uW.y>.01&&inNave(vW))skyC=mix(uSky,vec3(1.45,.93,.50)*dot(uSky,vec3(.3,.55,.15)),.85*uW.y); // the Nave's one window looks west: of an evening what comes in is the glow round the setting sun, not the blue overhead
vec3 E=IS(11)?uSky*open*hemi:open*skyC*hemi*tilt+T*(bsky*skyC+L.y*.5*uSunCol+L.z*.5*uGoldCol)+mix(vec3(1.),T,.35)*0.;
float rimK=IS(10)?smoothstep(112.,148.,max(abs(vW.x),max(vW.z-10.,-vW.z-75.))):0.;E=mix(E,uSky*open*hemi,rimK); // near ground hands over to the far survey
if(back)E*=.65; // it looks into a cleft of the rock, not at the whole sky its front has; and no sun falls on it (below): beside a joint the sun's map leaks, and the joint would be a bright line

#if PHOTO
ivec2 rtP=ivec2(gl_FragCoord.xy);vec3 rtR=texelFetch(uRtR,rtP,0).rgb;float rtS=texelFetch(uRtS,rtP,0).r;vec4 rtE=texelFetch(uRtE,rtP,0);if(M!=11)E=rtE.rgb;
#define HOLLOW *rtE.a // the lamps' light comes from the map, which knows nothing of carving finer than its points: hollows take from it what they take in the walking view (photo.ts, dusk)
#else
#define HOLLOW
#endif
E*=leanA;vec4 L2=L;float lamp=IS(11)?0.:pL.w*pL.w*1.6;
// white walls hand the light on until every corner has the same: by night, when nothing but the lamps is left, the eye sees them warm near the flames and dusk between
if(AT(4096)&&IS(9)&&distance(vW.xz,vec2(${f(LOW_LAMP[0])},${f(LOW_LAMP[2])}))<.3&&vW.y<${f(LOW_LAMP[1])}&&lamp>${f(BOWL_LIGHT.from)})lamp=${f(BOWL_LIGHT.most)}-${f(BOWL_LIGHT.most - BOWL_LIGHT.from)}*exp((${f(BOWL_LIGHT.from)}-lamp)/${f(BOWL_LIGHT.most - BOWL_LIGHT.from)}); // lamps.ts, bowlLight
float late=uW.z+.5*uW.y;if(late>.01){float inG=late*gallery(vW);if(inG>0.){lampF=mix(lampF,uLampCol,.75*inG);lamp*=mix(1.,clamp(pow(lamp/.2,1.1),.2,1.3),inG);}}E+=lamp*leanL*lampF*mix(vec3(1.),T,.25) HOLLOW;
vec3 col=A*E*mao*(IS(11)?1.:mix(mapped?1.:mix(.82,1.,pAO),1.,rimK));vec3 sp=vec3(0.);
#ifdef RAIN
#define DULL *dull
col*=mix(1.,dull,.6*(1.-uW.z)); // by night the sky's own light on the ground is never taken away
#else
#define DULL
#endif
if(IS(11)){col+=A*(uSunCol*L2.y*0.+uSunCol*pL.y*max(dot(N,SUN_D),0.)+uGoldCol*pL.z*max(dot(N,SUN_G),0.))*mao;}
else{
if(!back&&uW.x+uW.z>.01&&DAYS(vW)){
#if PHOTO
float s=rtS;
#else
float s=shadowOf(uMapD,uShD,vW,gN,SUN_D);
#endif
#ifdef RAIN
s*=raked(gN,SUN_D);col+=A*uSunCol*mix(s*max(dot(N,SUN_D),0.)*dull,veiled(open,N),uSoak*uW.z*(1.-uFlare))*cav;if(s>0.)sp+=uSunCol*s*ggx(G,V,SUN_D,mix(rough,max(rough,.6),wild))*(1.-.5*wild*uFlare);}
#else
s*=raked(gN,SUN_D);if(s>0.){col+=A*uSunCol*s*max(dot(N,SUN_D),0.)*cav;sp+=uSunCol*s*ggx(G,V,SUN_D,rough);}}
#endif
if(!back&&uW.y>.01&&GOLDS(vW)){float s=inNave(vW)?0.:
#if PHOTO
rtS;
#else
shadowOf(uMapG,uShG,vW,gN,SUN_G);
#endif
s*=raked(gN,SUN_G);if(s>0.){col+=A*uGoldCol*s*max(dot(N,SUN_G),0.)*cav DULL;sp+=uGoldCol*s*ggx(G,V,SUN_G,rough);}}
if(AT(2048)&&!back&&uW.y>.01){float bm=naveBeam(vW)*max(dot(N,BEAM),0.);if(bm>0.&&dot(gN,BEAM)>0.){col+=A*uGoldCol*bm*1.5;sp+=uGoldCol*bm*ggx(G,V,BEAM,rough);}}
if(!back){vec3 jl;float j=jali(vW,jl);j*=raked(gN,jl);if(j>0.&&dot(gN,jl)>0.)col+=A*j*max(dot(N,jl),0.)*(uSunCol*.55+uGoldCol*.9+uSky*.4);}}
#ifdef RAIN
sp*=1.-uSoak*(1.-uFlare); // behind cloud the sun is no point that wet stone could mirror; lightning is one
#endif
if(uTorch.w>0.&&M!=11){vec3 tl,tc=torch(vW,tl);col+=A*tc*max(dot(N,tl),0.)*cav;sp+=tc*ggx(G,V,tl,rough);}
if(AT(512)&&uRow[${ROW - 1}].w>0.){float k=(${f(WAY.first)}-sqrt(max(0.,${f(WAY.first ** 2 - 4 * WAY.less * WAY.from)}+${f(4 * WAY.less)}*vW.z)))/${f(2 * WAY.less)};int i=clamp(int(floor(k)),0,${WAY.bowls - 1});for(int n=0;n<(i==${WAY.bowls - 1}?3:2);n++){int j=i+n;float t=k-float(j);if(j>=${WAY.bowls})t=(k-${f(LAST)})/${f(LAST - WAY.bowls + 1)};
vec3 d=uRow[j].xyz-vW;float q=dot(d,d),w=max(0.,1.-t*t);w*=w*smoothstep(-13.,-2.5,d.y);if(w*uRow[j].w>0.){d/=sqrt(max(q,1e-4));vec3 tc=vec3(1.,.66,.36)*uRow[j].w*w;col+=A*tc*(max(dot(N,d),0.)/(q+.5)+.012*(.6+.4*dot(N,d)))*cav;tc/=q+.5;sp+=tc*ggx(G,V,d,rough);}}} // the lamps along the way in through the Cleft (alight.ts, wayIn): the two nearest, each fading out where the next but one begins, with a little that comes back from the rock all round; before the door both that stand there
if(uGlow.w>0.){vec3 d=uGlow.xyz-vW;float q=dot(d,d);if(q<200.){d/=sqrt(max(q,1e-4));vec3 tc=vec3(1.,.66,.36)*uGlow.w/(q+.5)*smoothstep(200.,40.,q);col+=A*tc*max(dot(N,d),0.)*cav;sp+=tc*ggx(G,V,d,rough);}} // a second lamp of a room's own, in its farthest corner (alight.ts, DUSK)
float fr=.04+.96*pow(1.-max(dot(G,V),0.),5.);bool own=!worked&&(IS(3)&&!old||IS(5)||IS(8)||IS(9)||IS(4)&&!path),shiny=own||wet>.02;
if(shiny&&uCubeOn>.5){float feet=IS(4)&&gN.y>.7?1.-smoothstep(.0,.25,wet):0.,part=black&&gN.y>.7?.08+.3*joint:IS(5)||IS(8)?.5:mix(.8,.2,feet); // on a dry floor the fine relief does not turn the mirrored room grain by grain, it softens it
 vec3 n2=normalize(mix(gN,N,part)),Q=reflect(-V,n2);fr=.04+(max(1.-rough,.04)-.04)*pow(1.-max(dot(n2,V),0.),5.);fr*=1.-.6*joint;
#if PHOTO
vec3 e=rtR;
#else
float sweep=max(1.8*part*max(length(nx),length(ny)),feet*.16); // how far the mirrored direction turns within one point, or among the grains of a dry floor: the room is read that softly, or an opening's sky would stand in the relief as hard single points
vec3 e=textureLod(uCube,boxed(vW,Q),max(rough*6.,log2(max(sweep*float(textureSize(uCube,0).x),1.)))).rgb;
#ifdef RAIN
if(rw>.04&&gN.y>.8){vec3 to=vec3(V.x,0.,V.z);to*=.055/max(length(to),.05);float l=max(rough*6.,1.);for(int i=0;i<4;i++)e+=textureLod(uCube,boxed(vW,reflect(-V,normalize(n2+to*(float(i)-1.5)))),l).rgb;e*=.2+.12*uW.z;} // wet paving draws a lit window out into a long upright streak: its little waves lean towards the eye and away from it
#endif
#endif
if(!own){float sky_=smoothstep(.01,.30,bsky);e=mix(E*vec3(.42,.30,.22),e,sky_);} // rough stone that is wet: under a roof it mirrors the walls about it and not the sky that the middle of the room sees
#ifdef RAIN
if(rd>0.&&(own||gN.y>.2))e*=mix(1.,mix(.95,.32,smoothstep(.06,.13,rough)),rd); // a thin film gives back less than a puddle: else a floor under the open sky mirrors it all over, pale as if it were dry
if(!own)e*=1.+.9*uFlare; // the walls that stand in the wet floor are lit by the flash as well
if(!own&&rw>0.&&gN.y<.9)e=min(e,uSky*1.3+uLampCol*.02); // a wet wall never mirrors more than the sky or a lamp near by
#endif
vec3 mir=(IS(9)?e*mix(vec3(1.,.70,.30),vec3(1.),fr):e*mix(vec3(fr),vec3(.95,.66,.27),leaf))*mix(.45,1.,pAO);sp+=own?mir:mix(E*(.04+.96*pow(1.-max(dot(G,V),0.),5.))*(1.-rough)*.6,mir,smoothstep(.02,.4,wet));}
#ifdef RAIN
else{vec3 was=E*fr*(1.-rough)*.6*mix(1.,.30,rd);if(rd>0.&&gN.y>.2){vec3 n2=normalize(mix(mix(gN,N,.35),vec3(0.,1.,0.),gPool)),Q=reflect(-V,n2);Q.y=max(Q.y,.01);was=mix(was,(beyond(vW,normalize(Q))+skyAt(normalize(Q+vec3(0.,.5,0.)),4.)*.5*gLow)*(.04+(max(1.-rough,.04)-.04)*pow(1.-max(dot(n2,V),0.),5.))*mix(.95,.40,smoothstep(.06,.13,rough))*(1.-.5*wild),smoothstep(0.,.25,rd));}sp+=was;}
#else
else sp+=E*fr*(1.-rough)*.6;
#endif
if(IS(9)){float worn=smoothstep(.40,.72,broad(vW.xy*.63+vW.zy*.41,.63)*.55+R.h*.5);col=mix(sp*vec3(.80,.72,.62)+E*vec3(.62,.40,.17)*.26*pAO,E*vec3(.105,.062,.036)*pAO+sp*.18,worn*.75);}else col+=sp*mao;
o=vec4(clamp(haze(col,vW,cameraPosition),0.,60.),1.);if(back)o.rgb=mix(within,o.rgb,uOnRock);}`

/** Only how far away: drawn before anything else, for the walls of a room lit point by point; it reads a corner's place and nothing else of it, and reckons that place just as STONE_VS does. */
export const FIRST_VS = /* glsl */ `${HEAD}
in vec3 position;in vec4 aAt;uniform vec3 uLo;uniform float uExt;uniform mat4 viewMatrix;uniform mat4 projectionMatrix;invariant gl_Position;out vec3 vW;vec3 turn(vec3 p){return vec3(aAt.w*p.x+aAt.z*p.z,p.y,aAt.w*p.z-aAt.z*p.x);}
void main(){vW=turn(uLo+position*uExt);vW+=vec3(aAt.x,0.,aAt.y);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`
export const FIRST_FS = `${HEAD}out vec4 o;void main(){o=vec4(0.);}`
/** The two sun maps are drawn with this. */
export const DEPTH_VS = /* glsl */ `${HEAD}
in vec3 position;uniform vec3 uLo;uniform float uExt;uniform mat4 uVP;void main(){gl_Position=uVP*vec4(uLo+position*uExt,1.);}`
/** For a sheet that is only counted, never drawn (water.ts, Shown). */
export const SHOWN_VS = `${HEAD}in vec3 position;uniform mat4 modelMatrix;uniform mat4 viewMatrix;uniform mat4 projectionMatrix;void main(){gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}`
export const DEPTH_FS = `${HEAD}out vec4 o;void main(){o=vec4(1.);}`

/** Sculpture: its own colour, carving shadows baked per vertex, key and rim light that never cost a shadow map. */
export const PIECE_VS = /* glsl */ `${HEAD}
in vec3 position;in vec3 normal;in vec4 color;
#ifdef USE_UV
in vec2 uv;
#endif
uniform mat4 modelMatrix;uniform mat4 viewMatrix;uniform mat4 projectionMatrix;out vec3 vW;out vec3 vN;out vec3 vC;out vec2 vU;
#ifdef USE_INSTANCING
in mat4 instanceMatrix;
#endif
/*HEAD*/
void main(){vec3 p=position,n=normal;vC=color.rgb;/*BEND*/
#ifdef USE_INSTANCING
p=(instanceMatrix*vec4(p,1.)).xyz;n=mat3(instanceMatrix)*n;
#endif
vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;vN=mat3(modelMatrix)*n;vU=vec2(0.);
#ifdef USE_UV
vU=uv;
#endif
gl_Position=projectionMatrix*viewMatrix*w;}`
export const PIECE_FS = /* glsl */ `${HEAD}
in vec3 vW;in vec3 vN;in vec3 vC;in vec2 vU;out vec4 o;
${LIGHT}
#if PHOTO
uniform sampler2D uRtE;uniform sampler2D uRtR;uniform sampler2D uRtS;
#endif
uniform vec3 cameraPosition;uniform sampler2D uMap;uniform sampler2D uNrm;uniform sampler2D uMR;uniform vec4 uHas;uniform vec3 uTint;uniform vec4 uProbe[6];uniform vec4 uProbeT[6];uniform vec3 uKeyDir;uniform vec3 uRimDir;uniform vec3 uKey;uniform vec3 uRim;uniform float uPolish;uniform float uFade;uniform sampler2DArray uRock;uniform sampler2DArray uRockN;uniform samplerCube uCube;uniform float uCubeOn;
uniform float uLampOn;uniform vec3 uLampP;uniform mat4 uLampM;uniform sampler2DShadow uLampS;
void main(){
if(uFade<1.&&ign(gl_FragCoord.xy)>uFade)discard;
vec3 gN=normalize(vN),N=gN,V=cameraPosition-vW;float dist=length(V);V/=dist;vec3 A=uTint;float lost=0.;
if(uHas.x>.5)A=texture(uMap,vU).rgb*mix(vec3(1.),uTint,uHas.w);
if(uHas.y>.5){vec3 m=texture(uNrm,vU).xyz*2.-1.;float ml=clamp(length(m),.3,1.);lost=(1.-ml)/ml;vec3 q0=dFdx(vW),q1=dFdy(vW);vec2 s0=dFdx(vU),s1=dFdy(vU);vec3 a=cross(q1,gN),c=cross(gN,q0),T=a*s0.x+c*s1.x,B=a*s0.y+c*s1.y;float k=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-12));N=normalize(T*k*m.x+B*k*m.y+gN*m.z);}
// stone grain below what the scanner resolved: surface only, no carving is invented
float gk=uHas.x>.5?smoothstep(4.,1.2,dist)*.55:1.;if(gk>0.){vec3 b=pow(abs(gN),vec3(6.));b/=b.x+b.y+b.z;vec3 p=vW*2.6;vec4 c=vec4(0.);vec3 nd=vec3(0.);vec4 n;
n=texture(uRockN,vec3(p.zy,6.));c+=texture(uRock,vec3(p.zy,6.))*b.x;nd+=vec3(0.,n.g*2.-1.,n.r*2.-1.)*b.x;n=texture(uRockN,vec3(p.xz,6.));c+=texture(uRock,vec3(p.xz,6.))*b.y;nd+=vec3(n.r*2.-1.,0.,1.-n.g*2.)*b.y;n=texture(uRockN,vec3(p.xy,6.));c+=texture(uRock,vec3(p.xy,6.))*b.z;nd+=vec3(n.r*2.-1.,n.g*2.-1.,0.)*b.z;
N=normalize(N+nd*.45*gk*(1.-uPolish));A*=mix(1.,.62+.8*c.a,gk*(uHas.x>.5?.35:.8));
// a hand's breadth away, the grains themselves: finer than any scan here holds
float g2=smoothstep(2.2,.5,dist)*(1.-uPolish);if(g2>0.){p=vW*11.;nd=vec3(0.);float ca=0.;n=texture(uRockN,vec3(p.zy,6.));ca+=texture(uRock,vec3(p.zy,6.)).a*b.x;nd+=vec3(0.,n.g*2.-1.,n.r*2.-1.)*b.x;n=texture(uRockN,vec3(p.xz,6.));ca+=texture(uRock,vec3(p.xz,6.)).a*b.y;nd+=vec3(n.r*2.-1.,0.,1.-n.g*2.)*b.y;n=texture(uRockN,vec3(p.xy,6.));ca+=texture(uRock,vec3(p.xy,6.)).a*b.z;nd+=vec3(n.r*2.-1.,n.g*2.-1.,0.)*b.z;N=normalize(N+nd*.38*g2);A*=mix(1.,.8+.42*ca,g2*.7);}}
float ao=vC.r,rough=uHas.z>.5?clamp(texture(uMR,vU).g,.12,1.):mix(.74,.20,uPolish);rough=mix(rough,min(rough,.24),uPolish);float cav=mix(.35,1.,smoothstep(.05,.75,ao));
// what turns away inside one pixel, in the mesh and in the averaged normal map, widens the gloss; and no pixel at an outline looks away from the eye
vec3 nx=dFdx(N),ny=dFdy(N);rough=min(1.,sqrt(rough*rough+min(.45,.5*(dot(nx,nx)+dot(ny,ny)))+min(.3,lost)));{float nv=dot(N,V);if(nv<.12)N=normalize(N+V*(.12-nv));}
vec3 q=N*N;vec4 P=q.x*(N.x>0.?uProbe[0]:uProbe[1])+q.y*(N.y>0.?uProbe[2]:uProbe[3])+q.z*(N.z>0.?uProbe[4]:uProbe[5]);vec3 T=(q.x*(N.x>0.?uProbeT[0]:uProbeT[1])+q.y*(N.y>0.?uProbeT[2]:uProbeT[3])+q.z*(N.z>0.?uProbeT[4]:uProbeT[5])).rgb;T=mix(vec3(dot(T,vec3(.3,.55,.15))),T,.62);float bs=q.x*(N.x>0.?uProbeT[0].w:uProbeT[1].w)+q.y*(N.y>0.?uProbeT[2].w:uProbeT[3].w)+q.z*(N.z>0.?uProbeT[4].w:uProbeT[5].w);
if(uRain>.0){float w=uRain*smoothstep(.2,.55,P.x)*(.35+.65*max(gN.y,0.));A*=1.-.42*w;rough=mix(rough,.24,w*.8);}
vec3 amb=P.x*uSky+T*(bs*uSky+P.y*uSunCol+P.z*uGoldCol)+P.w*uLampCol*mix(vec3(1.),T,.3);

#if PHOTO
vec4 rtE=texelFetch(uRtE,ivec2(gl_FragCoord.xy),0);amb=rtE.rgb+rtE.a*P.w*uLampCol*mix(vec3(1.),T,.3);
#endif
vec3 mb=ao/(1.-A*(1.-ao)*.9);vec3 col=A*amb*mb;vec3 sp=vec3(0.); // light finds its way back out of pale carving
float kd=max(dot(N,uKeyDir),0.)*vC.g;col+=A*uKey*kd;sp+=uKey*vC.g*ggx(N,V,uKeyDir,rough)*cav;
float rd=max(dot(N,uRimDir),0.)*vC.b;col+=A*uRim*rd;sp+=uRim*vC.b*ggx(N,V,uRimDir,max(rough,.3))*cav;
if(uW.x+uW.z>.01){float s=shadowOf(uMapD,uShD,vW,gN,SUN_D);if(uRain>0.){float k=1.-uFlare;s*=mix(.25,1.,smoothstep(.1,.6,ao));col+=A*uSunCol*mix(s*max(dot(N,SUN_D),0.),veiled(P.x,N),uRain*uW.z*k);sp+=uSunCol*s*(1.-uRain*k)*ggx(N,V,SUN_D,rough);}else if(s>0.){s*=mix(.25,1.,smoothstep(.1,.6,ao));col+=A*uSunCol*s*max(dot(N,SUN_D),0.);sp+=uSunCol*s*ggx(N,V,SUN_D,rough);}}
if(uW.y>.01){float inN=inNave(vW)?1.:0.;float s=inN>.5?naveBeam(vW):shadowOf(uMapG,uShG,vW,gN,SUN_G);vec3 l=inN>.5?BEAM:SUN_G;if(s>0.){s*=mix(.25,1.,smoothstep(.1,.6,ao));col+=A*uGoldCol*s*max(dot(N,l),0.);sp+=uGoldCol*s*ggx(N,V,l,rough);}}
vec3 jl;float j=jali(vW,jl);col+=A*j*max(dot(N,jl),0.)*(uSunCol*.5+uGoldCol*.8+uSky*.3);
if(uLampOn>.0001){ // the visitor's own lamp, on top of the room's light: this one casts real shadows
vec3 l=uLampP-vW;float d2=dot(l,l);l/=sqrt(d2);vec4 q=uLampM*vec4(vW+gN*.008,1.);vec3 p=q.xyz/q.w*.5+.5;p.z-=.0005;float s=soft(uLampS,p);
vec3 lc=vec3(1.,.66,.36)*7.*uLampOn/(d2+.6);col+=A*lc*s*max(dot(N,l),0.);sp+=lc*s*ggx(N,V,l,rough)*cav;}
if(uTorch.w>0.){vec3 tl,tc=torch(vW,tl)*mix(.35,1.,smoothstep(.1,.6,ao));col+=A*tc*max(dot(N,tl),0.);sp+=tc*ggx(N,V,tl,rough)*cav;}
float fr=.04+(max(1.-rough,.04)-.04)*pow(1.-max(dot(N,V),0.),5.);if(uCubeOn>.5)sp+=textureLod(uCube,reflect(-V,N),rough*6.5).rgb*fr*cav;
o=vec4(clamp(haze(col+sp,vW,cameraPosition),0.,60.),1.);}`
export const PIECE_DEPTH_VS = /* glsl */ `${HEAD}in vec3 position;uniform mat4 modelMatrix;uniform mat4 uVP;void main(){gl_Position=uVP*modelMatrix*vec4(position,1.);}`

/** Scanned boulders and plants, instanced. aA: place and size; aB: turn, lean, tint. */
export const PROP_VS = /* glsl */ `${HEAD}in vec3 position;in vec3 normal;in vec2 uv;in vec4 aA;in vec3 aB;in vec4 aL;uniform mat4 uBase;uniform mat4 uVP;uniform float uTime;uniform float uPlant;out vec3 vW;out vec3 vN;out vec2 vU;out float vT;out float vH;flat out vec4 vLit;
void main(){vec3 p=(uBase*vec4(position,1.)).xyz,n=normalize(mat3(uBase)*normal);float c=cos(aB.x),s=sin(aB.x),a=cos(aB.y),b=sin(aB.y);mat3 R=mat3(c,0.,-s,0.,1.,0.,s,0.,c)*mat3(1.,0.,0.,0.,a,b,0.,-b,a);p=R*p*aA.w;vN=R*n;if(uPlant>.5){float w=max(p.y,0.);p.xz+=vec2(sin(uTime*1.7+aA.x+p.y*2.),cos(uTime*1.3+aA.z))*.018*w;}vH=p.y;vW=p+aA.xyz;vU=uv;vT=aB.z;vLit=aL;gl_Position=uVP*vec4(vW,1.);}`
export const PROP_FS = /* glsl */ `${HEAD}in vec3 vW;in vec3 vN;in vec2 vU;in float vT;in float vH;flat in vec4 vLit;out vec4 o;
${LIGHT}
uniform vec3 cameraPosition;uniform sampler2D uMap;uniform sampler2D uNrm;uniform float uWay;uniform float uPlant;uniform float uRaw;uniform float uOpen;uniform vec3 uTint;uniform sampler2DArray uRock;uniform sampler2DArray uRockN;
void main(){vec4 t=texture(uMap,vU);float leaf=1.;if(uPlant>.5){leaf=clamp((t.a-.42)/max(fwidth(t.a),.001)+.5,0.,1.);if(leaf<.12)discard;} // a leaf's edge covers part of a pixel: so many of its looks fall on it
vec3 V=cameraPosition-vW;float dist=length(V);V/=dist;vec3 gN=normalize(vN)*(uPlant>.5&&!gl_FrontFacing?-1.:1.),N=gN;
vec3 m=texture(uNrm,vU).xyz*2.-1.;vec3 q0=dFdx(vW),q1=dFdy(vW);vec2 s0=dFdx(vU),s1=dFdy(vU);vec3 a=cross(q1,gN),c=cross(gN,q0),T=a*s0.x+c*s1.x,B=a*s0.y+c*s1.y;float k=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-12));N=normalize(T*k*m.x+B*k*m.y+gN*m.z);
vec3 A=pow(t.rgb,vec3(2.2))*uTint*vT;
// one scan serves stones of every size: within reach the grain of the mountain's own stone goes on where its picture ends
float gk=uPlant<.5?smoothstep(6.,1.6,dist):0.;if(gk>0.){vec3 b=pow(abs(gN),vec3(6.));b/=b.x+b.y+b.z;for(int i=0;i<2;i++){float f=i==0?1.9:7.,k2=i==0?gk:smoothstep(3.2,.8,dist);if(k2<=0.)break;vec3 p=vW*f,nd=vec3(0.);float ca=0.;vec4 n;
n=texture(uRockN,vec3(p.zy,6.));ca+=texture(uRock,vec3(p.zy,6.)).a*b.x;nd+=vec3(0.,n.g*2.-1.,n.r*2.-1.)*b.x;n=texture(uRockN,vec3(p.xz,6.));ca+=texture(uRock,vec3(p.xz,6.)).a*b.y;nd+=vec3(n.r*2.-1.,0.,1.-n.g*2.)*b.y;n=texture(uRockN,vec3(p.xy,6.));ca+=texture(uRock,vec3(p.xy,6.)).a*b.z;nd+=vec3(n.r*2.-1.,n.g*2.-1.,0.)*b.z;
N=normalize(N+nd*.55*k2);A*=mix(1.,.62+.76*ca,k2*.75);}}
if(uPlant<.5&&uRaw<.5)A=mix(A,pow(dot(pow(t.rgb,vec3(2.2)),vec3(.3,.55,.15))/.105,.85)*(uOpen>.9?mix(vec3(.225,.135,.095),vec3(.255,.172,.128),smoothstep(.3,.8,gN.y)):vec3(.235,.128,.084))*vT,.80); // boulders scanned on the other side of the sea lie here among the mountain's own: its colours, their grain
if(uPlant>.5)A=mix(vec3(dot(A,vec3(.3,.55,.15))),A,.62)*mix(1.5,.8,smoothstep(.02,.09,dot(A,vec3(.3,.55,.15))));float wet=max(wetness(vW),uRain*(uPlant<.5?min(1.,uOpen*1.05):uOpen*.8));A*=mix(vec3(1.),uPlant<.5?mix(vec3(.5),pow(A/max(dot(A,vec3(.3,.55,.15)),1e-4),vec3(.35))*mix(.34+.26*uW.z,.40,uFlare)*(1.-.36*(1.-.5*uW.z)*smoothstep(.75,.3,abs(gN.y))*smoothstep(.42,.64,textureLod(uRock,vec3((vW.x+vW.z)*.42,vW.y*.028,6.),0.).a)),uRain):vec3(.75),wet);
float gr=mix(.45,1.,smoothstep(-.1,.7,vH)),op=(vLit.x<0.?uOpen:vLit.x)*gr*(.62+.38*N.y); /* the light of the stone round its foot, where it was found (scripts/world/stand.mjs) */vec3 E=uSky*(uPlant>.5?max(op,.5*gr*(.75+.25*N.y)):op)+(uPlant>.5?uLampCol*.010*gr*(1.-uW.x):vec3(0.))+(vLit.x<0.?(uSunCol*SUN_D.y+uGoldCol*SUN_G.y)*.16*uOpen*vec3(1.,.78,.6)*(1.-.4*N.y):((uSunCol*vLit.y+uGoldCol*vLit.z)*vec3(1.,.78,.6)+uLampCol*vLit.w)*mix(.6,1.,gr));if(uWay>0.&&vW.z>47.&&vW.z<119.&&vW.y<9.&&abs(vW.x)<13.)E+=vec3(1.,.66,.36)*uWay*gr*(.6+.4*N.y)*smoothstep(119.,113.,vW.z); // what stands along the way in, by its lamps
float d=uW.x+uW.z>.01?shadowOf(uMapD,uShD,vW,gN,uPlant>.5?normalize(gN+SUN_D*1.5):SUN_D):0.,g=uW.y>.01?shadowOf(uMapG,uShG,vW,gN,uPlant>.5?normalize(gN+SUN_G*1.5):SUN_G):0.;
float nd=max(dot(N,SUN_D),0.),ng=max(dot(N,SUN_G),0.);if(uPlant>.5){nd=mix(nd,.45,.5)+.25*pow(max(dot(-V,SUN_D),0.),3.);ng=mix(ng,.45,.5)+.4*pow(max(dot(-V,SUN_G),0.),3.);}
vec3 col=A*(E+uSunCol*d*nd+uGoldCol*g*ng);{vec3 tl,tc=torch(vW,tl);col+=A*tc*max(dot(N,tl),0.);}float r=mix(.75,.3+.32*uFlare,wet);col+=uSunCol*d*(1.-uRain*mix(.92,.5,uFlare))*ggx(N,V,SUN_D,r)+uGoldCol*g*ggx(N,V,SUN_G,r);o=vec4(haze(col,vW,cameraPosition),leaf);}`
export const PROP_DEPTH_FS = `${HEAD}in vec2 vU;uniform sampler2D uMap;uniform float uPlant;out vec4 o;void main(){if(uPlant>.5&&texture(uMap,vU).a<.42)discard;o=vec4(1.);}`

const NOISE = /* glsl */ `
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return n2(p)*.5+n2(p*2.03+7.1)*.27+n2(p*4.1+3.3)*.15+n2(p*8.3+1.7)*.08;}`

/** A hair before the far end of all that is drawn (two of the finest steps of depth), and not on it: rounded up, the whole sky would be cut away. */
export const SKY_VS = /* glsl */ `${HEAD}in vec3 position;uniform mat4 viewMatrix;uniform mat4 projectionMatrix;out vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=vec4(p.xy,p.w*.9999997,p.w);}`
/** The sky goes by its cloud, which is there before the rain and after it. */
export const SKY_FS = /* glsl */ `${HEAD}in vec3 vD;out vec4 o;
#define uRain uCloudy
${LIGHT}${NOISE}
void main(){vec3 d=normalize(vD);vec3 c=mix(skyAt(normalize(vec3(d.x,.03,d.z)),5.),skyAt(vec3(d.x,max(d.y,0.),d.z),0.),smoothstep(0.,.045,d.y));if(uRain<.5)
c+=(1.-2.*uRain)*uW.x*uSunCol*60.*smoothstep(.99996,.99999,dot(d,SUN_D))+(1.-2.*uRain)*uW.y*uGoldCol*40.*smoothstep(.99995,.99999,dot(d,SUN_G));
/*moon*/
if(uRain>.01){ // cloud that moves: heavy and dark underneath, torn where it is thinner, with shafts of rain hanging from it far off; lightning lights it from within
float up=max(d.y,0.),s=uStorm.x;vec2 p=d.xz/(up+.16),w=vec2(uTime*.010,uTime*.006)*(1.+2.2*s);float a=fbm(p*.55+w),b=fbm(p*1.6+w*2.3+a*1.7),n=smoothstep(.28,.74,a*.6+b*.4);c*=mix(1.,mix(1.42,.50,n),uRain*(.40+.60*s));
if(uW.z>.01){float m=degrees(acos(clamp(dot(d,SUN_D),-1.,1.))),thin=1.-n;c*=1.+uW.z*uRain*(1.-.9*s)*thin*(1.5*exp(-m/3.5)+.6*exp(-m/13.)+.9*(1.-smoothstep(3.6,5.,m))*thin*thin);} // the moon behind torn cloud: silver where it is thin
if(s>.01){vec2 h=normalize(d.xz+1e-5);float fall=smoothstep(.40,.72,n2(h*4.5+w*3.))*smoothstep(.02,.07,up)*(1.-smoothstep(.10,.34,up));c*=1.-.38*s*fall*(.7+.3*n2(vec2(dot(h,vec2(37.,19.)),up*3.)));
c+=vec3(.70,.80,1.)*uStorm.z*(pow(max(dot(d,uBolt.xyz),0.),uBolt.w)*(.30+1.25*(1.-n)*(.5+b))+.05);}}
o=vec4(c,1.);}`
/** The sky where a chip can do nothing with that one: the light of the hour, no picture. */
export const SKY_PLAIN_FS = /* glsl */ `${HEAD}in vec3 vD;out vec4 o;uniform vec3 uSky;void main(){o=vec4(uSky*(.72+.75*max(normalize(vD).y,0.)),1.);}`


export const WATER_VS = /* glsl */ `${HEAD}in vec3 position;uniform mat4 modelMatrix;uniform mat4 viewMatrix;uniform mat4 projectionMatrix;uniform mat4 uMirrorM;out vec3 vW;out vec4 vR;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vR=uMirrorM*w;gl_Position=projectionMatrix*viewMatrix*w;}`
export const WATER_FS = /* glsl */ `${HEAD}in vec3 vW;in vec4 vR;out vec4 o;
${LIGHT}${NOISE}
uniform vec3 cameraPosition;uniform sampler2D uMirror;uniform samplerCube uCube;uniform float uMirrorOn;uniform vec3 uDeep;uniform sampler2D uBehind;uniform sampler2D uBehindZ;uniform float uBehindOn;uniform vec4 uProj;uniform mat4 viewMatrix;
float hgt(vec2 p){float t=uTime;return fbm(p*.9+vec2(t*.13,t*.09))*.55+fbm(p*2.3-vec2(t*.21,-t*.17))*.30+n2(p*9.+t*.8)*.05;}
/** Rings where drops fall. */
vec2 rings(vec2 p){vec2 g=vec2(0.);for(int i=0;i<2;i++){p=p*1.7+3.7;vec2 c=floor(p),f=fract(p)-.5;float h=h2(c+float(i)*5.),t=uTime*(1.1+h)+h*9.,k=fract(t);vec2 d=f-(vec2(h2(c+floor(t)),h2(c+floor(t)+31.))-.5)*.5;float l=max(length(d),.001),r=k*.42;g+=d/l*sin((l-r)*60.)*exp(-abs(l-r)*24.)*(1.-k);}return g;}
float far(vec2 u){return uProj.y/(uProj.x-2.*(1.-textureLod(uBehindZ,u,0.).r));}
void main(){vec3 V=cameraPosition-vW;float dist=length(V);V/=dist;float e=.03+dist*.002;float hit=0.,ring=0.;
if(vW.z<${f(WELL.zc + 24)}){bool basin=vW.y>-1.;float d=basin?length(vec2(max(abs(vW.x)-7.2,0.),vW.z-(${f(FALL_FOOT)}))):length(vec2(max(abs(vW.x)-1.2,0.),vW.z-(${f(FALL.z + 21)})));hit=basin?exp(-d*.55)*.66:exp(-d*.42);ring=basin?(sin(d*5.5-uTime*7.+2.*n2(vW.xz*.9))*exp(-d*.45)*.16):sin(d*3.2-uTime*5.)*exp(-d*.18)*.25;}
float a=mix(.05,.55,hit),h0=hgt(vW.xz)+ring;vec2 g=vec2(hgt(vW.xz+vec2(e,0.))+ring-h0,hgt(vW.xz+vec2(0.,e))+ring-h0)/e*a;float churn=0.;
if(uSimBox.z>0.&&abs(vW.y-uSimBox.w)<.1){vec2 u=(vW.xz-uSimBox.xy)/(2.*uSimBox.z)+.5;float q=1./${'256.'},w=4.*uSimBox.z*q;vec3 c=textureLod(uSim,u,0.).rgb;g+=vec2(textureLod(uSim,u+vec2(q,0.),0.).r-textureLod(uSim,u-vec2(q,0.),0.).r,textureLod(uSim,u+vec2(0.,q),0.).r-textureLod(uSim,u-vec2(0.,q),0.).r)/w*1.6;churn=c.b;}
if(uRain>.01&&dist<30.){g+=rings(vW.xz*2.1)*uRain*.55*smoothstep(30.,8.,dist);if(uStorm.x>.01)g+=rings(vW.xz*4.3+11.)*uStorm.x*.5*smoothstep(20.,5.,dist);}g*=min(1.,2.2/max(length(g),.001));vec3 N=normalize(vec3(-g.x,1.,-g.y));
float sD=shadowOf(uMapD,uShD,vW+vec3(0.,.01,0.),vec3(0.,1.,0.),SUN_D),sG=uW.y>.01?shadowOf(uMapG,uShG,vW+vec3(0.,.01,0.),vec3(0.,1.,0.),SUN_G):0.;vec3 lit=uSky*.35+(uSunCol*sD*SUN_D.y+uGoldCol*sG*SUN_G.y);
vec2 uv=gl_FragCoord.xy*uProj.zw;
if(uWater.x>.5&&cameraPosition.y<vW.y){ // from below: the world above through a round window, and past its rim only the pool again
float c=max(dot(-N,V),0.),k=1.-1.77*(1.-c*c),fr=k<=0.?1.:.02+.98*pow(1.-sqrt(k),5.);vec3 up=uBehindOn>.0?textureLod(uBehind,clamp(uv+N.xz*.09,vec2(.002),vec2(.998)),0.).rgb:uSky;
vec3 dn=murk(vec3(-V.x,V.y,-V.z))*clamp(1.15+dot(N.xz,vec2(4.5,3.))+(fbm(vW.xz*2.3+uTime*.22)-.5)*1.3+.6*net(vW.xz*1.1,uTime*.7)*(uW.x*sD+uW.y*sG),.45,3.);dn=mix(murk(vec3(0.,1.,0.)),haze(dn,vW,cameraPosition),.8);float foam=smoothstep(.25,1.1,churn+hit*.7*fbm(vW.xz*3.+uTime*.3));
vec3 col=mix(up*1.05,dn,clamp(fr,0.,1.));o=vec4(mix(col,lit*.30*exp(-dist*SOAK),foam*.8),.75);return;}
float fr=.02+.98*pow(1.-max(dot(N,V),0.),5.);vec3 r;if(uMirrorOn>.5)r=texture(uMirror,vR.xy/vR.w+N.xz*vec2(.22,.30)).rgb;else r=textureLod(uCube,reflect(-V,N),1.).rgb;
vec3 deep=uDeep*lit*.35,flat0=deep;
if(uBehindOn>.0){vec3 fw=vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]);float me=dot(V,fw)*dist,cv=max(dot(V,fw),.05),t0=max(0.,far(uv)-me);vec2 u=clamp(uv+N.xz*min(t0,2.5)*.055*vec2(1.,1.4)/(1.+me*.12),vec2(.002),vec2(.998));float z1=far(u)-me;if(z1<.0){u=uv;z1=t0;}
float L=z1/cv;vec3 b=textureLod(uBehind,u,0.).rgb;deep=b*exp(-L*SOAK)+lit*vec3(.012,.046,.040)*(1.-exp(-L*.20));churn+=smoothstep(.22,.0,L)*.28*n2(vW.xz*7.+uTime*.6)*uBehindOn;deep=mix(flat0,deep,uBehindOn);}
vec3 col=mix(deep,r,fr)+uSunCol*(uRain>0.?sD*(1.-uRain*(1.-uFlare)):sD)*ggx(N,V,SUN_D,.07)+uGoldCol*sG*ggx(N,V,SUN_G,.07);
float lace=fbm(vW.xz*1.7+vec2(0.,-uTime*.35)),foam=smoothstep(.52,.75,lace+hit*.75-.18)*smoothstep(.02,.3,hit);foam=max(foam,smoothstep(.12,.9,churn*(.45+1.1*fbm(vW.xz*6.+uTime*.12))));col=mix(col,lit*.75+uLampCol*.01,foam*.92);
o=vec4(haze(col,vW,cameraPosition),1.);}`

/** Droplets, drawn out along their way, and bubbles, round and bright-rimmed. aA: place, size. aB: speed, kind. */
export const DROP_VS = /* glsl */ `${HEAD}in vec3 position;in vec4 aA;in vec4 aB;uniform mat4 viewMatrix;uniform mat4 projectionMatrix;out vec2 v;out vec3 vW;flat out float vB;void main(){v=position.xy;vB=aB.w;vec4 q=viewMatrix*vec4(aA.xyz,1.);vec2 d=(viewMatrix*vec4(aB.xyz,0.)).xy;float l=length(d);d=l>.01?d/l:vec2(0.,1.);float s=max(aA.w,-q.z*.0011),st=aB.w>.5?1.:1.+min(l*.35,2.6);q.xy+=(d*position.y*st+vec2(d.y,-d.x)*position.x)*s;vW=aA.xyz;gl_Position=projectionMatrix*q;}`
export const DROP_FS = /* glsl */ `${HEAD}in vec2 v;in vec3 vW;flat in float vB;out vec4 o;
${LIGHT}
uniform vec3 cameraPosition;void main(){float r=dot(v,v);if(r>1.)discard;vec3 l=uSky*.9+uSunCol*.30+uGoldCol*.30+uLampCol*.03;float hi=smoothstep(.5,.0,length(v-vec2(-.3,.4)));float a=vB>.5?mix(.10,.75,smoothstep(.45,1.,r))*.8+hi*.6:mix(.75,.28,r)+hi*.4;a=min(a,1.);vec3 c=l*(vB>.5?.32:.42)*a+l*hi*.8;o=vec4(haze(c,vW,cameraPosition)*(1.),a*.8);}`
/** Wet prints of bare feet: dark, then gone. aA: place, heading. aB: when, how wet, which foot. */
export const PRINT_VS = /* glsl */ `${HEAD}in vec3 position;in vec4 aA;in vec4 aB;uniform mat4 viewMatrix;uniform mat4 projectionMatrix;uniform float uTime;out vec2 v;flat out float vK;void main(){vK=aB.y*exp(-max(uTime-aB.x,0.)*.055)*step(.001,aB.y);v=vec2(position.x*aB.z,position.y);vec2 q=position.xy*vec2(.075,.15);float c=cos(aA.w),s=sin(aA.w);gl_Position=projectionMatrix*viewMatrix*vec4(aA.x+c*q.x+s*q.y,aA.y,aA.z+s*q.x-c*q.y,1.);if(vK<.02)gl_Position=vec4(2.,2.,2.,1.);}`
export const PRINT_FS = /* glsl */ `${HEAD}in vec2 v;flat in float vK;out vec4 o;float b(vec2 c,vec2 r){return length((v-c)/r);}
void main(){float d=min(b(vec2(.02,-.62),vec2(.50,.32)),min(b(vec2(-.02,.32),vec2(.78,.34)),b(vec2(.30,-.15),vec2(.30,.5))));for(int i=0;i<5;i++){float f=float(i);d=min(d,b(vec2(-.58+f*.29,.88-f*f*.028),vec2(.16-f*.012+(i==0?.05:0.),.10)));}float k=smoothstep(1.08,.82,d)*vK*.62;o=vec4(vec3(1.-k),1.);}`

/** How far spray stands before whatever solid thing or water lies behind it, 0 where it touches to 1 at `r` metres (Water.spray copies the depth; without it, and outside the copied part, always 1). */
const SOFT = /* glsl */ `uniform highp sampler2D uBehindZ;uniform vec4 uProj;uniform vec4 uSoftBox;uniform float uSoft;
float soft(float r){vec2 q=gl_FragCoord.xy;if(uSoft<=0.||any(lessThan(q,uSoftBox.xy))||any(greaterThan(q,uSoftBox.zw)))return 1.;float d=uProj.y/(uProj.x-2.*(1.-textureLod(uBehindZ,q*uProj.zw,0.).r))-uProj.y/(uProj.x-2.*(1.-gl_FragCoord.z));return mix(1.,smoothstep(0.,r,d),uSoft);}`

/** Falling water. aT is the seconds since it left the lip, so the pattern speeds up and tears apart as real water does. */
/**
 * Falling water. At the lip a thin sheet; on the way down it parts into strands that wander, thicken and thin, torn into rags by the air, with the stone seen between
 * them. In each it comes in gushes with a sharp front and a long tail. aF: metres across, seconds of falling so far, how far down (0 at the lip, 1 at the foot), which of
 * the two layers; aUp: metres above the stone it will strike next, where it breaks up into spray, and how much of the river comes over there.
 */
export const FALL_VS = /* glsl */ `${HEAD}in vec3 position;in vec3 normal;in vec4 aF;in vec2 aUp;uniform mat4 viewMatrix;uniform mat4 projectionMatrix;uniform float uTime;out vec3 vW;out vec3 vN;out vec4 vF;out vec2 vUp;void main(){vF=aF;vUp=aUp;vec3 p=position;p.z+=sin(aF.x*2.1+aF.y*3.-uTime*3.)*.10*min(aF.z,1.);vW=p;vN=normal;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`
export const FALL_FS = /* glsl */ `${HEAD}in vec3 vW;in vec3 vN;in vec4 vF;in vec2 vUp;out vec4 o;
${LIGHT}${NOISE}${SOFT}
uniform vec3 cameraPosition;uniform float uHalf;
float gush(float x,float T,float f,float r){float c=x*f,i=floor(c),k=c-i;k=k*k*(3.-2.*k);float a=0.;for(float j=0.;j<2.;j++){float q=h2(vec2(i+j,f)),p=fract(T*r*(.8+.5*q)+q*7.+1.6*n2(vec2(T*.9+q*31.,(i+j)*3.7)));a+=(j<.5?1.-k:k)*p*p*smoothstep(1.,.80,p);}return a*1.35;}
/** Threads finer than the picture's points are left out, or they would glitter from afar. */
float thread(float w,float U,vec2 f,float px){return mix(.5,n2(vec2(w,U)*f),clamp(1.6-px*f.x*1.3,0.,1.));}
void main(){float fine=uHalf>3.?1.:2.6,x=vF.x*fine+vF.w*23.7,s=min(vF.z,1.),low=clamp(vF.z-1.,0.,1.),T=vF.y-uTime,wide=uHalf*fine,px=fwidth(vF.x*fine),apart=smoothstep(.02,.45,s);
float w=x+s*(4.5*(n2(vec2(s*2.1+3.,x*.16))-.5)+.35*sin(T*2.1+x*.7));
vec2 air=vec2(fbm(vec2(w*2.3+5.,T*3.1))-.5,fbm(vec2(w*2.7,T*2.6+9.))-.5);w+=air.x*mix(.25,1.1,apart);float U=T+air.y*mix(.10,.42,apart);
float mid=n2(vec2(w*1.25,s*2.3+5.)),S=mix(.72+.2*mid,smoothstep(.16,.78,n2(vec2(w*.42+11.,s*.9+2.))*.62+mid*.38),apart)*mix(vUp.y,1.,.55*smoothstep(.15,.9,s));
// past the ledge the strands have run together: denser and whiter the nearer the pool, with few gaps, but clear ones that wander
float gap=smoothstep(.30,.50,n2(vec2(w*.75+uTime*.06,low*1.1-uTime*.10+9.))+.10*low),join=smoothstep(.0,.55,low);S=mix(S,(.58+.42*mid)*gap,join);
float g=gush(w,U,.8,1.05)*.5+gush(w+3.7,U,2.1,1.7)*.5,fib=thread(w,U,vec2(7.,4.4),px)*.5+thread(w,U,vec2(15.,9.),px)*.3+thread(w,U,vec2(31.,17.),px)*.2;
float body=(S*(.46+.95*g*mix(.35,1.,apart)+.75*(fbm(vec2(w*1.5,U*2.6))-.45))+(fib-.5)*mix(.30,.38,apart))*(1.-smoothstep(wide*.62,wide*(.92+.75*s*mid),abs(vF.x*fine)))-.16*vF.w;
if(vF.z>1.)body*=smoothstep(.0,.9,abs(vW.x)-1.45+1.1*low*n2(vec2(low*2.3,4.+uTime*.2))+.9*(n2(vec2(T*2.2,step(0.,vW.x)*7.))-.5)); // the tongue of the ledge parts the water, which draws together again below it
float rag=(fbm(vec2(x*.8,uTime*.9))*3.2+n2(vec2(x*3.7,uTime*3.+4.))*.7)*(uHalf>3.?mix(.45,.30,low):.3);body*=smoothstep(rag*.2,rag+mix(1.2,.35,join),vUp.x);
// where it has come down on the ledge and runs on to its edge it begins in tongues, not in a line
if(uHalf>3.){float runs=smoothstep(.985,.995,vF.z)*smoothstep(1.02,1.,vF.z);body*=mix(1.,smoothstep(0.,.5,vUp.x/9.-.5*n2(vec2(x*.8,uTime*.6))),runs);}
float k=smoothstep(.10,.66,body*(1.+.45*uStorm.x));if(uHalf>3.&&low>.03)k*=mix(1.,soft(.4),smoothstep(.03,.15,low)); // and on the boulders of the basin it ends softly
float thin=uHalf<1.?1.:0.;if(thin>0.){ // the two thin falls of the court: a rope at the lip, then the air combs it apart; lower down more air than water, in gusts one can follow from the rim
float drop=smoothstep(.03,.75,s),sway=vF.x+uHalf*drop*1.3*(n2(vec2(T*.9,vW.z*.7))-.5),edge=abs(sway)/(uHalf*mix(.55,1.9,s))+drop*.9*(n2(vec2(T*2.7,sway<0.?3.:11.))-.5),gust=n2(vec2(T*2.3,vW.x*.3+4.)),comb=n2(vec2(vF.x*5.+1.4*sin(T*1.7),T*3.1));
k*=smoothstep(1.,mix(.55,.05,drop),edge+.5*drop*(comb-.4))*mix(1.,.16+.62*smoothstep(.22,.80,gust)*(.45+.75*comb),drop);}
float film=uHalf<3.&&thin<1.?smoothstep(.70,.96,vN.y):0.;k*=1.-.45*film; // where the stream of the well runs over a landing it is a film with the stone under it, white only where it falls
if(k<.01)discard;float white=smoothstep(.2,.85,body)*(1.-.6*thin*smoothstep(.03,.75,s))*(1.-.85*film);vec3 V=normalize(cameraPosition-vW);
float sD=shadowOf(uMapD,uShD,vW+vec3(0.,0.,.5),vec3(0.,.6,.8),SUN_D),sG=uW.y>.01?shadowOf(uMapG,uShG,vW+vec3(0.,0.,.5),vec3(0.,.6,.8),SUN_G):0.;
vec3 E=uSky*mix(.45,1.,smoothstep(-14.,20.,vW.y))+uSunCol*sD*(.55+.6*pow(max(dot(-V,SUN_D),0.),3.))+uGoldCol*sG*(.55+.9*pow(max(dot(-V,SUN_G),0.),3.))+uLampCol*.02*smoothstep(8.,-10.,vW.y);
vec3 col=E*vec3(.86,.92,.95)*(.42+.36*white+.22*fib+.25*(g-.3));
float al=k*mix(mix(.35,.72,join),mix(.93,.98,join),white)*(1.-.35*film);o=vec4(haze(max(col,0.),vW,cameraPosition)*al,al);}`

/** Mist: soft billows born where water strikes, rising and thinning. In them, at 42 degrees from the shadow of your own head, the bow. */
export const MIST_VS = /* glsl */ `${HEAD}in vec3 position;in vec4 aB;in vec4 aR;uniform mat4 viewMatrix;uniform mat4 projectionMatrix;uniform float uTime;out vec2 vU;out vec3 vW;out vec4 vK;
void main(){float life=fract(uTime/aR.y+aR.x);float r=aB.w*(.5+1.1*life);vec3 p=aB.xyz+vec3(sin(aR.z*6.28+life*2.)*1.6*life+life*aR.w*5.,life*(.5+1.9*aR.z*aR.z)*aB.w*.55,(.8+4.2*aR.x)*life);vec4 v=viewMatrix*vec4(p,1.);float an=aR.z*6.28+uTime*.05*(aR.x-.5);vec2 q=position.xy;v.xy+=vec2(cos(an)*q.x-sin(an)*q.y,sin(an)*q.x+cos(an)*q.y)*r;vU=q;vec3 up=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]),side=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);vW=p+(side*(cos(an)*q.x-sin(an)*q.y)+up*(sin(an)*q.x+cos(an)*q.y))*r;vK=vec4(smoothstep(0.,.15,life)*pow(1.-life,1.3)*smoothstep(.6,3.5,-v.z),aR.z,life,aB.y);gl_Position=projectionMatrix*v;}`
export const MIST_FS = /* glsl */ `${HEAD}in vec2 vU;in vec3 vW;in vec4 vK;out vec4 o;
${LIGHT}${NOISE}${SOFT}
uniform vec3 cameraPosition;
vec3 bow(float t){return clamp(vec3(smoothstep(.40,1.,t),1.-abs(t-.52)*3.,smoothstep(.58,.1,t)),0.,1.);}
void main(){float r=length(vU);if(r>1.)discard;float h=max(vW.y-vK.w,0.);
// drifts: one slow pattern goes through all the billows, so that they gather and open as a whole; thick at the foot, gone a few metres up
float drift=smoothstep(.34,.68,fbm(vec2(vW.x*.33-uTime*.16,vW.y*.55-uTime*.22)+vW.z*.21)),n=fbm(vU*1.7+vK.y*31.+vec2(0.,-uTime*.10));float a=smoothstep(1.,.15,r)*smoothstep(.22,.75,n)*vK.x*.44*drift*exp(-h*.42)*smoothstep(.0,.7,h);if(a<.002)discard;a*=soft(.7);
vec3 V=normalize(vW-cameraPosition);float sD=shadowOf(uMapD,uShD,vW,vec3(0.,1.,0.),SUN_D),sG=uW.y>.01?shadowOf(uMapG,uShG,vW,vec3(0.,1.,0.),SUN_G):0.;float pd=max(dot(V,SUN_D),0.),pg=max(dot(V,SUN_G),0.);
vec3 c=uSky*.62+uSunCol*sD*(.55+1.6*pow(pd,5.))+uGoldCol*sG*(.55+2.2*pow(pg,5.))+uLampCol*.035*smoothstep(6.,-12.,vW.y);
float ad=degrees(acos(clamp(dot(V,-SUN_D),-1.,1.))),ag=degrees(acos(clamp(dot(V,-SUN_G),-1.,1.)));float td=(ad-40.4)/2.2,tg=(ag-40.4)/2.2;
if(td>0.&&td<1.)c+=bow(td)*uSunCol*sD*uW.x*1.6;if(tg>0.&&tg<1.)c+=bow(tg)*uGoldCol*sG*1.6;
o=vec4(c*a,a);}`

/**
 * Water thrown up where the fall strikes: bursts that leave the pool or a boulder, open like a hand and fall back, no two of one height. aB: place and height in
 * metres; aR: when, how long, its own number, which way it leans.
 */
export const SPLASH_VS = /* glsl */ `${HEAD}in vec3 position;in vec4 aB;in vec4 aR;uniform mat4 viewMatrix;uniform mat4 projectionMatrix;uniform float uTime;uniform vec3 cameraPosition;out vec2 vU;out vec3 vW;flat out vec4 vK;
float h1(float n){return fract(sin(n*12.9898)*43758.5453);}
void main(){float t=uTime/aR.y+aR.x,n=floor(t),k=t-n,q=h1(n*1.7+aR.z*57.),H=aB.w*(.45+.95*q*q);vec3 p=aB.xyz+vec3((h1(n+aR.z*91.)-.5)*.7,0.,(h1(n*2.3+aR.z*13.)-.5)*.3);
vec3 side=normalize(cross(vec3(0.,1.,0.),cameraPosition-p));vec2 c=vec2(position.x,position.y*.5+.5);vW=p+side*(c.x*H*.75+aR.w*c.y*c.y*H*.32)+vec3(0.,c.y*H*1.05-.05,0.);vU=c;vK=vec4(k,n*3.1+aR.z*37.,H,aB.y);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`
export const SPLASH_FS = /* glsl */ `${HEAD}in vec2 vU;in vec3 vW;flat in vec4 vK;out vec4 o;
${LIGHT}${NOISE}${SOFT}
uniform vec3 cameraPosition;
void main(){float k=vK.x,y=vU.y,rise=1.-(1.-1.6*k)*(1.-1.6*k),x=vU.x/(.30+.75*y*sqrt(k)+.25*k); // it opens as it climbs
float ray=n2(vec2(x*4.+vK.y,1.7)),tip=max(rise,0.)*(.35+.75*ray)*(1.-.45*x*x); // each finger as high as it was thrown
float fall=smoothstep(.55,1.,k),bits=n2(vec2(x*11.+vK.y*3.,y*13.-k*9.))*.6+n2(vec2(x*23.+vK.y,y*27.-k*15.))*.4;
float body=smoothstep(tip+.03,tip-.22,y)*smoothstep(1.05,.55,abs(x))*mix(.95,.55,y/max(tip,.05));// near its root it is one body, thinner here and there but never open: holes in it showed dark stone and looked like dirt. It comes apart towards its tips, and as it falls
float q=max(fall,y*.9),part=smoothstep(mix(.02,.40,q),mix(.55,.76,q),bits+.22*(1.-y));body*=max(part,.85*(1.-.5*fall)*smoothstep(1.35,.3,y/max(tip,.05)));
// it has no lower border: it thins out over a hand or two above what it was thrown up from, unevenly; nor any at its sides, its top, or where a stone stands in it
float foot=smoothstep(0.,.06+.14*vK.z,vW.y-vK.w-.10*vK.z*n2(vec2(x*3.1+vK.y,k*2.+5.)))*smoothstep(1.,.82,abs(vU.x))*smoothstep(1.,.86,y);
float a=clamp(body,0.,1.)*(1.-fall*fall)*smoothstep(0.,.08,k)*foot;if(a<.01)discard;a*=soft(.25+.2*vK.z);
float sD=shadowOf(uMapD,uShD,vW+vec3(0.,.1,.2),vec3(0.,1.,0.),SUN_D),sG=uW.y>.01?shadowOf(uMapG,uShG,vW+vec3(0.,.1,.2),vec3(0.,1.,0.),SUN_G):0.;vec3 V=normalize(cameraPosition-vW);
vec3 c=(uSky*.80+uSunCol*sD*(.55+.6*pow(max(dot(-V,SUN_D),0.),3.))+uGoldCol*sG*(.55+.9*pow(max(dot(-V,SUN_G),0.),3.))+uLampCol*.02)*vec3(.86,.92,.95)*(.68+.24*bits);a*=.88;o=vec4(haze(c,vW,cameraPosition)*a,a);}`

/** Shafts of light: hollow prisms, brightest face-on, with slow dust in them. */
export const SHAFT_VS = /* glsl */ `${HEAD}in vec3 position;in vec3 normal;in vec2 uv;in vec2 aKind;uniform mat4 viewMatrix;uniform mat4 projectionMatrix;out vec3 vW;out vec3 vN;out vec2 vU;flat out vec2 vK;void main(){vW=position;vN=normal;vU=uv;vK=aKind;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`
export const SHAFT_FS = /* glsl */ `${HEAD}in vec3 vW;in vec3 vN;in vec2 vU;flat in vec2 vK;out vec4 o;
${LIGHT}
uniform vec3 cameraPosition;uniform float uShaft;
void main(){vec3 V=cameraPosition-vW;float d=length(V);V/=d;float k=pow(max(abs(dot(normalize(vN),V)),1e-4),1.6);
float n=.65+.35*sin(vW.x*1.7+uTime*.21+sin(vW.y*1.1-uTime*.17)*1.4)*sin(vW.z*1.3-uTime*.13+vW.y*.6);
float e=smoothstep(0.,.35,vU.x)*smoothstep(1.,.65,vU.x)*smoothstep(0.,.10,vU.y)*pow(max(1.-vU.y,1e-4),1.35)*smoothstep(.4,3.,d);o=vec4((vK.x<.5?uSunCol:uGoldCol)*k*n*e*vK.y*uShaft*(uRain>0.&&vK.x<.5?1.-.95*uRain*uW.z*(1.-uFlare):1.),0.);}`

/** Flames: camera-facing quads, one draw. Their glow is the lens's, added in post. */
export const FLAME_VS = /* glsl */ `${HEAD}in vec3 position;in vec4 aAt;in float aSize;uniform mat4 viewMatrix;uniform mat4 projectionMatrix;uniform float uTime;uniform vec4 uStorm;uniform sampler2D uMapR;uniform mat4 uShR;out vec2 vU;out float vS;out float vG;void main(){vU=position.xy;vS=aAt.w;vG=0.;if(uStorm.x>.01){vec4 a=uShR*vec4(aAt.x,aAt.y+.4,aAt.z,1.);vG=(.18*uStorm.x+uStorm.y)*(textureLod(uMapR,a.xy*.5+.5,0.).r<a.z*.5+.498?.3:1.);}vec4 c=viewMatrix*vec4(aAt.xyz,1.);c.xy+=position.xy*1.1*aSize;gl_Position=projectionMatrix*c;}`
export const FLAME_FS = /* glsl */ `${HEAD}in vec2 vU;in float vS;in float vG;out vec4 o;uniform float uTime;
void main(){float t=uTime*2.2+vS*17.;vec2 p=vU*1.1;float sway=(sin(t*1.3)+sin(t*2.9)*.5)*.018*smoothstep(-.05,.3,p.y);if(vG>0.){sway+=vG*(.075+.045*sin(t*4.7)+.03*sin(t*9.1))*smoothstep(-.05,.3,p.y);p.y=(p.y+.055)*(1.+vG*(.35+.30*sin(t*6.1)))-.055;}p.x-=sway;float y=(p.y+.055)/(.30*(.86+.30*fract(vS*7.13)+.035*sin(t*2.3)));/* no two of one height */float w=max(.052*sqrt(clamp(y,0.,1.))*pow(max(0.,1.-y),1.05)*2.35,1e-4),x=clamp(1.-p.x*p.x/(w*w),0.,1.),core=x*(2.-x)*smoothstep(0.,.05,y)*step(y,1.),foot=smoothstep(.34,.05,y);
vec3 fire=mix(vec3(.30,.065,.005),vec3(.95,.37,.032),x*smoothstep(1.05,.45,y))+vec3(2.6,1.7,.62)*smoothstep(.80,1.,x)*smoothstep(.16,.30,y)*smoothstep(.72,.42,y);fire=mix(fire,vec3(.008,.030,.120),foot*(1.-.70*x));fire*=1.-.55*foot*x;/* orange at its edge and tip, yellow within, a small hot heart, blue at its foot, clear about the wick; so dim because by night the eye opens twenty times: any brighter and the film shows a white almond */
float g=exp(-length(vU*vec2(1.,.9))*9.)*.045*(.92+.08*sin(t*3.7));g*=smoothstep(1.,.6,length(vU))*mix(.06,1.,smoothstep(-.16,.06,vU.y));/* less of it over the bowl, or that looks like lit paper */
o=vec4(fire*core+vec3(1.,.42,.12)*g,0.);}`

export const DUST_VS = /* glsl */ `${HEAD}in vec3 position;uniform mat4 viewMatrix;uniform mat4 projectionMatrix;uniform vec3 uEye;uniform float uTime;uniform float uPx;out float vA;
void main(){vec3 p=position*16.+vec3(sin(uTime*.05+position.z*40.)*.8,-uTime*.03*(.4+position.x),cos(uTime*.04+position.x*30.)*.8);p=uEye+mod(p-uEye,16.)-8.;vec4 v=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;float d=-v.z;vA=smoothstep(.4,1.4,d)*smoothstep(8.,4.,d)*(.4+.6*sin(uTime*.6+position.x*200.));gl_PointSize=clamp(uPx*.010/d,1.,4.);}`
export const DUST_FS = /* glsl */ `${HEAD}in float vA;out vec4 o;uniform vec3 uCol;void main(){float r=length(gl_PointCoord-.5);o=vec4(uCol*max(vA,0.)*smoothstep(.5,.1,r),0.);}`

/** A soft shadow where something stands. */
export const CONTACT_FS = `${HEAD}in vec2 vU;out vec4 o;void main(){float d=length(vU*2.-1.);o=vec4(0.,0.,0.,.62*pow(max(0.,1.-d),1.4));}`
export const CONTACT_VS = `${HEAD}in vec3 position;in vec2 uv;uniform mat4 modelMatrix;uniform mat4 viewMatrix;uniform mat4 projectionMatrix;out vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}`
