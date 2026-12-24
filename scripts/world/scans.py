"""
Carving taken from the scans in the collection: bands for cornices and jambs, figures for niches, a whole door jamb, a pillar and four stories.
  python scripts/world/scans.py <out folder> [points to a side, default 1024] [only these, 8,9]       draws the sheets from data/scans/*.png
  python scripts/world/scans.py --free                                                               cuts the Workshop's dancer free of her posts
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
    'departure': ('great-departure', 50, 60, 930, 830, 0, 512), 'birth': ('birth-of-buddha', 52, 208, 950, 736, 0, 512), 'rail': ('bharhut-rail', 26, 60, 990, 920, 0, 512), 'fight': ('baphuon-relief', 402, 306, 622, 492, 0, 512),
}
def take(src):
    os.makedirs(DATA, exist_ok=True)
    for name, (work, l, t, r, b, turn, keep) in CUT.items():
        D = np.fromfile(os.path.join(src, work + '.f32'), 'float32'); S = int(len(D) ** .5); D = D.reshape(S, S); k = S / 1024; D = D[int(t * k):int(b * k), int(l * k):int(r * k)]
        if turn: D = np.rot90(D)                                                 # what ran up the jamb runs to the right
        m = nd.binary_fill_holes(nd.binary_opening(D >= 0, iterations=1)) & (D >= 0); D = np.where(D >= 0, D, 0); lo = np.percentile(D[m], .5); D = np.maximum(D - lo, 0) * m; f = max(1e-9, 1.2 * keep / max(D.shape) * (1024 / keep if keep > 500 and turn == 0 and name in ('jamb', 'shaft') else 2)); f = min(1, f)
        D = nd.zoom(nd.gaussian_filter(D, .35 / f if f < 1 else 0), f, order=1); m = nd.zoom(m.astype('float32'), f, order=1) > .5; top = D.max()  # in heights of the whole picture
        Image.fromarray((np.where(m, np.round((D / top * 65000 + 500) / 16) * 16, 0)).astype('uint16')).save(os.path.join(DATA, f'{name}.png')); print(name, D.shape, 'deep', round(float(top), 4), 'whole picture', round(1 / ((r - l if turn else b - t) / 1024) , 3))
def free():
    """The dancer with the raised arm, cut free of the two posts she stands between on the column base: her heights, nought where there is no figure. For the Workshop (kit/dancer.mjs)."""
    a = np.asarray(Image.open(os.path.join(DATA, 'dancer-a.png'))).astype('float32'); h = np.maximum(a - 500, 0) / 65000; H, W = h.shape; y, x = np.mgrid[0:H, 0:W]; X, Y = x * 380 / W, y * 1026 / H; mark = np.zeros((H, W), 'int32')
    for x0, x1, y0, y1 in [(0, 40, 0, 1026), (322, 380, 0, 1026), (0, 78, 240, 520), (62, 145, 800, 935), (250, 380, 700, 920), (240, 290, 410, 470), (0, 380, 0, 14), (0, 120, 0, 70), (300, 380, 0, 120), (300, 380, 230, 1026), (175, 235, 925, 960), (0, 52, 180, 600), (0, 45, 600, 760), (0, 52, 760, 930)]: mark[(X >= x0) & (X < x1) & (Y >= y0) & (Y < y1)] = 2   # surely not she
    for x0, y0, x1, y1, r in [(248, 175, 250, 195, 38), (185, 260, 190, 330, 40), (180, 400, 185, 480, 38), (150, 560, 95, 690, 22), (75, 690, 95, 730, 14), (95, 710, 150, 790, 12), (240, 580, 215, 760, 24), (205, 780, 165, 900, 14), (100, 155, 215, 65, 10), (250, 60, 258, 100, 12), (265, 560, 275, 620, 12), (262, 350, 270, 390, 10)]:   # surely she: along limbs and trunk
        dx, dy = x1 - x0, y1 - y0; t = np.clip(((X - x0) * dx + (Y - y0) * dy) / (dx * dx + dy * dy), 0, 1); mark[np.hypot(X - x0 - t * dx, Y - y0 - t * dy) < r] = 1
    mark[Y > 972] = 3; e = nd.gaussian_gradient_magnitude(h, 2.2); m = nd.binary_closing(nd.binary_opening(nd.watershed_ift((e / e.max() * 65000).astype('uint16'), mark) == 1, iterations=3), iterations=4)
    l, k = nd.label(m); m = l == 1 + np.argmax(nd.sum(m, l, range(1, k + 1))); m = nd.gaussian_filter(m.astype('float32'), 4) > .5
    z = np.where(m, .12 + .88 * np.clip((h - .35) / .65, 0, 1), 0)
    # the foot she stands on is broken off the stone: a plain one in its place, from the ankle to the toes
    t = np.clip(((X - 172) * 62 + (Y - 926) * 16) / (62 * 62 + 16 * 16), 0, 1); r = 21 - 9 * t; q = np.hypot(X - 172 - 62 * t, Y - 926 - 16 * t) / r; z = np.maximum(z, np.where(q < 1, .12 + (.52 - .2 * t) * np.sqrt(np.clip(1 - q * q, 0, 1)), 0)); z = np.where(m | (q < 1), z, 0)[int(.008 * H):int(.93 * H), int(.12 * W):int(.86 * W)]; z = fit(z, 144, 480); np.round(np.clip(z, 0, 1) * 65535).astype('<u2').tofile(os.path.join(DATA, 'dancer.u16')); print('dancer 144 x 480')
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
# 38, 39 and 48 the floor of a great court, large slabs fitted into one another, 46 and 47 the same where everybody walks; 40 a wall of squared blocks, dressed with the point in beds that lean against each other like the bones of a herring; 14 a dressed wall, 15 broken rock, 16 worn slabs, 17 rock that water wore smooth: not from scans but what tools, water and feet do to them; the fourth layer is darkened too where water ran or dirt lies
SHEETS = {38: (6.4, 6.4), 39: (6.4, 6.4), 40: (6.4, 6.4), 46: (6.4, 6.4), 47: (6.4, 6.4), 48: (6.4, 6.4), 14: (6.4, 6.4), 15: (6.4, 6.4), 16: (6.4, 6.4), 17: (6.4, 6.4), 8: (3.2, 3.2), 9: (3.2, 3.2), 10: (3.2, 3.2), 11: (1.52, 5.65), 12: (1.2, 3.7), 13: (3.2, 3.2)}
def strokes(n, seed, ang, long, wide):
    g = np.random.default_rng(seed).standard_normal((n, n)).astype('float32'); y, x = np.mgrid[-24:25, -24:25]; c, s = np.cos(ang), np.sin(ang); u, v = x * c + y * s, -x * s + y * c; K = np.exp(-(u / long) ** 2 - (v / wide) ** 2); K /= K.sum(); from_ = np.fft.rfft2(g); pad = np.zeros((n, n)); pad[:49, :49] = K; pad = np.roll(pad, (-24, -24), (0, 1)); r = np.fft.irfft2(from_ * np.fft.rfft2(pad), (n, n)); return (r / r.std()).astype('float32')
def runs(n, seed, reach):
    """Water stains from the upper edge down, each of its own length."""
    r = np.random.default_rng(seed); f = lambda c: nd.zoom(np.pad(r.random(c), 3, mode='wrap'), n / c, order=3, mode='grid-wrap', grid_mode=True)[int(3 * n / c):][:n]; many = np.clip((.6 * f(40) + .4 * f(150)) * 1.9 - .75, 0, 1); far = reach * (.25 + 1.1 * f(60)); y = np.arange(n)[:, None] / n; return many[None, :] * np.exp(-(y / far[None, :]) ** 1.6)
def made(k, n):
    """Heights and stains of the sheets that are tool marks, breaks, joints and water."""
    m = 6.4 / n; y, x = np.mgrid[0:n, 0:n].astype('float32') * m; up = 6.4 - y; R = np.random.default_rng(700 + (k - 5 if k > 45 else k)); H = np.zeros((n, n), 'float32'); warp = noise(n, 3, 70 + k) - .5
    if k == 14:
        # each block was dressed by one hand: most pull the point down to the right, one a little steeper than the next, some hard and some hardly at all; weakly across it lies what the first, coarse dressing left
        A = [.70, .86, .98, 1.12, 1.30]; pulls = [strokes(n, 1 + q, a, 9, 2.1) * .8 + strokes(n, 11 + q, a + .10, 5, 3.4) * .5 for q, a in enumerate(A)]; first = strokes(n, 21, 2.45, 12, 4.5); bare = ss(.34, .62, noise(n, 7, 22)); cuts = [0]
        while cuts[-1] < 6.4: cuts.append(cuts[-1] + R.uniform(.30, .74))
        lift = up + warp * .05 + (noise(n, 24, 23) - .5) * .010; along = x + (noise(n, 20, 24) - .5) * .014; tone = np.ones((n, n), 'float32'); last = 0
        for i in range(len(cuts) - 1):
            q = (lift >= cuts[i]) & (lift < cuts[i + 1]); js = [R.uniform(0, .9)]
            while js[-1] < js[0] + 5.3: js.append(js[-1] + R.uniform(.55, 1.65))
            js[-1] = js[0] + 6.4
            for a, b in zip(js, js[1:]):
                u = (along - a) % 6.4; p = q & (u < b - a); pick = (last + int(R.integers(1, 3))) % 5; last = pick; d = np.minimum(u, b - a - u)
                H[p] += (pulls[pick] * R.choice([.25, .7, 1., 1.25]) * .0016 * bare + first * .0011 * R.uniform(.2, 1) + R.uniform(-.005, .005) + R.uniform(-.005, .005) * (u / (b - a) - .5) - .0055 * np.exp(-(d / .010) ** 2) * ss(.32, .55, noise(n, 11, 25)))[p]; tone[p] *= R.uniform(.80, 1)
        for c in cuts[1:-1]: H -= .007 * np.exp(-((lift - c) / .011) ** 2) * ss(.30, .55, noise(n, 9, int(c * 100)))
        hand = np.exp(-((up - 1.25) / .42) ** 2) * ss(.35, .6, noise(n, 5, 12)); H = H * (1 - .8 * hand) + (noise(n, 6, 5) - .5) * .024; pit = noise(n, 70, 8, 2); H -= .005 * ss(.75, .93, pit)
        return H + .05, tone * (1 - .50 * runs(n, 3, .34)) * (1 - .30 * np.exp(-up / .22)) * (.84 + .24 * noise(n, 5, 31)) + .06 * hand
    if k == 15:
        lift = up + warp * 1.1 + .10 * np.sin(x * 2 * np.pi / 6.4); cuts = [-1.]
        while cuts[-1] < 7.6: cuts.append(cuts[-1] + R.choice([.12, .2, .34, .55, .8]) * R.uniform(.8, 1.2))
        tone = np.ones((n, n), 'float32')
        for i in range(len(cuts) - 1):
            q = (lift >= cuts[i]) & (lift < cuts[i + 1]); t = (lift - cuts[i]) / (cuts[i + 1] - cuts[i]); js = np.sort(R.uniform(0, 6.4, max(3, int(5 / (cuts[i + 1] - cuts[i] + .3))))); w = (x + (warp * .8)) % 6.4; j = np.searchsorted(js, w); off = np.append(R.uniform(-.030, .034, len(js)), 0); off[-1] = off[0]; d = np.min(np.abs((w[..., None] - js + 3.2) % 6.4 - 3.2), -1)
            H[q] += (off[j] + .030 * t ** 2 + R.uniform(-.02, .02) - .022 * np.exp(-(d / .02) ** 2) - .020 * np.exp(-(t / .10) ** 2))[q]; tone[q] *= R.uniform(.74, 1)
        H += (noise(n, 10, 3, 5) - .5) * .075 + strokes(n, 9, .2, 3, 2) * .0014; return H + .05, tone * (1 - .55 * runs(n, 5, .8)) * (.66 + .5 * noise(n, 6, 33))
    if k == 17: # thin beds of sand, each a little harder or softer than the next, their edges rounded; honeycombs where salt ate the soft ones; no joint is drawn
        lift = up + (noise(n, 2, 90) - .5) * .9 + (noise(n, 9, 91) - .5) * .10; one = lambda c, s: nd.gaussian_filter1d(np.interp(np.arange(900) / 899 * c, np.arange(c + 1), np.random.default_rng(s).random(c + 1)).astype('float32'), 1.2)
        at = lambda row: np.interp(lift, np.linspace(-1.2, 7.6, 900), row).astype('float32'); hard = .55 * at(one(26, 1)) + .30 * at(one(90, 2)) + .15 * at(one(260, 3)); here = .35 + .65 * ss(.35, .65, noise(n, 3, 92)); H = (hard - .5) * .095 * here + (noise(n, 5, 93) - .5) * .05
        soft = ss(.52, .40, hard) * ss(.50, .62, noise(n, 4, 94)); cell = noise(n, 34, 95, 2); H -= .034 * soft * ss(.47, .82, cell + .10 * (noise(n, 80, 100, 3) - .5)); H += (noise(n, 90, 96, 3) - .5) * .008 * (1 - .6 * ss(.4, .7, noise(n, 4, 97)))
        wet = nd.map_coordinates(nd.gaussian_filter(runs(n, 15, 1.6), (0, 5), mode='wrap'), [np.arange(n)[:, None] * np.ones((1, n)), np.arange(n)[None, :] + (noise(n, 6, 98) - .5) * 90 + (noise(n, 30, 99) - .5) * 14], order=1, mode='grid-wrap')
        return H + .04, (.80 + .30 * (at(one(70, 5)) - .5)) * (1 - .38 * wet) * (.84 + .28 * noise(n, 4, 33)) * (1 - .25 * soft)
    if k in (38, 39, 46, 47, 48): return court(n, k, m, x, y, R)
    if k == 40: return blows(n, k, x, up, R)
    # the floor: slabs as the quarry gave them. No joint runs as if along a ruler, no two lie quite level, corners have been knocked off, some have cracked across, and sand has settled in the joints and in the hollows
    row = [0, 1.05, 1.95, 3.15, 4.0, 5.3, 6.4]; H += .05; tone = np.ones((n, n), 'float32'); chip = noise(n, 34, 6, 3); keep = ss(0, .30, np.minimum(y, 6.4 - y)) # where the sheet is cut the joint lies straight
    gx, gy = x + (noise(n, 13, 26) - .5) * .045, y + (noise(n, 13, 27) - .5) * .045 * keep; sand = ss(.40, .66, noise(n, 4, 28) * .7 + noise(n, 17, 29) * .3)
    for i in range(6):
        cut = [R.uniform(0, .6)]
        while cut[-1] < cut[0] + 5.2: cut.append(cut[-1] + R.uniform(.75, 1.95))
        if cut[-1] > cut[0] + 5.7: cut[-1] = cut[0] + 6.4
        else: cut.append(cut[0] + 6.4)
        for a, b in zip(cut, cut[1:]):
            u = (gx - a) % 6.4; q = (gy >= row[i]) & ((gy < row[i + 1]) | (i == 5)) & (u < b - a); L, W = b - a, row[i + 1] - row[i]; v = gy - row[i]; e, g = np.minimum(u, L - u), np.minimum(v, W - v); d = np.minimum(e, g); s, t = u / L - .5, v / W - .5
            d = np.minimum(d, (e + g - R.uniform(.02, .10) * ss(.45, .7, chip)) * .8)                                                                  # corners
            wide = .010 + .050 * ss(.52, .78, chip) + .012 * R.random(); H[q] += (R.uniform(-.007, .007) + R.uniform(-.011, .011) * s + R.uniform(-.011, .011) * t - .012 * np.exp(-(s * s + t * t) / .09) * R.uniform(.2, 1) - .018 * (1 - ss(.003, wide, d)))[q]
            tone[q] *= R.choice([.70, .80, .87, .94, 1.]) * R.uniform(.92, 1.0); tone[q] *= (.62 + .38 * ss(.004, .030, d))[q]
            if R.random() < .3: k0 = R.uniform(-.25, .25); w = np.abs((s * np.cos(k0 * 3) - k0) * L + t * R.uniform(-.5, .5) * L + (noise(n, 9, int(100 * a) + i) - .5) * .30); H[q] -= (.006 * np.exp(-(w / .006) ** 2))[q]; tone[q] *= (1 - .35 * np.exp(-(w / .010) ** 2))[q]
    low = nd.gaussian_filter(H, .05 / m, mode='wrap'); fill = sand * ss(.000, .010, low - H); H += fill * np.maximum(0, low - H - .003) * .8; tone = tone * (1 - .8 * fill) + .95 * .8 * fill
    H += strokes(n, 4, .5, 5, 1.2) * .0008 * ss(.40, .6, noise(n, 5, 7)) + (noise(n, 14, 9) - .5) * .007 - .004 * ss(.76, .94, noise(n, 60, 30, 2)); return H, tone * (.80 + .34 * noise(n, 6, 35))
def court(n, k, m, x, y, R):
    """The floor of the great court: large slabs, each fitted to its neighbours, so that no joint runs through. Some have sunk, some tip, some broke across and settled in two halves; feet have hollowed
    them and rubbed their edges round, a lost corner was mended here and there, and sand lies where the feet do not come. 46 and 47 are the same floor where everybody walks: level, close and worn smooth.
    The slabs across the left and right edge are the same ones in every sheet, so that any sheet may lie beside any other and the eye finds no repeat."""
    N = 26; E = np.random.default_rng(3800); calm = k in (46, 47); line = lambda: (lambda w: np.concatenate([[0], np.cumsum(w / w.sum() * 6.4)]))(E.uniform(.8, 1.2, N)); X, Y = line(), line(); edge, j = [], 0
    while j < N: h = int(E.integers(3, 6)); h = N - j if N - j - h < 3 else h; edge.append((N - int(E.integers(2, 6)), j, int(E.integers(6, 10)), h)); j += h
    def laid(R):
        own = -np.ones((N, N), int); out = []
        def put(i, j, a, b): own[j:j + b, [(i + e) % N for e in range(a)]] = len(out); out.append((i, j, a, b))
        for q in edge: put(*q)
        for j in range(N):
            for i in range(N):
                if own[j, i] >= 0: continue
                free = 0
                while i + free < N and own[j, i + free] < 0: free += 1
                w, h = int(R.integers(5, 11)), int(R.integers(3, 7)); w = free if free - w < 4 and free < 12 else min(w, free - 4); b = 0
                while b < h and j + b < N and (own[j + b, i:i + w] < 0).all(): b += 1
                while j + b < N and N - j - b < 3 and (own[j + b, i:i + w] < 0).all(): b += 1
                put(i, j, w, b)
        return own, out
    size = lambda q: (sum(X[(q[0] + e) % N + 1] - X[(q[0] + e) % N] for e in range(q[2])), Y[q[1] + q[3]] - Y[q[1]])
    def bad(o): return sum(2 - min(z) / .6 for z in map(size, o[1]) if min(z) < .6) + sum(.6 for z in map(size, o[1]) if max(z) < 1.1) + sum(max(z) - 2.6 for z in map(size, o[1]) if max(z) > 2.6)
    own, slabs = min((laid(R) for _ in range(260)), key=bad); S0 = len(edge)
    for q in range(S0, len(slabs)): # a corner that was lost and mended with a small stone
        i, j, a, b = slabs[q]
        if a > 5 and b > 3 and R.random() < (.05 if calm else .10): c = int(R.integers(1, 3)); own[j:j + c, i:i + c] = len(slabs); slabs.append((i, j, c, c, q))
    whole = np.array([q[4] if len(q) > 4 else e for e, q in enumerate(slabs)]); S = len(slabs); I, J, a, b = np.array([q[:4] for q in slabs]).T; L, W = np.array([size(q) for q in slabs]).T; x0, y0 = X[I], Y[J]
    inner = ss(.05, .8, np.minimum(x, 6.4 - x)); field = lambda f, seed, o=4: noise(n, f, 900 + seed, o) * (1 - inner) + noise(n, f, seed + 10 * k, o) * inner # what lies at the edge is the same in every sheet too
    keep = ss(0, .30, np.minimum(y, 6.4 - y)); gx = x + (noise(n, 9, 64) - .5) * .06 + (noise(n, 40, 164) - .5) * .014; gy = np.clip(y + ((noise(n, 9, 65) - .5) * .06 + (noise(n, 40, 165) - .5) * .014) * keep, 0, 6.3999)
    at = own[np.minimum(np.searchsorted(Y, gy, 'right') - 1, N - 1), np.minimum(np.searchsorted(X, gx % 6.4, 'right') - 1, N - 1)]; of = lambda q: np.asarray(q, 'float32')[at]
    draw = lambda f: np.concatenate([f(E, S0), f(R, S - S0)]); one = lambda lo, hi: of(draw(lambda g, c: g.uniform(lo, hi, c))); rest = np.where(np.arange(S) < S0, .6, .35 if calm else 1.); still = of(rest); amp = .6 * (1 - inner) + (.35 if calm else 1.) * inner
    u, v, l, w = (gx - of(x0)) % 6.4, gy - of(y0), of(L), of(W); s, t = u / l - .5, v / w - .5; e, g = np.minimum(u, l - u), np.minimum(v, w - v)
    # beside a mended corner the great slab ends where the small stone begins
    near = np.full((n, n), 9., 'float32')
    for q in range(S):
        if whole[q] != q: big = at == whole[q]; near[big] = np.minimum(near[big], np.maximum(u[big] - L[q], v[big] - W[q]))
    chip = field(30, 6, 3); off = draw(lambda g, c: np.where(g.random((c, 4)) < .28, g.uniform(.03, .15, (c, 4)), .010)).astype('float32')[at, (s > 0) * 2 + (t > 0)] * still; d = np.minimum(np.minimum(np.minimum(e, g), (e + g - off * (.6 + .8 * chip)) * .75), near)
    top = still * (one(-.008, .008) + one(-.016, .016) * s + one(-.013, .013) * t - one(.002, .014) * np.exp(-(s * s + t * t) / .10)); shade = of(draw(lambda g, c: g.choice([.58, .68, .77, .85, .92, 1.], c, p=[.05, .15, .25, .28, .18, .09]) * g.uniform(.95, 1., c))); tone = .86 + (shade - .86) * (.45 + .55 * still)
    broke = of((L * W > .7) & (draw(lambda g, c: g.random(c)) < .30 * rest)); f = (s - one(-.22, .22)) * l + t * w * one(-.7, .7) + (noise(n, 11, 300) - .5) * .30; top -= broke * (ss(-.004, .004, f) * one(.002, .007) + .008 * np.exp(-(f / .007) ** 2)); tone *= 1 - broke * .45 * np.exp(-(f / .008) ** 2)
    H = np.full((n, n), .05, 'float32') + top - .018 * (1 - ss(.001, one(.008, .017) + .028 * ss(.54, .78, chip) * still, d)); tone *= .60 + .40 * ss(.001, .015, d); sand = ss(.46, .68, field(3, 28) * .7 + field(15, 29) * .3)
    low = nd.gaussian_filter(H, .035 / m, mode='wrap'); fill = np.clip(sand * ss(.000, .008, low - H) * .9 + .5 * ss(.45, .7, sand) * ss(.022, .0, d), 0, 1); H += fill * np.maximum(0, low - H - .003) * .85; tone = tone * (1 - .55 * fill) + .88 * .55 * fill
    pull = np.stack([strokes(n, 42 + q, g, 5, 1.4) for q, g in enumerate([.35, 1.15, 1.9, 2.75])]); way = draw(lambda g, c: g.integers(0, 4, c))[at]; H += np.take_along_axis(pull, way[None], 0)[0] * one(.0, .0010) * ss(.40, .62, noise(n, 5, 45)) * (1.35 * amp - .35).clip(0) # each slab was dressed lying its own way; where people walk nothing is left of it
    H += (field(14, 9) - .5) * .009 * amp - .005 * ss(.74, .93, field(60, 30, 2)) * amp; return H, tone * (.78 + .40 * field(5, 35))
def blows(n, k, x, up, R):
    """A wall of squared blocks as the masons left it. Every blow of the point is a short trough of its own, deep where the iron went in and running out; they stand in beds a hand high, and each bed
    leans against the last one, as on the walls of the caves. No blow is as long as a plank's grain: that is what tells stone from wood. Some blocks are only pecked, more are rubbed smooth: a third shows the beds, and those rubbed away in patches."""
    cuts = [0]
    while cuts[-1] < 6.4: cuts.append(cuts[-1] + R.uniform(.34, .72))
    lift = up + (noise(n, 3, 70 + k) - .5) * .03 + (noise(n, 24, 23 + k) - .5) * .012; along = x + (noise(n, 20, 24 + k) - .5) * .016; row = np.clip(np.searchsorted(cuts, lift, 'right') - 1, 0, len(cuts) - 2); at = np.zeros((n, n), int); left, wide, foot, high = [], [], [], []
    for i in range(len(cuts) - 1):
        js = [R.uniform(0, .9)]
        while js[-1] < js[0] + 5.5: js.append(js[-1] + R.uniform(.50, 1.35))
        js[-1] = js[0] + 6.4; q = row == i; at[q] = len(left) + np.searchsorted(js, js[0] + (along[q] - js[0]) % 6.4, 'right') - 1
        for a, b in zip(js, js[1:]): left.append(a); wide.append(b - a); foot.append(cuts[i]); high.append(cuts[i + 1] - cuts[i])
    S = len(left); of = lambda q: np.asarray(q, 'float32')[at]; one = lambda lo, hi: of(R.uniform(lo, hi, S)); l, h = of(wide), of(high); u, v = (along - of(left)) % 6.4, lift - of(foot); s, t = u / l - .5, v / h - .5
    chip = noise(n, 30, 6 + k, 3); e, g = np.minimum(u, l - u), np.minimum(v, h - v); d = np.minimum(np.minimum(e, g), (e + g - .012 - .05 * ss(.58, .8, chip)) * .8)
    def blow(a, b, long, pitch, seed): # a: along the blows, b: across them; no two alike, none in line with the next
        T = np.random.default_rng(seed).random((4, 199, 211)).astype('float32'); b = b / pitch + (noise(n, 40, seed + 5) - .5) * .9; j = np.floor(b).astype(int); a = a / long + T[0][j % 199, at % 211] * 7; i = np.floor(a).astype(int); c, w = (j + at * 7) % 199, i % 211; f, q = a - i, b - j - .5 + (T[1][c, w] - .5) * .5
        return np.where(T[2][c, w] < .12, 0, .35 + .65 * T[2][c, w]) * np.clip(1 - (q / (.34 + .16 * T[3][c, w])) ** 2, 0, 1) * ss(0, .10, f) * (1 - ss(.10 + .62 * T[3][(c + 71) % 199, w], .40 + .57 * T[3][(c + 71) % 199, w], f)) # some hardly begun, some as long as the bed is high
    tall = one(.105, .165); bed = np.floor(v / tall + one(0, 1)).astype(int); lean = one(.62, .95) * np.where((bed + at) % 2, 1, -1); C, N = np.cos(lean), np.sin(lean); bones = blow(u * C + v * N, -u * N + v * C + bed * 3.17, .105, .027, 11 + k); peck = blow(u * .5 + v * .86, -u * .86 + v * .5, .036, .031, 31 + k)
    kind = R.random(S); full, dots = of(np.where(kind < .34, .28 + .80 * R.random(S) ** 1.5, 0)), of(np.where((kind >= .34) & (kind < .60), R.uniform(.45, 1.1, S), 0)); worn = .04 + .96 * ss(.34, .60, noise(n, 7, 22 + k)); hand = np.exp(-((up - 1.35) / .42) ** 2) * ss(.35, .6, noise(n, 5, 12 + k)); edge = ss(.010, .050, d - .045 * ss(.45, .8, noise(n, 34, 14 + k, 2))) # a drafted margin, smooth, round every block; the blows run out before it, here sooner, there later
    H = .05 - (bones * full * .0054 + dots * peck * .0044) * worn * edge * (1 - .85 * hand) + one(-.006, .006) + one(-.006, .006) * s + one(-.004, .004) * t - .011 * (1 - ss(.001, .011 + .03 * ss(.6, .8, chip), d)) + (noise(n, 6, 5 + k) - .5) * .020 + (noise(n, 45, 8 + k) - .5) * .004 - .003 * ss(.76, .93, noise(n, 70, 9 + k, 2))
    tone = of(R.choice([.70, .80, .88, .95, 1.], S, p=[.12, .22, .28, .24, .14]) * R.uniform(.96, 1., S)) * (.62 + .38 * ss(.001, .014, d)) * (1 - .10 * bones * full); return H, tone * (1 - .45 * runs(n, 3 + k, .34)) * (1 - .30 * np.exp(-up / .22)) * (.80 + .32 * noise(n, 5, 31 + k)) + .05 * hand
def sheet(k, n, out):
    W, T = SHEETS[k]; H = np.zeros((n, n), 'float32'); mx, my = W / n, T / n; s = n / 1024
    stain = 1
    if k in (14, 15, 16, 17, 38, 39, 40, 46, 47, 48): H, stain = made(k, n)
    elif k == 8:
        y = GAP // 2
        for name, h, d in BANDS: a, b = int(y * s), int((y + h) * s); H[a:b] = band(name, n, b - a, d); y += h + GAP
    elif k in (9, 10, 13):
        L, c, d, fill = {9: (STAND, 4, .17, False), 10: (SIT, 4, .15, False), 13: (TELL, 2, .12, True)}[k]; r = len(L) // c
        for i, name in enumerate(L): x0, x1, y0, y1 = i % c * n // c, (i % c + 1) * n // c, i // c * n // r, (i // c + 1) * n // r; H[y0:y1, x0:x1] = panel(name, x1 - x0, y1 - y0, mx, d, fill)
    else:
        z, m = load({11: 'jamb', 12: 'shaft'}[k]); z = fit(z, n, n); lo = np.percentile(z[z > 0], 3); z = np.maximum(z - lo, 0); H = .16 * np.tanh(z / np.percentile(z, 99) * 1.15) / np.tanh(1.15)
    H = H + LOW + .006; blur = lambda a, m: nd.gaussian_filter(a, (m / my, m / mx), mode='nearest')
    wear = noise(n, 4, 40 + k); chip = noise(n, 26, 60 + k, 3); fine = noise(n, 60, 80 + k); old = blur(H, .009); w = ss(.52, .74, wear) * (.6 if k < 14 else .25); H = H * (1 - w) + old * w; proud = np.clip(H - blur(H, .012), 0, 1); H = H - proud * (.15 + .7 * ss(.55, .8, chip)) * (k < 14) - .006 * ss(.68, .9, chip) * (k < 14) + (fine - .5) * .0032
    a = np.zeros_like(H)
    for d in range(8):
        t = np.zeros_like(H)
        for m in (.005, .010, .020, .038, .070, .120): i = int(round(np.cos(d * np.pi / 4) * m / mx)); j = int(round(np.sin(d * np.pi / 4) * m / my)); t = np.maximum(t, (np.roll(H, (j, i), (0, 1)) - H) / m)
        a += 1 - np.sin(np.arctan(t))
    ao = blur(a / 8, .003) * stain; gx = (np.roll(H, -1, 1) - np.roll(H, 1, 1)) / (2 * mx); gy = -(np.roll(H, -1, 0) - np.roll(H, 1, 0)) / (2 * my); gy[[0, -1]] = 0; l = np.sqrt(1 + gx * gx + gy * gy); v = np.clip((H - LOW) / (HIGH - LOW), 0, 1)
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
    for i, name in enumerate(('geese-a', 'geese-b')): o[name] = [66, 0, i / 2, 1, (i + 1) / 2, 1.89, .15] # geese.py
    from beasts import places; o.update(places())
    json.dump({n: [round(v, 5) for v in q] for n, q in o.items()}, open(os.path.join(DATA, 'where.json'), 'w'), indent=0)
if sys.argv[1] == '--take': take(sys.argv[2]); where(); free()
elif sys.argv[1] == '--free': free()
else:
    out = sys.argv[1]; n = int(sys.argv[2]) if len(sys.argv) > 2 else 1024; os.makedirs(out, exist_ok=True)
    for k in [int(k) for k in sys.argv[3].split(',')] if len(sys.argv) > 3 else SHEETS: sheet(k, n, out)
