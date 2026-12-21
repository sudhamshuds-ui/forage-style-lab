"""
A green cabbage, wrapped by hand: a tight ball, seven pale head leaves laid over it one after another,
then six darker wrapper leaves cupped round it in two rings, their tops opening out. Each leaf rests on
the ones before it: thick white midrib, puckered between its veins, a soft wavy lip.
Maps as the romaine's (its skin is shared): uv how pale, how green; own number, crevice, edge; leaf.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from raw_kit import *

RAD, CY = 6.0, 5.4
ROWS, COLS = 97, 192
MARGIN = 0.12
rnd = np.random.default_rng(21)
sg = lambda: rnd.uniform(-1, 1)
centre = A(0, CY, 0)
cover = np.full((ROWS, COLS), RAD)
way = lambda th, ph: np.stack([np.sin(th) * np.cos(ph), -np.cos(th), np.sin(th) * np.sin(ph)], axis=-1)
GRID = way(np.linspace(0, np.pi, ROWS)[:, None] * np.ones((1, COLS)), np.ones((ROWS, 1)) * (np.arange(COLS) / COLS * TAU))


def reach(d):
    row = np.clip(np.arccos(np.clip(-d[:, 1], -1, 1)) / np.pi * (ROWS - 1), 0, ROWS - 1.001)
    col = (np.arctan2(d[:, 2], d[:, 0]) / TAU + 1) % 1 * COLS
    r, c = row.astype(int), col.astype(int) % COLS
    fr, fc = row - r, col - np.floor(col)
    e = (c + 1) % COLS
    return (cover[r, c] * (1 - fc) + cover[r, e] * fc) * (1 - fr) + (cover[r + 1, c] * (1 - fc) + cover[r + 1, e] * fc) * fr


class BallLeaf:
    def __init__(self, theta, phi, heading, arc, half, thick, off, id, wrapper):
        self.b = way(np.float64(theta), np.float64(phi))
        up = unit(way(np.float64(theta + 0.01), np.float64(phi)) - self.b)
        up = unit(up - self.b * (up @ self.b))
        self.t = up * math.cos(heading) + np.cross(self.b, up) * math.sin(heading)
        self.s = np.cross(self.b, self.t)
        self.arc, self.half, self.thick, self.off, self.id, self.wrapper = arc, half, thick, off, id, wrapper

    def on(self, d):
        w = np.arcsin(np.clip(d @ self.s, -1, 1))
        a = np.arctan2(d @ self.t, d @ self.b)
        u = np.clip(a / self.arc, 0, 1)
        hw = self.half(u)
        c = np.clip(w / np.maximum(hw, 1e-3), -1, 1)
        return u, c, ss(-MARGIN, 0, a) * (1 - ss(self.arc, self.arc + MARGIN, a)) * (1 - ss(hw, hw + MARGIN, np.abs(w)))

    def dirs(self, u, c):
        a, w = u * self.arc, c * self.half(u)
        mid = self.b * np.cos(a)[:, None] + self.t * np.sin(a)[:, None]
        return unit(mid * np.cos(w)[:, None] + self.s * np.sin(w)[:, None])


made = []


def lay(leaf, rows, around):
    def mid(u, c):
        d = leaf.dirs(u, c)
        P = centre + d * (reach(d) + 0.04 + leaf.off(u, c) + leaf.thick(u, c) / 2)[:, None]
        P[:, 1] = smax(P[:, 1], np.full(len(P), 0.1), 0.3)
        return P

    us = np.sin(np.linspace(0, 1, rows) * np.pi / 2) ** 1.2
    made.append((leaf, thick_leaf('head', us, around, mid, leaf.thick)))
    d = GRID.reshape(-1, 3)
    u, c, cov = leaf.on(d)
    cover[:] += (cov * (0.05 + np.minimum(0.24, leaf.off(u, c)) + leaf.thick(u, c))).reshape(cover.shape)


def outline(width, base, tip_from, turn):
    def half(u):
        tip = np.where(u > tip_from, np.sqrt(np.maximum(0, 1 - ((u - tip_from) / (1 - tip_from)) ** 2)), 1)
        return width * (base + (1 - base) * ss(0, 0.4, u)) * tip * (1 + 0.03 * np.sin(u * 13 + turn) * ss(0.2, 0.5, u)) + 0.004

    return half


def pucker(u, c, veins, amount):
    """Swellings between the side veins, the midrib a rounded ridge."""
    e = np.abs(c)
    return amount * np.abs(np.sin(np.pi * (u * veins - e * 1.3 + (c > 0) * 0.5))) ** 0.8 * np.sin(np.pi * np.clip(e, 0, 1)) ** 0.8 * ss(0.05, 0.25, u) * ss(1, 0.85, u)


spin = 0.9
for i in range(7):
    side = i < 4
    turn = rnd.uniform(0, TAU)

    def off(u, c, turn=turn, side=side):
        lip = np.maximum(np.abs(c) ** 4, ss(0.72, 0.9, u)) * (1 - ss(0.93, 1, u))
        return ss(0.15, 0.6, u) * lip * (0.13 + 0.05 * np.sin(u * 6 + turn + c * 2)) + pucker(u, c, 6, 0.07)

    thick = lambda u, c: (0.09 + 0.14 * np.exp(-((c / 0.12) ** 2)) * (1 - 0.7 * u)) * (1 - 0.5 * ss(0.9, 1, u))
    if side:
        lay(BallLeaf(rnd.uniform(0.95, 1.15), spin + i * math.pi / 2 + sg() * 0.2, sg() * 0.3, rnd.uniform(1.5, 1.8), outline(rnd.uniform(0.98, 1.15), 0.6, 0.5, turn), thick, off, rnd.uniform(0.2, 1.8) / 3, False), 28, 28)
    else:
        lay(BallLeaf(rnd.uniform(1.7, 1.95), spin + i * 2.39996 + sg() * 0.2, sg() * 0.5, rnd.uniform(1.6, 2.0), outline(rnd.uniform(0.86, 1.0), 0.6, 0.45, turn), thick, off, rnd.uniform(0.2, 1.8) / 3, False), 30, 28)
first = 0.55
for i in range(6):
    outer = i >= 3
    turn, turn2 = rnd.uniform(0, TAU), rnd.uniform(0, TAU)
    theta, arc = rnd.uniform(0.36, 0.48), rnd.uniform(1.12, 1.5) if outer else rnd.uniform(1.4, 1.75)
    flare, waves, ruffle = (2.35 if outer else 1.05) + rnd.uniform(0, 0.35), rnd.uniform(1.6, 2.4), rnd.uniform(0.24, 0.36)

    def off(u, c, theta=theta, arc=arc, flare=flare, outer=outer, turn=turn, turn2=turn2, waves=waves, ruffle=ruffle):
        e = np.abs(c)
        open_ = flare * ss(1.1, 2.4, theta + u * arc) ** 1.5 * (0.88 + 0.12 * e * e)
        wavy = ruffle * ss(0.35, 0.85, u) * e ** 2.4 * np.sin(waves * TAU * u + turn + (c > 0) * turn2)
        rim = 0.22 * ss(0.78, 1, u) * np.sin(3.2 * c + turn)
        return 0.1 + 0.28 * outer + open_ + wavy + rim + pucker(u, c, 6.5, 0.17)

    thick = lambda u, c: (0.1 + 0.36 * np.exp(-((c / (0.13 - 0.05 * u)) ** 2)) * (1 - 0.75 * u)) * (1 - 0.4 * ss(0.9, 1, u))
    lay(BallLeaf(theta, first + i % 3 * TAU / 3 + outer * math.pi / 3 + sg() * 0.15, sg() * 0.1, arc, outline((1.06 if outer else 0.98) * rnd.uniform(1, 1.08), 0.7, 0.38, turn), thick, off, rnd.uniform(2.1, 2.9) / 3, True), 36, 32)

parts = []
for n, (leaf, p) in enumerate(made):
    u, c = np.clip(p.u, 0.001, 1), p.c
    e = np.abs(c)
    half = 0.075 - 0.04 * u
    rib = 1 - ss(half * 0.5, half * 1.5, e)
    if leaf.wrapper:
        p.uv = np.stack([np.maximum(rib * 0.6 * (1 - 0.6 * u), 1 - ss(0.02, 0.18, u)), 0.8 + 0.2 * u], axis=1)
    else:
        p.uv = np.stack([rib * (0.5 - 0.35 * u), 0.5 + 0.25 * u], axis=1)
    d = leaf.dirs(u, c)
    under = np.zeros(len(u))
    for other, _ in made[n + 1:]:
        uu, cc, cov = other.on(d)
        under = np.maximum(under, cov * (1 - ss(0.4, 1.4, other.off(uu, cc))))
    p.own = np.stack([np.full(len(u), leaf.id), under * 0.8, ss(0.7, 1, e)], axis=1)
    p.leaf = np.stack([u, c], axis=1)
    parts.append(p)
ball = spun('head', 18, 28, lambda v, a: np.stack([(RAD - 0.12) * np.sin(np.pi * v) * np.cos(a), np.maximum(CY - (RAD - 0.12) * np.cos(np.pi * v), 0.02), (RAD - 0.12) * np.sin(np.pi * v) * np.sin(a)], axis=1), 0.0)
ball.uv, ball.own, ball.leaf = np.tile([0.1, 0.55], (len(ball.P), 1)), np.tile([0.3, 0.9, 0.0], (len(ball.P), 1)), np.zeros((len(ball.P), 2))
save('cabbage', [[merge([ball, *parts])]], 900)
