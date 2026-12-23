"""
A leftover beside a dish, in one neat small pile (2026-12-23, after the user's pick of the shredded cabbage
beside a kebab: "see how there is a neat pile of cabbage...this is ideal"). One mesh each, `pile`, painted in
the ingredient's own colour by the kitchen. Maps: x 0 the pale inside to 1 the skin.

v01 fruit cut in matchsticks, tossed into a heap (apple, pear); v02 fruit in small crisp dice, heaped (peach,
strawberry, orange, watermelon). A face here and there is the fruit's own skin.
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_kit import *
from lib import new_variant, check_and_export, start

start()


def cut(l, w, h, skin, curve=0.0, steps=3, flesh=0.42):
    """A knife's cut along Y, its edges softened a little; `skin`: its upper face is the fruit's own."""
    c = 0.2 * min(w, h)
    section = [(-w / 2 + c, -h / 2), (w / 2 - c, -h / 2), (w / 2, -h / 2 + c), (w / 2, h / 2 - c), (w / 2 - c, h / 2), (-w / 2 + c, h / 2), (-w / 2, h / 2 - c), (-w / 2, -h / 2 + c)]
    rows = [(-l / 2, 0.8)] + [(-l / 2 + c + (l - 2 * c) * i / steps, 1.0) for i in range(steps + 1)] + [(l / 2, 0.8)]
    points, faces, uvs = [], [], []
    for y, k in rows:
        for x, z in section:
            points.append((x * k + curve * (y * y - l * l / 12), y, z * k))
            uvs.append((1.0 if skin and z > h / 2 - 0.01 else flesh, 0.0))
    n = len(section)
    for r in range(len(rows) - 1):
        for i in range(n):
            j = (i + 1) % n
            faces.append((r * n + i, r * n + j, (r + 1) * n + j, (r + 1) * n + i))
    faces.append(tuple(reversed(range(n))))
    faces.append(tuple(range((len(rows) - 1) * n, len(rows) * n)))
    return points, [f[::-1] for f in faces], uvs


def piled(count, R, H, seed, make, power=1.8, lie=0.75, sunk_=0.0):
    """`count` cuts laid over a dome as they would fall: the lowest out flat on the board, the top ones leaning."""
    r = chance(seed)
    out = [heap(R * 0.86, H * 0.8, seed, 0.06, 28, 7, power, (0.4, 0.44))]
    for i in range(count):
        f = math.sqrt((i + 0.5) / count)
        a = i * 137.508 + r.uniform(-20, 20)
        f = min(1.0, f * r.uniform(0.93, 1.07))
        x, y = R * f * cos(math.radians(a)), R * f * sin(math.radians(a))
        z = H * (1 - f ** power)
        slope = math.degrees(math.atan(H * power * f ** (power - 1) / R)) * lie * (1 - smooth(0.72, 1.0, f))
        part, half = make(i, r)
        # Leaned out along the slope of the heap, then turned to the way out from its middle.
        m = place(place(part, turn=r.uniform(0, 180)), tip=0, roll=slope + r.uniform(-9, 9) * (1 - f))
        out.append(place(m, (x, y, max(half, z - sunk_)), turn=a))
    return bent(join(*out), lambda x, y, z: (x, y, max(0.0, z)))


def stick(i, r):
    w = r.uniform(0.25, 0.31)
    return cut(r.uniform(1.9, 2.7), w, w * r.uniform(0.9, 1.1), i % 3 == 0, r.uniform(-0.05, 0.05), steps=2), w / 2


def dice(i, r):
    s = r.uniform(0.66, 0.8)
    return cut(s * r.uniform(0.95, 1.2), s, s * r.uniform(0.85, 1.05), i % 3 == 0, steps=1), s / 2


new_variant('v01', [('pile', piled(72, 2.0, 1.75, 4, stick))])
new_variant('v02', [('pile', piled(58, 2.2, 1.7, 9, dice, lie=0.5, sunk_=0.1))])

check_and_export('side-piles', 6000, normals=False)
