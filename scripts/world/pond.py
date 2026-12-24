"""
The pond at night, for the outer wall of the Court of the Moon. From field to field along the wall the moon grows from its first sickle to the full, in a ring of twenty-seven stars, one for each
mansion it passes in a month; with it the white lilies open, which bloom only at night, and the lotuses, which love the sun, have shut. Among them swim the geese of the old friezes, full in
the breast, their tails curled like creepers, a bud in the beak. Drawn here: no scan we may use shows a pond. The forms are those of the friezes and painted ceilings of old India; no work is copied.
  python scripts/world/pond.py <out folder> [points to a side, default 1024] [only these, 50,55]
Writes relief-<k>.png and relief-<k>.u16 as cuts.py does, on the same scale of heights.
50 to 54 three upright fields each, 0.94 x 3.40 m; 55 and 56 six broad ones each, 1.47 x 0.95 m, two beside one another, the first at the foot.
"""
import sys, os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from scipy.spatial import cKDTree
FIRST = 50; LOW, HIGH = -.12, .06; TAU = 2 * np.pi; OVER = 2; UP = np.pi / 2
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); rot = lambda a: np.array([np.cos(a), np.sin(a)])
def curve(*p, n=160):
    """A smooth line through a few points."""
    p = np.asarray(p, float); q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); o = []
    for k in range(1, len(q) - 2):
        t = np.linspace(0, 1, max(4, n // (len(p) - 1)), endpoint=False)[:, None]; a, b, c, d = q[k - 1:k + 3]; o.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3))
    return np.vstack(o + [p[-1:]])
class Field:
    """w x h metres, seen from before, its foot at y = 0. What is cut later lies over what was there. `deep`: how far the ground round a thing is taken down, so that it stands free of it."""
    def __init__(s, w, h, nx, ny, seed): s.w, s.h, s.nx, s.ny = w, h, nx, ny; s.mx, s.my = w / nx, h / ny; s.H = np.zeros((ny, nx), 'float32'); s.r = np.random.default_rng(seed); s.up = 0.; s.deep = .3; s.chip = 1.; s.tips = []; q = nd.gaussian_filter(np.random.default_rng(seed + 7).standard_normal((ny // 16 + 2, nx // 16 + 2)), (.05 / s.my / 16, .05 / s.mx / 16)); s.melt = ss(-.2, 1.1, nd.zoom(q / q.std(), 16, order=1)[:ny, :nx])
    def lay(s, lo, hi, shape, edge=.0026):
        m = .016; i0, i1 = max(0, int((lo[0] - m) / s.mx)), min(s.nx, int((hi[0] + m) / s.mx) + 2); j0, j1 = max(0, int((lo[1] - m) / s.my)), min(s.ny, int((hi[1] + m) / s.my) + 2)
        if i1 <= i0 or j1 <= j0: return
        X, Y = np.meshgrid((np.arange(i0, i1) + .5) * s.mx, (np.arange(j0, j1) + .5) * s.my); z, d = shape(X, Y); z = z + s.up; old = s.H[j0:j1, i0:i1]; dy, dx = (nd.gaussian_filter(g, 3) for g in np.gradient(d, s.my, s.mx)); shade = np.clip(.5 + .5 * (.88 * dy - .48 * dx) / (np.hypot(dx, dy) + 1e-6), 0, 1); soft = s.melt[j0:j1, i0:i1] * (1 - shade) # undercut away from the light; towards it the edge runs out into the ground in places
        side = ss(-.4 * edge - .003 * soft, edge + .013 * soft, d); near = ss(.004 + .016 * shade, .0, -d) * (.15 + 1.05 * shade)
        under = old - s.deep * near * np.clip(z.max() * .30 + old * .45, 0, .02); s.H[j0:j1, i0:i1] = under * (1 - side) + np.maximum(z, old * .9) * side
    def petal(s, path, wide, high, inner=True, full=.55, veins=0, tip=1., rise=0.):
        """A petal, a leaf or a feather along a line: broad, its edge rolled over, hollow where its inner side is seen, rounded with a low keel where its back is. `rise`: how much higher its tip is."""
        q = np.asarray(path, float); n = len(q); D = np.gradient(q, axis=0); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]; long = L[-1] + 1e-6; ta = D / (np.linalg.norm(D, axis=1)[:, None] + 1e-9); tree = cKDTree(q); pad = wide * .62 + .003
        def shape(X, Y):
            P = np.stack([X.ravel(), Y.ravel()], 1); _, k = tree.query(P); p = P - q[k]; al = (p * ta[k]).sum(1); u = p[:, 1] * ta[k, 0] - p[:, 0] * ta[k, 1]; v = (L[k] + al) / long; c = np.clip(v, 0, 1)
            f = np.sin(np.pi * np.clip(c, 1e-6, 1) ** (np.log(.5) / np.log(full))).clip(0) ** (.62 * tip); f = np.maximum(f, .34 * (1 - c) ** 2) * wide / 2; e = f - np.abs(u) - np.maximum(0, np.maximum(-v, v - 1)) * long; g = np.clip(np.abs(u) / np.maximum(f, 1e-4), 0, 1)
            roll = np.sqrt(np.clip(1 - (1 - np.clip(e / (.30 * wide), 0, 1)) ** 2, 0, 1)); z = high * (.30 + .70 * roll) * (.72 + .28 * ss(0, .5, c))
            if inner: z = z - high * .42 * (1 - g ** 2) * ss(.02, .35, c) * ss(1.02, .72, c) + .0012 * np.exp(-(u / (.05 * wide)) ** 2)
            else: z = z + high * .16 * np.exp(-(u / (.14 * wide)) ** 2) * ss(1.03, .7, c)
            if veins: r = (c * veins - g * .9) % 1; r = np.minimum(r, 1 - r) / veins * long; z = z - min(.0024, .10 * high) * np.exp(-(r / .0026) ** 2) * ss(.08, .3, g) * ss(1., .8, g)
            return (z + rise * c).reshape(X.shape), e.reshape(X.shape)
        s.lay(q.min(0) - pad, q.max(0) + pad, shape)
    def blade(s, base, ang, long, wide, bend=0., high=.03, **k): t = np.linspace(0, 1, 40); a = ang + bend * t; s.petal(np.asarray(base, float) + np.r_[[[0, 0]], np.cumsum(np.stack([np.cos(a), np.sin(a)], 1)[:-1] * long / 39, 0)], wide, high, **k); return
    def stem(s, path, w, high=.75, sunk=None):
        """Round as a finger: w is its thickness, one number or one for each point. sunk: (y, y), between which it comes up out of the water."""
        q = np.asarray(path, float); w = np.broadcast_to(np.asarray(w, float), (len(q),)); tree = cKDTree(q); pad = w.max(); D = np.gradient(q, axis=0); D = D / (np.linalg.norm(D, axis=1)[:, None] + 1e-9)
        def shape(X, Y):
            P = np.stack([X.ravel(), Y.ravel()], 1); far, k = tree.query(P); p = P - q[k]; off = np.abs(p[:, 0] * D[k, 1] - p[:, 1] * D[k, 0]); far = np.where((k > 0) & (k < len(q) - 1), off, far); r = w[k] / 2; z = high * np.sqrt(np.clip(r * r - far * far, 0, None))
            if sunk: up = ss(*sunk, P[:, 1]); z = (z + s.up) * up - s.up; r = r * (.55 + .45 * up)
            return z.reshape(X.shape), (r - far).reshape(X.shape)
        s.lay(q.min(0) - pad, q.max(0) + pad, shape)
    def flesh(s, parts, squash=.6, lift=0.):
        """A body: many balls that run into one another. parts: (line, thickness along it)."""
        q = np.vstack([p for p, _ in parts]); r = np.concatenate([np.broadcast_to(np.asarray(w, float), (len(p),)) for p, w in parts]); m = r.max()
        def shape(X, Y):
            z = np.zeros(X.shape); d = np.full(X.shape, -1.)
            for (x, y), k in zip(q, r): o = np.hypot(X - x, Y - y); d = np.maximum(d, k - o); z = np.maximum(z, np.sqrt(np.clip(k * k - o * o, 0, None)))
            return nd.gaussian_filter(z, 2.2) * squash + lift * (d > 0), d
        s.lay(q.min(0) - m, q.max(0) + m, shape)
    def ball(s, p, r, high=.8): s.flesh([(np.asarray([p], float), r)], high)
    # ---- what grows in the pond
    def leaf(s, p, rx, ry, a=0., high=.016, curl=1., under=False):
        """A round leaf, flat on the water or held over it, seen aslant: veins that fork, a rim that turns up here and hangs there, a slit. `under`: its back is seen, and the stalk goes to its middle."""
        cut = s.r.uniform(0, TAU); ph = s.r.uniform(0, TAU, 4); m = max(rx, ry) * 1.2; k = min(rx, ry)
        def shape(X, Y):
            x, y = X - p[0], Y - p[1]; u = (x * np.cos(a) + y * np.sin(a)) / rx; v = (-x * np.sin(a) + y * np.cos(a)) / ry; g = np.hypot(u, v); t = np.arctan2(v, u); g = g / (1 + curl * (.050 * np.sin(3 * t + ph[0]) + .030 * np.sin(7 * t + ph[1]))); lap = .5 + .5 * np.sin(3 * t + ph[2])
            n = 11; w = (t * n / TAU + .16 * np.sin(g * 4 + ph[3])) % 1; w = np.minimum(w, 1 - w) / n * TAU * g * k; w2 = (t * n / TAU + .5 + .30 * (g - .6) * np.sign(np.sin(t * n))) % 1; w2 = np.minimum(w2, 1 - w2) / n * TAU * g * k; vein = np.exp(-(w / .0036) ** 2) * ss(.06, .2, g) * ss(1., .84, g) + .6 * np.exp(-(w2 / .0028) ** 2) * ss(.55, .72, g) * ss(1., .86, g)
            z = high * ((.95 - .45 * g * g) if under else (.42 + .22 * g * g + (.75 * lap - .15) * curl * ss(.66, .96, g))) + (.0030 if under else -.0030) * vein; d = (1 - g) * k; o = np.abs((t - cut + np.pi) % TAU - np.pi); return z, np.minimum(d, (o - .07) * g * k + .003)
        s.lay((p[0] - m, p[1] - m), (p[0] + m, p[1] + m), shape)
    def flower(s, p, a, z, look, open_, high=.030, seed=0, lotus=False):
        """
        A flower built as it grows, whorl on whorl of petals round its stalk, and then seen: a: which way it leans on the wall; look: how far its face is turned to the reader (0 from the
        side, 90 from above, less than 0 from behind); open_: 0 shut, 1 as wide as it goes. Petals far from the reader are cut first and lie lower.
        """
        r = np.random.default_rng(seed + 11); tilt = np.radians(look); A = np.array([np.cos(a) * np.cos(tilt), np.sin(a) * np.cos(tilt), np.sin(tilt)]); E = np.array([-np.sin(a), np.cos(a), 0.]); G = np.cross(A, E); out = []
        whorls = ((7, 1.0, .50, 1.30, .52), (7, .93, .46, 1.02, .30), (5, .80, .42, .66, .16)) if not lotus else ((4, .74, .50, .46, .42), (6, .98, .60, .12, .30), (4, 1.10, .50, .0, .20))
        for j, (n, long, wide, el, low) in enumerate(whorls):
            e0 = np.radians(8 + 5 * (2 - j)) + el * open_ * 1.12
            for i in range(n):
                f = (i + .5 * (j % 2) + r.uniform(-.10, .10)) / n * TAU; side = np.cos(f) * E + np.sin(f) * G; l = z * long * r.uniform(.92, 1.06); e = e0 * r.uniform(.90, 1.10); w = -np.sin(f) * E + np.cos(f) * G; t = np.linspace(0, 1, 24)
                belly = (.50 if lotus else .30) * (1 - open_) + .10; el_ = e * (1 + .25 * t) + belly * np.sin(np.pi * np.clip(t * 1.15, 0, 1)) - ((1.20 if lotus else .55) * belly + .20 * open_ * (e > 1)) * t; step = np.cos(el_)[:, None] * A + np.sin(el_)[:, None] * side; q = np.cumsum(step, 0) * l / 24; q = q - q[0] + side * z * .05
                d = q[-1] - q[0]; along = d[:2] / (np.hypot(*d[:2]) + 1e-6); across = abs(w[0] * -along[1] + w[1] * along[0]); face = np.cross(w, d); inner = np.dot(face, A) * face[2] > 0
                out.append((q[12][2], j, q[:, :2] + p, z * wide * (.42 + .58 * across), inner, np.hypot(*d[:2]) / l))
        zs = np.array([o[0] for o in out]); lo, hi = zs.min(), zs.max(); heart = p + A[:2] * z * .16; done = look < -8
        s.tips += [(o[2][-1], .16) for o in out if o[5] > .5]
        for depth, j, q, wide, inner, seen in sorted(out, key=lambda o: o[0]):
            if not done and look > 14 and depth > (0.02 * z if open_ > .45 else 9): s.heart(heart, a, z, look, high); done = True
            if seen < .16: continue
            h = high * (.55 + .75 * (depth - lo) / (hi - lo + 1e-6)); s.petal(q, wide, h, inner=bool(inner), full=.60 if not lotus else .50, veins=0 if inner else 5, tip=1.55 if lotus else 1.25, rise=high * .12)
        if look < 25: # the green leaves under it
            for o in (-.95, -.32, .32, .95): s.blade(p - rot(a) * z * .04, a + o * (.6 + .8 * open_), z * (.40 if not lotus else .26), z * .21, -o * .5, high * 1.25, inner=False, full=.42, veins=3)
        s.flesh([(np.array([p - rot(a) * z * .06, p]), np.array([z * .075, z * .10]))], .9)
    def heart(s, p, a, z, look, high):
        """The seed head with its pits and the threads round it."""
        k = np.sin(np.radians(max(18, look))); T, S = rot(a), rot(a + UP)
        for i in range(17): f = i / 17 * TAU; e = p + (T * k * np.sin(f) + S * np.cos(f)) * z * .27; s.stem(np.linspace(p, e, 12), z * .020, .9); s.ball(e, z * .021, 1.)
        def shape(X, Y): x, y = X - p[0], Y - p[1]; u = (x * S[0] + y * S[1]) / (z * .17); v = (x * T[0] + y * T[1]) / (z * .17 * k); g = np.hypot(u, v); pits = np.minimum.reduce([np.hypot(u - c * np.cos(b), v - c * np.sin(b)) for c, b in [(0, 0)] + [(.58, i * TAU / 6) for i in range(6)]]); return high * (1.05 - .25 * g ** 2) - .006 * ss(.17, .10, pits), (1 - g) * z * .17 * k
        s.lay(p - z * .2, p + z * .2, shape)
    def water(s, y0, y1, n):
        """Lines of water cut by hand: each swells and thins, none is level, one runs into the next."""
        for k in range(n):
            y = y0 + (y1 - y0) * (k + s.r.uniform(.2, .8)) / n; x = s.r.uniform(-.3, 0)
            while x < s.w: long = s.r.uniform(.30, .85); t = np.linspace(0, 1, 70); X = x + long * t; Y = y + .008 * np.sin(TAU * X / s.r.uniform(.24, .40) + s.r.uniform(0, 6)) + .005 * np.sin(TAU * X / .9 + k) ; s.stem(np.stack([X, Y], 1), .004 + .013 * np.sin(np.pi * t) ** .7 * s.r.uniform(.7, 1.1), .5); x += long * s.r.uniform(.80, 1.12)
    def moon(s, p, r, lit):
        """The moon of one night: its bright part stands out round, its dark part is hollowed. lit: how much of it is bright, from the right. Round it the twenty-seven mansions."""
        def shape(X, Y): x, y = (X - p[0]) / r, (Y - p[1]) / r; g = np.hypot(x, y); k = np.sqrt(np.clip(1 - y * y, 0, 1)); on = ss(-.05, .05, x - k * (1 - 2 * lit)); dome = np.sqrt(np.clip(1 - g * g, 0, 1)); return on * (.012 + .024 * dome ** .8) + (1 - on) * (.010 - .010 * dome) + .004 * ss(.93, .97, g), (1 - g) * r
        s.lay(p - r, p + r, shape); s.stem(p + 1.22 * r * np.stack([np.cos(np.linspace(0, TAU, 120)), np.sin(np.linspace(0, TAU, 120))], 1), .0055, .5)
        for k in range(27):
            a = UP - k * TAU / 27; q = p + rot(a) * r * (1.46 + .03 * (k % 2)); z = r * s.r.uniform(.085, .115); b = s.r.uniform(0, 1)
            for i in range(5): s.blade(q, b + i * TAU / 5, z, z * .72, 0, .010, inner=False, full=.42)
    # ---- the goose of the friezes
    def plume(s, p, a, z, turn, high, k=1.):
        """A tail feather that rolls up like the shoot of a creeper, lobed leaves along its back."""
        t = np.linspace(0, 1, 90); an = a + turn * (0.25 * t + 5.4 * t ** 2.4); q = p + np.cumsum(np.stack([np.cos(an), np.sin(an)], 1) * (z * 1.35 / 90) * (1 - .62 * t)[:, None], 0)
        for i, u in enumerate((14, 25, 36, 47, 58)): s.blade(q[u], an[u] - turn * .75, z * (.30 - .034 * i), z * .15, turn * .9, high * (.8 + .04 * i), inner=False, full=.6)
        s.stem(q, z * (.115 - .070 * t) * k, .62); s.ball(q[-1], z * .050, .8)
    def goose(s, p, z, to=1, neck='up', fly=False, bud=True, seed=0):
        """p: under its breast, z: its length without the tail, to: 1 looks to the right."""
        r = np.random.default_rng(seed + 5); f = lambda x, y: np.array([p[0] + to * x * z, p[1] + y * z]); A = lambda a: a if to > 0 else np.pi - a
        if fly: # the far wing first
            for i in range(7): s.blade(f(.10 - i * .03, .44), A(1.05 + i * .13), z * (.80 - .03 * i), z * .17, -to * .35, .014, inner=False, full=.62, veins=5)
        if not fly:
            for a, l, t in ((2.75, .50, -1), (2.35, .62, -1), (1.90, .56, -1), (3.05, .36, 1)): s.plume(f(-.52, .36), A(a), l * z, t * to, .022)
        else:
            for a, l in ((2.85, .42), (3.10, .50), (3.36, .40)): s.blade(f(-.50, .34), A(a), l * z, z * .16, to * .25, .024, inner=False, full=.66, veins=5)
        lines = {'up': [(.12, .34), (.34, .56), (.36, .80), (.20, .98), (.20, 1.14), (.34, 1.20)], 'back': [(.12, .34), (.38, .52), (.38, .80), (.16, .96), (-.08, .90), (-.14, .74)], 'down': [(.12, .34), (.36, .56), (.60, .60), (.74, .42), (.78, .24)], 'far': [(.10, .34), (.36, .44), (.60, .58), (.82, .62), (1.0, .60)]}[neck]; q = curve(*[f(*v) for v in lines], n=60); m = len(q)
        w = z * np.interp(np.linspace(0, 1, m), [0, .22, .55, .84, .93, 1], [.27, .17, .098, .080, .098, .092]); body = curve(f(-.56, .40), f(-.30, .31), f(-.02, .30), f(.12, .35), n=36); bw = z * np.interp(np.linspace(0, 1, len(body)), [0, .35, .75, 1], [.09, .23, .30, .28]); flat = min(.62, .034 / bw.max()); s.flesh([(body, bw), (q, w)], flat, .004)
        s.tips += [(q[-1] + rot(np.arctan2(*(q[-1] - q[-5])[::-1])) * z * .26, .55)]
        e = q[-1]; face = np.arctan2(*(q[-1] - q[-5])[::-1]) + {'up': -.30, 'back': .35, 'down': .1, 'far': -.05}[neck] * to; up = face + UP * to
        # a bud with a leaf or two, held across the beak
        b = e + rot(face) * z * .22
        if bud and neck in ('up', 'far'): g = curve(b - rot(up) * -.02 * z, b + rot(face) * z * .06 - rot(UP) * z * .14, b + rot(face) * z * .02 - rot(UP) * z * .30, n=30); s.stem(g, z * .034, .9); d = np.arctan2(*(g[-1] - g[-6])[::-1]); s.flower(g[-1], d, z * .24, 0, .12, .016, seed, True); s.blade(g[14], d + .9 * to, z * .15, z * .08, -.4 * to, .020, inner=False)
        s.petal(curve(e + rot(face) * z * .05 - rot(up) * z * .026, e + rot(face) * z * .16 - rot(up) * z * .030, e + rot(face) * z * .27 - rot(up) * z * .036, n=20), z * .065, .024, inner=False, full=.34); s.petal(curve(e + rot(face) * z * .04 + rot(up) * z * .020, e + rot(face) * z * .16 + rot(up) * z * .016, e + rot(face) * z * .29 - rot(up) * z * .012, n=20), z * .080, .031, inner=False, full=.32)
        up0, s.up = s.up, s.up + .004; eye = e + rot(face) * z * .012 + rot(up) * z * .022; s.petal(np.linspace(eye - rot(face) * z * .040, eye + rot(face) * z * .042, 14), z * .046, z * .062 * flat + .008, inner=True, full=.5); s.ball(eye, z * .013, 3.6)
        # a string of beads with a tassel on its breast
        i = int(m * .30); c, d = q[i], (q[i + 2] - q[i - 2]); d = d / np.hypot(*d); o = np.array([-d[1], d[0]]); hw = w[i]
        for t in np.linspace(-.92, .92, 11): v = c + o * hw * t - d * hw * .38 * (1 - t * t); s.flesh([(np.array([v]), z * .019)], 1., flat * hw * np.sqrt(max(0, 1 - t * t)) * .9)
        # the wing: scales over the shoulder, then three rows of feathers, whose ends turn up
        s.up = up0 + .006
        if not fly:
            for row, (x0, y0, n, l, wd, h) in enumerate(((-.18, .22, 6, .52, .120, .036), (-.06, .31, 6, .40, .115, .039), (.02, .40, 5, .28, .105, .042))):
                for i in range(n): s.blade(f(x0 + .22 - i * .080, y0 + i * .022), A(2.98 - i * .05), l * z * (1 - .03 * i), wd * z, -to * (.55 + .06 * i), h, inner=False, full=.64, veins=5)
            for i in range(9): x, y = f(.14 - (i % 5) * .085 - (i // 5) * .04, .47 - (i // 5) * .055 - .012 * (i % 5)); s.blade((x, y), A(2.7), z * .13, z * .105, -to * .2, .046, inner=False, full=.55)
        else:
            s.tips += [(f(.12, .42) + rot(A(1.55)) * z * 1.06, .9), (f(-.12, .47) + rot(A(2.0)) * z * .82, .9)]; root = lambda u: f(.12 - .46 * u, .42 + .05 * np.sin(np.pi * u))
            for i in range(9)[::-1]: u = i / 8; s.blade(root(u), A(1.30 + .95 * u), z * (1.12 - .50 * u), z * .175, to * (.55 - .1 * u), .030 + .001 * (8 - i), inner=False, full=.64, veins=8)
            for i in range(8)[::-1]: u = i / 7; s.blade(root(u) + rot(A(1.6)) * z * .01, A(1.36 + .95 * u), z * (.58 - .22 * u), z * .150, to * .45, .040, inner=False, full=.62, veins=5)
            for j in range(3):
                for i in range(7 - j)[::-1]: u = (i + j * .5) / 6.2; s.blade(root(u) + rot(A(1.75)) * z * (.02 - .055 * j), A(1.55 + .9 * u), z * (.23 - .03 * j), z * .125, to * .2, .046, inner=False, full=.55)
        s.up = up0
def plants(s, list_):
    """list_: (layer, line, what, size, look, open). Layer 0 lies in the ground, 1 in the middle, 2 nearly free of it."""
    for k, (lay, line, what, z, look, o) in enumerate(sorted(list_, key=lambda q: q[0])):
        s.up = (.000, .005, .013)[lay]; s.deep = (.12, .45, .85)[lay]; th = (.017, .024, .029)[lay] * (.8 if z < .13 else 1); hi = (.013, .023, .032)[lay]
        if line is not None: q = curve(*line, n=200); t = np.linspace(0, 1, len(q)); s.stem(q, th * (1.25 - .55 * ss(0, .6, t) + .45 * ss(.90, 1, t)), (.42, .62, .80)[lay], (.10, .34)); end = q[-1]; a = np.arctan2(*(q[-1] - q[-12])[::-1])
        if what == 'lily': s.flower(end, a, z, look, o, hi, int(end[0] * 977 + end[1] * 131))
        elif what == 'lotus': s.flower(end, a, z, look, o, hi * 1.15, int(end[0] * 977 + end[1] * 131), True)
        elif what == 'leaf': s.leaf(end, z, z * o, look, hi * .8, 1., False)
        elif what == 'back': s.leaf(end, z, z * o, look, hi * .9, .8, True)
def bed(s, r, x, tall, open_, n, spread):
    """One clump: stalks that start close together, lean apart and cross. Gives them as plants() wants them, the tallest in the middle layer."""
    out = []; X = np.clip(x + spread * (np.arange(n) - (n - 1) / 2) / max(1, n - 1) + r.uniform(-.03, .03, n), .15, s.w - .15); H = tall * (np.array([1., .80, .92, .62, .70, .5])[:n]); r.shuffle(X)
    for i in range(n):
        foot = np.clip(x + r.uniform(-.13, .13), .05, s.w - .05); y1 = H[i]; bow = r.uniform(.05, .12) * (1 if X[i] < x else -1); line = [(foot, .12), (foot + (X[i] - foot) * .25 - bow * .4, y1 * .38), (X[i] - bow * .7, y1 * .74), (X[i], y1)]; lotus = i % 3 == 1; lay = 2 if i in (0, 3) else 1
        look, o = ((r.uniform(-6, 14), r.uniform(.0, .10)) if lotus else ([28, 62, -32, 8, 46][int(r.integers(5))] + r.uniform(-8, 8), np.clip(open_ + r.uniform(-.18, .12), .12, 1))); out.append((lay, line, 'lotus' if lotus else 'lily', r.uniform(.185, .235) if lotus else r.uniform(.150, .190), look, o))
    return out
NIGHTS = 15
def upright(k, nx, ny):
    """Field k of fifteen: the moon's k-th night after the new one. Calm stone over the flowers, more of it in one field, less in the next."""
    w, h = .94, 3.40; s = Field(w, h, nx, ny, 3800 + k); r = s.r; o = (k + 1) / NIGHTS; left = 1 if k % 2 else -1; s.water(.03, .46, 7); tall = [1.75, 2.25, 1.75, 2.40, 1.70, 2.15, 2.35, 1.70, 2.30, 1.75, 2.40, 2.0, 1.80, 1.85, 2.35][k]; bird = [None, 'swim', 'fly', None, 'pair', 'swim', None, 'fly', 'swim', 'pair', None, 'swim', 'fly', None, 'pair'][k]
    x = .47 + left * .09; far = [(0, [(x - left * .32, .1), (x - left * .26, .6), (x - left * .36, 1.05 + .2 * (k % 3))], 'leaf', .125, .3 * left, .58), (0, [(x + left * .1, .1), (x + left * .22, .7), (x + left * .20, 1.32 + .12 * (k % 4))], 'back', .120, -.3 * left, .62), (0, [(x - left * .1, .1), (x - left * .20, .55), (x - left * .12, 1.62)], 'lotus', .13, 0, .02)]
    mid = [(1, [(x + left * .16, .1), (x + left * .30, .5), (x + left * .25, .92 + .1 * (k % 3))], 'leaf', .150, -.35 * left, .60), (1, [(x - left * .20, .1), (x - left * .30, .42), (x - left * .28, .70 + .08 * (k % 2))], 'back' if k % 3 else 'leaf', .140, .3 * left, .55)]
    plants(s, far + mid[:1 + k % 2] + bed(s, r, x, tall, .25 + .8 * o, [4, 5, 4, 5, 4, 4, 5, 4, 5, 4, 5, 4, 4, 5, 4][k], .58) + mid[1 + k % 2:])
    s.up, s.deep = .004, .5
    for j in range(3): s.leaf((np.clip(.16 + j * .31 + r.uniform(-.05, .05), .1, .84), r.uniform(.22, .46)), r.uniform(.12, .17), r.uniform(.045, .062), r.uniform(-.06, .06), .016)
    s.up, s.deep = .012, .95
    if bird == 'swim': s.goose((.50 + left * .06, .13), .33, 1 if k in (5, 11) else -1, ['up', 'back', 'up', 'down'][[1, 5, 8, 11].index(k)], seed=k)
    if bird == 'pair': s.goose((.30, .24), .26, 1, {4: 'up', 9: 'back', 14: 'down'}[k], bud=False, seed=k); s.up = .015; s.goose((.63, .09), .30, -1, 'up', seed=k + 1)
    if bird == 'fly': s.goose((.50 - left * .05, tall + .36), .34, left, 'far', True, seed=k)
    s.up, s.deep = 0., .4; s.moon(np.array([.47 - left * (.0 if bird == 'fly' else .13), 3.40 - .30]), .135, o); return s
def broad(k, nx, ny):
    """What lies under a great rosette: a stretch of the water's edge, low and wide, a goose or two at home in it."""
    w, h = 1.47, .95; s = Field(w, h, nx, ny, 4300 + k); r = s.r; s.water(.02, .36, 6); o = .35 + .6 * ((k * 5) % 12) / 11; left = 1 if k % 2 else -1; m = .735
    side = lambda q, y, z, what, look, op, lay: (lay, [(m + q * .82, .06), (m + q * 1.06, y * .5), (m + q, y)], what, z, look, op)
    plants(s, [side(-.58, .60, .11, 'back', .3, .6, 0), side(.60, .55, .12, 'leaf', -.3, .58, 0), side(left * .60, .56, .165, 'lily', [30, -30, 60, 8][k % 4], o, 1), side(-left * .56, .66, .185, 'lotus', 5, .04, 1), side(-left * .40, .44, .12, 'lily', 20, .25, 1), side(left * .38, .72, .16, 'lotus' if k % 3 else 'lily', 6 if k % 3 else 48, .05 if k % 3 else o, 2)])
    s.up, s.deep = .003, .5
    for j in range(4): s.leaf((.20 + j * .35 + r.uniform(-.06, .06), r.uniform(.10, .30)), r.uniform(.13, .19), r.uniform(.040, .060), 0, .015)
    s.up, s.deep = .012, .95; kind = k % 6; N = ['up', 'back', 'up', 'down', 'back', 'up']
    if kind in (0, 3, 5): s.goose((m + .30 * -1, .20), .30, 1, N[k % 4], bud=k % 2 == 0, seed=k); s.up = .014; s.goose((m + .34, .16), .32, -1, N[(k + 1) % 5], seed=k + 3)
    else: s.goose((m - left * .02, .15), .42, left, N[(k * 2 + 1) % 6], seed=k)
    return s
def dressed(s, seed):
    """The ground between: short straight strokes of a fine chisel, one run laid over the next at another slant, hardly any left where the wall is rubbed; then what eight hundred years have broken off."""
    H = np.where(s.H > .038, .038 + .018 * np.tanh((s.H - .038) / .018), s.H); ny, nx = H.shape; r = np.random.default_rng(seed); gf = lambda q, m, **k: nd.gaussian_filter(q, (m / s.my, m / s.mx), **k); small = lambda m: (lambda q: nd.zoom(q, (ny / q.shape[0], nx / q.shape[1]), order=1)[:ny, :nx])(nd.gaussian_filter(r.standard_normal((max(8, ny // 16), max(8, nx // 16))), (m / s.my / 16, m / s.mx / 16)))
    norm = lambda q: q / (q.std() + 1e-9); on = ss(.001, .006, H).astype('float32'); J, I = np.mgrid[0:ny, 0:nx].astype('float32'); Y, X = (J + .5) * s.my, (I + .5) * s.mx; hand = ss(1.1, .35, Y) if s.h > 2 else 1.
    runs = int(s.w * s.h / .011); at = r.uniform(0, 1, (runs, 2)) * [s.w, s.h]; way = r.choice([.95, 1.25, 2.05], runs) + r.uniform(-.12, .12, runs); wob = .012 * norm(small(.03)); _, k = cKDTree(at).query(np.stack([(X + wob).ravel(), (Y * .6 + wob).ravel()], 1) / [1, .6], workers=-1); vx, vy = np.cos(way[k]).reshape(ny, nx), np.sin(way[k]).reshape(ny, nx)
    n = gf(r.standard_normal((ny, nx)).astype('float32'), .0015); acc = n.copy()
    for d in range(-4, 5): acc += nd.map_coordinates(n, [J + d * vy * .0030 / s.my, I + d * vx * .0030 / s.mx], order=0, mode='nearest')
    worn = np.clip(ss(.1, 1.2, norm(small(.10))) + .25 * hand, 0, 1); old = gf(H, .0055); H = gf(H, .0010); H = H * (1 - .6 * worn) + old * .6 * worn
    # tips of petals, a beak, the ends of a wing: broken off clean, each with one slanting face and a soft rim; few, and large enough to be read as breaks
    for (x, y), p in s.tips:
        if r.random() > p * (.60 if s.h < 2 or y < 1.1 else .35): continue
        m = r.uniform(.017, .030) * s.chip; a = r.uniform(0, TAU); i0, i1 = int(max(0, (x - 2 * m) / s.mx)), int(min(nx, (x + 2 * m) / s.mx)); j0, j1 = int(max(0, (y - 2 * m) / s.my)), int(min(ny, (y + 2 * m) / s.my))
        if i1 - i0 < 3 or j1 - j0 < 3: continue
        u, v = X[j0:j1, i0:i1] - x, Y[j0:j1, i0:i1] - y; t = np.arctan2(v, u); g = np.hypot(u, v) / (m * (1 + .16 * np.sin(2 * t + a) + .08 * np.sin(5 * t + 2 * a))); part = H[j0:j1, i0:i1]
        if (part < .3 * part.max()).mean() < .30: continue # it does not stand at an edge: another petal covers it
        low = np.clip(part.max() * .26 + .22 * (u * np.cos(a) + v * np.sin(a)), .002, None); gone = np.where(part > low, low + (part - low) * .06, part); H[j0:j1, i0:i1] = gf(gone, .0012) * (1 - ss(.82, 1, g)) + part * ss(.82, 1, g)
    return H + .00012 * norm(acc) * (1 - on) * (1 - .93 * worn) + .00006 * norm(acc) * on + .0010 * norm(small(.07)) * (1 - on)
def cut(job): kind, k, nx, ny, seed = job; return dressed((upright if kind else broad)(k, nx, ny), seed)
def sheet(k, n):
    """Points n x n, its first row the highest."""
    N = n * OVER; g = k - FIRST; seed = (g + 38) * 9; c = [round(i * N / 3) for i in range(4)]; W, T = (2.82, 3.40) if g < 5 else (2.94, 2.85)
    jobs = [(1, g * 3 + i, c[i + 1] - c[i], N, seed + i) for i in range(3)] if g < 5 else [(0, (g - 5) * 6 + i * 2 + j, N // 2, c[i + 1] - c[i], seed + i * 2 + j) for i in range(3) for j in range(2)]
    if os.name == 'nt': f = [cut(j) for j in jobs]
    else: # several at a time; every field has its own seed, so the stone is the same either way
        from multiprocessing import Pool
        with Pool(min(4, os.cpu_count() or 1, len(jobs))) as p: f = p.map(cut, jobs, 1)
    H = np.hstack(f) if g < 5 else np.vstack([np.hstack(f[i * 2:i * 2 + 2]) for i in range(3)]); return H.reshape(n, OVER, n, OVER).mean((1, 3))[::-1].astype('float32'), W / n, T / n
def write(out, k, H, mx, my):
    n = len(H); a = np.zeros_like(H)
    for d in range(12):
        t = np.zeros_like(H); c, s = np.cos(d * TAU / 12), np.sin(d * TAU / 12)
        for m in (.004, .008, .016, .030, .055): t = np.maximum(t, (np.roll(H, (int(round(s * m / my)), int(round(c * m / mx))), (0, 1)) - H) / m)
        a += 1 - np.sin(np.arctan(t))
    ao = nd.gaussian_filter(a / 12, .6); gx = (np.roll(H, -1, 1) - np.roll(H, 1, 1)) / (2 * mx); gy = -(np.roll(H, -1, 0) - np.roll(H, 1, 0)) / (2 * my); gy[[0, -1]] = 0; gx[:, [0, -1]] = 0; l = np.sqrt(1 + gx * gx + gy * gy); v = np.clip((H - LOW) / (HIGH - LOW), 0, 1)
    Image.fromarray((np.stack([-gx / l * .5 + .5, -gy / l * .5 + .5, v, np.clip(ao, 0, 1)], -1) * 255 + .5).astype('uint8')).save(os.path.join(out, f'relief-{k}.png'), compress_level=3)
    (v.reshape(512, n // 512, 512, n // 512).mean((1, 3)) * 65535 + .5).astype('<u2').tofile(os.path.join(out, f'relief-{k}.u16')); print(k, 'heights', H.min().round(3), H.max().round(3), 'sky', ao.min().round(2), ao.mean().round(2), flush=True)
if __name__ == '__main__':
    out = sys.argv[1]; n = int(sys.argv[2]) if len(sys.argv) > 2 else 1024; os.makedirs(out, exist_ok=True)
    for k in (sys.argv[3].split(',') if len(sys.argv) > 3 else range(FIRST, FIRST + 7)): write(out, int(k), *sheet(int(k), n))
