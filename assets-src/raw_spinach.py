"""
A heap of baby spinach: 31 leaves dropped where the approved pile has them, each its own size and cut,
settling over the ones below. Every leaf is one closed skin from cut stem to tip: a round stem that
flattens into the midrib, a puckered blade, a rolling edge.
Skin map: uv.x -1 at the cut stem, 0 where the blade starts, 1 its tip; uv.y across, 0 to 1 on top,
1 to 2 underneath; own.x the leaf's number.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from raw_kit import *

# As they land: the blade's start, its tip, the stem's cut end (x, z each), its width, its number.
LEAVES = [[3.88, 0.38, 9.81, -0.31, 2.16, 0.7, 3.97, 0.58], [1.03, 4.07, 6.73, 5.69, -1.65, 3.45, 3.6, 0.72], [0.35, 2.86, 3.17, 8.03, -1.38, 0.02, 3.93, 0.05], [-1.85, 1.16, -4.43, 7.45, -0.74, -1.86, 3.98, 0.01], [-1.49, 0.37, -8.57, -0.47, 0.87, 0.54, 4.85, 0.81], [-1.19, -2.82, -8.4, -1.55, 1.07, -3.33, 3.96, 0.51], [0.16, -2.59, -3.01, -8.07, 1.04, -1.26, 3.37, 0.8], [2.88, -2.27, 4.1, -7.9, 2.62, -0.69, 3.16, 0.61], [3.26, -1.38, 7.48, -5.66, 1.39, 0.73, 3.08, 0.86], [0.51, -3.1, 5.9, -6.56, -0.53, -2.33, 4.02, 0.57], [-1.84, 1.17, -9.81, 1.3, 0.29, 1.04, 4.25, 0.89], [-1.4, -2.32, 4.53, -6.62, -3.64, -0.58, 3.99, 0.53], [-2.59, 1.47, -7.72, 2.22, -1.13, 1.14, 3.45, 0.65], [-3.51, 1.35, -8.27, -2.6, -0.99, 3.27, 3.41, 0.39], [-0.45, 2.62, -6.24, 2.83, 2.34, 2.41, 3.1, 0.88], [-1.11, -1.88, -8.63, -2.35, 0.18, -1.9, 4.84, 0.21], [-0.88, 1.64, -7.47, -0.56, 0.73, 2.09, 3.89, 0.77], [-1.16, -1.66, 2.54, -5.45, -2.51, -0.15, 3.57, 0.63], [0.22, 0.37, -4.79, 3.43, 1.85, -0.74, 3.25, 0.27], [2.22, -1.74, 6.39, 3.38, 0.03, -4.21, 3.69, 0.3], [-0.26, -0.95, -4.46, 2.91, 1.41, -2.67, 4.06, 0.31], [0.72, 0.84, 6.16, 1.01, -0.64, 0.89, 2.9, 0.58], [-1.44, 0.75, 6.0, 2.35, -3.35, 0.38, 4.36, 0.06], [-0.97, 1.89, 0.56, -5.3, -1.29, 3.91, 4.66, 0.72], [1.45, -1.93, 0.09, 5.86, 1.57, -3.14, 5.4, 0.79], [0.09, 2.81, -3.4, -4.75, 1.4, 5.4, 4.73, 0.98], [-0.17, 1.93, 4.89, -3.17, -1.86, 3.82, 3.9, 0.21], [0.12, -2.59, -1.35, 4.18, 0.4, -4.23, 4.47, 0.05], [1.64, -1.82, -2.72, 2.52, 3.35, -3.68, 3.61, 0.38], [-0.74, -0.18, 3.75, 2.5, -2.3, -1.01, 2.7, 0.53], [3.55, 1.93, -2.84, -2.72, 4.61, 2.6, 4.82, 0.87]]
rnd = np.random.default_rng(31)
pile, blades = Pile(), []
STEM, BLADE, AROUND = 7, 19, 16
for n, (bx, bz, tx, tz, sx, sz, width, id) in enumerate(LEAVES):
    base, tip, cut = A(bx, 0, bz), A(tx, 0, tz), A(sx, 0, sz)
    along = unit(tip - base)
    side = np.cross(along, A(0, 1, 0))
    long = np.linalg.norm(tip - base)
    bow = rnd.uniform(-0.09, 0.09) * long
    path = curve([cut, (cut + base) / 2 - along * 0.1, base, base + along * long * 0.35 + side * bow, base + along * long * 0.7 + side * bow * 0.9, tip], 200)
    s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))])
    joint = s[np.argmin(np.linalg.norm(path - base, axis=1))]
    way = unit(np.gradient(path, axis=0))
    spade = rnd.random() < 0.55
    cup, waves, turn, turn2 = rnd.uniform(0.08, 0.34), rnd.uniform(1.6, 3.2), rnd.uniform(0, TAU), rnd.uniform(0, TAU)
    ruffle, roll, twist = rnd.uniform(0.09, 0.24), (rnd.uniform(0.5, 1.0) if rnd.random() < 0.3 else 0), rnd.uniform(-0.3, 0.3)
    fold = rnd.uniform(0.55, 0.85) if rnd.random() < 0.22 else 0
    veins = rnd.uniform(4.5, 6)

    def mid(u, c):
        d = np.where(u < 0, (1 + u) * joint, joint + u * (s[-1] - joint))
        P = np.stack([np.interp(d, s, path[:, k]) for k in range(3)], axis=1)
        w = np.stack([np.interp(d, s, way[:, k]) for k in range(3)], axis=1)
        across = unit(np.cross(w, A(0, 1, 0)))
        b = np.clip(u, 0, 1)
        shape = np.sin(np.pi * b ** (1.18 if spade else 0.98)) ** (0.72 if spade else 0.6) * (0.35 + 0.65 * np.minimum(1, b / 0.28))
        half = np.maximum(width / 2 * shape, 0.15 * (1 - 0.75 * ss(0.85, 1, b)))
        e = np.abs(c)
        blade = ss(0.0, 0.2, b) * ss(1.0, 0.82, b)
        rise = (cup + fold) * e ** (1.5 - 0.4 * (fold > 0)) * blade
        rise = rise + ruffle * e ** 2.4 * blade * np.sin(waves * np.pi * b * 2 + turn + (c > 0) * turn2)
        # Puckered between its side veins, which run forward from the midrib.
        rise = rise + 0.13 * blade * np.abs(np.sin(np.pi * (b * veins - e * 1.1 + (c > 0) * 0.5))) ** 0.8 * np.sin(np.pi * np.clip(e, 0, 1)) ** 0.8
        rise = rise - 0.09 * blade * np.exp(-((e / 0.13) ** 2)) - roll * blade * np.maximum(0, c * np.sign(twist) - 0.6) ** 1.4
        rise = rise + 0.2 * np.sin(np.pi * b * 0.9) * (u > 0) - 0.12 * ss(0.8, 1, b)
        x, tw = c * half * (1 - 0.18 * (fold > 0) * blade), twist * b
        P = P + across * (x * np.cos(tw) - rise * np.sin(tw))[:, None]
        P[:, 1] += 0.24 + rise * np.cos(tw) + x * np.sin(tw)
        return P

    def thick(u, c):
        b = np.clip(u, 0, 1)
        return np.where(u < 0, 0.3, 0.06 + 0.2 * (1 - 0.75 * b) * np.exp(-((c / (0.16 + 0.8 * (1 - ss(0, 0.12, b)))) ** 2))) * (1 + 0.25 * ss(-0.9, -1, u))

    us = np.concatenate([np.linspace(-1, 0, STEM, endpoint=False), np.sin(np.linspace(0, 1, BLADE) * np.pi / 2) ** 1.15])
    leaf_ = thick_leaf('blade', us, AROUND, mid, thick)
    pile.settle(leaf_, 0.05, 8)
    over = (1 - leaf_.c) / 2
    leaf_.uv = np.stack([leaf_.u, np.where(leaf_.top >= -1e-9, over, np.minimum(1 + over, 1.95))], axis=1)
    leaf_.own = np.stack([np.full(len(leaf_.P), id), np.zeros(len(leaf_.P)), np.zeros(len(leaf_.P))], axis=1)
    blades.append(leaf_)
print('pile', round(max(b.P[:, 1].max() for b in blades), 2))
save('spinach', [[merge(blades)]])
