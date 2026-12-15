"""H3: traybake, pancake stack, fruit tart."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_kit import *


@hero
def traybake(h):
    tray = lambda a, b: h.part(('iron', lathe([(0, 0), (0.5, 0), (0.93, 0), (0.965, 0.6), (0.985, 2.2), (1.02, 2.5), (1.045, 2.42), (1.04, 2.62), (0.98, 2.72), (0.955, 2.3), (0.94, 0.9), (0.91, 0.42), (0.5, 0.4), (0, 0.4)], seg=72, shape=boxy(a, b, 9), smoothly=False)))
    loop = lambda x: place(tube([(0, -2.2, 0), (1.2, -1.7, 0.25), (1.6, 0, 0.35), (1.2, 1.7, 0.25), (0, 2.2, 0)], 0.28, 18, 8), (x, 0, 2.45), turn=0 if x > 0 else 180)
    rect = tray(13.2, 8.8)
    handles = h.part(('iron', join(loop(13.4), loop(-13.4))))
    def grid(w, d):
        # Rows along x: the star down the middle, vegetables in four corners, fruit at the ends.
        return [Slot('protein', (0, 0.2, 0.75), (9.5, 10.5, 2.6), turn=86),
                Slot('veg', (-w * 0.5, d * 0.40, 0.75), (w * 0.94, d * 0.86, 2)), Slot('veg', (w * 0.5, -d * 0.40, 0.75), (w * 0.94, d * 0.86, 2)),
                Slot('veg', (w * 0.5, d * 0.40, 0.75), (w * 0.94, d * 0.86, 2)), Slot('veg', (-w * 0.5, -d * 0.40, 0.75), (w * 0.94, d * 0.86, 2)),
                Slot('fruit', (0, -d * 0.56, 0.75), (w * 0.8, d * 0.5, 2)), Slot('top', (0, 0, 1.5), (w * 1.3, d * 1.2, 1))]
    h.variant('v01', [On(rect), On(handles)], grid(12, 8))
    pan = h.part(('iron', vessel(12.2, 3.2, 0.4, 0.45, foot=11, round_=1.4, lip=0.25, seg=56)))
    h.variant('v02', [On(pan), On(h.part(('iron', join(loop(12.3), loop(-12.3)))))], grid(10, 9.4))
    paper = lambda u, v: ((u - 0.5) * 29.5, (v - 0.5) * 19.5)
    sheet_ = thick(22, 16, lambda u, v: (lambda x, y: (x, y, 0.55 + 2.9 * max(smooth(12.0, 14.2, abs(x)), smooth(7.7, 9.4, abs(y))) + 0.16 * wob(x * 0.5, y * 0.5, 0, 3) * (0.3 + smooth(8, 14, abs(x)) + smooth(6, 9, abs(y)))))(*paper(u, v)), 0.12, (0.5, 0.5))
    h.variant('v03', [On(rect), On(h.part(('paper', sheet_)))], grid(11.6, 7.4))
    skillet = h.part(('iron', vessel(11.6, 4.0, 0.5, 0.5, foot=10, round_=1.6, seg=56)))
    handle = h.part(('iron', place(bent(slab(rounded([(-1.1, 0), (1.1, 0), (1.5, 11), (-1.5, 11)], [0.2, 0.2, 1.4, 1.4], 36), 0.8, 0.3, side=0.8), lambda x, y, z: (x, y, z + 0.9 * smooth(0, 5, y))), (9.2, -6.6, 2.3), turn=-126)))
    h.variant('v04', [On(skillet), On(handle)], grid(9.4, 9.0))


def cake(seed, r=6.3, t=1.75):
    """A thick pancake: a pale springy side, golden faces."""
    wav = lambda a: 1 + 0.014 * cos(a * 2 + seed) + 0.014 * cos(a * 3 + seed * 2) + 0.008 * cos(a * 5)
    side = lathe([(0, t - 0.12), (r * 0.7, t - 0.12), (r - 0.45, t - 0.18), (r - 0.06, t * 0.66), (r, t * 0.45), (r - 0.1, t * 0.25), (r - 0.5, 0.06), (r * 0.6, 0), (0, 0)], 16, 44, shape=wav)
    face = lambda z, s: place(slab([(x * wav(math.atan2(y, x)), y * wav(math.atan2(y, x))) for x, y in oval(r - 0.32, count=44)], 0.24, 0.11, (0.75, 0.95), 0.55, rings=3, top=lambda x, y: 0.035 * wob(x * 1.2, y * 1.2, 0, s)), (0, 0, z))
    return ('pancake', side), ('pancakeTop', face(t - 0.17, seed))


@hero
def pancake_stack(h):
    a, b = h.part(*cake(1)), h.part(*cake(3, 6.1, 1.65))
    pat = h.part(('butterPat', place(bent(slab(oval(1.35, 1.25, 28, 5), 0.75, 0.2, side=0.6), lambda x, y, z: (x, y, z - 0.05 * x)), (0, 0, 0))), ('syrup', place(slab(oval(2.3, 2.1, 36, rough=0.1), 0.18, 0.08, side=0.6), (0, 0, -0.06))))
    H = lambda n: n * 1.68
    over = lambda top, deep, seed: coat([(0, top + 0.12), (3, top + 0.1), (5.4, top + 0.0), (6.1, top - 0.35), (6.38, top - 0.9), (6.36, top - 2), (6.36, top - 4.6), (6.36, top - 7)], lambda t: 4.6 + deep * max(0, 0.6 * sin(t * 4 + seed) + 0.55 * sin(t * 7 + seed * 2)) ** 1.3, 0.16, 64, 16, bead=0.9)
    def stack(n, seed):
        c = chance(seed)
        return [On(a if i % 2 == 0 else b, (c.uniform(-0.25, 0.25), c.uniform(-0.25, 0.25), H(i)), turn=c.uniform(0, 360)) for i in range(n)]
    tops = lambda z: [Slot('fruit', (-1.5, -0.8, z), (6.4, 6.8, 2)), Slot('butter', (2.4, 2.0, z), (2, 2, 1)), Slot('cream', (3.3, -1.3, z), (3, 3, 2.8)), Slot('savoury', (-0.6, -0.4, z), (8.6, 7.6, 2.2))]
    h.variant('v01', stack(3, 1) + [On(h.part(('syrup', over(H(3), 3.4, 1.0)))), On(pat, (2.4, 2.0, H(3) + 0.3), turn=20)], tops(H(3) + 0.2))
    h.variant('v02', stack(5, 2) + [On(h.part(('syrup', over(H(5), 4.6, 2.2)))), On(pat, (2.4, 2.0, H(5) + 0.3), turn=50)], tops(H(5) + 0.2))
    # Shingled: each leaning on the last.
    lean = [On(a, (-4.6, 0, 0.0), roll=0), On(b, (-0.9, 0.2, 0.95), roll=-13, turn=0), On(a, (2.9, -0.1, 1.5), roll=-16)]
    pour = h.part(('syrup', place(slab(oval(6.6, 2.3, 48, rough=0.16, seed=3), 0.2, 0.09, side=0.6, rings=6), (0, 0, 0))))
    h.variant('v03', lean + [On(pour, (-0.6, -0.4, 3.0), roll=-7), On(pat, (-0.3, 0.6, 3.1), roll=-10)], [Slot('fruit', (-5.0, -0.8, 1.9), (6, 7, 2)), Slot('butter', (0, 1, 3), (2, 2, 1)), Slot('cream', (4.2, 1.2, 3.8), (3, 3, 2.6)), Slot('savoury', (-5, -0.6, 1.9), (6, 8, 2))])
    fold = lambda s: thick(12, 12, lambda u, v: (lambda r, t: (r * sin(t), r * cos(t) - 5.5, 0.35 + 0.28 * sin(v * 3 * pi) * u + 0.2 * wob(u * 3, v * 3, 0, s)))(0.2 + 10.5 * u, (v - 0.5) * 1.15), 0.34, (0.95, 0.6))
    tri = h.part(('pancakeTop', fold(2)))
    h.variant('v04', [On(tri, (-3.4, 1.5, 0), turn=38), On(tri, (0.2, 0, 0.55), turn=6), On(tri, (3.8, -1.2, 1.0), turn=-26), On(pat, (0.4, 1.4, 1.7), turn=20)], [Slot('fruit', (0.4, -2.8, 1.5), (8.5, 5, 2)), Slot('butter', (0, 1, 2), (2, 2, 1)), Slot('cream', (4.6, 1.5, 1.8), (3, 3, 2.8)), Slot('savoury', (0.4, -2.4, 1.5), (9, 6, 2))])


@hero
def fruit_tart(h):
    def case(r, hh, n, shape=None, seg=96):
        fl = fluted(n, 0.02)
        s = both(shape, fl) if shape else fl
        return lathe([(0, 0), (r * 0.5, 0), (r * 0.9, 0), (r * 0.93, 0.2), (r * 0.985, hh * 0.6), (r, hh), (r * 0.985, hh + 0.12), (r * 0.94, hh + 0.05), (r * 0.91, hh * 0.62), (r * 0.88, 0.7), (r * 0.5, 0.6), (0, 0.6)], seg=seg, shape=s, smoothly=False)
    fill = lambda r, z, shape=None, seg=56: lathe([(0, z), (r * 0.5, z), (r * 0.85, z - 0.02), (r * 0.92, z - 0.15), (r * 0.9, z - 0.5), (0, z - 0.5)], seg=seg, shape=shape, smoothly=False)
    sheen = lambda r, z, shape=None: lathe([(0, z + 0.16), (r * 0.5, z + 0.15), (r * 0.82, z + 0.12), (r * 0.86, z + 0.02), (r * 0.84, z - 0.12), (0, z - 0.12)], seg=48, shape=shape, smoothly=False)
    big = h.part(('pastry', case(10, 2.7, 40, seg=160)))
    bigfill = h.part(('custard', fill(10, 2.35)))
    biggel = h.part(('glaze', sheen(10, 2.36)))
    h.variant('v01', [On(big), On(bigfill), On(biggel)], [Slot('fruit', (0, 0, 2.4), (17, 17, 1.4)), Slot('fruit2', (0, 0, 2.6), (9.4, 9.4, 1.4)), Slot('middle', (0, 0, 2.7), (3.6, 3.6, 1.5)), Slot('cream', (0, 0, 3.0), (2.8, 2.8, 2.4))])
    box = boxy(1, 0.42, 9)
    long_ = h.part(('pastry', case(13, 2.5, 56, box, 180)))
    h.variant('v02', [On(long_), On(h.part(('custard', fill(13, 2.15, boxy(1, 0.40, 9), 72)))), On(h.part(('glaze', sheen(13, 2.16, boxy(1, 0.40, 9)))))],
              [Slot('row', (0, 2.2, 2.2), (21.5, 4.4, 1.3)), Slot('row', (0, -2.2, 2.2), (21.5, 4.4, 1.3)), Slot('cream', (9.4, 0, 2.4), (2.6, 2.6, 2.2))], turn=-12)
    mini = h.part(('pastry', case(3.7, 2.0, 18, seg=72)), ('custard', fill(3.7, 1.75, seg=36)), ('glaze', sheen(3.7, 1.76)))
    spots = [(-4.6, 1.2), (3.9, 2.3), (0.4, -4.2)]
    h.variant('v03', [On(mini, (x, y, 0), turn=i * 25) for i, (x, y) in enumerate(spots)], [Slot('heap', (x, y, 1.8), (5.2, 5.2, 1.6)) for x, y in spots] + [Slot('cream', (6.6, -3.9, 0), (2.6, 2.6, 2.2))])
    cloud = h.part(('cream', place(lathe([(0, 1.5), (2.5, 1.45), (5.5, 1.1), (7.6, 0.5), (8.3, 0.05), (4, 0), (0, 0)], 18, 48, bump=lambda x, y, z: 0.32 * wob(x * 0.55, y * 0.55, z, 3) * smooth(0, 0.6, z)), (0, 0, 2.2))))
    h.variant('v04', [On(big), On(bigfill), On(cloud)], [Slot('fruit', (0, 0, 3.4), (14.5, 14.5, 1.4)), Slot('heap', (0, 0, 3.7), (8, 8, 1.8)), Slot('cream', (0, 0, 4.2), (2.8, 2.8, 2.4))])


run()
