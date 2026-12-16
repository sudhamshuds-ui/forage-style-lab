"""H14 to H18: hot dog, fruit loaf, macarons; avocado toast, club sandwich, ribs; spring rolls, tiramisu, fries cone; gelato cone, milkshake, watermelon wedge; baklava, bruschetta, nachos."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_kit import *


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
    # (The polish round: none on top of another. Each lies flat, or leans on the edge of one that does.)
    R, lean_ = 2.22, 40
    def pair(flat_, tipped, x, y, turn):
        c_, s_ = cos(math.radians(lean_)), sin(math.radians(lean_))
        d = -(R + H / math.tan(math.radians(lean_))) + R * c_ - 0.1
        q = math.radians(turn)
        return [On(flat_, (x, y, 0), turn=turn * 3), On(tipped, (x - d * sin(q), y + d * cos(q), R * s_ - 0.5), turn=turn, tip=lean_)]
    was = [On(m[i % 3], (0.12 * sin(i * 2), 0.1 * cos(i * 2), i * H), turn=i * 40) for i in range(4)] + [edge(m[1], 4.6, -1.0, 24), On(m[0], (-4.6, -1.0, 0)), On(m[2], (-1.4, -4.4, 0))]
    h.variant('v01', pair(m[0], m[1], 0.2, 2.4, 0) + pair(m[2], m[0], -5.0, 1.2, -22) + pair(m[0], m[2], 5.2, 2.6, 18) + [On(m[0], (-1.8, -5.0, 0))], beside(3.6, -4.4), like=was)
    h.variant('v02', [On(m[i % 3], (-5.6 + i * 1.9, 1.4 - 0.3 * i, 2.05), turn=90 + 6, tip=72) for i in range(6)], beside(0, -4.2))
    half = h.part(('macaron2', join(dome(), feet(5))), ('cream', place(slab(oval(1.86, count=36), 0.5, 0.24, side=0.6, rings=2), (0, 0, -0.3))))
    h.variant('v03', [On(m[0], (-4.4, 1.2, 0)), On(m[1], (0, 2.2, 0)), *pair(m[2], m[0], -0.9, -2.0, -12)[1:], On(half, (3.8, -1.4, 1.02), tip=180), On(m[2], (4.8, 2.0, 0))], beside(-0.8, -3.6))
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
    # (The final round: mashed avocado over the whole slice, then what is strewn on it, then the egg.)
    white = h.part(('eggWhite', poached(2.8, 2.3, 4)))
    open_ = lambda x, y, t, k='', egg_=True: ([On(big, (x, y, 0), turn=t)] + ([On(white, (x - 0.2, y + 0.3, 8), turn=t, group='egg' + k)] if egg_ else []), [Slot('mash', (x, y, 1.7), (8.3, 8.3, 1.1), turn=t), Slot('over', (x, y, 2.4), (8.0, 8.0, 1), turn=t)])
    h.variant('v02', *open_(0, 0, 8))
    (b, sb), (c, sc) = open_(-5.6, 0.8, 10), open_(5.6, -0.8, -8, '2')
    h.variant('v03', b + c, sb + sc)
    (b, sb), (c, sc) = open_(-5.2, 1.6, 22), open_(5.2, -1.6, 4, '2')
    h.variant('v04', b + c, sb + sc)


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
    pile = h.part(('fries', fries_pile(3.6, 6.0, 5, 6)))
    pot_ = h.part(('dish', vessel(2.5, 1.9, 0.3, 0.35, foot=1.7, round_=0.8, seg=34)), ('gravy', level(2.15, 1.5, 0.5, 30)))
    sesame_ = h.part(('sesame2', many(46, lambda i: place(blob(0.13, 1, 0, rows=3, seg=5, stretch=(0.7, 1.3, 0.5)), (-9 + 18 * ((i * 0.618) % 1), -2.9 + 5.8 * ((i * 0.382) % 1), 0), turn=i * 47))))
    glaze_at = [Slot('pour', (-6.4 + i * 4.2, 1.6 - i * 0.1, 4), (6, 6, 1)) for i in range(4)]
    h.variant('v01', [On(long_, (0, 1.8, 0), turn=6), On(pile, (-5.6, -8.9, 0), group='chips'), On(pot_, (9.2, -5.6, 0))], [Slot('tuft', (2.6, -6.6, 0), (6.4, 5.4, 1.6))] + glaze_at)
    h.variant('v02', [On(short, (-4.6, 1.8, 0), turn=12), On(short, (4.4, 1.2, 0), turn=-8), On(pile, (-5.4, -8.7, 0), group='chips'), On(pot_, (8.6, -5.6, 0))], [Slot('tuft', (2.2, -6.4, 0), (6.0, 5.0, 1.6)), Slot('pour', (-4.6, 1.8, 4), (6, 6, 1)), Slot('pour', (4.4, 1.2, 4), (6, 6, 1))])


@hero
def spring_rolls(h):
    crisp = lambda s: (lambda t, a: 1 + 0.035 * wob(t * 14, cos(a) * 3, sin(a) * 3, s) + 0.05 * max(0, cos(a - 0.8 - t * 2.2)) ** 14)
    roll = h.part(('wrapper', tube([(0, -5.8, 1.35), (0, 0, 1.4), (0, 5.8, 1.35)], lambda t: 1.36 * (1 - 0.06 * (2 * t - 1) ** 4), 30, 24, section=crisp(2), ends=0.25)))
    # Cut on the slant: hollow, the filling showing.
    def cut_():
        L = 6.4
        q = lambda p: bent(p, lambda x, y, z: (x, y, z - 0.75 * x * smooth(L * 0.45, L, z)))
        wall = q(lathe([(0, 0), (1.0, 0.05), (1.36, 0.4), (1.4, L * 0.5), (1.38, L), (1.2, L), (1.14, L - 0.5), (0, L - 0.5)], 18, 28))
        fill_ = q(place(slab(oval(1.15, count=28), 0.8, 0.15, side=0.2, rings=5, uv=lambda x, y, z, u: 0.7 if z > 0.5 else 0.2, top=lambda x, y: 0.1 * wob(x * 3, y * 3, 0, 3)), (0, 0, L - 0.85)))
        lie = lambda p: place(p, (0, 0, 1.4), tip=90)
        return h.part(('wrapper', lie(wall)), ('fill', lie(fill_)))
    half = cut_()
    face = lambda x, y, t: []
    tuft_ = lambda x, y, w=5.0: [Slot('tuft', (x, y, 0), (w, w * 0.85, 1.5))]
    dip = h.part(*cup(2.8, 2.0))
    end = lambda x, y: [Slot('lime', (x, y, 0), (3.2, 4.0, 2.4), turn=30)]
    h.variant('v01', [On(roll, (-4.6, 1.2, 0), turn=20), On(roll, (-1.4, 0.8, 0), turn=14), On(half, (2.2, 2.6, 0), turn=10), On(dip, (6.4, -2.8, 0))], end(6.6, 2.2) + tuft_(-5.6, -5.0))
    h.variant('v02', [On(roll, (x, y, z), turn=t) for x, y, z, t in ((-3.2, 0, 0, 90), (-3.2, 2.9, 0, 88), (-3.2, 5.8, 0, 92), (-3.0, 1.5, 2.4, 90), (-3.0, 4.4, 2.4, 87))] + [On(half, (-0.6, -3.4, 0), turn=-40), On(dip, (6.4, -1.0, 0))], end(6.2, 3.8) + tuft_(-6.4, -4.0))
    h.variant('v03', [On(half, (-4.2, 3.0, 0), turn=16), On(half, (-0.4, 3.0, 0), turn=2), On(half, (3.4, 2.6, 0), turn=-12), On(dip, (7.2, -3.0, 0))], end(-7.2, -2.6) + tuft_(0.6, -5.0))


@hero
def tiramisu(h):
    sq = lambda k=1.0: oval(4.4 * k, 3.5 * k, 52, 9)
    rough = lambda s, a=0.06: (lambda x, y: a * wob(x * 2.2, y * 2.2, 0, s))
    sponge_ = h.part(('soaked', slab(sq(), 1.35, 0.25, (0.5, 0.5), 0.5, rings=3, top=rough(1), bottom=rough(4))))
    cream_ = h.part(('cream', slab(sq(1.015), 1.25, 0.4, (0.4, 0.5), 0.6, rings=3, top=rough(2, 0.08), bow=0.1)))
    dust = h.part(('cocoa', slab(sq(1.0), 0.22, 0.1, (0.5, 0.6), 0.8, rings=9, top=lambda x, y: 0.06 * wob(x * 3, y * 3, 0, 5) + 0.16 * abs(sin(x * 1.9)) ** 0.6)))
    slice_ = lambda x, y, t: [On(sponge_, (x, y, 0), turn=t), On(cream_, (x, y, 1.25), turn=t), On(sponge_, (x, y, 2.4), turn=t), On(cream_, (x, y, 3.65), turn=t), On(dust, (x, y, 4.8), turn=t)]
    top = lambda x, y, k=1.0: [Slot('fruit', (x, y, 5.1), (4.2 * k, 3.6 * k, 1.6))]
    ros = h.part(('cream', swirl(0.75, 1.0)), ('cocoa', crumbs(6, 0.6, 0.9, 3, 0.1, 0.3)))
    curl_ = h.part(('cocoa', join(*[place(thick(5, 8, lambda u, v: (0.36 * cos(v * 7), (u - 0.5) * 1.6, 0.36 + 0.36 * sin(v * 7)), 0.09, (0.5, 0.8)), (0.5 * cos(i * 2), 0.5 * sin(i * 2), 0.05 * i), turn=i * 62) for i in range(3)])))
    h.variant('v01', slice_(0, 0, 28) + [On(ros, (3.2 * cos(math.radians(28)) * a - 2.4 * sin(math.radians(28)) * b, 3.2 * sin(math.radians(28)) * a + 2.4 * cos(math.radians(28)) * b, 5.02)) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))] + [On(curl_, (1.0, 1.4, 5.05))], top(0.0, -0.4, 0.8))
    prof = [(3.2, 0.5), (3.5, 2), (3.9, 6.4), (4.1, 8.2)]
    h.variant('v02', [On(h.part(('glass', join(lathe([(0, 0.7), (3.1, 0.7), (3.3, 0.4), (3.1, 0), (0, 0)], seg=32, smoothly=False), tumbler(prof))), ('soaked', join(layer(prof, 0.85, 2.2, 0.12, 1), layer(prof, 3.9, 5.2, 0.12, 4))), ('cream', join(layer(prof, 2.1, 4.0, 0.12, 2), layer(prof, 5.1, 7.4, 0.12, 5))), ('cocoa', layer(prof, 7.3, 7.65, 0.1, 6))))], [Slot('fruit', (0, 0, 7.7), (4.6, 4.6, 1.6))])
    h.variant('v03', [On(s.part, (s.at[0], s.at[1], s.at[2]), turn=s.turn, scale=(0.8, 1.02, 1.12)) for s in slice_(0, 0, -24)], [Slot('fruit', (0, 0, 5.7), (3.8, 3.8, 1.6))])
    h.variant('v04', slice_(-4.4, 1.4, 20) + slice_(4.8, -1.2, -14), top(-4.2, 1.4, 0.8) + top(4.9, -1.2, 0.8))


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


run()
