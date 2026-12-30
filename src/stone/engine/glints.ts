/**
 * The small bright things that polished stone mirrors in a photograph: the brass bowls of the lamps, each lit by its own flame.
 * A bowl under the Nave's vault is a hundred times brighter than what lies round it and takes up a few hundredths of what one point of the floor mirrors.
 * Rays that look about there without knowing of it meet it now and then, and 96 of them leave a rough golden speck. So the rays are told where the bowls are:
 * where one lies in what a point mirrors, every other ray goes to it and the rest look about as ever, and each counts by how likely it was to be sent that way
 * from either side. The sum is the same as without, only calm: nothing is cut off, nothing smoothed over. Where no bowl is mirrored the rays are what they were, to the last digit.
 */
import * as P from '../world/plan'

export const GLINTS = 64
/** Where one looks: the way over the ground, and half the breadth of what is seen, in radians. */
export interface Look { to: readonly [number, number]; half: number }
/** `d` is the way the lens looks, `t` the tangent of half its height. Looking steeply up or down, the picture holds the whole round. */
export function lookOf(d: readonly [number, number, number], t: number, aspect: number): Look { const flat = Math.hypot(d[0], d[2]), on = flat - t * Math.abs(d[1]); return { to: [d[0], d[2]], half: on > 1e-3 ? Math.atan2(t * aspect, on) + 0.12 /* what rough stone mirrors beside the way */ : Math.PI } }
/** [x, y, z, radius] of the balls round the bowls of these rooms. There is room for only so many: those one looks towards come first, for a floor shows nothing that lies to the side of it, then those of the first room, one's own, and then the nearest to the eye.
 * From the Nave one sees into rooms with a hundred and fifty; by nearness alone its own last bowls were left out, and stood as rough specks in its floor. Clay and stone bowls stay dark and are left out: a lamp that is none too many costs rays elsewhere. */
export function glints(rooms: Iterable<P.ZoneId>, eye: readonly [number, number, number], look?: Look): [number, number, number, number][] {
  const zones = [...new Set(rooms)], own = new Set(zones[0] ? P.lampsIn(zones[0]) : []), first = new Map<readonly number[], number>()
  const all = zones.flatMap((z) => P.lampsIn(z)).flatMap((l): [number, number, number, number][] => {
    const [x, y, z] = l.p; if (l.reach || (l.ledge !== undefined && l.power < 3)) return []
    const aside = look && Math.abs(Math.atan2((x - eye[0]) * look.to[1] - (z - eye[2]) * look.to[0], (x - eye[0]) * look.to[0] + (z - eye[2]) * look.to[1])) > look.half + (l.hang ? 0.1 : 0), rank = (aside ? 2 : 0) + (own.has(l) ? 0 : 1), put = <T extends readonly number[]>(b: T) => { first.set(b, rank); return b }
    if (l.hang) return Array.from({ length: 12 }, (_, k) => [x + Math.sin((k * Math.PI) / 6) * P.CHANDELIER_R, y - 0.11, z + Math.cos((k * Math.PI) / 6) * P.CHANDELIER_R, 0.1] as [number, number, number, number]).map(put)
    return [put(l.ledge !== undefined ? [x, y - 0.09, z, 0.125] : [x, y - 0.11, z, 0.2])]
  })
  const far = (b: readonly number[]) => Math.hypot(b[0]! - eye[0], b[1]! - eye[1], b[2]! - eye[2])
  return all.sort((a, b) => first.get(a)! - first.get(b)! || far(a) - far(b)).slice(0, GLINTS)
}

/**
 * `lobe`: how likely a ray that looks about goes along `d`, for one solid angle. It is Q and a step in any direction, of length R times the root of a chance: that density summed along `d`, exactly.
 * `mirrored`: whether a bowl lies in what the point `p` mirrors; `a` the way to its middle, `s` the square of the sine of half its width.
 */
export const GLINT_GLSL = /* glsl */ `uniform vec4 uGlints[${GLINTS}];uniform int uGlintN;
float lobe(vec3 Q,vec3 d,float R){vec3 x=cross(Q,d);float e=max(dot(x,x),1e-14),c=dot(Q,d);if(c<=0.||e>=R*R)return 0.;float h=sqrt(R*R-e);return((2.*c*c-e)*log((h+R)/sqrt(e))+h*R)/(6.2831853*R*R);}
bool mirrored(vec4 g,vec3 p,vec3 Q,float R,out vec3 a,out float s){a=g.xyz-p;float q=dot(a,a);s=g.w*g.w/q;if(s>.9)return false;a/=sqrt(q);vec3 x=cross(Q,a);float m=R+sqrt(s);return dot(Q,a)>0.&&dot(x,x)<m*m;}
/** Turns \`d\` towards a mirrored bowl where \`to\` says so, which is to be every other time. Gives back what the ray counts for: 1 where no bowl is mirrored, and 0 for one that went beside what the point mirrors. */
float glint(vec3 p,vec3 Q,float R,vec4 u,bool to,inout vec3 d){vec3 a;float s;int n=0;for(int k=0;k<uGlintN;k++)if(mirrored(uGlints[k],p,Q,R,a,s))n++;if(n==0)return 1.;
if(to){int w=min(int(u.w*float(n)),n-1);for(int k=0;k<uGlintN;k++)if(mirrored(uGlints[k],p,Q,R,a,s)&&w--==0){float q=u.y*s/(1.+sqrt(1.-s)),f=6.2831853*u.x;vec3 t=normalize(cross(a,abs(a.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.)));d=normalize(a*(1.-q)+(t*cos(f)+cross(a,t)*sin(f))*sqrt(q*(2.-q)));break;}}
float l=lobe(Q,d,R),b=0.;if(l<=0.)return 0.;for(int k=0;k<uGlintN;k++)if(mirrored(uGlints[k],p,Q,R,a,s)){vec3 x=cross(a,d);if(dot(a,d)>0.&&dot(x,x)<=s)b+=(1.+sqrt(1.-s))/(6.2831853*s);}
return 2./(1.+b/(float(n)*l));}`
