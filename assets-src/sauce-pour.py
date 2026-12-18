"""
Sauce poured over food (the polish round, P3): one shell, a few shapes. Each is modelled flat, as the skin of
sauce would be if it were peeled off and laid out: a soft pool with an uneven round edge, two to four broad runs
that go over the rim, and a fat drop at the end of each. The kitchen lays it back over whatever it is poured on
(src/dishes/kit/pourOver.ts): inside the rim circle (radius RIM) a point is a share of the way from the middle
to the food's own rim; past it, so many cm down the side.

v01 v02 a dome (a poached egg), v03 v04 a stack (pancakes, waffles, French toast), v05 v06 a flat slab (toast,
ribs), v07 a roll's icing, v08 v09 a scoop. Map: x 0.15 where it is deep, 0.95 at its edge, painted paler.
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_kit import *
import lib
from lib import new_variant, check_and_export, start

start()

RIM = {'v01': 2.6, 'v02': 2.6, 'v03': 5.0, 'v04': 5.0, 'v05': 4.0, 'v06': 4.0, 'v07': 3.8, 'v08': 1.6, 'v09': 1.6}


def shell(name, pool, runs, t, seed, uneven=0.07, step=0.3):
    """`runs`: (angle in degrees, width, cm past the rim, drop's size against the run's width)."""
    R = RIM[name]

    def reach(a):
        """How far the sauce goes along an angle."""
        edge = R * pool * (1 + uneven * sin(a * 2 + seed) + uneven * 0.8 * sin(a * 3 + seed * 2.3) + uneven * 0.35 * sin(a * 7 + seed))
        out = edge
        for deg, w, deep, fat in runs:
            d = (a - math.radians(deg) + pi) % TAU - pi
            u = abs(d) * R
            if u > w * 1.9:
                continue
            end = R + deep
            half = w / 2
            # Straight-sided, a round end, and a wide soft foot where it leaves the pool.
            if u < half:
                far = end - half * fat + half * fat * math.sqrt(max(0.0, 1 - (u / half) ** 2))
            else:
                far = 0
            foot = edge + (end - edge) * 0.42 * max(0.0, 1 - (u - half) / (half * 1.5)) ** 2.4 if u >= half else 0
            out = max(out, far, foot)
        return out

    n = 900
    raw = [(reach(TAU * i / n) * cos(TAU * i / n), reach(TAU * i / n) * sin(TAU * i / n)) for i in range(n)]
    # Its outline softened, as a thick liquid's is, then spaced evenly.
    p = np.array(raw)
    d = np.linalg.norm(np.roll(p, -1, 0) - p, axis=1)
    s = np.concatenate([[0], np.cumsum(d)])
    total = s[-1]
    q = np.concatenate([p, p[:1]])
    m = int(total / 0.06)
    even_ = np.array([[np.interp(total * i / m, s, q[:, k]) for k in (0, 1)] for i in range(m)])
    for _ in range(26):
        even_ = even_ * 0.5 + (np.roll(even_, 1, 0) + np.roll(even_, -1, 0)) * 0.25
    k = max(1, int(round(0.27 / 0.06)))
    outline = [tuple(v) for v in even_[::k]]
    line = np.array(outline + outline[:1])
    a_, b_ = line[:-1], line[1:]
    ab = b_ - a_
    ll = (ab ** 2).sum(1) + 1e-12

    def near(x, y):
        f = np.clip(((np.array([x, y]) - a_) * ab).sum(1) / ll, 0, 1)
        return float(np.sqrt((((a_ + ab * f[:, None]) - np.array([x, y])) ** 2).sum(1)).min())

    def high(x, y):
        """Round at its edge, a bead just inside it, fat in the drops, slow waves on top."""
        e = near(x, y)
        w = 0.34 + t * 0.6
        base = t * math.sqrt(max(0.0, 1 - (1 - min(1, e / w)) ** 2))
        bead = 0.28 * t * math.exp(-((e - w * 0.9) / (w * 0.7)) ** 2)
        r = math.hypot(x, y)
        fat_ = 0
        for deg, w_, deep, fat in runs:
            c = math.radians(deg)
            at = R + deep - w_ * 0.45
            v = math.hypot((((math.atan2(y, x) - c + pi) % TAU) - pi) * R, r - at)
            fat_ = max(fat_, 0.75 * t * max(0.0, 1 - (v / (w_ * 0.62)) ** 2))
        wave = 0.16 * t * lib.wob(x * 0.9, y * 0.9, 0, seed) * lib.smooth(0.2, 0.8, e)
        return base + bead * (e > 0.02) + fat_ * lib.smooth(0.0, 0.3, e) + wave

    part = lib.plate(outline, [], step, lambda x, y, up: (x, y, high(x, y) if up > 0 else (-0.05 if up < 0 else 0.05)), 0.2, lambda x, y, d_: 0.15 + 0.8 * (1 - lib.smooth(0.02, 0.34, d_)), bulge=0.03)
    new_variant(name, [('sauce', part)])


# (Angles as the plate's camera sees them: -90 is toward it.)
shell('v01', 0.84, [(-62, 1.5, 1.9, 1.0), (-128, 1.15, 1.2, 1.0), (28, 1.3, 1.5, 1.0), (140, 1.2, 1.2, 1.0)], 0.24, 1.0, step=0.34)
shell('v02', 0.80, [(-98, 1.6, 1.7, 1.0), (-22, 1.2, 1.3, 1.0), (168, 1.35, 1.5, 1.0)], 0.24, 4.2, step=0.34)
shell('v03', 0.78, [(-66, 2.0, 3.0, 1.0), (-118, 1.5, 1.7, 1.0), (-12, 1.7, 2.2, 1.0), (150, 1.9, 2.4, 1.0)], 0.24, 2.0, step=0.56)
shell('v04', 0.82, [(-92, 2.2, 2.5, 1.0), (-30, 1.6, 1.6, 1.0), (-160, 1.8, 2.1, 1.0), (70, 1.8, 2.0, 1.0)], 0.24, 5.5, step=0.56)
shell('v05', 0.88, [(-74, 2.1, 1.35, 1.0), (-128, 1.5, 0.85, 1.0), (8, 1.7, 1.1, 1.0)], 0.26, 3.1, step=0.5)
shell('v06', 0.84, [(-104, 2.2, 1.2, 1.0), (-40, 1.5, 0.9, 1.0), (176, 1.6, 1.0, 1.0)], 0.26, 6.4, step=0.5)
shell('v07', 0.97, [(-70, 1.5, 1.7, 1.0), (-122, 1.2, 1.0, 1.0), (-18, 1.3, 1.25, 1.0), (160, 1.4, 1.3, 1.0)], 0.3, 2.7, uneven=0.035, step=0.48)
shell('v08', 0.9, [(-72, 0.95, 1.7, 1.0), (-136, 0.8, 1.05, 1.0), (-8, 0.85, 1.25, 1.0), (110, 0.9, 1.4, 1.0)], 0.2, 1.7, step=0.26)
shell('v09', 0.88, [(-100, 1.0, 1.4, 1.0), (-38, 0.75, 0.9, 1.0), (172, 0.9, 1.5, 1.0)], 0.2, 3.9, step=0.26)

check_and_export('sauce-pour', 3000, 300)
