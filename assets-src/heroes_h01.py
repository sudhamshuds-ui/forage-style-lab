"""H1: burger, eggs Benedict, cake slice."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_kit import *


@hero
def burger(h):
    lump = lambda x, y, z: 0.05 * wob(x * 0.7, y * 0.7, z, 3)
    top = [(0, 3.5), (1.6, 3.4), (3.3, 2.85), (4.8, 1.75), (5.35, 0.75), (5.0, 0.12), (4.2, 0), (2, 0.05), (0, 0.05)]
    r = chance(4)
    spots = []
    while len(spots) < 46:
        x, y = r.uniform(-4, 4), r.uniform(-4, 4)
        if math.hypot(x, y) < 4 and all(math.hypot(x - a, y - b) > 0.75 for a, b in spots):
            spots.append((x, y))
    line = soft(top, 60)
    def on_top(d):
        return next(z for (a, z), (b, _) in zip(line, line[1:]) if a <= d <= b)
    seeds = many(len(spots), lambda i: place(blob(0.26, rough=0, rows=4, seg=6, stretch=(0.62, 1.05, 0.55)), at=(*spots[i], on_top(math.hypot(*spots[i])) + 0.07), turn=r.uniform(0, 180),
                                             tip=0))
    crumbly = lambda t, a, rr, z: 1.0 if z > 0.35 else 0.15
    bun = h.part(('bun', lathe(top, 24, 40, uv=crumbly, bump=lump)), ('seeds', seeds), ('breadCut', place(slab(oval(4.7, count=36), 0.3, 0.13, side=0.5), (0, 0, -0.1))))
    face = slab(oval(4.75, count=36), 0.3, 0.13, side=0.5, top=lambda x, y: 0.05 * wob(x * 2.5, y * 2.5, 0, 2))
    heel = h.part(('breadCut', place(face, (0, 0, 1.36))), ('bun', lathe([(0, 1.5), (3, 1.52), (4.7, 1.45), (5.2, 1.0), (5.05, 0.35), (4.3, 0), (2, 0), (0, 0)], 18, 40, uv=lambda t, a, rr, z: 1.0 if z < 1.2 else 0.15, bump=lump)))
    edge = lambda seed: (lambda a: 1 + 0.035 * wob(cos(a) * 3, sin(a) * 3, 0, seed) + 0.02 * wob(cos(a) * 8, sin(a) * 8, 2, seed))
    rough = lambda x, y, z: 0.16 * wob(x * 1.5, y * 1.5, z * 1.5, 5) + 0.07 * wob(x * 4, y * 4, z * 4, 8)
    beef = h.part(('patty', lathe([(0, 2.0), (3, 2.05), (4.8, 1.85), (5.35, 1.0), (4.9, 0.2), (3, 0), (0, 0)], 20, 44, shape=edge(2), bump=rough)))
    crisp = lambda x, y, z: 0.22 * wob(x * 1.2, y * 1.2, z * 1.2, 2) + 0.14 * abs(wob(x * 4.5, y * 4.5, z * 4.5, 9))
    crumbed = h.part(('crumbs', lathe([(0, 2.0), (3, 2.1), (4.9, 1.8), (5.5, 1.0), (5.0, 0.2), (3, 0), (0, 0)], 22, 52, shape=lambda a: 1 + 0.06 * cos(a * 2 + 1) + 0.04 * sin(a * 3), bump=crisp)))
    cap = h.part(('portobello', lathe([(0, 2.5), (2, 2.4), (4.2, 1.7), (5.3, 0.7), (5.2, 0.15), (4.6, 0.05), (3, 0.35), (0, 0.4)], 22, 40, uv=lambda t, a, rr, z: 1.0 if t < 0.62 else 0.1, bump=lambda x, y, z: 0.09 * wob(x, y, z, 4))))
    melt = h.part(('melt', place(thick(14, 14, lambda u, v: (lambda x, y: (x, y, -0.95 * smooth(4.2, 6.4, math.hypot(x, y)) - 0.5 * smooth(5.4, 7, math.hypot(x, y))))((u - 0.5) * 9.6, (v - 0.5) * 9.6), 0.3, (0.4, 0.4)), turn=38)))

    def layers(double=False, side=True):
        z = 1.5
        out = [On(heel)]
        for k in range(2 if double else 1):
            s = '2' if k else ''
            for name, part in (('beef', beef), ('crumbed', crumbed), ('cap', cap)):
                out.append(On(part, (0, 0, z + 0.4), turn=k * 70, group=name + s))
            z += 2.1
            out.append(On(melt, (0, 0, z + 0.5), turn=k * 35, group='melt' + s))
        out.append(On(bun, (0, 0, z + 1.6), tip=0 if double else 3, group='top'))
        slots = [Slot('leaf', (0, 0, 1.5), (12.6, 12.6, 1)),
                 Slot('tomato', (-2.35, -1.2, z + 0.6), (5.6, 5.6, 0.7)), Slot('tomato', (2.45, 0.5, z + 0.6), (5.6, 5.6, 0.7)),
                 Slot('onion', (-1.2, 1.4, z + 1), (7, 7, 0.5)), Slot('onion', (1.4, -2.2, z + 1), (6, 6, 0.5)),
                 Slot('extra', (-1.6, -1.2, z + 1.2), (5.2, 8.5, 1.4), turn=70), Slot('extra', (1.5, 1.2, z + 1.2), (5.2, 8.5, 1.4), turn=110)]
        slots += [Slot('patty', (-2.45, 0, 1.9), (4.9, 10.6, 2.2), turn=8), Slot('patty', (2.45, 0, 1.9), (4.9, 10.6, 2.2), turn=8)]
        if side:
            slots.append(Slot('side', (10.6, 0.5, 0), (8, 9, 4)))
        return out, slots

    h.variant('v01', *layers())
    h.variant('v02', *layers(True))
    h.variant('v03', *layers(side=False))
    # Open-faced: the filling on the heel, the top leaning on it.
    shells, slots = layers(side=False)
    shells = [s for s in shells if s.group != 'top'] + [On(bun, (7.6, 1.6, 0.2), turn=20, roll=52)]
    h.variant('v04', shells, slots)


@hero
def eggs_benedict(h):
    craggy = lambda x, y, z: (0.13 * wob(x * 2.2, y * 2.2, 1, 6) + 0.1 * wob(x * 5, y * 5, 2, 3)) if z > 1.3 else 0.03 * wob(x, y, z, 2)
    toasted = place(slab(oval(3.75, count=36), 0.35, 0.15, (0.3, 0.7), 0.8, rings=7, top=lambda x, y: 0.14 * wob(x * 2.2, y * 2.2, 1, 6) + 0.08 * wob(x * 5, y * 5, 2, 3)), (0, 0, 1.6))
    muffin = h.part(('muffinBread', lathe([(0, 1.75), (2, 1.75), (3.7, 1.7), (4.1, 1.2), (4.1, 0.5), (3.7, 0.05), (2, 0), (0, 0)], 22, 40, uv=lambda t, a, r, z: 0.42 + 0.35 * max(0, wob(r * cos(a) * 2, r * sin(a) * 2, 4, 5)) if z > 1.5 else 0.95 if z < 0.35 else 0.55, bump=craggy)), ('breadCut', toasted))
    dome = [(0, 2.75), (1.1, 2.6), (2.2, 2.0), (2.95, 1.05), (3.0, 0.4), (2.5, 0), (1.2, 0), (0, 0)]
    white = lambda seed: lathe(dome, 22, 36, shape=lambda a: 1 + 0.05 * cos(a * 2 + seed) + 0.03 * sin(a * 3 + seed), bump=lambda x, y, z: 0.1 * wob(x * 0.9, y * 0.9, z, seed))
    over = [(0, 2.8), (1.1, 2.66), (2.25, 2.04), (3.04, 1.05), (3.1, 0.3), (3.5, -0.25), (4.15, -0.5), (4.3, -1.2), (4.3, -2.2)]
    def sauced(seed, deep=3.0, lobes=5):
        return coat(over, drips(3.6, deep, seed, lobes), 0.26, 56, 16)
    fleck = chance(8)
    flecks = lambda seed: many(9, lambda i: place(blob(0.2, rough=0.3, rows=3, seg=5, stretch=(0.8, 1.3, 0.45)), at=(lambda x, y: (x, y, 2.98 - 0.16 * (x * x + y * y)))(fleck.uniform(-1.3, 1.3), fleck.uniform(-1.3, 1.3)), turn=fleck.uniform(0, 180)))
    egg = h.part(('eggWhite', white(1)), ('hollandaise', sauced(1.2)), ('paprika', flecks(1)))
    egg2 = h.part(('eggWhite', white(3)), ('hollandaise', sauced(3.9, 2.6, 6)), ('paprika', flecks(2)))
    # Cut open: a notch at the front with the yolk running out and down.
    def opened():
        def point(k, a):
            x, y, z = base[0][k * 40 + round(a / TAU * 40) % 40]
            d = smooth(1.5, 0.2, abs(x)) * smooth(0.6, -1.6, y)
            return (x, y + 0.75 * d * smooth(0, 1.2, z), z - 0.9 * d * smooth(0.6, 2.2, z))
        base = lathe(dome, 24, 40, bump=lambda x, y, z: 0.1 * wob(x * 0.9, y * 0.9, z, 7))
        return spun(24, 40, point, lambda k, a: (1.0, a / TAU))
    run_ = [(0, 0.3, 2.35), (0, -0.9, 1.95), (0, -1.9, 1.35), (0.1, -2.75, 0.6), (0.15, -3.3, 0.22), (0.1, -3.9, 0.1), (0.15, -4.3, -0.5), (0.2, -4.4, -1.4)]
    yolk = tube(run_, lambda t: 1.15 * (1 - smooth(0.0, 0.55, t)) + 0.5 + 0.12 * smooth(0.75, 1, t), 26, 14, flat=0.55)
    cut = h.part(('eggWhite', opened()), ('eggYolk', yolk), ('hollandaise', coat(over, lambda a: 0.9 + 3.2 * smooth(0.55, 1.3, abs(((a + pi / 2 + pi) % TAU) - pi)) + 1.6 * max(0, sin(a * 4)) * smooth(0.9, 1.5, abs(((a + pi / 2 + pi) % TAU) - pi)), 0.26, 60, 16)))

    def pair(second, a=(-4.6, 0.5), b=(4.4, -0.6)):
        shells = [On(muffin, (*a, 0), turn=20), On(muffin, (*b, 0), turn=160), On(egg, (*a, 2.6), group='egg'), On(second, (*b, 2.6), group='egg2')]
        return shells, [Slot('layer', (*a, 1.8), (7.6, 8.6, 1.4), turn=25), Slot('layer', (*b, 1.8), (7.6, 8.6, 1.4), turn=-30)]

    h.variant('v01', *pair(egg2))
    h.variant('v02', *pair(cut))
    h.variant('v03', *pair(egg2, (-4.2, 1.2), (4.2, -1.2)))
    h.variant('v04', [On(muffin), On(muffin, (0, 0, 1.6), turn=80), On(cut, (0, 0, 4.4), group='egg')], [Slot('layer', (0, 0, 3.5), (8, 9, 1.6), turn=15)])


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
