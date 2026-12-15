"""Dots, gels, microherbs and rings. One mesh each, `bit`. Drops: x 0 deep to 1 the thin rim (sauce
skin). Leaves: x stalk to tip, y across, 0.5 the vein (leaf skin)."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *  # noqa: E402,F403

start()

# v01 Oil: three flat lenses, just touching.
new_variant('v01', [('bit', join(drop(0, 0, 0.31, 0.085, 4, 18, 1, 0.2), drop(0.37, 0.27, 0.19, 0.06, 4, 14, 2, 0.2), drop(-0.11, 0.39, 0.125, 0.045, 4, 12, 3, 0.2)))])


def pearl(x, y, r, dimple=0.0, rows=8, segments=16):
    """A gel bead: rounder than a drop, pressed a little flat, tucked in at its foot."""
    def point(k, a):
        if k == rows:
            return (x, y, 0)
        phi = math.radians(125) * k / (rows - 1)
        z = r * 0.86 * (math.cos(phi) - math.cos(math.radians(125)))
        z -= dimple * r * math.exp(-((math.sin(phi) * math.cos(a) - 0.25) ** 2 + (math.sin(phi) * math.sin(a) - 0.2) ** 2) / 0.05) * (phi < 1.2)
        return (x + r * math.sin(phi) * math.cos(a), y + r * math.sin(phi) * math.sin(a), max(0, z) if k < rows - 1 else 0)

    return spun(rows, segments, point, lambda k, a: (0.2 + 0.6 * k / rows, 0))


# v02 Three gel pearls in a close trio. v03 One, with a dimple that catches the light.
new_variant('v02', [('bit', join(pearl(0, 0, 0.27), pearl(0.44, 0.08, 0.2, segments=14), pearl(0.2, 0.42, 0.17, segments=12)))])
new_variant('v03', [('bit', pearl(0, 0, 0.3, 0.14, 10, 22))])


def leaflet(length, width, at, turn, lift=0.0, cup=0.25, widest=0.55, rows=5, cols=4):
    power = math.log(0.5) / math.log(widest)

    def point(u, v):
        half = max(0.02, width / 2 * math.sin(math.pi * u ** power) ** 0.7)
        return (v * half, u * length, cup * half * v * v + lift * u - 0.12 * length * u * u)

    return moved(sheet(rows, cols, point, lambda u, v: (max(0.02, u), v / 2 + 0.5)), Matrix.Translation(at) @ Matrix.Rotation(turn, 4, 'Z'))


green = lambda t, a: (0.5, 0.2)


# v04 A pea shoot: a pair of round leaves on a bent stem, one tendril curling away.
def pea():
    stem = [(0, -0.75, 0.06), (0.04, -0.4, 0.09), (0, 0, 0.16), (0.02, 0.22, 0.26)]
    tendril = [(0.02 + 0.5 * t + 0.16 * t * math.cos(t * 11), 0.2 + 0.62 * t + 0.16 * t * math.sin(t * 11), 0.26 + 0.12 * math.sin(t * 3)) for t in [i / 16 for i in range(17)]]
    return join(rod(stem, 0.05, 5, green), rod(tendril, lambda t: 0.042 - 0.012 * t, 5, green),
                leaflet(0.72, 0.56, (0, 0.02, 0.17), -1.15, 0.12), leaflet(0.66, 0.52, (0, 0.02, 0.17), 1.0, 0.16), leaflet(0.42, 0.3, (0.0, 0.2, 0.25), 0.35, 0.1))


new_variant('v04', [('bit', pea())])


# v05 Micro cress: two round seed leaves open at the end of a hair of a stem, lying on its side.
def cress():
    stem = [(0, -0.85, 0.05), (0.07, -0.45, 0.07), (0.03, -0.05, 0.13)]
    return join(rod(stem, 0.045, 5, green), leaflet(0.5, 0.46, (0.03, -0.06, 0.13), -0.75, 0.16, 0.3, 0.62), leaflet(0.47, 0.43, (0.03, -0.06, 0.13), 0.8, 0.12, 0.3, 0.62))


new_variant('v05', [('bit', cress())])


# v06 Micro basil: three small cupped leaves.
def basil():
    stem = [(0, -0.5, 0.05), (0.03, -0.2, 0.08), (0, 0.04, 0.14)]
    return join(rod(stem, 0.05, 5, green), leaflet(0.66, 0.46, (0, 0, 0.13), -1.0, 0.1, 0.5, 0.42), leaflet(0.62, 0.44, (0, 0, 0.13), 1.05, 0.14, 0.5, 0.42), leaflet(0.5, 0.34, (0, 0.03, 0.15), 0.05, 0.22, 0.5, 0.42))


new_variant('v06', [('bit', basil())])


def ring(radius, wall, height, seed, uneven=0.1, segments=24):
    """A cut ring: an uneven wall, square-cut top and bottom with the corners softened."""
    section = [(-1, 0.2), (-0.8, 0.0), (0.8, 0.0), (1, 0.2), (1, 0.8), (0.8, 1.0), (-0.8, 1.0), (-1, 0.8)]
    points, uvs, faces = [], [], []
    m = len(section)
    for j in range(segments):
        a = TAU * j / segments
        r = radius * (1 + uneven * math.cos(2 * a + seed) + uneven * 0.5 * math.cos(3 * a + seed * 2))
        w = wall * (1 + 0.28 * math.sin(a + seed)) / 2
        for s, z in section:
            points.append(((r + s * w) * math.cos(a), (r + s * w) * math.sin(a), z * height * (1 + 0.15 * math.sin(a + seed))))
            uvs.append((0.45 if s > 0.9 else 0.75, 0.2 if s > 0.9 else 0.5))
    for j in range(segments):
        k = (j + 1) % segments
        for i in range(m):
            n = (i + 1) % m
            faces.append((j * m + i, j * m + n, k * m + n, k * m + i))
    return points, faces, uvs


# v07 A scallion ring with a smaller one loose inside it. v08 A chilli ring, two seeds caught in it.
new_variant('v07', [('bit', join(ring(0.29, 0.1, 0.14, 1.0), moved(ring(0.14, 0.085, 0.13, 2.4, segments=16), Matrix.Translation((0.03, -0.04, 0)))))])
new_variant('v08', [('bit', join(ring(0.29, 0.13, 0.16, 3.0, 0.06), drop(0.1, 0.05, 0.085, 0.07, 4, 10, 1, 0.6), drop(-0.08, -0.09, 0.08, 0.07, 4, 10, 2, 0.6)))])

check_and_export('garnish-micro', 1500, thin=('v04', 'v05', 'v06'))
