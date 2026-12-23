"""
The final round, desserts and glasses (G5, G6, G10): real glass, sauces the kitchen pours (slots named
`pour`), and flavours shown by colour and texture in the cake, never by cut fruit stuck on it.
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_kit import *

P = lambda x, y, z, w=4.0, d=None, turn=0: Slot('pour', (x, y, z), (w, d or w, 1), turn=turn)
T = 0.24
IN = T + 0.07


@hero
def sundae(h):
    ball, ball2 = h.part(('scoop', scoop(2.3, 2))), h.part(('scoop2', scoop(2.2, 5)))
    crown = h.part(('cream', swirl(1.25, 1.9)))
    wafer = h.part(('waffle', join(place(slab(rounded([(-0.95, 0), (0.95, 0), (0.95, 5.2), (-0.95, 5.2)], 0.2, 24), 0.4, 0.12, side=0.8), (0, 0, 0)), *[bar(-0.8, 0.5 + i * 0.85, 0.8, 0.5 + i * 0.85, 0.16, 0.46) for i in range(6)])))
    nuts = h.part(('biscuit', crumbs(18, 2.0, 0, 3, 0.2, 0.9)))
    # A footed tulip, ice cream showing through it in bands.
    tulip = [(1.1, 2.3), (2.1, 3.0), (3.0, 5.2), (3.5, 7.6), (4.3, 9.3)]
    g = h.part(*glassware(tulip, foot(2.9, 0.5, 2.3), T))
    fill_ = h.part(('scoop', layer(tulip, 2.75, 5.0, 0.16, 2, IN)), ('sauce', layer(tulip, 4.95, 5.7, 0.14, 3, IN)), ('scoop2', layer(tulip, 5.65, 8.5, 0.12, 5, IN)))
    h.variant('v01', [On(g), On(fill_), On(ball, (-1.4, 0.4, 8.5)), On(ball2, (1.45, 0.2, 8.5)), On(ball, (0, -0.2, 10.75), scale=0.92), On(wafer, (1.6, 1.4, 11.2), turn=14, tip=72), On(nuts, (0, -0.2, 14.0)), On(crown, (-0.1, 0.1, 14.2))], [P(0, -0.2, 14, 4), Slot('fruit', (0, -1.1, 14), (5.4, 4.2, 1))])
    coupe = [(0.8, 3.6), (2.6, 4.0), (4.6, 5.4), (5.3, 7.0)]
    g2 = h.part(*glassware(coupe, foot(3.2, 0.45, 3.6), T))
    h.variant('v02', [On(g2), On(ball, (-1.7, 0.7, 4.75), scale=0.9), On(ball2, (1.7, 0.7, 4.75), scale=0.93), On(ball, (0, -1.4, 4.75), turn=70, scale=0.9), On(crown, (0, 0.6, 8.6)), On(nuts, (0, -1.2, 8.1)), On(wafer, (2.0, 1.8, 7.6), turn=18, tip=70)], [P(0, -1.5, 8.6, 4), P(-1.8, 0.8, 8.6, 4), Slot('fruit', (0, -0.6, 8.4), (6.4, 5.4, 1))])
    # A long glass boat, three scoops in a row.
    boat = boxy(1, 0.47, 2.6)
    dish = h.part(('dish', lathe([(0, 0), (4, 0), (6.4, 0.2), (8.2, 1.4), (9.0, 2.9), (8.9, 3.1), (8.6, 2.9), (7.8, 1.6), (6.0, 0.7), (0, 0.6)], 30, 64, shape=boat)))
    h.variant('v03', [On(dish), On(ball, (-4.5, 0, 1.0), scale=0.94), On(ball2, (0, 0, 0.8)), On(ball, (4.5, 0, 1.0), scale=0.94), On(crown, (-2.2, 0, 3.9), scale=0.8), On(crown, (2.2, 0, 3.9), scale=0.8), On(nuts, (0, 0, 4.6))], [P(-4.5, 0, 5, 4), P(0, 0, 5, 4), P(4.5, 0, 5, 4), Slot('fruit', (0, -0.2, 5), (12.5, 3.6, 1))], turn=12)


def glassful(h, profile, bands, base, floor, seed=1, shape=None, turned=0):
    """A glass and its layers: `bands` (role, top), from the floor up; `a|b` two that never show together."""
    z, by = floor, {}
    for i, (role, top) in enumerate(bands):
        for j, r in enumerate(role.split('|')):
            by.setdefault(r, []).append(layer(profile, z - 0.06 - j * 0.01, top - j * 0.013, 0.12, seed + i * 2 + j, IN + j * 0.011))
        z = top
    return h.part(*glassware(profile, base, T, shape, turned=turned)), h.part(*[(r, join(*ls)) for r, ls in by.items()])


def studded(profile, z0, z1, seed=3):
    """A band of fruit in a glass: the kitchen presses the fruit's own small pieces into its side."""
    line = soft(profile, 60)
    at = lambda z: float(np.interp(z, [p[1] for p in line], [p[0] for p in line])) - IN - 0.62
    return ('fill', bent(lathe([(0, z1), (at(z1) * 0.6, z1), (at(z1), z1 - 0.05), (at((z0 + z1) / 2), (z0 + z1) / 2), (at(z0), z0 + 0.05), (at(z0) * 0.6, z0), (0, z0)], 16, 40, uv=lambda t, a, r, z: 0.7 if r > at(z) * 0.93 else 0.2), lambda x, y, z: (x, y, z + 0.08 * wob(x, y, 0, seed))))


@hero
def parfait(h):
    tall = [(2.35, 0.35), (2.5, 2), (2.85, 6.5), (3.3, 10.6)]
    g, f = glassful(h, tall, [('cream', 2.5), ('fruitFill', 4.1), ('biscuit|cream2', 5.1), ('cream', 7.0), ('fruitFill', 8.5), ('cream', 9.9)], sunk(2.35), 0.8)
    bits = h.part(studded(tall, 2.7, 4.0), )
    bits2 = h.part(studded(tall, 7.15, 8.4, 5))
    crown = h.part(('cream', swirl(1.9, 2.3, 2.3)))
    oat = h.part(('biscuit', crumbs(16, 2.2, 0, 5, 0.22, 0.5)))
    h.variant('v01', [On(g), On(f), On(bits), On(bits2), On(crown, (0, 0, 9.6)), On(oat, (0, 0, 10.3))], [P(0, 0, 11, 4), Slot('fruit', (0, 0, 11), (4.6, 4.6, 1))])
    jar = [(3.2, 0.35), (3.5, 1.1), (3.55, 6.6), (3.05, 7.6), (3.1, 8.6)]
    g3, f3 = glassful(h, jar, [('cream', 2.5), ('fruitFill', 4.1), ('biscuit|cream2', 5.0), ('cream', 7.0)], sunk(3.25), 0.8, 4)
    b3 = h.part(studded(jar, 2.7, 4.0, 2))
    ring = h.part(('steel', hoop_of([(3.2, 7.75), (3.36, 7.8), (3.36, 8.35), (3.2, 8.4)], 48)))
    lid = h.part(('steel', lathe([(0, 0.55), (3.05, 0.55), (3.3, 0.45), (3.35, 0.05), (3.15, 0), (0, 0)], seg=48, smoothly=False)))
    h.variant('v02', [On(g3), On(f3), On(b3), On(ring), On(crown, (0, 0, 6.7), scale=(1.1, 1.1, 1)), On(oat, (0, 0, 7.5)), On(lid, (7.0, -2.0, 0))], [P(0, 0, 9, 4), Slot('fruit', (0, 0, 9), (4.4, 4.4, 1))])


@hero
def sorbet_coupe(h):
    ball, ball2 = h.part(('sorbet', scoop(2.1, 2))), h.part(('sorbet2', scoop(2.05, 6)))
    coupe = [(0.8, 3.6), (2.6, 4.0), (4.5, 5.3), (5.1, 6.8)]
    g = h.part(*glassware(coupe, foot(3.1, 0.42, 3.6), T))
    crown = h.part(('cream', swirl(1.0, 1.5)))
    trio = [On(ball, (-1.75, 0.75, 4.7)), On(ball2, (1.75, 0.7, 4.7)), On(ball, (0, -1.45, 4.7), turn=60)]
    h.variant('v01', [On(g)] + trio + [On(crown, (0, 0.7, 8.3))], [P(0, -1.45, 8.6, 4), Slot('fruit', (0, -0.6, 8.6), (5.6, 5.0, 1))])
    small = [(1.5, 2.1), (2.2, 2.8), (2.7, 4.2), (2.8, 5.2)]
    sg = h.part(*glassware(small, foot(2.2, 0.36, 2.1), 0.2))
    at = [(-6.0, 0.8), (0, -0.8), (6.0, 0.8)]
    h.variant('v02', [On(sg, (x, y, 0)) for x, y in at] + [On(b, (x, y, 3.2), scale=0.98) for (x, y), b in zip(at, (ball, ball2, ball))], [P(x, y, 7, 3) for x, y in at] + [Slot('fruit', (x, y, 7), (3.0, 3.0, 1)) for x, y in at])


@hero
def milkshake(h):
    flute = lambda a: 1 + 0.022 * cos(a * 10)
    tall = [(2.0, 1.7), (2.2, 3), (2.7, 7.4), (3.4, 11.2), (3.6, 11.9)]
    g, f = glassful(h, tall, [('sauce', 2.9), ('shake', 11.0)], foot(2.9, 0.85, 1.7), 2.1, 3, flute)
    line = soft(tall, 60)
    at = lambda z: float(np.interp(z, [q[1] for q in line], [q[0] for q in line])) - IN + 0.015
    # Jam dragged up the inside of the glass before the shake went in.
    # (It lies between the glass and the shake: at its full thickness it stood out through the glass.)
    against = lambda x, y, z: (lambda d, most: (x * min(1, most / d), y * min(1, most / d), z))(math.hypot(x, y), (at(z) + IN - 0.015 - T - 0.01) * flute(math.atan2(y, x)))
    jam = h.part(('sauce', join(*[bent(tube([(at(z) * cos(a + 0.28 * k + 0.1 * sin(k * 2)), at(z) * sin(a + 0.28 * k + 0.1 * sin(k * 2)), z) for k, z in enumerate(np.linspace(2.8, hi, 7))], lambda t: 0.42 * (1 - t) ** 0.7 + 0.1, 20, 8, flat=1), against) for a, hi in ((-2.5, 9.4), (-1.6, 7.6), (-0.8, 9.9), (0.2, 7.0), (1.3, 9.2), (2.4, 8.0))])))
    crown = h.part(('cream', swirl(2.35, 2.9, 2.6, 9, 46)))
    straw = h.part(('straw', tube([(0, 0, 0), (0.7, 0.25, 7.6)], 0.34, 10, 10, smoothly=False, ends=0)))
    bits = h.part(('biscuit', crumbs(14, 1.9, 0, 4, 0.17, 1.1)))
    h.variant('v01', [On(g), On(f), On(jam), On(crown, (0, 0, 10.5)), On(straw, (1.1, 0.8, 9.6)), On(bits, (0, 0, 11.9))], [P(0, 0, 14, 4)])
    jar = [(3.1, 0.35), (3.4, 1.2), (3.45, 7.4), (3.0, 8.4), (3.1, 9.6)]
    mug = join(sunk(3.15), tube([(3.3, 0, 7.2), (5.0, 0, 6.9), (5.5, 0, 4.9), (4.9, 0, 3.0), (3.35, 0, 2.6)], 0.38, 22, 9))
    g2, f2 = glassful(h, jar, [('sauce', 1.9), ('shake', 8.8)], mug, 0.8, 5, turned=-35)
    h.variant('v02', [On(g2, turn=-35), On(f2), On(crown, (0, 0, 8.5), scale=(0.74, 0.74, 0.95)), On(straw, (0.9, 0.8, 7.2)), On(bits, (0, 0, 9.6))], [P(0, 0, 12, 4)])


@hero
def gelato_cone(h):
    wafer = h.part(('waffle', cone(2.6, 8.6)))
    holder = h.part(('steel', join(lathe([(0, 0.4), (3.2, 0.4), (3.5, 0.2), (3.3, 0), (0, 0)], seg=36, smoothly=False), tube([(3.0, 0.6, 0.3), (3.1, 0.6, 2.7), (2.2, 0.4, 5.0)], 0.22, 10, 8), hoop(2.0, 5.0, 0.24, 0.24, 36))))
    ball, ball2 = h.part(('scoop', scoop(2.5, 2))), h.part(('scoop2', scoop(2.35, 6)))
    stick = h.part(('biscuit', tube([(0, 0, 0), (0, 0, 5.0)], 0.42, 8, 12, smoothly=False, ends=0)))
    nuts = h.part(('nuts', crumbs(14, 1.5, 0, 6, 0.17, 0.7)))
    up = 0.5
    h.variant('v01', [On(holder), On(wafer, (0, 0, up)), On(ball, (0, 0, 8.5)), On(nuts, (0, 0, 12.3)), On(stick, (1.3, 0.8, 11.4), roll=18)], [P(0, 0, 13, 4), Slot('fruit', (0, -0.3, 13), (3.0, 3.0, 1))])
    h.variant('v02', [On(holder), On(wafer, (0, 0, up)), On(ball, (0, 0, 8.5)), On(ball2, (0.1, 0, 12.1)), On(nuts, (0.1, 0, 15.8)), On(stick, (1.3, 0.8, 14.6), roll=20)], [P(0.1, 0, 16, 4), Slot('fruit', (0.1, -0.3, 16), (3.0, 3.0, 1))])
    tub = h.part(('paperRed', lathe([(0, 0), (3.4, 0), (3.5, 0.1), (4.5, 4.4), (4.7, 4.6), (4.4, 4.6), (3.3, 0.4), (0, 0.4)], seg=48, smoothly=False)))
    h.variant('v03', [On(tub), On(ball, (-1.45, 0.75, 2.9), scale=0.82), On(ball2, (1.5, 0.75, 2.9), scale=0.86), On(ball, (0, -1.35, 2.9), turn=50, scale=0.82), On(ball2, (0, 0.1, 5.9), turn=120, scale=0.88), On(nuts, (0, 0.1, 9.1)), On(stick, (1.9, 1.4, 5.6), roll=20)], [P(0, 0.1, 10, 4), Slot('fruit', (0, -0.2, 10), (3.2, 3.2, 1))])


@hero
def cheesecake_jar(h):
    # A mason jar: shoulder, neck, its band screwed on the neck, its lid leaning on the table beside it.
    jar = [(3.2, 0.35), (3.5, 1.1), (3.55, 6.2), (3.0, 7.2), (3.05, 8.4)]
    g, f = glassful(h, jar, [('biscuit|cheesecake2', 2.1), ('cheesecake', 4.5), ('fruitFill', 5.9), ('cheesecake', 6.9)], sunk(3.25), 0.8, 2)
    bits = h.part(studded(jar, 4.65, 5.8, 3))
    band = h.part(('copper', join(hoop_of([(3.08, 7.35), (3.28, 7.4), (3.34, 7.55), (3.28, 7.7), (3.34, 7.85), (3.28, 8.0), (3.3, 8.2), (3.08, 8.25)], 48))))
    lid = h.part(('copper', lathe([(0, 0.45), (2.4, 0.45), (2.5, 0.6), (3.0, 0.6), (3.25, 0.5), (3.3, 0.05), (3.1, 0), (0, 0)], seg=48, smoothly=False)))
    crumb = h.part(('biscuit', crumbs(20, 2.3, 0, 7, 0.24, 0.2)))
    h.variant('v01', [On(g), On(f), On(bits), On(band), On(crumb, (0, 0, 7.0)), On(lid, (6.9, -1.6, 0))], [Slot('fruit', (0, 0, 7.4), (4.2, 4.2, 1))])
    shut = h.part(('copper', join(lathe([(0, 8.62), (2.4, 8.62), (2.5, 8.75), (3.05, 8.75), (3.32, 8.62), (3.36, 7.5), (3.14, 7.42), (3.1, 8.5), (0, 8.5)], seg=48, smoothly=False))))
    g40 = h.part(*glassware(jar, sunk(3.25), T, turned=40))
    h.variant('v02', [On(p, (-4.3, -0.4, 0)) for p in (g, f, bits, band)] + [On(crumb, (-4.3, -0.4, 7.0))] + [On(p, (3.8, 1.0, 0), turn=40) for p in (g40, f, bits, shut)], [Slot('fruit', (-4.3, -0.4, 7.4), (4.2, 4.2, 1))])


def granola_arc(h, r, z, n=58, seed=6):
    """Clusters heaped along the far side of a bowl."""
    c = chance(seed)
    return h.part(('granola', join(*[(lambda a, f: place(blob(c.uniform(0.34, 0.66), i, 0.42, 1.8, rows=4, seg=7), ((r - 1.5 + 1.5 * f) * cos(a), (r - 1.5 + 1.5 * f) * sin(a), z + 0.35 + 0.7 * (1 - f * f) * c.uniform(0.5, 1)), turn=i * 40))(pi * (0.06 + 0.88 * (i + 0.5) / n), c.uniform(-1, 0.75)) for i in range(n)])),
                  ('coconutFlake', join(*[(lambda a, d: place(thick(3, 2, lambda u, v: ((u - 0.5) * 1.1, (v - 0.5) * 0.5, 0.16 * sin(u * 3)), 0.07, (0.5, 0.5)), ((r - 1.6 + d) * cos(a), (r - 1.6 + d) * sin(a), z + 1.1), turn=i * 53, tip=c.uniform(-14, 14)))(pi * (0.1 + 0.8 * (i + 0.5) / 13), c.uniform(-1.2, 0.6)) for i in range(13)])))


def seeds_(h, r, z, n=46, seed=2):
    c = chance(seed)
    return h.part(('chia', join(*[place(blob(0.11, 1, 0, rows=3, seg=5), (c.uniform(-0.85, 0.85) * r, c.uniform(-0.8, 0.35) * r, z)) for i in range(n)])))


@hero
def smoothie_bowl(h):
    Z = 4.7
    dish = h.part(('dish', bowl(8.8, 5.8, 4.0)))
    thick_ = h.part(('smoothie', level(7.95, Z, 0.7, dome=0.3, ripple=0.16, seed=3)))
    nut = h.part(('coconut', lathe([(0, 0), (3, 0.1), (6.4, 1.6), (8.0, 4.4), (8.1, 5.4), (7.9, 5.5), (7.6, 5.4), (7.4, 4.4), (0, 3.6)], 26, 48, bump=lambda x, y, z: 0.12 * wob(x * 2.4, y * 2.4, z * 2.4, 3) if math.hypot(x, y) > 7.3 or z < 3 else 0)), ('cream', hoop_of([(7.45, 5.35), (7.8, 5.5), (7.7, 4.6), (7.3, 4.0), (6.8, 4.0), (7.1, 4.8)], 48)))
    rows = [Slot('row', (0, 0.9, Z + 0.2), (12.4, 3.4, 1.4)), Slot('row', (0, -2.6, Z + 0.2), (11.4, 3.4, 1.4))]
    h.variant('v01', [On(dish), On(thick_), On(granola_arc(h, 7.0, Z)), On(seeds_(h, 6.6, Z + 0.3))], rows + [P(0, -5.0, Z, 0.8, 6.4, 90)])
    h.variant('v02', [On(nut), On(thick_, scale=(0.88, 0.88, 1)), On(granola_arc(h, 6.0, Z, 50, 3)), On(seeds_(h, 5.6, Z + 0.3))], [Slot('row', (0, 0.7, Z + 0.2), (10.8, 3.1, 1.3)), Slot('row', (0, -2.5, Z + 0.2), (9.8, 3.1, 1.3)), P(0, -4.6, Z, 0.7, 5.4, 90)])


@hero
def granola_bowl(h):
    Z = 4.2
    dish = h.part(('dish', bowl(8.4, 5.4, 3.8, seg=43)))  # (A prime number of sides: the camera samples every few points, and on 52 it missed the widest.)
    yog = h.part(('cream', level(7.5, Z, 0.7, dome=0.35, ripple=0.2, seed=2)))
    # Fruit stirred through the yoghurt in a ribbon.
    ripple = h.part(('fruitFill', tube([((1.2 + 5.2 * t) * cos(2.4 + 5.6 * t), (1.2 + 5.2 * t) * sin(2.4 + 5.6 * t) - 0.2, Z + 0.36 - 0.1 * t) for t in np.linspace(0, 1, 34)], lambda t: 0.18 + 0.42 * sin(pi * t) ** 0.7, 60, 9, flat=0.34)))
    # (The polish round: a full bowl. The granola in a thick drift with nuts, coconut and seeds through it, the yoghurt
    # showing between it and the fruit, honey over the lot.)
    q = chance(5)
    def strewn_(n, make, r0, r1, a0, a1, z):
        return many(n, lambda i: (lambda r, a: place(make(i), (r * cos(a), r * sin(a), z + 0.3 * (1 - (r / 7.5) ** 2) + q.uniform(0, 0.12)), turn=q.uniform(0, 360), tip=q.uniform(-14, 14)))(math.sqrt(q.uniform(r0 ** 2, r1 ** 2)), math.radians(q.uniform(a0, a1))))
    flake_ = lambda i: bent(slab(oval(0.34, 0.6, 12, rough=0.1, seed=i), 0.06, 0.025, side=0.8, rings=1), lambda x, y, z: (x, y, z + 0.4 * x * x + 0.1 * y * y))
    almond = lambda i: bent(slab(oval(0.4, 0.66, 14, 1.8), 0.16, 0.07, (0.2, 0.4), 0.95, rings=1), lambda x, y, z: (x, y, z + 0.12 * x * x))
    seed_ = lambda i: blob(0.11, 1, 0, rows=3, seg=5, stretch=(0.8, 1.3, 0.5))
    more = h.part(('granola', strewn_(24, lambda i: blob(0.46 + 0.14 * (i % 3), i, 0.4, rows=4, seg=7, stretch=(1.1, 1, 0.8)), 4.4, 6.6, 24, 158, Z + 1.0)), ('almond', strewn_(10, almond, 4.2, 6.6, 20, 160, Z + 1.35)), ('coconutFlake', strewn_(11, flake_, 1.0, 6.4, 0, 360, Z + 0.34)), ('chia', strewn_(27, seed_, 0.5, 6.6, 170, 370, Z + 0.22)))
    rows = [Slot('fruit', (0, 1.5, Z + 0.3), (11.4, 3.3, 1.5)), Slot('fruit', (0, -2.2, Z + 0.3), (11.2, 3.3, 1.5)), Slot('beside', (0.2, -4.9, Z + 0.3), (6.0, 2.4, 1))]
    h.variant('v01', [On(dish), On(yog), On(ripple), On(granola_arc(h, 6.7, Z, 56, 4)), On(more)], rows)
    jar = [(3.1, 0.35), (3.4, 1.1), (3.45, 6.4), (3.0, 7.4), (3.05, 8.4)]
    g, f = glassful(h, jar, [('cream', 2.6), ('fruitFill', 3.8), ('granola', 5.0), ('cream', 7.3)], sunk(3.15), 0.8, 2)
    h.variant('v02', [On(g), On(f), On(h.part(('granola', crumbs(16, 2.3, 0, 3, 0.42, 0.3))), (0, 0, 7.5))], [Slot('beside', (0, 0, 8.2), (3.8, 3.8, 1.2))])


@hero
def churros(h):
    star = lambda t, a: 1 + 0.2 * cos(a * 6)
    stick = lambda L, bend, seed: h.part(('churro', tube([(0, -L / 2, 0.95), (bend, 0, 1.0), (0, L / 2, 0.95)], 0.88, 22, 24, section=star, ends=0.3)))
    a, b = stick(14, 0.5, 1), stick(12.5, -0.6, 2)
    loop = h.part(('churro', tube([(-1.6, -6.6, 0.95), (-1.3, 0, 1.0), (-1.9, 4.4, 1.0), (0, 6.6, 1.0), (1.9, 4.4, 1.0), (1.3, 0, 1.0), (1.6, -6.6, 0.95)], 0.82, 44, 24, section=star, ends=0.3)))
    dip = h.part(*cup(3.0, 2.6))
    sugar = h.part(('salt', crumbs(30, 5.4, 0.1, 5, 0.1)))
    row = [On(p, (x, y, z), turn=t) for p, x, y, z, t in ((a, -4.6, 0.8, 0, 14), (b, -2.6, 0.2, 0, 12), (a, -0.6, 0, 0, 10), (b, 1.4, 0.2, 0, 8), (a, -3.4, 0.4, 1.62, 16), (b, -1.2, 0.2, 1.62, 6), (a, -2.2, 0.2, 3.2, 12))]
    h.variant('v01', row + [On(dip, (6.8, -2.6, 0)), On(sugar, (-1, -1, 0))])
    # Standing in a cup wide enough to hold them, leaning on its rim, none through its side.
    cup_ = h.part(('paperRed', lathe([(0, 0), (3.2, 0), (3.3, 0.15), (4.3, 7.2), (4.35, 7.4), (4.12, 7.4), (3.05, 0.4), (0, 0.4)], seg=48, smoothly=False)))
    up = lambda L, sd: h.part(('churro', tube([(0, 0, 0.5), (0, 0, L * 0.5), (0, 0, L)], 0.86, 22, 24, section=star, ends=0.3)))
    s1, s2 = up(12.6, 1), up(11.4, 2)
    ring = [On((s1, s2)[i % 2], (1.75 * cos(q), 1.75 * sin(q), 0), turn=math.degrees(q) - 90, tip=-5.5) for i, q in enumerate(np.linspace(0, TAU, 7)[:-1] + 0.3)]
    h.variant('v02', [On(cup_)] + ring + [On(s1, (0, 0, 0.2))] + [On(dip, (8.4, -2.4, 0))])
    h.variant('v03', [On(loop, (-4.4, 0.4, 0), turn=14), On(loop, (1.4, 0, 0), turn=-6), On(loop, (-1.6, 0, 1.66), turn=32), On(dip, (7.6, -2.8, 0)), On(sugar, (-1.4, -1, 0))])


@hero
def pancake_stack(h):
    def cake(seed, r, t):
        edge = lambda a: 1 + 0.018 * sin(a * 3 + seed) + 0.012 * sin(a * 7)
        side = lathe([(0, t - 0.02), (r * 0.7, t - 0.02), (r * 0.94, t - 0.05), (r * 1.0, t * 0.72), (r * 1.015, t * 0.5), (r * 0.99, t * 0.24), (r * 0.92, 0.02), (0, 0)], 26, 52, shape=edge, uv=lambda q, a, rr, z: 0.35)
        face = place(slab([(x * 1.0, y * 1.0) for x, y in oval(r * 0.93, r * 0.93, 48, rough=0.02, seed=seed)], 0.12, 0.05, (0.35, 0.85), 1.0, rings=7, top=lambda x, y: 0.03 * wob(x * 2, y * 2, 0, seed)), (0, 0, t - 0.06))
        return ('pancake', side), ('pancakeTop', face)
    a, b = h.part(*cake(1, 6.2, 1.3)), h.part(*cake(3, 6.0, 1.22))
    pat = h.part(('butterPat', bent(slab(oval(1.15, 1.05, 28, 5), 0.6, 0.18, side=0.6), lambda x, y, z: (x, y, z - 0.04 * x))))
    c = chance(4)
    stack = lambda n: [On(a if i % 2 == 0 else b, (c.uniform(-0.22, 0.22), c.uniform(-0.22, 0.22), i * 1.24), turn=c.uniform(0, 360)) for i in range(n)]
    tops = lambda z: [P(0, 0, z, 6), Slot('fruit', (0, 0, z), (9.0, 9.0, 1.8)), Slot('cream', (0, 0.1, z), (3.0, 3.0, 2.6)), Slot('savoury', (0, -0.4, z), (9, 8.0, 2))]
    for n, name in ((4, 'v01'), (6, 'v02')):
        h.variant(name, stack(n) + [On(pat, (0.5, -2.1, n * 1.24 + 1.5), turn=24, group='pat')], tops(n * 1.24 + 0.1))


@hero
def cinnamon_roll(h):
    def roll(seed, R=4.6, H=4.0, turns=3.1):
        def line(r0, r1, lift):
            return lambda u, v: (lambda a, r: (r * cos(a), r * sin(a), 0.1 + (H * (1 - 0.1 * (r / R) ** 2) + lift + 0.1 * wob(v * 12, seed, 0, 2)) * u))(TAU * turns * v, r0 + (r1 - r0) * v)
        dough = thick(5, 88, line(0.5, R, 0.0), lambda u, v: 1.28 * (0.5 + 0.5 * smooth(0, 0.08, v)) * (0.92 + 0.12 * sin(pi * u)), (0.75, 0.85))
        spice = thick(3, 72, (lambda f: (lambda u, v: f(0.04 + u * 0.955, v)))(line(1.2, R - 0.72, 0.06)), 0.44, (1, 1))
        return ('roll', dough), ('cinnamon', spice)
    one = h.part(*roll(1))
    S = lambda x, y, z, k=1.0: [P(x, y, z, 6 * k), Slot('fruit', (x, y, z), (6.4 * k, 6.4 * k, 1))]
    h.variant('v01', [On(one)], S(0, 0, 4.2))
    tray = h.part(('iron', lathe([(0, 0), (0.6, 0), (0.93, 0), (0.98, 2.2), (1.03, 2.5), (1.02, 2.65), (0.96, 2.5), (0.91, 0.45), (0, 0.4)], seg=72, shape=boxy(11.2, 10.8, 9), smoothly=False)))
    at = [(-4.95, 4.75), (4.95, 4.75), (-4.95, -4.75), (4.95, -4.75)]
    h.variant('v02', [On(tray)] + [On(one, (x, y, 0.4), turn=i * 70) for i, (x, y) in enumerate(at)], [s for x, y in at for s in S(x, y, 4.6, 0.95)])
    sm = [(-5.2, 1.2), (0.6, -1.6), (6.0, 1.4)]
    h.variant('v03', [On(one, (x, y, 0), turn=i * 70, scale=0.66) for i, (x, y) in enumerate(sm)], [s for x, y in sm for s in S(x, y, 2.8, 0.66)])


@hero
def eclair(h):
    sec = lambda t, a: 1 + 0.03 * cos(a * 5 + t * 3)
    body = tube([(0, -5.8, 1.5), (0, 0, 1.55), (0, 5.8, 1.5)], lambda t: 1.62 * (1 - 0.06 * (2 * t - 1) ** 6), 26, 20, section=sec, flat=0.95)
    gl = thick(8, 24, lambda u, v: (lambda a, y: (1.7 * sin(a) * (1 - 0.1 * abs(2 * v - 1) ** 6), y, 1.52 + 1.62 * cos(a) * (1 - 0.14 * abs(2 * v - 1) ** 8)))((u - 0.5) * (2.0 + 0.25 * sin(v * 17)), (v - 0.5) * 12.0), 0.26, (0.5, 0.7))
    line = h.part(('icing', join(*[tube([(0.85 * sin(i * pi / 2 + 0.3), -5.0 + i * 0.5, 1.52 + 1.74 * cos(math.asin(min(0.99, abs(0.85 * sin(i * pi / 2 + 0.3)) / 1.7)))) for i in range(21)], 0.13, 60, 6)])))
    crumb = h.part(('biscuit', many(16, lambda i: (lambda x, y: place(blob(0.14, i, 0.4, rows=4, seg=6), (x, y, 1.52 + 1.72 * math.sqrt(max(0.1, 1 - (x / 1.7) ** 2)))))(0.8 * sin(i * 2.4), -4.6 + i * 0.6))))
    whole = h.part(('pastry', pressed(body, 0.1)), ('glaze', gl))
    cream_ = h.part(('cream', tube([(0.4 * (1 if i % 2 else -1), -4.9 + i * 0.7, 1.95 + 0.1 * (i % 2)) for i in range(15)], 0.92, 60, 12, section=lambda t, a: 1 + 0.13 * cos(a * 5))))
    low, up = h.part(('pastry', pressed(body, 0.1, 1.2))), h.part(('pastry', place(pressed(body, 1.3), (0, 0, -1.25))), ('glaze', place(gl, (0, 0, -1.25))))
    # (Side by side with air between them: they went through each other.)
    plain_ = lambda x, y, t: [On(p, (x, y, 0), turn=t) for p in (whole, line, crumb)]
    h.variant('v01', plain_(-4.0, 1.6, 12) + plain_(0.1, 0.2, 12) + plain_(4.2, -1.2, 12), [Slot('pool', (0, 0, 0), (14, 11, 1))])
    h.variant('v02', [On(low, turn=62), On(cream_, turn=62), On(up, (0, 0, 2.55), turn=62), On(line, (0, 0, 1.3), turn=62), On(crumb, (0, 0, 1.3), turn=62)], [Slot('pool', (0, 0, 0), (14, 8, 1))])


@hero
def baklava(h):
    dia = rounded([(0, -4.0), (3.0, 0), (0, 4.0), (-3.0, 0)], 0.3, 20)
    def piece(seed):
        leaves, z = [], 0.0
        c = chance(seed)
        for i in range(11):
            k = 1 + c.uniform(-0.035, 0.025)
            if i in (3, 7):
                z += 0.5
                continue
            leaves.append(place(slab([(x * k, y * k) for x, y in dia], 0.2, 0.06, (0.6, 0.8), 0.95 if i % 2 else 0.5, rings=1, top=lambda x, y: 0.11 * wob(x * 1.5, y * 1.5, i, seed)), (c.uniform(-0.07, 0.07), c.uniform(-0.07, 0.07), z)))
            z += 0.24
        nut = lambda zz, s: join(place(slab([(x * 0.97, y * 0.97) for x, y in dia], 0.56, 0.2, (0.6, 0.6), 0.7, rings=2, top=lambda x, y: 0.1 * wob(x * 3, y * 3, 0, s)), (0, 0, zz)), *[(lambda p, q: place(blob(0.2, i, 0.4, rows=4, seg=6), (p[0] + (q[0] - p[0]) * 0.5, p[1] + (q[1] - p[1]) * 0.5, zz + 0.22 + 0.16 * (i % 2))))(dia[i], dia[(i + 1) % 20]) for i in range(0, 20, 2)])
        top_ = place(slab([(x * 0.98, y * 0.98) for x, y in dia], 0.18, 0.08, side=0.6, rings=3, top=lambda x, y: 0.1 * wob(x * 1.5, y * 1.5, 10, seed)), (0, 0, z - 0.02))
        return h.part(('pastry', join(*leaves)), ('nuts', join(nut(0.68, seed), crumbs(9, 1.4, z + 0.22, seed, 0.24))), ('glaze2', nut(2.1, seed + 2)), ('glaze', top_))
    a, b = piece(1), piece(5)
    h.variant('v01', [On(p, (x, y, 0.16), turn=t) for p, x, y, t in ((a, -5.6, 1.4, 10), (b, 0.0, 1.8, 0), (a, 5.6, 1.4, -10))], [Slot('pool', (0, 0.4, 0), (18, 11, 1))])
    tray = h.part(('steel', lathe([(0, 0), (0.6, 0), (0.95, 0), (0.98, 1.4), (1.02, 1.6), (1.01, 1.7), (0.96, 1.55), (0.93, 0.35), (0, 0.3)], seg=72, shape=boxy(10.4, 7.4, 9), smoothly=False)))
    h.variant('v02', [On(tray)] + [On((a, b)[(i + j) % 2], (-6.2 + i * 6.2 + (3.1 if j % 2 else 0), 2.1 - j * 4.1, 0.35)) for j in range(2) for i in range(3 - j)])


@hero
def mochi(h):
    soft_ = lambda s: lathe([(0, 3.4), (1.3, 3.25), (2.4, 2.45), (2.75, 1.4), (2.45, 0.4), (1.7, 0), (0, 0)], 20, 34, shape=lambda a: 1 + 0.02 * cos(a * 2 + s))
    ball, ball2 = h.part(('mochi', soft_(1))), h.part(('mochi2', soft_(3)))
    dust = h.part(('salt', crumbs(16, 1.7, 2.6, 3, 0.09, 0.75)))
    # One cut through: the soft skin, then the fruit's own paste, its seeds and little bits in it.
    face = lambda a, b, z, d: place(slab(oval(a, b, 40, 2.2), 0.2, 0.09, side=0.6, rings=4, top=lambda x, y: 0.05 * wob(x * 2, y * 2, 0, 3)), (0, d, z), tip=90)
    c = chance(8)
    half = bent(soft_(2), lambda x, y, z: (x, max(y, -0.25) + (0 if y > -0.25 else (y + 0.25) * 0.03), z))
    dots = lambda n, r, size, seed: (lambda q: many(n, lambda i: place(blob(size, i, 0.25, rows=4, seg=6), (1.75 * math.sqrt((i + 0.5) / n) * r * cos(i * 2.4), -0.46, 1.6 + 1.05 * math.sqrt((i + 0.5) / n) * r * sin(i * 2.4)))))(chance(seed))
    cut_ = h.part(('mochi', half), ('cream', face(2.2, 1.45, 1.6, -0.16)), ('mochiFill', face(1.85, 1.15, 1.6, -0.26)), ('mochiFill2', dots(8, 0.82, 0.2, 2)), ('specks', dots(17, 0.95, 0.075, 5)))
    h.variant('v01', [On(ball, (-5.2, 1.4, 0)), On(dust, (-5.2, 1.4, 0)), On(ball2, (0.4, 2.2, 0)), On(dust, (0.4, 2.2, 0)), On(cut_, (4.8, -1.2, 0))])
    h.variant('v02', [On(ball, (-2.9, 2.2, 0)), On(ball2, (2.9, 2.2, 0)), On(dust, (2.9, 2.2, 0)), On(cut_, (0, -2.4, 0)), On(ball2, (0, 1.6, 2.95)), On(dust, (0, 1.6, 2.95))])


@hero
def pavlova(h):
    crag = lambda s: (lambda x, y, z: 0.16 * wob(x * 0.9, y * 0.9, z * 1.2, s) + 0.14 * max(0, sin(math.atan2(y, x) * 13 + 0.6 * sin(z * 3))) ** 2)
    nest = lambda r, hh, s: ('meringue', lathe([(0, hh * 0.62), (r * 0.5, hh * 0.64), (r * 0.72, hh * 0.86), (r * 0.86, hh), (r * 0.98, hh * 0.72), (r * 1.02, hh * 0.3), (r * 0.96, 0.06), (r * 0.6, 0), (0, 0)], 32, 60, bump=crag(s)))
    cloud = lambda r, hh, s: ('cream', heap(r, hh, s, 0.22, 44, 9, freq=0.8))
    h.variant('v01', [On(h.part(nest(8.2, 3.2, 2))), On(h.part(cloud(6.7, 2.2, 4)), (0, 0, 2.2))], [P(0, 0, 4.4, 6.6), Slot('fruit', (0, 0, 4.6), (9.0, 9.0, 2.2)), Slot('fruit', (0, 0, 5.6), (4.6, 4.6, 2))])
    sm = [h.part(nest(3.5, 2.2, 5)), h.part(cloud(2.8, 1.4, 6))]
    at = [(-5.0, 1.6), (4.6, 2.2), (0.2, -4.0)]
    h.variant('v02', [On(p, (x, y, z), turn=i * 50) for i, (x, y) in enumerate(at) for p, z in zip(sm, (0, 1.5))], [s for x, y in at for s in (P(x, y, 2.9, 2.6), Slot('fruit', (x, y, 2.9), (3.8, 3.8, 1.8)))])


@hero
def cake_slice(h):
    R, A = 11.5, math.radians(38)
    wedge = lambda r, inset_=0.15: sector(r, A, 44, 0.25 + inset_)
    line = wedge(R - 0.5, 0.1)
    # A baked side: its crumb open, little holes and bumps all over the cut.
    def crumb(t, s, rough=0.1):
        part = slab(line, t, 0.14, (0.45, 0.4), 0.24, rings=2, top=lambda x, y: 0.06 * wob(x * 2.4, y * 2.4, 0, s), bottom=lambda x, y: 0.06 * wob(x * 2.4, y * 2.4, 0, s + 3))
        return bent(part, lambda x, y, z: (x * (1 + rough * 0.12 * wob(y * 5, z * 6, x, s)), y + rough * 0.4 * wob(x * 5, z * 6, y, s + 1), z))
    def along(n, seed, z, size, out=0.02):
        """Bits set in both cut faces."""
        c = chance(seed)
        def one(i):
            s, d = (1 if i % 2 else -1), c.uniform(1.6, R - 1.4)
            return place(blob(size * c.uniform(0.6, 1.3), i, 0.35, rows=4, seg=7, stretch=(0.7, 1, 0.8)), ((d * sin(A / 2) + out) * s, -(R - 0.5) / 2 + d * cos(A / 2), z + c.uniform(-0.45, 0.45)))
        return many(n, one)
    stripe = lambda t, grow, s, w: slab([(x * (1 + grow), y * (1 + grow * 0.5)) for x, y in line], t, t * 0.45, side=0.6, rings=4, top=lambda x, y: w * wob(x * 0.9, y * 0.9, 0, s), bottom=lambda x, y: w * wob(x * 0.9, y * 0.9, 0, s + 2))
    plain_, tinted = h.part(('sponge', crumb(1.4, 1))), h.part(('swirlCake', crumb(1.4, 5)))
    bits = h.part(('swirlCake2', join(along(14, 3, 0.7, 0.22), along(14, 9, 4.5, 0.22))), ('jam2', along(12, 5, 2.6, 0.18)))
    between = h.part(('cream', stripe(0.36, 0.02, 2, 0.06)), ('jam', place(stripe(0.26, 0.03, 5, 0.07), (0, 0, 0.28))))
    ros = h.part(('cream', swirl(1.0, 1.3)))
    frost = h.part(('cream', join(place(slab([(x * 1.02, y * 1.02) for x, y in wedge(R - 0.2, 0.3)], 0.6, 0.26, side=0.6, rings=9, top=lambda x, y: 0.12 * sin(math.hypot(x * 1.2, y - R / 2) * 2.6 + math.atan2(x, y + 9) * 4)), (0, 0.1, 5.5)), thick(10, 16, lambda u, v: (lambda a, w: ((R - 0.28 + w) * sin(a), (R - 0.28 + w) * cos(a) - R / 2, 0.02 + 5.9 * u))((v - 0.5) * A, 0.07 * sin(u * 15 + v * 4)), 0.5))))
    z2, z3 = 1.98, 3.98
    h.variant('v01', [On(plain_), On(between, (0, 0, 1.35)), On(tinted, (0, 0, z2)), On(between, (0, 0, z2 + 1.35)), On(plain_, (0, 0, z3)), On(bits), On(frost), On(ros, (0, 3.6, 6.0)), On(ros, (-1.5, 4.4, 6.0), scale=0.8), On(ros, (1.5, 4.4, 6.0), scale=0.8)], [P(0, 0.2, 6.3, 4), Slot('fruit', (0, 0.6, 6.3), (3.8, 6.6, 1))], turn=-62)
    # Baked cheesecake: a rough crumb base, the fruit rippled through its upper half, a glaze over the edge.
    base = place(bent(slab(wedge(R - 0.4), 1.0, 0.2, (0.5, 0.6), 0.75, top=lambda x, y: 0.1 * wob(x * 3, y * 3, 0, 1), rings=3), lambda x, y, z: (x + 0.05 * wob(y * 5, z * 5, x, 2), y, z)), (0, 0, 0))
    crust = thick(6, 16, lambda u, v: (lambda a: ((R - 0.62) * sin(a), (R - 0.62) * cos(a) - R / 2, 0.05 + (2.6 + 0.16 * wob(v * 6, 0, 0, 3)) * u))((v - 0.5) * A * 0.97), 0.7, (0.8, 0.8))
    # (The polish round: level layers, no line drawn along the cut; bits of the fruit set in its own layer.)
    wave = lambda x, y: 0.03 * wob(x * 1.5, y * 1.5, 0, 2)
    lower = slab(wedge(R - 0.45), 2.1, 0.2, (0.45, 0.55), 0.18, rings=4, top=wave)
    upper = slab(wedge(R - 0.46), 1.9, 0.3, (0.4, 0.5), 0.45, rings=4, bottom=wave)
    ripple = join(along(22, 7, 3.5, 0.2, 0.0), along(20, 12, 4.3, 0.17, 0.0))
    cheesecake_ = h.part(('cheesecake', place(lower, (0, 0, 0.9))), ('swirlCake', place(upper, (0, 0, 2.95))), ('jam2', ripple), ('biscuit', join(base, crust, along(14, 4, 0.5, 0.24))))
    h.variant('v02', [On(cheesecake_), On(ros, (0, 3.9, 5.0)), On(ros, (-1.6, 4.6, 5.0), scale=0.78), On(ros, (1.6, 4.6, 5.0), scale=0.78)], [P(0, 0.0, 5.0, 4), Slot('fruit', (0, 0.4, 5), (3.6, 6.2, 1))], turn=-62)
    sunk_ = lambda x, y: -0.5 * smooth(5.5, -5, y) + 0.1 * wob(x, y, 0, 4)
    basque = h.part(('cheesecake', slab(wedge(R - 0.6), 2.6, 0.2, (0.45, 0.4), 0.15, rings=5, top=wave)), ('swirlCake', place(slab(wedge(R - 0.6), 2.7, 0.3, (0.45, 0.4), 0.5, rings=6, top=sunk_, bottom=wave), (0, 0, 2.55))), ('jam2', join(along(22, 7, 3.3, 0.2, -0.02), along(20, 12, 4.1, 0.17, -0.02))),
                    ('burnt', join(place(slab([(x * 1.015, y * 1.015) for x, y in wedge(R - 0.5)], 0.34, 0.16, (0.4, 0.8), 1, rings=7, top=sunk_), (0, 0, 5.1)), thick(8, 16, lambda u, v: (lambda a, w: ((R - 0.5 + w) * sin(a), (R - 0.5 + w) * cos(a) - R / 2, 0.04 + 5.3 * u))((v - 0.5) * A, 0.1 * wob(v * 7, u * 3, 0, 6)), 0.36, (1, 0.9)))))
    h.variant('v03', [On(basque)], [P(-3.4, -3.4, 0, 3), Slot('fruit', (0, 1.4, 5.2), (3.4, 5.4, 1))], turn=-62)


@hero
def french_toast(h):
    th = slice_shape(0.95, 48)
    toast_ = h.part(('eggToast', slab(th, 1.9, 0.45, (0.8, 0.95), 0.6, rings=6, top=lambda x, y: 0.1 * wob(x * 1.3, y * 1.3, 0, 3))), ('loaf', slab([(x * 1.012, y * 1.012) for x, y in th], 1.0, 0.1, side=0.9, rings=1)))
    crust = On(toast_)
    pat = h.part(('butterPat', bent(slab(oval(1.15, 1.05, 28, 5), 0.6, 0.18, side=0.6), lambda x, y, z: (x, y, z - 0.04 * x))))
    tops = lambda z, t: [P(0, 0.2, z, 6), Slot('fruit', (0, 0.1, z), (7.0, 6.6, 1.8), turn=t), Slot('cream', (0, 0.3, z), (2.9, 2.9, 2.4))]
    h.variant('v01', [On(toast_, (0, 0, 0), turn=8), On(toast_, (0.3, 0.1, 1.86), turn=-10), On(toast_, (-0.1, 0.2, 3.72), turn=14), On(pat, (0.6, -2.2, 8), turn=20, group='pat')], tops(5.7, 14))
    h.variant('v02', [On(toast_, (0, 0, 0), turn=10), On(toast_, (0.3, 0.1, 1.86), turn=-4), On(pat, (0.6, -2.2, 6), turn=20, group='pat')], tops(3.85, -4))


if __name__ == '__main__':
    run()
