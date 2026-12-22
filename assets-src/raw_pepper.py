"""
One orange bell pepper standing on its feet: four blocky lobes of uneven size, creases that deepen into
the shoulders and the feet, a deep well, a five-pointed green cap following the well, and a thick ridged
stem that hooks over to its cut end.
Skin map: uv.x height as a share, uv.y how deep in a crease (0 a lobe's middle, 1 a crease).
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from raw_kit import *

HEIGHT = 8.6
CREASES = [0.8, 2.3, 4.05, 5.6]
DEEP = [1.0, 0.8, 1.1, 0.85]
FULL = [0.02, -0.025, 0.03, -0.01]
SWELL = [0.35, 0.6, 0.45, 0.65]
OUTLINE = [(0, 0.95), (0.7, 0.72), (1.5, 0.28), (2.35, 0.0), (3.3, 0.35), (4.02, 1.5), (4.3, 3.0), (4.42, 4.6), (4.45, 6.0), (4.18, 7.25), (3.35, 8.1), (2.35, 8.3), (1.55, 7.98), (1.1, 7.35), (0.7, 6.95), (0, 6.85)]


def crease(a, y):
    turn = 0.05 * (y - 4) / 4
    near = np.stack([wrap(a - c - turn - 0.04 * np.sin(y * 0.8 + i)) for i, c in enumerate(CREASES)])
    return near


def shape(P, v, a):
    y = P[:, 1]
    near = crease(a, y)
    edge = np.sin(np.pi * v) ** 0.5
    line = sum(d * np.exp(-((n / 0.13) ** 2)) for n, d in zip(near, DEEP))
    valley = sum(d * np.exp(-((n / 0.36) ** 2)) for n, d in zip(near, DEEP))
    depth = 0.6 + 0.75 * ss(5.4, 7.9, y) + 0.8 * ss(2.6, 0.3, y)
    k = 1 - depth * (0.085 * line + 0.115 * valley) * edge
    mids = [(CREASES[i] + CREASES[(i + 1) % 4] + (TAU if i == 3 else 0)) / 2 for i in range(4)]
    w = np.stack([np.exp((np.cos(a - m) - 1) / 0.22) for m in mids])
    lobes = sum(wi * (1 + f + 0.03 * bump(y / HEIGHT, s, 0.25)) for wi, f, s in zip(w, FULL, SWELL)) / w.sum(axis=0)
    P = round_scale(P, k * lobes * 1.03)
    # The creases run over the shoulders into the well and lift off the table between the feet.
    r = np.hypot(P[:, 0], P[:, 2])
    P[:, 1] -= 0.55 * valley * bump(r, 2.5, 1.0) * (y > 6)
    P[:, 1] += 0.75 * valley * ss(4.2, 2.6, r) * (y < 2.6)
    height = sum(wi * h for wi, h in zip(w, (0.12, -0.1, 0.05, -0.14))) / w.sum(axis=0)
    P[:, 1] += height * (y > 6) * ss(1.2, 2.4, r)
    return P + 0.05 * fbm(P, 0.3, 8)[:, None] * unit(P - A(0, 4, 0)) * edge[:, None]


skin = body('body_glow', OUTLINE, 50, 88, shape)
lo = skin.P[:, 1].min()
ang = np.arctan2(skin.P[:, 2], skin.P[:, 0])
skin.uv = np.stack([(skin.P[:, 1] - lo) / HEIGHT, np.clip(sum(np.exp(-((n / 0.24) ** 2)) for n in crease(ang, skin.P[:, 1])), 0, 1)], axis=1)
skin.P = rested(skin.P, 0.08)
floor = skin.P[:, 1].min()
skin.move(A(0, -floor, 0))
well = 6.85 - floor


def cap(P, v, a):
    r = np.hypot(P[:, 0], P[:, 2])
    point = 0.5 + 0.5 * np.cos(5 * a - 0.6)
    P = round_scale(P, 0.72 + 0.28 * ss(0.2, 1, r / 1.5) * point ** 1.4 + 0.28 * (1 - ss(0.2, 1, r / 1.5)))
    r = np.hypot(P[:, 0], P[:, 2])
    # Lying on the well's wall, its points turned up a touch.
    P[:, 1] += 0.52 * (r / 1.2) ** 2.2
    return P


calyx = body('calyx', [(0, -0.2), (0.7, -0.16), (1.35, -0.06), (1.5, 0.05), (1.3, 0.14), (0.7, 0.22), (0, 0.3)], 14, 40, cap).move(A(0, well + 0.08, 0))
out = unit(A(-0.38, 0, 1))
base = A(0, well + 0.1, 0)
stem = tube('stem', [base, base + A(0, 1.15, 0) + out * 0.12, base + A(0, 2.15, 0) + out * 0.6, base + A(0, 2.62, 0) + out * 1.45, base + A(0, 2.5, 0) + out * 2.25], lambda t: 0.5 + 0.42 * ss(0.26, 0, t) + 0.05 * bump(t, 0.55, 0.12) + 0.1 * ss(0.8, 1, t), 22, 20, lambda t, a: 1 + (0.09 * np.cos(5 * a + 1.5 * t) + 0.03 * np.cos(3 * a)) * (1 - 0.4 * t), blunt=0.22)
save('pepper', [[skin, calyx, stem]])
