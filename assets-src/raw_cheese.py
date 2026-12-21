"""
One wedge from a wheel of firm, aged cheese: a rind round its back that shows its thickness along the
cut, two faces cut by hand with a few small slits and crumbled spots, the top edge chipped here and
there, the point broken off blunt. Never round holes.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from raw_kit import *

R, H, HALF = 12.0, 5.5, 0.3
rnd = np.random.default_rng(12)
S, C = math.sin(HALF), math.cos(HALF)
# Slits on the cut faces: (which face, along, height, length, thickness, slope).
SLITS = [(1, 9.4, 3.9, 0.55, 0.17, 0.2), (1, 7.9, 1.5, 0.42, 0.16, -0.3), (1, 6.1, 3.3, 0.5, 0.17, 0.35), (1, 4.6, 1.7, 0.36, 0.14, 0.1), (1, 8.6, 2.75, 0.2, 0.13, 0.6), (1, 5.4, 4.4, 0.22, 0.13, -0.2), (1, 10.3, 2.2, 0.3, 0.14, -0.1), (1, 3.4, 3.0, 0.24, 0.12, 0.5),
         (-1, 9.0, 2.2, 0.5, 0.17, 0.2), (-1, 6.6, 3.7, 0.44, 0.16, -0.25), (-1, 5.0, 1.8, 0.3, 0.14, 0.3), (-1, 8.0, 4.3, 0.25, 0.13, 0.1)]
# Crumbled bites out of the top and bottom edges: (face, along, height, size).
CHIPS = [(1, 7.2, 5.6, 0.42), (1, 3.4, 5.6, 0.34), (1, 10.4, 5.62, 0.28), (-1, 5.6, 5.6, 0.4), (1, 5.2, -0.06, 0.26), (-1, 9.2, 5.62, 0.3)]


def on(face, along, y, deep=0.0):
    return A(along * C + S * deep, y, face * (along * S - C * deep))


def solid(P):
    x, y, z = P[:, 0], P[:, 1], P[:, 2]
    slow = 0.09 * noise(P, 0.35, 4)
    grain = 0.05 * fbm(P, 1.1, 9, 2)
    sides = [-y, y - H - slow * 1.3, x * -S + z * C - slow - grain, x * -S - z * C - slow - grain, np.hypot(x, z) - R - 0.05 * noise(P, 0.5, 8)]
    # The point: broken off, a little rough.
    sides.append(0.55 - x - 0.18 * noise(P, 0.9, 3) + 0.1 * (y - 2.7) / 2.7)
    d = sides[0]
    for s, k in zip(sides[1:], (0.35, 0.42, 0.42, 0.6, 0.45)):
        d = smax(d, s, k)
    # Nothing carved reaches into the rind.
    keep = ss(R - 0.9, R - 1.3, np.hypot(x, z))
    for face, along, h, long, thick, slope in SLITS:
        q = P - on(face, along, h, 0.02)
        a = q @ A(C, 0, face * S)
        n = q @ A(S, 0, -face * C)
        u, v = a * math.cos(slope) + q[:, 1] * math.sin(slope), -a * math.sin(slope) + q[:, 1] * math.cos(slope)
        v = v + 0.06 * np.sin(u * 7 + along)
        r = np.sqrt((u / long) ** 2 + (v / thick) ** 2 + (n / 0.42) ** 2)
        d = smax(d, (1 - r) * thick * 1.1, 0.1)
    for face, along, h, size in CHIPS:
        q = (P - on(face, along, h, 0)) / A(1.7, 1, 1)
        r = np.linalg.norm(q, axis=1) * (1 + 0.3 * noise(P, 1.6, 21))
        d = smax(d, (size - r) * keep - 0.3 * (1 - keep), 0.16)
    return d


P, F = isosurface(solid, (-0.413, -0.417, -4.309), (12.7, 6.2, 4.4), 0.19, relax=6, target=7600)
P[:, 1] = np.maximum(P[:, 1], 0)
cheese = Part('cheese', P, F)


def rind():
    """A clean band laid on the wedge's back: over the whole back, its edges folded round onto the four sides."""
    n = 30
    top, side = 34, 22
    e = np.concatenate([np.stack([np.linspace(-1, 1, top, endpoint=False), np.full(top, 1.0)], 1), np.stack([np.full(side, 1.0), np.linspace(1, -1, side, endpoint=False)], 1),
                        np.stack([np.linspace(1, -1, top, endpoint=False), np.full(top, -1.0)], 1), np.stack([np.full(side, -1.0), np.linspace(-1, 1, side, endpoint=False)], 1)])
    rings = []
    # (0.7 cm deep on the sides, a little uneven, as a rind is.)
    for k, (share, deep) in enumerate([(0.3, 0), (0.62, 0), (0.84, 0), (0.93, 0), (0.975, 0), (1, 0), (1, 0.22), (1, 0.46), (1, 0.68)]):
        a, y = e[:, 0] * share * HALF, H / 2 + e[:, 1] * share * H / 2
        r = R - deep * (1 + 0.12 * np.sin(np.arange(len(e)) * 0.35))
        rings.append(np.stack([r * np.cos(a), y, r * np.sin(a)], axis=1))
    Q, F = loft(rings, A(R, H / 2, 0), False)
    for _ in range(14):
        h = 0.02
        g = np.stack([solid(Q + h * np.eye(3)[k]) - solid(Q - h * np.eye(3)[k]) for k in range(3)], axis=1) / (2 * h)
        g = unit(g)
        Q = Q - np.clip(solid(Q), -0.15, 0.15)[:, None] * g
    Q = Q + g * 0.022
    Q[:, 1] = np.maximum(Q[:, 1], 0.004)
    part = Part('rind', Q, F, thin=True)
    a, b, c = (Q[[f[i] for f in F]] for i in range(3))
    if np.mean(np.cross(b - a, c - a)[:, 0]) < 0:
        part.F = [f[::-1] for f in F]
    del n
    return part


save('cheese', [[cheese, rind()]])
