"""
The final round, filled dishes (G3, G4, G8): rolls, folds, bowls, boxes and trays. A part named `fill`
is the filling's own body, modelled for its cavity: the kitchen paints it and presses the table's
ingredients into it wherever its map's x is over 0.5 (a cut face, an open mouth).
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_kit import *

ROLL = lambda a: 1 + 0.03 * sin(a * 3 + 1) + 0.02 * cos(a * 5)
SHOWN = lambda top: (lambda x, y, z, u: 0.7 if z > top else 0.2)


def rolled(r, L, slant=0.5, seed=2):
    """Half a rolled tortilla lying along Y, its slanted cut at y = 0 toward the front, and what fills it."""
    shear = lambda x, y, z: (x, y + slant * (z - r) * smooth(L * 0.75, L * 0.1, y), max(0.0, z) if z > 0.02 else 0.02 * z)
    lie = lambda p: bent(place(p, (0, 0, r), tip=-90), shear)
    wall = lathe([(0, L), (r * 0.5, L - 0.12), (r * 0.86, L - 0.9), (r * 0.99, L * 0.6), (r, 0.5), (r * 0.985, 0.0), (r * 0.9, -0.04), (r * 0.88, 0.5), (r * 0.87, 1.3), (r * 0.4, 1.4), (0, 1.4)], 28, 44, shape=ROLL, uv=lambda t, a, rr, z: 0.95 if rr > r * 0.93 else 0.45, bump=lambda x, y, z: 0.05 * wob(x * 0.8, y * 0.8, z * 0.5, seed) + 0.03 * sin(z * 2 + x))
    # The end of the roll, seen as a line turning in through the filling.
    tail = tube([(r * 0.9 * (1 - a / 16) * cos(a), r * 0.9 * (1 - a / 16) * sin(a), -0.05) for a in np.linspace(2.4, 4.9, 14)], 0.11, 22, 6, u=0.5)
    stuff = place(slab(oval(r * 0.89, count=40), 1.7, 0.3, side=0.2, rings=8, top=lambda x, y: 0.1 * wob(x * 1.4, y * 1.4, 0, seed) + 0.16 * (1 - (x * x + y * y) / (r * r)), uv=SHOWN(1.3)), (0, 0, -1.55 + 1.6), tip=0)
    flip = lambda p: bent(p, lambda x, y, z: (x, -y, 1.55 - z))
    return lie(wall), lie(tail), lie(flip(stuff))


def marks(r, L, seed=1):
    """Where the pan browned it, on its upper side."""
    c = chance(seed)
    out = []
    for i in range(6):
        a, y = c.uniform(-0.9, 0.9), 1.6 + i * (L - 3) / 6 + c.uniform(-0.2, 0.2)
        out.append(place(blob(0.55, i, 0.25, rows=4, seg=9, stretch=(0.9, 1.4, 0.13)), (r * 1.0 * sin(a), y, r + r * 1.0 * cos(a)), turn=0, roll=math.degrees(a)))
    return join(*out)


@hero
def burrito_cut(h):
    r, L = 3.2, 9.0
    wall, tail, stuff = rolled(r, L)
    half = h.part(('tortilla', join(wall, tail)), ('pastryDark', marks(r, L)), ('fill', stuff))
    h.variant('v01', [On(half, (-3.7, 0, 0), turn=9), On(half, (3.7, 0.4, 0), turn=-9)])
    whole = h.part(('tortilla', bent(place(lathe([(0, 13.0), (1.7, 12.85), (2.8, 11.8), (3.2, 9), (3.25, 6.5), (3.2, 4), (2.8, 1.2), (1.7, 0.2), (0, 0)], 26, 36, shape=ROLL, bump=lambda x, y, z: 0.07 * wob(x * 0.8, y * 0.8, z * 0.5, 4)), (0, 0, r), tip=-90), lambda x, y, z: (x, y, max(0.0, z) if z > 0.02 else z * 0.02))), ('pastryDark', marks(r, 13, 4)))
    h.variant('v02', [On(half, (-2.8, -1.6, 0), turn=12), On(whole, (4.2, -2.0, 0), turn=-20)])


@hero
def wrap(h):
    r, L = 2.85, 8.4
    wall, tail, stuff = rolled(r, L, 0.85, 5)
    lying = h.part(('tortilla', join(wall, tail)), ('fill', stuff))
    # (The polish round: a wrap never stands on its end. Two halves side by side, or one leaning on the other.)
    h.variant('v01', [On(lying, (-2.6, -3.0, 0), turn=46), On(lying, (2.8, -3.2, 0), turn=-40)])
    # The second lies across the first's far end, its cut raised a little toward the eye.
    h.variant('v02', [On(lying, (-4.0, 1.2, 0), turn=62), On(lying, (1.6, -3.6, 0.0), turn=-22)])


@hero
def quesadilla(h):
    toasty = lambda s: (lambda x, y: 0.05 * wob(x, y, 0, s))
    R, A = 9.4, math.radians(60)
    w = sector(R, A, 52, 0.5)
    sheet_ = lambda line, z, s, lift=None: place(slab(line, 0.34, 0.15, (0.75, 0.82), 0.6, rings=6, top=lift or toasty(s), bottom=lift or toasty(s)), (0, 0, z))
    chars = many(9, lambda i: (lambda x, y: place(blob(0.5, i, 0.3, rows=4, seg=9, stretch=(1.2, 0.8, 0.12)), (x, y, 2.04), turn=i * 40))(2.3 * cos(i * 2.4) * (i / 9) ** 0.5, 2.8 * sin(i * 2.4) * (i / 9) ** 0.5 + 0.8))
    middle = lambda line, k, t, lift=None: slab([(x * k, y * k) for x, y in line], t, 0.3, side=0.7, rings=2, top=lift, uv=lambda x, y, z, u: u if u > 0.65 else 0.2)
    ooze = many(5, lambda i: tube([(-1.5 + i * 0.75, -3.4 + abs(i - 2) * 1.2, 0.95), (-1.6 + i * 0.8, -4.3 + abs(i - 2) * 1.2, 0.62), (-1.65 + i * 0.82, -4.75 + abs(i - 2) * 1.2, 0.1)], lambda t: 0.26 - 0.06 * t + 0.1 * smooth(0.8, 1, t), 10, 7))
    tri = h.part(('tortilla', join(sheet_(w, 0, 1), sheet_(w, 1.68, 4))), ('melt', join(place(slab([(x * 0.985, y * 0.985) for x, y in w], 0.5, 0.22, (0.5, 0.5), 0.6, rings=2), (0, 0, 0.3)), ooze)), ('pastryDark', chars), ('fill', place(middle(w, 1.0, 1.1), (0, 0, 0.62))))
    dip = h.part(*cup(2.6, 1.9))
    # A round cut in sixths and drawn apart, three of them, their points to the front.
    out = lambda t, d, z=0.0: On(tri, (d * sin(math.radians(-t)), d * cos(math.radians(t)), z), turn=t)
    h.variant('v01', [out(62, 5.6), out(0, 5.6), out(-62, 5.6), On(dip, (0, -3.4, 0))])
    moon = rounded([(-9.4, 0), (9.4, 0)] + [(9.4 * cos(a), 9.0 * sin(a)) for a in np.linspace(0.1, pi - 0.1, 16)], 0.6, 64)
    moon = [(x, y - 4) for x, y in moon]
    puff = lambda x, y: 0.45 * smooth(8, 2, math.hypot(x, y + 0.6)) + 0.05 * wob(x, y, 0, 3)
    whole = h.part(('tortilla', join(place(slab(moon, 0.34, 0.15, (0.75, 0.82), 0.6, rings=7), (0, 0, 0)), sheet_(moon, 1.6, 3, puff))), ('melt', place(slab([(x * 0.985, y * 0.985) for x, y in moon], 0.5, 0.22, (0.5, 0.5), 0.6, rings=3), (0, 0, 0.3))),
                   ('pastryDark', many(11, lambda i: (lambda x, y: place(blob(0.6, i, 0.3, rows=4, seg=9, stretch=(1.3, 0.8, 0.12)), (x, y, 1.96 + puff(x, y)), turn=i * 40))(6.0 * math.sqrt(i / 11) * cos(i * 2.4), 2.4 * math.sqrt(i / 11) * sin(i * 2.4) - 0.4))), ('fill', place(middle(moon, 1.0, 1.05, puff), (0, 0, 0.6))))
    h.variant('v02', [On(whole, (0, 1.0, 0)), On(dip, (7.6, -6.4, 0))])
    h.variant('v03', [On(tri, (-2.9, 0, 0), turn=26), On(tri, (3.2, 0.4, 0), turn=-34), On(tri, (0.2, 0.6, 2.04), turn=4), On(dip, (8.6, -5.0, 0))])


@hero
def salad_bowl(h):
    wood = h.part(('wood', bowl(10.6, 6.6, 5.4, 0.6)))
    dish = h.part(('dish', bowl(10.2, 5.2, 5.0, 0.45)))
    flat = h.part(('dish', lathe([(0, 0), (6, 0), (8, 0.5), (11.0, 2.2), (11.2, 2.5), (10.8, 2.6), (7.6, 1.3), (5, 0.75), (0, 0.75)], 28, 60)))
    bed = h.part(('core', heap(8.6, 2.2, 2, 0.28, 44, 11, freq=0.8)))
    over = lambda z, k=1.0, deep=4.2: [Slot('leaf', (0, 0, z + 0.6), (18.6 * k, 18.6 * k, deep)), Slot('pieces', (0.3, -1.2, z + 2.6), (12.5 * k, 10 * k, 2.2)), Slot('protein', (-2.4 * k, 2.0 * k, z + 2.8), (7.0, 8.0, 2.2), turn=60), Slot('crunch', (0, 0, z + 2.8), (12 * k, 11 * k, 2)), Slot('sprinkle', (0, -0.6, z + 3), (13 * k, 11 * k, 1))]
    h.variant('v01', [On(wood), On(bed, (0, 0, 3.6))], over(3.4))
    h.variant('v02', [On(dish), On(bed, (0, 0, 2.5), scale=(0.94, 0.94, 1))], over(2.3, 0.97))
    h.variant('v03', [On(flat), On(bed, (0, 0, 0.7), scale=(0.9, 0.9, 1))], over(0.75, 0.86))


def rice_bed(r, z, dome=0.6, deep=0.9):
    grain = lambda x, y, zz: 0.07 * abs(sin(x * 8.1 + 1) * sin(y * 9.3 + 2))
    return lathe([(0, z + dome), (r * 0.4, z + dome * 0.95), (r * 0.75, z + dome * 0.55), (r * 0.96, z + 0.05), (r, z - 0.2), (r * 0.95, z - deep), (r * 0.4, z - deep), (0, z - deep)], 26, 56, bump=lambda x, y, zz: grain(x, y, zz) if zz > z - 0.1 else 0)


SESAME = lambda r, z, n=30, dome=0.5: many(n, lambda i: place(blob(0.13, 1, 0, rows=3, seg=5, stretch=(0.7, 1.3, 0.5)), (r * math.sqrt(i / n) * cos(i * 2.4), r * math.sqrt(i / n) * sin(i * 2.4), z + dome * (1 - (i / n) ** 1.2) + 0.03), turn=i * 40))


@hero
def grain_bowl(h):
    Z = 6.3
    bowls = [h.part(('dish', bowl(10.0, 7.2, 4.8))), h.part(('wood', bowl(10.6, 6.8, 5.4, 0.6))), h.part(('stone', bowl(10.0, 7.2, 6.0, 0.7)))]
    bed = h.part(('grains', rice_bed(9.0, Z)))
    over = [Slot('mix', (0, 0, Z + 0.4), (16.4, 16.0, 1.9)), Slot('protein', (2.4, 2.6, Z + 1.6), (5.4, 8.6, 2.0), turn=62), Slot('egg', (-0.6, -0.8, Z + 2.2), (7.0, 7.0, 1.4))]
    h.variant('v01', [On(bowls[0]), On(bed)], over)
    h.variant('v02', [On(bowls[1], (0, 0, 0.1)), On(bed, scale=(1.09, 1.09, 1))], over)
    h.variant('v03', [On(bowls[2], (0, 0, 0.1)), On(bed)], over)


@hero
def poke_bowl(h):
    Z = 5.9
    bed = h.part(('grains', rice_bed(8.6, Z, 0.5)))
    ses = h.part(('sesame', SESAME(4.6, Z + 1.75, 24, 0.35)))
    shells = [h.part(('dish', bowl(9.7, 7.0, 4.6))), h.part(('wood', bowl(10.2, 6.6, 5.2, 0.6))), h.part(('stone', bowl(9.7, 7.0, 5.4, 0.6)))]
    for i, b in enumerate(shells):
        h.variant(f'v0{i + 1}', [On(b), On(bed, scale=(1.09, 1.09, 1) if i == 1 else 1)], [Slot('mix', (0.0, 0.6, Z + 0.4), (15.4, 14.6, 1.7)), Slot('fish', (0.2, -2.6, Z + 1.6), (9.4, 5.6, 1.2), turn=-6), Slot('fruit', (4.4, 2.8, Z + 1.6), (3.6, 3.6, 1.6))])


@hero
def traybake(h):
    tray = lambda a, b: lathe([(0, 0), (0.5, 0), (0.93, 0), (0.965, 0.6), (0.985, 2.2), (1.02, 2.5), (1.045, 2.42), (1.04, 2.62), (0.98, 2.72), (0.955, 2.3), (0.94, 0.9), (0.91, 0.42), (0.5, 0.4), (0, 0.4)], seg=72, shape=boxy(a, b, 9), smoothly=False)
    loop = lambda x: place(tube([(0, -2.0, 0), (1.1, -1.5, 0.2), (1.4, 0, 0.3), (1.1, 1.5, 0.2), (0, 2.0, 0)], 0.28, 18, 8), (x, 0, 2.45), turn=0 if x > 0 else 180)
    rect = h.part(('iron', join(tray(11.0, 7.8), loop(11.2), loop(-11.2))))
    on = lambda w, d, z: [Slot('bed', (0, 0, 0.42), (w, d, z)), Slot('star', (-3.4, 1.0, z), (5.6, 8.6, 2.6), turn=62), Slot('star', (3.6, -0.8, z), (5.6, 8.6, 2.6), turn=112), Slot('star', (0.4, 2.8, z), (5.2, 8.0, 2.6), turn=88),
                          Slot('citrus', (-5.6, -3.4, z), (4.6, 4.6, 0.9)), Slot('citrus', (0.4, -4.2, z), (4.6, 4.6, 0.9)), Slot('citrus', (6.4, 2.8, z), (4.6, 4.6, 0.9)), Slot('top', (0, 0, z), (w * 0.9, d * 0.9, 1))]
    h.variant('v01', [On(rect)], on(19.0, 12.8, 1.9))
    paper = lambda u, v: ((u - 0.5) * 24.4, (v - 0.5) * 17.8)
    sheet_ = thick(22, 16, lambda u, v: (lambda x, y: (x * (1 - 0.03 * smooth(8, 12, abs(x))), y, 0.52 + 2.6 * max(smooth(9.9, 11.4, abs(x)), smooth(6.8, 8.2, abs(y))) + 0.14 * wob(x * 0.5, y * 0.5, 0, 3) * (smooth(8, 11, abs(x)) + smooth(6, 8, abs(y)))))(*paper(u, v)), 0.1, (0.5, 0.5))
    h.variant('v02', [On(rect), On(h.part(('paper', sheet_)))], on(18.0, 11.8, 1.9))
    white = h.part(('dish', join(lathe([(0, 0), (0.55, 0), (0.88, 0), (0.94, 0.4), (1.0, 3.2), (0.985, 3.34), (0.95, 3.2), (0.9, 0.9), (0.85, 0.5), (0, 0.5)], seg=80, shape=boxy(10.4, 7.6, 8), smoothly=False), *[place(slab(oval(1.2, 3.0, 32, 4), 0.6, 0.25, side=0.8, rings=2), (s * 10.9, 0, 2.4)) for s in (1, -1)])))
    h.variant('v03', [On(white)], on(16.2, 10.8, 2.3))


@hero
def bento(h):
    def box(a, b, hh, walls):
        out = lathe([(0, 0), (0.6, 0), (0.96, 0), (0.985, 0.25), (1.0, hh), (0.99, hh + 0.14), (0.965, hh), (0.95, 0.8), (0.9, 0.6), (0, 0.6)], seg=80, shape=boxy(a, b, 14), smoothly=False)
        return h.part(('boxOut', out), ('boxIn', join(*[bar(x0, y0, x1, y1, 0.36, hh - 0.2) for x0, y0, x1, y1 in walls], place(slab(oval(a * 0.94, b * 0.94, 64, 14), 0.16, 0.07, side=0.6, rings=2), (0, 0, 0.56)))))
    def rice_(a, b):
        top = lambda x, y: 0.3 * (1 - (x / a) ** 2) * (1 - (y / b) ** 2) + 0.07 * abs(sin(x * 8.3) * sin(y * 9.1))
        return h.part(('grains', slab(oval(a, b, 48, 8), 2.0, 0.6, (0.4, 0.6), 0.8, rings=9, top=top)), ('sesame', many(18, lambda i: (lambda x, y: place(blob(0.12, 1, 0, rows=3, seg=5, stretch=(0.7, 1.3, 0.5)), (x, y, 2.02 + top(x, y)), turn=i * 40))(a * 0.6 * math.sqrt(i / 18) * cos(i * 2.4), b * 0.6 * math.sqrt(i / 18) * sin(i * 2.4)))))
    F = 0.7
    # Three compartments, and three things to fill them: never an empty one.
    h.variant('v01', [On(box(10.0, 7.0, 2.9, [(-0.4, -6.6, -0.4, 6.6), (-0.2, 0, 9.5, 0)])), On(rice_(4.45, 6.1), (-5.0, 0, F))], [Slot('main', (4.55, -3.2, F), (7.8, 4.9, 2.4)), Slot('veg', (4.55, 3.2, F), (7.8, 4.9, 2.4))])
    h.variant('v02', [On(box(10.0, 7.0, 2.9, [(-3.3, -6.6, -3.3, 6.6), (3.3, -6.6, 3.3, 6.6)])), On(rice_(2.95, 6.1), (0, 0, F))], [Slot('main', (-6.4, 0, F), (4.7, 11.0, 2.4)), Slot('veg', (6.4, 0, F), (4.7, 11.0, 2.4))])


@hero
def nachos(h):
    tri = rounded([(0, -2.8), (2.6, 1.65), (-2.6, 1.65)], 0.5, 30)
    def chip(seed, curl):
        f = lambda x, y: 0.05 * wob(x * 3, y * 3, 0, seed)
        return h.part(('corn', bent(slab(tri, 0.22, 0.09, (0.7, 0.9), 1.0, rings=4, top=f, bottom=f), lambda x, y, z: (x, y, z + curl * (x * x * 0.05 + y * y * 0.03)))))
    chips = [chip(1, 1.0), chip(3, 0.7), chip(6, 1.2)]
    def pile(rx, ry, z, rise, rings=((0.8, 14), (0.52, 10), (0.22, 5))):
        """Rings of chips, each leaning on the next like roof tiles, so none goes through another."""
        out, n = [], 0
        for k, (f, count) in enumerate(rings):
            for i in range(count):
                a = TAU * (i + 0.5 * k) / count
                out.append(On(chips[n % 3], (rx * f * cos(a), ry * f * sin(a), z + rise * k + 0.95), turn=math.degrees(a) + 90 + (n * 5 % 7 - 3) * 5, roll=9, tip=17 + 5 * k))
                n += 1
        return out
    on = lambda z, w, d: [Slot('melt', (0, 0, z), (w, d, 1)), Slot('top', (0, -0.3, z), (w * 0.95, d * 0.95, 1.5))]
    bowl_ = h.part(('stone', lathe([(0, 0), (5.4, 0), (6.6, 0.6), (10.0, 2.9), (10.9, 3.9), (10.6, 4.05), (9.6, 3.3), (6.4, 1.2), (0, 0.8)], 26, 56)))
    h.variant('v01', [On(bowl_)] + pile(7.0, 6.8, 2.5, 0.85), on(4.8, 8.8, 8.4))
    tray = h.part(('iron', lathe([(0, 0), (0.6, 0), (0.95, 0), (0.98, 1.6), (1.02, 1.8), (1.01, 1.95), (0.96, 1.75), (0.93, 0.35), (0, 0.3)], seg=72, shape=boxy(12.2, 9.2, 9), smoothly=False)))
    h.variant('v02', [On(tray)] + pile(9.8, 7.0, 0.5, 0.9), on(3.4, 11.0, 8.0))
    skillet = h.part(('iron', join(vessel(11.0, 3.4, 0.5, 0.5, foot=9.8, round_=1.2, seg=56), place(bent(slab(rounded([(-1.1, 0), (1.1, 0), (1.5, 9.4), (-1.5, 9.4)], [0.2, 0.2, 1.4, 1.4], 36), 0.8, 0.3, side=0.8), lambda x, y, z: (x, y, z + 0.8 * smooth(0, 5, y))), (8.6, -6.3, 1.9), turn=-126))))
    h.variant('v03', [On(skillet)] + pile(8.2, 8.2, 0.6, 0.95), on(3.8, 9.6, 9.2))


@hero
def risotto(h):
    """A wide, shallow bowl filled with creamy rice (the filling is the kitchen's own, `mix`)."""
    wide = h.part(('dish', lathe([(0, 0), (5.4, 0), (6.2, 0.5), (8.6, 2.6), (11.6, 3.5), (12.0, 3.75), (11.6, 3.9), (8.7, 3.15), (6.0, 1.1), (0, 0.8)], 30, 64)))
    deep = h.part(('stone', bowl(9.8, 5.6, 5.4, 0.55)))
    h.variant('v01', [On(wide)], [Slot('mix', (0, 0, 0.8), (16.6, 16.6, 3.1)), Slot('over', (0, 0, 3.6), (11, 11, 1))])
    h.variant('v02', [On(deep)], [Slot('mix', (0, 0, 1.4), (17.4, 17.4, 4.3)), Slot('over', (0, 0, 5.4), (11, 11, 1))])


@hero
def biryani(h):
    c = chance(6)
    grains = lambda r, z, n, role, o: (role, many(n, lambda i: (lambda f, a: place(tube([(-0.42, 0, 0), (0, 0, 0.05), (0.42, 0, 0)], 0.13, 4, 5), (r * f * cos(a), r * f * sin(a), z + 0.9 * (1 - f ** 2) + 0.12), turn=c.uniform(0, 180), roll=c.uniform(-14, 14)))(math.sqrt((i + 0.5) / n) * 0.96, i * 2.4 + o)))
    def bed(r, z):
        return h.part(('yellowRice', rice_bed(r, z, 0.9, 1.4)), grains(r * 0.97, z, 60, 'grainGold', 0), grains(r * 0.95, z, 34, 'grainRed', 1.1), grains(r * 0.96, z, 40, 'grains', 2.3))
    one = bed(8.6, 0)
    over = lambda z, k=1.0: [Slot('protein', (0.2, 0.2, z), (12.4 * k, 11.6 * k, 1.8)), Slot('onion', (0.4, -0.6, z + 1), (11 * k, 10 * k, 1)), Slot('yoghurt', (4.0 * k, -3.0 * k, z + 0.6), (2.8, 2.8, 2.0))]
    h.variant('v01', [On(h.part(('dish', bowl(10.0, 6.4, 5.0)))), On(one, (0, 0, 5.4), scale=(1.045, 1.045, 1))], over(5.9))
    pot = h.part(('copper', join(lathe([(0, 0), (5, 0), (8.2, 1.4), (9.2, 3.8), (8.7, 5.8), (8.4, 6.3), (9.1, 6.7), (8.9, 6.9), (8.0, 6.5), (8.2, 5.7), (8.6, 3.8), (7.8, 1.9), (0, 0.6)], 36, 56), *[place(tube([(0, -1.6, 0), (1.5, -1.1, 0.3), (1.5, 1.1, 0.3), (0, 1.6, 0)], 0.36, 12, 8), (s * 8.8, 0, 4.9), turn=0 if s > 0 else 180) for s in (1, -1)])))
    h.variant('v02', [On(pot), On(one, (0, 0, 5.5), scale=(0.93, 0.93, 1))], over(6.0, 0.86))


@hero
def bibimbap(h):
    Z = 6.0
    bed = h.part(('grains', rice_bed(8.5, Z, 0.5)))
    pot = h.part(('granite', join(lathe([(0, 0), (4.6, 0), (6.4, 0.5), (8.8, 3.0), (9.4, 5.6), (9.5, 7.2), (9.2, 7.4), (8.8, 7.2), (8.7, 5.6), (8.0, 3.2), (6.0, 1.2), (0, 0.9)], 30, 52), *[place(slab(oval(1.2, 1.9, 24, 4), 0.8, 0.3, side=0.8, rings=2), (s * 9.8, 0, 5.8)) for s in (1, -1)])))
    tray = h.part(('wood', slab(oval(10.4, 9.8, 56, 5), 1.0, 0.3, (0.6, 0.7), 0.8, rings=4)))
    e = h.part(*fried(3.1, 4))
    c = chance(3)
    at = lambda i, n=6, r=5.5: (r * cos(0.35 + i * TAU / n), r * sin(0.35 + i * TAU / n))
    # Little heaps of cut strips, each its own colour: sprouts, carrot, seaweed.
    def strips(i, role, L, w, flat, n=26, n_=6):
        x0, y0 = at(i, n_)
        return (role, join(place(heap(1.9, 0.9, i + 2, 0.15, 18, 5), (x0, y0, Z + 0.15)), *[(lambda f, a: place(tube([(0, -L / 2, 0), (0.12, 0, 0.18), (0, L / 2, 0)], w, 6, 5, flat=flat), (x0 + 1.6 * f * cos(a), y0 + 1.6 * f * sin(a), Z + 1.05 - 0.75 * f * f + 0.1 * (k % 3)), turn=c.uniform(0, 180), tip=c.uniform(-10, 10)))(math.sqrt((k + 0.5) / n), k * 2.4) for k in range(n)]))
    sides = h.part(strips(1, 'slawPale', 2.5, 0.15, 1), strips(4, 'carrot', 2.3, 0.16, 0.8), strips(5, 'noriDark', 2.1, 0.2, 0.35, 18))
    dab = h.part(('chiliDab', lathe([(0, 1.0), (0.6, 0.9), (1.25, 0.45), (1.35, 0.06), (0, 0)], 12, 24)), ('sesame', SESAME(0.8, 0.82, 9, 0.12)))
    piles = [Slot('veg', (*at(i), Z + 0.2), (4.8, 4.6, 1.9), turn=math.degrees(0.35 + i * TAU / 6) - 90) for i in (0, 2)] + [Slot('meat', (*at(3), Z + 0.2), (4.8, 4.6, 1.9), turn=90)]
    lift = lambda l: [Slot(s.name, (s.at[0], s.at[1], s.at[2] + 1.0), s.size, turn=s.turn) for s in l]
    h.variant('v01', [On(tray), On(pot, (0, 0, 1.0)), On(bed, (0, 0, 1.0)), On(sides, (0, 0, 1.0)), On(dab, (2.6, -2.0, Z + 1.35)), On(e, (0, 0, 12), group='egg')], lift(piles))
    h.variant('v02', [On(h.part(('dish', bowl(9.4, 7.2, 4.6)))), On(bed), On(sides), On(dab, (2.6, -2.0, Z + 0.35)), On(e, (0, 0, 12), group='egg')], piles)


if __name__ == '__main__':
    run()
