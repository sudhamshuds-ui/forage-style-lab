"""Herb garnish set: basil, torn basil, parsley, mint, thyme, dill, chive batons. One role, `herb`.
Map: x along the leaf (0 stalk, 1 tip), y across it (0.5 the centre vein)."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *  # noqa: E402,F403

start()


def leaf(length, width, at=(0, 0, 0), turn=0.0, rows=9, cols=6, widest=0.4, cup=0.3, droop=0.0, ruffle=0.0, teeth=0, bite=0.0, pucker=0.0, twist=0.0, end=None, rise=0.0, seed=1.0):
    """One leaf from its stalk along +Y, then turned about the upright axis and moved to `at`."""
    power = math.log(0.5) / math.log(widest)

    def point(u, v):
        far = u if end is None else u * end(v)
        half = max(0.03, width / 2 * math.sin(math.pi * min(1, max(0, far)) ** power) ** 0.85)
        if teeth:
            half *= 1 - bite * (0.5 + 0.5 * math.cos(far * teeth * TAU)) * smooth(0.5, 1, abs(v))
        x = v * half
        y = far * length
        z = rise * far + cup * half * abs(v) ** 1.6 - droop * far * far * length
        z += ruffle * math.sin(far * 15 + seed * 3 + (1.6 if v > 0 else 0)) * abs(v) ** 2
        z += pucker * abs(math.sin(far * 16 - abs(v) * 2.4)) * smooth(0.05, 0.4, abs(v)) * (1 - abs(v) * 0.5)
        z += 0.05 * wob(x, y, 0, seed)
        a = twist * far
        return (x * math.cos(a) - z * math.sin(a) * 0.4, y, z + x * math.sin(a))

    def uv(u, v):
        return (max(0.001, u if end is None else u * end(v)), v / 2 + 0.5)

    return moved(sheet(rows, cols, point, uv), Matrix.Translation(at) @ Matrix.Rotation(turn, 4, 'Z'))


def stem(path, r=0.055):
    return rod(path, r, 5, lambda t, a: (0.35, 0.5))


# v01 Basil, whole: broad, deeply cupped, the edge ruffled, the tip curling down.
new_variant('v01', [('herb', join(
    leaf(2.3, 1.85, rows=12, cols=8, widest=0.42, cup=0.55, droop=0.1, ruffle=0.07, pucker=0.07, seed=1),
    stem([(0, -0.3, 0.02), (0, -0.1, 0.0), (0, 0.15, 0.03)]),
))])

# v02 Basil torn across: the stalk half, its torn edge ragged.
new_variant('v02', [('herb', leaf(2.6, 1.9, rows=8, cols=10, widest=0.45, cup=0.45, ruffle=0.06, pucker=0.06, seed=2,
                                  end=lambda v: 0.58 + 0.07 * math.sin(v * 5 + 1) + 0.045 * math.sin(v * 13)))])


def parsley(at, turn, size, seed):
    """A flat-leaf parsley leaflet: three toothed lobes on a thin stalk."""
    c, s = math.cos(turn), math.sin(turn)
    foot = (at[0] - s * 0.35 * size, at[1] + c * 0.35 * size, at[2] + 0.06)
    lobes = [leaf(1.15 * size, 0.72 * size, foot, turn, rows=10, cols=4, widest=0.58, cup=0.2, teeth=3, bite=0.38, droop=0.1, seed=seed)]
    for side in (-1, 1):
        lobes.append(leaf(0.88 * size, 0.58 * size, foot, turn + side * 0.95, rows=8, cols=4, widest=0.58, cup=0.22, teeth=2.5, bite=0.36, droop=0.16, rise=0.08, seed=seed + side * 0.4))
    return join(stem([at, ((at[0] + foot[0]) / 2, (at[1] + foot[1]) / 2, at[2] + 0.06), foot], 0.05), *lobes)


# v03 Parsley: a pair of leaflets on one forked stalk.
new_variant('v03', [('herb', join(
    stem([(0, -0.7, 0.02), (0.03, -0.3, 0.05), (0, 0, 0.05)], 0.06),
    parsley((0, 0, 0.05), 0.62, 0.95, 3),
    parsley((0, 0, 0.05), -0.55, 0.85, 4),
))])

# v04 Mint: two opposite leaves and the small tip between them, puckered and toothed.
new_variant('v04', [('herb', join(
    leaf(1.75, 1.15, (0.04, 0, 0.08), -0.85, rows=14, cols=6, widest=0.42, cup=0.32, teeth=6, bite=0.13, pucker=0.1, droop=0.14, seed=5),
    leaf(1.6, 1.05, (-0.04, 0, 0.08), 0.95, rows=14, cols=6, widest=0.42, cup=0.3, teeth=6, bite=0.13, pucker=0.1, droop=0.1, rise=0.1, seed=6),
    leaf(0.75, 0.5, (0, 0.02, 0.12), 0.1, rows=6, cols=4, widest=0.45, cup=0.6, rise=0.4, seed=7),
    stem([(0.02, -0.45, 0.03), (0, -0.2, 0.06), (0, 0.06, 0.1)], 0.07),
))])


# v05 Thyme: a thin bent sprig, its tiny leaves in pairs.
def thyme():
    spine = lambda t: (0.22 * math.sin(t * 2.6), t * 2.8, 0.1 + 0.1 * math.sin(t * 3))
    parts = [stem([spine(t / 8) for t in range(9)], lambda t: 0.062 - 0.02 * t)]
    for i in range(8):
        t = 0.12 + i * 0.112
        for side in (-1, 1):
            size = (0.5 - 0.2 * t) * (1 + 0.15 * wob(i, side, 3))
            parts.append(leaf(size, size * 0.52, spine(t), side * (1.05 - 0.5 * t) + 0.2 * wob(i, 2, side), rows=4, cols=2, cup=0.35, rise=0.1 + 0.08 * (i % 2), seed=i))
    parts.append(leaf(0.36, 0.2, spine(1), 0.1, rows=4, cols=2, cup=0.4, rise=0.08))
    return join(*parts)


new_variant('v05', [('herb', thyme())])


# v06 Dill: a soft frond, each branch splitting into fine threads (1 mm across, the finest the painter keeps).
def dill():
    spine = lambda t: (0.12 * math.sin(t * 3), t * 2.7, 0.08 + 0.12 * math.sin(t * 2.6))
    thread = lambda a, b, w: leaf((Vector(b) - Vector(a)).length, w, a, math.atan2(-(b[0] - a[0]), b[1] - a[1]), rows=3, cols=2, widest=0.5, cup=0.25, rise=b[2] - a[2])
    parts = [stem([spine(t / 6) for t in range(7)], 0.05)]
    for i in range(7):
        t = 0.2 + i * 0.12
        reach = 0.95 * math.sin(math.pi * (0.28 + 0.62 * t)) + 0.1
        for side in (-1, 1):
            a = Vector(spine(t))
            b = a + Vector((side * reach * 0.8, reach * 0.6, 0.05 + 0.1 * wob(i, side, 1)))
            parts.append(thread(a, b, 0.13))
            for k, s2 in ((0.45, -1), (0.45, 1), (0.75, -1), (0.75, 1)):
                m = a.lerp(b, k)
                d = (b - a).normalized()
                out = Vector((d.x * 0.75 - d.y * s2 * 0.66, d.y * 0.75 + d.x * s2 * 0.66, 0.12))
                parts.append(thread(m, m + out * reach * 0.42, 0.11))
    parts.append(thread(Vector(spine(1)), Vector(spine(1)) + Vector((0, 0.4, 0.02)), 0.12))
    return join(*parts)


new_variant('v06', [('herb', dill())])


# v07 Chives: six hollow batons cut on the slant, lying where they fell.
def baton(at, turn, length, r=0.115):
    sides = 8
    points, uvs, faces = [], [], []
    for ring, (end, rr) in enumerate(((0, r), (1, r), (1, r * 0.55), (0, r * 0.55))):
        for j in range(sides):
            a = TAU * j / sides
            slant = 0.16 * math.sin(a) * (1 if end else 1)
            points.append((rr * math.cos(a), (end - 0.5) * length + slant, r + rr * math.sin(a) + 0.04 * (1 - (2 * end - 1) ** 2)))
            # The cut rim pale (the leaf skin's centre vein), the rod itself deep green.
            uvs.append((0.45 + 0.4 * end, 0.5 if ring in (2, 3) else 0.12))
    for a, b in ((0, 1), (1, 2), (2, 3), (3, 0)):
        for j in range(sides):
            k = (j + 1) % sides
            faces.append((a * sides + j, a * sides + k, b * sides + k, b * sides + j))
    return moved((points, faces, uvs), Matrix.Translation(at) @ Matrix.Rotation(turn, 4, 'Z'))


new_variant('v07', [('herb', join(
    baton((-0.6, -0.55, 0), 0.5, 1.0), baton((0.45, -0.75, 0), -0.9, 0.85), baton((0.05, 0.1, 0), 1.35, 1.05),
    baton((-0.65, 0.65, 0), -0.35, 0.9), baton((0.7, 0.45, 0), 0.2, 1.1), baton((0.1, 1.0, 0), -1.2, 0.8),
))])

check_and_export('herb-garnish', 2500, thin=('v01', 'v02', 'v03', 'v04', 'v05', 'v06'))
