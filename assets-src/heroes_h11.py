"""H11 to H13: ice lolly, sorbet coupe, tempura; bao, churros, smoothie bowl; fruit platter, pretzel, cinnamon roll."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_kit import *


@hero
def ice_lolly(h):
    shape_ = rounded([(-2.2, 0), (2.2, 0), (2.15, 8.6), (-2.15, 8.6)], [0.5, 0.5, 2.1, 2.1], 56)
    grooves = lambda x, y: -0.16 * math.exp(-((abs(x) - 0.75) / 0.16) ** 2) * smooth(0.5, 1.6, y) * smooth(7.6, 6.4, y) + 0.04 * wob(x * 2, y * 2, 0, 3)
    body = place(slab(shape_, 1.9, 0.55, (0.4, 0.5), 0.8, rings=9, top=grooves), (0, 0.95, 2.6), tip=90)
    band = place(slab([(x * 1.012, 2.6 + (y - 2.6) * 1.0) for x, y in rounded([(-2.2, 0), (2.2, 0), (2.2, 3.2), (-2.2, 2.6)], [0.5, 0.5, 0.1, 0.1], 44)], 1.96, 0.5, (0.4, 0.5), 0.8, rings=4), (0, 0.98, 2.55), tip=90)
    stick = place(slab(rounded([(-0.5, -3.4), (0.5, -3.4), (0.5, 2), (-0.5, 2)], 0.45, 28), 0.3, 0.1, side=0.8, rings=2), (0, 0.15, 2.6), tip=90)
    drip_ = tube([(0.9, -1.02, 3.6), (0.95, -1.12, 2.8), (0.95, -1.0, 2.2)], lambda t: 0.16 + 0.16 * t, 10, 8)
    def make(i):
        s = '' if i == 1 else str(i)
        return h.part((f'lolly{s}', join(body, drip_)), ('lollyCream', band), ('wood', stick))
    one, two = make(1), make(2)
    def bite():
        pts = []
        for x, y in shape_:
            d = math.hypot(x - 2.0, y - 8.2)
            pts.append((x, y) if d > 2.1 else (2.0 + (x - 2.0) / max(d, 0.01) * -0.0 + (-2.05 * 0.72 if y > 8 else -1.9) * (1 - 0.0) if False else x - (2.1 - d) * 0.9, y - (2.1 - d) * 0.75))
        return pts
    bitten = h.part(('lolly', join(place(slab(bite(), 1.9, 0.5, (0.4, 0.5), 0.8, rings=9, top=grooves), (0, 0.95, 2.6), tip=90), drip_)), ('lollyCream', band), ('wood', stick))
    block = lambda w: h.part(('wood', slab(rounded([(-w, -1.7), (w, -1.7), (w, 1.7), (-w, 1.7)], 0.6, 44), 1.9, 0.3, (0.6, 0.8), 0.9, rings=3)))
    def face(x, y, turn=0, z=0.0, tip=0, k=1.0):
        m = Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(turn), 4, 'Z') @ Matrix.Rotation(math.radians(tip), 4, 'X')
        return [Slot('fruit', tuple(m @ Vector((u, -0.72, v))), (1.9, 1.9, 0.7), turn=turn, tip=tip + 90) for u, v in ((-0.75, 5.0), (0.8, 6.6), (-0.6, 8.6), (0.7, 9.4), (0.75, 4.0))]
    h.variant('v01', [On(block(3.2)), On(one, (0, 0, 1.0), turn=-8)], face(0, 0, -8, 1.0))
    h.variant('v02', [On(block(8.0))] + [On(p, (x, 0, 1.0), turn=t) for p, x, t in ((one, -5.2, 6), (two, 0, -4), (one, 5.2, 5))], [s for x, t in ((-5.2, 6), (0, -4), (5.2, 5)) for s in face(x, 0, t, 1.0)])
    h.variant('v03', [On(block(5.4)), On(bitten, (-2.7, 0, 1.0), turn=6), On(two, (2.7, 0, 1.0), turn=-6)], [s for s in face(-2.7, 0, 6, 1.0) if s.at[2] < 9.4] + face(2.7, 0, -6, 1.0))
    # Three laid out in a fan, propped on each other a little.
    tilt = -62
    sp = [(-4.8, 4.0, 18, 1.4), (0.2, 3.2, -2, 1.9), (5.0, 4.0, -22, 1.4)]
    h.variant('v04', [On(p, (x, y - 5.4, z), turn=t, tip=tilt) for p, (x, y, t, z) in zip((one, two, one), sp)], [s for x, y, t, z in sp for s in face(x, y - 5.4, t, z, tilt)])


@hero
def sorbet_coupe(h):
    ball, ball2 = h.part(('sorbet', scoop(2.35, 2))), h.part(('sorbet2', scoop(2.3, 6)))
    coupe = [(0.8, 4.3), (3.0, 4.9), (4.7, 6.4), (5.2, 8.0)]
    g = h.part(('glass', join(foot(3.3, 0.45, 4.2), tumbler(coupe))))
    crown = h.part(('cream', swirl(1.2, 1.8)))
    trio = lambda z: [On(ball, (-2.0, 0.8, z)), On(ball2, (2.0, 0.7, z)), On(ball, (0, -1.7, z + 0.1), turn=60)]
    h.variant('v01', [On(g)] + trio(5.6) + [On(crown, (0, 0.8, 9.2))], [Slot('fruit', (0, -1.0, 9.6), (4.4, 3.6, 1.6)), Slot('rim', (4.3, -1.8, 7.2), (3.6, 3.6, 1), turn=10, tip=70)])
    small = [(1.6, 2.6), (2.4, 3.4), (2.9, 5.0), (3.0, 6.0)]
    sg = h.part(('glass', join(foot(2.4, 0.4, 2.5), tumbler(small))))
    at = [(-6.4, 0.8), (0, -0.8), (6.4, 0.8)]
    h.variant('v02', [On(sg, (x, y, 0)) for x, y in at] + [On(b, (x, y, 3.8)) for (x, y), b in zip(at, (ball, ball2, ball))], [Slot('fruit', (x, y - 0.4, 7.8), (3.2, 3.0, 1.5)) for x, y in at])
    dish = h.part(('dish', bowl(6.6, 4.4, 3.2, seg=48)))
    h.variant('v03', [On(dish)] + trio(1.7) + [On(crown, (0, 0.8, 5.4))], [Slot('fruit', (0, -1.0, 5.8), (4.4, 3.6, 1.6)), Slot('rim', (4.4, -2.6, 4.2), (3.6, 3.6, 1), turn=20, tip=62)])
    holder = h.part(('steel', join(lathe([(0, 0.4), (3.2, 0.4), (3.5, 0.2), (3.3, 0), (0, 0)], seg=36, smoothly=False), tube([(3.0, 0, 0.3), (3.1, 0, 3.0), (2.9, 0, 5.2)], 0.22, 10, 8), hoop(2.1, 5.2, 0.24, 0.24, 36))))
    h.variant('v04', [On(holder), On(h.part(('waffle', cone(2.6, 9.0))), (0, 0, 0.6)), On(ball, (0, 0, 9.0)), On(ball2, (0.1, 0, 12.4), scale=0.92)], [Slot('fruit', (0, -0.5, 16.2), (2.8, 2.8, 1.5))])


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
    h.variant('v02', s + [On(dip, (-5.6, -4.0, 0))], t + [Slot('lemon', (-5.4, 2.4, 0), (3.4, 4.4, 2.6), turn=30)])
    s, t = laid((-5.2, 0.4, 0.1, 40, 0), (-1.6, 0.0, 0.1, 16, 0), (2.0, 0.6, 0.1, -10, 0), (5.4, 1.2, 0.1, -34, 0))
    h.variant('v03', [On(paper, scale=(1.05, 1, 1))] + s + [On(dip, (0.6, -5.6, 0.1))], t + [Slot('lemon', (5.6, -4.0, 0.2), (3.4, 4.4, 2.6), turn=60)])
    s, t = laid((-3.4, -0.4, 2.0, 24, 0), (0.0, -1.2, 2.0, 4, 0), (3.4, -0.4, 2.0, -20, 0), (-1.6, 0, 3.9, 14, 6), (1.8, 0, 3.9, -10, -6))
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
        return [On(bun, (x, y, z), turn=turn, tip=-lean), On(core, (x, y, z), turn=turn, tip=-lean)], [put_('filling', (0, 0, 3.0), (6.4, 1.9, 1.5)), put_('pickle', (0, -0.1, 3.8), (6.0, 2.0, 1.4))]
    def several(*list_):
        shells, slots = [], []
        for i in list_:
            a, b = one(*i)
            shells += a
            slots += b
        return shells, slots
    h.variant('v01', *several((-4.6, 1.4, 12), (4.4, -0.8, -10)))
    steamer = h.part(('wood', join(vessel(9.6, 4.2, 0.5, 0.5, foot=9.6, round_=0.1, seg=64), lathe([(0, 0.56), (4, 0.56), (9.0, 0.56), (9.0, 0.4), (0, 0.4)], seg=48, smoothly=False), hoop_of([(9.5, 1.3), (9.85, 1.35), (9.85, 2.3), (9.5, 2.35)], 64))), ('paper', place(slab(oval(8.5, count=44), 0.08, 0.03, side=0.5, rings=2), (0, 0, 0.6))))
    s, t = several((-0.4, 4.2, 4, 0.7), (-3.6, -2.6, 24, 0.7), (4.4, -2.0, -22, 0.7))
    h.variant('v02', [On(steamer)] + s, t)
    h.variant('v03', *several((0, 0, 6)))
    h.variant('v04', *several((-3.4, 2.8, 10), (1.4, 0.2, 2), (5.8, -2.8, -8)))


@hero
def churros(h):
    star = lambda t, a: 1 + 0.2 * cos(a * 6)
    stick = lambda L, bend, seed: h.part(('churro', tube([(0, -L / 2, 0.95), (bend, 0, 1.0), (0, L / 2, 0.95)], 0.88, 22, 24, section=star, ends=0.3)))
    a, b = stick(14, 0.5, 1), stick(12.5, -0.6, 2)
    loop = h.part(('churro', tube([(-1.6, -6.6, 0.95), (-1.3, 0, 1.0), (-1.9, 4.4, 1.0), (0, 6.6, 1.0), (1.9, 4.4, 1.0), (1.3, 0, 1.0), (1.6, -6.6, 0.95)], 0.82, 44, 24, section=star, ends=0.3)))
    c = chance(3)
    dip = h.part(*cup(3.0, 2.6))
    fruit = lambda x, y: [Slot('fruit', (x, y, 0), (5.0, 4.4, 1.8))]
    row = [On(p, (x, y, z), turn=t) for p, x, y, z, t in ((a, -3.6, 0.6, 0, 24), (b, -1.4, 0.2, 0, 16), (a, 0.8, 0, 0, 10), (b, -2.6, 0.4, 1.6, 30), (a, 0.0, 0.2, 1.6, 4))]
    h.variant('v01', row + [On(dip, (6.4, -3.4, 0))], fruit(6.0, 3.0))
    cup_ = h.part(('paperRed', lathe([(0, 0), (2.6, 0), (2.7, 0.15), (3.7, 7.8), (3.75, 8.0), (3.55, 8.0), (2.5, 0.4), (0, 0.4)], seg=44, smoothly=False)))
    stand = [On(p, (x * 1.15, y * 1.15, 8.0), turn=t, tip=85) for p, x, y, t in ((a, -0.9, 0.5, 70), (b, 0.8, 0.6, -60), (loop, 0, -0.2, 8), (a, 0.2, 0.9, 190), (b, -0.8, -0.5, 30))]
    h.variant('v02', [On(cup_)] + stand + [On(dip, (8.0, -2.6, 0))], fruit(-6.4, -2.4))
    h.variant('v03', [On(loop, (-4.4, 0.4, 0), turn=14), On(loop, (1.4, 0, 0), turn=-6), On(loop, (-1.6, 0, 1.6), turn=32), On(dip, (7.6, -2.8, 0))], fruit(7.0, 3.4))
    h.variant('v04', [On(dip, (0, 0.6, 0), scale=1.35)] + [On(p, (6.6 * sin(t), 0.6 - 6.2 * cos(t), 0), turn=math.degrees(t) + 90) for p, t in ((b, -1.5), (b, 1.5))] + [On(a, (1.2, 1.2, 3.6), turn=58, tip=20)], fruit(0, -6.6))


@hero
def smoothie_bowl(h):
    Z = 4.6
    dish = h.part(('dish', bowl(9.0, 5.8, 4.0)))
    thick_ = h.part(('smoothie', level(8.1, Z, 0.6, dome=0.25, ripple=0.14, seed=3)))
    curl = h.part(('cream', tube([((6.6 * (1 - 0.5 * t)) * cos(3.6 + 2.6 * t), (6.6 * (1 - 0.5 * t)) * sin(3.6 + 2.6 * t), Z + 0.22) for t in np.linspace(0, 1, 24)], lambda t: 0.12 + 0.3 * sin(pi * t), 36, 7, flat=0.5)))
    rows = [Slot('row', (0, 3.6, Z + 0.2), (11.6, 4.0, 1.4)), Slot('row', (0, 0.2, Z + 0.3), (13.6, 4.0, 1.4)), Slot('row', (0, -3.4, Z + 0.2), (12.0, 4.0, 1.4))]
    h.variant('v01', [On(dish), On(thick_), On(curl)], rows)
    h.variant('v02', [On(dish), On(thick_), On(curl, (0, 0, 0.1), turn=90)], [Slot('round', (0, 0, Z + 0.25), (13.2, 13.2, 1.4)), Slot('heap', (0, 0, Z + 0.4), (5.0, 5.0, 1.6))])
    nut = h.part(('coconut', lathe([(0, 0), (3, 0.1), (6.4, 1.6), (8.0, 4.4), (8.1, 5.4), (7.9, 5.5), (7.6, 5.4), (7.4, 4.4), (0, 3.6)], 26, 48, bump=lambda x, y, z: 0.12 * wob(x * 2.4, y * 2.4, z * 2.4, 3) if math.hypot(x, y) > 7.3 or z < 3 else 0)), ('cream', hoop_of([(7.45, 5.35), (7.8, 5.5), (7.7, 4.6), (7.3, 4.0), (6.8, 4.0), (7.1, 4.8)], 48)))
    h.variant('v03', [On(nut), On(thick_, scale=(0.86, 0.86, 1.0)), On(curl, (0, 0, 0.05), scale=(0.85, 0.85, 1))], [Slot('row', (0, 3.0, Z + 0.2), (9.6, 3.6, 1.4)), Slot('row', (0, -0.4, Z + 0.3), (11.4, 3.6, 1.4)), Slot('row', (0, -3.6, Z + 0.2), (8.6, 3.2, 1.4))])
    jar = [(3.6, 0.4), (3.9, 1.4), (3.95, 8.4), (3.5, 9.6), (3.55, 10.8)]
    h.variant('v04', [On(h.part(('glass', join(lathe([(0, 0.7), (3.5, 0.7), (3.7, 0.4), (3.4, 0), (0, 0)], seg=32, smoothly=False), tumbler(jar))), ('smoothie', layer(jar, 0.9, 5.6, 0.2, 2)), ('cream', layer(jar, 5.5, 6.8, 0.2, 4)), ('smoothie2', layer(jar, 6.7, 9.6, 0.2, 5))))], [Slot('heap', (0, 0, 9.7), (5.6, 5.6, 2))])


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


@hero
def cinnamon_roll(h):
    def roll(seed, R=4.6, H=4.4, turns=3.1):
        def line(r0, r1, lift):
            return lambda u, v: (lambda a, r: (r * cos(a), r * sin(a), 0.1 + (H * (1 - 0.1 * (r / R) ** 2) + lift + 0.1 * wob(v * 12, seed, 0, 2)) * u))(TAU * turns * v, r0 + (r1 - r0) * v)
        dough = thick(5, 88, line(0.5, R, 0.0), lambda u, v: 1.28 * (0.5 + 0.5 * smooth(0, 0.08, v)) * (0.92 + 0.12 * sin(pi * u)), (0.75, 0.85))
        spice = thick(3, 72, (lambda f: (lambda u, v: f(0.04 + u * 0.955, v)))(line(1.2, R - 0.72, 0.06)), 0.44, (1, 1))
        return ('roll', dough), ('cinnamon', spice)
    one = h.part(*roll(1))
    glaze_ = lambda seed, R=4.7, deep=2.2: h.part(('icing', coat([(0, 4.55), (2.5, 4.5), (R - 0.5, 4.25), (R + 0.28, 3.6), (R + 0.42, 2.6), (R + 0.4, 0.8)], lambda a: 3.4 + deep * max(0, 0.6 * sin(a * 5 + seed) + 0.5 * sin(a * 3 + seed * 2)), 0.2, 60, 14, bead=0.7)))
    zig = lambda: h.part(('icing', join(*[tube([((-4.4 + 8.8 * t) * (1 - 0.16 * abs(i - 1.5)), -3.2 + i * 2.1 + 0.8 * t, 4.5 - 1.5 * smooth(3.5, 5.1, math.hypot(-4.4 + 8.8 * t, -3.2 + i * 2.1))) for t in np.linspace(0, 1, 18)], 0.27, 22, 7, flat=0.6) for i in range(4)])))
    ic, zz = glaze_(1.0), zig()
    top = lambda x=0, y=0, z=4.7, k=1.0: [Slot('fruit', (x, y, z), (5.0 * k, 5.0 * k, 1.6))]
    h.variant('v01', [On(one), On(zz)], top())
    tray = h.part(('iron', lathe([(0, 0), (0.6, 0), (0.93, 0), (0.98, 2.4), (1.03, 2.7), (1.02, 2.85), (0.96, 2.7), (0.91, 0.45), (0, 0.4)], seg=72, shape=boxy(11.4, 11.0, 9), smoothly=False)))
    at = [(-5.0, 4.8), (5.0, 4.8), (-5.0, -4.8), (5.0, -4.8)]
    h.variant('v02', [On(tray)] + [On(p, (x, y, 0.4), turn=i * 70) for i, (x, y) in enumerate(at) for p in (one, ic)], [s for x, y in at for s in top(x, y, 5.2, 0.8)])
    h.variant('v03', [On(one, (-3.6, 1.0, 0)), On(ic, (-3.6, 1.0, 0)), On(one, (5.2, -2.4, 4.4), turn=20, tip=80)], top(-3.6, 1.0))
    sm = [(-5.4, 1.2), (0.2, 2.4), (5.6, 0.8)]
    h.variant('v04', [On(p, (x, y, 0), turn=i * 70, scale=0.66) for i, (x, y) in enumerate(sm) for p in (one, zz)], [s for x, y in sm for s in top(x, y, 3.1, 0.62)])


run()
