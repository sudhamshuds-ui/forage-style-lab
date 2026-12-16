"""H8: pizza or flatbread, wrap, kebab skewer plate."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_kit import *


@hero
def pizza(h):
    R, A = 12.0, TAU / 8
    tip = lambda part: bent(part, lambda x, y, z: (x, y + R / 2, z))  # its point over the middle
    def slice_of(seed):
        dough = place(slab(sector(R - 0.5, A * 0.97, 28, 0.15), 0.6, 0.2, (0.9, 0.9), 0.9, rings=2), (0, 0.25, 0))
        rim = tube([((R - 0.55) * sin(a), (R - 0.55) * cos(a) - R / 2, 0.72 + 0.14 * wob(a * 9, seed, 0, 3)) for a in np.linspace(-A / 2 * 0.96, A / 2 * 0.96, 12)], lambda t: 0.85 + 0.14 * wob(t * 7, seed, 1, 5), 14, 10, flat=0.95)
        sauce_ = place(slab([(x * 0.93, y * 0.9) for x, y in sector(R - 1.1, A * 0.95, 28, 0.15)], 0.16, 0.07, side=0.7, rings=3, top=lambda x, y: 0.05 * wob(x, y, 0, seed)), (0, -0.2, 0.56))
        melt_ = place(slab([(x * (0.86 + 0.07 * sin(i * 1.3)), y * (0.82 + 0.05 * sin(i * 0.9))) for i, (x, y) in enumerate(sector(R - 1.4, A * 0.93, 32, 0.3))], 0.24, 0.1, (0.4, 0.4), 0.5, rings=3, top=lambda x, y: 0.1 * wob(x * 1.3, y * 1.3, 0, seed + 2)), (0, -0.2, 0.66))
        blister = many(3, lambda i: place(blob(0.34, i + seed, 0.2, rows=4, seg=8, stretch=(1.3, 1, 0.4)), ((R - 0.55) * sin((i - 1) * A * 0.3), (R - 0.55) * cos((i - 1) * A * 0.3) - R / 2, 1.5 + 0.05 * i)))
        return h.part(('pastry', join(tip(dough), tip(rim))), ('pastryDark', tip(blister)), ('red', tip(sauce_)), ('melt', tip(melt_)))
    a, b = slice_of(1), slice_of(4)
    strings = lambda seed: h.part(('melt', many(4, lambda i: tube([(0.9 * (i - 1.5), 2.0 + i * 0.4, 0.8), (0.9 * (i - 1.5) + 0.1, 0.6, 0.45 + 0.1 * i), (0.8 * (i - 1.5), -1.4 + 0.2 * i, 0.9)], lambda t: 0.1 + 0.16 * abs(2 * t - 1) ** 2, 10, 5))))
    def on(x, y, turn, z=0.95, r=6.4, size=(4.0, 5.2)):
        t = math.radians(turn)
        return Slot('top', (x - r * sin(t), y + r * cos(t), z), (*size, 1.4), turn=turn)
    def round_(pull):
        shells, slots = [], []
        for i in range(8):
            turn = 22.5 + i * 45 + 180
            d = pull if i == 0 else 0
            t = math.radians(turn)
            x, y = -d * sin(t), d * cos(t)
            shells.append(On(a if i % 2 else b, (x, y, 0), turn=turn))
            slots.append(on(x, y, turn))
        return shells, slots
    s, t = round_(3.6)
    h.variant('v01', s + [On(strings(1), (-2.2 * sin(math.radians(202.5)) , 2.2 * cos(math.radians(202.5)), 0), turn=202.5, group='strings')], t)
    # (The final round: every pizza is this one, round with a slice drawn out, its crust its own.)
    def crusty(seed, fat, rough_, leopard):
        dough = place(slab(sector(R - 0.5, A * 0.97, 28, 0.15), 0.6, 0.2, (0.9, 0.9), 0.9, rings=2), (0, 0.25, 0))
        rim = tube([((R - 0.55) * sin(a), (R - 0.55) * cos(a) - R / 2, 0.66 + fat * 0.2 + rough_ * wob(a * 9, seed, 0, 3)) for a in np.linspace(-A / 2 * 0.96, A / 2 * 0.96, 12)], lambda t: fat * (0.92 + rough_ * wob(t * 9, seed, 1, 5)), 16, 11, flat=0.95)
        sauce_ = place(slab([(x * 0.93, y * 0.9) for x, y in sector(R - 1.1, A * 0.95, 28, 0.15)], 0.16, 0.07, side=0.7, rings=3, top=lambda x, y: 0.05 * wob(x, y, 0, seed)), (0, -0.2, 0.56))
        melt_ = place(slab([(x * (0.86 + 0.07 * sin(i * 1.3 + seed)), y * (0.82 + 0.05 * sin(i * 0.9 + seed))) for i, (x, y) in enumerate(sector(R - 1.4, A * 0.93, 32, 0.3))], 0.24, 0.1, (0.4, 0.4), 0.5, rings=3, top=lambda x, y: 0.1 * wob(x * 1.3, y * 1.3, 0, seed + 2)), (0, -0.2, 0.66))
        c = chance(seed)
        spots = many(leopard, lambda i: (lambda a: place(blob(c.uniform(0.2, 0.42), i + seed, 0.25, rows=4, seg=8, stretch=(1.2, 1, 0.35)), ((R - 0.55) * sin(a), (R - 0.55) * cos(a) - R / 2 + c.uniform(-0.3, 0.3), 0.66 + fat * 1.12)))(A * c.uniform(-0.4, 0.4)))
        return h.part(('pastry', join(tip(dough), tip(rim))), ('pastryDark', tip(spots)), ('red', tip(sauce_)), ('melt', tip(melt_)))
    def other(one, two):
        shells = []
        for i in range(8):
            turn, d = 22.5 + i * 45 + 180, 3.6 if i == 0 else 0
            q = math.radians(turn)
            shells.append(On(one if i % 2 else two, (-d * sin(q), d * cos(q), 0), turn=turn))
        return shells
    pull = [On(strings(1), (-2.2 * sin(math.radians(202.5)), 2.2 * cos(math.radians(202.5)), 0), turn=202.5, group='strings')]
    h.variant('v02', other(crusty(2, 1.22, 0.26, 6), crusty(7, 1.16, 0.3, 7)) + pull, t)
    h.variant('v03', other(crusty(3, 0.66, 0.1, 2), crusty(9, 0.7, 0.12, 3)) + pull, t)


run()
