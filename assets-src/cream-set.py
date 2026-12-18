"""Whipped cream finishes. One mesh, `cream`. Map for the sauce skin: x low in the grooves (a little
deeper), high on the ridges (pale)."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *  # noqa: E402,F403

start()


def rosette(radius, height, ridges, coils, twist, seed, flat=0.0, rows=29, segments=42):
    """
    Piped through a star tip: a rope of cream wound up into a point, so the ridges run over each coil
    and the coils stack. `flat` opens it out into a shallow flower.
    """
    def shape(k, a):
        t = k / (rows - 1)  # 0 the tip, 1 the foot
        if k == rows:
            return 0, 0, 0, 0
        climb = 1 - t
        body = radius * (t ** (0.82 - 0.3 * flat)) if k else 0
        # The rope: each turn bulges out, with a crease where it lies on the one below.
        turn = (climb * coils + a / TAU) % 1
        rope = abs(math.sin(math.pi * turn)) ** 0.6
        # The star tip's ridges, sharp on top, leaning with the winding.
        w = (a * ridges / TAU + climb * twist) % 1
        ridge = 1 - abs(2 * w - 1) ** 1.25
        r = body * (0.8 + 0.12 * rope * smooth(0, 0.25, t) + 0.2 * ridge * smooth(0, 0.35, t))
        z = height * (climb ** (1.0 - 0.35 * flat)) + 0.1 * height * ridge * smooth(0.1, 0.5, t) * climb
        if flat:
            z = height * (1 - t ** 2.6) * (1 - 0.22 * (1 - ridge) * smooth(0, 0.3, t)) - height * 0.42 * math.exp(-((t / 0.16) ** 2)) * 0.3
        if k == rows - 1:
            z = 0
        return r, z, ridge, rope

    def point(k, a):
        r, z, _, _ = shape(k, a)
        bend = 0.16 * radius * max(0, z / height - 0.72) / 0.28 * (1 - flat)
        return (r * math.cos(a) + bend, r * math.sin(a) + bend * 0.5, max(0, z))

    def uv(k, a):
        _, _, ridge, rope = shape(k, a)
        return (0.25 + 0.4 * ridge + 0.2 * rope, 0)

    return spun(rows, segments, point, uv)


# v01 A tall star rosette.
new_variant('v01', [('cream', fitted(rosette(1.3, 2.2, 7, 2.4, 2.6, 1), 2.6, 2.6, 2.25))])
# v02 A shallow one, opened like a flower.
new_variant('v02', [('cream', fitted(rosette(1.4, 1.1, 9, 1.0, 2.2, 2, flat=1.0, rows=24, segments=52), 2.8, 2.8, 1.15))])


# v03 A soft dollop off a spoon, its peak falling over.
def dollop(seed=3.0, rows=28, segments=44):
    def point(k, a):
        if k == rows:
            return (0, 0, 0)
        t = k / (rows - 1)
        c, s = math.cos(a), math.sin(a)
        climb = 1 - t
        r = 1.62 * (smooth(0, 1, t) * 0.55 + 0.45 * t ** 0.62) if k else 0
        z = 1.35 * (1 - t ** 2.4) ** 0.8 + 1.0 * math.exp(-((t / 0.17) ** 1.6))
        # Broad soft folds where the spoon turned.
        fold = math.sin(a * 2 + climb * 4.5 + seed) * 0.5 + 0.5
        r *= 1 + 0.1 * math.cos(a * 2 + seed) + 0.1 * fold * smooth(0.15, 0.6, t) + 0.05 * wob(c * 1.4, s * 1.4, t * 2, seed)
        z += 0.22 * fold * smooth(0.12, 0.4, t) * smooth(1, 0.6, t)
        over = max(0, z - 1.45)
        if k == rows - 1:
            z = 0
        return (r * c + 0.42 * over ** 1.5, r * s - 0.5 * over ** 1.4, z - 0.12 * over ** 2)

    return spun(rows, segments, point, lambda k, a: (0.4 + 0.3 * (math.sin(a * 2 + (1 - k / rows) * 4.5 + seed) * 0.5 + 0.5), 0))


new_variant('v03', [('cream', fitted(dollop(), 3.0, 2.8, 2.3))])


# v04 A spooned oval with a clean ridge.
def spooned(length, width, height, rows=26, segments=36):
    def point(k, a):
        t = -math.cos(math.pi * k / rows)
        girth = max(0.0, 1 - abs(t) ** 1.9) ** 0.75
        u = (a - math.pi / 2) % (TAU / 3) - TAU / 6
        ridge = 0.95 * (1 - abs(t) ** 4)
        r = girth * (0.5 / math.cos(u * 0.95) * ridge + 0.62 * (1 - ridge)) * (1 + 0.03 * wob(t * 2, math.cos(a), math.sin(a), 4) + 0.035 * math.sin(a * 9 + t) * smooth(0, 0.4, girth))
        return (r * math.cos(a) + 0.07 * t * t, t * length / 2, r * math.sin(a) + 0.08 * t * t)

    return fitted(flat_foot(spun(rows, segments, point, lambda k, a: (0.55 + 0.25 * max(0, math.sin(a)) ** 3, 0)), 0.1), length, width, height)


new_variant('v04', [('cream', spooned(3.6, 1.9, 1.6))])


# v05 A piped zigzag line (kept for later: a plate's line, not a drink's cap).
def zigzag():
    n = 60
    path = [Vector((0.36 * math.sin(TAU * 5.5 * i / n), (i / n - 0.5) * 5.2, 0.36 + 0.14 * math.cos(TAU * 11 * i / n))) for i in range(n + 1)]
    part = rod(path, lambda t: 0.36 * (0.25 + 0.75 * smooth(0, 0.05, t) * smooth(1, 0.94, t)), 12, lambda t, a: (0.35 + 0.35 * (0.5 + 0.5 * math.cos(a * 6)), 0))
    points, faces, uvs = part
    return [(x, y, max(0.0, z)) for x, y, z in points], faces, uvs


new_variant('v05', [('cream', zigzag())])

check_and_export('cream-set', 2500)
