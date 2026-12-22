"""
Steamed rice heaped in a thrown bowl: a real wall with a rounded rim on a small foot, soft throwing
rings outside; the rice a lumpy heap well above the rim, its top grains real grains, half sunk in it.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from raw_kit import *

RIM, TALL, FOOT, UP, WALL = 6.6, 6.4, 2.9, 0.7, 0.42
rnd = np.random.default_rng(51)


def outer(y, rings=True):
    t = np.clip((y - UP) / (TALL - UP), 0, 1)
    return FOOT + (RIM - FOOT) * (1 - (1 - t) ** 1.8) ** (1 / 1.8) + (0.045 * math.sin(t * TAU * 4) * math.sin(math.pi * t) if rings else 0)


def bowl():
    path, maps = [], []

    def add(r, y, u, v=None):
        path.append((r, y)), maps.append((u, y / TALL if v is None else v))

    for r, y in ((0, 0.4), (FOOT - 0.7, 0.4), (FOOT - 0.48, 0.05), (FOOT - 0.4, 0), (FOOT - 0.1, 0)):
        add(r, y, 0, 0)
    for r, y in ((FOOT, 0.08), (FOOT + 0.01, 0.25), (FOOT - 0.05, 0.52), (FOOT - 0.03, 0.64)):
        add(r, y, 0)
    top = TALL - WALL / 2
    for y in np.linspace(UP + 0.03, top, 27):
        add(outer(y), y, 0)
    mid = outer(top) - WALL / 2
    for k in range(1, 6):
        a = math.pi * k / 6
        add(mid + math.cos(a) * WALL / 2, top + math.sin(a) * WALL / 2, k / 6, 1)
    floor = UP + WALL
    for y in np.linspace(top, floor + 0.12, 14):
        add(max(0.6, outer(UP + (y - floor) * (top - UP) / (top - floor), False) - WALL), y, 1)
    add(0, floor, 1)
    n = 66
    part = turned('bowl', path, np.arange(n) * TAU / n, lambda a, y: 1 + 0.012 * np.cos(2 * a + 1.1) * y / TALL, lambda i: maps[i])
    a = np.arctan2(part.P[:, 2], part.P[:, 0])
    # (Its rim dips and rises a hair, as a thrown one does.)
    part.P[:, 1] += 0.05 * np.sin(2 * a + 0.6) * (part.P[:, 1] / TALL) ** 3
    return part


EDGE = TALL - 0.72
RAD = outer(EDGE, False) - WALL + 0.12


def heap(x, z):
    r = np.minimum(1, np.hypot(x, z) / RAD)
    off = np.minimum(1, np.hypot(x - 0.45, z + 0.3) / RAD)
    Q = np.stack([x, x * 0, z], axis=-1)
    clumps = 0.75 * noise(Q, 0.42, 3) + 0.5 * noise(Q, 0.85, 7) + 0.16 * noise(Q, 1.9, 5)
    dome = 3.7 * np.maximum(0, 1 - off ** 2.15) ** 0.76 + 0.5 * (1 - r * r)
    return EDGE + (dome + 0.9 * clumps) * ss(1, 0.86, r) + 0.25 * (1 - r)


def rice():
    rings, n = [], 84
    a = np.arange(n) * TAU / n
    shares = np.linspace(0, 1, 37)[1:]
    for s in shares:
        x, z = np.cos(a) * RAD * s, np.sin(a) * RAD * s
        rings.append(np.stack([x, heap(x, z), z], axis=1))
    rings.append(rings[-1] * A(0.97, 1, 0.97) - A(0, 0.3, 0))
    P, F = loft(rings, A(0, float(heap(A(0.0), A(0.0))[0]), 0), True)
    parts = [Part('rice', P, F)]
    # Grains spread evenly over the heap: each new one the farthest of a few tries from those before it.
    spots = []
    for k in range(400):
        r, t = np.sqrt(rnd.random(14)) ** 0.88 * 0.965 * RAD, rnd.random(14) * TAU
        q = np.stack([r * np.cos(t), heap(r * np.cos(t), r * np.sin(t)), r * np.sin(t)], axis=1)
        if spots:
            near = np.min(np.linalg.norm(q[:, None] - np.array(spots)[None], axis=2), axis=1)
            q = q[[near.argmax()]]
        spots.append(q[0])
    for p in np.array(spots):
        h = 0.12
        g = lambda dx, dz: float(heap(A(p[0] + dx), A(p[2] + dz))[0])
        up = unit(A(g(-h, 0) - g(h, 0), 2 * h, g(0, -h) - g(0, h)))
        t = rnd.random() * TAU
        along = A(math.cos(t), 0, math.sin(t))
        along = unit(along - up * (along @ up))
        along = unit(along + up * rnd.uniform(-0.12, 0.2))
        side = np.cross(along, up)
        up2 = np.cross(side, along)
        long, fat = rnd.uniform(0.6, 0.88), rnd.uniform(0.13, 0.165)
        bend = rnd.uniform(-0.05, 0.05)
        b = np.arange(6) * TAU / 6
        rows = []
        for u in (-0.86, -0.5, 0, 0.5, 0.86):
            w = fat * (1 - abs(u) ** 2.6) ** 0.5
            c = along * u * long / 2 + side * bend * (1 - u * u)
            rows.append(c + side * (np.cos(b) * w)[:, None] + up2 * (np.sin(b) * w * 0.88)[:, None])
        G, f = loft(rows, along * -long / 2, along * long / 2)
        parts.append(Part('rice', G + p + up * fat * rnd.uniform(-0.3, 0.15), f))
    part = merge(parts)
    part.uv = np.stack([np.minimum(1, np.hypot(part.P[:, 0], part.P[:, 2]) / RAD), part.P[:, 1] - EDGE], axis=1)
    return part


save('rice', [[rice(), bowl()]], 900)
