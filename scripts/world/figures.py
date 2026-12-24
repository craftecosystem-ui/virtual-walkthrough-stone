"""
Figures cut free of the scans in the collection: couples and riders for the pillar heads of the Nave, single figures for its niches, the chief persons of its stories.
  python scripts/world/figures.py <out folder> [points to a side, always 1024] [only these, 60,61]     draws the sheets from data/figures/*.png
  python scripts/world/figures.py --take <depth folder> [only these names]                              cuts the figures out of reliefs.mjs's depths
Writes relief-<k>.png as relief.py does (which way the stone leans, how proud it stands, how much sky a hollow sees), and relief-<k>.u16 with heights from nought to DEEP metres:
nought is the ground, and every figure stands well before it. kit/round.mjs makes of that a body with an edge that goes back under itself. The forms are the scans' own (CC BY 4.0 and
CC0 only, credited on /credits). What a scan of a relief cannot know is added here and said in the docs: the ground is taken away, the depth is stretched, and the outline is turned back as a limb turns.
"""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
here = os.path.dirname(os.path.abspath(__file__)); DATA = os.path.join(here, 'data/figures'); DEEP = .40; N = 1024
# name: work, its outline in thousandths of the picture reliefs.mjs makes of it, and how far (in heights of the figure) stone must stand before the ground to belong to it
CUT = {
    'lovers': ('aihole-door', [(494, 720), (493.3, 698.3), (506.7, 686.7), (523.3, 690), (530, 703), (532, 720), (534, 737), (535.5, 757), (550, 764), (551, 750), (557.3, 733.3), (565, 712.7), (574, 712.7), (582.3, 736.7), (585, 753.3), (598.3, 761.7), (603.3, 786.7), (600.7, 808.3), (592.7, 816.7), (597.3, 833.3), (602.3, 856.7), (600, 886.7), (596, 913.3), (585, 933.3), (581.7, 956.7), (599.3, 970.7), (600.7, 982.7), (580, 984), (563.3, 979.3), (556, 987.3), (536.7, 983.3), (532.7, 973.3), (531.7, 995), (513.3, 994.7), (512.7, 973.3), (500.7, 930), (488.3, 896.7), (481, 866.7), (482.3, 843.3), (477.7, 823.3), (477.7, 796.7), (483.3, 774), (496.7, 768.3), (504, 758.3), (501.7, 736.7)], .02),
    'mirror': ('amaravati-drum-frieze', [(251.5, 385), (253.5, 379), (258, 376), (263, 377), (266.5, 381), (267.8, 390), (267.5, 407.5), (273.8, 417.5), (276.2, 402.5), (281.2, 397), (288, 402.5), (286.2, 422.5), (286.2, 432.5), (300, 428.8), (301.2, 406.2), (310, 402), (322.5, 405), (324.2, 420), (335, 430), (338.8, 443.8), (333.8, 450), (322.5, 447.5), (325.5, 462.5), (322.5, 485), (315, 500), (313.8, 525), (318, 532.5), (315.5, 543), (305, 541.2), (300, 540), (291.2, 540), (275, 541.2), (257.5, 540.5), (242, 538.8), (241.2, 531.2), (245, 525), (246.2, 505), (241.2, 495), (238.8, 470), (246.2, 450), (237.5, 430), (240, 415), (252.5, 407.5)], .02),
    'palm': ('amaravati-drum-frieze', [(648.5, 397), (652, 391), (658, 390), (665, 394.5), (668.5, 402), (669.5, 415), (685, 425), (690, 428.8), (696.2, 425), (700, 410), (710, 407.5), (715, 416.2), (716.2, 426.2), (722.5, 445), (726.2, 480), (732.5, 500), (726.2, 503.8), (720, 500), (716.2, 515), (713, 530), (720, 548.8), (707.5, 551.2), (690, 552), (682.5, 550), (670, 547.5), (660, 548.8), (635, 548.8), (622.5, 547.5), (625.5, 543), (641.2, 536.2), (642.5, 510), (635, 495), (642.5, 477.5), (642.5, 462.5), (636.2, 455), (638, 430), (647.5, 420)], .02),
    'jar': ('bacchanalian-scene', [(26.7, 309.7), (109.3, 307.3), (145.7, 368), (145.7, 329.1), (194.3, 309.7), (252.5, 307.3), (252.5, 358.3), (274.4, 421.4), (279.3, 542.8), (264.7, 572), (264.7, 611.3), (194.3, 612.3), (162.7, 611.3), (58.3, 611.3), (29.1, 518.6), (34, 368)], .02),
    'cup': ('bacchanalian-scene', [(403.1, 338.9), (422.5, 338.9), (451.7, 368), (451.7, 307.3), (514.8, 307.3), (529.4, 329.1), (529.4, 307.3), (548.8, 307.3), (565.8, 329.1), (585.2, 363.1), (585.2, 307.3), (648.4, 307.3), (655.7, 363.1), (671.7, 377.7), (664.4, 528.3), (679.9, 572), (701.8, 603.5), (699.4, 611.3), (607.1, 611.3), (582.8, 601.1), (553.7, 552.5), (505.1, 591.4), (505.1, 611.3), (427.4, 611.3), (429.8, 542.8), (442, 440.8), (403.1, 436)], .02),
    'drum': ('bacchanalian-scene', [(276.8, 484.6), (301.1, 377.7), (332.7, 358.3), (332.7, 307.3), (391, 307.3), (391, 358.3), (408, 392.3), (408, 606), (417.7, 611.3), (315.7, 611.3), (291.4, 542.8)], .02),
    'dancers': ('phrygian-dancers', [(478, 312), (538, 312), (560, 350), (590, 350), (592, 440), (560, 450), (570, 560), (575, 606), (490, 606), (470, 520)], .02),
    'dancer': ('phrygian-dancers', [(592, 380), (620, 310), (668, 310), (668, 365), (690, 350), (705, 360), (695, 440), (670, 440), (675, 560), (702, 606), (590, 606), (600, 480)], .02),
    'rider': ('great-departure', [(350, 330), (370, 290), (478, 240), (482, 195), (530, 188), (560, 215), (590, 290), (610, 380), (650, 380), (630, 290), (655, 255), (630, 215), (636, 160), (652, 137), (685, 126), (712, 136), (725, 168), (722, 235), (757, 280), (762, 440), (812, 500), (818, 600), (832, 650), (845, 768), (790, 768), (780, 738), (700, 752), (650, 768), (560, 745), (480, 754), (385, 752), (338, 742), (335, 650), (340, 580), (370, 555), (368, 465), (420, 440), (458, 480), (470, 440), (430, 395), (360, 368)], .02),
    'queen': ('birth-of-buddha', [(372, 330), (385, 288), (412, 288), (418, 350), (440, 360), (450, 300), (480, 285), (515, 290), (525, 360), (575, 368), (575, 320), (600, 300), (635, 310), (645, 370), (680, 385), (675, 470), (680, 560), (675, 610), (715, 690), (712, 715), (672, 746), (640, 690), (620, 640), (618, 746), (585, 746), (580, 610), (560, 540), (530, 520), (530, 640), (560, 720), (575, 746), (520, 746), (495, 650), (440, 690), (430, 745), (395, 740), (385, 690), (460, 600), (428, 520), (440, 470), (470, 440), (440, 400), (375, 400)], .03),
    # single figures, as tall as a person
    'jug': ('birth-of-buddha', [(683, 395), (705, 385), (735, 400), (738, 330), (760, 305), (805, 312), (812, 375), (845, 400), (858, 480), (866, 560), (855, 640), (848, 742), (815, 745), (790, 690), (775, 740), (738, 745), (735, 690), (715, 560), (735, 480), (700, 470), (690, 440)], .03),
    'mother': ('mother-goddess', [(483.5, 29.2), (535.7, 29.2), (582.7, 78.3), (601.5, 146.1), (593.2, 175.4), (640.1, 206.7), (643.3, 245.3), (676.7, 250.5), (674.6, 313.2), (637, 352.8), (657.9, 417.5), (653.7, 501), (632.8, 626.3), (629.7, 785), (567.1, 798.5), (330.1, 798.5), (324.9, 626.3), (332.2, 521.9), (328, 446.8), (363.5, 438.4), (403.2, 344.5), (392.7, 250.5), (410.5, 196.2), (470, 164.9), (457.5, 93.9)], .035),
    'drinker': ('bacchanalian-scene', [(143, 350), (150, 330), (185, 325), (194, 309), (252, 307), (252, 358), (274, 421), (279, 543), (265, 572), (265, 612), (196, 612), (196, 590), (167, 480), (176, 436), (160, 430), (156, 385), (148, 372)], .02),
    'bowl': ('bacchanalian-scene', [(551, 384), (556, 381), (600, 383), (606, 396), (601, 372), (587, 362), (585, 330), (592, 312), (612, 306), (632, 310), (645, 330), (642, 360), (660, 370), (674, 385), (676, 430), (664, 528), (680, 572), (702, 604), (699, 612), (607, 612), (604, 560), (590, 520), (590, 462), (583, 470), (560, 470), (556, 440), (550, 410)], .02),
    'bearer': ('bacchanalian-scene', [(403.1, 338.9), (422.5, 338.9), (451.7, 368), (451.7, 307.3), (514.8, 307.3), (529.4, 329.1), (529.4, 307.3), (548.8, 307.3), (565.8, 340), (548, 395), (545, 440), (542, 540), (505.1, 591.4), (505.1, 611.3), (427.4, 611.3), (429.8, 542.8), (442, 440.8), (403.1, 436)], .02),
}
FINE = {'jug', 'mother', 'queen', 'drinker', 'bearer', 'drum', 'bowl'}
FLAT = {'bacchanalian-scene': .038, 'phrygian-dancers': .038} # friezes whose ground is one even face: it is found and taken away, and what stands before it by this much belongs to the figure
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def take(src, only):
    os.makedirs(DATA, exist_ok=True)
    for name, (work, line, least) in CUT.items():
        if only and name not in only: continue
        D = np.fromfile(os.path.join(src, work + '.f32'), 'float32'); S = int(len(D) ** .5); D = D.reshape(S, S); P = np.array(line) * S / 1000; tall = float(np.ptp(P[:, 1])); q = int(tall * .12); x0, y0 = np.maximum(0, P.min(0).astype(int) - q); x1, y1 = np.minimum(S, P.max(0).astype(int) + q); D = D[y0:y1, x0:x1] * S; bad = D < 0
        if bad.any(): i = nd.distance_transform_edt(bad, return_distances=False, return_indices=True); D = D[tuple(i)]
        im = Image.new('L', (D.shape[1] * 2, D.shape[0] * 2)); ImageDraw.Draw(im).polygon([tuple(p) for p in (P - (x0, y0)) * 2], fill=255); inside = np.asarray(im.resize(D.shape[::-1], Image.BOX)) > 127
        K = 1000 if name in FINE else 640; k = K / tall; D = nd.zoom(nd.gaussian_filter(D, .3 / k if k < 1 else .6), k, order=1) * k / K; inside = nd.gaussian_filter(nd.zoom(inside.astype('float32'), k, order=1), 6 * K / 640) > .5; bad = nd.zoom(bad.astype('float32'), k, order=0) > .5   # from here on the figure is K points tall and one is its height; what follows is written for 640
        q = K / 640; D0 = D
        if K > 640: D, inside, bad = (nd.zoom(v.astype('float32'), 640 / K, order=1) for v in (D, inside, bad)); inside, bad = inside > .5, bad > .5
        low = nd.minimum_filter(nd.gaussian_filter(D, 3)[::4, ::4], 56); low = nd.zoom(nd.gaussian_filter(low, 14), (D.shape[0] / low.shape[0], D.shape[1] / low.shape[1]), order=1); Z = D - low
        if work in FLAT:
            yy, xx = np.mgrid[-1:1:D.shape[0] * 1j, -1:1:D.shape[1] * 1j]; B = np.stack([np.ones_like(xx), xx, yy, xx * yy, xx * xx, yy * yy], -1)[::6, ::6].reshape(-1, 6); d = D[::6, ::6].ravel(); on = d < np.percentile(d, 45)
            for _ in range(25): c = np.linalg.lstsq(B[on], d[on], rcond=None)[0]; r = d - B @ c; on = np.abs(r - np.median(r[on])) < max(.008, 1.5 * np.median(np.abs(r[on] - np.median(r[on]))))
            Z = D - (c[0] + c[1] * xx + c[2] * yy + c[3] * xx * yy + c[4] * xx * xx + c[5] * yy * yy); least = FLAT[work]; least = np.maximum(least, .27 * nd.maximum_filter(nd.gaussian_filter(Z, 2), 45)) # beside a head that stands high the frieze's frame throws up a little ground
        m = inside & (Z > least) & ~bad; m = nd.binary_opening(m, iterations=3); m = nd.gaussian_filter(m.astype('float32'), 2.2) > .5; lab, n = nd.label(m); area = np.bincount(lab.ravel()); m = np.isin(lab, [i for i in range(1, n + 1) if area[i] > .02 * m.sum()]); hole, n = nd.label(~m); area = np.bincount(hole.ravel()); m |= np.isin(hole, [i for i in range(1, n + 1) if area[i] < 260])
        if K > 640: z6 = nd.zoom(D - Z, (D0.shape[0] / D.shape[0], D0.shape[1] / D.shape[1]), order=1); m = nd.zoom(nd.gaussian_filter(m.astype('float32'), 1), (D0.shape[0] / D.shape[0], D0.shape[1] / D.shape[1]), order=1) > .5; Z = D0 - z6   # the outline and the ground from the coarser picture, the forms from the finer one
        ys, xs = np.where(m); b = (slice(ys.min(), ys.max() + 1), slice(xs.min(), xs.max() + 1)); Z, m = Z[b], m[b]; top = float(np.percentile(Z[m], 99.5)); v = np.where(m, np.round(np.clip(Z / top, 0, 1) * 4000) * 16 + 1000, 0)
        Image.fromarray(v.astype('uint16')).save(os.path.join(DATA, f'{name}.png')); print(name, Z.shape, 'deep', round(top, 3), flush=True)
def load(name):
    a = np.asarray(Image.open(os.path.join(DATA, f'{name}.png'))).astype('float32'); return np.maximum(a - 1000, 0) / 64000, a > 0
def rounded(F, m, mx, my, reach=.07, low=.03, full=1.25):
    """Heights F of a mask, each limb round by itself: from its middle to its outline it falls by as much as it is thick (half a circle, no more than `reach`), and nowhere under `low`."""
    far = nd.distance_transform_edt(np.pad(m, 1), sampling=(my, mx))[1:-1, 1:-1]; q = (int(reach * 1.1 / my) | 1, int(reach * 1.1 / mx) | 1); R = nd.maximum_filter(far, q); w = nd.gaussian_filter(m.astype('float32'), (reach * .3 / my, reach * .3 / mx)) + 1e-6
    R = np.clip(nd.gaussian_filter(np.where(m, R, 0), (reach * .3 / my, reach * .3 / mx)) / w, .006, reach); t = np.clip(far / R, 0, 1); return np.where(m, F - np.minimum(np.maximum(F - low, 0), full * R) * (1 - np.sqrt(1 - (1 - t) ** 2)), 0)
def body(name, tall, mx, my, flip=False, edge=.10, deep=.18, reach=.05, wear=0, tilt=0):
    """A figure `tall` metres high as heights in metres before its ground: its lowest parts stand `edge` before it, its foremost point `deep` more, and every limb is rounded. tilt: degrees it leans."""
    z, m = load(name)
    if tilt: q = int(max(z.shape) * .06); z, m = (nd.rotate(np.pad(v.astype('float32'), q), tilt, reshape=False, order=1) for v in (z, m)); z = np.where(m > .5, z / np.maximum(m, .5), 0); m = m > .5; ys, xs = np.where(m); b = (slice(ys.min(), ys.max() + 1), slice(xs.min(), xs.max() + 1)); z, m = z[b], m[b]
    h, w = z.shape; H, W = int(round(tall / my)), int(round(tall * w / h / mx)); i = nd.distance_transform_edt(~m, return_distances=False, return_indices=True); z = z[tuple(i)]   # what lies outside goes on as the edge does
    if wear: z = z + (nd.gaussian_filter(z, 4) - z) * wear
    fit = lambda a: nd.zoom(nd.gaussian_filter(a.astype('float32'), (max(0, h / H - 1) * .35, max(0, w / W - 1) * .35)), (H / h, W / w), order=1, mode='nearest', grid_mode=True)
    z = fit(z); m = fit(m) > .5; z = rounded(edge + deep * z, m, mx, my, reach); return (z[:, ::-1], m[:, ::-1]) if flip else (z, m)
# the faces of the pillar heads, four to a head, in their order round it: what stands on each, from left to right: figure, middle in metres, height, turned round, how worn, how many degrees it leans. No two riders meet at a corner. The last four are all of one workshop of Gandhara, which cut Greek dress
HEAD = (1.5, 1.0)
FACES = [
    [('rider', -.31, .97, 0), ('lovers', .38, .95, 0)], [('mother', -.46, .94, 0), ('rider', .29, .95, 1, 0, 2.5)], [('mirror', -.42, .93, 0), ('queen', .33, .93, 0)], [('palm', -.385, .95, 0), ('lovers', .12, .97, 1), ('jug', .50, .91, 0)],
    [('rider', -.31, .95, 0, .5, -2), ('mother', .36, .92, 1)], [('lovers', -.40, .96, 1), ('palm', .25, .95, 1)], [('jug', -.44, .92, 1), ('rider', .30, .96, 1, .3, -1.5)], [('queen', -.34, .94, 1), ('mirror', .39, .92, 1)],
    [('rider', -.31, .96, 0, .2, 2), ('jug', .42, .90, 0)], [('palm', -.40, .95, 0), ('queen', .30, .92, 1)], [('mother', -.46, .94, 0), ('mirror', .36, .93, 1)], [('jug', -.50, .91, 1), ('palm', .02, .95, 1), ('mother', .49, .93, 1)],
    [('cup', -.24, .92, 0), ('dancer', .46, .90, 0)], [('jar', -.32, .92, 0), ('drum', .38, .86, 0)], [('dancers', -.50, .92, 0), ('bearer', -.04, .92, 1), ('dancer', .45, .90, 1)], [('drum', -.44, .86, 1), ('jar', .25, .92, 1)],
]
ALONE = json.load(open(os.path.join(DATA, 'alone.json'))) # the figures of the niches, as tall as a person: which sheet, from and to across it, how tall
RAMP = 34 # points at the top of a sheet: bare stone that sees much sky at the left and none at the right, for the edges that go back under a figure
def noise(f, seed, octaves=4):
    r = np.random.default_rng(seed); o = np.zeros((N, N), 'float32'); a = 1; t = 0
    for k in range(octaves):
        c = min(f * 2 ** k, N // 2); q = nd.zoom(np.pad(r.random((c, c)).astype('float32'), 3, mode='wrap'), N / c, order=3, mode='grid-wrap', grid_mode=True); p = int(round(3 * N / c)); o += a * q[p:p + N, p:p + N]; t += a; a *= .5
    return o / t
def heads(first):
    """Four faces: two beside each other, two rows, from the top left on."""
    W, T = 2 * HEAD[0], HEAD[1] * N / ((N - RAMP) / 2); H = np.zeros((N, N), 'float32'); M = np.zeros((N, N), bool); mx, my = W / N, T / N
    for q, face in enumerate(FACES[first:first + 4]):
        x0 = q % 2 * N // 2; foot = RAMP + (q // 2 + 1) * ((N - RAMP) // 2)
        for name, x, tall, flip, *more in face:
            z, m = body(name, tall, mx, my, flip, wear=more[0] if more else .15 if CUT[name][0] in FLAT else 0, tilt=more[1] if more else 0); h, w = z.shape; l = x0 + int(round((x + HEAD[0] / 2) / mx - w / 2)); a, b = max(x0 + 6, l), min(x0 + N // 2 - 6, l + w); s = (slice(foot - h, foot), slice(a, b)); z, m = z[:, a - l:b - l], m[:, a - l:b - l]; up = m & (z > H[s]); H[s] = np.where(up, z, H[s]); M[s] |= m
    return W, T, H, M
def alone(k):
    W, T = 3.2, 1.72 * N / (N - RAMP); H = np.zeros((N, N), 'float32'); M = np.zeros((N, N), bool); mx, my = W / N, T / N
    for name, o in ALONE.items():
        if o['sheet'] != k: continue
        z, m = body(name, o['tall'], mx, my, edge=.12, deep=.27, reach=.085); h, w = z.shape; a, b = o['from'] / mx + 3, o['to'] / mx - 3; assert w <= b - a, name; l = int(round(np.clip((a + b) / 2 - np.average(np.arange(w), weights=m.sum(0)), a, b - w))); H[N - h:, l:l + w] = np.where(m, z, 0); M[N - h:, l:l + w] = m   # its weight over the middle
    return W, T, H, M
SHEETS = {60: lambda: heads(0), 61: lambda: heads(4), 62: lambda: heads(8), 45: lambda: heads(12), 63: lambda: alone(63), 64: lambda: alone(64)}
CHANCE = {60: 38, 61: 39, 62: 40, 63: 41, 64: 42} # the numbers these sheets had first: their wear goes by them, so that it stays as it was
# how far the round form and the fine cutting are told apart on these sheets, in metres: the form is the net's (kit/round.mjs), the sheet holds only what is finer; then how wide the wear is, and the least and the most of it
SOFT = {60: (.010, .004, .05, .3), 61: (.010, .004, .05, .3), 62: (.010, .004, .05, .3), 45: (.010, .004, .05, .3), 63: (.010, .003, .0, .2), 64: (.010, .003, .0, .2)}
def sheet(k, out):
    W, T, H, M = SHEETS[k](); mx, my = W / N, T / N; blur = lambda a, m: nd.gaussian_filter(a, (m / my, m / mx), mode='nearest')
    # worn, but not smooth: what stands foremost has been rubbed, the ground was left from the point
    i = nd.distance_transform_edt(~M, return_distances=False, return_indices=True); full = H[tuple(i)]; c = CHANCE.get(k, k); soft, rub, w0, w1 = SOFT.get(k, (0, .007, .15, .7)); old = blur(full, rub); w = w0 + (w1 - w0) * ss(.5, .75, noise(5, 300 + c)); full = full * (1 - w) + old * w; full += (noise(90, 310 + c, 3) - .5) * .0022; ground = (noise(40, 320 + c) - .5) * .012 + (noise(9, 330 + c) - .5) * .02
    def lean(a): gx = np.gradient(a, axis=1) / mx; gy = -np.gradient(a, axis=0) / my; return gx, gy
    (ax, ay), (bx, by) = lean(full), lean(ground)
    if soft: part = blur(M.astype('float32'), soft); (cx, cy) = lean(np.where(part > .02, blur(np.where(M, full, 0), soft) / np.maximum(part, .02), 0)); c = 1 / (1 + cx * cx + cy * cy); e = 1.5 * max(mx, my); near = ss(e, e + .008, nd.distance_transform_edt(M, sampling=(my, mx))); ax, ay = (ax - cx) * c * near, (ay - cy) * c * near
    gx, gy = np.where(M, ax, bx), np.where(M, ay, by); l = np.sqrt(1 + gx * gx + gy * gy); A = np.where(M, full, np.minimum(ground, 0)); sky = np.zeros_like(A)
    for d in range(12):
        t = np.zeros_like(A)
        for m in (.005, .011, .022, .045, .09, .16): t = np.maximum(t, (nd.shift(A, (np.sin(d * np.pi / 6) * m / my, np.cos(d * np.pi / 6) * m / mx), order=0, mode='nearest') - A) / m)
        sky += 1 - np.sin(np.arctan(t))
    ao = np.clip(blur(sky / 12, .0025), 0, 1); e = nd.distance_transform_edt(~M, return_distances=True, return_indices=False); near = (e > 0) & (e < 4.5); j = i[:, near]; gx[near], gy[near], l[near], ao[near] = gx[tuple(j)], gy[tuple(j)], l[tuple(j)], ao[tuple(j)] # a net's edge may lie a point or two beside the outline: it finds the figure there, not the ground
    out4 = np.stack([-gx / l * .5 + .5, -gy / l * .5 + .5, np.clip(A / DEEP, 0, 1), ao], -1); out4[:RAMP - 4] = (.5, .5, 0, 1); out4[:RAMP - 4, :, 3] = 1 - .97 * np.linspace(0, 1, N)
    Image.fromarray((out4 * 255 + .5).astype('uint8')).save(os.path.join(out, f'relief-{k}.png'), compress_level=3)
    # heights as means of the stone alone, never of stone and ground together: nought says there is none
    F = np.where(M, full, 0).reshape(512, 2, 512, 2).sum((1, 3)); n = M.reshape(512, 2, 512, 2).sum((1, 3)); (np.where(n >= 2, np.clip(F / np.maximum(n, 1) / DEEP, .02, 1), 0) * 65535 + .5).astype('<u2').tofile(os.path.join(out, f'relief-{k}.u16')); print(k, 'heights to', H.max().round(3), 'metres', round(W, 3), round(T, 4), 'sky', ao.min().round(2), ao.mean().round(2), flush=True)
if __name__ == '__main__':
    if sys.argv[1] == '--take': take(sys.argv[2], sys.argv[3:])
    else:
        os.makedirs(sys.argv[1], exist_ok=True)
        for k in ([int(v) for v in sys.argv[3].split(',')] if len(sys.argv) > 3 else SHEETS): sheet(k, sys.argv[1])
