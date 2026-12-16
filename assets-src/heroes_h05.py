"""H5: sundae glass, parfait glass, baked fruit."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_kit import *



def runs(r, z, seed, deep=2.4):
    return coat([(0, z), (r * 0.5, z - 0.12 * r), (r * 0.88, z - 0.55 * r), (r * 1.02, z - 1.05 * r), (r * 0.98, z - 1.6 * r)], drips(r * 0.95, deep, seed, 5), 0.2, 44, 12)


@hero
def baked_fruit(h):
    wrinkle = lambda x, y, z: 0.09 * sin(math.atan2(y, x) * 11 + z * 0.8) * smooth(6.6, 3, z) + 0.06 * wob(x * 1.5, y * 1.5, z * 1.5, 3)
    puddle = lambda r, seed: ('caramel', slab(oval(r, r * 0.8, 52, rough=0.12, seed=seed), 0.26, 0.12, side=0.8, rings=5))
    apple = h.part(('bakedApple', lathe([(0, 5.0), (0.9, 5.2), (1.5, 6.1), (2.8, 6.4), (3.9, 5.2), (4.1, 3.4), (3.4, 1.2), (2.0, 0.15), (0, 0.3)], 30, 44, shape=lambda a: 1 + 0.025 * cos(a * 5), bump=wrinkle)))
    runny = h.part(('caramel', coat([(1.2, 6.0), (2.0, 6.55), (2.9, 6.5), (3.98, 5.2), (4.2, 3.4), (3.5, 1.2)], drips(2.2, 4.2, 2.0, 5), 0.2, 52, 14)))
    core = h.part(('crumbs', join(heap(1.35, 1.0, 2, 0.3, 24, 6), many(14, lambda i: place(blob(0.28, i, 0.4, rows=4, seg=6), (1.1 * math.sqrt(i / 14) * cos(i * 2.4), 1.1 * math.sqrt(i / 14) * sin(i * 2.4), 0.95 - 0.4 * i / 14))))))
    stick = h.part(('wood', tube([(0, 0, 0), (0.1, 0, 1.6), (0.5, 0.1, 3.0)], 0.24, 8, 8)))
    big = h.part(puddle(6.6, 3))
    side = [Slot('cream', (5.6, -2.6, 0.2), (3.6, 3.6, 3.2)), Slot('filling', (-4.2, -2.4, 0.25), (2.8, 2.8, 1.4))]
    h.variant('v01', [On(big), On(apple, (0, 0.6, 0.1)), On(runny, (0, 0.6, 0.1)), On(core, (0, 0.6, 5.2)), On(stick, (0.5, 0.6, 5.6))], side)
    pear = h.part(('bakedPear', lathe([(0, 8.6), (0.7, 8.5), (1.25, 7.4), (1.6, 6.0), (2.6, 4.4), (3.35, 2.6), (2.9, 0.8), (1.6, 0.05), (0, 0.2)], 30, 40, bump=lambda x, y, z: 0.05 * sin(math.atan2(y, x) * 9) + 0.05 * wob(x, y, z, 2))), ('wood', tube([(0, 0, 8.4), (0.2, 0, 9.3), (0.7, 0, 10.1)], 0.16, 8, 6)))
    glazed = h.part(('caramel', coat([(0, 8.7), (0.75, 8.6), (1.35, 7.4), (1.7, 6.0), (2.7, 4.4), (3.45, 2.6), (3.0, 0.8)], drips(3.0, 5.2, 1.0, 4), 0.16, 44, 14)))
    h.variant('v02', [On(big), On(pear, (-2.2, 0.9, 0.1), roll=-4), On(glazed, (-2.2, 0.9, 0.1), roll=-4), On(pear, (2.6, -0.6, 2.6), roll=78, turn=24), On(core, (-0.2, -3.2, 0.15))], [Slot('cream', (5.4, -3.6, 0.2), (3.4, 3.4, 3)), Slot('filling', (-0.2, -3.2, 0.9), (3, 3, 1.4))])
    half = lambda role, r, hh, seed: ((role, lathe([(0, hh - 0.75), (0.9, hh - 0.7), (1.25, hh - 0.15), (r * 0.55, hh), (r * 0.92, hh - 0.08), (r, hh - 0.5), (r * 0.9, hh * 0.45), (r * 0.5, 0.05), (0, 0)], 28, 40, uv=lambda t, a, rr, z: 0.15 + 0.85 * smooth(0.3, 0.62, t), bump=lambda x, y, z: 0.05 * wob(x * 1.4, y * 1.4, z, seed))),)
    peach = h.part(*half('bakedPeach', 3.7, 3.0, 2))
    char = h.part(('pastryDark', many(3, lambda i: bar(-2.6 + abs(i - 1) * 0.6, (i - 1) * 1.5, 2.6 - abs(i - 1) * 0.6, (i - 1) * 1.5, 0.35, 0.1))))
    spots = [(-4.4, 1.6, 10), (4.0, 1.9, -20), (0.2, -3.6, 30)]
    h.variant('v03', [On(big, scale=(1.3, 1.3, 1))] + [On(peach, (x, y, 0.15), turn=t) for x, y, t in spots] + [On(core, (x, y, 2.35)) for x, y, t in spots], [Slot('filling', (x, y, 2.4), (2.8, 2.8, 1.3)) for x, y, t in spots] + [Slot('cream', (6.8, -3.8, 0.2), (3.2, 3.2, 3))])
    seg = lambda a: 1
    orange = h.part(('orangeSkin', lathe([(0, 0), (1.6, 0.1), (3.2, 1.3), (3.8, 3.0), (3.75, 3.3), (3.5, 3.2), (1.5, 2.9), (0, 2.9)], 22, 40)), ('orangeFlesh', join(*[place(slab(rounded([(0.18, 0.12), (3.2 * cos(0.04), 3.2 * sin(0.04) + 0.1), (3.2 * cos(0.31), 3.2 * sin(0.31)), (3.2 * cos(0.58), 3.2 * sin(0.58) - 0.08)], [0.1, 0.35, 0.2, 0.35], 16), 0.6, 0.18, (0.2, 0.7), 0.8, rings=1), (0, 0, 2.85), turn=i * 36) for i in range(10)])))
    h.variant('v04', [On(big, turn=90, scale=(1.35, 1.35, 1))] + [On(orange, (x, y, 0.15), turn=t, tip=12) for x, y, t in spots] + [On(core, (x, y, 3.3), scale=0.8) for x, y, t in spots], [Slot('filling', (x, y, 3.3), (2.4, 2.4, 1.2)) for x, y, t in spots] + [Slot('cream', (6.8, -3.8, 0.2), (3.2, 3.2, 3))])


run()
