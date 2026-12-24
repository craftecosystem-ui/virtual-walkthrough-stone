"""
The creepers in the sunk fields of the Sanctum: one stem climbs a field from foot to head and rolls up four times, in every roll something else, between two strings of pearls. Drawn here with
the tools of stair.py and pond.py, for the scans we may use turn soft when one stands an arm's length away; after the foliage of the Solanki temples in kind, no work is copied.
  python scripts/world/leaves.py <out folder> [points to a side, default 1024] [only these, 70,71]
Writes relief-<k>.png and relief-<k>.u16 as cuts.py does, on the same scale of heights. 70 and 71: two fields side by side on each, every field 0.8 x 2.4 m, and no two alike.
"""
import os, sys
import numpy as np
from scipy import ndimage as nd
from pond import Field, OVER, ss, write
from stair import band
W, T = 1.6, 2.4; EDGE = .10
FIELDS = {70: [(701, 0, ('open', 'leaf', 'half', 'bud')), (716, 1, ('half', 'open', 'bud', 'leaf'))], 71: [(723, 1, ('leaf', 'half', 'open', 'bud')), (738, 0, ('bud', 'open', 'leaf', 'half'))]}
cut = Field.lay
def lay(s, lo, hi, shape, edge=.0026):
    """What only grazes the edge of the field by a point or two is left out."""
    m = .016 - 2 * max(s.mx, s.my)
    if lo[0] - m < s.w and hi[0] + m > 0 and lo[1] - m < s.h and hi[1] + m > 0: cut(s, lo, hi, shape, edge)
Field.lay = lay
def pearls(h, w, seed):
    """A string of pearls between two fillets, some worn flat, a few gone."""
    y, x = (np.arange(h) + .5) * T / h, (np.arange(w) + .5) * EDGE / w; r = np.random.default_rng(seed); n = 43; at = (np.arange(n + 1) + np.r_[0, r.uniform(-.09, .09, n - 1), 0]) * T / n; k = np.clip(np.searchsorted(at, y) - 1, 0, n - 1); size = np.diff(at) * .49 * r.uniform(.93, 1.02, n); tall = r.uniform(.62, 1., n)
    g = np.hypot(x[None] - .052 - r.uniform(-.0015, .0015, n)[k][:, None], (y - (at[:-1] + at[1:])[k] / 2)[:, None]) / size[k][:, None]; ball = .020 * np.sqrt(np.clip(1 - g * g, 0, 1)) * tall[k][:, None]
    H = np.maximum(ball, .017 * np.maximum(ss(.010, .004, np.abs(x - .012)), ss(.010, .004, np.abs(x - .092)))[None]); my, mx = T / h, EDGE / w; cloud = lambda m: (lambda q: q / q.std())(nd.gaussian_filter(r.standard_normal((h, w)), (m / my, m / mx)))
    rub = ss(.2, 1.7, cloud(.05)) * .75; H = H * (1 - rub) + nd.gaussian_filter(H, (.007 / my, .007 / mx), mode='nearest') * rub; gone = ss(1.55, 1.9, cloud(.022)); H = H * (1 - gone) + np.minimum(H, .004 + .0016 * cloud(.004)) * gone # rubbed here, broken off there
    return (nd.gaussian_filter(H, (.0010 / my, .0010 / mx), mode='nearest') + .0003 * cloud(.003)).astype('float32')
def field(n, seed, turn, eyes):
    N = n * OVER; e = int(round(EDGE / W * N)); w = N // 2 - 2 * e; H = band(N, w, seed, turn, eyes, 1).T[::-1]; return np.hstack([pearls(N, e, seed), H, pearls(N, e, seed + 1)[:, ::-1]])
def sheet(n, k): H = np.hstack([field(n, *f) for f in FIELDS[k]]); return H.reshape(n, OVER, n, OVER).mean((1, 3)).astype('float32'), W / n, T / n
if __name__ == '__main__':
    os.makedirs(sys.argv[1], exist_ok=True)
    for k in [int(v) for v in sys.argv[3].split(',')] if len(sys.argv) > 3 else FIELDS: write(sys.argv[1], k, *sheet(int(sys.argv[2]) if len(sys.argv) > 2 else 1024, k))
