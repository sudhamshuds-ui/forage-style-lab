"""
One whole lime standing behind (a slight neck at the stem, a blunt nipple underneath) with its stem and
two leaves; two wedges in front, each resting on a cut face, the pulp swelling a little out of the cut.
Skin map: uv.x 0 at the inner edge to 1 at the peel, uv.y 0 the peel and 1 the cut flesh.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from raw_kit import *

R, HALF = 2.65, 2.75
OUTLINE = [(0, 0.05), (0.3, 0.0), (0.62, 0.08), (1.1, 0.3), (1.9, 0.95), (2.5, 1.95), (2.66, 2.9), (2.45, 3.95), (1.85, 4.75), (1.1, 5.18), (0.55, 5.32), (0.25, 5.26), (0, 5.2)]


def shape(P, v, a):
    edge = np.sin(np.pi * v) ** 0.5
    P = round_scale(P, 1 + 0.018 * edge * np.cos(2 * a + 1) + 0.035 * bump(v, 0.92, 0.05) * np.cos(6 * a) + 0.012 * edge * np.cos(5 * a))
    return P + 0.045 * fbm(P, 0.45, 31)[:, None] * unit(P - A(0, 2.65, 0)) * edge[:, None]


whole = height_map(body('peel_glow', OUTLINE, 34, 40, shape), 0)
whole.P = rested(whole.P, 0.1)
at = A(-1.7, 0, -2.4)
whole.move(at)


def wedge(angle, seed):
    """A slice along the axis, one closed body: two flat faces with soft rims, and the peel's arc."""
    half = angle / 2
    xs = -np.cos(np.pi * np.linspace(0, 1, 27))[1:-1]
    shares = np.array([0.05, 0.14, 0.28, 0.44, 0.6, 0.74, 0.86, 0.94])
    rings, uv, own = [], [], []
    for x in xs:
        r = R * (1 - abs(x) ** 2.25) ** (1 / 2.25) * (1 + 0.012 * math.sin(x * HALF * 1.7 + seed))
        ring, m, o = [], [], []

        def point(share, a, out, uvy, side):
            swell = out * min(1, r) * (0.075 * math.sin(math.pi * min(1, share / 0.86)) ** 0.8 if share < 0.86 else 0)
            swell *= 1 + 0.35 * float(noise(A(x * 5, share * 3, seed + side)[None], 1.0, 3)[0])
            q = A(0, math.cos(a), math.sin(a)) * r * share + A(0, -math.sin(a), math.cos(a)) * side * swell
            ring.append(A(x * HALF, 0, 0) + q)
            m.append((share, uvy))
            o.append((x, share, side) if uvy else (x * HALF, q[1], q[2]))
        lip = min(0.5, 0.055 / max(r, 0.05)) * half
        for s in shares[::-1]:
            point(s, -half, 1, 1, -1)
        point(0.012, 0, 0, 1, 1)
        for s in shares:
            point(s, half, 1, 1, 1)
        point(0.985, half - lip * 0.25, 0, 1, 1)
        for a in np.linspace(half - lip, -half + lip, 11):
            point(1.0, a, 0, 0, 1)
        point(0.985, -half + lip * 0.25, 0, 1, -1)
        rings.append(np.array(ring))
        uv.append(m)
        own.append(o)
    ends = [A(-HALF, 0.05, 0), A(HALF, 0.05, 0)]
    P, F = loft(rings, *ends)
    uv = np.concatenate([np.array(uv).reshape(-1, 2), [(1, 0), (1, 0)]])
    own = np.concatenate([np.array(own).reshape(-1, 3), [ends[0], ends[1]]])
    part = Part('peel_glow', P, F, uv, own)
    part.turn(rotx(-(math.pi / 2 - half)))
    return part.move(A(0, -part.P[:, 1].min(), 0))


wedges = []
for angle, turn, x, z, seed in ((1.04, 0.35, 2.3, 1.5, 1), (0.88, -0.75, -3.1, 2.4, 4)):
    w = wedge(angle, seed).turn(roty(turn))
    # Slid forward until it stands clear of the whole lime.
    while True:
        d = w.P + A(x, 0, z) - at - A(0, HALF, 0)
        if ((d[:, 0] ** 2 + d[:, 2] ** 2) / (R + 0.06) ** 2 + d[:, 1] ** 2 / (HALF + 0.06) ** 2).min() > 1:
            break
        z += 0.05
    wedges.append(w.move(A(x, 0, z)))

top = at + A(0, 5.2, 0)
stem = tube('stem', [top + A(0, -0.06, 0), top + A(0.04, 0.45, 0.02), top + A(0.2, 1.0, 0.08)], lambda t: 0.1 + 0.07 * ss(0.35, 0, t) + 0.035 * ss(0.75, 1, t), 8, 8)
one = leaf('leaf', [top + A(0.02, 0.5, 0.02), top + A(-0.7, 0.98, 0.05), top + A(-1.7, 1.2, 0.2), top + A(-2.8, 0.95, 0.45), top + A(-3.6, 0.35, 0.7)], 1.35, 18, 8, fold=0.34, petiole=0.14, twist=0.3, quilt=0.035, veins=8, seed=2)
two = leaf('leaf', [top + A(0.1, 0.72, 0.05), top + A(0.8, 1.15, -0.1), top + A(1.9, 1.35, -0.2), top + A(3.0, 1.0, -0.15), top + A(3.7, 0.45, 0.0)], 1.45, 18, 8, fold=0.34, petiole=0.14, twist=-0.3, quilt=0.035, veins=8, seed=3)
save('lime', [[merge([whole, *wedges]), stem, one, two]])
