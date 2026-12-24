"""
Carving for the Bazaar, the White Gallery and the Nave, cut out of the scans themselves. Only sheet 28 is made here: the strokes of a pick, which are no carving.
  python scripts/world/cuts.py <out folder> [points to a side, default 1024] [only these, 20,23]
Writes relief-<k>.png and relief-<k>.u16 as relief.py does. The depths come from reliefs.mjs, which reads the scans in public/pieces; each piece's
maker and licence stand with it in src/stone/world/collection*.ts, and only works given to everybody (CC0) or with credit (CC BY) are used.
20 five bands to run along mouldings; 21 four dancers; 22 the irises; 23 a quarter of a round shaft; 24 two railings; 25 the company at the foot of
a temple door; 26 the wheel of the law in its pillared house; 27 four upright creepers for square pillars; 28 a quarry's
face as the pick left it, course under course of long slanting strokes; 29 a whole drum slab with its stupa; 30 four stories one above the other,
a creeper beside them; 31 two crowded scenes, the riding out by night below, a birth under a tree above;
65 two bands of beasts for the foot of a wall, riders, humped bulls and sitting lions, no two stretches alike, rubbed by legs and hands;
35 and 36 rock as it breaks, from the photographed and measured rock of Poly Haven (CC0; textures.mjs): shells and sharp flats with a crack, and beds with square breaks.
"""
import sys, os, subprocess
import numpy as np
from PIL import Image
from scipy import ndimage as nd
out = sys.argv[1]; n = int(sys.argv[2]) if len(sys.argv) > 2 else 1024; only = [int(k) for k in sys.argv[3].split(',')] if len(sys.argv) > 3 else None
here = os.path.dirname(os.path.abspath(__file__)); cache = os.path.join(here, '../out/depth'); LOW, HIGH = -.12, .06
GRID = {'aihole-door': 5600, 'temple-wall': 4200, 'temple-column': 4200, 'mughal-irises': 4200, 'bharhut-rail': 2800, 'amaravati': 4200, 'baphuon-relief': 4200, 'great-departure': 3000, 'birth-of-buddha': 3000, 'parthenon-cavalcade': 3000}
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); held = {}
def depth(name):
    """How far each point of a scan stands out; one is the scan's own height. What the scanner missed takes the depth of what lies nearest."""
    if name in held: return held[name]
    f = os.path.join(cache, f'{name}-{GRID[name]}.f32')
    if not os.path.exists(f):
        os.makedirs(cache, exist_ok=True); subprocess.run(['node', os.path.join(here, 'reliefs.mjs'), cache, str(GRID[name]), name], check=True, stdout=subprocess.DEVNULL); os.replace(os.path.join(cache, f'{name}.f32'), f)
    held.clear(); S = GRID[name]; held[name] = np.fromfile(f, 'float32').reshape(S, S); return held[name]
def cut(name, x0, y0, x1, y1, w, h, turn=False, round_=None, grow=1., broad=.35, soft=.0):
    """A window of a scan, laid out h x w points large, in metres when `grow` metres go to one of the scan's heights. The slow bulge of the
    whole stone is taken out (`broad` of it is kept), the carving is left as it is. `turn`: it stood upright and now runs along."""
    D = depth(name); S = D.shape[0]; p = int(.02 * S); a, b, c, d = int(x0 * S) - p, int(y0 * S) - p, int(x1 * S) + p, int(y1 * S) + p; a, b = max(0, a), max(0, b); Q = D[b:d, a:c].copy(); bad = Q < 0
    if bad.any() and not bad.all(): i = nd.distance_transform_edt(bad, return_distances=False, return_indices=True); Q = Q[tuple(i)]
    s = (np.arange(w) + .5) / w; t = (np.arange(h) + .5) / h
    if turn: U, V = np.meshgrid(s, t); X = x0 + (x1 - x0) * V; Y = y1 + (y0 - y1) * U
    else:
        U, V = np.meshgrid(s, t); X = x0 + (x1 - x0) * U; Y = y0 + (y1 - y0) * V
        if round_: c_, r_ = round_; X = c_ + r_ * np.sin((U - .5) * np.pi / 2)
    step = max((abs(x1 - x0) * S) / (h if turn else w), (abs(y1 - y0) * S) / (w if turn else h)); Q = nd.gaussian_filter(Q, max(.5, step * .45) + soft)
    z = nd.map_coordinates(Q, [Y * S - b - .5, X * S - a - .5], order=1, mode='nearest')
    if round_: z = z - round_[1] * np.cos((U - .5) * np.pi / 2)
    side = (y1 - y0) if turn else (x1 - x0); tall = (x1 - x0) if turn else (y1 - y0); m = min(side, tall) * .45; slow = nd.gaussian_filter(z, (m / tall * h, m / side * w), mode='nearest'); z = z - slow + broad * (slow - slow.mean()); z -= np.median(z); return z * grow
def seam(z, part=.05):
    """Ends that meet: the last stretch goes over into what lies before the beginning."""
    w = z.shape[1]; k = int(w * part); t = ss(0, 1, (np.arange(k) + .5) / k)[None, :]; z = z.copy(); z[:, w - k:] = z[:, w - k:] * (1 - t) + z[:, :k][:, ::-1] * t; return z
def noise(f, seed, octaves=4):
    r = np.random.default_rng(seed); o = np.zeros((n, n), 'float32'); a = 1; t = 0
    for k in range(octaves):
        c = f * 2 ** k
        if c > n // 2: break
        q = nd.zoom(np.pad(r.random((c, c)).astype('float32'), 3, mode='wrap'), n / c, order=3, mode='grid-wrap', grid_mode=True); p = int(round(3 * n / c)); o += a * q[p:p + n, p:p + n]; t += a; a *= .5
    return o / t
def rows(parts, meet=True):
    """Bands one above the other, the first at the foot: [from, to, picture]. Between them a little plain stone."""
    H = np.full((n, n), -.004, 'float32')
    for a, b, f in parts: j0, j1 = int(round((1 - b) * n)), int(round((1 - a) * n)); z = f(n, j1 - j0); z = seam(z) if meet else z; e = np.minimum(np.arange(j1 - j0) + .5, j1 - j0 - np.arange(j1 - j0) - .5)[:, None] / n; H[j0:j1] = z * ss(0, .006, e) - .004 * (1 - ss(0, .006, e))
    return H
def beside(parts):
    H = np.zeros((n, n), 'float32'); w = n // len(parts)
    for k, f in enumerate(parts): z = f(w, n); e = np.minimum(np.arange(w) + .5, w - np.arange(w) - .5)[None, :] / w; H[:, k * w:(k + 1) * w] = z * ss(0, .03, e)
    return H
A = 'aihole-door'
DANCE = [(.4965, .0700, .5375, .2045), (.4965, .2165, .5375, .3530), (.4965, .3700, .5400, .5060), (.4965, .5170, .5375, .6710)]
def strokes(tall=3.2, wide=3.2, courses=7):
    """A man stands before the rock and strikes down and to one side: grooves a hand's width long to an arm's length, side by side, a little fanned, each course begun anew under the last."""
    r = np.random.default_rng(28); H = np.zeros((n, n), 'float32'); mx = wide / n; edge = np.cumsum(np.r_[0, r.uniform(.8, 1.2, courses)]); edge = edge / edge[-1] * tall
    X, Y = np.meshgrid((np.arange(n) + .5) * mx, tall - (np.arange(n) + .5) * tall / n)
    for c in range(courses):
        lean = .62 + .12 * r.random(); x = 0.
        while x < wide:
            y1 = edge[c + 1] + r.uniform(-.03, .05); long = (edge[c + 1] - edge[c]) * r.uniform(.8, 1.12); w = r.uniform(.017, .027); deep = r.uniform(.007, .016); lie = lean + r.uniform(-.07, .07)
            d = (y1 - Y) # how far down the stroke; it starts sharp and runs out
            for turn in (-wide, 0, wide):
                a = X - x - turn - d * lie; near = (np.abs(a) < w) & (d > 0) & (d < long)
                if near.any(): t = d[near] / long; f = deep * np.minimum(1, t / .08) * (1 - t ** 3) * (1 - (np.abs(a[near]) / w) ** 1.5); H[near] = np.maximum(H[near], f)
            x += w * r.uniform(1.25, 1.9)
    slow = noise(3, 270, 3); flake = noise(11, 271, 5); return -H * (.45 + .75 * ss(.35, .6, slow)) + .016 * (slow - .5) - .009 * ss(.70, .78, flake)
def rock(layer, deep):
    """Measured rock: how far each point stands out, from the picture of heights that the stones of the palace are painted with. Its highest places lie level with the wall."""
    a = np.asarray(Image.open(os.path.join(here, f'../../public/world/s{layer}h.2k.webp')).convert('RGB'))[..., 0].astype('float32') / 255; a = nd.gaussian_filter(a, 1.4, mode='wrap'); s = a.shape[0] // n; a = a.reshape(n, s, n, s).mean((1, 3)); return (a - np.percentile(a, 93)) * deep
def train(parts, long, tall, seed):
    """A procession: [metres wide, share of the height, picture] one behind the other on one line of ground, the gaps never the same. Whoever passes brushes it with legs and hands: its high places are rubbed away, here more, there less. Its end is plain, so that the next one may follow it."""
    def make(w, h):
        r = np.random.default_rng(seed); Z = np.full((h, w), -.004, 'float32'); free = long - .18 - sum(q[0] for q in parts); gaps = r.uniform(.6, 1.4, len(parts)); gaps *= free / gaps.sum(); x = 0.
        for (wide, share, f), g in zip(parts, gaps):
            i0, i1 = int((x + g / 2) / long * w), int((x + g / 2 + wide) / long * w); k = int(h * share); z = f(i1 - i0, k); e = np.minimum(np.arange(i1 - i0) + .5, i1 - i0 - np.arange(i1 - i0) - .5)[None, :] * long / w; Z[h - k:, i0:i1] += z * ss(0, .012, e); x += wide + g
        px = (.010 / tall * h, .010 / long * w); old = nd.gaussian_filter(Z, px, mode=('nearest', 'wrap')); rub = nd.zoom(noise(5, 900 + seed), (h / n, w / n), order=1)[:h, :w]; rub = ss(.35, .7, rub) * .75 + .15; return Z * (1 - rub) + np.minimum(old, .030) * rub
    return make
RIDERS = lambda x0, x1, g=1.25: (lambda w, h: cut('parthenon-cavalcade', x0, .372, x1, .632, w, h, grow=g, broad=.2)); BULL = lambda w, h: cut('baphuon-relief', .6265, .396, .692, .4665, w, h, grow=5.2, broad=.25, soft=2.); LION = lambda *q: (lambda w, h: cut('amaravati', *q, w, h, grow=2.2, broad=.3))
SHEETS = { # metres across, metres up, what lies on it
  20: (2.56, .64, lambda: rows([(0, .26, lambda w, h: cut(A, .5695, .062, .6085, .700, w, h, True, grow=4.2, broad=.2)), (.27, .47, lambda w, h: cut(A, .3785, .150, .4055, .690, w, h, True, grow=4.7, broad=.2)), (.48, .72, lambda w, h: cut('temple-wall', .335, .329, .900, .3635, w, h, grow=2.2, broad=.3)), (.73, .86, lambda w, h: cut('mughal-irises', .2420, .050, .2715, .945, w, h, True, grow=3.0, broad=.1)), (.87, 1, lambda w, h: cut('mughal-irises', .7320, .050, .7615, .945, w, h, True, grow=3.0, broad=.1))])),
  21: (1.32, 1.10, lambda: beside([(lambda w, h, q=q: cut(A, *q, w, h, grow=6.0, broad=.45, soft=5.)) for q in DANCE])),
  22: (.62, 1.44, lambda: cut('mughal-irises', .2895, .012, .7165, .992, n, n, grow=2.6, broad=.1)),
  23: (.34, 1.20, lambda: seam(cut('temple-column', .43, .012, .58, .590, n, n, round_=(.505, .100), grow=2.0, broad=.1), .12)),
  24: (1.60, .44, lambda: rows([(0, .49, lambda w, h: cut('bharhut-rail', .200, .806, .970, .892, w, h, grow=3.2, broad=.2)), (.51, 1, lambda w, h: cut('bharhut-rail', .215, .305, .790, .388, w, h, grow=3.2, broad=.2))])),
  25: (1.50, 1.70, lambda: cut(A, .3640, .7060, .6170, .9930, n, n, grow=3.4, broad=.6)),
  26: (1.50, 1.40, lambda: cut('bharhut-rail', .045, .075, .965, .925, n, n, grow=1.5, broad=.5)),
  27: (1.12, 2.40, lambda: beside([(lambda w, h, q=q, g=g: cut(A, *q, w, h, grow=g, broad=.15)) for q, g in [((.5695, .062, .6085, .396), 7.0), ((.3785, .150, .4055, .420), 8.4), ((.5695, .366, .6085, .700), 7.0), ((.3785, .420, .4055, .690), 8.4)]])),
  28: (3.20, 3.20, strokes),
  29: (1.60, 2.28, lambda: cut('amaravati', .186, .030, .806, .930, n, n, grow=2.4, broad=.5)),
  30: (1.55, 2.30, lambda: cut('baphuon-relief', .235, .070, .680, .900, n, n, grow=3.4, broad=.2)),
  31: (2.00, 2.95, lambda: rows([(0, .592, lambda w, h: cut('great-departure', .050, .082, .930, .830, w, h, grow=1.5, broad=.2) - .035), (.602, 1, lambda w, h: cut('birth-of-buddha', .052, .208, .950, .736, w, h, grow=1.5, broad=.2) - .035)])),
  65: (3.20, .76, lambda: rows([(0, .49, train([(.82, .98, RIDERS(.392, .985)), (.32, .90, BULL), (.29, .92, LION(.356, .650, .434, .752)), (.66, .98, RIDERS(.505, .985)), (.28, .94, LION(.566, .550, .642, .650)), (.30, .84, BULL)], 3.2, .372, 1)),
    (.51, 1, train([(.29, .92, LION(.582, .654, .666, .750)), (.70, .98, RIDERS(.420, .930)), (.33, .93, BULL), (.36, .98, RIDERS(.405, .668)), (.28, .90, LION(.356, .650, .434, .752)), (.31, .87, BULL), (.41, .98, RIDERS(.685, .985))], 3.2, .372, 2))], False)),
  35: (3.20, 3.20, lambda: rock(1, .20)),
  36: (3.60, 3.60, lambda: rock(0, .20)),
}
def sheet(k):
    W, T, make = SHEETS[k]; H = make().astype('float32'); mx, my = W / n, T / n; mode = ('nearest', 'wrap'); blur = lambda a, m: nd.gaussian_filter(a, (m / my, m / mx), mode=mode)
    # the scans were worn already; the facets of their meshes are rubbed out, the shallow parts keep a trace of the chisel
    H = blur(H, .0012); wear = noise(4, 60 + k); old = blur(H, .005); w = ss(.55, .8, wear) * .6; H = H * (1 - w) + old * w; H = np.where(H > .04, .04 + .02 * np.tanh((H - .04) / .02), H); H = np.where(H < -.09, -.09 + .03 * np.tanh((H + .09) / .03), H); H += (noise(64, 80 + k, 3) - .5) * (.0012 if .4 < W / T < 2.5 else .0004)
    a = np.zeros_like(H)
    for d in range(8):
        t = np.zeros_like(H)
        for m in (.004, .008, .016, .030, .055, .095): i = int(round(np.cos(d * np.pi / 4) * m / mx)); j = int(round(np.sin(d * np.pi / 4) * m / my)); t = np.maximum(t, (np.roll(H, (j, i), (0, 1)) - H) / m)
        a += 1 - np.sin(np.arctan(t))
    ao = blur(a / 8, .002)
    gx = (np.roll(H, -1, 1) - np.roll(H, 1, 1)) / (2 * mx); gy = -(np.roll(H, -1, 0) - np.roll(H, 1, 0)) / (2 * my); gy[[0, -1]] = 0; l = np.sqrt(1 + gx * gx + gy * gy); v = np.clip((H - LOW) / (HIGH - LOW), 0, 1)
    Image.fromarray((np.stack([-gx / l * .5 + .5, -gy / l * .5 + .5, v, np.clip(ao, 0, 1)], -1) * 255 + .5).astype('uint8')).save(os.path.join(out, f'relief-{k}.png'), compress_level=3)
    (v.reshape(512, n // 512, 512, n // 512).mean((1, 3)) * 65535 + .5).astype('<u2').tofile(os.path.join(out, f'relief-{k}.u16')); print(k, 'heights', H.min().round(3), H.max().round(3), 'sky', ao.min().round(2), ao.mean().round(2), flush=True)
if __name__ == '__main__':
    os.makedirs(out, exist_ok=True)
    for k in only or SHEETS: sheet(k)
