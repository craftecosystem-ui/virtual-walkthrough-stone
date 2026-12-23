"""
Carving taken from the scans in the collection: bands for cornices and jambs, figures for niches, a whole door jamb, a pillar and four stories.
  python scripts/world/scans.py <out folder> [points to a side, default 1024] [only these, 8,9]       draws the sheets from data/scans/*.png
  python scripts/world/scans.py --take <depth folder>                                                 cuts those pieces out of reliefs.mjs's depths
Writes relief-<k>.png and relief-<k>.u16 in the same form as relief.py; TILE in pillar.mjs says how large each is, kit/scans.mjs what lies where.
The forms are the scans' own (CC BY 4.0 and CC0 only, credited on /credits): nothing is drawn in, only flattened, joined at the ends and worn.
"""
import json, sys, os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
here = os.path.dirname(os.path.abspath(__file__)); DATA = os.path.join(here, 'data/scans')
LOW, HIGH = -.12, .06
# name: work, left, top, right, bottom in thousandth-and-twenty-fourths of its picture, turned a quarter (a jamb's band laid down), how large to keep it
CUT = {
    'scroll-a': ('aihole-door', 582, 62, 625, 392, 1, 330), 'scroll-b': ('aihole-door', 582, 392, 625, 716, 1, 330), 'scroll-c': ('aihole-door', 387, 70, 415, 400, 1, 330),
    'ganas': ('temple-wall', 288, 341, 748, 380, 0, 460), 'cornice': ('temple-wall', 292, 258, 744, 338, 0, 460), 'blocks': ('temple-wall', 292, 819, 738, 884, 0, 460), 'creeper': ('temple-wall', 446, 764, 728, 792, 0, 300),
    'jamb': ('aihole-door', 356, 4, 628, 1016, 0, 1024), 'shaft': ('temple-column', 372, 100, 668, 1016, 0, 1024),
    'shiva': ('shiva-tribhanga', 270, 0, 750, 1022, 0, 512), 'mother': ('mother-goddess', 320, 0, 700, 1022, 0, 512), 'dancer-g': ('dancing-ganesha', 306, 4, 716, 1002, 0, 512), 'harihara': ('harihara', 254, 0, 772, 1016, 0, 512),
    'vishnu': ('pala-vishnu', 250, 0, 778, 1020, 0, 512), 'half': ('ardhanarishvara', 344, 262, 690, 850, 0, 512), 'dancer-a': ('column-base', 418, 250, 690, 984, 0, 512), 'dancer-b': ('column-base', 196, 330, 446, 984, 0, 512),
    'yogini': ('yogini', 160, 0, 860, 1022, 0, 384), 'ganesha-h': ('hoysala-ganesha', 210, 0, 800, 1022, 0, 384), 'uma': ('uma-maheshvara', 226, 0, 796, 1022, 0, 384), 'teacher': ('sarnath-buddha', 256, 0, 776, 1022, 0, 384), 'ganesha-j': ('java-ganesha', 200, 0, 830, 1022, 0, 384), 'earth': ('pala-buddha', 196, 0, 820, 1022, 0, 384),
    'rahu': ('rahu', 196, 0, 840, 880, 0, 384), 'steles': ('two-buddhas-stele', 226, 0, 790, 1022, 0, 384), 'nandi': ('nandi', 180, 0, 850, 1022, 0, 384), 'stupa': ('amaravati', 196, 8, 750, 960, 0, 384), 'throne': ('empty-throne', 180, 60, 690, 1000, 0, 384), 'court-four': ('aihole-door', 346, 704, 628, 1016, 0, 384),
    'departure': ('great-departure', 50, 60, 930, 830, 0, 512), 'birth': ('birth-of-buddha', 52, 208, 950, 736, 0, 512), 'rail': ('bharhut-rail', 26, 60, 990, 920, 0, 512), 'fight': ('baphuon-relief', 380, 280, 800, 700, 0, 512),
}
def take(src):
    os.makedirs(DATA, exist_ok=True)
    for name, (work, l, t, r, b, turn, keep) in CUT.items():
        D = np.fromfile(os.path.join(src, work + '.f32'), 'float32'); S = int(len(D) ** .5); D = D.reshape(S, S); k = S / 1024; D = D[int(t * k):int(b * k), int(l * k):int(r * k)]
        if turn: D = np.rot90(D)                                                 # what ran up the jamb runs to the right
        m = nd.binary_fill_holes(nd.binary_opening(D >= 0, iterations=1)) & (D >= 0); D = np.where(D >= 0, D, 0); lo = np.percentile(D[m], .5); D = np.maximum(D - lo, 0) * m; f = max(1e-9, 1.2 * keep / max(D.shape) * (1024 / keep if keep > 500 and turn == 0 and name in ('jamb', 'shaft') else 2)); f = min(1, f)
        D = nd.zoom(nd.gaussian_filter(D, .35 / f if f < 1 else 0), f, order=1); m = nd.zoom(m.astype('float32'), f, order=1) > .5; top = D.max()  # in heights of the whole picture
        Image.fromarray((np.where(m, np.round((D / top * 65000 + 500) / 16) * 16, 0)).astype('uint16')).save(os.path.join(DATA, f'{name}.png')); print(name, D.shape, 'deep', round(float(top), 4), 'whole picture', round(1 / ((r - l if turn else b - t) / 1024) , 3))
def load(name):
    """Its heights, nought to one, and where there is stone at all."""
    a = np.asarray(Image.open(os.path.join(DATA, f'{name}.png'))).astype('float32'); return np.maximum(a - 500, 0) / 65000, a > 0
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def fit(z, w, h, order=1): return nd.zoom(z.astype('float32'), (h / z.shape[0], w / z.shape[1]), order=order, mode='nearest', grid_mode=True)
def noise(n, f, seed, o=4):
    r = np.random.default_rng(seed); s = np.zeros((n, n), 'float32'); a = 1; t = 0
    for k in range(o):
        c = min(f * 2 ** k, n // 2); g = r.random((c, c)).astype('float32'); q = nd.zoom(np.pad(g, 3, mode='wrap'), n / c, order=3, mode='grid-wrap', grid_mode=True); p = int(round(3 * n / c)); s += a * q[p:p + n, p:p + n]; t += a; a *= .55
    return s / t
def band(name, w, h, deep):
    """A strip w by h points, its ends grown together, its ground made level: `deep` metres from ground to the usual height of the carving."""
    z, m = load(name); over = int(w * .10); z = fit(z, w + over, h); big = nd.gaussian_filter(z, (h * .9, h * 1.3), mode='nearest'); z = z - big; a = ss(0, 1, np.arange(over) / over)[None, :]; z[:, :over] = z[:, :over] * a + z[:, w:] * (1 - a); z = z[:, :w]
    lo, hi = np.percentile(z, 4), np.percentile(z, 97); z = (z - lo) / (hi - lo); return np.where(z > 1, 1 + .6 * np.tanh((z - 1) / .6), np.maximum(z, -.35 + .35 * np.exp(np.minimum(z, 0)))) * deep
def panel(name, w, h, m1, deep, fill=False):
    """A figure in a cell w by h points, m1 metres to a point: the great shapes flattened, the small ones kept."""
    z, m = load(name); H, W = z.shape; k = max(w / W, h / H) * 1.02 if fill else min(w * .96 / W, h * .97 / H); q, p = int(W * k), int(H * k); z = fit(z, q, p); a = fit(m, q, p)
    z = nd.gaussian_filter(z, .5); top = np.percentile(z[a > .5], 98.5); big = nd.gaussian_filter(z, .035 * p) / np.maximum(nd.gaussian_filter(a, .035 * p), .2); g = .66 * (1 - np.exp(-1.6 * np.clip(big / top, 0, 2))) / (1 - np.exp(-1.6)); f = z - big; amp = np.percentile(np.abs(f[a > .5]), 96); v = np.clip(g + .30 * np.tanh(f / amp / 1.1), 0, 1.08) * deep * ss(.3, .8, a)
    edge = np.minimum(np.minimum(np.arange(q), q - 1 - np.arange(q))[None, :], np.minimum(np.arange(p), 2 * h)[:, None]) * m1; v = v * ss(0, .025, edge)      # it stands on the foot of its niche
    o = np.zeros((h, w), 'float32')
    if fill: y, x = (p - h) // 2, (q - w) // 2; return v[max(0, y):max(0, y) + h, max(0, x):max(0, x) + w]
    x = (w - q) // 2; o[h - p:, x:x + q] = v; return o
# sheet: metres across and up, and what lies on it: [piece, left, top, width, height in shares of the sheet, metres deep]
STAND = ['shiva', 'mother', 'dancer-a', 'harihara', 'vishnu', 'half', 'dancer-b', 'dancer-g']; SIT = ['yogini', 'ganesha-h', 'uma', 'teacher', 'ganesha-j', 'earth', 'rahu', 'steles', 'nandi', 'stupa', 'throne', 'court-four']; TELL = ['departure', 'birth', 'rail', 'fight']
BANDS = [('scroll-a', 132, .030), ('scroll-b', 132, .030), ('scroll-c', 88, .024), ('ganas', 100, .055), ('cornice', 184, .070), ('blocks', 148, .040), ('creeper', 96, .022)]; GAP = 20       # points high, of 1024
SHEETS = {8: (3.2, 3.2), 9: (3.2, 3.2), 10: (3.2, 3.2), 11: (1.52, 5.65), 12: (1.2, 3.7), 13: (3.2, 3.2)}
def sheet(k, n, out):
    W, T = SHEETS[k]; H = np.zeros((n, n), 'float32'); mx, my = W / n, T / n; s = n / 1024
    if k == 8:
        y = GAP // 2
        for name, h, d in BANDS: a, b = int(y * s), int((y + h) * s); H[a:b] = band(name, n, b - a, d); y += h + GAP
    elif k in (9, 10, 13):
        L, c, d, fill = {9: (STAND, 4, .17, False), 10: (SIT, 4, .15, False), 13: (TELL, 2, .12, True)}[k]; r = len(L) // c
        for i, name in enumerate(L): x0, x1, y0, y1 = i % c * n // c, (i % c + 1) * n // c, i // c * n // r, (i // c + 1) * n // r; H[y0:y1, x0:x1] = panel(name, x1 - x0, y1 - y0, mx, d, fill)
    else:
        z, m = load({11: 'jamb', 12: 'shaft'}[k]); z = fit(z, n, n); lo = np.percentile(z[z > 0], 3); z = np.maximum(z - lo, 0); H = .16 * np.tanh(z / np.percentile(z, 99) * 1.15) / np.tanh(1.15)
    H = H + LOW + .006; blur = lambda a, m: nd.gaussian_filter(a, (m / my, m / mx), mode='nearest')
    wear = noise(n, 4, 40 + k); chip = noise(n, 26, 60 + k, 3); fine = noise(n, 60, 80 + k); old = blur(H, .009); w = ss(.52, .74, wear) * .6; H = H * (1 - w) + old * w; proud = np.clip(H - blur(H, .012), 0, 1); H = H - proud * (.15 + .7 * ss(.55, .8, chip)) - .006 * ss(.68, .9, chip) + (fine - .5) * .0032
    a = np.zeros_like(H)
    for d in range(8):
        t = np.zeros_like(H)
        for m in (.005, .010, .020, .038, .070, .120): i = int(round(np.cos(d * np.pi / 4) * m / mx)); j = int(round(np.sin(d * np.pi / 4) * m / my)); t = np.maximum(t, (np.roll(H, (j, i), (0, 1)) - H) / m)
        a += 1 - np.sin(np.arctan(t))
    ao = blur(a / 8, .003); gx = (np.roll(H, -1, 1) - np.roll(H, 1, 1)) / (2 * mx); gy = -(np.roll(H, -1, 0) - np.roll(H, 1, 0)) / (2 * my); gy[[0, -1]] = 0; l = np.sqrt(1 + gx * gx + gy * gy); v = np.clip((H - LOW) / (HIGH - LOW), 0, 1)
    im = np.stack([-gx / l * .5 + .5, -gy / l * .5 + .5, v, np.clip(ao, 0, 1)], -1); Image.fromarray((im * 255 + .5).astype('uint8')).save(os.path.join(out, f'relief-{k}.png'), compress_level=3)
    q = v.reshape(512, n // 512, 512, n // 512).mean((1, 3)); (q * 65535 + .5).astype('<u2').tofile(os.path.join(out, f'relief-{k}.u16')); print(k, 'heights', H.min().round(3), H.max().round(3), 'sky', ao.min().round(2), ao.mean().round(2), flush=True)
def where():
    """For kit/scans.mjs: sheet, left, foot, right, top of every piece in shares of its sheet, and the metres it was drawn for."""
    o = {}; y = GAP // 2
    for name, h, d in BANDS: o[name] = [8, 0, 1 - (y + h) / 1024, 1, 1 - y / 1024, 3.2, h / 1024 * 3.2]; y += h + GAP
    for k, L, c in ((9, STAND, 4), (10, SIT, 4), (13, TELL, 2)):
        r = len(L) // c
        for i, name in enumerate(L): o[name] = [k, i % c / c, 1 - (i // c + 1) / r, (i % c + 1) / c, 1 - i // c / r, 3.2 / c, 3.2 / r]
    for k, name in ((11, 'jamb'), (12, 'shaft')): o[name] = [k, 0, 0, 1, 1, *SHEETS[k]]
    json.dump({n: [round(v, 5) for v in q] for n, q in o.items()}, open(os.path.join(DATA, 'where.json'), 'w'), indent=0)
if sys.argv[1] == '--take': take(sys.argv[2]); where()
else:
    out = sys.argv[1]; n = int(sys.argv[2]) if len(sys.argv) > 2 else 1024; os.makedirs(out, exist_ok=True)
    for k in [int(k) for k in sys.argv[3].split(',')] if len(sys.argv) > 3 else SHEETS: sheet(k, n, out)
