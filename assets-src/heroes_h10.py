"""H10: loaded baked potato, caprese or tomato stack, fruit and cheese board, muffin or cupcake."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_kit import *


@hero
def loaded_potato(h):
    lumps_ = lambda x, y, z: 0.12 * wob(x * 0.7, y * 0.7, z * 0.7, 4) + 0.04 * wob(x * 2.6, y * 2.6, z * 2.6, 2)
    def split(L, W, H):
        # The jacket, slit along its top and squeezed: its lips stand apart.
        def point(k, a):
            b = pi * k / 22
            x, y, z = sin(b) * cos(a), cos(b), sin(b) * sin(a)
            if k in (0, 22):
                x = z = 0.0
            X, Y, Z = x * W / 2, y * L / 2, z * H / 2 + H / 2
            d = lumps_(X, Y, Z)
            slit = math.exp(-((X / (W * 0.23)) ** 2)) * smooth(1.0, 0.55, abs(y)) * smooth(0.2, 0.8, z)
            return (X + d * x + slit * 0.0 + math.copysign(0.35, X) * smooth(0.3, 1, z) * smooth(1.0, 0.5, abs(y)) * smooth(0.0, 0.2, abs(x)), Y + d * y, max(0.04, Z + d * z - slit * H * 0.42))
        return spun(22, 40, point, lambda k, a: (0.95 if abs(cos(a)) > 0.3 or sin(a) < 0 else 0.55, a / TAU))
    L, W, H = 12.4, 7.6, 5.2
    skin_ = h.part(('potatoSkin', split(L, W, H)))
    fluff = h.part(('mash', bent(heap(1, 1.7, 5, 0.3, 48, 12, power=2.0, freq=2.2, fine=0.1, shape=lambda a: 1 / math.hypot(cos(a) / 2.15, sin(a) / 4.5)), lambda x, y, z: (x, y, z + 3.2 + 0.16 * abs(sin(x * 4.2) * sin(y * 3.8))))))
    pat = h.part(('butterPat', bent(slab(oval(0.95, 0.85, 24, 5), 0.5, 0.16, side=0.6), lambda x, y, z: (x, y, z - 0.04 * x))))
    on = lambda x, y, t: [Slot('pour', (x, y, 5), (6, 6, 1), turn=t), Slot('top', (x, y, 5), (4.2, 9.0, 1), turn=t)]
    h.variant('v01', [On(skin_, turn=68), On(fluff, turn=68), On(pat, (0, 0, 9), group='pat')], on(0, 0, 68))
    h.variant('v02', [x for a, b, t, g in ((-4.2, 1.4, 58, ''), (4.2, -1.4, 66, '2')) for x in (On(skin_, (a, b, 0), turn=t, scale=0.78), On(fluff, (a, b, 0), turn=t, scale=0.78), On(pat, (a, b, 9), group='pat' + g))], [Slot(s_.name, s_.at, (s_.size[0] * 0.78, s_.size[1] * 0.78, 1), turn=s_.turn) for q in ((-4.2, 1.4, 58), (4.2, -1.4, 66)) for s_ in on(*q)])


@hero
def caprese_stack(h):
    ball = h.part(('curd', slab(oval(3.1, count=44), 1.0, 0.42, (0.3, 0.5), 0.6, rings=4, top=lambda x, y: 0.06 * wob(x, y, 0, 2))))
    oil = h.part(('oil', join(slab(oval(8.6, 3.2, 52, rough=0.16, seed=3), 0.16, 0.07, side=0.7, rings=4), place(slab(oval(1.2, 1.0, 24), 0.16, 0.07, side=0.7, rings=2), (9.4, -1.8, 0)), place(slab(oval(0.7, 0.6, 20), 0.14, 0.06, side=0.7, rings=2), (10.6, -0.4, 0)))))
    lean = 52
    def row(n, at):
        shells, slots = [], []
        for i in range(n):
            (x, y), turn = at(i / (n - 1))
            spin = turn
            if i % 2 == 0:
                slots.append(Slot('tomato', (x, y, 0.35), (6.0, 6.0, 0.9), turn=spin, roll=-lean))
            else:
                shells.append(On(ball, (x, y, 2.75), turn=spin, roll=-lean))
                slots.append(Slot('second', (x, y, 0.35), (4.6, 6.6, 1.0), turn=spin, roll=-lean))
                slots.append(Slot('leaf', (x - 0.3, y, 1.6), (3.4, 5.4, 0.6), turn=spin, roll=-lean))
        return shells, slots
    def lift(slots):
        # (A disc leaning on its edge: its middle stands half its width up.)
        for s in slots:
            s.at = (s.at[0], s.at[1], 2.75 if s.name != 'leaf' else 3.4)
        return slots
    s, t = row(9, lambda f: ((-7.6 + 15.2 * f, 0.5 * sin(f * 6)), 0))
    h.variant('v01', [On(oil)] + s, lift(t), turn=8)
    z = 0.15
    shells, slots = [On(oil, scale=(0.72, 1.3, 1))], []
    for i in range(4):
        slots.append(Slot('tomato', (0.25 * sin(i * 2), 0.2 * cos(i * 3), z), (6.8, 6.8, 1.0)))
        z += 1.0
        if i < 3:
            shells.append(On(ball, (0.3 * cos(i * 2.4), 0.2 * sin(i * 2), z), turn=i * 40, scale=(1.04, 1.04, 1), group=f'mozz{i}'))
            slots.append(Slot('second', (0, 0, z), (5.0, 7.4, 1.0), turn=i * 60))
            z += 1.0
    h.variant('v02', shells, slots + [Slot('leaf', (0.2, 0, z), (4, 6, 0.8), turn=40)])
    arc = lambda f: ((-7.4 * cos(pi * (0.1 + 0.8 * f)), 4.6 * sin(pi * (0.1 + 0.8 * f)) - 2.6), -60 + 120 * (1 - f) - 0)
    s, t = row(9, lambda f: ((-7.6 * cos(pi * (0.08 + 0.84 * f)), 5.6 * sin(pi * (0.08 + 0.84 * f)) - 3.0), 62 * (1 - 2 * f)))
    h.variant('v03', [On(oil, (0, -2.4, 0), scale=(0.8, 0.8, 1))] + s, lift(t))
    shells, slots = [On(oil, scale=(1.1, 1.7, 1))], []
    for i, (x, y) in enumerate(((-4.4, 2.2), (3.6, 2.8), (-0.6, -3.6))):
        slots.append(Slot('tomato', (x, y, 0.15), (6.4, 6.4, 1.0)))
        shells.append(On(ball, (x + 0.2, y - 0.1, 1.2), turn=i * 70, group=f'mozz{i}'))
        slots += [Slot('second', (x, y, 1.2), (4.6, 6.8, 1.0), turn=i * 60), Slot('tomato', (x + 0.3, y, 2.2), (5.8, 5.8, 1.0)), Slot('leaf', (x, y, 3.2), (3.2, 5.2, 0.7), turn=i * 80)]
    h.variant('v04', shells, slots)


@hero
def fruit_cheese_board(h):
    def wedge_of(r, a, hh, seed, rind='rind2', paste='cheesePaste'):
        w = sector(r, math.radians(a), 40, 0.2)
        body = slab(w, hh, 0.16, (0.3, 0.45), 0.35, rings=4, top=lambda x, y: 0.03 * wob(x, y, 0, seed))
        back = thick(8, 16, lambda u, v: (lambda t: ((r - 0.02) * sin(t), (r - 0.02) * cos(t) - r / 2, 0.06 + (hh - 0.12) * u))((v - 0.5) * math.radians(a) * 0.97), 0.34, (0.9, 0.9))
        return h.part((paste, body), (rind, back))
    brie = wedge_of(8.2, 44, 2.6, 1, 'curd', 'cheesePale')
    top = h.part(('curd', place(slab([(x * 1.01, y * 1.0) for x, y in sector(8.2, math.radians(44), 40, 0.25)], 0.3, 0.14, side=0.6, rings=3), (0, 0, 2.45))))
    hard = wedge_of(9.5, 30, 4.6, 3)
    cubes = h.part(('cheesePaste', many(5, lambda i: place(slab(oval(0.95, 0.95, 24, 8), 1.8, 0.2, (0.4, 0.5), 0.5, rings=2), (1.9 * (i % 3) - 1.6 + 0.3 * (i // 3), 1.9 * (i // 3) - 0.7, 0), turn=i * 23))))
    cracker = h.part(('biscuit', slab([(x * (1 + 0.015 * cos(i * 2.6)), y * (1 + 0.015 * cos(i * 2.6))) for i, (x, y) in enumerate(oval(2.3, 2.3, 48, 12))], 0.32, 0.12, (0.6, 0.7), 0.9, rings=4, top=lambda x, y: -0.07 * math.exp(-(((x + 1) % 1.0 - 0.5) ** 2 + ((y + 1) % 1.0 - 0.5) ** 2) / 0.01))))
    fan = lambda x, y, n=5, d=1.0, t=20: [On(cracker, (x + i * d, y - i * 0.18, 0.2 + i * 0.12), turn=t + i * 3, roll=-16) for i in range(n)]
    fruit = lambda *list_: [Slot('fruit', (x, y, 0), (w, d, 2.4)) for x, y, w, d in list_]
    h.variant('v01', [On(brie, (-4.6, 3.0, 0), turn=-70), On(top, (-4.6, 3.0, 0), turn=-70), On(hard, (4.8, 4.0, 0), turn=58)] + fan(-7.4, -5.2, 5, 1.2), fruit((2.2, -4.0, 7.4, 5.4)) + [Slot('bread', (9.6, -4.6, 0), (5.2, 7.4, 2), turn=20)])
    h.variant('v02', [On(hard, (-8.2, 1.4, 0), turn=-62), On(brie, (0.2, 2.4, 0), turn=-80), On(top, (0.2, 2.4, 0), turn=-80)] + fan(-6.4, -3.8, 5, 1.25), fruit((6.6, -2.6, 7.4, 5.2), (7.4, 3.4, 5.4, 4.0)) + [Slot('bread', (12.6, 0.2, 0), (5, 7.4, 2), turn=8)])
    slate_ = h.part(('stone', slab(oval(13.0, 8.6, 60, 10), 0.8, 0.2, (0.6, 0.8), 0.9, rings=3)))
    up = lambda shells, slots: ([On(slate_)] + [On(s.part, (s.at[0], s.at[1], s.at[2] + 0.8), turn=s.turn, roll=s.roll) for s in shells], [Slot(t.name, (t.at[0], t.at[1], 0.8), t.size, turn=t.turn) for t in slots])
    s, t = up([On(brie, (-7.0, 2.4, 0), turn=-64), On(top, (-7.0, 2.4, 0), turn=-64), On(cubes, (0.4, 3.6, 0), turn=12)] + fan(-8.6, -5.0, 4, 1.25), fruit((1.4, -3.4, 7.6, 5.0), (8.0, 3.2, 5.6, 5.0)) + [Slot('bread', (8.6, -3.6, 0), (5, 7, 2), turn=30)])
    h.variant('v03', s, t)
    h.variant('v04', [On(hard, (-6.4, 2.4, 0), turn=-58), On(cubes, (5.4, 3.6, 0), turn=-10)] + fan(0.6, -4.6, 4, 1.2, 10), fruit((-4.6, -3.8, 6.6, 4.8), (0.2, 4.6, 4.0, 4.0)) + [Slot('bread', (9.4, -1.4, 0), (5, 7, 2), turn=14)])


@hero
def muffin(h):
    flutes = lambda a: 1 + 0.032 * cos(a * 28)
    case = h.part(('case', lathe([(0, 0), (1.8, 0), (2.45, 0.05), (2.75, 1.2), (3.25, 3.5), (3.1, 3.55), (2.7, 1.5), (2.4, 0.4), (0, 0.4)], seg=112, shape=flutes, smoothly=False)))
    crack = lambda x, y, z: 0.28 * wob(x * 0.8, y * 0.8, z * 0.8, 5) - 0.34 * smooth(0.16, 0.0, abs(wob(x * 0.6, y * 0.6, 2, 8))) * smooth(3.6, 4.8, z)
    prof = [(0, 6.6), (1.2, 6.5), (2.6, 5.9), (3.7, 4.7), (3.95, 3.9), (3.4, 3.35), (3.0, 3.1), (2.5, 0.8), (2.2, 0.35), (0, 0.35)]
    cake = h.part(('muffinTop', lathe(prof, 34, 44, bump=crack, uv=lambda t, a, r, z: 0.9 if z > 3.6 else 0.35)))
    spots = lambda x, y, k=1.0: [Slot('fruit', (x, y, 5.6 * k), (5.0 * k, 5.0 * k, 1.6))]
    h.variant('v01', [On(case), On(cake)], spots(0, 0))
    h.variant('v02', [On(cake)], spots(0, 0) + [Slot('within', (x, y, z), (1.6, 1.6, 1.2)) for x, y, z in ((-1.6, 0, 3.4), (1.2, 0.1, 4.6), (0.4, -0.1, 2.2), (1.9, 0, 2.6))])
    low = h.part(('muffinTop', lathe([(0, 4.2), (2.4, 4.1), (3.3, 3.8), (3.2, 3.3), (2.9, 3.0), (2.4, 0.8), (0, 0.4)], 18, 40)))
    star = lambda t, a: 1 + 0.2 * cos(a * 5)
    path = [((2.7 * (1 - t) ** 0.75) * cos(TAU * 3.1 * t), (2.7 * (1 - t) ** 0.75) * sin(TAU * 3.1 * t), 4.5 + 4.4 * t ** 1.1) for t in np.linspace(0, 1, 60)]
    frost = h.part(('frosting', join(tube(path, lambda t: 1.05 * (1 - t) ** 0.55 + 0.08, 84, 15, section=star), place(blob(2.1, rough=0, rows=7, stretch=(1, 1, 1.1)), (0, 0, 5.4)))))

    h.variant('v03', [On(case), On(low), On(frost)], [Slot('crown', (0, 0, 8.4), (2.6, 2.6, 1.6)), Slot('fruit', (5.4, -2.2, 0), (4, 4, 1.6)), Slot('stud', (0, 0, 6.4), (5.2, 5.2, 1.6))])
    h.variant('v04', [On(p, (x, y, 0), turn=x * 30, scale=0.82) for x, y in ((-4.2, 1.4), (4.0, 1.8), (0.2, -3.6)) for p in (case, cake)], [s for x, y in ((-4.2, 1.4), (4.0, 1.8), (0.2, -3.6)) for s in spots(x, y, 0.82)])


run()
