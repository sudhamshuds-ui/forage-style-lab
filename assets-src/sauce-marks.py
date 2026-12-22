"""Sauce and puree marks. One mesh, `sauce`, flat underneath. Map for the sauce skin: x 0 thick and
deep, toward 1 thin and pale (light comes through it)."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *  # noqa: E402,F403

start()


# v01 The spoon's swoosh: a fat round start, a trough where the back of the spoon pressed, raised
# banks, drawn out to a long thin tail.
def swoosh():
    spine = lambda t: (0.55 * math.sin(t * 2.2) - 0.2, 4.5 - 9.0 * t)
    width = lambda t: 1.02 * math.sqrt(max(0, 1 - (1 - min(1, t / 0.13)) ** 2)) * (1 - smooth(0.12, 1.02, t) * 0.93)

    def height(t, s):
        bank = math.exp(-(((abs(s) - 0.66) / 0.2) ** 2)) * (1.25 if s > 0 else 0.8)
        pool = math.exp(-((t - 0.1) / 0.1) ** 2)
        return (0.1 + 0.26 * bank * smooth(0.04, 0.2, t) * (1 - 0.6 * smooth(0.45, 1, t)) + 0.2 * pool * (1 - s * s)) * (1 - 0.5 * t)

    return mark(40, 22, spine, width, height, lambda t, s: min(1, 0.15 + 0.75 * t + 0.3 * (1 - math.exp(-(((abs(s) - 0.66) / 0.25) ** 2))) * smooth(0.15, 0.4, t)), 0.07, 1)


new_variant('v01', [('sauce', swoosh())])


# v02 A dry brush's stroke: streaks side by side, starting together, running out one by one.
def brushed():
    parts = []
    for n in range(8):
        x = (n - 3.5) * 0.25
        top, end = 4.1 - 0.25 * abs(n - 3.4) - 0.2 * (n % 2), -4.2 + 1.5 * ((n * 0.618 + 0.3) % 1) + 0.3 * abs(n - 3.5)
        spine = lambda t, x=x, top=top, end=end, n=n: (x * (1 - 0.12 * t) + 0.05 * math.sin(t * 7 + n), top + (end - top) * t)
        width = lambda t, n=n: 0.17 * smooth(0, 0.05, t) * (1 - 0.6 * smooth(0.5, 1, t)) * (1 + 0.22 * math.sin(t * 21 + n * 2))
        parts.append(mark(17, 8, spine, width, lambda t, s, n=n: (0.17 + 0.05 * (n % 3)) * (1 - 0.55 * t) * (1 - 0.4 * s * s), lambda t, s: min(1, 0.3 + 0.65 * t), 0.1, n))
    return join(*parts)


new_variant('v02', [('sauce', brushed())])


# v03 The comet: one big drop pulled out to a tail, smaller drops running on after it.
def comet():
    spine = lambda t: (0.0, 2.9 - 3.3 * t)
    width = lambda t: 0.72 * math.sqrt(max(0, 1 - (1 - min(1, t / 0.24)) ** 2)) * (1 - smooth(0.2, 1, t)) ** 0.9 + 0.03
    parts = [mark(22, 16, spine, width, lambda t, s: 0.36 * math.sqrt(max(0, 1 - s * s * 0.9)) * (1 - 0.8 * smooth(0.2, 0.9, t)), lambda t, s: min(1, 0.15 + 0.8 * t + 0.25 * s * s))]
    for n, (y, r) in enumerate(((-0.95, 0.3), (-1.68, 0.24), (-2.28, 0.18), (-2.75, 0.13))):
        parts.append(drop(0.05 * math.sin(n * 2), y, r, r * 0.62, 5, 12, n))
    return join(*parts)


new_variant('v03', [('sauce', comet())])


# v04 An arc, as a spoon follows the plate's edge.
def arc():
    R = 6.5
    spine = lambda t: (R * math.cos((t - 0.5) * 1.5) - R + 0.8, R * math.sin((0.5 - t) * 1.5))
    width = lambda t: 0.74 * math.sqrt(max(0, 1 - (1 - min(1, t / 0.1)) ** 2)) * (1 - 0.8 * smooth(0.2, 1, t))
    height = lambda t, s: (0.12 + 0.2 * math.exp(-(((s - 0.6) / 0.28) ** 2)) + 0.1 * math.exp(-(((s + 0.7) / 0.2) ** 2))) * (1 - 0.45 * t)
    return mark(40, 18, spine, width, height, lambda t, s: min(1, 0.2 + 0.65 * t + 0.2 * (1 - s) / 2), 0.06, 4)


new_variant('v04', [('sauce', arc())])


# v05 A drizzled zigzag (kept for later: a drizzle, not a swipe).
def drizzle():
    n = 70
    path = [Vector((0.95 * math.sin(TAU * 4 * i / n), (i / n - 0.5) * 7.2 + 0.1 * math.sin(i), 0.09)) for i in range(n + 1)]
    points, faces, uvs = rod(path, lambda t: 0.1 + 0.025 * math.sin(t * 31), 8, lambda t, a: (0.4, 0))
    return [(x, y, max(0.0, z)) for x, y, z in points], faces, uvs


new_variant('v05', [('sauce', drizzle())])


# v06 A quenelle of puree: passed between two spoons, so three smooth faces meet in a ridge along the
# top and run out to soft points; lines drawn by the spoon along its sides.
def quenelle(rows=28, segments=36):
    def point(k, a):
        t = -math.cos(math.pi * k / rows)
        girth = max(0.0, 1 - abs(t) ** 1.9) ** 0.72
        u = (a - math.pi / 2) % (TAU / 3) - TAU / 6
        ridge = 0.95 * (1 - abs(t) ** 4)
        r = girth * (0.5 / math.cos(u * 0.95) * ridge + 0.6 * (1 - ridge))
        r *= 1 + 0.018 * math.sin(a * 11) * smooth(0, 0.4, girth) + 0.025 * wob(t * 2, math.cos(a), math.sin(a), 6)
        return (r * math.cos(a) + 0.09 * t * t, t * 2.3, r * math.sin(a) + 0.1 * t * t)

    return fitted(flat_foot(spun(rows, segments, point, lambda k, a: (0.35 + 0.4 * max(0, math.sin(a)) ** 6, 0)), 0.12), 4.5, 2.2, 1.6)


new_variant('v06', [('sauce', quenelle())])


# v07 A round of puree turned with the spoon: one fat ribbon climbing out of a well, a deep narrow furrow
# between its turns (a gentle wave, as it was, read as flat from the kitchen's low camera).
def swirl(rows=28, segments=44):
    TURN = 9.5

    def furrow(a, t):
        """0 on the ribbon's back, 1 at the bottom of the furrow, its outer wall the steeper."""
        d = ((a - t * TURN + 0.6 - math.pi) / TAU + 0.5) % 1 - 0.5
        return math.exp(-abs(d / (0.13 if d > 0 else 0.2)) ** 1.7) * smooth(0.12, 0.3, t) * (1 - 0.35 * smooth(0.82, 1, t))

    def point(k, a):
        if k == rows:
            return (0, 0, 0)
        t = k / (rows - 1)
        r = 2.05 * t * (1 + 0.05 * math.cos(3 * a + 1))
        z = 0.24 + 0.73 * smooth(0.1, 0.42, t) * (1 - 0.3 * smooth(0.6, 0.95, t)) - 0.7 * furrow(a, t)
        z *= (1 - max(0, (t - 0.76) / 0.24) ** 2.2) ** 0.6 if t < 1 else 0
        return (r * math.cos(a), r * math.sin(a), max(0, z))

    return spun(rows, segments, point, lambda k, a: (min(1, max(0, 0.62 - 0.6 * furrow(a, k / (rows - 1)) + 0.25 * smooth(0.85, 1, k / rows))), 0))


new_variant('v07', [('sauce', swirl())])

# v08 A splatter: five uneven drops thrown one way (kept for later).
new_variant('v08', [('sauce', join(drop(0, 0, 0.62, 0.26, seed=1), drop(0.75, 1.15, 0.36, 0.2, seed=2), drop(-0.5, 1.5, 0.24, 0.15, seed=3), drop(0.35, 2.3, 0.2, 0.13, seed=4), drop(-0.1, -1.0, 0.16, 0.11, seed=5)))])

check_and_export('sauce-marks', 2500)
