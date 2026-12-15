"""H19 to H24: onion rings, sashimi, falafel; eclair, deviled eggs, egg and soldiers; mushroom toast, ravioli, wings; roast chicken, crepes, donut; scone, pie, broccoli; toffee apple, bento, quesadilla."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_kit import *

FRUIT = lambda x, y, w=4.8, d=4.4: [Slot('fruit', (x, y, 0), (w, d, 1.8))]


@hero
def onion_rings(h):
    def ring(r, seed, w=0.95):
        sec = [(r + w * cos(t), 0.95 + 0.85 * sin(t)) for t in np.linspace(0, TAU, 12, endpoint=False)]
        return h.part(('tempura', hoop_of(sec, 40, lambda a: 1 + 0.04 * cos(a * 2 + seed) + 0.03 * sin(a * 3 + seed), bump=lambda x, y, z: 0.2 * wob(x * 1.5, y * 1.5, z * 1.5, seed) + 0.12 * abs(wob(x * 4.5, y * 4.5, z * 4.5, seed + 3)))))
    big, mid, small = ring(4.0, 1), ring(3.5, 4), ring(2.9, 7)
    pole = h.part(('wood', join(lathe([(0, 1.0), (3.6, 1.0), (3.9, 0.7), (3.8, 0), (0, 0)], seg=40, smoothly=False), tube([(0, 0, 0.8), (0, 0, 15.2)], 0.36, 8, 10, smoothly=False), place(blob(0.6, rough=0, rows=7), (0, 0, 15.4)))))
    dip = h.part(*cup(2.8, 2.0))
    c = chance(3)
    rings = [big, mid, big, mid, small, mid, small]
    h.variant('v01', [On(pole)] + [On(p, (c.uniform(-0.5, 0.5), c.uniform(-0.5, 0.5), 1.0 + i * 1.85), turn=i * 70, tip=c.uniform(-4, 4)) for i, p in enumerate(rings)] + [On(dip, (7.6, -2.4, 0))], [Slot('beside', (-7.2, -2.2, 0), (4.6, 5, 1.8))])
    paper = h.part(('paper', slab(oval(6.6, 5.6, 40, 9), 0.1, 0.04, side=0.5, rings=4)))
    basket = h.part(('steel', join(lathe([(0, 0.5), (5.4, 0.5), (5.8, 0.25), (5.4, 0), (0, 0)], seg=44, smoothly=False), *[hoop(r, z, 0.18, 0.18, 44) for r, z in ((6.6, 4.4), (6.3, 2.9), (6.0, 1.5))], *[tube([(5.6 * cos(a), 5.6 * sin(a), 0.3), (6.2 * cos(a), 6.2 * sin(a), 2.4), (6.6 * cos(a), 6.6 * sin(a), 4.4)], 0.14, 6, 6) for a in np.linspace(0, TAU, 17)[:-1]])))
    h.variant('v02', [On(basket), On(mid, (-1.6, 1.4, 0.6), turn=20, tip=14), On(mid, (2.0, -0.8, 0.8), turn=80, tip=-12), On(small, (-1.6, -2.4, 1.9), tip=24), On(small, (1.2, 2.4, 2.4), tip=-30), On(mid, (0, 0, 3.2), turn=40, tip=10), On(small, (0.6, -0.6, 4.9), tip=-18), On(dip, (9.8, -3.0, 0))], [Slot('beside', (-9.6, -2.2, 0), (4.4, 5, 1.8))])
    h.variant('v03', [On(big, (-4.6, 1.8, 0)), On(mid, (2.4, 2.8, 0)), On(small, (-1.2, -2.6, 0.4), tip=14), On(mid, (-1.4, 1.2, 1.7), tip=10), On(small, (3.2, 0, 1.4), tip=-40), On(dip, (6.4, -3.6, 0))], [Slot('beside', (-6.4, -4.4, 0), (4.6, 4, 1.8))])
    h.variant('v04', [On(big, (-2.2, 0.8, 0)), On(mid, (3.0, 1.0, 0.2), tip=6), On(big, (0.2, 0.4, 1.8), tip=5), On(mid, (-1.0, 0.6, 3.6), tip=-6), On(small, (0.6, 0.4, 5.4)), On(small, (4.4, -2.8, 2.9), turn=30, tip=78), On(dip, (8.4, -1.6, 0))], [Slot('beside', (-7.8, -1.8, 0), (4.4, 5, 1.8))])


@hero
def sashimi(h):
    c = chance(4)
    ice = h.part(('ice', many(34, lambda i: place(blob(c.uniform(0.6, 1.1), i, 0.35, rows=4, seg=6), (7.8 * math.sqrt((i + 0.4) / 34) * cos(i * 2.4) * 1.1, 4.8 * math.sqrt((i + 0.4) / 34) * sin(i * 2.4), 0.5)))))
    daikon = h.part(('cream', noodles(3.6, 0.1, 16, 0.11, 4, n=18, heaped=2.2)))
    shiso = h.part(('greens', many(3, lambda i: place(bent(slab(rounded([(0, -2.6), (1.5, -1.0), (1.4, 0.9), (0, 2.8), (-1.4, 0.9), (-1.5, -1.0)], 0.5, 30), 0.1, 0.04, side=0.8, rings=4), lambda x, y, z: (x, y, z + 0.12 * x * x + 0.05 * y * y)), (-5 + i * 4.6, 2.8, 1.0), turn=20 - i * 18, tip=34))))
    plate_ = h.part(('stone', slab(oval(12.6, 7.4, 64, 9), 1.1, 0.4, (0.6, 0.8), 0.9, rings=5, top=lambda x, y: 0.12 * smooth(0.7, 1, max(abs(x) / 12.6, abs(y) / 7.4)))))
    fish = lambda x, y, z, w, d, t=0: [Slot('fish', (x, y, z), (w, d, 1), turn=t)]
    end = lambda z: [Slot('garnish', (8.6, -3.2, z), (4.2, 4.0, 2)), Slot('leaf', (-0.6, 2.6, z), (9, 5, 0.6))]
    h.variant('v01', [On(plate_), On(daikon, (6.4, 2.8, 1.1)), On(shiso, (0, 0, 1.0))], fish(-1.6, -1.2, 1.2, 15.4, 6.2) + end(1.2))
    h.variant('v02', [On(plate_), On(daikon, (-8.6, 2.6, 1.1)), On(shiso, (1.6, 0.4, 1.0))], fish(-3.0, 1.2, 1.2, 12, 5.4) + fish(0.2, -3.6, 1.2, 13.6, 5.0) + end(1.2))
    boat = h.part(('wood', bent(lathe([(0, 0), (0.5, 0), (0.8, 0.3), (0.96, 2.2), (1.0, 2.8), (0.95, 2.85), (0.88, 2.2), (0.7, 1.0), (0, 0.9)], 26, 72, shape=lambda a: 1 / (abs(cos(a) / 14) ** 1.7 + abs(sin(a) / 5.6) ** 1.7) ** (1 / 1.7)), lambda x, y, z: (x, y, z + 1.6 * smooth(8, 14, abs(x)) * smooth(0.5, 2.5, z)))))
    h.variant('v03', [On(boat), On(ice, (0, 0, 1.2), scale=(0.95, 0.62, 1)), On(daikon, (6.4, 0.6, 2.0), scale=0.8)], fish(-2.0, -0.4, 2.6, 13, 5.2) + [Slot('garnish', (8.0, -1.4, 2.6), (3.6, 3.2, 2)), Slot('leaf', (-1, 1.6, 2.4), (8, 4, 0.6))])
    h.variant('v04', [On(plate_), On(ice, (0, 0, 1.0)), On(shiso, (0, 0.4, 1.8)), On(daikon, (6.6, 2.4, 1.8), scale=0.9)], fish(-1.6, -0.8, 2.2, 14, 6.0) + end(2.0))


@hero
def falafel(h):
    ball = h.part(('falafel', blob(2.0, 3, 0.07, 1.4, rows=12, seg=20, foot=0.12)), ('crumbs', many(20, lambda i: place(blob(0.2, i, 0.4, rows=3, seg=5), (lambda a, b: (1.98 * sin(b) * cos(a), 1.98 * sin(b) * sin(a), 1.98 * cos(b)))(i * 2.4, math.acos(1 - 1.5 * (i + 0.5) / 20))))))
    dome = lathe([(0, 1.9), (1.0, 1.65), (1.75, 0.95), (2.0, 0.1), (1.9, 0), (0, 0)], 16, 24, bump=lambda x, y, z: 0.1 * wob(x * 1.6, y * 1.6, z * 1.6, 2))
    inner = place(slab(oval(1.82, count=30), 0.3, 0.12, (0.3, 0.6), 0.8, rings=6, top=lambda x, y: 0.13 * wob(x * 2.6, y * 2.6, 0, 3)), (0, 0, 0.16), tip=180)
    half = h.part(('falafel', place(dome, (0, 0, 0))), ('core', inner))
    open_ = lambda x, y, t: On(half, (x, y, 1.75), turn=t, tip=-102)
    dip = h.part(*cup(2.9, 2.0))
    balls = lambda spots: [On(ball, (x, y, 1.78 + z), turn=i * 60) for i, (x, y, z) in enumerate(spots)]
    sal = lambda *l: [Slot('salad', (x, y, 0), (w, d, 2)) for x, y, w, d in l]
    h.variant('v01', balls([(-5.4, 1.6, 0), (-1.6, 2.8, 0), (-3.4, -1.8, 0), (-3.4, 1.2, 3.0)]) + [open_(1.0, -1.6, 10), On(dip, (5.6, 3.0, 0))], sal((5.8, -2.8, 6.0, 5.4), (-6.2, -5.2, 5.0, 3.6)))
    pita = h.part(('tortilla', bent(thick(14, 20, lambda u, v: (lambda a: (6.6 * cos(a) * (0.35 + 0.65 * u), -1.6 * (1 - u) + (2.0 + 1.0 * u) * (0.9 if v < 0.5 else -0.9) * 0, 5.8 * sin(a) * (0.3 + 0.7 * u)))(pi * v), 0.4) if False else slab(oval(6.6, 6.0, 48), 0.8, 0.35, (0.5, 0.6), 0.8, rings=6, top=lambda x, y: 0.16 * wob(x * 0.8, y * 0.8, 0, 3)), lambda x, y, z: (x, y, z + 0.11 * x * x * smooth(2.6, 6, abs(x)) * 0.9))))
    h.variant('v02', [On(pita)] + balls([(0, 3.4, 0.9), (0.2, -0.4, 0.9)]) + [open_(0.4, -4.0, 0), On(dip, (9.4, -2.6, 0))], [Slot('salad', (-2.8, 0.4, 1.0), (2.8, 8, 2)), Slot('salad', (2.8, 0.4, 1.0), (2.8, 8, 2))])
    h.variant('v03', balls([(-5.2, 0.8, 0), (5.4, 1.6, 0)]) + [open_(-1.4, -1.0, 14), open_(2.4, -1.6, -18), On(dip, (0.2, 4.0, 0))], sal((-5.0, -4.0, 5.6, 4.4), (6.0, -3.6, 5.2, 4.6)))
    tray = h.part(('steel', lathe([(0, 0), (0.6, 0), (0.95, 0), (0.98, 1.2), (1.02, 1.4), (1.01, 1.5), (0.96, 1.35), (0.93, 0.35), (0, 0.3)], seg=72, shape=boxy(12.4, 8.0, 9), smoothly=False)))
    h.variant('v04', [On(tray)] + balls([(-8.0 + i * 4.1, 4.0, 0.3) for i in range(4)] + [(-6.0 + i * 4.1, 0.6, 0.3) for i in range(3)]) + [open_(6.8, -0.2, -10), On(dip, (9.0, -4.4, 0.3), scale=0.9)], [Slot('salad', (-7.4, -4.4, 0.4), (6.4, 4.4, 2)), Slot('salad', (0.6, -4.4, 0.4), (7.4, 4.4, 2))])


@hero
def eclair(h):
    sec = lambda t, a: 1 + 0.03 * cos(a * 5 + t * 3)
    body = tube([(0, -5.8, 1.5), (0, 0, 1.55), (0, 5.8, 1.5)], lambda t: 1.62 * (1 - 0.06 * (2 * t - 1) ** 6), 26, 20, section=sec, flat=0.95)
    whole = h.part(('pastry', pressed(body, 0.1)))
    gl = thick(8, 24, lambda u, v: (lambda a, y: (1.7 * sin(a) * (1 - 0.1 * abs(2 * v - 1) ** 6), y, 1.52 + 1.62 * cos(a) * (1 - 0.14 * abs(2 * v - 1) ** 8)))((u - 0.5) * (2.0 + 0.25 * sin(v * 17)), (v - 0.5) * 12.0), 0.26, (0.5, 0.7))
    glaze_ = h.part(('glaze', gl))
    low = h.part(('pastry', pressed(body, 0.1, 1.15)))
    up = h.part(('pastry', place(pressed(body, 1.3), (0, 0, -1.25))), ('glaze', place(gl, (0, 0, -1.25))))
    cream_ = h.part(('cream', tube([(0.55 * (1 if i % 2 else -1), -5.2 + i * 0.75, 1.75 + 0.12 * (i % 2)) for i in range(15)], 0.95, 60, 12, section=lambda t, a: 1 + 0.13 * cos(a * 5))))
    filled_ = lambda x, y, t: [On(low, (x, y, 0), turn=t), On(cream_, (x, y, 0), turn=t), On(up, (x, y, 2.5), turn=t)]
    plain_ = lambda x, y, t, z=0.0: [On(whole, (x, y, z), turn=t), On(glaze_, (x, y, z), turn=t)]
    top = lambda x, y, t, z=3.2: [Slot('row', (x, y, z), (2.4, 9.4, 1.2), turn=t)]
    h.variant('v01', plain_(-4.2, 1.4, 60) + plain_(0.2, 0, 60) + plain_(4.6, -1.4, 60), top(-4.2, 1.4, 60) + top(0.2, 0, 60) + top(4.6, -1.4, 60))
    h.variant('v02', filled_(0, 0, 66), top(0, 0, 66, 4.5) + FRUIT(5.6, -4.4))
    h.variant('v03', plain_(-1.8, 1.4, 70) + plain_(1.8, -1.6, 70) + plain_(0, 0, 70, 2.75), top(0, 0, 70, 6.0))
    h.variant('v04', filled_(-0.6, 1.4, 78), top(-0.6, 1.4, 78, 4.5) + FRUIT(0.4, -4.2, 8, 3.6))


@hero
def deviled_eggs(h):
    ov = lambda a: 1 + 0.24 * max(0, sin(a)) ** 1.4
    white = lathe([(0, 0), (1.0, 0.04), (1.75, 0.75), (1.98, 1.6), (1.9, 1.74), (1.4, 1.68), (1.1, 1.3), (0, 1.1)], 18, 32, shape=ov)
    star = lambda t, a: 1 + 0.22 * cos(a * 6)
    pipe = [((1.0 * (1 - t) ** 0.7) * cos(TAU * 2.4 * t), (1.0 * (1 - t) ** 0.7) * sin(TAU * 2.4 * t) + 0.1, 1.65 + 1.5 * t) for t in np.linspace(0, 1, 30)]
    one = h.part(('eggWhite', white), ('eggYolk', join(tube(pipe, lambda t: 0.52 * (1 - t) ** 0.5 + 0.06, 46, 12, section=star), place(lathe([(0, 1.9), (1.0, 1.8), (1.3, 1.45), (0, 1.3)], 8, 24), (0, 0.1, 0)))), ('paprika', many(7, lambda i: place(blob(0.1, i, 0.3, rows=3, seg=5), (0.75 * cos(i * 2.4), 0.75 * sin(i * 2.4), 2.45 + 0.06 * (i % 3))))))
    tray = h.part(('dish', lathe([(0, 0), (0.6, 0), (0.95, 0), (1.0, 0.7), (0.97, 0.95), (0.92, 0.7), (0.6, 0.6), (0, 0.6)], seg=72, shape=boxy(11.6, 6.4, 6), smoothly=False)))
    ten = [(-7.6 + i * 5.0, 2.6 - j * 5.2, (i * 37 + j * 80) % 50 - 25) for j in range(2) for i in range(4)]
    tp = lambda x, y, z: [Slot('top', (x, y - 0.5, z), (1.6, 1.6, 0.8))]
    h.variant('v01', [On(tray)] + [On(one, (x, y, 0.55), turn=t) for x, y, t in ten], [s for x, y, t in ten for s in tp(x, y, 2.9)])
    ring = [(5.2 * cos(a), 5.2 * sin(a), math.degrees(a) - 90) for a in np.linspace(0.3, 0.3 + TAU, 7)[:-1]]
    h.variant('v02', [On(one, (x, y, 0), turn=t) for x, y, t in ring + [(0, 0, 20)]], [s for x, y, t in ring + [(0, 0, 0)] for s in tp(x, y, 2.4)])
    st = [(-2.6, 1.2, 0, 0), (2.6, 1.4, 0, 30), (0, -2.6, 0, 60)]
    h.variant('v03', [On(one, (x, y, z), turn=t) for x, y, z, t in st + [(-5.6, -2.6, 0, 10), (5.4, -2.8, 0, -20)]], [s for x, y, z, t in st + [(-5.6, -2.6, 0, 10), (5.4, -2.8, 0, -20)] for s in tp(x, y, 2.4)])
    h.variant('v04', [On(one, (-3.2, 0.6, 0), turn=-14, scale=1.35), On(one, (3.2, -0.6, 0), turn=16, scale=1.35)], tp(-3.2, 0.5, 3.3) + tp(3.2, -0.7, 3.3))


@hero
def soft_egg_soldiers(h):
    cup_ = lathe([(0, 2.6), (1.2, 2.9), (1.95, 3.9), (2.2, 5.0), (2.45, 5.1), (2.5, 4.9), (2.2, 3.4), (1.1, 2.2), (0.75, 1.4), (1.4, 0.5), (2.3, 0.2), (2.3, 0), (0, 0)], 34, 36)
    def shell():
        jag = lambda a: 0.22 * sin(a * 9) + 0.16 * sin(a * 14 + 1)
        def point(k, a):
            z0 = 4.9
            rows = 12
            if k <= rows:
                b = pi - (pi - 0.95) * k / rows
                r, z = 2.02 * sin(b), 2.65 * cos(b) * 1.0
                if k == 0:
                    r = 0
                z += jag(a) * smooth(0.7, 1, k / rows)
                return (r * cos(a), r * sin(a), z + z0)
            j = k - rows
            rr = [1.5, 1.2, 0.9, 0][j - 1] if j < 5 else 0
            zz = [1.5, 1.32, 1.3, 1.3][j - 1]
            return (rr * cos(a), rr * sin(a), zz + z0 - 0.1)
        return spun(16, 36, point, lambda k, a: (1 if k <= 12 else 0.3, 0))
    yolk = join(place(lathe([(0, 0.42), (0.7, 0.34), (1.12, 0.05), (0.9, -0.2), (0, -0.2)], 10, 26), (0, 0, 6.25)), tube([(0.2, -0.7, 6.45), (0.4, -1.5, 6.35), (0.5, -2.0, 5.6), (0.55, -2.25, 4.6), (0.55, -2.5, 3.9)], lambda t: 0.42 - 0.05 * t, 18, 9, flat=0.8))
    egg = h.part(('dish', cup_), ('eggShell', shell()), ('eggYolk', yolk))
    lid = h.part(('eggShell', lathe([(0, 1.5), (0.8, 1.35), (1.45, 0.7), (1.62, 0.05), (1.45, 0.0), (1.2, 0.6), (0, 1.1)], 18, 30, bump=lambda x, y, z: 0.1 * sin(math.atan2(y, x) * 9) if z < 0.2 else 0)))
    stick = rounded([(-1.0, -4.2), (1.0, -4.2), (1.0, 4.2), (-1.0, 4.2)], 0.3, 36)
    soldier = h.part(*bread(stick, 1.4, toasted=0.4))
    gold = h.part(('butterPat', bent(slab([(x * 0.8, y * 0.9) for x, y in stick], 0.16, 0.07, side=0.6, rings=3, top=lambda x, y: 0.06 * wob(x * 2, y, 0, 2)), lambda x, y, z: (x, y, z + 1.45))))
    def fan(x, y, t0, n=4):
        out = []
        for i in range(n):
            t = t0 + i * 9
            out += [On(p, (x + i * 2.15, y - i * 0.25, 0), turn=-t) for p in (soldier, gold)]
        return out
    on_top = [On(p, (3.4, 0.2, 1.6), turn=66) for p in (soldier, gold)]
    side = lambda x, y, w=5.6, d=4.6: [Slot('side', (x, y, 0), (w, d, 2))]
    h.variant('v01', [On(egg, (-4.2, 0.4, 0)), On(lid, (-6.8, -3.4, 1.5), tip=180)] + fan(1.0, 0.2, 4) , side(-0.6, -6.0))
    h.variant('v02', [On(egg, (-6.4, 1.0, 0)), On(egg, (-1.6, -0.6, 0), turn=24)] + fan(3.0, 0.6, 4, 3), side(-3.4, -5.6))
    h.variant('v03', [On(egg, (-2.6, 1.6, 0)), On(lid, (0.6, 2.2, 0), turn=20)] + [On(p, (x, y, z), turn=t) for x, y, z, t in ((3.6, -2.0, 0, 84), (3.8, 0.4, 0, 88), (3.7, -0.8, 1.6, 12)) for p in (soldier, gold)], side(-4.6, -4.4))
    board = h.part(('wood', slab(oval(12.6, 6.8, 60, 8), 1.2, 0.35, (0.6, 0.7), 0.8, rings=4)))
    up = lambda l: [On(s.part, (s.at[0], s.at[1], s.at[2] + 1.2), turn=s.turn, tip=s.tip) for s in l]
    h.variant('v04', [On(board)] + up([On(egg, (-7.0, 0.8, 0)), On(lid, (-3.8, -3.0, 1.5), tip=180)] + fan(-1.2, 0.6, 2, 4)), [Slot('side', (9.0, -0.6, 1.2), (4.6, 6.4, 2))])


@hero
def mushroom_toast(h):
    big = h.part(*bread(slice_shape(1.05), 1.8, toasted=0.4))
    cloud = h.part(('cream', place(heap(1, 0.6, 3, 0.3, 48, 9, power=3.2, shape=lambda a: 4.3 / (abs(cos(a)) ** 4 + abs(sin(a)) ** 4) ** 0.25), (0, 0.2, 1.7))))
    egg = h.part(('eggWhite', lathe([(0, 2.4), (1.1, 2.25), (2.2, 1.7), (2.8, 0.9), (2.9, 0.35), (2.4, 0), (0, 0)], 18, 32, bump=lambda x, y, z: 0.1 * wob(x, y, z, 4))), ('eggYolk', join(place(blob(1.1, 2, 0.04, rows=8, seg=16, stretch=(1, 1, 0.6)), (0.1, -0.5, 1.95)), tube([(0.1, -1.0, 2.2), (0.2, -2.2, 1.6), (0.2, -2.9, 0.6), (0.25, -3.1, 0.05)], lambda t: 0.48 - 0.1 * t, 14, 10, flat=0.6))))
    def one(x, y, t, k=''):
        return [On(big, (x, y, 0), turn=t), On(cloud, (x, y, 0), turn=t), On(egg, (x, y, 5), turn=t, group='egg' + k)], [Slot('leaf', (x, y, 1.8), (8.6, 8.6, 0.8), turn=t), Slot('mushroom', (x, y, 2.0), (8.0, 8.4, 2.4), turn=t)]
    s, t = one(0, 0, 10)
    h.variant('v01', s, t)
    a, b = one(-5.6, 0.8, 10)
    c, d = one(5.6, -0.8, -8, '2')
    h.variant('v02', a + c, b + d)
    small = oval(2.7, 4.7, 48, 2.5, 0.03, 2)
    piece = h.part(*bread(small, 1.5, toasted=0.4))
    board = h.part(('wood', slab(oval(11.6, 6.4, 60, 8), 1.2, 0.35, (0.6, 0.7), 0.8, rings=4)))
    sp = [(-6.6, 0.2, 8), (0, 0, 0), (6.6, -0.2, -8)]
    h.variant('v03', [On(board)] + [On(piece, (x, y, 1.2), turn=t) for x, y, t in sp] + [On(egg, (0, 0, 6), group='egg', scale=0.8)], [z for x, y, t in sp for z in (Slot('leaf', (x, y, 2.7), (4.6, 7.0, 0.8), turn=t), Slot('mushroom', (x, y, 2.8), (4.2, 7.4, 2.2), turn=t))])
    h.variant('v04', [On(big, (-3.6, 0.8, 0), turn=12), On(cloud, (-3.6, 0.8, 0), turn=12), On(big, (6.0, 0.2, 0.2), turn=-22, roll=0), On(egg, (-3.4, 0.6, 5), group='egg')], [Slot('leaf', (-3.6, 0.8, 1.8), (8.6, 8.6, 0.8), turn=12), Slot('mushroom', (-3.6, 0.8, 2.0), (8.0, 8.4, 2.4), turn=12)])


@hero
def ravioli(h):
    def pillow(outline, crimp=True):
        n = len(outline)
        edge = [(x * (1 + 0.025 * cos(i * pi)), y * (1 + 0.025 * cos(i * pi))) for i, (x, y) in enumerate(outline)]
        r = max(math.hypot(x, y) for x, y in outline)
        return slab(edge, 0.5, 0.2, (0.3, 0.6), 0.7, rings=9, top=lambda x, y: 1.25 * smooth(0.82, 0.35, max(abs(x), abs(y)) / (r * 0.71) if crimp else math.hypot(x, y) / r) + 0.05 * wob(x * 2, y * 2, 0, 2))
    sq = h.part(('pasta', pillow(oval(2.6, 2.6, 64, 9))))
    rnd = h.part(('pasta', pillow(oval(2.6, count=64), False)))
    cut_ = h.part(('pasta', bent(pillow(oval(2.6, 2.6, 64, 9)), lambda x, y, z: (x, max(y, -0.2) + (0 if y > -0.2 else (y + 0.2) * 0.06), z))), ('core', place(blob(1.0, 3, 0.16, rows=7, seg=14, stretch=(1.6, 0.55, 0.62)), (0, -0.25, 0.85))))
    pool_ = lambda rx, ry, s: h.part(('sauce', slab(oval(rx, ry, 56, rough=0.12, seed=s), 0.3, 0.14, side=0.8, rings=6, top=lambda x, y: 0.05 * wob(x, y, 0, s))))
    p6 = pool_(8.4, 6.8, 2)
    six = [(-4.8, 2.8, 12), (0.6, 3.4, -8), (5.2, 1.8, 20), (-3.4, -2.6, -14), (2.0, -2.4, 10)]
    tops = lambda z: [Slot('filling', (0.2, 0.4, z), (9, 6, 1.4)), Slot('spill', (0.2, 0.4, z), (9, 6, 1.4))]
    h.variant('v01', [On(p6)] + [On(sq, (x, y, 0.2), turn=t) for x, y, t in six] + [On(sq, (-0.6, 0.6, 1.7), turn=30, tip=6)], tops(2.0))
    h.variant('v02', [On(p6)] + [On(sq, (x, y, 0.2), turn=t) for x, y, t in six[:3]] + [On(cut_, (-2.8, -2.0, 0.2), turn=8), On(cut_, (2.8, -2.2, 0.2), turn=-12)], tops(1.8)[:1] + [Slot('spill', (-2.8, -4.0, 0.3), (4, 2.4, 1.2))])
    def tort():
        ring = hoop_of([(1.35 + 0.72 * cos(t), 0.85 + 0.75 * sin(t)) for t in np.linspace(0, TAU, 12, endpoint=False)], 30, lambda a: 1 + 0.05 * cos(a * 2))
        flap = place(bent(slab(rounded([(0, 2.1), (1.9, 0), (-1.9, 0)], 0.3, 30), 0.22, 0.09, (0.5, 0.6), 0.7, rings=3), lambda x, y, z: (x, y, z + 0.1 * x * x)), (0, 1.1, 0.9), tip=52)
        return h.part(('pasta', join(ring, flap)))
    tt = tort()
    nine = [(-5.0, 2.6), (-1.4, 3.6), (2.4, 3.0), (5.4, 0.8), (-3.6, -0.8), (0.4, 0.2), (3.0, -2.2), (-1.4, -3.6), (-5.6, -3.0)]
    h.variant('v03', [On(p6)] + [On(tt, (x, y, 0.25), turn=i * 67) for i, (x, y) in enumerate(nine)] + [On(tt, (1.6, 1.4, 1.8), turn=30)], tops(1.8))
    bowl_ = h.part(('dish', lathe([(0, 0), (5, 0), (6.4, 0.9), (8.4, 3.0), (10.4, 4.0), (10.6, 4.25), (10.3, 4.3), (8.2, 3.5), (6.8, 1.6), (4, 0.8), (0, 0.8)], 26, 56)), ('sauce', level(7.7, 2.7, 0.6)))
    h.variant('v04', [On(bowl_)] + [On(rnd, (x * 0.86, y * 0.86, 2.1), turn=t) for x, y, t in six] + [On(rnd, (-0.4, 0.4, 3.0), turn=30, tip=5)], tops(3.4))


@hero
def chicken_wings(h):
    knobbly = lambda s: (lambda x, y, z: 0.12 * wob(x * 1.5, y * 1.5, z * 1.5, s))
    drum = h.part(('sauced', bent(tube([(0, -3.2, 1.2), (0, -0.6, 1.45), (0, 1.8, 1.0), (0, 2.8, 0.75)], lambda t: 1.65 * sin(pi * min(1, 0.22 + t * 0.62)) ** 0.8 * (1 - 0.35 * smooth(0.55, 1, t)), 22, 16, section=lambda t, a: 1 + 0.07 * wob(t * 6, cos(a) * 2, sin(a) * 2, 3)), lambda x, y, z: (x, y, max(0.02, z)))), ('bone', join(tube([(0, 1.6, 0.9), (0, 4.4, 0.75)], 0.36, 6, 9, smoothly=False), place(blob(0.55, 2, 0.1, rows=6, seg=10), (0.22, 4.5, 0.8)), place(blob(0.5, 5, 0.1, rows=6, seg=10), (-0.25, 4.5, 0.75)))))
    flat_ = h.part(('sauced', bent(tube([(-2.6, -1.6, 0.95), (-0.6, 0.1, 1.1), (1.2, 0.3, 1.05), (2.8, -1.0, 0.8), (3.4, -2.6, 0.55)], lambda t: 1.2 * (1 - 0.55 * smooth(0.6, 1, t)), 24, 16, flat=0.85, section=lambda t, a: 1 + 0.08 * wob(t * 7, cos(a) * 2, sin(a) * 2, 6)), lambda x, y, z: (x, y, max(0.02, z)))))
    c = chance(5)
    def pile(spots):
        return [On((drum, flat_)[i % 2], (x, y, z), turn=t, tip=k) for i, (x, y, z, t, k) in enumerate(spots)]
    heap_ = [(-5.0, 1.6, 0, 30, 0), (-1.6, 2.6, 0, 10, 0), (2.4, 2.2, 0, -30, 0), (4.6, -0.6, 0, 60, 0), (-3.6, -2.0, 0, 130, 0), (0.6, -2.2, 0, 190, 0), (-2.4, 0.8, 2.1, 60, 6), (1.6, 0.4, 2.1, -20, -6), (-0.4, -0.8, 2.2, 160, 4), (-0.2, 0.6, 4.1, 80, 0)]
    dip = h.part(*cup(2.9, 2.1))
    side = lambda x, y, n='leaf', w=5, d=5: [Slot(n, (x, y, 0), (w, d, 2))]
    h.variant('v01', pile(heap_) + [On(dip, (9.4, -3.0, 0))], side(9.0, 2.8) + side(-8.4, -3.0, 'lemon', 3.6, 4))
    tub = h.part(('paperRed', lathe([(0, 0), (4.6, 0), (4.8, 0.1), (5.9, 5.6), (6.1, 5.8), (5.8, 5.8), (4.5, 0.4), (0, 0.4)], seg=52, smoothly=False)))
    h.variant('v02', [On(tub)] + pile([(-2.0, 1.6, 4.2, 30, 10), (2.0, 1.2, 4.2, -30, -8), (-1.6, -2.0, 4.4, 140, 12), (1.8, -1.8, 4.4, 200, 10), (0, 0.4, 5.6, 70, 0), (-0.6, -0.8, 6.4, 170, 12), (0.8, 0.6, 7.2, 20, 0)]) + [On(dip, (9.0, -3.0, 0))], side(-8.6, -2.0) + side(8.8, 2.6, 'lemon', 3.6, 4))
    board = h.part(('wood', slab(oval(13, 7.2, 60, 8), 1.2, 0.35, (0.6, 0.7), 0.8, rings=4)))
    h.variant('v03', [On(board)] + [On(s.part, (s.at[0] - 2.4, s.at[1], s.at[2] + 1.2), turn=s.turn, tip=s.tip) for s in pile(heap_[:8])] + [On(dip, (8.4, 2.6, 1.2))], [Slot('leaf', (8.4, -3.2, 1.2), (5, 4.6, 2)), Slot('lemon', (4.4, -5.0, 1.2), (3.6, 3.4, 2))])
    h.variant('v04', [On(drum, (6.4 * sin(math.radians(a)), 5.6 * cos(math.radians(a)) - 3.4, 0), turn=-a) for a in (-72, -44, -16, 12, 40, 68)] + [On(dip, (0, -3.6, 0))], side(-6.0, -4.6) + side(6.0, -4.6, 'lemon', 3.6, 4))


@hero
def roast_chicken(h):
    skin = lambda s: (lambda x, y, z: 0.12 * wob(x * 0.9, y * 0.9, z * 0.9, s) + 0.05 * wob(x * 2.6, y * 2.6, z * 2.6, s))
    def leg(side, turn=0):
        thigh = tube([(side * 3.8, -1.4, 3.6), (side * 5.2, -3.0, 3.8), (side * 4.6, -5.8, 4.2), (side * 3.4, -7.6, 4.7)], lambda t: 2.3 * (1 - 0.62 * smooth(0.2, 1, t)), 22, 18, section=lambda t, a: 1 + 0.05 * wob(t * 5, cos(a) * 2, sin(a) * 2, 3))
        bone_ = join(tube([(side * 3.5, -7.4, 4.65), (side * 2.9, -8.9, 5.0)], 0.42, 5, 9, smoothly=False), place(blob(0.62, 2, 0.1, rows=6, seg=10), (side * 2.7, -9.0, 5.2)), place(blob(0.56, 4, 0.1, rows=6, seg=10), (side * 3.1, -9.1, 4.8)))
        return thigh, bone_
    body = bent(blob(1, 2, 0.03, rows=18, seg=34, stretch=(5.4, 6.8, 4.6)), lambda x, y, z: (x * (1 + 0.08 * smooth(0, 4, y)), y, 4.4 + z * (1 + 0.14 * smooth(-2, 3.5, y) * (z > 0)) - 0.35 * math.exp(-(x / 0.7) ** 2) * (z > 1.5)))
    body = bent(body, lambda x, y, z: (x, y, max(0.05, z) + 0.12 * wob(x * 0.9, y * 0.9, z, 3)))
    wing = lambda s: tube([(s * 4.6, 3.2, 5.2), (s * 6.2, 1.6, 4.0), (s * 5.8, -0.6, 3.0), (s * 5.4, 1.4, 2.4)], lambda t: 1.35 * (1 - 0.45 * t), 18, 12)
    (t1, b1), (t2, b2) = leg(1), leg(-1)
    whole = h.part(('roast', join(body, t1, t2, wing(1), wing(-1))), ('bone', join(b1, b2)))
    veg = lambda *l: [Slot('veg', (x, y, 0), (w, d, 2.6)) for x, y, w, d in l]
    fr = lambda x, y: [Slot('citrus', (x, y, 0), (4.6, 4.6, 2.4))]
    jus = h.part(('gravy', slab(oval(9.6, 8.4, 56, rough=0.1, seed=3), 0.22, 0.1, side=0.8, rings=5)))
    h.variant('v01', [On(jus), On(whole, (0, 0.6, 0.1), turn=22)], veg((-9.2, -2.4, 6, 8), (9.2, -1.0, 6, 8), (0.6, 9.4, 9, 5)) + fr(5.6, -8.2))
    half = h.part(('roast', bent(join(body, t1, wing(1)), lambda x, y, z: (max(x, -0.2) + (0 if x > -0.2 else (x + 0.2) * 0.02), y, z))), ('bone', b1))
    h.variant('v02', [On(jus, scale=(0.9, 0.9, 1)), On(half, (-2.2, 1.0, 0.1), turn=64)], veg((-7.6, -5.4, 7, 5), (6.6, -5.6, 7, 5)) + fr(0, -7.4))
    drum = tube([(0, -3.6, 1.9), (0, -0.8, 2.1), (0, 2.6, 1.5), (0, 4.6, 1.1)], lambda t: 2.4 * sin(pi * min(1, 0.22 + t * 0.6)) ** 0.8 * (1 - 0.4 * smooth(0.5, 1, t)), 24, 20, section=lambda t, a: 1 + 0.05 * wob(t * 6, cos(a) * 2, sin(a) * 2, 3))
    thigh2 = blob(1, 5, 0.08, rows=12, seg=22, stretch=(3.6, 3.0, 1.9), foot=0.0)
    pair = h.part(('roast', bent(join(drum, place(thigh2, (-1.6, -3.8, 1.8), turn=20)), lambda x, y, z: (x, y, max(0.04, z)))), ('bone', join(tube([(0, 4.0, 1.2), (0, 6.6, 1.0)], 0.45, 5, 9, smoothly=False), place(blob(0.66, 2, 0.1, rows=6, seg=10), (0.28, 6.7, 1.05)), place(blob(0.6, 4, 0.1, rows=6, seg=10), (-0.3, 6.7, 1.0)))))
    h.variant('v03', [On(jus, scale=(0.9, 0.7, 1)), On(pair, (-3.0, 0.6, 0.1), turn=24), On(pair, (4.4, 0.2, 0.1), turn=-14)], veg((-7.8, -4.6, 5.6, 6), (0.8, -6.6, 6, 4.6)) + fr(8.2, -5.0))
    slice_ = h.part(('meatPale', slab(oval(3.6, 2.1, 40, 2.4), 1.0, 0.3, (0.3, 0.5), 0.6, rings=4, top=lambda x, y: 0.05 * wob(x * 2, y * 2, 0, 3))), ('roast', thick(4, 26, lambda u, v: (lambda a: (3.62 * cos(a), 2.14 * sin(a), 0.12 + 0.78 * u))(0.1 + (pi - 0.2) * v), 0.36)))
    h.variant('v04', [On(jus, scale=(0.95, 0.75, 1))] + [On(slice_, (-5.4 + i * 1.9, 1.8 - i * 0.25, 1.5), turn=-72, tip=58) for i in range(6)] + [On(pair, (6.6, 1.6, 0.1), turn=-30, scale=0.85)], veg((-6.4, -4.8, 6.4, 5.4), (1.0, -5.8, 6, 5)) + fr(7.2, -5.4))


@hero
def crepes(h):
    spots = lambda u, v, s: 0.75 + 0.25 * wob(u * 5, v * 5, s * 2, 4)
    def fold(seed):
        lay = lambda k: thick(9, 12, lambda u, v: (lambda r, t: (r * sin(t), r * cos(t) - 5.6, 0.16 + k * 0.34 + 0.16 * wob(u * 3, v * 3, k, seed) + 0.2 * u * sin(v * 5 + k * 2)))(0.1 + (10.6 - k * 0.35 + 0.22 * sin(v * 19 + k)) * u, (v - 0.5) * (1.12 - 0.03 * k)), 0.16, spots)
        return h.part(('crepe', join(*[lay(k) for k in range(4)])))
    a, b = fold(1), fold(5)
    puddle = h.part(('caramel', slab(oval(8.8, 5.8, 52, rough=0.13, seed=3), 0.18, 0.08, side=0.7, rings=5)))
    pat = h.part(('butterPat', bent(slab(oval(1.25, 1.1, 28, 5), 0.65, 0.2, side=0.6), lambda x, y, z: (x, y, z - 0.05 * x))))
    on = lambda x, y, z, w=8, d=5: [Slot('fruit', (x, y, z), (w, d, 1.8))]
    cr = lambda x, y, z: [Slot('cream', (x, y, z), (3, 3, 2.6))]
    h.variant('v01', [On(a, (-4.4, 1.8, 0), turn=40), On(b, (0, 0.4, 0.5), turn=8), On(a, (4.4, 0.6, 1.0), turn=-26), On(pat, (0.4, 2.2, 2.3), turn=20)], on(0.2, -2.6, 1.6, 9, 4.6) + cr(4.8, 2.4, 2.4))
    def rolled(seed):
        return h.part(('crepe', join(tube([(0, -6.2, 1.15), (0, 0, 1.2), (0, 6.2, 1.15)], lambda t: 1.2, 22, 18, flat=0.9, uv=spots and (lambda t, a: 0.75 + 0.25 * wob(t * 9, cos(a) * 2, sin(a) * 2, seed)), ends=0.1), place(tube([(0.55 * cos(a) * (1 - a / 16), 0, 0.5 * sin(a) * (1 - a / 16)) for a in np.linspace(0, 11, 26)], 0.09, 30, 5), (0, -6.35, 1.15)))), ('cream', place(slab(oval(0.82, 0.74, 22), 0.4, 0.14, side=0.6, rings=2), (0, -6.12, 1.15), tip=90)))
    r = rolled(2)
    h.variant('v02', [On(r, (-3.4, 1.0, 0), turn=12), On(r, (0, 0.4, 0), turn=6), On(r, (3.4, 0, 0), turn=0), On(pat, (0, 1.4, 2.4), turn=20)], on(0, -1.6, 2.3, 7.5, 4) + cr(7.0, -4.4, 0))
    disc = h.part(('crepe', slab(oval(7.0, 6.8, 60, rough=0.03, seed=2), 0.22, 0.09, (0.7, 0.9), 1.0, rings=7, top=lambda x, y: 0.07 * wob(x, y, 0, 3))))
    h.variant('v03', [On(disc, (0.12 * sin(i * 2), 0.12 * cos(i * 3), i * 0.25), turn=i * 47) for i in range(12)] + [On(pat, (2.2, 2.0, 3.2), turn=20)], on(-0.6, -0.8, 3.1, 7, 6) + cr(3.2, -1.4, 3.1))
    h.variant('v04', [On(puddle), On(a, (-3.6, 1.0, 0.15), turn=24), On(b, (3.6, 1.0, 0.15), turn=-18), On(pat, (0.2, 2.6, 1.8), turn=20)], on(0.2, -3.4, 1.4, 8, 4) + cr(7.4, -3.8, 0.2))


@hero
def donut(h):
    sec = lambda w, hh, z: [(3.55 + w * cos(t), z + hh * sin(t)) for t in np.linspace(0, TAU, 16, endpoint=False)]
    wav = lambda a: 1 + 0.012 * cos(a * 3)
    dough = hoop_of(sec(1.95, 1.5, 1.5), 48, wav, uv=lambda t, a: 0.55 if abs(sin(t * TAU)) < 0.25 else 0.95)
    edge = lambda a: 0.1 * sin(a * 7 + 1) + 0.07 * sin(a * 11)
    def glz():
        pts = []
        n, m = 14, 48
        points, uvs = [], []
        for i in range(m):
            a = TAU * i / m
            lo = -0.12 + edge(a)
            for side in (1, 0):
                for j in range(n // 2):
                    f = j / (n // 2 - 1)
                    t = lo + (pi - 2 * lo) * (f if side else 1 - f)
                    d = 0.2 if side else -0.06
                    r, z = 3.55 * wav(a) + (1.95 + d) * cos(t), 1.5 + (1.5 + d) * sin(t)
                    points.append((r * cos(a), r * sin(a), z))
                    uvs.append((0.6, 0))
        faces = [(i * n + j, ((i + 1) % m) * n + j, ((i + 1) % m) * n + (j + 1) % n, i * n + (j + 1) % n) for i in range(m) for j in range(n)]
        return points, faces, uvs
    c = chance(4)
    def spr(i):
        a, r = c.uniform(0, TAU), c.uniform(2.3, 4.8)
        z = 1.5 + 1.7 * math.sqrt(max(0, 1 - ((r - 3.55) / 2.15) ** 2))
        return place(tube([(-0.24, 0, 0), (0.24, 0, 0)], 0.085, 2, 5, smoothly=False, ends=0.5), (r * cos(a), r * sin(a), z + 0.03), turn=c.uniform(0, 180), roll=(r - 3.55) * 18)
    sprinkles = many(34, spr)
    one = h.part(('donutDough', dough), ('donutGlaze', glz()), ('sprinkle', sprinkles))
    two = h.part(('donutDough', dough), ('donutGlaze2', glz()), ('sprinkle', sprinkles))
    fr = lambda x, y, z, w=3.4: [Slot('fruit', (x, y, z), (w, w, 1.4))]
    h.variant('v01', [On(two, (0.6, 3.6, 0), turn=70), On(one, (0, -1.8, 3.9), turn=8, tip=50)], fr(0.6, 5.2, 3.1, 3.6) + [Slot('beside', (7.6, -2.8, 0), (4.4, 4.4, 1.8))])
    h.variant('v02', [On(one, (-0.2, 0.2, 0)), On(two, (0.3, -0.1, 3.0), turn=70), On(one, (0, 0.2, 6.0), turn=140)], fr(0, -3.2, 9.1) + [Slot('beside', (7.4, -2.8, 0), (4.4, 4.4, 1.8))])
    def bite(part):
        p, f, u = part
        out = []
        for x, y, z in p:
            dx, dy = x - 4.4, y + 4.2
            d = math.hypot(dx, dy)
            if d < 3.1:
                wob_ = 3.1 + 0.16 * sin(math.atan2(dy, dx) * 9)
                k = wob_ / max(d, 0.01)
                x, y = 4.4 + dx * k, -4.2 + dy * k
            out.append((x, y, z))
        return out, f, u
    h.variant('v03', [On(h.part(('donutDough', bite(dough)), ('donutGlaze', bite(glz())))), On(two, (7.4, 3.4, 4.6), turn=30, tip=74)], fr(-2.8, -1.2, 3.1) + [Slot('beside', (-6.6, -4.4, 0), (4.4, 3.6, 1.8))])
    ball = h.part(('donutDough', lathe([(0, 3.5), (2.2, 3.3), (3.7, 2.3), (4.0, 1.6), (3.6, 0.6), (2.4, 0), (0, 0)], 24, 40, uv=lambda t, a, r, z: 0.5 if 1.2 < z < 2.1 else 0.95)), ('donutGlaze', coat([(0, 3.55), (2.2, 3.35), (3.75, 2.35), (4.06, 1.6)], drips(3.2, 1.0, 1, 7), 0.2, 48, 12)), ('cream', place(swirl(0.8, 1.1, 2, 8, 26), (0.0, -3.6, 1.7), tip=80)))
    h.variant('v04', [On(ball, (-4.2, 0.8, 0), turn=-10), On(ball, (4.4, -0.4, 0), turn=14)], fr(-4.2, 0.8, 3.6, 3.0) + fr(4.4, -0.4, 3.6, 3.0))


@hero
def scone(h):
    crag = lambda s: (lambda x, y, z: 0.13 * wob(x * 1.6, y * 1.6, z * 1.2, s) + 0.07 * sin(z * 7 + wob(x, y, 0, s) * 2))
    low = h.part(('pastry', lathe([(0, 2.0), (2.6, 2.0), (3.5, 1.9), (3.75, 1.3), (3.7, 0.4), (3.3, 0), (0, 0)], 20, 38, bump=crag(2), uv=lambda t, a, r, z: 0.55 if z > 0.3 else 0.95)), ('pastryCut', place(slab(oval(3.4, count=36), 0.28, 0.12, (0.3, 0.5), 0.7, rings=6, top=lambda x, y: 0.12 * wob(x * 2, y * 2, 0, 3)), (0, 0, 1.86))))
    up = h.part(('pastry', lathe([(0, 2.3), (2.0, 2.2), (3.3, 1.6), (3.75, 0.8), (3.5, 0.1), (0, 0)], 20, 38, bump=crag(5), uv=lambda t, a, r, z: 0.95 if z > 1.2 else 0.55)), ('pastryCut', place(slab(oval(3.3, count=36), 0.24, 0.1, (0.3, 0.5), 0.7, rings=3), (0, 0, -0.12))))
    jam_ = h.part(('jam', bent(slab(oval(2.9, 2.8, 44, rough=0.13, seed=2), 0.6, 0.28, side=0.7, rings=6, top=lambda x, y: 0.16 * wob(x * 1.5, y * 1.5, 0, 4)), lambda x, y, z: (x, y, z))))
    clot = h.part(('cream', place(heap(2.0, 1.7, 5, 0.3, 30, 8, freq=1.2), (0, 0, 0))))
    half_ = lambda x, y, t=0: [On(low, (x, y, 0), turn=t), On(jam_, (x, y, 2.0), turn=t), On(clot, (x + 0.2, y - 0.1, 2.4), turn=t)]
    bit = lambda x, y, z: [Slot('top', (x + 0.2, y - 0.1, z), (2.6, 2.6, 1.4))]
    h.variant('v01', half_(-4.0, 1.0) + [On(up, (4.2, 0.4, 2.4), turn=20, roll=0, tip=-52)] if False else half_(-4.2, 0.8) + [On(jam_, (4.0, 0.2, 2.0), turn=70), On(low, (4.0, 0.2, 0), turn=70), On(clot, (4.2, 0.1, 2.4), turn=90)], bit(-4.2, 0.8, 4.0) + bit(4.0, 0.2, 4.0) + FRUIT(0, -5.0, 5.4, 3.8))
    closed = lambda x, y, t=0: half_(x, y, t) + [On(up, (x, y, 3.9), turn=t + 30, tip=-4)]
    h.variant('v02', closed(-4.4, 1.0) + closed(4.2, -0.2, 50), FRUIT(0, -5.2, 5.4, 3.8))
    h.variant('v03', [On(low), On(up, (0, 0, 1.95)), On(low, (0.3, 0.2, 4.1), turn=40), On(jam_, (0.3, 0.2, 6.1)), On(clot, (0.4, 0.1, 6.5)), On(up, (6.8, -0.8, 0), turn=20)], bit(0.3, 0.2, 8.1) + FRUIT(-5.8, -3.6, 4.4, 4.0))
    stand = h.part(('dish', lathe([(0, 5.2), (6.6, 5.2), (7.6, 5.6), (7.8, 5.5), (7.4, 5.0), (2.0, 4.6), (0.9, 3.6), (0.8, 1.6), (2.6, 0.5), (4.0, 0.2), (4.0, 0), (0, 0)], 36, 56)))
    h.variant('v04', [On(stand)] + [On(s.part, (s.at[0], s.at[1], s.at[2] + 5.2), turn=s.turn) for s in half_(-3.8, 0.6) + half_(3.8, -0.2, 60)], bit(-3.8, 0.6, 9.3) + bit(3.8, -0.2, 9.3) + FRUIT(9.6, -3.4, 4, 4))


@hero
def pie_slice(h):
    R, A = 11.5, math.radians(48)
    wedge = lambda r, c=0.3: sector(r, A, 44, c)
    flutes = lambda v: 0.3 * sin(v * 34)
    wall = thick(9, 34, lambda u, v: (lambda a, o: ((R - 0.45 + o) * sin(a), (R - 0.45 + o) * cos(a) - R / 2, 0.15 + 4.6 * u))((v - 0.5) * A * 0.985, 0.4 * u + (0.45 + flutes(v)) * smooth(0.78, 1, u)), lambda u, v: 0.6 + 0.4 * smooth(0.8, 1, u), (0.9, 1.0))
    low = h.part(('pastry', join(slab(wedge(R - 0.35, 0.2), 0.6, 0.22, (0.9, 0.95), 0.6, rings=2), wall)))
    ooze = h.part(('fruitFill', join(place(slab(wedge(R - 0.85), 3.9, 0.4, (0.4, 0.5), 0.5, rings=5, top=lambda x, y: 0.9 * smooth(-5.5, 2, y) + 0.2 * wob(x, y, 0, 6)), (0, 0, 0.5)), place(slab(oval(2.8, 1.9, 36, rough=0.18, seed=2), 0.3, 0.14, side=0.7, rings=4), (-1.2, -5.0, 0)))))
    lid = lambda x, y: 0.9 * smooth(-5.5, 2, y) + 0.1 * wob(x * 1.2, y * 1.2, 0, 2)
    slits = h.part(('pastry', place(slab(wedge(R - 0.5), 0.6, 0.25, (0.85, 0.95), 0.9, rings=8, top=lid, bottom=lid), (0, 0, 4.3))), ('fruitFill2', many(3, lambda i: place(blob(0.5, i, 0.1, rows=4, seg=9, stretch=(0.4, 1.7, 0.25)), ((i - 1) * 1.5, 1.4 - abs(i - 1) * 0.6, 5.72), turn=(1 - i) * 22))))
    def lattice():
        out = []
        for i in range(-3, 4):
            for x0, x1, dz in ((i * 1.9 - 2.6, i * 1.9 + 2.6, 0.0), (i * 1.9 + 2.6, i * 1.9 - 2.6, 0.18)):
                pts = [(x0 + (x1 - x0) * t, -7 + 14 * t) for t in np.linspace(0, 1, 110)]
                ok = [p for p in pts if inside(p, wedge(R - 0.55))]
                if len(ok) > 8:
                    line = [(*ok[k], 4.75 + 0.9 * smooth(-5.5, 2, ok[k][1]) + dz) for k in np.linspace(0, len(ok) - 1, 7).astype(int)]
                    out.append(tube(line, 0.5, 8, 8, flat=0.5, ends=0.3))
        return join(*out)
    lat = h.part(('pastry', lattice()))
    r = chance(3)
    bits = []
    while len(bits) < 60:
        x, y = r.uniform(-4.8, 4.8), r.uniform(-5.4, 5.6)
        if inside((x, y), wedge(R - 1.0)):
            bits.append(place(blob(r.uniform(0.35, 0.62), len(bits), 0.35, rows=4, seg=6), (x, y, r.uniform(4.6, 5.0) + 0.9 * smooth(-5.5, 2, y))))
    crumble = h.part(('crumbs', join(*bits, place(slab(wedge(R - 0.9), 0.5, 0.2, (0.8, 0.9), 0.9, rings=5, top=lid, bottom=lid), (0, 0, 4.2)))))
    half = A / 2
    cut = [Slot('inside', (d * sin(half) - 0.15, -(R / 2) + d * cos(half) - 0.02, z), (2.4, 2.4, 0.9), turn=90 - math.degrees(half), tip=90) for d, z in ((4.2, 2.2), (6.4, 2.6), (8.6, 2.6))]
    ball = h.part(('scoop', scoop(2.5, 3)), ('cream', slab(oval(3.2, 2.7, 36, rough=0.14, seed=3), 0.24, 0.11, side=0.6, rings=3)))
    turned = lambda part, x, y: On(part, (x, y, 0), turn=58)
    h.variant('v01', [On(low), On(ooze), On(lat), turned(ball, 4.6, -3.4)], cut, turn=-58)
    h.variant('v02', [On(low), On(ooze), On(crumble), turned(ball, 4.6, -3.4)], cut, turn=-58)
    both_ = lambda x, y, t, lidp: [On(p, (x, y, 0), turn=t) for p in (low, ooze, lidp)]
    def cutat(x, y, t):
        m = Matrix.Translation((x, y, 0)) @ Matrix.Rotation(math.radians(t), 4, 'Z')
        return [Slot('inside', tuple(m @ Vector(s.at)), s.size, turn=s.turn + t, tip=90) for s in cut]
    h.variant('v03', both_(-4.4, 3.0, -58, slits) + both_(3.2, -2.4, -66, lat) + [On(ball, (-5.8, -4.2, 0))], cutat(-4.4, 3.0, -58) + cutat(3.2, -2.4, -66))
    ring = fluted(34, 0.02)
    whole = h.part(('pastry', join(lathe([(0, 0), (5, 0), (8.6, 0), (9.4, 2.4), (10.4, 4.2), (10.2, 4.8), (9.4, 4.7), (8.8, 4.2), (0, 4.0)], 26, 130, shape=ring, smoothly=False))), ('fruitFill', lathe([(0, 5.4), (4, 5.2), (7, 4.8), (8.9, 4.3), (8.6, 3.8), (0, 3.8)], 14, 40)))
    strips = [tube([(x, y, 5.35 + 0.3 * (1 - (math.hypot(x, y) / 9) ** 2) + dz) for x, y in pts], 0.62, 10, 8, flat=0.42, ends=0.3) for dz, flip in ((0, False), (0.22, True)) for i in range(-3, 4) for pts in [[((i * 2.5, t) if flip else (t, i * 2.5)) for t in np.linspace(-1, 1, 7) * math.sqrt(max(0.1, 8.9 ** 2 - (i * 2.5) ** 2))]]]
    h.variant('v04', [On(whole), On(h.part(('pastry', join(*strips))), turn=45), On(ball, (0.6, -0.8, 5.5), scale=0.9)], [Slot('inside', (x, y, 5.2), (2.2, 2.2, 1.2)) for x, y in ((-5.4, -1.4), (4.6, -4.0), (-1.4, -5.4), (4.4, 3.6))])


@hero
def charred_broccoli(h):
    def floret(seed, k=1.0):
        c = chance(seed)
        stem = tube([(0, -2.8, 0.9), (0, -0.6, 1.1), (0.1, 1.2, 1.5)], lambda t: 0.72 + 0.35 * t, 10, 10)
        arms = [tube([(0, 0.4, 1.3), (1.1 * cos(a), 1.7 + 0.6 * sin(a), 1.5 + 0.9 * max(0, sin(a * 1.3)))], 0.42, 5, 7, smoothly=False) for a in np.linspace(-0.6, 3.7, 5)]
        crowns = [place(blob(c.uniform(1.0, 1.35), i + seed, 0.16, 2.4, rows=8, seg=14, stretch=(1, 1, 0.85)), (2.0 * cos(a), 2.4 + 1.2 * sin(a), 1.6 + 0.9 * max(0, sin(a * 1.3)))) for i, a in enumerate(np.linspace(-0.7, 3.8, 6))] + [place(blob(1.4, seed + 9, 0.16, 2.4, rows=8, seg=14), (0, 2.7, 2.2))]
        tips = [place(blob(c.uniform(0.35, 0.55), i, 0.3, rows=4, seg=8, stretch=(1, 1, 0.5)), (2.3 * cos(a), 2.6 + 1.4 * sin(a), 2.5 + 0.7 * max(0, sin(a * 1.3)))) for i, a in enumerate(np.linspace(-0.5, 3.6, 7))]
        clear = lambda p: bent(p, lambda x, y, z: (x, y, max(0.03, z)))
        return h.part(('stalk', clear(join(stem, *arms))), ('florets', clear(join(*crowns))), ('char', join(*tips)))
    f = [floret(1), floret(5)]
    melt = h.part(('melt', bent(slab(oval(5.4, 3.4, 52, rough=0.22, seed=3), 0.26, 0.11, (0.4, 0.4), 0.5, rings=8, top=lambda x, y: 0.2 * wob(x * 0.9, y * 0.9, 0, 3)), lambda x, y, z: (x, y, z - 0.07 * (x * x * 0.4 + y * y)))))
    put_ = lambda l: [On(f[i % 2], (x, y, z), turn=t) for i, (x, y, z, t) in enumerate(l)]
    end = lambda x, y: [Slot('lemon', (x, y, 0), (4.4, 4.2, 2.6)), Slot('garlic', (0, 0, 3), (9, 7, 1))]
    h.variant('v01', put_([(-4.6, 0, 0, 36), (0.2, 1.0, 0, 4), (4.8, 0, 0, -32), (-2.2, -3.4, 0, 150), (2.8, -3.2, 0, 205)]) + [On(melt, (0, 1.0, 4.4), group='melt')], end(8.2, -4.4))
    pan = h.part(('iron', join(vessel(11.4, 3.8, 0.5, 0.5, foot=10.0, round_=1.4, seg=56), place(bent(slab(rounded([(-1.1, 0), (1.1, 0), (1.5, 9.6), (-1.5, 9.6)], [0.2, 0.2, 1.4, 1.4], 36), 0.8, 0.3, side=0.8), lambda x, y, z: (x, y, z + 0.8 * smooth(0, 5, y))), (9.0, -6.4, 2.2), turn=-126))))
    h.variant('v02', [On(pan)] + put_([(6.0 * cos(a), 6.0 * sin(a), 0.5, math.degrees(a) - 90) for a in np.linspace(0.3, 0.3 + TAU, 8)[:-1]] + [(0, -1.6, 0.5, 0)]) + [On(melt, (0, 0.4, 5.4), scale=1.3, group='melt')], [Slot('lemon', (2.2, -6.0, 3.0), (4.2, 3.6, 2.4)), Slot('garlic', (0, 0, 3), (12, 11, 1))])
    flatf = h.part(('stalk', slab(rounded([(-0.9, -4.4), (0.9, -4.4), (1.4, -0.6), (3.0, 1.2), (-3.0, 1.2), (-1.4, -0.6)], [0.3, 0.3, 1, 0.6, 0.6, 1], 44), 1.5, 0.35, (0.3, 0.5), 0.7, rings=4)), ('florets', join(*[place(blob(1.25, i, 0.16, 2.2, rows=8, seg=14, stretch=(1, 1, 0.75)), (3.1 * cos(a), 1.6 + 2.6 * sin(a), 0.98)) for i, a in enumerate(np.linspace(0.05, pi - 0.05, 7))], *[place(blob(1.1, i + 9, 0.16, 2.2, rows=7, seg=12, stretch=(1, 1, 0.8)), (x, 2.6, 1.0)) for i, x in enumerate((-1.2, 1.2))])), ('char', many(4, lambda i: bar(-1.9 + 0.1 * i, -2.0 + i * 1.1, 1.9 - 0.1 * i, -1.6 + i * 1.1, 0.3, 1.58))))
    h.variant('v03', [On(flatf, (-4.6, 0.6, 0), turn=14), On(flatf, (4.4, 0.2, 0), turn=-12), On(melt, (-4.4, 1.6, 2.4), turn=14, scale=0.8, group='melt'), On(melt, (4.6, 1.2, 2.4), turn=-12, scale=0.8, group='melt2')], end(0, -5.4))
    h.variant('v04', [On(h.part(('dish', bowl(9.0, 4.6, 4.2))))] + put_([(4.6 * cos(a), 4.4 * sin(a), 2.0, math.degrees(a) - 90) for a in np.linspace(0.4, 0.4 + TAU, 6)[:-1]] + [(0, -1.0, 2.6, 10)]) + [On(melt, (0, 0.4, 6.6), group='melt')], [Slot('lemon', (3.6, -5.4, 4.2), (4.0, 3.2, 2.4)), Slot('garlic', (0, 0, 3), (10, 9, 1))])


@hero
def toffee_apple(h):
    prof = [(0, 5.9), (0.8, 6.0), (1.5, 6.7), (2.8, 6.9), (3.9, 5.8), (4.1, 4.0), (3.5, 1.9), (2.3, 0.75), (0.9, 0.75), (0, 1.0)]
    lob = lambda a: 1 + 0.025 * cos(a * 5)
    pool_ = slab(oval(3.4, 3.2, 40, rough=0.1, seed=3), 0.75, 0.3, side=0.7, rings=4)
    stick = tube([(0, 0, 5.4), (0.1, 0, 9.0), (0.15, 0, 12.6)], 0.36, 12, 10)
    one = h.part(('shell', join(lathe(prof, 34, 44, shape=lob), pool_)), ('wood', stick))
    dots = h.part(('nuts', many(40, lambda i: (lambda a, z, r: place(blob(0.24, i, 0.3, rows=4, seg=6), (r * cos(a), r * sin(a), z)))(i * 2.4, 0.9 + 2.4 * (i / 40), float(np.interp(0.9 + 2.4 * (i / 40), [0.75, 1.9, 4.0], [2.5, 3.6, 4.2]))))))
    fr = [Slot('topping', (7.0, -2.6, 0), (4.4, 4.2, 1.8))]
    h.variant('v01', [On(one), On(dots)], fr)
    h.variant('v02', [On(one, (-4.6, 1.2, 0)), On(dots, (-4.6, 1.2, 0)), On(one, (4.4, -0.4, 0), turn=40)], [Slot('topping', (0, -5.0, 0), (4.6, 3.4, 1.8))])
    def bite(part, grow=0.0):
        p, f, u = part
        out = []
        for x, y, z in p:
            d = Vector((x - 3.0, y + 3.2, z - 4.4))
            l = d.length
            if l < 2.7:
                x, y, z = tuple(Vector((x, y, z)) + Vector((-0.55, 0.62, 0.05)) * (2.7 - l) * 0.95)
            out.append((x, y, z))
        return out, f, u
    flesh = h.part(('meatPale', place(blob(2.5, 3, 0.05, rows=12, seg=20, stretch=(0.95, 0.6, 0.95)), (1.35, -1.5, 4.35), turn=42)))
    h.variant('v03', [On(h.part(('shell', join(bite(lathe(prof, 40, 60, shape=lob)), pool_)), ('wood', stick))), On(flesh)], fr)
    cut_ = h.part(('meatPale', slab(oval(3.4, 3.3, 40), 1.5, 0.3, (0.2, 0.4), 0.5, rings=4)), ('shell', join(hoop_of([(3.3, 0.05), (3.75, 0.1), (3.85, 0.75), (3.75, 1.45), (3.3, 1.5), (3.35, 0.75)], 44), place(slab(oval(3.0, 2.4, 40, rough=0.2, seed=5), 0.3, 0.14, side=0.7, rings=4), (0, 0.6, 1.4)))), ('pips', many(5, lambda i: place(blob(0.22, 1, 0, rows=4, seg=6, stretch=(0.7, 1.3, 0.5)), (0.7 * cos(i * TAU / 5), 0.7 * sin(i * TAU / 5), 1.56), turn=i * 72 - 90))), ('wood', tube([(0, -3.2, 0.75), (0, -7.8, 0.75)], 0.34, 8, 9, smoothly=False)))
    h.variant('v04', [On(cut_, (-5.6, 1.6, 0), turn=-24), On(cut_, (0, 2.4, 0), turn=0), On(cut_, (5.6, 1.6, 0), turn=24)], [Slot('topping', (0.1, 7.4, 0), (6, 3, 1.8))])


@hero
def bento(h):
    def box(a, b, hh, walls):
        out = lathe([(0, 0), (0.6, 0), (0.96, 0), (0.985, 0.25), (1.0, hh), (0.99, hh + 0.14), (0.965, hh), (0.95, 1.3), (0.9, 1.15), (0, 1.15)], seg=80, shape=boxy(a, b, 14), smoothly=False)
        return h.part(('boxOut', out), ('boxIn', join(*[bar(x0, y0, x1, y1, 0.4, hh - 0.35) for x0, y0, x1, y1 in walls], place(slab(oval(a * 0.94, b * 0.94, 64, 14), 0.2, 0.08, side=0.6, rings=2), (0, 0, 1.08)))))
    rice_ = lambda a, b: h.part(('grains', slab(oval(a, b, 48, 7), 2.5, 0.7, (0.4, 0.6), 0.8, rings=9, top=lambda x, y: 0.5 * (1 - (x / a) ** 2) * (1 - (y / b) ** 2) + 0.07 * abs(sin(x * 8.3) * sin(y * 9.1)))), ('sesame', many(16, lambda i: place(blob(0.12, 1, 0, rows=3, seg=5, stretch=(0.7, 1.3, 0.5)), (a * 0.55 * math.sqrt(i / 16) * cos(i * 2.4), b * 0.55 * math.sqrt(i / 16) * sin(i * 2.4), 3.02), turn=i * 40))))
    roll = h.part(('omelette', join(*[place(slab(oval(1.5, 1.1, 32, 5), 1.5, 0.25, (0.4, 0.6), 0.7, rings=4, top=lambda x, y: 0.1 * sin(math.hypot(x, y * 1.3) * 8)), (x, 0, 1.15), tip=62) for x in (-1.9, 1.5)])))
    at = lambda n, x, y, w, d, z=1.3: Slot(n, (x, y, z), (w, d, 2.4))
    A, B, H = 10.4, 7.4, 2.9
    h.variant('v01', [On(box(A, B, H, [(0.6, -7.0, 0.6, 7.0), (-9.9, 0.2, 0.4, 0.2), (0.8, 0.8, 9.9, 0.8)])), On(rice_(4.5, 3.1), (-4.7, -3.4, 1.2)), On(roll, (-5.0, 3.6, 1.1), group='egg')], [at('main', 5.3, -3.2, 8.4, 6.4, 1.5), at('veg', 3.2, 4.0, 4.4, 5.0), at('veg', 7.6, 4.0, 4.0, 5.0), at('fruit', -5.0, 3.8, 8.0, 5.2)])
    h.variant('v02', [On(box(A, B, H, [(-2.6, -7.0, -2.6, 7.0), (4.2, -7.0, 4.2, 7.0)])), On(rice_(3.4, 6.2), (-6.3, 0, 1.2)), On(roll, (7.2, 4.2, 1.1), turn=90, scale=0.9, group='egg')], [at('main', 0.8, 0.4, 5.8, 10.0, 1.5), at('veg', 7.2, -0.4, 4.8, 4.4), at('veg', 7.2, 3.6, 4.6, 4.2), at('fruit', 7.2, -4.6, 4.8, 4.0)])
    rnd = lathe([(0, 0), (6, 0), (9.0, 0), (9.2, 0.3), (9.4, 2.9), (9.3, 3.05), (9.05, 2.9), (8.9, 1.35), (8.5, 1.15), (0, 1.15)], seg=60, smoothly=False)
    h.variant('v03', [On(h.part(('boxOut', rnd), ('boxIn', join(bar(-8.9, 0, 8.9, 0, 0.4, 2.6), bar(0.2, 0, 0.2, 8.8, 0.4, 2.62), place(slab(oval(8.8, count=48), 0.2, 0.08, side=0.6, rings=2), (0, 0, 1.08)))))), On(rice_(3.2, 3.2), (-4.0, 3.6, 1.2)), On(roll, (-4.6, -3.2, 1.1), group='egg')], [at('main', 2.2, -4.2, 8.4, 6.2, 1.5), at('veg', 3.2, 2.6, 4.6, 4.2), at('veg', 4.8, 5.4, 4.2, 3.6), at('fruit', -5.0, -3.6, 5.4, 4.4)])
    low = box(A * 0.86, B * 0.9, 2.7, [(0, -6.4, 0, 6.4)])
    h.variant('v04', [On(low, (-5.8, 3.0, 0)), On(low, (5.8, -2.6, 0), turn=8), On(rice_(3.6, 5.2), (-10.2, 3.0, 1.2)), On(roll, (1.8, -3.2, 1.1), turn=98, group='egg')], [at('main', -1.8, 3.2, 6.6, 9.6, 1.5), at('veg', 9.6, -4.4, 5.8, 4.6), at('veg', 9.6, 0.2, 5.8, 4.6), at('fruit', 1.8, -2.2, 5.4, 8)])


@hero
def quesadilla(h):
    toasty = lambda s: (lambda x, y: 0.06 * wob(x, y, 0, s))
    R, A = 9.6, math.radians(60)
    w = [(x, y) for x, y in sector(R, A, 52, 0.5)]
    sheet_ = lambda z, t=0.5, s=1: place(slab(w, t, 0.2, (0.75, 0.8), 0.6, rings=6, top=toasty(s)), (0, 0, z))
    chars = many(8, lambda i: (lambda x, y: place(blob(0.5, i, 0.3, rows=4, seg=9, stretch=(1.2, 0.8, 0.14)), (x, y, 2.18), turn=i * 40))(2.2 * cos(i * 2.4) * (i / 8) ** 0.5, 2.6 * sin(i * 2.4) * (i / 8) ** 0.5 + 0.6))
    ooze = lambda: place(slab([(x * (1.02 + 0.03 * sin(i * 1.7)), y * (1.02 + 0.03 * cos(i * 1.3))) for i, (x, y) in enumerate(w)], 0.85, 0.35, (0.5, 0.5), 0.6, rings=3), (0, 0, 0.52))
    strands = many(4, lambda i: tube([(-1.6 + i * 1.0, -3.6 + abs(i - 1.5) * 0.9, 0.9), (-1.8 + i * 1.1, -5.0 + abs(i - 1.5) * 0.6, 0.5), (-1.9 + i * 1.2, -5.8 + abs(i - 1.5) * 0.4, 0.1)], lambda t: 0.22 - 0.08 * t, 10, 6))
    tri = h.part(('tortilla', join(sheet_(0, 0.5, 1), sheet_(1.5, 0.5, 4))), ('melt', join(ooze(), strands)), ('pastryDark', chars))
    half = A / 2
    cuts = lambda x, y, t, z=0.0: [Slot('filling', tuple((Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(t), 4, 'Z')) @ Vector((s * d * sin(half), -(R / 2) + d * cos(half), 0.98))), (1.5, 1.5, 0.8), turn=t + s * (90 - math.degrees(half)), tip=90) for s in (1, -1) for d in (3.6, 5.6, 7.6)]
    dip = h.part(*cup(2.8, 2.0))
    def fan(l):
        return [On(tri, (x, y, z), turn=t) for x, y, t, z in l], [s for x, y, t, z in l for s in cuts(x, y, t, z)]
    s, t = fan([(-6.0, 1.4, 50, 0), (-2.2, 0.4, 18, 0.6), (2.0, 0.4, -14, 1.2), (6.0, 1.6, -46, 1.8)])
    h.variant('v01', s + [On(dip, (0, -7.0, 0))], t)
    moon = rounded([(-9.8, 0), (9.8, 0)] + [(9.8 * cos(a), 9.6 * sin(a)) for a in np.linspace(0.1, pi - 0.1, 16)], 0.6, 64)
    m = lambda z, s: place(slab(moon, 0.5, 0.2, (0.75, 0.8), 0.6, rings=7, top=lambda x, y: 0.3 * smooth(8, 2, math.hypot(x, y - 3)) + 0.06 * wob(x, y, 0, s)), (0, -4, z))
    whole = h.part(('tortilla', join(m(0, 1), m(1.4, 3))), ('melt', place(slab([(x * (1 + 0.015 * sin(i * 1.7)), y * (1 + 0.015 * cos(i * 1.3)) - 0.15) for i, (x, y) in enumerate(moon)], 0.8, 0.35, (0.5, 0.5), 0.6, rings=3), (0, -4, 0.5))), ('pastryDark', many(12, lambda i: place(blob(0.6, i, 0.3, rows=4, seg=9, stretch=(1.3, 0.8, 0.14)), (6.4 * math.sqrt(i / 12) * cos(i * 2.4), 2.6 * math.sqrt(i / 12) * sin(i * 2.4), 2.16), turn=i * 40))))
    h.variant('v02', [On(whole, (0, 1.0, 0)), On(dip, (8.4, -6.2, 0))], [Slot('filling', (-7 + i * 2.8, -2.95, 1.0), (1.6, 1.6, 0.9), tip=90) for i in range(6)])
    s, t = fan([(-0.4, 0.4, 20, 0), (0.4, 0, -34, 2.1), (-0.2, 0.3, 64, 4.2)])
    h.variant('v03', s + [On(dip, (7.4, -3.6, 0))], t)
    flat = h.part(('tortilla', slab(oval(9.0, count=56), 0.5, 0.2, (0.75, 0.8), 0.8, rings=6, top=toasty(5))), ('melt', place(slab(oval(7.6, 7.4, 52, rough=0.1, seed=4), 0.3, 0.14, (0.4, 0.4), 0.5, rings=7, top=lambda x, y: 0.14 * wob(x, y, 0, 3)), (0, 0, 0.45))))
    h.variant('v04', [On(flat, (-1.4, 0.6, 0)), On(tri, (7.6, -5.2, 0.2), turn=-40), On(dip, (-8.6, -6.2, 0))], [Slot('open', (-1.4, 0.6, 0.9), (12, 11, 1.4))] + cuts(7.6, -5.2, -40, 0.2))


run()
