"""One orange: a slightly squashed ball with full shoulders, puckered round its star calyx, a snipped stem and one winged leaf."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from raw_kit import *

OUTLINE = [(0, 0.2), (0.35, 0.12), (0.9, 0.0), (1.8, 0.24), (2.9, 1.05), (3.72, 2.3), (4.0, 3.75), (3.75, 5.2), (2.95, 6.55), (1.95, 7.27), (1.1, 7.5), (0.55, 7.36), (0, 7.2)]


def shape(P, v, a):
    edge = np.sin(np.pi * v) ** 0.5
    pucker = bump(v, 0.92, 0.055)
    k = 1 + 0.015 * edge * np.cos(3 * a + 1) + 0.012 * edge * np.cos(2 * a) + 0.03 * pucker * np.cos(9 * a)
    P = round_scale(P, k)
    P[:, 1] += 0.05 * pucker * np.cos(9 * a + 0.3)
    return P + 0.06 * fbm(P, 0.3, 11)[:, None] * unit(P - A(0, 3.75, 0)) * edge[:, None]


peel = body('peel', OUTLINE, 42, 50, shape)
peel.P = rested(peel.P, 0.1)
top = A(0, 7.24, 0)


def star(P, v, a):
    # Five blunt lobes, each cupped and turned up a little at its tip.
    reach = np.hypot(P[:, 0], P[:, 2]) / 0.8
    P = round_scale(P, 0.72 + 0.28 * np.cos(5 * a + 0.5) * ss(0.2, 0.9, reach))
    P[:, 1] += 0.13 * reach ** 2 + 0.03 * np.cos(5 * a + 0.5) * reach
    return P


calyx = body('calyx', [(0, -0.12), (0.4, -0.11), (0.74, -0.02), (0.8, 0.03), (0.72, 0.09), (0.4, 0.13), (0, 0.15)], 12, 30, star).move(top + A(0, 0.03, 0))
stem = tube('stem', [top + A(0, 0, 0), top + A(-0.03, 0.32, 0.02), top + A(-0.12, 0.72, 0.05)], lambda t: 0.13 + 0.09 * ss(0.35, 0, t) + 0.02 * ss(0.8, 1, t), 8, 9)
blade = leaf('leaf', [top + A(-0.08, 0.48, 0.03), top + A(-0.7, 0.95, 0.2), top + A(-1.7, 1.45, 0.55), top + A(-2.8, 1.5, 0.95), top + A(-3.7, 1.1, 1.25)], 1.85, 20, 8, fold=0.36, petiole=0.17, twist=0.4, quilt=0.03, veins=8, wave=0.02, seed=5)
save('orange', [[peel, calyx, stem, blade]])
