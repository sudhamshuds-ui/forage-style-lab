"""
One whole avocado standing behind, one half in front leaning back against it, face to the viewer: a
full round body easing into a narrower top, a pebbled skin, a woody button of a stem; the half's face a
little hand-cut, dipping to the pit, which sits proud in its hollow.
Skin map: uv.x along it (0 the bottom, 1 the top); uv.y, on the cut face only, how far in from the skin;
own (the half) a point measured from the pit.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from raw_kit import *

LOW, TOP, WIDE = -5.0, 5.2, 3.65
PIT_AT, PIT_R, SINK = -1.0, 1.85, 0.35


def profile(x):
    t = np.clip(2 * (np.asarray(x, dtype=float) - LOW) / (TOP - LOW) - 1, -1, 1)
    # The egg, narrowing to the top in one full sweep.
    return WIDE * (1 - np.abs(t) ** 2.2) ** (1 / 2.2) * (1 - 0.2 * t - 0.04 * t * t)


def pebbles(P, amount=0.028):
    return amount * (np.abs(noise(P, 1.9, 3)) + 0.6 * np.abs(noise(P, 3.4, 4)) - 0.4)


# The whole one.
xs = LOW + (TOP - LOW) * (0.5 - 0.5 * np.cos(np.pi * np.linspace(0, 1, 60)))
line = [(float(profile(x)), x) for x in xs]


def shape(P, v, a):
    edge = np.sin(np.pi * v) ** 0.5
    P = round_scale(P, 1 + edge * (0.018 * np.cos(2 * a + 0.4) + 0.014 * np.cos(3 * a + 1.2)))
    P[:, 0] += 0.16 * ss(-1, 5, P[:, 1])
    r = np.hypot(P[:, 0] - 0.16, P[:, 2])
    P[:, 1] -= 0.17 * np.exp(-((r / 0.5) ** 2)) * (P[:, 1] > 3)
    return P + unit(P * A(1, 0.6, 1)) * pebbles(P)[:, None]


whole = body('skin_glow', line, 40, 48, shape)
whole.uv = np.stack([(whole.P[:, 1] - LOW) / (TOP - LOW), np.zeros(len(whole.P))], axis=1)
# (Far from any pit.)
whole.own = whole.P + A(0, 0, 40)
tip = A(0.16, TOP - 0.17, 0)
stem = tube('stem', [tip + A(0, -0.25, 0), tip + A(0.05, 0.25, 0.02), tip + A(0.18, 0.72, 0.06)], lambda t: 0.2 + 0.09 * ss(0.45, 0.2, t) - 0.03 * t + 0.045 * ss(0.8, 1, t), 9, 10, lambda t, a: 1 + 0.07 * np.cos(4 * a + 1), blunt=0.35)
foot = whole.P[:, 1].min() + 0.2
for p in (whole, stem):
    p.turn(roty(0.7))
whole.P[:, 1] = smax(whole.P[:, 1], np.full(len(whole.P), foot), 0.3)
at = A(-2.29, -whole.P[:, 1].min(), -3.35)
whole.move(at), stem.move(at)

# The half: face at z = 0, skin below, spun from the pit outward so its rim is one clean line.
SEG, ROUND = 84, 0.36
ang = np.arange(SEG) * TAU / SEG
dirs = np.stack([np.cos(ang), np.sin(ang)], axis=1)
edge = np.zeros(SEG)
for k, (dx, dy) in enumerate(dirs):
    lo, hi = 0.0, 9.0
    for _ in range(40):
        m = (lo + hi) / 2
        x, y = PIT_AT + dx * m, dy * m
        inside = LOW < x < TOP and abs(y) < profile(x)
        lo, hi = (m, hi) if inside else (lo, m)
    edge[k] = lo


def skin_depth(x, y):
    return np.sqrt(np.maximum(profile(x) ** 2 - y ** 2, 0))


rings, uvs = [], []


def ring(share, z, inward, round_=0.0):
    r = edge * share - round_
    x, y = PIT_AT + dirs[:, 0] * r, dirs[:, 1] * r
    rings.append(np.stack([x, y, np.broadcast_to(z(x, y), SEG)], axis=1))
    uvs.append(np.stack([(x - LOW) / (TOP - LOW), np.broadcast_to(inward(x, y, share), SEG)], axis=1))


def dip(x, y):
    far = np.hypot((x - PIT_AT) / 1.1, y)
    q = np.stack([x, y, 0 * x], axis=1)
    return -0.13 * np.exp(-(((far - PIT_R) / 0.4) ** 2)) + 0.05 * noise(q, 0.45, 9) + 0.03 * ss(1.5, 5, far)


def band(x, y, share):
    s = np.maximum(np.abs(y) / np.maximum(profile(x), 0.2), share ** 5)
    return np.clip(1 - s, 0.0005, 1)


for s in (0.2, 0.36, 0.46, 0.54, 0.62, 0.7, 0.78, 0.85, 0.9):
    ring(s, dip, band)
for r, z, k in ((0.34, 0.0, 0.055), (0.24, -0.012, 0.03), (0.14, -0.06, 0.008), (0.05, -0.16, 0.0), (0.0, -0.3, 0.0)):
    ring(1.0, (lambda x, y, z=z: np.full(SEG, z) + dip(x, y) * 0.4), (lambda x, y, s, k=k: np.full(SEG, k)), r)
for s in (0.992, 0.97, 0.935, 0.885, 0.82, 0.74, 0.64, 0.52, 0.38, 0.22, 0.1):
    ring(s, lambda x, y: np.minimum(-0.42, -skin_depth(x, y)), lambda x, y, s: np.zeros(SEG))
P, F = loft(rings)
half = Part('skin_glow', P, F, np.concatenate([*uvs, [[0.4, 1.0], [0.4, 0.0]]]))
below = half.P[:, 2] < -0.5
half.P[below] += unit(half.P[below] * A(0.6, 1, 1)) * pebbles(half.P[below])[:, None]
half.own = half.P - A(PIT_AT, 0, 0)
pit = spun('pit', 18, 30, lambda v, a: np.stack([1.1 * PIT_R * np.sin(np.pi * v) * np.cos(a) * (1 - 0.05 * np.cos(a)), PIT_R * np.sin(np.pi * v) * np.sin(a), -PIT_R * np.cos(np.pi * v)], axis=1), 0.0)
pit.P = pit.P * (1 + 0.012 * fbm(pit.P, 0.8, 6))[:, None] + A(PIT_AT, 0, -SINK)
for p in (half, pit):
    p.turn(roty(0.18) @ rotx(0.62) @ rotx(-math.pi / 2))
low = half.P[:, 1].min()
half.P[:, 1] = smax(half.P[:, 1], np.full(len(half.P), low + 0.12), 0.3)
to = A(1.02, -half.P[:, 1].min(), 3.68) - A((half.P[:, 0].min() + half.P[:, 0].max()) / 2, 0, (half.P[:, 2].min() + half.P[:, 2].max()) / 2)
half.move(to), pit.move(to)
save('avocado', [[whole, stem, half, pit]])
