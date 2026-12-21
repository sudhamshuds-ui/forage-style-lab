"""One apple: broad uneven shoulders, a deep stem bowl, a narrow foot on five soft bumps, a woody stem with a knob, one leaf."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from raw_kit import *

OUTLINE = [(0, 0.95), (0.5, 0.72), (1.0, 0.16), (1.55, 0.0), (2.4, 0.42), (3.3, 1.9), (3.88, 3.7), (4.02, 5.1), (3.72, 6.6), (2.95, 7.58), (2.0, 7.8), (1.15, 7.42), (0.55, 6.75), (0, 6.45)]


def shape(P, v, a):
    low, high = ss(0.45, 0.12, v), ss(0.55, 0.85, v)
    five = np.cos(5 * a + 0.4)
    edge = np.sin(np.pi * v) ** 0.5
    P = round_scale(P, 1 + 0.045 * five * low * edge + 0.022 * np.cos(5 * a + 0.9) * high * edge + 0.02 * np.cos(2 * a + 0.6) * edge)
    # The foot stands on its five bumps; the shoulders roll, one side higher.
    P[:, 1] += -0.13 * five * bump(v, 0.13, 0.07) + (0.16 * np.cos(a - 2.4) + 0.07 * np.cos(3 * a + 1)) * bump(v, 0.8, 0.13)
    P = P + 0.07 * fbm(P, 0.28, 3)[:, None] * unit(P - A(0, 3.8, 0)) * edge[:, None]
    P[:, 0] += 0.03 * (P[:, 1] - 3.8)
    return P


skin = body('skin', OUTLINE, 46, 48, shape)
foot = A(0.08, 6.5, 0)
stem = tube('stem', [foot + A(0.02, -0.12, 0), foot + A(-0.02, 1.1, 0.06), foot + A(-0.3, 2.2, 0.3), foot + A(-1.0, 3.2, 0.85)], lambda t: 0.135 + 0.06 * ss(0.2, 0, t) + 0.085 * ss(0.84, 1, t), 14, 8, lambda t, a: 1 + 0.07 * np.cos(3 * a + t * 3))
blade = leaf('leaf', [foot + A(0.05, 0.55, 0.0), foot + A(0.75, 1.35, 0.18), foot + A(1.9, 1.85, 0.55), foot + A(3.2, 1.7, 1.05), foot + A(4.2, 1.05, 1.45)], 2.25, 22, 8, fold=0.34, petiole=0.16, twist=0.45, quilt=0.045, teeth=0.05, wave=0.035, seed=2)
save('apple', [[skin, stem, blade]])
