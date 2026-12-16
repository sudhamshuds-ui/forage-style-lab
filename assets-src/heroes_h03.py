"""H3: traybake, pancake stack, fruit tart."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_kit import *


def cake(seed, r=6.3, t=1.75):
    """A thick pancake: a pale springy side, golden faces."""
    wav = lambda a: 1 + 0.014 * cos(a * 2 + seed) + 0.014 * cos(a * 3 + seed * 2) + 0.008 * cos(a * 5)
    side = lathe([(0, t - 0.12), (r * 0.7, t - 0.12), (r - 0.45, t - 0.18), (r - 0.06, t * 0.66), (r, t * 0.45), (r - 0.1, t * 0.25), (r - 0.5, 0.06), (r * 0.6, 0), (0, 0)], 16, 44, shape=wav)
    face = lambda z, s: place(slab([(x * wav(math.atan2(y, x)), y * wav(math.atan2(y, x))) for x, y in oval(r - 0.32, count=44)], 0.24, 0.11, (0.75, 0.95), 0.55, rings=3, top=lambda x, y: 0.035 * wob(x * 1.2, y * 1.2, 0, s)), (0, 0, z))
    return ('pancake', side), ('pancakeTop', face(t - 0.17, seed))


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
