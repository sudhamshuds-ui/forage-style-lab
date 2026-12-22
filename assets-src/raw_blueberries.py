"""
A loose pile of 17 blueberries where the approved pile has them, two strays: each a slightly flattened
ball with its crown, five pointed sepals flaring out of a round crater.
Skin map: uv.x each berry's own mix, uv.y how far from its crown (0 its middle, 1 the far pole).
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from raw_kit import *

# Middle, the way the crown points, radius, mix.
BERRIES = [[0.51, 2.18, -0.12, 0.21, 0.84, 0.5, 0.71, 0.36], [0.52, 0.5, 1.37, -0.48, 0.85, 0.2, 0.67, 0.2], [1.21, 1.47, 0.96, 0.81, 0.59, -0.06, 0.74, 0.87], [-1.1, 0.55, -0.88, -0.3, 0.71, 0.64, 0.68, 0.94], [1.46, 0.65, -1.21, 0.02, 0.52, 0.85, 0.74, 0.56], [-0.36, 0.65, 0.25, -0.43, 0.46, 0.78, 0.73, 0.7], [-0.14, 1.59, 1.09, -0.01, 0.96, 0.27, 0.78, 0.39], [0.93, 0.56, 0.08, 0.48, 0.78, 0.4, 0.72, 0.53], [0.19, 0.57, -0.85, -0.78, 0.61, -0.13, 0.68, 0.3], [1.78, 1.61, -0.44, -0.19, 0.62, 0.76, 0.77, 0.93], [0.78, 1.73, -1.39, -0.69, 0.72, -0.07, 0.77, 0.9], [-0.4, 1.63, -0.72, -0.04, 0.55, 0.84, 0.67, 0.46], [2.32, 0.54, 0.45, 0.3, 0.94, -0.12, 0.76, 0.69], [-2.42, 0.44, 1.84, 0.07, 1.0, -0.01, 0.67, 0.88], [-1.41, 0.58, 1.14, 0.73, 0.67, -0.08, 0.7, 0.35], [-0.38, 0.67, 2.17, -0.78, 0.45, 0.43, 0.75, 0.91], [0.54, 0.65, -2.26, 0.48, 0.67, 0.56, 0.79, 0.09]]
rnd = np.random.default_rng(5)
ROWS, SEG = 21, 35


def berry(x, y, z, ax, ay, az, radius, mix):
    axis = unit(A(ax, ay, az))
    side = unit(np.cross(axis, A(0.31, 0.2, 1)))
    front = np.cross(side, axis)
    turn, lump, open_ = rnd.uniform(0, TAU), rnd.uniform(0, TAU), rnd.uniform(0.85, 1.15)
    half = radius * 0.8
    a = np.arange(SEG) * TAU / SEG
    rings, far = [], []
    # The five sepals: narrow points with round gaps between them.
    point = (0.5 + 0.5 * np.cos(5 * (a - turn))) ** 1.3
    # The crater's floor, its wall, the sepals' lip, then out over the berry.
    crown = [(0.1, -0.13), (0.2, -0.12), (0.27, -0.06)]
    for share, deep in crown:
        rings.append((radius * share * open_ * (0.95 + 0.05 * point), half * 0.93 + deep + 0.02 * point))
        far.append(share * 0.3)
    rings.append((radius * open_ * (0.29 + 0.13 * point), half * 0.96 + 0.015 + 0.13 * point))
    far.append(0.1)
    rings.append((radius * open_ * (0.33 + 0.17 * point), half * 0.955 + 0.0 + 0.115 * point))
    far.append(0.13)
    rings.append((radius * open_ * (0.36 + 0.1 * point), half * 0.93 - 0.01 + 0.03 * point))
    far.append(0.155)
    for th in np.linspace(0.56, math.pi, ROWS - len(rings) + 1)[:-1]:
        k = 1 + 0.03 * np.cos(2 * a + lump) + 0.015 * np.cos(3 * a + lump * 2)
        rings.append((radius * math.sin(th) ** 0.93 * k, np.full(SEG, half * math.cos(th) * (1.0 - 0.05 * bump(th, math.pi, 0.4)))))
        far.append(th / math.pi)
    c = A(x, y, z)
    at = lambda r, h: c + axis * np.broadcast_to(h, (SEG,))[:, None] + side * (r * np.cos(a))[:, None] + front * (r * np.sin(a))[:, None]
    P, F = loft([at(r, h) for r, h in rings], c + axis * (half * 0.93 - 0.135), c - axis * half * 0.96)
    uv = np.concatenate([np.stack([np.full(SEG, mix), np.full(SEG, f)], axis=1) for f in far] + [np.array([[mix, 0], [mix, 1]])])
    return Part('berry', P, F, uv)


berries = [berry(*b) for b in BERRIES]
# Each on the table or on those under it: whatever hangs a hair above the table is set down.
for b in berries:
    low = b.P[:, 1].min()
    if low < 0.14:
        b.move(A(0, -low, 0))
save('blueberries', [[merge(berries)]])
