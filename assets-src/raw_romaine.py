"""
A romaine heart lying on its side, cut base to the front: a dense core, five heart leaves closing over
the top, six between, seven outside. Every leaf is separate, wrapped round the head and overlapping the
next like shingles: a broad pale rib standing proud, puckered green blade, ruffled top that opens out.
Skin map: uv.x how pale (rib and base), uv.y how green; on the cut face uv.x -2, uv.y out from its middle.
own: the leaf's layer and number, crevice, how near its edge. leaf: along, across.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from raw_kit import *

LONG, SQUASH = 26.0, 0.86
rnd = np.random.default_rng(9)


def R(x):
    t = np.clip(np.asarray(x, dtype=float) / LONG, 0, 1)
    return 2.15 + 1.45 * ss(0, 0.4, t) + 0.75 * ss(0.3, 0.72, t) - 1.0 * ss(0.78, 1.04, t)


def on(x, angle, r):
    return np.stack([x, R(x) * SQUASH + np.cos(angle) * SQUASH * r, np.sin(angle) * r], axis=1)


def maps(u, c, id, crevice=0.0):
    e = np.abs(c)
    rib = 0.34 - 0.27 * ss(0, 0.6, u)
    pale = np.maximum(1 - ss(rib * 0.55, rib * 1.35, e), 1 - ss(0.05, 0.24, u))
    n = len(u)
    return dict(uv=np.stack([pale, ss(0.1, 0.5, u)], axis=1), own=np.stack([np.full(n, id), np.broadcast_to(crevice, n), ss(0.7, 1, e)], axis=1), leaf=np.stack([np.clip(u, 0.001, 1), c], axis=1))


parts = []
# The core: solid at the cut, then hidden under the leaves; its flank fluted where the leaf bases join.
SEG = 40
a = np.arange(SEG) * TAU / SEG
flute = 1 + 0.035 * np.cos(9 * a + 0.5) + 0.02 * np.cos(4 * a + 2)
xs = [0.52, 0.62, 0.85, 1.3, 2.2, 3.6, 6, 10, 15, 19, 21.5, 23, 23.8]
share = [0.82, 0.88, 0.93, 0.955, 0.93, 0.86, 0.78, 0.76, 0.76, 0.72, 0.6, 0.38, 0.15]
rings = [on(np.full(SEG, x), a, R(x) * k * flute) for x, k in zip(xs, share)]
P, F = loft(rings, False, True)
core = Part('head', P, F)
u = np.clip(core.P[:, 0] / LONG, 0, 1)
m = maps(u, np.zeros(len(u)), 0.2, 0.0)
core.uv, core.own, core.leaf = np.stack([1 - ss(0.2, 0.5, u), ss(0.18, 0.7, u)], axis=1), m['own'], np.zeros((len(u), 2))
core.own[:, 1] = ss(0.3, 0.6, u) * 0.5
# The cut: a clean face, a hair sunk in the middle.
face = [on(np.full(SEG, 0.52), a, R(0.52) * 0.82 * flute)]
face += [on(np.full(SEG, 0.5 + d), a, R(0.52) * 0.82 * k * (1 + (flute - 1) * k)) for k, d in ((0.93, -0.03), (0.75, 0.0), (0.5, 0.05), (0.25, 0.09))]
P, F = loft(face, False, True)
cut = Part('head', P, [f[::-1] for f in F])
q = cut.P - A(0, R(0.5) * SQUASH, 0)
out = np.hypot(q[:, 1] / SQUASH, q[:, 2])
cut.uv = np.stack([np.full(len(out), -2.0), np.minimum(1, out / out[:SEG].mean())], axis=1)
cut.own = np.stack([(np.arctan2(q[:, 2], q[:, 1] / SQUASH) / TAU + 1) % 1, np.zeros(len(out)), np.zeros(len(out))], axis=1)
cut.leaf = np.zeros((len(out), 2))
parts.append(merge([core, cut]))

# count, first x, last x, span (half angle as a share of an even split), inset, opening at the top, layer
LAYERS = [(5, 6.0, 26.2, 1.9, 0.66, -1.5, 0), (6, 1.0, 26.0, 1.85, 0.36, -0.1, 1), (7, 0.75, 24.6, 1.85, 0.02, 0.55, 2)]
for count, x0, x1, span, inset, open_, layer in LAYERS:
    start = rnd.uniform(0, TAU)
    for i in range(count):
        middle = start + i * TAU / count + rnd.uniform(-0.09, 0.09)
        first = x0 + rnd.uniform(0, 0.7)
        last = x1 + (rnd.uniform(-3.0, 1.6) if layer == 2 else rnd.uniform(-1.2, 0.5))
        width = math.pi / count * span * rnd.uniform(0.95, 1.08)
        turn, turn2, waves, veins = rnd.uniform(0, TAU), rnd.uniform(0, TAU), rnd.uniform(3.0, 4.2), rnd.uniform(9, 11)
        ruffle, wide_open = rnd.uniform(0.3, 0.46), open_ * rnd.uniform(0.75, 1.2)

        def mid(u, c):
            x = first + u * (last - first)
            e = np.abs(c)
            tip = np.where(u > 0.6, np.maximum(0, 1 - ((u - 0.6) / 0.4) ** 2.2) ** 0.55, 1)
            half = width * (0.88 + 0.12 * ss(0, 0.55, u)) * tip * (1 + 0.035 * np.sin(u * 21 + turn) * ss(0.4, 0.8, u)) + 0.02
            up = ss(0.28, 0.6, u) * ss(1.0, 0.9, u)
            r = R(np.minimum(x, LONG)) - 0.38 - inset + 0.2 * c * (0.2 + 0.8 * ss(0.1, 0.45, u))
            r = r - 0.8 * (1 - ss(0, 0.13, u)) * (layer > 0) - 0.6 * (1 - ss(0, 0.2, u)) * (layer == 0)
            # The rib stands proud, broad at the foot; the blade puckers between its side veins.
            r = r + 0.13 * np.exp(-((c / (0.36 - 0.24 * u)) ** 2)) * (1 - 0.6 * u) * ss(0, 0.12, u)
            r = r + 0.14 * up * np.abs(np.sin(np.pi * (u * veins - e * 1.6 + (c > 0) * 0.5))) ** 0.8 * np.sin(np.pi * np.clip(e * 1.05 - 0.05, 0, 1)) ** 0.8
            r = r + ruffle * ss(0.35, 0.75, u) * e ** 1.7 * np.sin(waves * TAU * u + turn + (c > 0) * turn2)
            # The very top: outside leaves open, the heart folds over the end.
            r = r + wide_open * ss(0.6, 1, u) ** 1.7 * (0.6 + 0.4 * e if layer else 1.0) + 0.18 * ss(0.8, 1, u) * np.sin(5 * c + turn) * (layer > 0)
            return on(x, middle + c * half, r)

        def thick(u, c):
            return (0.09 + 0.15 * np.exp(-((c / 0.35) ** 2)) * (1 - 0.8 * u)) * (1 - 0.35 * ss(0.8, 1, u))

        us = 1 - (1 - np.linspace(0, 1, 38 if layer == 2 else 32)) ** 1.25
        l = thick_leaf('head', us, 20 if layer == 2 else 16, mid, thick)
        id = (layer + rnd.uniform(0.12, 0.88)) / 3
        under = 0.25 * ss(0.4, 0.7, np.clip(l.u, 0, 1)) * ss(0.55, 1, np.abs(l.c)) * (layer < 2)
        for k, v in maps(np.clip(l.u, 0, 1), l.c, id, under).items():
            setattr(l, k, v)
        parts.append(l)
head = merge(parts)
head.P[:, 1] = smax(head.P[:, 1] - 0.0, np.full(len(head.P), 0.05), 0.4)
save('romaine', [[head]], 900)
