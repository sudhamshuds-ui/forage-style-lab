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
    k = 0.74
    h.variant('v01', [On(pole, scale=(k, k, k * 0.98))] + [On(p, (k * c.uniform(-0.5, 0.5), k * c.uniform(-0.5, 0.5), k * (1.0 + i * 1.72)), turn=i * 70, tip=c.uniform(-3, 3), scale=k) for i, p in enumerate(rings)] + [On(dip, (6.2, -2.0, 0), scale=0.9)], [Slot('beside', (-5.8, -1.8, 0), (4.2, 4.4, 1.6))])
    paper = h.part(('paper', slab(oval(6.6, 5.6, 40, 9), 0.1, 0.04, side=0.5, rings=4)))
    basket = h.part(('steel', join(lathe([(0, 0.5), (5.4, 0.5), (5.8, 0.25), (5.4, 0), (0, 0)], seg=44, smoothly=False), *[hoop(r, z, 0.18, 0.18, 44) for r, z in ((6.6, 4.4), (6.3, 2.9), (6.0, 1.5))], *[tube([(5.6 * cos(a), 5.6 * sin(a), 0.3), (6.2 * cos(a), 6.2 * sin(a), 2.4), (6.6 * cos(a), 6.6 * sin(a), 4.4)], 0.14, 6, 6) for a in np.linspace(0, TAU, 17)[:-1]])))
    h.variant('v02', [On(basket), On(mid, (-1.6, 1.4, 0.6), turn=20, tip=14), On(mid, (2.0, -0.8, 0.8), turn=80, tip=-12), On(small, (-1.6, -2.4, 1.9), tip=24), On(small, (1.2, 2.4, 2.4), tip=-30), On(mid, (0, 0, 3.2), turn=40, tip=10), On(small, (0.6, -0.6, 4.9), tip=-18), On(dip, (9.8, -3.0, 0))], [Slot('beside', (-9.6, -2.2, 0), (4.4, 5, 1.8))])
    h.variant('v03', [On(big, (-4.6, 1.8, 0)), On(mid, (2.4, 2.8, 0)), On(small, (-1.2, -2.6, 0.4), tip=14), On(mid, (-1.4, 1.2, 1.7), tip=10), On(small, (3.2, 0, 1.4), tip=-40), On(dip, (6.4, -3.6, 0))], [Slot('beside', (-6.4, -4.4, 0), (4.6, 4, 1.8))])
    h.variant('v04', [On(big, (-2.2, 0.8, 0)), On(mid, (3.0, 1.0, 0.2), tip=6), On(big, (0.2, 0.4, 1.8), tip=5), On(mid, (-1.0, 0.6, 3.6), tip=-6), On(small, (0.6, 0.4, 5.4)), On(small, (4.4, -2.8, 2.9), turn=30, tip=78), On(dip, (8.4, -1.6, 0))], [Slot('beside', (-7.8, -1.8, 0), (4.4, 5, 1.8))])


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
    # A pita pocket, from photos (Wikimedia Commons, "Falafel in a pita"): half a round, standing on its curve, its
    # sides pushed out by what is in it, the front lip lower than the back, freckled brown; falafel and salad crowding
    # out of its mouth.
    edge = [(2.6, 0.0), (4.3, 0.55), (5.75, 2.0), (6.5, 3.9), (6.75, 5.8)]
    deep = lambda z: 1.35 + 1.15 * smooth(0, 5.2, z)
    wide = lambda z: float(np.interp(z, [q[1] for q in edge], [q[0] for q in edge]))
    def pouch(x, y, z):
        y = y * deep(z) / wide(z)
        up = smooth(2.5, 6.0, z)
        return (x + 0.1 * wob(0, y, z, 2), y * (1 + 0.07 * wob(x * 0.6, 0, z * 0.5, 4)), z + up * (0.3 * y + 0.16 * wob(x * 0.7, y, 0, 6) + 0.75 * (x / 6.5) ** 4))
    freckles = lambda t, a, r, z: 0.42 + 0.5 * smooth(0.42, 0.75, wob(cos(a) * r * 0.9, sin(a) * r * 0.9, z * 1.1, 9))
    def wall(profile, t, seg):
        line = soft(profile, 22)
        inner = [(max(0.0, r - t), z + (t if i == 0 else 0)) for i, (r, z) in enumerate(line)]
        return lathe([(0, line[0][1])] + line + [(line[-1][0] - t / 2, line[-1][1] + t * 0.45)] + inner[::-1] + [(0, line[0][1] + t)], seg=seg, smoothly=False, uv=freckles)
    pita = h.part(('tortilla', bent(wall(edge, 0.5, 60), pouch)))
    # (What is in it, up to its mouth and over the lip: the kitchen presses the salad into its top.)
    stuffed = h.part(('fill', bent(lathe([(0, 6.9), (2.4, 6.85), (4.6, 6.6), (5.9, 6.0), (5.8, 4.6), (5.0, 2.6), (3.4, 1.2), (0, 1.0)], 22, 48, uv=lambda t, a, r, z: 0.8 if z > 5.4 else 0.3), lambda x, y, z: (x, y * (deep(z) - 0.55) / max(1.0, wide(min(z, 6.0)) - 0.5), z + 0.3 * y * smooth(2.5, 6, z)))))
    P_ = (-3.4, 1.4)
    in_ = lambda x, y, z, i: On(ball, (P_[0] + x, P_[1] + y, z), turn=i * 70)
    ca, sa = cos(math.radians(-13)), sin(math.radians(-13))
    h.variant('v02', [On(pita, (*P_, 0), turn=-13), On(stuffed, (*P_, 0), turn=-13)] + [in_(x * ca - y * sa, x * sa + y * ca, z, i) for i, (x, y, z) in enumerate([(-3.5, 0.3, 6.9), (0.2, 0.45, 7.3), (3.9, 0.3, 6.8)])] + [ On(ball, (3.6, -3.0, 1.78), turn=40), open_(0.2, -4.6, 8), On(dip, (7.6, 0.2, 0))], [])
    h.variant('v03', balls([(-5.2, 0.8, 0), (5.4, 1.6, 0)]) + [open_(-1.4, -1.0, 14), open_(2.4, -1.6, -18), On(dip, (0.2, 4.0, 0))], sal((-5.0, -4.0, 5.6, 4.4), (6.0, -3.6, 5.2, 4.6)))
    tray = h.part(('steel', lathe([(0, 0), (0.6, 0), (0.95, 0), (0.98, 1.2), (1.02, 1.4), (1.01, 1.5), (0.96, 1.35), (0.93, 0.35), (0, 0.3)], seg=72, shape=boxy(12.4, 8.0, 9), smoothly=False)))
    h.variant('v04', [On(tray)] + balls([(-8.0 + i * 4.1, 4.0, 0.3) for i in range(4)] + [(-6.0 + i * 4.1, 0.6, 0.3) for i in range(3)]) + [open_(6.8, -0.2, -10), On(dip, (9.0, -4.4, 0.3), scale=0.9)], [Slot('salad', (-7.4, -4.4, 0.4), (6.4, 4.4, 2)), Slot('salad', (0.6, -4.4, 0.4), (7.4, 4.4, 2))])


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
    soldier = h.part(*toast(stick, 1.4, toasted=0.4))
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
    deep = [(0, 0), (5, 0), (6.4, 0.9), (8.4, 3.0), (10.4, 4.0), (10.6, 4.25), (10.3, 4.3), (8.2, 3.5), (6.8, 1.6), (4, 0.8), (0, 0.8)]
    bowl_ = h.part(('dish', lathe(deep, 26, 56)), ('sauce', seated(level(7.7, 2.7, 0.6), floor_of(deep, 26))))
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
    # (Each piece where it comes to rest in the bucket when let down on the others, bones over the rim: none through its
    # side, the user, 2026-12-23. Laid flat, a piece is nearly as long as the bucket is wide.)
    rest = [(flat_, -3.03, 1.56, 0.82, 53.5, 7.5, 1.5), (flat_, 2.4, -2.59, 0.97, -145.2, 11.5, 0.8), (drum, 1.2, -0.46, 2.8, -23.3, -155.6, 66.9), (flat_, 0.06, 1.49, 4.59, 105.1, 69.2, 22.9), (drum, -1.27, -0.73, 4.43, 18.2, 6.2, -86.3), (drum, 2.95, 2.01, 5.62, -139.5, 1.8, -22.9), (flat_, 1.88, -0.42, 6.43, -55.6, 57.8, 16.3), (drum, -1.68, -2.09, 6.28, -130.2, -3.4, -2.7), (drum, -0.59, 0.9, 8.1, 62.7, -15.9, 7.7)]
    h.variant('v02', [On(tub)] + [On(p, (x, y, z), turn=t, tip=k, roll=r) for p, x, y, z, t, k, r in rest] + [On(dip, (9.0, -3.0, 0))], side(-8.6, -2.0) + side(8.8, 2.6, 'lemon', 3.6, 4))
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
    veg = lambda *l: [Slot('veg', (x, y, 0), (w, d, 1.9)) for x, y, w, d in l]
    fr = lambda x, y: [Slot('citrus', (x, y, 0), (4.4, 4.4, 1.0))]
    jus = h.part(('gravy', slab(oval(8.4, 7.4, 56, rough=0.1, seed=3), 0.22, 0.1, side=0.8, rings=5)))
    # (The final round: a plate with mash and fries when there is potato.)
    mash_ = h.part(('mash', heap(3.4, 2.1, 4, 0.2, 36, 9, freq=1.2, fine=0.06)), ('gravy2', place(slab(oval(1.35, 1.2, 28, rough=0.1), 0.2, 0.09, side=0.7, rings=3), (0, 0, 1.92))))
    chips_ = h.part(('fries', fries_pile(3.3, 5.8, 5, 7, 0.56)))
    plate_ = lambda a, b: [On(mash_, (*a, 0)), On(chips_, (*b, 0))]
    h.variant('v01', [On(jus, (-1.6, 0.6, 0)), On(whole, (-1.6, 1.0, 0.1), turn=22, scale=0.86)] + plate_((7.0, -3.4), (7.4, 4.4)), veg((-8.8, -4.6, 5.0, 5.0), (-2.6, -8.2, 6.0, 4.0)) + fr(2.6, -7.6))
    half = h.part(('roast', bent(join(body, t1, wing(1)), lambda x, y, z: (max(x, -0.2) + (0 if x > -0.2 else (x + 0.2) * 0.02), y, z))), ('bone', b1))
    h.variant('v02', [On(jus, scale=(0.9, 0.9, 1)), On(half, (-2.2, 1.0, 0.1), turn=64, scale=0.9)] + plate_((6.6, -4.2), (7.4, 3.6)), veg((-7.6, -5.4, 6, 4.4), (0.4, -7.4, 5, 3.6)) + fr(4.0, 7.6))
    drum = tube([(0, -3.6, 1.9), (0, -0.8, 2.1), (0, 2.6, 1.5), (0, 4.6, 1.1)], lambda t: 2.4 * sin(pi * min(1, 0.22 + t * 0.6)) ** 0.8 * (1 - 0.4 * smooth(0.5, 1, t)), 24, 20, section=lambda t, a: 1 + 0.05 * wob(t * 6, cos(a) * 2, sin(a) * 2, 3))
    thigh2 = blob(1, 5, 0.08, rows=12, seg=22, stretch=(3.6, 3.0, 1.9), foot=0.0)
    pair = h.part(('roast', bent(join(drum, place(thigh2, (-1.6, -3.8, 1.8), turn=20)), lambda x, y, z: (x, y, max(0.04, z)))), ('bone', join(tube([(0, 4.0, 1.2), (0, 6.6, 1.0)], 0.45, 5, 9, smoothly=False), place(blob(0.66, 2, 0.1, rows=6, seg=10), (0.28, 6.7, 1.05)), place(blob(0.6, 4, 0.1, rows=6, seg=10), (-0.3, 6.7, 1.0)))))
    h.variant('v03', [On(jus, (0, 1.2, 0), scale=(1.0, 0.8, 1)), On(pair, (-3.2, 1.6, 0.1), turn=24), On(pair, (3.6, 1.4, 0.1), turn=-14)] + plate_((7.6, -4.4), (-7.8, -4.6)), veg((-1.8, -5.8, 5.4, 4.2), (3.2, -6.4, 4.4, 3.8)) + fr(0.4, 8.0))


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
    was = [On(two, (0.6, 3.6, 0), turn=70), On(one, (0, -1.8, 3.9), turn=8, tip=50)]
    h.variant('v01', [On(two, (8.3, 2.6, 0), turn=70), was[1]], like=was)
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
    # (Its cream pressed flat to the edge, the lid down on it: on a peak of cream it hung in the air.)
    flat = h.part(('cream', bent(slab(oval(3.15, 3.05, 44, rough=0.1, seed=7), 0.95, 0.4, side=0.7, rings=6), lambda x, y, z: (x, y, z + 0.1 * wob(x, y, 0, 4)))))
    closed = lambda x, y, t=0: [On(low, (x, y, 0), turn=t), On(jam_, (x, y, 2.0), turn=t), On(flat, (x, y, 2.35), turn=t), On(up, (x, y, 3.2), turn=t + 30, tip=-2)]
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
    while len(bits) < 52:
        x, y = r.uniform(-4.8, 4.8), r.uniform(-5.4, 5.6)
        if inside((x, y), wedge(R - 1.0)):
            bits.append(place(blob(r.uniform(0.35, 0.62), len(bits), 0.35, rows=4, seg=6), (x, y, r.uniform(4.6, 5.0) + 0.9 * smooth(-5.5, 2, y))))
    crumble = h.part(('crumbs', join(*bits, place(slab(wedge(R - 0.9), 0.5, 0.2, (0.8, 0.9), 0.9, rings=5, top=lid, bottom=lid), (0, 0, 4.2)))))
    half = A / 2
    # (The polish round: the fruit is in the filling, swelling its cut face a little, never out of it.)
    c_ = chance(7)
    lump = lambda i: (lambda s_, d, z: place(blob(c_.uniform(0.5, 0.75), i, 0.08, rows=5, seg=8, stretch=(0.5, 1, 1)), ((d * sin(half) - 0.42) * s_, -(R / 2) + d * cos(half), z), turn=-s_ * math.degrees(half)))(1 if i % 2 else -1, c_.uniform(2.6, R - 1.9), c_.uniform(1.3, 3.4))
    berries = h.part(('fruitFill2', many(16, lump)))
    ball = h.part(('scoop', scoop(2.5, 3)), ('cream', slab(oval(3.2, 2.7, 36, rough=0.14, seed=3), 0.24, 0.11, side=0.6, rings=3)))
    turned = lambda part, x, y: On(part, (x, y, 0), turn=58)
    h.variant('v01', [On(low), On(ooze), On(berries), On(lat), turned(ball, 4.6, -3.4)], turn=-58)
    h.variant('v02', [On(low), On(ooze), On(berries), On(crumble), turned(ball, 4.6, -3.4)], turn=-58)
    both_ = lambda x, y, t, lidp: [On(p, (x, y, 0), turn=t) for p in (low, ooze, berries, lidp)]
    h.variant('v03', both_(-4.4, 3.0, -58, slits) + both_(3.2, -2.4, -66, lat) + [On(ball, (-5.8, -4.2, 0))])
    ring = fluted(34, 0.02)
    whole = h.part(('pastry', join(lathe([(0, 0), (5, 0), (8.6, 0), (9.4, 2.4), (10.4, 4.2), (10.2, 4.8), (9.4, 4.7), (8.8, 4.2), (0, 4.0)], 26, 130, shape=ring, smoothly=False))), ('fruitFill', lathe([(0, 5.4), (4, 5.2), (7, 4.8), (8.9, 4.3), (8.6, 3.8), (0, 3.8)], 14, 40)))
    strips = [tube([(x, y, 5.35 + 0.3 * (1 - (math.hypot(x, y) / 9) ** 2) + dz) for x, y in pts], 0.62, 10, 8, flat=0.42, ends=0.3) for dz, flip in ((0, False), (0.22, True)) for i in range(-3, 4) for pts in [[((i * 2.5, t) if flip else (t, i * 2.5)) for t in np.linspace(-1, 1, 7) * math.sqrt(max(0.1, 8.9 ** 2 - (i * 2.5) ** 2))]]]
    h.variant('v04', [On(whole), On(h.part(('pastry', join(*strips))), turn=45), On(ball, (0.6, -0.8, 5.5), scale=0.9)])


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
    line = soft(prof[2:8], 40)
    at = lambda t: line[int(round(t * (len(line) - 1)))]
    # Set toffee: thick and even, a skirt where it ran and set, its light one broad painted shape and a dab.
    pool_ = slab(oval(3.7, 3.5, 48, rough=0.09, seed=3), 0.6, 0.28, side=0.7, rings=5, top=lambda x, y: 0.25 * smooth(3.2, 2.0, math.hypot(x, y)))
    shine = lambda a0, w, t0, t1: thick(14, 4, lambda u, v: (lambda p, a: ((p[0] + 0.05) * lob(a) * cos(a), (p[0] + 0.05) * lob(a) * sin(a), p[1] + 0.03))(at(t0 + (t1 - t0) * u), a0 + (v - 0.5) * w * sin(pi * (0.08 + 0.84 * u)) ** 0.5), 0.04, (0.5, 0.5))
    stick = tube([(0, 0, 5.4), (0.1, 0, 8.4), (0.15, 0, 11.4)], 0.34, 12, 10)
    one = h.part(('toffeeGlass', join(lathe(prof, 40, 56, shape=lob), pool_)), ('toffeeShine', join(shine(-2.1, 0.62, 0.1, 0.56), shine(-1.2, 0.2, 0.12, 0.3))), ('wood', stick))
    h.variant('v01', [On(one)])
    h.variant('v02', [On(one, (-4.7, 0.8, 0)), On(one, (4.6, -0.6, 0), turn=12)])


run()
