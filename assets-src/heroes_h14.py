"""H14 to H18: hot dog, fruit loaf, macarons; avocado toast, club sandwich, ribs; spring rolls, tiramisu, fries cone; gelato cone, milkshake, watermelon wedge; baklava, bruschetta, nachos."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_kit import *


@hero
def hot_dog(h):
    # The bun: a long boat, its lips holding the sausage.
    def lips(u, v):
        y = (u - 0.5) * 17.0
        e = max(0.05, 1 - abs(2 * u - 1) ** 5) ** 0.5
        a = (v - 0.5) * 2 * 2.35
        r = 2.35 * e
        return (r * sin(a) * 1.02, y, 2.3 - r * cos(a) * 0.98 + (0.12 * wob(y * 0.4, a, 0, 2)))
    bun = h.part(('bun', thick(26, 22, lips, lambda u, v: 1.25 * max(0.35, (1 - abs(2 * u - 1) ** 6)) * (0.75 + 0.25 * sin(pi * v)), lambda u, v, s: 0.3 if s > 0 else 1.0)))
    sausage = h.part(('sausage', tube([(0.1, -9.4, 3.0), (-0.1, -5, 2.85), (0.1, 0, 2.8), (0, 5, 2.85), (-0.1, 9.4, 3.05)], lambda t: 1.42 * (1 - 0.1 * (2 * t - 1) ** 6), 30, 18, ends=0.9)),
                     ('sear2', many(5, lambda i: bent(bar(-0.85, -5.6 + i * 2.8, 0.85, -5.0 + i * 2.8, 0.32, 0.1), lambda x, y, z: (x, y, z + 4.17 - 0.36 * x * x)))))
    zig = [(0.62 * (1 if i % 2 else -1), -7.6 + i * 0.95, 4.42) for i in range(17)]
    mustard = h.part(('mustard', tube(zig, 0.2, 84, 7)))
    slots = lambda x=0, y=0, t=0: [Slot('topping', (x, y, 4.1), (2.8, 14.5, 1.5), turn=t)]
    h.variant('v01', [On(bun), On(sausage), On(mustard, group='mustard')], slots(), turn=62)
    a, b = math.radians(62), 62
    h.variant('v02', [On(p, (x, y, 0), turn=62, group=g + s) for x, y, s in ((-1.6, 3.0, ''), (1.6, -3.2, '2')) for p, g in ((bun, ''), (sausage, ''), (mustard, 'mustard')) for g in ([g] if g else [''])] if False else [On(bun, (-1.6, 3.0, 0), turn=62), On(sausage, (-1.6, 3.0, 0), turn=62), On(bun, (1.6, -3.2, 0), turn=62), On(sausage, (1.6, -3.2, 0), turn=62), On(mustard, (-1.6, 3.0, 0), turn=62, group='mustard'), On(mustard, (1.6, -3.2, 0), turn=62, group='mustard2')], slots(-1.6, 3.0, 62) + slots(1.6, -3.2, 62))
    h.variant('v03', [On(bun), On(sausage), On(mustard, group='mustard')], slots())
    tray = h.part(('paperRed', lathe([(0, 0), (0.6, 0), (0.86, 0.02), (1.0, 3.0), (1.02, 3.1), (0.98, 3.1), (0.82, 0.26), (0, 0.24)], seg=72, shape=boxy(4.4, 10.4, 9), smoothly=False)))
    h.variant('v04', [On(tray), On(bun, (0, 0, 0.3)), On(sausage, (0, 0, 0.3)), On(mustard, (0, 0, 0.3), group='mustard')], slots(), turn=58)


@hero
def fruit_loaf(h):
    tin = lambda k=1.0: [(x * k, y * k) for x, y in rounded([(-3.5, 0), (3.5, 0), (4.1, 5.6), (3.2, 7.4), (0.5, 8.1), (-0.4, 7.7), (-3.2, 7.4), (-4.1, 5.6)], [0.6, 0.6, 1.0, 1.4, 0.6, 0.6, 1.4, 1.0], 56)]
    crumbly = lambda s: (lambda x, y: 0.07 * wob(x * 2.4, y * 2.4, 0, s))
    def loaf(L, seed):
        """Its cut end toward the camera."""
        body = slab(tin(), L, 0.5, (0.9, 0.9), 1.0, rings=2)
        face = place(slab(tin(0.94), 0.3, 0.12, (0.3, 0.5), 0.7, rings=7, top=crumbly(seed)), (0, 0, -0.14))
        stand = lambda p: place(p, (0, 0, 0), tip=90)
        return h.part(('cake', bent(stand(body), lambda x, y, z: (x, -y, z + 0.16 * wob(x * 0.8, y * 0.5, 0, seed) * smooth(5, 7, z)))), ('sponge', bent(stand(face), lambda x, y, z: (x, y, z))))
    whole = loaf(9.5, 2)
    cut_ = h.part(('cake', place(slab(tin(), 1.7, 0.16, (0.9, 0.9), 1.0, rings=1), (0, 0, 0))), ('sponge', join(place(slab(tin(0.95), 0.26, 0.1, (0.3, 0.5), 0.7, rings=7, top=crumbly(4)), (0, 0, 1.56)), place(slab(tin(0.95), 0.2, 0.08, (0.3, 0.5), 0.7, rings=1), (0, 0, -0.06)))))
    icing = h.part(('icing', thick(12, 18, lambda u, v: (lambda x, y: (x, y, 8.05 - 0.05 * x * x - 1.5 * smooth(2.7, 4.0, abs(x)) - 1.0 * smooth(0.7, 1, u) * max(0, sin(v * 14)) * 0))((u - 0.5) * (6.2 + 1.2 * sin(v * 11)), 0.5 + v * 8.6), 0.3, (0.4, 0.4))))
    pat = h.part(('butterPat', bent(slab(oval(1.25, 1.1, 28, 5), 0.7, 0.2, side=0.6), lambda x, y, z: (x, y, z - 0.05 * x))))
    inface = lambda x0, y0, t: [Slot('within', tuple((Matrix.Translation((x0, y0, 0)) @ Matrix.Rotation(math.radians(t), 4, 'Z')) @ Vector((u, 0.1, v))), (1.7, 1.7, 0.8), turn=t, tip=90) for u, v in ((-1.9, 1.6), (0.4, 2.4), (2.1, 3.6), (-1.4, 4.2), (0.8, 5.6), (-0.2, 0.9))]
    flat = lambda x0, y0, t, z=1.6: [Slot('within', tuple((Matrix.Translation((x0, y0, z)) @ Matrix.Rotation(math.radians(t), 4, 'Z')) @ Vector((u, v, 0))), (1.7, 1.7, 0.8), turn=t) for u, v in ((-1.8, 1.8), (0.6, 3.0), (1.9, 4.6), (-1.2, 5.2), (0.2, 1.2))]
    h.variant('v01', [On(whole, (-1.0, 1.0, 0), turn=-24), On(icing, (-1.0, 1.0, 0), turn=-24), On(cut_, (-4.6, -6.6, 0), turn=-40), On(cut_, (0.6, -8.6, 0.3), turn=-12, roll=-6), On(pat, (-1.6, -4.8, 1.9), turn=30)], inface(-1.0, 1.0, -24) + flat(0.6, -8.6, -12, 1.9) + [Slot('fruit', (6.8, -3.4, 0), (5, 4.6, 1.8))])
    h.variant('v02', [On(cut_, (0.15 * i, -3.6 + 0.2 * i, i * 1.72), turn=i * 9 - 12) for i in range(3)] + [On(pat, (0.4, -0.2, 5.2), turn=30)], flat(0.3, -3.2, 6, 5.1) + [Slot('fruit', (7.2, -1.4, 0), (5, 4.6, 1.8))])
    s = 0.62
    sp = [(-5.4, 0.6, -20), (0.2, 1.6, -14), (5.6, 0.4, -8)]
    h.variant('v03', [On(p, (x, y, 0), turn=t, scale=s) for x, y, t in sp for p in (whole, icing)], [Slot('within', (x + dx, y - 0.0, z), (1.2, 1.2, 0.7), turn=t, tip=90) for x, y, t in sp for dx, z in ((-0.9, 1.4), (0.8, 2.2), (0, 3.3))] + [Slot('fruit', (0.2, -4.4, 0), (9, 3.4, 1.8))])
    h.variant('v04', [On(cut_, (-3.8, -4.0, 0), turn=14), On(cut_, (3.4, -3.4, 0.4), turn=-18, roll=-8), On(pat, (-3.8, 0.2, 1.75), turn=30)], flat(-3.8, -4.0, 14) + [Slot('fruit', (0.4, -6.2, 0), (7, 3.6, 1.8))])


@hero
def macarons(h):
    dome = lambda: lathe([(0, 1.02), (0.9, 0.98), (1.6, 0.78), (2.0, 0.42), (2.02, 0.22), (1.6, 0.12), (0, 0.12)], 10, 30)
    feet = lambda s: hoop_of([(2.06 + 0.16 * cos(t), 0.14 + 0.15 * sin(t)) for t in np.linspace(0, TAU, 6, endpoint=False)], 48, uv=None, u=0.9, bump=lambda x, y, z: 0.22 * wob(x * 4, y * 4, z * 4, s))
    def mac(i):
        n = '' if i == 1 else str(i)
        top = join(dome(), feet(i))
        return h.part((f'macaron{n}', join(place(top, (0, 0, 1.22)), place(top, (0, 0, 0.98), tip=180))), ('cream', slab(oval(1.86, count=36), 0.62, 0.28, side=0.6, rings=2)) if False else ('cream', place(slab(oval(1.86, count=20), 0.6, 0.27, side=0.6, rings=1), (0, 0, 0.8))))
    m = [mac(1), mac(2), mac(3)]
    H = 2.26
    edge = lambda p, x, y, turn, lean=78: On(p, (x, y, 2.05), turn=turn, tip=lean)
    beside = lambda x, y: [Slot('fruit', (x, y, 0), (4.6, 4.2, 1.8))]
    h.variant('v01', [On(m[i % 3], (0.12 * sin(i * 2), 0.1 * cos(i * 2), i * H), turn=i * 40) for i in range(4)] + [edge(m[1], 4.6, -1.0, 24), On(m[0], (-4.6, -1.0, 0)), On(m[2], (-1.4, -4.4, 0))], beside(3.6, -4.4))
    h.variant('v02', [On(m[i % 3], (-5.6 + i * 1.9, 1.4 - 0.3 * i, 2.05), turn=90 + 6, tip=72) for i in range(6)], beside(0, -4.2))
    half = h.part(('macaron2', join(dome(), feet(5))), ('cream', place(slab(oval(1.86, count=36), 0.5, 0.24, side=0.6, rings=2), (0, 0, -0.3))))
    h.variant('v03', [On(m[0], (-4.4, 1.2, 0)), On(m[1], (0, 2.2, 0)), On(m[0], (-2.2, 1.6, H)), On(half, (3.8, -1.4, 1.02), tip=180), On(m[2], (4.8, 2.0, 0))], beside(-0.8, -3.6))
    tower = []
    for k, (n, r) in enumerate(((7, 4.6), (5, 3.2), (3, 1.7), (1, 0))):
        tower += [On(m[(i + k) % 3], (r * cos(TAU * i / n + k * 0.4), r * sin(TAU * i / n + k * 0.4), k * H)) for i in range(n)]
    h.variant('v04', tower, beside(7.6, -3.4))


@hero
def avocado_toast(h):
    big = h.part(*bread(slice_shape(1.06), 1.7, toasted=0.35))
    mash = h.part(('avocadoFlesh', place(heap(1, 1.5, 3, 0.3, 52, 11, power=3.0, shape=lambda a: 1 / max(abs(cos(a)) / 4.3, abs(sin(a)) / 4.4) if False else 4.5 / (abs(cos(a)) ** 4 + abs(sin(a)) ** 4) ** 0.25, freq=1.4, fine=0.14), (0, 0.2, 0))))
    flecks = h.part(('paprika', many(16, lambda i: place(blob(0.14, i, 0.3, rows=3, seg=5), (3.2 * math.sqrt(i / 16) * cos(i * 2.4), 3.4 * math.sqrt(i / 16) * sin(i * 2.4), 1.75 - 1.1 * (i / 16) ** 1.5)))))
    egg = h.part(('eggWhite', lathe([(0, 2.5), (1.1, 2.35), (2.2, 1.8), (2.9, 0.95), (3.0, 0.35), (2.4, 0), (0, 0)], 20, 34, shape=lambda a: 1 + 0.06 * cos(a * 2 + 1), bump=lambda x, y, z: 0.1 * wob(x, y, z, 4))), ('eggYolk', join(place(blob(1.15, 2, 0.04, rows=8, seg=16, stretch=(1, 1, 0.6)), (0.1, -0.5, 2.05)), tube([(0.1, -1.0, 2.35), (0.2, -2.3, 1.75), (0.2, -3.0, 0.7), (0.25, -3.3, 0.05)], lambda t: 0.5 - 0.1 * t, 14, 10, flat=0.6))))
    def one(x, y, t, fan=True):
        s = [Slot('topping', (x + 1.6, y + 2.0, 2.4), (5.0, 4.4, 1.6), turn=t)]
        return [On(big, (x, y, 0), turn=t)], ([Slot('avocado', (x, y - 0.4, 1.7), (8.2, 7.6, 1.6), turn=t)] if fan else []) + s
    a, sa = one(0, 0, 8)
    h.variant('v01', a, sa + [Slot('eggspot', (5.8, 0, 0), (1, 1, 1))][:0], turn=0)
    h.variant('v02', a + [On(mash, (0, 0, 1.65), turn=8), On(flecks, (0, 0, 1.8), group='flecks'), On(egg, (-0.4, 0.6, 2.8), group='egg')], [Slot('avocado', (-0.2, -3.6, 2.0), (7.4, 3.2, 1.6), turn=8), sa[-1]])
    b, sb = one(-5.6, 0.8, 10)
    c, sc = one(5.6, -0.8, -8)
    h.variant('v03', b + c + [On(mash, (5.6, -0.8, 1.65), turn=-8), On(flecks, (5.6, -0.8, 1.8), group='flecks'), On(egg, (5.4, -0.8, 2.8), group='egg')], sb + sc[-1:])
    h.variant('v04', a + [On(mash, (0, 0, 1.65), turn=8, scale=(1, 1, 0.7)), On(egg, (0.2, 0.4, 2.4), group='egg')], [Slot('avocado', (0, -3.2, 2.4), (7.6, 3.6, 1.6), turn=8), sa[-1]])


@hero
def club_sandwich(h):
    tri = rounded([(0, 0), (5.2, 5.2), (-5.2, 5.2)], [0.35, 0.5, 0.5], 44)
    tri = [(x, y - 3.2) for x, y in tri]
    piece = h.part(*bread(tri, 1.15, toasted=0.35))
    pick = h.part(('wood', tube([(0, 0, -4.5), (0, 0, 1.6)], 0.1, 6, 6, smoothly=False)), ('greens', place(blob(0.46, 2, 0.05, rows=6, seg=10, stretch=(1, 1, 1.15)), (0, 0, 1.5))))
    def stacks(spots):
        shells, slots = [], []
        for i, (x, y, t) in enumerate(spots):
            k = str(i + 1)
            shells += [On(piece, (x, y, 0), turn=t), On(piece, (x, y, 3), turn=t, group='mid' + k), On(piece, (x, y, 6), turn=t, group='top' + k), On(pick, (x, y, 8), turn=t, group='pick' + k)]
            slots += [Slot('low', (x, y, 1.2), (7.2, 5.0, 1.1), turn=t), Slot('leaf', (x, y, 1.2), (7.6, 7.6, 0.8), turn=t), Slot('high', (x, y, 4.2), (7.2, 5.0, 1.1), turn=t)]
        return shells, slots
    s, t = stacks([(-4.6, 2.6, 200), (4.6, 2.8, 165), (-3.0, -3.6, 188), (4.2, -3.4, 172)])
    h.variant('v01', s, t)
    s, t = stacks([(-4.0, 0.4, 192), (4.0, -0.4, 170)])
    h.variant('v02', s, t)
    s, t = stacks([(-4.4, 1.4, 196), (3.6, 1.0, 168)])
    h.variant('v03', [x for x in s if not x.group.startswith(('top2', 'pick2'))], t)
    s, t = stacks([(-5.6, 0.8, 196), (1.4, 0.2, 172)])
    h.variant('v04', s, t + [Slot('side', (11.2, -0.6, 0), (6.4, 8.0, 3.4))])


@hero
def ribs(h):
    n = 8
    def rack(n, seed):
        L = n * 2.5
        def top(x, y):
            ph = (x + L / 2) / 2.5
            return 0.55 * abs(sin(pi * ph)) ** 0.7 + 0.5 * cos(y / 4.2) + 0.12 * wob(x, y, 0, seed)
        body = slab(rounded([(-L / 2, -3.6), (L / 2, -3.2), (L / 2, 3.6), (-L / 2, 4.0)], 1.0, 72), 1.7, 0.6, (0.8, 0.9), 1.0, rings=9, top=top)
        bent_ = lambda x, y, z: (x, y, z + 0.9 * (1 - (2 * x / L) ** 2))
        bones = many(n, lambda i: bent(tube([(-L / 2 + 1.25 + i * 2.5, -5.0, 0.75), (-L / 2 + 1.25 + i * 2.5, 0, 0.9), (-L / 2 + 1.25 + i * 2.5, 4.6, 0.8)], lambda t: 0.46 + 0.14 * abs(2 * t - 1) ** 4, 8, 9), bent_))
        return h.part(('ribs', bent(body, bent_)), ('bone', bones))
    long_, short = rack(8, 2), rack(4, 5)
    def single(seed):
        return h.part(('ribs', tube([(0, -3.0, 1.1), (0.15, 0, 1.25), (0, 3.2, 1.1)], lambda t: 1.15 + 0.14 * sin(t * 7 + seed), 16, 16, section=lambda t, a: 1 + 0.1 * wob(t * 5, cos(a) * 2, sin(a) * 2, seed), flat=1.05)), ('bone', tube([(0, -5.0, 1.0), (0, 0, 1.1), (0, 5.0, 1.0)], lambda t: 0.44 + 0.16 * abs(2 * t - 1) ** 4, 8, 9)))
    cuts = [single(1), single(4)]
    side = lambda x, y, w=7.4, d=6.0: [Slot('side', (x, y, 0), (w, d, 3))]
    h.variant('v01', [On(long_, (0, 1.8, 0), turn=6)], side(-5.6, -6.4) + side(5.0, -5.6))
    h.variant('v02', [On(cuts[i % 2], (x, y, z), turn=t) for i, (x, y, z, t) in enumerate(((-4.8, 0, 0, 14), (-2.0, 0.3, 0, 8), (0.8, 0, 0, 2), (3.6, 0.3, 0, -6), (-3.2, 0.2, 2.2, 18), (-0.4, 0, 2.2, 4), (2.0, 0.2, 2.2, -8), (-0.8, 0, 4.3, 70)))], side(8.6, -1.6, 6, 7))
    h.variant('v03', [On(short, (-2.6, 1.0, 0), turn=10)] + [On(cuts[0], (5.0, 0.6, 0), turn=-18), On(cuts[1], (7.8, 0.2, 0), turn=-26)], side(-1.8, -6.6, 8.6, 5))
    h.variant('v04', [On(short, (-5.0, 1.4, 0), turn=12), On(short, (3.8, 1.0, 0.0), turn=-6)], side(-1.0, -6.6, 10, 5))


@hero
def spring_rolls(h):
    crisp = lambda s: (lambda t, a: 1 + 0.035 * wob(t * 14, cos(a) * 3, sin(a) * 3, s) + 0.05 * max(0, cos(a - 0.8 - t * 2.2)) ** 14)
    roll = h.part(('wrapper', tube([(0, -5.8, 1.35), (0, 0, 1.4), (0, 5.8, 1.35)], lambda t: 1.36 * (1 - 0.06 * (2 * t - 1) ** 4), 30, 24, section=crisp(2), ends=0.25)))
    # Cut on the slant: hollow, the filling showing.
    def cut_():
        L = 6.4
        s = lambda p: bent(p, lambda x, y, z: (x, y, z - 0.75 * x * smooth(L * 0.45, L, z)))
        wall = s(lathe([(0, 0), (1.0, 0.05), (1.36, 0.4), (1.4, L * 0.5), (1.38, L), (1.2, L), (1.14, L - 0.5), (0, L - 0.5)], 18, 28))
        fill_ = s(place(slab(oval(1.16, count=28), 0.6, 0.15, (0.3, 0.7), 0.8, rings=5, top=lambda x, y: 0.16 * wob(x * 3, y * 3, 0, 3)), (0, 0, L - 0.85)))
        lie = lambda p: place(p, (0, 0, 1.4), tip=90)
        return h.part(('wrapper', lie(wall)), ('core', lie(fill_)))
    half = cut_()
    def face(x, y, t):
        m = Matrix.Translation((x, y, 1.4)) @ Matrix.Rotation(math.radians(t), 4, 'Z') @ Matrix.Rotation(math.radians(90), 4, 'X')
        return [Slot('filling', tuple(m @ Vector((u, v, 6.1 - 0.75 * u))), (1.0, 1.0, 0.6), turn=t, tip=90) for u, v in ((-0.45, 0.35), (0.45, 0.2), (0, -0.5))]
    dip = h.part(*cup(2.8, 2.0))
    end = lambda x, y: [Slot('lime', (x, y, 0), (3.2, 4.0, 2.4), turn=30)]
    h.variant('v01', [On(roll, (-4.6, 1.2, 0), turn=20), On(roll, (-1.4, 0.8, 0), turn=14), On(half, (2.2, 2.6, 0), turn=10), On(dip, (6.4, -2.8, 0))], face(2.2, 2.6, 10) + end(6.4, 2.6))
    h.variant('v02', [On(roll, (x, y, z), turn=t) for x, y, z, t in ((-3.2, 0, 0, 90), (-3.2, 2.9, 0, 88), (-3.2, 5.8, 0, 92), (-3.0, 1.5, 2.4, 90), (-3.0, 4.4, 2.4, 87))] + [On(half, (-0.6, -3.4, 0), turn=-40), On(dip, (6.4, -1.0, 0))], face(-0.6, -3.4, -40) + end(6.2, 3.8))
    h.variant('v03', [On(half, (-4.2, 3.0, 0), turn=16), On(half, (-0.4, 3.0, 0), turn=2), On(half, (3.4, 2.6, 0), turn=-12), On(dip, (7.2, -3.0, 0))], face(-4.2, 3.0, 16) + face(-0.4, 3.0, 2) + face(3.4, 2.6, -12) + end(-7.2, -2.6))
    h.variant('v04', [On(roll, (6.0 * sin(math.radians(a)), 6.0 * cos(math.radians(a)) - 4.6, 0), turn=-a) for a in (-62, -32, -2)] + [On(half, (6.0 * sin(math.radians(a)) * 1.0, 6.4 * cos(math.radians(a)) - 2.6, 0), turn=-a) for a in (30,)] + [On(dip, (0.4, -5.6, 0))], face(6.0 * sin(math.radians(30)), 6.4 * cos(math.radians(30)) - 2.6, -30) + end(-5.2, -5.6))


@hero
def tiramisu(h):
    sq = lambda k=1.0: oval(4.4 * k, 3.5 * k, 52, 9)
    rough = lambda s, a=0.06: (lambda x, y: a * wob(x * 2.2, y * 2.2, 0, s))
    sponge_ = h.part(('soaked', slab(sq(), 1.35, 0.25, (0.5, 0.5), 0.5, rings=3, top=rough(1), bottom=rough(4))))
    cream_ = h.part(('cream', slab(sq(1.015), 1.25, 0.4, (0.4, 0.5), 0.6, rings=3, top=rough(2, 0.08), bow=0.1)))
    dust = h.part(('cocoa', slab(sq(1.0), 0.22, 0.1, (0.5, 0.6), 0.8, rings=9, top=lambda x, y: 0.06 * wob(x * 3, y * 3, 0, 5) + 0.16 * abs(sin(x * 1.9)) ** 0.6)))
    slice_ = lambda x, y, t: [On(sponge_, (x, y, 0), turn=t), On(cream_, (x, y, 1.25), turn=t), On(sponge_, (x, y, 2.4), turn=t), On(cream_, (x, y, 3.65), turn=t), On(dust, (x, y, 4.8), turn=t)]
    top = lambda x, y, k=1.0: [Slot('fruit', (x, y, 5.1), (4.2 * k, 3.6 * k, 1.6))]
    h.variant('v01', slice_(0, 0, 28), top(0.3, 0.2))
    prof = [(3.2, 0.5), (3.5, 2), (3.9, 6.4), (4.1, 8.2)]
    h.variant('v02', [On(h.part(('glass', join(lathe([(0, 0.7), (3.1, 0.7), (3.3, 0.4), (3.1, 0), (0, 0)], seg=32, smoothly=False), tumbler(prof))), ('soaked', join(layer(prof, 0.85, 2.2, 0.12, 1), layer(prof, 3.9, 5.2, 0.12, 4))), ('cream', join(layer(prof, 2.1, 4.0, 0.12, 2), layer(prof, 5.1, 7.4, 0.12, 5))), ('cocoa', layer(prof, 7.3, 7.65, 0.1, 6))))], [Slot('fruit', (0, 0, 7.7), (4.6, 4.6, 1.6))])
    h.variant('v03', [On(s.part, (s.at[0], s.at[1], s.at[2]), turn=s.turn, scale=(0.8, 1.02, 1.12)) for s in slice_(0, 0, -24)], [Slot('fruit', (0, 0, 5.7), (3.8, 3.8, 1.6))])
    h.variant('v04', slice_(-4.4, 1.4, 20) + slice_(4.8, -1.2, -14), top(-4.2, 1.4, 0.8) + top(4.9, -1.2, 0.8))


@hero
def fries_cone(h):
    sticks = [h.part(('fries', fry(7.4, 0.72, 1))), h.part(('fries', fry(6.6, 0.66, 4))), h.part(('fries', fry(8.0, 0.7, 7)))]
    paper = h.part(('paperRed', lathe([(0, 0), (0.5, 0.1), (2.2, 4.8), (3.9, 9.6), (3.95, 9.8), (3.75, 9.8), (2.0, 5.0), (0, 0.9)], seg=40, smoothly=False)))
    ring_ = h.part(('steel', join(lathe([(0, 0.4), (3.6, 0.4), (3.8, 0.2), (3.6, 0), (0, 0)], seg=36, smoothly=False), hoop(2.75, 5.8, 0.2, 0.2, 36), *[tube([(3.3 * cos(a), 3.3 * sin(a), 0.2), (3.1 * cos(a), 3.1 * sin(a), 3.0), (2.85 * cos(a), 2.85 * sin(a), 5.8)], 0.17, 8, 7) for a in (0.6, 2.7, 4.8)])))
    c = chance(6)
    def bunch(x, y, z, r, n, up):
        out = []
        for i in range(n):
            rr, a = r * math.sqrt((i + 0.4) / n), i * 2.4
            out.append(On(sticks[i % 3], (x + rr * cos(a), y + rr * sin(a), z + up * (1 - rr / r * 0.5) + c.uniform(-0.7, 0.7)), turn=math.degrees(a) + 90 + c.uniform(-20, 20), tip=90 + 17 * rr / r + c.uniform(0, 4)))
        return out
    dip = h.part(*cup(2.8, 2.0))
    over = lambda x, y, z: [Slot('topping', (x, y, z), (5.0, 5.0, 1.4))]
    h.variant('v01', [On(ring_), On(paper, (0, 0, 0.6))] + bunch(0, 0, 10.6, 2.5, 22, 1.8) + [On(dip, (6.6, -2.6, 0))], over(0, 0, 14.6))
    basket = h.part(('steel', join(lathe([(0, 0.5), (4.6, 0.5), (5.0, 0.25), (4.6, 0), (0, 0)], seg=40, smoothly=False), hoop(5.6, 5.6, 0.24, 0.24, 44), hoop(5.35, 3.4, 0.14, 0.14, 44), hoop(5.1, 1.6, 0.14, 0.14, 44), *[tube([(4.8 * cos(a), 4.8 * sin(a), 0.3), (5.2 * cos(a), 5.2 * sin(a), 3.0), (5.6 * cos(a), 5.6 * sin(a), 5.6)], 0.13, 6, 6) for a in np.linspace(0, TAU, 17)[:-1]])))
    h.variant('v02', [On(basket)] + bunch(0, 0, 4.2, 4.0, 28, 1.8) + [On(dip, (9.0, -2.8, 0))], over(0, 0, 8.6))
    wedge_ = h.part(('fries', tube([(0, -3.6, 1.0), (0.5, 0, 1.15), (0, 3.6, 1.0)], lambda t: 1.35 * sin(pi * (0.12 + 0.76 * t)) ** 0.6, 16, 9, section=lambda t, a: 1 + 0.28 * cos(3 * a + 1.5))))
    h.variant('v03', [On(wedge_, (x, y, z), turn=t) for x, y, z, t in ((-4.6, 1.4, 0, 20), (-1.6, 0.6, 0, 40), (1.4, 1.2, 0, 10), (-3.4, -1.6, 0, 70), (0.4, -2.2, 0, 100), (-2.4, 0.8, 1.7, -20), (0.4, 0.2, 1.7, 60), (-1.0, -0.4, 3.2, 20))] + [On(dip, (6.4, -2.0, 0))], over(-1, 0, 4.4))
    h.variant('v04', [On(p, (x, y, z)) for x, y in ((-4.6, 1.0), (4.6, -0.6)) for p, z in ((ring_, 0), (paper, 0.6))] + bunch(-4.6, 1.0, 10.6, 2.4, 15, 1.5) + bunch(4.6, -0.6, 10.6, 2.4, 15, 1.5) + [On(dip, (0.4, -5.6, 0))], over(-4.6, 1.0, 14.2))


@hero
def gelato_cone(h):
    wafer = h.part(('waffle', cone(2.75, 9.6)))
    holder = h.part(('steel', join(lathe([(0, 0.4), (3.2, 0.4), (3.5, 0.2), (3.3, 0), (0, 0)], seg=36, smoothly=False), tube([(3.0, 0.6, 0.3), (3.1, 0.6, 3.0), (2.2, 0.4, 5.6)], 0.22, 10, 8), hoop(2.1, 5.6, 0.24, 0.24, 36))))
    ball, ball2 = h.part(('scoop', scoop(2.65, 2))), h.part(('scoop2', scoop(2.45, 6)))
    runs_ = h.part(('sauce', coat([(0, 4.95), (1.2, 4.7), (2.4, 3.6), (2.78, 2.2), (2.7, 1.0)], drips(2.4, 2.6, 1.2, 5), 0.2, 44, 12)))
    stick = h.part(('biscuit', tube([(0, 0, 0), (0, 0, 5.6)], 0.46, 8, 12, smoothly=False, ends=0)))
    up = 0.5
    h.variant('v01', [On(holder), On(wafer, (0, 0, up)), On(ball, (0, 0, 9.5)), On(runs_, (0, 0, 9.5))], [Slot('fruit', (0, -0.4, 14.2), (3.2, 3.0, 1.6)), Slot('beside', (5.6, -2.4, 0), (4.6, 4.2, 1.8))])
    h.variant('v02', [On(holder), On(wafer, (0, 0, up)), On(ball, (0, 0, 9.5)), On(ball2, (0.1, 0, 13.4)), On(runs_, (0.1, 0, 13.4), scale=0.925), On(stick, (1.5, 0.8, 14.0), roll=20)], [Slot('fruit', (-0.4, -0.5, 17.6), (2.8, 2.8, 1.5)), Slot('beside', (5.6, -2.4, 0), (4.6, 4.2, 1.8))])
    tub = h.part(('paperRed', lathe([(0, 0), (3.2, 0), (3.3, 0.1), (4.4, 5.2), (4.6, 5.4), (4.3, 5.4), (3.1, 0.4), (0, 0.4)], seg=44, smoothly=False)))
    h.variant('v03', [On(tub), On(ball, (-1.5, 0.6, 3.6)), On(ball2, (1.7, 0.4, 3.6)), On(ball, (0, -0.8, 6.2), turn=50), On(runs_, (0, -0.8, 6.2)), On(wafer, (2.2, 1.6, 15.6), tip=180, roll=0, scale=0.0 + 0.62)] if False else [On(tub), On(ball, (-1.5, 0.6, 3.6)), On(ball2, (1.7, 0.4, 3.6)), On(ball, (0, -0.8, 6.2), turn=50), On(runs_, (0, -0.8, 6.2)), On(stick, (2.4, 1.6, 6.4), roll=18)], [Slot('fruit', (0, -1.2, 10.8), (3.2, 3.0, 1.6)), Slot('beside', (7.4, -2.4, 0), (4.6, 4.2, 1.8))])
    def bitten():
        p, f, u = scoop(2.65, 2)
        out = []
        for x, y, z in p:
            d = Vector((x - 2.3, y + 1.4, z - 4.2))
            l = d.length
            if l < 2.2:
                k = (2.2 - l) * 0.9
                x, y, z = x - 0.62 * k, y + 0.38 * k, z - 0.62 * k
            out.append((x, y, max(z, 0)))
        return out, f, u
    h.variant('v04', [On(holder), On(wafer, (0, 0, up)), On(h.part(('scoop', bitten())), (0, 0, 9.5))], [Slot('fruit', (-0.8, 0.3, 14.1), (2.6, 2.6, 1.4)), Slot('beside', (5.6, -2.4, 0), (4.6, 4.2, 1.8))])


@hero
def milkshake(h):
    def shake(prof, floor, top, base, seg=40):
        return (('glass', join(base, tumbler(prof))), ('shake', layer(prof, floor, top, 0.1, 3)))
    tall = [(2.2, 2.0), (2.5, 4), (3.1, 10), (3.7, 14.6), (3.95, 15.4)]
    crown = h.part(('cream', join(swirl(2.5, 3.0, 2.6, 9, 46))))
    drizzle = h.part(('sauce', coat([(0, 4.2), (0.5, 3.9), (1.3, 2.9), (2.2, 2.0), (3.0, 1.2), (3.3, 0.6)], drips(1.6, 2.8, 2.0, 5), 0.17, 36, 11)))
    streaks = lambda prof, z0, z1: ('sauce', join(*[tube([((float(np.interp(z, [q[1] for q in prof], [q[0] for q in prof])) - 0.12) * cos(a + 0.5 * k), (float(np.interp(z, [q[1] for q in prof], [q[0] for q in prof])) - 0.12) * sin(a + 0.5 * k), z) for k, z in enumerate(np.linspace(z0, z1, 6))], lambda t: 0.1 + 0.2 * sin(pi * t), 18, 7) for a in np.linspace(0, TAU, 6)[:-1]]))
    g = h.part(*shake(tall, 2.3, 14.6, foot(3.2, 0.9, 1.8)), streaks(tall, 4.0, 13.5))
    straw = h.part(('straw', tube([(0, 0, 0), (0.9, 0.3, 9.5)], 0.36, 10, 10, smoothly=False, ends=0)))
    rim = lambda x, z: Slot('rim', (x, -1.2, z), (3.6, 3.6, 1), turn=10, tip=74)
    h.variant('v01', [On(g), On(crown, (0, 0, 13.6)), On(drizzle, (0, 0, 14.0)), On(straw, (1.2, 0.8, 11.0))], [Slot('fruit', (-0.4, -0.6, 17.6), (2.8, 2.6, 1.6)), rim(3.6, 14.2)])
    jar = [(3.4, 0.5), (3.8, 1.4), (3.85, 9.2), (3.3, 10.4), (3.4, 12.0)]
    handle = tube([(3.7, 0, 9.0), (5.8, 0, 8.4), (6.2, 0, 6.0), (5.4, 0, 3.8), (3.75, 0, 3.4)], 0.42, 22, 9)
    j = h.part(*shake(jar, 0.9, 11.2, join(lathe([(0, 0.7), (3.3, 0.7), (3.5, 0.5), (3.3, 0), (0, 0)], seg=32, smoothly=False), handle)), streaks(jar, 1.6, 9.0))
    h.variant('v02', [On(j), On(crown, (0, 0, 10.4)), On(drizzle, (0, 0, 10.8)), On(straw, (1.0, 0.8, 8.0))], [Slot('fruit', (-0.4, -0.6, 14.4), (2.8, 2.6, 1.6)), rim(-3.4, 11.0)])
    h.variant('v03', [On(p, (x, y, z)) for x, y in ((-4.4, 0.8), (4.4, -0.6)) for p, z in ((g, 0), (crown, 13.6), (drizzle, 14.0))] + [On(straw, (-3.2, 1.6, 11.0)), On(straw, (5.6, 0.2, 11.0))], [Slot('fruit', (x - 0.4, y - 0.6, 17.6), (2.8, 2.6, 1.6)) for x, y in ((-4.4, 0.8), (4.4, -0.6))])
    biscuit = h.part(('biscuit', slab(oval(3.0, count=40, rough=0.03), 0.8, 0.35, (0.5, 0.7), 0.9, rings=5, top=lambda x, y: 0.12 * wob(x * 1.6, y * 1.6, 0, 3))), ('choc', many(9, lambda i: place(blob(0.34, i, 0.2, rows=4, seg=7), (2.3 * math.sqrt(i / 9) * cos(i * 2.4), 2.3 * math.sqrt(i / 9) * sin(i * 2.4), 0.85)))))
    h.variant('v04', [On(g), On(crown, (0, 0, 13.6)), On(drizzle, (0, 0, 14.0)), On(straw, (1.2, 0.8, 11.0)), On(biscuit, (6.6, -2.0, 0)), On(biscuit, (7.2, -1.6, 0.8), turn=40)], [Slot('fruit', (-0.4, -0.6, 17.6), (2.8, 2.6, 1.6)), rim(-3.6, 14.2)])


@hero
def watermelon_wedge(h):
    R = 8.6
    def wedge_(t=3.4):
        arc = lambda r, n: [(r * cos(a), r * sin(a)) for a in np.linspace(pi, TAU, n)]
        flesh = slab(rounded(arc(R - 0.9, 26)[::1], [0.7] + [0.01] * 24 + [0.7], 64), t, 0.18, (0.4, 0.6), 0.7, rings=8, top=lambda x, y: 0.03 * wob(x, y, 0, 2))
        band = lambda r, w: hoop_half(r, w, t)
        return flesh, band
    def hoop_half(r, w, t, z0=0.0):
        """Half a ring of rind, standing as the slice lies."""
        return thick(3, 34, lambda u, v: (r * cos(pi + pi * v), r * sin(pi + pi * v), z0 + t * (0.02 + 0.96 * u)), w, (0.6, 0.9))
    flesh, _ = wedge_()
    c = chance(4)
    pips = [(x, y) for x, y in ((r * cos(a), r * sin(a)) for r, n, o in ((5.6, 7, 0.2), (3.4, 4, 0.4)) for a in np.linspace(pi + o, TAU - o, n))]
    seeds = many(len(pips), lambda i: place(blob(0.26, 1, 0, rows=5, seg=7, stretch=(0.7, 1.15, 0.4)), (*pips[i], 3.42), turn=math.degrees(math.atan2(pips[i][1], pips[i][0])) - 90))
    slab_ = h.part(('melonFlesh', flesh), ('melonPale', hoop_half(R - 0.72, 0.5, 3.4)), ('melonRind', hoop_half(R - 0.26, 0.5, 3.4)), ('pips', join(seeds, bent(seeds, lambda x, y, z: (x, y, 3.4 - z)))))
    stand = lambda x, y, t, k=1.0, lean=0: On(slab_, (x, y + 1.7 * k, (R - 0.1) * k), turn=t, tip=90 + lean, scale=k)
    bit = h.part(('melonFlesh', slab(oval(1.35, 1.35, 28, 7), 2.5, 0.28, (0.5, 0.6), 0.7, rings=2)))
    cubes = lambda x, y: [On(bit, (x + dx, y + dy, dz), turn=t) for dx, dy, dz, t in ((0, 0, 0, 10), (2.9, 0.3, 0, -14), (1.4, -2.6, 0, 30), (1.4, -0.6, 2.5, 50))]
    on = lambda x, y, z, w=7.0, d=3.0: [Slot('top', (x, y, z), (w, d, 1.4)), Slot('leaf', (x - 1, y, z), (w, d, 1))]
    # Lying, its point up the plate: a wedge on its rind, its red face to the camera.
    h.variant('v01', [stand(-2.0, 0, 4)] + cubes(6.4, -2.2), [Slot('top', (7.8, -3.0, 5.0), (3.0, 2.8, 1.4)), Slot('savoury', (0.4, -3.4, 0), (7, 3.2, 1.4)), Slot('leaf', (3.4, -3.6, 0), (4.6, 3.6, 1))])
    h.variant('v02', [On(bit, (x * 2.75 - 2.75 * (n - 1) / 2 + 0.2 * sin(k * 7 + x), y * 2.75 - 2.75 + 0.2 * cos(k * 5 + y), k * 2.5), turn=(x * 31 + y * 17 + k * 23) % 40 - 20) for k, n in ((0, 3), (1, 2)) for x in range(n) for y in range(n)], [Slot('top', (0, -1.2, 5.0), (5.4, 5.4, 1.4)), Slot('savoury', (0, -1.2, 5.0), (5.4, 5.4, 1.4)), Slot('leaf', (0, -1.2, 5.0), (6, 6, 1))])
    h.variant('v03', [On(slab_, (0, 4.0, 0), turn=0)], [Slot('top', (0, 1.0, 3.4), (10, 4.6, 1.4)), Slot('savoury', (0, 1.0, 3.4), (10, 4.6, 1.4)), Slot('leaf', (0, 1.0, 3.4), (9, 4.6, 1))])
    sticks = h.part(('wood', tube([(0, -8.4, 1.25), (0, 8.4, 1.25)], 0.15, 8, 6, smoothly=False)))
    rows = [(-3.4, 14), (0.6, 2), (4.6, -10)]
    h.variant('v04', [On(sticks, (x, 0, 0), turn=t) for x, t in rows] + [On(bit, (x - (j * 2.9 - 4.2) * sin(math.radians(t)), (j * 2.9 - 4.2) * cos(math.radians(t)), 0), turn=t) for x, t in rows for j in range(4)], [Slot('top', (0.6, 0, 2.5), (11, 10, 1.4)), Slot('savoury', (0.6, 0, 2.5), (11, 10, 1.4)), Slot('leaf', (0.6, -6.4, 0), (9, 4, 1))])


@hero
def baklava(h):
    dia = rounded([(0, -4.0), (3.0, 0), (0, 4.0), (-3.0, 0)], 0.3, 20)
    def piece(seed):
        leaves, z = [], 0.0
        c = chance(seed)
        for i in range(9):
            t = 0.2 if i != 4 else 0.0
            k = 1 + c.uniform(-0.025, 0.02)
            if i == 4:
                z += 0.62
                continue
            leaves.append(place(slab([(x * k, y * k) for x, y in dia], 0.26, 0.08, (0.6, 0.8), 0.9 if i % 2 else 0.6, rings=1, top=lambda x, y: 0.1 * wob(x * 1.4, y * 1.4, i, seed)), (c.uniform(-0.06, 0.06), c.uniform(-0.06, 0.06), z)))
            z += 0.3
        nuts = place(slab([(x * 0.97, y * 0.97) for x, y in dia], 0.7, 0.22, (0.6, 0.6), 0.7, rings=3, top=lambda x, y: 0.12 * wob(x * 3, y * 3, 0, seed)), (0, 0, 1.12))
        return h.part(('pastry', join(*leaves)), ('nuts', join(nuts, many(12, lambda i: place(blob(0.22 + 0.06 * (i % 3), i, 0.4, rows=4, seg=6), (1.0 * math.sqrt(i / 12) * cos(i * 2.4), 1.4 * math.sqrt(i / 12) * sin(i * 2.4), z + 0.3))))), ('honey', place(slab([(x * 0.98, y * 0.98) for x, y in dia], 0.16, 0.07, side=0.6, rings=5, top=lambda x, y: 0.05 * wob(x, y, 0, seed)), (0, 0, z - 0.02))))
    a, b = piece(1), piece(5)
    H = 3.25
    pool_ = h.part(('honey', slab(oval(8.4, 5.4, 52, rough=0.14, seed=4), 0.2, 0.09, side=0.7, rings=5)))
    f = lambda x, y: [Slot('fruit', (x, y, 0.1), (5.4, 4.4, 1.8))]
    h.variant('v01', [On(pool_)] + [On(p, (x, y, 0.1), turn=t) for p, x, y, t in ((a, -4.4, 1.6, 14), (b, 0.2, 2.4, 2), (a, 4.8, 1.4, -10))], f(0.4, -4.2))
    h.variant('v02', [On(pool_, scale=(0.85, 1, 1)), On(a, (-2.4, 1.0, 0.1), turn=10), On(b, (2.6, 0.8, 0.1), turn=-8), On(a, (0.1, 0.8, H + 0.1), turn=62)], f(0.4, -5.0))
    tray = h.part(('steel', lathe([(0, 0), (0.6, 0), (0.95, 0), (0.98, 1.4), (1.02, 1.6), (1.01, 1.7), (0.96, 1.55), (0.93, 0.35), (0, 0.3)], seg=72, shape=boxy(11.4, 8.6, 9), smoothly=False)))
    h.variant('v03', [On(tray)] + [On((a, b)[(i + j) % 2], (-6.4 + i * 6.4 + (3.2 if j % 2 else 0), 4.0 - j * 4.05, 0.35)) for j in range(3) for i in range(3 - (j % 2))], [Slot('fruit', (7.4, -0.2, 0.4), (4.2, 3.6, 1.8))])
    h.variant('v04', [On(pool_, scale=(0.75, 1, 1)), On(b, (-1.0, 1.0, 0.1), turn=40)], f(4.4, -2.0))


@hero
def bruschetta(h):
    def slice_(seed):
        line = oval(2.6, 4.6, 48, 2.5, 0.03, seed)
        crust, face = bread(line, 1.5, seed=seed, toasted=0.4)
        bars = many(4, lambda i: bent(bar(-1.9, -2.6 + i * 1.7, 1.9, -1.9 + i * 1.7, 0.3, 0.08), lambda x, y, z: (x, y, z + 1.55)))
        return h.part(crust, face, ('pastryDark', bars))
    a, b = slice_(1), slice_(4)
    top = lambda x, y, t, z=1.6: [Slot('leaf', (x, y, z), (4.0, 7.0, 0.8), turn=t), Slot('topping', (x, y, z), (3.6, 7.0, 1.6), turn=t), Slot('second', (x, y, z + 0.8), (3.0, 5.6, 1.4), turn=t)]
    def set_(*spots):
        return [On((a, b)[i % 2], (x, y, 0), turn=t) for i, (x, y, t) in enumerate(spots)], [s for x, y, t in spots for s in top(x, y, t)]
    h.variant('v01', *set_((-5.8, 0.8, 18), (0, 0, 6), (5.8, -0.8, -8)))
    h.variant('v02', *set_((-6.4, 3.6, 20), (0, 4.4, 4), (6.4, 3.6, -14), (-3.4, -5.0, 14), (3.4, -5.2, -6)))
    board = h.part(('wood', slab(oval(13.0, 6.6, 60, 8), 1.2, 0.35, (0.6, 0.7), 0.8, rings=4)))
    s, t = set_((-8.0, 0, 8), (-2.7, 0.2, 2), (2.7, -0.2, -3), (8.0, 0, -9))
    h.variant('v03', [On(board)] + [On(x.part, (x.at[0], x.at[1], 1.2), turn=x.turn) for x in s], [Slot(x.name, (x.at[0], x.at[1], x.at[2] + 1.2), x.size, turn=x.turn) for x in t])
    h.variant('v04', [On(a, (-1.6, 1.0, 0), turn=34), On(b, (3.4, -1.8, 0), turn=70, scale=0.9)], top(-1.6, 1.0, 34) + top(3.4, -1.8, 70))


@hero
def nachos(h):
    tri = rounded([(0, -2.9), (2.7, 1.7), (-2.7, 1.7)], 0.5, 30)
    def chip(seed, curl):
        return h.part(('corn', bent(slab(tri, 0.26, 0.1, (0.7, 0.9), 1.0, rings=4, top=lambda x, y: 0.05 * wob(x * 3, y * 3, 0, seed), bottom=lambda x, y: 0.05 * wob(x * 3, y * 3, 0, seed)), lambda x, y, z: (x, y, z + curl * (x * x * 0.07 + y * y * 0.04)))))
    chips = [chip(1, 1.0), chip(3, -0.8), chip(6, 0.6)]
    c = chance(9)
    def pile(n, rx, ry, hh, z=0.0, steep=34):
        out = []
        for i in range(n):
            f = math.sqrt((i + 0.5) / n)
            a = i * 2.39996
            x, y = rx * f * cos(a), ry * f * sin(a)
            zz = z + hh * (1 - f * f) + c.uniform(0, 0.4)
            out.append(On(chips[i % 3], (x, y, zz + 1.0), turn=math.degrees(a) + c.uniform(-40, 40), tip=-steep * f + c.uniform(-14, 14), roll=c.uniform(-18, 18)))
        return out
    def melt_(rx, ry, hh, z, seed):
        s = lambda a: 1 / math.hypot(cos(a) / rx, sin(a) / ry) * (1 + 0.16 * sin(a * 5 + seed) + 0.08 * sin(a * 9))
        return h.part(('melt', coat([(0, hh), (0.35, hh * 0.86), (0.65, hh * 0.55), (0.88, hh * 0.2), (1.0, 0.0)], lambda a: 1.0 + hh * 0.75 + 0.35 * sin(a * 6 + seed), 0.34, 64, 14, shape=s)))
    tops = lambda z, rx, ry: [Slot('top', (0, -0.6, z + 0.6), (rx * 1.5, ry * 1.5, 1.6)), Slot('dollop', (0.8, 0.6, z + 1.4), (4.6, 4.6, 2.2))]
    h.variant('v01', pile(34, 9.6, 8.2, 3.6) + [On(melt_(7.6, 6.4, 5.0, 0, 1), (0, 0, 1.7))], tops(5.2, 7.6, 6.4))
    tray = h.part(('iron', lathe([(0, 0), (0.6, 0), (0.95, 0), (0.98, 1.6), (1.02, 1.8), (1.01, 1.95), (0.96, 1.75), (0.93, 0.35), (0, 0.3)], seg=72, shape=boxy(13.0, 8.8, 9), smoothly=False)))
    h.variant('v02', [On(tray)] + pile(34, 10.6, 6.8, 1.8, 0.3, 20) + [On(melt_(9.0, 5.6, 3.0, 0, 3), (0, 0, 1.8))], tops(3.4, 9.0, 5.6))
    skillet = h.part(('iron', join(vessel(11.2, 3.6, 0.5, 0.5, foot=9.8, round_=1.4, seg=56), place(bent(slab(rounded([(-1.1, 0), (1.1, 0), (1.5, 9.4), (-1.5, 9.4)], [0.2, 0.2, 1.4, 1.4], 36), 0.8, 0.3, side=0.8), lambda x, y, z: (x, y, z + 0.8 * smooth(0, 5, y))), (8.8, -6.4, 2.0), turn=-126))))
    h.variant('v03', [On(skillet)] + pile(32, 8.8, 8.4, 2.4, 0.6, 26) + [On(melt_(7.4, 6.8, 3.8, 0, 5), (0, 0, 2.0))], tops(4.6, 7.4, 6.8))
    h.variant('v04', pile(24, 7.4, 6.4, 2.8) + [On(melt_(5.8, 5.0, 4.0, 0, 7), (0, 0, 1.6)), On(chips[0], (-0.6, 0.8, 7.2), turn=10, tip=70)], tops(4.4, 5.8, 5.0))


run()
