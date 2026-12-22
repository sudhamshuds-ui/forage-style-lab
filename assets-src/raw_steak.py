"""
A raw tomahawk lying flat: a thick, lopsided ribeye eye with its fat cap rolled along the back, a neck of
meat drawn up round the bone and trimmed ragged where the bone comes out, a long scraped rib that bows
and rests its knob on the table.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from raw_kit import *

HX, HZ, THICK, NECK, BONE, END = 7.5, 6.5, 4.85, 13.5, 1.25, 29.0
LUMPS = [(2, 0.035, 2.6), (3, 0.02, 0.4), (5, 0.012, 1.2)]


def outline(x, z):
    """Seen from above, below 0 inside: the eye, its two swollen far corners, the dip in its near side, the neck."""
    qx, qz = x / HX, z / HZ
    a = np.arctan2(qz, qx)
    r = 1 + sum(k * np.sin(n * a + p) for n, k, p in LUMPS)
    swell = lambda at, w: np.exp((np.cos(a - at) - 1) / w)
    r = r + 0.12 * swell(math.pi + 0.55, 0.35) + 0.08 * swell(math.pi - 0.75, 0.25) - 0.07 * swell(1.75, 0.1) + 0.07 * swell(-math.pi / 2 - 0.2, 0.5)
    eye = (np.hypot(qx, qz) - r) * min(HX, HZ)
    t = np.clip((x - 2) / (NECK - 2), 0, 1)
    half = 4.0 * (1 - t) ** 1.3 + 1.5 * t
    along = np.maximum(np.maximum(2 - x, x - NECK), 0)
    across = np.abs(z + 1.2 + 1.4 * t) - half
    return smin(eye, np.hypot(along, np.maximum(across, 0)) + np.minimum(np.maximum(across, -along), 0), 1.2)


def top(x, z):
    edge = np.minimum(1, np.hypot(x / HX, z / HZ))
    return THICK * (0.9 + 0.1 * (1 - edge * edge)) * (1 - 0.5 * ss(3, NECK, x))


LOW = float(top(A(NECK), A(-2.6))[0]) * 0.42
LINE = curve([(NECK - 4.5, LOW, -2.4), (NECK, LOW, -2.6), (NECK + 5, LOW * 0.9, -3.6), (NECK + 10, LOW * 0.72, -3.9), (END, 1.32, -3.2)], 96)


def meat(P):
    x, y, z = P[:, 0], P[:, 1], P[:, 2]
    o, h = outline(x, z), top(x, z)
    # The cut face is hand cut: slow swells, the long muscles standing a hair proud of the seam round the cap.
    face = 0.1 * noise(A(1, 0, 1) * P, 0.45, 4) + 0.05 * noise(A(1, 0, 1) * P, 1.1, 9)
    back = ss(1.5, -2.5, z) * (1 - ss(4, 8, x))
    face = face - 0.16 * np.exp(-(((o + 2.1 + 0.4 * np.sin(x * 0.7)) / 0.3) ** 2)) * back + 0.12 * np.exp(-(((o + 0.9) / 0.7) ** 2)) * back
    wall = 0.24 * np.sin(np.pi * np.clip(y / THICK, 0, 1)) + 0.09 * noise(P * A(1, 0.4, 1), 0.7, 6) + 0.12 * back * bump(y / h, 0.72, 0.2)
    q = np.stack([y - h - face, o - wall], axis=1) + 0.8
    d = np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(axis=1), 0) - 0.8
    # The sleeve of meat drawn round the bone, trimmed off unevenly.
    near = np.flatnonzero((x > NECK - 6) & (x < NECK + 4) & (y < LOW + 4) & (np.abs(z + 2.8) < 4.5))
    if len(near):
        spots = LINE[:44]
        dist = np.linalg.norm(P[near][:, None] - spots[None], axis=2)
        k = dist.argmin(axis=1)
        s = spots[k, 0] - (NECK - 4.5)
        a = np.arctan2(y[near] - spots[k, 1], z[near] - spots[k, 2])
        stop = 5.2 + 0.35 * np.sin(2 * a + 1) + 0.22 * np.sin(5 * a)
        thick = BONE * (1.72 - 0.6 * ss(0, 5.2, s)) + 0.05 * np.sin(4 * a + s)
        sleeve = smax(dist[np.arange(len(near)), k] - thick, x[near] - (NECK - 4.5) - stop, 0.35)
        d[near] = smin(d[near], sleeve, 1.1)
    return smax(d, -y, 0.06)


P, F = isosurface(meat, (-9.813, -0.417, -8.609), (18.2, 6.1, 8.2), 0.27, relax=5, target=19000)
P[:, 1] -= P[:, 1].min()
x, z = P[:, 0], P[:, 2]
share = P[:, 1] / top(x, z)
front = ss(-1.5, 1.5, z) * (1 - ss(0.8, 0.95, share))
steak = Part('meat', P, F, np.stack([-outline(x, z) + ss(4, 9, x) * 6 + front * 6, share], axis=1))


def width(t):
    return BONE * (1 - 0.2 * math.sin(math.pi * float(ss(0.15, 0.8, t)))) * (1 + 0.56 * float(ss(0.8, 0.94, t)) - 0.22 * float(ss(0.955, 1, t))) * math.sqrt(min(1, t / 0.05 + 0.25))


def rib(t, a):
    # Flatter than round, one soft edge along it, and at the end two lobes with a dip between them.
    end = float(ss(0.86, 0.97, t))
    return 1 / np.hypot(np.cos(a + t * 0.6), np.sin(a + t * 0.6) / 0.76) * (1 + 0.05 * np.cos(3 * a + 4 * t)) * (1 + 0.1 * end * np.cos(2 * a + 0.4))


bone = tube('bone', LINE[::6], width, 70, 22, rib, 0.55)
bone.P = bone.P + 0.07 * noise(bone.P, 0.6, 12)[:, None] * A(0, 1, 1)
low = bone.P[:, 1].min()
bone.P[:, 1] -= low * ss(NECK, END - 2, bone.P[:, 0])
bone.P[:, 1] -= bone.P[:, 1].min()
save('steak', [[steak, bone]], 800)
