"""
Stage two of the Gallery of Reliefs: the depths read by reliefs.mjs, pressed into a slab the way a relief carver does it.
  python scripts/world/reliefs.py <depth folder> [out folder]
Writes scripts/world/data/reliefs.u16.gz (16 panels, 192 x 236 heights, for kit/reliefs.mjs) and carve4-7.webp (four panels to a
sheet: normals and height, for the shader). The great shapes are flattened and the small ones kept, so a figure half a metre
deep still reads as round. The forms are the scans' own; the list of works is RELIEFS in src/stone/world/plan.ts.
"""
import sys, os, re, gzip
import numpy as np
from PIL import Image
from scipy import ndimage as nd
src = sys.argv[1]; out = sys.argv[2] if len(sys.argv) > 2 else 'public/world'; here = os.path.dirname(os.path.abspath(__file__))
IDS = re.findall(r"'([a-z-]+)'", re.search(r'RELIEFS = \[(.*?)\]', open(os.path.join(here, '../../src/stone/world/plan.ts'), encoding='utf8').read(), re.S).group(1)); assert len(IDS) == 16
W, H, DEEP, N, GU, GV = 4.4, 5.4, .46, 1024, 192, 236                                                         # metres of a panel, its deepest carving, texels, mesh
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def noise(f, seed, o=4):
    r = np.random.default_rng(seed); s = np.zeros((N, N)); a = 1; t = 0
    for k in range(o): g = r.random((f * 2 ** k + 4,) * 2); s += a * nd.zoom(g, N / f / 2 ** k * 1.0, order=3)[:N, :N]; t += a; a *= .55
    return s / t
def panel(i, name):
    D = np.fromfile(os.path.join(src, name + '.f32'), 'float32'); S = int(len(D) ** .5); D = D.reshape(S, S); m = nd.binary_fill_holes(nd.binary_opening(D >= 0, iterations=2))
    ys, xs = np.where(m); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1; k = min((W - .3) / (x1 - x0), (H - .3) / (y1 - y0))            # metres a texel of the scan covers
    lo = np.percentile(D[m & (D >= 0)], 4); Z = np.where(D >= 0, np.maximum(D - lo, 0), 0); Z = np.where(m, Z, 0) * S * k
    X = (np.arange(N) + .5) / N * W; Y = (np.arange(N) + .5) / N * H                                          # the panel, top row first; feet stand on the lower edge, wide scenes in the middle
    gx = (X - W / 2) / k + (x0 + x1) / 2 - .5; short = max(0, (H - .3 - (y1 - y0) * k) / 2 - .15); gy = (Y - (H - .15 - short)) / k + y1 - .5; G = np.meshgrid(gy, gx, indexing='ij')
    z = nd.map_coordinates(nd.gaussian_filter(Z, .6), G, order=1, cval=0); a = nd.map_coordinates(m.astype('float32'), G, order=1, cval=0)
    top = np.percentile(z[a > .5], 98); big = nd.gaussian_filter(z, 18); g = .62 * DEEP * (1 - np.exp(-1.7 * big / top)) / (1 - np.exp(-1.7)); fine = np.clip(z - big + 1.4 * (z - nd.gaussian_filter(z, 5)), -.5, .5)
    amp = .30 * DEEP / max(np.percentile(np.abs(fine[a > .5]), 97), 1e-3); h = g + DEEP * .36 * np.tanh(fine * amp / DEEP / .36) + .05 * a                       # the figure stands clear of its ground
    h = np.clip(h, 0, DEEP) * sm(.25, .75, a); wear = sm(.5, .75, noise(4, i)); h = nd.gaussian_filter(h, .7) * (1 - .35 * wear) + nd.gaussian_filter(h, 4) * .35 * wear
    h += (noise(24, 50 + i, 5) - .5) * .014; edge = np.minimum(np.minimum(X, W - X)[None, :], np.minimum(Y, H - Y)[:, None]); return h * sm(0, .06, edge)
if __name__ == '__main__':
    from multiprocessing import Pool
    with Pool(4) as pool: P = pool.starmap(panel, enumerate(IDS))                                                   # four at a time: under a minute
    mesh = np.stack([nd.zoom(nd.gaussian_filter(p, 2.2), (GV / N, GU / N), order=1) for p in P]); assert mesh.shape == (16, GV, GU)
    open(os.path.join(here, 'data/reliefs.u16.gz'), 'wb').write(gzip.compress((np.clip(mesh / DEEP, 0, 1) * 65535).astype('<u2').tobytes(), 9, mtime=0))
    for s in range(4):
        im = np.zeros((2 * N, 2 * N, 3))
        for q in range(4):
            p = P[s * 4 + q]; gx = (np.roll(p, -1, 1) - np.roll(p, 1, 1)) / 2 / (W / N); gy = -(np.roll(p, -1, 0) - np.roll(p, 1, 0)) / 2 / (H / N); n = np.stack([-gx, -gy, np.ones_like(gx)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
            y, x = q // 2 * N, q % 2 * N; im[y:y + N, x:x + N] = np.stack([n[..., 0] * .5 + .5, n[..., 1] * .5 + .5, np.clip(p / DEEP, 0, 1)], -1)
        f = os.path.join(out, f'carve{4 + s}.webp'); Image.fromarray((im * 255 + .5).astype('uint8')).save(f, quality=90, method=5); print(f, os.path.getsize(f) // 1024, 'KB')
