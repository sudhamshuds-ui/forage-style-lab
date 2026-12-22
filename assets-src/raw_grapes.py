"""
A bunch of red grapes on its side: 25 plump oval berries where the approved bunch has them, each on
its own flared stalk, a knuckled woody stem running through and curling up off the table where it was cut.
Skin map: uv.x each berry's own mix (one value per berry), uv.y along it, 0 at its stalk.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from raw_kit import *

# Middle, long axis (stalk to far end), half length, radius, mix; in cm.
BERRIES = [[-4.35, 1.03, 1.14, 0.43, -0.43, 0.79, 1.23, 1.16, 0.76], [-4.67, 1.17, -1.56, 0.09, -0.47, -0.88, 1.22, 1.13, 0.12], [-5.24, 3.42, -0.44, -0.9, 0.3, -0.32, 1.2, 1.22, 0.87], [-3.3, 2.5, -1.32, 0.33, -0.03, -0.94, 1.2, 1.13, 0.72], [-4.02, 2.86, 2.35, -0.78, 0.19, 0.6, 1.24, 1.19, 0.81], [-2.3, 1.34, 2.41, -0.06, -0.71, 0.7, 1.24, 1.17, 0.71], [-1.82, 3.55, 2.65, 0.31, 0.44, 0.84, 1.32, 1.04, 0.39], [-1.71, 1.2, -2.02, -0.23, -0.42, -0.88, 1.22, 1.05, 0.77], [0.02, 1.02, -0.59, 0.78, -0.53, -0.32, 1.2, 1.12, 0.99], [-2.38, 1.22, 0.24, -0.7, -0.69, 0.19, 1.25, 1.14, 0.25], [-0.21, 3.57, 1.26, 0.13, 0.14, 0.98, 1.21, 1.16, 0.75], [-1.7, 3.99, -0.56, -0.92, 0.18, -0.36, 1.23, 1.17, 0.32], [-0.2, 2.85, -2.19, 0.05, -0.45, -0.89, 1.34, 1.17, 0.55], [1.99, 1.2, 0.06, 0.36, -0.79, -0.49, 1.28, 0.99, 0.79], [2.61, 1.38, 2.16, 0.6, -0.6, 0.53, 1.3, 1.0, 0.36], [1.03, 2.69, 2.97, -0.14, -0.0, 0.99, 1.28, 1.03, 0.86], [0.24, 1.15, 1.56, -0.63, -0.75, 0.2, 1.22, 1.21, 0.14], [1.54, 1.82, -1.89, -0.37, -0.78, -0.51, 1.22, 1.14, 0.89], [3.89, 1.65, -1.09, 0.6, -0.8, -0.03, 1.35, 1.2, 0.97], [3.34, 2.88, -2.95, 0.41, -0.12, -0.9, 1.35, 1.01, 0.85], [4.2, 3.98, -0.93, 0.91, 0.4, -0.11, 1.33, 1.19, 0.56], [2.06, 4.12, 1.4, -0.83, -0.29, 0.48, 1.2, 1.11, 0.29], [1.71, 4.3, -1.07, -0.73, -0.16, -0.66, 1.34, 1.2, 0.03], [4.5, 5.15, 0.92, 0.83, 0.54, 0.15, 1.32, 1.2, 0.19], [4.04, 2.88, 1.39, 0.42, -0.8, 0.43, 1.33, 1.02, 0.72]]
STEM = [A(-5.08, 2.13, 0), A(-3.62, 2.36, 0.33), A(-2.49, 2.5, 0.45), A(-1.25, 2.67, 0.27), A(-0.3, 2.85, 0.15), A(1.23, 3.01, 0.11), A(2.24, 3.19, 0.07), A(3.4, 3.39, 0.17), A(4.3, 3.5, 0.16), A(5.35, 3.8, 0.1), A(6.15, 4.6, 0.0), A(6.45, 5.7, -0.1), A(6.2, 6.6, -0.2)]
# The side branches: where each leaves the stem, where it forks, how many berries it holds.
BRANCHES = [((-4.95, 2.14, 0.03), (-4.9, 1.83, 0.11), 2), ((-3.62, 2.36, 0.36), (-3.6, 2.64, 0.02), 2), ((-2.49, 2.5, 0.45), (-2.44, 2.68, 0.98), 3), ((-1.25, 2.67, 0.27), (-1.22, 2.12, -0.13), 3), ((-0.3, 2.85, 0.15), (-0.32, 3.55, -0.16), 3), ((1.23, 3.01, 0.11), (1.31, 2.7, 0.96), 4), ((2.24, 3.19, 0.07), (2.45, 3.16, -0.92), 4), ((3.4, 3.39, 0.17), (3.2, 4.42, 0.52), 4)]
rnd = np.random.default_rng(7)

grapes, stems = [], []
stems.append(tube('stem', STEM, lambda t: 0.075 + 0.075 * ss(0, 0.6, t) + 0.035 * ss(0.93, 1, t) + 0.03 * np.exp(-((((t * 9) % 1) - 0.5) / 0.16) ** 2), 46, 8, lambda t, a: 1 + 0.09 * np.sin(3 * a + t * 30)))
owner = [b for b, (_, _, n) in enumerate(BRANCHES) for _ in range(n)]
for start, fork, _ in BRANCHES:
    s, f = A(*start), A(*fork)
    stems.append(tube('stem', [s, (s + f) / 2 + A(0.03, 0.05, 0), f], lambda t: 0.075 + 0.03 * ss(0.3, 0, t) + 0.02 * ss(0.7, 1, t), 4, 6))
for k, (x, y, z, ax, ay, az, half, radius, mix) in enumerate(BERRIES):
    c, axis = A(x, y, z), unit(A(ax, ay, az))
    side = unit(np.cross(axis, A(0.3, 1, 0.2)))
    up = np.cross(side, axis)
    one, two, tip = rnd.uniform(0, TAU, 3)

    def place(v, a):
        # An oval a little fuller past its middle, a soft shoulder round the stalk, a tiny scar at the far end.
        t = -np.cos(np.pi * v)
        r = radius * np.sin(np.pi * v) ** 0.94 * (1 + 0.05 * t)
        r = r * (1 + 0.022 * np.cos(2 * a + one) + 0.015 * np.cos(3 * a + two + 2 * t))
        along = half * t + 0.12 * np.exp(-((r / 0.28) ** 2)) * (t < 0) - 0.07 * np.exp(-((r / 0.1) ** 2)) * (t > 0)
        return c + axis * along[:, None] + side * (r * np.cos(a))[:, None] + up * (r * np.sin(a))[:, None]

    g = spun('berry_glow', 15, 18, place, 0.0)
    n = len(g.P)
    along = ((g.P - c) @ axis + half) / (2 * half)
    g.uv = np.stack([np.full(n, mix), np.clip(along, 0, 1)], axis=1)
    grapes.append(g)
    fork = A(*BRANCHES[owner[k]][1])
    end = c - axis * (half - 0.1)
    way = end - axis * 0.3
    mid = (fork + way) / 2 + A(0, 0.06, 0)
    stems.append(tube('stem', [fork, mid, way, end], lambda t: 0.05 + 0.115 * ss(0.68, 0.98, t) ** 1.4, 9, 7, blunt=0.3))
save('grapes', [[merge(grapes), merge(stems)]])
