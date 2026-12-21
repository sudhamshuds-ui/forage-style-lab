"""
One long loaf: a soft oval settled on its base, tapering to blunt ends, four long slashes along the top.
Each cut sprang open in the oven: a torn lip (the ear) stands up along one side, the other rolls away,
and the pale crumb swells between them.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from raw_kit import *

HALF, WIDE, HIGH = 16.0, 4.45, 3.65
# Each slash: middle along the loaf, middle across (cm round the loaf), angle, length, half width.
CUTS = [(-9.4, 0.25, 0.36, 7.4, 1.02), (-3.2, -0.2, 0.43, 8.2, 1.16), (3.2, 0.2, 0.38, 7.9, 1.1), (9.3, -0.15, 0.45, 6.9, 0.98)]


def base(x, turn, out=0.0):
    """The loaf before it was cut: along it, round it (0 the top), and how far out from its skin."""
    t = np.clip(np.abs(x) / HALF, 0, 1)
    r = np.maximum(0, 1 - t ** 2.7) ** 0.42
    r = r * (1 + 0.012 * np.cos(x * 1.0 + 0.4) * (1 - t) + 0.02 * np.sin(x * 0.37 + 1))
    n = np.stack([x * 0, np.cos(turn), np.sin(turn)], axis=1)
    P = np.stack([x, HIGH * r * np.cos(turn), WIDE * r * np.sin(turn)], axis=1)
    P = P + n * (0.13 * fbm(P, 0.22, 3) * r)[:, None] + n * np.broadcast_to(out, np.shape(x))[:, None]
    P[:, 2] += 0.5 * (1 - (x / HALF) ** 2) - 0.25
    return P


def cut(x, turn):
    out = np.zeros(len(x))
    s = turn * 4.1
    for x0, s0, way, long, half in CUTS:
        dx, ds = x - x0, s - s0
        t = (dx * math.cos(way) + ds * math.sin(way)) / (long / 2)
        c = -dx * math.sin(way) + ds * math.cos(way)
        open_ = np.maximum(0, 1 - np.abs(t) ** 2.2)
        w = half * open_ ** 0.8 + 0.06
        fade = ss(0, 0.35, open_)
        groove = np.exp(-((c / w) ** 4)) * 0.85 * fade
        ear = np.exp(-(((c + w * 1.3) / (0.2 + w * 0.32)) ** 2)) * 0.42 * fade
        roll = np.exp(-(((c - w * 1.45) / (0.25 + w * 0.5)) ** 2)) * 0.2 * fade
        out = np.where(np.abs(t) < 1, out + ear + roll - groove, out)
    return out


def loaf():
    q = np.linspace(-1, 1, 151)
    xs = HALF * (0.72 * q + 0.28 * np.sin(q * np.pi / 2))
    a = np.arange(64) * TAU / 64
    a = a - 0.42 * np.sin(a)  # finer over the top, where the cuts are
    a = wrap(a)
    rings = [base(np.full(64, x), a, cut(np.full(64, x), a)) for x in xs[1:-1]]
    tip = lambda x: base(A(x), A(0.0))[0] * A(1, 0, 1)
    P, F = loft(rings, tip(-HALF), tip(HALF))
    return Part('crust', rested(P, 0.34), F)


def crumb(x0, s0, way, long, half, seed):
    rows, around = 26, 14
    b = np.arange(around) * TAU / around
    rings = []
    for t in np.sin(np.linspace(-1, 1, rows + 1)[1:-1] * np.pi / 2) * 0.93:
        w = half * max(0, 1 - abs(t) ** 2.2) ** 0.8 * 1.12 + 0.02
        c = np.cos(b) * w
        along = np.full(around, t * long / 2)
        x = x0 + along * math.cos(way) - c * math.sin(way)
        s = s0 + along * math.sin(way) + c * math.cos(way)
        swell = -0.2 - 0.5 * (c / w) ** 2 - 0.55 * abs(t) ** 5
        top = swell + 0.09 * noise(np.stack([x, s, x * 0 + seed], axis=1), 1.5, seed)
        rings.append(base(x, s / 4.1, np.where(np.sin(b) >= -0.01, top, -1.15)))
    P, F = loft(rings)
    return Part('crumb', P, F)


crust = loaf()
save('baguette', [[crust, merge([crumb(*c, seed=i) for i, c in enumerate(CUTS)])]])
