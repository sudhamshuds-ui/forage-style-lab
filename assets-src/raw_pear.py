"""
One pear standing: the outline the user locked (a round belly low down, a rounder neck, the small
bulge between them), five faint ribs at the foot, a woody stem thickened at its end, two leaves.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from raw_kit import *

H, BELLY, NECK = 10.3, 3.6, 2.05


def radius(t):
    # (src/ingredients/forms/pear.ts: "Locked: do not smooth the waist, fill it in or reshape the belly".)
    belly = BELLY * np.sqrt(np.maximum(0, 1 - ((t - 0.32) / 0.335) ** 2))
    neck = NECK * np.sqrt(np.maximum(0, 1 - ((t - 0.74) / 0.262) ** 2))
    fill = (BELLY * (1 - t) + NECK * t) * 0.86 * ss(0.3, 0.5, t) * (1 - ss(0.62, 0.86, t))
    return np.maximum(np.maximum(belly, neck), fill) * np.sqrt(np.clip(t / 0.02, 0, 1)) * np.sqrt(np.clip((1 - t) / 0.02, 0, 1))


def place(v, a):
    r = radius(v)
    P = np.stack([r * np.cos(a), v * H, r * np.sin(a)], axis=1)
    edge = np.sin(np.pi * v) ** 0.5
    foot = bump(v, 0.05, 0.07)
    P = round_scale(P, 1 + 0.02 * edge * np.cos(2 * a + 0.8) + 0.014 * edge * np.cos(3 * a + 4 * v) + 0.04 * foot * np.cos(5 * a))
    r = np.hypot(P[:, 0], P[:, 2])
    # The dimple at the stem, and the calyx's under it.
    P[:, 1] -= 0.34 * np.exp(-((r / 0.62) ** 2)) * ss(0.6, 0.95, v)
    P[:, 1] += 0.3 * np.exp(-((r / 0.7) ** 2)) * ss(0.4, 0.05, v)
    P = P + 0.05 * fbm(P, 0.35, 8)[:, None] * unit(P - A(0, 4, 0)) * edge[:, None]
    P[:, 0] += 0.2 * ss(0.45, 1, v)
    P[:, 2] -= 0.1 * ss(0.5, 1, v)
    return P


skin = spun('skin_glow', 58, 46, place, 0.75)
skin.P = rested(skin.P, 0.16)
skin.P[:, 1] = (skin.P[:, 1] - skin.P[:, 1].min()) * (9.9 / np.ptp(skin.P[:, 1]))
height_map(skin)
top = A(0.2, 9.5, -0.1)
stem = tube('stem', [top + A(0, -0.1, 0), top + A(-0.03, 0.9, 0.04), top + A(-0.25, 1.9, 0.2), top + A(-0.75, 2.75, 0.5)], lambda t: 0.17 + 0.1 * ss(0.22, 0, t) + 0.12 * ss(0.82, 1, t), 14, 9, lambda t, a: 1 + 0.06 * np.cos(3 * a + 5 * t))
one = leaf('leaf', [top + A(-0.1, 1.45, 0.08), top + A(-0.8, 1.95, -0.25), top + A(-1.8, 2.15, -0.8), top + A(-2.8, 1.8, -1.4), top + A(-3.4, 1.15, -1.8)], 2.1, 18, 8, fold=0.36, petiole=0.18, twist=-0.35, quilt=0.035, teeth=0.03, seed=1)
two = leaf('leaf', [top + A(-0.2, 1.75, 0.14), top + A(0.35, 2.2, 0.75), top + A(1.05, 2.4, 1.6), top + A(1.7, 2.0, 2.5), top + A(2.0, 1.35, 3.1)], 2.0, 18, 8, fold=0.32, petiole=0.18, twist=0.45, quilt=0.035, teeth=0.03, seed=4)
save('pear', [[skin, stem, one, two]])
