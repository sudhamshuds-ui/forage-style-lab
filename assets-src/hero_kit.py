"""
The kit for the hero dishes (docs/forage-specs/blender-asset-list.md, section 0): a burger, a cake
slice, a pan. Same frame as lib.py: CENTIMETRES, Z up, the long side along Y, the front toward -Y.

A hero is one GLB, `hero-<id>.glb`: one empty per variant (v01, v02, ...), and in each
  - shell meshes named by role (`bun`, `cream`), the same mesh reused wherever it repeats;
  - `group~role` for a shell part that comes down on whatever was filled in under it (a bun's top);
  - `slot_<name>_<n>` empties: where an ingredient goes, its facing, and its size in cm as its scale.

Run some:   blender -b --factory-startup -P assets-src/heroes_h01.py -- [--only burger] [--sheet folder]
Every shell part is checked as a solid (lib.py's make_solid) before it is written.
"""
import math
import os
import random as _random
import sys

import bpy
import numpy as np
from mathutils import Euler, Matrix, Vector
from mathutils.geometry import delaunay_2d_cdt

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
from lib import TAU, inside, join, moved, smooth, spun, triangles, wob

# (A variant may hold parts that never show together: a burger's four patties. This counts them all.)
BUDGET = 48000
KILOBYTES = 500

sin, cos, pi = math.sin, math.cos, math.pi


# ---------- lines ----------

def soft(points, n):
    """`n`+1 points evenly along a smooth line through `points` (2D or 3D); its ends stay put."""
    p = [np.array(q, dtype=float) for q in points]
    if len(p) == 2:
        dense = [p[0] + (p[1] - p[0]) * t for t in np.linspace(0, 1, 40)]
    else:
        ext = [2 * p[0] - p[1]] + p + [2 * p[-1] - p[-2]]
        dense = []
        for i in range(1, len(ext) - 2):
            a, b, c, d = ext[i - 1:i + 3]
            for t in np.linspace(0, 1, 24, endpoint=False):
                dense.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
        dense.append(p[-1])
    return even(dense, n)


def even(points, n):
    """`n`+1 points evenly along a line of points."""
    p = np.array(points, dtype=float)
    s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))])
    at = np.linspace(0, s[-1], n + 1)
    return [tuple(float(np.interp(x, s, p[:, k])) for k in range(p.shape[1])) for x in at]


def rounded(poly, r, count=48):
    """A closed 2D polygon with its corners rounded by `r`, as `count` points evenly round it."""
    n = len(poly)
    line = []
    rr = r if isinstance(r, (list, tuple)) else [r] * n
    for i in range(n):
        a, b, c = (np.array(poly[k % n], dtype=float) for k in (i - 1, i, i + 1))
        u, v = (a - b), (c - b)
        lu, lv = np.linalg.norm(u), np.linalg.norm(v)
        d = min(rr[i], lu * 0.49, lv * 0.49)
        p, q = b + u / lu * d, b + v / lv * d
        for t in np.linspace(0, 1, 9):
            line.append((1 - t) ** 2 * p + 2 * t * (1 - t) * b + t * t * q)
    line.append(line[0])
    return even(line, count)[:-1]


def oval(a, b=None, count=40, power=2.0, rough=0.0, seed=1.0):
    """An oval or a rounded box (a high `power`), `a` and `b` its half sides along x and y."""
    b = a if b is None else b
    line = []
    for i in range(count * 4 + 1):
        t = TAU * i / (count * 4)
        c, s = cos(t), sin(t)
        k = 1 / (abs(c) ** power + abs(s) ** power) ** (1 / power) * (1 + rough * wob(c * 1.6, s * 1.6, 0, seed))
        line.append((c * k * a, s * k * b))
    line[-1] = line[0]
    return even(line, count)[:-1]


def sector(radius, angle, count=48, corner=0.35, start=None):
    """A wedge of a round (a cake slice): its tip toward -Y, its back an arc."""
    half = angle / 2
    arc = [(radius * sin(t), radius * cos(t)) for t in np.linspace(half, -half, 9)]
    poly = [(0, 0)] + arc
    r = [corner] + [corner] + [0.01] * 7 + [corner]
    pts = rounded(poly, r, count)
    return [(x, y - radius / 2) for x, y in pts]


# ---------- shapes: each gives (points, faces, uvs), closed ----------

def lathe(profile, n=None, seg=36, u=1.0, shape=None, bump=None, uv=None, smoothly=True):
    """
    Spun round the upright axis from a profile of (radius, height), the first and last on the axis.
    `shape(a)` stretches the radius by angle (a fluted case, a square dish); `bump(x, y, z)` moves
    each point out from the axis line; `u` is the map (or `uv(t, a, r, z)`).
    """
    line = soft(profile, n or 22) if smoothly else (even(profile, n) if n else [tuple(map(float, p)) for p in profile])
    last = len(line) - 1

    def point(k, a):
        r, z = line[k]
        r = 0.0 if k in (0, last) else max(0.0, r)
        s = shape(a) if shape and r else 1.0
        x, y = r * s * cos(a), r * s * sin(a)
        if bump and r:
            d = bump(x, y, z)
            x, y, z = x + cos(a) * d * 0.6, y + sin(a) * d * 0.6, z + d * 0.6
        return (x, y, z)

    return spun(last, seg, point, (lambda k, a: (uv(k / last, a, line[k][0], line[k][1]), a / TAU)) if uv else (lambda k, a: (u, a / TAU)))


def slab(outline, h, edge=0.2, face=(0.15, 0.6), side=1.0, top=None, bottom=None, rings=4, bow=0.0, uv=None):
    """
    A flat shape (seen from above) with a soft edge, `h` thick, its underside at z = 0: a slice of
    bread, a board, a layer of cake. The outline is any shape its middle can see all of. `face` is the
    map from the middle of a face to its rim, `side` the map round the edge. `top(x, y)` raises the top.
    """
    cx = sum(p[0] for p in outline) / len(outline)
    cy = sum(p[1] for p in outline) / len(outline)
    edge = min(edge, h * 0.49)
    rows = [(0.0, h, 0, face[0])]
    for i in range(1, rings + 1):
        f = i / (rings + 0.6)
        rows.append((f, h, 0, face[0] + (face[1] - face[0]) * f))
    for t in (0.0, 0.35, 0.7, 1.0):
        rows.append((1, h - edge * (1 - cos(t * pi / 2)), edge * (1 - sin(t * pi / 2)), side if t > 0.2 else face[1]))
    if h > edge * 3.2:
        rows.append((1, h / 2, -bow, side))
    low = [(f, h - z if z != h else 0.0, d, u) for f, z, d, u in rows[:-1 if h > edge * 3.2 else None]]
    rows += low[::-1]
    n = len(outline)

    def point(k, a):
        f, z, d, _ = rows[k]
        x, y = outline[round(a / TAU * n) % n]
        x, y = x - cx, y - cy
        l = math.hypot(x, y) or 1
        s = f * max(0.0, 1 - d / l)
        x, y = cx + x * s, cy + y * s
        up = smooth(0, h, z)
        z = z + (top(x, y) * up if top else 0) + (bottom(x, y) * (1 - up) if bottom else 0)
        return (x, y, z)

    return spun(len(rows) - 1, n, point, lambda k, a: (uv(*point(k, a), rows[k][3]) if uv else rows[k][3], a / TAU))


def tube(path, r, n=24, seg=10, u=1.0, section=None, flat=1.0, uv=None, ends=1.0, smoothly=True):
    """
    A round body along a line (a sausage, a chip, a noodle), its ends rounded. `r` a number or r(t);
    `section(t, a)` shapes it round; `flat` squashes it upright; `ends` how round the ends are (0 blunt).
    """
    line = [Vector(p) for p in (soft(path, n) if smoothly else even(path, n))]
    length = sum((b - a).length for a, b in zip(line, line[1:]))
    rr = r if callable(r) else (lambda t: r)
    side = None
    frames = []
    for i in range(n + 1):
        along = (line[min(i + 1, n)] - line[max(i - 1, 0)]).normalized()
        if side is None:
            side = along.cross(Vector((0, 0, 1)) if abs(along.z) < 0.95 else Vector((0, 1, 0))).normalized()
        else:
            side = (side - along * side.dot(along)).normalized()
        frames.append((along, side, side.cross(along)))
    # Each end: a pole, then a few rows swelling to the full width.
    caps = [0.0, 0.5, 0.85, 1.0] if ends else [0.0, 1.0]
    rows = []
    for c in caps:
        rows.append((0, c, -1))
    rows += [(i, 1.0, 0) for i in range(1, n)]
    for c in reversed(caps):
        rows.append((n, c, 1))

    def point(k, a):
        i, c, e = rows[k]
        t = i / n
        along, s, up = frames[i]
        w = rr(t) * (section(t, a) if section else 1) * c
        out = rr(t) * ends * 0.75 * (math.sqrt(max(0, 1 - c * c))) * e
        p = line[i] + along * out + s * (w * cos(a)) + up * (w * sin(a) * flat)
        return tuple(p)

    return spun(len(rows) - 1, seg, point, lambda k, a: (uv(rows[k][0] / n, a) if uv else u, a / TAU))


def thick(rows, cols, at, t=0.2, u=(0.6, 1.0), uv=None, wrap=False):
    """
    A bent sheet with a thickness (a taco shell, a crepe, melted cheese): `at(u, v)` with both 0 to 1
    gives its middle. `u` is the map on its first and second side. `wrap` closes v onto itself (a cone).
    """
    if callable(u):
        u, uv = (0.6, 1.0), u
    m = cols if wrap else cols + 1
    grid = [[Vector(at(i / rows, j / cols)) for j in range(m)] for i in range(rows + 1)]
    th = t if callable(t) else (lambda a, b: t)

    def normal(i, j):
        a = grid[min(i + 1, rows)][j] - grid[max(i - 1, 0)][j]
        b = (grid[i][(j + 1) % m] - grid[i][j - 1]) if wrap else grid[i][min(j + 1, cols)] - grid[i][max(j - 1, 0)]
        v = a.cross(b)
        return v.normalized() if v.length > 1e-9 else Vector((0, 0, 1))

    points, uvs, faces = [], [], []
    for side in (1, -1):
        for i in range(rows + 1):
            for j in range(m):
                rim = i in (0, rows) or (not wrap and j in (0, cols))
                d = th(i / rows, j / cols) / 2 * (0.7 if rim else 1)
                points.append(tuple(grid[i][j] + normal(i, j) * d * side))
                uvs.append((uv(i / rows, j / cols, side) if uv else u[0 if side > 0 else 1], j / cols))
    size = (rows + 1) * m
    cell = lambda i, j: i * m + (j % m)
    for i in range(rows):
        for j in range(cols):
            q = (cell(i, j), cell(i, j + 1), cell(i + 1, j + 1), cell(i + 1, j))
            faces.append(q)
            faces.append(tuple(size + k for k in q[::-1]))
    rim = []
    if wrap:
        rim = [[cell(0, j) for j in range(cols)] + [cell(0, 0)], [cell(rows, j) for j in range(cols)] + [cell(rows, 0)]]
    else:
        loop = [cell(0, j) for j in range(cols)] + [cell(i, cols) for i in range(rows)] + [cell(rows, j) for j in range(cols, 0, -1)] + [cell(i, 0) for i in range(rows, 0, -1)]
        rim = [loop + [loop[0]]]
    for line in rim:
        for a, b in zip(line, line[1:]):
            faces.append((a, b, size + b, size + a))
    return points, faces, uvs


def blob(r, seed=1.0, rough=0.12, freq=1.0, rows=9, seg=12, u=1.0, stretch=(1, 1, 1), uv=None, foot=0.0):
    """A lumpy ball (a fritter, a meatball, a crumb); `foot` presses its underside flat."""
    def point(k, a):
        b = pi * k / rows
        x, y, z = sin(b) * cos(a), sin(b) * sin(a), cos(b)
        if k in (0, rows):
            x = y = 0.0
        d = r * (1 + rough * wob(x * freq * 1.5, y * freq * 1.5, z * freq * 1.5, seed))
        z = z * d
        if foot and z < -r * (1 - foot):
            z = -r * (1 - foot) + (z + r * (1 - foot)) * 0.12
        return (x * d * stretch[0], y * d * stretch[1], z * stretch[2])

    return spun(rows, seg, point, lambda k, a: (uv(*point(k, a)) if uv else u, a / TAU))


def poured(r, over, t=0.28, z=0.0, seg=48, dome=0.0, fall=0.0, u=(0.2, 0.9), rows=6, shape=None):
    """
    Something poured over a round top (syrup, hollandaise, icing): a skin `t` thick lying on a top of
    radius `r` at height `z`, running `over(a)` cm down its side; `fall` how far the side leans out.
    """
    def point(k, a):
        n = rows + 5
        s = shape(a) if shape else 1.0
        deep = over(a)
        inner = k > n
        i = k if not inner else 2 * n + 1 - k
        th = t if not inner else 0.0
        if i == 0:
            return (0, 0, z + dome + th)
        if i <= rows:
            f = i / rows
            rr, zz = (r - 0.12) * f, z + dome * (1 - f * f) + th
        else:
            f = (i - rows) / (n - rows)
            bead = 1 + 0.35 * sin(min(1, f * 1.1) * pi) * min(1, deep / 1.2)
            rr, zz = r + fall * f * deep + th * (bead if f < 1 else 0.45), z + th * (1 - smooth(0, 0.4, f)) - deep * f
            if inner:
                rr -= 0.16
                zz += 0.05
        return (rr * s * cos(a), rr * s * sin(a), zz)

    n = rows + 5
    return spun(2 * n + 1, seg, point, lambda k, a: (u[0] + (u[1] - u[0]) * min(1, (k if k <= n else 2 * n + 1 - k) / n), a / TAU))


def coat(profile, reach, t=0.25, seg=48, rows=12, u=(0.2, 0.9), shape=None, bead=0.5, smoothly=True):
    """
    Something poured over a round body (icing, syrup, hollandaise): a skin following the body's own
    profile of (radius, height) from the top of its axis, `reach(a)` cm of it, with a fat lower edge.
    """
    line = soft(profile, 80) if smoothly else even(profile, 80)
    p = np.array(line)
    along = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))])

    def at(s):
        r, z = float(np.interp(s, along, p[:, 0])), float(np.interp(s, along, p[:, 1]))
        r2, z2 = float(np.interp(s + 0.05, along, p[:, 0])), float(np.interp(s + 0.05, along, p[:, 1]))
        r1, z1 = float(np.interp(max(0, s - 0.05), along, p[:, 0])), float(np.interp(max(0, s - 0.05), along, p[:, 1]))
        d = math.hypot(r2 - r1, z2 - z1) or 1
        return r, z, -(z2 - z1) / d, (r2 - r1) / d

    def point(k, a):
        inner = k > rows
        i = k if not inner else 2 * rows + 1 - k
        f = i / rows
        r, z, nr, nz = at(f * reach(a))
        th = -0.06 if inner else t * (1 + bead * math.exp(-((f - 0.9) / 0.08) ** 2)) * (1 if f < 1 else 0.35)
        s = shape(a) if shape else 1.0
        # (The thickness stays in cm however the shape stretches the body.)
        r = max(0.0, r * s + nr * th) if i else 0.0
        return (r * cos(a), r * sin(a), z + nz * th)

    return spun(2 * rows + 1, seg, point, lambda k, a: (u[0] + (u[1] - u[0]) * (k if k <= rows else 2 * rows + 1 - k) / rows, a / TAU))


def drips(base, deep, seed=1.0, lobes=7):
    """How far a pour reaches round its edge: `base` cm, with runs up to `deep` further."""
    return lambda a: base + deep * max(0.0, 0.5 * sin(a * lobes + seed) + 0.5 * sin(a * (lobes * 0.6 // 1) + seed * 2.3)) ** 1.5


def heap(r, h, seed=1.0, rough=0.1, seg=36, rows=10, power=1.6, u=(0.3, 0.9), freq=0.9, shape=None, fine=0.0):
    """A mound with a flat foot (mash, rice, a filling): `h` high in the middle, lumpy."""
    def point(k, a):
        if k == rows + 1:
            return (0, 0, 0)
        f = sin(pi / 2 * k / rows)
        s = (shape(a) if shape else 1) * (1 + rough * 0.6 * wob(cos(a) * 1.3, sin(a) * 1.3, 0, seed))
        x, y = r * f * s * cos(a), r * f * s * sin(a)
        z = h * (1 - f ** power) if k < rows else 0
        if 0 < k < rows or k == 0:
            z = max(0.02, z + (rough * h * wob(x * freq, y * freq, 3, seed) + fine * wob(x * 4, y * 4, 1, seed)) * (1 - f ** 4))
        return (x, y, z)

    return spun(rows + 1, seg, point, lambda k, a: (u[0] + (u[1] - u[0]) * min(1, k / rows), a / TAU))


def vessel(r, h, wall=0.35, floor=0.4, foot=None, shape=None, seg=48, lip=0.0, round_=0.8, u=1.0, inner=None):
    """A dish, pan, bowl, cup or jar: an outside wall, a rim, an inside wall and floor."""
    foot = r * 0.8 if foot is None else foot
    e = min(round_, h * 0.45)
    rr = r - wall
    ri = foot - wall * 0.7
    profile = [(0, 0), (foot * 0.5, 0), (foot, 0), (foot + (r - foot) * 0.45, e * 0.35), (r, h * 0.6 + e * 0.1), (r + lip, h - 0.08), (r + lip - wall * 0.45, h), (rr + lip * 0.6, h - 0.1),
               (rr, h * 0.6 + e * 0.1), (ri + (rr - ri) * 0.5, floor + e * 0.4), (ri, floor), (ri * 0.5, floor), (0, floor)]
    return lathe(profile, seg=seg, shape=shape, u=u, smoothly=False)


def straight(r, h, wall=0.3, floor=0.3, shape=None, seg=48, r2=None, u=1.0):
    """A straight-sided dish (a ramekin, a baking dish, a box): `r2` its rim when it opens out."""
    R = r2 or r
    at = lambda z: r + (R - r) * z / h
    profile = [(0, 0), (r * 0.55, 0), (r - 0.18, 0), (at(0.18), 0.18), (at(h * 0.5), h * 0.5), (at(h) + 0.02, h - 0.1), (at(h) - wall * 0.3, h), (at(h) - wall * 0.8, h - 0.03), (at(h) - wall, h - 0.14),
               (at(h * 0.5) - wall, h * 0.5), (at(floor) - wall, floor + 0.2), (at(floor) - wall - 0.2, floor), (r * 0.5, floor), (0, floor)]
    return lathe(profile, seg=seg, shape=shape, u=u, smoothly=False)


def boxy(a, b, power=7):
    """The `shape` that turns a round of radius 1 into a rounded box of half sides a (x) and b (y)."""
    return lambda t: 1 / (abs(cos(t) / a) ** power + abs(sin(t) / b) ** power) ** (1 / power)


def egg_shape(length=5.6, width=4.3, rows=12, seg=18, u=1.0):
    """An egg lying along Y, its blunt end toward +Y."""
    def point(k, a):
        b = pi * k / rows
        y = cos(b)
        r = sin(b) * (1 + 0.12 * y) if 0 < k < rows else 0
        return (r * cos(a) * width / 2, y * length / 2, r * sin(a) * width / 2)
    return spun(rows, seg, point, lambda k, a: (u, a / TAU))


def pressed(part, lo=-1e9, hi=1e9, keep=0.06):
    """Pressed flat below `lo` and above `hi` (cut level, as a split bun or a sole)."""
    points, faces, uvs = part
    z = lambda v: lo + (v - lo) * keep if v < lo else hi + (v - hi) * keep if v > hi else v
    return [(p[0], p[1], z(p[2])) for p in points], faces, uvs


def bent(part, fn):
    """Every point moved by `fn(x, y, z)`."""
    points, faces, uvs = part
    return [tuple(fn(*p)) for p in points], faces, uvs


def fluted(n=26, amount=0.035):
    return lambda a: 1 + amount * cos(a * n)


def both(f, g):
    return lambda a: f(a) * g(a)


def crescent(length=12.0, width=5.0, height=4.0, curve=3.0, steps=7, seg=18, seed=1.0):
    """A croissant lying on its points' plane: fat in the middle, stepped where each layer of dough ends."""
    path = [((t - 0.5) * length * (1 - 0.18 * (2 * t - 1) ** 2), curve * (1 - (2 * t - 1) ** 2) - curve / 2, height * 0.46) for t in np.linspace(0, 1, 13)]
    def r(t):
        s = abs(2 * t - 1) * steps / 2
        f = s + 0.5
        step = f - math.floor(f)
        return width / 2 * (max(0.0, cos(pi / 2 * abs(2 * t - 1) ** 1.35)) ** 0.75 * 0.96 + 0.1) * (1.07 - 0.17 * step ** 1.5)
    body = tube(path, r, 62, seg, flat=height / width, ends=0.6, section=lambda t, a: 1 + 0.03 * wob(t * 9, cos(a) * 2, sin(a) * 2, seed))
    return pressed(body, 0.35)


def swirl(r=1.3, h=2.0, turns=2.5, seg=10, n=46):
    """A piped swirl of cream."""
    path = [((r * (1 - t) ** 0.8) * cos(TAU * turns * t), (r * (1 - t) ** 0.8) * sin(TAU * turns * t), 0.35 * r + h * t ** 1.15) for t in np.linspace(0, 1, 40)]
    return join(tube(path, lambda t: r * 0.48 * (1 - t) ** 0.6 + 0.06, n, seg), place(blob(r * 0.95, rough=0, rows=7, stretch=(1, 1, h / r * 0.7)), (0, 0, r * 0.5)))


SLICE = [(-4.5, -4.4), (4.5, -4.4), (4.45, 1.8), (5.0, 3.0), (4.2, 4.9), (0, 5.3), (-4.2, 4.9), (-5.0, 3.0), (-4.45, 1.8)]


def slice_shape(k=1.0, count=52):
    """The outline of a slice of tin bread."""
    return [(x * k, y * k) for x, y in rounded(SLICE, [0.8, 0.8, 0.6, 1.2, 1.6, 2, 1.6, 1.2, 0.6], count)]


def bread(outline, t=1.35, crust='loaf', face='breadCut', seed=1.0, toasted=0.0):
    """A slice of bread: its crust round the edge, its crumb on both faces."""
    rough = lambda s: (lambda x, y: 0.05 * wob(x * 2.2, y * 2.2, 0, s))
    inner = [(x * 0.955, y * 0.955) for x, y in outline]
    return (crust, slab(outline, t, 0.28, (0.9, 0.9), 1.0, rings=1)), (face, join(place(slab(inner, 0.2, 0.09, (0.25 + toasted, 0.6 + toasted), 0.7, rings=4, top=rough(seed)), (0, 0, t - 0.12)), place(slab(inner, 0.2, 0.09, (0.25, 0.6), 0.7, rings=1), (0, 0, -0.08))))


def crumb(outline, h, edge=0.09, face=(0.25, 0.6), side=0.7, seed=1.0, rough=0.05, step=0.62):
    """
    The crumb of a slice, as `slab` but with even small triangles over its faces instead of a wheel of long
    ones: nothing runs out from the middle, in its shape or its colour. Paler over its whole middle, toasted
    toward the crust and in soft patches.
    """
    n = len(outline)
    cx, cy = sum(p[0] for p in outline) / n, sum(p[1] for p in outline) / n
    line = np.array(outline, dtype=float)
    a, b = line, np.roll(line, -1, axis=0)

    def off(x, y):
        """How far a point is from the edge."""
        ab, ap = b - a, np.array([x, y]) - a
        t = np.clip((ap * ab).sum(1) / np.maximum((ab * ab).sum(1), 1e-9), 0, 1)
        return float(np.min(np.linalg.norm(ap - ab * t[:, None], axis=1)))

    def ring(d):
        out = []
        for x, y in outline:
            l = math.hypot(x - cx, y - cy) or 1
            out.append((cx + (x - cx) * (1 - d / l), cy + (y - cy) * (1 - d / l)))
        return out

    colour = lambda x, y: face[0] + (face[1] - face[0]) * smooth(1.7, 0.0, off(x, y)) + 0.05 * wob(x * 0.55, y * 0.55, 3, seed)
    rim = ring(edge)
    # The points inside: a honeycomb, each a little off its place, clear of the rim.
    r = chance(seed * 7 + 3)
    xs, ys = [p[0] for p in rim], [p[1] for p in rim]
    inner = []
    row = 0
    y = min(ys)
    while y < max(ys):
        x = min(xs) + (step / 2 if row % 2 else 0)
        while x < max(xs):
            q = (x + r.uniform(-0.1, 0.1) * step, y + r.uniform(-0.1, 0.1) * step)
            if inside(q, rim) and off(*q) > edge + step * 0.5:
                inner.append(q)
            x += step
        y += step * 0.866
        row += 1
    flat = [Vector(p) for p in rim + inner]
    got, _, tris, was, _, _ = delaunay_2d_cdt(flat, [], [list(range(n))], 1, 1e-7)
    if len(got) != len(flat):
        raise ValueError('crumb: the faces do not keep their points')
    back = [w[0] for w in was]
    tris = [tuple(back[i] for i in f) for f in tris]
    points, uvs, faces = [], [], []
    # Both faces, then the rings of the edge between their rims.
    for z, up in ((h, True), (0.0, False)):
        at = len(points)
        for i, (x, y) in enumerate(rim + inner):
            lift = rough * wob(x * 1.5, y * 1.5, 0, seed) * smooth(0, 0.9, off(x, y) - edge) if up else 0
            points.append((x, y, z + lift))
            uvs.append((colour(x, y), 0.0))
        faces += [tuple(at + i for i in (f if up else f[::-1])) for f in tris]
    m = len(rim) + len(inner)
    loops = [0]
    for t in (0.35, 0.7, 1.0):
        loops.append(len(points))
        for x, y in ring(edge * (1 - sin(t * pi / 2))):
            points.append((x, y, h - edge * (1 - cos(t * pi / 2))))
            uvs.append((side, 0.0))
    for t in (1.0, 0.7, 0.35):
        loops.append(len(points))
        for x, y in ring(edge * (1 - sin(t * pi / 2))):
            points.append((x, y, edge * (1 - cos(t * pi / 2))))
            uvs.append((side, 0.0))
    loops.append(m)
    for p, q in zip(loops, loops[1:]):
        for i in range(n):
            j = (i + 1) % n
            faces.append((p + i, q + i, q + j, p + j))
    return points, faces, uvs


def toast(outline, t=1.35, crust='loaf', face='breadCut', seed=1.0, toasted=0.0):
    """`bread` with an even crumb (23 Dec 2026: the old one's faces showed as rays). `bread` stays for the dishes that are locked."""
    inner = [(x * 0.955, y * 0.955) for x, y in outline]
    return (crust, slab(outline, t, 0.28, (0.9, 0.9), 1.0, rings=1)), (face, join(place(crumb(inner, 0.2, 0.09, (0.25 + toasted, 0.6 + toasted), 0.7, seed), (0, 0, t - 0.12)), place(crumb(inner, 0.2, 0.09, (0.25, 0.6), 0.7, seed + 1, rough=0), (0, 0, -0.08))))


def scoop(r=2.6, seed=1.0):
    """A ball of ice cream: dragged ridges, a ruffled skirt where the spoon let go."""
    def bump(x, y, z):
        a = math.atan2(y, x)
        low = smooth(-0.15 * r, -0.5 * r, z - r * 0.85)
        return 0.06 * r * wob(x * 1.1, y * 1.1, z * 2.6, seed) + 0.03 * r * sin(z * 9 / r + 2 * wob(x, y, 0, seed)) + low * 0.07 * r * sin(a * 9 + seed * 3)
    return lathe([(0, 1.86 * r), (0.5 * r, 1.74 * r), (0.9 * r, 1.25 * r), (1.0 * r, 0.8 * r), (0.97 * r, 0.42 * r), (1.12 * r, 0.22 * r), (1.02 * r, 0.04 * r), (0.6 * r, 0), (0, 0)], 22, 34, bump=bump)


def tumbler(profile, t=0.16, seg=40, shape=None, n=26):
    """A glass from its outside profile (bottom to top), its inside `t` in from it."""
    line = soft(profile, n)
    inner = [(max(0.0, r - t), z + (t * 1.6 if i == 0 else 0)) for i, (r, z) in enumerate(line)]
    return lathe([(0, line[0][1])] + line + [(line[-1][0] - t * 0.5, line[-1][1] + t * 0.4)] + inner[::-1] + [(0, line[0][1] + t * 1.6)], seg=seg, shape=shape, smoothly=False)


def layer(profile, z0, z1, wave=0.12, seed=1.0, inset_=0.2, seg=40, rings=3):
    """A layer in a glass between two heights, following its outside profile, its faces uneven."""
    line = soft(profile, 60)
    rs, zs = [p[0] for p in line], [p[1] for p in line]
    at = lambda z: float(np.interp(z, zs, rs)) - inset_
    prof = [(0, z1)] + [(at(z1) * f, z1) for f in (0.4, 0.75)] + [(at(z1 - 0.02), z1 - 0.02), (at((z0 + z1) / 2), (z0 + z1) / 2), (at(z0 + 0.02), z0 + 0.02), (at(z0) * 0.6, z0), (0, z0)]
    part = lathe(prof, seg=seg, smoothly=False, uv=lambda t, a, r, z: 0.35 if r < at(z1) * 0.8 else 0.75)
    return bent(part, lambda x, y, z: (x, y, z + wave * wob(x * 0.9, y * 0.9, 0, seed + (3 if z > (z0 + z1) / 2 else 0))))


def hoop(r, z, w=0.3, h=0.3, seg=44, shape=None, u=0.4):
    """A closed ring lying flat: a cut rim, a donut, an onion ring."""
    return hoop_of([(r + w * cos(t), z + h * sin(t)) for t in np.linspace(0, TAU, 10, endpoint=False)], seg, shape, u)


def hoop_of(section, seg=44, shape=None, u=0.9, uv=None, bump=None):
    """A closed section of (radius, height) points run all the way round."""
    n = len(section)
    points, uvs = [], []
    for i in range(seg):
        a = TAU * i / seg
        k = shape(a) if shape else 1.0
        for j, (r, z) in enumerate(section):
            x, y = r * k * cos(a), r * k * sin(a)
            if bump:
                d = bump(x, y, z)
                x, y, z = x + cos(a) * d * 0.5, y + sin(a) * d * 0.5, z + d * 0.5
            points.append((x, y, z))
            uvs.append((uv(j / n, a) if uv else u, a / TAU))
    faces = [(i * n + j, ((i + 1) % seg) * n + j, ((i + 1) % seg) * n + (j + 1) % n, i * n + (j + 1) % n) for i in range(seg) for j in range(n)]
    return points, faces, uvs


def bowl(r=9.0, h=6.5, foot=4.2, wall=0.45, seg=56, shape=None):
    """A deep round bowl on a low foot."""
    return lathe([(0, 0.35), (foot * 0.8, 0.35), (foot * 0.86, 0), (foot, 0), (foot * 1.04, 0.5), (r * 0.72, h * 0.22), (r * 0.94, h * 0.6), (r, h - 0.1), (r - wall * 0.4, h + 0.06), (r - wall, h - 0.1),
                  (r * 0.94 - wall, h * 0.6), (r * 0.7 - wall * 0.6, h * 0.22 + wall), (foot * 0.6, 0.9), (0, 0.85)], 40, seg, shape=shape)


def level(r, z, deep=0.5, seg=44, dome=0.0, ripple=0.0, seed=1.0, u=(0.3, 0.9)):
    """The surface of something filling a bowl, its edge tucked under."""
    rows = [(f * r, z + dome * (1 - f * f)) for f in (0, 0.2, 0.4, 0.6, 0.8, 0.94)] + [(r, z - 0.08), (r * 0.97, z - deep), (r * 0.5, z - deep), (0, z - deep)]
    part = lathe(rows, seg=seg, smoothly=False, uv=lambda t, a, rr, zz: u[0] + (u[1] - u[0]) * min(1, rr / r))
    return bent(part, lambda x, y, zz: (x, y, zz + (ripple * wob(x * 0.9, y * 0.9, 0, seed) * smooth(r, r * 0.8, math.hypot(x, y)) if zz > z - 0.1 else 0)))


def noodles(r, z, strands=18, w=0.2, seed=1.0, flat=1.0, n=24, heaped=0.8):
    """A tangle of noodles: strands swept round and across, rising to the middle."""
    c = chance(seed)
    out = []
    for i in range(strands):
        a0, turn = c.uniform(0, TAU), c.choice([-1, 1]) * c.uniform(1.6, 4.2)
        r0, r1 = r * c.uniform(0.25, 0.95), r * c.uniform(0.25, 0.95)
        ph = c.uniform(0, 6)
        pts = []
        for t in np.linspace(0, 1, 16):
            rr = (r0 + (r1 - r0) * t) * (1 + 0.1 * sin(t * 9 + ph))
            a = a0 + turn * t
            pts.append((rr * cos(a), rr * sin(a), z + heaped * (1 - (rr / r) ** 2) + 0.16 * sin(t * 14 + ph) + 0.22 * (i / strands)))
        out.append(tube(pts, w, n, 5, flat=flat, ends=0))
    return join(*out)


def cup(r=2.7, h=1.9, role='dish'):
    """A small dipping dish and what is in it: roles `dish` and `dip`."""
    return (role, vessel(r, h, 0.3, 0.35, foot=r * 0.68, round_=0.8, seg=34)), ('dip', level(r - 0.34, h - 0.4, 0.5, 30, ripple=0.04))


def foot(r=3.3, stem=0.5, z=2.6):
    """A glass's foot and stem, solid."""
    return lathe([(0, z + 0.3), (stem * 1.6, z + 0.1), (stem, z * 0.7), (stem * 1.1, 0.9), (r * 0.55, 0.45), (r, 0.22), (r, 0.0), (r * 0.5, 0.02), (0, 0.05)], 20, 32)


def cone(r=2.7, h=9.5, t=0.24, seg=36, waffle_=True):
    """A waffle cone, its point down at z = 0, open at the top."""
    grid_ = (lambda x, y, z: 0.09 * (max(0, cos(math.atan2(y, x) * 9 + z * 2.2)) ** 6 + max(0, cos(math.atan2(y, x) * 9 - z * 2.2)) ** 6)) if waffle_ else None
    return lathe([(0, 0), (0.32, 0.12), (r * 0.5, h * 0.46), (r, h), (r - t * 0.5, h + 0.1), (r - t, h - 0.05), (r * 0.5 - t, h * 0.5), (0, h * 0.2)], 40, seg, bump=grid_, smoothly=False)


def fry(L=6.5, w=0.62, seed=1):
    c = chance(seed)
    b = c.uniform(-0.35, 0.35)
    return tube([(0, -L / 2, 0), (b, 0, 0.1 * b), (0, L / 2, 0)], w * 0.72, 8, 8, section=lambda t, a: 1 / (abs(cos(a)) ** 5 + abs(sin(a)) ** 5) ** 0.2, ends=0.15)


def bar(x0, y0, x1, y1, w, h):
    """A soft-edged bar lying from one point to another."""
    d = math.hypot(x1 - x0, y1 - y0)
    return place(slab(rounded([(-w / 2, -d / 2), (w / 2, -d / 2), (w / 2, d / 2), (-w / 2, d / 2)], w * 0.3, 14), h, min(w, h) * 0.3, (0.7, 0.9), 0.95, rings=1), ((x0 + x1) / 2, (y0 + y1) / 2, 0), turn=math.degrees(math.atan2(y1 - y0, x1 - x0)) - 90)


def place(part, at=(0, 0, 0), turn=0, tip=0, roll=0, scale=1):
    """A part moved: tipped about X, rolled about Y, then turned about Z (degrees)."""
    s = scale if isinstance(scale, (tuple, list)) else (scale,) * 3
    m = Matrix.Translation(at) @ Matrix.Rotation(math.radians(turn), 4, 'Z') @ Matrix.Rotation(math.radians(roll), 4, 'Y') @ Matrix.Rotation(math.radians(tip), 4, 'X') @ Matrix.Diagonal((*s, 1))
    return moved(part, m)


def many(count, make):
    return join(*[make(i) for i in range(count)])


def chance(seed):
    return _random.Random(seed)


# ---------- shared by the final round's dishes ----------

def kept_in(shape, inner, rim, scale=(1, 1, 1), lift=0.0):
    """
    The `fit` that keeps each piece inside a box: `shape` its outline (`boxy`), `inner(z)` how far its inside
    reaches at a height, `rim` its top. A piece that would go through the side slides in until it only touches.
    `scale` and `lift` are how the heap is set in the box.
    """
    def fit(piece):
        points, faces, uvs = piece
        real = lambda p: (p[0] * scale[0], p[1] * scale[1], p[2] * scale[2] + lift)
        if min(real(p)[2] for p in points) > rim:
            return piece
        for _ in range(60):
            worst, push = 0.0, None
            for p in points:
                x, y, z = real(p)
                a, d = math.atan2(y, x), math.hypot(x, y)
                over = d - shape(a) * inner(min(z, rim))
                if over > worst:
                    worst, push = over, (x / d, y / d)
            if worst < 0.01:
                break
            points = [(x - push[0] * worst / scale[0], y - push[1] * worst / scale[1], z) for x, y, z in points]
        return points, faces, uvs
    return fit


def floor_of(profile, n):
    """How high the inside of a spun plate or bowl stands at a distance from its middle (`profile`, `n` as `lathe` had them)."""
    line = soft(profile, n)
    k = max(range(len(line)), key=lambda i: line[i][0])
    up = line[k:][::-1]
    rs, zs = [p[0] for p in up], [p[1] for p in up]
    return lambda r: float(np.interp(r, rs, zs))


def seated(part, floor, base=None):
    """
    Food as it lies in a curved plate (`floor_of`), given where it is on it: nothing of it comes out underneath.
    What is flat below (a nest, a pool) and has its foot at `base` is lifted with the plate as that rises; what
    still meets the plate (a mound's edge, a sauce) ends inside the plate's own thickness.
    """
    def at(x, y, z):
        f = floor(math.hypot(x, y))
        return x, y, max(z + (max(0.0, f - base) if base is not None else 0.0), f - 0.12)
    return bent(part, at)


def fries_pile(R=4.2, L=6.4, rows=5, seed=1, w=0.62, chunky=1.0, fit=lambda chip: chip):
    """
    A heap of fries as they fall: crossed layers, each lying on the last, a few slid down against its foot.
    `fit` moves a chip that is where it cannot be (`kept_in`, for a heap in a box).
    """
    c = chance(seed)
    out = []
    for k in range(rows):
        f = 1 - k / (rows + 0.6)
        n = max(2, round((2 * R * f * 0.8) / (w * 1.75)))
        turn = k * 68 + c.uniform(-14, 14)
        for i in range(n):
            o = (i - (n - 1) / 2) * w * 1.75 + c.uniform(-0.12, 0.12)
            t = math.radians(turn)
            out.append(fit(place(fry(L * c.uniform(0.75, 1.05) * (0.82 + 0.18 * f), w * chunky, seed * 31 + k * 9 + i), (o * cos(t), o * sin(t), w * 0.44 + k * w * 0.82), turn=turn + c.uniform(-9, 9), tip=c.uniform(-2.5, 2.5))))
    for i in range(6):
        a = i * 60 + c.uniform(-16, 16)
        d = R * 0.82
        out.append(fit(place(fry(L * 0.8, w * chunky, seed * 17 + i), (d * cos(math.radians(a)), d * sin(math.radians(a)), w * 1.5), turn=a + c.choice([-1, 1]) * c.uniform(25, 75), tip=-11)))
    return join(*out)


def poached(r=3.0, h=2.45, seed=4):
    """A poached egg, whole: its white drawn round the yolk, a few folds at its foot."""
    k = r / 3.0
    return lathe([(0, h), (1.1 * k, h * 0.94), (2.2 * k, h * 0.71), (2.9 * k, h * 0.38), (3.05 * k, h * 0.14), (2.6 * k, 0), (1.2 * k, 0), (0, 0)], 20, 38, shape=lambda a: 1 + 0.05 * cos(a * 2 + seed) + 0.03 * sin(a * 5 + seed), bump=lambda x, y, z: 0.1 * wob(x, y, z, seed))


def fried(r=3.4, seed=2):
    """A fried egg: roles `eggWhite` and `eggYolk`."""
    white = slab(oval(r, r * 0.92, 52, 2, 0.14, seed), 0.42, 0.2, (0.3, 0.7), 0.95, rings=9, top=lambda x, y: 0.3 * math.exp(-((x * x + y * y) / 3.2)) + 0.05 * wob(x * 2, y * 2, 0, seed))
    return ('eggWhite', white), ('eggYolk', place(lathe([(0, 0.95), (0.7, 0.85), (1.2, 0.45), (1.35, 0.1), (1.0, 0), (0, 0)], 14, 24), (0.1, 0, 0.42)))


def taco_shell(R=5.2, gap=1.15, lean=0.16, t=0.26, seed=1.0, ruffle=0.12):
    """A round folded along X, standing on its fold, open at the top."""
    def at(u, v):
        x = (u - 0.5) * 2 * R * 0.985
        w = R * max(0.16, (1 - abs(x / R) ** 2.2)) ** 0.5
        s = (v - 0.5) * 2 * w
        b = gap
        if abs(s) < b * pi / 2:
            y, z = b * sin(s / b), b * (1 - cos(s / b))
        else:
            e = abs(s) - b * pi / 2
            y, z = math.copysign(b + e * lean, s), b + e * math.sqrt(1 - lean * lean)
        return (x, y + ruffle * wob(x * 0.8, s * 0.5, 0, seed), z + 0.35 * (x / R) ** 2)
    return thick(24, 26, at, t, (0.55, 1.0))


def taco_fill(R=5.2, gap=1.15, lean=0.16, over=0.55, seed=2):
    """What fills a taco_shell, up to a little over its lips: shown (map x 0.7) above, hidden (0.2) below."""
    rows, seg = 30, 20
    def point(k, a):
        x = -R * 0.9 + 2 * R * 0.9 * k / rows
        f = abs(x) / R
        rim = gap + max(0.0, R * max(0.16, 1 - f ** 2.2) ** 0.5 - gap * pi / 2) * 0.985 + 0.35 * f * f
        top = rim + over * (1 - f ** 4) - 0.75 * f ** 5
        low = 0.3 + 0.35 * f * f
        if k in (0, rows):
            return (x, 0, (low + min(top, rim)) / 2)
        e = min(1, 3.2 * min(k, rows - k) / rows + 0.45)
        mid, half = (top + low) / 2, (top - low) / 2 * e
        z = mid + half * sin(a)
        wide = (gap - 0.2 + max(0.0, z - gap) * lean) * (1 if z > gap else math.sqrt(max(0.05, 1 - ((gap - z) / gap) ** 2)))
        y = min(abs(cos(a)) ** 0.6 * 1.25, 1) * wide * (1 if cos(a) > 0 else -1) * min(1, e + 0.1)
        return (x, y, z + (0.12 * wob(x * 1.4, y * 2, 0, seed) if sin(a) > 0.3 else 0))
    return spun(rows, seg, point, lambda k, a: (0.7 if sin(a) > 0.72 and 2 < k < rows - 2 else 0.2, a / TAU))


def lights(profile, shape=None, turned=0, rows=14, cols=6):
    """
    Light on a glass as a painter lays it (the user's Variant C): a broad shape bowed with the glass (`glassLight1`),
    a larger, fainter one round it (`glassLight2`) and a small one across from it (`glassLight3`). Each is kept broad
    for its height, so a tall glass never carries a stripe, and stays on the body, under a jar's shoulder. A glass set down turned (degrees) keeps its light where the light is.
    """
    line = soft(profile, 60)
    rs, zs = [p[0] for p in line], [p[1] for p in line]
    at = lambda z: float(np.interp(z, zs, rs))
    # (A jar's neck is left out: its body ends where it stops being widest.)
    widest = max(rs)
    top = max(z for r, z in line if r > widest - 0.12) if rs[-1] < widest - 0.2 else zs[-1]
    low, high = zs[0] + (top - zs[0]) * 0.28, top - (top - zs[0]) * 0.1
    across = at((low + high) / 2)
    # How far it is up the glass's side: a wide coupe's bowl is longer along its curve than it is tall.
    along = sum(math.hypot(line[i + 1][0] - line[i][0], line[i + 1][1] - line[i][1]) for i in range(60) if low <= line[i][1] <= high)
    tall = min(along, 2.3 * 0.6 * across)
    part_ = (high - low) * tall / along
    mid = (low + high) / 2 + ((high - low) - part_) * 0.3
    w = min(0.6, tall / across / 1.5)

    def light(a0, w, f0, f1, off, bow):
        a0 -= math.radians(turned)
        z0, z1 = mid + part_ * (f0 - 0.5), mid + part_ * (f1 - 0.5)
        def p(u, v):
            z = z0 + (z1 - z0) * u
            f = 4 * u * (1 - u)
            a = a0 + bow * (f - 0.5) + (v - 0.5) * w * (0.12 + 0.88 * f ** 0.55) * (1 + 0.14 * sin(u * 7))
            r = (at(z) + off) * (shape(a) if shape else 1)
            return (r * cos(a), r * sin(a), z)
        return thick(rows, cols, p, 0.02, (0.5, 0.5))
    return ('glassLight2', light(-2.07, w, 0, 1, 0.05, 0.22)), ('glassLight1', light(-2.07, w * 0.58, 0.14, 0.9, 0.07, 0.22)), ('glassLight3', light(-0.95, w * 0.27, 0.24, 0.66, 0.06, 0.1))


def hem(base, above=0.0):
    """The line painted round a spread foot (`glassHem`), where it meets the table; none on a tumbler's own base."""
    r = max(math.hypot(x, y) for x, y, z in base[0] if z < 0.6)
    return (('glassHem', hoop_of([(r - 0.03 + 0.05 * cos(a), 0.11 + 0.11 * sin(a)) for a in np.linspace(0, TAU, 6, endpoint=False)], 44)),) if r > above + 0.6 else ()


def glassware(profile, base, t=0.24, shape=None, seg=48, n=26, turned=0):
    """
    Real glass from its outside `profile` (bottom to top): walls of true thickness (`glass2`), a thicker foot or
    base (`glassBase`), a rounded rim (`glassRim2`) and its painted light (`lights`). Its outline and inner edge
    are the walls' own surfaces, drawn where they turn away (`crystal` in kit/crystal.ts).
    """
    r1, z1 = soft(profile, 40)[-1]
    return ('glass2', tumbler(profile, t, seg, shape, n)), ('glassBase', base), ('glassRim2', hoop(r1 - t * 0.5, z1 + 0.02, t * 0.62, 0.15, seg + 8, shape)), *hem(base, profile[0][0]), *lights(profile, shape, turned)


def inside_of(profile, t=0.24, gap=0.06):
    """What `layer` needs to fill a `glassware` glass to its inner wall, never through it."""
    return t + gap


def sunk(r, z=0.0, thick_=0.5):
    """A glass's heavy round base."""
    return lathe([(0, z + thick_), (r * 0.9, z + thick_), (r * 0.98, z + thick_ * 0.55), (r * 0.94, z), (r * 0.5, z + 0.02), (0, z + 0.06)], 14, 44)


def crumbs(n, r, z, seed=1, size=0.2, dome=0.0):
    """Nuts, biscuit or sugar bits strewn on a round top."""
    c = chance(seed)
    return many(n, lambda i: (lambda f, a: place(blob(size * c.uniform(0.7, 1.3), i, 0.4, rows=4, seg=6), (r * f * cos(a), r * f * sin(a), z + dome * (1 - f * f)), turn=i * 40))(math.sqrt((i + 0.5) / n), i * 2.4 + c.uniform(-0.3, 0.3)))


# ---------- a hero's file ----------

class Slot:
    def __init__(self, name, at, size, turn=0, tip=0, roll=0):
        """`size` is (along x, along y, up) in cm; the piece lies on the slot's floor, its long side along Y."""
        self.name, self.at, self.size, self.turn, self.tip, self.roll = name, at, size, turn, tip, roll


class On:
    """One shell part in a variant: a part made with `Hero.part`, where it goes, and its group (a part that settles)."""
    def __init__(self, part, at=(0, 0, 0), turn=0, tip=0, roll=0, scale=1, group=''):
        self.part, self.at, self.turn, self.tip, self.roll, self.scale, self.group = part, at, turn, tip, roll, scale, group


def _volume(mesh):
    v = [tuple(p.co) for p in mesh.vertices]
    total = 0.0
    for p in mesh.polygons:
        a = Vector(v[p.vertices[0]])
        for i in range(1, len(p.vertices) - 1):
            total += a.dot(Vector(v[p.vertices[i]]).cross(Vector(v[p.vertices[i + 1]])))
    return total


def _pose(o):
    s = o.scale if hasattr(o, 'scale') else 1
    s = s if isinstance(s, (tuple, list)) else (s,) * 3
    turn = Matrix.Rotation(math.radians(o.turn), 4, 'Z') @ Matrix.Rotation(math.radians(o.roll), 4, 'Y') @ Matrix.Rotation(math.radians(o.tip), 4, 'X')
    return Matrix.Translation(o.at) @ turn, s


class Hero:
    def __init__(self, id, thin=()):
        self.id = id
        self.thin = thin
        self.bad = []
        self.variants = []
        self.parts = 0

    def part(self, *roles):
        """A shell part: [(role, shape), ...]. Checked as one closed body, its faces turned outward."""
        self.parts += 1
        empty = bpy.data.objects.new(f'part{self.parts}', None)
        bpy.context.scene.collection.objects.link(empty)
        meshes = []
        for role, (points, faces, uvs) in roles:
            mesh = bpy.data.meshes.new(f'{self.id}_{self.parts}_{role}')
            mesh.from_pydata([tuple(c / 100 for c in p) for p in points], [], faces)
            layer = mesh.uv_layers.new(name='UVMap')
            index = np.empty(len(mesh.loops), dtype=np.int32)
            mesh.loops.foreach_get('vertex_index', index)
            layer.data.foreach_set('uv', np.asarray(uvs, dtype=np.float32)[index].ravel())
            mesh.polygons.foreach_set('use_smooth', [True] * len(mesh.polygons))
            mesh.validate()
            o = bpy.data.objects.new(f'check_{role}', mesh)
            bpy.context.scene.collection.objects.link(o)
            o.parent = empty
            meshes.append((role, mesh, o))
        # (Each role is a body of its own, unless the part says they close together.)
        wrong = lib.make_solid(empty, any(role in self.thin for role, _, _ in meshes))
        if wrong == ['inside out']:
            # (Every edge agrees, only the side is wrong: the whole of it turned, then looked at again.)
            bodies = [m for m in meshes if _volume(m[1]) < 0]
            for _, mesh, _ in bodies:
                mesh.flip_normals()
            wrong = [f'{r} inside out' for r, mesh, _ in meshes if _volume(mesh) <= 0]
        if not wrong:
            # (Together they may come out right while one small body in them is still turned inside out.)
            for _, mesh, _ in meshes:
                if _volume(mesh) < 0:
                    mesh.flip_normals()
        for what in wrong:
            self.bad.append(f'part {self.parts} ({", ".join(r for r, _, _ in meshes)}): {what}')
        for _, _, o in meshes:
            bpy.data.objects.remove(o)
        bpy.data.objects.remove(empty)
        return [(role, mesh) for role, mesh, _ in meshes]

    def variant(self, name, shells, slots=(), turn=0, like=None):
        """`turn` turns the whole of it (degrees), so its telling side faces the camera (-Y).
        `like`: the shells whose box sets its middle, when a part is moved but the rest must stay put."""
        whole = Matrix.Rotation(math.radians(turn), 4, 'Z')
        root = bpy.data.objects.new(name, None)
        bpy.context.scene.collection.objects.link(root)
        low, high = Vector((1e9,) * 3), Vector((-1e9,) * 3)
        shells = [s if isinstance(s, On) else On(s) for s in shells]
        for s in (like or shells):
            m, k = _pose(s)
            m = whole @ m
            for role, mesh in s.part:
                # (Light and line on a glass are paint: they have no say in where the model stands.)
                if role.startswith(('glassLight', 'glassHem')):
                    continue
                for v in mesh.vertices:
                    q = m @ Vector((v.co.x * 100 * k[0], v.co.y * 100 * k[1], v.co.z * 100 * k[2]))
                    low, high = Vector(map(min, low, q)), Vector(map(max, high, q))
        shift = Matrix.Translation((-(low.x + high.x) / 200, -(low.y + high.y) / 200, -low.z / 100))
        tris = 0
        for s in shells:
            m, k = _pose(s)
            m = whole @ m
            m.translation = m.translation / 100
            for role, mesh in s.part:
                o = bpy.data.objects.new(f'{s.group}~{role}' if s.group else role, mesh)
                o.parent = root
                o.matrix_local = shift @ m @ Matrix.Diagonal((*k, 1))
                bpy.context.scene.collection.objects.link(o)
                tris += sum(len(p.vertices) - 2 for p in mesh.polygons)
        counts = {}
        for s in slots:
            counts[s.name] = counts.get(s.name, 0) + 1
            o = bpy.data.objects.new(f'slot_{s.name}_{counts[s.name]}', None)
            m, _ = _pose(s)
            m = whole @ m
            m.translation = m.translation / 100
            o.parent = root
            o.matrix_local = shift @ m @ Matrix.Diagonal((s.size[0] / 100, s.size[1] / 100, s.size[2] / 100, 1))
            bpy.context.scene.collection.objects.link(o)
        size = high - low
        print(f'hero-{self.id} {name}: {tris} triangles, {size.y:.1f} x {size.x:.1f} x {size.z:.1f} cm (l x w x h), slots {", ".join(f"{k}x{v}" for k, v in counts.items()) or "none"}')
        if tris > BUDGET:
            self.bad.append(f'{name} has {tris} triangles, over {BUDGET}')
        self.variants.append((name, root, size))

    def write(self, sheet=None):
        path = os.path.abspath(os.path.join(lib.OUT, f'hero-{self.id}.glb'))
        bpy.ops.object.select_all(action='SELECT')
        bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_yup=True, export_apply=False, export_materials='NONE', export_normals=False, export_texcoords=True, use_selection=True, export_animations=False, export_cameras=False, export_lights=False, export_extras=False)
        size = os.path.getsize(path) / 1024
        print(f'hero-{self.id}.glb: {size:.0f} KB')
        if size > KILOBYTES:
            self.bad.append(f'the file is {size:.0f} KB, over {KILOBYTES}')
        if self.bad:
            os.remove(path)
        else:
            lib.compress(path)
        for what in self.bad:
            print(f'FAILED hero-{self.id}: {what}')
        return not self.bad


HEROES = []


def hero(fn):
    HEROES.append(fn)
    return fn


def run():
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    only = argv[argv.index('--only') + 1].split(',') if '--only' in argv else None
    ok = True
    for fn in HEROES:
        id = fn.__name__.replace('_', '-')
        if only and id not in only:
            continue
        lib.start()
        h = Hero(id)
        try:
            fn(h)
            ok = h.write() and ok
        except Exception as error:
            import traceback
            where = [f for f in traceback.extract_tb(error.__traceback__) if 'heroes_' in f.filename][-1]
            print(f'FAILED hero-{id}: {type(error).__name__} {error} at line {where.lineno}')
            ok = False
    if not ok:
        sys.exit(1)
