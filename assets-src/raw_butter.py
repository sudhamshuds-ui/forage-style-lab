"""
A block of butter on its opened wrapper, one top corner gone soft: it sags, rounds over and settles
into a small foot. In front, a butter curl off a ridged curler. The wrapper keeps the folds it was
wrapped in: creases square to the block, a tuck at each corner, its flaps still half standing.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from raw_kit import *

L, H, W = 11.4, 4.0, 5.5
CX, CZ = L / 2, W / 2
CURL_AT, CURL_TURN = A(-2.9, 0, CZ + 1.5), 1.3


def solid(P):
    x, y, z = P[:, 0], P[:, 1], P[:, 2]
    soft = np.exp(-((x - CX) ** 2 + (z - CZ) ** 2) / 2.6 ** 2)
    spread = 0.26 * soft * (1 - ss(0, H * 0.8, y))
    w = 0.07 * noise(P, 0.4, 2) + 0.02 * noise(P, 1.0, 5)
    q = np.stack([np.abs(x) - L / 2 - np.where(x > 0, spread, 0) + w, np.abs(z) - W / 2 - np.where(z > 0, spread, 0) + w, y - H + 0.62 * soft + w * 0.8], axis=1)
    r = 0.5 + 0.8 * soft * ss(H * 0.3, H, y)
    v = q + r[:, None]
    d = np.linalg.norm(np.maximum(v, 0), axis=1) + np.minimum(v.max(axis=1), 0) - r
    # Two broad runs down from the soft corner, and the small foot they feed.
    for across, near, at, to, wide in ((x, ss(W / 2 - 1, W / 2, z), CX - 1.4, 0.3, 1.0), (z, ss(L / 2 - 1, L / 2, x), CZ - 1.3, 0.6, 0.9)):
        dy = np.maximum(np.maximum(y - H - 0.3, to - y), 0)
        line = np.minimum(np.hypot(across - at, dy) / wide, 1)
        d = d - 0.17 * wide * (0.7 + 0.3 * ss(H + 0.3, to, y)) * (1 - line ** 2) ** 2 * near
    pool = (np.sqrt(((x - CX) / 1.1) ** 2 + (y / 0.3) ** 2 + ((z - CZ) / 0.85) ** 2) - 1) * 0.3
    d = smin(d, pool, 0.6)
    return smax(d, -y, 0.12)


P, F = isosurface(solid, (-6.613, -0.417, -3.709), (8.3, 4.8, 5.2), 0.24, relax=6, target=5000)
block = Part('butter', P, F)
block.P[:, 1] -= block.P[:, 1].min()


def curl():
    """A long ribbon shaved off with a ridged curler and rolled up on itself, its edges a little ruffled."""
    n, m = 54, 22
    s = np.linspace(0, 1, n + 1)
    a = s * 1.7 * TAU
    r = 0.26 + 0.7 * s
    path = np.stack([r * np.cos(a), r * np.sin(a)], axis=1)
    t = unit(np.gradient(path, axis=0))
    out = np.stack([t[:, 1], -t[:, 0]], axis=1)
    b = np.arange(m) * TAU / m
    flat = np.sign(np.cos(b)) * np.abs(np.cos(b)) ** 0.75
    rings = []
    for k in range(n + 1):
        end = math.sqrt(min(1, min(s[k], 1 - s[k]) / 0.05 + 0.06))
        half = 1.22 * (0.8 + 0.2 * math.sin(math.pi * min(1, s[k] * 1.15 + 0.05))) * (0.75 + 0.25 * end)
        z = flat * half + 0.12 * s[k] * math.sin(s[k] * 9)
        ridge = 0.035 * np.cos(z * 11) * (np.sin(b) > 0.2) * end
        lift = np.sin(b) * 0.085 * end + ridge + 0.05 * (np.abs(flat) ** 4) * math.sin(s[k] * 26)
        xy = path[k] + out[k] * lift[:, None]
        rings.append(np.stack([xy[:, 0], xy[:, 1], z], axis=1))
    P, F = loft(rings)
    part = Part('curl', P, F)
    part.P[:, 1] -= part.P[:, 1].min()
    return part.turn(roty(CURL_TURN)).move(CURL_AT)


def paper():
    ca, sa = math.cos(0.16), math.sin(0.16)
    # Fold lines square to the block, a little out from its sides: how far, how steeply it stands, how far it holds.
    folds = [((1, 0), CX + 0.9, 0.2, 1.5), ((-1, 0), CX + 0.7, 0.34, 1.3), ((0, 1), CZ + 3.0, 0.1, 1.0), ((0, -1), CZ + 0.7, 0.42, 1.4)]

    def place(u, v):
        s = u * 2 - 1
        x0 = s * 7.25 * (1 + 0.012 * np.sin(3 * v + 1) * np.abs(s) ** 3)
        z0 = v * 5.0 * (1 + 0.016 * np.sin(2.6 * s + 2) * np.abs(v) ** 3)
        x, z = x0 * ca + z0 * sa, -x0 * sa + z0 * ca
        Q = np.stack([x, x * 0 + 0.12, z], axis=1)
        clear = np.minimum(solid(Q), (np.hypot(x - CURL_AT[0], z - CURL_AT[2]) - 1.75))
        free = ss(0.1, 0.9, clear)
        h = np.zeros(len(x))
        for (dx, dz), at, steep, hold in folds:
            e = x * dx + z * dz - at
            stand = steep * (np.logaddexp(0, e / 0.09) * 0.09 - 0.75 * np.logaddexp(0, (e - hold) / 0.12) * 0.12)
            h = np.maximum(h, stand)
        # The tucks: a sharp ridge running out from each corner of the block, where the paper was pinched.
        for sx, sz, tall in ((1, -1, 0.2), (-1, -1, 0.3), (-1, 1, 0.16), (1, 1, 0.1)):
            q = np.stack([(x - sx * CX) * sx, (z - sz * CZ) * sz], axis=1)
            along, across = q @ A(0.707, 0.707), q @ A(-0.707, 0.707)
            h = h + tall * np.maximum(0, 1 - np.abs(across) / (0.25 + 0.3 * np.maximum(along, 0))) * ss(0.3, 1.8, along)
        # Handled paper: flat little planes meeting in soft creases.
        for way, at, tall in ((0.5, 1.6, 0.12), (1.9, -4.2, 0.14), (2.6, 3.7, 0.1), (1.1, 6.0, 0.12), (0.1, -6.0, 0.1)):
            h = h + tall * np.maximum(0, 1 - np.abs(x * math.cos(way) + z * math.sin(way) - at) / 1.1)
        h = h + 0.95 * (ss(0.5, 1, -s) * ss(0.4, 1, -v)) ** 1.6 + 0.35 * (ss(0.6, 1, s) * ss(0.5, 1, v)) ** 1.6
        return np.stack([x, -0.03 + np.maximum(0, h) * free, z], axis=1)

    return sheet('paper', 58, 38, place)


save('butter', [[block, curl(), paper()]])
