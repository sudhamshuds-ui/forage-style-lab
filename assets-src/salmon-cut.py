"""
Raw salmon as sushi is cut (final round, G9): the orange-pink flesh and its pale lines of fat.
Meshes `flesh` and `fat`. v01 v02 sashimi slices, v03 a nigiri slice, bent over its rice.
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


def fish(L, W, H, bend, seed):
    """A slice of raw salmon: a slanted block with soft edges, and the pale lines of fat on its top and front."""
    z0 = lambda x, y: bend * (y / (L / 2)) ** 2
    body = slab([(x + 0.12 * y, y) for x, y in oval(W / 2, L / 2, 32, 4.5, 0.02, seed)], H, 0.14, (0.35, 0.55), 0.7, rings=6, top=lambda x, y: 0.03 * wob(x * 2, y * 2, 0, seed) - z0(x, y), bottom=lambda x, y: -z0(x, y))
    lines = []
    for k in range(6):
        y = (k - 2.5) * L / 6.6
        half = W / 2 * (0.94 if abs(y) < L * 0.36 else 0.8)
        pts = []
        for t in np.linspace(-1, 1, 11):
            x = t * half
            yy = y + 0.32 * (1 - t * t) + 0.05 * sin(t * 5 + k)
            pts.append((x + 0.12 * yy, yy, H - z0(0, yy) + 0.012 - 0.05 * smooth(0.86, 1.0, abs(t))))
        lines.append(tube(pts, lambda t: 0.17 * (1 - 0.6 * abs(2 * t - 1) ** 2), 10, 6, flat=0.3, u=0.3))
    return ('flesh', body), ('fat', join(*lines))


form(*fish(6.2, 3.0, 0.62, 0.0, 2))
form(*fish(5.8, 2.7, 0.55, 0.12, 5))
form(*fish(7.0, 3.1, 0.5, 1.15, 3))

check_and_export('salmon-cut', 2600, normals=False)
