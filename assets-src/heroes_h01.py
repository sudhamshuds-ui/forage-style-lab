"""H1: burger, eggs Benedict, cake slice."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_kit import *


@hero
def cake_slice(h):
    R, A = 11.5, math.radians(38)
    wedge = lambda r, angle, inset_: sector(r, angle, 44, 0.25 + inset_)
    crumbly = lambda s: (lambda x, y: 0.06 * wob(x * 2.4, y * 2.4, 0, s))
    sponge = lambda z, t, s: place(slab(wedge(R - 0.5, A, 0.1), t, 0.16, (0.45, 0.4), 0.22, top=crumbly(s), bottom=crumbly(s + 3)), (0, 0.05, z))
    stripe = lambda z, t, grow, s: place(slab([(x * (1 + grow), y * (1 + grow * 0.5)) for x, y in wedge(R - 0.5, A, 0.2)], t, t * 0.45, side=0.6, top=lambda x, y: 0.03 * wob(x * 2, y * 2, 0, s)), (0, 0.05, z))
    def frosting(swirl):
        top = slab([(x * 1.02, y * 1.02) for x, y in wedge(R - 0.2, A, 0.3)], 0.62, 0.26, side=0.6, rings=9, top=lambda x, y: swirl * sin(math.hypot(x * 1.2, y - R / 2) * 2.6 + math.atan2(x, y + 9) * 4) + 0.04 * wob(x, y, 0, 2))
        back = thick(10, 16, lambda u, v: (lambda a, w: ((R - 0.28 + w) * sin(a), (R - 0.28 + w) * cos(a) - R / 2, 0.02 + 5.5 * u))((v - 0.5) * A * 1.0, 0.07 * sin(u * 15 + v * 4)), 0.5)
        return join(place(top, (0, 0.1, 5.12)), back)
    layer = h.part(('sponge', sponge(0, 1.45, 1)))
    between = h.part(('cream', stripe(0, 0.32, 0.015, 2)), ('jam', stripe(0.26, 0.28, 0.022, 5)))
    stacked = [On(layer), On(layer, (0, 0, 1.9)), On(layer, (0, 0, 3.8)), On(between, (0, 0, 1.4)), On(between, (0, 0, 3.3))]
    frost = h.part(('cream', frosting(0.13)))
    naked = h.part(('cream', place(slab(wedge(R - 0.8, A, 0.5), 0.7, 0.3, side=0.6, rings=8, top=lambda x, y: 0.16 * wob(x * 0.9, y * 0.9, 0, 3)), (0, 0.1, 5.1))))
    base = place(slab(wedge(R - 0.4, A, 0.15), 0.95, 0.2, (0.5, 0.6), 0.75, top=lambda x, y: 0.08 * wob(x * 3, y * 3, 0, 1), bottom=lambda x, y: 0.05 * wob(x * 3, y * 3, 5, 1)), (0, 0, 0))
    crust = thick(6, 16, lambda u, v: (lambda a: ((R - 0.62) * sin(a), (R - 0.62) * cos(a) - R / 2, 0.05 + (2.5 + 0.12 * wob(v * 6, 0, 0, 3)) * u))((v - 0.5) * A * 0.97), 0.7, (0.8, 0.8))
    cheesecake_ = h.part(('cheesecake', place(slab(wedge(R - 0.45, A, 0.2), 4.1, 0.35, (0.45, 0.55), 0.18), (0, 0, 0.85))), ('biscuit', join(base, crust)))
    glaze = h.part(('jam', place(slab([(x * 0.98, y * 0.98) for x, y in wedge(R - 0.5, A, 0.5)], 0.4, 0.18, side=0.7, top=lambda x, y: 0.04 * wob(x, y, 0, 5)), (0, 0, 4.82))))
    sunk = lambda x, y: -0.55 * smooth(5.5, -5, y) + 0.1 * wob(x, y, 0, 4)
    basque = h.part(('cheesecake', slab(wedge(R - 0.6, A, 0.25), 5.2, 0.3, (0.45, 0.4), 0.15, rings=7, top=sunk)),
                    ('burnt', join(place(slab([(x * 1.015, y * 1.015) for x, y in wedge(R - 0.5, A, 0.3)], 0.35, 0.16, (0.4, 0.8), 1, rings=7, top=lambda x, y: sunk(x, y)), (0, 0, 5.05)),
                                   thick(8, 16, lambda u, v: (lambda a, w: ((R - 0.5 + w) * sin(a), (R - 0.5 + w) * cos(a) - R / 2, 0.04 + 5.3 * u))((v - 0.5) * A, 0.1 * wob(v * 7, u * 3, 0, 6)), 0.36, (1, 0.9)))))
    top = 5.75
    h.variant('v01', stacked + [On(frost)], [Slot('fruit', (0, 2.6, top), (4.4, 4.6, 2.5)), Slot('cream', (0, -1.6, top), (2.4, 2.4, 2.2))], turn=-62)
    h.variant('v02', [On(cheesecake_), On(glaze)], [Slot('fruit', (0, 2.2, 5.2), (4.6, 5, 2.5)), Slot('cream', (0, -1.8, 5.2), (2.3, 2.3, 2.2))], turn=-62)
    h.variant('v03', [On(basque)], [Slot('fruit', (6.8, -1.5, 0), (4.2, 5, 2.5)), Slot('cream', (-6.2, 0.5, 0), (3, 3, 2.6))], turn=-62)
    h.variant('v04', stacked + [On(naked)], [Slot('fruit', (0, 1.2, 5.7), (4.6, 7.4, 2.5)), Slot('cream', (0, 4.2, 6.6), (2.2, 2.2, 2))], turn=-62)


run()
