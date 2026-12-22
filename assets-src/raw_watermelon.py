"""
Two watermelon slices: the front one lying on a cut side, the other standing on its rind. Hand-cut
faces that dip and swell, softened edges, a rind a little proud of the flesh, seeds in small sockets.
Skin map: uv.x how far out from the melon's middle (0 to 1, the rind), uv.y across the slice (-1 to 1).
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from raw_kit import *

HALF, THICK, ROUND = 0.42, 4.0, 0.5
WEDGES = [
    dict(lean=-(math.pi / 2 + HALF), turn=-0.12, x=6.5, z=2.6, R=16.0, front=[(-0.42, 0.6), (-0.02, 0.67), (0.38, 0.62)], back=[(0.2, 0.55), (-0.3, 0.66)], seed=1),
    dict(lean=0.0, turn=0.22, x=3.2, z=-3.9, R=15.04, front=[(0.15, 0.58), (-0.35, 0.68)], back=[(-0.1, 0.62)], seed=2),
]
flesh, seeds = [], []
rnd = np.random.default_rng(3)
for w in WEDGES:
    R, sn, cs = w['R'], math.sin(HALF), math.cos(HALF)
    pips = []
    for face, spots in ((THICK, w['front']), (0.0, w['back'])):
        for across, out in spots:
            a = across * HALF
            pips.append((A(math.cos(a) * R * out, face, math.sin(a) * R * out), a, 1 if face else -1))

    def slab(P, w=w, pips=pips, R=R):
        x, y, z = P.T
        r = np.hypot(x, z)
        flesh_in = ss(R * 0.93, R * 0.86, r)
        # Cut by hand: the faces swell and dip a little, and sink a hair where the flesh meets the rind.
        dip = 0.07 * fbm(P * A(1, 0, 1), 0.28, 40 + w['seed']) + 0.03 * fbm(P * A(1, 0.3, 1), 1.1, 50 + w['seed']) * flesh_in + 0.05 * flesh_in
        d = [-y + dip, y - THICK + dip, -x * sn + z * cs + 0.05 * fbm(P * A(1, 1, 0), 0.4, 60), -x * sn - z * cs + 0.05 * fbm(P * A(1, 1, 0), 0.4, 61), r - R]
        q = np.stack(d)
        out = np.sqrt((np.maximum(q + ROUND, 0) ** 2).sum(axis=0)) + np.minimum((q + ROUND).max(axis=0), 0) - ROUND
        for c, a, side in pips:
            u = (P - c) @ A(math.cos(a), 0, math.sin(a))
            v = (P - c) @ A(-math.sin(a), 0, math.cos(a))
            socket = np.sqrt((u / 0.66) ** 2 + ((y - c[1]) / 0.3) ** 2 + (v / 0.44) ** 2) - 1
            out = smax(out, -socket * 0.3, 0.12)
        return out

    P, F = isosurface(slab, (-1.0, -0.65, -R * sn - 0.9), (R + 0.65, THICK + 0.65, R * sn + 0.9), 0.26, relax=6, target=9400)
    uv = np.stack([np.hypot(P[:, 0], P[:, 2]) / R, np.arctan2(P[:, 2], P[:, 0]) / HALF], axis=1)
    body_ = Part('flesh_glow', P, F, uv)
    beads = []
    for c, a, side in pips:
        # A flat teardrop, its point toward the melon's middle, two thirds of it buried.
        def place(v, t):
            x = -np.cos(np.pi * v)
            r = np.sin(np.pi * v) ** 0.9 * (1 + 0.32 * x)
            return np.stack([x * 0.52, r * np.cos(t) * 0.15, r * np.sin(t) * 0.3], axis=1)

        bead = spun('seeds', 9, 12, place, 0.0)
        bead.turn(roty(-a + rnd.uniform(-0.25, 0.25))).move(c + A(0, -0.07 * side, 0))
        beads.append(bead)
    pip = merge(beads)
    stand = roty(w['turn']) @ rotz(w['lean']) @ rotz(-math.pi / 2) @ rotx(math.pi / 2)
    for p in (body_, pip):
        p.move(A(0, -THICK / 2, 0)).turn(stand).move(A(w['x'], 0, w['z']))
    lift = -body_.P[:, 1].min()
    body_.move(A(0, lift, 0))
    pip.move(A(0, lift, 0))
    flesh.append(body_)
    seeds.append(pip)
save('watermelon', [[*flesh, merge(seeds)]])
