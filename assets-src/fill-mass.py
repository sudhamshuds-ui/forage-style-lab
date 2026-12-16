"""
Filling masses (final round, G3): the kitchen scales each to its slot, paints it with the table's
ingredients and presses fill-bits into it. One mesh each, `base`.

v01 a low mound, v02 a long filling for a folded shell or a roll, v03 a flat layer for a round bun,
v04 one for a slice of bread, v05 a bowlful (wide, gently domed), v06 a high heap for a stuffed
vegetable, v07 a cheese slice, its corners falling, v08 scrambled egg.
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_kit import *
from lib import new_variant, check_and_export, start

start()
N = [0]


def form(*meshes):
    N[0] += 1
    new_variant(f'v{N[0]:02d}', list(meshes))


lumps = lambda s, k=0.12: (lambda x, y: k * wob(x * 1.3, y * 1.3, 0, s) + k * 0.6 * wob(x * 3, y * 3, 1, s))
form(('base', heap(5, 2.6, 1, 0.12, 44, 12, 1.9, (0.35, 0.8), 0.8, fine=0.14)))
form(('base', bent(tube([(0, -5, 1.0), (0, -2, 1.1), (0, 2, 1.1), (0, 5, 1.0)], lambda t: 1.0 * (1 - 0.3 * abs(2 * t - 1) ** 4), 26, 16, flat=1.0, uv=lambda t, a: 0.55 + 0.2 * sin(a), section=lambda t, a: 1 + 0.09 * wob(t * 12, cos(a) * 2, sin(a) * 2, 2)), lambda x, y, z: (x, y, z))))
form(('base', slab(oval(5, 5, 44, 2, 0.03, 3), 0.8, 0.3, (0.4, 0.6), 0.75, rings=7, top=lumps(3))))
form(('base', slab(oval(5, 5, 48, 7, 0.015, 4), 0.8, 0.3, (0.4, 0.6), 0.75, rings=7, top=lumps(5))))
form(('base', lathe([(0, 2.3), (1.5, 2.28), (3.2, 2.1), (4.5, 1.8), (5.0, 1.55), (4.85, 1.1), (4.2, 0.4), (3.2, 0), (0, 0)], 26, 48, uv=lambda t, a, r, z: 0.35 + 0.45 * r / 5, bump=lambda x, y, z: 0.22 * wob(x * 1.2, y * 1.2, z, 6) * smooth(0.9, 1.6, z) + 0.1 * wob(x * 3.4, y * 3.4, z, 2) * smooth(0.9, 1.6, z))))
form(('base', heap(5, 4.2, 4, 0.14, 40, 13, 2.3, (0.35, 0.8), 0.8, fine=0.16)))


droop = lambda x, y: -0.75 * smooth(4.6, 6.4, math.hypot(x, y)) + 0.05 * wob(x, y, 0, 2)
form(('base', slab(oval(4.7, 4.7, 56, 9), 0.32, 0.12, (0.35, 0.5), 0.6, rings=9, top=droop, bottom=droop)))
r = chance(21)
form(('base', join(heap(3.0, 1.1, 3, 0.2, 28, 7, 1.9, (0.4, 0.75), 1.0, fine=0.12), *[(lambda a, d, k: place(blob(0.85 * k, seed=i, rough=0.24, freq=1.5, rows=7, seg=11, stretch=(1.0, 1.4, 0.62), uv=lambda x, y, z: 0.3 + 0.45 * smooth(-0.3, 0.5, wob(x * 3, y * 3, z * 3, i))), (d * cos(a), d * sin(a), 1.35 * (1 - (d / 3.6) ** 2) + 0.15), turn=r.uniform(0, 180), tip=r.uniform(-18, 18)))(i * 2.4, 2.6 * math.sqrt((i + 0.4) / 16), r.uniform(0.75, 1.15)) for i in range(16)])))

check_and_export('fill-mass', 4000, normals=False)
