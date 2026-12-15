"""H32 to H43: fish tacos, panna cotta, crumble; gnocchi, pierogi, baked eggs; garlic bread, cabbage rolls, pot pie; chili, lemon meringue, fajitas; tian, biryani, chicken and waffles; meatballs, lasagne, paella; poutine, scotch egg, rice pudding; fish and chips, mac and cheese, poke; spanakopita, steak and eggs, arancini; creme brulee, dosa, rosti; cottage pie, steak frites, carbonara; tomato eggs on toast, bibimbap."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_kit import *
import importlib.util as _u


def _other(name):
    """A neighbour's shapes, without running its heroes."""
    import hero_kit
    keep, run_ = list(hero_kit.HEROES), hero_kit.run
    hero_kit.run = lambda: None
    spec = _u.spec_from_file_location(name, os.path.join(os.path.dirname(os.path.abspath(__file__)), name + '.py'))
    m = _u.module_from_spec(spec)
    spec.loader.exec_module(m)
    hero_kit.HEROES[:] = keep
    hero_kit.run = run_
    return m


taco_shell = _other('heroes_h04').taco_shell
_gyoza = _other('heroes_h06').gyoza
_h25 = _other('heroes_h25')
fried_egg, rice_dome, pan, dishbox = _h25.fried_egg, _h25.rice_dome, _h25.pan, _h25.dishbox

FRUIT = lambda x, y, w=4.8, d=4.4: [Slot('fruit', (x, y, 0), (w, d, 1.8))]
PLATE = [(0, 0), (5, 0), (7.6, 0.4), (10.8, 1.5), (11.2, 1.75), (10.8, 1.85), (7.6, 0.85), (5, 0.6), (0, 0.6)]


def ramekin(r=4.5, hh=4.2):
    rib = lambda a: 1 + 0.012 * cos(a * 36)
    return straight(r * 0.94, hh, 0.35, 0.4, shape=rib, seg=108, r2=r)


@hero
def fish_tacos(h):
    soft_ = h.part(('tortilla', taco_shell()))
    crisp = lambda s: (lambda t, a: 1 + 0.14 * wob(t * 9, cos(a) * 2, sin(a) * 2, s) + 0.06 * wob(t * 24, cos(a) * 5, sin(a) * 5, s))
    strip = [h.part(('tempura', tube([(-2.9, 0, 0), (0, 0.1, 0.15), (2.9, 0, 0)], 0.82, 18, 12, section=crisp(i + 1), flat=0.85)), ('fish', place(slab(oval(0.62, 0.55, 18), 0.2, 0.08, (0.3, 0.6), 0.7, rings=2), (3.36, 0, 0.0), tip=90, turn=90))) for i in range(2)]
    def one(x, y, t, tip=0, z=0.0):
        m = Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(t), 4, 'Z') @ Matrix.Rotation(math.radians(tip), 4, 'X')
        P = lambda n, p, size: Slot(n, tuple(m @ Vector(p)), size, turn=t, tip=tip)
        return [On(soft_, (x, y, z), turn=t, tip=tip), On(strip[0], tuple(m @ Vector((-0.9, 0.1, 3.3))), turn=t + 3, tip=tip), On(strip[1], tuple(m @ Vector((1.2, -0.2, 3.9))), turn=t - 4, tip=tip)], [P('slaw', (0, 0, 3.0), (7.2, 1.8, 1.4)), P('toppings', (0, 0, 4.2), (6.8, 1.8, 1.4))]
    def several(*l):
        s, t = [], []
        for i in l:
            a, b = one(*i)
            s += a
            t += b
        return s, t
    lime = lambda x, y, z=0.0: [Slot('lime', (x, y, z), (4, 4, 2.4))]
    s, t = several((-3.6, 4.0, 10), (0.4, 0, 6), (4.0, -4.2, 3))
    h.variant('v01', s, t + lime(-5.4, -4.6))
    s, t = several((-2.6, 2.6, 14), (2.8, -2.4, 6))
    h.variant('v02', s, t + lime(-5.4, -4.0))
    tray = h.part(('steel', lathe([(0, 0), (0.6, 0), (0.95, 0), (0.98, 1.2), (1.02, 1.4), (1.01, 1.5), (0.96, 1.35), (0.93, 0.35), (0, 0.3)], seg=72, shape=boxy(11.4, 8.4, 9), smoothly=False)))
    s, t = several((-2.4, 4.6, 5, 0, 0.3), (-1.2, 0.4, 4, 0, 0.3), (0.0, -3.8, 3, 0, 0.3))
    h.variant('v03', [On(tray)] + s, t + lime(8.0, 3.0, 0.4))
    flat = h.part(('tortilla', bent(slab(oval(5.2, 5.0, 48), 0.4, 0.16, (0.6, 0.7), 0.8, rings=6, top=lambda x, y: 0.1 * wob(x, y, 0, 3)), lambda x, y, z: (x, y, z + 0.035 * max(0, abs(x) - 2) ** 2))))
    sp = [(-5.6, 0.8, 70), (5.6, -0.6, 110)]
    h.variant('v04', [x for a, b, t in sp for x in (On(flat, (a, b, 0)), On(strip[0], (a - 0.8, b + 0.2, 1.4), turn=t), On(strip[1], (a + 1.0, b, 1.4), turn=t + 8))], [z for a, b, t in sp for z in (Slot('slaw', (a, b + 0.4, 0.6), (6, 5.6, 1.4)), Slot('toppings', (a, b - 0.4, 2.2), (4.6, 4.6, 1.4)))] + lime(0, -5.8))


@hero
def panna_cotta(h):
    prof = [(0, 5.4), (1.8, 5.35), (2.9, 5.0), (3.2, 4.3), (3.7, 2.0), (4.0, 0.4), (3.8, 0), (0, 0)]
    flut = lambda a: 1 + 0.035 * cos(a * 12)
    dome = h.part(('pannacotta', lathe(prof, 26, 72, shape=flut)))
    pool_ = h.part(('coulis', join(slab(oval(7.2, 6.4, 56, rough=0.14, seed=3), 0.26, 0.12, side=0.7, rings=5), place(slab(oval(0.8, 0.7, 20), 0.2, 0.08, side=0.7, rings=2), (7.8, -2.6, 0)))))
    cap = h.part(('coulis', coat([(0, 5.45), (1.8, 5.4), (2.95, 5.05), (3.28, 4.3), (3.8, 2.0), (4.1, 0.4)], drips(2.6, 3.0, 1.4, 6), 0.14, 60, 13)))
    top = lambda x, y, z, w=3.6: [Slot('fruit', (x, y, z), (w, w, 1.6))]
    h.variant('v01', [On(pool_), On(dome, (0, 0.6, 0.1)), On(cap, (0, 0.6, 0.1))], top(0, 0.5, 5.7) + [Slot('beside', (3.8, -4.0, 0.2), (4.4, 3.2, 1.6))])
    tum = [(3.0, 0.5), (3.3, 2), (3.8, 6.6), (4.0, 8.4)]
    h.variant('v02', [On(h.part(('glass', join(lathe([(0, 0.7), (2.9, 0.7), (3.1, 0.4), (2.9, 0), (0, 0)], seg=32, smoothly=False), tumbler(tum))), ('pannacotta', layer(tum, 0.85, 5.6, 0.06, 2)), ('coulis', layer(tum, 5.5, 6.8, 0.1, 3))))], top(0, 0, 6.9, 5.0) + [Slot('beside', (6.6, -2.6, 0), (4, 4, 1.6))])
    sp = [(-5.6, 1.2), (0.2, -0.8), (6.0, 1.2)]
    h.variant('v03', [On(p, (x, y, 0), scale=0.66) for x, y in sp for p in (dome, cap)] + [On(pool_, scale=(1.15, 0.6, 0.8))], [s for x, y in sp for s in top(x, y, 3.75, 2.4)])
    h.variant('v04', [On(h.part(('pannacotta', slab(oval(6.4, 2.9, 60, 7), 3.6, 0.6, (0.4, 0.5), 0.6, rings=4)), ('coulis', join(place(slab(oval(6.1, 2.6, 60, 7), 0.4, 0.18, side=0.7, rings=4), (0, 0, 3.5)), *[tube([(x, -2.5, 3.7), (x, -3.0, 3.2), (x, -3.05, 1.6 + 0.4 * sin(x * 3))], lambda t: 0.3 + 0.12 * t, 12, 8, flat=0.8) for x in (-4.4, -1.6, 1.8, 4.6)]))), turn=12)], [Slot('fruit', (0, 0, 3.9), (8.4, 2.6, 1.6), turn=12), Slot('beside', (3.4, -4.8, 0), (5, 2.8, 1.6))])


@hero
def crumble(h):
    c = chance(4)
    def top_(a, b, n, hh=0.9, power=7):
        s = boxy(a, b, power)
        bits = []
        for i in range(n):
            f, t = math.sqrt((i + 0.5) / n) * 0.95, i * 2.4
            bits.append(place(blob(c.uniform(0.36, 0.72), i, 0.4, 1.8, rows=4, seg=7), (f * s(t) * cos(t), f * s(t) * sin(t), c.uniform(0.2, 0.6) + hh * 0.4 * (1 - f))))
        bed = lathe([(0, 0.5), (0.5, 0.45), (0.9, 0.2), (0.97, -0.1), (0.9, -0.5), (0, -0.5)], seg=56, shape=s, smoothly=False, bump=lambda x, y, z: 0.12 * wob(x * 1.8, y * 1.8, 0, 3))
        return h.part(('crumbs', join(bed, *bits)))
    syrup_ = lambda a, b, z: h.part(('fruitFill', join(lathe([(0, z), (0.6, z), (0.97, z), (0.96, z - 0.4), (0, z - 0.4)], seg=60, shape=boxy(a, b, 7), smoothly=False), *[place(blob(0.55, i, 0.1, rows=5, seg=9, stretch=(1.2, 1.0, 0.5)), (boxy(a, b, 7)(t) * 0.93 * cos(t), boxy(a, b, 7)(t) * 0.93 * sin(t), z + 0.15)) for i, t in enumerate(np.linspace(0.2, 6.0, 11))])))
    box = dishbox(h, 9.8, 6.6, 4.4)
    T = lambda x, y, z, w, d: [Slot('fruit', (x, y, z), (w, d, 1.6))]
    cr = lambda x, y, z: [Slot('cream', (x, y, z), (3.4, 3.4, 3))]
    h.variant('v01', [On(box), On(syrup_(9.0, 5.8, 3.7)), On(top_(8.6, 5.5, 70), (0, 0, 3.9))], T(-3.4, -1.4, 4.8, 6, 4) + cr(4.4, 0.4, 4.8))
    r = h.part(('dish', ramekin(4.8, 4.6)))
    small, smf = top_(4.2, 4.2, 34, 1.0, 2), h.part(('fruitFill', level(4.3, 4.0, 0.5, 40, ripple=0.1)))
    h.variant('v02', [On(p, (x, y, z), turn=x * 20) for x, y in ((-5.4, 0.8), (5.4, -0.6)) for p, z in ((r, 0), (smf, 0), (small, 4.2))], [s for x, y in ((-5.4, 0.8), (5.4, -0.6)) for s in T(x, y, 5.2, 4.4, 4.4)] + cr(0, -5.4, 0))
    scoop_ = h.part(('fruitFill', heap(5.4, 2.4, 3, 0.3, 44, 9)), ('fruitFill2', slab(oval(6.8, 5.6, 48, rough=0.16, seed=4), 0.26, 0.12, side=0.7, rings=4)))
    h.variant('v03', [On(scoop_), On(top_(4.4, 3.6, 46, 1.4, 2), (0, 0.4, 2.4))], T(-1.2, -3.6, 1.4, 6, 3) + cr(4.8, -2.0, 0.6))
    jar = [(3.5, 0.4), (3.8, 1.2), (3.85, 7.4), (3.4, 8.4), (3.45, 9.6)]
    h.variant('v04', [On(h.part(('glass', join(lathe([(0, 0.7), (3.4, 0.7), (3.6, 0.4), (3.3, 0), (0, 0)], seg=32, smoothly=False), tumbler(jar))), ('fruitFill', layer(jar, 0.85, 5.0, 0.16, 2)), ('crumbs2', layer(jar, 4.9, 6.4, 0.2, 3)))), On(top_(3.0, 3.0, 22, 0.8, 2), (0, 0, 6.7))], T(0, -0.4, 7.6, 3.6, 3.6) + cr(6.6, -1.6, 0))


@hero
def gnocchi(h):
    def piece(seed):
        ridge = lambda t, a: 1 + 0.09 * max(0, cos(t * 26)) * smooth(-0.2, 0.5, sin(a)) + 0.04 * wob(t * 4, cos(a), sin(a), seed)
        return h.part(('gnocco', pressed(tube([(0, -1.45, 0.82), (0, 0, 0.88), (0, 1.45, 0.82)], lambda t: 1.0, 20, 14, section=ridge, ends=0.8), 0.1)), ('sear', place(slab(oval(0.62, 1.05, 24), 0.12, 0.05, (0.5, 0.7), 0.6, rings=2), (0.1, 0, 1.72))))
    g = [piece(1), piece(4)]
    c = chance(3)
    def pile(n, rx, ry, z, hh, x0=0, y0=0):
        out = []
        for i in range(n):
            f, a = math.sqrt((i + 0.5) / n), i * 2.4
            out.append(On(g[i % 2], (x0 + rx * f * cos(a), y0 + ry * f * sin(a), z + hh * (1 - f * f)), turn=c.uniform(0, 180), tip=c.uniform(-8, 8)))
        return out
    tops = lambda z, w, d, y=0: [Slot('leaf', (-1.4, y + 0.8, z), (w, d, 1.2)), Slot('veg', (1.6, y - 1.0, z), (w * 0.8, d * 0.8, 1.4)), Slot('crumble', (0, y, z + 0.4), (w, d, 1.2))]
    h.variant('v01', [On(pan(h, 11.4, 3.6)), On(h.part(('sauce', level(10.4, 1.7, 0.6, 52, ripple=0.08))))] + pile(30, 9.0, 8.8, 1.3, 1.0), tops(3.2, 10, 8.6))
    pool_ = h.part(('sauce', slab(oval(8.0, 6.6, 54, rough=0.12, seed=2), 0.3, 0.14, side=0.8, rings=6)))
    h.variant('v02', [On(pool_)] + pile(22, 6.2, 5.0, 0.1, 2.2), tops(3.0, 7, 5.8))
    melt = h.part(('gratin', bent(slab([(x * 1.0, y) for x, y in oval(8.4, 5.2, 56, 6, 0.04, 3)], 0.4, 0.18, (0.4, 0.8), 0.6, rings=9, top=lambda x, y: 0.4 * abs(sin(x * 1.3 + 0.4) * sin(y * 1.4)) + 0.1 * wob(x, y, 0, 3)), lambda x, y, z: (x, y, z))))
    h.variant('v03', [On(dishbox(h, 9.8, 6.6, 4.2)), On(h.part(('sauce', lathe([(0, 2.4), (0.6, 2.4), (0.97, 2.4), (0.96, 1.6), (0, 1.6)], seg=60, shape=boxy(9.0, 5.8, 7), smoothly=False)))) ] + pile(20, 7.6, 4.4, 1.9, 0.5) + [On(melt, (0, 0, 3.0), scale=(0.72, 0.72, 1))], tops(3.9, 9, 6))
    bowl_ = h.part(('dish', lathe([(0, 0), (5, 0), (6.4, 0.9), (8.4, 3.0), (10.4, 4.0), (10.6, 4.25), (10.3, 4.3), (8.2, 3.5), (6.8, 1.6), (4, 0.8), (0, 0.8)], 26, 56)), ('sauce', level(7.7, 2.5, 0.6)))
    h.variant('v04', [On(bowl_)] + pile(20, 6.0, 5.8, 1.9, 1.2), tops(3.8, 7.4, 6.6))


@hero
def pierogi(h):
    def one(seed, closed=True):
        m = rounded([(-3.5, -1.5), (3.5, -1.5)] + [(3.5 * cos(a), 3.4 * sin(a) - 1.5) for a in np.linspace(0.14, pi - 0.14, 12)], 0.5, 56)
        body = slab(m, 0.55, 0.22, (0.4, 0.7), 0.8, rings=9, top=lambda x, y: 1.5 * smooth(1.0, 0.4, math.hypot(x / 3.4, (y + 0.1) / 2.0)) + 0.04 * wob(x * 2, y * 2, 0, seed))
        crimps = many(13, lambda i: (lambda a: place(blob(0.36, i, 0.06, rows=4, seg=7, stretch=(0.7, 1.4, 0.8)), (3.35 * cos(a), 3.2 * sin(a) - 1.45, 0.42), turn=math.degrees(a) - 90))(0.12 + (pi - 0.24) * i / 12))
        return join(body, crimps)
    sear_ = ('sear', place(bent(slab(oval(1.7, 0.9, 32, rough=0.14, seed=3), 0.12, 0.05, (0.5, 0.8), 0.5, rings=4), lambda x, y, z: (x, y, z - 0.12 * x * x - 0.3 * y * y)), (0, 0, 2.06)))
    a = h.part(('dough', one(1)), sear_)
    b = h.part(('dough', one(4)))
    cut_ = h.part(('dough', bent(one(2), lambda x, y, z: (max(x, 0.1) if x > 0.1 else 0.1 + (x - 0.1) * 0.02, y, z))), ('core', place(slab(oval(1.25, 0.72, 28), 0.4, 0.16, (0.3, 0.6), 0.7, rings=4, top=lambda x, y: 0.14 * wob(x * 3, y * 3, 0, 3)), (0.28, -0.2, 1.15), tip=90, turn=-90)))
    tops = lambda z=1.4: [Slot('onion', (0, 0.4, z), (8, 5.6, 1.2)), Slot('spill', (0.6, -0.4, z), (8, 5.6, 1.2))]
    cr = lambda x, y, z=0.0: [Slot('cream', (x, y, z), (3.4, 3.4, 3))]
    h.variant('v01', [On(a, (-4.6, 2.2, 0), turn=20), On(a, (1.2, 3.0, 0), turn=-8), On(a, (-2.6, -2.2, 0), turn=-20), On(a, (4.2, -1.2, 0), turn=26), On(a, (0.0, 0.8, 1.5), turn=8)], tops(2.2) + cr(7.4, -4.4))
    h.variant('v02', [On(pan(h, 11.4, 3.4))] + [On(a, (6.0 * cos(t), 5.8 * sin(t), 0.5), turn=math.degrees(t) - 90) for t in np.linspace(0.3, 0.3 + TAU, 7)[:-1]] + [On(a, (0, 0, 0.5), turn=10)], tops(2.2) + cr(2.6, 1.4, 2.2))
    h.variant('v03', [On(a, (-4.4, 2.4, 0), turn=14), On(a, (2.0, 3.0, 0), turn=-10), On(cut_, (-2.6, -3.0, 0), turn=76), On(cut_, (2.6, -2.8, 0), turn=100)], [Slot('onion', (-0.6, 2.6, 1.6), (8, 4, 1.2)), Slot('spill', (0, -6.0, 0), (5.4, 2.8, 1.4))] + cr(7.6, -1.4))
    bowl_ = h.part(('dish', bowl(8.8, 4.4, 4.2)), ('broth', level(7.8, 2.4, 0.6, ripple=0.04)))
    h.variant('v04', [On(bowl_)] + [On(b, (x, y, 1.9), turn=t) for x, y, t in ((-3.8, 2.0, 20), (3.6, 2.4, -20), (-2.8, -3.0, -14), (3.4, -2.6, 24))] + [On(b, (0, 0.2, 3.1), turn=4)], tops(4.0) + cr(3.8, -0.6, 4.2))


@hero
def baked_eggs(h):
    egg = h.part(*fried_egg(3.6, 4))
    def pot(r=5.0, hh=4.4, role='dish'):
        return h.part((role, ramekin(r, hh)), ('cream', level(r * 0.89, hh - 0.9, 0.5, 42, ripple=0.08)))
    bub = lambda r: h.part(('gratin', many(14, lambda i: (lambda f, a: place(blob(0.3 + 0.16 * (i % 3), i, 0.3, rows=4, seg=7, stretch=(1.2, 1.0, 0.5)), (r * cos(a), r * sin(a), 0.1)))(1, i * TAU / 14))))
    p = pot()
    base = lambda x, y, z, w: [Slot('base', (x, y, z), (w, w, 1.2)), Slot('cheese', (x, y - 0.2, z + 0.6), (w * 0.9, w * 0.8, 1))]
    set_ = lambda x, y, k='', s=1.0: [On(p, (x, y, 0), scale=s), On(bub(4.0), (x, y, 3.5 * s), scale=s), On(egg, (x, y, 5), scale=s * 1.0, group='egg' + k)]
    soldier = h.part(*bread(rounded([(-1.0, -4.0), (1.0, -4.0), (1.0, 4.0), (-1.0, 4.0)], 0.3, 34), 1.3, toasted=0.4))
    h.variant('v01', set_(0, 0), base(0, 0, 3.5, 8.0))
    h.variant('v02', set_(-5.8, 0.6, '', 0.92) + set_(5.8, -0.6, '2', 0.92), base(-5.8, 0.6, 3.2, 7.2) + base(5.8, -0.6, 3.2, 7.2))
    h.variant('v03', [On(pan(h, 9.8, 3.6)), On(h.part(('cream', level(8.8, 1.8, 0.6, 48, ripple=0.1)))), On(egg, (-3.4, 1.6, 5), group='egg'), On(egg, (3.6, -0.6, 5), turn=70, group='egg2')], base(0, 0.4, 1.8, 14))
    coc = h.part(('pot', join(straight(5.6, 4.8, 0.55, 0.6, r2=6.0, seg=48), *[place(slab(oval(1.2, 1.5, 24, 4), 0.6, 0.25, side=0.8, rings=2), (s * 6.4, 0, 3.6)) for s in (1, -1)])), ('cream', level(5.3, 3.9, 0.5, 44, ripple=0.08)))
    lid = h.part(('pot', lathe([(0, 2.3), (0.7, 2.2), (0.8, 1.7), (0.45, 1.4), (2.8, 1.2), (5.4, 0.7), (6.0, 0.2), (5.6, 0), (0, 0.1)], 20, 44)))
    h.variant('v04', [On(coc), On(bub(4.6), (0, 0, 3.9)), On(egg, (0, 0, 6), scale=1.1, group='egg'), On(lid, (10.2, 3.2, 3.0), roll=52)], base(0, 0, 3.9, 9))


@hero
def garlic_bread(h):
    half_ = lambda L: 1
    def loaf(L, seed):
        s = lambda a: 1 / (abs(cos(a) / 3.2) ** 3 + abs(sin(a) / L) ** 3) ** (1 / 3)
        return (('loaf', lathe([(0, 2.0), (0.8, 2.0), (0.97, 1.8), (1.0, 1.3), (0.9, 0.5), (0.6, 0), (0, 0)], 20, 64, shape=s, bump=lambda x, y, z: 0.05 * wob(x, y, z, seed))),
                ('breadCut', lathe([(0, 2.22), (0.6, 2.2), (0.9, 2.12), (0.95, 1.95), (0.8, 1.8), (0, 1.8)], 14, 64, shape=s, bump=lambda x, y, z: 0.08 * wob(x * 2, y * 2, 0, seed))))
    def butter(L, seed, role='garlicButter'):
        s = lambda a: 1 / (abs(cos(a) / 2.6) ** 3 + abs(sin(a) / (L * 0.94)) ** 3) ** (1 / 3) * (1 + 0.06 * sin(a * 9 + seed))
        return (role, lathe([(0, 2.5), (0.5, 2.48), (0.9, 2.36), (1.0, 2.2), (0.9, 2.05), (0, 2.05)], 12, 72, shape=s, bump=lambda x, y, z: 0.07 * wob(x * 1.6, y * 1.6, 0, seed)))
    c = chance(4)
    bits = lambda L, n=36: ('greens', many(n, lambda i: place(blob(c.uniform(0.12, 0.2), i, 0.3, rows=3, seg=6, stretch=(1.3, 0.8, 0.5)), (c.uniform(-2, 2), c.uniform(-L * 0.85, L * 0.85), 2.52), turn=c.uniform(0, 180))))
    A = h.part(*loaf(10.6, 2), butter(10.6, 2), bits(10.6))
    M = h.part(butter(10.2, 5, 'melt'))
    cuts = h.part(('pastryDark', many(7, lambda i: bar(-2.5, -7.8 + i * 2.6, 2.5, -7.4 + i * 2.6, 0.16, 0.06))))
    g = lambda x, y, z, t, d=16: [Slot('garlic', (x, y, z), (4, d, 1), turn=t), Slot('extra', (x, y, z), (4, d, 1), turn=t)]
    h.variant('v01', [On(A, (-3.4, 0.8, 0), turn=62), On(M, (-3.4, 0.8, 0.12), turn=62), On(A, (2.4, -5.4, 0), turn=62), On(M, (2.4, -5.4, 0.12), turn=62)], g(-3.4, 0.8, 2.5, 62) + g(2.4, -5.4, 2.5, 62))
    line = oval(2.8, 4.4, 46, 2.6, 0.03, 2)
    sl = h.part(*bread(line, 1.4, toasted=0.4), ('garlicButter', place(slab([(x * 0.84, y * 0.88) for x, y in line], 0.2, 0.09, side=0.6, rings=4, top=lambda x, y: 0.06 * wob(x * 2, y * 2, 0, 3)), (0, 0, 1.42))), ('greens', many(14, lambda i: place(blob(0.16, i, 0.3, rows=3, seg=6, stretch=(1.3, 0.8, 0.5)), (1.8 * math.sqrt(i / 14) * cos(i * 2.4), 3.2 * math.sqrt(i / 14) * sin(i * 2.4), 1.66), turn=i * 40))))
    ms = h.part(('melt', place(slab([(x * 0.9 * (1 + 0.05 * sin(i)), y * 0.9) for i, (x, y) in enumerate(line)], 0.26, 0.11, (0.4, 0.4), 0.5, rings=5, top=lambda x, y: 0.08 * wob(x * 2, y * 2, 0, 5)), (0, 0, 1.5))))
    five = [(-6.4, 2.6, 16), (0, 3.4, 4), (6.4, 2.6, -12), (-3.4, -5.4, 10), (3.4, -5.6, -6)]
    h.variant('v02', [On(p, (x, y, 0), turn=t) for x, y, t in five for p in (sl, ms)], [s for x, y, t in five for s in g(x, y, 1.7, t, 6)])
    h.variant('v03', [On(A, (0, 0, 0), turn=66), On(M, (0, 0, 0.12), turn=66), On(cuts, (0, 0, 2.5), turn=66), On(sl, (3.4, -6.0, 0), turn=20), On(ms, (3.4, -6.0, 0), turn=20)], g(0, 0, 2.5, 66) + g(3.4, -6.0, 1.7, 20, 6))
    board = h.part(('wood', slab(oval(13.4, 6.4, 60, 8), 1.2, 0.35, (0.6, 0.7), 0.8, rings=4)))
    four = [(-8.4, 0.2, 8), (-2.8, 0, 2), (2.8, 0.2, -3), (8.4, 0, -9)]
    h.variant('v04', [On(board)] + [On(p, (x, y, 1.2), turn=t) for x, y, t in four for p in (sl, ms)], [s for x, y, t in four for s in g(x, y, 2.9, t, 6)])


@hero
def cabbage_rolls(h):
    veiny = lambda s: (lambda t, a: 1 + 0.05 * max(0, cos(a * 1 - 1.5 + t)) ** 10 + 0.035 * wob(t * 5, cos(a) * 2, sin(a) * 2, s) + 0.025 * cos(a * 7 + t * 9))
    def roll(seed):
        body = tube([(-4.3, 0, 2.0), (0, 0, 2.1), (4.3, 0, 2.0)], lambda t: 2.05 * (1 - 0.12 * (2 * t - 1) ** 4), 24, 24, section=veiny(seed), ends=0.8)
        flap = thick(5, 12, lambda u, v: (lambda x, a: (x, 2.2 * cos(a), 2.08 + 2.2 * sin(a)))((v - 0.5) * 6.6 * (1 - 0.35 * u), 0.5 + u * 1.5 + 0.06 * sin(v * 14)), 0.16, (0.6, 0.8))
        return h.part(('leafWrap', pressed(join(body, flap), 0.08)))
    a, b = roll(1), roll(4)
    cut_ = h.part(('leafWrap', pressed(place(lathe([(0, 4.6), (1.2, 4.5), (2.0, 3.6), (2.15, 1.0), (2.1, 0.05), (1.9, 0), (1.8, 0.6), (0, 0.6)], 22, 32, shape=lambda t: 1 + 0.03 * cos(t * 5)), (0, 0, 2.1), tip=-90), 0.06)), ('core', place(slab(oval(1.84, count=34), 0.5, 0.16, (0.3, 0.6), 0.8, rings=6, top=lambda x, y: 0.16 * wob(x * 3, y * 3, 0, 3)), (0, 0.5, 2.1), tip=90)))
    grains_ = h.part(('grains', place(many(26, lambda i: place(tube([(-0.28, 0, 0), (0.28, 0, 0)], 0.13, 3, 5), (1.6 * math.sqrt(i / 26) * cos(i * 2.4), 1.6 * math.sqrt(i / 26) * sin(i * 2.4), 0.62), turn=i * 50)), (0, 0.5, 2.1), tip=90)))
    pool_ = lambda rx, ry, s=2: h.part(('red', slab(oval(rx, ry, 54, rough=0.12, seed=s), 0.32, 0.14, side=0.8, rings=6)))
    over = h.part(('red2', bent(slab(oval(2.8, 2.2, 40, rough=0.18, seed=5), 0.3, 0.13, side=0.7, rings=6), lambda x, y, z: (x, y, z - 0.26 * y * y))))
    melt = h.part(('melt', bent(slab(oval(2.2, 1.6, 36, rough=0.2, seed=8), 0.24, 0.1, (0.4, 0.4), 0.5, rings=5), lambda x, y, z: (x, y, z - 0.26 * y * y))))
    dress = lambda x, y, t, z=0.0: [On(over, (x, y, z + 4.08), turn=t), On(melt, (x, y, z + 4.32), turn=t)]
    f = lambda x, y, t: [Slot('filling', tuple(Matrix.Translation((x, y, 2.1)) @ Matrix.Rotation(math.radians(t), 4, 'Z') @ Vector((u, 0.05, v))), (1.4, 1.4, 0.8), turn=t, tip=90) for u, v in ((-0.7, 0.4), (0.75, 0.2), (0, -0.8))]
    p = pool_(8.4, 6.6)
    h.variant('v01', [On(p), On(a, (-2.0, 3.0, 0.15), turn=8), On(b, (0.4, -0.8, 0.15), turn=4), On(cut_, (4.6, -5.4, 0.15), turn=-16), On(grains_, (4.6, -5.4, 0.15), turn=-16)] + dress(-2.0, 3.0, 8, 0.15) + dress(0.4, -0.8, 4, 0.15), f(4.6, -5.4, -16))
    h.variant('v02', [On(p), On(cut_, (-3.6, -2.2, 0.15), turn=14), On(grains_, (-3.6, -2.2, 0.15), turn=14), On(cut_, (2.8, -2.4, 0.15), turn=-10), On(grains_, (2.8, -2.4, 0.15), turn=-10), On(a, (0, 4.4, 0.15), turn=4)] + dress(0, 4.4, 4, 0.15), f(-3.6, -2.2, 14) + f(2.8, -2.4, -10))
    h.variant('v03', [On(dishbox(h, 10.2, 7.4, 4.0)), On(h.part(('red', lathe([(0, 1.6), (0.6, 1.6), (0.97, 1.6), (0.96, 0.8), (0, 0.8)], seg=60, shape=boxy(9.4, 6.6, 7), smoothly=False))))] + [On((a, b)[(i + j) % 2], (-4.5 + i * 9.0, -3.9 + j * 4.2 - 0.2, 0.6), turn=0, scale=0.94) for i in range(2) for j in range(3)] + [x for i in range(2) for j in range(3) for x in dress(-4.5 + i * 9.0, -4.1 + j * 4.2, 0, 0.45)], [Slot('spill', (0, 0, 4.4), (14, 10, 1.2))])
    h.variant('v04', [On(pool_(6.6, 5.0, 6)), On(a, (0, 0.4, 0.15), turn=10, scale=1.2), On(over, (0, 0.4, 5.05), turn=10, scale=1.2), On(melt, (0, 0.4, 5.3), turn=10, scale=1.2)], [Slot('spill', (0.2, -3.8, 0.3), (6, 2.6, 1.4))])


@hero
def pot_pie(h):
    crimp = lambda r, z, n=30: many(n, lambda i: place(blob(0.62, i, 0.06, rows=5, seg=8, stretch=(0.75, 1.15, 0.7)), (r * cos(i * TAU / n), r * sin(i * TAU / n), z), turn=i * 360 / n + 30))
    domed = lambda x, y, z: 0.1 * wob(x * 1.0, y * 1.0, z, 3)
    vents = many(5, lambda i: place(blob(0.5, i, 0.05, rows=4, seg=8, stretch=(0.3, 2.0, 0.22)), (2.2 * cos(i * TAU / 5 + 0.3), 2.2 * sin(i * TAU / 5 + 0.3), 6.42), turn=i * 72 + 17 - 90))
    tin = h.part(('dish', straight(7.0, 4.2, 0.4, 0.45, r2=8.2, seg=56)))
    lid = h.part(('pastry', join(lathe([(0, 6.4), (3, 6.25), (6, 5.5), (7.9, 4.5), (8.3, 4.0), (7.6, 3.6), (0, 3.6)], 24, 52, bump=domed), crimp(7.95, 4.3))), ('pastryDark', vents))
    h.variant('v01', [On(tin), On(lid)], [Slot('spill', (0, -11.2, 0), (6, 2.4, 1.4))])
    def open_(part):
        # A wedge taken out at the front: what is in it pulled back from the gap.
        p, f, u = part
        out, half = [], math.radians(33)
        for x, y, z in p:
            r, a = math.hypot(x, y), math.atan2(x, -y)
            if abs(a) < half and r > 0.01:
                a = math.copysign(half + (abs(a) - half) * 0.02, a if a else 1)
            out.append((r * sin(a), -r * cos(a), z))
        return out, f, u
    inner = h.part(('core', open_(lathe([(0, 3.5), (3, 3.5), (6.6, 3.5), (6.9, 3.2), (6.2, 0.5), (0, 0.5)], 18, 66, smoothly=False))))
    lid2 = h.part(('pastry', open_(lathe([(0, 6.4), (3, 6.25), (6, 5.5), (7.9, 4.5), (8.3, 4.0), (7.6, 3.6), (0, 3.6)], 24, 80, bump=domed))))
    R, A = 8.0, math.radians(62)
    w = sector(R, A, 44, 0.3)
    slice_ = h.part(('core', slab(w, 3.2, 0.25, (0.4, 0.5), 0.5, rings=5, top=lambda x, y: 0.1 * wob(x * 2, y * 2, 0, 3))), ('pastry', join(place(slab([(x * 1.03, y * 1.03) for x, y in w], 0.8, 0.35, (0.85, 0.9), 0.95, rings=7, top=lambda x, y: 1.4 * smooth(4, -3, y) + 0.1 * wob(x, y, 0, 2), bottom=lambda x, y: 1.2 * smooth(4, -3, y)), (0, 0, 3.1)))))
    puddle = h.part(('sauce', slab(oval(4.6, 3.0, 44, rough=0.16, seed=4), 0.26, 0.12, side=0.8, rings=4)))
    at = [Slot('inside', (u, -3.6, 3.5), (2.2, 2.2, 1.2)) for u in (-1.0, 1.0)]
    h.variant('v02', [On(tin), On(inner), On(lid2), On(puddle, (9.4, -8.4, 0)), On(slice_, (9.2, -7.6, 0.1), turn=-64)], [Slot('spill', (6.0, -10.4, 0.1), (4.6, 3.0, 1.4))])
    r = h.part(('dish', ramekin(5.4, 4.8)), ('pastry', join(lathe([(0, 7.6), (2.2, 7.4), (4.4, 6.5), (5.7, 5.1), (5.9, 4.5), (5.2, 4.2), (0, 4.2)], 22, 44, bump=domed), crimp(5.6, 4.8, 24))), ('pastryDark', place(vents, (0, 0, 1.0), scale=(0.9, 0.9, 1))))
    h.variant('v03', [On(r)], [Slot('spill', (6.8, -4.2, 0), (4.4, 4.0, 1.6))])
    h.variant('v04', [On(r, (-6.2, 1.0, 0), scale=0.94), On(r, (6.0, -0.6, 0), turn=40, scale=0.94)], [Slot('spill', (0, -6.2, 0), (5, 3.0, 1.6))])


@hero
def chili_bowl(h):
    Z = 5.0
    bean = lambda r, n, z: many(n, lambda i: place(blob(0.55, i, 0.08, rows=5, seg=8, stretch=(0.8, 1.35, 0.6)), (r * math.sqrt((i + 0.4) / n) * cos(i * 2.4), r * math.sqrt((i + 0.4) / n) * sin(i * 2.4), z), turn=i * 67))
    chunky = lambda r, z, n: h.part(('red', join(level(r, z, 0.6, 48, dome=0.5, ripple=0.3, seed=3))), ('bean', bean(r * 0.86, n, z + 0.3)))
    T = lambda z, k=1.0, x=0, y=0: [Slot('meat', (x, y, z), (9 * k, 8.6 * k, 1.6)), Slot('veg', (x + 0.6, y - 1.6 * k, z + 0.1), (8 * k, 6 * k, 1.4)), Slot('top', (x - 0.6 * k, y + 0.6 * k, z + 1.0), (5.4 * k, 5.0 * k, 2.2))]
    h.variant('v01', [On(h.part(('dish', bowl(9.0, 6.4, 4.2)))), On(chunky(8.0, Z, 20))], T(Z + 0.2))
    crusty = lambda x, y, z: 0.12 * wob(x * 0.7, y * 0.7, z * 0.7, 3)
    loaf = h.part(('loaf', lathe([(0, 0), (5, 0), (8.2, 1.2), (9.3, 3.8), (8.4, 6.4), (7.2, 7.3), (6.9, 7.2), (6.5, 6.2), (6.2, 4.6), (0, 4.4)], 24, 44, bump=crusty)), ('breadCut', hoop(6.85, 7.05, 0.5, 0.42)))
    lid = h.part(('loaf', lathe([(0, 2.6), (3, 2.4), (5.6, 1.4), (6.3, 0.4), (5.8, 0), (0, 0.1)], 18, 44, bump=crusty)), ('breadCut', place(slab(oval(5.6, count=40), 0.24, 0.1, (0.25, 0.6), 0.7, rings=3), (0, 0, -0.1))))
    h.variant('v02', [On(loaf), On(chunky(6.4, 6.2, 14)), On(lid, (9.8, 3.0, 3.6), turn=-10, roll=56)], T(6.4, 0.75))
    h.variant('v03', [On(pan(h, 10.6, 4.0)), On(chunky(9.6, 2.6, 24))], T(2.8, 1.1))
    mug = h.part(('pot', join(straight(5.0, 7.4, 0.5, 0.5, r2=5.6, seg=44), tube([(5.2, 0, 6.2), (7.6, 0, 6.0), (8.0, 0, 4.0), (7.0, 0, 2.2), (5.1, 0, 2.0)], 0.5, 22, 9))))
    h.variant('v04', [On(mug), On(chunky(5.0, 6.3, 10))], T(6.5, 0.6))


@hero
def lemon_meringue(h):
    R, A = 11.0, math.radians(46)
    w = lambda r, c=0.3: sector(r, A, 44, c)
    flutes = lambda v: 0.28 * sin(v * 36)
    wall = thick(8, 34, lambda u, v: (lambda a, o: ((R - 0.45 + o) * sin(a), (R - 0.45 + o) * cos(a) - R / 2, 0.15 + 3.4 * u))((v - 0.5) * A * 0.985, 0.35 * u + (0.5 + flutes(v)) * smooth(0.72, 1, u)), 0.7, (0.9, 1.0))
    crust = h.part(('pastry', join(slab(w(R - 0.35, 0.2), 0.6, 0.22, (0.9, 0.95), 0.6, rings=2), wall)))
    curd = h.part(('lemonCurd', place(slab(w(R - 0.85), 2.5, 0.2, (0.4, 0.5), 0.5, rings=4), (0, 0, 0.5))))
    def peak(r, hh, seed):
        s = chance(seed)
        lean = s.uniform(-0.5, 0.5)
        body = bent(lathe([(0, hh), (0.12 * r, hh * 0.92), (0.34 * r, hh * 0.66), (0.8 * r, hh * 0.34), (1.0 * r, hh * 0.12), (0.95 * r, 0), (0, 0)], 14, 16, bump=lambda x, y, z: 0.06 * wob(x * 2, y * 2, z * 2, seed)), lambda x, y, z: (x + lean * (z / hh) ** 3, y + 0.2 * (z / hh) ** 3, z))
        tip = bent(lathe([(0, hh * 1.015), (0.15 * r, hh * 0.93), (0.36 * r, hh * 0.69), (0.3 * r, hh * 0.66), (0, hh * 0.7)], 8, 14), lambda x, y, z: (x + lean * (z / hh) ** 3, y + 0.2 * (z / hh) ** 3, z))
        return body, tip
    peaks_ = []
    for i in range(3):
        b_, t_ = peak(1.2, 2.7 + 0.3 * i, i + 1)
        peaks_.append(h.part(('meringue', b_), ('toasted', t_)))
    def field(inside_, n, z, step=1.75, dx=0, dy=0):
        out = []
        for i in range(-n, n + 1):
            for j in range(-n, n + 1):
                x, y = (i + 0.5 * (j % 2)) * step, j * step * 0.87
                if inside_(x, y):
                    k = len(out)
                    out.append(On(peaks_[k % 3], (x + dx, y + dy, z), turn=k * 67))
        return out
    inw = lambda x, y: inside((x, y), w(R - 1.1))
    cloud = h.part(('meringue', place(slab(w(R - 0.75), 1.2, 0.45, side=0.6, rings=3), (0, 0, 2.9))))
    C = lambda x, y: [Slot('citrus', (x, y, 0), (4.4, 4.4, 2))]
    h.variant('v01', [On(crust), On(curd), On(cloud)] + field(inw, 5, 3.6), C(4.4, -3.6), turn=-58)
    ring = fluted(18, 0.02)
    tart = h.part(('pastry', lathe([(0, 0), (2.6, 0), (4.5, 0), (4.6, 0.2), (5.0, 1.6), (5.1, 2.1), (4.8, 2.2), (4.6, 1.6), (4.4, 0.7), (0, 0.6)], seg=72, shape=ring, smoothly=False)), ('lemonCurd', level(4.55, 1.95, 0.6, 36)))
    inr = lambda q: (lambda x, y: math.hypot(x, y) < q)
    h.variant('v02', [On(tart, (x, y, 0)) for x, y in ((-5.6, 0.8), (5.4, -0.4))] + field(inr(3.4), 3, 1.9, 1.6, -5.6, 0.8) + field(inr(3.4), 3, 1.9, 1.6, 5.4, -0.4), C(0, -5.6))
    whole = h.part(('pastry', lathe([(0, 0), (5, 0), (8.2, 0), (8.6, 0.3), (9.3, 2.8), (9.6, 3.4), (9.2, 3.5), (8.8, 2.8), (8.3, 0.8), (0, 0.6)], seg=120, shape=fluted(34, 0.018), smoothly=False)), ('lemonCurd', level(8.7, 3.1, 0.6, 48)))
    h.variant('v03', [On(whole)] + field(inr(7.2), 5, 3.0, 2.0), C(0, -11.2))
    jar = [(3.4, 0.4), (3.7, 1.2), (3.75, 7.0), (3.4, 8.0), (3.45, 8.8)]
    h.variant('v04', [On(h.part(('glass', join(lathe([(0, 0.7), (3.3, 0.7), (3.5, 0.4), (3.2, 0), (0, 0)], seg=32, smoothly=False), tumbler(jar))), ('biscuit', layer(jar, 0.85, 2.4, 0.12, 2)), ('lemonCurd', layer(jar, 2.3, 5.8, 0.12, 3)), ('meringue2', layer(jar, 5.7, 7.6, 0.12, 4)))), *field(inr(2.3), 2, 7.4, 1.5)], C(6.6, -2.4))


@hero
def fajitas(h):
    plank = h.part(('wood', join(slab(oval(12.4, 7.6, 60, 5), 1.2, 0.35, (0.6, 0.7), 0.8, rings=4))))
    sizzle = h.part(('iron', lathe([(0, 0), (0.6, 0), (0.92, 0.05), (1.0, 1.2), (1.02, 1.45), (0.98, 1.5), (0.9, 0.5), (0, 0.45)], seg=64, shape=lambda a: 1 / math.hypot(cos(a) / 10.6, sin(a) / 6.2), smoothly=False)))
    fold = h.part(('tortilla', bent(thick(10, 18, lambda u, v: (lambda r, t: (r * cos(t), r * sin(t) * 0.5, 0.3 + 0.25 * sin(t * 2) * u))(0.2 + 4.6 * u, pi * v), 0.3, (0.6, 0.8)), lambda x, y, z: (x, y, z))))
    stack = lambda x, y, z, t: [On(fold, (x + i * 0.5, y - i * 0.9, z + i * 0.34), turn=t + i * 4) for i in range(4)]
    strips = lambda z, w, d, x=0, y=0: [Slot('veg', (x, y, z), (w, d, 1.8)), Slot('meat', (x - 0.4, y + 0.2, z + 0.8), (w * 0.72, d * 0.8, 2.2), turn=0)]
    side = lambda x, y, z=0.0: [Slot('side', (x, y, z), (4.6, 4.4, 2))]
    h.variant('v01', [On(plank), On(sizzle, (0, 0, 1.2))] + stack(0.6, -10.6, 0, 0), strips(1.8, 16, 8.4) + side(9.2, -9.4))
    big = h.part(('stone', slab(oval(14.4, 9.0, 64, 5), 0.9, 0.3, (0.6, 0.7), 0.8, rings=4)))
    h.variant('v02', [On(big)] + stack(8.0, 2.6, 0.9, -20), strips(1.0, 13, 11, -4.0, 0) + side(8.6, -4.4, 0.9))
    flat = h.part(('tortilla', bent(slab(oval(7.4, 6.8, 52), 0.4, 0.16, (0.6, 0.7), 0.8, rings=7, top=lambda x, y: 0.1 * wob(x, y, 0, 3)), lambda x, y, z: (x, y, z + 0.06 * max(0, abs(x) - 2.6) ** 2))))
    h.variant('v03', [On(flat, turn=14)], strips(0.6, 7.2, 9.6) + side(8.8, -4.4))
    tray = h.part(('iron', lathe([(0, 0), (0.6, 0), (0.95, 0), (0.98, 1.4), (1.02, 1.6), (1.01, 1.7), (0.96, 1.55), (0.93, 0.35), (0, 0.3)], seg=72, shape=boxy(13.6, 8.8, 9), smoothly=False)))
    h.variant('v04', [On(tray)] + stack(8.4, 2.8, 0.4, -24), strips(0.5, 13, 11, -4.4, 0) + side(8.6, -3.8, 0.5))


@hero
def ratatouille(h):
    # The rounds stand leaning on each other, so the slots do too.
    lean = 58
    def ring_of(n, R, z, name='spiral', size=4.6, phase=0.0, ry=1.0):
        out = []
        for i in range(n):
            a = TAU * i / n + phase
            x, y = R * cos(a), R * ry * sin(a)
            t = math.degrees(math.atan2(R * ry * cos(a), -R * sin(a)))
            out.append(Slot(name, (x, y, z), (size, size, 0.7), turn=t, roll=-lean))
        return out
    sauce_ = lambda s, z: h.part(('red', lathe([(0, z), (0.6, z), (0.97, z), (0.96, z - 0.6), (0, z - 0.6)], seg=60, shape=s, smoothly=False, bump=lambda x, y, zz: 0.08 * wob(x, y, 0, 3))))
    round_ = h.part(('pot', vessel(10.2, 3.6, 0.5, 0.5, foot=9.0, round_=1.2, seg=56)))
    h.variant('v01', [On(round_), On(sauce_(lambda a: 9.3, 1.6))], ring_of(18, 7.0, 3.1) + ring_of(10, 3.9, 3.3, phase=0.2) + ring_of(4, 1.2, 3.5, size=3.6) + [Slot('cheese', (0, 0, 5.0), (12, 12, 1))])
    ov = lambda a: 1 / math.hypot(cos(a) / 11.6, sin(a) / 7.0)
    oval_ = h.part(('dish', lathe([(0, 0), (0.6, 0), (0.86, 0.05), (0.95, 1.0), (1.0, 3.4), (0.985, 3.55), (0.95, 3.4), (0.9, 1.1), (0.8, 0.5), (0, 0.5)], seg=72, shape=ov, smoothly=False)))
    rows = [Slot('spiral', (-8.2 + i * 1.16, y, 3.0), (4.6, 4.6, 0.7), turn=0, roll=-lean) for y, n, o in ((3.2, 15, 0), (-3.2, 15, 0)) for i in range(n)]
    h.variant('v02', [On(oval_), On(sauce_(lambda a: ov(a) * 0.94, 1.5))], [s for s in rows if abs(s.at[0]) < 7.6] + [Slot('spiral', (-9.4 + i * 1.2, 0, 3.3), (4.6, 4.6, 0.7), roll=-lean) for i in range(17)] + [Slot('cheese', (0, 0, 5.0), (15, 8, 1))])
    pool_ = h.part(('red', slab(oval(8.6, 5.4, 54, rough=0.12, seed=4), 0.34, 0.15, side=0.8, rings=6)))
    fan = [Slot('spiral', (7.0 * cos(a), 5.2 * sin(a) - 2.4, 2.2), (5.2, 5.2, 0.7), turn=math.degrees(a) - 90 + 180, roll=-lean) for a in np.linspace(pi - 0.35, 0.35, 14)]
    h.variant('v03', [On(pool_)], fan + [Slot('cheese', (0, 0.6, 4.4), (10, 5, 1))])
    r = h.part(('dish', ramekin(5.6, 4.4)))
    h.variant('v04', [On(r), On(sauce_(lambda a: 4.9, 2.6))], ring_of(11, 3.2, 4.0, size=3.8) + ring_of(4, 0.9, 4.2, size=3.0) + [Slot('cheese', (0, 0, 5.4), (6, 6, 1))])


@hero
def biryani(h):
    c = chance(6)
    grains = lambda r, hh, z, n, role: (role, many(n, lambda i: (lambda f, a: place(tube([(-0.42, 0, 0), (0, 0, 0.05), (0.42, 0, 0)], 0.13, 4, 5), (r * f * cos(a), r * f * sin(a), z + hh * (1 - f ** 2.4) + 0.14), turn=c.uniform(0, 180), roll=c.uniform(-20, 20)))(math.sqrt((i + 0.5) / n) * 0.96, i * 2.4)))
    dome = h.part(('yellowRice', rice_dome(7.6, 4.8, 2)), grains(7.4, 4.8, 0, 56, 'grainGold'), grains(7.2, 4.8, 0.02, 34, 'grainRed'), grains(7.0, 4.8, 0.04, 34, 'grains'))
    tops = lambda z, x=0, y=0, k=1.0: [Slot('protein', (x - 0.4, y + 0.4, z), (5.6 * k, 8.4 * k, 2.4), turn=60), Slot('onion', (x + 0.6, y - 2.4 * k, z - 0.6), (7 * k, 4.4 * k, 1.2)), Slot('tomato', (x + 3.0 * k, y + 1.4 * k, z - 0.4), (4.4 * k, 4.4 * k, 1.4)), Slot('yoghurt', (x - 3.4 * k, y - 2.2 * k, z - 0.8), (2.8, 2.8, 2.2))]
    h.variant('v01', [On(h.part(('dish', lathe(PLATE, 22, 56)))), On(dome, (0, 0, 0.6))], tops(5.0))
    pot = h.part(('copper', join(lathe([(0, 0), (5, 0), (8.6, 1.6), (9.8, 4.4), (9.0, 6.8), (8.6, 7.4), (9.4, 7.8), (9.2, 8.0), (8.2, 7.6), (8.5, 6.6), (9.2, 4.4), (8.2, 2.0), (0, 0.6)], 36, 56), *[place(tube([(0, -1.6, 0), (1.5, -1.1, 0.3), (1.5, 1.1, 0.3), (0, 1.6, 0)], 0.36, 12, 8), (s * 9.4, 0, 5.8), turn=0 if s > 0 else 180) for s in (1, -1)])))
    h.variant('v02', [On(pot), On(dome, (0, 0, 5.8), scale=(1.06, 1.06, 0.6))], tops(8.4))
    h.variant('v03', [On(h.part(('dish', lathe([(0, 0), (6, 0), (8.2, 0.4), (12.0, 1.5), (12.4, 1.8), (12.0, 1.9), (8.2, 0.85), (6, 0.6), (0, 0.6)], 22, 60)))), On(dome, (0, 0, 0.6), scale=(1.2, 1.0, 0.62))], tops(3.4, 0, 0, 1.1))
    h.variant('v04', [On(h.part(('stone', bowl(9.4, 5.6, 4.6)))), On(dome, (0, 0, 4.2), scale=(1.06, 1.06, 0.72))], tops(7.4))


@hero
def chicken_waffles(h):
    def grid(inside_, r, step, w=0.62, hh=1.75):
        out = []
        n = int(r / step) + 1
        for k in range(-n, n + 1):
            for flip in (False, True):
                pts = [t for t in np.linspace(-r - 1, r + 1, 140) if inside_(*((k * step, t) if flip else (t, k * step)))]
                if len(pts) > 6:
                    a, b = min(pts), max(pts)
                    out.append(bar(k * step, a, k * step, b, w, hh) if flip else bar(a, k * step, b, k * step, w, hh - 0.012))
        return join(*out)
    R = 7.2
    rim = lathe([(0, 1.0), (R * 0.6, 1.0), (R - 0.7, 1.02), (R - 0.55, 1.6), (R - 0.15, 1.72), (R + 0.1, 0.95), (R - 0.15, 0.2), (R - 0.7, 0.02), (0, 0.02)], seg=52, smoothly=False)
    waf = h.part(('waffle', join(grid(lambda x, y: math.hypot(x, y) < R - 0.25, R, 1.8), rim)))
    rough = lambda s: (lambda x, y, z: 0.24 * wob(x * 1.3, y * 1.3, z * 1.3, s) + 0.16 * abs(wob(x * 4.2, y * 4.2, z * 4.2, s + 3)))
    leg = h.part(('crumbs', bent(tube([(0, -3.4, 1.9), (0, -0.8, 2.1), (0, 2.2, 1.5), (0, 3.6, 1.1)], lambda t: 2.15 * sin(pi * min(1, 0.22 + t * 0.6)) ** 0.8 * (1 - 0.35 * smooth(0.5, 1, t)), 26, 22, section=lambda t, a: 1 + 0.1 * wob(t * 8, cos(a) * 3, sin(a) * 3, 3) + 0.07 * abs(wob(t * 22, cos(a) * 7, sin(a) * 7, 6))), lambda x, y, z: (x, y, max(0.03, z)))), ('bone', join(tube([(0, 3.2, 1.1), (0, 5.6, 1.0)], 0.42, 5, 9, smoothly=False), place(blob(0.6, 2, 0.1, rows=6, seg=10), (0.26, 5.7, 1.05)), place(blob(0.55, 4, 0.1, rows=6, seg=10), (-0.28, 5.7, 1.0)))))
    breast = h.part(('crumbs', bent(blob(1, 5, 0.1, 1.2, rows=16, seg=30, stretch=(3.2, 4.4, 1.7)), lambda x, y, z: (x * (1 - 0.06 * y), y, max(0.03, z + 1.4 + 0.12 * abs(wob(x * 3, y * 3, z * 3, 4)))))))
    syr = h.part(('syrup', join(place(slab(oval(4.6, 4.0, 44, rough=0.16, seed=4), 0.16, 0.07, side=0.6, rings=4), (0, 0, 1.66)), *[tube([(3.4 * cos(a), 3.2 * sin(a), 1.74), ((R - 0.1) * cos(a), (R - 0.1) * sin(a), 1.7), ((R + 0.2) * cos(a), (R + 0.2) * sin(a), 1.2), ((R + 0.22) * cos(a), (R + 0.22) * sin(a), 0.4)], lambda t: 0.3 + 0.12 * t, 12, 8, flat=0.7) for a in (-1.9, -0.9, -2.7)])))
    glz = h.part(('honey', bent(slab(oval(1.6, 2.4, 36, rough=0.2, seed=6), 0.2, 0.09, side=0.6, rings=5), lambda x, y, z: (x, y, z - 0.16 * x * x - 0.06 * y * y))))
    side = lambda x, y, z=0.0: [Slot('side', (x, y, z), (4.4, 4.4, 2))]
    h.variant('v01', [On(waf), On(syr), On(leg, (-1.5, 2.2, 3), turn=62, group='a'), On(leg, (1.0, -2.4, 3), turn=70, group='b', scale=0.92)], side(8.8, -3.6))
    h.variant('v02', [On(waf, (-3.0, 0.8, 0)), On(waf, (3.6, 0, 1.0), roll=-9), On(syr, (-3.0, 0.8, 0)), On(breast, (-3.0, 0.4, 3), turn=60, group='a'), On(leg, (3.8, -0.8, 4), turn=-20, group='b')], side(0.6, -8.8))
    tub = h.part(('paperRed', lathe([(0, 0), (4.4, 0), (4.6, 0.1), (5.7, 5.4), (5.9, 5.6), (5.6, 5.6), (4.3, 0.4), (0, 0.4)], seg=48, smoothly=False)))
    h.variant('v03', [On(tub, (-4.4, 0.6, 0)), On(leg, (-6.0, 1.4, 3.6), turn=30, tip=40), On(leg, (-3.0, 1.2, 3.6), turn=-30, tip=44), On(leg, (-4.4, -1.0, 4.4), turn=170, tip=36), On(waf, (7.0, 0.4, 0)), On(syr, (7.0, 0.4, 0))], side(1.4, -6.8))
    s = 0.62
    h.variant('v04', [x for i, (a, b) in enumerate(((-5.2, 0.8), (5.0, -0.6))) for x in (On(waf, (a, b, 0), scale=(s, s, 0.8)), On(breast, (a, b, 2), turn=i * 70 + 20, scale=0.9, group=f'a{i}'), On(waf, (a, b, 6), turn=20, scale=(s, s, 0.8), group=f'b{i}'))], side(0, -6.6))


@hero
def meatballs(h):
    ball = h.part(('meatball', blob(1.9, 3, 0.1, 1.6, rows=12, seg=20)))
    ball2 = h.part(('meatball', blob(1.75, 7, 0.1, 1.6, rows=12, seg=20)))
    coatd = h.part(('red2', coat([(0, 2.05), (1.1, 1.75), (1.8, 0.9), (2.02, 0.0), (1.8, -0.9)], drips(1.7, 2.2, 1.0, 5), 0.16, 30, 9)))
    nest = h.part(('noodles', noodles(7.8, 0.5, 34, 0.19, 5, n=24, heaped=2.6)))
    bed = h.part(('noodles', heap(6.8, 2.1, 4, 0.2, 40, 8)))
    put_ = lambda l: [x for i, (a, b, z) in enumerate(l) for x in (On((ball, ball2)[i % 2], (a, b, z), turn=i * 60), On(coatd, (a, b, z), turn=i * 80))]
    T = lambda z, w, d: [Slot('cheese', (0, -0.2, z), (w, d, 1)), Slot('leaf', (0.4, 0.4, z), (w * 0.8, d * 0.8, 1))]
    h.variant('v01', [On(pan(h, 11.0, 4.0)), On(h.part(('red', level(10.0, 2.2, 0.6, 52, ripple=0.14))))] + put_([(6.2 * cos(a), 6.0 * sin(a), 2.6) for a in np.linspace(0.3, 0.3 + TAU, 8)[:-1]] + [(-1.4, 1.2, 2.7), (2.2, -0.8, 2.7), (-0.8, -2.6, 2.6)]), T(4.4, 13, 12))
    h.variant('v02', [On(h.part(('dish', lathe([(0, 0), (5, 0), (6.4, 0.6), (9.4, 1.8), (11.4, 2.2), (11.6, 2.45), (11.2, 2.5), (9.0, 2.2), (6.6, 1.1), (4, 0.8), (0, 0.8)], 26, 56)))), On(bed, (0, 0, 0.8)), On(nest, (0, 0, 0.9)), On(h.part(('red', bent(slab(oval(5.2, 4.6, 50, rough=0.2, seed=4), 0.5, 0.22, side=0.8, rings=7, top=lambda x, y: 0.14 * wob(x * 1.5, y * 1.5, 0, 2)), lambda x, y, z: (x, y, z - 0.035 * (x * x + y * y))))), (0, 0, 3.8))] + put_([(-2.2, 1.4, 5.4), (2.0, 1.6, 5.3), (0.2, -1.6, 5.4), (0, 0.6, 7.8)]), T(6.4, 8, 7))
    half = lambda: lathe([(0, 1.5), (0.8, 1.5), (0.98, 1.2), (0.94, 0.5), (0.6, 0), (0, 0)], 18, 60, shape=lambda a: 1 / (abs(cos(a) / 3.2) ** 3 + abs(sin(a) / 8.6) ** 3) ** (1 / 3))
    low = h.part(('loaf', half()), ('breadCut', lathe([(0, 1.66), (0.8, 1.64), (0.93, 1.5), (0.8, 1.36), (0, 1.36)], 10, 60, shape=lambda a: 1 / (abs(cos(a) / 3.1) ** 3 + abs(sin(a) / 8.4) ** 3) ** (1 / 3))))
    h.variant('v03', [On(low, turn=66), On(low, (3.4, 2.2, 1.6), turn=66, roll=-58)] + put_([(-5.2 + i * 3.4, -2.2 + i * 1.45 + 0.0, 3.4) for i in range(4)]), [Slot('cheese', (0, 0, 4.8), (13, 4, 1), turn=-24), Slot('leaf', (0, 0, 4.8), (11, 3.6, 1), turn=-24)])
    cutb = h.part(('meatball', bent(blob(2.2, 4, 0.08, 1.6, rows=14, seg=24), lambda x, y, z: (x, max(y, -0.1) if y > -0.1 else -0.1 + (y + 0.1) * 0.03, z))), ('meatPale', place(slab(oval(1.9, 1.85, 32), 0.2, 0.08, (0.4, 0.7), 0.8, rings=6, top=lambda x, y: 0.08 * wob(x * 4, y * 4, 0, 3)), (0, -0.1, 0), tip=90)))
    pool_ = h.part(('red', slab(oval(8.0, 6.0, 54, rough=0.12, seed=4), 0.34, 0.15, side=0.8, rings=6)))
    h.variant('v04', [On(pool_), On(cutb, (-2.6, -2.4, 2.2), turn=10), On(cutb, (2.4, -2.6, 2.2), turn=-12)] + put_([(-4.8, 1.6, 2.0), (-0.6, 2.4, 2.0), (3.8, 1.8, 2.0)]), T(3.8, 10, 5))


@hero
def lasagne(h):
    sq = lambda k=1.0, s=0: [(x * (1 + 0.012 * sin(i * 1.3 + s)), y * (1 + 0.012 * cos(i * 1.7 + s))) for i, (x, y) in enumerate(oval(5.2 * k, 4.2 * k, 34, 9))]
    wavy = lambda s: (lambda x, y: 0.12 * sin(x * 1.6 + s) + 0.05 * wob(x * 2, y * 2, 0, s))
    def stack():
        sheets, red, white = [], [], []
        z = 0.0
        for i in range(4):
            sheets.append(place(slab(sq(1.015, i), 0.3, 0.12, (0.5, 0.5), 0.6, rings=1, top=wavy(i), bottom=wavy(i)), (0, 0, z)))
            red.append(place(slab(sq(0.985, i + 3), 0.72, 0.28, (0.5, 0.5), 0.7, rings=1, top=wavy(i), bottom=wavy(i)), (0, 0, z + 0.26)))
            white.append(place(slab(sq(1.0, i + 6), 0.32, 0.14, (0.5, 0.5), 0.6, rings=1, top=wavy(i), bottom=wavy(i)), (0, 0, z + 0.9)))
            z += 1.14
        return join(*sheets), join(*red), join(*white), z
    sh, rd, wh, z = stack()
    crust = join(place(slab(sq(1.03, 2), 0.5, 0.22, (0.4, 0.5), 0.5, rings=8, top=lambda x, y: 0.14 * wob(x * 1.1, y * 1.1, 0, 3)), (0, 0, z)), *[tube([(x, -3.9, z + 0.4), (x, -4.36, z + 0.05), (x + 0.05, -4.42, z - 0.9 - 0.5 * abs(sin(x * 2)))], lambda t: 0.36 + 0.1 * t, 10, 7, flat=0.7) for x in (-3.4, -0.8, 1.6, 3.8)])
    brown = many(12, lambda i: place(blob(0.6, i, 0.3, rows=4, seg=9, stretch=(1.3, 0.9, 0.2)), (3.9 * math.sqrt(i / 12) * cos(i * 2.4), 3.1 * math.sqrt(i / 12) * sin(i * 2.4), z + 0.56), turn=i * 40))
    one = h.part(('pasta', sh), ('red', rd), ('cream', wh), ('melt', crust), ('gratin', brown))
    pool_ = lambda rx, ry, s: h.part(('red2', slab(oval(rx, ry, 48, rough=0.16, seed=s), 0.26, 0.12, side=0.8, rings=4)))
    def face(x, y, t, k=1.0, zz=0.0):
        m = Matrix.Translation((x, y, zz)) @ Matrix.Rotation(math.radians(t), 4, 'Z')
        return [Slot('layer', tuple(m @ Vector((u * k, -4.22 * k, v))), (0.95, 0.95, 0.6), turn=t, tip=90) for u, v in ((-3.4, 0.62), (-1.0, 1.78), (1.4, 0.64), (3.2, 2.92), (-2.4, 2.9), (2.6, 1.8), (0.4, 4.04), (-3.6, 4.04))]
    top = lambda x, y, zz, k=1.0: [Slot('topping', (x, y, zz), (6 * k, 5 * k, 1.2))]
    h.variant('v01', [On(pool_(7.0, 5.6, 3)), On(one, (0, 0, 0.1), turn=26)], face(0, 0, 26, 1, 0.1) + top(0, 0, 5.2))
    h.variant('v02', [On(one, (-5.4, 1.6, 0), turn=20, scale=(0.86, 0.86, 1)), On(one, (5.0, -1.2, 0), turn=-16, scale=(0.86, 0.86, 1))], face(-5.4, 1.6, 20, 0.86) + face(5.0, -1.2, -16, 0.86) + top(-5.4, 1.6, 5.1, 0.8) + top(5.0, -1.2, 5.1, 0.8))
    box = dishbox(h, 11.4, 8.4, 5.2)
    h.variant('v03', [On(box), On(one, (-5.2, 3.2, 0.5), scale=(0.96, 0.86, 0.86)), On(one, (5.2, 3.2, 0.5), scale=(0.96, 0.86, 0.86)), On(one, (-5.2, -3.9, 0.5), scale=(0.96, 0.8, 0.86)), On(pool_(4.0, 2.6, 5), (5.4, -3.8, 0.5))], top(-5.2, 3.2, 4.9) + top(5.2, 3.2, 4.9) + top(-5.2, -3.9, 4.9))
    h.variant('v04', [On(pool_(7.6, 6.0, 6)), On(one, (0, 0, 0.1), turn=-30, scale=(1.08, 1.08, 1.05))], face(0, 0, -30, 1.08, 0.1) + top(0, 0, 5.5, 1.1))


@hero
def paella(h):
    grain = lambda x, y: 0.07 * abs(sin(x * 8.1 + 1) * sin(y * 9.3 + 2)) + 0.12 * wob(x * 0.7, y * 0.7, 0, 3)
    def wide(shape, hh=3.0):
        return join(lathe([(0, 0), (0.5, 0), (0.8, 0.1), (0.96, hh * 0.7), (1.0, hh), (0.985, hh + 0.12), (0.955, hh), (0.92, hh * 0.65), (0.78, 0.5), (0, 0.45)], seg=72, shape=shape, smoothly=False))
    ear = lambda x, y, z, t, k=1.0: place(tube([(0, -2.0, 0), (1.7, -1.4, 0.4), (1.9, 0, 0.5), (1.7, 1.4, 0.4), (0, 2.0, 0)], 0.36, 16, 8), (x, y, z), turn=t, scale=k)
    R = lambda a: 13.4
    round_ = h.part(('iron', join(wide(R), ear(12.9, 0, 2.6, 0), ear(-12.9, 0, 2.6, 180))))
    bed = lambda s, z: h.part(('yellowRice', bent(lathe([(0, z + 0.5), (0.3, z + 0.48), (0.6, z + 0.35), (0.85, z + 0.1), (0.96, z - 0.15), (0.82, z - 0.8), (0, z - 0.8)], 26, 64, shape=s), lambda x, y, zz: (x, y, zz + (grain(x, y) if zz > z - 0.3 else 0)))))
    rb = bed(lambda a: 12.0, 2.1)
    def arc(R1, n, z, w, d, name='topping', a0=0.4, ry=1.0):
        return [Slot(name, (R1 * cos(a0 + i * TAU / n), R1 * ry * sin(a0 + i * TAU / n), z), (w, d, 2), turn=math.degrees(a0 + i * TAU / n) - 90) for i in range(n)]
    lem = lambda R1, z, ry=1.0: [Slot('lemon', (R1 * cos(a), R1 * ry * sin(a), z), (4.4, 2.8, 2.4), turn=math.degrees(a)) for a in (-2.4, -0.7, 1.0, 2.6)]
    h.variant('v01', [On(round_), On(rb)], arc(6.4, 7, 2.5, 6.0, 6.2) + lem(11.0, 2.4))
    ov = lambda a: 1 / math.hypot(cos(a) / 14.6, sin(a) / 8.8)
    h.variant('v02', [On(h.part(('iron', join(wide(ov), ear(14.2, 0, 2.6, 0), ear(-14.2, 0, 2.6, 180))))), On(bed(lambda a: ov(a) * 0.89, 2.1))], arc(7.4, 6, 2.5, 6.4, 5.4, ry=0.55) + lem(12.4, 2.4, 0.55))
    sm = lambda a: 8.8
    h.variant('v03', [On(h.part(('iron', join(wide(sm, 2.8), ear(8.4, 0, 2.4, 0, 0.8), ear(-8.4, 0, 2.4, 180, 0.8))))), On(bed(lambda a: 7.8, 2.0))], arc(3.8, 5, 2.4, 4.8, 4.6) + lem(6.9, 2.3)[:3])
    def eaten():
        p, f, u = lathe([(0, 2.6), (0.3, 2.58), (0.6, 2.45), (0.85, 2.2), (0.96, 1.95), (0.82, 1.3), (0, 1.3)], 26, 72, shape=lambda a: 12.0)
        out = []
        for x, y, z in p:
            a, r = math.atan2(y, x), math.hypot(x, y)
            if -1.5 < a < 0.1 and r > 0.1:
                a = -1.5 + (a + 1.5) * 0.02 if a < -0.7 else 0.1 + (a - 0.1) * 0.02
            x, y = r * cos(a), r * sin(a)
            out.append((x, y, z + (grain(x, y) if z > 1.8 else -0.8)))
        return out, f, u
    h.variant('v04', [On(round_), On(h.part(('yellowRice', eaten())))], [s for s in arc(6.4, 7, 2.5, 6.0, 6.2) if not (s.at[0] > 0 and s.at[1] < 0.6)] + lem(11.0, 2.4)[2:] + [Slot('lemon', (5.4, -5.4, 0.5), (4.4, 2.8, 2.4))])


@hero
def poutine(h):
    sticks = [h.part(('fries', fry(6.8, 0.8, 1))), h.part(('fries', fry(5.8, 0.75, 4))), h.part(('fries', fry(7.4, 0.8, 7)))]
    curd_ = [h.part(('curd', blob(0.85, i, 0.22, 1.4, rows=7, seg=11, stretch=(1.2, 0.95, 0.8)))) for i in (2, 5)]
    c = chance(8)
    def pile(n, rx, ry, z, hh):
        return [On(sticks[i % 3], (rx * f * cos(a) * 0.8, ry * f * sin(a) * 0.8, z + hh * (1 - f * f) + c.uniform(0, 0.3)), turn=c.uniform(0, 180), tip=c.uniform(-16, 16)) for i, (f, a) in enumerate((math.sqrt((i + 0.5) / n), i * 2.4) for i in range(n))]
    def curds(n, rx, ry, z, hh):
        return [On(curd_[i % 2], (rx * f * cos(a), ry * f * sin(a), z + hh * (1 - f * f)), turn=i * 47) for i, (f, a) in enumerate((math.sqrt((i + 0.5) / n), i * 2.4 + 0.5) for i in range(n))]
    def gravy_(rx, ry, hh, seed):
        s = lambda a: 1 / math.hypot(cos(a) / rx, sin(a) / ry) * (1 + 0.14 * sin(a * 4 + seed) + 0.08 * sin(a * 9))
        return h.part(('gravy', coat([(0, hh), (0.35, hh * 0.88), (0.65, hh * 0.56), (0.88, hh * 0.2), (1.0, 0)], lambda a: 0.7 + hh * 0.75 + 0.5 * sin(a * 6 + seed), 0.26, 60, 13, shape=s)))
    T = lambda z, w: [Slot('topping', (0, -0.4, z), (w, w * 0.8, 1.4)), Slot('gravyBits', (0.6, 0.4, z), (w, w * 0.8, 1.4))]
    h.variant('v01', [On(h.part(('dish', bowl(9.4, 5.2, 4.4))))] + pile(30, 7.6, 7.4, 3.6, 2.4) + [On(gravy_(5.4, 5.0, 2.6, 1), (0, 0, 5.0))] + curds(18, 6.0, 5.6, 5.3, 2.6), T(7.8, 7))
    tray = h.part(('paperRed', lathe([(0, 0), (0.6, 0), (0.86, 0.02), (1.0, 3.6), (1.02, 3.7), (0.98, 3.7), (0.82, 0.26), (0, 0.24)], seg=72, shape=boxy(10.4, 7.0, 9), smoothly=False)))
    h.variant('v02', [On(tray)] + pile(32, 8.4, 5.4, 1.6, 2.4) + [On(gravy_(6.4, 4.2, 2.6, 3), (0, 0, 3.0))] + curds(18, 7.0, 4.4, 3.4, 2.4), T(5.6, 8))
    h.variant('v03', [On(pan(h, 10.8, 3.6))] + pile(32, 8.6, 8.2, 1.4, 2.2) + [On(gravy_(6.0, 5.6, 2.6, 5), (0, 0, 2.6))] + curds(20, 7.0, 6.6, 3.0, 2.4), T(5.4, 8))


@hero
def scotch_egg(h):
    crumb_ = lambda s: (lambda x, y, z: 0.1 * wob(x * 2.4, y * 2.4, z * 2.4, s) + 0.12 * abs(wob(x * 5, y * 5, z * 5, s + 2)))
    shell_ = lathe([(0, 6.4), (1.4, 6.15), (2.7, 4.9), (3.2, 3.2), (2.8, 1.3), (1.5, 0.1), (0, 0.05)], 26, 34, bump=crumb_(2))
    whole = h.part(('crumbs', shell_))
    # Half of it, its cut face up: crumb, meat, white, yolk, each a ring inside the last.
    bowl_ = lathe([(0, 0), (1.5, 0.1), (2.6, 1.1), (3.2, 2.8), (3.24, 3.2), (2.95, 3.24), (0, 3.0)], 22, 40, bump=lambda x, y, z: crumb_(4)(x, y, z) if z < 2.9 else 0)
    ov = lambda r: [(x, y * 1.08) for x, y in oval(r, count=40)]
    half = h.part(('crumbs', bowl_), ('meatRing', place(slab(ov(2.92), 0.4, 0.14, (0.5, 0.6), 0.7, rings=4, top=lambda x, y: 0.06 * wob(x * 4, y * 4, 0, 2)), (0, 0, 2.92))), ('eggWhite', place(slab(ov(2.2), 0.34, 0.14, side=0.6, rings=4), (0, 0, 3.12))), ('eggYolk', place(lathe([(0, 0.42), (0.8, 0.36), (1.25, 0.12), (1.1, -0.1), (0, -0.1)], 10, 28), (0.1, 0.1, 3.38))))
    side = lambda x, y, z=0.0: [Slot('side', (x, y, z), (6, 4.6, 2))]
    up = lambda x, y, t, tip=52, z=1.2: On(half, (x, y, z), turn=t, tip=tip)
    h.variant('v01', [up(-3.8, 0.8, 8), up(3.8, 0.2, -10)], side(0, -5.4))
    h.variant('v02', [On(whole, (-4.4, 1.8, 0)), up(3.4, 1.0, -8), On(half, (-0.4, -3.8, 0), turn=20)], side(7.2, -3.8))
    h.variant('v03', [On(whole, (-3.6, 0.8, 0)), On(whole, (3.6, 0.4, 0), turn=80)], side(0, -5.2))
    board = h.part(('wood', slab(oval(12.4, 6.6, 60, 8), 1.2, 0.35, (0.6, 0.7), 0.8, rings=4)))
    h.variant('v04', [On(board), up(-6.8, 0.6, 12, 52, 2.4), up(0, 0.4, 0, 52, 2.4), On(whole, (6.4, 1.6, 1.2))], side(4.4, -4.2, 1.2))


@hero
def rice_pudding(h):
    skin = lambda r, z, s=1: h.part(('pudding', bent(level(r, z, 0.6, 48, dome=0.35), lambda x, y, zz: (x, y, zz + (0.07 * abs(sin(x * 4.1 + s) * sin(y * 4.7 + 2)) + 0.1 * wob(x * 0.9, y * 0.9, 0, s) if zz > z - 0.1 else 0)))), ('sear', many(16, lambda i: place(blob(0.5 + 0.14 * (i % 3), i, 0.3, rows=4, seg=8, stretch=(1.4, 0.8, 0.12)), (r * 0.8 * math.sqrt((i + 0.5) / 16) * cos(i * 2.4), r * 0.8 * math.sqrt((i + 0.5) / 16) * sin(i * 2.4), z + 0.4 - 0.3 * (i / 16)), turn=i * 50))))
    swirl_ = lambda r, z: h.part(('jam', join(slab(oval(r * 0.42, r * 0.36, 36, rough=0.14, seed=3), 0.3, 0.14, side=0.7, rings=4), tube([((r * (0.3 + 0.4 * t)) * cos(2.2 + 4.6 * t), (r * (0.3 + 0.4 * t)) * sin(2.2 + 4.6 * t), 0.16) for t in np.linspace(0, 1, 24)], lambda t: 0.34 * (1 - t) + 0.08, 34, 7, flat=0.5))))
    b = h.part(('dish', bowl(7.4, 5.0, 3.6, seg=48)))
    T = lambda x, y, z, w: [Slot('fruit', (x, y, z), (w, w, 1.6))]
    h.variant('v01', [On(b), On(skin(6.5, 3.9)), On(swirl_(6.2, 0), (0, 0, 4.15))], T(0.2, 0, 4.4, 4.8))
    r = h.part(('dish', ramekin(5.0, 4.4)))
    h.variant('v02', [On(p, (x, y, z)) for x, y in ((-5.6, 0.8), (5.4, -0.6)) for p, z in ((r, 0), (skin(4.45, 3.7, 3), 0), (swirl_(4.2, 0), 3.95))], T(-5.6, 0.8, 4.2, 3.6) + T(5.4, -0.6, 4.2, 3.6))
    jar = [(3.3, 0.4), (3.6, 1.2), (3.65, 7.2), (3.2, 8.2), (3.25, 9.4)]
    h.variant('v03', [On(h.part(('glass', join(lathe([(0, 0.7), (3.2, 0.7), (3.4, 0.4), (3.1, 0), (0, 0)], seg=32, smoothly=False), tumbler(jar))), ('pudding', join(layer(jar, 0.85, 3.6, 0.16, 2), layer(jar, 4.7, 7.6, 0.16, 5))), ('jam', layer(jar, 3.5, 4.8, 0.16, 3))))], T(0, 0, 7.7, 4.4) + [Slot('beside', (6.6, -2.4, 0), (4.2, 4.2, 1.8))])
    h.variant('v04', [On(dishbox(h, 8.8, 6.2, 4.0)), On(h.part(('pudding', bent(lathe([(0, 3.4), (0.5, 3.3), (0.9, 3.1), (0.97, 2.9), (0.95, 2.2), (0, 2.2)], 18, 64, shape=boxy(8.0, 5.4, 7)), lambda x, y, z: (x, y, z + (0.08 * abs(sin(x * 4.1) * sin(y * 4.7)) if z > 2.7 else 0)))), ('gratin', many(20, lambda i: place(blob(0.8, i, 0.3, rows=4, seg=9, stretch=(1.4, 0.9, 0.12)), (6.4 * math.sqrt((i + 0.5) / 20) * cos(i * 2.4), 4.2 * math.sqrt((i + 0.5) / 20) * sin(i * 2.4), 3.42 - 0.2 * (i / 20)), turn=i * 50)))) ), On(swirl_(6.0, 0), (0, 0, 3.45))], T(0.2, 0, 3.7, 5.0))


@hero
def fish_chips(h):
    outline = rounded([(-8.6, -0.8), (-3, -3.0), (4, -3.0), (8.6, -1.0), (8.8, 1.2), (4, 3.2), (-3, 3.0), (-8.4, 1.2)], 1.6, 72)
    blist = lambda s: (lambda x, y: 0.5 * (1 - (abs(x) / 9.4) ** 2) + 0.22 * wob(x * 0.9, y * 0.9, 0, s) + 0.24 * max(0, wob(x * 2.2, y * 2.2, 0, s + 2)) + 0.08 * wob(x * 5, y * 5, 0, s + 4))
    fil = lambda s: ('tempura', join(slab(outline, 2.1, 0.8, (0.8, 0.9), 0.95, rings=12, top=blist(s)), many(14, lambda i: (lambda a: place(blob(0.3, i, 0.45, rows=4, seg=6), (8.0 * cos(a), 2.9 * sin(a), 0.7)))(i * TAU / 14))))
    a, b = h.part(fil(2)), h.part(fil(6))
    def opened():
        p, f, u = fil(3)[1]
        return [(max(x, -0.6) if x > -0.6 else -0.6 + (x + 0.6) * 0.02, y, z) for x, y, z in p], f, u
    cut_ = h.part(('tempura', opened()), ('fish', join(*[place(slab(oval(1.0, 0.8, 22, 3), 0.5, 0.2, (0.4, 0.6), 0.7, rings=3), (-0.5 - 0.1 * (i % 2), -1.9 + i * 1.25, 1.15), tip=90, turn=-90) for i in range(4)])))
    sticks = [h.part(('fries', fry(7.4, 0.95, 1))), h.part(('fries', fry(6.4, 0.9, 4))), h.part(('fries', fry(8.0, 0.95, 7)))]
    c = chance(5)
    heap_ = lambda x, y, n=16, rx=4.4, ry=3.6, hh=2.6, z=0.6: [On(sticks[i % 3], (x + rx * f * cos(a) * 0.7, y + ry * f * sin(a) * 0.7, z + hh * (1 - f * f)), turn=c.uniform(0, 180), tip=c.uniform(-12, 12)) for i, (f, a) in enumerate((math.sqrt((i + 0.5) / n), i * 2.4) for i in range(n))]
    dip = h.part(*cup(2.7, 2.0))
    lem = lambda x, y, z=0.0: [Slot('lemon', (x, y, z), (4, 4, 2.4)), Slot('side', (x - 4.4, y - 0.4, z), (4, 3.6, 1.6))]
    h.variant('v01', heap_(-0.6, 5.0, 18, 6.6) + [On(a, (0, -1.6, 0), turn=8), On(dip, (-7.6, -5.6, 0))], lem(7.4, -5.4))
    paper = h.part(('paper', bent(lathe([(0, 0), (0.5, 0.1), (2.6, 5.0), (5.0, 10.4), (5.05, 10.6), (4.85, 10.6), (2.4, 5.2), (0, 1.0)], seg=40, smoothly=False), lambda x, y, z: (x, y, z + (0.8 * sin(math.atan2(y, x) * 3) if z > 9 else 0)))))
    holder = h.part(('steel', join(lathe([(0, 0.4), (4.0, 0.4), (4.2, 0.2), (4.0, 0), (0, 0)], seg=36, smoothly=False), hoop(3.2, 6.0, 0.22, 0.22, 36), *[tube([(3.7 * cos(a), 3.7 * sin(a), 0.2), (3.5 * cos(a), 3.5 * sin(a), 3.0), (3.3 * cos(a), 3.3 * sin(a), 6.0)], 0.18, 8, 7) for a in (0.6, 2.7, 4.8)])))
    up = [On(sticks[i % 3], (2.6 * f * cos(t), 2.0 + 1.4 * f * sin(t), 11.4), turn=math.degrees(t) + 90, tip=90 + 14 * f) for i, (f, t) in enumerate((math.sqrt((i + 0.4) / 12), i * 2.4) for i in range(12))]
    h.variant('v02', [On(holder), On(paper, (0, 0, 0.6))] + up + [On(a, (0.2, -1.6, 12.4), turn=10, roll=62, scale=0.72), On(dip, (7.4, -2.4, 0))], lem(-5.6, -3.6))
    h.variant('v03', heap_(0, 5.2, 18, 6.6) + [On(cut_, (-7.2, -1.8, 0), turn=62), On(cut_, (2.0, -3.4, 0), turn=100), On(dip, (8.4, -2.4, 0))], lem(7.0, 2.4))
    h.variant('v04', [On(a, (-1.4, 1.8, 0), turn=12), On(b, (1.2, -3.0, 0.2), turn=-4)] + heap_(0.6, 6.8, 14, 6.4, 2.4, 2.0) + [On(dip, (-9.2, -3.8, 0))], lem(9.6, 3.0))


@hero
def mac_cheese(h):
    def elbow(seed):
        n = 14
        sec = []
        path = [(1.0 * cos(a), 1.0 * sin(a), 0.5) for a in np.linspace(0.2, pi - 0.2, 9)]
        out = tube(path, 0.5, 8, 7, ends=0)
        holes = many(2, lambda i: place(slab(oval(0.26, count=7), 0.1, 0.04, side=1, rings=1), (path[0 if i == 0 else -1][0], path[0][1] - 0.02, 0.5), tip=90))
        return h.part(('mac', out), ('macHole', holes))
    e = elbow(1)
    c = chance(7)
    bed = lambda r, hh, z: h.part(('macSauce', heap(r, hh, 3, 0.24, 44, 9, freq=1.2)))
    def pile(n, r, z, hh, ry=1.0):
        return [On(e, (r * f * cos(a), r * ry * f * sin(a), z + hh * (1 - f ** 2.2) + 0.1), turn=c.uniform(0, 360), tip=c.uniform(-50, 50), roll=c.uniform(-30, 30)) for i, (f, a) in enumerate((math.sqrt((i + 0.5) / n) * 0.94, i * 2.4) for i in range(n))]
    crumbs_ = lambda r, z, hh, ry=1.0: h.part(('crumbs', many(36, lambda i: (lambda f, a: place(blob(0.2 + 0.1 * (i % 3), i, 0.4, rows=3, seg=6), (r * f * cos(a), r * ry * f * sin(a), z + hh * (1 - f ** 2.2) + 0.75)))(math.sqrt((i + 0.5) / 36) * 0.8, i * 2.4))))
    T = lambda z, w: [Slot('addin', (0, -0.4, z), (w, w * 0.8, 1.6))]
    h.variant('v01', [On(h.part(('dish', bowl(8.8, 5.6, 4.0)))), On(bed(7.8, 2.0, 0), (0, 0, 4.0))] + pile(54, 7.2, 4.1, 2.0) + [On(crumbs_(6.6, 4.2, 2.0))], T(6.4, 7))
    h.variant('v02', [On(pan(h, 10.6, 4.2)), On(bed(9.5, 1.4, 0), (0, 0, 2.0), scale=(1, 1, 1))] + pile(66, 8.8, 2.2, 1.4) + [On(crumbs_(8.4, 2.3, 1.4))], T(4.0, 8.6))
    cup_ = h.part(('pot', straight(4.6, 6.2, 0.45, 0.5, r2=5.4, seg=44)))
    h.variant('v03', [On(cup_), On(bed(4.8, 1.8, 0), (0, 0, 4.8))] + pile(28, 4.4, 4.9, 1.8) + [On(crumbs_(4.0, 5.0, 1.8))], T(6.8, 4.6))
    crust = h.part(('gratin', bent(lathe([(0, 0.9), (0.4, 0.88), (0.8, 0.7), (0.96, 0.4), (0.97, 0.1), (0.9, -0.3), (0, -0.3)], 26, 64, shape=boxy(9.0, 5.8, 7)), lambda x, y, z: (x, y, z + (0.24 * abs(sin(x * 1.9 + 0.5 * y) * sin(y * 2.1)) + 0.12 * wob(x, y, 0, 3) if z > 0.2 else 0)))))
    h.variant('v04', [On(dishbox(h, 9.8, 6.6, 4.4)), On(crust, (0, 0, 3.6))] + [On(e, (x, y, 4.2), turn=t, tip=20) for x, y, t in ((-5.6, -3.0, 20), (-2.4, 2.6, 80), (3.0, -2.8, 140), (5.8, 1.6, 10), (0.4, 0.2, 60), (-6.4, 1.6, 100), (2.6, 2.8, 30))] + [On(crumbs_(7.4, 3.8, 0.4, 0.62))], T(4.8, 8))


@hero
def poke_bowl(h):
    Z = 6.0
    bed = h.part(('grains', bent(lathe([(0, Z + 0.5), (4, Z + 0.45), (7.2, Z + 0.2), (8.7, Z - 0.1), (8.4, Z - 0.8), (0, Z - 0.8)], 24, 52), lambda x, y, z: (x, y, z + (0.07 * abs(sin(x * 8.1) * sin(y * 9.3)) if z > Z - 0.3 else 0)))))
    ses = h.part(('sesame', many(34, lambda i: place(blob(0.13, 1, 0, rows=3, seg=5, stretch=(0.7, 1.3, 0.5)), (7.0 * math.sqrt(i / 34) * cos(i * 2.4), 7.0 * math.sqrt(i / 34) * sin(i * 2.4), Z + 0.56 - 0.4 * (i / 34)), turn=i * 40))))
    seg = lambda n, r, w, d, z=Z + 0.4, a0=0.4, x0=0, y0=0, names=('veg',): [Slot(names[i % len(names)], (x0 + r * cos(a0 + i * TAU / n), y0 + r * sin(a0 + i * TAU / n), z), (w, d, 2), turn=math.degrees(a0 + i * TAU / n) - 90) for i in range(n)]
    b = h.part(('dish', bowl(9.8, 7.0, 4.6)))
    fish = lambda x, y, z, w, d: [Slot('fish', (x, y, z), (w, d, 2.4))]
    h.variant('v01', [On(b), On(bed), On(ses)], fish(0.4, -4.4, Z + 0.4, 8.0, 5.4) + seg(3, 5.2, 5.4, 5.0, a0=0.2)[:2] + [Slot('veg', (-5.4, 0.4, Z + 0.4), (4.6, 5.2, 2)), Slot('fruit', (0.4, 1.2, Z + 0.8), (3.8, 3.8, 1.8))])
    h.variant('v02', [On(h.part(('wood', bowl(10.4, 6.6, 5.2, 0.6)))), On(bed, (0, 0, -0.4)), On(ses, (0, 0, -0.4))], fish(0, -0.8, Z + 0.1, 11, 9) + [Slot('veg', (-0.4, 3.2, Z + 0.1), (11, 5.6, 2)), Slot('fruit', (4.6, -2.2, Z + 0.4), (3.8, 3.8, 1.8))])
    s = 0.72
    two = [(-7.6, 1.2), (7.6, -0.8)]
    h.variant('v03', [On(p, (x, y, 0), scale=s) for x, y in two for p in (b, bed, ses)], [z for x, y in two for z in fish(x + 0.2, y - 3.0, (Z + 0.4) * s, 6.2, 4.0) + [Slot('veg', (x - 2.6, y + 2.2, (Z + 0.4) * s), (4.6, 3.8, 1.8)), Slot('veg', (x + 2.8, y + 1.8, (Z + 0.4) * s), (4.2, 3.8, 1.8)), Slot('fruit', (x, y + 0.4, (Z + 0.8) * s), (2.6, 2.6, 1.4))]])
    wide = h.part(('stone', lathe([(0, 0), (5.4, 0), (6.6, 0.8), (10.0, 4.0), (11.0, 5.0), (10.7, 5.15), (9.6, 4.4), (6.4, 1.6), (0, 1.0)], 26, 56)))
    h.variant('v04', [On(wide), On(bed, (0, 0, -2.2), scale=(1.06, 1.06, 1)), On(ses, (0, 0, -2.2))], fish(0.2, -4.8, Z - 1.8, 9, 5.4) + seg(5, 5.8, 5.2, 4.8, Z - 1.8, 0.2)[:3] + [Slot('fruit', (0.2, 0.6, Z - 1.4), (4, 4, 1.8))])


@hero
def spanakopita(h):
    c = chance(3)
    def leaves(outline, n, z0, seed, flake=0.12):
        out, z = [], z0
        for i in range(n):
            k = 1 + c.uniform(-0.03, 0.025)
            out.append(place(slab([(x * k, y * k) for x, y in outline], 0.2, 0.07, (0.7, 0.85), 0.95 if i % 2 else 0.65, rings=3 if i == n - 1 else 1, top=(lambda x, y: flake * wob(x * 2.2, y * 2.2, i, seed)), bottom=lambda x, y: flake * wob(x * 2.2, y * 2.2, i, seed)), (c.uniform(-0.08, 0.08), c.uniform(-0.08, 0.08), z)))
            z += 0.24
        return join(*out), z
    def pie(outline, seed):
        low, z = leaves(outline, 4, 0, seed)
        green = place(slab([(x * 0.97, y * 0.97) for x, y in outline], 1.0, 0.36, (0.5, 0.5), 0.6, rings=1, top=lambda x, y: 0.12 * wob(x * 2, y * 2, 0, 2)), (0, 0, z - 0.06))
        white = place(slab([(x * 0.985, y * 0.985) for x, y in outline], 0.6, 0.26, (0.5, 0.5), 0.6, rings=1, top=lambda x, y: 0.1 * wob(x * 2.4, y * 2.4, 0, 5), bottom=lambda x, y: 0.12 * wob(x * 2, y * 2, 0, 2)), (0, 0, z + 0.84))
        green2 = place(slab([(x * 0.965, y * 0.965) for x, y in outline], 0.8, 0.3, (0.5, 0.5), 0.6, rings=1), (0, 0, z + 1.36))
        up, z2 = leaves(outline, 6, z + 2.1, seed + 3, 0.18)
        return (('pastry', join(low, up)), ('spinachFill', join(green, green2)), ('curd', white)), z2
    tri = [(x, y) for x, y in sector(10.6, math.radians(54), 26, 0.25)]
    parts, zt = pie(tri, 1)
    a = h.part(*parts)
    sq = oval(4.6, 4.2, 28, 10)
    parts, zs = pie(sq, 6)
    b = h.part(*parts)
    bits = lambda x, y, z, w=3.6: [Slot('spill', (x, y, z), (w, w, 1.3))]
    h.variant('v01', [On(a)], bits(5.0, -2.6, 0), turn=-58)
    h.variant('v02', [On(b, (-4.0, 1.2, 0), turn=18), On(b, (5.6, -0.8, 0), turn=-12, scale=0.94)], bits(0.4, -5.6, 0, 4.4))
    small = [(x * 0.66, y * 0.66) for x, y in tri]
    parts, _ = pie(small, 9)
    s = h.part(*parts)
    h.variant('v03', [On(s, (-4.8, 2.2, 0), turn=-50), On(s, (4.4, 2.4, 0), turn=-66), On(s, (0, -2.6, 0), turn=-58)], bits(5.8, -4.4, 0))
    h.variant('v04', [On(a, (-3.6, 2.4, 0), turn=-62), On(a, (4.0, -2.2, 0), turn=-52)], bits(-4.4, -4.6, 0, 4.2))


@hero
def steak_eggs(h):
    e = h.part(*fried_egg(3.6, 2))
    skillet = pan(h, 11.4, 3.6)
    st = lambda x, y, z, t, w=8.4, d=13.6: [Slot('steak', (x, y, z), (w, d, 3), turn=t)]
    sd = lambda x, y, z, w=6.4, d=4.6: [Slot('side', (x, y, z), (w, d, 2.2))]
    h.variant('v01', [On(skillet), On(e, (3.6, 3.4, 0.5)), On(e, (4.6, -2.6, 0.52), turn=70, scale=0.94)], st(-4.0, 0.6, 0.5, 12) + sd(0.4, -7.2, 0.5))
    h.variant('v02', [On(e, (4.6, 3.0, 0)), On(e, (6.0, -2.8, 0.02), turn=70, scale=0.94)], st(-3.6, 0.6, 0, 18) + sd(-0.4, -7.4, 0))
    big = h.part(*bread(slice_shape(1.12), 1.7, toasted=0.4))
    h.variant('v03', [On(big, (-1.6, 0.6, 0), turn=10), On(e, (-1.4, 0.4, 8), group='egg'), On(e, (8.0, -1.2, 0), turn=60, scale=0.96)], st(-1.6, 0.6, 1.75, 34, 7.4, 10) + sd(4.4, -7.0, 0))
    h.variant('v04', [On(pan(h, 9.8, 3.4)), On(e, (3.6, -0.6, 0.5), scale=1.08)], st(-3.8, 0.6, 0.5, 6, 6.4, 12.4) + sd(1.6, 5.8, 0.5, 6, 4))


@hero
def arancini(h):
    crumb_ = lambda s: (lambda x, y, z: 0.1 * wob(x * 2.4, y * 2.4, z * 2.4, s) + 0.11 * abs(wob(x * 5, y * 5, z * 5, s + 2)))
    sph = [(0, 5.8), (1.4, 5.5), (2.6, 4.3), (2.95, 2.9), (2.6, 1.4), (1.3, 0.15), (0, 0.05)]
    ball, ball2 = h.part(('crumbs', lathe(sph, 24, 34, bump=crumb_(2)))), h.part(('crumbs', lathe(sph, 24, 34, bump=crumb_(7))))
    half = h.part(('crumbs', lathe([(0, 0), (1.3, 0.1), (2.5, 1.2), (2.95, 2.7), (2.98, 3.0), (2.7, 3.04), (0, 2.8)], 22, 36, bump=lambda x, y, z: crumb_(4)(x, y, z) if z < 2.7 else 0)),
                  ('riceCut', place(slab(oval(2.68, count=40), 0.36, 0.13, (0.4, 0.5), 0.7, rings=7, top=lambda x, y: 0.1 * abs(sin(x * 7.3 + 1) * sin(y * 8.1 + 2)) + 0.06 * wob(x * 2, y * 2, 0, 3)), (0, 0, 2.74))),
                  ('melt', join(place(blob(1.0, 3, 0.16, rows=6, seg=14, stretch=(1.15, 1.0, 0.4)), (0, 0, 3.1)), tube([(0.2, -0.6, 3.3), (0.3, -1.8, 3.4), (0.35, -2.9, 3.1), (0.4, -3.4, 2.2)], lambda t: 0.36 - 0.14 * t, 12, 8))))
    pool_ = lambda rx, ry, s=3: h.part(('red', slab(oval(rx, ry, 54, rough=0.12, seed=s), 0.34, 0.15, side=0.8, rings=6)))
    opn = lambda x, y, t, z=1.2: On(half, (x, y, z), turn=t, tip=54)
    lf = lambda x, y, z: [Slot('leaf', (x, y, z), (4.4, 3.6, 1.2))]
    h.variant('v01', [On(pool_(8.6, 6.0)), On(ball, (-5.0, 1.6, 0.1)), On(ball2, (0.8, 2.4, 0.1), turn=50), opn(4.2, -1.8, -10)], lf(-1.4, -3.4, 0.3))
    h.variant('v02', [On(pool_(8.0, 5.6, 6)), opn(-3.6, 0.0, 12), opn(3.6, -0.4, -12)], lf(0, -4.4, 0.2))
    h.variant('v03', [On(pool_(8.0, 7.0, 2)), On(ball, (-3.0, 2.2, 0.1)), On(ball2, (3.0, 2.4, 0.1)), On(ball, (0.0, -2.8, 0.1), turn=80), On(ball2, (0, 0.6, 4.6), turn=30)], lf(5.8, -3.2, 0.2))
    stick = h.part(('wood', tube([(0, 0, 0), (0, 0, 11)], 0.16, 8, 6, smoothly=False)))
    small = [(-5.6, 0.8), (0, -0.4), (5.6, 0.8)]
    h.variant('v04', [On(pool_(9.0, 4.4, 5))] + [x for a, b in small for x in (On(ball, (a, b, 0.1), scale=0.74), On(ball2, (a, b, 4.2), scale=0.7, turn=60), On(stick, (a, b, 0.4)))], lf(0.4, -4.8, 0.1))


@hero
def creme_brulee(h):
    def top(r, z, cracked, seed=2):
        c = chance(seed)
        if not cracked:
            return h.part(('burntSugar', bent(level(r, z, 0.3, 48), lambda x, y, zz: (x, y, zz + (0.06 * wob(x * 1.6, y * 1.6, 0, seed) if zz > z - 0.1 else 0)))), ('char2', many(9, lambda i: place(blob(0.55, i, 0.3, rows=4, seg=9, stretch=(1.4, 0.9, 0.08)), (r * 0.75 * math.sqrt((i + 0.5) / 9) * cos(i * 2.4), r * 0.75 * math.sqrt((i + 0.5) / 9) * sin(i * 2.4), z + 0.06), turn=i * 40))))
        pts = [(0.15 * r, -0.2 * r)] + [(r * cos(a), r * sin(a)) for a in np.linspace(0, TAU, 10)[:-1]]
        shards = []
        for i in range(9):
            a0, a1 = TAU * i / 9, TAU * (i + 1) / 9
            o = [(pts[0][0] + 0.3 * cos((a0 + a1) / 2), pts[0][1] + 0.3 * sin((a0 + a1) / 2)), (r * cos(a0 + 0.03), r * sin(a0 + 0.03)), (r * cos((a0 + a1) / 2), r * sin((a0 + a1) / 2)), (r * cos(a1 - 0.03), r * sin(a1 - 0.03))]
            mx, my = sum(p[0] for p in o) / 4, sum(p[1] for p in o) / 4
            tilt_ = 16 if i in (6, 7) else 3
            shards.append(place(place(slab(rounded([(x - mx, y - my) for x, y in o], 0.12, 24), 0.26, 0.08, (0.4, 0.6), 0.9, rings=2), (0, 0, 0), tip=c.uniform(-tilt_, tilt_), roll=c.uniform(-tilt_, tilt_)), (mx, my, z - 0.1 + (0.35 if i in (6, 7) else 0.02 * i))))
        return h.part(('burntSugar', join(*shards)))
    def pot(r, hh):
        return h.part(('dish', ramekin(r, hh)), ('custard', level(r * 0.9, hh - 0.7, 0.5, 42)))
    p = pot(5.4, 3.8)
    whole, crk = top(4.8, 3.3, False), top(4.75, 3.35, True)
    spoon = h.part(('steel', join(place(slab(oval(1.2, 1.7, 30), 0.3, 0.13, side=0.8, rings=3, top=lambda x, y: -0.12 + 0.14 * (x * x / 1.4 + y * y / 2.9)), (0, 0, 0)), tube([(0, 1.5, 0.15), (0, 4.5, 0.9), (0, 9.4, 1.2)], lambda t: 0.22 + 0.16 * t, 14, 8, flat=0.45))))
    B = lambda x, y, z=0.0, w=4.6, d=4.0: [Slot('berries', (x, y, z), (w, d, 1.8))]
    h.variant('v01', [On(p), On(whole)], B(7.4, -2.2) + B(1.6, 1.4, 3.5, 3.2, 3.0))
    h.variant('v02', [On(p), On(crk), On(spoon, (1.4, -1.6, 3.9), turn=-40, tip=24)], B(-7.0, -2.8))
    sp = [(-6.2, 1.2), (0.2, -0.8), (6.6, 1.2)]
    h.variant('v03', [On(x_, (x, y, 0), turn=i * 50, scale=0.58) for i, (x, y) in enumerate(sp) for x_ in (p, crk if i == 1 else whole)], B(0.2, -5.6, 0, 7, 3.0))
    wp = h.part(('dish', straight(7.4, 2.6, 0.35, 0.4, shape=lambda a: 1 + 0.012 * cos(a * 44), seg=132, r2=7.9)), ('custard', level(7.2, 1.9, 0.5, 48)))
    h.variant('v04', [On(wp), On(top(7.1, 2.2, True, 5)), On(spoon, (3.4, -2.4, 2.8), turn=-50, tip=20)], B(-2.2, 2.0, 2.5, 4.4, 4.0))


@hero
def dosa(h):
    spots = lambda u, v, side: 0.7 + 0.3 * wob(u * 9, v * 5, side * 2, 4)
    def tube_(L=26.0, r=2.6, flat=1.0):
        return thick(30, 44, lambda u, v: (lambda a, rr, x: (x + 0.35 * sin(v * 9), rr * cos(a), 0.2 + r * flat + rr * flat * sin(a)))(TAU * 1.22 * v - 1.2, r * (1 - 0.16 * v) * (1 + 0.02 * sin(u * 30)), (u - 0.5) * L), 0.16, spots)
    roll = h.part(('crepe', tube_()))
    fill_ = h.part(('puree2', tube([(-12.4, 0, 2.4), (-6, 0, 2.5), (0, 0, 2.5), (6, 0, 2.5), (12.6, 0, 2.4)], lambda t: 1.75, 30, 14, section=lambda t, a: 1 + 0.12 * wob(t * 24, cos(a) * 3, sin(a) * 3, 3))))
    cups = [h.part(*cup(2.5, 1.9)), h.part(('dish2', vessel(2.5, 1.9, 0.3, 0.35, foot=1.7, round_=0.8, seg=34)), ('chutney', level(2.16, 1.5, 0.5, 30, ripple=0.04)))]
    mouth = lambda x, y, z, t, w=3.4: [Slot('filling', (x, y, z), (w, w, 1.6), turn=t)]
    h.variant('v01', [On(roll, (0, 1.8, 0), turn=-8), On(fill_, (0, 1.8, 0), turn=-8), On(cups[0], (-5.0, -4.6, 0)), On(cups[1], (1.2, -5.0, 0))], mouth(14.4, -0.6, 0, 0) + [Slot('onion', (14.2, -0.8, 1.2), (3, 3, 1))])
    R, A = 13.0, math.radians(56)
    w = sector(R, A, 48, 0.4)
    tri = h.part(('crepe', join(slab(w, 0.28, 0.1, (0.7, 0.9), 1.0, rings=9, top=lambda x, y: 0.1 * wob(x, y, 0, 2)), place(slab(w, 0.28, 0.1, (0.75, 0.95), 1.0, rings=9, top=lambda x, y: 0.9 * smooth(1.0, 0.3, math.hypot(x / 5.4, (y - 1.0) / 5.2)) + 0.12 * wob(x * 1.4, y * 1.4, 0, 4), bottom=lambda x, y: 0.9 * smooth(1.0, 0.3, math.hypot(x / 5.4, (y - 1.0) / 5.2))), (0, 0, 1.1)))), ('puree2', place(slab([(x * 0.94, y * 0.94) for x, y in w], 1.1, 0.4, side=0.7, rings=5, top=lambda x, y: 0.7 * smooth(1.0, 0.3, math.hypot(x / 5.4, (y - 1.0) / 5.2))), (0, 0, 0.18))))
    h.variant('v02', [On(tri, (-1.0, 0.8, 0), turn=168), On(cups[0], (7.6, -4.2, 0)), On(cups[1], (9.6, 1.0, 0))], mouth(-5.4, -5.8, 0, 0, 4.4) + [Slot('onion', (-5.2, -6.0, 1.2), (3.6, 3, 1))])
    con = h.part(('crepe', thick(26, 48, lambda u, v: (lambda a, r: (r * cos(a) * (1 - 0.06 * v), r * sin(a) * (1 - 0.06 * v), 0.1 + 15.5 * u))(TAU * 1.2 * v, 6.6 * (1 - u) ** 0.9 + 0.12), 0.17, spots)))
    h.variant('v03', [On(con), On(cups[0], (9.4, -2.8, 0)), On(cups[1], (-9.0, -3.2, 0))], mouth(2.0, -8.8, 0, 0, 5.0) + [Slot('onion', (2.0, -8.8, 1.2), (4, 3, 1))])
    fold = h.part(('crepe', thick(26, 24, lambda u, v: (lambda a, x: (x, 4.2 * cos(a) * (1 if v < 0.5 else 1.0), 1.6 + 1.5 * sin(a) + 0.12 * sin(x * 2)))(pi * (0.62 + 1.1 * v), (u - 0.5) * 21), 0.17, spots)), ('puree2', tube([(-10.0, -0.4, 1.4), (0, -0.5, 1.5), (10.2, -0.4, 1.4)], 1.35, 26, 12, flat=0.8, section=lambda t, a: 1 + 0.12 * wob(t * 24, cos(a) * 3, sin(a) * 3, 5))))
    h.variant('v04', [On(fold, (0, 1.8, 0.2), turn=-6), On(cups[0], (-4.6, -5.6, 0)), On(cups[1], (1.8, -5.8, 0))], mouth(12.2, -0.8, 0, 0) + [Slot('onion', (2.4, 1.2, 3.2), (9, 2.4, 1))])


@hero
def rosti_egg(h):
    c = chance(4)
    def cake(r, seed):
        s = chance(seed)
        base = lathe([(0, 1.5), (r * 0.6, 1.5), (r * 0.92, 1.35), (r, 0.8), (r * 0.94, 0.2), (r * 0.6, 0), (0, 0)], 18, 44, shape=lambda a: 1 + 0.03 * sin(a * 5 + seed) + 0.02 * sin(a * 11), bump=lambda x, y, z: 0.14 * wob(x * 1.8, y * 1.8, z * 2, seed))
        shreds = many(64, lambda i: (lambda f, a, t: place(tube([(-0.95, 0, -0.05), (0, 0.1, 0.1), (0.95, 0, -0.05)], 0.15, 4, 5, ends=0.3), (r * f * cos(a), r * f * sin(a), 1.5 if f < 0.9 else 0.9), turn=t))(min(1.0, math.sqrt((i + 0.5) / 56)), i * 2.4, s.uniform(0, 180)))
        return h.part(('rostiCake', base), ('fries', shreds))
    big, mid = cake(6.2, 2), cake(5.2, 7)
    e = h.part(*fried_egg(3.7, 3))
    T = lambda x, y, z, w=5.4: [Slot('topping', (x, y, z), (w, w * 0.8, 1.8))]
    h.variant('v01', [On(big), On(e, (0.4, 0.4, 4), group='egg')], T(0, -0.6, 1.6, 9.4))
    h.variant('v02', [On(mid, (-5.8, 0.8, 0)), On(mid, (5.6, -0.6, 0), turn=70), On(e, (-5.8, 0.8, 4), group='egg', scale=0.9), On(e, (5.6, -0.6, 4), turn=60, group='egg2', scale=0.9)], T(-5.8, 0.4, 1.6, 8) + T(5.6, -1.0, 1.6, 8))
    h.variant('v03', [On(mid), On(mid, (0.3, 0.2, 1.65), turn=50), On(mid, (-0.1, 0, 3.3), turn=110), On(e, (0, 0.2, 7), group='egg', scale=0.95)], T(0, -0.4, 4.9, 8) + T(7.2, -3.2, 0, 4.4))
    h.variant('v04', [On(pan(h, 9.6, 3.2)), On(big, (0, 0, 0.5), scale=(1.28, 1.28, 1)), On(e, (-1.0, 1.2, 5), group='egg', scale=1.05)], T(1.2, -1.2, 2.1, 11))


@hero
def shepherds_pie(h):
    ridged = lambda x, y: 0.22 * sin(x * 2.1 + 0.7 * sin(y * 0.9)) + 0.1 * wob(x, y, 0, 3)
    def mash(s, seed=2, hh=1.5):
        return bent(lathe([(0, hh), (0.4, hh * 0.98), (0.75, hh * 0.85), (0.93, hh * 0.5), (0.97, 0.1), (0.94, -0.3), (0, -0.3)], 22, 64, shape=s), lambda x, y, z: (x, y, z + (ridged(x, y) if z > 0.4 else 0)))
    peaks = lambda a, b, n, hh: many(n, lambda i: (lambda f, t: place(blob(0.6, i, 0.3, rows=4, seg=9, stretch=(0.5, 1.5, 0.2)), (a * f * cos(t), b * f * sin(t), hh + ridged(a * f * cos(t), b * f * sin(t)) + 0.04 - 0.4 * f ** 3)))(math.sqrt((i + 0.5) / n) * 0.85, i * 2.4))
    box = dishbox(h, 9.8, 6.8, 4.6)
    top = h.part(('mash', mash(boxy(9.0, 6.0, 7))), ('gratin', peaks(8.6, 5.6, 26, 1.5)))
    T = lambda x, y, z, w, d: [Slot('cheese', (x, y, z), (w, d, 1))]
    V = lambda x, y, z, w=4.6, d=3.4: [Slot('veg', (x, y, z), (w, d, 1.6))]
    h.variant('v01', [On(box), On(top, (0, 0, 3.8))], T(0, 0, 5.4, 14, 9) + V(0, -10.0, 0, 7, 3))
    sq = oval(5.0, 4.0, 36, 8)
    block = h.part(('filling2', slab(sq, 2.6, 0.5, (0.4, 0.5), 0.6, rings=3, top=lambda x, y: 0.1 * wob(x * 2, y * 2, 0, 3), bow=0.15)), ('mash', place(slab([(x * 1.02, y * 1.02) for x, y in sq], 1.9, 0.6, side=0.6, rings=10, top=ridged), (0, 0, 2.4))), ('gratin', place(peaks(4.6, 3.6, 14, 1.9), (0, 0, 2.4))))
    bits = h.part(('mince', many(40, lambda i: (lambda t: place(blob(0.34 + 0.1 * (i % 3), i, 0.35, rows=4, seg=7), (t[0], t[1], 0.3 + 0.28 * (i % 7))))(sq[(i * 7) % 36]))))
    gr = h.part(('gravy', slab(oval(7.4, 5.8, 48, rough=0.14, seed=4), 0.28, 0.12, side=0.8, rings=4)))
    h.variant('v02', [On(gr), On(block, (0, 0, 0.1), turn=24), On(bits, (0, 0, 0.1), turn=24)], T(0, 0, 4.5, 8, 6) + V(4.4, -4.8, 0.2))
    r = h.part(('dish', ramekin(5.4, 4.6)))
    cap = h.part(('mash', mash(lambda a: 5.0, hh=1.9)), ('gratin', peaks(4.6, 4.6, 14, 1.9)))
    h.variant('v03', [On(p, (x, y, z), turn=x * 12) for x, y in ((-6.0, 0.8), (6.0, -0.6)) for p, z in ((r, 0), (cap, 4.0))], T(-6.0, 0.8, 6.0, 7, 7) + T(6.0, -0.6, 6.0, 7, 7) + V(0, -6.2, 0))
    mound_ = h.part(('filling2', heap(5.2, 1.9, 3, 0.3, 44, 9, freq=1.4)), ('mash', place(mash(lambda a: 4.6 * (1 + 0.05 * sin(a * 3)), hh=2.0), (0.4, 0.8, 1.6))), ('gratin', place(peaks(4.0, 4.0, 12, 2.0), (0.4, 0.8, 1.6))))
    h.variant('v04', [On(gr, scale=(0.95, 0.95, 1)), On(mound_, (0, 0, 0.1)), On(h.part(('mince', many(30, lambda i: place(blob(0.36 + 0.1 * (i % 3), i, 0.35, rows=4, seg=7), (5.0 * cos(i * 0.1 - 2.9), 4.6 * sin(i * 0.1 - 2.9) * (0.9 + 0.1 * (i % 3)), 0.5 + 0.25 * (i % 3)))))))], T(0.4, 0.8, 3.8, 7, 7) + V(5.8, -4.4, 0.1))


@hero
def steak_frites(h):
    sticks = [h.part(('fries', fry(7.4, 0.72, 1))), h.part(('fries', fry(6.4, 0.68, 4))), h.part(('fries', fry(8.0, 0.7, 7)))]
    c = chance(9)
    heap_ = lambda x, y, n=24, rx=4.6, ry=4.2, hh=3.2, z=0.5: [On(sticks[i % 3], (x + rx * f * cos(a) * 0.75, y + ry * f * sin(a) * 0.75, z + hh * (1 - f * f)), turn=c.uniform(0, 180), tip=c.uniform(-14, 14)) for i, (f, a) in enumerate((math.sqrt((i + 0.5) / n), i * 2.4) for i in range(n))]
    pat = h.part(('butterPat', bent(slab(oval(1.25, 1.1, 28, 5), 0.7, 0.2, side=0.6), lambda x, y, z: (x, y, z - 0.05 * x))))
    jus = h.part(('gravy', slab(oval(6.4, 4.6, 48, rough=0.14, seed=3), 0.22, 0.1, side=0.8, rings=4)))
    S_ = lambda x, y, t, w=9.0, d=14.6, z=0.12: [Slot('steak', (x, y, z), (w, d, 3), turn=t)]
    sd = lambda x, y, w=5.4, d=4.6: [Slot('side', (x, y, 0), (w, d, 2))]
    h.variant('v01', [On(jus, (-4.0, -0.6, 0))] + heap_(5.2, 2.4) + [On(pat, (-4.0, -0.4, 6), turn=20, group='pat')], S_(-4.0, -0.4, 24) + sd(3.8, -5.6))
    thick_ = h.part(('steakWhole', slab(rounded([(-5.8, -2.6), (-1, -4.0), (5.0, -3.4), (6.6, 0.4), (3.6, 3.8), (-3.4, 3.6), (-6.6, 1.0)], 1.8, 60), 2.3, 0.7, (0.8, 0.9), 0.9, rings=9, top=lambda x, y: 0.18 * wob(x * 0.8, y * 0.8, 0, 2))), ('sear2', many(5, lambda i: bent(bar(-4.6 + i * 1.2, -2.6 + abs(i - 2) * 0.3, -3.0 + i * 1.9, 2.8 - abs(i - 2) * 0.3, 0.42, 0.1), lambda x, y, z: (x, y, z + 2.34 + 0.18 * wob(x * 0.8, y * 0.8, 0, 2))))))
    h.variant('v02', [On(jus, (-3.6, -0.8, 0)), On(thick_, (-3.6, -0.6, 0.12), turn=16)] + heap_(6.2, 2.6) + [On(pat, (-3.2, -0.4, 6), turn=20, group='pat')], sd(5.0, -5.4))
    paper = h.part(('paperRed', lathe([(0, 0), (0.5, 0.1), (2.2, 4.8), (3.7, 9.0), (3.75, 9.2), (3.55, 9.2), (2.0, 5.0), (0, 0.9)], seg=40, smoothly=False)))
    ring_ = h.part(('steel', join(lathe([(0, 0.4), (3.6, 0.4), (3.8, 0.2), (3.6, 0), (0, 0)], seg=36, smoothly=False), hoop(2.65, 5.4, 0.2, 0.2, 36), *[tube([(3.3 * cos(a), 3.3 * sin(a), 0.2), (3.0 * cos(a), 3.0 * sin(a), 3.0), (2.75 * cos(a), 2.75 * sin(a), 5.4)], 0.17, 8, 7) for a in (0.6, 2.7, 4.8)])))
    up = [On(sticks[i % 3], (7.0 + 2.3 * f * cos(t), 3.0 + 2.3 * f * sin(t), 10.2 + 1.2 * (1 - f)), turn=math.degrees(t) + 90, tip=90 + 15 * f) for i, (f, t) in enumerate((math.sqrt((i + 0.4) / 20), i * 2.4) for i in range(20))]
    h.variant('v03', [On(jus, (-4.0, -1.0, 0)), On(ring_, (7.0, 3.0, 0)), On(paper, (7.0, 3.0, 0.6))] + up + [On(pat, (-4.0, -0.8, 6), turn=20, group='pat')], S_(-4.0, -0.8, 30) + sd(4.6, -5.6))
    h.variant('v04', [On(jus, (-4.4, 0.4, 0))] + heap_(5.4, 4.2, 20, 4.2, 3.4, 2.8) + [On(pat, (-4.2, 0.6, 6), turn=20, group='pat')], S_(-4.2, 0.4, 18, 8.4, 13.6) + sd(4.8, -4.8, 7.4, 5.4))


@hero
def carbonara(h):
    nest = lambda r, n, seed, hh: h.part(('noodles3', noodles(r, 0.5, n, 0.19, seed, n=24, heaped=hh)))
    a, b = nest(7.0, 26, 3, 2.4), nest(4.4, 16, 8, 1.8)
    bed = h.part(('noodles3', heap(6.2, 2.0, 4, 0.2, 40, 8)))
    gloss = h.part(('carbSauce', slab(oval(7.8, 7.2, 52, rough=0.1, seed=4), 0.3, 0.14, side=0.8, rings=5)))
    yolk = h.part(('eggYolk', lathe([(0, 1.75), (0.8, 1.62), (1.5, 1.0), (1.7, 0.4), (1.3, 0), (0, 0)], 16, 30)))
    fleck = h.part(('pepperFleck', many(36, lambda i: place(blob(0.1 + 0.04 * (i % 3), i, 0.4, rows=3, seg=5), (5.2 * math.sqrt((i + 1) / 36) * cos(i * 2.4), 5.2 * math.sqrt((i + 1) / 36) * sin(i * 2.4), 3.5 - 2.2 * ((i + 1) / 36) ** 1.2)))))
    P = h.part(('dish', lathe([(0, 0), (5, 0), (6.4, 0.6), (9.4, 1.8), (11.4, 2.2), (11.6, 2.45), (11.2, 2.5), (9.0, 2.2), (6.6, 1.1), (4, 0.8), (0, 0.8)], 26, 56)))
    T = lambda z, k=1.0: [Slot('meat', (-0.4, -2.2 * k, z - 0.8), (9 * k, 5 * k, 1.4)), Slot('meat', (0.6, 3.0 * k, z - 0.8), (8 * k, 3.6 * k, 1.4)), Slot('cheese', (0, -0.6, z - 0.4), (9 * k, 8 * k, 1))]
    h.variant('v01', [On(P), On(gloss, (0, 0, 0.8)), On(bed, (0, 0, 0.8)), On(a, (0, 0, 0.9)), On(b, (0, 0, 2.6)), On(fleck, (0, 0, 1.4)), On(yolk, (0, 0.2, 7), group='yolk')], T(4.6))
    tw = h.part(('noodles3', join(*[tube([((1.5 + 0.5 * sin(z * 1.1 + k)) * cos(z * 2.2 + k * 2.1), (1.5 + 0.5 * sin(z * 1.1 + k)) * sin(z * 2.2 + k * 2.1), z) for z in np.linspace(0, 7.0, 24)], 0.23, 28, 5, ends=0) for k in np.linspace(0, 3, 8)], place(blob(1.5, 3, 0.1, rows=8, seg=12, stretch=(1, 1, 2.2)), (0, 0, 3.5)))))
    fork = h.part(('steel', join(*[tube([(x, 0, 1.2), (x, 0, 7.0), (x * 0.9, 0, 8.4)], 0.13, 6, 6, smoothly=False) for x in (-0.66, -0.22, 0.22, 0.66)], place(slab(oval(0.85, 1.2, 24, 3), 0.28, 0.1, side=0.8, rings=2), (0, 0.14, 9.2), tip=90), tube([(0, 0, 10.0), (0, 0.2, 13.5), (0, 0.4, 17.5)], lambda t: 0.26 + 0.2 * t, 10, 8, flat=0.5))))
    h.variant('v02', [On(P), On(gloss, (0, 0, 0.8)), On(bed, (-2.0, 0.6, 0.8), scale=(0.8, 0.8, 0.8)), On(a, (-2.0, 0.6, 0.9), scale=(0.8, 0.8, 0.9)), On(tw, (4.2, -1.6, 0.9)), On(fork, (4.2, -1.6, 1.0)), On(fleck, (-2.0, 0.6, 0.9), scale=0.8), On(yolk, (-2.2, 0.6, 7), group='yolk')], [Slot('meat', (-2.2, -2.6, 2.4), (7, 4, 1.4)), Slot('cheese', (-2.0, 0, 3.2), (7, 6, 1))])
    d = h.part(('stone', bowl(9.0, 5.8, 4.4)))
    h.variant('v03', [On(d), On(bed, (0, 0, 2.8), scale=(1.18, 1.18, 1)), On(a, (0, 0, 2.9), scale=(1.04, 1.04, 1)), On(fleck, (0, 0, 3.0)), On(yolk, (0, 0.2, 9), group='yolk')], T(6.2))
    w = h.part(('dish', lathe([(0, 0), (6, 0), (8.2, 0.4), (12.0, 1.5), (12.4, 1.8), (12.0, 1.9), (8.2, 0.85), (6, 0.6), (0, 0.6)], 22, 60)))
    h.variant('v04', [On(w), On(gloss, (0, 0, 0.6), scale=(1.1, 1.0, 1)), On(bed, (0, 0, 0.6), scale=(1.25, 0.95, 0.8)), On(a, (0, 0, 0.7), scale=(1.2, 0.95, 0.85)), On(fleck, (0, 0, 0.5), scale=(1.2, 1, 1)), On(yolk, (0, 0.2, 7), group='yolk')], T(3.6, 1.1))


@hero
def shakshuka_toast(h):
    big = h.part(*bread(slice_shape(1.06), 1.7, toasted=0.4))
    red = h.part(('red', place(bent(heap(1, 1.2, 4, 0.36, 52, 11, power=3.2, freq=1.8, fine=0.1, shape=lambda a: 4.5 / (abs(cos(a)) ** 4 + abs(sin(a)) ** 4) ** 0.25 * (1 + 0.04 * sin(a * 5))), lambda x, y, z: (x, y, z - 0.5 * math.exp(-(x * x + y * y) / 4))), (0, 0.2, 1.62))))
    runs_ = h.part(('red', join(*[tube([(x, -4.0, 2.2), (x, -4.85, 1.9), (x + 0.05, -5.0, 0.9 - 0.3 * abs(sin(x)))], lambda t: 0.36 + 0.08 * t, 10, 7, flat=0.8) for x in (-2.6, 0.4, 2.9)])))
    e = h.part(*fried_egg(3.1, 5))
    T = lambda x, y, t, z=2.6: [Slot('tomato', (x - 0.4, y - 2.6, z), (6.4, 3.0, 1.2), turn=t), Slot('side', (x + 0.6, y + 2.8, z), (6.4, 3.0, 1.4), turn=t)]
    one = lambda x, y, t, k='': [On(big, (x, y, 0), turn=t), On(red, (x, y, 0), turn=t), On(runs_, (x, y, 0), turn=t), On(e, (x, y + 0.2, 6), turn=t, group='egg' + k)]
    h.variant('v01', one(0, 0, 10), T(0, 0, 10))
    h.variant('v02', one(-5.8, 0.8, 10) + one(5.8, -0.8, -8, '2'), T(-5.8, 0.8, 10) + T(5.8, -0.8, -8))
    h.variant('v03', one(-3.4, 0.6, 12) + [On(big, (7.4, 1.8, 0), turn=-20)], T(-3.4, 0.6, 12))
    board = h.part(('wood', slab(oval(13.2, 7.4, 60, 8), 1.2, 0.35, (0.6, 0.7), 0.8, rings=4)))
    h.variant('v04', [On(board)] + [On(s.part, (s.at[0], s.at[1], s.at[2] + 1.2), turn=s.turn, group=s.group) for s in one(-6.0, 0.2, 6) + one(6.0, -0.2, -6, '2')], [Slot(s.name, (s.at[0], s.at[1], s.at[2] + 1.2), s.size, turn=s.turn) for s in T(-6.0, 0.2, 6) + T(6.0, -0.2, -6)])


@hero
def bibimbap(h):
    Z = 6.0
    bed = h.part(('grains', bent(lathe([(0, Z + 0.5), (4, Z + 0.45), (7.2, Z + 0.2), (8.5, Z - 0.1), (8.2, Z - 0.8), (0, Z - 0.8)], 24, 52), lambda x, y, z: (x, y, z + (0.07 * abs(sin(x * 8.1) * sin(y * 9.3)) if z > Z - 0.3 else 0)))))
    pot = h.part(('iron', join(lathe([(0, 0), (4.6, 0), (6.4, 0.5), (8.8, 3.0), (9.4, 5.6), (9.5, 7.2), (9.2, 7.4), (8.8, 7.2), (8.7, 5.6), (8.0, 3.2), (6.0, 1.2), (0, 0.9)], 30, 52), *[place(slab(oval(1.2, 1.9, 24, 4), 0.8, 0.3, side=0.8, rings=2), (s * 9.8, 0, 5.8)) for s in (1, -1)])))
    tray = h.part(('wood', slab(oval(10.6, 10.0, 56, 5), 1.0, 0.3, (0.6, 0.7), 0.8, rings=4)))
    e = h.part(*fried_egg(3.3, 4))
    ses = h.part(('sesame', many(16, lambda i: place(blob(0.13, 1, 0, rows=3, seg=5, stretch=(0.7, 1.3, 0.5)), (1.4 * math.sqrt(i / 16) * cos(i * 2.4) + 1.6, 1.4 * math.sqrt(i / 16) * sin(i * 2.4), 0), turn=i * 40))))
    seg = lambda z, n=6, r=5.2, w=5.0, d=4.6: [Slot('meat' if i == 4 else 'veg', (r * cos(0.35 + i * TAU / n), r * sin(0.35 + i * TAU / n), z), (w, d, 2), turn=math.degrees(0.35 + i * TAU / n) - 90) for i in range(n)]
    h.variant('v01', [On(tray), On(pot, (0, 0, 1.0)), On(bed, (0, 0, 1.0)), On(e, (0, 0, 12), group='egg')], seg(Z + 1.4))
    h.variant('v02', [On(h.part(('dish', bowl(9.6, 7.0, 4.6)))), On(bed), On(e, (0, 0, 11), group='egg')], seg(Z + 0.4))
    h.variant('v03', [On(pot), On(bed), On(e, (1.0, 0.8, 11), group='egg')], [Slot('veg', (-0.4, -0.4, Z + 0.4), (13, 12, 2)), Slot('meat', (-3.0, -3.0, Z + 0.4), (5.4, 5.0, 2))])
    h.variant('v04', [On(tray), On(pot, (0, 0, 1.0)), On(bed, (0, 0, 1.0)), On(h.part(('chiliDab', lathe([(0, 1.5), (0.7, 1.3), (1.5, 0.6), (1.6, 0.1), (0, 0)], 12, 24))), (3.0, -1.4, Z + 1.8)), On(e, (-0.6, 0.6, 12), group='egg')], seg(Z + 1.4))


run()
