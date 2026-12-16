"""
The final round, stacked dishes (G1): each is a base, the layers the kitchen lays flat on one another
(`slot_stack_n`, or the middle of the shell), and the part that closes it. Nothing here is set at a
height by hand: groups come down on what is under them.
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_kit import *

BOARD = lambda a=13.2, b=7.2: slab(oval(a, b, 60, 8), 1.2, 0.35, (0.6, 0.7), 0.8, rings=4)


@hero
def burger(h):
    lump = lambda x, y, z: 0.05 * wob(x * 0.7, y * 0.7, z, 3)
    top = [(0, 3.5), (1.6, 3.4), (3.3, 2.85), (4.8, 1.75), (5.35, 0.75), (5.0, 0.12), (4.2, 0), (2, 0.05), (0, 0.05)]
    r = chance(4)
    spots = []
    while len(spots) < 46:
        x, y = r.uniform(-4, 4), r.uniform(-4, 4)
        if math.hypot(x, y) < 4 and all(math.hypot(x - a, y - b) > 0.75 for a, b in spots):
            spots.append((x, y))
    line = soft(top, 60)
    on_top = lambda d: next(z for (a, z), (b, _) in zip(line, line[1:]) if a <= d <= b)
    seeds = many(len(spots), lambda i: place(blob(0.26, rough=0, rows=4, seg=6, stretch=(0.62, 1.05, 0.55)), at=(*spots[i], on_top(math.hypot(*spots[i])) + 0.03), turn=r.uniform(0, 180)))
    bun = h.part(('bun', lathe(top, 24, 40, uv=lambda t, a, rr, z: 1.0 if z > 0.35 else 0.15, bump=lump)), ('seeds', seeds), ('breadCut', place(slab(oval(4.7, count=36), 0.3, 0.13, side=0.5), (0, 0, -0.1))))
    face = slab(oval(4.75, count=36), 0.3, 0.13, side=0.5, top=lambda x, y: 0.05 * wob(x * 2.5, y * 2.5, 0, 2))
    heel = h.part(('breadCut', place(face, (0, 0, 1.36))), ('bun', lathe([(0, 1.5), (3, 1.52), (4.7, 1.45), (5.2, 1.0), (5.05, 0.35), (4.3, 0), (2, 0), (0, 0)], 18, 40, uv=lambda t, a, rr, z: 1.0 if z < 1.2 else 0.15, bump=lump)))
    edge = lambda seed: (lambda a: 1 + 0.035 * wob(cos(a) * 3, sin(a) * 3, 0, seed) + 0.02 * wob(cos(a) * 8, sin(a) * 8, 2, seed))
    rough = lambda x, y, z: 0.16 * wob(x * 1.5, y * 1.5, z * 1.5, 5) + 0.07 * wob(x * 4, y * 4, z * 4, 8)
    disc = [(0, 1.75), (3, 1.78), (4.75, 1.62), (5.3, 0.9), (4.9, 0.18), (3, 0), (0, 0)]
    beef = h.part(('patty', lathe(disc, 20, 44, shape=edge(2), bump=rough)))
    crisp = lambda x, y, z: 0.16 * wob(x * 1.2, y * 1.2, z * 1.2, 2) + 0.12 * abs(wob(x * 4.5, y * 4.5, z * 4.5, 9))
    crumbed = h.part(('crumbs', lathe([(0, 1.8), (3, 1.85), (4.9, 1.65), (5.45, 0.9), (5.0, 0.18), (3, 0), (0, 0)], 22, 52, shape=lambda a: 1 + 0.05 * cos(a * 2 + 1) + 0.03 * sin(a * 3), bump=crisp)))
    cap = h.part(('portobello', lathe([(0, 2.1), (2, 2.05), (4.2, 1.55), (5.3, 0.7), (5.2, 0.15), (4.6, 0.02), (3, 0.0), (0, 0.0)], 22, 40, uv=lambda t, a, rr, z: 1.0 if t < 0.62 else 0.1, bump=lambda x, y, z: 0.09 * wob(x, y, z, 4))))
    # Salmon: the beef patty's own form, flaking in steps, the pale lines of its fat round its side.
    flaky = lambda x, y, z: 0.1 * wob(x * 1.5, y * 1.5, z * 1.5, 7) + 0.1 * sin(y * 4.6 + 1.2 * sin(x * 0.8)) * smooth(1.2, 1.7, z)
    ln = soft(disc, 60)
    at_z = lambda z: max(a for a, b in ln if abs(b - z) < 0.16)
    def fat(i):
        a0 = TAU * i / 13 + 0.1 * sin(i * 2.3)
        pts = []
        for t in np.linspace(0, 1, 9):
            z = 0.3 + (1.0 + 0.2 * sin(i * 1.7)) * t
            a = a0 + 0.32 * t ** 1.6
            rr = at_z(z) * edge(2)(a) + 0.07
            pts.append((rr * cos(a), rr * sin(a), z))
        return tube(pts, lambda t: 0.085 * (1 - 0.75 * abs(2 * t - 1)), 10, 6, u=0.3)
    fish = h.part(('salmonPatty', lathe(disc, 20, 44, shape=edge(2), bump=flaky)), ('salmonLines', many(13, fat)))
    pile = h.part(('fries', fries_pile(3.7, 6.2, 5, 3)))
    patties = (('beef', beef), ('crumbed', crumbed), ('cap', cap), ('fish', fish))

    def whole(double, at=(0, 0), k=1.0, s=''):
        out = [On(heel, (*at, 0), scale=k)]
        for name, part in patties:
            out.append(On(part, (*at, 4), scale=k, group=name + s))
            if double:
                out.append(On(part, (*at, 7), turn=70, scale=k, group=name + '2'))
        return out + [On(bun, (*at, 10), turn=25, scale=k, group='top' + s)]

    h.variant('v01', whole(False) + [On(pile, (12, 0, 0), group='side')])
    h.variant('v02', whole(True) + [On(pile, (12, 0, 0), group='side')])
    h.variant('v03', whole(False, (-4.1, 1.0), 0.72) + whole(False, (4.1, -1.0), 0.72, '_2') + [On(pile, (14, 0, 0), scale=0.9, group='side')], [Slot('stack', (-4.1, 1.0, 1.2), (6.7, 6.7, 1)), Slot('stack', (4.1, -1.0, 1.2), (6.7, 6.7, 1))])


@hero
def eggs_benedict(h):
    craggy = lambda x, y, z: (0.13 * wob(x * 2.2, y * 2.2, 1, 6) + 0.1 * wob(x * 5, y * 5, 2, 3)) if z > 1.3 else 0.03 * wob(x, y, z, 2)
    toasted = place(slab(oval(3.75, count=36), 0.35, 0.15, (0.3, 0.7), 0.8, rings=7, top=lambda x, y: 0.12 * wob(x * 2.2, y * 2.2, 1, 6) + 0.06 * wob(x * 5, y * 5, 2, 3)), (0, 0, 1.6))
    muffin = h.part(('muffinBread', lathe([(0, 1.75), (2, 1.75), (3.7, 1.7), (4.1, 1.2), (4.1, 0.5), (3.7, 0.05), (2, 0), (0, 0)], 22, 40, uv=lambda t, a, r, z: 0.42 + 0.35 * max(0, wob(r * cos(a) * 2, r * sin(a) * 2, 4, 5)) if z > 1.5 else 0.95 if z < 0.35 else 0.55, bump=craggy)), ('breadCut', toasted))
    a, b = h.part(('eggWhite', poached(2.95, 2.5, 1))), h.part(('eggWhite', poached(2.85, 2.6, 3)))
    def pair(p, q):
        return [On(muffin, (*p, 0), turn=20), On(muffin, (*q, 0), turn=160), On(a, (*p, 6), group='egg'), On(b, (*q, 6), group='egg_2')], [Slot('stack', (*p, 1.9), (7.2, 7.2, 1), turn=25), Slot('stack', (*q, 1.9), (7.2, 7.2, 1), turn=-30)]
    h.variant('v01', *pair((-4.6, 0.6), (4.5, -0.6)))
    h.variant('v02', *pair((-4.3, 1.6), (4.1, -1.6)))
    big = 1.3
    h.variant('v03', [On(muffin, scale=big), On(a, (0, 0, 7), scale=big, group='egg')], [Slot('stack', (0, 0, 2.4), (9.2, 9.2, 1), turn=15)])


def diamond(k=1.0):
    return [(x * cos(pi / 4) - y * sin(pi / 4), x * sin(pi / 4) + y * cos(pi / 4)) for x, y in slice_shape(k)]


@hero
def sandwich(h):
    turned = diamond()
    slice_ = h.part(*bread(turned, 1.25, toasted=0.3))
    h.variant('v01', [On(slice_), On(slice_, (0, 0, 8), group='top')])
    h.variant('v02', [On(slice_, scale=(1, 1, 1.15)), On(slice_, (0, 0, 8), turn=180, scale=(1, 1, 1.15), group='top')])
    stick = h.part(('wood', join(*[tube([(x, y, -6.4), (x, y, 1.4)], 0.11, 6, 6, smoothly=False) for x, y in ((0, 2.5), (0, -2.5))])))
    h.variant('v03', [On(slice_), On(slice_, (0, 0, 6), group='mid'), On(slice_, (0, 0, 10), group='top'), On(stick, (0, 0, 14), group='picks')])
    half = lambda top: lathe([(0, 2.3), (1.8, 2.15), (2.9, 1.2), (3.05, 0.3), (2.6, 0), (0, 0)] if top else [(0, 1.5), (2.5, 1.5), (3.0, 1.2), (2.9, 0.5), (1.9, 0), (0, 0)], 20, 44, shape=lambda a: 1 / (abs(cos(a)) ** 3 + abs(sin(a) / 2.9) ** 3) ** (1 / 3), bump=(lambda x, y, z: 0.22 * max(0, sin(y * 1.25 + x * 0.5)) ** 3 * smooth(0.9, 2, z)) if top else None)
    crumb = slab(oval(2.75, 8.2, 44, 3), 0.24, 0.1, (0.25, 0.55), 0.7, rings=3, top=lambda x, y: 0.05 * wob(x * 2, y * 2, 0, 3))
    low = h.part(('loaf', half(False)), ('breadCut', place(crumb, (0, 0, 1.36))))
    up = h.part(('loaf', half(True)), ('breadCut', place(crumb, (0, 0, -0.1))))
    h.variant('v04', [On(low), On(up, (0, 0, 8), group='top')], [Slot('stack', (0, -4.1, 1.6), (5.6, 8.2, 1)), Slot('stack', (0, 4.1, 1.6), (5.6, 8.2, 1))])


@hero
def club_sandwich(h):
    slice_ = h.part(*bread(diamond(), 1.1, toasted=0.35))
    pick = h.part(('wood', join(*[tube([(0, y, -7.2), (0, y, 1.6)], 0.1, 6, 6, smoothly=False) for y in (2.6, -2.6)])), ('greens', join(*[place(blob(0.46, 2, 0.05, rows=6, seg=10, stretch=(1, 1, 1.15)), (0, y, 1.5)) for y in (2.6, -2.6)])))
    pile = h.part(('fries', fries_pile(3.6, 6.2, 5, 5)))
    three = [On(slice_), On(slice_, (0, 0, 6), group='mid'), On(slice_, (0, 0, 12), group='top'), On(pick, (0, 0, 16), group='pick')]
    h.variant('v01', three + [On(pile, (12, 0, 0), group='side')])
    small_ = [On(s.part, s.at, scale=0.86, group=s.group) for s in three]
    h.variant('v02', small_ + [On(pile, (12, 0, 0), group='side')], [Slot('stack', (0, 0, 1), (8.2, 8.2, 1), turn=45)])


@hero
def croque_monsieur(h):
    sq = slice_shape(0.98, 50)
    low = h.part(*bread(sq, 1.5, toasted=0.4))
    egg = h.part(*fried(3.2, 3))
    both_ = [On(low, turn=12), On(low, (0, 0, 8), turn=12, group='top')]
    h.variant('v01', both_, [Slot('stack', (0, 0, 1.5), (9.2, 9.2, 1), turn=12)])
    h.variant('v02', both_ + [On(egg, (0, 0.2, 14), group='egg')], [Slot('stack', (0, 0, 1.5), (9.2, 9.2, 1), turn=12)])
    h.variant('v03', [On(low), On(low, (0, 0, 8), group='top')], [Slot('stack', (0, 0, 1.5), (9.2, 9.2, 1))])


@hero
def hot_dog(h):
    # One soft roll, slit along its top: the slit pale, the sausage lying down in it.
    groove = lambda a: math.exp(-(((a - pi / 2) / 0.52) ** 2))
    body = tube([(0, -7.6, 2.05), (0, 0, 2.0), (0, 7.6, 2.05)], lambda t: 3.0 * max(0.2, 1 - abs(2 * t - 1) ** 5) ** 0.45, 34, 40, flat=0.86, ends=0.7,
                section=lambda t, a: 1 - 0.62 * groove(a) * (1 - 0.35 * abs(2 * t - 1) ** 6) + 0.05 * math.exp(-((abs(a - pi / 2) - 0.8) / 0.25) ** 2),
                uv=lambda t, a: 1.0 - 0.8 * groove(a))
    bun = h.part(('bun', pressed(body, 0.3)))
    sausage = h.part(('sausage', tube([(0.08, -8.9, 0.15), (-0.1, -4.5, 0.0), (0.1, 0, 0.0), (0, 4.5, 0.0), (-0.1, 8.9, 0.18)], lambda t: 1.32 * (1 - 0.1 * (2 * t - 1) ** 6), 30, 18, ends=0.9)))
    z = 3.2
    dog = lambda x, y, t, lift=0.0: ([On(bun, (x, y, lift), turn=t), On(sausage, (x, y, z + lift), turn=t)], [Slot('topping', (x, y, z + 1.2 + lift), (1.9, 13.6, 0.7), turn=t), Slot('mustard', (x, y, z + 2 + lift), (1.5, 14.6, 1), turn=t)])
    h.variant('v01', *dog(0, 0, 0), turn=62)
    p, q = dog(-1.7, 3.2, 62), dog(1.7, -3.4, 62)
    h.variant('v02', p[0] + q[0], p[1] + q[1])
    tray = h.part(('paperRed', lathe([(0, 0), (0.6, 0), (0.86, 0.02), (1.0, 2.6), (1.02, 2.7), (0.98, 2.7), (0.82, 0.26), (0, 0.24)], seg=72, shape=boxy(4.4, 9.8, 9), smoothly=False)))
    s, t = dog(0, 0, 0, 0.26)
    h.variant('v03', [On(tray)] + s, t, turn=58)


@hero
def mushroom_toast(h):
    big = h.part(*bread(slice_shape(1.05), 1.7, toasted=0.4))
    egg = h.part(('eggWhite', poached(2.7, 2.2, 4)))
    one = lambda x, y, t, k='': ([On(big, (x, y, 0), turn=t), On(egg, (x + 0.2, y + 0.2, 8), turn=t, group='egg' + k)], [Slot('leaf', (x, y, 1.8), (8.4, 8.4, 1), turn=t), Slot('mushroom', (x, y, 1.8), (8.0, 8.2, 1.5), turn=t)])
    h.variant('v01', *one(0, 0, 10))
    (a, b), (c, d) = one(-5.5, 0.8, 10), one(5.5, -0.8, -8, '2')
    h.variant('v02', a + c, b + d)
    piece = h.part(*bread(oval(2.7, 4.7, 48, 2.5, 0.03, 2), 1.5, toasted=0.4))
    board = h.part(('wood', BOARD(11.6, 6.4)))
    sp = [(-6.4, 0.2, 8), (0, 0, 0), (6.4, -0.2, -8)]
    h.variant('v03', [On(board)] + [On(piece, (x, y, 1.2), turn=t) for x, y, t in sp] + [On(egg, (x, y, 8), scale=0.72, group='egg' + k) for (x, y, t), k in zip(sp, ('', '2', '3'))], [s for x, y, t in sp for s in (Slot('leaf', (x, y, 2.7), (4.4, 7.8, 1), turn=t), Slot('mushroom', (x, y, 2.7), (4.2, 7.6, 1.2), turn=t))])


@hero
def shakshuka_toast(h):
    big = h.part(*bread(slice_shape(1.06), 1.7, toasted=0.4))
    e = h.part(*fried(3.0, 5))
    one = lambda x, y, t, k='': ([On(big, (x, y, 0), turn=t), On(e, (x, y + 0.2, 8), turn=t, group='egg' + k)], [Slot('sauce', (x, y, 1.7), (8, 8, 1), turn=t), Slot('tomato', (x, y, 2.2), (7.4, 7.4, 1), turn=t), Slot('side', (x, y, 2.4), (7.6, 7.6, 1), turn=t)])
    h.variant('v01', *one(0, 0, 10))
    (a, b), (c, d) = one(-5.6, 0.8, 10), one(5.6, -0.8, -8, '2')
    h.variant('v02', a + c, b + d)


@hero
def taco(h):
    soft_ = h.part(('tortilla', taco_shell()), ('fill', taco_fill()))
    crisp = h.part(('batter', taco_shell(5.2, 1.15, 0.16, 0.24, 4, 0.04)), ('fill', taco_fill(seed=5)))
    several = lambda *l: [On(s, (x, y, 0), turn=t) for s, x, y, t in l]
    h.variant('v01', several((soft_, -3.6, 4.0, 10), (soft_, 0.4, 0, 6), (soft_, 4.0, -4.2, 3)))
    h.variant('v02', several((soft_, -2.6, 2.4, 14), (soft_, 2.6, -2.4, 6)))
    h.variant('v03', several((soft_, -3.0, 4.2, 4), (crisp, 0.2, 0, 2), (soft_, 3.2, -4.2, 5)))
    h.variant('v04', several((crisp, -3.4, 4.0, 4), (crisp, 0.2, 0, 4), (crisp, 3.8, -4.0, 4)))


if __name__ == '__main__':
    run()
