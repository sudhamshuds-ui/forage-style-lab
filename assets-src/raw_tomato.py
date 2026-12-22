"""
One ripe tomato: squat, full shoulders folding into the stem bowl in soft pleats, a star calyx with five
long sepals that arch over the shoulder and curl, a thick green stem with its knuckle, snapped at the end.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from raw_kit import *

OUTLINE = [(0, 0.12), (0.5, 0.05), (1.2, 0.0), (2.2, 0.35), (3.2, 1.4), (3.76, 2.85), (3.78, 4.1), (3.42, 5.4), (2.65, 6.35), (1.85, 6.72), (1.2, 6.62), (0.7, 6.2), (0.3, 5.95), (0, 5.9)]
BUMPS = [0.4, 1.75, 2.85, 4.15, 5.45]


def shape(P, v, a):
    edge = np.sin(np.pi * v) ** 0.5
    # Five shoulders of uneven width with a soft pleat between them, fading out by the belly.
    pleat = sum(np.exp(-((wrap(a - b) / 0.2) ** 2)) * d for b, d in zip(BUMPS, (1, 0.6, 0.9, 0.5, 0.8)))
    up = ss(0.4, 0.82, v) * ss(1, 0.9, v)
    P = round_scale(P, 1 - 0.055 * pleat * up + 0.018 * edge * np.cos(2 * a + 0.5) + 0.015 * edge * np.cos(3 * a + 1))
    P[:, 1] += -0.22 * pleat * bump(v, 0.8, 0.12) + 0.12 * np.cos(a - 1.2) * bump(v, 0.8, 0.15) + 0.07 * np.cos(3 * a) * bump(v, 0.12, 0.08)
    return P + 0.06 * fbm(P, 0.3, 17)[:, None] * unit(P - A(0, 3.3, 0)) * edge[:, None]


skin = height_map(body('skin_glow', OUTLINE, 42, 60, shape))
top = A(0, 5.95, 0)


def star_shape(P, v, a):
    reach = np.hypot(P[:, 0], P[:, 2]) / 1.05
    P = round_scale(P, 0.62 + 0.38 * np.cos(5 * a - 0.4) * ss(0.2, 0.9, reach))
    P[:, 1] += 0.16 * reach ** 2
    return P


star = body('star', [(0, -0.12), (0.5, -0.1), (0.98, -0.01), (1.05, 0.03), (0.95, 0.09), (0.5, 0.15), (0, 0.2)], 12, 30, star_shape).move(top + A(0, 0.06, 0))
sepals = []
for i, (reach, arch, curl) in enumerate([(3.0, 0.95, 0.9), (2.7, 1.15, -0.5), (3.3, 1.0, -0.9), (2.5, 1.25, 1.0), (3.0, 1.05, -0.3)]):
    t = 0.08 + i * TAU / 5 + (0.12, -0.15, 0.1, -0.05, 0.14)[i]
    d, s = A(math.cos(t), 0, math.sin(t)), A(-math.sin(t), 0, math.cos(t))
    sepals.append(leaf('calyx', [top + d * 0.3 + A(0, 0.16, 0), top + d * 1.1 + A(0, 0.55 + arch * 0.35, 0), top + d * 1.95 + s * 0.15 + A(0, 0.35 + arch * 0.6, 0), top + d * (reach - 0.35) + s * 0.3 + A(0, 0.35 + arch * 0.4 + curl * 0.12, 0), top + d * reach + s * 0.42 + A(0, -0.05 + arch * 0.2 + curl * 0.75, 0)], 0.66, 20, 4, fold=0.5, petiole=0.0, widest=0.3, tip=1.3, twist=0.9 * (1 if i % 2 else -1), quilt=0.0, wave=0.05, seed=i))
stem = tube('stem', [top + A(0, 0, 0), top + A(0.08, 0.7, 0.04), top + A(0.2, 1.15, 0.12), top + A(0.62, 1.75, 0.3)], lambda t: 0.21 + 0.16 * ss(0.22, 0, t) + 0.09 * np.exp(-(((t - 0.52) / 0.1) ** 2)) + 0.04 * ss(0.85, 1, t), 18, 10, lambda t, a: 1 + 0.06 * np.cos(5 * a), blunt=0.35)
save('tomato', [[skin, merge(sepals), star, stem]])
