"""
A garlic bulb with two loose cloves in front. The bulb: nine cloves swelling under tight papery skin,
each its own size, pulled up into a dry pleated neck cut a little ragged and hollow at the top. The
cloves: curved wedges, a flat cut root end, two pressed inner faces, a dry pointed tip.
Skin map: uv.x height share (a clove: along it, 0 its root), uv.y 0 the bulb, 1 a clove; own its frame.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from raw_kit import *

rnd = np.random.default_rng(6)
sg = lambda: rnd.uniform(-1, 1)
OUTLINE = [(0, 0.14), (0.45, 0.08), (0.95, 0.0), (1.9, 0.28), (2.62, 1.05), (2.82, 1.95), (2.55, 2.85), (1.85, 3.55), (1.05, 4.05), (0.58, 4.5), (0.42, 5.0), (0.38, 5.6), (0.44, 6.08), (0.36, 6.18), (0.2, 6.0), (0, 5.9)]
COUNT = 9
edges = np.array([0.35 + (i + sg() * 0.2) * TAU / COUNT for i in range(COUNT)])
size = np.array([rnd.uniform(0.0, 0.075) for _ in range(COUNT)])


def shape(P, v, a):
    y = P[:, 1]
    on = ss(0.05, 0.8, y) * ss(4.3, 2.9, y)
    deep, full, total = 0, 0, 0
    for i in range(COUNT):
        nxt = edges[(i + 1) % COUNT] + (TAU if i == COUNT - 1 else 0)
        d = wrap(a - edges[i] - 0.12 * np.sin(y * 0.6))
        deep = deep + 0.13 * np.exp(-((d / 0.1) ** 2)) + 0.07 * np.exp(-((d / 0.24) ** 2))
        w = np.exp(-((wrap(a - (edges[i] + nxt) / 2) / 0.33) ** 2))
        full, total = full + w * size[i], total + w
    k = 1 + on * (0.035 + full / total - deep * (0.75 + 0.25 * bump(y, 2.6, 1.2)))
    # Papery pleats gathering up the shoulders into the neck.
    gather = ss(2.8, 4.4, y)
    k = k + 0.09 * gather * (np.abs(np.sin(5.5 * a + 0.5 * y)) ** 0.8 - 0.55)
    P = round_scale(P, k)
    up = ss(3.8, 6.2, y)
    P[:, 0] += 0.32 * up ** 1.5
    P[:, 2] += 0.16 * up ** 1.5
    P[:, 1] += (0.1 * np.sin(3 * a + 1) + 0.07 * np.sin(7 * a)) * ss(5.5, 6.1, y)
    return P


bulb = height_map(body('bulb', OUTLINE, 46, 72, shape), 0.0)
bulb.P = rested(bulb.P, 0.05)
bulb.move(A(-0.6, -bulb.P[:, 1].min(), -1.6))


def clove(long, fat, root, tip, seed):
    """Built along x, its back up and outward (+z), then laid with its root and tip where they go."""
    one, two = rnd.uniform(0, TAU, 2)

    def place(v, a):
        t = v
        r = fat * np.sin(np.pi * np.minimum(1, t) ** 0.66) ** 0.78 * (1 - 0.34 * t)
        r = np.maximum(r, fat * 0.42 * ss(0.0, 0.015, t) * ss(0.14, 0.02, t)) + 0.05 * ss(0.8, 0.95, t) * ss(1.0, 0.985, t)
        # Rounded back, two flat inner faces meeting in a soft ridge.
        c, s = np.cos(a), np.sin(a)
        d = np.maximum(np.maximum(0.93, 0.0 * c), 0)
        face = np.minimum(1.0, 0.7 / np.maximum(np.cos(a - np.pi * 1.25), 1e-3) * (np.cos(a - np.pi * 1.25) > 0) + 9 * (np.cos(a - np.pi * 1.25) <= 0))
        face2 = np.minimum(1.0, 0.78 / np.maximum(np.cos(a - np.pi * 1.68), 1e-3) * (np.cos(a - np.pi * 1.68) > 0) + 9 * (np.cos(a - np.pi * 1.68) <= 0))
        r = r * smin(face, face2, 0.12) * (1 + 0.02 * np.cos(3 * a + one)) * (d + 0.07)
        x = (t - 0.5) * long
        bow = 0.42 * (1 - (2 * t - 1) ** 2) * fat - 0.12 * ss(0.8, 1, t)
        return np.stack([x, r * c, r * s + bow], axis=1)

    g = spun('bulb', 20, 24, place, 0.5)
    g.P = g.P + 0.02 * fbm(g.P, 1.2, seed)[:, None] * A(0, 1, 1)
    g.uv = np.stack([np.clip(g.P[:, 0] / long + 0.5, 0, 1), np.ones(len(g.P))], axis=1)
    g.own = g.P.copy()
    g.turn(rotx(-0.5))
    g.P = rested(g.P, 0.06)
    d = tip - root
    g.turn(roty(-math.atan2(d[2], d[0])))
    mid = (root + tip) / 2
    ends = (g.P[np.argmin(g.uv[:, 0])] + g.P[np.argmax(g.uv[:, 0])]) / 2
    g.move(A(mid[0] - ends[0], -g.P[:, 1].min(), mid[2] - ends[2]))
    return g


cloves = [clove(3.5, 0.95, A(0.39, 0, 3.0), A(3.46, 0, 1.43), 3), clove(3.1, 0.86, A(-0.2, 0, 2.3), A(-2.85, 0, 3.8), 5)]
# (No clove may lie inside the bulb.)
save('garlic', [[merge([bulb, *cloves])]])
