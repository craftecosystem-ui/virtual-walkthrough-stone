/**
 * Every shader in the museum. Everything renders in linear HDR; exposure and the film curve are applied once, in post.ts.
 * There are no engine lights: two sun maps drawn once, bounced light traced offline into the vertices, the sky a photograph
 * whose own sun and brightness light the stone. The number of compiled programs is fixed, so nothing stalls on a walk.
 */
import { COLOSSUS, COURT, FALL, FRIEZE, HALL, JALI, MARBLE, MONO, NAVE, NAVE_BEAM, inWing, SIDE, STAR, SUN_DAY, SUN_GOLD, WELL, WINDOW } from '../world/plan'
import skies from '../world/skies.json'

const f = (n: number) => (Number.isInteger(n) ? `${n}.` : n.toFixed(5))
const v3 = (v: readonly number[]) => `vec3(${v.map(f).join(',')})`
/** The Bazaar's own axes: from the middle of the court out along the street, and across it. */
const MARKET = (() => { const c = inWing('bazaar', 0), a = inWing('bazaar', 1), b = inWing('bazaar', 0, 1); return { c, out: [a[0] - c[0], a[1] - c[1]], side: [b[0] - c[0], b[1] - c[1]] } })()
export const HEAD = `precision highp float;precision highp int;precision highp sampler2DArray;precision highp sampler2DShadow;\n#define LITE 1\n#define PHOTO 0\n#define MAPPED 0\n#define SHEETS 0\n`

/** Light shared by stone, sculpture and water. uW = weights of day, evening, night (they sum to 1). */
export const LIGHT = /* glsl */ `
uniform vec3 uW;uniform vec3 uSunCol;uniform vec3 uGoldCol;uniform vec3 uSky;uniform vec3 uLampCol;uniform float uTime;uniform vec3 uSkyK;uniform float uHaze;
uniform vec4 uWater;uniform vec4 uSimBox;uniform sampler2D uSim;uniform float uRain;uniform vec4 uTorch;
uniform mat4 uShD;uniform mat4 uShG;uniform sampler2DShadow uMapD;uniform sampler2DShadow uMapG;uniform sampler2DArray uSkyT;
const vec3 SUN_D=${v3(SUN_DAY)};const vec3 SUN_G=${v3(SUN_GOLD)};const vec3 BEAM=${v3(NAVE_BEAM)};const float PI=3.14159265;
/** The photographed sky, turned so its sun stands where the shadows say it does. */
vec3 skyAt(vec3 d,float lod){float a=atan(d.x,-d.z)/6.2831853;float v=clamp(acos(clamp(d.y,-1.,1.))/1.5707963,0.,.985);vec3 c=vec3(0.);
if(uW.x>.003){vec3 q=textureLod(uSkyT,vec3(a-(${f(Math.atan2(SUN_DAY[0], -SUN_DAY[2]) / (2 * Math.PI))})+${f(skies.day.u)},v,0.),lod).rgb;c+=pow(q,vec3(2.4))*vec3(.90,1.05,.97)*${f(skies.day.range)}*uSkyK.x*uW.x;}
if(uW.y>.003){vec3 q=textureLod(uSkyT,vec3(a-(${f(Math.atan2(SUN_GOLD[0], -SUN_GOLD[2]) / (2 * Math.PI))})+${f(skies.gold.u)},v,1.),lod).rgb;c+=pow(q,vec3(2.4))*${f(skies.gold.range)}*uSkyK.y*uW.y;}
if(uW.z>.003){vec3 q=textureLod(uSkyT,vec3(a-(${f(Math.atan2(SUN_DAY[0], -SUN_DAY[2]) / (2 * Math.PI))})+${f(skies.night.u)},v,2.),lod).rgb;c+=pow(q,vec3(2.4))*${f(skies.night.range)}*uSkyK.z*uW.z;}
if(uRain>.001)c=mix(c,vec3(dot(uSky,vec3(.3,.55,.15)))*vec3(.95,1.,1.08)*(.72+.75*max(d.y,0.)),uRain*.94)*(1.-.72*uRain*uW.z); // cloud from edge to edge, brighter overhead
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
float shadowOf(sampler2DShadow m,mat4 M,vec3 w,vec3 n,vec3 l){float c=dot(n,l);if(c<=0.)return 0.;vec4 q=M*vec4(w+n*(.07+.15*(1.-c)),1.);vec3 p=q.xyz*.5+.5;if(any(lessThan(p,vec3(0.)))||any(greaterThan(p,vec3(1.))))return 1.;
float s=soft(m,p);return s>0.?s*gather(w,l):0.;}
/** Evening light through the nave's horseshoe window, worked out exactly rather than from a map. */
float naveBeam(vec3 w){if(w.x<${f(WINDOW.x + 1)})return 0.;vec2 a=w.yz+BEAM.yz*(${f(WINDOW.x)}-w.x)/BEAM.x,b=w.yz+BEAM.yz*(${f(NAVE.x0)}-w.x)/BEAM.x,c=vec2(${f(WINDOW.y)},${f(WINDOW.z)});float q=max(length(a-c),w.x>${f(NAVE.x0)}?length(b-c):0.);return .12*smoothstep(${f(WINDOW.r + 0.5)},${f(WINDOW.r - 1.1)},q);}
/** In the nave and its window: there the evening comes in by that alone. */
bool inNave(vec3 w){return w.x>${f(WINDOW.x + 1.5)}&&w.x<${f(NAVE.x1 + 3)}&&abs(w.z-(${f(NAVE.zc)}))<${f(NAVE.half + 2.6)}&&w.y<14.5;}
/** Daylight through the hall's carved screens: the lattice itself is the mask, softer the further it has fallen. */
float jali(vec3 w,out vec3 l){float s=sign(w.x),run=${f(HALL.x)}-abs(w.x);l=normalize(vec3(s,${f(JALI.slope)},0.));if(w.z>${f(HALL.z0)}||w.z<${f(HALL.z1)}||run<-.1||run>14.)return 0.;
float y=w.y+run*${f(JALI.slope)},z=min(abs(w.z-(${f(JALI.z[0])})),abs(w.z-(${f(JALI.z[1])})));float dz=abs(w.z-(${f(JALI.z[0])}))<abs(w.z-(${f(JALI.z[1])}))?w.z-(${f(JALI.z[0])}):w.z-(${f(JALI.z[1])});
float k=.03+run*.012,win=smoothstep(${f(JALI.half)}+k,${f(JALI.half)}-k,z)*smoothstep(${f(JALI.y0)}-k,${f(JALI.y0)}+k,y)*smoothstep(${f(JALI.y1)}+k,${f(JALI.y1)}-k,y);if(win<=0.)return 0.;
float c=${f(JALI.pitch * Math.SQRT2)},a=dz+${f(JALI.half)}-(y-${f(JALI.y0)}),b=-dz+${f(JALI.half)}-(y-${f(JALI.y0)});a=abs(fract(a/c+.5)-.5)*c;b=abs(fract(b/c+.5)-.5)*c;float h=${f((JALI.bar * Math.SQRT2) / 2)};
return win*smoothstep(h-k,h+k,a)*smoothstep(h-k,h+k,b)*exp(-run*.07);}

const vec3 SOAK=vec3(.26,.058,.070);
/** The light water scatters back: green in the moat, bluer in the well. */
vec3 murk(vec3 d){vec3 l=uSky*.6+uSunCol*.16+uGoldCol*.12+uLampCol*.012;return l*vec3(.016,.075,.066)*(.55+.45*max(d.y,0.)+.2*d.y);}
vec3 haze(vec3 c,vec3 w,vec3 eye){vec3 d=w-eye;float L=length(d);
if(uWater.x>.5&&eye.y<uWater.y){vec3 n=d/max(L,1e-4);float q=n.y>1e-3?min(L,(uWater.y-eye.y)/n.y):L;vec3 m=eye+n*min(q,3.5)*.5;float ray=net((m.xz+SUN_D.xz/SUN_D.y*(uWater.y-m.y))*.7,uTime*.6);return c*exp(-q*SOAK)+murk(n)*(1.-exp(-q*.16))*(1.+(uW.x+uW.y)*.55*min(ray,1.5));}
if(L<40.)return c;d/=L;float k=1.-exp(-(L-40.)*uHaze);vec3 h=skyAt(normalize(vec3(d.x,max(d.y,.03),d.z)),5.);float s=max(dot(d,SUN_G),0.);return mix(c,h*(1.+uW.y*pow(s,8.)*.8),k);}
float ggx(vec3 n,vec3 v,vec3 l,float r){vec3 h=normalize(v+l);float a=r*r,a2=a*a,nh=max(dot(n,h),0.),nl=max(dot(n,l),0.),nv=max(dot(n,v),.05),d=nh*nh*(a2-1.)+1.;float k=(r+1.)*(r+1.)*.125;float vis=.25/((nl*(1.-k)+k)*(nv*(1.-k)+k));float fr=.04+.96*pow(1.-max(dot(v,h),0.),5.);return min(a2/(PI*d*d)*vis*fr*nl*PI,24.);}
float wetness(vec3 w){float a=smoothstep(15.,5.,length(vec2(max(abs(w.x)-${f(FALL.half)},0.),max(abs(w.z-(${f(FALL.z + 11)}))-11.,0.))));float m=max(abs(w.x),abs(w.z-(${f(MONO.z)})));return clamp(a+step(abs(m-${f((MONO.moatIn + MONO.moatOut) / 2)}),3.1)*smoothstep(.1,-.15,w.y)+step(w.z,${f(WELL.zc + 24)})*smoothstep(-13.4,-14.,w.y),0.,1.);}
`

export const STONE_VS = /* glsl */ `${HEAD}
in vec3 position;in vec3 normal;in vec4 _surface;in vec4 _light;in vec4 _tint;uniform vec3 uLo;uniform float uExt;uniform mat4 viewMatrix;uniform mat4 projectionMatrix;
#if MAPPED
in vec4 _map;in vec4 _tan;in vec4 aAt;in vec2 aOff;uniform vec2 uSpan; // a room lit point by point: place on its light map and on the carving, the way across, and for pillars where each stands and its turn (the walls have none, and read 0,0,0,1)
invariant gl_Position;out vec4 vMap;out vec3 vTan;flat out vec3 vCut;vec3 turn(vec3 p){return vec3(aAt.w*p.x+aAt.z*p.z,p.y,aAt.w*p.z-aAt.z*p.x);}
#else
vec3 turn(vec3 p){return p;}
#endif
out vec3 vW;out vec3 vN;out vec4 vL;out vec4 vT;out float vAO;flat out int vM;
void main(){vW=turn(uLo+position*uExt);vN=turn(normal);vAO=_surface.y/255.;vL=_light;vT=vec4(_tint.rgb,_surface.z/255.);vM=int(_surface.x+.5);
#if MAPPED
vW+=vec3(aAt.x,0.,aAt.y);vTan=turn(_tan.xyz);vMap=vec4(_map.xy*uSpan+aOff,_map.z*32.,_map.w*3.-1.);vCut=vec3(floor(abs(_tan.w)*127./5.+.5)-1.,sign(_tan.w),fract(sin(dot(aAt.xy,vec2(12.98,78.2)))*437.5));
#endif
gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`

export const STONE_FS = /* glsl */ `${HEAD}
in vec3 vW;in vec3 vN;in vec4 vL;in vec4 vT;in float vAO;flat in int vM;out vec4 o;
// MAPPED: a room lit point by point. SHEETS: its carving is laid on by the stone's own points; without, by where it stands (course())
#if MAPPED
in vec4 vMap;in vec3 vTan;flat in vec3 vCut;uniform sampler2DArray uLit;uniform vec4 uMost;
#endif
#if SHEETS
uniform sampler2DArray uCut;
#else
uniform sampler2DArray uCarve;uniform sampler2DArray uPanel;
#endif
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
Rock rock(vec3 w,vec3 N,int L,float sc,bool m){vec3 p=w*sc,dx=gX*sc,dy=gY*sc,b=pow(abs(N),vec3(LITE==1?14.:8.));b/=b.x+b.y+b.z;b=max(b-(LITE==1?.14:.06),0.);b/=b.x+b.y+b.z;Rock R=Rock(vec3(0.),0.,vec3(0.),0.,0.);vec4 c,n;
if(b.x>0.){tap(vec2(p.z,-p.y),L,m,vec2(dx.z,-dx.y),vec2(dy.z,-dy.y),c,n);R.c+=c.rgb*b.x;R.h+=c.a*b.x;R.nd+=vec3(0.,n.g*2.-1.,n.r*2.-1.)*b.x;R.r+=n.b*b.x;R.ao+=n.a*b.x;}
if(b.y>0.){tap(p.xz,L==0?1:L,m,dx.xz,dy.xz,c,n);R.c+=c.rgb*b.y;R.h+=c.a*b.y;R.nd+=vec3(n.r*2.-1.,0.,1.-n.g*2.)*b.y;R.r+=n.b*b.y;R.ao+=n.a*b.y;}
if(b.z>0.){tap(vec2(p.x,-p.y),L,m,vec2(dx.x,-dx.y),vec2(dy.x,-dy.y),c,n);R.c+=c.rgb*b.z;R.h+=c.a*b.z;R.nd+=vec3(n.r*2.-1.,n.g*2.-1.,0.)*b.z;R.r+=n.b*b.z;R.ao+=n.a*b.z;}return R;}
Rock lerp(Rock a,Rock b,float t){return Rock(mix(a.c,b.c,t),mix(a.h,b.h,t),mix(a.nd,b.nd,t),mix(a.r,b.r,t),mix(a.ao,b.ao,t));}
/** Close to, true size; far off, the same stone read larger, so a cliff is never wallpaper. */
Rock rockLod(vec3 w,vec3 N,int L,float sc,bool m,float dist){float k=log2(max(dist,1.)/14.)/2.2;float i=floor(max(k,0.)),t=smoothstep(LITE==1?.80:.55,1.,max(k,0.)-i);Rock a=rock(w,N,L,sc*pow(.31,i),m);if(t>0.)a=lerp(a,rock(w,N,L,sc*pow(.31,i+1.),m),t);return a;}
float broad(vec2 u){return textureLod(uRock,vec3(u,6.),0.).a;}
// the floor as Agra's masons laid it: slabs of two whites, a star and cross drawn in slips of black stone two fingers wide, and small lozenges
// of red and green stone at the crossings. Every slip is its own piece, a little lighter or darker than the next, and no line is quite true.
vec3 inlay(vec2 u,vec3 base,float fw){vec2 wob=(vec2(broad(u*.9),broad(u.yx*.9+.4))-.5)*.0022,c=fract(u*.5)-.5+wob,a=abs(c);vec2 id=floor(u*.5);float sq=max(a.x,a.y),di=(a.x+a.y)*.7071,star=min(sq,di),r=length(c);vec2 k=.5-a;float cor=(k.x+k.y)*.7071;
float w=fw*.5+.0006,vein=clamp(dot(base,vec3(.33))/.62,.35,1.25),an=floor((atan(c.y,c.x)/6.2831853+.5)*16.),one=fract(sin(dot(id,vec2(12.98,78.2))+an*37.7)*4375.5);
#define SET(d,e,col) o=mix(o,col,smoothstep(w,-w,(d)-(e)))
#define SLIP(d,e,t,col) o=mix(o,col,smoothstep(w,-w,abs((d)-(e))-(t))*min(1.,(t)/w))
vec3 slab=base*(.93+.12*fract(sin(dot(id,vec2(39.3,11.1))+step(star,.27)*7.)*917.3)),o=slab,jet=vec3(.030,.031,.033)*(.7+.9*one)*vein,red=vec3(.155,.062,.040)*(.7+.6*one)*vein,green=vec3(.040,.058,.043)*(.75+.6*one)*vein;
SET(star,.27,slab*vec3(.93,.925,.91));SLIP(star,.270,.0062,jet);SLIP(star,.247,.0016,jet);
float q=min(max(a.x,a.y),(a.x+a.y)*.7071);SET(q,.066,jet);SET(q,.060,slab*.98);SET(q,.038,red);
SET(cor,.090,jet);SET(cor,.084,slab*.96);SET(cor,.052,green);
SLIP(min(abs(c.x),abs(c.y)),0.,.0004,slab*.45);SLIP(min(k.x,k.y),0.,.0004,slab*.45);
return mix(o,base*.86,smoothstep(.10,.45,fw));}
#if !SHEETS
// The mason's work, too fine for the mesh: which sheet of relief (scripts/world/carve.py) lies here, and where on it. x: sheet, or -1; yz: place; w: metres to a sheet's width
vec4 course(vec3 w,vec3 n,float u){float y=w.y;
if(w.z<${f(WELL.zc + WELL.half)}){ // the third cutting, and the ledge over the arcade of the Descent
if(abs(w.x)<${f(WELL.half + 0.2)})return y>9.05&&y<10.15&&max(abs(w.x),abs(w.z-(${f(WELL.zc)})))>30.4?vec4(1.,u/2.64,(y-9.05)/1.1,2.64):vec4(-1.);
if(w.x<0.){float a=atan(w.z-(${f(STAR.zc)}),w.x-(${f(STAR.x)}))*${f(STAR.r)};return y<.88?vec4(1.,a/2.094,y/.88,2.094):y>5.05&&y<5.72?vec4(1.,a/1.571,(y-5.05)/.67,1.571):vec4(-1.);}
if(w.x<${f(FRIEZE.x1 + 0.5)}){float c=mod(w.x-${f(FRIEZE.x0 - FRIEZE.bay / 2)},${f(FRIEZE.bay)})-${f(FRIEZE.bay / 2)};if(abs(n.z)<.9)return vec4(-1.);
if(abs(c)<.54&&y<7.3)return y>.45?vec4(3.,c/1.08+.5,(y-.45)/3.425,1.08):vec4(-1.);return y>6.55&&y<7.28?vec4(1.,u/1.75,(y-6.55)/.73,1.75):y>7.72&&y<8.5?vec4(1.,u/1.87,(y-7.72)/.78,1.87):vec4(-1.);}
if(w.x>${f(COLOSSUS.base - 0.3)}&&abs(w.z-(${f(COLOSSUS.zc)}))<${f(COLOSSUS.baseHalf + 0.1)})return y>.31&&y<1.33?vec4(1.,u/2.45,(y-.31)/1.02,2.45):vec4(-1.);
return y>9.22&&y<9.98?vec4(1.,u/1.82,(y-9.22)/.76,1.82):y>12.4&&y<14.4?vec4(2.,u/2.,(y-12.4)/2.,2.):vec4(-1.);}
if(w.z<${f(HALL.z0)}){ // the hall's pillars: a pair of niches on each face of the foot, creeper round the shaft
vec2 p=mod(w.xz-vec2(3.,${f(HALL.z0)})+3.,6.)-3.;float r=length(p);if(max(abs(p.x),abs(p.y))>1.0||w.z>${f(HALL.z0 - 4)})return vec4(-1.);
if(y<3.3){float c=abs(n.x)>abs(n.z)?-sign(n.x)*p.y:sign(n.z)*p.x;return y>.72&&y<2.5?vec4(2.,c/1.84,(y-.72)/1.78,1.84):y>2.5&&y<3.27?vec4(1.,c/1.84,(y-2.5)/.77,1.84):vec4(-1.);}
float a=atan(p.y,p.x)/6.2831853;return y>3.62&&y<4.62?vec4(1.,-a*2.,(y-3.62),2.63):y>4.75&&y<5.55?vec4(0.,-a*6.,(y-4.75)/.8,.88):y>7.45&&y<8.45?vec4(1.,-a*2.,(y-7.45),2.5):vec4(-1.);}vec2 t=abs(w.xz-vec2(0.,${f(MONO.z)}));float m=max(t.x,t.y);
if(m<${f(MONO.half * 1.08)}){ // the tower: two storeys of niches between mouldings, then each tier a net of dormers under a moulding
if(abs(w.x)<${f(MONO.half * 0.36 + 0.02)}&&w.z>${f(MONO.z + MONO.half - 0.1)}){if(y>5.95&&y<7.2)return vec4(1.,u/3.,(y-5.95)/1.25,3.);if(abs(w.x)<2.65&&y<7.3)return vec4(-1.);}
if(y<.9)return vec4(1.,u/2.1,y/.9,2.1);if(y>1.78&&y<3.42)return vec4(2.,u/1.64,(y-1.78)/1.64,1.64);if(y>3.42&&y<4.22)return vec4(1.,u/1.92,(y-3.42)/.8,1.92);if(y>4.22&&y<5.86)return vec4(2.,u/1.64+.25,(y-4.22)/1.64,1.64);
if(y<7.3||y>30.)return vec4(-1.);float q=y-7.3,b=2.35+1.15/22.,k=floor((b-sqrt(max(b*b-4.*(1.15/22.)*q,0.)))/(2.*1.15/22.)+.0005);k=clamp(k,0.,11.);float h=2.35-1.15*k/11.,v=(q-(b*k-1.15/22.*k*k))/h;
if(v<.42)return vec4(0.,u/(h*.42)+k*.5,v/.42,h*.42);if(v>.5&&v<.62)return vec4(1.,u/(h*.288),(v-.5)/.12,h*.288);if(v>.72)return vec4(1.,u/(h*.672),(v-.72)/.28,h*.672);return vec4(-1.);}
vec2 e=vec2(${f(COURT.x)},${f(COURT.z)})-abs(w.xz);bool side=abs(n.x)>.5;float in_=side?e.x:e.y,run=side?w.z:w.x;
if(e.x>3.&&e.x<7.&&y<7.4){ // the cloister: its lintel, and the feet and shafts of its pillars
if(y>6.25)return side&&in_>5.9&&in_<6.4?vec4(1.,u/2.64,(y-6.25)/1.1,2.64):vec4(-1.);vec2 p=vec2(abs(w.x)-29.,mod(w.z+35.5+3.2,6.4)-3.2);if(max(abs(p.x),abs(p.y))>.95)return vec4(-1.);
if(y>.5&&y<1.8){float c=side?-sign(n.x)*p.y:sign(n.z)*sign(w.x)*p.x;return vec4(2.,c/1.38,(y-.5)/1.3,1.38);}float q=atan(p.y,p.x)/6.2831853;return y>2.05&&y<2.7?vec4(1.,-q*3.,(y-2.05)/.65,1.32):y>2.75&&y<3.2?vec4(0.,-q*8.,(y-2.75)/.45,.5):vec4(-1.);}if(in_<-.3||in_>1.1||y>35.)return vec4(-1.);
if(side&&in_>.42&&y>8.2&&y<12.){float c=mod(run+4.,8.)-4.;return abs(c)<.56?vec4(3.,c/1.1+.5,(y-8.2)/3.8,1.1):vec4(-1.);}
if(!side&&in_>.52&&y<12.&&y>.4){float c=mod(run+3.75,7.5)-3.75;return abs(c)<.56&&w.z<0.?vec4(3.,c/1.1+.5,y/3.8,1.1):vec4(-1.);}
if(in_>.6)return vec4(-1.);
float l=y>29.7?29.7:y>21.7?21.7:y>13.7?13.7:-9.;float v=y-l;if(v<1.1)return vec4(1.,u/2.64,v/1.1,2.64);if(y>19.1&&y<20.05)return vec4(1.,u/2.28,(y-19.1)/.95,2.28);if(y>27.1&&y<28.05)return vec4(1.,u/2.28,(y-27.1)/.95,2.28);if(y>30.85&&y<33.05)return vec4(2.,u/2.2,(y-30.85)/2.2,2.2);
return vec4(-1.);}
#endif
vec3 boxed(vec3 w,vec3 r){r=mix(r,vec3(1e-4),lessThan(abs(r),vec3(1e-4)));vec3 a=(uBoxHi-w)/r,b=(uBoxLo-w)/r,m=max(a,b);float t=min(min(m.x,m.y),m.z);return w+r*t-uCubeP;}
/** A face the sun only just grazes: its carving would stand in its own shadow, not flash point by point. */
#if MAPPED
float raked(vec3 n,vec3 l){return smoothstep(0.,.14,dot(n,l));}
#else
#define raked(n,l) 1.
#endif
void main(){int M=vM;float gilt=0.;gX=dFdx(vW);gY=dFdy(vW);float fw=max(length(gX),length(gY));
// in a room lit point by point the light comes from its map, with the side it leans from; everywhere else from the stone's corners
const bool mapped=MAPPED==1,sheets=SHEETS==1;float pAO=vAO;vec4 pL=vL,pT=vT,lean=vec4(0.);vec3 gT=vec3(1.,0.,0.),gB=vec3(0.,1.,0.);
#if MAPPED
vec4 du=vec4(dFdx(vMap.zw),dFdy(vMap.zw));{vec4 a=texture(uLit,vec3(vMap.xy,0.)),b=texture(uLit,vec3(vMap.xy,1.));lean=(texture(uLit,vec3(vMap.xy,2.))-.5)*4.;pL=vec4(a.r,a.b*sqrt(uMost.y*2.),a.a*sqrt(uMost.z*2.),b.b*sqrt(uMost.w/1.6));vec3 c=max(vec3(b.rg,1.-b.r-b.g),0.);pT=vec4(sqrt(c/max(c.r,max(c.g,c.b))),a.g*sqrt(uMost.x));pAO=b.a;}
#endif
vec3 gN=normalize(vN),N=gN,V=cameraPosition-vW;float dist=length(V);V/=dist;
// (a room whose carving is laid on point by point says itself where its gold is; the hall's rule holds for its pillars)
// gold leaf laid on open-air arches four hundred monsoons ago: stone again, with a little left in the hollows
if(!sheets&&vM==9&&abs(vW.x)<${f(COURT.x + 0.6)}&&abs(vW.z)<${f(COURT.z + 1)}&&vW.y>1.6&&vW.y<34.5&&max(abs(vW.x),abs(vW.z-(${f(MONO.z)})))>1.2){M=1;gilt=1.;}
// indoors too the leaf has mostly gone from the carving; in the White Gallery the arches are left as cut marble
else if(M==9){if(!sheets&&vW.x<${f(MARBLE.x0)}&&vW.z>${f(MARBLE.zc - MARBLE.half - 4)}&&vW.z<${f(MARBLE.zc + MARBLE.half + 4)}){if(vW.y>.44&&(abs(vW.z-(${f(MARBLE.zc)}))>${f(MARBLE.half - 1)}||vW.x<${f(MARBLE.x1 - 1.5)}&&length(vW.xz-vec2(${f(MARBLE.domeX)},${f(MARBLE.zc)}))>4.))M=3;}
else if(abs(vW.x)<${f(HALL.x)}&&vW.z<${f(HALL.z0)}&&vW.z>${f(HALL.z1)}){if(vW.y>3.&&abs(vW.x)>1.9){M=1;gilt=1.;}}
else if(!sheets&&vW.z<${f(WELL.zc + WELL.half)}&&(vW.x>${f(FRIEZE.x0)}&&abs(vW.z-(${f(FRIEZE.zc)}))>${f(FRIEZE.half - 0.9)}||vW.x<${f(-WELL.half)}&&vW.y<5.&&length(vW.xz-vec2(${f(STAR.x)},${f(STAR.zc)}))>${f(STAR.r - 1.3)})){M=1;gilt=1.;}}
vec4 K=LOOK[M];vec3 T=pT.rgb*pT.rgb;T=mix(vec3(dot(T,vec3(.3,.55,.15))),T,.62);vec4 L=pL*pL;float open=L.x,bsky=pT.a*pT.a;
#if MAPPED
gT=normalize(vTan-gN*dot(vTan,gN)+vec3(1e-6));gB=cross(gN,gT);
#endif
Rock R;vec3 A;float relief=K.z,gloss=0.;
vec2 wall=vec2(vW.x+vW.z,vW.y);float up=N.y;float m1=broad(vW.xz*.019+wall.yx*.011),m2=broad(vec2(wall.x*.0061,wall.y*.013)+.31);
// Each pixel is one stone, with at most one other laid over it. Both are named first and looked up once here: written out in
// every branch instead, the lookup is compiled a dozen times over, and Windows keeps the visitor waiting for each copy.
bool land=!sheets&&(M==11||M==10),on;int oL=1;float oS=.31,oD=dist,ow=0.;on=false;
if(land){ow=(.90-N.y)*3.4+(m1-.47)*2.3+(broad(vW.zx*.0023+.7)-.5)*1.3;on=ow>-.9;oL=0;oS=.15;oD=dist*.65;}
else if(!sheets&&M==0){ow=smoothstep(LITE==1?.50:.42,LITE==1?.60:.66,m1*.7+m2*.35);on=ow>0.;}
else if(M==1||M==7||M==6||M==12||M==2&&vW.z>${f(HALL.z0)}){ow=smoothstep(LITE==1?.57:.50,LITE==1?.67:.72,m1*.65+m2*.45+(1.-pAO)*.25);on=ow>0.;oL=M==6?6:1;oS=.37;}
R=rockLod(vW,N,land?7:LAY[M],land?.5:K.x,land||K.w>.5,land||K.w>.5?dist:0.);Rock over=R;if(on)over=rockLod(vW,N,oL,oS,true,oD);
if(land){ // country rock: scree and desert floor where it lies flat, banded cliff where it stands
float st=on?smoothstep(-.12,.18,ow+(over.h-R.h)*.9):0.;R=lerp(R,over,st);
float band=broad(vec2(vW.y*.0047,.5+vW.x*.00003)),b2=broad(vec2(vW.y*.021,.2+vW.z*.00005));vec3 rock1=mix(vec3(1.18,.92,.80),vec3(1.55,1.75,2.3),smoothstep(.45,.75,band)*.8)*(.72+.6*b2);
A=R.c*mix(vec3(1.02,.92,.80)*(.75+.5*m1),rock1,st);
float sh=broad(vW.xz*.11)*broad(vW.zx*.37+.4);float veg=smoothstep(.36,.44,sh)*(1.-st)*smoothstep(140.,320.,length(vW.xz));A=mix(A,vec3(.045,.055,.026),veg*.75);
}else{A=R.c*K.y;
if(!sheets&&M==0){if(on){R=lerp(R,over,ow);A=mix(A,over.c*1.25,ow);}}
else if(M==1||M==7||M==6||M==12||M==2&&vW.z>${f(HALL.z0)}){if(on){over.c*=M==6?.8:M==2?.7:1.15;R=lerp(R,over,ow*.45);A=mix(A,over.c,ow*.45);}A*=.80+.42*m2;}
if(!sheets&&M==0)A=mix(vec3(dot(A,vec3(.3,.55,.15))),A,.68)*mix(vec3(1.),mix(vec3(1.08,.95,.88),vec3(.86,.97,1.08),broad(vec2(vW.y*.045+m1*.09,.7))),.7)*(.72+.6*m2);
if(M==6)A=mix(vec3(dot(A,vec3(.3,.55,.15))),A,.6)*vec3(1.32,1.18,1.02);
if((M==12||M==6)&&abs(N.y)<.6){ // squared blocks, each from its own bed, with worn open joints
float cy=vW.y/.62,row=floor(cy),len=1.25+.5*fract(sin(row*17.3)*43.7),cx=(vW.x+vW.z)/len+fract(sin(row*91.7)*437.5)*7.;float id=fract(sin(row*12.9+floor(cx)*78.2)*437.58);vec2 e=vec2(min(fract(cx),1.-fract(cx))*len,min(fract(cy),1.-fract(cy))*.62);float d=min(e.x,e.y)+(R.h-.5)*.014,near=smoothstep(.10,.012,fw);
float jn=1.-smoothstep(.004,.013+fw,d);A*=mix(1.,.74+.46*id,.8)*mix(vec3(1.),mix(vec3(1.07,.96,.90),vec3(.95,1.,1.04),fract(id*7.1)),.8);A*=1.-.72*jn*near;R.ao*=1.-.6*jn*near;float ed=(1.-smoothstep(.0,.035,d))*near;R.nd+=(e.y<e.x?vec3(0.,fract(cy)<.5?-1.:1.,0.):(fract(cx)<.5?-1.:1.)*vec3(abs(gN.z),0.,abs(gN.x)))*ed*.45;}
if(M==2||M==4)A*=.75+.5*m1;
if(!sheets&&M==2&&abs(vW.z-(${f(FRIEZE.zc)}))<${f(STAR.r + 0.3)}&&vW.x<${f(-WELL.half - 0.5)}&&vW.y>5.)A=vec3(.030,.062,.20)*(.55+.9*R.h)*(.7+.6*m2); // the Star Chamber's sky, in lapis
if(M<3||M==6||M==7||M==12){ // rain has run down these walls for centuries
float ex=abs(vW.z-(${f(FRIEZE.zc)}))<${f(STAR.r + 0.3)}&&(vW.x<${f(-WELL.half - 0.5)}||vW.x>${f(FRIEZE.x0 - 0.3)}&&vW.x<${f(FRIEZE.x1 + 0.3)})?0.:smoothstep(.02,.22,open)*smoothstep(.55,.15,abs(N.y));if(ex>0.){float s=broad(vec2(wall.x*.21,wall.y*.012+.3)),s2=broad(vec2(wall.x*.63,wall.y*.02));A*=mix(vec3(1.),vec3(.42,.42,.44),ex*smoothstep(.46,.76,s*.7+s2*.35)*.85);}
A=mix(A,A*.5+vec3(.115,.088,.062)*.6,smoothstep(.75,1.,N.y)*.35);A*=mix(mapped?.92:.70,1.,smoothstep(.15,.75,pAO));}}
if(M==3||M==8)A=min(mix(vec3(dot(A,vec3(.3,.55,.15))),A,.45)*vec3(1.02,1.,.965),vec3(.86));
if(M==8&&abs(N.y)>.7){vec2 iu=vW.xz*.55;A=inlay(iu,A,fw*.55);}
float cut=0.;vec3 cutN=vec3(0.);
#if SHEETS
if(M==1){A*=1.02+.18*vCut.z;A=mix(A,A*mix(vec3(1.10,.94,.84),vec3(.93,1.02,1.08),fract(vCut.z*7.3)),.6); // every pillar is its own block from the quarry
if(vCut.x<-.5&&vCut.z<.001&&abs(gN.y)<.35&&max(${f(HALL.x)}-abs(vW.x),max(vW.z-(${f(HALL.z0 - 0.3)}),${f(HALL.z1 + 0.3)}-vW.z))>-.3){ // the walls are laid in courses, each block a little its own colour, the joints fine and rubbed
float al=abs(gN.x)>abs(gN.z)?vW.z:vW.x,cy=vW.y/.94,row=floor(cy),len=1.9+.7*fract(sin(row*17.3)*43.7),cx=al/len+fract(sin(row*91.7)*437.5)*7.;float id=fract(sin(row*12.9+floor(cx)*78.2)*437.58);vec2 e=vec2(min(fract(cx),1.-fract(cx))*len,min(fract(cy),1.-fract(cy))*.94);float d=min(e.x,e.y)+(R.h-.5)*.006,near=smoothstep(.06,.008,fw),jn=1.-smoothstep(.0015,.005+fw,d);
A*=.86+.26*id;A*=1.-.62*jn*near;float ed=(1.-smoothstep(0.,.014,d))*smoothstep(0.,.002+fw,min(e.x,e.y))*near; // the two rounded edges meet softly in the joint
R.nd+=(e.y<e.x?vec3(0.,fract(cy)<.5?-1.:1.,0.):(fract(cx)<.5?-1.:1.)*vec3(abs(gN.z),0.,abs(gN.x)))*ed*.55;}
if(dist<5.){Rock g=rock(vW+3.7,gN,LAY[1],K.x*4.6,false);float k=smoothstep(5.,2.,dist);R.nd+=g.nd*.55*k;A*=mix(1.,.72+.56*g.h,k*.7);}} // the grain itself, for a face within reach
if(vCut.x>-.5&&vCut.x<21.5&&vMap.w>-.02&&vMap.w<1.02){vec4 s=textureGrad(uCut,vec3(vMap.z,1.-vMap.w,vCut.x),vec2(du.x,-du.y),vec2(du.z,-du.w));
// which way the carving leans is read an octave coarser than how deep it lies: a chisel's edge a pixel wide would flash as the head turns
vec2 n=textureGrad(uCut,vec3(vMap.z,1.-vMap.w,vCut.x),vec2(du.x,-du.y)*2.,vec2(du.z,-du.w)*2.).rg*2.-1.;float in_=smoothstep(-.02,.0,vMap.w)*smoothstep(1.02,1.,vMap.w);cutN=(gT*n.x+gB*vCut.y*n.y)/max(.45,sqrt(max(0.,1.-dot(n,n))))*in_;R.ao*=mix(1.,.30+.70*s.a,in_);
A*=mix(1.,mix(.90,1.06,smoothstep(.15,.8,s.a)),in_);A=mix(A,A*1.10+.008,smoothstep(.70,.86,s.b)*in_*.6);} // dust lies in the hollows, hands have paled what stands proud
else if(vCut.x>21.5&&vCut.x<22.5){ // a slab laid by itself: _map.zw is its number and the place on it from edge to edge; how large it is follows from how fast that runs over the picture
float id=floor(vMap.z);vec2 s=clamp(vec2((fract(vMap.z)-.05)/.9,vMap.w),0.,1.),size=vec2(abs(du.x)>abs(du.z)?dot(gX,gT)/du.x:dot(gY,gT)/du.z,abs(du.y)>abs(du.w)?dot(gX,gB)/du.y:dot(gY,gB)/du.w)*vec2(.9,1.);
vec2 e=min(s,1.-s)*abs(size);float d=min(e.x,e.y),one=fract(sin(id*12.9898+.37)*437.585),near=smoothstep(.03,.004,fw),jn=1.-smoothstep(.0007,.0012+fw,d);
A*=.93+.13*one;A=mix(A,A*mix(vec3(1.03,.99,.95),vec3(.97,1.,1.03),fract(one*7.1)),.7);A*=1.-.55*jn*near;
float v=broad((vW.xz+vec2(vW.y,-vW.y)*.7)*mat2(cos(one*6.),-sin(one*6.),sin(one*6.),cos(one*6.))*.21+one*17.),line=1.-smoothstep(0.,.018+fw*.2,abs(v-.5));A*=1.-.16*line;} // its veins are its own and end at the joint
else if(vCut.x>22.5){ // tool marks, along the way the stone's tangent points: below .5 the flat chisel's strokes, above it the pick's pits and the bright faces where a wedge split the bed
vec2 q=vec2(dot(vW,gT),dot(vW,gB));float k=smoothstep(.012,.002,fw);if(k>0.){if(vMap.w<.5){float row=floor(q.y/.085),l=q.x/.014+broad(q*.6)*3.+fract(sin(row*17.3)*43.7)*9.,w=abs(fract(l)-.5)*2.,end=smoothstep(0.,.12,abs(fract(q.y/.085)-.5)*2.);cutN=gT*(fract(l)<.5?-1.:1.)*.20*k*smoothstep(.05,.5,w)*(1.-.5*end);A*=1.-.10*k*(1.-w);}
else{vec2 c=q/vec2(.055,.042),i=floor(c),j=vec2(fract(sin(dot(i,vec2(12.98,78.2)))*437.5),fract(sin(dot(i,vec2(39.3,11.1)))*917.3)),p=fract(c)-.5-(j-.5)*.5;float r=length(p*vec2(1.,.7)),deep=smoothstep(.34,.08,r)*step(.25,j.x);cutN=-(gT*p.x+gB*p.y)*deep*1.1*k;A*=1.+k*(.22*deep-.05);R.ao*=1.-.25*deep*k;}}}
#else
vec4 q=vec4(-1.);vec3 t=vec3(1.,0.,0.);bool panel=false;vec2 pq=vec2(vW.x-${f(FRIEZE.x0)},vW.z-(${f(FRIEZE.zc)}));float pc=mod(pq.x,${f(FRIEZE.bay)})-${f(FRIEZE.bay / 2)};
if(M==1&&pq.x>0.&&pq.x<${f(FRIEZE.x1 - FRIEZE.x0)}&&abs(pc)<${f(FRIEZE.panel[0] - 0.004)}&&vW.y>${f(FRIEZE.panel[1] + 0.004)}&&vW.y<${f(FRIEZE.panel[2] - 0.004)}&&abs(abs(pq.y)-${f(FRIEZE.half)})<.6&&vW.z<${f(WELL.zc + WELL.half)}){ // the great panels, each after one sculpture (scripts/world/reliefs.py): the mesh gives the masses, the sheet the chisel's last inch
float s=sign(pq.y),k=floor(pq.x/${f(FRIEZE.bay)})+(s>0.?${f(FRIEZE.bays)}:0.),e=mod(k,4.);panel=true;N=vec3(0.,0.,-s);t=vec3(-s,0.,0.);q=vec4(floor(k*.25),(mod(e,2.)+pc*-s/${f(FRIEZE.panel[0] * 2)}+.5)*.5,1.-(floor(e*.5)+1.-(vW.y-${f(FRIEZE.panel[1])})/${f(FRIEZE.panel[2] - FRIEZE.panel[1])})*.5,${f(FRIEZE.panel[0] * 4)});}
else if((M==1||M==12||M==0||M==6)&&abs(N.y)<.3&&(max(abs(N.x),abs(N.z))>.93&&abs(vW.x)<${f(COURT.x + 0.4)}&&abs(vW.z)<${f(COURT.z + 0.4)}||abs(vW.x)<${f(HALL.x - 0.5)}&&vW.z<${f(HALL.z0)}&&vW.z>${f(HALL.z1)}&&vW.y<9.||vW.z<${f(WELL.zc + WELL.half)}&&vW.y<14.5&&vW.y>0.||abs(abs(vW.x)-29.)<.95&&vW.y<3.3&&abs(vW.z)<${f(COURT.z)})){t=normalize(vec3(N.z,0.,-N.x));if(vW.z>${f(HALL.z0)})t=abs(N.x)>abs(N.z)?vec3(0.,0.,-sign(N.x)):vec3(sign(N.z),0.,0.);q=course(vW,N,dot(vW,t));}
if(q.x>-.5){float tall=panel?${f((FRIEZE.panel[0] * 2) / (FRIEZE.panel[2] - FRIEZE.panel[1]))}:q.x==1.?2.4:q.x==3.?1./3.45:1.;vec2 dx=vec2(dot(gX,t),-gX.y*tall)/q.w,dy=vec2(dot(gY,t),-gY.y*tall)/q.w;vec4 s=panel?textureGrad(uPanel,vec3(q.y,1.-q.z,q.x),dx,dy):textureGrad(uCarve,vec3(q.y,1.-q.z,q.x),dx,dy);vec2 n=s.rg*2.-1.;
if(panel){cut=1.;cutN=(t*n.x+vec3(0.,1.,0.)*n.y)/max(.3,sqrt(max(0.,1.-dot(n,n))));A*=mix(.66,1.14,smoothstep(.0,.55,s.b));A=mix(A,A*vec3(.84,.80,.78),(1.-smoothstep(.0,.3,s.b))*.5);R.nd*=.45;
// the gallery is lit from the slot in its roof: what turns up and outward catches it, and what lies deeper than its surroundings loses it
vec3 pn=normalize(N+cutN),pl=normalize(vec3(0.,.80,N.z*.60));float lod=q.w>0.?5.:0.,deep=s.b-textureLod(uPanel,vec3(q.y,1.-q.z,q.x),lod).b;R.ao*=clamp(mix(1.,max(dot(pn,pl),0.)/.60,.85),.22,1.75)*clamp(1.+deep*4.5,.35,1.3);}
else{float v=fract(q.z);cut=smoothstep(.0,.05,v)*smoothstep(1.,.95,v);n*=cut;
cutN=(t*n.x+vec3(0.,1.,0.)*n.y)*1.25;float h=mix(.5,s.b,cut),lost=smoothstep(.60,.74,broad(vec2(vW.x+vW.z,vW.y)*.047+.13)); // here and there the face has gone
cutN*=1.-.8*lost;h=mix(h,.5,lost*.8);A*=mix(.50,1.16,smoothstep(.02,.72,h));A=mix(A,A*vec3(.80,.76,.74),(1.-smoothstep(.1,.45,h))*.6);R.ao*=mix(.42,1.,smoothstep(.0,.42,h));R.nd*=.6;}}
#endif
if(gilt>0.){float g=smoothstep(.50,.66,broad(vW.xy*.31+vW.zy*.23)*.6+R.h*.45);A=mix(A,vec3(.30,.19,.075)*(.7+.5*R.h),g*.55);R.r=mix(R.r,.42,g*.6);}
bool old=!sheets&&M==3&&open>.02&&vW.y>20.;if(old){float s=broad(vec2(vW.x+vW.z,vW.y*.16)*.17),d=broad(vW.xz*.09+vW.y*.05);A*=mix(vec3(.80,.77,.71),vec3(.34,.33,.31),clamp(smoothstep(.42,.74,s*.7+d*.4)*(1.25-.5*N.y),0.,1.));} // old marble under open sky is never white
float rough=clamp(R.r,.05,1.);
if(old)rough=.85;else if(M==3)rough=mix(.34,.55,m1)*(.7+.6*R.r);else if(M==8||M==5)rough=.09+.16*m1+.10*R.r;else if(M==4)rough=clamp(R.r*.8,.2,1.);else if(M==9)rough=.30+.25*R.h+.2*m1;
// the middle of the market street, rubbed smooth by those who walk it
if(M==4&&gN.y>.7){vec2 q=vW.xz-vec2(${MARKET.c.map(f).join()});float out_=dot(q,vec2(${MARKET.out.map(f).join()})),off=abs(dot(q,vec2(${MARKET.side.map(f).join()}))),way=smoothstep(1.9,1.1,off+.5*broad(vW.xz*.7)-.25)*step(${f(SIDE.x0 - 1)},out_)*step(out_,${f(SIDE.x1)});rough=mix(rough,rough*.5+.03,way);R.nd*=1.-.5*way;}
float wet=wetness(vW);if(M==11)wet=uRain*.45;else if(uRain>.0)wet=max(wet,uRain*smoothstep(.22,.6,open)*(.3+.7*max(gN.y,0.)));if(wet>0.){wet*=.55+.45*broad(vW.xz*.05);A*=mix(1.,.45,wet);rough=mix(rough,.14,wet*.9);relief*=1.-.5*wet;}
float grit=mapped?1.-.6*smoothstep(.003,.009,fw):1.; // where a pixel is wider than the stone's grit, the grit would only crawl as the head turns: it lies lower there, the carving stays
N=normalize(N+R.nd*relief*grit+cutN);
vec3 G=N; // the face the gloss sees
#if MAPPED
G=normalize(mix(N,gN,.7*smoothstep(.55,.9,1.-dot(gN,V)))); // edge on, the grit of floor and walls is finer than a pixel and would only glitter
#endif
// highlights that would sparkle are widened instead
vec3 nx=dFdx(N),ny=dFdy(N);rough=min(1.,sqrt(rough*rough+min(.25,.35*(dot(nx,nx)+dot(ny,ny)))));
float mao=mix(1.,R.ao,relief>.3?1.:0.),cav=mix(.35+.65*mao,1.,.35);
float leanA=1.,leanL=1.;if(mapped){vec3 q=vec3(dot(N,gT),dot(N,gB),dot(N,gN));leanA=clamp(.45+.55*q.z+dot(q.xy,lean.xy),.22,2.);leanL=clamp(.2+.8*q.z+dot(q.xy,lean.zw),.15,2.2);}
vec3 hemi=mix(vec3(.80,.84,.92),vec3(1.06,1.03,1.),N.y*.5+.5);float tilt=mapped?1.:1.+.45*dot(N-gN,vec3(0.,1.,0.));
vec3 lampF=mix(vec3(dot(uLampCol,vec3(.3,.55,.15))),uLampCol,.46)*(.96+.04*sin(uTime*7.3+vW.x*.7+sin(uTime*3.1+vW.z)));
vec3 E=M==11?uSky*open*hemi:open*uSky*hemi*tilt+T*(bsky*uSky+L.y*.5*uSunCol+L.z*.5*uGoldCol)+mix(vec3(1.),T,.35)*0.;
float rimK=M==10?smoothstep(112.,148.,max(abs(vW.x),max(vW.z-10.,-vW.z-75.))):0.;E=mix(E,uSky*open*hemi,rimK); // near ground hands over to the far survey

#if PHOTO
ivec2 rtP=ivec2(gl_FragCoord.xy);vec3 rtR=texelFetch(uRtR,rtP,0).rgb;float rtS=texelFetch(uRtS,rtP,0).r;if(M!=11)E=texelFetch(uRtE,rtP,0).rgb;
#endif
E*=leanA;vec4 L2=L;float lamp=M==11?0.:pL.w*pL.w*1.6;E+=lamp*leanL*lampF*mix(vec3(1.),T,.25);
vec3 col=A*E*mao*(M==11?1.:mix(mapped?1.:mix(.82,1.,pAO),1.,rimK));vec3 sp=vec3(0.);
if(M==11){col+=A*(uSunCol*L2.y*0.+uSunCol*pL.y*max(dot(N,SUN_D),0.)+uGoldCol*pL.z*max(dot(N,SUN_G),0.))*mao;}
else{
if(uW.x+uW.z>.01){
#if PHOTO
float s=rtS;
#else
float s=shadowOf(uMapD,uShD,vW,gN,SUN_D);
#endif
s*=raked(gN,SUN_D);if(s>0.){col+=A*uSunCol*s*max(dot(N,SUN_D),0.)*cav;sp+=uSunCol*s*ggx(G,V,SUN_D,rough);}}
if(uW.y>.01){float s=inNave(vW)?0.:
#if PHOTO
rtS;
#else
shadowOf(uMapG,uShG,vW,gN,SUN_G);
#endif
s*=raked(gN,SUN_G);if(s>0.){col+=A*uGoldCol*s*max(dot(N,SUN_G),0.)*cav;sp+=uGoldCol*s*ggx(G,V,SUN_G,rough);}
float bm=sheets&&vW.x<${f(HALL.x + 1)}?0.:naveBeam(vW)*max(dot(N,BEAM),0.);if(bm>0.&&dot(gN,BEAM)>0.){col+=A*uGoldCol*bm*1.5;sp+=uGoldCol*bm*ggx(G,V,BEAM,rough);}}
vec3 jl;float j=jali(vW,jl);j*=raked(gN,jl);if(j>0.&&dot(gN,jl)>0.)col+=A*j*max(dot(N,jl),0.)*(uSunCol*.55+uGoldCol*.9+uSky*.4);}
if(uTorch.w>0.&&M!=11){vec3 tl,tc=torch(vW,tl);col+=A*tc*max(dot(N,tl),0.)*cav;sp+=tc*ggx(G,V,tl,rough);}
float fr=.04+.96*pow(1.-max(dot(G,V),0.),5.);bool shiny=M==3&&!old||M==5||M==8||M==9||wet>.05||M==4;
if(shiny&&uCubeOn>.5){vec3 n2=normalize(mix(gN,N,M==5||M==8?.5:.8)),Q=reflect(-V,n2);fr=.04+(max(1.-rough,.04)-.04)*pow(1.-max(dot(n2,V),0.),5.);
#if PHOTO
vec3 e=rtR;
#else
vec3 e=textureLod(uCube,boxed(vW,Q),rough*6.).rgb;
#endif
sp+=(M==9?e*mix(vec3(1.,.70,.30),vec3(1.),fr):e*fr)*mix(.45,1.,pAO);}
else sp+=E*fr*(1.-rough)*.6;
if(M==9){float worn=smoothstep(.40,.72,broad(vW.xy*.63+vW.zy*.41)*.55+R.h*.5);col=mix(sp*vec3(.80,.72,.62)+E*vec3(.62,.40,.17)*.26*pAO,E*vec3(.105,.062,.036)*pAO+sp*.18,worn*.75);}else col+=sp*mao;
o=vec4(clamp(haze(col,vW,cameraPosition),0.,60.),1.);}`

/** Only how far away: drawn before anything else, with STONE_VS, for the walls of a room lit point by point. */
export const FIRST_FS = `${HEAD}out vec4 o;void main(){o=vec4(0.);}`
/** The two sun maps are drawn with this. */
export const DEPTH_VS = /* glsl */ `${HEAD}
in vec3 position;uniform vec3 uLo;uniform float uExt;uniform mat4 uVP;void main(){gl_Position=uVP*vec4(uLo+position*uExt,1.);}`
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
amb=texelFetch(uRtE,ivec2(gl_FragCoord.xy),0).rgb+P.w*uLampCol*mix(vec3(1.),T,.3);
#endif
vec3 mb=ao/(1.-A*(1.-ao)*.9);vec3 col=A*amb*mb;vec3 sp=vec3(0.); // light finds its way back out of pale carving
float kd=max(dot(N,uKeyDir),0.)*vC.g;col+=A*uKey*kd;sp+=uKey*vC.g*ggx(N,V,uKeyDir,rough)*cav;
float rd=max(dot(N,uRimDir),0.)*vC.b;col+=A*uRim*rd;sp+=uRim*vC.b*ggx(N,V,uRimDir,max(rough,.3))*cav;
if(uW.x+uW.z>.01){float s=shadowOf(uMapD,uShD,vW,gN,SUN_D);if(s>0.){s*=mix(.25,1.,smoothstep(.1,.6,ao));col+=A*uSunCol*s*max(dot(N,SUN_D),0.);sp+=uSunCol*s*ggx(N,V,SUN_D,rough);}}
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
export const PROP_VS = /* glsl */ `${HEAD}in vec3 position;in vec3 normal;in vec2 uv;in vec4 aA;in vec3 aB;uniform mat4 uBase;uniform mat4 uVP;uniform float uTime;uniform float uPlant;out vec3 vW;out vec3 vN;out vec2 vU;out float vT;out float vH;
void main(){vec3 p=(uBase*vec4(position,1.)).xyz,n=normalize(mat3(uBase)*normal);float c=cos(aB.x),s=sin(aB.x),a=cos(aB.y),b=sin(aB.y);mat3 R=mat3(c,0.,-s,0.,1.,0.,s,0.,c)*mat3(1.,0.,0.,0.,a,b,0.,-b,a);p=R*p*aA.w;vN=R*n;if(uPlant>.5){float w=max(p.y,0.);p.xz+=vec2(sin(uTime*1.7+aA.x+p.y*2.),cos(uTime*1.3+aA.z))*.018*w;}vH=p.y;vW=p+aA.xyz;vU=uv;vT=aB.z;gl_Position=uVP*vec4(vW,1.);}`
export const PROP_FS = /* glsl */ `${HEAD}in vec3 vW;in vec3 vN;in vec2 vU;in float vT;in float vH;out vec4 o;
${LIGHT}
uniform vec3 cameraPosition;uniform sampler2D uMap;uniform sampler2D uNrm;uniform float uPlant;uniform float uOpen;uniform vec3 uTint;
void main(){vec4 t=texture(uMap,vU);if(uPlant>.5){float w=max(fwidth(t.a),.001);if(t.a<.42+.0*w)discard;}
vec3 V=cameraPosition-vW;float dist=length(V);V/=dist;vec3 gN=normalize(vN)*(uPlant>.5&&!gl_FrontFacing?-1.:1.),N=gN;
vec3 m=texture(uNrm,vU).xyz*2.-1.;vec3 q0=dFdx(vW),q1=dFdy(vW);vec2 s0=dFdx(vU),s1=dFdy(vU);vec3 a=cross(q1,gN),c=cross(gN,q0),T=a*s0.x+c*s1.x,B=a*s0.y+c*s1.y;float k=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-12));N=normalize(T*k*m.x+B*k*m.y+gN*m.z);
vec3 A=pow(t.rgb,vec3(2.2))*uTint*vT;if(uPlant>.5)A=mix(vec3(dot(A,vec3(.3,.55,.15))),A,.62)*.8;float wet=max(wetness(vW),uRain*uOpen*.8);A*=mix(1.,uPlant<.5?.5:.75,wet);
float gr=mix(.45,1.,smoothstep(-.1,.7,vH)),op=uOpen*gr*(.62+.38*N.y);vec3 E=uSky*op+(uSunCol*SUN_D.y+uGoldCol*SUN_G.y)*.16*uOpen*vec3(1.,.78,.6)*(1.-.4*N.y);
float d=uW.x+uW.z>.01?shadowOf(uMapD,uShD,vW,gN,uPlant>.5?normalize(gN+SUN_D*1.5):SUN_D):0.,g=uW.y>.01?shadowOf(uMapG,uShG,vW,gN,uPlant>.5?normalize(gN+SUN_G*1.5):SUN_G):0.;
float nd=max(dot(N,SUN_D),0.),ng=max(dot(N,SUN_G),0.);if(uPlant>.5){nd=mix(nd,.45,.5)+.25*pow(max(dot(-V,SUN_D),0.),3.);ng=mix(ng,.45,.5)+.4*pow(max(dot(-V,SUN_G),0.),3.);}
vec3 col=A*(E+uSunCol*d*nd+uGoldCol*g*ng);{vec3 tl,tc=torch(vW,tl);col+=A*tc*max(dot(N,tl),0.);}float r=mix(.75,.3,wet);col+=uSunCol*d*ggx(N,V,SUN_D,r)+uGoldCol*g*ggx(N,V,SUN_G,r);o=vec4(haze(col,vW,cameraPosition),1.);}`
export const PROP_DEPTH_FS = `${HEAD}in vec2 vU;uniform sampler2D uMap;uniform float uPlant;out vec4 o;void main(){if(uPlant>.5&&texture(uMap,vU).a<.42)discard;o=vec4(1.);}`

export const SKY_VS = /* glsl */ `${HEAD}in vec3 position;uniform mat4 viewMatrix;uniform mat4 projectionMatrix;out vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}`
export const SKY_FS = /* glsl */ `${HEAD}in vec3 vD;out vec4 o;
${LIGHT}
void main(){vec3 d=normalize(vD);vec3 c=mix(skyAt(normalize(vec3(d.x,.03,d.z)),5.),skyAt(vec3(d.x,max(d.y,0.),d.z),0.),smoothstep(0.,.045,d.y));if(uRain<.5)
c+=(1.-2.*uRain)*uW.x*uSunCol*60.*smoothstep(.99996,.99999,dot(d,SUN_D))+(1.-2.*uRain)*uW.y*uGoldCol*40.*smoothstep(.99995,.99999,dot(d,SUN_G));
o=vec4(c,1.);}`

const NOISE = /* glsl */ `
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return n2(p)*.5+n2(p*2.03+7.1)*.27+n2(p*4.1+3.3)*.15+n2(p*8.3+1.7)*.08;}`

export const WATER_VS = /* glsl */ `${HEAD}in vec3 position;uniform mat4 modelMatrix;uniform mat4 viewMatrix;uniform mat4 projectionMatrix;uniform mat4 uMirrorM;out vec3 vW;out vec4 vR;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vR=uMirrorM*w;gl_Position=projectionMatrix*viewMatrix*w;}`
export const WATER_FS = /* glsl */ `${HEAD}in vec3 vW;in vec4 vR;out vec4 o;
${LIGHT}${NOISE}
uniform vec3 cameraPosition;uniform sampler2D uMirror;uniform samplerCube uCube;uniform float uMirrorOn;uniform vec3 uDeep;uniform sampler2D uBehind;uniform sampler2D uBehindZ;uniform float uBehindOn;uniform vec4 uProj;uniform mat4 viewMatrix;
float hgt(vec2 p){float t=uTime;return fbm(p*.9+vec2(t*.13,t*.09))*.55+fbm(p*2.3-vec2(t*.21,-t*.17))*.30+n2(p*9.+t*.8)*.05;}
/** Rings where drops fall. */
vec2 rings(vec2 p){vec2 g=vec2(0.);for(int i=0;i<2;i++){p=p*1.7+3.7;vec2 c=floor(p),f=fract(p)-.5;float h=h2(c+float(i)*5.),t=uTime*(1.1+h)+h*9.,k=fract(t);vec2 d=f-(vec2(h2(c+floor(t)),h2(c+floor(t)+31.))-.5)*.5;float l=max(length(d),.001),r=k*.42;g+=d/l*sin((l-r)*60.)*exp(-abs(l-r)*24.)*(1.-k);}return g;}
float far(vec2 u){return uProj.y/(textureLod(uBehindZ,u,0.).r*2.-1.+uProj.x);}
void main(){vec3 V=cameraPosition-vW;float dist=length(V);V/=dist;float e=.03+dist*.002;float hit=0.,ring=0.;
if(vW.z<${f(WELL.zc + 24)}){float d=length(vec2(max(abs(vW.x)-${f(FALL.half - 1)},0.),vW.z-(${f(FALL.z + 21)})));hit=exp(-d*.30);ring=sin(d*3.2-uTime*5.)*exp(-d*.18)*.25;}
float a=mix(.05,.55,hit),h0=hgt(vW.xz)+ring;vec2 g=vec2(hgt(vW.xz+vec2(e,0.))+ring-h0,hgt(vW.xz+vec2(0.,e))+ring-h0)/e*a;float churn=0.;
if(uSimBox.z>0.&&abs(vW.y-uSimBox.w)<.1){vec2 u=(vW.xz-uSimBox.xy)/(2.*uSimBox.z)+.5;float q=1./${'256.'},w=4.*uSimBox.z*q;vec3 c=textureLod(uSim,u,0.).rgb;g+=vec2(textureLod(uSim,u+vec2(q,0.),0.).r-textureLod(uSim,u-vec2(q,0.),0.).r,textureLod(uSim,u+vec2(0.,q),0.).r-textureLod(uSim,u-vec2(0.,q),0.).r)/w*1.6;churn=c.b;}
if(uRain>.01&&dist<30.)g+=rings(vW.xz*2.1)*uRain*.55*smoothstep(30.,8.,dist);g*=min(1.,2.2/max(length(g),.001));vec3 N=normalize(vec3(-g.x,1.,-g.y));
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
vec3 col=mix(deep,r,fr)+uSunCol*sD*ggx(N,V,SUN_D,.07)+uGoldCol*sG*ggx(N,V,SUN_G,.07);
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

/** Falling water. aT is the seconds since it left the lip, so the pattern speeds up and tears apart as real water does. */
export const FALL_VS = /* glsl */ `${HEAD}in vec3 position;in vec3 normal;in vec4 aF;uniform mat4 viewMatrix;uniform mat4 projectionMatrix;uniform float uTime;out vec3 vW;out vec3 vN;out vec4 vF;uniform float uHalf;void main(){vF=aF;vec3 p=position;p.z+=sin(aF.x*2.1+aF.y*3.-uTime*3.)*.10*aF.z;vW=p;vN=normal;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`
export const FALL_FS = /* glsl */ `${HEAD}in vec3 vW;in vec3 vN;in vec4 vF;out vec4 o;
${LIGHT}${NOISE}
uniform vec3 cameraPosition;uniform float uHalf;
void main(){float x=vF.x+vF.w*3.7,t=vF.y-uTime*.82,br=vF.z;float wob=n2(vec2(x*.7,t*1.6))*1.1;
float a=fbm(vec2(x*1.25+wob,t*2.4)),b=fbm(vec2(x*4.6+wob*2.,t*5.2+3.)),c=n2(vec2(x*17.,t*9.));
float body=a*.62+b*.34+c*.10;float edge=smoothstep(0.,min(.9,uHalf*.6),uHalf-abs(vF.x)+(a-.5)*min(2.2,uHalf*1.5));
float k=smoothstep(mix(.20,.47,br),mix(.55,.70,br),body)*edge;if(k<.01)discard;
float white=mix(.35,1.,smoothstep(.40,.68,body)*.6+br*.5);vec3 V=normalize(cameraPosition-vW);
float sD=shadowOf(uMapD,uShD,vW+vec3(0.,0.,.5),vec3(0.,.6,.8),SUN_D),sG=uW.y>.01?shadowOf(uMapG,uShG,vW+vec3(0.,0.,.5),vec3(0.,.6,.8),SUN_G):0.;
vec3 E=uSky*mix(.45,1.,smoothstep(-14.,20.,vW.y))+uSunCol*sD*(.55+.6*pow(max(dot(-V,SUN_D),0.),3.))+uGoldCol*sG*(.55+.9*pow(max(dot(-V,SUN_G),0.),3.))+uLampCol*.02*smoothstep(8.,-10.,vW.y);
vec3 col=E*vec3(.86,.92,.95)*(.42+.62*body)*white;
float al=k*mix(.62,.93,white);o=vec4(haze(col,vW,cameraPosition)*al,al);}`

/** Mist: soft billows born where water strikes, rising and thinning. In them, at 42 degrees from the shadow of your own head, the bow. */
export const MIST_VS = /* glsl */ `${HEAD}in vec3 position;in vec4 aB;in vec4 aR;uniform mat4 viewMatrix;uniform mat4 projectionMatrix;uniform float uTime;out vec2 vU;out vec3 vW;out vec3 vK;
void main(){float life=fract(uTime/aR.y+aR.x);float r=aB.w*(.45+1.35*life);vec3 p=aB.xyz+vec3(sin(aR.z*6.28+life*2.)*2.2*life+life*aR.w*2.,life*(5.+9.*aR.z),(1.5+5.*aR.x)*life);vec4 v=viewMatrix*vec4(p,1.);float an=aR.z*6.28+uTime*.05*(aR.x-.5);vec2 q=position.xy;v.xy+=vec2(cos(an)*q.x-sin(an)*q.y,sin(an)*q.x+cos(an)*q.y)*r;vU=q;vW=p+vec3(0.,position.y*r,0.);vK=vec3(smoothstep(0.,.18,life)*pow(1.-life,1.4)*smoothstep(1.,6.,-v.z),aR.z,life);gl_Position=projectionMatrix*v;}`
export const MIST_FS = /* glsl */ `${HEAD}in vec2 vU;in vec3 vW;in vec3 vK;out vec4 o;
${LIGHT}${NOISE}
uniform vec3 cameraPosition;
vec3 bow(float t){return clamp(vec3(smoothstep(.40,1.,t),1.-abs(t-.52)*3.,smoothstep(.58,.1,t)),0.,1.);}
void main(){float r=length(vU);if(r>1.)discard;float n=fbm(vU*1.7+vK.y*31.+vec2(0.,-uTime*.10));float a=smoothstep(1.,.15,r)*smoothstep(.22,.75,n)*vK.x*.20;
vec3 V=normalize(vW-cameraPosition);float sD=shadowOf(uMapD,uShD,vW,vec3(0.,1.,0.),SUN_D),sG=uW.y>.01?shadowOf(uMapG,uShG,vW,vec3(0.,1.,0.),SUN_G):0.;float pd=max(dot(V,SUN_D),0.),pg=max(dot(V,SUN_G),0.);
vec3 c=uSky*.95+uSunCol*sD*(.38+1.6*pow(pd,5.))+uGoldCol*sG*(.38+2.2*pow(pg,5.))+uLampCol*.035*smoothstep(6.,-12.,vW.y);
float ad=degrees(acos(clamp(dot(V,-SUN_D),-1.,1.))),ag=degrees(acos(clamp(dot(V,-SUN_G),-1.,1.)));float td=(ad-40.4)/2.2,tg=(ag-40.4)/2.2;
if(td>0.&&td<1.)c+=bow(td)*uSunCol*sD*uW.x*1.6;if(tg>0.&&tg<1.)c+=bow(tg)*uGoldCol*sG*1.6;
o=vec4(c*a,a);}`

/** Shafts of light: hollow prisms, brightest face-on, with slow dust in them. */
export const SHAFT_VS = /* glsl */ `${HEAD}in vec3 position;in vec3 normal;in vec2 uv;in vec2 aKind;uniform mat4 viewMatrix;uniform mat4 projectionMatrix;out vec3 vW;out vec3 vN;out vec2 vU;flat out vec2 vK;void main(){vW=position;vN=normal;vU=uv;vK=aKind;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`
export const SHAFT_FS = /* glsl */ `${HEAD}in vec3 vW;in vec3 vN;in vec2 vU;flat in vec2 vK;out vec4 o;
${LIGHT}
uniform vec3 cameraPosition;uniform float uShaft;
void main(){vec3 V=cameraPosition-vW;float d=length(V);V/=d;float k=pow(max(abs(dot(normalize(vN),V)),1e-4),1.6);
float n=.65+.35*sin(vW.x*1.7+uTime*.21+sin(vW.y*1.1-uTime*.17)*1.4)*sin(vW.z*1.3-uTime*.13+vW.y*.6);
float e=smoothstep(0.,.35,vU.x)*smoothstep(1.,.65,vU.x)*smoothstep(0.,.10,vU.y)*pow(max(1.-vU.y,1e-4),1.35)*smoothstep(.4,3.,d);o=vec4((vK.x<.5?uSunCol:uGoldCol)*k*n*e*vK.y*uShaft,0.);}`

/** Flames: camera-facing quads, one draw. Their glow is the lens's, added in post. */
export const FLAME_VS = /* glsl */ `${HEAD}in vec3 position;in vec4 aAt;in float aSize;uniform mat4 viewMatrix;uniform mat4 projectionMatrix;uniform float uTime;out vec2 vU;out float vS;void main(){vU=position.xy;vS=aAt.w;vec4 c=viewMatrix*vec4(aAt.xyz,1.);c.xy+=position.xy*1.1*aSize;gl_Position=projectionMatrix*c;}`
export const FLAME_FS = /* glsl */ `${HEAD}in vec2 vU;in float vS;out vec4 o;uniform float uTime;
void main(){float t=uTime*2.2+vS*17.;vec2 p=vU*1.1;float sway=(sin(t*1.3)+sin(t*2.9)*.5)*.018*smoothstep(-.05,.3,p.y);p.x-=sway;float y=(p.y+.055)/.30;float w=.052*sqrt(clamp(y,0.,1.))*pow(max(0.,1.-y),.8)*2.1;float core=smoothstep(w,w*.35,abs(p.x))*step(0.,y)*step(y,1.);
float g=exp(-length(vU*vec2(1.,.9))*9.)*.045*(.92+.08*sin(t*3.7));g*=smoothstep(1.,.6,length(vU));
o=vec4(mix(vec3(1.,.36,.07),vec3(1.,.72,.36),smoothstep(.75,.1,y))*core*3.2+vec3(1.,.42,.12)*g,0.);}`

export const DUST_VS = /* glsl */ `${HEAD}in vec3 position;uniform mat4 viewMatrix;uniform mat4 projectionMatrix;uniform vec3 uEye;uniform float uTime;uniform float uPx;out float vA;
void main(){vec3 p=position*16.+vec3(sin(uTime*.05+position.z*40.)*.8,-uTime*.03*(.4+position.x),cos(uTime*.04+position.x*30.)*.8);p=uEye+mod(p-uEye,16.)-8.;vec4 v=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;float d=-v.z;vA=smoothstep(.4,1.4,d)*smoothstep(8.,4.,d)*(.4+.6*sin(uTime*.6+position.x*200.));gl_PointSize=clamp(uPx*.010/d,1.,4.);}`
export const DUST_FS = /* glsl */ `${HEAD}in float vA;out vec4 o;uniform vec3 uCol;void main(){float r=length(gl_PointCoord-.5);o=vec4(uCol*max(vA,0.)*smoothstep(.5,.1,r),0.);}`

/** A soft shadow where something stands. */
export const CONTACT_FS = `${HEAD}in vec2 vU;out vec4 o;void main(){float d=length(vU*2.-1.);o=vec4(0.,0.,0.,.62*pow(max(0.,1.-d),1.4));}`
export const CONTACT_VS = `${HEAD}in vec3 position;in vec2 uv;uniform mat4 modelMatrix;uniform mat4 viewMatrix;uniform mat4 projectionMatrix;out vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}`
