/** Places in the museum's programs where a setting puts a line of its own. Without that setting the text stays as it was made, to the letter. */
const num = (k: number) => { const s = k.toFixed(4); return s }
export interface Place { at: string; put: (k: number) => string }
export const TWEAKED = {
  /** The end of the last pass (engine/post.ts). */
  grade: { at: 'o=vec4(c*uFade,1.);', put: (k: number) => `c=clamp((c-.42)*${num(k)}+.42,0.,1.);` },
  /** The waves of standing and falling water (engine/shaders.ts, WATER_FS); rings of rain and of whoever swims stay. */
  waves: { at: 'vec2 g=vec2(hgt(vW.xz+vec2(e,0.))', put: (k: number) => `a*=${num(k)};` },
} satisfies Record<string, Place>
export function tweak(fs: string, p: Place, k: number): string {
  if (fs.split(p.at).length !== 2) throw new Error('the program has changed')
  return fs.replace(p.at, p.put(k) + p.at)
}

/** What greys the sky (skyAt in engine/shaders.ts), and how the sky's own program goes by the cloud and not by the rain. */
const GREY = /if\(uRain>\.001\)\{vec3 g=vec3\(dot\(uSky,[^\n]*?\*\(1\.-\.72\*uRain\*uW\.z\);\}/g, BY_CLOUD = '#define uRain uCloudy', RAIN = 'uniform float uRain;'
/** The program of anything that sees the sky, with cloud that brings no rain; one that does not see it stays as it is. */
export function greyed(fs: string): string {
  if (!fs.includes('vec3 skyAt(')) return fs
  if (fs.match(GREY)?.length !== 1 || fs.split(RAIN).length !== 2) throw new Error('the sky has changed')
  // the sky's own program goes by its cloud as it is, so it only gets another one
  if (fs.includes(BY_CLOUD)) return fs.replace(BY_CLOUD, '#define uRain uCloud')
  return fs.replace(GREY, (s) => s.replace(/\buRain\b/g, 'uCloud')).replace(RAIN, `${RAIN}uniform float uCloud;`)
}

/** Days from one new moon to the next, and one new moon to count from. */
const MONTH = 29.530588853, NEW = Date.UTC(2000, 0, 6, 18, 14)
/** Where the moon is in its month, as an angle: 0 new, half a turn full. */
export const phaseAt = (day: Date) => { const k = ((day.getTime() - NEW) / 864e5 / MONTH) % 1; return 2 * Math.PI * (k < 0 ? k + 1 : k) }
/** The sky's program with the moon's shadow side: less of its face, and less of its glow with it. */
export function shaded(fs: string, phase: number): string {
  const s = Math.sin(phase), c = -Math.cos(phase), lit = (1 + c) / 2
  const face = 'vec3 m=texture(uMoon,vec2(p.x,-p.y)+.5).rgb;float r=length(p)*2.06', glow = '*thin)*k;'
  if (fs.split(face).length !== 2 || fs.split(glow).length !== 2) throw new Error('the moon has changed')
  return fs.replace(face, `${face},pz=sqrt(max(0.,1.-r*r))`).replace(glow, `*thin*${num(0.15 + 0.85 * lit)})*k;`)
    .replace('if(edge>0.)c=mix(c,', `m*=mix(.3,1.,smoothstep(-.06,.12,p.x*2.06*${num(s)}+pz*${num(c)}));if(edge>0.)c=mix(c,`)
}
