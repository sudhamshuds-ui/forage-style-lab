"""Tuiles, wafers and caramel crisps. One mesh, `crisp`. Map for the flesh skin: x 0 the pale middle,
toward 1 the browned edge (the edge of every hole too: that is what makes it read as lace)."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *  # noqa: E402,F403

start()


def ragged(length, width, n, rough, seed, square=2.4):
    """A baked biscuit's outline: a long soft oval, its edge uneven."""
    out = []
    for i in range(n):
        a = TAU * i / n
        c, s = math.cos(a), math.sin(a)
        r = 1 / (abs(c) ** square + abs(s) ** square) ** (1 / square)
        r *= 1 + rough * (0.6 * math.sin(a * 7 + seed) + 0.5 * math.sin(a * 13 + seed * 2) + 0.5 * wob(c * 2, s * 2, 0, seed))
        out.append((c * r * width / 2, s * r * length / 2))
    return out


def lace(outline, count, small, big, seed, gap=0.2):
    """Round holes scattered over the biscuit, never touching each other or the edge."""
    xs, ys = [p[0] for p in outline], [p[1] for p in outline]
    holes = []
    for i in range(count * 40):
        if len(holes) == count:
            break
        u, v = (i * 0.7548776662 + seed * 0.37) % 1, (i * 0.5698402909 + seed * 0.61) % 1
        x, y = min(xs) + (max(xs) - min(xs)) * u, min(ys) + (max(ys) - min(ys)) * v
        r = small + (big - small) * ((i * 0.618 + seed) % 1) ** 1.6
        if not inside((x, y), outline) or to_line((x, y), outline, True) < r + gap:
            continue
        if any(math.hypot(x - hx, y - hy) < r + hr + gap for hx, hy, hr in holes):
            continue
        holes.append((x, y, r))
    return [[(x + r * (1 + 0.16 * math.sin(2 * TAU * k / 8 + i)) * math.cos(TAU * k / 8), y + r * math.sin(TAU * k / 8)) for k in range(8)] for i, (x, y, r) in enumerate(holes)]


def browned(middle, seed, reach=0.42):
    def band(x, y, d):
        return min(1.0, max(0.05, middle + 0.14 * wob(x * 0.9, y * 0.9, 0, seed) + (0.95 - middle) * (1 - smooth(0.0, reach, d))))
    return band


def curl(radius, ripple=0.0, seed=0.0):
    """Baked over a rolling pin: bent across, lying on its back like a roof tile's channel."""
    def place(x, y, up):
        a = x / radius
        r = radius - up
        return (r * math.sin(a), y, radius - r * math.cos(a) + ripple * math.sin(y * 2.1 + x * 1.3 + seed) + 0.04 * wob(x, y, 0, seed))
    return place


def level(ripple, seed):
    return lambda x, y, up: (x, y, up + ripple * math.sin(y * 1.7 + x * 1.1 + seed) + 0.05 * wob(x * 0.8, y * 0.8, 1, seed))


# v01 The curled tuile: lacy, its edge ragged and brown.
edge = ragged(7.0, 4.3, 56, 0.045, 1.0)
new_variant('v01', [('crisp', plate(edge, lace(edge, 13, 0.14, 0.3, 1), 0.62, curl(1.75, 0.05, 1), 0.2, browned(0.38, 1)))])

# v02 A flat lacy wafer.
edge = ragged(6.5, 3.0, 52, 0.05, 2.3)
new_variant('v02', [('crisp', plate(edge, lace(edge, 11, 0.13, 0.27, 2), 0.58, level(0.05, 2), 0.18, browned(0.42, 2)))])


# v03 A cigar: a wafer rolled into a hollow tube, its spiral showing at the ends.
def cigar(length, turns, inner, wall):
    n, m = 46, 7
    points, uvs, faces = [], [], []
    for side in (0, 1):
        for i in range(n + 1):
            t = i / n
            a = t * turns * TAU + 2.2
            r = inner + (wall * 1.12) * t * turns + wall * side
            for j in range(m + 1):
                y = (j / m - 0.5) * length * (1 + 0.012 * math.sin(a * 3))
                points.append((r * math.cos(a), y + 0.05 * math.sin(a * 2), r * math.sin(a)))
                uvs.append((min(1.0, 0.45 + 0.45 * abs(2 * j / m - 1) ** 4 + 0.3 * smooth(0.9, 1, t) + 0.12 * wob(y, a, 0, 3)), 0))
    at = lambda side, i, j: side * (n + 1) * (m + 1) + i * (m + 1) + j
    for i in range(n):
        for j in range(m):
            faces.append((at(1, i, j), at(1, i, j + 1), at(1, i + 1, j + 1), at(1, i + 1, j)))
            faces.append((at(0, i, j), at(0, i + 1, j), at(0, i + 1, j + 1), at(0, i, j + 1)))
        for j in (0, m):
            faces.append((at(0, i, j), at(1, i, j), at(1, i + 1, j), at(0, i + 1, j)))
    for i in (0, n):
        for j in range(m):
            faces.append((at(0, i, j), at(0, i, j + 1), at(1, i, j + 1), at(1, i, j)))
    return points, faces, uvs


new_variant('v03', [('crisp', cigar(7.6, 2.2, 0.24, 0.11))])


def shard(corners, step, place, thick, seed, bubbles=0):
    """A broken piece of brittle: straight snapped edges, its corners just softened."""
    outline = []
    for i, p in enumerate(corners):
        a, b = corners[i - 1], corners[(i + 1) % len(corners)]
        for q, w in ((a, 0.14), (b, 0.14)):
            d = math.hypot(q[0] - p[0], q[1] - p[1])
            outline.append((p[0] + (q[0] - p[0]) / d * w, p[1] + (q[1] - p[1]) / d * w))
    dense = []
    for i, p in enumerate(outline):
        q = outline[(i + 1) % len(outline)]
        n = max(1, round(math.hypot(q[0] - p[0], q[1] - p[1]) / 0.4))
        dense += [(p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n) for k in range(n)]
    return plate(dense, lace(dense, bubbles, 0.1, 0.18, seed, 0.16) if bubbles else [], step, place, thick, lambda x, y, d: min(1, max(0, 0.3 + 0.35 * wob(x * 1.2, y * 1.2, 0, seed) + 0.45 * (1 - smooth(0, 0.22, d)))), 0.04)


# v04 Brittle: a thick angular shard, a few bubbles caught in it.
new_variant('v04', [('crisp', shard([(-1.2, -2.1), (0.5, -2.35), (1.3, -0.5), (0.9, 1.4), (-0.1, 2.35), (-0.9, 0.7)], 0.42,
                                    lambda x, y, up: (x, y, up + 0.07 * wob(x, y, 0, 4) + 0.04 * abs(wob(x * 2.4, y * 2.4, 0, 5)) * (1 if up > 0 else 0)), 0.36, 4, 4))])

# v05 A thin caramel shard, bent while it was warm.
new_variant('v05', [('crisp', shard([(-1.0, -2.7), (0.7, -2.2), (1.15, 0.2), (0.25, 2.9), (-0.55, 1.5), (-1.15, -0.4)], 0.42, curl(2.1, 0.05, 5), 0.17, 5, 3))])


# v06 Filo: three crisp ruffled leaves, one on another.
def filo():
    parts = []
    for n, (turn, lift, size) in enumerate(((0.0, 0.0, 1.0), (0.35, 0.24, 0.86), (-0.3, 0.5, 0.7))):
        edge = ragged(5.9 * size, 3.3 * size, 40, 0.07, 6.1 + n * 1.7, 3.2)

        def place(x, y, up, n=n, lift=lift, turn=turn):
            z = lift + up + 0.2 * math.sin(x * 3.4 + y * 0.9 + n * 2) * (0.5 + 0.5 * abs(x)) + 0.14 * math.sin(y * 2.6 + n) + 0.12 * x * x * 0.5
            c, s = math.cos(turn), math.sin(turn)
            return (x * c - y * s, x * s + y * c, z)

        parts.append(plate(edge, [], 0.48, place, 0.13, browned(0.3, 6 + n, 0.5)))
    return join(*parts)


new_variant('v06', [('crisp', filo())])

# v07 A round of cheese lace: many holes, a frilled brown edge.
edge = ragged(4.7, 4.6, 60, 0.05, 7.7, 2.0)
new_variant('v07', [('crisp', plate(edge, lace(edge, 24, 0.13, 0.3, 7, 0.17), 0.6, level(0.07, 7), 0.19, browned(0.5, 7, 0.3)))])


# v08 Spun caramel: a small loose nest of threads (1.3 mm, the finest the painter keeps).
def nest():
    parts = []
    for n in range(6):
        tilt, yaw, r = 0.28 * math.sin(n * 2.1), n * 1.05, 1.25 + 0.14 * math.cos(n * 1.7)
        path = []
        for i in range(27):
            a = TAU * 1.15 * i / 26 + n
            rr = r * (1 - 0.12 * i / 26 + 0.07 * math.sin(a * 3 + n))
            p = Vector((rr * math.cos(a), rr * 1.12 * math.sin(a), 0.42 + 0.1 * n + 0.2 * math.sin(a * 2 + n)))
            path.append(Matrix.Rotation(yaw, 4, 'Z') @ Matrix.Rotation(tilt, 4, 'X') @ p)
        parts.append(rod(path, 0.07, 5, lambda t, a: (0.35 + 0.4 * abs(math.sin(t * 9)), 0)))
    return join(*parts)


new_variant('v08', [('crisp', nest())])

check_and_export('tuile-crisp', 2500)
