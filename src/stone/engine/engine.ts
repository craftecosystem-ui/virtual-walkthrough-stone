/**
 * The renderer. Plain three.js, no scene-graph framework: about twenty draw calls of architecture for the whole
 * mountain, one per sculpture in view, a fixed set of programs, two sun maps that are drawn once.
 */
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { placesOf, plainId, twinId } from '../world/twins'
import { bedOf } from '../world/beds'
import { copyOf } from '../world/copy'
import { waited } from '../world/hush'
import { bit, crawling, drew, layered, pace, Spare, times, unseen, type Pace } from './pace'
import { rounds, standOf } from '../world/stand'
import { outline, polar, type Shape } from '../world/outline'
import * as P from '../world/plan'
import type { Piece } from '../world/collection'
import { KEY_DIR, RIM_DIR } from '../world/lights'
import * as S from './shaders'
import skies from '../world/skies.json'
import { get, set, type Hour, type Tier } from './state'
import { Helper } from './router'
import { Visitor } from './visitor'
import { Film } from './film'
import { mayLook, Post } from './post'
import { flowing } from './again'
import { Home } from './home'
import { ahead, awaited, Bar, begins, bereft, BLINK, bound, DARK, entrance, FIRST, HANGS, held, LATELY, levelled, LINE, LONGEST, missed, ONWARD, Onward, owed, type Ring, rings, SIGHT, shown, stands, stuck, works, allowed, due, DUE, expected, FADE, laid, TABLES } from './ahead'
import { Packer } from './packer'
import { handedOver, lean, Waker } from './lean'
import { LAMP, lampColour, TRIM, WARM } from './lamps'
import { BREAKERS, FALL_FOOT, lip, LIP_BEDS, pour } from '../world/lip'
import { Rooms, NEVER } from './rooms'
import { type Rained, rainedOf } from './rained'
import { type Sight, sightFor, stoneName } from './sight'
import { Turns } from './turns'
import { inUse, leave, onChip } from './leave'
import { liesIn, looksInto, wider } from './sectors'
import { thinned, unpackSteps, type Steps } from './steps'
import { Pixels } from './pixels'
import { Charted, NOWHERE } from './charted'
import { kinds, places, worded } from './parts'
import { raysIn, shone } from './rays'
import { borrowed, extra } from './behind'
import { Carved, type Lit } from './carved'
import { face, MOON, moon } from './moon'
import { Clouds, covered, LOW, skyWith, wanted } from './clouds'
import { ROW } from '../world/wayin'
import { lowLamp } from './lowlamp'
import { noFlame, Alight, sillBowls, bowlAt, otherAt, DIM, DUSK, FACING, type Lit as Needy, placed as onFloor } from './alight'
import { cloudUniform, lampOn, ofGrade, overcast, Lights, ownLight, ownRoom, tuned, waved } from '../sutradhar/light'
import { setting, stand, touched } from '../sutradhar/lines'
import { Average, buildTree, lent, PIECE_FACTS, numbers, Rays, rayWords, STONE_FACTS, toCard, told, type Traceable } from './photo'
import { AIM, Pieces } from './pieces'
import type { Way } from './tree'
import { colliderOf, inPart, openCollider } from '../world/collide'
import { Body } from '../world/body'
import { framed, looked, Shown, Water, waterUniforms } from './water'
import { Life } from './life'
import { Cloth } from './cloth'
import { Marks } from './marks'
import { Signs } from './signs'
import { Panels } from './panels'
import { LEAD, Rain, rainUniforms } from './rain'
import { Storm } from './storm'
import { Ahead, answered, late } from './card'
import { compiled, Crew, Quiet, Vain, VAIN } from './patience'
import { inParts, passed } from './time'
import { Drenched, whole as forAll } from './drenched'
import type { Live, LiveKit, LiveMaker } from './live'
import { HOURS, type Light } from '../sky/sun'
import { bytes, json, lastByte, parsed } from './again'
import { line } from './line'

const V = THREE.Vector3
type U = Record<string, THREE.IUniform>
/** The name of the uniforms of a room's stands, before the room's own. */
const STANDS = 'stands '
/** Of the rooms that could be left out: the country round the mountain never is. Through a hole in a joint, finer than any table finds, one would see the bright sky where the dark country stands. */
const always = (rooms: Set<string>) => { rooms.delete('land'); return rooms }
interface Chunk { zone: P.ZoneId | 'terrain' | 'land' | 'pillars' | `${string}+`; mesh: THREE.Object3D; depth: (THREE.Group & { material: THREE.RawShaderMaterial }) | null; source: THREE.BufferGeometry; /** its corners and faces are off the graphics chip */ asleep?: boolean; /** the same drawn for its depth alone */ first?: THREE.Group }
/** Stones that stand many times are kept apart from their room's shell (the hall's pillars, and `<room>+`), but are seen with it. */
/** Rooms that stand in their own light before the doors open; the others follow, nearest first. */
/** What is seen on the way in, and so stands before the doors open. */
const EVERY = P.ZONES.map((z) => z.id), CLEFT = P.ZONES.find((z) => z.id === 'cleft')!, COURT = P.ZONES.find((z) => z.id === 'court')!
const stoneOf = (scene: THREE.Object3D) => { const g = lean((scene.getObjectByProperty('isMesh', true) as THREE.Mesh).geometry), far = scene.getObjectByName('far') as THREE.Mesh | undefined; if (far) g.userData.far = far.geometry.index; return g }
/** All that can be met, and what `rooms` calls it. */
const TOUCH = '/world/touch.bin'
const roomOf = (z: Chunk['zone']) => (z === 'pillars' ? 'hall' : z.replace('+', '')) as P.ZoneId
interface Manifest { /** fingerprint of every room's stone (scripts/world/stones.mjs) */ stone?: Record<string, string>; chunks: Record<string, { file: string; /** the light of its corners, where the room has a map instead (scripts/world/corners.mjs) */ corners?: string; verts: number; indices: number; lo: number[]; hi: number[]; ext: number; /** how far off the coarser lists of faces are, in metres, and every block's place in the fine list and in each of those (none: 0, 0) */ far?: number[]; cells?: number[][]; /** and how many corners of faces each patch of a block has in each of those lists (scripts/world/patches.mjs) */ patches?: (number[] | null)[][]; /** the coarser lists were made patch by patch, and each is drawn as fine as it needs (scripts/world/pieces.mjs); none in a list: the one before serves */ pieces?: boolean }>; /** rooms lit point by point */ rooms?: Record<string, Lit>; probes: Record<string, number[][]>; /** the light where each loose thing stands: sky, bounced day and evening sun, lamps (scripts/world/stand.mjs); -1: none was found */ stands?: Record<string, Record<string, number[]>>; albedo: number[][] }
export interface Placed { piece: Piece; slot: P.Slot; root: THREE.Group; far: THREE.Object3D | null; near: THREE.Object3D | null; full: THREE.Object3D | null; /** the same work at true size, at the front edge of its stand; it shares the far file */ copy?: THREE.Object3D | null; size?: { w: number; h: number; d: number }; uniforms: U; state: 0 | 1 | 2 | 3; radius: number; /** what touches the stand, as shown: centre x and z, half-width, half-depth */ foot: [number, number, number, number] | null; height: number; fade: number; used: number; /** when its files last could not be had */ lost: number; /** how often it could not be put up although its file was here */ broke?: number }

/** What could not be put up so many times, although all its files were here, is not waited for any more by whoever wants to go there. */
const BROKE = 3
/** Meshes are unpacked by two helpers off the main thread, called once for the whole visit. */
let aside = false
/** What a helper that gives no answer was to unpack is unpacked on the page itself, and all that comes after it. */
const stones = new Crew(() => MeshoptDecoder['useWorkers'](0)), patient = (l: GLTFLoader) => { const parse = l.parseAsync.bind(l); l.parseAsync = (b, at) => stones.again(() => parse(b, at), at); return l }
const unpackAside = () => { if (aside) return; aside = true; try { MeshoptDecoder['useWorkers'](2) } catch { /* unpacked here instead */ } }
/** A work whose files could not be had is asked for again after this long, in milliseconds. */
const LOST = 15000
const nap = () => new Promise<void>((ok) => setTimeout(ok, 50))
/** Metres round the visitor within which what can be seen has its stone, its works and its finest light on the graphics chip: some three, four and five seconds of running. */
const REACH = { /** works in their near copy */ close: 9, stone: 18, works: 26, fine: 32 }
/** How many pixels tall a work may stand on the screen before its next finer copy takes over. The light copy's picture is 512 pixels round the whole work and the
 * close one's 2048, of which about a third is seen from one side; both change well before the coarser one could be told from the finer. */
const TALL = { near: 110, full: 340 }
/** Whole scans kept for one's return after one has walked on: each holds about 80 MB of pictures. */
const REST = { low: 0, medium: 1, high: 3 }
const TIERS: Record<Tier, { dpr: number; sun: number; cube: number; mirror: number; near: number; full: number; keep: number; /** looks to a pixel at the edge of things */ samples: number }> = {
  low: { dpr: 1, sun: 2048, cube: 64, mirror: 0, near: 9, full: 0, keep: 0, samples: 2 },
  medium: { dpr: 1.25, sun: 4096, cube: 128, mirror: 0.5, near: 26, full: 7, keep: 5, samples: 4 },
  high: { dpr: 2, sun: 4096, cube: 256, mirror: 0.75, near: 40, full: 14, keep: 9, samples: 4 },
}
/** The light of the flames. By day they are trimmed higher, or an eye that comes in from the sun would not read the carving between the openings. */
const FLAME = new THREE.Vector3(1.38, 0.88, 0.47)
/** Exposure of an adapted eye in each room, per hour: stepping out of the dark into the court is meant to dazzle. */
const EXPO: Record<P.ZoneId, [number, number, number]> = { rim: [1.35, 2.0, 14], cleft: [11, 15, 34], court: [2.3, 2.7, 17], ring: [5.5, 6, 15], upper: [6.2, 6.4, 22], sanctum: [11.5, 12, 15], hall: [9.2, 9.5, 11], nave: [12.5, 11, 14], marble: [7.2, 7.2, 10], workshop: [10, 10.5, 12], bazaar: [7.6, 7.8, 9], stepwell: [1.9, 2.5, 12], frieze: [7, 7.5, 10], colossus: [2.1, 2.7, 13], star: [8.5, 8.5, 10], dawn: [2.2, 2.9, 13], moon: [2.2, 2.6, 13], quarry: [2.1, 2.7, 13], lotus: [2.1, 2.5, 13], cells: [6, 6.5, 10], ante: [13, 13, 24] }
/** The upright box round a wing: a little too large at its corners. */
function turned(w: P.Wing) { const D = P.SIDE, q = [[D.x0, -D.half], [D.x0, D.half], [D.x1, -D.half], [D.x1, D.half]].map(([a, b]) => P.inWing(w, a, b)), [x, z] = P.inWing(w, (D.x0 + D.x1) / 2), of = (f: (...n: number[]) => number, k: 0 | 1) => f(...q.map((c) => c[k])); return { at: [x, 2.8, z], lo: [of(Math.min, 0), 0, of(Math.min, 1)], hi: [of(Math.max, 0), D.top[w], of(Math.max, 1)] } }
const CUBES: Partial<Record<P.ZoneId, { at: number[]; lo: number[]; hi: number[] }>> = {
  nave: { at: [P.NAVE.x0 + 26, 3.5, P.NAVE.zc], lo: [P.NAVE.x0, 0, P.NAVE.zc - P.NAVE.half], hi: [P.NAVE.x1, 12.5, P.NAVE.zc + P.NAVE.half] },
  marble: { at: [-60, 3, P.MARBLE.zc], lo: [P.MARBLE.x1, 0, P.MARBLE.zc - P.MARBLE.half], hi: [P.MARBLE.x0, P.MARBLE.h, P.MARBLE.zc + P.MARBLE.half] },
  workshop: turned('workshop'), bazaar: turned('bazaar'),
  hall: { at: [0, 3, (P.HALL.z0 + P.HALL.z1) / 2], lo: [-P.HALL.x, 0, P.HALL.z1], hi: [P.HALL.x, P.HALL.h, P.HALL.z0] },
  court: { at: [0, 6, 24], lo: [-P.COURT.x, 0, P.COURT.zc - P.COURT.z], hi: [P.COURT.x, 60, P.COURT.zc + P.COURT.z] },
  star: { at: [P.STAR.x, 3, P.STAR.zc], lo: [P.STAR.x - P.STAR.r, 0, P.STAR.zc - P.STAR.r], hi: [P.STAR.x + P.STAR.r, P.STAR.h + 4, P.STAR.zc + P.STAR.r] },
  frieze: { at: [...polar(P.C2, 51, 70), 3].map((_, i, [x, z, y]) => [x, y, z][i]), lo: [P.FRIEZE.x0, 0, P.FRIEZE.zc - P.FRIEZE.half], hi: [P.FRIEZE.x1, P.FRIEZE.h, P.FRIEZE.zc + P.FRIEZE.half] },
  stepwell: { at: [0, 3, P.WELL.zc], lo: [-P.WELL.half, P.WELL.bed, P.WELL.zc - P.WELL.half], hi: [P.WELL.half, 40, P.WELL.zc + P.WELL.half] },
  sanctum: { at: [0, 2.6, P.MONO.z], lo: [-3.6, 0, P.MONO.z - 3.6], hi: [3.6, 7.2, P.MONO.z + 3.6] },
}
/** Metres of the way ahead for which reflections are brought up to the weather. */
const AHEAD = 14
let LITE = true
/** A block's patches: where they begin in the count of the room's, how many, the box round each, and where each begins in every list of faces. */
interface Patches { first: number; n: number; box: Float32Array; from: Uint32Array[]; /** Every patch has coarser lists of its own (scripts/world/pieces.mjs): this mesh holds one list of the block, `level`, and draws the patches that are to be so fine now. */ level?: number; own?: Own }
/** For the meshes of one block together: the list every patch is drawn from, which lists are in use at all (a bit each), and where each begins and ends in every list. */
interface Own { pick: Uint8Array; used: number; from: Uint32Array[] }
/** A mesh drawn in strokes: several stretches of its list of faces at once, by the way three.js draws its batches. */
type Strokes = THREE.Mesh & { isBatchedMesh: boolean; _multiDrawStarts: Int32Array; _multiDrawCounts: Int32Array; _multiDrawCount: number; _colorsTexture: null }
const stroked = (m: THREE.Mesh, p: Patches, like?: Strokes) => { m.userData.patches = p; Object.assign(m, { isBatchedMesh: true, _multiDrawStarts: like?._multiDrawStarts ?? new Int32Array(p.n), _multiDrawCounts: like?._multiDrawCounts ?? new Int32Array(p.n), _multiDrawCount: like?._multiDrawCount ?? 0, _colorsTexture: null }) }
/** What the craftspeople need, brought with their room's works. */
const MADE: Record<string, string[]> = { 'making-figure': ['/making/figure.glb', '/making/figure-drawing.webp'], 'making-inlay': ['/making/inlay.webp'], 'game-hunt': ['/pieces/carved-ball.far.glb'], 'game-mend': ['/games/mend/octavia.glb'] }
const raw = (vs: string, fs: string, uniforms: U, o: THREE.ShaderMaterialParameters = {}) => new THREE.RawShaderMaterial({ vertexShader: vs, fragmentShader: overcast(LITE ? fs : fs.replace('#define LITE 1', '#define LITE 0')), uniforms, glslVersion: THREE.GLSL3, ...o })
export const kelvin = (k: number): THREE.Color => { const t = k / 100; return new THREE.Color(1, Math.min(1, Math.max(0, (99.47 * Math.log(t) - 161.12) / 255)), t >= 66 ? 1 : Math.min(1, Math.max(0, (138.52 * Math.log(t - 10) - 305.04) / 255))).convertSRGBToLinear() }

/** The rooms with which what grows and lies loose outside the walls is seen; whatever is not named here stands in the Cleft and the Court. */
const PLANTED: Record<string, string[]> = { out: ['rim', 'terrain'], well: ['stepwell'], quarry: ['quarry'], courts: ['dawn', 'moon', 'lotus'] }

/** The patch of stand a piece really covers, from the lowest twentieth of it: a figure on one foot shades less than its shoulders would. */
function footOf(o: THREE.Object3D, bb: THREE.Box3, k: number, turn: number): [number, number, number, number] {
  const b = new THREE.Box2(), v = new V(), p = new THREE.Vector2(), top = bb.min.y + (bb.max.y - bb.min.y) * 0.05
  o.updateMatrixWorld(true); const inv = (o.parent ?? o).matrixWorld.clone().invert()
  o.traverse((n) => { const m = n as THREE.Mesh; if (!m.isMesh) return; const a = m.geometry.getAttribute('position'), M = inv.clone().multiply(m.matrixWorld); for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(M); if (v.y <= top) b.expandByPoint(p.set(v.x * k, v.z * k).rotateAround(ZERO, (turn * Math.PI) / 180)) } })
  if (b.isEmpty()) return [0, 0, 0.3, 0.3]
  return [(b.min.x + b.max.x) / 2, (b.min.y + b.max.y) / 2, (b.max.x - b.min.x) / 2, (b.max.y - b.min.y) / 2]
}
const ZERO = new THREE.Vector2()

/** Above this the camera is flying (the arrival, the film) and looks down into every opening, so it sees what the rim sees. */
const ALOFT = 48

/** Rooms under the rock: no mountain, no open country, dust in the light. */
const FLASH = new THREE.Vector3()
const INDOOR: P.ZoneId[] = ['nave', 'marble', 'sanctum', 'hall', 'workshop', 'bazaar', 'frieze', 'star', 'cells', 'ante']
/** What shows from high up: all that lies open to the sky. */
const OPEN = EVERY.filter((z) => !INDOOR.includes(z))
/** Where one stands on the mountain itself: only from there is the back of a flake of its rock drawn as stone (shaders.ts, uOnRock). */
const ROCK: P.ZoneId[] = ['cleft', 'rim', 'quarry']
/** And what the view behind the entry screen waits for. */
const BACKDROP: P.ZoneId[] = [...P.SEES.cleft, 'stepwell']
/** Next in the row after those: the quarry lies under the film's first seconds. The film never waits for it: its light comes late, and a film that waited began seconds later or not at all. */
const UNDER: P.ZoneId = 'quarry'

/** How far the eye has adapted to each room's light: sky-lit marble reads white, lamp-lit rock keeps its warmth. */
const WHITE: Partial<Record<P.ZoneId, number[]>> = { ring: [0.90, 1, 1.22], upper: [0.86, 1.02, 1.18], hall: [0.84, 1, 1.38], nave: [0.88, 1, 1.30], workshop: [0.84, 1, 1.42], bazaar: [0.96, 1, 1.08], frieze: [0.95, 1, 1.12], star: [0.96, 1, 1.12], ante: [0.93, 1, 1.18], cells: [0.98, 1, 1.02], colossus: [1.03, 1, 0.96], marble: [1.06, 1.0, 0.92], cleft: [1.06, 1, 0.93], court: [1.03, 1, 0.96] }
/** Under the open sky by night the eye hardly sees red: stone the moon falls on is silver, and only what a flame lights keeps its warmth. The Colossus's court is lit by its lamps and keeps their light. */
const MOONLIT = [0.80, 1, 1.30]
const white = (z: P.ZoneId, night: boolean) => (!night ? WHITE[z] ?? [1, 1, 1] : INDOOR.includes(z) || z === 'ring' || z === 'upper' || z === 'colossus' ? (WHITE[z] ?? [1, 1, 1]).map((v) => 1 + (v - 1) * 0.4) : MOONLIT)

/** Corners of stone sent to the graphics chip in one picture, at most, while somebody still looks at another room; one thing may be more. */
const PORTION = 150e3
/** Metres round the eye from anywhere within which nothing of a room may show for it to be left out of the picture. */
const HIDE = 4
/** The same up on the Rim, where the most stands in one picture and the walls below hide it the soonest. */
const HIDE_RIM = 2
/** Metres from the Rim to a room from which on its stone is no longer drawn for its depth first. */
const ONCE = 30
/** Milliseconds a picture from which the museum no longer moves but steps. */
const CRAWL = 45
/** Milliseconds a photograph's tree of stone stays on the card for the next one. */
const KEEPS = 60000
/** Kept for the next visit where this chip is slow with programs it has never drawn with (drenched.ts): the milliseconds. */
const SLOW = 'stone:first-drawing-slow'

export class Engine {
  gl: THREE.WebGLRenderer
  scene = new THREE.Scene()
  camera = new THREE.PerspectiveCamera(62, 1, 0.12, 14000)
  visitor: Visitor
  post: Post
  film: Film
  placed = new Map<string, Placed>()
  u: U
  private man!: Manifest
  private chunks: Chunk[] = []
  readonly lits = new Map<string, Carved>()
  private stoneU = new Map<string, U>()
  private stands: THREE.Mesh | null = null
  private cubes = new Map<P.ZoneId, THREE.WebGLCubeRenderTarget>()
  private black = new THREE.CubeTexture()
  water: { id: string; mesh: THREE.Mesh; y: number; /** the room it lies in, and those from which it mirrors what is there, not only the room's stored reflection */ home: P.ZoneId; zones: P.ZoneId[]; u: U; small: boolean; shown?: Shown }[] = []
  private mirror: THREE.WebGLRenderTarget | null = null
  /** Ripples, splashes, prints, and the view through the surface. */
  readonly wet: Water
  private mcam = new THREE.PerspectiveCamera()
  private loader = patient(new GLTFLoader().setMeshoptDecoder(MeshoptDecoder))
  private busy = 0
  /** Copies of works whose files are still on their way: the small ones, and those for near by. */
  private due = { far: 0, fine: 0 }
  /** Eyes closed or just opening, on a flight, or works still being set up. */
  private get occupied() { return this.copying > 0 || !!this.flight || Math.min(this.post.fade, this.post.lid, this.post.shut) < 1 }
  private get copying() { return this.busy + this.due.far + this.due.fine }
  readonly touch = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches
  /** The view's height in degrees when standing still. */
  private lens = 60
  /** The view from top to bottom, in degrees; a photograph may bring a lens of its own, until the window changes. */
  get fov() { return this.lens }
  set fov(v: number) { this.lens = v; this.usual = false }
  usual = true
  /** What this level of quality gives, with what the curators set for it. */
  private grade: (typeof TIERS)[Tier]
  private from: Light = HOURS.day
  private mix = 1
  private cur: Light = { w: [1, 0, 0], sun: [0, 0, 0], gold: [0, 0, 0], sky: [0, 0, 0], fog: [0, 0, 0, 0] }
  private cubeJobs: [P.ZoneId, number][] = []
  /** How far the eye has opened; things drawn at a fixed brightness divide by it. */
  expo = 1
  /** A headset's two eyes, and what moves its wearer. Set and cleared by src/stone/xr, which then steps the frames itself. */
  eyes: { cam: THREE.PerspectiveCamera; to: THREE.WebGLRenderTarget }[] | null = null
  rig: ((dt: number) => void) | null = null
  /** Travelling over the mountain to this room: its works load and its name is shown while the camera is still in the air. */
  flight: P.ZoneId | null = null
  private flew = false
  private clock = new THREE.Timer()
  private raf = 0
  private scale = 1
  private times: number[] = []
  private dead = false
  /** Goes off when the museum is left: what is still on its way ends there, and is not asked for again. */
  private gone = new AbortController()
  /** One room's stone, lost four times on a slow line, took the whole opening down with it. */
  private asking = { signal: this.gone.signal, needed: true }
  private ro: ResizeObserver
  private inspect: { piece: Placed; yaw: number; pitch: number; dist: number; /** how far the work has been turned on its stand */ spin: number; to: number; /** the visitor's own lamp, 0 out, 1 lit, and extra light from the room's side */ on: number; more: number; lamp: THREE.Vector2; rt: THREE.WebGLRenderTarget; ortho: THREE.PerspectiveCamera; mat: THREE.RawShaderMaterial; back: { p: THREE.Vector3; yaw: number; pitch: number } } | null = null
  stats = { calls: 0, triangles: 0, programs: 0, ms: 0, scale: 1 }

  constructor(public canvas: HTMLCanvasElement, public tier: Tier) {
    this.gl = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false, alpha: false }); this.sent = new Ahead(this.gl.getContext() as WebGL2RenderingContext)
    { const gl = this.gl; gl.compileAsync = (o, cam, scene) => compiled(gl, o, cam, scene) }
    // what a face carries unchanged (`flat`) comes from its first corner, not its last: all three corners say the same (scripts/world/settle.mjs stops where they do not), and on
    // Windows, whose Direct3D knows only the first, Chrome would else put a program of its own before every face, which cost half of the whole frame on a small chip
    { const first = this.gl.getContext().getExtension('WEBGL_provoking_vertex') as { provokingVertexWEBGL(mode: number): void; FIRST_VERTEX_CONVENTION_WEBGL: number } | null; first?.provokingVertexWEBGL(first.FIRST_VERTEX_CONVENTION_WEBGL) }
    this.gl.debug.checkShaderErrors = process.env.NODE_ENV !== 'production' // asking each program for its log makes the page wait for the compiler
    this.gl.outputColorSpace = THREE.LinearSRGBColorSpace // the shaders tone-map and encode themselves
    this.gl.toneMapping = THREE.NoToneMapping
    this.gl.info.autoReset = false
    this.scene.matrixWorldAutoUpdate = true
    this.u = {
      uW: { value: new V(1, 0, 0) }, uOnRock: { value: 0 }, uSunCol: { value: new V() }, uGoldCol: { value: new V() }, uSky: { value: new V() }, uLampCol: { value: FLAME.clone() }, /** what the lamps of the way in through the Cleft give to what stands there */ uWay: { value: 0 }, uTime: { value: 0 }, uSkyK: { value: new V(1, 0.75, 0.012) }, uSkyT: { value: null }, uHaze: { value: 0.0001 },
      uShD: { value: new THREE.Matrix4() }, uShG: { value: new THREE.Matrix4() }, uMapD: { value: null }, uMapG: { value: null }, uRock: { value: null }, uRockN: { value: null }, uPanel: { value: null }, ...waterUniforms(), ...rainUniforms(), ...cloudUniform(),
    }
    LITE = tier !== 'high'
    this.grade = ofGrade(TIERS[tier], tier); this.post = new Post(this.gl, tier, this.grade.samples); this.post.occupied = () => this.occupied
    this.visitor = new Visitor(this); this.rooms = this.byRoom()
    this.wet = new Water(this, this.u); this.u.uBehind.value = this.wet.behind.texture; this.u.uBehindZ.value = this.wet.behind.depthTexture
    this.film = new Film(this)
    this.ro = new ResizeObserver(() => { this.resize(); if (this.blank && this.seenOnce && !this.shot && !this.held) this.frame(0.0001); this.blank = false })
    this.ro.observe(canvas.parentElement ?? canvas)
    this.resize()
  }

  /* -------------------------------------------------------------- loading */

  /** `elsewhere`: a link leads into a room, which is waited for next (`aim`), and not what lies beyond the way in. */
  async load(pieces: Piece[], onProgress: (n: number) => void, elsewhere = false) {
    const bar = new Bar(), begun = performance.now(), had = line.had, clock = setInterval(() => { if (this.dead) clearInterval(clock); else onProgress(bar.step((performance.now() - begun) / 1000, this.toCome(line.had - had, elsewhere))) }, 200)
    try { await this.opening(pieces, elsewhere) } finally { clearInterval(clock) }
    if (!this.dead) onProgress(1)
  }
  /** Seconds until the doors open, by what is known now: the first rooms' files, what is done with them, and the wait for the rooms beyond. */
  private toCome(had: number, elsewhere: boolean) {
    const speed = line.speed || 2, wait = elsewhere ? 0 : this.doors ? Math.max(0, (this.doors - performance.now()) / 1000) : held(this.beyond, speed)
    if (this.hurried) return this.standing ? 0.5 : owed(this.chunks.length ? this.weight([...this.needs('cleft'), ...this.outset().filter((q) => q.slot.zone === 'cleft').map((q) => this.urlOf(q, 'far'))]) : null, had) / speed + 1.5
    return (this.standing ? 0 : Math.max(0.02 * FIRST[this.tier], FIRST[this.tier] - had) / speed + 1) + wait + 0.5
  }
  private standing = false
  /** Somebody will not wait: they come in, on foot, as soon as the first room stands, and the rest follows them. */
  private hurried = false
  /** Something is still on its way for them: stands may be empty meanwhile, and a line says how many works are missing. */
  private sparse = false
  hurry() {
    if (this.stocked || this.hurried) return; this.hurried = this.sparse = true
    this.rooms.hold(this.foremost); this.rush.abort() // the whole line for the first room: what is under way for the others stops, and goes on later where it stopped
  }
  /** The files of the first room, and what lets go of all others. */
  private foremost: string[] = []
  private rush = new AbortController()
  /** When the doors open for whoever waits at them; 0 until that is known. */
  private doors = 0
  private beyond = 1e3
  private async opening(pieces: Piece[], elsewhere: boolean) {
    this.helper = new Helper() // before all that is large, or its file would wait in line behind it
    const man = (this.man = await json<Manifest>('/world/manifest.json', this.asking))
    this.sight = await sightFor(man, () => bytes('/world/sight.bin', this.asking).then((b) => new Response(b)), 2500, (t) => { this.sight = t; this.seenAt = ['', []]; this.ringAt[0] = ''; this.onward.anew(); this.aboutAt = [1e9, 0, 0] })
    this.begin = entrance('cleft', awaited(this.sight, COURT.arrive[0], COURT.arrive[1], 'court', P.SEES, P.groundY(COURT.arrive[0], COURT.arrive[1], COURT.floor ?? 0)), get().still ? [] : BACKDROP)
    await MeshoptDecoder.ready; unpackAside()
    if (this.touch) this.packer = new Packer(this.gl, this.step, () => !this.busy && !this.shot)
    // the stone of the room one comes in by comes now, with the land around; that of the others as the works do, by room, in the order of `begin`, and each is made while the next is still on its way
    const now = Object.entries(man.chunks).filter(([k]) => { const id = roomOf(k as Chunk['zone']); return !(id in P.SEES) || id === 'cleft' })
    for (const [k, c] of Object.entries(man.chunks)) if (!now.some(([n]) => n === k)) { const id = roomOf(k as Chunk['zone']), l = this.late.get(id) ?? { names: [], files: [], coming: null, tries: 0, broke: 0, failed: -1e9 }; l.names.push(k as Chunk['zone']); l.files.push('/world/' + c.file); this.late.set(id, l) }
    const touch = bytes(elsewhere ? TOUCH : '/world/touch-first.bin', this.asking).then((b) => { this.helper?.open(b); return openCollider(b) }); touch.catch(() => {}) // waited for further down
    const [col, nrm, sky, ...bins] = await Promise.all([this.stones('c', 'h'), this.stones('n', 'h'), this.firstSky(), ...now.map(([k, c]) => parsed(this.loader, '/world/' + c.file, this.asking).then((g) => [k, stoneOf(g.scene)] as const))])
    performance.mark('stone:building here'); if (this.dead) return
    this.u.uPanel.value = this.smooth(); this.u.uRock.value = col; this.u.uRockN.value = nrm; this.u.uSkyT.value = sky
    for (const [k, b] of bins) { if (k === 'plinth') this.plinth = b; else this.addChunk(k as Chunk['zone'], b) }
    ;[this.fullSize, this.stepped] = await Promise.all(['full', 'steps'].map((f) => json<never>(`/pieces/${f}.json`, { ...this.asking, within: 8000 }).catch(() => ({}) as never)))
    { // without the packed kinds of picture a light map would lie there four times as large, so such a machine has the lighter ones
      const x = this.gl.extensions, small = this.tier === 'low' || this.gl.capabilities.maxTextureSize < 8192 || !(x.has('EXT_texture_compression_bptc') || x.has('WEBGL_compressed_texture_astc')), sheets = new Map<string, THREE.IUniform<THREE.Texture>>()
      for (const [id, r] of Object.entries(man.rooms ?? {})) if (man.chunks[id]) this.lits.set(id, new Carved(id, r, this.tier, small, sheets)) }
    performance.mark('stone:building up'); await this.scatter()
    this.visitor.attach(new Body(await touch), this.helper); this.visitor.part = !elsewhere; performance.mark('stone:plants up')
    if (this.dead) return
    this.sunMaps(); this.sky(); this.pools(); this.fall(); this.shafts(); this.flames(); this.dust(); this.life = new Life(this.scene, this.u, raw, this.tier === 'low'); this.marks = new Marks(this.scene, this.u, raw); this.signs = new Signs(this.scene, raw, Math.min(8, this.gl.capabilities.getMaxAnisotropy())); this.rain = new Rain(this.scene, this.u, raw, this.tier); this.drenched = new Drenched(this.gl, this.scene, this.camera, this.post.scene); this.drenched.rank = (m) => { const z = this.roomFor(m), at = this.flight || get().zone; return !z || z === at ? 0 : this.seen(at).includes(z) ? 1 : 2 }; this.drenched.apart = (m) => { const z = this.roomFor(m); if (z && CUBES[z] && this.cubes.has(z)) this.behind.add(z) }; this.drenched.slow = late(this.gl.getContext() as WebGL2RenderingContext) /* known before the first room is lit: else that one gets a program of its own, and the one for all holds the picture twice more, in the middle of the walk */; try { const ms = Number(localStorage.getItem(SLOW)); if (ms > 1) { this.drenched.slow = true; this.drenched.cost = ms } } catch { /* no store: it is found out again */ } this.drenched.tell = (ms) => { try { localStorage.setItem(SLOW, String(Math.round(ms))) } catch { /* the same */ } }; this.drenched.calm = () => performance.now() - this.rested.at > 1000 && !!this.rain?.whole && !(this.u.uStorm.value as THREE.Vector4).z; this.storm = new Storm(this.scene, this.u, raw); this.panels = new Panels(this.scene, raw, this.tier === 'low', Math.min(8, this.gl.capabilities.getMaxAnisotropy())); this.cloth = new Cloth(this.scene, this.u, raw, this.tier === 'low'); this.resize()
    performance.mark('stone:sky, water and maps made'); this.setPieces(pieces)
    this.to = tuned(HOURS[get().hour], get().hour); this.applyHour(this.to, 1); if (this.to.w[2]! > 0) await this.moonUp(); if (this.dead) return
    this.gl.compile(this.scene, this.camera); performance.mark('stone:programs asked for')
    for (const z of Object.keys(CUBES) as P.ZoneId[]) this.queueCube(z)
    // before the doors open: the works that are seen on the way in, and the first rooms whole. The other rooms follow, nearest first, and none is seen without its works
    const ready = this.warm()
    // each of the first rooms is lit as soon as its own files are here and the building has been warmed: after the last sculpture, one room after another, they held the doors for half a minute on a slow line
    let whole = false, settled = false; const all = this.download().finally(() => { settled = true; whole = !this.hurried })
    const lit = Promise.race([ready, all]).then(() => Promise.all(this.begin.map(async (id) => { const files = this.needs(id); while (!whole && !this.dead && !this.stocked && !this.rooms.here(files)) await nap(); if (!this.dead && !this.stocked) await this.kindle(id) }))); lit.catch(() => {}) // waited for further down
    const rest = (async () => {
      await all; performance.mark('stone:sculptures here'); if (this.dead || this.stocked) return; if (!whole) return new Promise<void>(() => {}) // only the first room was fetched, and `soon` opens
      // from here on the line is free: the other rooms' files begin to come, but are not unpacked until the first rooms stand, which would hold the doors
      this.listRooms(); this.levels(); this.rooms.follow(3, this.pull.signal); this.beyond = this.owed().reduce((n, u) => n + this.weighs(u), 0); await this.packer?.ready(); await this.furnish(); await ready; await lit
    })()
    // whoever will not wait: the first room, whole, and what of its works is here
    const soon = async () => {
      while (!this.hurried && !whole && !this.dead) await nap(); if (!this.hurried || whole) return rest
      await ready; const files = this.needs('cleft'); while (!this.dead && !settled && !this.rooms.here(files)) await nap(); if (this.dead) return
      await this.kindle('cleft'); this.listRooms(); this.levels(); await this.packer?.ready(); await this.furnish((q) => q.slot.zone === 'cleft' && this.rooms.here([this.urlOf(q, 'far')])); performance.mark('stone:the first room')
    }
    await Promise.race([rest, soon()]); if (this.dead) return; this.standing = true; performance.mark('stone:sculptures up'); if (get().rain) await this.wetted(); if (this.dead) return; performance.mark('stone:ready for rain')
    if (!elsewhere && !this.hurried) await this.abreast(); if (this.dead) return; this.foreseen(); await this.answered(1000); if (this.dead) return; this.stocked = true; void this.moonUp(); this.listRooms(); this.rooms.follow(3, this.pull.signal); performance.mark('stone:doors')
    void this.wetted(true)
  }

  /** The files a room needs to stand in its light. */
  private needs(id: string) { return [...(this.late.get(id as P.ZoneId)?.files ?? []), ...(this.lits.get(id)?.files ?? [])] }
  /**
   * Hands the building to the graphics chip while the sculptures are still on their way, a piece at a time: its pictures, its programs, then one
   * drawing nobody sees. Left to the first frame, all of it holds the page still for seconds after everything has come.
   */
  private async warm() {
    const breath = () => new Promise((r) => setTimeout(r, 0))
    try {
      for (const k of ['uRock', 'uRockN', 'uSkyT']) { this.gl.initTexture(this.u[k].value as THREE.Texture); await breath(); if (this.dead) return }
      await this.gl.compileAsync(this.scene, this.camera); if (this.dead) return
      const seen = this.scene.children.map((o) => o.visible), cam = new THREE.PerspectiveCamera(120, 1, 0.1, 9000); cam.position.set(0, 60, 60); cam.lookAt(0, 0, -20); cam.updateMatrixWorld()
      for (const c of this.chunks) { for (const o of this.scene.children) o.visible = o === c.mesh; this.gl.setRenderTarget(this.post.scene); this.gl.render(this.scene, cam); this.gl.setRenderTarget(null); this.scene.children.forEach((o, i) => (o.visible = seen[i] ?? true)); await breath(); if (this.dead) return }
      this.gl.setRenderTarget(this.post.scene); this.gl.render(this.scene, cam); this.gl.setRenderTarget(null); await breath(); if (this.dead) return
      await this.heaven(); if (this.dead) return
      this.post.run(cam, this.expo, 0); this.post.snap = true; if (get().rain) void this.wetted()
    } catch (e) { this.gl.setRenderTarget(null); console.warn('[stone] not warmed', e) } // the first frame then does it all, as before
  }
  /** The first look from where the visitor will stand, drawn before the doors open, where nobody sees it: the works, the plants and the stands have come since the building was warmed, and their programs, shapes and pictures would else all be waited for in the first picture. On both kinds of target, for a chip may build a program for each. */
  private foreseen() {
    const p = this.visitor.pos, cam = this.camera.clone(), was = this.gl.getRenderTarget(), wet: THREE.Object3D[] = []; cam.position.set(p.x, P.groundY(p.x, p.z, P.ZONES[0].floor ?? 0) + P.EYE, p.z); cam.rotation.set(0, this.visitor.yaw, 0, 'YXZ'); cam.updateMatrixWorld()
    try { this.show(P.zoneIn(cam.position.x, cam.position.y, cam.position.z), cam); for (const to of [this.post.scene, this.mirror]) if (to) { if (to === this.mirror) for (const w of this.water) if (w.mesh.visible) { wet.push(w.mesh); w.mesh.visible = false } this.gl.setRenderTarget(to); this.gl.render(this.scene, cam) } } catch (e) { console.warn('[stone] the first look not drawn ahead', e) } finally { for (const m of wet) m.visible = true; this.gl.setRenderTarget(was) }
  }
  private reader = new Pixels()
  private pixels(url: string, w: number, h: number) { return this.reader.read(url, w, h) }
  private array(data: Uint8Array, w: number, h: number, n: number, aniso: number) {
    const t = new THREE.DataArrayTexture(data, w, h, n); t.wrapS = THREE.RepeatWrapping; t.wrapT = w === h ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true
    t.onUpdate = () => { t.image.data = null as never } // the GPU has it; give the memory back
    return t
  }
  /** Nine scanned stones: colour + height, or normal + roughness + crevice shade. */
  private async stones(a: 'c' | 'n', b: 'h') {
    const s = this.tier === 'high' ? 2048 : this.tier === 'low' ? 512 : 1024, t = this.tier === 'high' ? '2k' : '1k', n = 9, out = new Uint8Array(s * s * 4 * n)
    await Promise.all([...Array(n)].map(async (_, k) => { const [p, q] = await Promise.all([this.pixels(`/world/s${k}${a}.${t}.webp`, s, s), this.pixels(`/world/s${k}${b}.${t}.webp`, s, s)]), ch = a === 'c' ? 0 : 1; for (let i = 0, o = k * s * s * 4; i < s * s * 4; i += 4, o += 4) { out[o] = p[i]; out[o + 1] = p[i + 1]; out[o + 2] = p[i + 2]; out[o + 3] = q[i + ch] } }))
    return this.array(out, s, s, n, this.tier === 'low' ? 2 : this.tier === 'high' ? 8 : a === 'c' ? 4 : 2) // looks along a slope: on the middle level the colour's 4 and the lean's 2 cannot be told from 8, and cost a good deal less
  }
  /** The stone of rooms that cannot be seen from the way in. It is put up in one frame, sun and rain and all, as soon as it is here. */
  /** Finds the ways, on a thread of its own. */
  private helper: Helper | null = null
  private late = new Map<P.ZoneId, { names: Chunk['zone'][]; files: string[]; coming: Promise<void> | null; tries: number; /** how often it failed although its files were here */ broke: number; failed: number }>()
  /** What has to stand for this picture: what shows in it, from the top only what lies open to the sky; behind closed eyes all that can be seen from here. */
  private needed(zone: P.ZoneId) {
    const p = this.camera.position; if (!this.sight?.knows(p.x, p.y, p.z) && (zone === 'rim' || p.y > ALOFT)) { if (get().phase !== 'walk') return get().phase === 'film' || this.nearing ? BACKDROP : [zone] /* nobody will fly: its rooms do not stand before those one walks to */; return this.inLens(OPEN, zone) }
    const all = this.waitsFor(zone); if (this.eyes || this.post.fade <= 0) return all
    return this.inLens(all, zone)
  }
  /** Not all that is drawn (`seen`), which without a table is every room: nobody waits in the dark for those that only might show. */
  private waitsFor(z: P.ZoneId) { const p = this.camera.position, [x, w] = z === get().zone ? [p.x, p.z] : P.ZONES.find((q) => q.id === z)!.arrive; return awaited(this.sight, x, w, z, P.SEES, this.floorAt(z)) }
  /** The height of the floor one stands on, or of the one a room is entered by. */
  private floorAt(z: P.ZoneId) { const q = P.ZONES.find((r) => r.id === z)!; return z === get().zone ? this.camera.position.y - setting('walking', 'eyes') : P.groundY(q.arrive[0], q.arrive[1], q.floor ?? 0) }
  /** Those with stone in the picture. */
  private inLens(all: P.ZoneId[], zone: P.ZoneId) {
    this.frustum.setFromProjectionMatrix(this.seenP.multiplyMatrices(this.camera.projectionMatrix, this.vp2.copy(this.camera.matrixWorld).invert()))
    return all.filter((z) => z === zone || Object.entries(this.man.chunks).some(([k, c]) => roomOf(k as Chunk['zone']) === z && this.frustum.intersectsBox(this.box.set(this.lo.set(c.lo[0], c.lo[1], c.lo[2]), this.hi.copy(this.lo).addScalar(c.ext)))))
  }
  /** What has to stand before one may enter. */
  private begin: P.ZoneId[] = P.SEES.cleft
  private raising = new Turns<string>(() => this.wanted())
  /** The rooms a jump or an open eye waits for. */
  private wanted(): readonly string[] { return this.aimed?.sees ?? (get().phase !== 'walk' && this.airworthy() ? [UNDER] : [...this.ahead, ...this.needed(this.flight || get().zone)]) }
  /** Whether the rooms the film waits for stand in their light. */
  private airworthy() { return BACKDROP.every((z) => !this.late.has(z) && (this.lits.get(z)?.ready ?? true)) }
  /** What is missing where the visitor would go or look; and since when they are stopped before it, and when last. */
  private ahead: P.ZoneId[] = []
  private stopped = { since: 0, last: 0, kept: false }
  /** Whoever walks towards a room that is not here yet, or turns to it, is stopped where all that is seen is still whole, and goes on seeing it: the picture never goes dark for that. */
  private stay(now: number) {
    const w = this.stopped, c = this.camera, end = () => { this.ahead = []; if (w.since) { w.since = 0; set({ bringing: false, toward: null, mute: false, brought: 0 }) } }
    if (!this.stocked || get().phase !== 'walk' || this.flight || this.aimed || this.post.fade <= 0 || this.post.shut < 1) { w.kept = false; if (!this.dark) end(); return }
    const lacks = () => { c.updateMatrixWorld(); const z = P.zoneIn(c.position.x, c.position.y, c.position.z); return [this.lacking(z), this.bare(z)].includes(true) ? z : null }, z = lacks()
    if (!z) { this.visitor.keep(); w.kept = true; if (w.since && now - w.last > 700) end(); return }
    if (!w.kept) return
    const all = this.needed(z), left = (q: P.ZoneId) => this.weight([stands(q), works(q)].flatMap((s) => this.rooms.owing(s))), lack = all.filter((q) => this.late.has(q) || this.lits.get(q)?.ready === false); this.ahead = lack
    if (!w.since) { w.since = now; this.wait = new Bar() } w.last = now
    const k = this.wait.step((now - w.since) / 1000, all.reduce((n, q) => n + left(q), 0) / (line.speed || 2) + 0.4 + 0.5 * lack.length); if (now - w.since > 300) set({ bringing: true, toward: lack.includes(z) ? z : (lack[0] ?? z), mute: now - Math.max(lastByte(), w.since) > LINE, brought: k })
    this.visitor.stop(false); if (lacks()) this.visitor.stop(true)
  }
  /** Between two pieces of such work. No frame is spared while the picture is dark, or would be: behind the doors, behind closed eyes, or when a room is missing in what is looked at. */
  private paced: Pace = pace(() => this.urgent())
  /** And none of it while a photograph is taken: a piece that waited behind such work was taken for a slow one, all after it were made smaller, and ten times as many had to be waited for. */
  private step: Pace = async (now) => { await this.paced(now); while (this.shot && !this.dead) await nap() }
  /** The same for trying out the place somebody waits for: with a turn of its own in every picture. In one line with all that is made ready, a turn a picture, it waited behind the close copies of sixty works, and a jump to a room that stood took twenty seconds. */
  private trial: Pace = pace(() => this.urgent())
  private urgent() { return !this.stocked || this.dark > 0 || this.post.fade <= 0 || (this.late.size > 0 && this.needed(this.flight || get().zone).some((z) => this.late.has(z))) }
  /** Rooms' stone goes to the chip block by block, drawn into a single point that nobody sees. */
  private async handed(made: Chunk[]) {
    const spot = new THREE.WebGLRenderTarget(1, 1), sc = new THREE.Scene()
    try {
      for (const { depth } of made) if (depth) {
        depth.material.uniforms.uVP.value = this.suns[0].vp; sc.add(depth); for (const c of depth.children) c.visible = false
        for (const c of depth.children) { c.visible = true; this.gl.setRenderTarget(spot); this.gl.render(sc, this.suns[0].cam); this.gl.setRenderTarget(null); c.visible = false; await this.step(); if (this.dead) return }
        for (const c of depth.children) c.visible = true; sc.remove(depth)
      }
    } finally { spot.dispose() }
  }
  raise(id: P.ZoneId): Promise<void> {
    const l = this.late.get(id); if (!l) return Promise.resolve()
    const build = async () => {
      const got = await Promise.all(l.files.map(async (f) => stoneOf((await this.loader.parseAsync(await this.rooms.take(f), '/world/')).scene)))
      await this.raising.take(id, async () => {
        // cut and handed to the chip a piece at a time, unseen; then it stands from one frame to the next, sun and all
        await this.step(true); if (this.dead || !this.late.has(id)) return
        const made: Chunk[] = []; for (const [i, k] of l.names.entries()) { const job = this.making(k, got[i]); let r = job.next(); while (!r.done) { await this.step(); r = job.next() } made.push(r.value) }
        await this.handed(made); if (this.dead || !this.late.has(id)) return
        for (const c of made) { this.scene.add(c.mesh); this.chunks.push(c) } this.sunMaps(made); if (id === UNDER && this.stocked && get().phase !== 'walk' && this.nearing) for (const c of made) void this.cornered(c).catch(() => {}) /* under the film's first pictures it stands in plain light until its own has come */; this.soaked(made); this.late.delete(id); this.rooms.spent(l.files); this.mirrored = null
        for (const z of Object.keys(CUBES) as P.ZoneId[]) if ((this.sight?.around(CUBES[z]!.at[0], CUBES[z]!.at[2], 4)?.has(id) ?? P.SEES[z].includes(id)) && !this.cubeJobs.some((j) => j[0] === z && j[1] === 0)) { this.cubeJobs = this.cubeJobs.filter((j) => j[0] !== z); this.queueCube(z) }
      })
    }
    return (l.coming ??= build().catch((e) => { console.warn(`[stone] ${id} is not here yet`, e); l.tries++; if (this.rooms.here(l.files)) l.broke += e instanceof Vain ? BROKE : 1; l.failed = performance.now(); l.coming = null }))
  }
  /** Asks for the stone and the light of what is seen from here, and for all that is on this device. True while something in sight is missing. */
  private lacking(zone: P.ZoneId) {
    let lack = false; const sees = this.needed(zone)
    for (const [id, l] of this.late) { const seen = sees.includes(id); if (!l.coming && performance.now() - l.failed > (l.tries < 3 ? 1500 : 20000) && (seen || this.rooms.here(l.files))) void this.raise(id); if (seen && l.tries < 1) lack = true }
    this.soaked(); for (const l of this.lits.values()) { const seen = sees.includes(l.id as P.ZoneId); if (l.waiting && !l.coming && (seen || this.rooms.here(l.files))) void this.kindle(l.id); if (seen && !l.ready && l.tries < 1) lack = true; if (l.asleep && this.aimed?.sees.includes(l.id as P.ZoneId)) l.wake(this.gl); const near = !this.about || this.about.fine.has(l.id); if (l.ready && !l.asleep && near && !l.refined && !l.refining && this.rooms.here(l.fine)) void this.refine(l.id); if (seen && l.asleep) l.wake(this.gl); if (seen && this.flight && !l.refined && l.fine.length && this.rooms.here(l.fine) && performance.now() - l.woke < 1500) lack = true /* behind closed eyes there is time for the finest points */ }
    return lack
  }
  /** Once every work has stood, one that is hung anew (the studio) comes as it comes. */
  private hung = false
  /** A work in sight that is not up yet; not one that could not be had. */
  private askedFor = 0
  private askedIn = ''
  /** Whether works that would show from here are missing because they could not be had: the visitor is told, for a stand with nothing on it says nothing. Looked at ten times a second, and at once in another room. */
  private missing(zone: P.ZoneId, now = performance.now()) {
    if (now - this.askedFor < 100 && zone === this.askedIn) return; this.askedFor = now; this.askedIn = zone; const p = this.camera.position
    const lost = bereft([...this.placed.values()].map((q) => ({ zone: q.slot.zone, metres: Math.hypot(q.slot.x - p.x, q.slot.z - p.z), here: !!q.far, lost: q.lost > 0 && !this.rooms.hopeless(this.urlOf(q, 'far')) })), this.needed(zone), this.about?.works)
    let owing = 0, more = false; for (const q of this.placed.values()) if (!q.far && q.lost < 0 && !this.rooms.here([this.urlOf(q, 'far')])) { more ||= this.hops(works(q.slot.zone)) < NEVER /* on a thin line the farthest are not fetched ahead at all */; if (q.slot.zone === zone) owing++ } this.sparse &&= more
    if (!owing || this.owes.zone !== zone) this.owes = { zone, since: now }; if (now - this.owes.since < 600) owing = 0 // not for what is here within a moment
    if (lost !== get().lost || owing !== get().owing) set({ lost, owing })
  }
  private owes = { zone: '' as string, since: 0 }
  private bare(zone: P.ZoneId) {
    if (this.hung || this.sparse) return false
    const sees = this.needed(zone), p = this.camera.position, now = performance.now(); let lack = false, more = false
    for (const q of this.placed.values()) if (!q.far && now - q.lost >= LOST && this.near(q)) { more = true; if (q.lost < 0 /* one that failed is tried again in the light */ && due(q.slot.zone, Math.hypot(q.slot.x - p.x, q.slot.z - p.z), sees, this.about?.works)) lack = true }
    this.hung = !more; return lack
  }
  private dark = 0
  /** The light of rooms lit point by point, with their carving and finer pillars: put up as soon as their files are here, one room after another, or asked for at once if a jump waits for them. No name: every room. */
  private row = new Turns<string>(() => this.wanted())
  kindle(id?: string): Promise<void> {
    if (!id) return Promise.all([...[...this.late.keys()].map((k) => this.raise(k)), ...[...this.lits.keys()].map((k) => this.kindle(k).then(() => this.refine(k)))]).then(() => {})
    const l = this.lits.get(id); if (!l || l.ready) return Promise.resolve()
    // it stands in the row only once its files are here: one still on its way would hold up a room that could be lit at once
    const here = async () => { await Promise.all([this.raise(l.id as P.ZoneId), ...l.files.map((f) => this.rooms.take(f))]); if (this.late.has(l.id as P.ZoneId)) throw new Error('its stone is not here') /* and is not asked for once more before somebody is let in */ }
    return (l.coming ??= here().then(() => this.row.take(l.id, async () => (this.dead ? undefined : this.brighten(l)))).catch((e) => { console.warn(`[stone] ${l.id} stays in plain light for now`, e); l.tries++; if (this.rooms.here(l.files) && !this.late.has(l.id as P.ZoneId)) l.broke += e instanceof Vain ? BROKE : 1; l.failed = performance.now(); l.coming = null; if (l.tries >= 3) for (const c of this.chunks) if (roomOf(c.zone) === l.id) void this.cornered(c).catch(() => {}) }))
  }
  /** Gives a room's stone the light of its corners, which is not fetched with it: for the photograph's rays, and where its map cannot be had. */
  private async cornered(c: Chunk) {
    const m = this.man.chunks[c.zone]; if (!m.corners || c.source.getAttribute('_light')) return
    const b = await bytes('/world/' + m.corners, this.asking), n = c.source.getAttribute('position').count, to = new Uint8Array(n * 12); MeshoptDecoder.decodeVertexBuffer(to, n, 12, new Uint8Array(b)); const all = new THREE.InterleavedBuffer(to, 12)
    for (const g of [c.source, ...c.mesh.children.flatMap((x) => (x.userData.all as THREE.BufferGeometry[] | undefined) ?? [(x as THREE.Mesh).geometry])]) { const own = g.userData.borrows as Uint32Array | undefined, put = (name: string, at: number, whole: boolean) => { const a = new THREE.InterleavedBufferAttribute(all, 4, at, whole); g.setAttribute(name, own ? borrowed(a as unknown as THREE.BufferAttribute, own) : a) }; put('_surface', 0, false); put('_light', 4, true); put('_tint', 8, true) }
  }
  /** The finest points of a room's light and carving. */
  private async refine(id: string) { const l = this.lits.get(id); if (!l?.ready || l.refined) return; await l.refine(this.gl, (f) => this.rooms.take(f), this.step); if (l.refined) this.rooms.spent(l.fine) }
  private async brighten(l: Carved) {
    await this.raise(l.id as P.ZoneId); if (this.late.has(l.id as P.ZoneId)) throw new Error('its stone is not here')
    const u = this.stoneU.get(l.id)!, own = (s: string) => s.replace('#define MAPPED 0', '#define MAPPED 1').replace('#define SHEETS 0', `#define SHEETS ${l.sheeted ? 1 : 0}`), walls = this.chunks.filter((c) => c.zone === l.id), plain = this.chunks.find((c) => c.zone !== l.id && roomOf(c.zone) === l.id)
    const m = this.man.chunks[l.id], reach = places([m.lo, m.hi]), rays = raysIn(l.id, stoneName(this.man)), mat = (u: U, g: THREE.BufferGeometry) => { const cut = shone(worded(own(S.STONE_FS), { ...kinds(g), places: reach }), rays), says = this.drenched.told(cut), m = raw(own(S.STONE_VS), says, u); if (says !== cut) m.userData.own = raw('', cut, {}).fragmentShader; return m } // only what this stone can ask for, where the chip is quick with new programs
    const wet: U = { uRained: { value: NOWHERE } }, more = { ...wet, ...(await l.load(this.gl, this.loader, (f) => this.rooms.take(f), { ...u, ...wet }, mat, this.step)) }; if (this.dead) return
    if (!rays || rays.rain.length) { l.rain = new Charted('uRained', wet.uRained, ...l.chart, [...walls.map((c) => ({ corners: c.source, pieces: (c.depth?.children ?? []).map((x) => (x as THREE.Mesh).geometry), u: { ...u, ...more } })), ...l.stones]); void this.charts(l.rain, l.id) }
    // the first pass lies a hair behind the picture's own: two programs may work out one place with another last digit (Apple's chips did, on the Nave's great floor stones), and stone that is
    // found behind itself is not drawn at all, but leaves black blocks. The picture writes the true depth over it
    const far = raw(S.FIRST_VS, S.FIRST_FS, { ...u, ...more }, { colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 4 }), lit = mat({ ...u, ...more }, walls[0].source)
    for (const c of walls) for (const m of c.mesh.children) { if ((m as THREE.Mesh).geometry.userData.hair) continue; const x = new THREE.Mesh((m as THREE.Mesh).geometry, far); x.matrixAutoUpdate = false; x.matrix.copy(m.matrixWorld); x.renderOrder = -5; x.frustumCulled = m.frustumCulled; m.userData.first = x; if (m.userData.patches) stroked(x, m.userData.patches, m as Strokes); l.first.add(x) }
    // the walls' own program is ready before they change over: a room with no pillars would else have the page wait for it
    const trial = new THREE.Group(); { const w = walls[0]?.mesh.children[0] as THREE.Mesh | undefined; if (w) { const t = new THREE.Mesh(w.geometry, lit); if (w.userData.patches) stroked(t, w.userData.patches); trial.add(t) } }
    await Promise.all([l.group, l.first, trial].map((g) => this.gl.compileAsync(g, this.camera))).catch(() => {}); if (this.dead) return
    { const w = walls[0]?.mesh.children[0] as THREE.Mesh | undefined, t = w && new THREE.Mesh(w.geometry, lit) /* whole: of its patches none is chosen yet */; if (t) { t.matrixAutoUpdate = false; t.matrix.copy(w.matrixWorld) } if (t) await this.drenched.heard(t).then(() => { const f = new THREE.Mesh(t.geometry, far); f.matrixAutoUpdate = false; f.matrix.copy(t.matrix); return this.drenched.heard(f, false) }).catch((e) => console.warn('[stone] a first drawing not made aside', e)); if (this.dead) return }
    // from here on in one go: the plain pillars, one of each where it stands, go on casting shadows and bouncing the photograph's rays, but are not looked at any more
    for (const c of walls) for (const m of c.mesh.children) (m as THREE.Mesh).material = lit; if (l.group.children.length && plain) this.scene.remove(plain.mesh)
    this.scene.add(l.group, l.first); l.ready = true; this.dull.add(l.id); if (!this.stocked && get().rain) void this.wetted(); this.rooms.spent(l.files); this.redoCubes(get().zone)
  }
  /** The great panels' own carving: fetched once the first rooms stand, or at once if their gallery comes into sight before that. */
  private panelled = false
  /** Panels with nothing carved on them. */
  private smooth() { return this.array(new Uint8Array(4 * 4 * 4 * 4).map((_, i) => (i % 4 === 3 ? 255 : 128)), 4, 4, 4, 1) }
  /** The carving of the panels lies on the graphics chip only while the gallery is within a run of the visitor. */
  private bared() {
    const a = this.about; if (!a || a.stone.has('frieze')) { if (a) void this.panelling(); return }
    if (!this.carved || a.stay.has('frieze') || this.cubeJobs.length) return
    const old = this.u.uPanel.value as THREE.Texture; this.u.uPanel.value = this.smooth(); old.dispose(); this.carved = this.panelled = false
  }
  private carved = false
  private async panelling() {
    if (this.panelled) return; this.panelled = true; const s = { low: 1024, medium: 1536, high: 2048 }[this.tier], out = new Uint8Array(s * s * 4 * 4)
    try { for (const k of [0, 1, 2, 3]) { while (this.awaiting && !this.aimed!.sees.includes('frieze') && !this.dead) await new Promise((r) => setTimeout(r, 200)); out.set(await this.pixels(`/world/carve${k + 4}.webp`, s, s), k * s * s * 4) } if (this.dead) return; const old = this.u.uPanel.value as THREE.Texture, t = this.array(out, s, s, 4, this.tier === 'low' ? 4 : 8); t.onUpdate = null; await layered(this.gl, t, this.step); t.image.data = null as never; if (this.dead) return; this.u.uPanel.value = t; old.dispose(); this.carved = true } catch { setTimeout(() => (this.panelled = false), LOST) }
  }
  private async skies(w = this.tier === 'high' && this.gl.capabilities.maxTextureSize >= 4096 ? 4096 : 2048) {
    const h = w / 4, out = new Uint8Array(w * h * 4 * 3)
    await Promise.all(['day', 'gold', 'night'].map(async (n, k) => { const get = () => this.pixels(`/world/sky-${n}.${w === 4096 ? '4k' : '2k'}.webp`, w, h); let d = await get(); if (!d[3]) d = await get() /* a browser short of memory hands back an empty sheet and says nothing */; if (!d[3]) throw new Error('an empty sheet'); out.set(d, k * w * h * 4) }))
    return this.array(out, w, h, 3, 1)
  }

  /** The sky for the doors: without its pictures it has its reckoned colours, and the pictures are asked for again until they are here. */
  private async firstSky() {
    try { return await this.skies() } catch (e) { if (!this.dead) { console.warn('[stone] the sky has its reckoned colours for now', e); setTimeout(() => void this.skyAgain(), LOST) } return this.reckoned() }
  }
  private async skyAgain() {
    if (this.dead || this.cured.size) return // a chip that was given another sky keeps it
    try { const t = await this.skies(); if (this.dead || this.cured.size) t.dispose(); else { this.otherSky(t); this.stale = performance.now() } } catch { if (!this.dead) setTimeout(() => void this.skyAgain(), LOST) }
  }

  private stoneUniforms(zone: string, lo: number[], ext: number): U {
    const c = CUBES[zone as P.ZoneId]
    const u: U = { ...this.u, ...ownLight(this.u), uLo: { value: new V(...lo) }, uExt: { value: ext }, uCube: { value: this.black }, uCubeOn: { value: 0 }, uCubeP: { value: new V(...(c?.at ?? [0, 0, 0])) }, uBoxLo: { value: new V(...(c?.lo ?? [-1, -1, -1])) }, uBoxHi: { value: new V(...(c?.hi ?? [1, 1, 1])) } }
    if (TRIM[zone as P.ZoneId]) for (const n of ['uGoldCol', 'uSky', 'uLampCol']) u[n] = { value: (this.u[n].value as THREE.Vector3).clone() }
    u.uGlow = { value: noFlame() }; u.uRow = { value: Array.from({ length: ROW }, noFlame) }; if (DUSK[zone as P.ZoneId]) { u.uLampCol = { value: (this.u.uLampCol.value as THREE.Vector3).clone() }; u.uTorch = { value: noFlame() } }
    this.stoneU.set(zone, u)
    return u
  }

  private plinth!: THREE.BufferGeometry
  /** Cuts a room into blocks that share its vertices: what is behind the visitor is not drawn, and the nearest stone goes first, hiding the rest. */
  private *cells(g: THREE.BufferGeometry, lo: number[], ext: number, size: number): Generator<[THREE.BufferGeometry, THREE.Vector3] | null> {
    const I = g.index!, p = g.getAttribute('position'), bin = new Map<string, number[]>(), v = new V(), at = (i: number) => v.set(lo[0] + p.getX(i) * ext, lo[1] + p.getY(i) * ext, lo[2] + p.getZ(i) * ext)
    for (let t = 0; t < I.count; t += 3) { if (t % 15e3 === 0) yield null; at(I.getX(t)); const k = `${Math.floor(v.x / size)},${Math.floor(v.y / (size * 1.2))},${Math.floor(v.z / size)}`; let b = bin.get(k); if (!b) bin.set(k, (b = [])); b.push(I.getX(t), I.getX(t + 1), I.getX(t + 2)) }
    let rest: number[] = []; const sets: number[][] = []; for (const b of bin.values()) if (b.length < 900) rest = rest.concat(b); else sets.push(b); if (rest.length) sets.push(rest)
    for (const b of sets) { const c = new THREE.BufferGeometry(), bb = new THREE.Box3(); for (const [n, a] of Object.entries(g.attributes)) c.setAttribute(n, a); for (const i of b) bb.expandByPoint(at(i)); c.setIndex(b); const mid = bb.getCenter(new V()); bb.translate(mid.clone().negate()); c.boundingBox = bb; c.boundingSphere = bb.getBoundingSphere(new THREE.Sphere()); yield [c, mid] }
  }
  /** The same from the file, where every block has coarser lists of faces besides, over the same corners. */
  private *blocks(g: THREE.BufferGeometry, m: Manifest['chunks'][string]): Generator<[THREE.BufferGeometry, THREE.Vector3, THREE.BufferGeometry[], Patches?]> {
    const near = g.index!.array as Uint32Array, far = (g.userData.far as THREE.BufferAttribute | undefined)?.array as Uint32Array | undefined, p = g.getAttribute('position'), v = new V()
    let first = 0
    for (const [block, c] of m.cells!.entries()) { const bb = new THREE.Box3(), mine = near.subarray(c[0], c[0] + c[1]); for (const i of mine) bb.expandByPoint(v.set(m.lo[0] + p.getX(i) * m.ext, m.lo[1] + p.getY(i) * m.ext, m.lo[2] + p.getZ(i) * m.ext)); const mid = bb.getCenter(new V()); bb.translate(mid.clone().negate()); const ball = bb.getBoundingSphere(new THREE.Sphere())
      const make = (ix: Uint32Array) => { const x = new THREE.BufferGeometry(); for (const [n, a] of Object.entries(g.attributes)) x.setAttribute(n, a); x.setIndex(new THREE.BufferAttribute(ix, 1)); x.boundingBox = bb; x.boundingSphere = ball; return x }
      const all = [make(mine)]; for (let k = 2; k < c.length; k += 2) all.push(c[k + 1] && far ? make(far.subarray(c[k], c[k] + c[k + 1])) : all[all.length - 1])
      const sets = m.patches?.[block]
      if (sets && m.pieces) {
        const n = sets[0]!.length, box = new Float32Array(n * 6).map((_, i) => (i % 6 < 3 ? Infinity : -Infinity)), from = sets.map((set) => { const at = new Uint32Array(n + 1); set?.forEach((k, q) => (at[q + 1] = at[q] + k)); return at }), own: Own = { pick: new Uint8Array(n), used: 1, from }, P = [m.lo[0], m.lo[1], m.lo[2]]
        for (let q = 0; q < n; q++) for (let i = from[0][q]; i < from[0][q + 1]; i++) for (let a = 0; a < 3; a++) { const x = P[a] + p.getComponent(mine[i], a) * m.ext, o = q * 6 + a; if (x < box[o]) box[o] = x; if (x > box[o + 3]) box[o + 3] = x }
        for (let k = 0; k < sets.length; k++) { if (k && !c[k * 2 + 1]) continue; const g = k ? make(far!.subarray(c[k * 2], c[k * 2] + c[k * 2 + 1])) : all[0]; yield [g, mid, [g], { first, n, box, from: [from[k]], level: k, own }] }
        first += n; continue
      }
      if (!sets) { yield [all[0], mid, all]; continue }
      const n = sets[0]!.length, box = new Float32Array(n * 6).map((_, i) => (i % 6 < 3 ? Infinity : -Infinity)), from: Uint32Array[] = []
      sets.forEach((set, l) => { if (!set) { from.push(from[l - 1]); return } const at = new Uint32Array(n + 1), ix = all[l].index!.array; set.forEach((k, q) => { at[q + 1] = at[q] + k; for (let i = at[q]; i < at[q + 1]; i++) { const e = ix[i], o = q * 6, x = m.lo[0] + p.getX(e) * m.ext, y = m.lo[1] + p.getY(e) * m.ext, z = m.lo[2] + p.getZ(e) * m.ext; if (x < box[o]) box[o] = x; if (y < box[o + 1]) box[o + 1] = y; if (z < box[o + 2]) box[o + 2] = z; if (x > box[o + 3]) box[o + 3] = x; if (y > box[o + 4]) box[o + 4] = y; if (z > box[o + 5]) box[o + 5] = z } }); from.push(at) })
      first += n; yield [all[0], mid, all, { first: first - n, n, box, from }] }
  }
  /** Of the walls only what lies in the picture: in as few strokes as it takes, or the `nearest` first, so that what stands behind them is not lit for nothing. No lens: all of it. */
  private patches(cam: THREE.Camera | null, nearest = false) {
    if (cam) this.frustum.setFromProjectionMatrix(this.seenP.multiplyMatrices(cam.projectionMatrix, this.vp2.copy(cam.matrixWorld).invert()))
    const F = this.frustum.planes
    for (const c of this.chunks) { if (!c.mesh.visible) continue
      for (const o of c.mesh.children) { const t = o.userData.patches as Patches | undefined; if (!t) continue; const m = o as Strokes, at = t.from[(o.userData.all as THREE.BufferGeometry[]).indexOf(m.geometry)], b = t.box, f = o.userData.first as Strokes | undefined; let n = 0, end = -1; const line: [number, number][] = []; const go = (a: number, b: number) => { if (end === a) m._multiDrawCounts[n - 1] += b - a; else { m._multiDrawStarts[n] = a * 4; m._multiDrawCounts[n++] = b - a } end = b }
        for (let q = 0; q < t.n; q++) { if (at[q] === at[q + 1] || (t.own && t.own.pick[q] !== t.level)) continue
          if (cam) { let is = true; for (let k = 0, i = q * 6; is && k < 6; k++) { const { normal: v, constant: d } = F[k]; is = v.x * b[v.x > 0 ? i + 3 : i] + v.y * b[v.y > 0 ? i + 4 : i + 1] + v.z * b[v.z > 0 ? i + 5 : i + 2] + d >= 0 } if (!is) continue }
          if (nearest && cam) { const e = cam.matrixWorld.elements, i = q * 6; let d = 0; for (let a = 0; a < 3; a++) d += Math.max(b[i + a] - e[12 + a], e[12 + a] - b[i + a + 3], 0) ** 2; line.push([d, q]); continue }
          go(at[q], at[q + 1]) }
        for (const [, q] of line.sort((x, y) => x[0] - y[0])) { m._multiDrawStarts[n] = at[q] * 4; m._multiDrawCounts[n++] = at[q + 1] - at[q] }
        m._multiDrawCount = n; if (f) f._multiDrawCount = n; if (t.own) { m.visible = n > 0; if (f) f.visible = n > 0 } } }
  }
  /** Off, every block is drawn in full: for measuring. */
  coarse = true
  /** Each block with the coarsest faces that are nowhere half a point of the screen off. */
  private rows(cam: THREE.Camera) { return Math.max(this.canvas.height, this.post?.scene.height ?? 0) * Math.abs(cam.projectionMatrix.elements[5]) / 2 }
  /**
   * Each work in the copy and with the faces its size in this picture asks for: a copy that was fetched for a close look is not drawn whole from the far end of
   * the room, nor in the water. `part`: how many rows the picture has beside the screen's own. Lists: scripts/pieces/steps.mjs, nowhere half a point off.
   */
  private worksFor(cam: THREE.Camera, part = 1) {
    const rows = this.rows(cam) * part
    for (const q of this.placed.values()) { if (!q.root.visible || !q.far) continue
      const e = cam.position, y = Math.max(0, e.y - q.slot.y - q.piece.height, q.slot.y - e.y), px = (q.piece.height / Math.max(0.3, Math.hypot(q.slot.x - e.x, q.slot.z - e.z, y) - q.radius)) * rows, open = this.inspect?.piece === q
      // the copy in use stays a little longer, so that nobody standing on the line sees it go to and fro
      const own = !this.coarse || open, full = q.full && (own || px > TALL.full * (q.full.visible ? 0.7 : 0.9)), near = !full && q.near && (own || px > TALL.near * (q.near.visible ? 0.7 : 0.9)), at = (full ? q.full : near ? q.near : q.far)!
      for (const o of [q.far, q.near, q.full]) if (o) o.visible = o === at
      if (at !== q.far) at.traverse((o) => { const m = o as THREE.Mesh, steps = m.userData.steps as [number, THREE.BufferGeometry][] | undefined; if (!steps) return; let g = steps[0][1]; if (!own) for (const [err, x] of steps) if (err * px < 0.5 * (m.geometry === x ? 1.1 : 1)) g = x; m.geometry = g }) }
  }
  private fineness(cam: THREE.Camera, part = 1) {
    const tall = this.rows(cam) * part
    for (const c of this.chunks) { const far = this.man.chunks[c.zone].far; if (!far || !c.mesh.visible) continue
      if (this.man.chunks[c.zone].pieces) { const e = cam.matrixWorld.elements
        for (const o of c.mesh.children) { const t = o.userData.patches as Patches | undefined, w = t?.own; if (!w || t!.level) continue; w.used = 0
          for (let q = 0; q < t!.n; q++) { const b = t!.box, i = q * 6, was = w.pick[q]; let d = 0, k = 0; for (let a = 0; a < 3; a++) d += Math.max(b[i + a] - e[12 + a], e[12 + a] - b[i + a + 3], 0) ** 2; d = Math.sqrt(d)
            if (this.coarse) for (let l = 0; l < far.length; l++) if (w.from[l + 1][q] !== w.from[l + 1][q + 1] && far[l] * tall < 0.5 * d * (was > l ? 1.1 : 1)) k = l + 1
            w.pick[q] = k; w.used |= 1 << k } }
        continue }
      for (const o of c.mesh.children) { const m = o as THREE.Mesh, all = m.userData.all as THREE.BufferGeometry[] | undefined; if (!all) continue; const f = m.userData.first as THREE.Mesh | undefined, d = m.geometry.boundingBox!.distanceToPoint(this.lo.copy(cam.position).sub(m.position)); let k = 0
        // a list already in use is kept a little longer, so that nobody standing on the line sees it go to and fro
        if (this.coarse) for (let q = 0; q < far.length; q++) if (far[q] * tall < 0.5 * d * (m.geometry === all[q + 1] ? 1.1 : 1)) k = q + 1
        if (m.geometry !== all[k]) { m.geometry = all[k]; if (f) f.geometry = all[k] } } }
  }
  private addChunk(zone: Chunk['zone'], g: THREE.BufferGeometry) { const job = this.making(zone, g); let r = job.next(); while (!r.done) r = job.next(); this.scene.add(r.value.mesh); this.chunks.push(r.value); if (zone === 'terrain' || zone === 'land') this.beforehand(r.value) }
  /** The open country is drawn for its depth alone too, as the walls of rooms are, before it is lit: from the Rim one ridge stands before another, and each point of the rock is dear. Only where one looks over it; nothing in the picture changes by it. */
  private beforehand(c: Chunk) {
    const s = (c.mesh.children[0] as THREE.Mesh).material as THREE.RawShaderMaterial, far = raw(S.FIRST_VS, S.FIRST_FS, { uLo: s.uniforms.uLo, uExt: s.uniforms.uExt }, { colorWrite: false, side: s.side, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 4 }), first = (c.first = new THREE.Group()); first.visible = false
    for (const m of c.mesh.children as THREE.Mesh[]) { if (m.name === 'behind') continue; const x = new THREE.Mesh(m.geometry, far); x.matrixAutoUpdate = false; x.matrix.copy(m.matrixWorld); x.renderOrder = -5; x.frustumCulled = m.frustumCulled; m.userData.first = x; if (m.userData.patches) stroked(x, m.userData.patches, m as Strokes); first.add(x) }
    this.scene.add(first)
  }
  /** A room's stone, cut into blocks, not yet in the scene. It pauses after each of them. */
  private *making(zone: Chunk['zone'], g: THREE.BufferGeometry): Generator<undefined, Chunk> {
    const m = this.man.chunks[zone]
    g.boundingBox = new THREE.Box3(new V(...m.lo), new V(...m.hi)); g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere())
    const u = this.stoneUniforms(zone, m.lo, m.ext), mat = raw(S.STONE_VS, S.STONE_FS, u, zone === 'terrain' ? { side: THREE.DoubleSide } : {}) /* where two stones meet a hair of a joint may stay open: behind it lies the dark inside of the mountain, not the sky */, mesh = new THREE.Group()
    for (const cut of (m.cells ? this.blocks(g, m) : this.cells(g, m.lo, m.ext, zone === 'land' ? 1500 : zone === 'terrain' ? 90 : 26)) as Iterable<[THREE.BufferGeometry, THREE.Vector3, THREE.BufferGeometry[]?, Patches?] | null>) { yield; if (!cut) continue; const [geo, at, all, parts] = cut, c = new THREE.Mesh(geo, mat); if (all) c.userData.all = all; if (parts) stroked(c, parts); c.position.copy(at); c.updateMatrixWorld(); c.matrixAutoUpdate = false; mesh.add(c); }
    // the mountain casts too, sunk a little so that it never shades its own face: without it the sun leaks in above thin ceilings
    const sunk = zone === 'terrain' ? { value: (u.uLo.value as THREE.Vector3).clone().setY((u.uLo.value as THREE.Vector3).y - 0.6) } : u.uLo
    // drawn from the same lists of faces as the room itself, which so lie on the chip once
    const cast = raw(S.DEPTH_VS, S.DEPTH_FS, { uLo: sunk, uExt: u.uExt, uVP: { value: null } }, { side: THREE.DoubleSide }), depth = zone === 'land' ? null : Object.assign(new THREE.Group(), { material: cast })
    if (depth) for (const c of mesh.children) { if ((c.userData.patches as Patches | undefined)?.level) continue // the shade is cast by the finest list, once
      const x = new THREE.Mesh((c.userData.all as THREE.BufferGeometry[] | undefined)?.[0] ?? (c as THREE.Mesh).geometry, cast); x.frustumCulled = false; depth.add(x) }
    { const more = yield* extra(zone, { g, lo: m.lo, ext: m.ext }); if (more) { const c = new THREE.Mesh(more.geometry, mat); c.name = 'behind'; c.position.copy(more.at); c.updateMatrixWorld(); c.matrixAutoUpdate = false; mesh.add(c)
      if (more.geometry.userData.hair) { c.renderOrder = 6 /* after the sky, over which it goes */; c.onBeforeRender = (_r, _s, _c, _g, m) => { m.depthWrite = false }; c.onAfterRender = (_r, _s, _c, _g, m) => { m.depthWrite = true } } } } // stone behind joints that stand open: it casts nothing
    return { zone, mesh, depth, source: g }
  }

  /** Both suns, once. Nothing in the building moves, so these are never drawn again. */
  private props: { meshes: THREE.Mesh[]; depth: THREE.Mesh; set: string; plant: boolean; r: number; a: Float32Array; b: Float32Array; l: Float32Array; was: Uint8Array; on?: boolean; drawn?: number[] }[] = []
  private ball = new THREE.Sphere()
  private vp = { value: new THREE.Matrix4() }
  private suns: { rt: THREE.WebGLRenderTarget; cam: THREE.Camera; vp: THREE.Matrix4 }[] = []
  /** Scanned boulders, outcrops, shrubs and ferns: one draw for every kind in every place and each of its three finenesses. */
  private async scatter() {
    const S0 = await json<Record<string, { file: string; plant: boolean; r: number; at: Record<string, number[]> }>>('/world/scatter.json', this.asking)
    await Promise.all(Object.entries(S0).map(async ([name, d]) => {
      const g = await parsed(this.loader, '/world/' + d.file, this.asking); g.scene.updateMatrixWorld(true); const called: Record<string, THREE.Mesh> = {}; g.scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) called[o.userData.name as string] = o as THREE.Mesh }); const all = ['near', 'far1', 'far2'].map((k) => called[k]), std = all[0].material as THREE.MeshStandardMaterial
      for (const t of [std.map, std.normalMap]) if (t) { t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; t.needsUpdate = true }
      for (const [set, v] of Object.entries(d.at)) { const many = Math.floor(v.length / 7); if (!many) continue
        const n = set === 'out' && this.tier !== 'high' && !name.startsWith('namaqualand_cliff') ? Math.ceil(many * (this.tier === 'low' ? 0.3 : 0.6)) : many, A = new Float32Array(n * 4), B = new Float32Array(n * 3); for (let i = 0; i < n; i++) { A.set(v.slice(i * 7, i * 7 + 4), i * 4); B.set(v.slice(i * 7 + 4, i * 7 + 7), i * 3) }
        const lights = this.man.stands?.[name]?.[set], C = new Float32Array(n * 4); if (lights?.length === many * 4) C.set(lights.slice(0, n * 4)); else for (let i = 0; i < n; i++) C[i * 4] = -1
        const make = (m: THREE.Mesh, a: Float32Array, b: Float32Array, c: Float32Array, use: THREE.Usage) => { const G = new THREE.InstancedBufferGeometry(); G.index = m.geometry.index; for (const k of ['position', 'normal', 'uv']) G.setAttribute(k, m.geometry.getAttribute(k)); G.setAttribute('aA', new THREE.InstancedBufferAttribute(a, 4).setUsage(use)); G.setAttribute('aB', new THREE.InstancedBufferAttribute(b, 3).setUsage(use)); G.setAttribute('aL', new THREE.InstancedBufferAttribute(c, 4).setUsage(use)); return G }
        const own = (m: THREE.Mesh): U => ({ uMap: { value: std.map }, uNrm: { value: std.normalMap }, uPlant: { value: d.plant ? 1 : 0 }, uRaw: { value: name === 'sledge' ? 1 : 0 }, uBase: { value: m.matrixWorld.clone() }, uOpen: { value: set === 'out' ? 0.95 : set === 'quarry' || set === 'courts' ? 0.6 : set === 'well' ? 0.42 : 0.2 }, uTint: { value: d.plant || name === 'sledge' ? new V(1, 1, 1) : new V(1.16, 0.80, 0.60) } }), side = { side: d.plant ? THREE.DoubleSide : THREE.FrontSide, alphaToCoverage: d.plant }
        const meshes = all.map((m) => { const G = make(m, new Float32Array(n * 4), new Float32Array(n * 3), new Float32Array(n * 4), THREE.DynamicDrawUsage), mesh = new THREE.Mesh(G, raw(S.PROP_VS, S.PROP_FS, { ...this.u, ...own(m), uVP: this.vp }, side)); G.instanceCount = 0
          mesh.onBeforeRender = (_, __, cam) => { this.vp.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); (mesh.material as THREE.RawShaderMaterial).uniformsNeedUpdate = true }
          mesh.name = 'prop-' + name; mesh.frustumCulled = false; this.scene.add(mesh); return mesh })
        const G = make(all[0], A, B, C, THREE.StaticDrawUsage), depth = new THREE.Mesh(G, raw(S.PROP_VS, S.PROP_DEPTH_FS, { ...own(all[0]), uTime: { value: 0 }, uVP: { value: null } }, { side: THREE.DoubleSide })); G.instanceCount = n; depth.frustumCulled = false
        this.props.push({ meshes, depth, set, plant: d.plant || name === 'quiver_tree_02', r: d.r, a: A, b: B, l: C, was: new Uint8Array(n).fill(9) }) }
    }))
  }
  private propsAt = new THREE.Matrix4()
  private propsAll = false
  /** Of what lies about, only what is in the picture, each in the coarsest copy that looks the same at its distance. */
  private strew(cam: THREE.Camera, all: boolean) {
    const m = this.seenP.multiplyMatrices(cam.projectionMatrix, this.vp2.copy(cam.matrixWorld).invert()), moved = !m.equals(this.propsAt) || all !== this.propsAll /* after a flight everything lay ready, and an eye that then stood still kept all of it */; this.propsAt.copy(m); this.propsAll = all; this.frustum.setFromProjectionMatrix(m)
    // how far off, in its own radii, a thing covers so little of the picture that a coarser copy will do
    const p = cam.position, tall = (Math.max(this.canvas.height, this.post?.scene.height ?? 0) * Math.abs(cam.projectionMatrix.elements[5])) / 2, D1 = tall / 55, D2 = tall / 17, ball = this.ball
    for (const q of this.props) {
      if (!q.on) { q.drawn = undefined; for (const o of q.meshes) o.visible = false; continue }
      if (!moved && q.drawn) { q.meshes.forEach((o, k) => (o.visible = q.drawn![k] > 0)); continue }
      const n = (q.drawn = [0, 0, 0]), G = q.meshes.map((o) => o.geometry as THREE.InstancedBufferGeometry), a = G.map((g) => g.getAttribute('aA') as THREE.InstancedBufferAttribute), b = G.map((g) => g.getAttribute('aB') as THREE.InstancedBufferAttribute), l = G.map((g) => g.getAttribute('aL') as THREE.InstancedBufferAttribute)
      for (let i = 0; i < q.was.length; i++) {
        const s = q.a[i * 4 + 3] * q.r; ball.center.set(q.a[i * 4], q.a[i * 4 + 1] + s * 0.5, q.a[i * 4 + 2]); ball.radius = s * 1.6; if (!all && !this.frustum.intersectsSphere(ball)) continue
        // a copy in use is kept a little longer, so that nobody standing on the line sees it go to and fro
        const d = ball.center.distanceTo(p) / s, was = q.was[i], k = d > D2 * (was === 2 ? 0.92 : 1) ? 2 : d > D1 * (was === 1 || was === 2 ? 0.92 : 1) ? 1 : 0, j = n[k]++; q.was[i] = k
        for (let c = 0; c < 4; c++) { a[k].array[j * 4 + c] = q.a[i * 4 + c]; l[k].array[j * 4 + c] = q.l[i * 4 + c] } for (let c = 0; c < 3; c++) b[k].array[j * 3 + c] = q.b[i * 3 + c]
      }
      for (let k = 0; k < 3; k++) { G[k].instanceCount = n[k]; q.meshes[k].visible = n[k] > 0; if (n[k]) for (const t of [a[k], b[k], l[k]]) { t.clearUpdateRanges(); t.addUpdateRange(0, n[k] * t.itemSize); t.needsUpdate = true } }
    }
  }

  /** Stone that has come may keep the rain off a neighbour within reach of a slanting shower: that room's picture of it is drawn again. One whose stone is off the chip waits until it is back. */
  private rained?: Promise<Rained>
  /** The chart of where rain comes to a room: shipped with this stone, or else drawn here, once it rains. */
  private async charts(c: Charted, id: string) {
    c.ask(); try { const n = Math.min(this.tier === 'low' ? 1024 : 2048, this.gl.capabilities.maxTextureSize), get = await (this.rained ??= bytes(`/world/rained-${n}.bin`, this.asking).then((b) => rainedOf(b, stoneName(this.man)))), d = await get(id); if (d && !this.dead) await c.take(this.gl, d, this.step, () => this.dead) } catch (e) { console.warn(`[stone] where rain comes to ${id} is worked out here`, e) }
    c.spoil(true) // `soaked` draws it
  }
  /** Somebody has asked for rain, or it still falls. */
  private get rainy() { return get().rain || (this.u.uRain.value as number) > 0 }
  /** Where rain comes to the stone is worked out only once it rains, for the rooms in sight, one after another. */
  private soaked(made?: Chunk[]) {
    for (const l of this.lits.values()) { if (!l.rain) continue; const m = this.man.chunks[l.id]
      if (made?.some((c) => { const q = this.man.chunks[c.zone]; return [0, 2].every((a) => q.lo[a] < m.hi[a] + 6 && q.hi[a] > m.lo[a] - 6) })) l.rain.spoil(!this.rainy)
      if (l.rain.stale && l.ready && this.rainy && this.seen(get().zone).includes(l.id as P.ZoneId) && ![...this.lits.values()].some((q) => q.rain?.working) && !this.chunks.some((c) => c.zone === l.id && c.asleep)) { l.rain.stale = false; void l.rain.draw(this.gl, this.step, () => this.dead) } }
  }
  /** Takes the colours off a target that is bound and of which only the depths are ever read; what is drawn into it later needs them no more either. */
  private plain(rt: THREE.WebGLRenderTarget) {
    const g = this.gl.getContext() as WebGL2RenderingContext, p = this.gl.properties.get(rt.texture) as { __webglTexture?: WebGLTexture }; if (!p.__webglTexture) return
    g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, null, 0); g.deleteTexture(p.__webglTexture); p.__webglTexture = undefined
  }
  /** With `more`, only those rooms are drawn, into what is there already: the nearest stone wins in whatever order it comes. */
  private sunMaps(more?: Chunk[]) {
    if (more) {
      const sc = new THREE.Scene(), deep = more.flatMap((c) => (c.depth ? [c.depth] : [])), auto = this.gl.autoClear; this.gl.autoClear = false; sc.add(...deep)
      for (const { rt, cam, vp } of this.suns) { for (const d of deep) d.material.uniforms.uVP.value = vp; this.gl.setRenderTarget(rt); this.gl.render(sc, cam) }
      this.gl.setRenderTarget(null); this.gl.autoClear = auto; return
    }
    // only the depths of these are ever read: the colours a target cannot be made without are thrown away as soon as it is drawn (plain)
    const size = Math.min(this.grade.sun, this.gl.capabilities.maxTextureSize), sc = new THREE.Scene(), box = [new V(-122, P.WELL.bed - 1, P.FALL.z - 12), new V(120, 58, 136)]
    for (const c of this.chunks) if (c.depth) sc.add(c.depth)
    for (const q of this.props) sc.add(q.depth)
    for (const [dir, map, mat] of [[P.SUN_DAY, 'uMapD', 'uShD'], [P.SUN_GOLD, 'uMapG', 'uShG']] as const) {
      const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), d = new V(...dir)
      cam.position.copy(d).multiplyScalar(300).add(new V(-10, 0, -20)); cam.up.set(0, 0, -1); if (Math.abs(d.z) > 0.9) cam.up.set(0, 1, 0); cam.lookAt(-10, 0, -20); cam.updateMatrixWorld()
      const b = new THREE.Box3(), q = new V(); for (let i = 0; i < 8; i++) b.expandByPoint(q.set(box[i & 1].x, box[(i >> 1) & 1].y, box[(i >> 2) & 1].z).applyMatrix4(cam.matrixWorldInverse))
      cam.left = b.min.x; cam.right = b.max.x; cam.bottom = b.min.y; cam.top = b.max.y; cam.near = -b.max.z - 1; cam.far = -b.min.z + 1; cam.updateProjectionMatrix()
      const vp = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
      const dt = new THREE.DepthTexture(size, size, THREE.UnsignedIntType); dt.compareFunction = THREE.LessEqualCompare; dt.minFilter = dt.magFilter = THREE.LinearFilter
      const rt = new THREE.WebGLRenderTarget(size, size, { format: THREE.RedFormat, depthTexture: dt, generateMipmaps: false })
      for (const c of this.chunks) if (c.depth) (c.depth.material as THREE.RawShaderMaterial).uniforms.uVP.value = vp
      for (const q of this.props) (q.depth.material as THREE.RawShaderMaterial).uniforms.uVP.value = vp
      this.gl.setRenderTarget(rt); this.gl.clear(); this.gl.render(sc, cam); this.plain(rt)
      this.u[map].value = dt; this.u[mat].value = vp; this.suns.push({ rt, cam, vp })
    }
    { // and once from straight above: where rain ends
      const cam = new THREE.OrthographicCamera(box[0].x, box[1].x, -box[0].z, -box[1].z, 1, 120), n = Math.min(this.tier === 'low' ? 1024 : 2048, size), dt = new THREE.DepthTexture(n, n, THREE.UnsignedIntType); cam.position.set(0, 90, 0); cam.up.set(0, 0, -1); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(); dt.minFilter = dt.magFilter = THREE.NearestFilter
      const vp = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), rt = new THREE.WebGLRenderTarget(n, n, { format: THREE.RedFormat, depthTexture: dt, generateMipmaps: false }); for (const c of this.chunks) if (c.depth) (c.depth.material as THREE.RawShaderMaterial).uniforms.uVP.value = vp
      for (const q of this.props) q.depth.visible = false
      this.gl.setRenderTarget(rt); this.gl.clear(); this.gl.render(sc, cam); this.plain(rt); this.u.uMapR.value = dt; this.u.uShR.value = vp; this.suns.push({ rt, cam, vp }); for (const q of this.props) q.depth.visible = true
    }
    this.gl.setRenderTarget(null)
  }

  /** The night's moon: its picture comes before the doors by night, and behind them by day. */
  private moon = moon()
  private moonrise: Promise<void> | null = null
  private moonUp() {
    return (this.moonrise ??= face((u, w, h) => this.reader.read(u, w, h), this.tier === 'high').then((t) => { if (this.dead) return; this.moon.uniforms.uMoon.value = t; this.gl.initTexture(t); this.moon.uniforms.uMoonW.value.set(MOON * setting('sky', 'moon'), 7) }).catch(() => { setTimeout(() => (this.moonrise = null), LOST) }))
  }
  private dome!: THREE.Mesh<THREE.SphereGeometry, THREE.RawShaderMaterial>
  /** The clouds that come up over the Rim; everywhere else there are none. */
  private clouds: Clouds | null = null
  private skyOf(fs: string) { const up = this.clouds && fs === this.moon.fs ? this.clouds : null; return raw(S.SKY_VS, up ? skyWith(fs) : fs, { ...this.u, ...this.moon.uniforms, ...up?.uniforms }, { side: THREE.BackSide, depthWrite: false }) }
  /** What is wrong with the sky as this chip draws it, looked at once in a corner of the museum's own picture, by itself, about the place of the moon and of the day's sun; nothing when it shows. */
  private skyFault(): string {
    const n = 16, t = this.post.scene; if (t.width < n || t.height < n) return ''
    const cam = new THREE.PerspectiveCamera(50, 1, 0.12, 14000), px = new Uint16Array(n * n * 4), was = this.gl.getRenderTarget(), clear = this.gl.getClearColor(new THREE.Color()), veil = this.gl.getClearAlpha(), shown = this.scene.children.map((o) => o.visible), port = t.viewport.clone()
    cam.lookAt(...P.SUN_DAY); cam.updateMatrixWorld(); for (const o of this.scene.children) o.visible = o === this.dome
    try { t.viewport.set(0, 0, n, n); this.gl.setClearColor(0, 1); this.gl.setRenderTarget(t); this.gl.clear(); this.gl.render(this.scene, cam); this.gl.readRenderTargetPixels(t, 0, 0, n, n, px) } finally { t.viewport.copy(port); this.scene.children.forEach((o, i) => (o.visible = shown[i] ?? true)); this.gl.setRenderTarget(was); this.gl.setClearColor(clear, veil) }
    const g = this.gl.getContext(), p = (this.gl.properties.get(this.dome.material) as { currentProgram?: { program: WebGLProgram } }).currentProgram?.program; if (g.isContextLost()) return ''
    if (p && !g.getProgramParameter(p, g.LINK_STATUS)) return `its program was refused: ${[g.getProgramInfoLog(p), ...(g.getAttachedShaders(p) ?? []).map((s) => g.getShaderInfoLog(s))].filter(Boolean).join(' ').slice(0, 600)}`
    if (!px[3]) return '' // this chip does not let itself be read: nothing is known
    let dark = 0, none = 0; for (let i = 0; i < px.length; i += 4) { const c = [px[i]!, px[i + 1]!, px[i + 2]!].map((v) => v & 0x7fff); if (c.some((v) => v > 0x7c00)) none++; else if (!c.some(Boolean)) dark++ }
    return none ? `no number at ${none} of ${n * n} points` : dark > (n * n) / 2 ? `black at ${dark} of ${n * n} points` : ''
  }
  /** The hours in which the sky was looked at, and what has been done for a chip that leaves it black. */
  private skied = new Set<string>()
  private cured = new Set<string>()
  /** Another picture of the sky: for the dome and for all stone and water that has the sky in its haze and its reflections. */
  private otherSky(t: THREE.Texture) { const old = this.u.uSkyT.value as THREE.Texture; this.gl.initTexture(t); this.u.uSkyT.value = t; old.dispose() }
  /** The sky from the hours' colours alone, for when its pictures cannot be had or do not show. */
  private reckoned() { // a few points, from overhead down to the edge of the land
    const n = 8, out = new Uint8Array(4 * n * 4 * 3); [skies.day, skies.gold, skies.night].forEach((q, k) => { for (let y = 0; y < n; y++) { const e = (y / (n - 1)) ** 3, c = q.sky.map((v, i) => 255 * Math.min(1, ((v + (q.horizon[i]! - v) * e) / q.range) ** (1 / 2.4))); for (let x = 0; x < 4; x++) out.set([...c, 255], ((k * n + y) * 4 + x) * 4) } }); return this.array(out, 4, n, 3, 1)
  }
  private cures: Record<'small' | 'plain' | 'bare' | 'colour' | 'first', [string, () => void | Promise<void>]> = {
    small: ['from a smaller picture', async () => { const t = await this.skies(1024); if (this.dead) t.dispose(); else this.otherSky(t) }],
    plain: ["from the hours' colours alone", () => this.otherSky(this.reckoned())],
    bare: ['without the moon', () => this.otherDome(S.SKY_FS)],
    colour: ['in one colour', () => this.otherDome(S.SKY_PLAIN_FS)],
    first: ['before everything else', () => { this.dome.renderOrder = -1; this.dome.material.depthTest = false }],
  }
  private otherDome(fs: string) { const m = this.dome.material; this.dome.material = this.skyOf(fs); this.dome.material.depthTest = m.depthTest; m.dispose() }
  /** The next thing to do for a sky that does not show; false when nothing is left. The console says why, and on which chip. */
  private async cure(why: string, ...ways: (keyof Engine['cures'])[]) {
    const w = ways.find((k) => !this.cured.has(k)), g = this.gl.getContext(), x = g.getExtension('WEBGL_debug_renderer_info')
    console.warn(`[stone] the sky does not show by ${get().hour} (${why}; ${g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER)}, pictures up to ${this.gl.capabilities.maxTextureSize}, error ${g.getError()}): ${w ? 'it is drawn ' + this.cures[w][0] : 'nothing is left to do'}`)
    if (!w) return false; this.cured.add(w); try { await this.cures[w][1]() } catch (e) { console.warn('[stone] that could not be had', e) } this.stale = performance.now() /* what the stone mirrors is drawn anew */; return !this.dead
  }
  /** Before the doors open, and the first time in every other hour. */
  private async heaven() {
    const hour = get().hour; if (this.skied.has(hour)) return; this.skied.add(hour)
    for (let why = this.skyFault(); why; why = this.skyFault()) if (!(await this.cure(why, ...(why.startsWith('black') ? (['small', 'plain', 'bare', 'colour'] as const) : (['bare', 'colour', 'plain'] as const))))) return
  }
  private skyLook = { hour: '', n: 0, at: 0, busy: false }
  /** Behind the doors: three rows of the picture the visitor really sees, fetched without waiting for them, up to three times in each hour. Where nothing was drawn they hold what the picture was wiped with, and where the sky is black, nought. */
  private async trueSky(zone: P.ZoneId) {
    const k = this.skyLook, hour = get().hour, now = performance.now(); if (k.hour !== hour) { k.hour = hour; k.n = 0; k.at = now + 1500 }
    if (k.busy || k.n >= 3 || !mayLook(now, k.at, this.post.occupied()) || this.mix < 1 || !OPEN.includes(zone)) return
    k.busy = true; k.n++; k.at = now + 4000
    try {
      const t = this.post.scene, w = t.width, wiped = THREE.DataUtils.toHalfFloat(new THREE.Color(0x020202).r), rows = await Promise.all([0.97, 0.85, 0.7].map((y) => this.gl.readRenderTargetPixelsAsync(t, 0, Math.floor(y * t.height), w, 1, new Uint16Array(w * 4)) as Promise<Uint16Array>))
      let none = 0; for (const r of rows) for (let i = 0; i < r.length; i += 4) if (r[i + 3] && ([r[i]!, r[i + 1]!, r[i + 2]!].every((v) => !(v & 0x7fff)) || [r[i]!, r[i + 1]!, r[i + 2]!].every((v) => Math.abs(v - wiped) < 2))) none++
      if (this.dead || none < w * 0.3) return
      const why = this.skyFault(); if (why) { this.skied.delete(hour); await this.heaven() } else if (!(await this.cure(`nothing drawn at ${none} of ${w * 3} points of the picture`, 'first', 'plain', 'bare', 'colour'))) { k.n = 3; return }
      k.n = 0
    } catch { k.n = 3 /* it cannot be read here */ } finally { k.busy = false }
  }
  private sky() {
    if (wanted()) this.clouds = new Clouds(this.gl, this.u, raw, this.tier, this.chunks.flatMap((c) => (c.zone === 'land' || c.zone === 'terrain' ? [{ geometry: c.source, lo: new V(...this.man.chunks[c.zone]!.lo), ext: this.man.chunks[c.zone]!.ext }] : [])))
    const m = (this.dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), this.skyOf(this.moon.fs)))
    m.frustumCulled = false; m.renderOrder = 5 // after the rock, so only visible sky is shaded
    m.onBeforeRender = (_gl, _s, cam) => { if (this.clouds?.lens(cam)) m.material.uniformsNeedUpdate = true }; this.scene.add(m); if (this.clouds && LOW) this.scene.add(this.clouds.sea)
  }

  private pools() {
    const T = this.grade
    if (T.mirror) this.mirror = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: false })
    const M = P.MONO
    const add = (id: string, g: THREE.BufferGeometry, x: number, y: number, z: number, home: P.ZoneId, zones: P.ZoneId[], deep: number[], small = false) => {
      g.rotateX(-Math.PI / 2)
      const u: U = { ...this.u, ...ownLight(this.u), uMirror: { value: this.mirror?.texture ?? null }, uMirrorM: { value: new THREE.Matrix4() }, uMirrorOn: { value: 0 }, uCube: { value: this.black }, uDeep: { value: new V(...deep) } }
      const m = new THREE.Mesh(g, raw(S.WATER_VS, waved(S.WATER_FS), u, { transparent: true, blending: THREE.NoBlending, side: THREE.DoubleSide })); m.renderOrder = 1; m.onBeforeRender = (gl, _, cam) => this.wet.look(gl, cam, m); m.position.set(x, y, z); m.updateMatrixWorld(); this.scene.add(m); 
      let shown: Shown | undefined; if (T.mirror && !small) { shown = new Shown(m, raw(S.SHOWN_VS, S.DEPTH_FS, {}, { transparent: true, colorWrite: false, depthWrite: false, side: THREE.DoubleSide }), this.camera); this.scene.add(shown.mesh) }
      this.water.push({ id, mesh: m, y, home, zones, u, small, shown })
    }
    const edge = (half: number) => P.moat(half).map(([x, z]) => new THREE.Vector2(x, M.z - z)), ring = new THREE.Shape(edge(M.moatOut)); ring.holes.push(new THREE.Path(edge(M.moatIn)))
    add('moat', new THREE.ShapeGeometry(ring), 0, M.water, M.z, 'court', ['cleft', 'court', 'sanctum', 'ring', 'upper', 'hall', 'rim'], [0.10, 0.16, 0.14])
    for (const f of P.COURT_FALLS) add('bowl', new THREE.CircleGeometry(f.r - 0.12, 32), f.x, 0.6, f.z, 'court', ['court', 'ring', 'upper', 'rim'], [0.05, 0.09, 0.08], true)
    const sheet = (s: Shape, z: number) => { const r = outline(s).rings()[0]; return new THREE.ShapeGeometry(new THREE.Shape(r.map(([x, q]) => new THREE.Vector2(x, z - q)))) }
    add('pool', sheet(P.TIERS[P.WELL.tiers - 1], P.WELL.zc), 0, P.WELL.water, P.WELL.zc, 'stepwell', ['stepwell', 'cells', 'rim'], [0.06, 0.17, 0.15])
    for (const v of P.WATERS) { const s = v.shape(0), b = outline(s).box, z = (b.z0 + b.z1) / 2; add(v.id, sheet(s, z), 0, v.y, z, v.zone, P.ZONES.map((q) => q.id).filter((q) => P.SEES[q].includes(v.zone)), [0.05, 0.1, 0.09], v.id !== 'dawn' && v.id !== 'moon') }
  }

  /** The great fall: two torn sheets from the lip to the ledge and from its edge into the basin; what runs over from there, down the corner of the well; and the spray and mist they raise. */
  private fall() {
    const F = P.FALL, zc = P.WELL.zc, g = 9.8, rnd = (k: number) => { const x = Math.sin(k * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x) }
    /** Along the water's way: z, height, seconds since it set out, metres above the stone it will strike (9 where it runs along stone), and half its width where the way itself says it. */
    type Way = [number, number, number, number, number?][]
    const road = () => {
      const path: Way = [], add = (z: number, y: number, up = 9) => { const l = path[path.length - 1]; let t = 0; if (l) { const ds = Math.hypot(z - l[0], y - l[1]), v = Math.max(2.2, Math.sqrt(Math.max(0, 2 * g * (l[1] - y)) + 5)); t = l[2] + ds / Math.min(24, v) } path.push([z, y, t, up]) }
      return { path, add, arc: (z: number, y: number, to: number, vz: number, n: number) => { const end = (Math.sqrt(0.36 + 2 * g * (y - to)) - 0.6) / g; for (let k = 1; k <= n; k++) { const t = (end * k) / n, h = y - 0.6 * t - (g * t * t) / 2; add(z + vz * t, h, Math.max(0, h - to)) } } }
    }
    /** Over the edge at x, falling free to the ledge, along it, and off its edge into the basin: every way has as many points as the next. */
    const way = (x: number) => {
      const { path, add, arc } = road(), [ey, ez] = lip(x), z0 = F.z - 0.2; add(F.z - 2.5, F.top + 0.12); add(z0, F.top + 0.1); for (let k = 1; k <= 5; k++) { const f = k / 5; add(z0 + (ez + 0.12 - z0) * Math.sin((f * Math.PI) / 2), F.top + 0.1 - (F.top - ey) * (1 - Math.cos((f * Math.PI) / 2))) }
      arc(ez + 0.12, ey + 0.1, F.ledgeY + 0.05, 0.55, 22); const z = F.z + F.ledge + 0.2; add(z - 0.12, F.ledgeY + 0.12); arc(z, F.ledgeY + 0.05, -0.08, 0.3 + 0.12 * Math.sin(x * 1.7) + 0.1 * Math.sin(x * 4.3 + 1), 16)
      return path
    }
    /** Where it leaves each tier: the landings fill the corners of the star, so it runs on over the stone and falls from the landing's own corner, between the two stairs that go down there. The lowest corner is open. z, half the width that is free, and whether the edge draws back from the middle (-1) or comes forward. */
    const noses = Array.from({ length: P.WELL.tiers }, (_, t): [number, number, number] => { const open = t === P.WELL.tiers - 1, c = P.CROSSINGS.find((q) => q.tier === (open ? 0 : t) && q.face === 0 && q.from === 'point')!.top; return open ? [zc - P.WELL.pit + t * P.WELL.inset, 0.9, 1] : [c[2]![1], 0.35, -1] })
    /** From the basin over the terrace into the corner of the well that points to it, and there from step to step. */
    const stream = (x: number) => {
      const { path, add, arc } = road(), wide: number[] = [], as = (h: number) => { while (wide.length < path.length) wide.push(h) }
      add(FALL_FOOT + 0.1, -0.05); as(1.3); add(zc - P.WELL.pit - 0.4, 0.03); as(1)
      noses.forEach(([z0, h, lean], t) => {
        const last = t === P.WELL.tiers - 1, z = z0 + lean * (Math.abs(x) / 1.3) * h; add(z - (last ? 0.4 : 1.1), -t * 3 + 0.05); as(last ? 1 : Math.max(0.5, h * 1.3)); add(z, -t * 3 + 0.05); as(h)
        arc(z + 0.1, -t * 3, last ? F.foot : -(t + 1) * 3 + 0.02, last ? 0.45 : 0.8, 8); as(h * 1.1); if (!last) { add(z + 1.5, -(t + 1) * 3 + 0.05); as(Math.min(0.8, h * 1.9)) }
      })
      return path.map(([a, b, c, d], k): Way[number] => [a, b, c, d, wide[k]!])
    }
    const blend = { transparent: true, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, depthWrite: false, side: THREE.DoubleSide } as const
    /** `foot`: where the first long drop ends. What falls on from there (`edge`) counts on from 1 to 2. */
    const sheet = (wayAt: (x: number) => Way, much: (x: number) => number, X: number, half: number, top: number, foot: number, edge: boolean) => {
      const great = half > 3, nx = great ? 48 : 8, pos: number[] = [], nor: number[] = [], af: number[] = [], au: number[] = [], idx: number[] = [], n = wayAt(X).length
      for (let layer = 0; layer < 2; layer++) { const st = pos.length / 3; for (let i = 0; i <= nx; i++) { const u = i / nx - 0.5, path = wayAt(X + u * half * 2)
        path.forEach(([pz, py, pt, up, own], j) => { const a = path[Math.max(0, j - 1)], b = path[Math.min(n - 1, j + 1)], dz = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dz, dy) || 1, br = Math.min(1, Math.max(0, (top - py) / Math.max(4, top - foot))), low = edge && py < foot + 0.2 && j > 8 ? Math.min(1, Math.max(0, (foot - py) / foot)) : 0, w = own !== undefined ? own * 2 : half * 2 * (great ? 1 + 0.65 * br - 0.35 * low : half < 1 ? 0.55 + 1.35 * br : 1 - 0.35 * Math.sqrt(br)), x = X + u * w
          pos.push(x, py + (dz / l) * 0.14 * layer, pz + (-dy / l) * (great ? 0.3 - 0.12 * low : 0.12) * layer + (great ? 0.2 : 0.05) * Math.sin(u * 9 + 1) * br * (1 - low)); nor.push(0, dz / l, -dy / l); af.push(own !== undefined ? u * half * 2 : u * w, pt, br + low, layer); au.push(up, much(x)) }) }
        for (let i = 0; i < nx; i++) for (let j = 0; j < n - 1; j++) { const a = st + i * n + j; idx.push(a, a + 1, a + n, a + n, a + 1, a + n + 1) } }
      const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); G.setAttribute('aF', new THREE.Float32BufferAttribute(af, 4)); G.setAttribute('aUp', new THREE.Float32BufferAttribute(au, 2)); G.setIndex(idx)
      const m = new THREE.Mesh(G, raw(S.FALL_VS, S.FALL_FS, { ...this.u, uHalf: { value: half } }, blend)); m.frustumCulled = false; m.renderOrder = 10; m.name = 'fall'; m.onBeforeRender = (gl, _, cam) => this.wet.spray(gl, cam); this.scene.add(m)
    }
    sheet(way, pour, F.x, F.half, F.top, F.ledgeY, true); sheet(stream, () => 0.9, 0, 1.3, 0, -3, false)
    for (const f of P.COURT_FALLS) { const q: Way = []; let y = P.COURT.wall - 0.6, z = f.z - 1.9, t = 0.4, v = 0.8; q.push([z, y, 0, 9]); q.push([z + 0.6, y - 0.02, 0.4, 9]); z += 0.6; while (y > 0.6) { v += g * 0.05; y = Math.max(0.6, y - v * 0.05); z += 0.024; t += 0.05; q.push([z, y, t, y - 0.6]) } sheet(() => q, () => 0.8, f.x, 0.55, P.COURT.wall, 0.6, false) }
    /** Many squares that turn to the eye, told apart by two sets of four numbers. */
    const many = (n: number, name: string, vs: string, fs: string, order: number, set: (k: number) => [number[], number[]]) => {
      const q = new THREE.InstancedBufferGeometry(), aB = new Float32Array(n * 4), aR = new Float32Array(n * 4); q.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); q.setIndex([0, 1, 2, 0, 2, 3])
      for (let k = 0; k < n; k++) { const [a, b] = set(k); aB.set(a, k * 4); aR.set(b, k * 4) }
      q.setAttribute('aB', new THREE.InstancedBufferAttribute(aB, 4)); q.setAttribute('aR', new THREE.InstancedBufferAttribute(aR, 4)); q.instanceCount = n
      const m = new THREE.Mesh(q, raw(vs, fs, this.u, blend)); m.frustumCulled = false; m.renderOrder = order; m.name = name; m.onBeforeRender = (gl, _, cam) => this.wet.spray(gl, cam); this.scene.add(m)
    }
    // thrown up all along the foot, higher on the boulders, on the ledge, a little at every step of the well
    const T = this.tier === 'low' ? 0.5 : 1, shelf = Math.round(26 * T), line = Math.round(56 * T), stones = Math.round(9 * T)
    many(line + BREAKERS.length * stones + shelf + 12, 'fall', S.SPLASH_VS, S.SPLASH_FS, 11, (k) => {
      const by = [rnd(k * 5.3), 0.55 + 0.4 * rnd(k * 6.1), rnd(k * 7.9), (rnd(k * 8.3) - 0.5) * 0.9]
      if (k < line) { const u = ((k + rnd(k * 2.9)) / line) * 2 - 1, x = Math.sign(u) * (1.4 + Math.abs(u) * 6.6); return [[x, -0.08, FALL_FOOT - 0.25 + 0.5 * rnd(k * 3.1), 0.45 + 1.15 * rnd(k * 4.7) ** 2], by] }
      k -= line; if (k < BREAKERS.length * stones) { const [x, z, r] = BREAKERS[k % BREAKERS.length], a = (rnd(k * 9.7) - 0.5) * 2.4; return [[x + Math.sin(a) * r, r * 0.45, z + Math.cos(a) * r * 0.6, 0.8 + 1.3 * rnd(k * 4.7)], [by[0], by[1], by[2], Math.sin(a) * 0.9]] }
      k -= BREAKERS.length * stones; if (k < shelf) return [[(rnd(k * 2.7) - 0.5) * F.half * 2.4, F.ledgeY, F.z + 1.7 + 1.2 * rnd(k * 3.3), 0.7 + 1.1 * rnd(k * 4.7)], by]
      k -= shelf; const t = k % P.WELL.tiers; return [[(rnd(k * 2.3) - 0.5) * 1.4 * noses[t]![1], t === P.WELL.tiers - 1 ? F.foot : -(t + 1) * 3, noses[t]![0] + 0.7, 0.3 + 0.3 * rnd(k * 4.7)], by]
    })
    // mist: low over the basin and out over the terrace, a little on the ledge, where the stream meets the pool, and where strands brush the cliff on the way down
    const n = this.tier === 'low' ? 44 : this.tier === 'medium' ? 100 : 170, small = this.tier === 'low' ? 0 : 14
    many(n, 'mist', S.MIST_VS, S.MIST_FS, 12, (k) => {
      const turn = [rnd(k * 5.3), 5 + 6 * rnd(k * 6.1), rnd(k * 7.9), rnd(k * 8.3) - 0.5]
      if (k >= n - small) { const f = P.COURT_FALLS[k & 1]; return [[f.x + (rnd(k) - 0.5) * 1.4, 0.5, f.z - 0.6, 0.6 + 0.4 * rnd(k * 3)], [turn[0], 5 + 3 * rnd(k * 6.1), 0.05 * rnd(k), 0.1]] }
      const e = rnd(k * 1.7); if (e > 0.9) return [[(k & 1 ? 1 : -1) * F.half * (0.55 + 0.6 * rnd(k * 2.3)), LIP_BEDS[k % LIP_BEDS.length] + 0.2, F.z + 0.6, 0.8 + 0.8 * rnd(k * 4.7)], [turn[0], 3 + 3 * rnd(k * 6.1), turn[2], turn[3]]]
      if (e < 0.14) return [[(rnd(k * 2.3) - 0.5) * F.half * 2.4, F.ledgeY + 0.1, F.z + 2.2, 0.8 + 0.9 * rnd(k * 4.7)], turn]; if (e < 0.28) return [[(rnd(k * 2.3) - 0.5) * 3.4, F.foot, FALL_FOOT + 17.6 + 1.5 * rnd(k * 3.1), 0.8 + 1.2 * rnd(k * 4.7)], turn]
      return [[(rnd(k * 2.3) - 0.5) * F.half * 2.7, 0, FALL_FOOT + (rnd(k * 3.1) - 0.35) * 2.6, k % 3 ? 1.3 + 1.3 * rnd(k * 4.7) : 0.7 + 0.5 * rnd(k * 4.7)], turn]
    })
  }

  private shafts() {
    const pos: number[] = [], nor: number[] = [], uv: number[] = [], kind: number[] = []
    const prism = (top: THREE.Vector3[], dir: readonly number[], len: number, k: number, s: number) => {
      const d = new V(...dir).multiplyScalar(-len), n = top.length, mid = top.reduce((a, b) => a.add(b), new V()).divideScalar(n), axis = d.clone().normalize()
      for (let i = 0; i < n; i++) { const a = top[i], b = top[(i + 1) % n], c = b.clone().add(d), e = a.clone().add(d); const sm = (p: THREE.Vector3) => { const r = p.clone().sub(mid); r.addScaledVector(axis, -r.dot(axis)); return r.normalize() }, fn = new V().crossVectors(b.clone().sub(a), d).normalize(), na = n > 6 ? sm(a) : fn, nb = n > 6 ? sm(b) : fn
        for (const [p, q, v, u] of [[a, na, 0, 0], [b, nb, 0, 1], [c, nb, 1, 1], [a, na, 0, 0], [c, nb, 1, 1], [e, na, 1, 0]] as [THREE.Vector3, THREE.Vector3, number, number][]) { pos.push(p.x, p.y, p.z); nor.push(q.x, q.y, q.z); uv.push(n > 6 ? 0.5 : u, v); kind.push(k, n > 6 ? s * 0.65 : s) } } // a round beam is one beam: it fades by the turn of its side, not once for every face of it; as strong as before on the whole
    }
    const h = P.HALL.wellHalf, y = P.HALL.h
    for (const [x, z] of P.HALL.wells) { const t = Math.atan2(x - P.CH[0], P.CH[1] - z), c = Math.cos(t), s = Math.sin(t); prism([[-h, -h], [h, -h], [h, h], [-h, h]].map(([a, b]) => new V(x + a * c - b * s, y + 1.5, z + a * s + b * c)), P.SUN_DAY, 15, 0, 0.034) }
    const g = P.MARBLE
    for (let az = g.a0 + 6; az < g.a1 - 3; az += 7.4) prism([[0, -g.slot], [2.2, -g.slot], [2.2, g.slot], [0, g.slot]].map(([a, b]) => { const [x, z] = polar(P.C1, (g.r0 + g.r1) / 2 + b, az + a / 1.08); return new V(x, g.h + 2, z) }), P.SUN_DAY, 14, 0, 0.014)
    for (const [out, left, a, b] of P.WING_SKY.bazaar) prism([[-a, -b], [a, -b], [a, b], [-a, b]].map(([l, m]) => { const [x, z] = P.inWing('bazaar', out + l, left + m); return new V(x, P.marketTop(out, left) + 0.6, z) }), P.SUN_DAY, 12.5, 0, 0.022)
    const circle = (r: number, f: (a: number, b: number) => THREE.Vector3) => [...Array(28)].map((_, i) => { const a = (i / 28) * Math.PI * 2; return f(Math.cos(a) * r, Math.sin(a) * r) })
    prism(circle(2.5, (a, b) => new V(g.domeX + a, 16.6, g.domeZ + b)), P.SUN_DAY, 20, 0, 0.034)
    prism(circle(P.STAR.eye - 0.16, (a, b) => new V(P.STAR.x + a, P.STAR.h + P.STAR.rise + 0.1, P.STAR.zc + b)), P.SUN_DAY, 16.5, 0, 0.034)
    prism(circle(P.NAVE.windowR, (a, b) => new V(P.NAVE.x0, P.NAVE.windowY + a, P.NAVE.zc + b)), P.NAVE_BEAM, 58, 1, 0.014)
    for (const { at: [x,, z], out: [u, v], half: w, y1 } of P.JALIS) for (const k of [0, 1]) { const l = Math.hypot(1, P.JALI.slope); prism([[P.JALI.y0, -w], [y1, -w], [y1, w], [P.JALI.y0, w]].map(([a, b]) => new V(x - v * b, a, z + u * b)), [u / l, P.JALI.slope / l, v / l], 9, k, 0.012) }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); G.setAttribute('aKind', new THREE.Float32BufferAttribute(kind, 2))
    const m = new THREE.Mesh(G, raw(S.SHAFT_VS, S.SHAFT_FS, { ...this.u, uShaft: { value: 0.22 } }, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthWrite: false, side: THREE.DoubleSide }))
    m.frustumCulled = false; m.renderOrder = 20; m.name = 'shafts'; this.scene.add(m)
  }

  private flames() {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3])
    g.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(P.FLAMES.flatMap((l, i) => [l[0], l[1], l[2], i * 0.37])), 4)); g.setAttribute('aSize', new THREE.InstancedBufferAttribute(new Float32Array(P.FLAMES.map((l) => l[3])), 1)); g.instanceCount = P.FLAMES.length
    const m = new THREE.Mesh(g, raw(S.FLAME_VS, S.FLAME_FS, this.u, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthWrite: false }))
    m.frustumCulled = false; m.renderOrder = 21; m.name = 'flames'; this.scene.add(m)
  }

  life: Life | null = null
  marks: Marks | null = null
  /** The rooms' names beside the doors: the page writes them, in its language. */
  signs: Signs | null = null
  panels: Panels | null = null
  private rain: Rain | null = null
  private drenched!: Drenched
  /** Somebody has pressed to come in: nothing that could hold the picture is begun any more behind the opening page. */
  entering = false
  /** When the card has done all it was asked for so far, or after `most` milliseconds: before the doors open, and before somebody goes in. */
  async answered(most = 1000) { await answered(this.gl.getContext() as WebGL2RenderingContext, most) }
  /** Since when the eye has not moved, while it rains. */
  private rested = { at: 0, was: new THREE.Matrix4() }
  /** The room a piece of stone belongs to; none for what stands on its own, like the stands of the works. */
  private roomFor(m: THREE.Object3D): P.ZoneId | undefined { let o = m; while (o.parent && o.parent !== this.scene) o = o.parent; for (const c of this.chunks) if (c.mesh === o) return roomOf(c.zone); for (const l of this.lits.values()) if (l.group === o) return l.id as P.ZoneId; return undefined }
  /** Everything rain and storm draw with is drawn with once, before the doors open: a chip finishes a program only then, and no visitor should have to wait for it in the middle of a walk. */
  /** `after`: the doors are open, and nobody asked for rain. A chip may hold the picture for a second and more when it first draws with stone's wet program, off the screen or not, and whatever it said about being ready. So all of them are made behind the opening page, one by one; what is not done when the visitor comes in waits until rain is asked for, the stone's until the first drop has fallen: whoever walks in clear weather never stands still for the rain's sake. */
  private wetted(after = false) {
    const pause = async (what: 0 | 1 | 2) => {
      const g = this.gl.getContext() as WebGL2RenderingContext, held = () => !this.dead && (this.entering || !['loading', 'ready'].includes(get().phase))
      if (what) await new Promise((r) => setTimeout(r, 250)) // some pictures between two of them
      // while nobody has asked for rain, nothing is begun before the card has caught up: whoever presses to come in would have to wait for both
      for (const t = performance.now(); !this.dead && !get().rain && !held() && performance.now() - t < 3000 && ((await answered(g, 3000)) ?? 0) > 250; ) await new Promise((r) => setTimeout(r, 50))
      for (let t = 0; held() && (!get().rain || (what === 2 && !(this.u.uRain.value as number) && performance.now() - (t ||= performance.now()) < 3000 /* since rain was asked for */)); ) await new Promise((r) => setTimeout(r, 50))
      return !this.dead
    }
    return this.drenched.prime([...this.rain!.parts, ...this.storm!.parts], () => { const a = this.rain!.shown(new V(0, 50, 40)), b = this.storm!.shown(); return () => { a(); b() } }, after ? pause : undefined, LEAD, () => get().rain)
  }
  private calm = { at: 0, since: 0, asked: 0, was: new THREE.Matrix4() }
  /** A chip that takes a moment for each new program was shown one for all rooms while the visitor came in. Once they have walked about for a minute and stand still, in dry weather, what is in sight goes over to its own. */
  private homeward(now: number) {
    const c = this.calm, still = () => !this.dead && !this.shot && !this.flight && get().phase === 'walk' && !get().rain && !(this.u.uRain.value as number) && !document.hidden && performance.now() - c.at > 1500
    if (get().phase !== 'walk') { c.since = 0; return } if (!c.since) c.since = now; if (!c.was.equals(this.camera.matrixWorld)) { c.was.copy(this.camera.matrixWorld); c.at = now }
    if (now - c.since > 60000 && now - c.asked > 1000 && still()) { c.asked = now; this.drenched.back(still) }
  }
  storm: Storm | null = null
  private struck = false
  /** For so many pictures at most the weather hurries, until all the rain is there: somebody comes back into rain that fell already. */
  already = 0
  private held2 = 0
  cloth: Cloth | null = null
  private dust() {
    if (this.tier === 'low') return
    const n = 700, a = new Float32Array(n * 3); for (let i = 0; i < a.length; i++) a[i] = Math.random()
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3))
    const m = new THREE.Points(g, raw(S.DUST_VS, S.DUST_FS, { uTime: this.u.uTime, uEye: { value: this.camera.position }, uPx: { value: 1000 }, uCol: { value: new V() } }, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthWrite: false }))
    m.frustumCulled = false; m.renderOrder = 22; m.name = 'dust'; this.scene.add(m)
  }

  /* -------------------------------------------------------------- pieces */

  /** Place (or re-place, live from the studio) the whole collection. Models already in memory are kept. */
  setPieces(list: Piece[]) {
    const keep = new Set<string>()
    for (const pc of list.flatMap((p) => { const at = p.held ? [] : placesOf(p, list); return at.length < 2 ? [p] : [p, { ...p, id: twinId(p.id), slot: at.find((s) => s.id !== p.slot)!.id }] })) {
      const slot = P.SLOT_BY_ID[pc.slot]
      if (!slot || (pc.held && !get().studio)) continue
      keep.add(pc.id)
      let q = this.placed.get(pc.id)
      if (q && q.piece.model !== pc.model) { this.drop(q); q = undefined }
      if (!q) {
        const root = new THREE.Group(); root.name = pc.id; this.scene.add(root)
        const u: U = { ...this.u, ...ownLight(this.u), uMap: { value: null }, uNrm: { value: null }, uHas: { value: new THREE.Vector4() }, uTint: { value: new V(1, 1, 1) }, uProbe: { value: [...Array(6)].map(() => new THREE.Vector4()) }, uProbeT: { value: [...Array(6)].map(() => new THREE.Vector4()) }, uMR: { value: null }, uKeyDir: { value: new V() }, uRimDir: { value: new V() }, uKey: { value: new V() }, uRim: { value: new V() }, uPolish: { value: 0 }, uFade: { value: 1 }, uCube: { value: this.black }, uCubeOn: { value: 0 }, uLampOn: { value: 0 }, uLampP: { value: new V() }, uLampM: { value: new THREE.Matrix4() }, uLampS: { value: this.u.uMapD.value }, uTorch: { value: new THREE.Vector4() } }
        q = { piece: pc, slot, root, far: null, near: null, full: null, uniforms: u, state: 0, radius: 0.6, foot: null, height: pc.height, fade: 1, used: 0, lost: -1e9 }
        this.placed.set(pc.id, q)
      }
      q.piece = pc; q.slot = slot
      this.style(q)
    }
    for (const [id, q] of this.placed) if (!keep.has(id)) { this.drop(q); this.placed.delete(id) }
    this.buildStands(); this.settlePosts()
    if (this.stocked) { this.listRooms(); this.rooms.follow(3, this.pull.signal) }
  }
  /** Sculptures and working platforms, as the visitor's body meets them. */
  private settlePosts() {
    const c = this.visitor.body?.c; if (!c) return
    c.posts = [...this.obstacles(), ...P.STATIONS.filter((s) => s.kind === 'making').map((s) => ({ x: s.x, z: s.z, r: s.r, y0: s.y - 0.2, y1: s.y + 2.6 }))]
  }

  private style(q: Placed) {
    const { piece: pc, slot, root, uniforms: u } = q, th = Math.PI - ((slot.yaw + (pc.turn ?? 0)) * Math.PI) / 180, k = pc.height / (q.height || pc.height)
    root.position.set(slot.x, slot.y, slot.z); root.rotation.y = th; root.scale.setScalar(k); root.updateMatrixWorld(true)
    const base = Math.PI - (slot.yaw * Math.PI) / 180, axis = new V(0, 1, 0)
    ;(u.uKeyDir.value as THREE.Vector3).set(...KEY_DIR).applyAxisAngle(axis, th); (u.uRimDir.value as THREE.Vector3).set(...RIM_DIR).applyAxisAngle(axis, th); void base
    const pr = this.man.probes[slot.id]
    if (pr) pr.forEach((c, i) => { (u.uProbe.value as THREE.Vector4[])[i].set(c[0], c[2], c[3], c[4]); (u.uProbeT.value as THREE.Vector4[])[i].set(c[5], c[6], c[7], c[1]) })
    const c = new THREE.Color(pc.tint ?? '#ffffff'); (u.uTint.value as THREE.Vector3).set(c.r, c.g, c.b)
    u.uPolish.value = pc.polish ?? 0.08
    const had = root.getObjectByName('mount') as THREE.Mesh | undefined; if (had) { had.geometry.dispose(); (had.material as THREE.Material).dispose(); had.removeFromParent() }
    if (pc.mount) {
      const r = pc.mount, g = new THREE.LatheGeometry([[0.001, 0.012], [r * 0.8, 0.012], [r * 0.95, 0.09], [r * 1.02, 0.1], [r * 1.08, 0.09], [r * 0.98, 0.03], [r * 1.5, 0.014], [r * 1.6, 0.0]].map(([x, y]) => new THREE.Vector2(x, y)).reverse(), 40).scale(1 / k, 1 / k, 1 / k); g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(g.getAttribute('position').count * 4).fill(255), 4, true))
      const m = new THREE.Mesh(g, raw(S.PIECE_VS, S.PIECE_FS, { ...u, uHas: { value: new THREE.Vector4() }, uTint: { value: new V(0.16, 0.105, 0.05) }, uPolish: { value: 0.6 } }, { defines: { USE_UV: '' } })); m.name = 'mount'; if (q.foot && !pc.turn && Math.hypot(q.foot[0], q.foot[1]) < r) m.position.set(q.foot[0] / k, 0, q.foot[1] / k); root.add(m); m.updateMatrixWorld(true)
    }
    this.settleCopy(q)
  }

  /** Beside a work shown larger than life stands a copy at its true size. */
  private settleCopy(q: Placed) {
    if (DIM[q.piece.id]) this.kindled = false // its bowls keep clear of the copy
    q.copy?.removeFromParent(); q.copy = null; const { piece: p, slot: s } = q, c = q.far && q.size ? copyOf(p, s, q.radius, q.foot, q.size) : null; if (!c) return
    const o = new THREE.Group(), th = Math.PI - (s.yaw * Math.PI) / 180, m = q.far!.clone(); m.visible = true; o.add(m); o.name = 'copy'; o.visible = q.root.visible
    o.position.set(s.x + c.x * Math.cos(th) + c.z * Math.sin(th), s.y, s.z - c.x * Math.sin(th) + c.z * Math.cos(th)); o.rotation.y = q.root.rotation.y; o.scale.setScalar(p.real! / q.size!.h); this.scene.add(o); o.updateMatrixWorld(true); q.copy = o
  }

  private drop(q: Placed) {
    for (const o of [q.far, q.near, q.full]) if (o) this.free(o)
    this.scene.remove(q.root); q.copy?.removeFromParent()
  }
  private free(o: THREE.Object3D) {
    o.traverse((m) => { const x = m as THREE.Mesh; if (!x.isMesh) return; for (const g of new Set([x.geometry, ...((x.userData.steps as [number, THREE.BufferGeometry][] | undefined) ?? []).map((q) => q[1])])) g.dispose(); const u = (x.material as THREE.RawShaderMaterial).uniforms; (u.uMap.value as THREE.Texture | null)?.dispose(); (u.uNrm.value as THREE.Texture | null)?.dispose(); (u.uMR?.value as THREE.Texture | null)?.dispose(); (x.material as THREE.Material).dispose() }); o.removeFromParent()
  }

  /** By night, lights of their own for the few works that nothing else reaches; `lit`: where the bowl burns that each of them takes light from. */
  private alight = new Map<P.ZoneId, Alight>()
  private kindled = false
  private sills = new Map<P.ZoneId, THREE.Object3D>()
  /** The Sanctum's low lamp, finely turned, over the one that is carved with the room (lowlamp.ts). */
  private lowly: THREE.Mesh | undefined
  private lit = new Map<string, THREE.Vector3>()
  private brightenWorks() {
    if (!this.sills.size) for (const z of new Set([...P.NIGHT_BOWLS.map((b) => b[4]), ...(Object.keys(P.CARVED_BOWLS) as P.ZoneId[])])) { const m = sillBowls(P.NIGHT_BOWLS.filter((b) => b[4] === z), P.CARVED_BOWLS[z] ?? [], z === 'dawn' || z === 'moon' || z === 'court', this.u, raw); this.sills.set(z, m); this.scene.add(m) }
    this.kindled = true; this.lit.clear(); const all = [...this.placed.values()].filter((q) => DIM[q.piece.id] && lampOn(q.slot.zone, q.piece.id))
    for (const zone of new Set([...all.map((q) => q.slot.zone), ...(Object.keys(DUSK) as P.ZoneId[]).filter((z) => DUSK[z]!.stands.length)])) { let a = this.alight.get(zone); if (!a) this.alight.set(zone, (a = new Alight(this.scene, this.u, raw))); a.set(all.filter((q) => q.slot.zone === zone).map((q) => {
      const s = q.slot, { along, across } = standOf(s, q.radius, q.foot ?? null), foot = q.foot ?? ([0, 0, q.radius, q.radius] as Needy['foot']), l: Needy = { x: s.x, z: s.z, y: s.y, floor: P.groundY(s.x, s.z, s.y), yaw: Math.PI - (s.yaw * Math.PI) / 180, along, across, foot, bed: !!bedOf(s.id), brass: s.zone === 'marble', dim: DIM[q.piece.id]!, face: FACING[q.piece.id]?.at, copy: q.size ? copyOf(q.piece, s, q.radius, q.foot, q.size) : null }
      const b = bowlAt(l), o = l.dim > 1 ? otherAt(l) : b, [x, z] = onFloor(l, o.x, o.z); this.lit.set(q.piece.id, new V(x, (b.low ? l.floor : l.y) + 0.16, z)); return l // where there are more, the key light is the standing lamp's
    }), DUSK[zone]?.stands.map(([x, z]): [number, number, number] => [x, z, zone === 'cleft' ? P.groundY(x, z, 6) : 0]), DUSK[zone]?.row ? 'deep' : DUSK[zone]?.always, DUSK[zone]?.row?.slice(0, -DUSK[zone]!.stands.length).map(([x, y, z]): [number, number, number] => [x, y, z])) }
  }
  /** By night, and where the day never comes in always, the rooms that stay too dark have more of their lamps' light. The visitor's own lamp goes before it. */
  private dusk(dark: number, sees: P.ZoneId[]) {
    if (!this.kindled) this.brightenWorks()
    const e = this.camera.position, by = this.sight?.knows(e.x, e.y, e.z) ? this.sight.around(e.x, e.z, 8, true, e.y - P.EYE) : undefined // what the table says shows from about here, from this floor and not from the Rim over it; what lies outside the picture is left out by its own bounds
    for (const [z, m] of this.sills) m.visible = by ? by.has(z) : sees.includes(z)
    { const u = this.stoneU.get('sanctum'); if (!this.lowly && u) { this.lowly = new THREE.Mesh(lowLamp(), raw(S.STONE_VS, S.STONE_FS, { ...u, uLo: { value: new V() }, uExt: { value: 1 } })); this.scene.add(this.lowly) } if (this.lowly) this.lowly.visible = by ? by.has('sanctum') : sees.includes('sanctum') }
    for (const [z, a] of this.alight) { a.group.visible = (by ? by.has(z) : sees.includes(z)) && (dark > 0.01 || !!DUSK[z]?.always || !!DUSK[z]?.day); a.burn(dark > 0.01) }
    const lamp = this.u.uLampCol.value as THREE.Vector3, own = this.u.uTorch.value as THREE.Vector4, time = this.u.uTime.value as number
    for (const z of Object.keys(DUSK) as P.ZoneId[]) { const u = this.stoneU.get(z), d = DUSK[z]!; if (!u) continue; const k = d.always ? 1 : dark, t = u.uTorch.value as THREE.Vector4; const c = u.uLampCol.value as THREE.Vector3; if (!TRIM[z]) c.copy(lamp); c.multiplyScalar(1 + (d.more - 1) * k); /* a room of TRIM has just been given its own */ if (own.w > 0 || !d.strong) t.copy(own); else t.set(...d.from, d.strong * k * (lamp.x / FLAME.x) * (0.97 + 0.03 * Math.sin(time * 6.1)))
      if (d.second) (u.uGlow.value as THREE.Vector4).set(...d.second.from, d.second.strong * k * (lamp.x / FLAME.x) * (0.97 + 0.03 * Math.sin(time * 5.3 + 2)))
      if (d.row) this.u.uWay.value = 0.0025 * k * (lamp.x / FLAME.x)
      const row = u.uRow.value as THREE.Vector4[]; d.row?.forEach(([x, y, w, q], i, { length }) => row[i]!.set(x, y + (i < length - d.stands.length ? 0.32 : 1.6), w, (q * k + (i < length - d.stands.length ? 0 : (d.day ?? 0) * (1 - k))) * (lamp.x / FLAME.x) * (0.97 + 0.03 * Math.sin(time * (5.1 + 0.37 * i) + i * 1.7)))) }
  }
  /** Plinths: one carved template, fitted under each piece and lit by the probe of the spot where it stands. One draw for all of them. */
  private buildStands() {
    this.kindled = false
    this.stands?.geometry.dispose()
    const nv = this.plinth.getAttribute('position').count, ti = this.plinth.index!, ni = ti.count, all = [...this.placed.values()], idx = new Uint32Array(all.length * ni), g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(all.length * nv * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(all.length * nv * 3), 3)); g.setAttribute('_surface', new THREE.BufferAttribute(new Uint8Array(all.length * nv * 4), 4)); for (const n of ['_light', '_tint']) g.setAttribute(n, new THREE.BufferAttribute(new Uint8Array(all.length * nv * 4), 4, true))
    all.forEach((q, k) => { this.fitStand(g, q, k); for (let i = 0; i < ni; i++) idx[k * ni + i] = ti.getX(i) + k * nv }); g.setIndex(new THREE.BufferAttribute(idx, 1))
    this.standsBy.forEach((m) => { this.scene.remove(m); m.geometry.dispose() }); this.standsBy = []
    if (touched()) this.standsApart(g, all, ni)
    if (this.stands) this.stands.geometry = g
    else { this.stands = new THREE.Mesh(g, raw(S.STONE_VS, S.STONE_FS, this.stoneUniforms('stands', [0, 0, 0], 1))); this.stands.frustumCulled = false; this.scene.add(this.stands) }
  }

  /** The stands of rooms with a light of their own, drawn apart from the rest: the same corners, another choice of faces. */
  private standsBy: THREE.Mesh[] = []
  private standsApart(g: THREE.BufferGeometry, all: Placed[], ni: number) {
    const idx = g.index!.array as Uint32Array, faces = (l: number[]) => { const o = new Uint32Array(l.length * ni); l.forEach((k, i) => o.set(idx.subarray(k * ni, (k + 1) * ni), i * ni)); return new THREE.BufferAttribute(o, 1) }
    const rooms = new Set(all.map((q) => q.slot.zone).filter(ownRoom)), of = (z: string | null) => all.flatMap((q, k) => ((rooms.has(q.slot.zone) ? q.slot.zone : null) === z ? [k] : [])); if (!rooms.size) return
    for (const z of rooms) { const own = new THREE.BufferGeometry(); for (const [n, a] of Object.entries(g.attributes)) own.setAttribute(n, a); own.setIndex(faces(of(z))); const m = new THREE.Mesh(own, raw(S.STONE_VS, S.STONE_FS, this.stoneU.get(STANDS + z) ?? this.stoneUniforms(STANDS + z, [0, 0, 0], 1))); m.frustumCulled = false; this.scene.add(m); this.standsBy.push(m) }
    g.setIndex(faces(of(null)))
  }

  /** A piece has arrived and its size is known: only its own stand is fitted again and sent, not all of them. */
  private refitStand(q: Placed) {
    this.kindled = false
    const k = [...this.placed.values()].indexOf(q), g = this.stands?.geometry, nv = this.plinth.getAttribute('position').count
    if (!g || k < 0 || g.getAttribute('position').count !== nv * this.placed.size) return this.buildStands()
    this.fitStand(g, q, k)
    for (const a of Object.values(g.attributes) as THREE.BufferAttribute[]) { a.addUpdateRange(k * nv * a.itemSize, nv * a.itemSize); a.needsUpdate = true }
  }

  private fitStand(g: THREE.BufferGeometry, q: Placed, k: number) {
    if (bedOf(q.slot.id)) { const n = this.plinth.getAttribute('position').count * 3; (g.getAttribute('position').array as Float32Array).fill(0, k * n, (k + 1) * n); return } // it lies on a bed carved with the room
    const T = this.plinth, tp = T.getAttribute('position'), tn = T.getAttribute('normal'), ts = T.getAttribute('_surface'), m = this.man.chunks.plinth, nv = tp.count, sq = (x: number) => Math.min(255, Math.sqrt(Math.max(0, x)) * 255)
    const [pos, nor, sur, lig, tin] = ['position', 'normal', '_surface', '_light', '_tint'].map((n) => (g.getAttribute(n) as THREE.BufferAttribute).array as Float32Array)
    const s = q.slot, pr = this.man.probes[s.id] ?? [], th = Math.PI - (s.yaw * Math.PI) / 180, c = Math.cos(th), sn = Math.sin(th), { along, across: r } = standOf(s, q.radius, q.foot ?? null), more = along - r, stone = s.zone === 'marble' ? 3 : s.zone === 'stepwell' ? 6 : s.zone === 'court' || s.zone === 'cleft' ? 1 : 5, y0 = P.groundY(s.x, s.z, s.y)
    for (let i = 0; i < nv; i++) {
      const j = k * nv + i, x0 = m.lo[0] + tp.getX(i) * m.ext, x = x0 * r + Math.max(-1, Math.min(1, x0 / 0.6)) * more, y = m.lo[1] + tp.getY(i) * m.ext, z = (m.lo[2] + tp.getZ(i) * m.ext) * r, nx = tn.getX(i), ny = tn.getY(i), nz = tn.getZ(i), N = [nx * c + nz * sn, ny, -nx * sn + nz * c], o = [0, 0, 0, 0, 0, 0, 0, 0], mt = ts.getX(i)
      pos[j * 3] = s.x + x * c + z * sn; pos[j * 3 + 1] = y0 + (y > 1e-3 ? (s.sunk ?? 0) + y * (s.y - y0 - (s.sunk ?? 0)) : 0); pos[j * 3 + 2] = s.z - x * sn + z * c; nor.set(N, j * 3)
      N.forEach((v, a) => { const f = pr[a * 2 + (v < 0 ? 1 : 0)]; if (f) for (let e = 0; e < 8; e++) o[e] += f[e] * v * v })
      const F = q.foot, d = F ? Math.max(Math.abs(x - F[0]) / (F[2] + 0.03), Math.abs(z - F[1]) / (F[3] + 0.03)) - 0.25 : Math.hypot(x, z) / Math.max(0.1, q.radius), top = ny > 0.9 && y > 0.98
      sur[j * 4 + 2] = sq(o[1]); for (let e = 0; e < 3; e++) tin[j * 4 + e] = sq(o[5 + e]); sur[j * 4] = mt === 5 ? stone : mt; sur[j * 4 + 1] = 255 * (top ? 0.2 + 0.8 * Math.min(1, Math.max(0, (d - 0.5) / 0.6)) : Math.min(1, 0.45 + y * 1.4))
      lig[j * 4] = sq(o[0]); lig[j * 4 + 1] = sq(o[2] * 2); lig[j * 4 + 2] = sq(o[3] * 2); lig[j * 4 + 3] = sq(o[4] / 1.6)
    }
  }

  /** Nearest first, two at a time; far versions of everything in the rooms around, near versions only close by, old ones let go. */
  /** What is within a run of the visitor: rooms whose stone, whose works and whose finest light have to be on the graphics chip. None: all of them, as for the film's flight and the views from above. */
  private about: { close: Set<string>; stone: Set<string>; works: Set<string>; fine: Set<string>; /** a little wider, so that nothing comes and goes for somebody walking to and fro */ stay: Set<string>; stayWorks: Set<string>; stayFine: Set<string> } | undefined
  private aboutAt = [1e9, 1e9, 0]
  private near(q: Placed) { return allowed(q.slot.zone, this.off(q), this.about?.works) }
  /** Metres from the visitor to a work, or from the place they are about to go to. */
  private off(q: Placed) { const p = this.camera.position, d = Math.hypot(q.slot.x - p.x, q.slot.z - p.z), a = this.aimed; return a ? Math.min(d, Math.hypot(q.slot.x - a.x, q.slot.z - a.z)) : d }
  /** Ends what is being fetched ahead. */
  private pull = new AbortController()
  /** The place somebody has asked to go to, and what it needs to be shown whole. */
  private aimed: { zone: P.ZoneId; x: number; z: number; yaw?: number; sees: P.ZoneId[]; files: string[]; all: number; since: number; trying: boolean; tested: boolean; made: Set<THREE.Object3D>; bar: Bar } | null = null
  /** Makes a place ready to be shown: its files come before all others. `now`: somebody is going there, so whatever else is on its way ends; else it may be that they will. None: nowhere any more. */
  aim(to: { zone: P.ZoneId; x: number; z: number; yaw?: number } | null, now = true) {
    if (!to) { if (this.aimed && now) { this.aimed = null; this.aboutAt = [1e9, 0, 0] } this.rooms.prefer(this.aimed?.files ?? [], !!this.aimed); if (now) this.rooms.follow(3, this.pull.signal); return }
    if (!now && this.aimed) return // somebody is on the way already
    { const a = this.aimed; if (a?.tested && a.zone === to.zone && a.x === to.x && a.z === to.z) return } // it was made ready for them beforehand: nothing is tried a second time
    const sees = awaited(this.sight, to.x, to.z, to.zone, P.SEES, P.groundY(to.x, to.z, P.ZONES.find((q) => q.id === to.zone)!.floor ?? 0)), mine = (z: string) => (z === to.zone ? 0 : 1), stone = [...sees].sort((a, b) => mine(a) - mine(b)).map((z) => [...(this.late.get(z)?.files ?? []), ...(this.lits.get(z)?.ready ? [] : this.lits.get(z)?.files ?? [])]), art = [...this.placed.values()].filter((q) => !q.far && sees.includes(q.slot.zone) && expected(q.slot.zone, Math.hypot(q.slot.x - to.x, q.slot.z - to.z), to.zone)).map((q) => this.urlOf(q, 'far')), tables = laid(P.STATIONS, to, sees).filter((s) => !this.live.has(s.id)).flatMap((s) => MADE[s.id] ?? [])
    const files = [...new Set([...(this.visitor.part && !inPart(to.x, to.z) ? [TOUCH] : []), ...(stone[0] ?? []), ...art, ...tables, ...stone.slice(1).flat()])]; this.rooms.prefer(now && this.visitor.part ? [...new Set([...files, TOUCH])] : files, now) /* behind them, with the whole line, the walls one may walk to next */; if (!now) return // only wished for: what is under way comes in, then these
    this.aimed = { ...to, sees, files, all: this.weight(files), since: performance.now(), trying: false, tested: false, made: new Set(), bar: new Bar() }; this.aboutAt = [1e9, 0, 0]; this.hung = false
    if (this.weight(files) > 0) { this.rooms.hold(files); this.pull.abort(); this.pull = new AbortController() } setTimeout(() => { if (!this.dead) this.rooms.follow(6, this.pull.signal) })
  }
  private weight(files: string[]) { return files.reduce((n, u) => n + (this.rooms.here([u]) || this.rooms.hopeless(u) ? 0 : this.weighs(u)), 0) }
  /** How far that place has come: `k` of 1, whether it can be shown, and whether the line has gone silent. A room that could not be had at all is not waited for. */
  coming(): { k: number; ready: boolean; silent: boolean } {
    const a = this.aimed; if (!a) return { k: 1, ready: true, silent: false }
    const raining = (this.u.uCloudy.value as number) > 0 // the floor one comes to mirrors the weather there is, from the first picture on
    const now = performance.now(), left = this.weight(a.files), lost = (f: string[] = []) => f.some((u) => this.rooms.hopeless(u)), stone = a.sees.every((z) => { const s = this.late.get(z), l = this.lits.get(z); return (!s || lost(s.files) || s.broke >= BROKE) && (!l || lost(l.files) || l.broke >= BROKE || (!!s && s.broke >= BROKE) || (l.ready && !l.asleep)) }), art = this.sparse || [...this.placed.values()].every((q) => q.far || (q.broke ?? 0) >= BROKE || this.rooms.hopeless(this.urlOf(q, 'far')) || !a.sees.includes(q.slot.zone) || !expected(q.slot.zone, Math.hypot(q.slot.x - a.x, q.slot.z - a.z), a.zone))
    const here = stone && art && this.laidOut(a) && !this.waker.busy && !(this.visitor.part && !inPart(a.x, a.z)); if (!a.trying && !a.tested) { a.trying = true; void this.rehearse(a).then((all) => { a.trying = false; if (here && all) a.tested = true }) } // what has come already is made ready while the rest is on its way
    const dark = a.sees.filter((z) => { const l = this.lits.get(z); return l && !l.ready && !lost(l.files) }).length // seconds still to come: the line, then each room's light, then the trial of the view
    return { k: a.bar.step((now - a.since) / 1000, left / (line.speed || 2) + 0.5 * dark + (a.tested ? 0.2 : 1.5)), ready: here && a.tested && !this.bleak(a.zone) && !(raining && ((this.stale > 0 && now - this.stale > 250) /* the weather has just settled: its reflections are due in a moment */ || this.behind.has(a.zone) || this.cubeJobs.some((j) => j[0] === a.zone) || (!!get().rain && now - a.since < 4000 && !this.drenched.settled((m) => this.roomFor(m) === a.zone, this.rain?.fallen ?? 0)))), silent: left > 0 && now - Math.max(lastByte(), a.since) > LINE }
  }
  /** Whether the demonstrations, the games' tables and the counter that show there stand; those that do not are made now. One that cannot be had is not waited for. */
  private laidOut(a: { zone: P.ZoneId; x: number; z: number; sees: P.ZoneId[] }) {
    let all = true; for (const s of laid(P.STATIONS, a, a.sees)) {
      if (this.live.has(s.id) || this.unmade.has(s.id) || (!this.makers[s.id] && !this.makersDue)) continue
      all = false; if (this.makers[s.id] && !this.asked.has(s.id) && (MADE[s.id] ?? []).every((u) => this.rooms.here([u]) || this.rooms.hopeless(u))) void this.bring(s)
    }
    return all
  }
  /** Whether somebody waits for a place whose files are still on their way: the line is theirs alone. */
  private get awaiting() { return !!this.aimed && this.weight(this.aimed.files) > 0 }
  /** Draws the place somebody is about to jump to, all round, where nobody sees it: its programs are built and everything that shows there lies on the graphics chip before the picture closes. */
  private async rehearse(a: { x: number; z: number; yaw?: number; zone: P.ZoneId; sees: P.ZoneId[]; made: Set<THREE.Object3D> }): Promise<boolean> {
    const floors = P.floorsAt(a.x, a.z), y = floors.find((q) => P.zoneIn(a.x, q + P.EYE, a.z) === a.zone) ?? floors[0] ?? 0, cam = new THREE.PerspectiveCamera(95, 1, 0.05, 900), spot = new THREE.WebGLRenderTarget(16, 16)
    try {
      cam.position.set(a.x, y + P.EYE, a.z); cam.updateMatrixWorld()
      const eye = this.camera.clone(); eye.position.copy(cam.position); eye.updateMatrixWorld(); this.fineness(eye); this.patches(null) // the lists of faces that will be drawn there, and their strokes with them: those of a longer list would point past the end of a shorter one
      // thing by thing, each whole and wherever it lies, seven thousandths of a second in each picture, more only where pictures take long anyway, so that the picture somebody still looks at does not stand still for it
      const up = (z: string) => a.sees.includes(z as P.ZoneId), all: THREE.Object3D[][] = [
        ...this.chunks.filter((c) => up(roomOf(c.zone)) && !this.unlit(c)).flatMap((c) => c.mesh.children.filter(inUse).map((o) => [c.mesh, o])),
        ...[...this.lits.values()].filter((l) => l.ready && up(l.id)).flatMap((l) => l.group.children.map((o) => [l.group, o])),
        ...[...this.placed.values()].filter((q) => q.far && up(q.slot.zone)).map((q) => [q.root, q.far!]),
        ...[...this.live].filter(([id]) => up(P.STATION_BY_ID[id].zone)).flatMap(([, v]) => v.root.children.map((o) => [v.root, o]))]
      // where a picture takes seconds, only what one sees on arriving, and a little beside it: all of the Hall and what shows from it took a minute and a half. The rest goes over as they turn to it
      let looks: THREE.Frustum | null = null; if (crawling() && a.yaw !== undefined) { const see = new THREE.PerspectiveCamera(Math.min(110, this.camera.fov + 20), this.camera.aspect, 0.05, 900); see.position.copy(cam.position); see.rotation.y = (-a.yaw * Math.PI) / 180 /* as the visitor turns their head */; see.updateMatrixWorld(); looks = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(see.projectionMatrix, see.matrixWorldInverse)) }
      const meets = (o: THREE.Object3D) => { if (!looks) return true; let is = false; o.updateWorldMatrix(true, true); o.traverse((n) => { if (!is && (n as THREE.Mesh).isMesh) is = !n.frustumCulled || looks!.intersectsObject(n) }); return is }
      const known = new Map<THREE.Material, boolean>(), todo = all.filter(([, o]) => !a.made.has(o!) && !this.lies(o!, known) && meets(o!)); if (!todo.length) return true
      await Promise.all([...new Set(todo.map(([root]) => root!))].map((root) => this.gl.compileAsync(root, cam, this.scene)))
      let begun = 0, room = 7, sent = 0; for (const way of todo) { a.made.add(way[1]!)
        let corners = 0; way[1]!.traverse((o) => { const g = (o as THREE.Mesh).geometry; if (g && !onChip(g)) corners += g.attributes.position?.count ?? 0 })
        if (performance.now() - begun > room || (sent && sent + corners > PORTION * times())) { const t = performance.now(); await this.trial(); begun = performance.now(); room = Math.min(bit(25), Math.max(7, (begun - t) * (crawling() ? 1 : 0.25))); sent = 0 } sent += corners; if (this.dead || this.shot || !this.aimed) return false
        const was: [THREE.Object3D, boolean, boolean][] = [], put = (o: THREE.Object3D, v: boolean) => { was.push([o, o.visible, o.frustumCulled]); o.visible = v }
        for (const o of this.scene.children) put(o, o === way[0] || way[0].parent === o); for (const o of way[0].children) put(o, o === way[1]); put(way[0], true); way[1].traverse((o) => { put(o, o.visible || o === way[1]); o.frustumCulled = false })
        try { this.gl.setRenderTarget(spot); this.gl.render(this.scene, cam) } finally { this.gl.setRenderTarget(null); for (const [o, v, f] of was.reverse()) { o.visible = v; o.frustumCulled = f } }
      }
    } catch (e) { console.warn('[stone] not rehearsed', e) } finally { spot.dispose() }
    return true
  }
  /** Whether a thing lies on the graphics chip as it is drawn: its shape, the program of its stone and every picture that takes. Three.js listens for the end of a shape from the moment it has sent it there. */
  private lies(thing: THREE.Object3D, known: Map<THREE.Material, boolean>) {
    const of = (x: unknown) => this.gl.properties.get(x) as { currentProgram?: unknown; __webglTexture?: unknown; __version?: number }, sent = (v: unknown): boolean => (Array.isArray(v) ? v.every(sent) : !(v as THREE.Texture | null)?.isTexture || (v as { isRenderTargetTexture?: boolean }).isRenderTargetTexture || !(v as THREE.Texture).version || (!!of(v).__webglTexture && of(v).__version === (v as THREE.Texture).version))
    const ready = (m: THREE.Material) => { let k = known.get(m); if (k === undefined) { const p = of(m).currentProgram as { getUniforms(): { map: Record<string, unknown> } } | undefined, takes = p?.getUniforms().map, u = (m as THREE.ShaderMaterial).uniforms; known.set(m, (k = !!takes && Object.entries(u ?? m).every(([n, v]) => !(n in takes) /* the chip never gets what the program does not read */ || sent(u ? (v as THREE.IUniform).value : v)))) } return k }
    let all = true; thing.traverse((o) => { const m = o as THREE.Mesh; if (all && m.isMesh) all = onChip(m.geometry) && [m.material].flat().every(ready) }); return all
  }
  /** Whether the eyes may open after a jump, which was made ready before: at its best within a blink, whole soon after, and never later than that. */
  opens(waited: number) { return waited > DARK || (waited > BLINK ? !this.lacking(get().zone) && !this.bare(get().zone) : this.whole) }
  /** Whether its near copy is wanted: behind a wall, only once a few steps lead to where the work shows. */
  private close(q: Placed) { return !this.about || this.about.close.has(q.slot.zone) }
  private waker = new Waker()
  /** Brings up what is missing of rooms that are left out of the picture, before they show. */
  private readied = new Waker()
  /** Off, everything that has come stays on the graphics chip: for measuring. */
  sparing = true
  /** What nobody can come to see soon leaves the graphics chip, and is back before it can be seen. Nothing in view, nor within a run of it, is touched. */
  private keep() {
    const p = this.camera.position, now = performance.now(), [x, z, t] = this.aboutAt
    if (now - t > 1500 || Math.hypot(p.x - x, p.z - z) > 2) {
      this.aboutAt = [p.x, p.z, now]; const far = p.y > ALOFT || this.film.aerial || !!this.rig || !!this.shot || !this.stocked || !this.sparing || !this.sight?.knows(p.x, p.y, p.z), here = this.seen(get().zone), more = [...(this.aimed?.sees ?? []), ...(this.flight ? this.seen(this.flight) : []), ...(this.film.playing ? this.filmed() : [])]
      const round = (m: number) => { const s = this.sight?.around(p.x, p.z, m); return s && new Set([...s, ...here, ...more]) }, sets = far ? [] : [REACH.close, REACH.stone, REACH.works, REACH.fine, REACH.stone + 12, REACH.works + 12, REACH.fine + 12].map(round)
      this.about = sets.length && sets.every(Boolean) ? (([close, stone, works, fine, stay, stayWorks, stayFine]) => ({ close, stone, works, fine, stay, stayWorks, stayFine }))(sets as Set<string>[]) : undefined; this.hung = false
      if (this.stocked && this.post.shut > 0) for (const z of here) this.shownAt.set(z, now)
      if (!this.shot) this.tidy()
      if (this.stocked) this.rooms.follow(3, this.pull.signal) // whoever fetches only what is near begins again as they walk
    }
    if (this.waker.busy) this.waker.step(this.gl); else this.readied.step(this.gl, 1)
    if (!this.shot) for (const l of this.lits.values()) if (l.asleep && (!this.about || this.about.fine.has(l.id)) && l.rouse(this.gl)) break // one room after another
  }
  /** What the film shows in its next twelve seconds. */
  private filmed() { const p = new THREE.Vector3(), l = new THREE.Vector3(), s = new Set<P.ZoneId>(); for (let k = 0; k <= 12; k++) { this.film.at(this.film.t + k, p, l); const under = P.zoneUnder(p.x, p.z, p.y); const a = this.sight?.around(p.x, p.z, 4); for (const z of p.y > ALOFT ? OPEN : a ? EVERY.filter((q) => a.has(q)) : P.SEES[under]) s.add(z); s.add(under) } return s }
  /** When each room last showed: its works stay for whoever jumps back, but where page and chip share little memory. */
  private shownAt = new Map<P.ZoneId, number>()
  private tidy() {
    const lately = (z: P.ZoneId) => !this.touch && this.tier !== 'low' && performance.now() - (this.shownAt.get(z) ?? -1e9) < LATELY[this.tier]
    const a = this.about, p = this.camera.position; this.bared()
    for (const c of this.chunks) { const id = roomOf(c.zone); if (!(id in P.SEES)) continue; const all = () => c.mesh.children.flatMap((m) => (m.userData.all as THREE.BufferGeometry[] | undefined) ?? [(m as THREE.Mesh).geometry])
      if (!a || a.stone.has(id)) { if (c.asleep) { c.asleep = false; this.waker.add(c.mesh.children.filter(inUse).map((m) => (m as THREE.Mesh).geometry)) } } else if (!a.stay.has(id)) { c.asleep = true; const l = all(); this.waker.drop(l); for (const g of l) g.dispose() } }
    for (const l of this.lits.values()) if (a && !a.fine.has(l.id) && !a.stayFine.has(l.id)) l.rest() // those that are wanted again come back a little in each picture (keep)
    const wide = this.grade.near * 1.5, now = performance.now(); for (const q of this.placed.values()) if (q.near && q.state !== 3 && this.inspect?.piece !== q && now - q.used > 12000 && (!this.close(q) || Math.hypot(q.slot.x - p.x, q.slot.z - p.z) > wide)) { if (q.full) this.free(q.full); this.free(q.near); q.near = q.full = null; q.state = 1; if (q.far) q.far.visible = true }
    if (a) for (const q of this.placed.values()) if (q.far && q.state !== 3 && this.inspect?.piece !== q && !lately(q.slot.zone) && (!a.stayWorks.has(q.slot.zone) || this.off(q) > SIGHT + 40)) { for (const o of [q.far, q.near, q.full]) if (o) this.free(o); q.far = q.near = q.full = null; q.state = 0; this.settleCopy(q) }
  }
  private stream() {
    this.keep()
    const most = this.post.fade <= 0 || this.dark ? 6 : 2 // behind closed eyes there is nothing to disturb
    if (this.busy >= most || !this.placed.size) return
    const may = (q: Placed, lod: 'far' | 'near') => begins(this.rooms.here([this.urlOf(q, lod)]), this.busy, this.due[lod === 'far' ? 'far' : 'fine'], most)
    const first = this.awaiting, still = !!this.aimed && !this.aimed.tested // somebody waits for another place: the line is its own, but for what is here already and what they stand right before; and its works are made before the near copies where they still are, which stood in front of them, two at a time, for a quarter of a minute
    if (most === 2 && !first && !still && this.due.fine < most) this.streamFull()
    if (this.busy >= most) return
    const e = this.camera.position, zone = get().zone, sees = this.seen(zone), T = this.grade, now = performance.now()
    let best: Placed | null = null, bs = 1e9, want: 'far' | 'near' = 'far', nearCount = 0, oldest: Placed | null = null
    for (const q of this.placed.values()) {
      const d = Math.hypot(q.slot.x - e.x, q.slot.z - e.z), room = sees.includes(q.slot.zone)
      if (q.near) { nearCount++; if (d < T.near * 1.5 && this.tall(q, d) > TALL.near * 0.7 && this.close(q)) q.used = now; else if (!oldest || q.used < oldest.used) oldest = q }
      if (q.state === 3 || now - q.lost < LOST) continue
      if (!q.far) { if (!this.near(q) || (first && !this.aimed!.sees.includes(q.slot.zone) && !this.rooms.here([this.urlOf(q, 'far')]))) continue; const s = (this.aimed?.sees.includes(q.slot.zone) ? this.off(q) : d + (room ? 0 : 200)) + 60; if (s < bs && may(q, 'far')) { bs = s; best = q; want = 'far' } }
      else if (!q.near && (!(first || still) || d < 3 || this.inspect?.piece === q || (!still && this.rooms.here([this.urlOf(q, 'near')]))) && ((d < T.near && this.tall(q, d) > TALL.near && this.close(q)) || this.inspect?.piece === q)) { if (d < bs && may(q, 'near')) { bs = d; best = q; want = 'near' } }
    }
    if (oldest && nearCount > (this.tier === 'high' ? 30 : 18)) { if (oldest.full) { this.free(oldest.full); oldest.full = null } this.free(oldest.near!); oldest.near = null; if (oldest.far) oldest.far.visible = true; oldest.state = 1 }
    if (best) void this.fetchPiece(best, want)
  }

  /** How tall a work stands on the screen, in the picture's own pixels. */
  private tall(q: Placed, d: number) { return (q.piece.height / Math.max(0.3, d - q.radius)) * (this.canvas.height / (2 * Math.tan((this.camera.fov * Math.PI) / 360))) }
  /** Which pieces have every triangle and the scanner's own pictures on file, and what each weighs. */
  fullSize: Record<string, number> = {}
  /** Anywhere near the visitor a work is the whole scan, every triangle of it; the lighter copies only stand where they cannot be told from it. */
  private streamFull() {
    const T = this.grade, e = this.camera.position, held = [...this.placed.values()].filter((q) => q.full); if (!T.full) return
    let best: Placed | null = null, bd = 1e9
    for (const q of this.placed.values()) { const d = Math.hypot(q.slot.x - e.x, q.slot.z - e.z), size = this.fullSize[q.piece.model.split('/').pop()!], open = this.inspect?.piece === q; if (q.full) { if ((d < T.full * 1.6 && this.tall(q, d) > TALL.full * 0.7) || open) q.used = performance.now(); continue } if (!size || q.state !== 2 || performance.now() - q.lost < LOST) continue; if ((open || (d < T.full && this.tall(q, d) > TALL.full)) && d < bd) { bd = open ? 0 : d; best = q } }
    const spare = held.filter((q) => this.inspect?.piece !== q && performance.now() - q.used > 1500).sort((a, b) => a.used - b.used)
    for (const q of spare.slice(0, Math.max(0, held.length + (best ? 1 : 0) - T.keep, spare.length - REST[this.tier]))) { this.free(q.full!); q.full = null; if (q.near) q.near.visible = true }
    if (best && held.length - spare.length < T.keep + (this.inspect ? 1 : 0)) void this.fetchPiece(best, 'full')
  }
  private urlOf(q: Placed, lod: 'far' | 'near' | 'full') { const m = q.piece.model; return m.endsWith('.glb') ? m : `${m}${lod === 'near' ? '' : '.' + lod}.glb` }
  /** The sculptures' files by room, fetched ahead of the visitor. */
  private rooms!: Rooms
  /** Works that came after the picture opened: they come in slowly, drawn over what stands behind them. */
  private rising = new Map<Placed, number>()
  private rise() {
    for (const [q, t] of this.rising) {
      const k = Math.min(1, (performance.now() - t) / FADE), over = k < 1 && this.placed.get(q.piece.id) === q && !!q.far
      q.far?.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined; if (!m) return; m.transparent = over; m.blending = over ? THREE.CustomBlending : THREE.NormalBlending; m.blendSrc = over ? THREE.ConstantAlphaFactor : THREE.SrcAlphaFactor; m.blendDst = over ? THREE.OneMinusConstantAlphaFactor : THREE.OneMinusSrcAlphaFactor; m.blendAlpha = over ? k * k * (3 - 2 * k) : 0 })
      if (!over) this.rising.delete(q)
    }
  }
  private byRoom() { const r = new Rooms({ low: 60e6, medium: 220e6, high: 380e6 }[this.tier], (id) => this.hops(id), (u, signal) => bytes(u, { signal, hangs: HANGS, queued: stuck(line.speed) }), undefined, (u) => Home.packed(u) && flowing.has(u)); if (this.touch) r.sparing(); return r }
  private ringAt: [string, Ring] = ['', () => 3]
  /** The place of each room's first steps in the order that serves every jump; worked out once, when the rooms are listed. */
  private level: Map<string, number> | undefined
  private levels() {
    const needs = new Map<string, string[]>(P.ZONES.filter((z) => z.id !== 'cleft').map((z) => [z.id, awaited(this.sight, z.arrive[0], z.arrive[1], z.id, P.SEES, P.groundY(z.arrive[0], z.arrive[1], z.floor ?? 0)).flatMap((q) => [stands(q), works(q)])]))
    this.level = new Map(levelled(needs, (s) => this.rooms.owing(s).reduce((n, u) => n + this.weighs(u), 0)).map((s, k) => [s, k]))
  }
  /** A line that is paid for by the byte, or a very thin one: only what is near is fetched ahead. */
  private get thin() { const c = (navigator as { connection?: { saveData?: boolean; effectiveType?: string } }).connection; return !!c?.saveData || /2g/.test(c?.effectiveType ?? '') }
  private onward = new Onward()
  /** How near a room is: 0 the visitor's own, 1 those in sight of it, then by distance to its nearest work. */
  private hops(id: string): number {
    if (id === TOUCH) return this.rooms.owing(stands('court')).length ? this.hops(stands('court')) + 1e-7 : -2 // behind the court's stone, then before all else: nobody shall wait at the edge of the first part
    const e = this.visitor.pos; const here = this.flight || get().zone, to = this.flight && P.ZONES.find((q) => q.id === here)!.arrive, k = `${here} ${Math.floor(e.x)} ${Math.floor(e.z)}`; if (this.ringAt[0] !== k) this.ringAt = [k, rings(this.sight, to ? to[0] : e.x, to ? to[1] : e.z, here, P.SEES)]
    if (this.thin && this.ringAt[1](id.replace(/[:~]$/, '') as P.ZoneId) > 2) return NEVER
    const metres = (z: P.ZoneId, step: string) => { const [x, y] = P.ZONES.find((q) => q.id === z)!.arrive; let d = step === works(z) ? 9e3 : Math.hypot(x - e.x, y - e.z); for (const q of this.placed.values()) if (q.slot.zone === z) d = Math.min(d, Math.hypot(q.slot.x - e.x, q.slot.z - e.z)); return d }, left = (step: string) => this.rooms.owing(step).reduce((n, u) => n + this.weighs(u), 0)
    return missed(id, here, this.onward.from(this.sight, to ? to[0] : e.x, to ? to[1] : e.z, to ? this.floorAt(here) : P.groundY(e.x, e.z, e.y)), metres, left) ?? ahead(id, this.ringAt[1], metres, left, this.level)
  }
  /** Someone saving data, or a small device, is given the near copies as they walk. */
  private get frugal() { return this.tier === 'low' || !!(navigator as { connection?: { saveData?: boolean } }).connection?.saveData }
  private listRooms() {
    const first = new Map<P.ZoneId, string[]>(), second = new Map<P.ZoneId, string[]>(), then = new Map<P.ZoneId, string[]>(), add = (m: typeof first, id: P.ZoneId, f: string[]) => m.set(id, [...(m.get(id) ?? []), ...f])
    for (const [id, l] of this.late) add(first, id, l.files)
    for (const l of this.lits.values()) { add(first, l.id as P.ZoneId, l.files); add(then, l.id as P.ZoneId, l.fine) }
    for (const q of this.placed.values()) { add(second, q.slot.zone, [this.urlOf(q, 'far')]); if (!this.frugal) add(then, q.slot.zone, [this.urlOf(q, 'near')]) }
    for (const s of P.STATIONS) if (this.makers[s.id]) add(second, s.zone, MADE[s.id] ?? [])
    this.rooms.set([...(this.visitor.part ? [{ id: TOUCH, files: [TOUCH] }] : []), ...[...first].map(([id, f]) => ({ id: stands(id), files: [...new Set(f)] })), ...[...second].map(([id, f]) => ({ id: works(id), files: [...new Set(f)] })), ...[...then].map(([id, f]) => ({ id, files: [...new Set(f)] }))])
  }
  /** The works that can be seen before one has gone far from the cleft, and those a visitor who skips the flight is set down before. */
  private outset() { const [x, z] = CLEFT.arrive, [u, w] = COURT.arrive; return [...this.placed.values()].filter((q) => this.begin.includes(q.slot.zone) && (Math.hypot(q.slot.x - x, q.slot.z - z) < SIGHT + 45 || expected(q.slot.zone, Math.hypot(q.slot.x - u, q.slot.z - w), 'court'))) }
  private async download() {
    this.listRooms(); const works = (own: boolean) => this.outset().filter((q) => (q.slot.zone === 'cleft') === own).map((q) => this.urlOf(q, 'far'))
    this.foremost = [...this.needs('cleft'), ...works(true)]; const others = [...this.begin.flatMap((id) => this.needs(id)), ...works(false)]
    if (!this.hurried) await this.rooms.bring([...this.foremost, ...others], undefined, undefined, this.rush.signal)
    if (this.hurried) await this.rooms.bring(this.foremost)
    if (!this.frugal) setTimeout(() => { if (!this.dead && !this.panelled) for (const k of [4, 5, 6, 7]) void bytes(`/world/carve${k}.webp`).catch(() => {}) }, this.hurried ? 60000 : 4000) // on this device before anybody walks there
  }
  private stocked = false
  /** What a room's file weighs on the line, in millions of bytes; a far work, which the list does not name, as the middling one does. */
  private weighs(u: string) { const f = u.slice(7), z = this.sizes ??= new Map(Object.values(this.man.rooms ?? {}).flatMap((r) => r.files.map((q) => [q.file, (q.bytes / 1e6) * (q.file.endsWith('.glb') ? 0.45 : 1)] as const))); return u === TOUCH ? 6 : z.get(f) ?? 0.13 }
  /** The rest of what can be met is here: unpacked by the helper, so that no picture waits for it. */
  private joining = false
  private async join() {
    this.joining = true
    try { const b = await this.rooms.take(TOUCH), u = await this.helper?.renew(b); const all = u ? colliderOf(u) : await openCollider(b); if (this.dead) return; this.visitor.complete(all); this.rooms.spent([TOUCH]); performance.mark('stone:all of it can be met') } catch (e) { console.warn('[stone] the rest of the walls is not here yet', e); setTimeout(() => (this.joining = false), 3000) }
  }
  private sizes?: Map<string, number>
  /** The bar of a room that is waited for in the dark. */
  private wait = new Bar()
  /** What is still to come of the rooms that show from the Court, or of those that show from a room one stands in. */
  private owed(at?: P.ZoneId) { return (at ? this.needed(at) : shown(this.sight, COURT, ONWARD, P.SEES)).flatMap((z) => [stands(z), works(z)].flatMap((s) => this.rooms.owing(s))) }
  /** Whether the arrival from the air can be shown at once: it looks down on seven rooms, and they all stand. */
  get aired() { return this.nearing && this.airworthy() }
  /** Whether all that takes is here within some seconds: on a slow line it is a minute away when the doors open. */
  get nearing() { const left = BACKDROP.flatMap((z) => this.rooms.owing(stands(z))).reduce((n, u) => n + this.weighs(u), 0); return left <= 0 || left / (line.speed || 2) <= LONGEST }
  /** On a slow line the doors wait a little until the rooms beyond the Court can keep ahead of whoever runs there at once. */
  private async abreast() {
    this.doors = performance.now() + held(this.owed().reduce((n, u) => n + this.weighs(u), 0), line.speed) * 1000
    performance.mark('stone:the wait', { detail: { speed: line.speed, had: line.had, seconds: (this.doors - performance.now()) / 1000 } })
    while (!this.dead && performance.now() < this.doors && this.owed().length) await new Promise((k) => setTimeout(k, 100))
    this.doors = performance.now()
  }
  /** Whether all that can be seen from here stands at its best for where it is seen from. A jump stays dark until it does. */
  private askedAt = -1e9
  private shutAt = 0
  /** Whether all that shows from high up stands: else one goes by a plain cut, and not through the air. */
  get skyward() { return OPEN.every((z) => !this.late.has(z) && (this.lits.get(z)?.ready ?? true)) }
  /** Whether every work that shows on the way through the air from here to there is up as well. */
  clear(a: { x: number; z: number }, b: { x: number; z: number }) {
    const dx = b.x - a.x, dz = b.z - a.z, n = dx * dx + dz * dz || 1
    return this.skyward && [...this.placed.values()].every((q) => { if (q.far || !OPEN.includes(q.slot.zone) || this.rooms.hopeless(this.urlOf(q, 'far'))) return true; const k = Math.max(0, Math.min(1, ((q.slot.x - a.x) * dx + (q.slot.z - a.z) * dz) / n)); return Math.hypot(q.slot.x - a.x - dx * k, q.slot.z - a.z - dz * k) > DUE * 2 + 5 })
  }
  get whole() {
    if (this.film.playing || this.flight || this.shot) return true
    const e = this.visitor.pos, zone = P.zoneIn(e.x, e.y, e.z), sees = this.waitsFor(zone), near = Math.min(this.grade.near, 14)
    if (this.lacking(zone)) return false
    { const l = this.lits.get(zone); const now = performance.now(); if (now - this.askedAt > 300) this.shutAt = now; this.askedAt = now; if (l && !l.refined && l.fine.length) { void this.refine(zone); if (this.rooms.here(l.fine) || now - this.shutAt < 1000) return false /* on a slow line the finest points of the light follow */ } }
    if (!this.carved && this.needed(zone).includes('frieze')) { void this.panelling(); return false }
    for (const q of this.placed.values()) {
      const d = Math.hypot(q.slot.x - e.x, q.slot.z - e.z); if ((this.sparse && !q.far) || performance.now() - q.lost < LOST || !due(q.slot.zone, d, sees, this.about?.works)) continue
      if (!q.far || (!q.near && q.slot.zone === zone && d < near && this.tall(q, d) > TALL.near && this.close(q))) return false
    }
    return true
  }
  /** Put up everything that stands in the first rooms, at its best for where it is seen from, before the curtain rises. */
  private async furnish(which: (q: Placed) => boolean = () => true) {
    const list = this.outset().filter(which); let i = 0
    const one = async (): Promise<void> => { while (i < list.length && !this.dead) { const q = list[i++]; if (!q.far && q.state !== 3) await this.fetchPiece(q, 'far') } }
    await Promise.all([one(), one(), one()])
  }
  /** Which works have coarser lists of faces on file. */
  private stepped: Record<string, number[]> = {}
  private steps = new Map<string, Promise<Steps | null>>()
  private stepsOf(q: Placed, lod: 'near' | 'full'): Promise<Steps | null> {
    const name = q.piece.model.split('/').pop()!, id = name + '.' + lod; if (!this.stepped[name]) return Promise.resolve(null)
    let p = this.steps.get(id); if (!p) { p = bytes(q.piece.model + (lod === 'full' ? '.full.steps' : '.steps'), this.asking).then(unpackSteps).catch(() => null); this.steps.set(id, p); void p.then((x) => { if (!x) this.steps.delete(id) }) } return p
  }
  /** Only where page and chip share their memory: the scans' pictures are packed (packer.ts). */
  private packer: Packer | null = null
  private async fetchPiece(q: Placed, lod: 'far' | 'near' | 'full') {
    const prev = q.state, url = this.urlOf(q, lod), kind = lod === 'far' ? 'far' : 'fine'; let waits = lod === 'full' || !this.rooms.here([url]); if (waits) this.due[kind]++; else this.busy++; q.state = 3
    const came = (b: ArrayBuffer) => { if (waits) { waits = false; this.due[kind]--; this.busy++ } return this.loader.parseAsync(b, url.slice(0, url.lastIndexOf('/') + 1)) }
    try {
      const [{ scene }, steps] = await Promise.all([(lod === 'full' ? bytes(url, this.asking) : this.rooms.take(url)).then(came), lod === 'far' ? null : this.stepsOf(q, lod)]); if (lod !== 'full') this.rooms.used(url)
      if (this.dead || this.placed.get(q.piece.id) !== q) return
      const bb = new THREE.Box3(), maps = new Set<THREE.Texture>()
      scene.updateMatrixWorld(true)
      const meshes: THREE.Mesh[] = []; scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh) })
      const picturesOf = (m: THREE.Mesh) => { const s = m.material as THREE.MeshStandardMaterial; return [s.map, s.normalMap, s.roughnessMap].filter((t) => !!t) }, all = new Set(meshes.flatMap(picturesOf))
      for (const m of meshes) {
        const std = m.material as THREE.MeshStandardMaterial, uv = !!m.geometry.getAttribute('uv')
        if (!m.geometry.getAttribute('color')) { const n = m.geometry.getAttribute('position').count; m.geometry.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(n * 4).fill(255), 4, true)) }
        if (!m.geometry.getAttribute('normal')) m.geometry.computeVertexNormals()
        const u: U = { ...q.uniforms, uMap: { value: std.map }, uNrm: { value: std.normalMap }, uMR: { value: std.roughnessMap }, uHas: { value: new THREE.Vector4(std.map && uv ? 1 : 0, std.normalMap && uv ? 1 : 0, std.roughnessMap && uv ? 1 : 0, q.piece.grey ? 1 : 0) } }
        for (const t of picturesOf(m)) if (!maps.has(t)) { t.anisotropy = lod === 'full' ? 8 : 4; maps.add(t); if (this.packer && lod !== 'far') await this.packer.put(t, [...all].filter((x) => x.source === t.source).length === 1); else { await this.step(true); this.gl.initTexture(t) } } // handed over now, one in a frame, not when it is first drawn
        if (steps) thinned(m, steps, lod as 'near' | 'full')
        std.dispose(); m.material = raw(S.PIECE_VS, S.PIECE_FS, u, { defines: uv ? { USE_UV: '' } : {} }); m.frustumCulled = true
        bb.expandByObject(m); await this.step()
      }
      if (lod !== 'far') handedOver(meshes.flatMap((m) => [m.geometry, ...((m.userData.steps as [number, THREE.BufferGeometry][] | undefined) ?? []).map((q) => q[1])]))
      if (steps && this.rooms.lends) this.steps.delete(`${q.piece.model.split('/').pop()!}.${lod}`) // unpacked now, and a small file
      for (const t of maps) (t.source.data as { close?: () => void } | null)?.close?.() // the chip has them; give the memory back
      await this.gl.compileAsync(scene, this.camera).catch(() => {}) // scans with and without a texture are two programs: neither may be built in the middle of a frame
      if (this.dead || this.placed.get(q.piece.id) !== q) { this.free(scene); return }
      if (lod === 'far') { const h = bb.max.y - bb.min.y, own = q.piece.model.startsWith('/pieces/') && !q.piece.model.endsWith('.glb'); q.radius = Math.min(3, Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) / 2); q.height = own ? h : h || 1; if (!own) { const s = q.piece.height / h; q.radius *= s; scene.position.set(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2) } q.far = scene; q.root.add(scene); if (this.stocked && !this.dark && this.post.fade > 0 && Math.hypot(q.slot.x - this.camera.position.x, q.slot.z - this.camera.position.z) >= DUE - 5) this.rising.set(q, performance.now()); q.foot = own ? footOf(scene, bb, q.piece.height / (q.height || 1), q.piece.turn ?? 0) : null; q.size = own ? { w: bb.max.x - bb.min.x, h, d: bb.max.z - bb.min.z } : undefined; this.style(q); this.refitStand(q); this.settlePosts() }
      else if (lod === 'full') { q.full = scene; q.root.add(scene); scene.updateMatrixWorld(true); if (q.near) q.near.visible = false; if (q.far) q.far.visible = false; q.used = performance.now() }
      else { q.near = scene; q.root.add(scene); scene.updateMatrixWorld(true); if (q.far) q.far.visible = false; q.used = performance.now() }
      q.root.updateMatrixWorld(true)
      q.state = q.near ? 2 : 1
    } catch (e) { console.warn('[stone] piece failed', q.piece.id, e); q.state = prev; q.used = 0; q.lost = performance.now(); if (lod === 'far' && this.rooms.here([url])) q.broke = (q.broke ?? 0) + (e instanceof Vain ? BROKE : 1) }
    finally { if (waits) this.due[kind]--; else this.busy-- }
  }

/** The floor a work's stand takes. */
  floorOf(q: Placed) { const s = q.slot, y0 = P.groundY(s.x, s.z, s.y) - 0.2, y1 = s.y + q.piece.height; return (bedOf(s.id)?.rounds ?? rounds(s, standOf(s, q.radius, q.foot ?? null))).map((o) => ({ ...o, y0, y1 })) }
  obstacles() { return [...this.placed.values()].flatMap((q) => this.floorOf(q)) }

  /** The piece a ray (or the visitor's gaze) lands on. */
  pick(ndc: THREE.Vector2, max = 16): Placed | null {
    const r = new THREE.Raycaster(); r.setFromCamera(ndc, this.camera); let best: Placed | null = null, bd = max; const b = new THREE.Box3(), h = new V()
    const vis = this.seen(get().zone)
    for (const q of this.placed.values()) { if (!vis.includes(q.slot.zone)) continue; const rr = q.radius * 0.9 + 0.05; b.min.set(q.slot.x - rr, q.slot.y - 0.1, q.slot.z - rr); b.max.set(q.slot.x + rr, q.slot.y + q.piece.height, q.slot.z + rr); if (r.ray.intersectBox(b, h)) { const d = h.distanceTo(r.ray.origin); if (d < bd) { bd = d; best = q } } }
    // a great wall panel, or the colossus, answers with the work it was carved after
    if (vis.includes('frieze') && get().zone === 'frieze') { const [w, y0, y1] = P.FRIEZE.panel, ray = new THREE.Ray(), up = new V(0, 1, 0); b.min.set(-w, y0, -0.4); b.max.set(w, y1, 0.4); for (const [i, { at: [x, z], yaw }] of P.PANELS.entries()) { const t = (yaw * Math.PI) / 180; ray.origin.copy(r.ray.origin).sub(h.set(x, 0, z)).applyAxisAngle(up, t); ray.direction.copy(r.ray.direction).applyAxisAngle(up, t); if (ray.intersectBox(b, h)) { const d = h.distanceTo(ray.origin); if (d < bd) { bd = d; best = this.stood(P.RELIEFS[i]) ?? best } } } }
    if (get().zone === 'colossus') { const C = P.COLOSSUS; b.min.set(C.base + 1, C.baseH, C.zc - 5); b.max.set(C.back, C.baseH + C.tall, C.zc + 5); if (r.ray.intersectBox(b, h) && h.distanceTo(r.ray.origin) < Math.min(bd, 14)) best = this.stood(C.of) ?? best }
    return best
  }

  /* -------------------------------------------------------------- things that move */

  /** Demonstrations by station. `makers` is filled by the page; each is fetched when its room comes near. */
  live = new Map<string, Live>()
  makers: Record<string, () => Promise<LiveMaker>> = {}
  /** The page is still fetching them. */
  makersDue = false
  onSound: (cue: string) => void = () => {}
  private liveU = new Map<string, U>()
  private asked = new Set<string>()
  private unmade = new Set<string>()
  private stationUniforms(s: P.Station): U {
    let u = this.liveU.get(s.id); if (u) return u
    const th = Math.PI - (s.yaw * Math.PI) / 180, up = new V(0, 1, 0), pr = this.man.probes[s.id] ?? []
    u = { ...this.u, uMap: { value: null }, uNrm: { value: null }, uMR: { value: null }, uHas: { value: new THREE.Vector4() }, uTint: { value: new V(1, 1, 1) }, uPolish: { value: 0 }, uFade: { value: 1 }, uCube: { value: this.black }, uCubeOn: { value: 0 }, uLampOn: { value: 0 }, uLampP: { value: new V() }, uLampM: { value: new THREE.Matrix4() }, uLampS: { value: this.u.uMapD.value },
      uProbe: { value: [...Array(6)].map((_, i) => { const c = pr[i]; return c ? new THREE.Vector4(c[0], c[2], c[3], c[4]) : new THREE.Vector4() }) }, uProbeT: { value: [...Array(6)].map((_, i) => { const c = pr[i]; return c ? new THREE.Vector4(c[5], c[6], c[7], c[1]) : new THREE.Vector4() }) },
      uKeyDir: { value: new V(...KEY_DIR).applyAxisAngle(up, th) }, uRimDir: { value: new V(...RIM_DIR).applyAxisAngle(up, th) }, uKey: { value: new V() }, uRim: { value: new V() } }
    this.liveU.set(s.id, u); return u
  }
  private kit(s: P.Station): LiveKit {
    const base = this.stationUniforms(s)
    return {
      tier: this.tier,
      surface: (o) => {
        const c = new THREE.Color(o.color ?? '#ffffff'), vs = S.PIECE_VS.replace('/*HEAD*/', () => o.head ?? '').replace('/*BEND*/', () => o.bend ?? '')
        return raw(vs, S.PIECE_FS, { ...base, ...o.uniforms, uMap: { value: o.map ?? null }, uNrm: { value: o.normalMap ?? null }, uHas: { value: new THREE.Vector4(o.map ? 1 : 0, o.normalMap ? 1 : 0, 0, o.color ? 1 : 0) }, uTint: { value: new V(c.r, c.g, c.b) }, uPolish: { value: o.polish ?? 0.08 } }, { defines: o.map || o.normalMap ? { USE_UV: '' } : {} })
      },
      contact: (hx, hz) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), raw(S.CONTACT_VS, S.CONTACT_FS, {}, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })); m.scale.set(hx, 1, hz); m.position.y = 0.004; m.renderOrder = 4; return m },
      load: async (url) => (await this.loader.parseAsync(await this.rooms.take(url), url.slice(0, url.lastIndexOf('/') + 1))).scene,
      sound: (cue) => this.onSound(cue),
    }
  }
  private async bring(s: P.Station) {
    this.asked.add(s.id)
    try {
      const v = await (await this.makers[s.id]())(s, this.kit(s)); if (this.dead) return v.dispose()
      v.root.traverse((o) => { const m = o as THREE.InstancedMesh; if (!m.isMesh) return; const g = m.geometry; if (!g.getAttribute('color') && g.getAttribute('normal')) g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(g.getAttribute('position').count * 4).fill(255), 4, true)); if (m.isInstancedMesh) { const x = m.material as THREE.RawShaderMaterial; x.defines = { ...x.defines, USE_INSTANCING: '' }; x.needsUpdate = true } })
      v.root.position.set(s.x, P.STATION_TOP[s.kind], s.z); v.root.rotation.y = Math.PI - (s.yaw * Math.PI) / 180; v.root.name = 'live-' + s.id; v.root.visible = false; v.root.updateMatrixWorld(true)
      await this.gl.compileAsync(v.root, this.camera, this.scene).catch(() => {}); if (this.dead) return v.dispose()
      this.scene.add(v.root); this.live.set(s.id, v)
    } catch (e) { this.unmade.add(s.id); console.warn('[stone] demonstration failed', s.id, e) }
  }
  private liveStep(dt: number, zone: P.ZoneId) {
    const e = this.camera.position, sees = this.seen(zone), look = this.camera.getWorldDirection(this.lo), to = new Map<P.ZoneId, boolean>(), on = (z: P.ZoneId) => { let k = to.get(z); if (k === undefined) to.set(z, (k = !this.film.aerial && bound(e, look, z, P.LAYOUT.doors))); return k }
    for (const s of P.STATIONS) {
      if (!this.makers[s.id]) continue
      const d = Math.hypot(s.x - e.x, s.z - e.z), v = this.live.get(s.id)
      if (!v) { // chosen on the map, all of them at once; on the way to their door one after another, so that no step falters; else when the room is near and nothing else is on its way
        if (this.asked.has(s.id)) continue
        if (this.flight === s.zone || zone === s.zone) void this.bring(s); else if ((on(s.zone) || (this.busy < 2 && d < 48 && sees.includes(s.zone))) && !this.film.aerial && this.asked.size === this.live.size + this.unmade.size) void this.bring(s)
        continue
      }
      const u = this.liveU.get(s.id)!, k = 2.3 / this.expoAt(s.zone), col = kelvin(4000); (u.uKey.value as THREE.Vector3).set(col.r, col.g, col.b).multiplyScalar(k); (u.uRim.value as THREE.Vector3).set(0.55, 0.72, 1).multiplyScalar(k * 0.2)
      if (v.root.visible) v.update(d < 30 ? dt : 0)
    }
  }

  /** While a game covers the museum it stops drawing; the last picture stays. */
  private held = false
  hold(on: boolean) { this.held = on; this.times.length = 0 }

  /* -------------------------------------------------------------- light */

  setHour(h: Hour) { this.shine(HOURS[h], h) }
  /** Turn to this light: over three seconds, or at once when the clock (or a finger on the dial) moves it a little at a time. */
  shine(to: Light, name: Hour, slow = true) {
    this.to = to = tuned(to, name); if (get().hour !== name) set({ hour: name })
    if (slow) { this.from = this.cur; this.mix = 0; return }
    this.mix = 1; this.applyHour(to, 1); if (Math.abs(to.w[0] - this.cubeW[0]) + Math.abs(to.w[2] - this.cubeW[2]) + Math.abs(to.gold[0] - this.cubeW[1]) / (HOURS.gold.gold[0] || 1) > 0.06) { this.stale = performance.now(); this.hourly = true }
  }
  private to: Light = HOURS.day
  /** The light the reflections were last drawn in, and since when they have been out of date. */
  private cubeW = [1, 0, 0]
  private stale = 0
  /** It was the hour that changed, and not the weather alone. */
  private hourly = false
  /** Rooms out of sight whose reflection still shows the weather there was: drawn anew some steps before they come into sight, for a room that has not been on the chip lately holds up the picture that fetches it. */
  private behind = new Set<P.ZoneId>()
  private applyHour(to: Light, k: number) {
    const e = k * k * (3 - 2 * k), L = (a: number[], b: number[]) => b.map((y, i) => (a[i] ?? 0) + (y - (a[i] ?? 0)) * e), f = this.from
    const c = (this.cur = { w: L(f.w, to.w), sun: L(f.sun, to.sun), gold: L(f.gold, to.gold), sky: L(f.sky, to.sky), fog: L(f.fog, to.fog) })
    if (this.stocked && c.w[2]! > 0) void this.moonUp()
    ;(this.u.uW.value as THREE.Vector3).fromArray(c.w); (this.u.uSunCol.value as THREE.Vector3).fromArray(c.sun); (this.u.uGoldCol.value as THREE.Vector3).fromArray(c.gold); (this.u.uSky.value as THREE.Vector3).fromArray(c.sky); (this.u.uSkyK.value as THREE.Vector3).fromArray(c.fog); this.u.uHaze.value = c.fog[3]; (this.u.uLampCol.value as THREE.Vector3).copy(FLAME).multiplyScalar(1 + 1.2 * c.w[0] + 0.8 * c.w[1]); this.cloud(); this.gloom(); this.haze = this.u.uHaze.value as number
  }
  /** The haze of the hour and the weather, before what is set for a room. */
  private haze = 0
  private lights: Lights | null = null
  /** Cloud takes the sun away and spreads part of it over the whole sky. */
  private cloud() {
    const rain = this.u.uCloudy.value as number, k = Math.max(rain, this.cur.fog[4] ?? 0) /* cloud that is set without rain */; if (this.u.uCloud) this.u.uCloud.value = k; if (k <= 0) return; const sun = this.u.uSunCol.value as THREE.Vector3, gold = this.u.uGoldCol.value as THREE.Vector3, sky = this.u.uSky.value as THREE.Vector3
    const l = 0.3 * sky.x + 0.55 * sky.y + 0.15 * sky.z + 0.1 * (0.3 * (sun.x + gold.x) + 0.55 * (sun.y + gold.y) + 0.15 * (sun.z + gold.z)); sky.lerp(new V(l * 0.95, l, l * 1.08), k); sun.multiplyScalar(1 - 0.96 * k * (1 - (this.u.uW.value as THREE.Vector3).z)) /* by night the ground stays as bright as the moon made it, only softly lit (shaders.ts, veiled) */; gold.multiplyScalar(1 - 0.96 * k); this.u.uHaze.value = (this.u.uHaze.value as number) * (1 + 7 * rain)
  }
  /** What the storm does to the light: the cloud is darker, the air full of water, and for the moment of a flash the lightning shines from where the hour's own light stands. */
  private gloom() {
    const s = this.u.uStorm.value as THREE.Vector4; if (s.x <= 0 && s.w <= 0) return
    ;(this.u.uSky.value as THREE.Vector3).multiply(FLASH.set(1 - 0.08 * s.x, 1, 1 + 0.12 * s.x)); (this.u.uSunCol.value as THREE.Vector3).multiplyScalar(1 - 0.6 * s.x * (1 - (this.u.uW.value as THREE.Vector3).z)); (this.u.uGoldCol.value as THREE.Vector3).multiplyScalar(1 - 0.6 * s.x); this.u.uHaze.value = (this.u.uHaze.value as number) * (1 + 1.3 * s.x + 0.7 * s.w)
  }
  private flash(dt: number, still: boolean) {
    this.storm!.dim = 2.3 / this.expoAt('court'); const w = this.u.uW.value as THREE.Vector3, low = w.y > 0.5, [x, , z] = low ? P.SUN_GOLD : P.SUN_DAY, f = this.storm!.update(dt, this.rain!.storm, still, Math.atan2(x, -z), this.stale > 0 || this.cubeJobs.length > 0 || !this.drenched.full), s = this.u.uStorm.value as THREE.Vector4; if (!f && !this.struck) return
    this.applyHour(this.to, this.mix); this.struck = !!f; s.z = 0; this.u.uFlare.value = 0; if (!f) return
    // as bright beside the hour's own light as the eye is used to: by night a fraction of what it takes by day, so that no picture goes white
    const k = (1 - 0.5 * w.z) / this.expoAt('court'), sun = (low ? this.u.uGoldCol : this.u.uSunCol).value as THREE.Vector3, sky = this.u.uSky.value as THREE.Vector3; const calm = sun.y; sun.add(FLASH.set(0.80, 0.90, 1.08).multiplyScalar(5.6 * f.straight * k)); this.u.uFlare.value = 1 - calm / Math.max(sun.y, 1e-9); sky.add(FLASH.set(0.60, 0.72, 0.96).multiplyScalar(f.sky * k)); s.z = 3.2 * f.sky * k
  }
  /** The visitor's lamp, held out to the right so that carving throws its relief. */
  private torch(dt: number, on: boolean) {
    this.held2 += ((on ? 1 : 0) - this.held2) * (1 - Math.exp(-dt * 6)); const t = this.u.uTorch.value as THREE.Vector4; if (this.held2 < 0.004) { t.w = 0; return }
    const e = this.camera.matrixWorld.elements, p = this.camera.position, time = this.u.uTime.value as number; t.set(p.x + e[0] * 0.75 - e[8] * 0.3, p.y - 0.05, p.z + e[2] * 0.75 - e[10] * 0.3, this.held2 * Math.min(1, 8 / Math.max(0.05, this.expo)) * (0.97 + 0.03 * Math.sin(time * 9 + 2 * Math.sin(time * 3.7))))
  }
  private redoCubes(z: P.ZoneId, weather = false) { this.stale = 0; this.hourly = false; this.behind.clear(); this.cubeW = [this.cur.w[0], this.cur.gold[0] / (HOURS.gold.gold[0] || 1), this.cur.w[2]]; const left = new Set(this.cubeJobs.map((j) => j[0])), near = weather ? this.seen(z) : null; this.cubeJobs.length = 0; const to = this.aimed?.zone; for (const k of new Set([z, ...(to ? [to] : []), ...(Object.keys(CUBES) as P.ZoneId[])])) if (CUBES[k]) { if (near && k !== z && !near.includes(k) && !left.has(k) && this.cubes.has(k)) this.behind.add(k); else this.queueCube(k) } }
  /** The rooms to draw. The visitor's own room stays what it is: flying over the rim is not visiting it. */
  private frustum = new THREE.Frustum()
  private seenP = new THREE.Matrix4()
  private vp2 = new THREE.Matrix4()
  private box = new THREE.Box3()
  private lo = new V()
  private poolBox = new THREE.Box3()
  private hi = new V()
  seen(z = get().zone): P.ZoneId[] {
    const p = this.camera.position, away = z !== get().zone, [x, w] = away ? P.ZONES.find((q) => q.id === z)!.arrive : [p.x, p.z]
    if (!away && p.y > ALOFT && !this.sight?.knows(p.x, p.y, p.z)) return EVERY
    const k = `${z} ${Math.floor(x)} ${Math.floor(w)}`; if (this.seenAt[0] === k) return this.seenAt[1]
    const s = this.sight?.around(x, w, 4), l = s ? EVERY.filter((q) => q === z || s.has(q)) : EVERY; this.seenAt = [k, l]; return l
  }
  private seenAt: [string, P.ZoneId[]] = ['', []]
  private expoFor(zone: P.ZoneId, z: number) { return zone === 'cleft' ? THREE.MathUtils.lerp(this.expoAt(zone), this.expoAt('rim'), THREE.MathUtils.smoothstep(z, 118, 134)) : this.expoAt(zone) }
  private way = [new THREE.Vector3(), new THREE.Vector3()]
  /** The film knows where it is going: its exposure opens on the way to a door, not after it, or every doorway would be a blackout. */
  private filmExpo() {
    const [p, l] = this.way; let s = 0; const n = 9
    for (let i = 0; i < n; i++) { this.film.at(this.film.t - 0.5 + i * 0.35, p, l); const up = THREE.MathUtils.smoothstep(p.y, 9, 19); s += Math.log(this.expoFor(P.zoneUnder(p.x, p.z, p.y), p.z)) * (1 - up) + Math.log(this.expoAt('rim')) * up }
    return Math.exp(s / n)
  }
  private expoAt(z: P.ZoneId) { const e = EXPO[z], w = this.cur.w; return Math.exp(Math.log(e[0]) * w[0] + Math.log(e[1]) * w[1] + Math.log(e[2]) * w[2]) } // an eye adapts by multiplying

  /** Rooms whose own light has come since what they mirror was drawn. */
  private dull = new Set<string>()
  /** Whether what this room mirrors has not been drawn in its light yet, and will be in a moment: its floor is flat grey until then. */
  private bleak(z?: P.ZoneId) { return !!z && (this.dull.has(z) || this.stoneU.get(z)?.uCubeOn?.value === 0) && this.cubeJobs.some((j) => j[0] === z) }
  private queueCube(z: P.ZoneId) { for (let f = 0; f < 6; f++) this.cubeJobs.push([z, f]) }
  /** Reflections for polished stone: one face of one room per frame, only when the hour has changed. */
  private cubeStep() {
    if (this.struck) return // no reflection keeps the light of a flash
    if (waited()) return // somebody has just asked for something: this frame is theirs
    if (this.behind.size && !this.cubeJobs.length) { const p = this.camera.position, soon = this.sight?.around(p.x, p.z, AHEAD); for (const k of [...this.behind]) if (!soon || soon.has(k) || this.aimed?.sees.includes(k)) { this.behind.delete(k); this.queueCube(k) } } // some steps before it can be seen, or while a jump to it waits
    // what the floor mirrors where somebody is about to stand, or waits to walk on, comes before that of any other room
    const soon = this.aimed ? [this.aimed.zone] : this.ahead, next = Math.max(0, this.cubeJobs.findIndex((j) => soon.includes(j[0]))), job = this.cubeJobs.splice(next, 1)[0]; if (!job) return
    const [z, f] = job, c = CUBES[z]!, size = this.grade.cube; let rt = this.cubes.get(z)
    if (!rt) { rt = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); this.cubes.set(z, rt) }
    const cam = new THREE.PerspectiveCamera(-90, 1, 0.1, 9000), D = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]][f], UP = [[0, 1, 0], [0, 1, 0], [0, 0, -1], [0, 0, 1], [0, 1, 0], [0, 1, 0]][f]
    cam.up.set(UP[0], UP[1], UP[2]); cam.position.set(c.at[0], c.at[1], c.at[2]); cam.lookAt(c.at[0] + D[0], c.at[1] + D[1], c.at[2] + D[2]); cam.updateMatrixWorld()
    // nothing may read a reflection while it is drawn: not the walls, the works, the demonstrations, nor the water
    this.show(z, cam)
    // what stands free in the room would be read as if it lay on the walls: far too large, and under the floor it stands on
    for (const q of this.placed.values()) q.root.visible = false; for (const m of [this.stands, ...this.standsBy]) if (m) m.visible = false
    const st = [...this.stoneU.values(), ...[...this.placed.values()].map((q) => q.uniforms), ...this.liveU.values(), ...this.water.map((w) => w.u)], on = st.map((u) => [u.uCube.value, u.uCubeOn?.value]); for (const u of st) { u.uCube.value = this.black; if (u.uCubeOn) u.uCubeOn.value = 0 } this.extras(false)
    const w = this.moon.uniforms.uMoonW.value, was = w.x; w.x = 0 // polished stone mirrors the night's own glow, as it always did
    rt.texture.generateMipmaps = f === 5; this.gl.setRenderTarget(rt, f); const face_ = () => this.gl.render(this.scene, cam); if (this.clouds) this.clouds.without(face_); else face_(); this.gl.setRenderTarget(null); w.x = was; for (const m of [this.stands, ...this.standsBy]) if (m) m.visible = true
    this.extras(true); st.forEach((u, i) => { u.uCube.value = on[i][0]; if (u.uCubeOn) u.uCubeOn.value = on[i][1] })
    if (f === 5) { this.dull.delete(z); for (const s of P.STATIONS) { const l = s.zone === z && this.makers[s.id] ? this.stationUniforms(s) : null; if (l) { l.uCube.value = rt.texture; l.uCubeOn.value = 1 } } const u = this.stoneU.get(z); if (u) { u.uCube.value = rt.texture; u.uCubeOn.value = 1 } for (const q of this.placed.values()) if (q.slot.zone === z) { q.uniforms.uCube.value = rt.texture; q.uniforms.uCubeOn.value = 1; q.root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { const x = (m.material as THREE.RawShaderMaterial).uniforms; x.uCube = q.uniforms.uCube; x.uCubeOn = q.uniforms.uCubeOn } }) } for (const w of this.water) if (w.zones.includes(z)) w.u.uCube.value = rt.texture }
  }
  /** Rain and birds that were there before a reflection was drawn: only they come back after it, not rain in clear weather or birds that have left. */
  private out = new Set<THREE.Object3D>()
  private extras(v: boolean) { for (const o of this.scene.children) if (['shafts', 'flames', 'alight', 'dust', 'rain', 'mist', 'drops', 'prints', 'life', 'marks', 'cloth'].includes(o.name)) { if (o.name !== 'rain' && o.name !== 'life') o.visible = v; else if (!v) { if (o.visible) this.out.add(o); o.visible = false } else if (this.out.delete(o)) o.visible = true } for (const w of this.water) if (!v) w.mesh.visible = false }

  private sight?: Sight
  /** Whether the walls are drawn first, for their depth alone, so that no point is lit for nothing; and whether for the water's picture as well, where drawing the nearest first does better. */
  first = true
  /** The same for the open country, as seen from the Rim and from the air; off for measuring. */
  openFirst = true
  farOnce = true
  twice = false
  /** Its light is still on the way, and its corners have none. */
  private unlit(c: Chunk) { return !!this.man.chunks[c.zone].corners && !this.lits.get(roomOf(c.zone))?.ready && !c.source.getAttribute('_light') }
  /** Rooms the eye can reach from `zone`; everything else is not submitted at all. */
  /** Whether rooms wholly behind walls are left out of the visitor's own picture. */
  /** Proved by scripts/look/veiled.mjs: through a hair of a joint a single point of the stone behind may be missing, never more than three and never two that touch. */
  walled = true
  /** From how many metres round the eye a room must be out of sight to be left out. */
  reserve = HIDE
  reserveRim = HIDE_RIM
  private kept(zone: P.ZoneId) { return zone === 'rim' ? Math.min(this.reserve, this.reserveRim) : this.reserve }
  /** Off, a room is left out only where nothing of it shows all round, not by the way one looks: for measuring. */
  heading = true
  hiding() { return this.walled && this.sparing && !this.eyes && !this.shot && !this.film.aerial && !this.rig }
  /** After the water has had its picture and before the visitor's is drawn: the stone of rooms of which nothing meets the eye from anywhere within HIDE metres of here. Their pillars and works go with them. What has not been on the graphics chip yet goes there meanwhile (`keep`), first that of the rooms nearest to being seen. */
  private veil(zone: P.ZoneId) {
    const p = this.camera.position; this.readied.only([]); if (!this.hiding() || !this.sight) return
    const m = this.kept(zone), off = always(this.sight.behind(p.x, p.y, p.z, m)), aside = this.heading ? always(this.sight.hidden(p.x, p.y, p.z, m, wider(looksInto(this.camera.projectionMatrix.elements, this.camera.matrixWorld.elements)), 'eye')) : off; if (!off.size && !aside.size) return
    const far = this.sight.behind(p.x, p.y, p.z, this.reserve * 2), things = [...this.chunks.map((c) => ({ room: roomOf(c.zone) as string, parts: c.first ? [c.mesh, c.first] : [c.mesh] })), ...[...this.lits.values()].map((l) => ({ room: l.id, parts: [l.group, l.first] }))]
    const nearest = (a: { room: string }, b: { room: string }) => Number(off.has(a.room)) - Number(off.has(b.room)) || Number(far.has(a.room)) - Number(far.has(b.room))
    // the table knows works neither as hiding anything nor as showing: a figure may stand before another room's wall where no stone of its own room shows. So works, and water below, go only with a room of which nothing shows all round
    const works = [...this.placed.values()].map((q) => ({ room: q.slot.zone as string, parts: [q.root, q.copy] }))
    this.readied.only([...leave(things.sort(nearest), aside, zone), ...leave(works.sort(nearest), off, zone)])
    for (const w of this.water) if (w.home !== zone && off.has(w.home)) w.mesh.visible = false // nor its water, which takes a copy of the picture for itself
  }
  private show(zone: P.ZoneId, cam: THREE.Camera, all = false, doors = false) {
    // everything that stands is drawn, and only the edges of the picture leave anything out: no list of rooms or doorways, for each of them forgot an opening. What the table lets go to sleep is woken before it can show
    const p = cam.position, near = this.seen(zone)
    for (const c of this.chunks) { const id = roomOf(c.zone); if (c.asleep && (all || near.includes(id as P.ZoneId))) c.asleep = false; c.mesh.visible = !c.asleep && !this.unlit(c); if (c.first) c.first.visible = this.first && this.openFirst && c.mesh.visible && (all || zone === 'rim') }
    for (const l of this.lits.values()) { if (l.asleep && (all || near.includes(l.id as P.ZoneId))) l.wake(this.gl); l.show(!l.asleep, cam) }
    if (!this.first) for (const l of this.lits.values()) l.first.visible = false
    // from the Rim a room far below is a few points, and what stands before it has given its own depth already: there its faces need not be sent twice. The picture stays as it is
    else if (zone === 'rim' && this.farOnce) for (const l of this.lits.values()) { const m = this.man.chunks[l.id]; if (m && Math.hypot(...[p.x, p.y, p.z].map((v, a) => Math.max(m.lo[a] - v, v - m.hi[a], 0))) > ONCE) l.first.visible = false }
    this.fineness(cam); this.patches(doors ? cam : null, !this.first)
    for (const q of this.placed.values()) q.root.visible = !!q.far && Math.hypot(q.slot.x - p.x, q.slot.z - p.z) < SIGHT
    this.worksFor(cam)
    for (const q of this.placed.values()) if (q.copy) q.copy.visible = q.root.visible && Math.hypot(q.slot.x - p.x, q.slot.z - p.z) < 14 // further off it is a few points
    for (const [id, v] of this.live) { const s = P.STATION_BY_ID[id]; v.root.visible = !all && Math.hypot(s.x - p.x, s.z - p.z) < TABLES }
    { const by = this.sight?.knows(p.x, p.y, p.z) ? this.sight.around(p.x, p.z, 12) : undefined; for (const q of this.props) q.on = all || !by || (PLANTED[q.set] ?? ['cleft', 'court']).some((z) => by.has(z)) }
    this.strew(cam, all)
    for (const w of this.water) w.mesh.visible = true
    for (const o of this.scene.children) if (o.name === 'fall' || o.name === 'mist') o.visible = true
  }

  /** The tower in the moat, the steps in the pool: one mirrored half-resolution pass, only while water is in view. */
  private mirrored: unknown = null
  /** 0: nothing given up. 1: the mirror is drawn every third frame. 2: pools show the room's stored reflection. */
  strain = 0
  /** Whether water behind walls goes without its mirror, and whether only the piece of it is drawn that the water shows; look/high.mjs switches them. */
  shy = true
  trim = true
  private vp3 = new THREE.Matrix4()
  /** How far this water's waves lean at most: a calm pool far less than one in the rain, under a fall, or with somebody in it (WATER_FS). */
  private ripples(w: { y: number; mesh: THREE.Mesh }) { const sim = this.u.uSimBox.value as THREE.Vector4; return (this.u.uRain.value as number) > 0.01 || w.mesh.position.z < P.WELL.zc + P.WELL.half || (sim.z > 0 && Math.abs(w.y - sim.w) < 0.1) ? 2.2 : 0.25 }
  private slow = 0
  private turn = 0
  /** Seconds the last picture took. */
  private took = 0
  /** Whether a picture takes more than a second: then no way from one place to another can be shown, only a row of still pictures. */
  get stills() { return this.took > 1 }
  private spare = new Spare()
  private mirrorM = new THREE.Matrix4()
  private reflect(c: THREE.PerspectiveCamera = this.camera) {
    const last = this.mirrored; this.mirrored = null
    if (!this.mirror || (c === this.camera && (this.strain > 1 || (!this.eyes && unseen(Math.min(this.post.fade, this.post.shut), this.took))))) { for (const w of this.water) w.u.uMirrorOn.value = 0; return }
    const fr = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse))
    // a pool of which nothing is seen needs no mirror: without this the Hall drew the whole museum once more for the pools of Dawn, and the Sanctum for the moat below it
    const ask = this.shy && c === this.camera && !this.eyes && !this.shot && !this.film.aerial && !this.rig
    const near = ask ? this.sight?.pools(c.position.x, c.position.y, c.position.z, 3) : undefined
    for (const w of this.water) {
      w.u.uMirrorOn.value = 0
      if (near && !near.has(w.id)) continue // walls stand between, from wherever one gets with the next few steps
      if (ask && w.shown?.hidden(this.gl, c)) continue
      if (w.small || !w.mesh.visible || !w.zones.includes(get().zone) || c.position.y < w.y + 0.05 || !fr.intersectsObject(w.mesh)) continue
      const d = c.position.distanceTo(w.mesh.position); if (d > (get().zone === 'rim' ? 30 : 75)) continue
      const m = this.mcam; m.copy(c, false); m.position.y = 2 * w.y - c.position.y
      const look = new V(0, 0, -1).applyQuaternion(c.quaternion), up = new V(0, 1, 0).applyQuaternion(c.quaternion); look.y *= -1; up.y *= -1
      m.up.copy(up); m.lookAt(m.position.clone().add(look)); m.updateMatrixWorld(); m.projectionMatrix.copy(c.projectionMatrix)
      ;(w.u.uMirrorM.value as THREE.Matrix4).set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(m.projectionMatrix).multiply(m.matrixWorldInverse)
      // clip everything under the water with an oblique near plane
      const pl = new THREE.Plane(new V(0, 1, 0), -w.y - 0.02).applyMatrix4(m.matrixWorldInverse), cp = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), e = m.projectionMatrix.elements
      const q = new THREE.Vector4((Math.sign(cp.x) + e[8]) / e[0], (Math.sign(cp.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); cp.multiplyScalar(2 / cp.dot(q)); e[2] = cp.x; e[6] = cp.y; e[10] = cp.z + 1; e[14] = cp.w
      const part = this.grade.mirror, W = this.mirror.width, H = this.mirror.height, box = this.trim ? looked(w.mesh.geometry, w.mesh.matrixWorld, m, W, H, this.ripples(w), this.tier === 'medium' ? 0.1 : 0) : ([0, 0, W, H] as const); if (box[2] <= box[0] || box[3] <= box[1]) continue
      // a mirror one frame old still fits, because the matrix it was drawn with goes with it, so every other frame is enough on a modest machine
      if (this.tier === 'medium' && !this.eyes && last === w && ++this.turn % (this.strain ? 3 : 2)) { (w.u.uMirrorM.value as THREE.Matrix4).copy(this.mirrorM); w.u.uMirrorOn.value = 1; this.mirrored = w; break }
      this.mirrored = w; this.mirrorM.copy(w.u.uMirrorM.value as THREE.Matrix4)
      this.extras(false); for (const o of this.props) for (const q of o.meshes) q.visible = false; if (this.tier !== 'high') for (const o of this.placed.values()) if (Math.hypot(o.slot.x - c.position.x, o.slot.z - c.position.z) > 28) o.root.visible = false
      this.fineness(m, part * 0.6); this.worksFor(m, part) // the water's picture has fewer rows and stands farther off, and its ripples move every edge by more than a point
      // only the piece of it that the water can show is drawn: the lens is narrowed to that piece, so that stone outside it is not even sent
      framed(m.projectionMatrix, box, W, H); const lens = framed(this.vp3.copy(c.projectionMatrix), box, W, H); this.mirror.viewport.set(box[0], box[1], box[2] - box[0], box[3] - box[1]); this.mirror.scissor.copy(this.mirror.viewport); this.mirror.scissorTest = true; this.patches(m, !this.twice)
      for (const l of this.lits.values()) if (l.group.visible) { l.show(true, m, lens, undefined, 1); l.first.visible = this.twice } // the pillars the water sees, not those the visitor sees
      // nor the stone of rooms that calm water shows nowhere in the part of the round in which it lies here. Water that rain or a wader has stirred reads its picture from much farther beside its place: there everything stays
      if (this.heading && c === this.camera && this.hiding() && this.sight && this.ripples(w) < 1) { const b = this.poolBox.setFromObject(w.mesh), into = wider(looksInto(c.projectionMatrix.elements, c.matrixWorld.elements)) & wider(liesIn(c.position.x, c.position.z, b.min.x, b.min.z, b.max.x, b.max.z))
        leave([...this.chunks.map((k) => ({ room: roomOf(k.zone) as string, parts: k.first ? [k.mesh, k.first] : [k.mesh] })), ...[...this.lits.values()].map((l) => ({ room: l.id as string, parts: [l.group, l.first] }))], always(this.sight.hidden(c.position.x, c.position.y, c.position.z, this.kept(get().zone), into, 'water')), get().zone) }
      for (const k of this.chunks) if (k.first) k.first.visible = false
      this.gl.setRenderTarget(this.mirror); this.gl.clear(); this.gl.render(this.scene, m); this.gl.setRenderTarget(null); this.extras(true)
      this.show(get().zone, c, this.film.aerial, c === this.camera && !this.eyes); w.u.uMirrorOn.value = 1
      break
    }
  }

  /* -------------------------------------------------------------- the visitor's lamp */

  /** The piece as it stands nearest to the visitor. */
  stood(id: string): Placed | undefined { const a = this.placed.get(plainId(id)), b = this.placed.get(twinId(plainId(id))), v = this.visitor.pos, d = (q: Placed) => Math.hypot(q.slot.x - v.x, q.slot.z - v.z) + Math.abs(q.slot.y - v.y); return a && b ? (d(b) < d(a) ? b : a) : a ?? b }
  openPiece(id: string) {
    // a piece that stands twice opens where the visitor is
    const q = this.stood(id); if (!q) return
    if (this.scale < 1 && !this.eyes) { this.scale = 1; this.times.length = 0; this.fit() } // a work in the hand is drawn at the screen's own size, always
    const v = this.visitor, h = q.piece.height
    const rt = new THREE.WebGLRenderTarget(1024, 1024, { format: THREE.RedFormat, depthTexture: new THREE.DepthTexture(1024, 1024, THREE.UnsignedIntType), generateMipmaps: false }); rt.depthTexture!.compareFunction = THREE.LessEqualCompare; rt.depthTexture!.minFilter = rt.depthTexture!.magFilter = THREE.LinearFilter
    this.inspect = { piece: q, yaw: ((q.slot.yaw + (q.piece.turn ?? 0)) * Math.PI) / 180, pitch: 0.06, spin: 0, to: 0, on: 0, more: 0, dist: Math.max(h, q.radius * 1.5) * 1.32 + 0.3, lamp: new THREE.Vector2(-0.62, 0.42), rt, ortho: new THREE.PerspectiveCamera(50, 1, 0.1, 30), mat: raw(S.PIECE_DEPTH_VS, S.DEPTH_FS, { uVP: { value: new THREE.Matrix4() } }, { side: THREE.DoubleSide }), back: { p: v.pos.clone(), yaw: v.yaw, pitch: v.pitch } }
    q.used = performance.now(); set({ open: plainId(id), phase: 'inspect' })
  }
  closePiece() {
    const i = this.inspect; if (!i) return
    i.piece.uniforms.uLampOn.value = 0; i.piece.uniforms.uLampS.value = this.u.uMapD.value; i.rt.dispose(); i.rt.depthTexture?.dispose(); i.mat.dispose(); this.visitor.yaw = i.back.yaw; this.visitor.pitch = i.back.pitch; this.visitor.from(this.camera); this.unwind.set(i.piece, Math.atan2(Math.sin(i.spin), Math.cos(i.spin)))
    this.inspect = null; for (const o of this.scene.children) o.visible = true; set({ open: null, phase: 'walk' })
  }
  /** The work turns on its stand; the visitor only bends or stretches. The room and its light stay as they are. */
  orbit(dx: number, dy: number) { const i = this.inspect; if (i) { i.to -= dx; i.pitch = Math.max(-0.35, Math.min(1.1, i.pitch + dy)) } }
  zoom(f: number) { const i = this.inspect; if (i) i.dist = Math.max(i.piece.piece.height * 0.4 + 0.1, Math.min(i.piece.piece.height * 3.2 + 1, i.dist * f)) }
  lamp(x: number, y: number) { this.inspect?.lamp.set(x, y) }
  /** The visitor's lamp is an extra: out until asked for. `more` lifts the room's own light on the work, 0 to 1. */
  light(o: { lamp?: boolean; more?: number }) { const i = this.inspect; if (!i) return; if (o.lamp !== undefined) i.on = o.lamp ? 1 : 0; if (o.more !== undefined) i.more = o.more }
  private turnWork(q: Placed, spin: number) { const th = Math.PI - ((q.slot.yaw + (q.piece.turn ?? 0)) * Math.PI) / 180 + spin, up = new V(0, 1, 0); q.root.rotation.y = th; q.root.updateMatrixWorld(true); (q.uniforms.uKeyDir.value as THREE.Vector3).set(...KEY_DIR).applyAxisAngle(up, th); (q.uniforms.uRimDir.value as THREE.Vector3).set(...RIM_DIR).applyAxisAngle(up, th) }
  /** Works just looked at, turning back to face their visitors. */
  private unwind = new Map<Placed, number>()

  private inspectFrame(dt: number) {
    const i = this.inspect!, q = i.piece, h = q.piece.height, mid = new V(q.slot.x, q.slot.y + h * 0.5, q.slot.z), c = this.camera
    const at = new V(Math.sin(i.yaw) * Math.cos(i.pitch), Math.sin(i.pitch), -Math.cos(i.yaw) * Math.cos(i.pitch)).multiplyScalar(i.dist).add(mid); at.y = Math.max(0.15, at.y)
    { const b = this.visitor.body, d = at.clone().sub(mid), l = d.length(), hit = b ? b.c.cast(mid, d.divideScalar(l), l + 0.25) : Infinity; if (hit < l + 0.25 && hit > 0.5) at.copy(mid).addScaledVector(d, hit - 0.25) }
    i.spin += (i.to - i.spin) * (1 - Math.exp(-dt * 12)); this.turnWork(q, i.spin); this.unwind.delete(q)
    c.position.lerp(at, 1 - Math.exp(-dt * 6)); c.up.set(0, 1, 0); c.lookAt(mid); c.updateMatrixWorld()
    const u = q.uniforms; if (!i.on) { u.uLampOn.value = 0; return }
    const R = new V(1, 0, 0).applyQuaternion(c.quaternion), F = new V(0, 0, 1).applyQuaternion(c.quaternion), r = Math.max(h, q.radius * 2) * 0.62
    const L = mid.clone().addScaledVector(R, i.lamp.x * r * 2.1).add(new V(0, i.lamp.y * r * 2.1, 0)).addScaledVector(F, r * (1.25 - Math.min(0.95, i.lamp.length() * 0.75)))
    u.uLampOn.value = 3.4 / this.expo // as bright to the eye in any room
    ;(u.uLampP.value as THREE.Vector3).copy(L); u.uLampS.value = i.rt.depthTexture
    const o = i.ortho, dl = L.distanceTo(mid); o.fov = Math.min(140, 2 * THREE.MathUtils.radToDeg(Math.atan2(r * 1.35, dl))); o.near = 0.05; o.far = dl + r * 3; o.position.copy(L); o.up.set(0, 1, 0.001); o.lookAt(mid); o.updateProjectionMatrix(); o.updateMatrixWorld(); (u.uLampM.value as THREE.Matrix4).multiplyMatrices(o.projectionMatrix, o.matrixWorldInverse); (i.mat.uniforms.uVP.value as THREE.Matrix4).copy(u.uLampM.value)
    const seen = this.scene.children.map((x) => x.visible); for (const x of this.scene.children) x.visible = x === q.root
    this.scene.overrideMaterial = i.mat; this.gl.setRenderTarget(i.rt); this.gl.clear(); this.gl.render(this.scene, o); this.scene.overrideMaterial = null; this.gl.setRenderTarget(null)
    this.scene.children.forEach((x, k) => (x.visible = seen[k]))
  }

  /* -------------------------------------------------------------- the frame */

  resize() {
    if (this.eyes) return
    const el = this.canvas.parentElement ?? this.canvas, w = Math.max(1, el.clientWidth), h = Math.max(1, el.clientHeight), dpr = Math.min(window.devicePixelRatio || 1, this.grade.dpr)
    const W = Math.floor(w * dpr), H = Math.floor(h * dpr); if (this.canvas.width !== W || this.canvas.height !== H) { this.gl.setPixelRatio(dpr); this.gl.setSize(w, h, false); this.blank = true } // giving a canvas a size empties it, so it is drawn again before anybody sees it
    this.camera.aspect = w / h; this.camera.fov = this.lens = w / h < 0.8 ? 74 : 60; this.usual = true; this.camera.updateProjectionMatrix(); this.fit()
  }
  private blank = false
  private seenOnce = false
  /** Quick stretches in a row, below nought just after a step up; and the largest picture worth trying. */
  private good = 0
  private most = 1
  /** The size of what is drawn each frame; what is shown keeps the canvas's own. */
  private fit(scale = this.scale) {
    const w = this.canvas.width * scale, h = this.canvas.height * scale; this.post.size(w, h)
    const m = this.grade.mirror; this.mirror?.setSize(Math.max(4, Math.round(w * m)), Math.max(4, Math.round(h * m)))
    const d = this.scene.getObjectByName('dust') as THREE.Points | undefined; if (d) (d.material as THREE.RawShaderMaterial).uniforms.uPx.value = h
  }
  /** The smallest picture ever drawn: one pixel for every point of the page, as in the museum of clay. Below that a carving goes soft, and no speed is worth it. */
  private get least() { return Math.min(1, Math.max(1, this.canvas.clientWidth) / Math.max(1, this.canvas.width)) }
  /** Resolution follows the machine, between the screen's own and that floor; nothing is ever recompiled to go faster, and it never changes while a work is in the hand. */
  private pace(ms: number) {
    if (this.fixedScale || this.eyes || this.inspect) return
    // by pictures where they come quickly, by time where they do not: fifty of a seventh of a second would be seven seconds
    if (ms > 1000) return; this.times.push(ms); this.span += ms; if (this.times.length < 50 && (this.span < 1500 || this.times.length < 6)) return
    const s = [...this.times].sort((a, b) => a - b)[this.times.length >> 1], crawls = s > CRAWL; this.times.length = this.span = 0; let next = this.scale; const least = this.least
    // a screen of sixty never shows a frame in under 16.7 ms, so that is what "fast enough" looks like; a size that proved too much is not tried again for a while
    if (s > 21) { if (this.good < 0) this.most = Math.max(least, this.scale * 0.95); this.good = 0; next = Math.max(least, this.scale * (crawls ? 0.75 : 0.88)) }
    else if (s < 17.8) { this.good = Math.abs(this.good) + 1; if (this.good % 60 === 0) this.most = 1; if (this.good % 3 === 0 && this.scale < this.most) { next = Math.min(this.most, this.scale * 1.08); this.good = -this.good } }
    // already at the smallest picture and still slow: water gives way next, and for this visit it stays so, or it would flicker between the two
    if (this.scale < least + 0.02 && s > 24 && (this.slow += crawls ? 3 : 1) >= 3 && this.strain < 2) { this.strain++; this.slow = 0 } else if (s <= 24) this.slow = 0
    // nothing is left to give without building anew, all rooms are here, and it still crawls: the next visit had better begin one level lower
    if (crawls && this.strain > 1 && this.stocked && !this.late.size && !this.flight) { if (++this.heavy === 4) this.tooMuch() } else if (!crawls) this.heavy = 0
    if (Math.abs(next - this.scale) > 0.005) { this.scale = next; this.fit() }
  }
  private span = 0
  private heavy = 0
  /** Told once a visit, when this level is more than the machine can carry. */
  tooMuch: () => void = () => {}
  fixedScale = false
  /** Seconds a work has been in the hand. */
  private inHand = 0

  /** Once: a second loop beside the first would draw every picture twice. A link into a room starts it behind the opening page, and the page itself again afterwards. */
  start() { if (this.raf || this.dead) return; this.clock.connect(document); const loop = () => { if (this.dead) return; this.raf = requestAnimationFrame(loop); const short = this.under(); if (short && this.sent.full()) return /* the clock stays where it is, so the next picture takes the whole time since the last */; this.frame(); this.pictures++; if (short) this.sent.drawn() }; loop() }
  /** Somebody walks or flies and sees where: only then are pictures held back. Behind the opening page, in the dark between two places and in a headset every tick draws. */
  private under() { return !this.eyes && !this.dark && this.post.fade >= 1 && this.post.shut > 0 && !['loading', 'ready'].includes(get().phase) }
  /** Pictures begun so far; between two of them the screen may tick several times. */
  pictures = 0
  /** What the card has been sent and has not drawn yet. */
  sent = new Ahead(null)
  private shot = false
  /** How long the last photograph's steps took, for the performance script. */
  laps: Record<string, number> = {}
  /** The piece of the photograph handed to the graphics card last: what it is, in which round, how many rows; and the longest any piece took. If the card is lost, this says over what. */
  piece = { what: '', round: 0, rows: 0, longest: 0, over: '' }
  /** Where the time of the last photograph went, by name: how often, milliseconds in all, the longest once. `drawing` is spent on the page's own thread, `waiting for the card` is not; `rounds` is each pass from end to end. */
  spent: Record<string, { n: number; ms: number; longest: number }> = {}
  rounds: number[] = []
  /** The last photograph's programs, kept till the next one has taken them over: getting them ready anew takes seconds. */
  private darkroom: THREE.Material[] = []
  /** The last photograph's tree of stone, kept while another one from the same place, in the same light, may follow: growing it takes most of the preparation. */
  private forest: { key: string; tree: Awaited<ReturnType<typeof buildTree>>; bin: number } | null = null
  private fell() { const f = this.forest; if (f) { clearTimeout(f.bin); f.tree.dispose(); this.forest = null } }
  /** A stone's or a work's two programs for a photograph: the one that shows it in the traced light, and the one that says where it is and what of. */
  private words(old: THREE.RawShaderMaterial, stone: boolean) { return [(stone && !this.roomsOwn ? forAll(old.fragmentShader) /* one program for all rooms: each of its own takes a card up to a second to get ready, and a photograph asks for all at once */ : old.fragmentShader).replace('#define PHOTO 0', '#define PHOTO 1'), stone ? STONE_FACTS : PIECE_FACTS] as const }
  /** Everything a photograph draws, and whether it is stone. */
  private sitters() {
    const all: [THREE.Mesh, boolean][] = []; for (const c of this.chunks) if (c.zone !== 'land') for (const x of c.mesh.children) all.push([x as THREE.Mesh, true]); for (const l of this.lits.values()) for (const x of l.group.children) all.push([x as THREE.Mesh, true]); if (this.stands) all.push([this.stands, true]); for (const m of this.standsBy) all.push([m, true]); if (this.lowly) all.push([this.lowly, true])
    for (const q of this.placed.values()) for (const x of [q.far, q.near, q.full, q.copy]) x?.traverse((n) => { if ((n as THREE.Mesh).isMesh) all.push([n as THREE.Mesh, false]) }); return all
  }
  /** Whether photo mode is open; nothing while nobody has said. */
  private studio: boolean | null = null
  private opened = 0
  /** The rays' own programs, held as long as photo mode is open: each photograph lets go of those it drew with. */
  private rayRoom: THREE.Material[] = []
  /** Photo mode opens: the programs of a photograph are got ready behind the picture, a few at a time. It closes: the tree of stone and the programs are let go. */
  async photoMode(open: boolean) {
    this.studio = open; const n = ++this.opened; if (!open) { if (!this.shot) this.packUp(); return } if (this.tier === 'low') return
    const had = new Set<string>(), base = (m: THREE.RawShaderMaterial, fragmentShader: string) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: m.vertexShader, defines: m.defines, side: m.side, fragmentShader }), wait = () => new Promise((k) => setTimeout(k, 60)), stop = () => this.dead || n !== this.opened || this.shot
    const rays = rayWords(!!this.clouds), list = [...rays]; for (const [x, stone] of this.sitters()) { const m = x.material as THREE.RawShaderMaterial; if (m.fragmentShader) for (const f of this.words(m, stone)) { const k = JSON.stringify([m.vertexShader, f, m.defines, m.side]); if (!had.has(k)) { had.add(k); list.push(base(m, f)) } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3))
    try { while (list.length) { await wait(); if (stop()) break; const m = list.shift()!; (rays.includes(m) ? this.rayRoom : this.darkroom).push(m); await this.gl.compileAsync(new THREE.Mesh(g, m), this.camera) } } catch (e) { console.warn('[stone] a photograph gets its programs ready by itself', e) } finally { list.forEach((m) => m.dispose()); if (!this.studio && !this.shot) this.packUp() }
  }
  private packUp() { this.fell(); for (const r of [this.darkroom, this.rayRoom]) r.splice(0).forEach((m) => m.dispose()) }
  /** For scripts/look/cut.mjs only: every room in full, to hold the photograph's lighter tree against it. */
  allOfIt = false
  /**
   * The faces of a room that a photograph's rays may meet. Of every patch in the picture the very step that is drawn there, so that a ray that leaves the stone does not meet another one a hair above it; of what lies
   * outside the picture, and only throws light into it, the coarsest, nowhere more than some centimetres off. Nothing: the room has no steps, or all of it is wanted.
   */
  private traced(c: Chunk, cam: THREE.Camera): { faces: ArrayLike<number>[]; key: number } | undefined {
    const m = this.man.chunks[c.zone], far = m.far; if (!far || this.allOfIt) return undefined
    const F = this.frustum.setFromProjectionMatrix(this.seenP.multiplyMatrices(cam.projectionMatrix, this.vp2.copy(cam.matrixWorld).invert())), box = new THREE.Box3(), tall = this.rows(cam), faces: ArrayLike<number>[] = [], shown = c.mesh.visible; let key = 7
    const step = (is: boolean, d: number, was: number, has: (l: number) => boolean) => { let k = 0; for (let l = 0; l < far.length; l++) if (has(l + 1) && (!is || (this.coarse && far[l] * tall < 0.5 * d * (was > l ? 1.1 : 1)))) k = l + 1; key = (Math.imul(key, 31) + k) | 0; return k }
    if (m.pieces) {
      const of = new Map<Own, Map<number, ArrayLike<number>>>(); for (const o of c.mesh.children) { const t = o.userData.patches as Patches | undefined; if (t?.own) { let l = of.get(t.own); if (!l) of.set(t.own, (l = new Map())); l.set(t.level!, (o.userData.all as THREE.BufferGeometry[])[0].index!.array) } }
      for (const o of c.mesh.children) { if ((o as THREE.Mesh).geometry.userData.borrows) continue; const t = o.userData.patches as Patches | undefined, w = t?.own; if (!w) { if (!t) faces.push((o as THREE.Mesh).geometry.index!.array); continue } if (t!.level) continue
        for (let q = 0; q < t!.n; q++) { box.min.fromArray(t!.box, q * 6); box.max.fromArray(t!.box, q * 6 + 3); const k = step(shown && F.intersectsBox(this.margin.copy(box).expandByScalar(0.05)), box.distanceToPoint(this.lo.setFromMatrixPosition(cam.matrixWorld)), w.pick[q], (l) => w.from[l]![q] !== w.from[l]![q + 1]); const at = w.from[k]!, l = of.get(w)!.get(k)!; if (at[q + 1]! > at[q]!) faces.push((l as Uint32Array).subarray(at[q], at[q + 1])) } }
      return { faces, key }
    }
    for (const o of c.mesh.children) { const g = o as THREE.Mesh, all = g.userData.all as THREE.BufferGeometry[] | undefined; if (g.geometry.userData.borrows /* its corners are its own, not the room's */) continue; if (!all) { faces.push(g.geometry.index!.array); continue } box.copy(g.geometry.boundingBox!).translate(g.position); const d = box.distanceToPoint(this.lo.setFromMatrixPosition(cam.matrixWorld)); faces.push(all[step(shown && F.intersectsBox(box), d, all.indexOf(g.geometry), (l) => !!all[l])]!.index!.array) }
    return { faces, key }
  }
  private margin = new THREE.Box3()
  /** How the tree is grown, and whether each room keeps its own program in a photograph; scripts/look/cut.mjs compares them. The dearest tree takes some four seconds longer to grow, and each of the 48 looks is then a quarter shorter: a whole photograph is done sooner, the first of a place too. */
  parting: Way = 'dearest'
  roomsOwn = false
  /** For scripts/look/cut.mjs only: every kind of work in one piece. */
  asOne = false
  /**
   * Holds the view still and traces it until it is clean, then hands back the picture.
   * `samples` 48 is clean, 96 is a print. Rejects with 'cancelled' if `signal` aborts.
   */
  async photograph(o: { samples?: number; onProgress?: (k: number, ready: boolean) => void; signal?: AbortSignal; type?: string } = {}): Promise<Blob> {
    if (this.shot) throw new Error('A photograph is already being taken')
    if (this.struck) { this.storm?.hush(); this.struck = false; (this.u.uStorm.value as THREE.Vector4).z = 0; this.u.uFlare.value = 0; this.applyHour(this.to, this.mix) }
    this.shot = true; const total = o.samples ?? (this.tier === 'high' ? 96 : 48), zone = get().zone, sees = this.seen(zone), cam = this.camera, swaps: [THREE.Mesh, THREE.Material][] = []
    let tree: Awaited<ReturnType<typeof buildTree>>, avg: Average | null = null, rays: Rays | null = null, compiling: Promise<unknown> = Promise.resolve(); this.laps = {}; this.spent = {}; this.rounds = []; this.piece = { what: '', round: 0, rows: 0, longest: 0, over: '' }
    const free: THREE.Material[] = [], tick = () => new Promise<void>((k) => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); k() }; c.port2.postMessage(0) }), spend = (n: string, ms: number) => { const s = (this.spent[n] ??= { n: 0, ms: 0, longest: 0 }); s.n++; s.ms += ms; s.longest = Math.max(s.longest, ms) }, alive = () => { if (o.signal?.aborted || this.dead) throw new Error('cancelled') }
    try {
      const PREPARED = 0.3, prepared = (k: number) => o.onProgress?.(PREPARED * k, false); prepared(0); await new Promise((k) => setTimeout(k, 30))
      const alb = this.man.albedo, sun = this.u.uSunCol.value as THREE.Vector3, gold = this.u.uGoldCol.value as THREE.Vector3, sky = this.u.uSky.value as THREE.Vector3, parts: Traceable[] = []
      // rooms that show from this very place as more than a crumb: what lies farther sends no light into the picture that anybody could see
      const e0 = cam.position, plain = this.sight?.knows(e0.x, e0.y, e0.z) ? this.sight.around(e0.x, e0.z, 1.5, true, e0.y - P.EYE) : undefined, near = sees.filter((z) => z === zone || !plain || plain.has(z))
      const walls = this.chunks.filter((c) => c.zone === 'terrain' || (c.zone !== 'land' && (this.allOfIt || near.includes(roomOf(c.zone))))), keys: number[] = []; await Promise.all(walls.map((c) => this.cornered(c))); alive()
      for (const c of walls) {
        const g = c.source, m = this.man.chunks[c.zone], S0 = g.getAttribute('_surface'), L = g.getAttribute('_light'), T = g.getAttribute('_tint'), kind = numbers(S0, 0), back = numbers(S0, 2), open = numbers(L, 0), day = numbers(L, 1), low = numbers(L, 2), lamp = numbers(L, 3), tint = [0, 1, 2].map((k) => numbers(T, k)), from = [...sky.toArray(), ...sun.toArray(), ...gold.toArray()]
        const radiance = (i: number, out: number[]) => { const mt = Math.round(kind(i)), a = alb[mt] ?? alb[0], op = open(i) ** 2, bs = (back(i) / 255) ** 2, d = day(i) ** 2 * 0.5, e = low(i) ** 2 * 0.5; for (let k = 0; k < 3; k++) out[k] = a[k] * (op * from[k] + tint[k](i) ** 2 * (bs * from[k] + d * from[k + 3] + e * from[k + 6])); out[3] = told(mt, lamp(i)) }
        // of pillars the carved ones that are drawn, not the plain ones: from inside a hollow a ray would else meet the plain one's skin before its face, and from what stands proud nothing at all. The plain ones lend them their light
        const bodies = c.zone === roomOf(c.zone) ? [] : (this.lits.get(roomOf(c.zone))?.bodies(cam) ?? [])
        if (bodies.length) {
          const P0 = g.getAttribute('position'), [X, Y, Z] = [0, 1, 2].map((k) => numbers(P0, k)), light = lent(P0.count, (i) => [m.lo[0] + X(i) * m.ext, m.lo[1] + Y(i) * m.ext, m.lo[2] + Z(i) * m.ext], radiance, bodies.map((b) => b.foot)), v = new V(); keys.push(1)
          for (const [k, b] of bodies.entries()) { const at = b.geometry.getAttribute('position'), [x, y, z] = [0, 1, 2].map((q) => numbers(at, q)); parts.push({ geometry: b.geometry, matrix: b.matrix, radiance: (i, out) => { v.set(x(i), y(i), z(i)).applyMatrix4(b.matrix); light(k, v.x, v.y, v.z, out) } }) }
          continue
        }
        const some = this.traced(c, cam); keys.push(some?.key ?? 0)
        parts.push({ geometry: g, faces: some?.faces, matrix: new THREE.Matrix4().makeTranslation(m.lo[0], m.lo[1], m.lo[2]).scale(new V(m.ext, m.ext, m.ext)), radiance })
      }
      for (const q of this.placed.values()) if (q.far && sees.includes(q.slot.zone) && Math.hypot(q.slot.x - cam.position.x, q.slot.z - cam.position.z) < 45) { const pr = q.uniforms.uProbe.value as THREE.Vector4[], e = pr.reduce((a, p) => a + p.x / 6, 0), l = Math.sqrt(pr.reduce((a, p) => a + p.w / 6, 0) / 1.6); q.far.updateMatrixWorld(true); q.far.traverse((n) => { const x = n as THREE.Mesh; if (x.isMesh) parts.push({ geometry: x.geometry, matrix: x.matrixWorld, radiance: (_, out) => { for (let k = 0; k < 3; k++) out[k] = 0.35 * (e * sky.getComponent(k)); out[3] = told(13, l) } }) }) }
      let mark = performance.now(); this.piece.what = 'gathering the walls'; const lap = (n: string, ms?: number) => { if (ms === undefined) this.piece.what = `after ${n}`; this.laps[n] = Math.round(ms ?? performance.now() - mark); if (ms === undefined) mark = performance.now() }
      prepared(0.05); const key = JSON.stringify([this.parting, keys, sun.toArray(), gold.toArray(), sky.toArray(), parts.map((p) => [p.geometry.uuid, p.matrix.elements])]); if (this.forest && this.forest.key !== key) this.fell()
      if (this.forest) { tree = this.forest.tree; clearTimeout(this.forest.bin) } else { tree = await buildTree(parts, alb, o.signal, lap, this.parting, (k) => prepared(0.05 + 0.65 * k)); this.forest = { key, tree, bin: 0 } } alive(); prepared(0.7); const planted = !tree.textures.some((t) => (t.image as { data: unknown }).data); this.laps.megabytes = Math.round(tree.bytes / 1e6); this.laps.triangles = tree.triangles
      this.fit(1); const rt = this.post.scene, w = rt.width, h = rt.height, ctx = this.gl.getContext() as WebGL2RenderingContext, time = this.u.uTime.value as number
      avg = new Average(this.gl, w, h); rays = new Rays(w, h, { ...this.u, ...this.clouds?.uniforms, ...tree.uniforms }); const R = rays
      const lit = { uRtE: { value: R.out[0].texture }, uRtR: { value: R.out[1].texture }, uRtS: { value: R.out[2].texture } }, made = new Map<THREE.Material, [THREE.RawShaderMaterial, THREE.RawShaderMaterial]>()
      const swap = (x: THREE.Mesh, stone: boolean) => {
        const old = x.material as THREE.RawShaderMaterial; let m = made.get(old)
        if (!m) { const words = this.words(old, stone), base = { glslVersion: THREE.GLSL3, vertexShader: old.vertexShader, defines: old.defines, side: old.side }; m = [new THREE.RawShaderMaterial({ ...base, fragmentShader: words[0], uniforms: { ...old.uniforms, ...lit } }), new THREE.RawShaderMaterial({ ...base, fragmentShader: words[1], uniforms: old.uniforms })]; made.set(old, m); free.push(...m) }
        swaps.push([x, old]); pairs.push([x, m[0], m[1]]); x.material = m[0]
      }, pairs: [THREE.Mesh, THREE.Material, THREE.Material][] = []
      for (const [x, stone] of this.sitters()) swap(x, stone)
      for (const [x, m] of swaps) x.material = m; this.show(zone, cam, this.film.aerial); this.mirrored = null; this.reflect(); for (const [x, m] of pairs) x.material = m // the pools mirror the walking view: their picture is taken before the walls change over
      const solid = new Set<THREE.Object3D>(pairs.map((p) => p[0]))
      const done = async () => { const from = performance.now(), quiet = new Quiet(), f = ctx.fenceSync(ctx.SYNC_GPU_COMMANDS_COMPLETE, 0); ctx.flush(); if (f) { for (;;) { const st = ctx.clientWaitSync(f, 0, 0); if (st !== ctx.TIMEOUT_EXPIRED) break; if (quiet.since(0) >= VAIN) { ctx.deleteSync(f); throw new Error('The graphics card gives no answer') } if (performance.now() - from < 5) await tick(); else await new Promise((k) => setTimeout(k, 1)) } ctx.deleteSync(f) } alive(); if (ctx.isContextLost()) throw new Error('The graphics card ran out of time') }
      lap('prepare'); this.show(zone, cam, this.film.aerial); const gone = new Promise<never>((_, no) => o.signal?.addEventListener('abort', () => no(new Error('cancelled')), { once: true })); gone.catch(() => {}); compiling = Promise.all([this.gl.compileAsync(this.scene, cam), this.gl.compileAsync(R.scene, R.cam)]); await Promise.race([compiling, gone]); alive(); this.darkroom.splice(0).forEach((m) => m.dispose()); lap('compile')
      R.from(cam, [...(zone in P.SEES ? [zone as P.ZoneId] : []), ...near, ...walls.map((c) => roomOf(c.zone)).filter((z): z is P.ZoneId => z in P.SEES)]); rt.samples = 0; rt.dispose()
      this.piece.what = 'the tree to the card'; if (!planted) await toCard(this.gl, tree.textures, done, (k) => prepared(0.7 + 0.3 * k)); prepared(1); lap('tree to the card')
      // A card that is kept busy too long by one piece of work gives up, and its graphics are gone. So what is drawn at full size is handed over in pieces, each waited for. How large follows what this card manages, for each
      // kind of work by itself (pieces.ts): what is quick for one kind is far too much for another.
      // A card that does a whole round in no time is given whole rounds. A piece is only a window on the same picture, so the points come out the same.
      const sizes = new Pieces(w, h); let pic: THREE.Texture | null = null, work = 0, whole = false
      // While the card works on one piece the next one is already handed over, so that it never stands idle between two; more than two never wait. A piece's time runs from when the one before it was done.
      let before: Promise<void> | null = null, free0 = 0
      const drain = async () => { const b = before; before = null; await b }
      const timed = async (what: string, round: number, rows: number, draw: () => void, took?: (ms: number) => void) => {
        const t0 = performance.now(), p = this.piece; p.what = what; p.round = round; p.rows = rows; draw(); const t1 = performance.now(); spend(`drawing ${what}`, t1 - t0); if (whole) return
        const last = before, mine = done().then(() => { const t2 = performance.now(), ms = Math.max(0, t2 - Math.max(t0, free0)); free0 = t2; spend(`the card, ${what}`, ms); work += ms; if (ms > p.longest) { p.longest = Math.round(ms); p.over = `${what}, round ${round}, ${rows} rows` } took?.(ms) })
        mine.catch(() => {}); before = mine; await last; if (round === 0) await drain() // the first round feels its way
      }
      const next = (what: string, round: number, ms: number[]) => { if (!whole && !this.asOne) sizes.add(what, round, ms) }
      const size = (what: string) => (whole || this.asOne ? h : sizes.size(what))
      const strips = async (to: THREE.WebGLRenderTarget, what: string, round: number, draw: () => void, first?: (row: (name: string) => Promise<void>) => Promise<void>) => {
        const auto = this.gl.autoClear, piece = (y: number, rows: number, name = what, took?: (ms: number) => void) => timed(name, round, rows, () => { to.scissor.set(0, y, w, rows); this.gl.autoClear = false; this.gl.setRenderTarget(to); draw(); this.gl.autoClear = auto }, took); to.scissorTest = true
        // the first time a card draws with a program it may have to get it ready: one row says nothing about how large a piece may be, and is drawn again with the rest
        try { if (round === 0 && !this.asOne && !sizes.known(what)) { if (first) await first((name) => piece(0, 1, name)); else await piece(0, 1, `first ${what}`); sizes.size(what) } for (let y = 0; y < h; ) { const rows = Math.min(size(what), h - y), at = y; y += rows; await piece(at, rows, what, (ms) => next(what, round, [ms])) } } finally { to.scissorTest = false; this.gl.autoClear = auto }
      }
      for (let k = 0; k < total; k++) {
        const begun = performance.now(); if (!whole) await done(); work = 0
        tree.uniforms.uFrame.value = k; this.u.uTime.value = time
        cam.setViewOffset(w, h, ((k * 0.7548776662) % 1) - 0.5, ((k * 0.569840291) % 1) - 0.5, w, h); this.show(zone, cam, this.film.aerial)
        const hid: THREE.Object3D[] = []; this.scene.traverse((n) => { const x = n as THREE.Mesh; if (((x as THREE.Mesh).isMesh || (n as THREE.Points).isPoints) && !solid.has(n) && n.visible) { n.visible = false; hid.push(n) } })
        for (const [x, , f] of pairs) x.material = f
        this.gl.setClearColor(0, 0); this.gl.setRenderTarget(R.facts); this.gl.clear(); await strips(R.facts, 'facts', k, () => this.gl.render(this.scene, cam))
        for (const [x, m] of pairs) x.material = m; for (const n of hid) n.visible = true
        if (k === 0) lap('facts')
        for (let kind = 0; kind < 3; kind++) {
          R.material.uniforms.uKind.value = kind; const t = R.out[kind], what = `rays ${kind}`, piece = (x: number, y: number, tw: number, th: number, name = what, took?: (ms: number) => void) => timed(name, k, th, () => { t.scissor.set(x, y, tw, th); this.gl.setRenderTarget(t); this.gl.render(R.scene, R.cam) }, took); t.scissorTest = true
          if (k === 0 && !this.asOne) await piece(0, 0, 1, 1, `first ${what}`)
          for (let y = 0; y < h; ) { const s = size(what), th = Math.min(s, h - y), tw = th < h ? s * 2 : w; const took: number[] = [], n = Math.ceil(w / tw); for (let x = 0; x < w; x += tw) await piece(x, y, Math.min(tw, w - x), th, what, (ms) => { if (took.push(ms) === n) next(what, k, took) }); y += th } t.scissorTest = false
        }
        for (const kind of [0, 1] as const) await R.smooth(this.gl, kind, (to, draw) => strips(to, 'smooth', k, draw)); if (k === 0) lap('rays')
        // the stone in strips; then water, spray, flames and dust in one go: water looks at the finished stone beside it, not only at what lies in its own strip
        const glassy: THREE.Object3D[] = [], stones: THREE.Object3D[] = []; this.scene.traverse((n) => { const m = (n as THREE.Mesh).material; if (m) ([m].flat().some((q) => q.transparent) ? glassy : stones).push(n) })
        const without = async (l: THREE.Object3D[], draw: () => Promise<unknown>) => { const was = l.map((n) => n.layers.mask); for (const n of l) n.layers.mask = 0; try { await draw() } finally { l.forEach((n, i) => { n.layers.mask = was[i] }) } }
        this.gl.setClearColor(0x020202, 1); this.gl.setRenderTarget(rt); this.gl.clear(); if (this.asOne) await strips(rt, 'shade', k, () => this.gl.render(this.scene, cam)); else await without(glassy, () => strips(rt, 'shade', k, () => this.gl.render(this.scene, cam), async (row) => {
          // getting all the programs of the stone ready at once took a Mac 3 to 13 seconds in one go, so each has its own turn
          const kinds = new Map<string, THREE.Object3D[]>(), was = stones.map((n) => n.layers.mask); for (const n of stones) { const m = [(n as THREE.Mesh).material].flat()[0] as THREE.RawShaderMaterial, key = `${m.vertexShader}${m.fragmentShader}${JSON.stringify(m.defines ?? {})}${m.side}`, l = kinds.get(key); if (l) l.push(n); else kinds.set(key, [n]) }
          let n = 0; try { for (const l of kinds.values()) { for (const x of stones) x.layers.mask = 0; for (const x of l) x.layers.mask = was[stones.indexOf(x)]; await row(`first shade, program ${++n}`) } } finally { stones.forEach((x, i) => { x.layers.mask = was[i] }) }
        }))
        if (!this.asOne) await without(stones, () => timed('water', k, h, () => { const auto = this.gl.autoClear; this.gl.autoClear = false; this.gl.setRenderTarget(rt); this.gl.render(this.scene, cam); this.gl.autoClear = auto })); if (k === 0) lap('shade')
        cam.clearViewOffset(); const mean = avg; await timed('mean', k, h, () => { pic = mean.add(rt.texture) }); await timed('show', k, h, () => this.post.run(cam, this.expo, time, pic!)); await drain(); o.onProgress?.(PREPARED + (1 - PREPARED) * ((k + 1) / total), true)
        const shown = performance.now(); await new Promise<void>((r) => { const t = setTimeout(r, 100); requestAnimationFrame(() => { clearTimeout(t); r() }) }); spend('the screen', performance.now() - shown) // a page that lies behind another draws no frames
        if (whole) { const t = performance.now(); await done(); spend('waiting for the card, whole round', performance.now() - t); if (performance.now() - begun > 400) whole = false } else if (!this.asOne) { sizes.settle(k); if (work < 2 * AIM) whole = true /* what a single piece may take */ }
        this.rounds.push(Math.round(performance.now() - begun)); alive(); if (rt.width !== w || rt.height !== h) throw new Error('cancelled')
      }
      this.post.run(cam, this.expo, time, pic); const saving = performance.now()
      return await new Promise<Blob>((ok, no) => this.canvas.toBlob((b) => (b ? ok(b) : no(new Error('The browser could not save the picture'))), o.type ?? 'image/png')).finally(() => spend('saving the picture', performance.now() - saving))
    } finally { cam.clearViewOffset(); { const r = this.post.scene; r.samples = this.post.samples; r.dispose(); this.fit() } for (const [x, m] of swaps) x.material = m; const clear = () => { if (this.dead) free.forEach((m) => m.dispose()); else { for (const m of free as THREE.RawShaderMaterial[]) for (const u of ['uRtE', 'uRtR', 'uRtS']) if (m.uniforms[u]) m.uniforms[u] = { value: null }; this.darkroom.push(...free) } { const f = this.forest; if (f) { clearTimeout(f.bin); if (this.dead || f.tree.textures.some((t) => (t.image as { data: unknown }).data) /* stopped half way to the card */) this.fell(); else f.bin = window.setTimeout(() => this.fell(), KEEPS) } if (this.studio === false) this.packUp() } avg?.dispose(); rays?.dispose() }; void compiling.then(clear, clear); /* three.js would poll deleted programs for ever if they went while still compiling */ this.shot = false }
  }

  frame(step?: number) {
    const settle = (dt: number) => { for (const l of this.lits.values()) l.settle(this.gl, dt) }; if (this.shot) return settle(Infinity) // a photograph is taken in the finest light
    if (this.held && step === undefined) { this.clock.update(); return }
    if (step === undefined && this.spare.holds(performance.now(), !!this.aimed && !this.aimed.tested && !this.flight && !this.dark && !this.film.playing && !this.eyes && this.post.fade >= 1 && get().phase === 'walk')) return
    this.clock.update(); const real = this.clock.getDelta(), t0 = performance.now(), s = get(), held = step === undefined ? this.spare.begins(t0) / 1000 : 0; this.took = step === undefined ? Math.max(0, real - held) : 0; drew(this.took, (!!this.aimed && !this.film.playing) || !!this.flight || this.dark > 0)
    if (this.visitor.part && !this.joining && this.rooms.here([TOUCH])) void this.join()
    // on a very slow line somebody may come to a room before its stone: until it stands the picture is dark and time waits
    const at = this.flight || s.zone, lack = this.stocked && step === undefined && [this.lacking(at), this.bare(at)].includes(true), dt = step ?? (lack ? 0 : passed(real))
    if (lack) { this.post.shut = 0; if (!this.dark) { this.dark = t0; this.wait = new Bar() } const k = this.wait.step((t0 - this.dark) / 1000, this.owed(at).reduce((n, u) => n + this.weighs(u), 0) / (line.speed || 2) + 0.4 + 0.5 * this.needed(at).filter((z) => this.lits.get(z)?.ready === false).length); if (t0 - this.dark > 600 && (!s.bringing || k - s.brought > 0.01)) set({ bringing: true, brought: k }) } else { if (this.dark) { this.dark = 0; if (s.bringing) set({ bringing: false, brought: 0 }) } this.post.shut = step === undefined ? Math.min(1, this.post.shut + Math.min(0.25, real) * 3) : 1 }
    settle(step === undefined && this.post.fade > 0 && !lack ? dt : Infinity)
    this.gl.info.reset(); this.u.uTime.value = (this.u.uTime.value as number) + (s.still ? dt * 0.25 : dt)
    if (this.mix < 1) { this.mix = Math.min(1, this.mix + dt / 3.2); this.applyHour(this.to, this.mix); if (this.mix === 1) { this.redoCubes(s.zone); void this.heaven() } }
    else if (this.stale && t0 - this.stale > 600) this.redoCubes(s.zone, !this.hourly)
    this.inHand = this.inspect ? this.inHand + dt : 0; if (this.inspect) this.inspectFrame(dt)
    else if (this.film.playing) this.film.update(dt)
    else if (this.rig) this.rig(dt)
    else { inParts(dt, (part) => this.visitor.update(part)); if (step === undefined) this.stay(t0) }
    const c = this.camera, zone = this.inspect ? this.inspect.piece.slot.zone : this.flight ? this.flight : this.film.playing ? P.zoneUnder(c.position.x, c.position.z, c.position.y) : P.zoneIn(c.position.x, c.position.y, c.position.z); set({ zone }); const ours = touched() ? (this.lights ??= new Lights()) : null; if (ours) { stand({ room: zone, hour: s.hour, quality: this.tier }); ours.begin(s.hour) }
    for (const [q, k] of this.unwind) { const n = Math.abs(k) < 0.004 ? 0 : k * Math.exp(-dt * 5); this.turnWork(q, n); if (n) this.unwind.set(q, n); else this.unwind.delete(q) }
    const air = this.film.aerial, filming = this.film.playing && !this.inspect, target = filming ? this.filmExpo() : air ? this.expoAt('rim') : this.expoFor(zone, c.position.z); this.expo *= Math.pow(target / this.expo, 1 - Math.exp(-dt * (filming ? 5 : target > this.expo ? 1.8 : 2.6))); if (step === 0 || this.flew !== !!this.flight) { this.expo = target; this.post.snap = true; this.flew = !!this.flight }
    { const b = this.u.uOnRock!, t = air || ROCK.includes(zone) ? 1 : 0; b.value = step === 0 ? t : (b.value as number) + (t - (b.value as number)) * (1 - Math.exp(-dt * 4)) }
    { let w: readonly number[] = air && s.hour !== 'night' ? [1, 1, 1] : white(air ? 'rim' : zone, s.hour === 'night'); if (ours) w = ours.picture(air ? 'rim' : zone, w); const k = step === 0 ? 1 : 1 - Math.exp(-dt * 0.9); ['x', 'y', 'z'].forEach((a, i) => { const t = w[i]!, v = this.post.wb as unknown as Record<string, number>; v[a] += (t - v[a]) * k }) }
    const dark = this.cur.w[2]!
    for (const q of this.placed.values()) { const z = q.slot.zone, dim = DIM[q.piece.id] ?? 0, warm = q.piece.warmth ?? WARM[z], own = warm ? kelvin(warm) : null, set = ours?.lamp(z, q.piece.id, dt), k = (set?.k ?? 1) * ((q.piece.light ?? 1) * (LAMP[z] + (dim > 1 ? Math.max(0, 1 - LAMP[z]) * dark : 0)) * (this.inspect?.piece === q ? 1 + 2.4 * this.inspect.more : 1)) / this.expoAt(z), c = lampColour(white(z, s.hour === 'night'), own ? [own.r, own.g, own.b] : undefined); if (set?.tint) for (const i of [0, 1, 2] as const) c[i] *= set.tint[i]
      ;(q.uniforms.uKey.value as THREE.Vector3).set(...c).multiplyScalar(k); (q.uniforms.uRim.value as THREE.Vector3).set(0.86 * c[0], 0.95 * c[1], 1.1 * c[2]).multiplyScalar(k * (0.15 + (dim > 1 ? 0.3 * dark : 0)))
      const t = q.uniforms.uTorch.value as THREE.Vector4, at = dim && dark > 0.01 && (this.u.uTorch.value as THREE.Vector4).w <= 0 ? this.lit.get(q.piece.id) : undefined; if (at) t.set(at.x, at.y, at.z, ((FACING[q.piece.id]?.strong ?? 1) * dark * (0.97 + 0.03 * Math.sin((this.u.uTime.value as number) * 7.3 + at.x))) / this.expoAt(z)); else t.copy(this.u.uTorch.value as THREE.Vector4) }
    if (this.live.size || step === undefined || this.eyes) this.liveStep(dt, zone)
    const dust = this.scene.getObjectByName('dust') as THREE.Points | undefined
    if (dust) { const inside = INDOOR.includes(zone); const k = inside ? 0.16 : zone === 'cleft' ? 0.05 : 0.0; ((dust.material as THREE.RawShaderMaterial).uniforms.uCol.value as THREE.Vector3).set(1, 0.85, 0.65).multiplyScalar(k * 0.12) }
    // as many as may be made at a time are begun in one picture: at one a picture, a room of thirty works that was here already took thirty, a minute where a picture takes two seconds
    if (step === undefined || this.eyes) for (let had = -1; had < this.copying; ) { had = this.copying; this.stream() }
    if (this.rising.size) this.rise()
    this.cubeStep(); if (crawling() && this.bleak(this.aimed?.zone)) this.cubeStep()
    inParts(dt, (part) => this.wet.update(part)); this.torch(dt, s.torch && !this.inspect && !this.film.playing && !this.flight)
    this.already = s.rain && this.rain && !this.rain.whole ? Math.max(0, this.already - 1) : 0
    if (s.rain && !this.rested.was.equals(c.matrixWorld)) { this.rested.was.copy(c.matrixWorld); this.rested.at = performance.now() }
    this.homeward(performance.now())
    { if (this.drenched.update(dt, s.rain, this.rain?.fallen ?? 0, step === 0 || this.post.fade <= 0 || this.post.shut <= 0 || this.already > 0)) this.stale = performance.now(); const turn = this.rain?.update(this.already ? 60 : s.still ? dt * 0.5 : dt, s.rain, s.storm, c.position, this.seen(zone).some((z) => !INDOOR.includes(z)), !!(this.u.uWater.value as THREE.Vector4).x, this.drenched.ready); if (turn) { this.applyHour(this.to, this.mix); if (turn > 1) this.stale = performance.now() } }
    if (this.storm && this.rain) this.flash(dt, s.still)
    { const sees = this.seen(zone), w = this.u.uW.value as THREE.Vector3, free = !INDOOR.includes(zone); this.life?.update(dt, w.x + w.y, this.rain?.fallen ?? 0, this.inspect || this.film.playing || this.flight || s.phase !== 'walk' ? null : this.visitor.pos, free && sees.includes('court') && (ours?.life('court') ?? true), free && sees.includes('stepwell') && (ours?.life('stepwell') ?? true), s.still); this.cloth?.update(dt, sees.includes('bazaar'), this.visitor.pos, s.still); this.signs?.show(EVERY); this.marks?.update(dt, c.position, this.expo, s.phase === 'walk' && !this.flight, !this.inspect && !this.film.playing) }
    if (this.seen(zone).includes('frieze')) void this.panelling()
    if (this.stocked && step === undefined) this.missing(zone)
    if (this.stocked && step === undefined && (this.late.size || !this.hung || [...this.lits.values()].some((l) => !l.ready)) && [this.lacking(zone), this.bare(zone)].includes(true)) this.post.shut = 0 // the head has turned to it in this very picture
    this.show(zone, c, air, !this.eyes); this.panels?.update(this.expo, 0.7 - 0.3 * (this.u.uW.value as THREE.Vector3).z - 0.12 * (this.u.uRain.value as number), this.post.wb, this.post.seen, this.seen(zone).includes('court'))
    // the rooms' own light last, out of what weather and lightning have made of the common one in this very picture
    if (ours) ours.share(this.u, this.stoneU, this.placed.values())
    for (const [z, { gold, shade }] of Object.entries(TRIM)) { const u = this.stoneU.get(z), lift = shade + (1 - shade) * this.cur.w[2]; if (u) for (const [n, k] of [['uGoldCol', gold], ['uSky', lift], ['uLampCol', lift]] as const) (u[n].value as THREE.Vector3).copy(this.u[n].value as THREE.Vector3).multiplyScalar(k) }
    this.dusk(this.cur.w[2]!, this.seen(zone))
    if (ours) { ours.apply(this.u, (id) => { const r = id.replace(STANDS, ''); return r in EXPO ? r : null }, this.stoneU, [...this.placed.values()].map((q) => ({ uniforms: q.uniforms, slot: q.slot })), this.water, (this.u.uTorch.value as THREE.Vector4).w > 0, dt); this.u.uHaze.value = this.haze * ours.haze(air ? 'rim' : zone, dt) }
    if (this.clouds) { if (LOW && this.stocked) this.clouds.step(); this.clouds.update(step === 0 ? Infinity : dt, zone === 'rim' && !this.inspect, this.u.uW.value as THREE.Vector3, (this.u.uStorm.value as THREE.Vector4).x, covered(s.hour)) }
    this.post.moon = ((this.u.uW.value as THREE.Vector3).z > 0.003 && this.moon.uniforms.uMoonW.value.x > 0) || (this.clouds?.shown.x ?? 0) > 0
    const draw = (cam: THREE.PerspectiveCamera, to: THREE.WebGLRenderTarget | null) => { this.reflect(cam); if (cam === this.camera) this.veil(zone); this.gl.setClearColor(0x020202, 1); this.gl.setRenderTarget(this.post.scene); this.gl.clear(); this.gl.render(this.scene, cam); this.post.lid = this.inspect || this.film.playing || this.rig ? Math.min(1, this.post.lid + dt * 3) /* they have eyes of their own: the visitor stands still meanwhile */ : this.visitor.lid; this.post.settled = !!this.inspect && this.inHand > 1.5; this.post.wet.set((this.u.uWater.value as THREE.Vector4).x, s.still ? 9 : this.wet.out); this.post.run(cam, this.expo, this.u.uTime.value as number, null, to) }
    if (this.eyes) for (const e of this.eyes) draw(e.cam, e.to); else { draw(c, null); if (step === undefined && !lack && !this.inspect && s.phase === 'walk') void this.trueSky(zone) }
    this.stats = { calls: this.gl.info.render.calls, triangles: this.gl.info.render.triangles, programs: this.gl.info.programs?.length ?? 0, ms: performance.now() - t0, scale: this.scale }
    this.seenOnce = true
    if (step === undefined && this.took > 0) this.pace(this.took * 1000)
  }
  /** Tests and screenshots: load everything that can be seen from here, settle, draw. */
  async settle(near = true) {
    for (let k = 0; k < 400; k++) { const e = this.camera.position, z = get().zone; const todo = [...this.placed.values()].filter((q) => this.seen(z).includes(q.slot.zone) && Math.hypot(q.slot.x - e.x, q.slot.z - e.z) < 60 && q.state !== 3 && (!q.far || (near && !q.near && Math.hypot(q.slot.x - e.x, q.slot.z - e.z) < this.grade.near))); if (!todo.length && !this.busy && !this.cubeJobs.length) break; await new Promise((r) => setTimeout(r, 30)) }
  }
  teleport(x: number, z: number, yaw: number, pitch: number, y: number) { this.stopped.kept = false /* set down there, not walked */; this.film.stop(); this.visitor.place(x, z, yaw, pitch, y) }
  dispose() { this.dead = true; this.clouds?.dispose(); this.packUp(); this.drenched?.dispose(); this.gone.abort(); this.pull.abort(); this.signs?.dispose(); this.panels?.dispose(); this.rooms.stop(); this.reader.stop(); cancelAnimationFrame(this.raf); for (const v of this.live.values()) v.dispose(); this.live.clear(); this.ro.disconnect(); this.visitor.dispose(); this.helper?.stop(); this.wet.dispose(); this.clock.dispose(); for (const q of this.placed.values()) this.drop(q); for (const r of this.cubes.values()) r.dispose(); this.mirror?.dispose(); this.post.dispose(); this.gl.dispose() }
}
