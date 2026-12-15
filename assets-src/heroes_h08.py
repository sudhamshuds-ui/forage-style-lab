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
    def flat(outline, w, d, seed):
        base = slab(outline, 0.9, 0.35, (0.9, 0.9), 0.95, rings=8, top=lambda x, y: 0.75 * smooth(0.74, 0.92, max(abs(x) / w, abs(y) / d) if w > d * 1.05 and len(outline) % 2 else math.hypot(x / w, y / d)) + 0.1 * wob(x, y, 0, seed))
        inner = lambda k: [(x * k, y * k) for x, y in outline]
        return h.part(('pastry', base), ('red', place(slab(inner(0.82), 0.16, 0.07, side=0.7, rings=4, top=lambda x, y: 0.05 * wob(x, y, 0, seed)), (0, 0, 0.86))), ('melt', place(slab([(x * (1 + 0.05 * sin(i)), y * (1 + 0.05 * cos(i * 1.7))) for i, (x, y) in enumerate(inner(0.72))], 0.24, 0.1, (0.4, 0.4), 0.5, rings=6, top=lambda x, y: 0.12 * wob(x, y, 0, seed)), (0, 0, 0.95))))
    h.variant('v02', [On(flat(oval(12.5, 6.6, 56, 2.2, 0.05, 3), 12.5, 6.6, 3), turn=10)], [Slot('top', (x, y, 1.2), (5.6, 4.6, 1.4)) for x, y in ((-7.0, -0.6), (-2.6, 1.4), (-2.2, -2.2), (2.6, 2.2), (2.8, -1.6), (7.2, 1.0))])
    h.variant('v03', [On(flat(oval(9.6, 9.0, 56, 8), 9.6, 9.0, 5), turn=8)], [Slot('top', (x, y, 1.2), (5.2, 4.8, 1.4)) for x, y in ((-4.6, 3.8), (0.4, 4.2), (4.8, 3.6), (-4.4, -3.6), (0.2, -3.8), (4.8, -3.4))])
    big = [On(a, (-3.0, -7.0, 0), turn=14), On(b, (3.6, -6.4, 0), turn=-16)]
    h.variant('v04', [On(x.part, x.at, turn=x.turn, scale=(1.25, 1.1, 1.15)) for x in big], [Slot('top', (-4.8, 0.2, 1.1), (5.0, 6.4, 1.5), turn=14), Slot('top', (5.7, 0.8, 1.1), (5.0, 6.4, 1.5), turn=-16)])


@hero
def wrap(h):
    lumpy = lambda a: 1 + 0.03 * sin(a * 3 + 1)
    # Half a wrap standing on its end, cut on a slant, its spiral to the camera.
    slant = lambda x, y, z: (x, y, z + (y * 0.62) * smooth(3.0, 7.5, z))
    def tub(L):
        return bent(lathe([(0, 0), (2.0, 0.05), (2.75, 0.5), (2.95, 2), (2.95, L - 0.6), (2.9, L), (2.68, L), (2.6, L - 0.5), (2.5, L - 0.9), (1.2, L - 0.9), (0, L - 0.9)], 26, 36, shape=lumpy, bump=lambda x, y, z: 0.05 * wob(x, y, z * 0.6, 2)), slant)
    L = 8.6
    shell = h.part(('tortilla', tub(L)))
    paper = h.part(('paper', bent(lathe([(0, -0.1), (2.2, -0.05), (3.0, 0.45), (3.2, 2), (3.25, 4.4), (3.12, 4.45), (3.0, 2), (2.7, 0.7), (0, 0.2)], 18, 26, shape=lambda a: 1 + 0.03 * sin(a * 8)), lambda x, y, z: (x, y, z + (0.4 * sin(math.atan2(y, x) * 5) if z > 4 else 0)))))
    face = lambda s: place(slab(oval(2.66, count=36), 0.9, 0.2, (0.3, 0.7), 0.8, rings=7, top=lambda x, y: 0.2 * wob(x * 1.7, y * 1.7, 0, s)), (0, 0, L - 1.25))
    core = h.part(('core', bent(face(3), slant)))
    bed = h.part(('grains', bent(face(5), slant)))
    spiral = h.part(('tortilla', bent(thick(2, 44, lambda u, v: (lambda a, r: (r * cos(a), r * sin(a), L - 1.0 + 0.95 * u))(0.6 + 8.4 * v, 2.6 * (1 - v * 0.78)), 0.16, (0.7, 0.7)), slant)))
    pick = h.part(('wood', tube([(0, 0, 1.2), (0, 0, 3.4)], 0.1, 6, 6, smoothly=False)), ('greens', place(blob(0.42, 2, 0.05, rows=6, seg=10, stretch=(1, 1, 1.15)), (0, 0, 3.3))))
    def one(x, y, turn, extra=()):
        m = Matrix.Translation((x, y, 0)) @ Matrix.Rotation(math.radians(turn), 4, 'Z')
        tip = 31.8
        spot = lambda name, u, v, s: Slot(name, tuple(m @ Vector((u, v * cos(math.radians(tip)), L - 0.95 + v * sin(math.radians(tip))))), (s, s, 1.3), turn=turn, tip=tip)
        return [On(p, (x, y, 0), turn=turn) for p in (shell, paper, core, bed, spiral)] + [On(pick, (x, y, L - 1.2), turn=turn)], [spot('protein', -0.95, -0.7, 2.3), spot('veg', 0.95, -0.5, 2.2), spot('veg', -0.1, 1.15, 2.3), spot('cheese', 0.3, -1.5, 1.6)]
    s1, t1 = one(-3.5, 0.6, 10)
    s2, t2 = one(3.5, -0.4, -12)
    h.variant('v01', s1 + s2, t1 + t2)
    s3, t3 = one(3.6, 0.8, -10)
    lying = h.part(('tortilla', place(lathe([(0, 10.5), (1.9, 10.4), (2.75, 9.6), (2.95, 7), (2.95, 2.4), (2.6, 0.5), (1.6, 0), (0, 0)], 22, 34, shape=lumpy), tip=90)))
    h.variant('v02', s3 + [On(lying, (-4.6, 5.0, 2.95), turn=-14)], t3)
    s4, t4 = one(4.4, -1.4, -14)
    h.variant('v03', [On(lying, (-3.0, 6.6, 2.95), turn=-32), On(h.part(('paper', place(lathe([(0, 6.3), (3.05, 6.2), (3.2, 5.6), (3.25, 2.4), (2.9, 0.2), (1.8, -0.2), (0, -0.2)], 18, 26, shape=lambda a: 1 + 0.03 * sin(a * 8)), tip=90))), (-3.0, 6.6, 2.95), turn=-32)] + s4, t4)
    wheel = h.part(('tortilla', join(hoop(2.72, 1.5, 0.18, 1.5, 40, lumpy), thick(2, 44, lambda u, v: (lambda a, r: (r * cos(a), r * sin(a), 0.1 + 2.95 * u))(0.6 + 8.4 * v, 2.6 * (1 - v * 0.78)), 0.16, (0.7, 0.7)))), ('core', slab(oval(2.66, count=36), 2.8, 0.2, (0.3, 0.7), 0.8, rings=7, top=lambda x, y: 0.15 * wob(x * 1.7, y * 1.7, 0, 4))))
    spots = [(-5.8, 1.0), (0.2, 1.8), (6.0, 0.6)]
    h.variant('v04', [On(wheel, (x, y, 0), turn=x * 20) for x, y in spots] + [On(pick, (x, y, 1.4)) for x, y in spots], [Slot(n, (x + dx, y + dy, 2.75), (2.0, 2.0, 1.2)) for x, y in spots for n, dx, dy in (('protein', -0.9, -0.8), ('veg', 1.0, -0.5), ('veg', 0, 1.1), ('cheese', 0.2, -1.6))])


@hero
def kebab(h):
    stick = h.part(('wood', tube([(0, -10.6, 0), (0, 10.6, 0)], lambda t: 0.16 if t > 0.06 else 0.16 * (0.25 + 12 * t), 14, 7, ends=0.4, smoothly=False)))
    ring_ = h.part(('wood', hoop(0.55, 0, 0.12, 0.12, 14)))
    def skewer(x, y, turn, n=6, z=1.3):
        m = Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(turn), 4, 'Z')
        return [On(stick, (x, y, z), turn=turn)], [Slot('chunk', tuple(m @ Vector((0, (i - (n - 1) / 2) * 2.62 + 0.7, -1.25))), (2.6, 2.55, 2.5), turn=turn) for i in range(n)]
    def some(*list_):
        shells, slots = [], []
        for item in list_:
            a, b = skewer(*item)
            shells += a
            slots += b
        return shells, slots
    cup = h.part(('dish', vessel(2.7, 1.9, 0.3, 0.35, foot=1.8, round_=0.8, seg=36)), ('dip', level(2.35, 1.5, 0.5, 30)))
    beside = [Slot('leaf', (-8.4, 1.0, 0), (8.0, 8.0, 1)), Slot('rice', (-8.0, 1.2, 0), (8.2, 7.0, 2.6))]
    s, t = some((-2.4, 0, 14), (1.6, 0.2, -2), (5.6, 0, -16))
    h.variant('v01', s + [On(cup, (-7.4, -4.6, 0))], t + beside)
    s, t = some((-1.4, 0, 8), (2.6, 0.2, -8))
    h.variant('v02', s + [On(cup, (7.4, -3.0, 0))], t + [Slot('leaf', (-7.0, 1.0, 0), (8.0, 8.0, 1)), Slot('rice', (-6.8, 0.8, 0), (7.4, 7.0, 2.6))])
    s, t = some((0, 0, 62, 7))
    h.variant('v03', s + [On(cup, (5.4, -4.6, 0))], t + [Slot('leaf', (-4.6, 4.8, 0), (8.0, 7.0, 1)), Slot('rice', (-4.4, 4.8, 0), (8.0, 6.0, 2.4))])
    s, t = some((2.0, 0, 6, 6, 2.6), (5.2, 0, -7, 6, 1.3))
    h.variant('v04', s + [On(cup, (-7.2, -4.8, 0))], t + [Slot('leaf', (-6.0, 1.6, 0), (9.0, 9.0, 1)), Slot('rice', (-5.8, 1.4, 0), (9.4, 8.6, 3.0))])


run()
