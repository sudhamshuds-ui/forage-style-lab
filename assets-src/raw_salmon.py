"""
One raw portion of salmon, skin down: thick at the back, falling away to a thin belly, a groove along the
middle line. The flakes stand in low steps between the sheets of fat, so the sculpt follows the very lines
the skin paints: the painter's own noise (src/shading/chunks/noise.glsl.ts) is worked out here again.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from raw_kit import *

LONG, WIDE, TALL, MID = 10.6, 7.6, 2.45, -0.5
wander = lambda x: 0.18 * np.sin(x * 0.42 + 1.3)


def hash13(p):
    p = (p.astype(np.float32) * np.float32(0.1031)) % 1
    p = p + np.sum(p * (p[..., ::-1] + np.float32(31.32)), axis=-1, keepdims=True)
    return ((p[..., 0] + p[..., 1]) * p[..., 2]) % 1


def value(p):
    i = np.floor(p)
    f = p - i
    f = f * f * (3 - 2 * f)
    out = 0
    for d in np.ndindex(2, 2, 2):
        out = out + np.prod([f[..., k] if d[k] else 1 - f[..., k] for k in range(3)], axis=0) * hash13(i + np.array(d))
    return out


def fbm3(p):
    total, k = 0, 0.5
    for _ in range(4):
        total, p, k = total + k * value(p), p * 2.03 + A(1.7, 9.2, 3.4), k * 0.5
    return total / 0.9375


def flakes(x, across, deep):
    """Where a point lies between two sheets of fat: 0 just past one, 1 at the next."""
    wav = (fbm3(np.stack([x * 0.5, across * 0.6, deep * 0.6], -1) + 4) - 0.5) * 1.5 + (fbm3(np.stack([x * 0.17, across * 0.2, x * 0 + 1], -1)) - 0.5) * 3.2
    return ((x + np.hypot(across * 0.95, deep * 1.7) * 0.9 + wav) / 1.45) % 1


def top(x, z):
    c = z - MID
    back = 1 - 0.3 * ss(0.8, WIDE / 2 + MID + 0.6, -c) ** 1.6
    belly = 1 - 0.56 * ss(0.2, WIDE / 2 - MID + 0.4, c) ** 1.15
    h = TALL * np.where(c < 0, back, belly) - 0.2 * np.exp(-(((c - wander(x)) / 0.42) ** 2))
    return h * (1 + 0.07 * x / (LONG / 2) + 0.035 * np.sin(x * 0.55 + 2) + 0.025 * np.sin(x * 1.1 + z * 0.6 + 4))


def edges(x, z):
    sides = [-x - LONG / 2 + 0.1 * z + 0.12 * np.sin(z * 0.9 + 0.5), x - LONG / 2 + 0.14 * z + 0.12 * np.sin(z * 0.8 + 3), -z - WIDE / 2 + 0.18 * np.sin(x * 0.33 + 5) + 0.004 * x * x, z - WIDE / 2 + 0.25 * np.sin(x * 0.27 + 4) + 0.1 * np.sin(x * 0.9 + 1.3)]
    q = np.stack(sides, axis=1) + 0.9
    ends, long_ = np.maximum(q[:, 0], q[:, 1]), np.maximum(q[:, 2], q[:, 3])
    return np.hypot(np.maximum(ends, 0), np.maximum(long_, 0)) + np.minimum(np.maximum(ends, long_), 0) - 0.9


def fillet(P):
    x, y, z = P.T
    h = top(x, z)
    wall = 0.1 * np.sin(np.pi * np.clip(y / h, 0, 1)) + 0.05 * (1 - ss(0.1, 0.32, y))
    q = np.stack([y - h, edges(x, z) - wall], axis=1) + 0.36
    return smax(np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(axis=1), 0) - 0.36, -y, 0.04)


P, F = isosurface(fillet, (-6.613, -0.417, -5.009), (6.7, 3.4, 5.2), 0.165, relax=5, target=24500)
x, y, z = P.T
h = top(x, z)
across, deep = z - MID - wander(x), np.maximum(0, h - y)
uv, own = np.stack([across, y / h], axis=1), np.stack([x, y, deep], axis=1)
# Each flake rises a little toward the next sheet of fat, then drops into the seam.
s = flakes(x, across, deep)
step = 0.075 * s ** 1.4 * (1 - ss(0.86, 0.99, s)) - 0.07 * (np.exp(-((s / 0.1) ** 2)) + np.exp(-(((1 - s) / 0.07) ** 2)))
e = 0.03
g = unit(np.stack([fillet(P + e * np.eye(3)[k]) - fillet(P - e * np.eye(3)[k]) for k in range(3)], axis=1))
P = P + g * (step * ss(0.45, 0.8, y))[:, None]
P[:, 1] = np.maximum(P[:, 1], 0)
P[:, 1] -= P[:, 1].min()
save('salmon', [[Part('flesh_glow', P, F, uv, own)]], 850)
