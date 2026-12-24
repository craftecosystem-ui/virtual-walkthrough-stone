"""
The creepers in the sunk fields of the Sanctum: one stem climbs a field from foot to head and rolls up four times, in every roll something else, between two strings of pearls. Drawn here with
the tools of stair.py and pond.py, for the scans we may use turn soft when one stands an arm's length away; after the foliage of the Solanki temples in kind, no work is copied.
In the passage that leads in, where everybody goes by within half a metre, two clumps of lotus stand in water: open flowers, buds and leaves that lean apart and cross.
  python scripts/world/leaves.py <out folder> [points to a side, default 1024] [only these, 70,71,72]
Writes relief-<k>.png and relief-<k>.u16 as cuts.py does, on the same scale of heights. 70 and 71: two fields side by side on each, every field 0.8 x 2.4 m, and no two alike. 72: the two clumps of lotus, 0.9 x 2.1 m each.
"""
import os, sys
import numpy as np
from scipy import ndimage as nd
from pond import Field, OVER, bed, dressed, plants, ss, write
from stair import B, L, band
W, T = 1.6, 2.4; EDGE = .10
FIELDS = {70: [(701, 0, ('open', 'leaf', 'half', 'bud')), (716, 1, ('half', 'open', 'bud', 'leaf'))], 71: [(723, 1, ('leaf', 'half', 'open', 'bud')), (738, 0, ('bud', 'open', 'leaf', 'half'))]}
cut = Field.lay
def lay(s, lo, hi, shape, edge=.0026):
    """What only grazes the edge of the field by a point or two is left out."""
    m = .016 - 2 * max(s.mx, s.my)
    if lo[0] - m < s.w and hi[0] + m > 0 and lo[1] - m < s.h and hi[1] + m > 0: cut(s, lo, hi, shape, edge)
Field.lay = lay
grow = Field.blade; WILD = [None]
def blade(s, p, a, l, w, bend, *rest, **more):
    """The leaves along a creeper's outer edge: none as large as the next, and one missing here and there."""
    if WILD[0] is not None and abs(p[1] - B / 2) > .088 and .085 < l < .110:
        r = np.random.default_rng([WILD[0], int(round((p[0] % L) * 400)), int(p[1] > B / 2)]); z = r.uniform(.70, 1.24) # the same leaf where the end of the band runs into its beginning
        if r.random() < .16: return
        a = a + r.uniform(-.28, .28); l = l * z; w = w * z * r.uniform(.90, 1.12); bend = bend * r.uniform(.6, 1.4)
    grow(s, p, a, l, w, bend, *rest, **more)
Field.blade = blade
def pearls(h, w, seed):
    """A string of pearls between two fillets, some worn flat, a few gone."""
    y, x = (np.arange(h) + .5) * T / h, (np.arange(w) + .5) * EDGE / w; r = np.random.default_rng(seed); n = 43; at = (np.arange(n + 1) + np.r_[0, r.uniform(-.09, .09, n - 1), 0]) * T / n; k = np.clip(np.searchsorted(at, y) - 1, 0, n - 1); size = np.diff(at) * .49 * r.uniform(.93, 1.02, n); tall = r.uniform(.62, 1., n)
    g = np.hypot(x[None] - .052 - r.uniform(-.0015, .0015, n)[k][:, None], (y - (at[:-1] + at[1:])[k] / 2)[:, None]) / size[k][:, None]; ball = .020 * np.sqrt(np.clip(1 - g * g, 0, 1)) * tall[k][:, None]
    H = np.maximum(ball, .017 * np.maximum(ss(.010, .004, np.abs(x - .012)), ss(.010, .004, np.abs(x - .092)))[None]); my, mx = T / h, EDGE / w; cloud = lambda m: (lambda q: q / q.std())(nd.gaussian_filter(r.standard_normal((h, w)), (m / my, m / mx)))
    rub = ss(.2, 1.7, cloud(.05)) * .75; H = H * (1 - rub) + nd.gaussian_filter(H, (.007 / my, .007 / mx), mode='nearest') * rub; gone = ss(1.55, 1.9, cloud(.022)); H = H * (1 - gone) + np.minimum(H, .004 + .0016 * cloud(.004)) * gone # rubbed here, broken off there
    return (nd.gaussian_filter(H, (.0010 / my, .0010 / mx), mode='nearest') + .0003 * cloud(.003)).astype('float32')
def field(n, seed, turn, eyes):
    N = n * OVER; e = int(round(EDGE / W * N)); w = N // 2 - 2 * e; WILD[0] = seed; H = band(N, w, seed, turn, eyes, 1).T[::-1]; WILD[0] = None; return np.hstack([pearls(N, e, seed), H, pearls(N, e, seed + 1)[:, ::-1]])
def lotus(n, k):
    """One clump of two. The first stands high and full, the second lower, its tallest flower leaning over to the other side."""
    N = n * OVER; w, h = .9, 2.1; s = Field(w, h, N // 2, N, 7200 + 31 * k); r = s.r; left = 1 if k else -1; s.water(.03, .30, 5); x = .45 + left * .05
    far = [(0, [(x - left * .20, .1), (x - left * .30, .60), (x - left * .27, 1.10 + .16 * k)], 'leaf', .130, .3 * left, .58), (0, [(x + left * .06, .1), (x + left * .20, .70), (x + left * .22, 1.42 - .18 * k)], 'back', .120, -.3 * left, .62), (0, [(x - left * .06, .1), (x - left * .15, .80), (x - left * .08, 1.86 - .1 * k)], 'lotus', .125, -4 * left, .02)]
    mid = [(1, [(x + left * .12, .1), (x + left * .26, .42), (x + left * .22, .80 + .10 * k)], 'leaf', .145, -.35 * left, .60), (1, [(x - left * .16, .1), (x - left * .27, .34), (x - left * .25, .62 + .08 * k)], 'back' if k else 'leaf', .135, .3 * left, .55)]
    plants(s, far + mid[:1] + bed(s, r, x, (1.74, 1.60)[k], (.55, .85)[k], (5, 4)[k], .56) + mid[1:]); s.up, s.deep = .004, .5
    for j in range(3): # the middle one lies over the stalks' feet
        s.leaf((np.clip(.16 + j * .29 + r.uniform(-.05, .05), .12, .78), r.uniform(.15, .32) if j != 1 else .125), r.uniform(.11, .16), r.uniform(.042, .058), r.uniform(-.06, .06), .016)
    return dressed(s, 7300 + k)
def sheet(n, k):
    H = np.hstack([lotus(n, 0), lotus(n, 1)])[::-1] if k == 72 else np.hstack([field(n, *f) for f in FIELDS[k]]); w, h = (1.8, 2.1) if k == 72 else (W, T)
    return H.reshape(n, OVER, n, OVER).mean((1, 3)).astype('float32'), w / n, h / n
if __name__ == '__main__':
    os.makedirs(sys.argv[1], exist_ok=True)
    for k in [int(v) for v in sys.argv[3].split(',')] if len(sys.argv) > 3 else (*FIELDS, 72): write(sys.argv[1], k, *sheet(int(sys.argv[2]) if len(sys.argv) > 2 else 1024, k))
