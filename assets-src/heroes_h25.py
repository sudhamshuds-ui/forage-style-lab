"""H25 to H31: french toast, shawarma, coleslaw; fried rice, mochi, pavlova; cheesecake jar, curry, croque; katsu, fondue, enchiladas; granola, guacamole, samosas; onigiri, salmon, calzone; breakfast, bagel, pad thai."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_kit import *

FRUIT = lambda x, y, w=4.8, d=4.4: [Slot('fruit', (x, y, 0), (w, d, 1.8))]


def fried_egg(r=3.4, seed=2):
    """A fried egg: a ruffled white, a domed yolk. Roles eggWhite and eggYolk."""
    white = slab(oval(r, r * 0.94, 52, rough=0.12, seed=seed), 0.42, 0.18, side=0.75, rings=8, top=lambda x, y: 0.1 * wob(x * 1.2, y * 1.2, 0, seed) + 0.22 * math.exp(-(x * x + y * y) / 2.6))
    yolk = place(lathe([(0, 0.95), (0.6, 0.88), (1.15, 0.5), (1.3, 0.1), (1.0, -0.15), (0, -0.15)], 12, 26), (0.1, 0.1, 0.42))
    return ('eggWhite', white), ('eggYolk', yolk)


def rice_dome(r, hh, s=1, flat=1.6):
    grain = lambda x, y, z: 0.07 * abs(sin(x * 8.1 + s) * sin(y * 9.3 + 2 * s)) + 0.05 * wob(x, y, z, s)
    return lathe([(0, hh), (r * 0.4, hh * 0.95), (r * 0.75, hh * 0.68), (r * 0.96, hh * 0.28), (r, 0.12), (r * 0.8, 0), (0, 0)], 26, 44, bump=grain)


def pan(h, r=11.4, hh=3.8, handle=True):
    parts = [vessel(r, hh, 0.5, 0.5, foot=r - 1.4, round_=1.4, seg=56)]
    if handle:
        parts.append(place(bent(slab(rounded([(-1.1, 0), (1.1, 0), (1.5, 9.6), (-1.5, 9.6)], [0.2, 0.2, 1.4, 1.4], 36), 0.8, 0.3, side=0.8), lambda x, y, z: (x, y, z + 0.8 * smooth(0, 5, y))), ((r - 2.4) * 0.98, -(r - 2.4) * 0.7, hh - 1.6), turn=-126))
    return h.part(('iron', join(*parts)))


def dishbox(h, a, b, hh, role='dish'):
    ear = lambda s: place(bent(slab(oval(1.2, b * 0.4, 32, 4), 0.6, 0.25, side=0.8, rings=2), lambda x, y, z: (x, y, z)), (s * (a + 0.5), 0, hh - 0.8))
    return h.part((role, join(lathe([(0, 0), (0.55, 0), (0.88, 0), (0.94, 0.4), (1.0, hh), (0.985, hh + 0.14), (0.95, hh), (0.9, 0.9), (0.85, 0.5), (0, 0.5)], seg=80, shape=boxy(a, b, 8), smoothly=False), ear(1), ear(-1))))


@hero
def french_toast(h):
    c = chance(3)
    thick_ = slice_shape(0.95, 48)
    toast_ = h.part(('eggToast', slab(thick_, 1.9, 0.45, (0.8, 0.95), 0.6, rings=6, top=lambda x, y: 0.1 * wob(x * 1.3, y * 1.3, 0, 3))), ('loaf', hoop_of([(1.0, 0.45), (1.02, 0.95), (1.0, 1.45), (0.965, 1.45), (0.965, 0.45)], 48, lambda a: _edge(thick_, a))))
    pat = h.part(('butterPat', bent(slab(oval(1.25, 1.1, 28, 5), 0.7, 0.2, side=0.6), lambda x, y, z: (x, y, z - 0.05 * x))))
    def syr(z, seed):
        return h.part(('syrup', place(coat([(0, 0.12), (2.6, 0.1), (4.4, -0.02), (4.9, -0.5), (5.0, -1.6), (5.0, -4.6)], lambda a: 3.8 + 2.8 * max(0, 0.6 * sin(a * 4 + seed) + 0.5 * sin(a * 3 + seed * 2)) ** 1.2, 0.17, 60, 14, shape=lambda a: _edge(thick_, a) / 5.0 * 1.03, bead=0.8), (0, 0.2, z))))
    on = lambda x, y, z, w=6.4, d=5.6: [Slot('fruit', (x, y, z), (w, d, 1.8))]
    cr = lambda x, y, z: [Slot('cream', (x, y, z), (2.8, 2.8, 2.6))]
    h.variant('v01', [On(toast_, (0, 0, 0), turn=8), On(toast_, (0.3, 0.1, 1.95), turn=-10), On(toast_, (-0.1, 0.2, 3.9), turn=14), On(syr(5.9, 1), turn=14), On(pat, (1.8, 2.0, 6.2), turn=20)], on(-0.6, -1.0, 6.0) + cr(2.6, -0.6, 6.0))
    h.variant('v02', [On(toast_, (-5.2, 0.4, 0), turn=10), On(toast_, (-0.4, 0.2, 1.1), turn=4, roll=-13), On(toast_, (4.4, 0, 1.6), turn=-2, roll=-15), On(pat, (0.2, 1.8, 3.4), turn=20, roll=-13), On(h.part(('syrup', slab(oval(6.6, 2.2, 48, rough=0.16, seed=3), 0.2, 0.09, side=0.6, rings=6))), (0.2, -0.6, 3.25), roll=-8)], on(-5.6, -0.6, 2.0, 5.4, 6) + cr(5.8, -1.0, 4.6))
    stick = h.part(('eggToast', slab(rounded([(-1.1, -4.2), (1.1, -4.2), (1.1, 4.2), (-1.1, 4.2)], 0.35, 36), 1.8, 0.4, (0.8, 0.9), 0.85, rings=3, top=lambda x, y: 0.06 * wob(x * 2, y, 0, 2))))
    dip = h.part(*cup(2.9, 2.0))
    h.variant('v03', [On(stick, (-3.6 + i * 2.5, 0.8, 0), turn=6) for i in range(4)] + [On(stick, (0, -0.4 + i * 2.6, 1.85), turn=92) for i in range(2)] + [On(dip, (8.2, -2.6, 0)), On(pat, (0, 1.0, 3.8), turn=20)], on(-0.4, -5.6, 0, 7, 3.4) + cr(-6.8, -3.0, 0))
    h.variant('v04', [On(toast_, turn=8), On(h.part(('cream', slab([(x * 0.94, y * 0.94) for x, y in thick_], 0.9, 0.4, side=0.6, rings=3, top=lambda x, y: 0.08 * wob(x * 2, y * 2, 0, 4)))), (0, 0, 1.85), turn=8), On(toast_, (0.1, 0.1, 2.7), turn=2), On(syr(4.7, 2), turn=2), On(pat, (1.8, 2.0, 5.0), turn=20)], on(-0.6, -1.0, 4.8) + cr(2.6, -0.6, 4.8))


def _edge(outline, a):
    """How far an outline reaches from its middle at an angle."""
    cx, cy = sum(p[0] for p in outline) / len(outline), sum(p[1] for p in outline) / len(outline)
    best, r = 9, 1
    for x, y in outline:
        d = abs((math.atan2(y - cy, x - cx) - a + pi) % TAU - pi)
        if d < best:
            best, r = d, math.hypot(x - cx, y - cy)
    return r


@hero
def shawarma(h):
    c = chance(4)
    def shave(seed):
        s = chance(seed)
        return h.part(('shaved', thick(10, 4, lambda u, v: ((v - 0.5) * 1.5, (u - 0.5) * 4.6, 0.5 + 0.34 * sin(u * 7 + seed) + 0.14 * sin(v * 5 + seed * 2)), 0.3, lambda u, v, side: 0.5 + 0.5 * abs(2 * v - 1))))
    sh = [shave(i) for i in (1, 3, 6)]
    def pile(x, y, z, rx, ry, hh, n):
        out = []
        for i in range(n):
            f, a = math.sqrt((i + 0.4) / n), i * 2.4
            out.append(On(sh[i % 3], (x + rx * f * cos(a), y + ry * f * sin(a), z + hh * (1 - f * f) + c.uniform(0, 0.3)), turn=math.degrees(a) + c.uniform(-50, 50), tip=c.uniform(-12, 12), roll=c.uniform(-16, 16)))
        return out
    mound_ = h.part(('core', heap(1, 1, 3, 0.2, 36, 8)))
    drz = h.part(('sauce', join(*[tube([(-3.8 + 7.6 * t, -2.4 + i * 1.6 + 0.6 * sin(t * 8 + i), 2.9 - 0.16 * ((-3.8 + 7.6 * t) ** 2) * 0.5 - 0.2 * (-2.4 + i * 1.6) ** 2) for t in np.linspace(0, 1, 14)], 0.18, 22, 6) for i in range(4)])))
    bread_ = h.part(('tortilla', bent(slab(oval(6.4, 5.8, 52), 0.5, 0.2, (0.6, 0.7), 0.8, rings=7, top=lambda x, y: 0.12 * wob(x * 0.8, y * 0.8, 0, 3)), lambda x, y, z: (x, y, z + 0.05 * max(0, abs(x) - 3) ** 2))))
    veg = lambda *l: [Slot('veg', (x, y, 0), (w, d, 2)) for x, y, w, d in l]
    h.variant('v01', [On(bread_, (2.2, 3.4, 0), turn=20), On(mound_, (-1.0, 0.2, 0.6), scale=(4.6, 3.8, 1.8))] + pile(-1.0, 0.2, 0.9, 4.6, 3.8, 1.9, 26) + [On(drz, (-1.0, 0.4, 1.4))], veg((6.6, -2.6, 5.4, 5.0), (-7.4, -4.0, 5.0, 4.6), (0.4, -6.4, 6.4, 3.6)))
    roll = h.part(('tortilla', place(lathe([(0, 11), (1.6, 10.9), (2.5, 10.0), (2.8, 7), (2.9, 2.0), (2.95, 0.2), (2.7, 0.05), (2.55, 0.8), (2.4, 1.6), (0, 1.6)], 26, 34, shape=lambda a: 1 + 0.03 * sin(a * 3)), tip=-90)), ('core', place(heap(2.4, 1.0, 4, 0.3, 30, 7), (0, 1.5, 0), tip=90)))
    paper = h.part(('paper', place(lathe([(0, 11.3), (1.9, 11.1), (2.9, 10), (3.1, 7), (3.15, 5.0), (3.0, 4.95), (2.9, 7), (2.6, 9.6), (0, 10.8)], 18, 26, shape=lambda a: 1 + 0.03 * sin(a * 8)), tip=-90)))
    def wrapped(x, y, t):
        m = Matrix.Translation((x, y, 3.1)) @ Matrix.Rotation(math.radians(t), 4, 'Z') @ Matrix.Rotation(math.radians(-14), 4, 'X')
        return [On(roll, (x, y, 3.1), turn=t, tip=-14), On(paper, (x, y, 3.1), turn=t, tip=-14)], [Slot('mouth', tuple(m @ Vector(p)), (1.9, 1.9, 1.2), turn=t, tip=90 - 14) for p in ((-0.9, 0.5, 0.6), (0.9, 0.5, 0.4), (0, 0.5, -0.9))]
    a, sa = wrapped(-3.6, -2.4, 16)
    b, sb = wrapped(3.8, -1.2, -12)
    h.variant('v02', a + b, sa + sb)
    pocket = h.part(('tortilla', bent(thick(16, 22, lambda u, v: (lambda x, w: (x, (v - 0.5) * 2 * w * 0.36 + (0.9 if v > 0.5 else -0.9) * smooth(0, 0.16, abs(v - 0.5)), w * 1.25 * abs(2 * v - 1) ** 0.9))((u - 0.5) * 12.4, 5.0 * max(0.12, 1 - abs(2 * u - 1) ** 2.4) ** 0.5), 0.5), lambda x, y, z: (x, y, z + 0.4))))
    h.variant('v03', [On(pocket, (0, 0, 0), turn=8), On(mound_, (0, 0, 2.0), turn=8, scale=(4.6, 1.5, 2.2))] + [On(sh[i % 3], (-4 + i * 1.0, c.uniform(-0.3, 0.3), 4.2 + c.uniform(0, 0.5)), turn=80 + c.uniform(-30, 30), tip=c.uniform(-20, 20)) for i in range(9)], [Slot('veg', (0, -0.4, 4.6), (9, 2.2, 1.8), turn=8)])
    h.variant('v04', [On(bread_, (-6.2, 2.6, 0), turn=10), On(bread_, (-5.6, 2.2, 0.6), turn=40, scale=0.92), On(mound_, (3.4, 0.8, 0), scale=(4.6, 4.2, 1.9))] + pile(3.4, 0.8, 0.4, 4.6, 4.2, 2.0, 26) + [On(drz, (3.4, 0.8, 0.9))], veg((-4.6, -5.4, 5.4, 4.0), (2.0, -6.2, 5.6, 3.6)))


@hero
def coleslaw(h):
    c = chance(5)
    def shreds(r, hh, n, seed, role):
        s = chance(seed)
        out = []
        for i in range(n):
            f, a = math.sqrt(s.random()), s.uniform(0, TAU)
            x, y, t = r * f * cos(a) * 0.86, r * f * sin(a) * 0.86, s.uniform(0, TAU)
            L = s.uniform(1.1, 2.2)
            z = hh * (1 - f ** 2.2)
            out.append(tube([(x - L * cos(t), y - L * sin(t), z - 0.1), (x + 0.4 * sin(t), y - 0.4 * cos(t), z + s.uniform(0.15, 0.6)), (x + L * cos(t), y + L * sin(t), z - 0.1)], 0.17, 6, 5, flat=0.6, ends=0))
        return join(*out)
    top = h.part(('slawPale', shreds(5.6, 2.2, 70, 2, '')), ('slawGreen', shreds(5.6, 2.4, 42, 6, '')))
    bed = h.part(('cream', heap(6.0, 2.1, 3, 0.2, 40, 9)))
    mix = h.part(('slawMix', shreds(5.4, 2.6, 30, 11, '')))
    stuff = lambda z, k=1.0, x=0, y=0: [On(bed, (x, y, z), scale=(k, k, 1)), On(top, (x, y, z), scale=(k, k, 1)), On(mix, (x, y, z), scale=(k, k, 1))]
    piece = lambda z, w, x=0, y=0: [Slot('mix', (x, y, z), (w, w, 1.6))]
    h.variant('v01', [On(h.part(('dish', bowl(7.6, 4.8, 3.6, seg=48))))] + stuff(3.4, 1.05), piece(5.4, 7))
    h.variant('v02', [On(h.part(('wood', straight(4.6, 6.4, 0.5, 0.6, r2=5.0, seg=44))))] + stuff(4.6, 0.72), piece(6.4, 5))
    h.variant('v03', stuff(0, 1.0), piece(2.2, 7))
    wide = h.part(('stone', lathe([(0, 0), (4.6, 0), (5.6, 0.6), (8.6, 2.6), (9.4, 3.2), (9.1, 3.35), (8.2, 2.9), (5.6, 1.2), (0, 0.9)], 24, 52)))
    h.variant('v04', [On(wide)] + stuff(1.7, 1.2), piece(4.0, 8))


@hero
def fried_rice(h):
    c = chance(3)
    flecks = lambda r, hh, z, role: (role, many(34, lambda i: (lambda f, a: place(blob(c.uniform(0.2, 0.34), i, 0.3, rows=4, seg=6), (r * f * cos(a), r * f * sin(a), z + hh * (1 - f ** 2.6) + 0.1)))(math.sqrt((i + 0.5) / 34) * 0.9, i * 2.4)))
    top = h.part(('yellowRice', rice_dome(8.0, 2.6, 2)), flecks(8.0, 2.6, 0, 'eggBits'))
    egg = h.part(*fried_egg(3.4))
    fill_ = lambda z, w: [Slot('protein', (-3.4, 1.8, z), (5.0, 7.2, 2), turn=70), Slot('veg', (2.4, -2.6, z - 0.2), (w, 5.0, 1.6)), Slot('veg', (3.0, 3.4, z - 0.2), (5, 4.4, 1.6))]
    h.variant('v01', [On(h.part(('dish', bowl(9.2, 6.0, 4.2)))), On(top, (0, 0, 4.6)), On(egg, (0.2, 0, 9), group='egg')], fill_(6.8, 8))
    wok = h.part(('iron', join(lathe([(0, 0), (2.6, 0.02), (6.8, 1.6), (10.6, 4.8), (11.2, 5.6), (10.9, 5.7), (10.2, 4.9), (6.6, 2.1), (0, 0.6)], 30, 56), *[place(tube([(0, -1.6, 0), (1.5, -1.1, 0.4), (1.5, 1.1, 0.4), (0, 1.6, 0)], 0.34, 12, 8), (s * 10.6, 0, 5.2), turn=0 if s > 0 else 180) for s in (1, -1)])))
    h.variant('v02', [On(wok), On(top, (0, 0, 3.6), scale=(1.08, 1.08, 1)), On(egg, (0.2, 0, 8), group='egg')], fill_(5.8, 8.6))
    h.variant('v03', [On(h.part(('dish', lathe([(0, 0), (5, 0), (7.6, 0.4), (10.8, 1.5), (11.2, 1.75), (10.8, 1.85), (7.6, 0.85), (5, 0.6), (0, 0.6)], 22, 56)))), On(h.part(('yellowRice', rice_dome(6.2, 5.0, 5)), flecks(6.0, 5.0, 0, 'eggBits')), (0, 0, 0.6)), On(egg, (0, 0, 8), group='egg', scale=0.9)], [Slot('protein', (-6.6, -3.4, 1.0), (4.6, 6.4, 2), turn=20), Slot('veg', (6.4, -3.8, 1.0), (4.6, 4.6, 2)), Slot('veg', (0, -0.6, 5.0), (5.0, 5.0, 1.6))])
    half = lambda a: 1 / math.hypot(cos(a) / 10.4, sin(a) / 5.8)
    pine = h.part(('rindGold', lathe([(0, 0), (0.45, 0.02), (0.82, 1.2), (0.99, 3.6), (1.0, 4.4), (0.97, 4.5), (0.88, 4.4), (0.8, 2.8), (0, 2.2)], 28, 60, shape=half, bump=lambda x, y, z: 0.2 * max(0, sin(x * 1.9 + z * 1.6) * sin(x * 1.9 - z * 1.6 + y)) * (z < 4.0))), ('greens', many(9, lambda i: place(tube([(0, 0, 0), (1.6, 0, 1.2 + 0.3 * (i % 3)), (4.2, 0, 1.4 + 0.5 * (i % 3))], lambda t: 0.62 * (1 - t) + 0.05, 10, 6, flat=0.4), (9.6, 0, 2.4 + 0.2 * (i % 3)), turn=(i - 4) * 14))))
    h.variant('v04', [On(pine), On(top, (0, 0, 3.4), scale=(1.06, 0.58, 0.85)), On(egg, (-1.4, 0, 8), group='egg', scale=0.8)], [Slot('protein', (-5.4, 0, 5.0), (3.8, 5.2, 1.8), turn=80), Slot('veg', (4.6, -0.6, 5.0), (5.6, 4.0, 1.5))])


@hero
def mochi(h):
    soft_ = lambda s: lathe([(0, 3.5), (1.3, 3.35), (2.4, 2.5), (2.75, 1.4), (2.45, 0.4), (1.7, 0), (0, 0)], 20, 34, shape=lambda a: 1 + 0.02 * cos(a * 2 + s))
    ball = h.part(('mochi', soft_(1)))
    ball2 = h.part(('mochi2', soft_(3)))
    cut_ = h.part(('mochi', bent(soft_(2), lambda x, y, z: (x, max(y, -0.25) + (0 if y > -0.25 else (y + 0.25) * 0.03), z))), ('cream', place(slab(oval(2.12, 1.4, 36, 2.2), 0.24, 0.1, side=0.6, rings=3), (0, -0.18, 1.62), tip=90)))
    inn = lambda x, y, t=0: [Slot('heart', (x - 0.28 * sin(math.radians(-t)), y - 0.36, 1.6), (2.0, 2.0, 1.2), turn=t, tip=90)]
    h.variant('v01', [On(ball, (-5.0, 1.4, 0)), On(ball2, (0.6, 2.4, 0)), On(cut_, (4.4, -1.4, 0))], inn(4.4, -1.4) + FRUIT(-1.0, -4.2))
    h.variant('v02', [On(cut_, (-3.2, 0.4, 0)), On(cut_, (3.4, -0.2, 0))], inn(-3.2, 0.4) + inn(3.4, -0.2) + FRUIT(0.2, -5.0))
    h.variant('v03', [On(ball, (-2.8, 1.8, 0)), On(ball2, (2.9, 1.8, 0)), On(cut_, (0, -2.6, 0)), On(ball, (0, 0.9, 2.9))], inn(0, -2.6) + FRUIT(6.6, -2.8))
    h.variant('v04', [On(h.part(('stone', bowl(7.6, 3.6, 4.0, seg=48)))), On(ball, (-3.0, 1.8, 1.5)), On(ball2, (3.0, 1.8, 1.5)), On(ball, (-3.0, -2.6, 1.5)), On(ball2, (3.0, -2.6, 1.5)), On(cut_, (0, -0.4, 3.6))], inn(0, -0.4)[:0] + [Slot('heart', (0, -0.76, 5.2), (2.0, 2.0, 1.2), tip=90)] + FRUIT(10.2, -3.0))


@hero
def pavlova(h):
    crag = lambda s: (lambda x, y, z: 0.16 * wob(x * 0.9, y * 0.9, z * 1.2, s) + 0.14 * max(0, sin(math.atan2(y, x) * 13 + 0.6 * sin(z * 3))) ** 2)
    nest = lambda r, hh, s: ('meringue', lathe([(0, hh * 0.62), (r * 0.5, hh * 0.64), (r * 0.72, hh * 0.86), (r * 0.86, hh), (r * 0.98, hh * 0.72), (r * 1.02, hh * 0.3), (r * 0.96, 0.06), (r * 0.6, 0), (0, 0)], 32, 60, bump=crag(s)))
    cloud = lambda r, hh, s: ('cream', heap(r, hh, s, 0.26, 44, 9, freq=0.8))
    runs_ = lambda r, hh, s: ('coulis', coat([(0, hh + 1.9), (r * 0.4, hh + 1.7), (r * 0.66, hh + 0.9), (r * 0.86, hh + 0.12), (r * 1.06, hh * 0.72), (r * 1.1, hh * 0.3), (r * 1.06, 0.1)], lambda a: r * 0.62 + (r * 0.75) * max(0, 0.6 * sin(a * 5 + s) + 0.5 * sin(a * 7 + 2 * s)) ** 1.2, 0.14, 56, 14))
    big = [On(h.part(nest(8.6, 3.4, 2))), On(h.part(cloud(6.9, 2.3, 4)), (0, 0, 2.3)), On(h.part(runs_(8.6, 3.2, 1)))]
    h.variant('v01', big, [Slot('fruit', (0, -0.2, 4.6), (9.6, 9.6, 2.2)), Slot('fruit', (0, 0, 5.6), (5, 5, 2))])
    sm = [h.part(nest(3.5, 2.2, 5)), h.part(cloud(2.8, 1.5, 6)), h.part(runs_(3.5, 2.0, 3))]
    at = [(-5.0, 1.6), (4.6, 2.2), (0.2, -4.0)]
    h.variant('v02', [On(p, (x, y, z), turn=i * 50) for i, (x, y) in enumerate(at) for p, z in zip(sm, (0, 1.5, 0))], [Slot('fruit', (x, y, 2.9), (4.0, 4.0, 1.8)) for x, y in at])
    w = sector(9.6, math.radians(50), 48, 0.4)
    wedge_ = h.part(('meringue', slab(w, 3.0, 0.5, (0.5, 0.6), 0.6, rings=6, top=lambda x, y: 0.8 * smooth(1.5, 4.4, y) + 0.12 * wob(x, y, 0, 3))), ('cream', place(slab([(x * 0.92, y * 0.9 - 0.2) for x, y in w], 1.3, 0.55, side=0.6, rings=6, top=lambda x, y: 0.3 * wob(x * 0.8, y * 0.8, 0, 4)), (0, 0, 2.9))), ('coulis', join(place(slab(oval(2.6, 2.0, 40, rough=0.2, seed=3), 0.24, 0.1, side=0.7, rings=3), (-3.4, -2.6, 0)), *[tube([(s * 0.9, -2.0 + i * 1.2, 4.2), (s * (1.5 + i * 0.42), -1.8 + i * 1.2, 3.7), (s * (1.75 + i * 0.45), -1.7 + i * 1.2, 2.6 - 0.3 * i)], lambda t: 0.22 + 0.1 * t, 10, 7, flat=0.7) for s in (1, -1) for i in range(3)])))
    h.variant('v03', [On(wedge_)], [Slot('fruit', (0, 1.0, 4.3), (4.6, 6.0, 2)), Slot('fruit', (5.6, -2.6, 0), (3.6, 3.6, 1.8))], turn=-60)
    path = [((0.4 + 2.7 * t) * cos(TAU * 1.9 * t + 1.2), (0.4 + 2.7 * t) * sin(TAU * 1.9 * t + 1.2)) for t in np.linspace(0, 1, 40)]
    def roll_(off, t, L=10.0):
        return thick(6, 48, lambda u, v: (lambda a, r: ((u - 0.5) * L, (r) * cos(a), 3.4 + r * sin(a)))(TAU * 1.75 * v + 2.2, 0.5 + off + 2.5 * v), t)
    h.variant('v04', [On(h.part(('meringue', roll_(0.35, 0.62)), ('cream', roll_(-0.12, 0.5, 9.7)), ('fruitFill', roll_(-0.36, 0.2, 9.8))), turn=18), On(h.part(('coulis', slab(oval(6.6, 3.0, 44, rough=0.2, seed=6), 0.22, 0.1, side=0.7, rings=4))), (0.6, -0.6, 0))], [Slot('fruit', (0, 0, 6.4), (8.4, 2.6, 1.8), turn=18), Slot('fruit', (7.4, -4.0, 0), (3.6, 3.4, 1.8))])


@hero
def cheesecake_jar(h):
    jar = [(3.3, 0.4), (3.6, 1.2), (3.65, 7.2), (3.2, 8.2), (3.25, 9.4)]
    base_ = lambda r: lathe([(0, 0.7), (r, 0.7), (r + 0.2, 0.4), (r - 0.1, 0), (0, 0)], seg=32, smoothly=False)
    def filled(prof, bands, r):
        by, z = {}, 0.85
        for i, (role, top) in enumerate(bands):
            for j, rr in enumerate(role.split('|')):
                by.setdefault(rr, []).append(layer(prof, z - 0.06 - j * 0.01, top - j * 0.013, 0.12, i * 2 + j + 1, inset_=0.2 + j * 0.011))
            z = top
        return h.part(('glass', join(base_(r), tumbler(prof)))), h.part(*[(k, join(*v)) for k, v in by.items()])
    swing = h.part(('steel', hoop_of([(3.3, 8.5), (3.45, 8.55), (3.45, 8.75), (3.3, 8.8)], 40)))
    lid = h.part(('glass', lathe([(0, 1.2), (2.2, 1.15), (3.3, 0.7), (3.5, 0.2), (3.2, 0), (0, 0)], 14, 36)))
    bands = [('biscuit|cheesecake2', 2.4), ('cheesecake', 5.6), ('fruitFill', 7.4)]
    g, f = filled(jar, bands, 3.2)
    h.variant('v01', [On(g), On(f), On(swing)], [Slot('fruit', (0, 0, 7.5), (4.8, 4.8, 2)), Slot('beside', (6.6, -2.4, 0), (4.2, 4.2, 1.8))])
    tum = [(3.0, 0.5), (3.3, 2), (3.8, 6.6), (4.0, 8.4)]
    g2, f2 = filled(tum, [('biscuit|cheesecake2', 2.2), ('cheesecake', 5.4), ('fruitFill', 7.2)], 2.9)
    h.variant('v02', [On(g2), On(f2)], [Slot('fruit', (0, 0, 7.3), (5.2, 5.2, 2)), Slot('beside', (6.8, -2.4, 0), (4.2, 4.2, 1.8))])
    sp = [(-5.6, 0.8), (0.2, -0.6), (6.0, 0.6)]
    h.variant('v03', [On(p, (x, y, 0), scale=0.74) for x, y in sp for p in (g, f)], [Slot('fruit', (x, y, 5.6), (3.4, 3.4, 1.8)) for x, y in sp])
    h.variant('v04', [On(g), On(f), On(swing), On(lid, (7.0, 1.6, 0))], [Slot('fruit', (0, 0, 7.5), (4.8, 4.8, 2)), Slot('beside', (5.6, -3.6, 0), (4.2, 4.0, 1.8))])


@hero
def curry_rice(h):
    plate_ = h.part(('dish', lathe([(0, 0), (6, 0), (7.6, 0.5), (10.6, 2.4), (12.2, 3.0), (12.3, 3.3), (11.9, 3.35), (10.2, 2.9), (7.4, 1.2), (5, 0.8), (0, 0.8)], 26, 60)))
    saucy = lambda r, z, s=1, rip=0.1: h.part(('curry', level(r, z, 0.6, ripple=rip, seed=s)))
    curl = lambda r, z: h.part(('cream', tube([((r * (1 - t * 0.8)) * cos(TAU * 1.5 * t + 0.5), (r * (1 - t * 0.8)) * sin(TAU * 1.5 * t + 0.5), z) for t in np.linspace(0, 1, 30)], lambda t: 0.1 + 0.2 * sin(pi * t), 40, 6, flat=0.45)))
    dome = h.part(('grains', rice_dome(5.6, 3.4, 3)))
    P = lambda x, y, z, w, d: Slot('pieces', (x, y, z), (w, d, 2))
    h.variant('v01', [On(plate_), On(saucy(9.6, 2.3)), On(dome, (-4.0, 1.8, 1.4), turn=20, scale=(1.0, 1.15, 1)), On(curl(2.6, 2.36), (4.2, -2.2, 0))], [P(4.4, -0.6, 2.2, 7.4, 8.6), P(0.6, -5.8, 2.2, 6, 3.4)])
    b = h.part(('dish', bowl(7.0, 5.0, 3.4, seg=48)))
    h.variant('v02', [On(b, (-7.6, 1.4, 0)), On(b, (7.6, -0.6, 0)), On(saucy(6.1, 3.9), (-7.6, 1.4, 0)), On(curl(2.6, 3.96), (-7.6, 0.6, 0)), On(dome, (7.6, -0.6, 2.6), scale=(1.05, 1.05, 1.2))], [P(-7.6, 1.4, 3.8, 8.6, 8.0)])
    deep = h.part(('stone', bowl(9.8, 5.8, 4.8)))
    h.variant('v03', [On(deep), On(h.part(('grains', rice_dome(8.8, 1.4, 5))), (0, 0, 3.8)), On(h.part(('curry', bent(slab(oval(6.8, 5.8, 56, rough=0.14, seed=4), 0.5, 0.22, side=0.8, rings=8, top=lambda x, y: 0.12 * wob(x, y, 0, 2)), lambda x, y, z: (x, y, z - 0.016 * (x * x + y * y))))), (0.6, -0.8, 5.1)), On(curl(2.6, 5.75), (0.8, -0.6, 0))], [P(0.4, -0.4, 5.4, 9.4, 8.0)])
    tray = h.part(('steel', lathe([(0, 0), (8, 0), (11.6, 0), (12.0, 1.0), (11.8, 1.15), (11.4, 0.45), (0, 0.4)], seg=60, smoothly=False)))
    sm = h.part(('steel', straight(3.4, 2.6, 0.22, 0.3, r2=3.8, seg=40)))
    h.variant('v04', [On(tray), On(dome, (3.8, 4.0, 0.4), scale=(1.0, 0.95, 0.95)), On(sm, (-5.8, 3.8, 0.4), scale=1.25), On(saucy(4.1, 3.0, 2), (-5.8, 3.8, 0.1)), On(sm, (-3.0, -5.6, 0.4)), On(h.part(('curry', level(3.3, 2.1, 0.5, 34))), (-3.0, -5.6, 0.4)), On(sm, (5.4, -5.2, 0.4)), On(h.part(('cream', level(3.3, 2.1, 0.5, 34))), (5.4, -5.2, 0.4))], [P(-5.8, 3.8, 3.0, 5.6, 5.6), P(-3.0, -5.6, 2.3, 4.0, 4.0)])


@hero
def croque_monsieur(h):
    sq = slice_shape(0.98, 50)
    low = h.part(*bread(sq, 1.5, toasted=0.4))
    blister = many(12, lambda i: place(blob(0.5 + 0.2 * (i % 3), i, 0.3, rows=4, seg=9, stretch=(1.2, 0.9, 0.3)), (3.4 * math.sqrt(i / 12) * cos(i * 2.4), 3.6 * math.sqrt(i / 12) * sin(i * 2.4) + 0.3, 0.42)))
    shape_ = lambda a: _edge(sq, a) / 5.0
    top_ = h.part(('melt', join(coat([(0, 0.35), (2.8, 0.34), (4.7, 0.1), (5.16, -0.4), (5.2, -1.4), (5.2, -3.4)], lambda a: 4.9 + 0.9 * max(0, sin(a * 5 + 1)) + 0.9 * max(0, sin(a * 7)) ** 2, 0.3, 64, 13, shape=shape_))), ('gratin', blister))
    layer_ = h.part(('melt', slab([(x * 1.02, y * 1.02) for x, y in sq], 0.4, 0.18, (0.4, 0.4), 0.5, rings=2, top=lambda x, y: 0.05 * wob(x, y, 0, 2))))
    egg = h.part(*fried_egg(3.3, 3))
    def one(x, y, t, k='', z=0.0):
        return [On(low, (x, y, z), turn=t), On(layer_, (x, y, z + 3), turn=t, group='mid' + k), On(low, (x, y, z + 4), turn=t, group='lid' + k), On(top_, (x, y, z + 6), turn=t, group='top' + k)], [Slot('filling', (x, y, z + 1.6), (8.6, 8.8, 1.5), turn=t)]
    a, b = one(0, 0, 12)
    h.variant('v01', a, b)
    h.variant('v02', a + [On(egg, (0, 0.2, 9), group='egg')], b)
    h.variant('v03', a, b)
    c, d = one(-5.4, 1.0, 14)
    e, f = one(5.4, -0.8, -10, '2')
    h.variant('v04', c + e + [On(egg, (5.4, -0.6, 9), group='egg')], d + f)


@hero
def katsu(h):
    crumb_ = lambda s: (lambda x, y: 0.1 * wob(x * 3.4, y * 3.4, 0, s) + 0.16 * abs(wob(x * 1.2, y * 1.2, 0, s + 2)))
    cut = rounded([(-7.4, -2.6), (-3, -3.6), (4, -3.4), (7.6, -1.4), (7.2, 2.2), (3, 3.6), (-4, 3.4), (-7.6, 1.6)], 1.6, 64)
    whole = h.part(('crumbs', slab(cut, 1.9, 0.7, (0.8, 0.9), 0.95, rings=12, top=crumb_(2))))
    def strip(i):
        x0, w = -6.6 + i * 2.2, 1.95
        hh = 3.3 * math.sqrt(max(0.15, 1 - ((x0) / 8.2) ** 2))
        o = rounded([(-w / 2, -hh), (w / 2, -hh), (w / 2, hh), (-w / 2, hh)], 0.35, 30)
        inner = place(slab(rounded([(-hh * 0.92, -0.62), (hh * 0.92, -0.62), (hh * 0.92, 0.62), (-hh * 0.92, 0.62)], 0.4, 32), w * 1.04, 0.06, (0.3, 0.5), 0.6, rings=3), (-w * 0.52, 0, 0.98), tip=90, turn=90)
        return h.part(('crumbs', slab(o, 1.95, 0.4, (0.85, 0.9), 0.95, rings=4, top=crumb_(i + 3))), ('inner', inner)), x0
    strips = [strip(i) for i in range(7)]
    def sliced(x, y, t, z=0.0, open_=0.28):
        m = Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(t), 4, 'Z')
        return [On(p, tuple(m @ Vector((x0 * (1 + open_ * 0.35), 0, 0))), turn=t, roll=-9) for p, x0 in strips]
    rice_ = h.part(('grains', rice_dome(5.0, 3.6, 4)))
    runs_ = h.part(('gravy', join(*[tube([(-6.4 + 12.8 * t, 1.0 * sin(t * 16 + i * 2) + (i - 0.5) * 1.6, 2.2) for t in np.linspace(0, 1, 26)], 0.19, 36, 6) for i in range(2)])))
    sl = lambda x, y, w=6, d=5: [Slot('slaw', (x, y, 0), (w, d, 2))]
    h.variant('v01', [On(rice_, (-5.8, 3.4, 0))] + sliced(1.6, -1.6, -14) + [On(runs_, (1.6, -1.6, 0.1), turn=-14)], sl(6.4, 5.0))
    h.variant('v02', [On(whole, (0.4, -1.4, 0), turn=-10), On(runs_, (0.4, -1.4, 0.15), turn=-10), On(rice_, (-5.6, 5.0, 0), scale=0.9)], sl(5.0, 5.0))
    plate_ = h.part(('dish', lathe([(0, 0), (6, 0), (7.6, 0.5), (10.6, 2.2), (12.2, 2.8), (12.3, 3.1), (11.9, 3.15), (10.2, 2.6), (7.4, 1.1), (5, 0.8), (0, 0.8)], 26, 60)), ('curry', level(9.2, 2.0, 0.6, ripple=0.1)))
    h.variant('v03', [On(plate_), On(rice_, (-4.6, 2.2, 1.2), scale=(1.1, 1.1, 1.0))] + sliced(2.6, -1.0, 16, 1.9, 0.0), [Slot('slaw', (3.0, 5.6, 1.9), (6, 3.6, 1.8))])
    bun = lambda prof, up: lathe(prof, 20, 40, uv=lambda t, a, r, z: 1.0 if (z > 0.35) == up or up is None else 0.2)
    heel = h.part(('bun', bun([(0, 1.5), (3, 1.52), (4.7, 1.45), (5.2, 1.0), (5.05, 0.35), (4.3, 0), (0, 0)], None)), ('breadCut', place(slab(oval(4.75, count=36), 0.3, 0.13, side=0.5), (0, 0, 1.36))))
    crown = h.part(('bun', bun([(0, 3.4), (1.6, 3.3), (3.3, 2.75), (4.8, 1.7), (5.35, 0.75), (5.0, 0.12), (4.2, 0), (0, 0.05)], None)), ('breadCut', place(slab(oval(4.7, count=36), 0.3, 0.13, side=0.5), (0, 0, -0.1))))
    h.variant('v04', [On(heel), On(whole, (0, 0, 2.4), turn=14, scale=(0.82, 1.0, 1), group='cutlet'), On(crown, (0, 0, 5), group='crown'), On(rice_, (10.4, 0.6, 0), scale=0.8)], [Slot('slaw', (0, 0, 1.6), (9, 9, 1.4))])


@hero
def cheese_fondue(h):
    pot = lambda: (('pot', join(straight(6.6, 6.0, 0.6, 0.6, r2=7.0, seg=52), tube([(6.8, 0, 4.4), (9.4, 0, 4.8), (12.2, 0, 5.2)], lambda t: 0.7 - 0.1 * t, 12, 10))), ('melt', level(6.1, 5.2, 0.6, 46, ripple=0.1)))
    stand = h.part(('iron', join(hoop(6.2, 3.4, 0.3, 0.3, 44), *[tube([(6.2 * cos(a), 6.2 * sin(a), 3.4), (7.4 * cos(a), 7.4 * sin(a), 0.2)], 0.3, 6, 8, smoothly=False) for a in (0.6, 2.7, 4.8)], lathe([(0, 1.6), (1.6, 1.6), (1.9, 1.2), (1.8, 0), (0, 0)], seg=24, smoothly=False))))
    p = h.part(*pot())
    cube_ = h.part(('breadCut', slab(oval(1.1, 1.1, 24, 7), 2.0, 0.3, (0.4, 0.5), 0.7, rings=2, top=lambda x, y: 0.1 * wob(x * 3, y * 3, 0, 2))))
    fork = h.part(('steel', join(tube([(0, 0, 0), (0, 4.0, 8.0), (0, 6.4, 12.8)], 0.16, 10, 7, smoothly=False))), ('wood', tube([(0, 6.0, 12.0), (0, 8.0, 16.0)], 0.38, 6, 8, smoothly=False)))
    strings = h.part(('melt', join(place(blob(1.35, 3, 0.1, rows=8, seg=14, stretch=(1, 1, 0.8)), (0, 0, 4.4)), *[tube([(0.5 * cos(a), 0.5 * sin(a), 4.0), (0.35 * cos(a), 0.35 * sin(a), 2.0), (0.9 * cos(a), 0.9 * sin(a), 0.0)], lambda t: 0.16 + 0.34 * abs(2 * t - 1) ** 2.4, 14, 8) for a in (0.3, 2.3, 4.4)])))
    ring = lambda n, R, a0=-2.9, a1=-0.2, z=0: [Slot('dippers', (R * cos(a), R * 0.8 * sin(a) - 0.4, z), (4.6, 4.2, 2.2)) for a in np.linspace(a0, a1, n)]
    h.variant('v01', [On(stand), On(p, (0, 0, 3.4))], ring(4, 12.2))
    h.variant('v02', [On(stand), On(p, (0, 0, 3.4)), On(strings, (-1.0, -1.4, 8.6)), On(cube_, (-1.0, -1.4, 12.4), tip=14), On(fork, (-1.0, -1.0, 12.6), turn=-30)], ring(4, 12.2))
    board = h.part(('wood', slab(oval(15.6, 10.4, 64, 7), 1.2, 0.35, (0.6, 0.7), 0.8, rings=4)))
    h.variant('v03', [On(board), On(p, (-4.0, 1.4, 1.2)), On(cube_, (6.6, 5.4, 1.2), turn=10), On(cube_, (9.0, 4.6, 1.2), turn=40)], [Slot('dippers', (x, y, 1.2), (5.0, 4.6, 2.2)) for x, y in ((8.2, -1.0), (5.4, -6.0), (-1.6, -8.0), (-9.6, -6.6))])
    h.variant('v04', [On(p, (-6.6, 2.0, 0), scale=0.78), On(p, (6.0, 1.0, 0), turn=20, scale=0.78)], [Slot('dippers', (x, -6.4, 0), (5.2, 4.4, 2.2)) for x in (-8.6, -2.6, 3.2, 8.8)])


@hero
def enchiladas(h):
    tube_ = h.part(('tortilla', tube([(0, -5.2, 1.6), (0, 0, 1.65), (0, 5.2, 1.6)], 1.62, 18, 20, flat=0.94, ends=0.2, section=lambda t, a: 1 + 0.03 * sin(a * 3 + 1))), ('core', join(*[place(slab(oval(1.2, 1.1, 24), 0.5, 0.16, (0.3, 0.6), 0.8, rings=4, top=lambda x, y: 0.16 * wob(x * 3, y * 3, 0, 3)), (0, s * 5.24, 1.6), tip=90) for s in (-1,)])))
    def blanket(w, d, seed, z=3.1):
        return h.part(('red', thick(18, 20, lambda u, v: (lambda x, y: (x, y, z - 0.75 * abs(sin(x * pi / 3.3 + (0 if True else 0))) ** 3 - 1.5 * smooth(w * 0.86, w, abs(x)) + 0.06 * wob(x, y, 0, seed)))((u - 0.5) * 2 * w, (v - 0.5) * 2 * d * (1 + 0.06 * sin(u * 19))), 0.3, (0.6, 0.6))),
                      ('melt', thick(16, 14, lambda u, v: (lambda x, y: (x, y, z + 0.26 - 0.75 * abs(sin(x * pi / 3.3)) ** 3 - 1.2 * smooth(w * 0.84, w, abs(x)) + 0.08 * wob(x * 1.6, y * 1.6, 0, seed + 2)))((u - 0.5) * 1.84 * w, (v - 0.5) * 2 * d * (0.62 + 0.14 * sin(u * 23))), 0.3, (0.4, 0.4))))
    box = dishbox(h, 9.6, 7.2, 4.2)
    row = lambda xs, z=0.5: [On(tube_, (x, 0, z)) for x in xs]
    g = lambda z, w, d: [Slot('garnish', (0, 0, z), (w, d, 1.6))]
    four = (-4.95, -1.65, 1.65, 4.95)
    h.variant('v01', [On(box), On(h.part(('red', level(8.6, 1.4, 0.5, 60) if False else lathe([(0, 1.3), (0.5, 1.3), (0.89, 1.28), (0.9, 1.1), (0.8, 0.7), (0, 0.7)], seg=64, shape=boxy(9.2, 6.8, 8), smoothly=False))))] + row(four) + [On(blanket(6.6, 4.0, 2), (0, 0, 0.5))], g(4.2, 11, 7))
    h.variant('v02', [On(tube_, (-1.7, 0, 0), turn=0), On(tube_, (1.7, 0, 0)), On(blanket(3.3, 3.8, 4), (0, 0, 0)), On(h.part(('red', slab(oval(6.6, 6.2, 48, rough=0.12, seed=3), 0.26, 0.12, side=0.8, rings=4))))], g(3.5, 5.6, 6.6))
    h.variant('v03', [On(h.part(('red', slab(oval(7.6, 6.4, 48, rough=0.12, seed=5), 0.26, 0.12, side=0.8, rings=4)))), On(tube_, (-3.3, 0.6, 0)), On(tube_, (0, 0.6, 0)), On(tube_, (3.6, -1.6, 0), turn=-14), On(blanket(3.3, 3.6, 6), (-1.65, 0.6, 0))], g(3.5, 5.6, 6.0) + [Slot('filling', (4.9, -7.4, 0.2), (4.4, 2.6, 1.6)), Slot('filling', (4.9, -6.9, 1.6), (1.9, 1.9, 0.9), turn=-14, tip=90)])


@hero
def granola_bowl(h):
    c = chance(6)
    Z = 4.0
    dish = h.part(('dish', bowl(8.2, 5.2, 3.8, seg=52)))
    yog = h.part(('cream', level(7.3, Z, 0.6, dome=0.3, ripple=0.2, seed=2)))
    clusters = lambda r0, r1, a0, a1, n, z, role='granola': h.part((role, many(n, lambda i: (lambda r, a: place(blob(c.uniform(0.36, 0.72), i, 0.42, 1.8, rows=4, seg=7), (r * cos(a), r * sin(a), z + c.uniform(0, 0.5)), turn=i * 40))(math.sqrt(c.uniform(r0 * r0, r1 * r1)), c.uniform(a0, a1)))))
    h.variant('v01', [On(dish), On(yog), On(clusters(1.0, 6.6, 0.5, 3.0, 46, Z + 0.4))], [Slot('fruit', (0.4, -2.6, Z + 0.3), (10.6, 5.6, 1.8))])
    jar = [(3.3, 0.4), (3.6, 1.2), (3.65, 7.8), (3.3, 8.8), (3.35, 10.0)]
    g = h.part(('glass', join(lathe([(0, 0.7), (3.2, 0.7), (3.4, 0.4), (3.1, 0), (0, 0)], seg=32, smoothly=False), tumbler(jar))), ('cream', join(layer(jar, 0.85, 3.2, 0.14, 1), layer(jar, 5.8, 8.0, 0.14, 5))), ('fruitFill', layer(jar, 3.1, 4.6, 0.14, 2)), ('granola', layer(jar, 4.5, 5.9, 0.2, 3)))
    h.variant('v02', [On(g), On(clusters(0.2, 2.4, 0, TAU, 12, 8.4))], [Slot('fruit', (0, 0, 8.8), (4.6, 4.6, 1.8)), Slot('beside', (6.6, -2.4, 0), (4.2, 4.2, 1.8))])
    sm = [(-6.2, 1.0), (6.2, -0.6)]
    h.variant('v03', [On(p, (x, y, 0), scale=0.72) for x, y in sm for p in (dish, yog)] + [On(clusters(0.8, 4.6, 0.4, 3.0, 24, Z * 0.72 + 0.3), (x, y, 0)) for x, y in sm], [Slot('fruit', (x, y - 1.7, Z * 0.72 + 0.2), (7.0, 4.0, 1.6)) for x, y in sm])
    wide = h.part(('stone', lathe([(0, 0), (4.6, 0), (5.6, 0.6), (8.6, 2.8), (9.6, 3.6), (9.3, 3.75), (8.2, 3.1), (5.6, 1.2), (0, 0.9)], 24, 54)))
    h.variant('v04', [On(wide), On(yog, (0, 0, -1.2), scale=(1.08, 1.08, 1)), On(clusters(0.4, 3.0, 0, TAU, 26, 3.2))], [Slot('ring', (0, 0, 2.95), (13.0, 13.0, 1.6))])


@hero
def guacamole_chips(h):
    tri = rounded([(0, -2.9), (2.7, 1.7), (-2.7, 1.7)], 0.5, 28)
    chip = h.part(('corn', bent(slab(tri, 0.26, 0.1, (0.7, 0.9), 1.0, rings=4, top=lambda x, y: 0.05 * wob(x * 3, y * 3, 0, 2), bottom=lambda x, y: 0.05 * wob(x * 3, y * 3, 0, 2)), lambda x, y, z: (x, y, z + x * x * 0.07 + y * y * 0.04))))
    chunky = lambda r, hh, s: ('guac', heap(r, hh, s, 0.34, 48, 12, freq=1.5, fine=0.16))
    stone_ = h.part(('stone', join(lathe([(0, 1.0), (3, 1.0), (5.0, 1.4), (7.0, 3.4), (7.4, 5.0), (7.0, 5.3), (6.4, 5.0), (5.6, 3.2), (0, 2.4)], 28, 48, bump=lambda x, y, z: 0.1 * wob(x * 2.4, y * 2.4, z * 2.4, 3)), *[place(blob(1.0, i, 0.1, rows=7, seg=12), (4.2 * cos(a), 4.2 * sin(a), 0.9)) for i, a in enumerate((0.5, 2.6, 4.7))])))
    g = h.part(chunky(6.2, 1.9, 2))
    stuck = lambda x, y, z, n=4, r=3.4: [On(chip, (x + r * cos(a), y + r * sin(a), z), turn=math.degrees(a) + 90 + 180, tip=-64) for a in np.linspace(0.5, 2.7, n)]
    side = lambda x, y, n, t0=0: [On(chip, (x + 1.5 * cos(i * 2.4) * (i / n + 0.5), y + 1.3 * sin(i * 2.4) * (i / n + 0.5), 0.3 + i * 0.36), turn=t0 + i * 57, tip=(i % 3 - 1) * 10) for i in range(n)]
    mx = lambda x, y, z, w: [Slot('mix', (x, y, z), (w, w * 0.9, 1.6))]
    h.variant('v01', [On(stone_), On(g, (0, 0, 4.0))] + stuck(0, 0, 6.4) + side(10.2, -2.4, 8), mx(0, -0.8, 5.4, 7) + [Slot('lime', (8.4, 3.4, 0), (4, 4, 2.4))])
    board = h.part(('wood', slab(oval(13, 8.0, 60, 8), 1.2, 0.35, (0.6, 0.7), 0.8, rings=4)))
    cup_ = h.part(('stone', vessel(5.4, 3.6, 0.5, 0.5, foot=3.6, round_=1.2, seg=44)), ('guac', place(heap(4.8, 1.6, 5, 0.34, 40, 10, freq=1.5, fine=0.16), (0, 0, 2.6))))
    h.variant('v02', [On(board), On(cup_, (-5.0, 1.0, 1.2))] + stuck(-5.0, 1.0, 5.8, 3, 2.4) + [On(s.part, (s.at[0], s.at[1], s.at[2] + 1.2), turn=s.turn, tip=s.tip) for s in side(4.6, -1.6, 10)], mx(-5.0, 0.4, 5.0, 5.4) + [Slot('lime', (8.6, 4.2, 1.2), (4, 4, 2.4))])
    h.variant('v03', [On(h.part(chunky(6.8, 3.6, 7)))] + stuck(0, 0, 3.6, 5, 4.2) + side(9.6, -3.4, 6), mx(0, -0.6, 3.2, 8) + [Slot('lime', (-8.2, -3.4, 0), (4, 4, 2.4))])
    sp = [(-6.6, 1.4), (0, -0.4), (6.6, 1.4)]
    h.variant('v04', [On(cup_, (x, y, 0), scale=0.6, turn=i * 60) for i, (x, y) in enumerate(sp)] + [On(chip, (x + 0.6, y + 1.6, 3.7), turn=180, tip=-60) for x, y in sp] + side(0.4, -6.2, 7), [s for x, y in sp for s in mx(x, y - 0.4, 2.8, 3.6)] + [Slot('lime', (7.6, -5.0, 0), (4, 3.6, 2.4))])


@hero
def samosa(h):
    def body(seed, s=1.0):
        tri = rounded([(0, 4.2), (-3.9, -2.6), (3.9, -2.6)], [0.8, 0.6, 0.6], 54)
        fold = lambda x, y: 2.5 * smooth(1.0, 0.1, max(abs(x) * 0.62 + (y - 4.2) * 0.36 + 1.2, 0) / 3.4 if False else (math.hypot(x * 0.95, y + 0.4) / 4.2)) + 0.12 * wob(x * 1.6, y * 1.6, 0, seed) + 0.1 * abs(wob(x * 3.6, y * 3.6, 0, seed + 2))
        crimp = many(9, lambda i: place(blob(0.5, i, 0.1, rows=5, seg=8, stretch=(0.62, 1.0, 0.7)), (-3.4 + i * 0.85, -2.6, 0.55)))
        return join(slab(tri, 1.1, 0.4, (0.8, 0.85), 0.95, rings=10, top=fold), crimp)
    a, b = h.part(('pastry', body(1))), h.part(('pastry', body(5)))
    broken = h.part(('pastry', bent(body(3), lambda x, y, z: (x, max(y, -0.6 + 0.2 * sin(x * 3)) if y < -0.4 else y, z))), ('core', place(heap(2.3, 1.1, 3, 0.35, 34, 9, freq=1.8, fine=0.1, shape=lambda t: 1 / math.hypot(cos(t) / 1.25, sin(t) / 0.75)), (0, -0.8, 1.4), tip=86)))
    dip = h.part(*cup(2.8, 2.0))
    sp = lambda x, y, t=0: [Slot('filling', (x, y, 0.05), (4.4, 2.8, 1.6), turn=t)]
    h.variant('v01', [On(a, (-5.0, 1.8, 0), turn=20), On(b, (1.0, 2.6, 0), turn=-8), On(broken, (4.4, -2.8, 0), turn=-12), On(dip, (-3.2, -4.6, 0))], sp(3.8, -6.0, -12))
    h.variant('v02', [On(broken, (-3.6, 0.6, 0), turn=10), On(broken, (3.8, 0.2, 0), turn=-14), On(dip, (0.4, 5.0, 0))], sp(-4.0, -2.8, 10) + sp(3.4, -3.2, -14))
    h.variant('v03', [On(a, (-3.4, 1.2, 0), turn=16), On(b, (3.6, 1.2, 0), turn=-14), On(a, (0.1, 1.2, 3.0), turn=4), On(broken, (0.2, -4.4, 0), turn=0), On(dip, (8.2, -3.4, 0))], sp(-0.2, -7.4))
    h.variant('v04', [On((a, b)[i % 2], (6.2 * sin(math.radians(t)), 5.6 * cos(math.radians(t)) - 3.6, 0), turn=-t) for i, t in enumerate((-66, -26, 14))] + [On(broken, (5.2, -1.2, 0), turn=-40), On(dip, (-0.6, -4.6, 0))], sp(6.8, -4.6, -30))


@hero
def onigiri(h):
    grain = lambda x, y: 0.08 * abs(sin(x * 8.3 + 1) * sin(y * 9.1 + 1.3)) + 0.04 * wob(x * 2, y * 2, 0, 2)
    tri = rounded([(0, 4.2), (-3.9, -2.9), (3.9, -2.9)], [1.9, 1.7, 1.7], 56)
    rice = slab(tri, 3.2, 0.95, (0.4, 0.6), 0.8, rings=10, top=grain, bottom=lambda x, y: -grain(x, y))
    up = lambda p: place(p, (0, 1.6, 2.9), tip=90)
    band = lambda x0, x1, y0, y1, t: place(slab(rounded([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], 0.15, 30), t, 0.08, side=1, rings=2), (0, 0, 0))
    strip = join(place(band(-1.5, 1.5, -3.12, 0.2, 3.46), (0, 1.73, 2.9), tip=90), )
    one = h.part(('grains', up(rice)), ('nori', strip))
    def bitten():
        p, f, u = up(rice)
        out = []
        for x, y, z in p:
            d = math.hypot(x - 0.6, z - 7.6)
            if d < 2.9:
                z -= (2.9 - d) * 0.8 + 0.14 * sin(x * 7)
            out.append((x, y, z))
        return out, f, u
    bit = h.part(('grains', bitten()), ('nori', strip))
    side = lambda x, y: [Slot('side', (x, y, 0), (5, 4.2, 1.8))]
    heart = lambda x, y, t: [Slot('filling', (x + 0.5, y, 4.7), (2.6, 2.0, 1.2), turn=t), Slot('spot', (x, y - 1.8, 5.1), (1.5, 1.5, 0.6), turn=t, tip=90)]
    spot = lambda x, y, t, z=4.6: [Slot('spot', tuple(Matrix.Translation((x, y, 0)) @ Matrix.Rotation(math.radians(t), 4, 'Z') @ Vector((0, -1.5, z))), (1.7, 1.7, 0.6), turn=t, tip=90)]
    h.variant('v01', [On(one, (-5.2, 1.8, 0), turn=10), On(one, (0.6, 2.2, 0), turn=0), On(bit, (5.8, -0.4, 0), turn=-10)], spot(-5.2, 1.8, 10) + spot(0.6, 2.2, 0) + heart(5.8, -0.4, -10)[:1] + side(-1.6, -4.4))
    h.variant('v02', [On(bit, (-3.4, 0.4, 0), turn=8), On(one, (4.0, 1.0, 0), turn=-10)], heart(-3.4, 0.4, 8)[:1] + spot(4.0, 1.0, -10) + side(0.6, -4.8))
    cyl = h.part(('grains', lathe([(0, 4.4), (1.6, 4.4), (2.3, 3.9), (2.4, 2.2), (2.3, 0.5), (1.6, 0), (0, 0)], 22, 36, bump=lambda x, y, z: grain(x * 1.0, (y + z)))), ('nori', hoop_of([(2.4, 0.9), (2.54, 0.95), (2.56, 2.2), (2.54, 3.4), (2.4, 3.45)], 40)))
    sp = [(-5.4, 1.6), (0, 0.6), (5.4, 1.6)]
    h.variant('v03', [On(cyl, (x, y, 0)) for x, y in sp], [Slot('filling', (x, y, 4.4), (2.8, 2.8, 1.2)) for x, y in sp] + side(0, -4.6))
    ball = h.part(('grains', blob(2.9, 2, 0.03, rows=16, seg=28, foot=0.14)), ('nori', many(3, lambda i: place(bent(slab(oval(0.62, 2.0, 28, 4), 0.1, 0.04, side=1, rings=4), lambda x, y, z: (x, y * 1.0, z + math.sqrt(max(0.1, 2.95 ** 2 - x * x - y * y)))), (0, 0, 0), turn=i * 60, tip=24))))
    h.variant('v04', [On(ball, (-4.6, 1.2, 2.5)), On(ball, (1.6, 2.0, 2.5), turn=40), On(ball, (5.4, -2.6, 2.5), turn=80)], [Slot('filling', (-1.8, -3.8, 0), (4.6, 3.6, 1.6)), Slot('side', (-7.0, -3.6, 0), (4, 4, 1.6))])


@hero
def salmon_veg(h):
    marks = h.part(('pastryDark', many(3, lambda i: bar(-1.9, -3.4 + i * 3.2, 1.9, -2.6 + i * 3.2, 0.34, 0.1))))
    jus = h.part(('sauce', slab(oval(7.6, 5.0, 52, rough=0.14, seed=3), 0.22, 0.1, side=0.8, rings=5)))
    veg = lambda *l: [Slot('veg', (x, y, 0.1), (w, d, 2.4)) for x, y, w, d in l]
    f = lambda x, y, t, z=0.15: Slot('salmon', (x, y, z), (6.2, 13.5, 3.2), turn=t)
    lem = lambda x, y: [Slot('lemon', (x, y, 0.1), (4.2, 4.2, 2.4))]
    h.variant('v01', [On(jus, (-0.6, 0, 0))], [f(-1.6, 0.6, 64)] + veg((-5.8, -5.0, 6, 4.8), (1.6, -5.4, 6.4, 4.6)) + lem(7.4, -2.4))
    flake = h.part(('fish', join(*[place(bent(slab(oval(1.5, 2.4, 30, 2.6), 0.62, 0.26, (0.4, 0.6), 0.7, rings=3), lambda x, y, z: (x, y, z + 0.16 * x * x)), (-4.0 + i * 1.5, 0.2 * sin(i * 2), 0.1 + 0.16 * (i % 2)), turn=70 + 6 * sin(i), roll=-22) for i in range(6)])))
    h.variant('v02', [On(jus, (0, 0, 0)), On(flake, (4.6, -0.6, 0.2), turn=-14)], [f(-3.0, 1.2, 64)] + veg((-5.6, -4.8, 6, 4.8), (2.0, -5.8, 6, 4.0)) + lem(8.4, 3.4))
    h.variant('v03', [On(jus, scale=(1.1, 1.1, 1))], [f(-4.0, 2.2, 52), f(3.4, 1.0, 46)] + veg((-5.6, -5.4, 6, 4.6), (4.8, -6.2, 6, 4.4)) + lem(9.6, -2.8))
    h.variant('v04', [On(h.part(('wilted', heap(1, 1.4, 4, 0.4, 48, 10, freq=1.8, shape=lambda a: 1 / math.hypot(cos(a) / 8.0, sin(a) / 4.6)))))], [f(0, 0.4, 72, 1.5)] + veg((-6.6, -5.2, 5.6, 4.2), (4.4, -5.4, 6.4, 4.2)) + lem(8.6, 3.6))


@hero
def calzone(h):
    moon = rounded([(-9.6, -3.6), (9.6, -3.6)] + [(9.6 * cos(a), 8.6 * sin(a) - 3.2) for a in np.linspace(0.12, pi - 0.12, 14)], 1.0, 72)
    body = slab(moon, 1.5, 0.6, (0.9, 0.95), 1.0, rings=11, top=lambda x, y: 2.7 * smooth(1.0, 0.35, math.hypot(x / 9.4, (y - 0.4) / 5.8)) + 0.14 * wob(x * 0.8, y * 0.8, 0, 3))
    rope = many(17, lambda i: (lambda a: place(blob(0.95, i, 0.08, rows=6, seg=10, stretch=(0.8, 1.25, 0.8)), (9.1 * cos(a), 8.1 * sin(a) - 3.1, 0.9), turn=math.degrees(a) + 28))(0.1 + (pi - 0.2) * i / 16))
    char = many(9, lambda i: place(blob(0.55, i, 0.2, rows=4, seg=9, stretch=(1.3, 0.9, 0.2)), (5.6 * math.sqrt(i / 9) * cos(i * 2.4), 2.6 * math.sqrt(i / 9) * sin(i * 2.4) + 0.4, 4.12 - 1.1 * (i / 9) ** 1.5)))
    whole = h.part(('pastry', join(body, rope)), ('pastryDark', char))
    def halfed(sign):
        cut = lambda p: bent(p, lambda x, y, z: ((max(x, 0.2) + (0 if x > 0.2 else (x - 0.2) * 0.02)) if sign > 0 else (min(x, -0.2) + (0 if x < -0.2 else (x + 0.2) * 0.02)), y, z))
        keep = [place(blob(0.95, i, 0.08, rows=6, seg=10, stretch=(0.8, 1.25, 0.8)), (9.1 * cos(a), 8.1 * sin(a) - 3.1, 0.9), turn=math.degrees(a) + 28) for i, a in enumerate(0.1 + (pi - 0.2) * np.arange(17) / 16) if cos(a) * sign > 0.1]
        face = slab(oval(3.5, 1.35, 40, 2.3), 0.5, 0.2, (0.3, 0.6), 0.7, rings=6, top=lambda x, y: 0.16 * wob(x * 2, y * 2, 0, 2))
        return h.part(('pastry', join(cut(body), *keep)), ('melt', place(face, (sign * 0.28, 0.2, 2.1), tip=90, turn=-90 * sign)))
    L, R_ = halfed(-1), halfed(1)
    strings = h.part(('melt', many(5, lambda i: tube([(-1.6, -2.0 + i * 1.0, 1.8 + 0.3 * sin(i)), (0, -2.1 + i * 1.05, 1.0), (1.6, -2.0 + i * 1.0, 1.8 + 0.3 * cos(i))], lambda t: 0.1 + 0.2 * abs(2 * t - 1) ** 2, 12, 6))))
    dip = h.part(*cup(2.9, 2.0))
    face = lambda x, y, t, s: [Slot('inside', tuple(Matrix.Translation((x, y, 0)) @ Matrix.Rotation(math.radians(t), 4, 'Z') @ Vector((-s * 0.2, dy, dz))), (1.9, 1.9, 0.9), turn=t - 90 * s, tip=90) for dy, dz in ((-1.7, 1.9), (0.1, 2.5), (1.9, 2.0))]
    h.variant('v01', [On(whole, turn=8), On(dip, (9.6, -5.4, 0))], [Slot('beside', (-7.2, -6.6, 0), (6, 3.6, 1.8))])
    h.variant('v02', [On(R_, (-5.4, -2.6, 0), turn=76), On(R_, (4.6, -2.0, 0), turn=104), On(dip, (0, -7.4, 0))], face(-5.4, -2.6, 76, 1) + face(4.6, -2.0, 104, 1))
    h.variant('v03', [On(whole, (-3.4, 3.6, 0), turn=10, scale=0.72), On(whole, (3.4, -3.0, 0), turn=-6, scale=0.72), On(dip, (9.2, 3.8, 0))], [Slot('beside', (-7.0, -4.4, 0), (5, 4, 1.8))])
    board = h.part(('wood', slab(oval(14, 8.6, 60, 8), 1.2, 0.35, (0.6, 0.7), 0.8, rings=4)))
    h.variant('v04', [On(board), On(L, (-1.8, 0.8, 1.2)), On(R_, (1.8, 0.4, 1.2)), On(strings, (0, 0.6, 1.2)), On(dip, (9.8, -5.0, 1.2), scale=0.9)], [Slot('beside', (-8.4, -5.8, 1.2), (6, 3.2, 1.8))])


@hero
def breakfast_plate(h):
    egg = h.part(*fried_egg(3.6, 2))
    toast_ = h.part(*bread(rounded([(0, 4.4), (-4.4, -2.6), (4.4, -2.6)], [0.6, 0.8, 0.8], 48), 1.4, toasted=0.4))
    S_ = lambda n, x, y, w, d, t=0, z=0.0: Slot(n, (x, y, z), (w, d, 2.4), turn=t)
    layout = lambda z=0.0, k=1.0: [S_('tomato', 6.4 * k, 2.4 * k, 5.6, 5.6, 0, z), S_('mushroom', 6.0 * k, -4.0 * k, 6, 5, 0, z), S_('meat', -6.2 * k, -2.4 * k, 6, 9.6, 20, z), S_('potato', 0.4 * k, -6.4 * k, 6.6, 4.4, 0, z), S_('leaf', 0.4 * k, 6.6 * k, 7.4, 4.6, 0, z)]
    eggs = lambda z, x=0.0: [On(egg, (-1.9 + x, 1.0, z)), On(egg, (2.4 + x, -0.6, z + 0.1), turn=80, scale=0.94)]
    t1 = lambda z: [On(toast_, (-6.6, 5.0, z), turn=30, group='toast'), On(toast_, (-5.0, 6.0, z + 1.4), turn=-10, group='toast2')]
    h.variant('v01', eggs(0.02) + t1(0), layout())
    skillet = pan(h, 11.8, 3.6)
    h.variant('v02', [On(skillet)] + eggs(0.55) + [On(toast_, (-4.6, 6.0, 2.8), turn=20, group='toast')], layout(0.5, 0.94))
    tray = h.part(('steel', lathe([(0, 0), (0.6, 0), (0.95, 0), (0.98, 1.2), (1.02, 1.4), (1.01, 1.5), (0.96, 1.35), (0.93, 0.35), (0, 0.3)], seg=72, shape=boxy(13.0, 9.8, 9), smoothly=False)))
    h.variant('v03', [On(tray)] + eggs(0.32) + t1(0.3), layout(0.3))
    board = h.part(('wood', slab(oval(13.4, 10.0, 60, 7), 1.3, 0.35, (0.6, 0.7), 0.8, rings=4)))
    h.variant('v04', [On(board)] + eggs(1.32) + t1(1.3), layout(1.3))


@hero
def bagel_lox(h):
    wav = lambda a: 1 + 0.015 * cos(a * 2)
    sec = lambda lo, hi: [(r, z) for r, z in [(3.5 + 2.1 * cos(t), 1.75 + 1.75 * sin(t)) for t in np.linspace(0, TAU, 18, endpoint=False)]]
    ring_ = hoop_of(sec(0, 0), 52, wav)
    cl = lambda lo, hi: pressed(ring_, lo, hi, 0.04)
    seeds = many(54, lambda i: (lambda a, r: place(blob(0.2, rough=0, rows=3, seg=5, stretch=(0.6, 1.1, 0.5)), (r * cos(a), r * sin(a), 1.75 + 1.78 * math.sqrt(max(0, 1 - ((r - 3.5) / 2.15) ** 2))), turn=i * 47))(i * 2.4, 3.5 + 1.5 * sin(i * 1.7)))
    face = lambda z: hoop_of([(1.7, z - 0.1), (1.75, z + 0.12), (5.2, z + 0.12), (5.3, z - 0.1)], 48, wav, 0.4)
    low = h.part(('loaf', cl(-9, 1.75)), ('breadCut', face(1.75)))
    up = h.part(('loaf', place(cl(1.75, 9), (0, 0, -1.7))), ('seeds', place(seeds, (0, 0, -1.7))), ('breadCut', face(0.06)))
    schmear = h.part(('cream', hoop_of([(1.6, 1.8), (1.8, 2.35), (2.8, 2.6), (3.9, 2.55), (4.8, 2.4), (5.35, 1.95), (5.2, 1.75)], 52, lambda a: 1 + 0.03 * sin(a * 5), 0.5, bump=lambda x, y, z: 0.1 * wob(x * 1.8, y * 1.8, z, 3) if z > 2 else 0)))
    def open_(x, y, t):
        return [On(low, (x, y, 0), turn=t), On(schmear, (x, y, 0), turn=t)], [Slot('salmon', (x + dx, y + dy, 2.4), (3.4, 7.0, 1.6), turn=tt) for dx, dy, tt in ((-2.6, 0.4, 24), (2.4, 1.2, -30), (0.2, -2.9, 84))] + [Slot('veg', (x - 0.2, y + 0.2, 3.2), (6.8, 6.8, 1.2)), Slot('veg', (x + 1.6, y - 1.4, 3.6), (5.0, 5.0, 1.2))]
    lem = lambda x, y: [Slot('lemon', (x, y, 0), (4, 4, 2.4))]
    a, b = open_(-5.8, 0.6, 0)
    h.variant('v01', a + [On(up, (6.0, 2.0, 1.6), turn=20, tip=34)], b + lem(5.6, -4.8))
    a, b = open_(0, 0, 0)
    h.variant('v02', a + [On(up, (0, 0, 6), turn=30, group='top')], b + lem(7.6, -2.8))
    board = h.part(('wood', slab(oval(13.4, 7.4, 60, 8), 1.2, 0.35, (0.6, 0.7), 0.8, rings=4)))
    a, b = open_(-6.0, 0, 0)
    c, d = open_(6.0, 0, 40)
    lift = lambda l: [On(s.part, (s.at[0], s.at[1], s.at[2] + 1.2), turn=s.turn) for s in l]
    h.variant('v03', [On(board)] + lift(a + c), [Slot(s.name, (s.at[0], s.at[1], s.at[2] + 1.2), s.size, turn=s.turn) for s in b + d] + [Slot('lemon', (0, -5.0, 1.2), (3.6, 3.4, 2.2))])
    a, b = open_(-1.4, 0.4, 0)
    h.variant('v04', a, b + lem(6.6, -3.0))


@hero
def pad_thai(h):
    ribbon = lambda r, z, n, s, hh: noodles(r, z, n, 0.34, s, flat=0.34, n=24, heaped=hh)
    nest = h.part(('noodles2', ribbon(7.4, 0.5, 30, 3, 2.4)))
    bed = h.part(('noodles2', heap(6.4, 1.9, 4, 0.2, 40, 8)))
    nuts = h.part(('granola', many(26, lambda i: place(blob(0.2 + 0.07 * (i % 3), i, 0.4, rows=4, seg=6), (4.6 * math.sqrt(i / 26) * cos(i * 2.4) - 0.6, 4.2 * math.sqrt(i / 26) * sin(i * 2.4) - 1.4, 3.05 - 1.9 * (i / 26))))))
    sprout = h.part(('cream', many(12, lambda i: tube([(6.4 + 0.5 * sin(i * 3), 1.6 + i * 0.22, 0.3 + 0.12 * (i % 4)), (7.6, 2.0 + i * 0.2, 0.9 + 0.1 * (i % 3)), (9.4 + 0.5 * cos(i * 2), 1.8 + i * 0.24, 0.3 + 0.1 * (i % 3))], 0.13, 8, 5))))
    tops = lambda z, x=0, y=0, k=1.0: [Slot('protein', (x - 2.6 * k, y + 1.4 * k, z), (4.6 * k, 7.0 * k, 2), turn=60), Slot('egg', (x + 2.4 * k, y + 1.6 * k, z - 0.2), (4.6 * k, 4.4 * k, 1.6)), Slot('veg', (x + 1.0 * k, y - 2.8 * k, z - 0.4), (7.0 * k, 4.2 * k, 1.5))]
    lime = lambda x, y, z=0: [Slot('lime', (x, y, z), (4, 4, 2.4))]
    h.variant('v01', [On(h.part(('dish', lathe([(0, 0), (5, 0), (7.6, 0.4), (10.8, 1.5), (11.2, 1.75), (10.8, 1.85), (7.6, 0.85), (5, 0.6), (0, 0.6)], 22, 56)))), On(bed, (0, 0, 0.6)), On(nest, (0, 0, 0.6)), On(nuts, (0, 0, 0.6)), On(sprout, (-0.8, 0, 0.8))], tops(3.6) + lime(7.2, -3.4, 0.9))
    wok = h.part(('iron', join(lathe([(0, 0), (2.6, 0.02), (6.8, 1.6), (10.6, 4.8), (11.2, 5.6), (10.9, 5.7), (10.2, 4.9), (6.6, 2.1), (0, 0.6)], 30, 56), *[place(tube([(0, -1.6, 0), (1.5, -1.1, 0.4), (1.5, 1.1, 0.4), (0, 1.6, 0)], 0.34, 12, 8), (s * 10.6, 0, 5.2), turn=0 if s > 0 else 180) for s in (1, -1)])))
    h.variant('v02', [On(wok), On(bed, (0, 0, 2.4), scale=(1.16, 1.16, 1)), On(nest, (0, 0, 2.5)), On(nuts, (0, 0, 2.5))], tops(5.6) + lime(5.0, -4.4, 4.4))
    h.variant('v03', [On(h.part(('dish', lathe([(0, 0), (5, 0), (6.4, 0.9), (8.8, 2.6), (11.2, 3.2), (11.4, 3.45), (11.1, 3.5), (8.6, 3.1), (6.8, 1.6), (4, 0.8), (0, 0.8)], 26, 56)))), On(bed, (0, 0, 0.9), scale=(0.9, 0.9, 1.3)), On(nest, (0, 0, 1.1), scale=(0.86, 0.86, 1.15)), On(nuts, (0, 0, 1.6))], tops(4.2, 0, 0, 0.9) + lime(5.6, -3.6, 2.2))
    carton = h.part(('paper', lathe([(0, 0), (0.6, 0), (0.78, 0.02), (1.0, 8.0), (1.0, 8.2), (0.96, 8.2), (0.74, 0.4), (0, 0.4)], seg=56, shape=boxy(5.4, 4.8, 12), smoothly=False)), ('paperRed', bent(slab(oval(2.0, 1.7, 32), 0.1, 0.04, side=0.6, rings=2), lambda x, y, z: (x, -4.62 - z - 0.058 * 0, 4.6 + y))))
    h.variant('v04', [On(carton), On(bed, (0, 0, 6.4), scale=(0.68, 0.6, 0.9)), On(nest, (0, 0, 6.6), scale=(0.62, 0.55, 0.9))], tops(8.8, 0, 0, 0.62) + lime(8.4, -2.8))


run()
