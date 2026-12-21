"""
A peach, two members: a deep stem bowl, the cleft running from it right down the side to a small soft
point, a full cheek each side (one fuller), and one long folded leaf.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from raw_kit import *

OUTLINE = [(0, 0.02), (0.5, 0.0), (1.2, 0.12), (2.2, 0.75), (3.1, 2.0), (3.5, 3.4), (3.36, 4.8), (2.75, 6.0), (1.9, 6.65), (1.15, 6.6), (0.6, 6.15), (0.25, 5.8), (0, 5.72)]


def peach(seed, turn, length, squash, blade_seed):
    def shape(P, v, a):
        s = wrap(a)
        edge = np.sin(np.pi * v) ** 0.5
        along = ss(0.02, 0.26, v) * (0.6 + 0.4 * ss(0.35, 0.8, v)) * ss(1.0, 0.9, v)
        crease = np.exp(-((s / 0.13) ** 2)) * 0.6 + np.exp(-((s / 0.3) ** 2)) * 0.4
        k = 1 - 0.15 * crease * along + (0.075 * bump(s, 0.62, 0.45) + 0.05 * bump(s, -0.6, 0.42)) * along
        k = k + edge * (0.018 * np.cos(2 * a + seed) + 0.012 * np.cos(3 * a + seed * 2 + 2 * v))
        P = round_scale(P, k)
        # The cleft cuts through the bowl's rim; the shoulders stand at two heights.
        P[:, 1] -= 0.38 * crease * bump(v, 0.78, 0.13)
        P[:, 1] += 0.13 * np.sin(a + 0.3) * bump(v, 0.8, 0.14)
        P = P + 0.06 * fbm(P, 0.32, 20 + seed)[:, None] * unit(P - A(0, 3.3, 0)) * edge[:, None]
        P[:, 1] *= squash
        return P

    skin = height_map(body('skin_glow', OUTLINE, 42, 56, shape))
    skin.P = rested(skin.P, 0.1)
    top = A(0, 5.74 * squash, 0)
    d = A(math.cos(turn), 0, math.sin(turn))
    side = A(-d[2], 0, d[0])
    stem = tube('stem', [top + A(0, -0.08, 0), top + A(0.03, 0.35, 0.02), top + d * -0.12 + A(0, 0.95, 0)], lambda t: 0.16 + 0.1 * ss(0.4, 0, t) + 0.05 * ss(0.75, 1, t), 8, 8)
    blade = leaf('leaf', [top + d * 0.05 + A(0, 0.7, 0), top + d * 0.95 + A(0, 1.35, 0), top + d * 2.5 + side * 0.15 + A(0, 1.6, 0), top + d * (length * 0.7) + side * 0.35 + A(0, 0.85, 0), top + d * length + side * 0.7 + A(0, -0.6, 0)], 1.75, 24, 8, fold=0.42, petiole=0.1, widest=0.45, tip=1.5, twist=0.5 * (1 if blade_seed % 2 else -1), quilt=0.045, veins=10, teeth=0.035, wave=0.07, seed=blade_seed)
    return [skin, stem, blade]


save('peach', [peach(1, 2.55, 5.0, 1.0, 1), peach(4, 3.7, 5.4, 0.97, 2)])
