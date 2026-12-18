"""H9: salad bowl, folded omelette, shakshuka pan."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_kit import *


@hero
def omelette(h):
    soft_ = lambda s: (lambda x, y, z: 0.14 * wob(x * 0.8, y * 0.8, z, s) + 0.05 * wob(x * 2.4, y * 2.4, z * 2, s))
    moon = rounded([(-8.8, -0.2), (8.8, -0.2)] + [(8.9 * cos(a), 7.4 * sin(a)) for a in np.linspace(0.14, pi - 0.14, 14)], 0.5, 64)
    low = h.part(('omelette', slab(moon, 0.9, 0.38, (0.5, 0.8), 0.95, rings=6, top=lambda x, y: 0.12 * wob(x, y, 0, 3))))
    # The fold: thick along its straight back, lifted at the front so the filling shows.
    top = h.part(('omelette', place(slab([(x * 0.97, y * 0.96) for x, y in moon], 1.15, 0.5, (0.6, 0.9), 1.0, rings=9, top=lambda x, y: 0.75 * (1 - (x / 9) ** 2) * smooth(7.5, 2, y) + 0.12 * wob(x * 0.9, y * 0.9, 0, 5), bottom=lambda x, y: 0.2 * wob(x, y, 0, 5)), (0, 0, 0))))
    face = 180
    h.variant('v01', [On(low, turn=face), On(top, (0, 0.5, 2.3), turn=face, tip=-9, group='top')], [Slot('filling', (0, -1.2, 0.9), (14.5, 3.6, 1.4)), Slot('spill', (1.5, -8.2, 0), (9, 3.0, 1.4))])
    roll = h.part(('omelette', tube([(-8.6, 0.3, 2.1), (-4, 0, 2.2), (0, -0.1, 2.25), (4, 0, 2.2), (8.6, 0.3, 2.1)], lambda t: 2.55 - 0.55 * (2 * t - 1) ** 4, 26, 24, flat=0.82, section=lambda t, a: 1 + 0.03 * wob(t * 9, cos(a), sin(a), 3))))
    seam = h.part(('sear', many(7, lambda i: place(blob(0.8, i, 0.25, rows=4, seg=10, stretch=(1.5, 0.8, 0.12)), (-6 + i * 2.0, -0.5 + 0.5 * sin(i * 2), 4.22)))))
    h.variant('v02', [On(roll), On(seam)], [Slot('spill', (0, -4.4, 0), (12, 3.0, 1.6)), Slot('filling', (0, -0.2, 4.2), (9, 2.4, 1.2))], turn=10)
    R, A = 11.0, math.radians(58)
    wedge = sector(R, A, 48, 0.4)
    cut = h.part(('omelette', slab(wedge, 3.2, 0.5, (0.4, 0.6), 0.5, rings=7, top=lambda x, y: 0.12 * wob(x * 1.2, y * 1.2, 0, 2))), ('gratin', place(slab([(x * 0.97, y * 0.97) for x, y in wedge], 0.24, 0.11, (0.5, 0.8), 0.9, rings=6, top=lambda x, y: 0.12 * wob(x * 1.2, y * 1.2, 0, 2)), (0, 0, 3.1))))
    half = A / 2
    side = lambda d, z, size: Slot('inside', (d * sin(half) - 0.15, -(R / 2) + d * cos(half) - 0.02, z), (size, size, 0.9), turn=90 - math.degrees(half), tip=90)
    # (The polish round: the French one. A half moon folded over, plump, pale gold, its lip open a finger's width on
    # what is in it, and nothing fallen out on the plate.)
    plump = lambda x, y: 2.3 * max(0.0, 1 - (x / 8.6) ** 2) ** 0.8 * smooth(5.7, 2.6, y) * (0.75 + 0.25 * smooth(-0.4, 1.4, y)) + 0.1 * wob(x * 0.8, y * 0.8, 0, 5)
    under = h.part(('omelette', slab(moon, 0.8, 0.36, (0.4, 0.7), 0.9, rings=8, top=lambda x, y: 0.1 * wob(x, y, 0, 3) + 0.35 * smooth(6.4, 7.4, y))))
    over_ = h.part(('omelette', slab([(x * 0.985, y * 0.74) for x, y in moon], 0.9, 0.42, (0.4, 0.8), 1.0, rings=12, top=plump, bottom=lambda x, y: plump(x, y) * 0.92)))
    h.variant('v03', [On(under, turn=180), On(over_, (0, 0.1, 0.85), turn=180, tip=-3)], [Slot('tucked', (0, -5.5, 0.7), (10.4, 2.0, 0.8)), Slot('scattered', (0.6, -2.2, 4), (6.4, 2.6, 1))])
    cake = [On(cut, (0, 0, 0))]
    whole = h.part(('omelette', slab(rounded([(0, 0)] + [(8.4 * cos(a), 8.4 * sin(a)) for a in np.linspace(0.95, TAU - 0.1, 26)], [0.4, 0.6] + [0.01] * 24 + [0.6], 72), 3.2, 0.6, (0.5, 0.6), 0.7, rings=7, top=lambda x, y: 0.12 * wob(x * 1.2, y * 1.2, 0, 4))), ('gratin', place(slab(rounded([(0, 0)] + [(8.1 * cos(a), 8.1 * sin(a)) for a in np.linspace(0.98, TAU - 0.13, 26)], [0.4, 0.6] + [0.01] * 24 + [0.6], 72), 0.24, 0.11, (0.5, 0.8), 0.9, rings=6, top=lambda x, y: 0.12 * wob(x * 1.2, y * 1.2, 0, 4)), (0, 0, 3.1))))
    h.variant('v04', [On(whole, turn=-68), On(cut, (4.6, -6.6, 0), turn=42, scale=(0.8, 0.76, 1))], [Slot('filling', (-1.4, 1.8, 3.3), (9, 8, 1.2)), Slot('spill', (-5.6, -8.6, 0), (6, 3, 1.4))])


@hero
def shakshuka(h):
    pan = h.part(('iron', join(vessel(11.6, 4.2, 0.5, 0.5, foot=10.2, round_=1.5, seg=60), place(bent(slab(rounded([(-1.1, 0), (1.1, 0), (1.5, 10), (-1.5, 10)], [0.2, 0.2, 1.4, 1.4], 36), 0.8, 0.3, side=0.8), lambda x, y, z: (x, y, z + 0.9 * smooth(0, 5, y))), (9.2, -6.6, 2.4), turn=-126))))
    Z = 3.0
    wells4 = [(-4.2, 2.6), (4.0, 3.2), (-3.4, -3.8), (4.2, -3.0)]
    def sauce_(wells, r=10.6):
        dip = lambda x, y: sum(-0.55 * math.exp(-((x - a) ** 2 + (y - b) ** 2) / 5.0) for a, b in wells)
        rows = 18
        def point(k, a):
            if k <= rows:
                rr = r * k / rows if k else 0
                x, y = rr * cos(a), rr * sin(a)
                return (x, y, Z + dip(x, y) + 0.16 * wob(x * 1.1, y * 1.1, 0, 3) + 0.08 * wob(x * 2.6, y * 2.6, 0, 5))
            rr = r * (1 if k == rows + 1 else 0)
            return (rr * cos(a), rr * sin(a), Z - 1.2)
        return h.part(('red', spun(rows + 2, 52, point, lambda k, a: (0.4 + 0.5 * min(1, k / rows), 0))))
    egg = h.part(('eggWhite', place(slab(oval(2.75, 2.5, 44, rough=0.16, seed=4), 0.5, 0.24, side=0.6, rings=7, top=lambda x, y: 0.12 * wob(x * 1.3, y * 1.3, 0, 2) + 0.2 * math.exp(-(x * x + y * y) / 2)), (0, 0, 0))), ('eggYolk', place(lathe([(0, 0.75), (0.7, 0.66), (1.2, 0.3), (1.25, 0.05), (0.9, -0.15), (0, -0.15)], 12, 26), (0.15, 0.1, 0.5))))
    def make(wells, scale=1.0):
        return [On(pan), On(sauce_(wells))] + [On(egg, (x, y, Z - 0.35), turn=i * 80, scale=scale) for i, (x, y) in enumerate(wells)]
    ring = [Slot('veg', (0, 0, Z + 0.05), (7.6, 6.0, 1.5)), Slot('veg', (-8.2, -0.4, Z), (3.4, 6.0, 1.5)), Slot('veg', (8.0, 0.2, Z), (3.4, 6.0, 1.5)), Slot('veg', (0.2, 8.0, Z), (6.4, 3.0, 1.5)), Slot('cheese', (0, 0, Z + 0.4), (17, 15, 1.2))]
    h.variant('v01', make(wells4), ring)
    two = [(-3.8, 0.2), (4.0, -0.6)]
    h.variant('v02', make(two, 1.12), [Slot('veg', (0, 5.8, Z), (11, 4.6, 1.5)), Slot('veg', (0.2, -6.0, Z), (10, 4.0, 1.5)), Slot('cheese', (0, 0, Z + 0.4), (17, 15, 1.2))])
    three = [(-4.4, 2.0), (4.2, 2.6), (0.2, -4.2)]
    h.variant('v03', make(three, 1.05), [Slot('veg', (0, 1.4, Z), (4.4, 6.6, 1.5)), Slot('veg', (-6.4, -5.0, Z), (4.4, 4.4, 1.5)), Slot('veg', (6.4, -4.6, Z), (4.4, 4.4, 1.5)), Slot('cheese', (0, 0, Z + 0.4), (17, 15, 1.2))])
    h.variant('v04', [On(s.part, s.at, turn=s.turn, scale=s.scale) for s in make([(0.2, -0.3)], 1.45)], [Slot('veg', (-6.6, 0.6, Z), (5.4, 9, 1.5)), Slot('veg', (6.6, 1.0, Z), (5.4, 9, 1.5)), Slot('veg', (0, 7.0, Z), (7, 4, 1.5)), Slot('cheese', (0, 0, Z + 0.4), (17, 15, 1.2))])


run()
