"""
Leaves as food is built with them (final round, G1 and G3). One mesh each, `leaf`.

v01 v02 lettuce as a layer (round, square), v03 a low heap of wrinkly lettuce, v04 a low heap of
small spinach leaves, v05 a tuft of shredded leaf.
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_kit import *
from lib import new_variant, check_and_export, start

start()
N = [0]


def form(*meshes):
    N[0] += 1
    new_variant(f'v{N[0]:02d}', list(meshes))


def frill(R, power, seed, waves):
    """A lettuce leaf lying flat: nearly level in the middle, its edge ruffled."""
    z = lambda x, y: (lambda d, a: 0.2 * wob(x * 0.9, y * 0.9, 0, seed) * smooth(0, R * 0.5, d) + (0.34 * sin(a * waves + seed) + 0.16 * sin(a * (waves * 2 + 1))) * smooth(R * 0.62, R, d))(math.hypot(x, y), math.atan2(y, x))
    return slab(oval(R, R, 60, power, 0.05, seed), 0.16, 0.06, (0.2, 0.7), 0.95, rings=7, top=z, bottom=z)


form(('leaf', frill(5, 2, 2, 11)))
form(('leaf', frill(5, 5, 5, 12)))


def leaf(L, W, seed, curl=0.5, frilled=0.12, point=1.0):
    """One small leaf, arched and wrinkled, its stalk end at y = 0."""
    def at(u, v):
        s = (v - 0.5) * 2
        w = W / 2 * (max(0.02, sin(pi * min(1, (0.08 + 0.9 * u)) ** point)) ** 0.7)
        return (s * w, u * L, curl * L * 0.5 * sin(u * pi * 0.75) + 0.22 * W * s * s + frilled * sin(u * 15 + s * 3 + seed) * abs(s) ** 1.5 + 0.05 * wob(u * 6, s * 3, 0, seed))
    return thick(7, 4, at, 0.07, lambda u, v, side: 0.2 + 0.6 * abs(v - 0.5) * 2)


def salad(count, R, L, W, seed, rise, frilled, point=1.0):
    """Leaves tossed into a low mound: the outer ones lie out, the inner ones stand up a little."""
    r = chance(seed)
    out = [heap(R * 0.6, rise * 0.5, seed, 0.15, 24, 6, 2.0, (0.6, 0.9))]
    for i in range(count):
        f = math.sqrt((i + 0.5) / count)
        a = i * 137.5 + r.uniform(-20, 20)
        d = R * 0.72 * f
        x, y = d * cos(math.radians(a)), d * sin(math.radians(a))
        z = rise * 0.5 * (1 - (d / (R * 0.75)) ** 2) - 0.45
        k = r.uniform(0.8, 1.15)
        out.append(place(leaf(L * k, W * k, i, 0.45 + 0.25 * r.random(), frilled, point), (x - 0.35 * L * cos(math.radians(a)), y - 0.35 * L * sin(math.radians(a)), max(0.05, z)), turn=a - 90 + r.uniform(-35, 35), tip=24 * (1 - f) + r.uniform(0, 14), roll=r.uniform(-16, 16)))
    return bent(join(*out), lambda x, y, z: (x, y, max(0.0, z) if z > -0.02 else z * 0.02))


form(('leaf', salad(24, 5, 3.3, 2.3, 3, 2.6, 0.2)))
form(('leaf', salad(26, 5, 2.5, 1.7, 8, 2.3, 0.05, 0.8)))
r = chance(12)
form(('leaf', join(heap(3.2, 0.9, 2, 0.2, 20, 5, 1.8, (0.6, 0.9)), *[(lambda a, d, t, k: place(thick(7, 2, lambda u, v: ((v - 0.5) * 0.42 + 0.35 * sin(u * 4 + k), (u - 0.5) * 3.2, 0.28 * sin(u * 7 + k * 2) + 0.08), 0.07, (0.4, 0.8)), (d * cos(a), d * sin(a), 1.05 * (1 - (d / 3.4) ** 2) + 0.12 + 0.1 * (k % 3)), turn=t, tip=r.uniform(-10, 10)))(i * 2.4, 3.1 * math.sqrt((i + 0.5) / 34), r.uniform(0, 180), i) for i in range(34)])))


check_and_export('leaf-forms', 5000, normals=False)
