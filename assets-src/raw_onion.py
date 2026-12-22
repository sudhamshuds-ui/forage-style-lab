"""
One red onion standing on its root end: a full globe, its skin drawn in fine pleats up into the neck,
the edge of a dry outer layer stepping down one side, the papery neck split into twisted strips that
curl over, a tuft of thin roots pressed out under it.
Skin map: uv.x height as a share (0 root, 1 the neck's top), uv.y 0 (nothing cut); own its upright frame.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from raw_kit import *

HEIGHT, HALF, WIDE, MIDDLE = 9.3, 4.65, 4.0, -1.3
rnd = np.random.default_rng(4)
sg = lambda: rnd.uniform(-1, 1)


def profile(x):
    if x <= MIDDLE:
        return WIDE * max(0, 1 - ((MIDDLE - x) / 3.4) ** 2.3) ** (1 / 2.3)
    s = min(1, (x - MIDDLE) / (HALF - MIDDLE))
    neck = 0.7 - 0.28 * s
    r = neck + (WIDE - neck) * max(0, 1 - s ** 2.2) ** 2.3
    return min(r, 0.42 * math.sqrt(max(0, 1 - ((x - HALF + 0.42) / 0.42) ** 2))) if x > HALF - 0.42 else r


low = MIDDLE - 3.4
xs = low + (HALF - low) * (0.5 - 0.5 * np.cos(np.pi * np.linspace(0, 1, 90)))
line = [(profile(x), x) for x in xs]


def shape(P, v, a):
    edge = np.sin(np.pi * v) ** 0.5
    y = P[:, 1]
    up = ss(-0.5, 3.2, y)
    k = 1 + edge * (0.022 * np.cos(2 * a + 0.4) + 0.014 * np.cos(3 * a + 1.3)) + 0.012 * np.sin(5 * a + 1.3) * edge
    # Pleats: broad and faint on the globe, gathered and deep where the skin pulls into the neck.
    pleat = np.abs(np.sin(a * 7 + 0.35 * np.sin(3 * a) + 0.12 * y)) ** 0.7
    k = k + (0.012 * edge + 0.06 * up * ss(4.6, 3.4, y)) * (pleat - 0.6)
    # The edge of the last dry layer, wandering from root to neck: the skin past it lies a step lower.
    s = wrap(a - 1.0 - 0.16 * np.sin(y * 0.9))
    k = k - 0.016 * edge * ss(-0.05, 0.05, s) * ss(1.6, 0.9, s)
    P = round_scale(P, k)
    # It leans a little as it narrows; the root plate is drawn in.
    P[:, 0] += 0.12 * ss(0.5, 4.6, y) ** 2 - 0.0
    P[:, 2] -= 0.22 * ss(0.5, 4.6, y) ** 2
    r = np.hypot(P[:, 0], P[:, 2])
    P[:, 1] += 0.3 * np.exp(-((r / 0.9) ** 2)) * (y < -2)
    return P


globe = body('bulb_glow', line, 48, 56, shape)
globe.uv = np.stack([(globe.P[:, 1] + HALF) / HEIGHT, np.zeros(len(globe.P))], axis=1)
globe.own = globe.P.copy()
globe.P = rested(globe.P, 0.14)
base = globe.P[:, 1].min()
top = A(0.12, HALF - 0.42, -0.22)
strips = []
for k in range(6):
    t = 1.1 + (k - 2.5) * 0.95 + sg() * 0.25
    d, long, over = A(math.cos(t), 0, math.sin(t)), rnd.uniform(1.15, 1.75), rnd.uniform(0.45, 1.05)
    pts = [top + d * 0.14 + A(0, -0.2, 0), top + d * 0.16 + A(0, long * 0.35, 0), top + d * (0.16 + over * 0.35) + A(0, long * 0.72, 0), top + d * (0.2 + over) + A(0, long * (0.95 - 0.35 * over), 0)]
    spin = sg() * 1.8
    strips.append(tube('tip', pts, lambda t: 0.27 * (1 - t) ** 0.75 + 0.02, 12, 9, lambda t, a, s=spin, k=k: 1 / np.hypot(np.cos(a + t * s + k), np.sin(a + t * s + k) / 0.3), blunt=0.25))
roots = []
for k in range(15):
    t = k / 15 * TAU + sg() * 0.2
    d, long = A(math.cos(t), 0, math.sin(t)), rnd.uniform(0.75, 1.5)
    s = A(-d[2], 0, d[0]) * sg() * 0.35
    y = base + 0.05
    roots.append(tube('roots', [d * 0.35 + A(0, y + 0.35, 0), d * 0.55 + A(0, y + 0.06, 0), d * (0.35 + long * 0.55) + s * 0.4 + A(0, y, 0), d * (0.35 + long) + s + A(0, y, 0)], lambda t: 0.055 - 0.035 * t, 7, 5))
save('onion', [[globe, merge(strips), merge(roots)]])
