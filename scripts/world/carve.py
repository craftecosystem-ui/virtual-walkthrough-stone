"""
The carving on the walls: four sheets of relief drawn as heights, worn by weather, and written as normals + height.
  python scripts/world/carve.py [out folder] [size]
0 the net of horseshoe dormers that covers a North Indian tower; 1 a moulding: beads, lotus petals, creeper, billets;
2 a storey of niches between pilasters, each with a lotus medallion; 3 a pilaster: half lotuses, creeper and a pot of plenty.
Every sheet repeats sideways; 0 repeats upwards too. The forms are drawn here after common types and copy no one building.
"""
import sys, os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
out = sys.argv[1] if len(sys.argv) > 1 else 'public/world'; S = int(sys.argv[2]) if len(sys.argv) > 2 else 1024; K = 1 if S >= 1024 else 2; n = S * K
yy, xx = np.mgrid[0:n, 0:n].astype('float32'); U = (xx + .5) / n; V = 1 - (yy + .5) / n            # v runs upwards
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
wrap = lambda d: d - np.round(d)
def noise(f, seed, octaves=4):
    r = np.random.default_rng(seed); o = np.zeros((n, n)); a = 1; t = 0
    for k in range(octaves):
        c = f * 2 ** k; g = r.random((c, c)); q = nd.zoom(np.pad(g, 3, mode='wrap'), n / c, order=3, mode='grid-wrap', grid_mode=True); p = int(round(3 * n / c)); o += a * q[p:p + n, p:p + n]; t += a; a *= .5
    return o / t
def dome(d, r, h, e=2.0): return h * np.clip(1 - np.clip(np.abs(d) / r, 0, 1) ** e, 0, 1) ** (1 / e)     # a rounded ridge or boss
def put(H, h, base): return np.maximum(H, np.where(h > 1e-4, base + h, -9))
def ring(d, r, w, h): return dome(d - r, w, h)
def dormer(H, cx, cy, s, a=1.0, base=.2):
    """a horseshoe arch: raised double rim, a sunk eye with a boss, ears that curl out at the foot, a finial; `a` is width over height of the sheet"""
    x = wrap(U - cx) * a / s; y = wrap(V - cy) / s; r = np.hypot(x, y); body = np.where(y > -.35, 1, 0)
    lobes = r / (1 + .05 * np.abs(np.cos(np.arctan2(x, y) * 4.5)))
    H = np.where((r < .62) & (body > 0), np.minimum(H, base - .13), H)
    H = put(H, ring(r, .78, .17, .34) * body, base); H = put(H, ring(lobes, .53, .07, .2) * body, base - .06)
    H = put(H, dome(np.hypot(x, y + .02), .24, .3), base - .1); H = put(H, dome(np.hypot(x, y + .02), .09, .15), base + .12)
    for sg in (-1, 1): q = np.hypot(x - sg * 1.02, y + .42); H = put(H, ring(q, .2, .12, .3), base); H = put(H, dome(q, .08, .2), base)
    H = put(H, dome(np.hypot(x * 1.5, y - 1.1), .2, .34), base); H = put(H, dome(y + .62, .12, .22) * (np.abs(x) < 1.15), base)
    return H
def lotus(H, cx, cy, s, a=1.0, base=.2, petals=12):
    x = wrap(U - cx) * a / s; y = wrap(V - cy) / s; r = np.hypot(x, y); t = np.arctan2(y, x)
    for k, (r0, r1, h) in enumerate([(.58, 1.0, .2), (.28, .68, .27)]):
        p = petals; w = np.abs(((t * p / (2 * np.pi) + .5 * k) % 1) - .5) * 2; q = (r - r0) / (r1 - r0); edge = np.sqrt(np.clip(1 - np.clip(q, 0, 1) ** 2.6, 0, 1)); H = put(H, np.where((q > -.2) & (q < 1), h * np.clip(1 - (w / np.maximum(edge * .92, 1e-3)) ** 2, 0, 1) ** .5 * (.75 + .25 * np.sin(np.clip(q, 0, 1) * np.pi)) * (1 - .3 * (w < .1)), 0), base + .04 * k)
    H = put(H, dome(r, .27, .34), base); H = np.where(r < .22, H - .05 * (np.cos(x * 60) * np.cos(y * 60) > .2), H); return put(H, ring(r, 1.08, .07, .2), base)
def creeper(H, y0, y1, waves, a, base=.16):
    m = (y0 + y1) / 2; h = (y1 - y0) / 2; c = m + h * .5 * np.sin(U * 2 * np.pi * waves); d = (V - c) / np.sqrt(1 + (h * .5 * 2 * np.pi * waves / a * np.cos(U * 2 * np.pi * waves)) ** 2)
    H = put(H, dome(d, h * .13, .22), base)
    for k in range(waves * 2):
        cx = (k + .5) / (waves * 2); sg = -1 if k % 2 == 0 else 1; cy = m - sg * -h * .22
        x = wrap(U - cx) * a; y = V - cy; r = np.hypot(x, y); t = np.arctan2(y * sg, x); spiral = r - h * .62 * np.exp(-.13 * ((t + np.pi) % (2 * np.pi)))
        H = put(H, dome(spiral, h * .1, .2) * (r < h * .75), base); H = put(H, dome(r, h * .24, .3), base)
        for q in range(7): b = q / 7 * 2 * np.pi; H = put(H, dome(np.hypot(x - np.cos(b) * h * .42, y - np.sin(b) * h * .42), h * .16, .24), base)
    return H
def beads(H, y, r, count, a, h=.26, base=.2): return put(H, dome(np.hypot(wrap(U * count) / count * a, V - y), r, h), base)
def fillet(H, y0, y1, h): return np.where((V > y0) & (V < y1), np.maximum(H, h), H)
def petals(H, y0, y1, count, h=.36, base=.14, down=True):
    for k in (0, 1):
        x = wrap(U * count + .5 * k) * 2; q = (V - y0) / (y1 - y0); q = 1 - q if down else q; w = np.sqrt(np.clip(1 - np.clip(q, 0, 1) ** 3, 0, 1)) * (.98 if k else .8); e = np.abs(x) / np.maximum(w, 1e-3); p = np.where((q > 0) & (q < 1) & (e < 1), h * (.6 + .4 * np.sin(q * 2.2)) * np.sqrt(np.clip(1 - e ** 2.4, 0, 1)) - .09 * (e < .12) + .05 * (e > .72), 0); H = put(H, p, base - .08 * (1 - k))
    return H
def net():
    H = np.full((n, n), .16)
    for r in range(4):
        for k in range(4): H = dormer(H, (k + .5 * (r % 2)) / 4 + .125, r / 4 + .10, .122)
    for r in range(4):
        for k in range(4): H = lotus(H, (k + .5 * ((r + 1) % 2)) / 4 + .125, r / 4 + .075, .026, petals=8, base=.12)
    return H
def moulding():
    a = 2.4; H = np.full((n, n), .14); H = fillet(H, .0, .035, .5); H = petals(H, .04, .26, 14, down=False); H = fillet(H, .265, .29, .46); H = beads(H, .325, .028, 36, a); H = fillet(H, .36, .38, .46)
    H = creeper(H, .39, .72, 4, a); H = fillet(H, .73, .755, .5); H = petals(H, .76, .89, 22, h=.3); H = np.where((V > .9) & (V < .965), np.where((U * 40) % 1 < .58, .52, .1), H); return fillet(H, .97, 1, .56)
def niches():
    a = 1.0; H = np.full((n, n), .2); x = wrap(U * 2) / 2
    p = np.abs(np.abs(x) - .25)
    H = np.where(p < .062, .42, H); H = np.where(p < .040, .5 + .05 * np.cos(V * 2 * np.pi * 9) * ((V > .2) & (V < .78)), H); H = np.where((p < .08) & (((V > .8) & (V < .87)) | ((V > .1) & (V < .16))), .56, H)
    i = np.abs(x) < .145; top = .60 + .085 * np.sqrt(np.clip(1 - (x / .145) ** 2, 0, 1)) + .014 * np.abs(np.cos(x / .145 * 7)); H = np.where(i & (V > .2) & (V < top), .02, H)
    rim = np.abs(np.where(V > .6, V - top, np.where(np.abs(np.abs(x) - .158) < .03, np.abs(x) - .158, 9))); H = np.where((rim < .016) & (np.abs(x) < .176) & (V > .2), np.maximum(H, .46), H)
    for c in (0, .5): H = lotus(H, c, .42, .115, base=.03, petals=12); H = dormer(H, c, .775, .06, base=.26)
    for c in (0, .5): H = put(H, dome(np.hypot(wrap(U - c) * .6, (V - .225)), .03, .3), .05)
    H = fillet(H, 0, .035, .5); H = petals(H, .04, .1, 24, h=.25, down=False); H = fillet(H, .885, .905, .5); H = beads(H, .925, .013, 40, 1); return petals(fillet(H, .945, .955, .45), .955, 1, 28, h=.3)
def pilaster():
    H = np.full((n, n), .2); x = np.abs(U - .5); H = np.where(x > .44, .5, H); H = np.where((x < .44) & (x > .41), .1, H)
    for y, s in ((.5, .3), (.02, .24), (.98, .24)): H = lotus(H, .5, y, s, base=.18, petals=16)
    t = U.copy(); 
    for y0 in (.235, .765):
        for k in range(5): q = y0 + (k - 2) * .035; H = put(H, dome(V - q, .014, .2) * (x < .41), .16) if k in (0, 4) else H
        H = put(H, dome(np.hypot((U - .5) * .8, V - y0), .055, .4), .16)
        for sg in (-1, 1):
            for k in range(3): c = .5 + sg * (.13 + .1 * k); d = np.hypot(U - c, V - y0); H = put(H, ring(d, .035, .014, .22), .16); H = put(H, dome(d, .014, .22), .16)
    return H
def sheet(k):
    rough = noise(16, 3, 6); wear = noise(5, 5, 4); chip = noise(26, 9, 4); H = [net, moulding, niches, pilaster][k](); deep = .055 if k == 0 else .05
    soft = nd.gaussian_filter(H, 2.2 * n / 2048, mode='wrap'); old = nd.gaussian_filter(H, 9 * n / 2048, mode='wrap'); w = sm(.42, .72, wear); H = soft * (1 - w * .75) + old * w * .75      # weather rounds some of it away
    proud = np.clip(H - nd.gaussian_filter(H, 14 * n / 2048, mode='wrap'), 0, 1); H = H - proud * sm(.55, .68, chip) * 1.1 + (rough - .5) * .085                                             # and breaks what stands proud
    H = H.reshape(S, K, S, K).mean((1, 3)); H = np.clip((H - .0) / .75, 0, 1); wide = [2.0, 2.4, 2.6, 1.1][k]; gx = (np.roll(H, -1, 1) - np.roll(H, 1, 1)) * S / 2 * deep / wide * 2.1; gy = -(np.roll(H, -1, 0) - np.roll(H, 1, 0)) * S / 2 * deep / wide * 2.1 * (1 if k != 1 else 2.0)
    N = np.stack([-gx, -gy, np.ones_like(gx)], -1); N /= np.linalg.norm(N, axis=-1, keepdims=True)
    im = np.stack([N[..., 0] * .5 + .5, N[..., 1] * .5 + .5, H], -1); Image.fromarray((im * 255 + .5).astype('uint8')).save(os.path.join(out, f'carve{k}.webp'), quality=92, method=5)
    print(k, os.path.getsize(os.path.join(out, f'carve{k}.webp')) // 1024, 'KB', H.min().round(2), H.mean().round(2), H.max().round(2))

if __name__ == '__main__':
    from multiprocessing import Pool
    with Pool(4) as p: p.map(sheet, range(4))
