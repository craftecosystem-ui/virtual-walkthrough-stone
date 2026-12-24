"""
The procession round the foot of the Court's wall: elephants, over them horses led by grooms, bulls and lions between.
  python scripts/world/beasts.py <out folder> [points to a side, default 1024] [only these, 65,67]
  python scripts/world/beasts.py --take <folder with depths from reliefs.mjs>      keeps what is needed of three scans under data/scans
Writes relief-<k>.png and relief-<k>.u16 as cuts.py does, on the same scale of heights. 65 four rows of elephants; 67 six rows of horses, bulls and lions.
After the wall of the Hazara Rama temple at Hampi (scan by renderman47, CC BY 4.0): the ten elephants and seven horses with their grooms are those of that wall, each in its own place, length, stride and
line of back, and what the scan still has of their bodies swells under them. Ear, eye, tusk, toes, ropes, bells, cloths and saddles, which weather and scanner took, were drawn for this museum.
Between them walks the elephant of Angkor (scan by Nicolasparizeau, CC BY 4.0), pressed flat, all of it the scan's; bulls and lions were drawn.
"""
import sys, os, json
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from scipy.interpolate import CubicSpline
here = os.path.dirname(os.path.abspath(__file__)); DATA = os.path.join(here, 'data/scans'); LOW, HIGH, TAU = -.12, .06, 2 * np.pi
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); rot = lambda a: np.array([np.cos(a), np.sin(a)])
def line(pts, n=120, close=False):
    p = np.array(pts, float); p = np.vstack([p, p[:1]]) if close else p; t = np.r_[0, np.cumsum(np.hypot(*np.diff(p[:, :2], axis=0).T))]; return CubicSpline(t, p, bc_type='periodic' if close else 'not-a-knot' if len(p) > 3 else 'natural')(np.linspace(0, t[-1], n))
class Stone:
    """A band `wide` by `tall` metres going round from right to left; x to the right, y up from its foot. Heights in metres over the ground."""
    def __init__(s, w, h, wide, tall, seed): s.w, s.h, s.wide, s.tall = w, h, wide, tall; s.m, s.k = wide / w, tall / h; s.H = np.zeros((h, w)); s.r = np.random.default_rng(seed)
    def at(s, x0, y0, x1, y1):
        i = np.arange(int(np.floor(x0 / s.m)), int(np.ceil(x1 / s.m)) + 1); j = np.arange(max(0, int(y0 / s.k)), min(s.h, int(np.ceil(y1 / s.k)) + 1)); X, Y = np.meshgrid((i + .5) * s.m, (j + .5) * s.k); return np.ix_(j, i % s.w), X, Y
    def limb(s, pts, high, n=90, soft=.0, sink=.0014, part=.5):
        """A round body along a bent line, [x, y, half as thick]: `high` metres at its fullest. `soft`: how gently it grows out of what is there; else the ground is cut back along it."""
        q = line(pts, n) if len(pts) > 2 else np.linspace(pts[0], pts[1], n); r = np.maximum(q[:, 2], .0008); top = high * (r / r.max()) ** part; p = r.max() * 1.1 + .004; ix, X, Y = s.at(q[:, 0].min() - p, q[:, 1].min() - p, q[:, 0].max() + p, q[:, 1].max() + p); z = np.zeros(X.shape); d = np.full(X.shape, -1.)
        for (x, y, _), a, h in zip(q, r, top): e = (X - x) ** 2 + (Y - y) ** 2; z = np.maximum(z, h * np.maximum(1 - e / (a * a), 0) ** .42); d = np.maximum(d, a - np.sqrt(e))
        s.put(ix, z, d, soft, sink); return q
    def put(s, ix, z, d, soft, sink):
        old = s.H[ix]
        if soft: f = np.maximum(soft - np.abs(old - z), 0) / soft; s.H[ix] = np.where(d > 0, np.maximum(old, z) + f * f * soft / 4 * ss(0, .006, d), old); return
        side = ss(-.0003, .0008, d); under = old - sink * ss(.004, 0, -d) * (d < 0) * (old > .003); s.H[ix] = under * (1 - side) + np.maximum(z, old + .0008) * side
    def over(s, poly, fn, sink=.0012, close=True):
        """Something thin laid on what is there, with a cut edge: fn(X, Y, how far inside) -> how much it adds."""
        q = line(poly, 160, True) if close else np.array(poly, float); ix, X, Y = s.at(*(q.min(0) - .006), *(q.max(0) + .006)); x0, y0 = X[0, 0] - s.m / 2, Y[0, 0] - s.k / 2; im = Image.new('L', (X.shape[1] * 4, X.shape[0] * 4)); ImageDraw.Draw(im).polygon([(float((a - x0) / s.m * 4), float((b - y0) / s.k * 4)) for a, b in q], fill=1); a = np.asarray(im) > 0
        g = (s.k / 4, s.m / 4); d = np.where(a, nd.distance_transform_edt(a, sampling=g), -nd.distance_transform_edt(~a, sampling=g)); d = d.reshape(X.shape[0], 4, X.shape[1], 4).mean((1, 3)); old = s.H[ix]; side = ss(-.0003, .0007, d); base = .35 * old + .65 * nd.gaussian_filter(old, (.004 / s.k, .004 / s.m))
        s.H[ix] = (old - sink * ss(.0035, 0, -d) * (d < 0)) * (1 - side) + (base + fn(X, Y, d)) * side
    def cord(s, pts, r, add, twist=0, n=140, dig=False, beads=0):
        """A rope, a seam or a fold that follows what it lies on; `dig` cuts a line instead."""
        q = line(pts, n) if len(pts) > 2 else np.linspace(pts[0], pts[1], n); p = r * 2 + .002; ix, X, Y = s.at(q[:, 0].min() - p, q[:, 1].min() - p, q[:, 0].max() + p, q[:, 1].max() + p); e = np.full(X.shape, 9.); t = np.zeros(X.shape); long = np.r_[0, np.cumsum(np.hypot(*np.diff(q[:, :2], axis=0).T))]
        for (x, y), l in zip(q[:, :2], long): u = np.hypot(X - x, Y - y); t = np.where(u < e, l, t); e = np.minimum(e, u)
        old = s.H[ix]
        if dig: s.H[ix] = old - add * np.exp(-(e / r) ** 2) * (old > .002); return
        f = np.sqrt(np.maximum(1 - (e / r) ** 2, 0)); f = f * (1 - .45 * ss(.55, 1, np.abs(np.sin(np.pi * t / twist + 1.2 * e / r))) if twist else 1) * (.45 + .55 * np.sqrt(np.abs(np.sin(np.pi * t / beads))) if beads else 1); s.H[ix] = np.where(e < r, nd.gaussian_filter(old, (.002 / s.k, .002 / s.m)) + add * f, old - .0009 * ss(.0022, 0, e - r))
    def knob(s, x, y, r, add, flat=1.): ix, X, Y = s.at(x - r * 1.6, y - r * 1.6, x + r * 1.6, y + r * 1.6); e = np.hypot(X - x, (Y - y) / flat) / r; old = s.H[ix]; s.H[ix] = np.where(e < 1, old + add * np.sqrt(np.maximum(1 - e * e, 0)), old - .0008 * ss(1.5, 1, e))
    def lay(s, x, z, y=0.): j = s.h - int(y / s.k); i = np.arange(int(x / s.m), int(x / s.m) + z.shape[1]) % s.w; b = slice(int(y / s.k), int(y / s.k) + z.shape[0]); ix = np.ix_(np.arange(b.start, min(b.stop, s.h)), i); s.H[ix] = np.maximum(s.H[ix], z[:s.h - b.start]) if z.min() >= 0 else s.H[ix] + z[:s.h - b.start]
# ---- what the wall at Hampi gives: for each elephant the place of the hollow under its chin, the gap between its legs, its rump and its back, in metres of the scan, from the left and from the top; feet at 2.94
TUSKERS = [(.24, .53, .80, 2.38), (1.27, 1.56, 1.88, 2.36), (2.15, 2.42, 2.68, 2.37), (2.88, 3.18, 3.45, 2.36), (3.73, 4.04, 4.33, 2.38), (4.72, 5.03, 5.30, 2.33), (5.54, 5.83, 6.11, 2.33), (6.36, 6.62, 6.90, 2.32), (7.36, 7.66, 7.94, 2.35), (8.23, 8.50, 8.78, 2.36)]
# the horses: the muzzle, the front leg, the rump, the back, the top of the head; the groom's middle and his head's top; feet at 2.02
HORSES = [(2.26, 2.42, 2.97, 1.62, 1.44, 2.13, 1.58), (3.42, 3.56, 4.06, 1.63, 1.49, 3.31, 1.62), (4.67, 4.80, 5.26, 1.61, 1.47, 4.53, 1.62), (5.59, 5.70, 6.16, 1.68, 1.49, 5.44, 1.63), (6.58, 6.70, 7.10, 1.63, 1.48, 6.44, 1.63), (7.45, 7.58, 7.97, 1.68, 1.49, 7.32, 1.59)]
def take(raw):
    S = 6000; D = np.fromfile(os.path.join(raw, 'hazara-rama-wall.f32'), 'float32').reshape(S, S); top = int(.3293 * S); M = 9 / S; info = {}
    def keep(name, a, m): a = np.maximum(a, 0); t = float(a.max()); Image.fromarray((a / t * 65535).astype('uint16')).save(os.path.join(DATA, name + '.png')); info[name] = [round(t, 5), m]; print(name, a.shape, round(t, 4))
    for name, y0, y1 in (('hampi-elephants', 2.24, 3.00), ('hampi-horses', 1.42, 2.10)):
        a = D[top + int(y0 / M):top + int(y1 / M)]; bad = nd.binary_dilation(a < 0, iterations=4); q = a * 9; g = nd.median_filter(q[::4, ::4], 41); g = nd.zoom(g, (q.shape[0] / g.shape[0], q.shape[1] / g.shape[1]), order=1); bad |= q - g > .055 * (np.abs(np.arange(S) * M - 7.17) < .09)[None] # a hole under one horse, and something thin that hung before the wall
        q = q[tuple(nd.distance_transform_edt(bad, return_distances=False, return_indices=True))]; q = nd.gaussian_filter(q, 5)[::4, ::4]; q -= np.minimum(nd.gaussian_filter(nd.percentile_filter(q[::3, ::3], 12, (120, 90)), 12).repeat(3, 0).repeat(3, 1)[:q.shape[0], :q.shape[1]], q); keep(name, q, round(4 * M, 6))
    for a, x0, y0, w, h in ((247, .285, .2050, .60, .505), (268, .2350, .2370, .60, .505)):
        S = 5000; f = os.path.join(raw, f'angkor-elephant-{a}.f32'); q = np.fromfile(f, 'float32').reshape(S, S)[int(y0 * S):int((y0 + h) * S):3, int(x0 * S):int((x0 + w) * S):3]; on = q > 0; q = np.where(on, q - q[on].min() + .02, 0); keep(f'angkor-{a}', q, 0)
    json.dump(info, open(os.path.join(DATA, 'beasts.json'), 'w'), indent=0)
def kept(name): t, m = json.load(open(os.path.join(DATA, 'beasts.json')))[name]; return np.asarray(Image.open(os.path.join(DATA, name + '.png'))).astype('float32') / 65535 * t, m
def swell(s, name, x, u, x0, x1, foot, y0, tall, much):
    """The scan's own body under what was drawn over it."""
    a, m = kept(name); k = u / tall; w, h = int((x1 - x0) * k / s.m), int((foot - y0) * k / s.k); j, i = np.meshgrid((foot - (np.arange(h) + .5) * s.k / k - y0) / m, (x0 + (np.arange(w) + .5) * s.m / k) / m, indexing='ij'); z = nd.map_coordinates(a, [j, i], order=1, mode='nearest') * k; ix = np.ix_(np.arange(min(h, s.h)), (int(x / s.m) + np.arange(w)) % s.w); z = z[:s.h]; old = s.H[ix]; s.H[ix] = old + much * np.clip(z - z.mean(), -.012, .016) * ss(.006, .016, old)
def elephant(s, x, u, k, dress, trunk):
    """Elephant k of the wall, `u` metres to its back, the hollow under its chin at x, its feet on the ground line."""
    hole, gap, rump, back = TUSKERS[k]; H = 2.94 - back; g, r = (gap - hole) / H, (rump - hole) / H; R = np.random.default_rng(650 + k * 7 + dress); y0 = .012; q = lambda *p: (x + p[0] * u, y0 + p[1] * u, *(v * u for v in p[2:])); L = lambda *l: [q(*p) for p in l]; st = (g - .5) * 1.4 + R.uniform(-.03, .05); J = lambda: R.uniform(-.012, .012)
    leg = lambda a, z, high, soft: (s.limb(L(*a), high, soft=soft, part=.25), s.limb(L((a[-1][0] - .012, .050, a[-1][2] * 1.06), (a[-1][0] - .020, .030, a[-1][2] * 1.16)), high * 1.03, 20, part=.2))
    def toes(cx, z, w): [s.over([q(cx - .02 + o * w + rr * np.cos(t), .026 + .034 * np.sin(t)) for t in np.linspace(0, TAU, 14)[:-1]], lambda X, Y, d: .0022 * np.sqrt(np.clip(d / (.016 * u), 0, 1)), sink=.0010) for o, rr in ((-.92, .017), (-.52, .020), (-.08, .021), (.36, .019))]
    leg([(.20, .46, .11), (.13 + st, .24, .080), (.10 + st * 1.5, .07, .078)], 0, .0125, 0); leg([(r - .24, .44, .12), (r - .22 - st, .25, .080), (r - .27 - st, .07, .076)], 0, .0125, 0)
    # tail with its tuft
    s.limb(L((r - .02, .74, .020), (r + .035, .60, .017), (r + .045, .42, .013), (r + .030 + .03 * J() * 40, .30, .010)), .0085); [s.limb(L((r + .034, .32, .012), (r + .02 + o, .22, .005)), .0095, 24) for o in (0, .022, .042)]
    # barrel, rump and shoulder; the back runs as on the wall
    s.limb(L((r - .155, .64, .165), (r - .27, .665, .255), (g + .10, .660, .272), (.30, .675, .262), (.20, .70, .20)), .0335, 110)
    s.limb(L((r - .17, .60, .165), (r - .155 + J(), .44, .135), (r - .135 + st * .5, .27, .098), (r - .165 + st, .08, .088)), .0365, soft=.005, part=.18); s.limb(L((r - .177 + st, .050, .094), (r - .185 + st, .028, .100)), .0375, 20, part=.2); toes(r - .19 + st, 0, .085)
    s.limb(L((.31, .62, .135), (.29, .44, .118), (.275 - st, .25, .092), (.27 - st * 1.4, .08, .088)), .0385, soft=.005, part=.18); s.limb(L((.258 - st * 1.4, .050, .094), (.250 - st * 1.4, .028, .100)), .0395, 20, part=.2); toes(.245 - st * 1.4, 0, .085)
    for a, b, c in ((.43, .40, .10), (.50, .44, .08)): s.cord(L((a, b), (a + .06, b + .05), (a + .12, b + .065)), .004, .0010, dig=True) # folds of the skin behind the shoulder
    for h in (.20, .235, .27): s.cord(L((.19 - st, h), (.27 - st, h - .018), (.355 - st, h)), .0022, .0007, dig=True); s.cord(L((r - .235 + st * .6, h), (r - .15 + st * .6, h - .018), (r - .065 + st * .6, h)), .0022, .0007, dig=True)
    swell(s, 'hampi-elephants', x - .32 * u, u, hole - .32 * H, rump + .05 * H, 2.94, 2.24, H, .30)
    # the cloth on its back: a border of beads, a hem with tassels, a flower or a net in the middle; under it the girth, behind it the crupper
    a, b, hem = .47, r - .235, .60 - .03 * (dress % 3); top = lambda t: .938 - .055 * (abs(t - .45) * 2) ** 2.2
    s.cord(L(((a + b) / 2 - .05, hem + .04), ((a + b) / 2 - .06, .50), ((a + b) / 2 - .05, .395)), .0042, .0024, twist=.007); s.cord(L((b - .02, .80), (r - .12, .78), (r - .015, .70)), .0034, .0022, twist=.006); s.cord(L((b - .02, .76), (r - .12, .735), (r - .010, .66)), .0034, .0022, twist=.006)
    if dress % 5 != 4:
        poly = [q(a + .015, top(0)), *[q(a + (b - a) * t, top(t)) for t in np.linspace(.15, .85, 7)], q(b - .01, top(1)), q(b + .012, (hem + .92) / 2), q(b + .004, hem + .010), *[q(b + (a - b) * t, hem - .012 * np.sin(np.pi * t)) for t in np.linspace(.1, .9, 7)], q(a - .004, hem + .010), q(a - .012, (hem + .92) / 2)]
        kind = dress % 3; cx, cy = q((a + b) / 2, (hem + .90) / 2)
        def cloth(X, Y, d):
            z = .0036 + .0011 * ss(.0035, .0020, d) - .0014 * np.exp(-((d - .0052) / .0008) ** 2) - .0014 * np.exp(-((d - .0140) / .0008) ** 2); band = np.exp(-((d - .0096) / .0026) ** 2); t = np.arctan2(Y - cy, X - cx); z = z + .0013 * band * np.abs(np.sin((X * 1.0 + Y * .9) / .0052 * np.pi)) ** .7; e = np.hypot(X - cx, Y - cy) / u; inn = ss(.0150, .0175, d)
            if kind == 0: z = z + inn * (.0030 * ss(.105, .095, e) * (.35 + .65 * np.abs(np.cos(t * 4)) ** .6) * ss(.018, .03, e) + .0030 * ss(.026, .020, e))
            elif kind == 1: p, v = (X - Y) / .0135, (X + Y) / .0135; z = z + inn * (.0014 * np.maximum(np.exp(-((p % 1 - .5) / .11) ** 2), np.exp(-((v % 1 - .5) / .11) ** 2)) + .0018 * np.exp(-(((p % 1) - .0) ** 2 + ((v % 1) - .0) ** 2) / .03) + .0018 * np.exp(-(((p % 1) - 1) ** 2 + ((v % 1) - 1) ** 2) / .03))
            else: z = z + inn * .0016 * np.abs(np.sin((Y - .10 * (X - cx) ** 2 / u) / .0075 * np.pi)) ** 1.5
            return z
        s.over(poly, cloth, sink=.0018)
        for t in np.linspace(.06, .94, 9): v = q(b + (a - b) * t, hem - .012 * np.sin(np.pi * t)); s.limb([(v[0], v[1], .0022), (v[0] - .0004, v[1] - .0105, .0036)], s.H[int(max(v[1] - .006, 0) / s.k), int(v[0] / s.m) % s.w] + .0030, 14, sink=.0008)
        s.limb(L(((a + b) / 2 - .13, .945, .030), ((a + b) / 2, .955, .034), ((a + b) / 2 + .13, .940, .030)), .0290, 40); [s.cord(L(((a + b) / 2 + o, .985), ((a + b) / 2 + o + .012, .92)), .0022, .0010, dig=True) for o in (-.09, -.03, .03, .09)] # a pad to sit on
    # the rope round its neck with a bell, before the head goes over it
    for o in (0, .040) if dress % 2 else (0,): s.cord(L((.40 - o, .915), (.405 - o, .70), (.33 - o, .47 + o * .5), (.17, .40 + o), (.085, .455 + o)), .0046, .0030, twist=0 if dress % 2 else .0085, beads=.0088 if dress % 2 else 0)
    v = q(.205, .345); s.limb([(v[0], v[1] + .012, .0040), (v[0], v[1] + .002, .0092), (v[0], v[1] - .006, .0104)], .0440, 24); s.cord([(v[0] - .009, v[1] - .009), (v[0], v[1] - .0115), (v[0] + .009, v[1] - .009)], .0011, .0010, dig=True); s.knob(v[0], v[1] - .0155, .0028, .0060)
    # trunk, head with its two domes, cheek
    T = {'down': [(-.045, .60, .105), (-.115, .47, .080), (-.150, .33, .060), (-.150, .19, .046), (-.110, .085, .035), (-.045, .065, .026), (-.020, .105, .017)],
         'curl': [(-.045, .60, .105), (-.125, .48, .080), (-.180, .35, .060), (-.200, .23, .046), (-.160, .135, .036), (-.085, .140, .028), (-.075, .200, .021), (-.115, .215, .014)],
         'mouth': [(-.045, .60, .105), (-.135, .49, .078), (-.195, .37, .058), (-.175, .255, .046), (-.095, .225, .037), (-.035, .290, .029), (-.020, .380, .020)],
         'reach': [(-.045, .60, .105), (-.130, .50, .078), (-.200, .41, .058), (-.265, .345, .044), (-.320, .335, .033), (-.355, .375, .024), (-.350, .415, .015)]}[trunk]
    t = s.limb(L(*T), .0400, 150, part=.30); s.limb(L((.17, .755, .165), (.06, .735, .168), (-.030, .645, .125)), .0415, 60, soft=.004, part=.3); s.limb(L((.115, .885, .085), (.045, .860, .088)), .0390, 30, soft=.014, part=.4); s.limb(L((.045, .530, .060), (.10, .585, .075)), .0395, 30, soft=.003, part=.3)
    n = len(t); w = np.gradient(t[:, :2], axis=0); w /= np.hypot(*w.T)[:, None]; long = np.r_[0, np.cumsum(np.hypot(*np.diff(t[:, :2], axis=0).T))]; l = long[int(n * .20)]
    while l < long[-1] * .97: # the rings of the trunk, closer the thinner it is
        i = min(n - 2, int(np.searchsorted(long, l))); a, b = t[i], np.array([-w[i, 1], w[i, 0]]); f = w[i]; s.cord([a[:2] + b * a[2] * v + f * a[2] * .28 * (1 - v * v) for v in np.linspace(-.97, .97, 9)], .0015, .0016, n=36, dig=True); l += .0052 + .10 * a[2]
    if trunk in ('curl', 'reach') and dress % 2: # a branch it carries
        e = t[-1][:2]; [s.over([e + rot(a) * v * .058 * u * 1.6 + np.array([-np.sin(a), np.cos(a)]) * o * .017 * u * 1.6 for v, o in ((0, 0), (.35, .9), (.7, .7), (1, 0), (.7, -.7), (.35, -.9))], lambda X, Y, d: .0075 + .002 * ss(0, .002, d)) for a in (1.2, 1.9, 2.6, 3.3)]
    # brow band and the net on its forehead
    if dress % 3 != 1: s.cord(L((.165, .905), (.075, .80), (-.045, .700), (-.128, .600)), .0036, .0024, beads=.0074); s.cord(L((.050, .925), (.020, .82), (-.060, .745)), .0028, .0020, beads=.0064); v = q(-.045, .705); s.knob(v[0], v[1], .0068, .0036); s.knob(v[0], v[1], .0030, .0020)
    # eye: ball, lids, the fold under it and the wrinkles behind
    v = q(.030, .690); s.over([(v[0] + .0078 * np.cos(a) - .001 * np.sin(a), v[1] + .0050 * np.sin(a) * (1 if np.sin(a) > 0 else .8)) for a in np.linspace(0, TAU, 16)[:-1]], lambda X, Y, d: -.0012 + .0034 * ss(0, .0022, d), sink=.0014); s.knob(v[0] - .0004, v[1], .0015, -.0010)
    s.cord([(v[0] - .0105, v[1] - .0005), (v[0] - .002, v[1] + .0082), (v[0] + .0100, v[1] + .0010)], .0015, .0017); s.cord([(v[0] - .0095, v[1] - .0030), (v[0], v[1] - .0082), (v[0] + .0105, v[1] - .0010)], .0013, .0013)
    [s.cord([(v[0] + .012, v[1] + o), (v[0] + .020, v[1] + o * 1.9 - .001)], .0011, .0008, n=30, dig=True) for o in (-.004, 0, .004)]
    # lip and tusk, a ring round it
    s.cord(L((-.050, .478), (.010, .505), (.085, .560)), .0026, .0022, dig=True); s.limb(L((-.012, .515, .034), (-.090, .462, .029), (-.165, .452, .022), (-.225, .485, .008)), .0475, 50, part=.2); v = L((-.080, .497), (-.092, .432)); s.cord(v, .0026, .0018)
    # the ear: its upper rim folded over, ribs that spread, a hem that waves; a hanging of beads in some
    c, z = np.array(q(.245, .665)), np.array((.128, .168)) * u; wave = R.uniform(0, TAU); lean = R.uniform(-.10, .14)
    def rim(a): f = 1 + .055 * np.sin(5 * a + wave) * (np.sin(a) < .3) - .13 * max(0, -np.cos(a)) * (np.sin(a) < 0); e = np.array([np.cos(a) * (1.12 if np.sin(a) > 0 else .86), np.sin(a) * (1.0 if np.sin(a) > 0 else 1.30)]) * f * z; return c + np.array([e[0] * np.cos(lean) - e[1] * np.sin(lean), e[0] * np.sin(lean) + e[1] * np.cos(lean)])
    P = [rim(a) for a in np.linspace(0, TAU, 25)[:-1]]
    def flap(X, Y, d): t = np.arctan2(Y - c[1] - .06 * u, X - c[0] + .10 * u); e = np.hypot(X - c[0] + .10 * u, Y - c[1] - .06 * u) / u; return .0050 + .0034 * np.exp(-((d - .0030) / .0022) ** 2) * ss(-.9, .3, (Y - c[1]) / (.15 * u)) - .0022 * ss(.006, .016, d) + .0014 * np.sin(t * 9 + 2.2 * e) * ss(.07, .20, e) * ss(.0, .006, d) + .0010 * ss(.12, 0, e)
    s.over(P, flap, sink=.0026)
    s.cord([rim(a) * .86 + c * .14 for a in np.linspace(.15, 2.7, 12)], .0018, .0016, dig=True) # where the rim turns over
    if dress % 4 == 2: v = rim(-np.pi / 2); [s.knob(v[0] + .0004 * i, v[1] - .004 - .0062 * i, .0031 + .0003 * i, .0046) for i in range(3)]
def angkor(s, x, u, name):
    """The elephant of Angkor pressed into the band: its depths made small, small forms (ropes, folds, bells) less so than the great. Its feet on the ground line, `u` metres to its back."""
    a, _ = kept(name); S = 5000 / 3; a = a[:int(a.shape[0] * (.935 if '247' in name else .832))]; on = a > 0; on[:, :] = nd.binary_opening(on, iterations=2); fill = a[tuple(nd.distance_transform_edt(~on, return_distances=False, return_indices=True))]; w, h = int(u * 1.03 * a.shape[1] / a.shape[0] / s.m), int(u * 1.03 / s.k)
    mid = nd.gaussian_filter(fill, S * .006); wide = nd.gaussian_filter(fill, S * .030); lo, hi = np.percentile(a[on], [3, 98]); z = .012 + .024 * np.clip((mid - lo) / (hi - lo), 0, 1.1) + .30 * u / .47 * np.clip(mid - wide, -.030, .030); d = nd.distance_transform_edt(on) / S; z = (z + 2.2 * (fill - mid) * u / .47 * ss(.001, .014, d)) * ss(0, .0035, d) ** .6 * (.70 + .30 * ss(0, .045, d) ** .5) * on
    j, i = np.meshgrid((h - 1 - np.arange(h)) / h * a.shape[0], (np.arange(w) + .5) / w * a.shape[1], indexing='ij'); z = nd.map_coordinates(nd.gaussian_filter(z, max(.4, .45 * a.shape[0] / h)), [j, i], order=1, mode='constant'); s.lay(x, np.maximum(z, 0), .012)
def horse(s, x, u, k, dress):
    """Horse k of the wall and the groom who leads it; `u` metres from the ground to its back, its muzzle at x."""
    muz, fore, rump, back, crown, gx, gy = HORSES[k]; H = 2.02 - back; r, f, hd = (rump - muz) / H, (fore - muz) / H, (2.02 - crown) / H; R = np.random.default_rng(670 + 13 * k + dress); y0 = .009; q = lambda *p: (x + p[0] * u, y0 + p[1] * u, *(v * u for v in p[2:])); L = lambda *l: [q(*p) for p in l]; lift = R.uniform(0, 1) < .6; st = R.uniform(-.05, .05)
    def leg(p, high, soft, hoof): s.limb(L(*p), high, 60, soft=soft, part=.30); a, b = p[-1][:2]; s.over([q(a + v, b + w) for v, w in ((-.034, .035), (.030, .035), (.036, -.020), (.040, -.045), (-.060, -.045), (-.050, -.015))], lambda X, Y, d: .0016 + .0008 * ss(0, .003, d), sink=.0008); s.knob(*q(*p[len(p) // 2][:2]), .030 * u, .0008)
    hind = lambda o, high, soft: leg([(r - .17, .56, .150), (r - .13 + o, .38, .084), (r - .075 + o, .25, .050), (r - .11 + o, .06, .046)], high, soft, 0)
    hind(-.12 - st, .0085, 0); leg([(f + .02, .52, .095), (f - .03 - st, .30, .056), (f - .02 - st, .18, .045), (f - .05 - st, .06, .042)], .0085, 0, 0)
    s.limb(L((r - .07, .80, .030), (r + .035, .72, .050), (r + .060, .48, .052), (r + .030 + st * .4, .24, .018)), .0125); [s.cord(L((r - .05 + o * .4, .80), (r + .015 + o, .66), (r + .032 + o, .42), (r + .022 + o * .5, .27)), .0014, .0011, dig=True) for o in (-.004, .022, .046)]
    s.limb(L((r - .125, .740, .175), (r - .27, .735, .228), ((r + f) / 2 + .02, .705, .222), (f + .15, .720, .235), (f + .03, .730, .190)), .0235, 100); hind(.02 + st, .0255, .004)
    if lift: leg([(f + .05, .62, .130), (f - .09, .47, .070), (f - .055, .33, .048), (f + .01, .24, .044)], .0260, .004, 0)
    else: leg([(f + .05, .62, .130), (f + .04 + st, .33, .062), (f + .05 + st, .20, .048), (f + .02 + st, .06, .044)], .0260, .004, 0)
    swell(s, 'hampi-horses', x - .05 * u, u, muz - .05 * H, rump + .05 * H, 2.02, 1.42, H, .25)
    c = hd - 1.24 # how high it holds its head
    s.limb(L((f + .10, .80, .215), (f * .75 + .09, .95 + c * .2, .172), (.215 + f * .05, 1.06 + c * .5, .130), (.165, 1.09 + c * .72, .100)), .0250, 60, soft=.006, part=.3)
    s.limb(L((.150, 1.105 + c * .72, .098), (.075, .985 + c * .72, .078), (.005, .870 + c * .72, .055), (-.025, .815 + c * .72, .050)), .0270, 60, soft=.002, part=.3); e = lambda a, b: q(a, b + c * .72)
    s.limb([(*e(.150, 1.045), .078 * u), (*e(.105, .955), .054 * u)], .0275, 30, soft=.002, part=.3) # the jaw
    for i in range(11): v = i / 10; a = (.215 + (f + .10 - .215) * v ** 1.1, 1.165 + c * .72 - (.245 + c * .60) * v); s.limb(L((a[0] - .035, a[1] - .005, .020), (a[0] + .030, a[1] - .030, .026), (a[0] + .062, a[1] - .105 - .012 * (i % 2), .007)), .0285 + .0008 * (i % 2), 26, sink=.0008) # the mane, lock by lock
    for o in (0, .050): s.over([e(.150 + o, 1.165), e(.140 + o, 1.225), e(.165 + o, 1.275), e(.190 + o, 1.220), e(.192 + o, 1.165)], lambda X, Y, d: .0036 - .0022 * ss(.0014, .0030, d))
    v = e(.105, 1.060); s.over([(v[0] + .0052 * np.cos(a), v[1] + .0034 * np.sin(a)) for a in np.linspace(0, TAU, 14)[:-1]], lambda X, Y, d: -.0008 + .0026 * ss(0, .0016, d)); s.cord([(v[0] - .0065, v[1]), (v[0], v[1] + .0052), (v[0] + .0065, v[1] + .0006)], .0011, .0011, n=40); v = e(-.040, .845); s.knob(*v, .0018, -.0014); s.cord([e(-.062, .800), e(-.010, .803), e(.028, .835)], .0011, .0010, n=40, dig=True)
    for p in ((e(-.045, .890), e(.020, .895), e(.058, .868)), (e(.085, 1.175), e(.135, 1.080), e(.165, .970)), (e(.025, .890), e(.085, .995), e(.140, 1.100))): s.cord(p, .0020, .0015, n=50, beads=.0048 if dress % 2 else 0)
    # breast strap with bells, saddle with its cloth, girth, crupper
    s.cord(L((f + .24, .800), (f + .06, .705), (f - .055, .665)), .0028, .0019, beads=.0056); [s.knob(*q(f - .02 + .085 * i, .640 + .035 * i), .0034, .0034) for i in range(3)]; a, b = f + .235, r - .265; m = (a + b) / 2; s.cord(L((m, .70), (m - .01, .60), (m, .535)), .0030, .0018); s.cord(L((b, .86), (r - .12, .855), (r - .01, .77)), .0024, .0016, twist=.005)
    s.over([q(a, .925), q(m, .905), q(b, .930), q(b + .02, .77), q(b - .01, .620), q(m, .595), q(a + .01, .620), q(a - .02, .77)], lambda X, Y, d: .0028 + .0010 * ss(.0030, .0016, d) - .0012 * np.exp(-((d - .0045) / .0007) ** 2) + ss(.0060, .0075, d) * .0011 * np.abs(np.sin((X + (Y if dress % 2 else -Y)) / .0060 * np.pi)), sink=.0014); s.limb(L((a + .03, .985, .016), (a + .05, .940, .034), (m, .915, .036), (b - .06, .945, .036), (b - .02, 1.000, .018)), .0295, 60)
    # the groom: he goes before it and looks back, or walks ahead; one hand at the bridle
    g = (gx - muz) / H; t = min(1.02, (2.02 - gy) / H); face = 1 if k % 2 == 0 else -1; G = lambda *p: q(g + p[0] * 1.2 * face, p[1] * t, *p[2:]); K = lambda *l: [G(*p) for p in l]
    for o, h in ((.050, .0105), (-.055, .0145)): s.limb(K((o * .6, .47, .076), (o * 1.05, .27, .056), (o * 1.15, .075, .036)), h, 40, part=.4); s.limb(K((o * 1.15 - .012, .035, .026), (o * 1.15 + .055, .026, .017)), h, 20)
    s.limb(K((0, .52, .096), (.004, .63, .092), (-.002, .725, .118)), .0185, 40, part=.4); s.over([G(-.080, .558), G(0, .553), G(.080, .558), G(.104, .46), G(.112, .34), G(.062, .290 + .04 * (k % 2)), G(0, .315), G(-.060, .285), G(-.110, .33), G(-.102, .46)], lambda X, Y, d: .0030 + .0010 * np.sin((X * face - x) / .0052 * np.pi) * ss(0, .003, d) + .0010 * ss(.0024, .0012, d), sink=.0014); s.cord(K((-.088, .548), (0, .535), (.088, .550)), .0028, .0022) # cloth and sash
    s.limb(K((-.092, .765, .048), (-.150, .640, .038), (-.085, .550, .031)), .0190, 40, part=.4); E = e(.02, .885); W = G(.085, .780); s.limb([(W[0], W[1], .046 * u), ((W[0] + E[0]) / 2, min(W[1], E[1]) - .045 * u, .037 * u), (E[0] - .012 * u, E[1] - .012 * u, .028 * u)] if face > 0 else [(*G(.088, .765), .046 * u), (*G(.150, .650), .038 * u), (*G(.200, .730), .030 * u)], .0225, 40, part=.4)
    s.limb(K((0, .82, .050), (.004, .87, .050)), .0165, 16); s.limb(K((.004, .935, .076), (.012, .895, .066)), .0235, 24, part=.3); s.limb(K((-.034, .985, .062), (.004, 1.012, .070), (.038, .982, .050)), .0255, 30, part=.3); [s.cord(K((-.080, .975 + o), (0, 1.010 + o), (.074, .966 + o)), .0011, .0010, n=40, dig=True) for o in (-.012, .012)] # head and turban
    v = G(.036, .915); s.knob(*v, .0019, .0012); s.cord(K((.012, .938), (.040, .942), (.062, .930)), .0010, .0008, n=30); s.limb(K((.066, .925, .008), (.080, .900, .013)), .0215, 14); s.cord(K((.048, .872), (.070, .876)), .0010, .0010, n=24, dig=True); s.knob(*G(-.030, .905), .0030, .0020); s.cord(K((-.060, .815), (.005, .795), (.065, .815)), .0016, .0013, beads=.0036)
def bull(s, x, u, dress):
    """A humped bull, drawn, with horns that rise, a dewlap in folds, a garland and a bell; `u` metres to its back, its muzzle at x."""
    y0 = .009; R = np.random.default_rng(690 + dress); q = lambda *p: (x + p[0] * u, y0 + p[1] * u, *(v * u for v in p[2:])); L = lambda *l: [q(*p) for p in l]; st = R.uniform(-.06, .06); f, r = .52, 1.60
    def leg(p, high, soft): s.limb(L(*p), high, 60, soft=soft, part=.3); a, b = p[-1][:2]; s.over([q(a + v, b + w) for v, w in ((-.050, .020), (.050, .020), (.056, -.030), (.050, -.060), (-.070, -.060), (-.066, -.020))], lambda X, Y, d: .0018 - .0014 * np.exp(-((X - x - (a - .012) * u) / .0007) ** 2), sink=.0008); s.knob(*q(p[-1][0] + .035, .125), .018 * u, .0012)
    leg([(r - .20, .52, .13), (r - .22 - st, .34, .075), (r - .16 - st, .22, .052), (r - .20 - st, .07, .052)], .0090, 0); leg([(f + .05, .50, .11), (f - .04 - st, .30, .062), (f - .06 - st, .07, .052)], .0090, 0)
    s.cord(L((r - .06, .93), (r + .035, .86), (r + .055, .60), (r + .035, .36)), .0030, .0085, twist=.007); s.limb(L((r + .036, .37, .020), (r + .040, .27, .036), (r + .030, .17, .008)), .0120, 30)
    s.limb(L((r - .15, .745, .200), (r - .32, .725, .252), (1.02, .690, .262), (f + .20, .705, .262), (f + .08, .735, .200)), .0240, 100, part=.4)
    leg([(r - .17, .58, .165), (r - .12 + st, .36, .088), (r - .05 + st, .235, .056), (r - .09 + st, .07, .054)], .0262, .005); leg([(f + .13, .62, .150), (f + .11 + st, .33, .070), (f + .10 + st, .07, .054)], .0265, .005)
    s.limb(L((f + .30, .95, .085), (f + .20, 1.045, .100), (f + .13, .985, .105)), .0262, 40, soft=.010, part=.4) # the hump
    s.limb(L((f + .13, .80, .200), (f - .06, .86, .165), (f - .20, .925, .125)), .0268, 50, soft=.008, part=.3); s.limb(L((f - .20, .80, .050), (f - .08, .62, .075), (f + .06, .50, .060)), .0215, 40, soft=.005) # neck and dewlap
    for o in (0, .05, .10): s.cord(L((f - .20 + o, .80 - o * .3), (f - .10 + o, .64 - o * .3), (f + .02 + o, .53)), .0016, .0015, dig=True)
    s.limb(L((f - .20, .965, .108), (f - .32, .870, .088), (f - .42, .765, .064), (f - .455, .725, .058)), .0290, 60, soft=.004, part=.3)
    s.limb(L((f - .235, 1.05, .030), (f - .30, 1.13, .028), (f - .33, 1.24, .021), (f - .27, 1.34, .006)), .0300, 50); s.limb(L((f - .170, 1.05, .026), (f - .150, 1.14, .024), (f - .165, 1.24, .018), (f - .20, 1.32, .006)), .0235, 50); [s.cord([q(f - .27 - .017 * i + .02, 1.075 + .03 * i), q(f - .305 - .010 * i + .005, 1.065 + .03 * i)], .0009, .0009, n=24, dig=True) for i in range(4)]
    s.over(L((f - .165, 1.010), (f - .10, 1.045), (f - .01, 1.010), (f + .015, .965), (f - .05, .935), (f - .13, .945)), lambda X, Y, d: .0040 - .0022 * ss(.0012, .0040, d), sink=.0016)
    v = q(f - .272, .945); s.over([(v[0] + .0056 * np.cos(a), v[1] + .0036 * np.sin(a)) for a in np.linspace(0, TAU, 14)[:-1]], lambda X, Y, d: -.0008 + .0028 * ss(0, .0017, d)); s.cord([(v[0] - .0070, v[1]), (v[0], v[1] + .0058), (v[0] + .0070, v[1] + .0004)], .0012, .0013, n=40); s.knob(*q(f - .470, .752), .0022, -.0016); s.cord(L((f - .500, .695), (f - .440, .690), (f - .395, .725)), .0012, .0011, n=40, dig=True); s.cord(L((f - .465, .800), (f - .400, .790), (f - .350, .750)), .0022, .0016, n=50, twist=.005)
    s.cord(L((f + .10, 1.02), (f + .06, .82), (f - .02, .62), (f - .08, .545)), .0036, .0026, beads=.0072); s.cord(L((f + .05, 1.01), (f - .00, .82), (f - .08, .65), (f - .13, .585)), .0024, .0018, twist=.0055); v = q(f - .085, .490); s.limb([(v[0], v[1] + .010, .0032), (v[0], v[1], .0078), (v[0], v[1] - .005, .0086)], .0290, 24)
    poly = L((f + .40, .955), (f + .62, .935), (r - .30, .965), (r - .27, .80), (r - .31, .615), (f + .62, .590), (f + .38, .615), (f + .36, .80)); s.over(poly, lambda X, Y, d: .0028 + .0011 * ss(.0030, .0016, d) - .0012 * np.exp(-((d - .0048) / .0007) ** 2) + ss(.0064, .008, d) * .0013 * np.maximum(np.abs(np.sin((X + Y) / .0100 * np.pi)), np.abs(np.sin((X - Y) / .0100 * np.pi))) ** 5, sink=.0014)
def lion(s, x, u, dress):
    """A lion that looks back at who walks behind it, as at the foot of old temples: mane in rows of curls, a paw raised, the tail over its back. Drawn."""
    y0 = .009; q = lambda *p: (x + p[0] * u, y0 + p[1] * u, *(v * u for v in p[2:])); L = lambda *l: [q(*p) for p in l]; f, r = .36, 1.42
    def leg(p, high, soft): s.limb(L(*p), high, 60, soft=soft, part=.3); a, b = p[-1][:2]; s.limb(L((a + .02, b, .058), (a - .06, b - .012, .050)), high + .001, 20, part=.3); [s.cord(L((a - .105 + .035 * i, b + .030 - .008 * abs(i - 1)), (a - .100 + .035 * i, b - .035)), .0011, .0013, n=30, dig=True) for i in range(3)]
    leg([(r - .22, .52, .12), (r - .30, .32, .070), (r - .22, .20, .055), (r - .27, .055, .055)], .0090, 0); leg([(f + .14, .50, .12), (f - .02, .46, .080), (f - .14, .40, .062), (f - .16, .52, .055)], .0110, 0)
    s.limb(L((r - .06, .80, .034), (r + .08, .90, .034), (r + .06, 1.10, .032), (r - .12, 1.17, .030), (r - .28, 1.10, .028), (r - .30, 1.20, .024)), .0135, 90); s.limb(L((r - .30, 1.17, .030), (r - .34, 1.27, .052), (r - .27, 1.36, .010)), .0165, 30)
    s.limb(L((r - .15, .72, .170), (r - .34, .68, .170), (.80, .69, .178), (f + .20, .74, .220), (f + .10, .76, .200)), .0240, 100, part=.4); leg([(r - .17, .60, .165), (r - .19, .38, .100), (r - .06, .24, .064), (r - .10, .055, .060)], .0262, .006); leg([(f + .17, .62, .150), (f + .16, .34, .088), (f + .14, .055, .064)], .0265, .006)
    [s.cord(L((.74 + .07 * i, .56), (.78 + .07 * i, .66), (.80 + .07 * i, .76)), .0022, .0009, dig=True) for i in range(4)] # ribs
    s.limb(L((f + .14, .80, .230), (f + .10, 1.00, .235)), .0275, 40, soft=.006, part=.3)
    for ring, (rad, n) in enumerate(((.300, 19), (.245, 16), (.190, 13))): # the mane, curl by curl
        for i in range(n): a = TAU * (i + .5 * (ring % 2)) / n; c = q(f + .10 + rad * np.cos(a), .985 + rad * 1.06 * np.sin(a)); s.knob(c[0], c[1], .038 * u, .0062 + .0012 * ring); s.cord([(c[0] + .019 * u * np.cos(b) * (1 - b / 9), c[1] + .019 * u * np.sin(b) * (1 - b / 9)) for b in np.linspace(a, a + 6, 12)], .0009, .0010, n=40, dig=True)
    c = q(f + .10, .985); at = lambda a, b: (c[0] + a * u, c[1] + b * u); s.limb([(*at(0, .045), .130 * u), (*at(0, -.050), .115 * u)], .0370, 24, part=.3); s.limb([(*at(0, .060), .034 * u), (*at(0, -.020), .040 * u), (*at(0, -.050), .052 * u)], .0415, 24, soft=.004)
    for k in (-1, 1):
        s.limb([(*at(k * .036, -.075), .044 * u), (*at(k * .062, -.080), .034 * u)], .0415, 16, soft=.002); v = at(k * .062, .028); s.over([(v[0] + .0050 * np.cos(a), v[1] + .0036 * np.sin(a) + .0008 * k * np.cos(a)) for a in np.linspace(0, TAU, 14)[:-1]], lambda X, Y, d: -.0010 + .0032 * ss(0, .0018, d), sink=.0014); s.cord([at(k * .020, .052), at(k * .065, .080), at(k * .110, .050)], .0020, .0024, n=40)
        s.over([at(k * .085, .135), at(k * .105, .205), at(k * .150, .195), at(k * .150, .125)], lambda X, Y, d: .0050 - .0026 * ss(.0012, .0034, d))
        for i in range(3): s.cord([at(k * (.040 + .012 * i), -.068 - .012 * i), at(k * .10, -.066 - .020 * i)], .0007, .0007, n=24, dig=True)
    s.over([at(-.030, -.028), at(0, -.022), at(.030, -.028), at(.012, -.052), at(-.012, -.052)], lambda X, Y, d: .0024 * ss(0, .002, d)); s.cord([at(-.090, -.105), at(-.045, -.128), at(0, -.112), at(.045, -.128), at(.090, -.105)], .0018, .0040, n=70, dig=True)
    s.cord(L((f - .13, .74), (f + .10, .655), (f + .33, .74)), .0030, .0022, beads=.0064)
def ledge(s, seed):
    """The strip of ground they walk on, the joints between the blocks, chips along their edges."""
    y = (np.arange(s.h) + .5) * s.k; X = (np.arange(s.w) + .5) * s.m; r = np.random.default_rng(seed); wob = nd.gaussian_filter1d(r.standard_normal(s.w), 30, mode='wrap'); wob = wob / wob.std() * .0008; f = ss(.0120, .0100, y[:, None] - wob[None]); s.H = s.H * (1 - f) + .0105 * f
def worn(H, m, k, seed):
    """Four hundred years of legs, hands and rain: the high places rubbed, some animals nearly smooth and others crisp, chips, and the grain of our own stone."""
    r = np.random.default_rng(seed); blur = lambda a, d: nd.gaussian_filter(a, (d / k, d / m), mode=('nearest', 'wrap')); cloud = lambda d: (lambda q: q / q.std())(blur(r.standard_normal(H.shape), d)); H = blur(H, .0004); rub = ss(-.3, 1.7, cloud(.07)); old = blur(H, .0030); H = H * (1 - .72 * rub) + (old - .0012 * ss(.012, .03, old)) * .72 * rub
    c = ss(1.7, 3.4, cloud(.007) + .5 * cloud(.0025)); H = H - .0032 * c * ss(.008, .024, H); g = cloud(.0011); return H + .00008 * g + .0011 * cloud(.05) * .4
def rows(n, over, wide, tall, count, lay, seed):
    w, h = n * over, n * over // count; out = []
    for i in range(count):
        s = Stone(w, h, wide, tall, seed + i); marks = lay(s, i); ledge(s, seed + 50 + i); H = worn(s.H, s.m, s.k, seed + 100 + i); X = (np.arange(w) + .5) * s.m
        for x in [q[1] + .004 for q in marks[::2]]: wob = np.cumsum(np.random.default_rng(int(x * 1e4)).standard_normal(h)) * .00005; e = np.abs((X[None] - x - wob[:, None] + wide / 2) % wide - wide / 2); H = H - .0050 * np.exp(-(e / .0011) ** 2) - .0014 * np.exp(-(e / .006) ** 2)
        e = np.minimum(np.arange(h) + .5, h - np.arange(h) - .5)[:, None] * s.k; out.append(H * ss(0, .003, e) - .003 * (1 - ss(0, .003, e)))
    return np.vstack(out)[::-1].astype('float32')
# ---- the rows. No elephant has the same dress twice; every fourth is Angkor's. Each gives back what stands where; without a stone it only says so
def tuskers(s, i):
    u = .300; order = [[(0, 0, 'down'), (1, 1, 'curl'), (2, 2, 'mouth'), 'angkor-268'], [(3, 3, 'reach'), 'angkor-247', (4, 5, 'down'), (5, 4, 'curl')], [(6, 6, 'mouth'), (7, 7, 'down'), (8, 8, 'reach'), 'angkor-268'], [(9, 9, 'curl'), (0, 13, 'reach'), 'angkor-247', (5, 11, 'down')]][i]; x, o = 0., []
    for q in order:
        if isinstance(q, str): long = .400; s and angkor(s, x + .008, u, q)
        else: a = {'down': .066, 'curl': .076, 'mouth': .076, 'reach': .140}[q[2]]; hole, _, rump, back = TUSKERS[q[0]]; long = a + u * ((rump - hole) / (2.94 - back) + .072); s and elephant(s, x + a, u, *q)
        o.append(('angkor' if isinstance(q, str) else 'tusker', x, x + long)); x += long
    assert x <= 1.70, (i, x); return o
def riders(s, i):
    u = .158; x, o = 0., []
    for q in [[(0, 0), (1, 1), 'bull', (2, 2), 'lion'], [(3, 3), 'lion', (4, 4), (5, 5), 'bull'], [(2, 7), 'bull', (0, 9), 'lion', (1, 6)], [(4, 8), 'bull', (3, 6), 'lion', (5, 10)]][i]:
        if q == 'bull': long = .285; s and bull(s, x + .013, u * .98, i)
        elif q == 'lion': long = .255; s and lion(s, x - .002, u * .98, i)
        else: muz, _, rump, back, _, gx, _ = HORSES[q[0]]; k = u / (2.02 - back); a = (muz - gx) * k + .046; long = a + (rump - muz) * k + .022; s and horse(s, x + a, u, *q)
        o.append((q if isinstance(q, str) else 'rider', x, x + long)); x += long
    assert x <= 1.80, (i, x); return o
SHEETS = {65: (1.70, 1.36, 4, tuskers, 6500), 67: (1.80, 1.04, 4, riders, 6700)}
def places():
    """Every beast by itself for kit/scans.mjs, tusker-0 ... and rider-0 ..., bull-0 ..., lion-0 ...: its sheet, left, foot, right, top in shares of it, and its metres; so that a wall may let them follow one another as it likes."""
    o = {}; n = {}
    for k, (W, T, count, lay, *_) in SHEETS.items():
        for i in range(count):
            for kind, a, b in lay(None, i): j = n.get(kind, 0); n[kind] = j + 1; o[f'{kind}-{j}'] = [k, a / W, i / count, b / W, (i + 1) / count, b - a, T / count]
    return o
def write(out, n, k):
    W, T, count, lay, seed = SHEETS[k]; over = 2; F = rows(n, over, W, T / count, count, lay, seed); mean = lambda a: a.reshape(n, over, n, over).mean((1, 3)); H = mean(F); mx, my = W / n, T / n; a = np.zeros_like(H)
    for d in range(12):
        t = np.zeros_like(H); c, s = np.cos(d * TAU / 12), np.sin(d * TAU / 12)
        for m in (.003, .006, .012, .022, .040): t = np.maximum(t, (np.roll(H, (int(round(s * m / my)), int(round(c * m / mx))), (0, 1)) - H) / m)
        a += 1 - np.sin(np.arctan(t))
    ao = nd.gaussian_filter(a / 12, .7); gx = (np.roll(F, -1, 1) - np.roll(F, 1, 1)) / (2 * mx / over); gy = -(np.roll(F, -1, 0) - np.roll(F, 1, 0)) / (2 * my / over); gy[[0, -1]] = 0; f = np.sqrt(1 + gx * gx + gy * gy); nx, ny, nz = mean(gx / f), mean(gy / f), mean(1 / f); gx, gy = nx / nz, ny / nz; l = np.sqrt(1 + gx * gx + gy * gy); v = np.clip((H - LOW) / (HIGH - LOW), 0, 1)
    Image.fromarray((np.stack([-gx / l * .5 + .5, -gy / l * .5 + .5, v, np.clip(ao, 0, 1)], -1) * 255 + .5).astype('uint8')).save(os.path.join(out, f'relief-{k}.png'), compress_level=3)
    (v.reshape(512, n // 512, 512, n // 512).mean((1, 3)) * 65535 + .5).astype('<u2').tofile(os.path.join(out, f'relief-{k}.u16')); print(k, 'heights', H.min().round(4), H.max().round(4), 'sky', ao.min().round(2), ao.mean().round(2), flush=True)
if __name__ == '__main__':
    if sys.argv[1] == '--take': take(sys.argv[2])
    else:
        out = sys.argv[1]; n = int(sys.argv[2]) if len(sys.argv) > 2 else 1024; ks = [int(k) for k in sys.argv[3].split(',')] if len(sys.argv) > 3 else list(SHEETS); os.makedirs(out, exist_ok=True); sys.argv = [sys.argv[0], out, str(n)] # cuts.py reads the same words when it is brought in
        for k in ks: write(out, n, k)
