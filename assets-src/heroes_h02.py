"""H2: burrito cut in half, croissant or danish, stuffed vegetable."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_kit import *


@hero
def stuffed_vegetable(h):
    lobes = lambda a: 1 + 0.07 * cos(a * 4 + 0.4)
    # A pepper lying open: a boat, hollow, with its stem at one end.
    boat = lambda a: 1 / math.hypot(cos(a) / 3.5, sin(a) / 5.0) * (1 + 0.045 * cos(a * 3 + 0.5))
    pepper = h.part(('pepperShell', lathe([(0, 0), (0.45, 0), (0.75, 0.5), (0.97, 2.0), (1.0, 3.0), (0.96, 3.2), (0.9, 3.1), (0.86, 2.0), (0.6, 0.7), (0, 0.5)], 26, 48, shape=lambda a: boat(a), bump=lambda x, y, z: 0.05 * wob(x, y, z, 2), smoothly=True)),
                    ('stem', tube([(0, 4.7, 2.2), (0, 5.5, 2.5), (0.2, 6.2, 3.1)], lambda t: 0.5 - 0.15 * t, 8, 8)))
    tomato = h.part(('tomatoShell', lathe([(0, 0.1), (1.5, 0), (3.0, 0.9), (3.65, 2.6), (3.35, 4.3), (2.9, 4.75), (2.6, 4.6), (2.9, 4.0), (2.9, 2.6), (2.2, 1.2), (0, 1.0)], 30, 40, shape=lambda a: 1 + 0.035 * cos(a * 5))))
    calyx = many(5, lambda i: place(tube([(0, 0, 0.1), (0, 0.8, 0.16), (0, 1.5, 0.02)], lambda t: 0.2 * (1 - 0.7 * t), 6, 5, flat=0.5), turn=i * 72))
    lid = h.part(('tomatoShell', lathe([(0, 1.2), (1.2, 1.15), (2.4, 0.7), (2.85, 0.15), (2.4, 0), (0, 0.1)], 16, 40, shape=lambda a: 1 + 0.035 * cos(a * 5))), ('stem', join(place(calyx, (0, 0, 1.15)), tube([(0, 0, 1.1), (0.05, 0.1, 1.7), (0.2, 0.2, 2.1)], 0.16, 6, 6))))
    cap = h.part(('portobello', lathe([(0, 0.0), (2, 0.1), (4.0, 0.8), (4.9, 1.9), (4.85, 2.35), (4.4, 2.3), (3.6, 1.6), (2, 1.0), (0, 0.95)], 26, 40, uv=lambda t, a, r, z: 1.0 if t < 0.55 else 0.1, bump=lambda x, y, z: 0.08 * wob(x, y, z, 4))))
    av = lambda a: 1 / math.hypot(cos(a) / 3.4, sin(a) / (5.0 if sin(a) < 0 else 5.6)) * (1 - 0.13 * max(0, sin(a)) ** 2)
    avocado = h.part(('avocadoSkin', lathe([(0, 0), (0.4, 0.02), (0.8, 0.8), (0.98, 2.2), (1.0, 2.75), (0.97, 2.8), (0.5, 2.4), (0, 2.4)], 22, 44, shape=av)), ('avocadoFlesh', lathe([(0, 1.5), (0.3, 1.55), (0.44, 2.6), (0.52, 2.98), (0.92, 2.95), (0.965, 2.72), (0.5, 1.2), (0, 1.2)], 24, 44, shape=av, uv=lambda t, a, r, z: 0.1 + 0.9 * smooth(0.55, 0.96, r))))
    # The fillings, mounded; melted cheese or crumbs over them.
    def mound(a, b, hh, seed):
        s = lambda t: 1 / math.hypot(cos(t) / a, sin(t) / b)
        return (('core', heap(1, hh, seed, 0.2, 36, 9, shape=s, freq=1.5)), ('melt', coat([(0, hh + 0.1), (0.5, hh * 0.86 + 0.08), (0.85, hh * 0.5), (1.02, hh * 0.1), (1.08, -0.6), (1.1, -1.8)], lambda t: hh * 0.35 + 0.75 + 0.5 * max(0, sin(t * 5 + seed)) ** 2, 0.16, 48, 12, shape=s)),
                ('crumbs', many(16, lambda i: place(blob(0.3, i, 0.35, rows=4, seg=6), (a * 0.62 * math.sqrt(i / 16) * cos(i * 2.4), b * 0.62 * math.sqrt(i / 16) * sin(i * 2.4), hh * (1 - 0.35 * i / 16) + 0.1)))))
    def heaped(a, b, hh, seed):
        c, m, k = mound(a, b, hh, seed)
        return h.part(c), h.part(m), h.part(k)
    def filled(shell, places, m, z, size, extra=()):
        shells, slots = list(extra), []
        for (x, y, t) in places:
            shells += [On(shell, (x, y, 0), turn=t)] + [On(p, (x, y, z), turn=t) for p in m]
            slots.append(Slot('filling', (x, y, z + size[2]), (size[0], size[1], 2), turn=t))
        return shells, slots
    # (The final round: a pepper and a tomato filled to the brim and over, the filling modelled for each.)
    oval_ = lambda a, b: (lambda t: 1 / math.hypot(cos(t) / a, sin(t) / b))
    full = lambda shape, hh, seed: ('fill', heap(1, hh, seed, 0.16, 40, 12, 2.2, (0.7, 0.7), 1.2, shape=shape))
    boat_ = lambda a: 0.87 * boat(a)
    pfill, tfill = h.part(full(boat_, 1.7, 3)), h.part(full(oval_(2.75, 2.75), 1.8, 5))
    put_ = lambda shell, f, z, l, size: ([x for x, y, t in l for x in (On(shell, (x, y, 0), turn=t), On(f, (x, y, z), turn=t))], [Slot('crust', (x, y, z + 1), size, turn=t) for x, y, t in l])
    s, c = put_(pepper, pfill, 2.35, [(-4.0, 0, 8), (4.0, -0.4, -10)], (4.0, 5.8, 1))
    h.variant('v01', s, c)
    s, c = put_(tomato, tfill, 3.9, [(-4.1, 0.6, 0), (3.9, -0.9, 40)], (4.2, 4.2, 1))
    h.variant('v02', [On(lid, (-7.6, -2.6, 1.56), turn=15, roll=-38)] + s, c)
    h.variant('v03', *filled(cap, [(-5.0, 0.6, 0), (5.0, -0.5, 50)], heaped(4.2, 4.2, 1.8, 3), 1.3, (6.0, 6.0, 1.1)))


run()
