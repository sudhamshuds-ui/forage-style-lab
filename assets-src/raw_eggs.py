"""
Six brown eggs in an open half-dozen carton of moulded pulp, after a real one: a thin flat rim plate, six
round cups under it each on its own foot, two flat-topped posts down the middle, the lid a shallow box with
a panel pressed into it, standing open on its hinge behind.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from raw_kit import *

PITCH, W, D, RIM, PLATE, LID = 5.0, 15.9, 10.8, 2.7, 0.4, 3.1
CUPS = [(x, z) for z in (-PITCH / 2, PITCH / 2) for x in (-PITCH, 0, PITCH)]
POSTS = [(-PITCH / 2, 0), (PITCH / 2, 0)]
rnd = np.random.default_rng(665)


def egg(cx, cz, tint):
    half, fat = 2.8 * rnd.uniform(0.965, 1.035), 2.14 * rnd.uniform(0.97, 1.03)
    ph, lop = rnd.uniform(0, TAU), rnd.uniform(0.004, 0.012)

    def place(v, a):
        t = 2 * v - 1
        r = fat * np.sqrt(np.maximum(0, 1 - t * t)) * (1 - 0.13 * t - 0.02 * t * t) * (1 + lop * np.cos(2 * a + ph))
        return np.stack([r * np.cos(a), t * half, r * np.sin(a)], axis=1)

    part = spun('egg', 24, 32, place)
    part.uv = np.stack([np.full(len(part.P), tint), part.P[:, 1] / (2 * half) + 0.5], axis=1)
    part.own = part.P.copy()
    way = rnd.uniform(0, TAU)
    lean = rnd.uniform(0.03, 0.15)
    part.turn(roty(way) @ rotx(lean) @ roty(-way))
    return part.move((cx + rnd.uniform(-0.07, 0.07), 0.46 - part.P[:, 1].min(), cz + rnd.uniform(-0.07, 0.07)))


def box(x, z, hw, hd, r):
    q = np.stack([np.abs(x) - hw + r, np.abs(z) - hd + r], axis=1)
    return np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(axis=1), 0) - r


def cup_out(y):
    t = np.clip((y - 0.07) / (RIM - PLATE), 0, 1)
    return 1.5 + 1.1 * np.sin(t * np.pi / 2) ** 0.72


def hollow(P):
    """Inside a cup or not: the space the eggs sit in, below 0."""
    x, y, z = P.T
    r = np.min([np.hypot(x - a, z - b) for a, b in CUPS], axis=0)
    t = np.clip((y - 0.34) / (RIM - 0.34), 0, 1.2)
    return smax(r - 2.3 * t ** 0.42 - 0.02, 0.34 - y, 0.2)


def tray(P):
    x, y, z = P.T
    q = np.stack([box(x, z, W / 2, D / 2, 1.1), np.abs(y - RIM + PLATE / 2) - PLATE / 2], axis=1) + 0.09
    d = np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(axis=1), 0) - 0.09
    for a, b in CUPS:
        angle = np.arctan2(z - b, x - a)
        r = np.hypot(x - a, z - b) * (1 + 0.03 * np.cos(4 * angle))
        d = smin(d, smax(smax((r - cup_out(y)) * 0.85, -y, 0.12), y - RIM + 0.05, 0.05), 0.14)
    for a, b in POSTS:
        r = np.hypot(x - a, z - b)
        cone = smax((r - (0.5 + 1.15 * np.clip((4.9 - y) / 2.6, 0, 1) ** 1.25)) * 0.8, y - 4.9 + 0.14 * np.exp(-((r / 0.25) ** 2)), 0.16)
        d = smin(d, smax(cone, 1.2 - y, 0.1), 0.2)
    return smax(d, -hollow(P), 0.12) + 0.015 * noise(P, 1.4, 5)


P, F = isosurface(tray, (-8.413, -0.417, -5.909), (8.5, 5.4, 6.0), 0.19, relax=5, target=14500)
P[:, 1] -= P[:, 1].min()
inside = 1 - ss(0.1, 0.24, hollow(P))
upper = np.maximum(inside, ss(RIM - 0.2, RIM - 0.05, P[:, 1]))
base = Part('tray', P, F, np.stack([1 - upper, P[:, 1] / 5], axis=1))


def lid():
    hw, hd = (W - 0.1) / 2, (D - 0.2) / 2
    n = 9

    def ring(inset, y, r):
        r = max(0.25, r - inset * 0.8)
        w, d = hw - inset, hd - inset
        out = []
        for sx, sz, start in ((1, 1, 0), (-1, 1, 1), (-1, -1, 2), (1, -1, 3)):
            for k in range(n + 1):
                a = (start + k / n) * math.pi / 2
                out.append((sx * (w - r) + r * math.cos(a), y, sz * (d - r) + r * math.sin(a)))
        # Points along the straight sides too, for the soft bow a pulp box has.
        dense = []
        for i, p in enumerate(out):
            q = out[(i + 1) % len(out)]
            dense.append(p)
            if (i + 1) % (n + 1) == 0:
                dense += [tuple(np.array(p) + (np.array(q) - np.array(p)) * s) for s in np.linspace(0, 1, 8)[1:-1]]
        R = np.array(dense)
        bow = 0.14 * math.sin(math.pi * min(1, y / LID))
        R[:, 0] += np.sign(R[:, 0]) * bow * (np.abs(R[:, 0]) > w - 0.02) * np.cos(R[:, 2] / hd * 1.4)
        R[:, 2] += np.sign(R[:, 2]) * bow * (np.abs(R[:, 2]) > d - 0.02) * np.cos(R[:, 0] / hw * 1.4)
        return R

    # (Inset from the rim's outer edge, height, corner; which face.) Outside first, over the lip, then in.
    rows = [(4.4, 0.14, 1.6, 1), (2.5, 0.14, 1.6, 1), (2.38, 0.12, 1.6, 1), (2.2, 0.02, 1.6, 1), (2.05, 0, 1.6, 1), (1.6, 0, 1.6, 1), (1.32, 0.05, 1.6, 1), (1.12, 0.2, 1.6, 1), (1.02, 0.45, 1.6, 1)]
    rows += [(1.02 - 0.55 * t, 0.45 + (LID - 0.8) * t, 1.6, 1) for t in (0.25, 0.5, 0.75, 1)]
    rows += [(0.4, LID - 0.3, 1.5, 1), (0.1, LID - 0.27, 1.4, 1), (0.02, LID - 0.2, 1.4, 1), (0, LID - 0.1, 1.4, 1), (0.03, LID - 0.02, 1.4, 0), (0.1, LID, 1.4, 0), (0.6, LID, 1.5, 0), (0.7, LID - 0.03, 1.5, 0), (0.78, LID - 0.12, 1.5, 0)]
    rows += [(0.78 + 0.55 * t, LID - 0.12 - (LID - 0.8) * t, 1.7, 0) for t in (0.25, 0.5, 0.75, 1)]
    rows += [(1.42, 0.45, 1.7, 0), (1.6, 0.33, 1.7, 0), (1.9, 0.3, 1.7, 0), (2.1, 0.32, 1.7, 0), (2.3, 0.42, 1.7, 0), (2.5, 0.44, 1.7, 0), (4.4, 0.44, 1.7, 0)]
    rings = [ring(*r[:3]) for r in rows]
    P, F = loft(rings)
    m = len(rings[0])
    u = np.concatenate([np.repeat([r[3] for r in rows], m), [1, 0]])
    part = Part('tray', P, F, np.stack([u, P[:, 1] / LID], axis=1))
    part.P = part.P + 0.02 * noise(part.P, 1.1, 3)[:, None] * A(1, 0.4, 1)
    # Open: stood up on its back edge, leaning back a little.
    a = math.radians(78)
    part.turn(rotx(a))
    return part.move((0, RIM - 0.12 - (LID * math.cos(a) - hd * math.sin(a)), -(D / 2 - 0.2) - (LID * math.sin(a) + hd * math.cos(a))))


eggs = merge([egg(x, z, t) for (x, z), t in zip(CUPS, (0.62, 0.3, 0.74, 0.5, 0.42, 0.26))])
save('eggs', [[eggs, merge([base, lid()])]], 900)
