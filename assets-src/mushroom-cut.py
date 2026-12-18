"""
Cut mushroom set. Two meshes: `mushroom` (the cap's skin, the gills, the stem's skin) and
`mushroomCut` (the knife's faces). Modelled standing up (its own frame: the skin reads it), then laid
down by the node's pose. The knife's face looks toward -Y (the kitchen's +z).

Maps. mushroom: x 0 the cap, 0.5 the gills, 1 the stem. mushroomCut: x 0 the pale flesh to 1 the
browned edge; a band near 1 also draws the dark gill line under the cap. y stays 0 there (the flesh
skin would paint citrus segments with it).
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *  # noqa: E402,F403

start()


class Mushroom:
    def __init__(self, cap=2.15, dome=1.75, stem=0.78, height=2.1, curl=0.42, waist=0.0, flare=0.12, lean=0.0, seed=1.0):
        """`cap` and `stem` are radii, `height` where the cap's rim starts, `curl` how far the rim rolls under."""
        self.cap, self.dome, self.stem, self.height, self.curl, self.waist, self.flare, self.lean, self.seed = cap, dome, stem, height, curl, waist, flare, lean, seed
        self.top = height + dome

    def profile(self):
        """(r, z, part) from the cap's top down to the stem's end."""
        c, h, s = self.cap, self.height, self.stem
        out = []
        for k in range(13):
            a = math.pi / 2 * k / 12
            out.append((c * math.sin(a) ** 0.9, h + self.dome * math.cos(a) ** 1.1, 0.0))
        out += [(c * 0.99, h - self.curl * 0.3, 0.08), (c * 0.955, h - self.curl * 0.62, 0.14), (c * 0.9, h - self.curl * 0.86, 0.2), (c * 0.83, h - self.curl * 0.93, 0.3), (c * 0.76, h - self.curl * 0.82, 0.4)]
        # The gills, arching up and in to the stem.
        for k in range(1, 6):
            t = k / 5
            out.append((c * 0.76 + (s * 1.06 - c * 0.76) * t, h - self.curl * 0.82 + (self.curl * 0.82 + 0.16) * math.sin(t * math.pi / 2), 0.5))
        for k in range(1, 8):
            t = k / 7
            r = s * (1.0 - self.waist * math.sin(math.pi * t) + self.flare * t)
            out.append((r, (h + 0.16) * (1 - t) + 0.2 * t, 0.62 + 0.38 * min(1, t * 2.5)))
        out += [(s * (0.93 + self.flare), 0.05, 1.0), (s * 0.6, 0.0, 1.0), (0.0, 0.0, 1.0)]
        return out

    def shift(self, z):
        """The whole mushroom leans a little: how far sideways at height z."""
        return self.lean * (z - self.height * 0.5) * 0.5

    def outline(self):
        """The cut face's edge, counter-clockwise in (x, z), with each point's part of the mushroom."""
        pr = self.profile()
        loop = []
        for side in (1, -1):
            rows = pr[::-1] if side == 1 else pr
            for r, z, part in rows[:-1]:
                rr = r * (1 + 0.035 * side * math.sin(self.seed * 2) + 0.03 * wob(z * 1.1, side * 2, 0, self.seed))
                zz = z + (0.07 * side * math.cos(self.seed * 3) * min(1, r / self.cap) if z > self.height - 0.6 else 0)
                loop.append((side * rr + self.shift(z), zz, part))
        return loop


def gill_lines(m, loop):
    """The underside of the cap on each side, as the cut shows it."""
    lines = []
    for side in (1, -1):
        pts = [(x, z) for x, z, part in loop if 0.4 <= part <= 0.5 and (x - m.shift(z)) * side > 0]
        lines.append(sorted(pts, key=lambda p: abs(p[0])))
    return lines


def along(line, n):
    """A line of points evenly spaced."""
    cum = [0.0]
    for a, b in zip(line, line[1:]):
        cum.append(cum[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))
    out = []
    for i in range(n):
        d = cum[-1] * i / (n - 1)
        k = max(0, min(len(line) - 2, next((j for j in range(len(line) - 1) if cum[j + 1] >= d), len(line) - 2)))
        t = (d - cum[k]) / ((cum[k + 1] - cum[k]) or 1)
        out.append((line[k][0] + (line[k + 1][0] - line[k][0]) * t, line[k][1] + (line[k + 1][1] - line[k][1]) * t))
    return out


# How far up from the cap's underside the gills show in the cut (cm), and how many blades a side.
GILLS = 0.4
BLADES = 9


def gill_points(line):
    """Points for the fan of gills: a row along the underside, one half way up, one at their top."""
    return [(x * 0.99, z + up) for x, z in along(line, BLADES) for up in (0.14, GILLS - 0.03, GILLS + 0.1)]


def face_map(p, d, lines, m, brown, skin_d=None):
    """
    The cut face's band: cream flesh, a ring of tan skin round the cap and a thinner one down the
    stem, and the gills as a dark fan under the cap (every other blade a step lighter).
    """
    x, z = p
    s = d if skin_d is None else skin_d
    cap = z > m.height - 0.15
    band = 0.1 + (0.78 if cap else 0.62) * (1 - smooth(0.11, 0.24 if cap else 0.17, s))
    band += brown * (0.5 + 0.8 * wob(x * 0.9, z * 0.9, 2, m.seed + 4)) * (1 - smooth(0.2, 1.2, s))
    g = min(to_line(p, line) for line in lines)
    if g < GILLS + 0.05:
        row = min((along(line, BLADES) for line in lines), key=lambda r: to_line(p, r))
        k = min(range(BLADES), key=lambda i: abs(row[i][0] * 0.99 - x))
        gill = (1.0 if k % 2 else 0.9) * (1 - smooth(GILLS - 0.02, GILLS + 0.06, g))
        band = max(band, gill)
    return min(1.0, max(0.0, band)), g


def face(m, edge, loop, flip, at, brown=0.0):
    """One cut face filling `edge` (2D, in x and z) at depth `at`: the keyhole, with its gill line."""
    gills = gill_lines(m, loop)
    inner = []
    # (The back lies on the plate: only as many points as its shape needs.)
    for line in gills if not flip else []:
        inner += gill_points(line)
    step = 0.55
    x = -m.cap * 1.2
    row = 0
    while x < m.cap * 1.2:
        z = (row % 2) * step / 2
        while z < m.top:
            if min(to_line((x, z), line) for line in gills) > 0.5:
                inner.append((x, z))
            z += step
        x += step * 0.87
        row += 1
    inner = [p for p in inner if inside(p, edge) and to_line(p, edge, True) > 0.08]
    # Two rows just inside the edge: the skin ring, and where the flesh starts.
    rim = [p for by in (() if flip else (0.11, 0.25)) for p in inset(edge, by) if inside(p, edge) and to_line(p, edge, True) > by * 0.85 and min((math.hypot(p[0] - q[0], p[1] - q[1]) for q in inner), default=9) > 0.07]
    flat, tris = filled(edge, inner + rim)
    points, uvs = [], []
    for (px, pz) in flat:
        d = to_line((px, pz), edge, True)
        band, g = face_map((px, pz), d, gills, m, brown)
        # The gills sit a hair below the flesh; a soft grain down the stem.
        sunk = 0.07 * (1 - smooth(GILLS - 0.06, GILLS + 0.08, g)) + 0.015 * wob(px * 3, pz * 0.8, at, m.seed)
        edge_in = smooth(0.0, 0.12, d)
        points.append((px, at + (sunk if not flip else -sunk) * edge_in, pz))
        uvs.append((band, 0))
    up = [t if _area(flat, t) > 0 else t[::-1] for t in tris]
    return points, [t if not flip else t[::-1] for t in up], uvs


def _area(p, t):
    a, b, c = (p[i] for i in t)
    return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])


def bent(points, by):
    """A cooked slice curls: its ends lift toward the face that shows."""
    return [(x, y - by * ((x / 2.2) ** 2 + ((z - 2) / 2.2) ** 2), z) for x, y, z in points]


def slice_of(m, thick=0.68, curl=0.0, brown=0.0):
    loop = m.outline()
    full = [(x, z) for x, z, _ in loop]
    parts = [p for _, _, p in loop]
    rim = inset(full, 0.07)
    half = thick / 2
    # (The shell keeps more points than the two faces: the resting system takes the piece with the most
    # as the body, and the faces alone are two separate sheets.)
    rings = [(rim, -half), (inset(full, 0.02), -half + 0.04)] + [(full, -half + 0.1 + (thick - 0.2) * k / 3) for k in range(4)] + [(inset(full, 0.02), half - 0.04), (rim, half)]
    n = len(full)
    points = [(x, y, z) for ring, y in rings for x, z in ring]
    uvs = [(parts[i], 0.5) for _ in rings for i in range(n)]
    faces = [(r * n + i, r * n + (i + 1) % n, (r + 1) * n + (i + 1) % n, (r + 1) * n + i) for r in range(len(rings) - 1) for i in range(n)]
    front = face(m, rim, loop, False, -half, brown)
    back = face(m, rim, loop, True, half, brown)
    cut = join(front, back)
    if curl:
        points = bent(points, curl)
        cut = (bent(cut[0], curl), cut[1], cut[2])
    return [('mushroom', (points, faces, uvs)), ('mushroomCut', cut)]


def half_of(m, sweep=math.pi, segments=14, brown=0.0, slump=1.0, seat=None):
    """Cut once down the middle (or twice, for a quarter): the round back, and the knife's faces."""
    loop = m.outline()
    n = len(loop)
    right = loop[: n // 2 + 1]  # from the stem's end up the right side to the cap's top
    left = [loop[0]] + loop[: n // 2 - 1: -1]  # the same, up the left side
    rows = min(len(right), len(left))
    points, uvs = [], []

    def ring(a):
        c, s = math.cos(a), math.sin(a)
        for k in range(rows):
            (xr, zr, part), (xl, zl, _) = right[k], left[k]
            mix = 0.5 + 0.5 * c
            z = zl + (zr - zl) * mix
            mid = m.shift(z)
            r = abs(xl - mid) + (abs(xr - mid) - abs(xl - mid)) * mix
            bump = 1 + (0.03 * math.sin(a * 3 + m.seed) if part < 0.3 else 0.02 * math.sin(a * 5 + z)) * s * s
            y = r * s * bump * slump
            # The cap sits on its back: pressed softly flat there, so it lies level and still.
            if seat and y > seat * 0.82:
                y = seat * (0.82 + 0.18 * math.tanh((y / seat - 0.82) / 0.18))
            yield (mid + r * c * bump, y, z), part

    for j in range(segments + 1):
        for p, part in ring(sweep * j / segments):
            points.append(p)
            uvs.append((part, 0.5))
    faces = [(j * rows + k, (j + 1) * rows + k, (j + 1) * rows + k + 1, j * rows + k + 1) for j in range(segments) for k in range(rows - 1)]
    cuts = []
    # Each knife face: its edge is drawn in and set out a hair, so the corner is soft.
    if abs(sweep - math.pi) < 1e-6:
        full = [(x, z) for x, z, _ in loop]
        rim = inset(full, 0.07)
        base = len(points)
        points += [(x, 0.0, z) for x, z in full] + [(x, -0.06, z) for x, z in rim]
        uvs += [(loop[i % n][2], 0.5) for i in range(2 * n)]
        faces += [(base + n + i, base + n + (i + 1) % n, base + (i + 1) % n, base + i) for i in range(n)]
        cuts.append(face(m, rim, loop, False, -0.06, brown))
    else:
        for j, flip in ((0, False), (segments, True)):
            a = sweep * j / segments
            spoke = [(math.hypot(x, y), z) for x, y, z in points[j * rows: j * rows + rows]]
            edge = [(0.0, z) for z in np.linspace(m.top, 0.0, 12)[1:-1]]
            edge = spoke + [(0.0, spoke[-1][1])] * 0 + edge
            fake = [(r, z, right[i][2]) if i < rows else (r, z, 1.0) for i, (r, z) in enumerate(edge)]
            p, f, u = quarter_face(m, edge, fake, brown)
            c, s = math.cos(a), math.sin(a)
            cuts.append(([(r * c, r * s, z) for r, z in p], [t if not flip else t[::-1] for t in f], u))
    return [('mushroom', (points, faces, uvs)), ('mushroomCut', join(*cuts))]


def quarter_face(m, edge, loop, brown):
    line = [(x, z) for x, z, part in loop if 0.4 <= part <= 0.5]
    skin = [(x, z) for x, z, _ in loop if x > 0.01]
    inner = gill_points(line)
    step = 0.55
    inner += [(x, z) for x in np.arange(0.2, m.cap, step) for z in np.arange(0.2, m.top, step) if to_line((x, z), line) > 0.5]
    inner = [p for p in inner if inside(p, edge) and to_line(p, edge, True) > 0.08]
    rim = [p for by in (0.11, 0.25) for p in inset(edge, by) if inside(p, edge) and to_line(p, edge, True) > by * 0.85 and min((math.hypot(p[0] - q[0], p[1] - q[1]) for q in inner), default=9) > 0.07]
    flat, tris = filled(edge, inner + rim)
    uvs = [(face_map(p, 0, [line], m, brown, to_line(p, skin))[0], 0) for p in flat]
    return flat, [t if _area(flat, t) > 0 else t[::-1] for t in tris], uvs


def turn(*steps):
    """Turns about the fixed axes, in the order given: turn(('X', -90), ('Z', 20))."""
    m = Matrix()
    for axis, degrees in steps:
        m = Matrix.Rotation(math.radians(degrees), 4, axis) @ m
    return m


FACE_UP = turn(('X', -90))

# v01 to v03 Raw-cut keyhole slices, three outlines: a closed button, an open cremini, a tall leaning one.
new_variant('v01', slice_of(Mushroom(cap=2.0, dome=1.85, stem=0.82, height=2.2, curl=0.5, seed=1.2)), FACE_UP)
new_variant('v02', slice_of(Mushroom(cap=2.2, dome=1.45, stem=0.66, height=2.45, curl=0.3, waist=0.1, flare=0.2, lean=0.1, seed=2.1), thick=0.72), FACE_UP)
new_variant('v03', slice_of(Mushroom(cap=1.85, dome=1.65, stem=0.72, height=2.55, curl=0.62, flare=0.05, lean=-0.28, seed=3.4), thick=0.64), FACE_UP)

# v04 Half, cut face up and level, lying on its cap's back.
new_variant('v04', half_of(Mushroom(cap=2.2, dome=1.75, stem=0.9, height=2.0, curl=0.48, seed=4.2), slump=0.86, seat=1.62, segments=12), FACE_UP)

# v05 Half, seared cut face down: its round back shows, a little slumped (kept for later wiring).
new_variant('v05', half_of(Mushroom(cap=2.25, dome=1.6, stem=0.8, height=2.2, curl=0.4, waist=0.06, lean=0.12, seed=5.1), brown=0.6, slump=0.9, segments=12), turn(('X', 90)))

# v06 Quarter wedge with its stem, lying level on one cut face (kept for later wiring: from behind it
# hides both cuts and does not read as a mushroom).
new_variant('v06', half_of(Mushroom(cap=2.25, dome=1.85, stem=0.95, height=2.2, curl=0.5, seed=6.3), sweep=math.pi / 2, segments=8), turn(('X', 90), ('Z', 90)))

# v07 Sauteed slice: curling a little, browned in from its edge.
new_variant('v07', slice_of(Mushroom(cap=2.05, dome=1.6, stem=0.7, height=2.2, curl=0.4, waist=0.12, flare=0.15, lean=0.16, seed=7.7), thick=0.6, curl=0.14, brown=0.5), FACE_UP)


# v08 A small whole button, its stem's cut end showing (kept for garnish and skewers).
def button():
    m = Mushroom(cap=1.5, dome=1.35, stem=0.62, height=1.55, curl=0.36, seed=8.8)
    pr = m.profile()
    cut = len(pr) - 3
    segments = 22
    point = lambda k, a: (pr[k][0] * math.cos(a) * (1 + 0.03 * math.cos(2 * a)), pr[k][0] * math.sin(a), pr[k][1])
    skin = spun(cut, segments, point, lambda k, a: (pr[k][2], 0.5))
    end = spun(2, segments, lambda k, a: point(cut + k, a), lambda k, a: (0.9 - 0.4 * k, 0))
    return [('mushroom', skin), ('mushroomCut', end)]


new_variant('v08', button(), turn(('X', 62)))

# v09 A second half, cut face up: a flatter, more open cap on a longer, leaning stem.
new_variant('v09', half_of(Mushroom(cap=2.15, dome=1.4, stem=0.74, height=2.45, curl=0.34, waist=0.08, flare=0.16, lean=0.16, seed=9.4), slump=0.84, seat=1.55, segments=12), FACE_UP)

check_and_export('mushroom-cut', 1500)
