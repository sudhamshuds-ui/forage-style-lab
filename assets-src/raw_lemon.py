"""One lemon on its side: a full belly, a drawn-out nipple with a collar groove at one end, a short neck with its stem button at the other."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from raw_kit import *

# The outline stands up along y (foot: the button end; top: the nipple), then is laid along x.
OUTLINE = [(0, 0.16), (0.2, 0.13), (0.34, 0.0), (0.5, 0.05), (0.62, 0.22), (0.82, 0.42), (1.35, 0.78), (2.0, 1.55), (2.42, 2.65), (2.5, 3.5), (2.36, 4.45), (1.9, 5.3), (1.3, 5.92), (0.88, 6.3), (0.66, 6.58), (0.5, 6.82), (0.28, 6.99), (0, 7.03)]


def shape(P, v, a):
    edge = np.sin(np.pi * v) ** 0.6
    # Soft ridges running into each neck, a rounded five-sided middle.
    necks = bump(v, 0.17, 0.09) + bump(v, 0.84, 0.09)
    k = 1 + 0.05 * necks * np.cos(5 * a + 0.7) + 0.02 * edge * np.cos(3 * a + 2 * v) + 0.018 * edge * np.cos(5 * a + 1.6)
    # The button: a small star scar.
    k = k + 0.12 * bump(v, 0.045, 0.02) * np.cos(6 * a)
    P = round_scale(P, k)
    P = P + 0.05 * fbm(P, 0.5, 5)[:, None] * unit(P - A(0, 3.5, 0)) * edge[:, None]
    bend = ((P[:, 1] - 3.5) / 3.5) ** 2
    P[:, 0] += 0.22 * bend
    P[:, 2] += 0.12 * bend
    return P


peel = body('peel', OUTLINE, 44, 46, shape)
peel.move(A(0, -3.5, 0)).turn(rotz(-math.pi / 2))
peel.P = rested(peel.P, 0.14)
save('lemon', [[peel]])
