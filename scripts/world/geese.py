"""
A narrow band of walking geese (hamsa) for the foot of the Court's wall, as they go round the plinths of many an Indian temple. Drawn for this museum, from no scan and no one building:
no scan we may use has them. Depth as a mason gives it: round bodies, wings in three rows of feathers, tails that curl into leaves; heads forward, turned back, lifted or down to feed.
  python scripts/world/geese.py <out folder> [points to a side, default 1024] [only these, 66]
Writes relief-66.png and relief-66.u16 as cuts.py does, on the same scale of heights: two rows of ten birds, one above the other, no two alike; either row goes on where the other ends.
"""
import sys, os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from scipy.interpolate import CubicSpline
from scroll import Band, LOW, HIGH, OVER, TAU, rot, ss
W, T, U, N = 1.89, .30, .146, 10 # metres across and up both rows; how high a bird stands; birds in a row
def line(pts, n=150):
    p = np.array(pts, float); t = np.r_[0, np.cumsum(np.hypot(*np.diff(p[:, :2], axis=0).T))]; q = np.linspace(0, t[-1], n); return CubicSpline(t, p)(q)
def limb(s, pts, high, n=150):
    """A round body along a bent line, [x, y, radius] in metres: `high` metres at its fullest, flatter where it is thin."""
    q = line(pts, n); r = np.maximum(q[:, 2], .0012); top = high * (r / r.max()) ** .55
    def shape(X, Y):
        z = np.zeros(X.shape); d = np.full(X.shape, -1.)
        for (x, y, _), a, h in zip(q, r, top): g = a * a - (X - x) ** 2 - (Y - y) ** 2; e = np.sqrt(np.maximum(g, 0)) / a; z = np.maximum(z, h * e ** .8); d = np.maximum(d, a - np.sqrt(np.maximum(a * a - g, 0)))
        return z, d
    p = r.max() * 1.2; s.lay((q[:, 0].min() - p, q[:, 1].min() - p, q[:, 0].max() + p, q[:, 1].max() + p), shape); return q
NECKS = { # from the breast up to the head, in heights of the bird: x, y, half the thickness; then which way the beak points
  'on': ([(-.37, .62, .088), (-.42, .74, .062), (-.36, .85, .056), (-.41, .915, .066)], np.pi + .10),
  'proud': ([(-.35, .64, .086), (-.35, .76, .060), (-.30, .86, .054), (-.36, .925, .066)], np.pi - .12),
  'back': ([(-.39, .62, .088), (-.45, .75, .064), (-.38, .87, .058), (-.27, .905, .066)], -.22),
  'preens': ([(-.39, .62, .088), (-.44, .75, .064), (-.33, .87, .058), (-.20, .80, .064)], -.95),
  'calls': ([(-.39, .63, .086), (-.47, .74, .060), (-.49, .84, .054), (-.53, .905, .062)], np.pi - .55),
  'feeds': ([(-.42, .57, .090), (-.52, .54, .068), (-.575, .44, .058), (-.560, .335, .064)], -np.pi / 2 - .25) }
def goose(s, x, y, u, pose, seed):
    """One bird walking to the left, the middle of its body over x, its feet on y, u metres high."""
    r = np.random.default_rng(seed); s.r = r; low = .075; at = lambda *p: (x + p[0] * u, y + (p[1] - low * ss(.03, .20, p[1])) * u, *(v * u for v in p[2:])); xy = lambda *p: np.array(at(*p)); step = r.uniform(-1, 1); fat = r.uniform(.94, 1.07); tip = r.uniform(-.03, .05)
    def leg(k, w, high):
        hip, foot = (.04 + .05 * k, .27), (.02 + k * (.09 + .04 * step), .035); limb(s, [at(*hip, .050), at((hip[0] + foot[0]) / 2 + .035, .16, .026), at(*foot, .017)], high, 60)
        for o in (-.32, 0, .30): s.blade(xy(foot[0] + .012, foot[1] + .004), np.pi + .06 + o * .55, .125 * u * w, .040 * u, 0, high=high * .72, veins=0, full=.62, hollow=.2)
    leg(1, .95, .0085)
    # the tail: feathers that part and curl like leaves, each bird with another number and another curl
    n, lift, way = int(r.integers(6, 9)), r.uniform(.62, .95), r.uniform(1.1, 1.9); root = xy(.36, .52 + tip)
    for i in sorted(range(n), key=lambda i: -abs(i - n * .45)): o = i / (n - 1) - .5; s.blade(root - rot(lift + o) * .06 * u, lift + o * 1.75 - .35, u * r.uniform(.44, .58) * (1 - .55 * abs(o)), u * .115, bend=way * (1 if o >= -.22 else -.6), high=.0092 + .0012 * (i % 2), lobes=int(r.integers(0, 3) == 0) * 5, veins=7, full=.55, curl=.0030)
    neck, beak = NECKS[pose]; j = lambda a: a + r.uniform(-.012, .012)
    # body and neck are one line, from the root of the tail to the head
    q = limb(s, [at(.47, .535 + tip, .040), at(.30, .485 + tip * .6, .120 * fat), at(.06, .440, .190 * fat), at(-.16, .445, .198 * fat), at(-.31, .515, .140)] + [at(j(a), j(b), c) for a, b, c in neck[:-1]] + [at(*neck[-1])], .0165)
    leg(-1, 1., .0105)
    # the wing: long feathers first, over them a shorter row, over these small ones like scales, its bow a smooth roll
    f = rot(tip * 1.2 + r.uniform(-.04, .08)); g = np.array([-f[1], f[0]]); sh = xy(-.17, .475)
    for m, (long, wide, off, high) in enumerate([(.50, .080, .12, .0150), (.31, .076, .02, .0168), (.17, .072, -.045, .0182)]):
        c = (5, 5, 4)[m]
        for i in range(c): v = (i / (c - 1) - .5); s.blade(sh + (f * (off + .03 * abs(v)) - g * v * (.27 - .03 * m)) * u, np.arctan2(f[1], f[0]) + v * (.50 - .1 * m), u * long * (1 - .16 * (i / (c - 1))), u * wide, bend=.10 - v * .55, high=high, veins=(8, 5, 3)[m], full=.62, hollow=.35, curl=.0008)
    limb(s, [at(-.10, .60, .020), at(-.20, .55, .036), at(-.235, .45, .036), at(-.17, .345, .018)], .0195, 60)
    # collar, head, eye, beak
    k = int(len(q) * r.uniform(.70, .76)); a, b = q[k], q[k + 2]; t = (b - a)[:2]; t /= np.hypot(*t); w = np.array([-t[1], t[0]]); kind = int(r.integers(0, 3))
    if kind: s.stem(np.array([a[:2] + w * v * a[2] * .95 + t * .010 * u * (1 - v * v) for v in np.linspace(-1, 1, 24)]), .0030, .0030, high=.0128)
    if kind == 2: [s.boss(a[:2] - t * .035 * u + w * v * a[2] * .8, .0026, high=.0120) for v in (-.7, 0, .7)]
    h = q[-1][:2]; d = rot(beak); e = np.array([-d[1], d[0]]); up = 1 if e[1] * 1. > 0 else -1
    limb(s, [(*(h - d * .035 * u), .056 * u), (*(h + d * .035 * u), .050 * u)], .0128, 20)
    for o, l in ((.055, 1.), (-.12, .84)): s.blade(h + d * .058 * u + e * up * o * .22 * u, beak + up * o * .8, .150 * u * l, .062 * u, bend=-up * (.38 if o > 0 else .12), high=.0118 if o > 0 else .0100, veins=0, full=.22, hollow=.15)
    s.boss(h + (d * .012 + e * up * .016) * u, .0033, high=.0158); 
    if pose not in ('feeds', 'preens') and r.random() < .35: [s.blade(h - d * .03 * u + e * up * .03 * u, beak + np.pi - up * (.5 + .4 * i), .11 * u, .030 * u, bend=up * .8, high=.0092, veins=0) for i in range(3)] # a crest
    # what it carries: a sprig, a bud, or nothing
    m = h + d * .175 * u; carry = 0 if pose in ('preens', 'feeds') else r.choice([0, 1, 1, 2])
    if carry == 1:
        o = beak + r.uniform(-.5, .5) - up * .7
        for v, l in ((-.75, .15), (.75, .15), (0, .20)): s.blade(m, o + v, l * u, .055 * u, bend=-v * .5, high=.0092, veins=5, lobes=4 if v == 0 else 0, full=.5)
    elif carry == 2: p = np.array([m + rot(beak - up * 1.2 * v) * .16 * u * v for v in np.linspace(0, 1, 20)]); s.stem(p, .0024, .0020, high=.0072); s.bud(p[-1], beak - up * 1.6, .060 * u / .7)
def row(w, h, seed, poses):
    s = Band(w, h, seed, W, T / 2); r = np.random.default_rng(seed); step = W / N
    for i in list(range(1, N, 2)) + list(range(0, N, 2)): goose(s, (i + .56) * step + r.uniform(-.010, .010), .0045, U * r.uniform(.94, 1.02), poses[i], seed * 31 + i)
    return s.H
ROWS = [('on', 'back', 'proud', 'feeds', 'calls', 'preens', 'on', 'back', 'feeds', 'proud'), ('proud', 'on', 'back', 'calls', 'feeds', 'proud', 'preens', 'calls', 'back', 'on')]
def sheet(n):
    w = n * OVER; h = n // 2 # finer across than up, where a point is a third of a millimetre as it is
    H = np.vstack([row(w, h, 661 + k, p) for k, p in enumerate(ROWS)])[::-1]; mx, my = W / w, T / n; r = np.random.default_rng(66); blur = lambda a, m: nd.gaussian_filter(a, (m / my, m / mx), mode=('nearest', 'wrap'))
    # hands and dust have been over them for long: the high places are rubbed, some birds nearly smooth, here and there a chip
    rub = blur(r.standard_normal((n, w)).astype('float32'), .045); rub = ss(-.6, 1.6, rub / rub.std()); H = blur(H, .0006); old = blur(H, .0036); H = H * (1 - .75 * rub) + np.minimum(old, .0145) * .75 * rub
    chip = blur(r.standard_normal((n, w)).astype('float32'), .007); H = H - .004 * ss(2.1, 2.7, chip / chip.std()) * ss(.003, .009, H); grain = blur(r.standard_normal((n, w)).astype('float32'), .0011); return (H + .00008 * grain / grain.std()).astype('float32')
def write(out, n):
    F = sheet(n); mean = lambda a: a.reshape(n, n, OVER).mean(2); H = mean(F); mx, my = W / n, T / n; a = np.zeros_like(H)
    for d in range(12):
        t = np.zeros_like(H); c, s = np.cos(d * TAU / 12), np.sin(d * TAU / 12)
        for m in (.002, .004, .008, .014, .024, .040): t = np.maximum(t, (np.roll(H, (int(round(s * m / my)), int(round(c * m / mx))), (0, 1)) - H) / m)
        a += 1 - np.sin(np.arctan(t))
    ao = nd.gaussian_filter(a / 12, (1.5, .5)); gx = (np.roll(F, -1, 1) - np.roll(F, 1, 1)) / (2 * mx / OVER); gy = -(np.roll(F, -1, 0) - np.roll(F, 1, 0)) / (2 * my); gy[[0, -1]] = 0; f = np.sqrt(1 + gx * gx + gy * gy); nx, ny, nz = mean(gx / f), mean(gy / f), mean(1 / f); gx, gy = nx / nz, ny / nz; l = np.sqrt(1 + gx * gx + gy * gy); v = np.clip((H - LOW) / (HIGH - LOW), 0, 1)
    Image.fromarray((np.stack([-gx / l * .5 + .5, -gy / l * .5 + .5, v, np.clip(ao, 0, 1)], -1) * 255 + .5).astype('uint8')).save(os.path.join(out, 'relief-66.png'), compress_level=3)
    (v.reshape(512, n // 512, 512, n // 512).mean((1, 3)) * 65535 + .5).astype('<u2').tofile(os.path.join(out, 'relief-66.u16')); print(66, 'heights', H.min().round(4), H.max().round(4), 'sky', ao.min().round(2), ao.mean().round(2), flush=True)
if __name__ == '__main__': os.makedirs(sys.argv[1], exist_ok=True); write(sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 1024)
