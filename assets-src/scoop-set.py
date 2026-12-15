"""Ice cream scoops and quenelles. One mesh, `scoop` (the manifest gives it the dish's role).
Map for the sauce skin: x 0 is deep and rich, toward 1 thin and pale."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *  # noqa: E402,F403

start()

END = 124  # how far round the ball goes before the skirt takes over (degrees from the top)


def ball(R, height, seed, crag=0.0, skirt=1.0, groove=None, segments=44, rows=24, lean=0.0, ridge=0.045):
    """A scoop: a ball pressed a little flat, over the ragged skirt the scoop's edge left behind."""
    sink = height - R * 0.93
    body = 17
    # The rolled lip: a fat rounded bead pressed out round the foot.
    foot = [(0.93, 0.8), (1.02, 0.78), (1.08, 0.55), (1.07, 0.24), (0.96, 0.04), (0.6, 0.0)]

    def base(k, a):
        c, s = math.cos(a), math.sin(a)
        if k <= body:
            phi = (k / body) * math.radians(END)
            r = R * math.sin(phi)
            z = sink + R * 0.93 * math.cos(phi)
            out = 1 + 0.02 * math.cos(2 * a + seed) + 0.015 * math.cos(3 * a + seed * 2)
            x, y = r * c * out, r * s * out
            n = 0.05 * wob(x * 0.8, y * 0.8, z * 0.8, seed) + 0.018 * wob(x * 2.6, y * 2.6, z * 2.6, seed)
            if crag:
                f = wob(x * 1.25, y * 1.25, z * 1.5, seed + 3)
                g = wob(x * 2.7, y * 2.7, z * 3.2, seed + 5)
                # Torn ridges (folded noise) and scooped-out dimples.
                n += crag * smooth(-0.1, 0.35, k / body) * (0.6 * (0.45 - abs(f)) + 0.3 * (0.4 - abs(g)) - 0.75 * smooth(0.35, 0.8, f))
            # The scoop's drag: fine ridges running one way over the dome, as its edge shaved it.
            n += ridge * math.sin(8.5 * (z * 0.8 + y * 0.6) + 0.8 * wob(x * 0.7, y * 0.7, z * 0.7, seed + 8)) * smooth(0.05, 0.3, k / body)
            if groove:
                n -= 0.26 * groove(a, phi)
            d = max(0.0, 1 + n / R)
            return (x * d, y * d, sink + (z - sink) * d, n)
        if k == rows:
            return (0, 0, 0, 0)
        w, h = foot[min(len(foot) - 1, k - body - 1)]
        ragged = 0.09 * math.sin(a * 7 + seed * 3 + math.sin(a * 2)) + 0.06 * math.sin(a * 13 + seed) + 0.12 * wob(c * 1.5, s * 1.5, 0, seed)
        r = R * (w + (ragged * 0.6 * skirt if 1 < k - body < 6 else 0))
        lift = h * (1 + 0.35 * wob(c * 1.2, s * 1.2, 4, seed)) if h else 0
        return (r * c, r * s, lift, 0)

    def point(k, a):
        x, y, z, _ = base(k, a)
        return (x, y + lean * z * z / height, z)

    def uv(k, a):
        if k > body:
            return (0.82 if k < rows - 1 else 0.4, 0)
        deep = base(k, a)[3]
        g = groove(a, (k / body) * math.radians(END)) if groove else 0
        return (min(0.9, max(0.0, 0.5 + deep * 1.6)) * (1 - g), 0)

    return spun(rows, segments, point, uv)


# v01 The classic: a clean ball on its ridged skirt.
new_variant('v01', [('scoop', ball(1.98, 3.75, 1.0))])

# v02 Craggy: torn and lumpy, the skirt broken.
new_variant('v02', [('scoop', ball(1.95, 3.7, 2.3, crag=0.22, skirt=0.8, segments=52, ridge=0.03))])


# v03 The quenelle: a spooned oval with three faces and two soft points.
def quenelle(length, width, height):
    rows, segments = 30, 40

    def at(k, a):
        t = -math.cos(math.pi * k / rows)
        # Full through the middle, drawn out to soft points.
        girth = max(0.0, 1 - abs(t) ** 2.3) ** 0.52
        # Three faces: a rounded triangle standing on its flat side, its ridges softening to the points.
        u = (a - math.pi / 2) % (TAU / 3) - TAU / 6
        tri = 0.5 / math.cos(u * 0.9)
        ridge = 0.85 * (1 - abs(t) ** 3)
        r = girth * (tri * ridge + 0.62 * (1 - ridge))
        sweep = 0.16 * math.sin(t * 2.4) * smooth(-0.2, 1, math.sin(a))
        x = r * math.cos(a) * width * 0.98
        z = r * math.sin(a) * height * 1.0
        x += 0.09 * t * t * width
        n = 1 + 0.02 * wob(x, t * 3, z, 4)
        return x * n, t * length / 2 + sweep, z * n + 0.1 * height * t * t, r

    def point(k, a):
        x, y, z, _ = at(k, a)
        return (x, y, z)

    return spun(rows, segments, point, lambda k, a: (0.45 + 0.35 * smooth(0.6, 1, abs(math.cos(math.pi * k / rows))), 0))


def flat_foot(part, share):
    """Press the underside flat, as a spooned shape sits on the plate."""
    points, faces, uvs = part
    zs = [p[2] for p in points]
    floor = min(zs) + (max(zs) - min(zs)) * share
    return [(p[0], p[1], floor + (p[2] - floor) * 0.12 if p[2] < floor else p[2]) for p in points], faces, uvs


def fitted(part, length, width, height):
    """Scaled to its size in cm."""
    points, faces, uvs = part
    spans = [max(p[i] for p in points) - min(p[i] for p in points) for i in range(3)]
    k = (width / spans[0], length / spans[1], height / spans[2])
    return [(p[0] * k[0], p[1] * k[1], p[2] * k[2]) for p in points], faces, uvs


new_variant('v03', [('scoop', fitted(flat_foot(quenelle(6.3, 3.1, 3.0), 0.1), 6.2, 3.2, 2.9))])


# v04 Ripple: two sauce ribbons folded through the ball, cut in as soft grooves.
def ribbon(a, phi):
    g = 0.0
    for shift, slope in ((0.4, 1.5), (2.9, 1.15)):
        d = (a - shift - slope * phi - 0.35 * math.sin(phi * 3 + shift)) % TAU
        d = min(d, TAU - d) * max(0.25, math.sin(phi))
        g = max(g, math.exp(-((d / 0.13) ** 2)))
    return g * smooth(0.12, 0.4, phi)


new_variant('v04', [('scoop', ball(2.0, 3.8, 4.1, groove=ribbon, segments=52, rows=24))])

# v05 Two scoops, the second leaning on the first.
new_variant('v05', [('scoop', join(
    moved(ball(1.78, 3.3, 5.2, segments=26, rows=24), Matrix.Translation((0.2, 1.6, 0))),
    moved(ball(2.1, 4.2, 6.4, crag=0.18, segments=26, rows=24, lean=0.1), Matrix.Translation((-0.1, -1.45, 0))),
))])

check_and_export('scoop-set', 2500)
