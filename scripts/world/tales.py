"""
The chief persons of the Nave's two stories, cut free of the same two reliefs of Gandhara that sheet 31 is cut from, and laid out as that sheet is: each stands exactly over its own flat likeness.
  python scripts/world/tales.py <out folder> [points to a side, always 1024] [43,44]
Sheet 44 does the same for the wheel of the law of sheet 26, from the rail of Bharhut. Writes relief-<k>.png and .u16 as figures.py does; kit/round.mjs makes bodies of them, whose edge goes back under itself. The ground, the lookers-on and the trees stay as they are on sheet 31.
"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
import figures as F
here = os.path.dirname(os.path.abspath(__file__)); SCANS = os.path.join(here, 'data/scans'); N = F.N; TILE = (2.0, 2.95)
# work: the part of its picture that data/scans holds, the part cuts.py lays on sheet 31, from which to which share of the sheet's height (from the top), the persons: outline, and how far (metres) its edge stands before the ground, its foremost point before that
GUARD = [(195.2, 236.4), (239.2, 207.8), (300.8, 218.4), (305.2, 354.8), (342.2, 412), (342.2, 484.2), (318.4, 552.8), (318.4, 623.2), (340.4, 676), (368.6, 759.6), (226, 765.8), (221.6, 645.2), (171.4, 642.6), (157.4, 623.2), (173.2, 552.8), (182, 482.4), (153.8, 412), (195.2, 346)]
LEFT = [(150.8, 401.4), (168.7, 320.4), (218.1, 304.2), (237.9, 347.4), (227.1, 410.4), (254, 432.9), (254, 482.4), (227.1, 513.9), (200.2, 518.3), (195.7, 671.3), (173.2, 736), (125.6, 736), (128.3, 608.3), (119.4, 536.3), (132.8, 482.4)]
MID = [(260.3, 365.4), (285.5, 320.4), (348.3, 302.4), (350.1, 392.4), (343.9, 482.4), (366.3, 522.8), (361.8, 549.8), (330.4, 558.8), (321.4, 617.3), (263, 671.3), (254, 736), (220.8, 736), (231.6, 617.3), (251.4, 527.3), (247.8, 437.4)]
# the prince on his horse, and he who holds up its hoof so that no one wakes: one body, too broad for its ground to be found beside it, so that the outline alone says what belongs to it
RIDER = [(525.2, 192.5), (564.0, 221.6), (596.4, 286.3), (619.0, 376.8), (654.6, 389.7), (651.3, 331.5), (674.0, 283.0), (686.9, 270.1), (657.8, 250.7), (641.6, 215.2), (635.2, 169.9), (651.3, 134.3), (686.9, 124.7), (722.4, 140.8), (735.4, 176.4), (741.8, 254.0), (770.9, 283.0), (777.4, 331.5), (766.4, 447.9), (813.0, 499.6), (833.7, 570.7), (825.9, 628.9), (845.3, 706.5), (858.2, 771.2), (819.4, 774.4), (809.7, 680.7), (754.8, 661.3), (696.6, 635.4), (644.9, 632.2), (622.2, 693.6), (544.6, 719.4), (531.7, 764.7), (412.1, 767.9), (463.8, 716.2), (560.8, 683.9), (585.4, 661.3), (581.5, 603.1), (496.1, 601.8), (470.3, 661.3), (438.0, 675.5), (353.9, 628.9), (353.9, 596.6), (386.2, 557.8), (383.0, 480.2), (418.6, 464.1), (470.3, 467.3), (470.3, 441.4), (431.5, 393.0), (360.4, 369.0), (352.6, 331.5), (373.3, 286.3), (489.7, 237.8), (499.4, 199.0)]
# the wheel of the law on its post, and to either side one who stands and one who kneels before it, too worn for their ground to be found beside them; outlined on sheet 26 itself, where the wheel lies in the same place
WHEEL, NEAR, FAR = [(469.5, 674.6), (452.2, 664.3), (437.1, 651.1), (424.6, 635.5), (415.2, 617.8), (409.1, 598.9), (406.5, 579.1), (407.5, 559.2), (412.1, 539.8), (420.1, 521.5), (431.3, 504.9), (445.3, 490.6), (461.7, 479.0), (479.9, 470.4), (499.4, 465.2), (519.4, 463.6), (539.5, 465.5), (558.9, 470.9), (577.0, 479.7), (593.2, 491.5), (607.1, 506.0), (618.1, 522.7), (625.8, 541.1), (630.2, 560.5), (631.0, 580.5), (628.1, 600.2), (621.8, 619.1), (612.1, 636.6), (599.4, 652.1), (584.1, 665.1), (566.7, 675.2), (547.8, 682.1), (548.3, 821.9), (468.8, 821.9)], [(320.6, 438.3), (351.6, 432.2), (382.7, 434.0), (391.8, 444.8), (383.4, 477.3), (372.4, 520.6), (377.9, 532.1), (404.5, 545.8), (405.3, 610.8), (393.6, 623.4), (408.9, 646.9), (411.8, 672.1), (395.4, 711.8), (419.1, 711.8), (433.7, 722.7), (422.8, 740.7), (405.3, 755.1), (406.4, 773.2), (406.4, 807.5), (334.5, 805.7), (322.5, 758.8), (317.0, 697.4), (313.3, 650.5), (307.9, 614.4), (286.0, 607.9), (284.1, 553.1), (302.4, 536.8), (326.1, 529.6), (333.8, 517.0), (321.7, 480.9)], [(659.9, 484.5), (681.8, 468.3), (711.0, 468.3), (722.0, 484.5), (718.3, 517.0), (709.2, 542.2), (722.0, 551.3), (747.5, 560.3), (749.3, 628.8), (725.6, 632.4), (720.5, 686.6), (711.0, 733.5), (701.2, 805.7), (627.1, 807.5), (624.2, 789.4), (638.0, 773.2), (616.2, 747.9), (588.8, 733.5), (588.8, 715.4), (616.2, 713.6), (628.9, 719.1), (616.9, 693.8), (613.6, 663.1), (634.4, 647.6), (650.8, 637.9), (633.7, 625.2), (631.5, 571.1), (635.1, 557.4), (659.9, 551.3), (666.5, 540.4), (661.0, 517.0), (656.3, 498.9)]
WHOLE = [RIDER, WHEEL, NEAR, FAR]
STORIES = [
    ('birth', (52, 208, 950, 736), (52, 208, 950, 736), (0, .398), [(LEFT, .055, .10), (MID, .06, .11), (F.CUT['jug'][1], .055, .10), (F.CUT['queen'][1], .075, .13)]),
    ('departure', (50, 60, 930, 830), (50, 82, 930, 830), (.408, 1), [(GUARD, .08, .12), (RIDER, .10, .17)]),
]
LAW = [('rail', (26, 60, 990, 920), (47, 78, 981, 940), (0, 1), [(NEAR, .05, .11), (FAR, .05, .11), (WHEEL, .06, .09)])]
def tales(STORIES=STORIES, TILE=TILE):
    W, T = TILE; mx, my = W / N, T / N; H = np.zeros((N, N), 'float32'); M = np.zeros((N, N), bool)
    for name, have, laid, (top, foot), who in STORIES:
        a = np.asarray(Image.open(os.path.join(SCANS, f'{name}.png'))).astype('float32'); a = np.maximum(a - 500, 0) / 65000; h, w = a.shape; sy = h / (have[3] - have[1]); a = np.pad(a, ((0, max(0, int(round((laid[3] - have[3]) * sy)))), (0, 0)), mode='edge'); sx = w / (have[2] - have[0]); a = a[int(round((laid[1] - have[1]) * sy)):int(round((laid[3] - have[1]) * sy)), int(round((laid[0] - have[0]) * sx)):int(round((laid[2] - have[0]) * sx))]; h, w = a.shape
        r0, r1 = int(round(top * N)), int(round(foot * N)); z = nd.zoom(nd.gaussian_filter(a, .3), ((r1 - r0) / h, N / w), order=1, mode='nearest', grid_mode=True)
        low = nd.minimum_filter(nd.gaussian_filter(z, 3), (int(.30 / my), int(.30 / mx))); whole = z - np.percentile(z, 4); z = z - nd.gaussian_filter(low, (.07 / my, .07 / mx))
        for line, edge, deep in who:
            im = Image.new('L', (N * 2, (r1 - r0) * 2)); ImageDraw.Draw(im).polygon([((x - laid[0]) / (laid[2] - laid[0]) * N * 2, (y - laid[1]) / (laid[3] - laid[1]) * (r1 - r0) * 2) for x, y in line], fill=255); m = np.asarray(im.resize((N, r1 - r0), Image.BOX)) > 127
            own = whole if any(line is l for l in WHOLE) else z; tall = np.percentile(own[m], 99.5); m &= (own > .20 * tall) | any(line is l for l in WHOLE); m = nd.binary_opening(m, iterations=4); m = nd.gaussian_filter(m.astype('float32'), (.007 / my, .007 / mx)) > .5
            l, n = nd.label(m); size = np.bincount(l.ravel()); m = np.isin(l, [i for i in range(1, n + 1) if size[i] > .06 * m.sum()]); l, n = nd.label(~m); size = np.bincount(l.ravel()); m |= np.isin(l, [i for i in range(1, n + 1) if size[i] < 700])
            i = nd.distance_transform_edt(~m, return_distances=False, return_indices=True); q = np.clip(own / tall, 0, 1.05)[tuple(i)]; v = F.rounded(np.where(m, edge + deep * q, 0), m, mx, my, reach=min(.085, .5 * (edge + deep)), low=.03); s = slice(r0, r1); up = m & (v > H[s]); H[s] = np.where(up, v, H[s]); M[s] |= m
    # those who stand on the lower edge of their story go down into it; at the sides nothing is cut off square
    return W, T, H, M
F.SOFT[43] = F.SOFT[44] = (.026, .003, 0, .2) # their nets are coarser than those of the pillar heads: folds and faces are the sheet's to show
F.SHEETS[43] = tales; F.SHEETS[44] = lambda: tales(LAW, (1.5, 1.4))
if __name__ == '__main__': os.makedirs(sys.argv[1], exist_ok=True); [F.sheet(int(k), sys.argv[1]) for k in (sys.argv[3] if len(sys.argv) > 3 else '43,44').split(',')]
