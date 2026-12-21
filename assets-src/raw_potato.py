"""
Two potatoes, each its own: a lopsided oblong lying on its side, one end fuller, broad soft lumps, a
shallow waist, a few eyes: small pits each under its own curved brow.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from raw_kit import *


def potato(seed, fuller, waist, bend, eyes):
    rnd = np.random.default_rng(seed)
    ph = rnd.uniform(0, TAU, 5)
    t = np.sin(np.linspace(-1, 1, 41) * np.pi / 2)
    line = [(2.95 * max(0, 1 - abs(x) ** 2.5) ** (1 / 2.5) * (1 + fuller * x) * (1 - 0.07 * math.exp(-(((x - waist) / 0.32) ** 2))), 5 * x) for x in t]

    def shape(P, v, a):
        u = P[:, 1] / 5
        edge = np.sin(np.pi * v) ** 0.5
        k = 1 + edge * (0.06 * np.sin(2 * a + ph[0] + u * 1.2) + 0.045 * np.sin(3 * a + ph[1] - 2 * u) + 0.02 * np.sin(5 * a + ph[2] + 3 * u))
        P = round_scale(P, k)
        P[:, 2] *= 1.17
        P[:, 0] += bend * (1 - u * u)
        P = P + 0.16 * fbm(P, 0.34, seed)[:, None] * unit(P * A(1, 0.5, 1)) * edge[:, None]
        n = unit(P * A(1, 0.35, 1))
        for at, turn, size, way in eyes:
            c = A(math.cos(turn), 0, math.sin(turn))
            r = P @ c
            near = r > 0
            q = P - c * r[:, None] - A(0, at * 5, 0)
            along, across = q[:, 1], q @ A(-c[2], 0, c[0])
            x = along * math.cos(way) + across * math.sin(way)
            y = -along * math.sin(way) + across * math.cos(way)
            pit = np.exp(-(((x / (size * 1.25)) ** 2 + (y / (size * 0.62)) ** 2)))
            brow = np.exp(-(((y - size * 0.95 + 0.35 * x * x / size) / (size * 0.42)) ** 2 + (x / (size * 1.5)) ** 2))
            P = P + n * ((-0.34 * pit + 0.17 * brow) * size * 1.6 * near)[:, None]
        return P

    skin = body('skin', line, 52, 60, shape)
    skin.turn(rotz(-math.pi / 2))
    skin.P = rested(skin.P, 0.16)
    return [height_map(skin)]


A_EYES = [(0.45, 2.75, 0.42, 0.3), (-0.35, 2.3, 0.36, -0.4), (0.05, 3.7, 0.4, 0.1), (-0.62, 3.4, 0.34, 0.6), (0.62, 1.7, 0.36, -0.2), (0.0, 1.4, 0.3, 0.2), (-0.2, 5.2, 0.4, 0)]
B_EYES = [(-0.5, 2.6, 0.42, -0.2), (0.3, 3.2, 0.38, 0.4), (0.62, 2.4, 0.34, 0), (-0.1, 1.8, 0.4, 0.3), (-0.3, 4.0, 0.34, -0.5), (0.2, 0.9, 0.36, 0.1), (0.55, 4.4, 0.36, 0.2)]
save('potato', [potato(5, 0.09, 0.15, -0.18, A_EYES), potato(17, -0.12, -0.2, 0.24, B_EYES)])
