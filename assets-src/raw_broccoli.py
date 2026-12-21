"""
A head of broccoli lying on its side, crown and cut end both on the table: a crown of twelve florets,
each a tight dome of smaller buds with deep gaps between them; one thick ribbed stalk that forks into
branches under the crown, cut across at its foot, with leaf scars and one small leaf.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from raw_kit import *

rnd = np.random.default_rng(12)
sg = lambda: rnd.uniform(-1, 1)
MID, FORK = A(0, 9.6, 0), 5.5


def ring(n, tilt, reach, radius, start):
    out = []
    for i in range(n):
        a, t, r = start + i / n * TAU + sg() * 0.16, math.radians(tilt + sg() * 6), reach + sg() * 0.2
        out.append((MID + A(math.sin(t) * math.cos(a) * r, math.cos(t) * r, math.sin(t) * math.sin(a) * r), radius + sg() * 0.18))
    return out


start = rnd.uniform(0, TAU)
florets = [(MID + A(0.2, 2.35, -0.15), 1.95)] + ring(6, 58, 3.6, 1.95, start) + ring(5, 30, 3.6, 1.75, start + math.pi / 6)
spheres = [(MID, 2.5, 0)]
for f, (c, r) in enumerate(florets):
    spheres.append((c, r, f))
    out = unit(c - MID + A(0, 2.0, 0))
    s = unit(np.cross(out, A(0.1, 1, 0.05)))
    t = np.cross(out, s)
    # The buds: a sunflower spread over the floret's dome, smaller toward its rim.
    for k in range(20):
        lean, turn = 1.32 * math.sqrt((k + 0.4) / 20) + sg() * 0.06, k * 2.39996 + sg() * 0.25
        d = out * math.cos(lean) + s * math.sin(lean) * math.cos(turn) + t * math.sin(lean) * math.sin(turn)
        spheres.append((c + d * r * 0.93, rnd.uniform(0.52, 0.8) * (1 - 0.16 * lean), f))


def crown(P):
    d = np.full(len(P), 99.0)
    for c, r, f in spheres:
        near = np.linalg.norm(P - c, axis=1) - r
        d = smin(d, near, 0.24)
    return d + 0.035 * noise(P, 2.6, 5)


P, F = isosurface(crown, MID - 6.7, MID + 6.7, 0.2, relax=5, target=12600)
crown_ = Part('florets', P, F)

lean = A(0.25, 0, -0.2)
fork = A(0, FORK, 0) + lean
trunk = curve([A(0, -0.5, 0), A(0, 3, 0) + lean * 0.3, fork + A(0, 0.4, 0)], 14)
branches = []
for c, r in florets[:7]:
    out = (c - fork) * A(1, 0, 1)
    out = unit(out) if np.linalg.norm(out) > 0.5 else A(0.2, 0, 0.1)
    root = fork + out * 0.4 + A(0, -1.0, 0)
    into = c * 0.88 + MID * 0.12 + A(0, -r * 0.3, 0)
    branches.append(curve([root, root + out * 1.15 + A(0, (into[1] - root[1]) * 0.42, 0), into], 8))
scars = []
for k, (a, h) in enumerate([(0.4, 1.4), (2.2, 2.5), (3.9, 3.4), (5.3, 4.4)]):
    out = A(math.cos(a), 0, math.sin(a))
    root = A(0, h, 0) + lean * h / FORK + out * 1.05
    scars.append((root, root + out * 0.85 + A(0, 0.95, 0), out))


def chain(P, path, r0, r1):
    d = np.full(len(P), 99.0)
    n = len(path) - 1
    for k in range(n):
        t, far = segment(P, path[k], path[k + 1])
        d = np.minimum(d, far - (r0 + (r1 - r0) * (k + t) / n))
    return d


def stalk(P):
    a = np.arctan2(P[:, 2] - lean[2] * P[:, 1] / FORK, P[:, 0] - lean[0] * P[:, 1] / FORK)
    up = ss(0.2, 1.6, P[:, 1])
    rib = 0.09 * np.cos(7 * a + 0.4 * P[:, 1]) * up * ss(FORK + 1, FORK - 1, P[:, 1])
    d = chain(P, trunk, 1.58, 1.42) - rib - 0.12 * bump(P[:, 1], 0.2, 0.8)
    for b in branches:
        d = smin(d, chain(P, b, 0.74, 0.5), 0.5)
    for root, tip, out in scars:
        t, far = segment(P, root - out * 0.4, tip)
        d = smin(d, far - 0.42 * (1 - 0.72 * t), 0.35)
    # Cut straight across, the pith a little sunk inside its rim.
    r = np.hypot(P[:, 0], P[:, 2])
    return smax(d, -P[:, 1] + 0.12 * ss(1.35, 0.6, r) + 0.06 * P[:, 0], 0.22) + 0.03 * noise(P, 1.1, 8)


P, F = isosurface(stalk, A(-4.6, -0.7, -4.6), A(4.6, 12.6, 4.6), 0.2, relax=6, target=4300)
stalk_ = Part('stalk', P, F)

# One small leaf off the low side of the stalk, and lay the head down.
crown_top, foot = crown_.P, stalk_.P[stalk_.P[:, 1] < 2.2]
lo, hi = math.pi / 6, math.pi / 2
for _ in range(30):
    t = (lo + hi) / 2
    low = lambda Q: (Q[:, 0] * math.sin(t) + Q[:, 1] * math.cos(t)).min()
    lo, hi = (lo, t) if low(foot) > low(crown_top) else (t, hi)
lay = rotz(t)
for p in (crown_, stalk_):
    p.turn(lay)
table = min(crown_.P[:, 1].min(), stalk_.P[:, 1].min())
for p in (crown_, stalk_):
    p.move(A(0, -table, 0))
    p.P[:, 1] = smax(p.P[:, 1], np.full(len(p.P), 0.12), 0.25)
at = lambda *q: lay @ A(*q) + A(0, -table, 0)
root = at(-0.5, 2.6, 0.9)
spine = [root, root + A(-0.2, -0.2, 0.75), root + A(-0.9, -0.8, 1.8), root + A(-2.0, -1.3, 2.6), root + A(-3.0, -1.35, 3.0)]
spine = [A(q[0], max(q[1], 0.22), q[2]) for q in spine]
leaf_ = leaf('leaf', spine, 1.75, 16, 6, fold=0.35, petiole=0.02, widest=0.55, tip=1.0, quilt=0.04, veins=5, wave=0.06, seed=3)
leaf_.P[:, 1] = np.maximum(leaf_.P[:, 1], 0.1)
save('broccoli', [[crown_, stalk_, leaf_]])
