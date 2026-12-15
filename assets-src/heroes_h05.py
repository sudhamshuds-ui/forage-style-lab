"""H5: sundae glass, parfait glass, baked fruit."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_kit import *


def foot(r=3.3, stem=0.5, z=2.6):
    """A glass's foot and stem, solid."""
    return lathe([(0, z + 0.3), (stem * 1.6, z + 0.1), (stem, z * 0.7), (stem * 1.1, 0.9), (r * 0.55, 0.45), (r, 0.22), (r, 0.0), (r * 0.5, 0.02), (0, 0.05)], 20, 32)


def runs(r, z, seed, deep=2.4):
    return coat([(0, z), (r * 0.5, z - 0.12 * r), (r * 0.88, z - 0.55 * r), (r * 1.02, z - 1.05 * r), (r * 0.98, z - 1.6 * r)], drips(r * 0.95, deep, seed, 5), 0.2, 44, 12)


@hero
def sundae(h):
    ball = h.part(('scoop', scoop(2.5, 2)))
    ball2 = h.part(('scoop2', scoop(2.4, 5)))
    sauce_ = h.part(('sauce', runs(2.62, 4.75, 1.3)))
    tulip = [(1.2, 2.8), (2.4, 4.2), (3.1, 6.6), (3.5, 9.2), (4.5, 11.2)]
    glass_ = h.part(('glass', join(foot(), tumbler(tulip))))
    inside_ = h.part(('scoop', layer(tulip, 3.3, 7.4, 0.2, 2)), ('sauce', layer(tulip, 7.3, 8.1, 0.2, 3)), ('scoop2', layer(tulip, 8.0, 10.2, 0.25, 5)))
    crown = h.part(('cream', swirl(1.5, 2.3)))
    top = lambda x, y, z, r=1.0: [Slot('fruit', (x - 0.2, y - 0.6, z), (5.0 * r, 4.4 * r, 2)), Slot('rim', (x + 3.9, y - 0.9, z - 3.6), (3.8, 3.8, 1), turn=0, tip=78)]
    h.variant('v01', [On(glass_), On(inside_), On(ball, (-1.7, 0.4, 9.6)), On(ball2, (1.8, -0.3, 9.4)), On(ball, (0, 0.5, 12.4)), On(sauce_, (0, 0.5, 12.4))], top(0, 0.5, 17.0, 0.8))
    tall = [(1.5, 2.6), (2.3, 4.0), (2.8, 8.0), (3.3, 13.0), (3.7, 14.2)]
    h.variant('v02', [On(h.part(('glass', join(foot(3.2, 0.6, 2.3), tumbler(tall))))), On(h.part(('scoop', layer(tall, 3.1, 6.2, 0.2, 2)), ('sauce', layer(tall, 6.1, 7.1, 0.2, 4)), ('scoop2', layer(tall, 7.0, 10.0, 0.2, 5)), ('cream', layer(tall, 9.9, 12.4, 0.2, 7)))), On(ball, (0, 0, 11.9)), On(sauce_, (0, 0, 11.9))], top(0, 0, 16.4, 0.8))
    coupe = [(0.8, 4.3), (3.0, 4.9), (4.9, 6.4), (5.6, 8.2)]
    h.variant('v03', [On(h.part(('glass', join(foot(3.3, 0.45, 4.2), tumbler(coupe))))), On(ball, (-2.0, 0.7, 5.6)), On(ball2, (2.1, 0.6, 5.6)), On(ball, (0.1, -1.7, 5.8)), On(sauce_, (0.1, -1.7, 5.8)), On(crown, (0.2, 1.0, 9.4))], [Slot('fruit', (0.1, -0.7, 10.2), (5.6, 4.4, 2)), Slot('rim', (4.4, -2.0, 7.4), (3.8, 3.8, 1), turn=10, tip=70)])
    boat = boxy(1, 0.36, 2.6)
    dish = h.part(('dish', lathe([(0, 0), (4, 0), (6.4, 0.2), (8.4, 1.6), (9.4, 3.2), (9.3, 3.4), (9.0, 3.2), (8.0, 1.8), (6.0, 0.7), (0, 0.6)], 30, 64, shape=boat)))
    h.variant('v04', [On(dish), On(ball, (-4.4, 0, 0.9)), On(ball2, (0, 0, 0.8)), On(ball, (4.4, 0, 0.9)), On(sauce_, (-4.4, 0, 0.9)), On(sauce_, (4.4, 0, 0.9), turn=120), On(crown, (0, 0, 5.2))], [Slot('fruit', (0, -1.9, 3.2), (14, 2.6, 2)), Slot('rim', (7.4, -0.4, 3.0), (3.4, 3.4, 1), turn=10, tip=60)])


@hero
def parfait(h):
    def glassful(profile, floor, bands, stem=None, seed=1):
        """`bands`: (role, top) from the floor up."""
        shells = [('glass', join(stem, tumbler(profile)) if stem else tumbler(profile))]
        z = floor
        by = {}
        for i, (role, top) in enumerate(bands):
            for j, r in enumerate(role.split('|')):
                by.setdefault(r, []).append(layer(profile, z - 0.06 - j * 0.01, top - j * 0.013, 0.14, seed + i * 2 + j, inset_=0.2 + j * 0.011))
            z = top
        return h.part(*shells), h.part(*[(r, join(*ls)) for r, ls in by.items()])
    ring = lambda x, y, z, r: Slot('band', (x, y, z), (r * 2, r * 2, 1.4))
    tall = [(2.6, 0.5), (2.75, 3), (3.1, 10), (3.5, 14.5)]
    crown = h.part(('cream', place(heap(3.0, 1.5, 3, 0.2, 36, 9), (0, 0, 0))))
    g, f = glassful(tall, 0.85, [('cream', 2.9), ('fruitFill', 4.9), ('biscuit|cream2', 6.1), ('cream', 8.2), ('fruitFill', 10.2), ('cream', 12.9)], lathe([(0, 0.7), (2.5, 0.7), (2.7, 0.5), (2.6, 0), (0, 0)], seg=32, smoothly=False))
    h.variant('v01', [On(g), On(f), On(crown, (0, 0, 12.7))], [ring(0, 0, 3.2, 2.5), ring(0, 0, 8.5, 2.7), Slot('fruit', (0, 0, 14.0), (4.6, 4.6, 2))])
    wide = [(3.6, 0.5), (4.0, 2.5), (4.6, 6.5), (4.9, 8.6)]
    g2, f2 = glassful(wide, 0.85, [('cream', 2.4), ('fruitFill', 3.8), ('biscuit|cream2', 4.8), ('cream', 7.2)], lathe([(0, 0.7), (3.5, 0.7), (3.7, 0.5), (3.6, 0), (0, 0)], seg=32, smoothly=False))
    h.variant('v02', [On(g2), On(f2), On(crown, (0, 0, 7.0), scale=(1.45, 1.45, 1))], [ring(0, 0, 2.5, 3.7), Slot('fruit', (0, 0, 8.3), (6.8, 6.8, 2))])
    jar = [(3.5, 0.4), (3.8, 1.2), (3.85, 8.0), (3.3, 9.2), (3.35, 10.6)]
    g3, f3 = glassful(jar, 0.9, [('cream', 2.8), ('fruitFill', 4.6), ('biscuit|cream2', 5.7), ('cream', 7.6), ('fruitFill', 8.8)], lathe([(0, 0.7), (3.4, 0.7), (3.6, 0.4), (3.3, 0), (0, 0)], seg=32, smoothly=False))
    lid = h.part(('steel', lathe([(0, 0.9), (3.4, 0.9), (3.7, 0.7), (3.7, 0.1), (3.4, 0), (0, 0)], seg=40, smoothly=False)))
    h.variant('v03', [On(g3), On(f3), On(crown, (0, 0, 8.7), scale=(1.0, 1.0, 1)), On(lid, (6.9, -2.2, 0))], [ring(0, 0, 3.0, 3.4), Slot('fruit', (0, 0, 10.0), (4.8, 4.8, 2))])
    mini = [(1.9, 0.4), (2.1, 2), (2.5, 6.0), (2.7, 7.4)]
    g4, f4 = glassful(mini, 0.7, [('cream', 2.1), ('fruitFill', 3.4), ('biscuit|cream2', 4.1), ('cream', 6.2)], lathe([(0, 0.6), (1.85, 0.6), (2.0, 0.4), (1.9, 0), (0, 0)], seg=32, smoothly=False))
    at = [(-5.4, 0.8), (0, -0.8), (5.4, 0.8)]
    h.variant('v04', [On(p, (x, y, 0)) for x, y in at for p in (g4, f4)] + [On(crown, (x, y, 6.0), scale=(0.78, 0.78, 0.9)) for x, y in at], [Slot('fruit', (x, y, 7.0), (3.6, 3.6, 2)) for x, y in at])


@hero
def baked_fruit(h):
    wrinkle = lambda x, y, z: 0.09 * sin(math.atan2(y, x) * 11 + z * 0.8) * smooth(6.6, 3, z) + 0.06 * wob(x * 1.5, y * 1.5, z * 1.5, 3)
    puddle = lambda r, seed: ('caramel', slab(oval(r, r * 0.8, 52, rough=0.12, seed=seed), 0.26, 0.12, side=0.8, rings=5))
    apple = h.part(('bakedApple', lathe([(0, 5.0), (0.9, 5.2), (1.5, 6.1), (2.8, 6.4), (3.9, 5.2), (4.1, 3.4), (3.4, 1.2), (2.0, 0.15), (0, 0.3)], 30, 44, shape=lambda a: 1 + 0.025 * cos(a * 5), bump=wrinkle)))
    runny = h.part(('caramel', coat([(1.2, 6.0), (2.0, 6.55), (2.9, 6.5), (3.98, 5.2), (4.2, 3.4), (3.5, 1.2)], drips(2.2, 4.2, 2.0, 5), 0.2, 52, 14)))
    core = h.part(('crumbs', join(heap(1.35, 1.0, 2, 0.3, 24, 6), many(14, lambda i: place(blob(0.28, i, 0.4, rows=4, seg=6), (1.1 * math.sqrt(i / 14) * cos(i * 2.4), 1.1 * math.sqrt(i / 14) * sin(i * 2.4), 0.95 - 0.4 * i / 14))))))
    stick = h.part(('wood', tube([(0, 0, 0), (0.1, 0, 1.6), (0.5, 0.1, 3.0)], 0.24, 8, 8)))
    big = h.part(puddle(6.6, 3))
    side = [Slot('cream', (5.6, -2.6, 0.2), (3.6, 3.6, 3.2)), Slot('filling', (-4.2, -2.4, 0.25), (2.8, 2.8, 1.4))]
    h.variant('v01', [On(big), On(apple, (0, 0.6, 0.1)), On(runny, (0, 0.6, 0.1)), On(core, (0, 0.6, 5.2)), On(stick, (0.5, 0.6, 5.6))], side)
    pear = h.part(('bakedPear', lathe([(0, 8.6), (0.7, 8.5), (1.25, 7.4), (1.6, 6.0), (2.6, 4.4), (3.35, 2.6), (2.9, 0.8), (1.6, 0.05), (0, 0.2)], 30, 40, bump=lambda x, y, z: 0.05 * sin(math.atan2(y, x) * 9) + 0.05 * wob(x, y, z, 2))), ('wood', tube([(0, 0, 8.4), (0.2, 0, 9.3), (0.7, 0, 10.1)], 0.16, 8, 6)))
    glazed = h.part(('caramel', coat([(0, 8.7), (0.75, 8.6), (1.35, 7.4), (1.7, 6.0), (2.7, 4.4), (3.45, 2.6), (3.0, 0.8)], drips(3.0, 5.2, 1.0, 4), 0.16, 44, 14)))
    h.variant('v02', [On(big), On(pear, (-2.2, 0.9, 0.1), roll=-4), On(glazed, (-2.2, 0.9, 0.1), roll=-4), On(pear, (2.6, -0.6, 2.6), roll=78, turn=24), On(core, (-0.2, -3.2, 0.15))], [Slot('cream', (5.4, -3.6, 0.2), (3.4, 3.4, 3)), Slot('filling', (-0.2, -3.2, 0.9), (3, 3, 1.4))])
    half = lambda role, r, hh, seed: ((role, lathe([(0, hh - 0.75), (0.9, hh - 0.7), (1.25, hh - 0.15), (r * 0.55, hh), (r * 0.92, hh - 0.08), (r, hh - 0.5), (r * 0.9, hh * 0.45), (r * 0.5, 0.05), (0, 0)], 28, 40, uv=lambda t, a, rr, z: 0.15 + 0.85 * smooth(0.3, 0.62, t), bump=lambda x, y, z: 0.05 * wob(x * 1.4, y * 1.4, z, seed))),)
    peach = h.part(*half('bakedPeach', 3.7, 3.0, 2))
    char = h.part(('pastryDark', many(3, lambda i: bar(-2.6 + abs(i - 1) * 0.6, (i - 1) * 1.5, 2.6 - abs(i - 1) * 0.6, (i - 1) * 1.5, 0.35, 0.1))))
    spots = [(-4.4, 1.6, 10), (4.0, 1.9, -20), (0.2, -3.6, 30)]
    h.variant('v03', [On(big, scale=(1.3, 1.3, 1))] + [On(peach, (x, y, 0.15), turn=t) for x, y, t in spots] + [On(core, (x, y, 2.35)) for x, y, t in spots], [Slot('filling', (x, y, 2.4), (2.8, 2.8, 1.3)) for x, y, t in spots] + [Slot('cream', (6.8, -3.8, 0.2), (3.2, 3.2, 3))])
    seg = lambda a: 1
    orange = h.part(('orangeSkin', lathe([(0, 0), (1.6, 0.1), (3.2, 1.3), (3.8, 3.0), (3.75, 3.3), (3.5, 3.2), (1.5, 2.9), (0, 2.9)], 22, 40)), ('orangeFlesh', join(*[place(slab(rounded([(0.18, 0.12), (3.2 * cos(0.04), 3.2 * sin(0.04) + 0.1), (3.2 * cos(0.31), 3.2 * sin(0.31)), (3.2 * cos(0.58), 3.2 * sin(0.58) - 0.08)], [0.1, 0.35, 0.2, 0.35], 16), 0.6, 0.18, (0.2, 0.7), 0.8, rings=1), (0, 0, 2.85), turn=i * 36) for i in range(10)])))
    h.variant('v04', [On(big, turn=90, scale=(1.35, 1.35, 1))] + [On(orange, (x, y, 0.15), turn=t, tip=12) for x, y, t in spots] + [On(core, (x, y, 3.3), scale=0.8) for x, y, t in spots], [Slot('filling', (x, y, 3.3), (2.4, 2.4, 1.2)) for x, y, t in spots] + [Slot('cream', (6.8, -3.8, 0.2), (3.2, 3.2, 3))])


run()
