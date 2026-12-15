"""H7: ramen or noodle bowl, grain bowl, soup with bread."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_kit import *


def half_egg():
    white = lathe([(0, 0), (1.0, 0.05), (1.75, 0.7), (1.95, 1.5), (1.85, 1.62), (1.1, 1.6), (0, 1.6)], 14, 28, shape=lambda a: 1 + 0.22 * max(0, sin(a)))
    return ('eggWhite', white), ('eggYolk', place(lathe([(0, 0.42), (0.6, 0.36), (1.0, 0.12), (0.9, -0.1), (0, -0.1)], 10, 22), (0, -0.1, 1.5)))


@hero
def ramen(h):
    deep = h.part(('dish', bowl(10.6, 8.0, 4.8)))
    iron = h.part(('stone', bowl(10.6, 7.0, 5.4)))
    Z = 6.1
    soup = h.part(('broth', level(9.5, Z, 0.6, ripple=0.04)))
    milky = h.part(('cream', level(9.5, Z, 0.6, ripple=0.04)))
    nest = h.part(('noodles', noodles(7.6, Z - 0.35, 22, 0.21, 3, heaped=1.0)))
    straight_ = h.part(('noodles', join(*[tube([(-6.6 + 0.2 * sin(i * 3), -2.6 + i * 0.36, Z - 0.1), (-3, -2.8 + i * 0.38 + 0.15 * sin(i), Z + 0.5 + 0.25 * sin(i * 2.1)), (1.5, -2.7 + i * 0.37, Z + 0.6 + 0.2 * sin(i * 1.3)), (6.4, -2.4 + i * 0.33, Z - 0.1)], 0.21, 16, 5, ends=0) for i in range(15)])))
    egg = h.part(*half_egg())
    scallion = h.part(('greens', many(16, lambda i: place(tube([(0.26 * cos(a), 0.26 * sin(a), 0.1) for a in np.linspace(0, TAU * 0.96, 10)], 0.09, 10, 5, flat=1.3), (2.2 * math.sqrt(i / 16) * cos(i * 2.4) + 0.4, 2.2 * math.sqrt(i / 16) * sin(i * 2.4) - 4.4, Z + 0.75 + 0.1 * (i % 3)))))) 
    nori = h.part(('nori', bent(slab(oval(2.0, 2.9, 32, 9), 0.1, 0.04, side=1, rings=2), lambda x, y, z: (x, y, z + 0.25 * sin(y * 0.8)))))
    eggs = [On(egg, (-4.9, -2.2, Z - 0.3), turn=30, tip=10, group='egg'), On(egg, (-2.4, -4.6, Z - 0.3), turn=50, tip=12, group='egg2')]
    slots = [Slot('protein', (3.9, 1.6, Z + 0.4), (5.8, 8.2, 2.2), turn=24), Slot('veg', (-4.0, 2.8, Z + 0.3), (6.0, 5.2, 2)), Slot('veg', (4.6, -4.2, Z + 0.2), (4.4, 3.8, 2)), Slot('veg', (0.2, 5.6, Z + 0.2), (5.4, 3.4, 2))]
    h.variant('v01', [On(deep), On(soup), On(straight_), On(scallion)] + eggs, slots)
    h.variant('v02', [On(deep), On(soup), On(nest), On(scallion)] + eggs, slots)
    h.variant('v03', [On(iron, (0, 0, 0.4)), On(milky), On(nest), On(scallion), On(nori, (6.6, 3.8, Z + 1.4), turn=-30, tip=52)] + eggs, slots)
    h.variant('v04', [On(iron, (0, 0, 0.4)), On(nest, (0, 0, -0.3), scale=(1.1, 1.1, 1)), On(nest, (0.3, 0.2, 0.5), turn=100, scale=(0.95, 0.95, 1)), On(scallion, (0, 0, 0.6))] + [On(e.part, (e.at[0], e.at[1], Z + 0.4), turn=e.turn, tip=e.tip, group=e.group) for e in eggs], slots)


@hero
def grain_bowl(h):
    grain = lambda x, y, z: 0.07 * abs(sin(x * 8.1 + 1) * sin(y * 9.3 + 2))
    rice = lambda r, z, d: lathe([(0, z + d), (r * 0.4, z + d * 0.95), (r * 0.75, z + d * 0.55), (r * 0.96, z + 0.05), (r, z - 0.2), (r * 0.95, z - 0.7), (r * 0.4, z - 0.7), (0, z - 0.7)], 26, 56, bump=lambda x, y, zz: grain(x, y, zz) if zz > z - 0.1 else 0)
    Z = 6.5
    bowls = [h.part(('dish', bowl(10.4, 7.4, 4.8))), h.part(('wood', bowl(11.0, 6.4, 5.4, 0.6))), h.part(('stone', bowl(10.2, 7.4, 6.2, 0.7)))]
    bed = h.part(('grains', rice(9.3, Z, 0.8)))
    pot = h.part(('iron', join(straight(8.6, 7.0, 0.6, 0.6, r2=10.0, seg=56), place(tube([(0, -1.8, 0), (1.3, -1.2, 0.1), (1.3, 1.2, 0.1), (0, 1.8, 0)], 0.4, 12, 8), (9.6, 0, 5.8)), place(tube([(0, -1.8, 0), (1.3, -1.2, 0.1), (1.3, 1.2, 0.1), (0, 1.8, 0)], 0.4, 12, 8), (-9.6, 0, 5.8), turn=180))))
    ring = lambda n, r, size, z=Z + 0.5, a0=0.5: [Slot('seg', (r * cos(a0 + i * TAU / n), r * sin(a0 + i * TAU / n), z), (*size, 2.0), turn=math.degrees(a0 + i * TAU / n) - 90) for i in range(n)]
    mid = [Slot('egg', (0, 0, Z + 1.0), (8.6, 8.6, 1.6))]
    h.variant('v01', [On(bowls[0]), On(bed)], [Slot('protein', (3.6, -4.0, Z + 0.4), (5.4, 8.6, 2.2), turn=68)] + ring(5, 5.8, (5.4, 4.8), a0=0.35)[:4] + mid)
    h.variant('v02', [On(bowls[1], (0, 0, 0.4)), On(bed)], [Slot('protein', (-2.8, -3.6, Z + 0.4), (5.4, 8.6, 2.2), turn=110)] + ring(6, 6.0, (5.0, 4.4), a0=-0.6)[:4] + mid)
    h.variant('v03', [On(bowls[2], (0, 0, 0.2)), On(bed)], ring(6, 5.6, (5.2, 4.6)) + [Slot('protein', (0, -5.4, Z + 0.4), (5.0, 8.0, 2), turn=90)] + mid)
    h.variant('v04', [On(pot), On(bed)], ring(6, 5.6, (5.2, 4.6), a0=0.2) + [Slot('protein', (0, -5.4, Z + 0.4), (5.0, 8.0, 2), turn=90)] + mid)


@hero
def soup_bread(h):
    Z = 5.2
    dish = h.part(('dish', bowl(9.2, 6.6, 4.2)))
    soup = h.part(('broth', level(8.2, Z, 0.6, ripple=0.05)))
    curl = lambda r, z, turns=2.1: ('cream', tube([((r * (1 - t * 0.85)) * cos(TAU * turns * t + 0.5), (r * (1 - t * 0.85)) * sin(TAU * turns * t + 0.5), z) for t in np.linspace(0, 1, 46)], lambda t: 0.17 + 0.28 * sin(pi * t) ** 2, 70, 7, flat=0.45))
    oil = h.part(curl(4.9, Z + 0.06), ('greens', many(12, lambda i: place(blob(0.2 + 0.09 * (i % 3), i, 0.1, rows=4, seg=8, stretch=(1, 1, 0.35)), (5.6 * cos(i * 2.1), 5.2 * sin(i * 2.1), Z + 0.05)))))
    round_ = slice_shape(0.72, 44)
    toast = h.part(*bread(round_, 1.25, toasted=0.3))
    float_ = [Slot('float', (1.2, -2.6, Z), (6.4, 4.0, 1.6)), Slot('protein', (-1.6, 1.0, Z), (6, 5, 1.8)), Slot('garnish', (0.4, 0.2, Z), (4.2, 4.2, 1.6))]
    h.variant('v01', [On(dish), On(soup), On(oil), On(toast, (12.6, -3.2, 0.1), turn=14, group='bread'), On(toast, (13.0, -0.6, 1.5), turn=34, roll=0, group='bread2')], float_)
    mug = h.part(('dish', join(straight(4.9, 8.4, 0.45, 0.5, r2=5.2, seg=48), tube([(5.0, 0, 6.8), (7.3, 0, 6.6), (7.8, 0, 4.4), (6.8, 0, 2.4), (4.9, 0, 2.2)], 0.5, 26, 10))))
    h.variant('v02', [On(mug), On(h.part(('broth', level(4.65, 7.2, 0.6, 36)))), On(h.part(curl(2.8, 7.26, 1.6))), On(toast, (-9.0, -2.0, 0.1), turn=-20, group='bread')], [Slot('float', (0.6, -1.2, 7.2), (4, 3, 1.4)), Slot('protein', (-0.6, 0.6, 7.2), (4, 4, 1.6)), Slot('garnish', (0.2, 0, 7.2), (2.8, 2.8, 1.4))])
    crusty = lambda x, y, z: 0.12 * wob(x * 0.7, y * 0.7, z * 0.7, 3)
    loaf = h.part(('loaf', lathe([(0, 0), (5, 0), (8.2, 1.2), (9.3, 3.8), (8.4, 6.4), (7.2, 7.3), (6.9, 7.2), (6.5, 6.2), (6.2, 4.6), (0, 4.4)], 24, 44, bump=crusty)), ('breadCut', hoop(6.85, 7.05, 0.5, 0.42)))
    lid = h.part(('loaf', lathe([(0, 2.6), (3, 2.4), (5.6, 1.4), (6.3, 0.4), (5.8, 0), (0, 0.1)], 18, 48, bump=crusty)), ('breadCut', place(slab(oval(5.6, count=40), 0.24, 0.1, (0.25, 0.6), 0.7, rings=4), (0, 0, -0.1))))
    h.variant('v03', [On(loaf), On(h.part(('broth', level(6.5, 6.2, 0.6, 44)))), On(h.part(curl(4.0, 6.26, 1.9))), On(lid, (-9.6, -4.0, 3.4), turn=20, roll=-58)], [Slot('float', (0.8, -2.0, 6.2), (5.2, 3.6, 1.6)), Slot('protein', (-1.0, 1.0, 6.2), (5, 4.6, 1.6)), Slot('garnish', (0.2, 0.2, 6.2), (3.6, 3.6, 1.5))])
    wide = h.part(('dish', lathe([(0, 0), (5, 0), (6.4, 0.9), (8.4, 3.2), (11.2, 4.2), (11.4, 4.45), (11.1, 4.5), (8.2, 3.7), (6.8, 1.6), (4, 0.8), (0, 0.8)], 26, 52)))
    h.variant('v04', [On(wide), On(h.part(('broth', level(7.7, 3.3, 0.6)))), On(h.part(curl(4.7, 3.36))), On(toast, (14.6, -4.4, 0.1), turn=20, group='bread'), On(toast, (15.0, -1.6, 1.5), turn=40, group='bread2')], [Slot('float', (1.0, -2.4, 3.3), (6.0, 4.0, 1.6)), Slot('protein', (-1.6, 1.0, 3.3), (6, 5, 1.8)), Slot('garnish', (0.3, 0.2, 3.3), (4.0, 4.0, 1.5))])


run()
