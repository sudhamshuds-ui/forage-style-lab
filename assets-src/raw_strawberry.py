"""
One strawberry lying on its side, three members: a heart with full uneven shoulders and a bent tip, a
ragged double ruff of sepals (some flat on the shoulder, some curling back), a thin wiry stem.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from raw_kit import *


def berry(seed, long, wide, bend, blunt):
    rnd = np.random.default_rng(seed)
    w = wide / 2
    outline = [(0, 0), (0.2 + blunt * 0.2, 0.03), (0.5 * w + blunt * 0.1, 0.34), (0.79 * w, 1.05), (0.97 * w, 1.85), (1.0 * w, 2.5), (0.88 * w, 3.02), (0.6 * w, 3.36), (0.36 * w, 3.42), (0.17 * w, 3.3), (0, 3.24)]
    outline = [(r, y * long / 3.4) for r, y in outline]
    turn = rnd.uniform(0, TAU, 4)

    def shape(P, v, a):
        edge = np.sin(np.pi * v) ** 0.5
        k = 1 + edge * (0.065 * np.sin(3 * a + turn[0] + 2 * v) + 0.05 * np.cos(2 * (a - turn[1])) + 0.07 * np.cos(a - turn[2]) * ss(0.3, 0.8, v)) + 0.04 * np.cos(5 * a + turn[3]) * bump(v, 0.8, 0.12)
        P = round_scale(P, k)
        down = ss(1.7, 0, P[:, 1])
        P[:, 0] += bend[0] * down
        P[:, 2] += bend[1] * down
        return P + 0.05 * fbm(P, 0.8, seed)[:, None] * unit(P - A(0, 1.9, 0)) * edge[:, None]

    body_ = body('berry_glow', outline, 26, 32, shape)
    top = A(0, 3.24 * long / 3.4, 0)
    sepals = []
    count = 9
    for i in range(count):
        t = i / count * TAU + rnd.uniform(-0.18, 0.18)
        d = A(math.cos(t), 0, math.sin(t))
        reach = rnd.uniform(1.1, 1.55) * (1.0 if i % 2 else 0.86)
        curl = rnd.uniform(-0.18, 0.75) if i % 3 else rnd.uniform(0.55, 0.95)
        spine = [top + d * 0.05 + A(0, 0.03, 0), top + d * 0.42 + A(0, 0.23, 0), top + d * reach * 0.62 + A(0, 0.2 + 0.05 * curl, 0), top + d * reach * 0.9 + A(0, 0.0 + 0.5 * curl, 0), top + d * (reach - 0.22 * max(0, curl)) + A(0, -0.22 + 1.05 * curl, 0)]
        sepals.append(leaf('calyx', spine, rnd.uniform(0.44, 0.6), 9, 4, fold=0.4, petiole=0.0, widest=0.4, tip=1.5, twist=rnd.uniform(-0.6, 0.6), quilt=0.0, wave=0.06, seed=seed + i))
    stem = tube('stem', [top + A(0, -0.08, 0), top + A(0.08, 0.35, 0.02), top + A(0.36, 0.72, 0.08), top + A(0.8, 0.95, 0.12)], lambda t: 0.05 + 0.04 * ss(0.3, 0, t) + 0.02 * ss(0.85, 1, t), 9, 6)
    parts = [body_, merge(sepals), stem]
    # Laid down: the calyx to the left and lifted a little, the berry resting along its side.
    for p in parts:
        p.turn(rotz(math.pi / 2 - 0.32))
    body_.P = rested(body_.P, 0.07)
    return parts


save('strawberry', [berry(3, 3.45, 3.0, (0.12, -0.08), 0.4), berry(8, 3.6, 2.85, (-0.2, 0.12), 0.1), berry(14, 3.25, 3.1, (0.05, 0.2), 0.8)])
