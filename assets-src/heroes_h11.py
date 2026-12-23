"""H11 to H13: ice lolly, sorbet coupe, tempura; bao, churros, smoothie bowl; fruit platter, pretzel, cinnamon roll."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_kit import *


@hero
def ice_lolly(h):
    """(The polish round: lying flat on the dish, the fruit in it seen through the ice as colour, never sticking out.)"""
    shape_ = rounded([(-2.2, 0), (2.2, 0), (2.15, 8.6), (-2.15, 8.6)], [0.5, 0.5, 2.1, 2.1], 56)
    T = 1.9
    grooves = lambda x, y: -0.16 * math.exp(-((abs(x) - 0.75) / 0.16) ** 2) * smooth(0.5, 1.6, y) * smooth(7.6, 6.4, y) + 0.04 * wob(x * 2, y * 2, 0, 3)
    def bite(x, y):
        d = math.hypot(x - 2.0, y - 8.2)
        return (x, y) if d > 2.1 else (x - (2.1 - d) * 0.9, y - (2.1 - d) * 0.75)
    band = slab([(x * 1.012, y) for x, y in rounded([(-2.2, 0), (2.2, 0), (2.2, 3.2), (-2.2, 2.6)], [0.5, 0.5, 0.1, 0.1], 44)], T + 0.06, 0.5, (0.4, 0.5), 0.8, rings=4)
    stick = place(slab(rounded([(-0.5, -3.4), (0.5, -3.4), (0.5, 2), (-0.5, 2)], 0.45, 28), 0.3, 0.1, side=0.8, rings=2), (0, 0, 0.78))
    def within(seed, low=3.4):
        """Fruit under the surface: soft, flush shapes of its deeper colour, a few small bits between them, some at the side."""
        c = chance(seed)
        out, spots = [], []
        for size, n in ((0.62, 7), (0.28, 11)):
            tries = 0
            while n and tries < 400:
                tries += 1
                x, y = c.uniform(-1.75, 1.75), c.uniform(low, 8.1)
                k = size * c.uniform(0.75, 1.25)
                if math.hypot(x, max(0, y - 6.4)) > 1.95 - k * 0.6 or any(math.hypot(x - a, y - b) < k + e + 0.12 for a, b, e in spots):
                    continue
                spots.append((x, y, k))
                out.append(place(slab(oval(k, k * c.uniform(0.7, 1.0), 10, rough=0.14, seed=tries), 0.14, 0.06, (0.4, 0.5), 0.6, rings=1), (x, y, T - 0.1 + grooves(x, y)), turn=c.uniform(0, 180)))
                n -= 1
        for s in (1, -1):
            for i in range(4):
                out.append(place(slab(oval(c.uniform(0.24, 0.42), c.uniform(0.2, 0.34), 9, rough=0.14, seed=i), 0.12, 0.05, (0.4, 0.5), 0.6, rings=1), (s * 2.13, low + 0.4 + i * 1.0, 0.95 + c.uniform(-0.25, 0.25)), tip=90, turn=90 * s))
        return join(*out)
    def make(i, bitten=False):
        s = '' if i == 1 else str(i)
        out = [bite(x, y) for x, y in shape_] if bitten else shape_
        return h.part((f'lolly{s}', slab(out, T, 0.55, (0.4, 0.5), 0.8, rings=9, top=grooves)), (f'lollyBit{s}', within(i * 5 + 2)), ('lollyCream', band), ('wood', stick))
    one, two, bitten = make(1), make(2), make(1, True)
    # (A thin melt under each, where it has begun to go.)
    melt_ = lambda s: h.part((f'lolly{s}', slab(oval(2.9, 3.6, 36, rough=0.16, seed=3), 0.16, 0.07, side=0.6, rings=2)))
    m1, m2 = melt_(''), melt_('2')
    def lie(p, m, x, y, turn, k=1.0):
        t = math.radians(turn)
        at = lambda d: (x - d * sin(t), y + d * cos(t), 0)
        return [On(p, (*at(-4.3 * k)[:2], 0.1), turn=turn, scale=k), On(m, (*at(0.6 * k)[:2], 0), turn=turn, scale=(k, k, 1))]
    h.variant('v01', lie(one, m1, 0, 0, 58, 1.2))
    h.variant('v02', lie(one, m1, -0.4, 5.0, 82) + lie(two, m2, 0.5, 0, 88) + lie(one, m1, -0.3, -5.0, 95))
    h.variant('v03', lie(bitten, m1, -0.4, 2.8, 70) + lie(two, m2, 0.6, -2.8, 78))
    h.variant('v04', lie(one, m1, -0.6, 5.0, 66) + lie(two, m2, 0, 0, 88) + lie(one, m1, -0.6, -5.0, 110))


@hero
def tempura(h):
    c = chance(5)
    def puff(L, r, seed):
        body = tube([(0, -L / 2, 0.9), (0.15, 0, 1.1), (0, L / 2, 0.9)], lambda t: r * (0.75 + 0.35 * sin(pi * t)), 18, 14, flat=0.8, section=lambda t, a: 1 + 0.16 * wob(t * 7, cos(a) * 1.6, sin(a) * 1.6, seed) + 0.08 * wob(t * 18, cos(a) * 4, sin(a) * 4, seed))
        bits = many(16, lambda i: (lambda a, y: place(blob(c.uniform(0.16, 0.34), i + seed, 0.45, rows=4, seg=6), (cos(a) * r * 1.02, y, 1.0 + sin(a) * r * 0.8)))(c.uniform(-0.2, pi + 0.2), c.uniform(-L * 0.46, L * 0.46)))
        return h.part(('tempura', join(pressed(body, 0.12), bits)))
    puffs = [puff(5.2, 1.5, 1), puff(5.8, 1.35, 4), puff(4.6, 1.6, 7)]
    paper = h.part(('paper', bent(slab(oval(8.6, 7.4, 44, 9), 0.1, 0.04, side=0.5, rings=8), lambda x, y, z: (x * cos(0.3) - y * sin(0.3), x * sin(0.3) + y * cos(0.3), z + 0.7 * smooth(6, 9.4, math.hypot(x, y)) + 0.1 * wob(x * 0.6, y * 0.6, 0, 2)))))
    dip = h.part(*cup(2.8, 2.0))
    def laid(*list_):
        shells, slots = [], []
        for i, (x, y, z, t, r) in enumerate(list_):
            shells.append(On(puffs[i % 3], (x, y, z), turn=t, roll=r))
            # The piece comes out of its batter at the top end.
            a = math.radians(t)
            slots.append(Slot('piece', (x - 2.3 * sin(a), y + 2.3 * cos(a), z + 0.9), (2.9, 4.6, 1.7), turn=t))
        return shells, slots
    end = [Slot('lemon', (6.0, 1.8, 0.2), (3.4, 4.4, 2.6), turn=30)]
    s, t = laid((-5.0, -0.6, 0.1, 30, 0), (-1.6, -1.6, 0.1, 10, 0), (1.8, -1.2, 0.1, -14, 0), (-3.2, -0.2, 2.1, 24, 8), (0.4, -0.4, 2.1, -6, -8))
    h.variant('v01', [On(paper)] + s + [On(dip, (5.4, -4.4, 0.1))], t + end)
    s, t = laid((-2.6, -1.4, 0.1, 20, 0), (1.0, -1.8, 0.1, 0, 0), (4.0, -0.8, 0.1, -24, 0), (-0.8, -1.0, 2.1, 14, 6), (2.4, -1.0, 2.1, -12, -6), (0.8, -0.8, 4.0, 4, 0))
    h.variant('v02', s + [On(dip, (-6.3, -4.5, 0))], t + [Slot('lemon', (-5.4, 2.4, 0), (3.4, 4.4, 2.6), turn=30)])
    s, t = laid((-5.2, 0.4, 0.1, 40, 0), (-1.6, 0.0, 0.1, 16, 0), (2.0, 0.6, 0.1, -10, 0), (5.4, 1.2, 0.1, -34, 0))
    h.variant('v03', [On(paper, scale=(1.05, 1, 1))] + s + [On(dip, (0.6, -5.6, 0.1))], t + [Slot('lemon', (5.6, -4.0, 0.2), (3.4, 4.4, 2.6), turn=60)])
    s, t = laid((-3.4, -0.4, 1.2, 24, 0), (0.0, -1.2, 1.2, 4, 0), (3.4, -0.4, 1.2, -20, 0), (-1.6, 0, 3.1, 14, 6), (1.8, 0, 3.1, -10, -6))
    h.variant('v04', [On(h.part(('stone', bowl(8.6, 4.2, 4.2))))] + s + [On(dip, (11.2, -4.4, 0))], t + [Slot('lemon', (11.0, 1.4, 0), (3.4, 4.4, 2.6), turn=30)])


@hero
def bao(h):
    def fold(R=4.4, gap=1.05, t=1.15):
        """A soft disc folded over: two thick pillowy lips."""
        def at(u, v):
            x = (u - 0.5) * 2 * R * 0.97
            w = R * max(0.2, 1 - abs(x / R) ** 2.6) ** 0.5
            s = (v - 0.5) * 2 * w
            b = gap
            if abs(s) < b * pi / 2:
                y, z = b * sin(s / b), b * (1 - cos(s / b))
            else:
                e = abs(s) - b * pi / 2
                y, z = math.copysign(b + e * 0.4 + 0.02 * e * e, s), b + e * 0.8
            return (x, y, z + 0.3 * (x / R) ** 2 + 0.6)
        return thick(20, 22, at, lambda u, v: t * (0.45 + 0.75 * (sin(pi * min(1, max(0, u))) ** 0.5) * (0.55 + 0.45 * sin(pi * v))), (0.4, 0.8))
    bun = h.part(('dough', fold()))
    core = h.part(('core', tube([(-3.2, 0, 2.3), (0, 0, 2.2), (3.2, 0, 2.3)], lambda t: 1.0 - 0.3 * abs(2 * t - 1) ** 3, 14, 12, section=lambda t, a: 1 + 0.08 * wob(t * 12, cos(a) * 2, sin(a) * 2, 2))))
    def one(x, y, turn, z=0.0, lean=-14):
        m = Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(turn), 4, 'Z') @ Matrix.Rotation(math.radians(-lean), 4, 'X')
        put_ = lambda n, p, size: Slot(n, tuple(m @ Vector(p)), size, turn=turn)
        return [On(bun, (x, y, z), turn=turn, tip=-lean), On(core, (x, y, z), turn=turn, tip=-lean)], [put_('filling', (0, 0, 3.0), (6.4, 1.9, 1.5)), put_('pickle', (0, -0.1, 3.8), (6.0, 2.0, 1.4)), Slot('stuffed', tuple(m @ Vector((0, 0, 1.15))), (7.3, 2.9, 2.9), turn=turn, tip=-lean)]
    def several(*list_):
        shells, slots = [], []
        for i in list_:
            a, b = one(*i)
            shells += a
            slots += b
        return shells, slots
    h.variant('v01', *several((-4.6, 1.4, 12), (4.4, -0.8, -10)))
    steamer = h.part(('wood', join(vessel(9.6, 4.2, 0.5, 0.5, foot=9.6, round_=0.1, seg=64), lathe([(0, 0.56), (4, 0.56), (9.0, 0.56), (9.0, 0.4), (0, 0.4)], seg=48, smoothly=False), hoop_of([(9.5, 1.3), (9.85, 1.35), (9.85, 2.3), (9.5, 2.35)], 64))), ('paper', place(slab(oval(8.5, count=44), 0.08, 0.03, side=0.5, rings=2), (0, 0, 0.6))))
    # (They lean on each other, as the user likes them, and only touch: each is set where its back rests on the
    # one before, measured on the meshes; a little closer and they cut into each other.)
    s, t = several((-1.35, 4.69, 13, 0.7, -22), (0.08, 0.02, 10, 0.7, -22), (1.27, -4.71, 7, 0.7, -22))
    h.variant('v02', [On(steamer)] + s, t)
    # (Never one bun alone, the user, 2026-12-23: two of the steamer's, turned together, so they touch as they do there.)
    h.variant('v03', *several((1.33, 2.05, -37, 0, -22), (-1.33, -2.05, -40, 0, -22)))
    h.variant('v04', *several((-4.87, 3.98, 13, 0, -22), (0.12, 0.14, 8, 0, -22), (4.76, -4.12, 3, 0, -22)))


@hero
def fruit_platter(h):
    plat = lambda a, b, p: h.part(('dish', lathe([(0, 0), (0.6, 0), (0.8, 0.02), (0.97, 1.0), (1.0, 1.25), (0.98, 1.3), (0.94, 1.1), (0.78, 0.5), (0, 0.45)], 26, 72, shape=boxy(a, b, p), smoothly=False)))
    dip = h.part(*cup(2.6, 2.0, 'dish2'))
    six = lambda R, z, w, d, n=6, a0=0.3: [Slot('section', (R * cos(a0 + i * TAU / n), R * 0.94 * sin(a0 + i * TAU / n), z), (w, d, 2.2), turn=math.degrees(a0 + i * TAU / n) - 90) for i in range(n)]
    h.variant('v01', [On(plat(14, 14, 2)), On(dip, (0, 0, 0.5))], six(8.0, 0.6, 7.4, 6.4))
    h.variant('v02', [On(plat(16, 8, 5)), On(dip, (0, 0.2, 0.5))], [Slot('section', (x, y, 0.6), (5.8, 5.8, 2.2)) for x, y in ((-11, 3), (-11, -3.2), (-5.4, 0.2), (5.4, 0.2), (11, 3), (11, -3.2))])
    board = h.part(('wood', slab(oval(14.5, 9.4, 64, 7), 1.3, 0.35, (0.6, 0.7), 0.8, rings=4)))
    h.variant('v03', [On(board), On(dip, (10.6, 4.6, 1.3))], [Slot('section', (x, y, 1.3), (7.0, 5.8, 2.2)) for x, y in ((-9, 4.2), (-9.2, -3.8), (-1.6, 4.4), (-1.8, -3.6), (5.4, 1.2), (9.6, -4.0))])
    bowl_ = h.part(('glass', join(foot(5.0, 1.1, 3.6), tumbler([(1.0, 3.7), (6.0, 4.4), (9.6, 6.6), (10.8, 9.4)], 0.22, 52))), ('core', place(heap(8.2, 2.6, 3, 0.25, 40, 9), (0, 0, 5.4))))
    h.variant('v04', [On(bowl_)], six(5.6, 7.6, 6.4, 6.0, 5) + [Slot('section', (0, 0, 8.4), (6, 6, 2))])


@hero
def pretzel(h):
    path = [(1.3, -1.2, 0.9), (3.6, -4.6, 0.75), (2.4, -3.2, 1.6), (0.4, -0.6, 2.2), (-1.0, 1.2, 1.5), (-3.6, 4.2, 0.95), (-6.6, 4.2, 0.9), (-7.2, 0.6, 0.9), (-4.6, -4.2, 0.95), (0, -5.8, 1.0), (4.6, -4.2, 0.95), (7.2, 0.6, 0.9), (6.6, 4.2, 0.9), (3.6, 4.2, 0.95), (1.0, 1.2, 1.1), (-0.4, -0.6, 1.0), (-2.4, -3.4, 1.7), (-3.8, -5.0, 1.9)]
    knot = [(-3.5, -4.3, 2.3), (-2.2, -2.2, 2.0), (-0.5, 0.0, 1.5), (0.9, 1.6, 1.2), (3.4, 4.7, 1.0), (6.4, 4.9, 1.0), (7.6, 1.6, 1.0), (6.2, -2.6, 1.0), (3.2, -5.4, 1.05), (0, -6.2, 1.1), (-3.2, -5.4, 1.05), (-6.2, -2.6, 1.0), (-7.6, 1.6, 1.0), (-6.4, 4.9, 1.0), (-3.4, 4.7, 1.0), (-0.9, 1.6, 2.2), (0.5, 0.0, 2.6), (2.2, -2.2, 2.4), (3.5, -4.3, 2.3)]
    fat = lambda t: 0.62 + 0.6 * smooth(0.24, 0.5, 0.5 - abs(t - 0.5)) 
    body = tube(knot, fat, 110, 12)
    line = soft(knot, 110)
    c = chance(2)
    salt = h.part(('pretzel', body), ('salt', many(46, lambda i: (lambda k, a: place(slab(oval(0.17, 0.15, 8, 6), 0.2, 0.05, rings=1), (line[k][0] + 0.5 * fat(k / 110) * cos(a), line[k][1] + 0.5 * fat(k / 110) * sin(a), line[k][2] + fat(k / 110) * 0.83), turn=c.uniform(0, 90)))(c.randrange(4, 106), c.uniform(0, TAU)))))
    dip = h.part(*cup(3.0, 2.2))
    side = [Slot('side', (8.4, 3.6, 0), (4.6, 5.6, 1.6))]
    h.variant('v01', [On(salt, turn=0), On(dip, (9.0, -4.6, 0))], side)
    c2 = chance(8)
    def bite(seed):
        c3 = chance(seed)
        return h.part(('pretzel', pressed(blob(1.6, seed, 0.1, rows=10, seg=16, stretch=(1.0, 1.15, 0.78)), -1.0)), ('salt', many(7, lambda i: (lambda a, r: place(slab(oval(0.17, 0.15, 8, 6), 0.2, 0.05, rings=1), (r * cos(a), r * sin(a) * 1.1, 1.16 - 0.28 * r * r)))(c3.uniform(0, TAU), c3.uniform(0.1, 0.9)))))
    bites = [bite(i) for i in range(3)]
    spots = [(-5.4, 2.6), (-2.2, 3.4), (1.0, 2.8), (-6.6, -0.4), (-3.4, 0.2), (-0.2, -0.2), (-4.8, -3.2), (-1.6, -3.4)]
    h.variant('v02', [On(bites[i % 3], (x, y, 1.03), turn=i * 47) for i, (x, y) in enumerate(spots)] + [On(bites[i % 3], (x, y, 3.0), turn=i * 80) for i, (x, y) in enumerate(((-3.8, 1.6), (-1.2, 1.2), (-3.0, -1.6)))] + [On(dip, (5.4, -1.6, 0), scale=1.15)], [Slot('side', (5.2, 4.2, 0), (4.6, 4.6, 1.6))])
    rod_ = h.part(('pretzel', tube([(0, -8, 1.05), (0, 0, 1.1), (0, 8, 1.05)], 1.1, 30, 14)), ('pastryCut', many(5, lambda i: place(blob(0.62, i, 0.1, rows=5, seg=10, stretch=(0.85, 1.6, 0.28)), (0.1, -5.6 + i * 2.8, 2.08), turn=28))), ('salt', many(20, lambda i: place(slab(oval(0.17, 0.15, 8, 6), 0.2, 0.05, rings=1), (0.5 * sin(i * 2.4), -7 + i * 0.72, 2.02)))))
    h.variant('v03', [On(rod_, (-3.6, 0, 0), turn=16), On(rod_, (0, -0.2, 0), turn=10), On(rod_, (-1.6, 0, 2.0), turn=30), On(dip, (6.4, -3.6, 0))], [Slot('side', (6.0, 2.8, 0), (4.6, 5.6, 1.6))])
    h.variant('v04', [On(salt, (-1.0, 0, 0), turn=-12), On(salt, (1.8, 1.6, 2.2), turn=24, scale=0.86), On(dip, (9.4, -4.4, 0))], side)


run()
