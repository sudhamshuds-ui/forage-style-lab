"""H6: sushi or gimbap roll, dumplings, quiche or pie slice."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_kit import *


def grainy(s, k=0.07):
    """A surface of rice: small close bumps."""
    return lambda x, y: k * abs(sin(x * 8.3 + s) * sin(y * 9.1 + 1.3 * s)) + 0.04 * wob(x * 2, y * 2, 0, s)


def gyoza(L=3.6, seed=1.0):
    """A half moon of dough, plump in front, its seam pleated along the top."""
    def point(k, a):
        u = k / 26
        x = (u - 0.5) * 2 * L
        f = max(0.0, 1 - (2 * u - 1) ** 2) ** 0.5
        w, hh = 0.25 + 1.45 * f, 0.5 + 2.3 * f
        c, s = cos(a), sin(a)
        y = w * c * (1 if c < 0 else 0.75) * (1 - 0.55 * max(0, s) ** 2)
        z = hh * 0.5 + hh * 0.5 * s
        ridge = max(0.0, s) ** 6
        y += ridge * 0.34 * sin(u * 44)
        z += ridge * 0.22 * cos(u * 44)
        if k in (0, 26):
            y, z = 0, 0.5
        return (x, y + 0.5 * (2 * u - 1) ** 2 * 1.6 - 0.5, max(0.0, z))
    return pressed(spun(26, 20, point, lambda k, a: (0.5 + 0.5 * max(0, sin(a)), 0)), 0.12)


@hero
def dumplings(h):
    one = h.part(('dough', gyoza()), ('pastry', place(slab([(x, y) for x, y in oval(2.9, 0.95, 36)], 0.35, 0.16, (0.9, 1.0), 0.7, rings=2), (0, -0.35, 0.0))))
    dish = h.part(('dish', vessel(2.9, 1.6, 0.3, 0.35, foot=1.9, round_=0.8, seg=36)), ('gravy', lathe([(0, 1.15), (2.0, 1.15), (2.4, 1.1), (2.0, 0.6), (0, 0.6)], seg=32, smoothly=False)))
    row = [On(one, (-4.6 + i * 1.5, 4.6 - i * 2.15, 0), turn=14 + i * 2) for i in range(5)]
    show = [Slot('filling', (-4.4, -2.6, 0.1), (3.6, 2.8, 1.6)), Slot('extra', (5.0, 3.2, 0), (2.6, 2.6, 1.4))]
    h.variant('v01', row + [On(dish, (5.8, -1.2, 0))], show)
    pleat = lambda x, y, z: 0.16 * sin(math.atan2(y, x) * 14 + z * 2.4) * smooth(1.2, 2.6, z)
    bun = h.part(('dough', lathe([(0, 3.1), (0.28, 3.35), (0.55, 3.2), (0.8, 2.85), (1.8, 2.45), (2.6, 1.5), (2.55, 0.6), (2.0, 0.05), (0, 0)], 26, 56, bump=pleat)))
    steamer = h.part(('wood', join(vessel(9.2, 4.0, 0.5, 0.5, foot=9.2, round_=0.1, seg=64), lathe([(9.2, 1.2), (9.5, 1.2), (9.5, 2.0), (9.2, 2.0)] and [(0, 0.55), (4, 0.56), (8.6, 0.55), (8.6, 0.4), (0, 0.4)], seg=48, smoothly=False))))
    paper = h.part(('paper', slab(oval(8.1, count=44), 0.08, 0.03, side=0.5, rings=2)))
    spots = [(0, 0)] + [(5.0 * cos(a), 5.0 * sin(a)) for a in np.linspace(0.3, 0.3 + TAU, 6)[:-1]]
    h.variant('v02', [On(steamer), On(paper, (0, 0, 0.6))] + [On(bun, (x, y, 0.66), turn=i * 50) for i, (x, y) in enumerate(spots)], [Slot('filling', (0, 0, 3.6), (2.4, 2.4, 1.0))])
    # Broken open: the filling spilling from a torn half.
    torn = h.part(('dough', place(gyoza(3.2, 2), (0, 0, 0))), ('core', place(blob(1.35, 3, 0.22, rows=8, seg=14, stretch=(1.25, 0.9, 0.85)), (0, -1.45, 1.15))))
    h.variant('v03', [On(one, (-4.4, 3.6, 0), turn=12), On(one, (-3.0, 1.3, 0), turn=15), On(one, (-1.8, -1.0, 0), turn=12), On(torn, (4.0, 0.4, 0), turn=-8), On(dish, (-4.6, -4.8, 0))], [Slot('filling', (3.4, -3.4, 0.1), (4.8, 2.6, 1.6)), Slot('extra', (6.6, 2.0, 0), (2.6, 2.6, 1.4))])
    fold = h.part(('dough', place(bent(lathe([(0, 2.9), (1.6, 2.8), (2.9, 2.0), (3.2, 1.0), (2.7, 0.15), (0, 0)], 22, 40, shape=lambda a: 1 + 0.02 * cos(3 * a)), lambda x, y, z: (x, y, z - 0.28 * smooth(0.4, 0.0, abs(y + 0.1 * x)) * smooth(1.6, 2.6, z))), (0, 0, 0))))
    h.variant('v04', [On(fold, (-4.2, 1.0, 0)), On(fold, (2.6, 2.0, 0), turn=60), On(dish, (4.6, -4.2, 0))], [Slot('filling', (-1.6, -3.2, 0.05), (5.0, 3.4, 1.6)), Slot('extra', (7.0, 0.6, 0), (2.4, 2.4, 1.4))])


@hero
def quiche_pie(h):
    R, A = 11.5, math.radians(46)
    wedge = lambda r, c=0.3: sector(r, A, 48, c)
    flutes = lambda v: 0.28 * sin(v * 40)
    def crust(hh):
        base = slab(wedge(R - 0.35, 0.2), 0.6, 0.22, (0.9, 0.95), 0.6, rings=2)
        wall = thick(10, 40, lambda u, v: (lambda a, o: ((R - 0.45 + o) * sin(a), (R - 0.45 + o) * cos(a) - R / 2, 0.15 + hh * u))((v - 0.5) * A * 0.985, 0.35 * u + (0.5 + flutes(v)) * smooth(0.72, 1, u)), lambda u, v: 0.6 + 0.35 * smooth(0.75, 1, u), (0.9, 1.0))
        return join(base, wall)
    low = h.part(('pastry', crust(3.4)))
    brown = lambda x, y: 0.09 * wob(x * 1.3, y * 1.3, 0, 4)
    egg = h.part(('custard', place(slab(wedge(R - 0.85), 2.55, 0.2, (0.4, 0.5), 0.4, rings=6, top=brown), (0, 0.0, 0.5))), ('gratin', place(slab(wedge(R - 0.95), 0.26, 0.12, (0.4, 0.8), 0.7, rings=7, top=brown), (0, 0.0, 2.98))))
    # What shows at the cut: pieces set in its long face.
    half = A / 2
    side = lambda d, z, name, size: Slot(name, (d * sin(half) - 0.15, -(R / 2) + d * cos(half) - 0.02, z), (size, size, 0.9), turn=90 - math.degrees(half), tip=90)
    cut = [side(d, z, 'inside', 1.9) for d, z in ((4.2, 1.7), (6.2, 1.9), (8.2, 1.6))]
    # (The final round: what is in it is small, set through the custard and showing at the cut.)
    body = lambda t, top=None: ('fill', place(slab(wedge(R - 0.84), t, 0.16, side=0.7, rings=3, top=top, uv=lambda x, y, z, u: 0.7 if u > 0.65 and y < R / 2 - 1.2 else 0.2), (0, 0, 0.5)))
    fill_ = h.part(body(2.5, brown))
    skin_ = h.part(('gratin', place(slab(wedge(R - 0.95), 0.26, 0.12, (0.4, 0.8), 0.7, rings=7, top=brown), (0, 0.0, 2.98))))
    h.variant('v01', [On(low), On(fill_), On(skin_)], [Slot('over', (0, 0.8, 3.2), (4.0, 7.4, 1))], turn=-58)
    c_ = chance(7)
    lump = lambda i: (lambda s_, d, z: place(blob(c_.uniform(0.5, 0.75), i, 0.1, rows=6, seg=10, stretch=(0.55, 1, 1)), ((d * sin(half) - 0.12) * s_, -(R / 2) + d * cos(half), z), turn=-s_ * math.degrees(half)))(1 if i % 2 else -1, c_.uniform(2.4, R - 1.9), c_.uniform(1.2, 2.9))
    fruit = h.part(('fruitFill', place(slab(wedge(R - 0.85), 3.0, 0.35, (0.4, 0.5), 0.5, rings=6, top=lambda x, y: 0.2 * wob(x, y, 0, 6)), (0, 0, 0.5))), ('fruitFill2', many(26, lump)))
    strips = []
    for i in range(-3, 4):
        strips.append(((i * 1.75 - 2.6, -7, i * 1.75 + 2.6, 7), 0.0))
        strips.append(((i * 1.75 + 2.6, -7, i * 1.75 - 2.6, 7), 0.16))
    def clipped(x0, y0, x1, y1, dz):
        pts = [(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t) for t in np.linspace(0, 1, 120)]
        ok = [p for p in pts if inside(p, wedge(R - 0.55))]
        return place(bar(*ok[0], *ok[-1], 0.95, 0.42), (0, 0, dz)) if len(ok) > 8 else None
    lattice = h.part(('pastry', join(*[p for p in (clipped(*s, dz) for s, dz in strips) if p])))
    h.variant('v02', [On(low), On(fruit), On(lattice, (0, 0, 3.5))], [Slot('cream', (3.4, -1.6, 0), (3.2, 3.2, 3))], turn=-58)
    r = chance(3)
    bits = []
    while len(bits) < 64:
        x, y = r.uniform(-4.6, 4.6), r.uniform(-5.4, 5.6)
        if inside((x, y), wedge(R - 1.0)):
            bits.append(place(blob(r.uniform(0.35, 0.62), len(bits), 0.35, rows=4, seg=6), (x, y, r.uniform(3.5, 3.85))))
    crumble = h.part(('crumbs', join(place(slab(wedge(R - 0.9), 0.5, 0.2, (0.8, 0.9), 0.9, rings=4, top=lambda x, y: 0.2 * wob(x * 2, y * 2, 0, 3)), (0, 0, 3.3)), *bits)))
    h.variant('v03', [On(low), On(fruit), On(crumble)], [Slot('cream', (3.4, -1.6, 0), (3.2, 3.2, 3))], turn=-58)
    tall = h.part(body(3.1))
    h.variant('v04', [On(low), On(tall)], [Slot('over', (0, 0.8, 3.6), (4.0, 7.4, 1))], turn=-58)


run()
