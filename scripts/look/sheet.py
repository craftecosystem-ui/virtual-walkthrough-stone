"""The pictures of a run of trials (pictures-<part>-here|live) side by side on one sheet, with how far each pair lies apart:  sheet.py <folder of the artifacts> <sheet.jpg>"""
import sys, glob, os
from PIL import Image, ImageChops, ImageStat, ImageDraw

root, out = sys.argv[1:3]
of = {}
for f in sorted(glob.glob(root + '/pictures-*/**/*.png', recursive=True)):
    side = 'live' if '-live' in f.replace('\\', '/').split(root.replace('\\', '/'))[-1].split('/')[1] else 'here'
    of.setdefault(os.path.basename(f)[:-4], {})[side] = Image.open(f).convert('RGB')
W, H = 640, 360
sheet = Image.new('RGB', (W * 3, (H + 22) * max(1, len(of))), 'white'); d = ImageDraw.Draw(sheet); bad = not of
for i, (name, p) in enumerate(sorted(of.items())):
    y = i * (H + 22)
    if len(p) < 2: print(f'{name}: only {"".join(p)}'); d.text((6, y + 5), f'{name}: only {"".join(p)}', 'black'); bad = True
    for k, s in enumerate(('live', 'here')):
        if s in p: sheet.paste(p[s].resize((W, H)), (k * W, y + 22))
    if len(p) == 2:
        a, b = p['live'], p['here'].resize(p['live'].size); diff = ImageChops.difference(a, b); m = sum(ImageStat.Stat(diff).mean) / 3
        g = [sum(ImageStat.Stat(x).mean) / 3 for x in (a, b)]; line = f'{name}: apart {m:.1f} of 255; brightness live {g[0]:.1f}, here {g[1]:.1f}'; print(line)
        sheet.paste(diff.resize((W, H)).point(lambda v: min(255, v * 4)), (2 * W, y + 22)); d.text((6, y + 5), line + '   (live | here | difference x 4)', 'black')
sheet.save(out, quality=82); sys.exit(bad)
