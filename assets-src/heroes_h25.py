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
    h.variant('v01', [On(bread_, (2.2, 3.4, 0), turn=20), On(mound_, (-1.0, 0.2, 0.6), scale=(4.6, 3.8, 1.8))] + pile(-1.0, 0.2, 0.9, 4.6, 3.8, 1.9, 26) + [On(drz, (-1.0, 0.4, 1.4))], veg((6.6, -2.6, 5.4, 5.0), (-7.4, -4.0, 5.0, 4.6)) + [Slot('sauce', (-1.0, 0.2, 3), (5.4, 6.4, 1), turn=70)])
    # (The final round: rolled, no paper, the shaved meat and the salad showing at its open end.)
    from heroes_final_b import rolled, marks
    wall, tail, stuff = rolled(2.75, 10.4, 0.55, 7)
    roll = h.part(('tortilla', join(wall, tail)), ('pastryDark', marks(2.75, 10.4, 3)), ('fill', stuff))
    h.variant('v02', [On(roll, (-3.3, 0, 0), turn=12), On(roll, (3.2, 0.6, 0), turn=-10)])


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
def guacamole_chips(h):
    tri = rounded([(0, -2.9), (2.7, 1.7), (-2.7, 1.7)], 0.5, 28)
    chip = h.part(('corn', bent(slab(tri, 0.26, 0.1, (0.7, 0.9), 1.0, rings=4, top=lambda x, y: 0.05 * wob(x * 3, y * 3, 0, 2), bottom=lambda x, y: 0.05 * wob(x * 3, y * 3, 0, 2)), lambda x, y, z: (x, y, z + x * x * 0.07 + y * y * 0.04))))
    chunky = lambda r, hh, s: ('guac', heap(r, hh, s, 0.34, 48, 12, freq=1.5, fine=0.16))
    # (The polish round: one low foot all round, not three legs of which the eye saw one.)
    stone_ = h.part(('stone', lathe([(0, 0.5), (2.6, 0.5), (2.9, 0.1), (3.5, 0), (3.7, 0.3), (3.5, 0.9), (5.2, 1.5), (7.0, 3.4), (7.4, 5.0), (7.0, 5.3), (6.4, 5.0), (5.6, 3.2), (0, 2.4)], 34, 48, bump=lambda x, y, z: 0.1 * wob(x * 2.4, y * 2.4, z * 2.4, 3) if z > 0.6 else 0)))
    g = h.part(chunky(6.2, 1.9, 2))
    stuck = lambda x, y, z, n=4, r=3.4: [On(chip, (x + r * cos(a), y + r * sin(a), z), turn=math.degrees(a) + 90 + 180, tip=-64) for a in np.linspace(0.5, 2.7, n)]
    # Laid in a curve on the board, each leaning on the one before it, like cards.
    def side(x, y, n, t0=0):
        out = []
        for i in range(n):
            a = math.radians(-62 + t0 + i * (104 / max(1, n - 1)))
            out.append(On(chip, (x - 3.4 + 4.6 * cos(a), y + 1.0 + 4.6 * sin(a), 0.34 if i else 0.02), turn=math.degrees(a) + 90, roll=-11 if i else 0))
        return out
    mx = lambda x, y, z, w: [Slot('mix', (x, y, z), (w, w * 0.9, 1.6))]
    h.variant('v01', [On(stone_), On(g, (0, 0, 4.0))] + stuck(0, 0, 6.4) + side(10.2, -2.4, 8), mx(0, -0.8, 5.4, 7) + [Slot('lime', (8.4, 3.4, 0), (4, 4, 2.4))])
    board = h.part(('wood', slab(oval(13, 8.0, 60, 8), 1.2, 0.35, (0.6, 0.7), 0.8, rings=4)))
    cup_ = h.part(('stone', vessel(5.4, 3.6, 0.5, 0.5, foot=3.6, round_=1.2, seg=44)), ('guac', place(heap(4.8, 1.6, 5, 0.34, 40, 10, freq=1.5, fine=0.16), (0, 0, 2.6))))
    h.variant('v02', [On(board), On(cup_, (-5.0, 1.0, 1.2))] + stuck(-5.0, 1.0, 5.8, 3, 2.4) + [On(s.part, (s.at[0], s.at[1], s.at[2] + 1.2), turn=s.turn, tip=s.tip) for s in side(4.6, -1.6, 10)], mx(-5.0, 0.4, 5.0, 5.4) + [Slot('lime', (8.6, 4.2, 1.2), (4, 4, 2.4))])
    h.variant('v03', [On(h.part(chunky(6.8, 3.6, 7)))] + stuck(0, 0, 3.6, 5, 4.2) + side(9.6, -3.4, 6), mx(0, -0.6, 3.2, 8) + [Slot('lime', (-8.2, -3.4, 0), (4, 4, 2.4))])
    sp = [(-6.6, 1.4), (0, -0.4), (6.6, 1.4)]
    h.variant('v04', [On(cup_, (x, y, 0), scale=0.6, turn=i * 60) for i, (x, y) in enumerate(sp)] + [On(chip, (x + 0.6, y + 1.6, 3.7), turn=180, tip=-60) for x, y in sp] + side(0.4, -6.2, 7), [s for x, y in sp for s in mx(x, y - 0.4, 2.8, 3.6)] + [Slot('lime', (7.6, -5.0, 0), (4, 3.6, 2.4))])


@hero
def salmon_veg(h):
    marks = h.part(('pastryDark', many(3, lambda i: bar(-1.9, -3.4 + i * 3.2, 1.9, -2.6 + i * 3.2, 0.34, 0.1))))
    jus = h.part(('sauce', slab(oval(7.6, 5.0, 52, rough=0.14, seed=3), 0.22, 0.1, side=0.8, rings=5)))
    veg = lambda *l: [Slot('veg', (x, y, 0.1), (w, d, 2.4)) for x, y, w, d in l]
    f = lambda x, y, t, z=0.15: Slot('salmon', (x, y, z), (6.2, 13.5, 3.2), turn=t)
    lem = lambda x, y: [Slot('lemon', (x, y, 0.1), (4.2, 4.2, 2.4))]
    # (The polish round: a butter sauce spooned over the fillet, rounds of the lemon laid along it, the greens close by with room of their own.)
    h.variant('v01', [On(jus, (-0.4, -0.4, 0), scale=(1.2, 1.15, 1))], [f(-0.6, 1.6, 64)] + veg((-6.4, -4.2, 6.2, 4.8), (2.2, -5.6, 7.4, 4.4)) + [Slot('onTop', (-0.8, 1.7, 3.4), (8.4, 3.4, 1), turn=-26), Slot('spoon', (-0.8, 1.6, 3), (6, 6, 1), turn=64)])
    flake = h.part(('fish', join(*[place(bent(slab(oval(1.5, 2.4, 30, 2.6), 0.62, 0.26, (0.4, 0.6), 0.7, rings=3), lambda x, y, z: (x, y, z + 0.16 * x * x)), (-4.0 + i * 1.5, 0.2 * sin(i * 2), 0.1 + 0.16 * (i % 2)), turn=70 + 6 * sin(i), roll=-22) for i in range(6)])))
    h.variant('v02', [On(jus, (0, 0, 0)), On(flake, (4.6, -0.6, 0.2), turn=-14)], [f(-3.0, 1.2, 64)] + veg((-5.6, -4.8, 6, 4.8), (2.0, -5.8, 6, 4.0)) + lem(8.4, 3.4))
    h.variant('v03', [On(jus, scale=(1.1, 1.1, 1))], [f(-4.0, 2.2, 52), f(3.4, 1.0, 46)] + veg((-5.6, -5.4, 6, 4.6), (4.8, -6.2, 6, 4.4)) + lem(9.6, -2.8))
    h.variant('v04', [On(h.part(('wilted', heap(1, 1.4, 4, 0.4, 48, 10, freq=1.8, shape=lambda a: 1 / math.hypot(cos(a) / 8.0, sin(a) / 4.6)))))], [f(0, 0.4, 72, 1.5)] + veg((-6.6, -5.2, 5.6, 4.2), (4.4, -5.4, 6.4, 4.2)) + lem(8.6, 3.6))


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
        return [On(low, (x, y, 0), turn=t), On(schmear, (x, y, 0), turn=t)], [Slot('salmon', (x + dx, y + dy, 2.4), (3.4, 7.0, 1.6), turn=tt) for dx, dy, tt in ((-2.6, 0.4, 24), (2.4, 1.2, -30), (0.2, -2.9, 84))] + [Slot('veg', (x - 0.2, y + 0.2, 3.2), (6.8, 6.8, 1.2)), Slot('veg', (x + 1.6, y - 1.4, 3.6), (5.0, 5.0, 1.2)), Slot('stack', (x, y, 2.4), (8.8, 8.8, 1))]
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


run()
