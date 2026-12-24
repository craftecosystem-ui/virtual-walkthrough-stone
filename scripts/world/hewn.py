"""
The face of a block as the pick left it, for the great blocks of the quarry: rows of slanting strokes, one row over the other, each stroke a shallow furrow that begins deep and runs out,
with splinters sprung beside it and here and there a row dressed a second time. Drawn here; no scan lies under it. It runs on into itself to the side and upwards.
  python scripts/world/hewn.py <out folder> [points to a side, default 1024] [77]
77 is 2.40 m wide and 2.40 m high.
"""
import os, sys
import numpy as np
from pond import write
S = 2.40
def noise(rng, n, cells, turn=0.):
    """Slow noise that closes on itself: waves of whole numbers across the sheet, at most `cells` of them."""
    x = np.arange(n) / n * 2 * np.pi; X, Y = np.meshgrid(x, x); f = np.zeros((n, n), 'float32')
    for _ in range(26): a, b = rng.integers(-cells, cells + 1, 2); f += np.sin(a * X + b * Y + rng.uniform(0, 6.28)).astype('float32') / (1 + np.hypot(a, b)) ** .8
    return f / f.std()
def sheet(n):
    rng = np.random.default_rng(771); H = .0030 * noise(rng, n, 5) + .0011 * noise(rng, n, 24); step = S / n; rows = 20; tall = S / rows; grain = rng.normal(0, 1, (n, n)).astype('float32')
    grain = sum(np.roll(grain, (i, j), (0, 1)) for i in (-1, 0, 1) for j in (-1, 0, 1)) / 9; H += .0009 * grain
    for r in range(rows):
        lean = .62 + .10 * np.sin(r * 2.1) if r % 5 else -.55; wide = S / round(S / rng.uniform(.026, .034)); m = round(S / wide)
        for k in range(m):
            if rng.random() < .05: continue # the pick missed
            x0 = (k + rng.uniform(-.22, .22)) * wide; y0 = (r + rng.uniform(.80, 1.02) + .16 * np.sin(2 * np.pi * (k / m * 2 + r * .37)) + .10 * np.sin(2 * np.pi * (k / m * 5 + r * .61))) * tall; L = tall * rng.uniform(.85, 1.25); a = lean + rng.normal(0, .09); w = wide * rng.uniform(.38, .56); d = rng.uniform(.0032, .0062); ext = L + w; i0, i1 = int((y0 - ext) / step), int((y0 + w) / step) + 1; cx = x0 - np.sin(a) * L / 2; j0, j1 = int((cx - ext * .7) / step), int((cx + ext * .7) / step) + 1
            Y, X = np.meshgrid(np.arange(i0, i1) * step - y0, np.arange(j0, j1) * step - x0, indexing='ij'); s = -(Y * np.cos(a) + X * np.sin(a)) / L; t = (X * np.cos(a) - Y * np.sin(a)) / w; run = np.clip(s / .10, 0, 1) * np.clip((1 - s) / .75, 0, 1) ** .7; cut = -d * run * np.clip(1 - np.where(t > 0, t * 1.5, -t * .8) ** 2, 0, 1); lip = .0011 * run * np.exp(-((t + 1.25) / .28) ** 2)
            I, J = np.arange(i0, i1) % n, np.arange(j0, j1) % n; part = H[np.ix_(I, J)]; H[np.ix_(I, J)] = np.where(cut < -1e-5, np.minimum(part, part * .55 + cut), part) + lip
    for _ in range(46): # splinters
        x0, y0, a, l = rng.uniform(0, S), rng.uniform(0, S), rng.uniform(0, 6.28), rng.uniform(.012, .045); q = int(l * 1.3 / step) + 1; i, j = int(y0 / step), int(x0 / step); Y, X = np.meshgrid(np.arange(-q, q + 1) * step, np.arange(-q, q + 1) * step, indexing='ij'); u, v = (X * np.cos(a) + Y * np.sin(a)) / l, (Y * np.cos(a) - X * np.sin(a)) / (l * .55); g = np.clip(1 - u * u - v * v + .16 * np.sin(u * 5 + x0 * 40) + .10 * np.sin(v * 9 + y0 * 50), 0, 1); I, J = np.arange(i - q, i + q + 1) % n, np.arange(j - q, j + q + 1) % n; H[np.ix_(I, J)] -= .0065 * np.minimum(1, g * 1.5) * np.clip(.62 + .5 * u, 0, 1)
    return H[::-1].astype('float32'), S / n, S / n
if __name__ == '__main__': os.makedirs(sys.argv[1], exist_ok=True); write(sys.argv[1], 77, *sheet(int(sys.argv[2]) if len(sys.argv) > 2 else 1024))
