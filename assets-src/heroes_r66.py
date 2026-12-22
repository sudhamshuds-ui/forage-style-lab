"""Round 66 (H45): dishes for tables that had none. Chilled soup, summer rolls, congee, dango, brownies, bread pudding, tavuk gogsu (Istanbul's milk pudding) and mince pies.
blender -b --factory-startup -P assets-src/heroes_r66.py -- --only congee,dango"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_kit import *


# ---------- soups and porridge ----------

def curl(r, z, turns=1.6, w=0.17, fat=0.26, turn=0.5):
    """A thread of cream let fall in a spiral, fattest half way."""
    at = lambda t: ((r * (1 - t * 0.8)) * cos(TAU * turns * t + turn), (r * (1 - t * 0.8)) * sin(TAU * turns * t + turn), z)
    return tube([at(t) for t in np.linspace(0, 1, 46)], lambda t: w + fat * sin(pi * t) ** 2, 48, 6, flat=0.4)


def drops(n, r, z, seed, size=0.24, inner=0.45):
    """Drops of oil lying on a soup: round, flat, none on another."""
    c = chance(seed)
    out = []
    for i in range(n):
        a, d = i * 2.4 + c.uniform(-0.3, 0.3), r * (inner + (1 - inner) * math.sqrt((i + 0.5) / n))
        out.append(place(blob(size * c.uniform(0.55, 1.25), i, 0.06, rows=4, seg=8, stretch=(1.15, 0.95, 0.28)), (d * cos(a), d * sin(a), z), turn=i * 50))
    return join(*out)


def melted(size, seed):
    """
    One ice cube a few minutes into its soup, as a function from a direction to its surface. From photographs
    of ice in iced coffee and in a spritz: a tray cube gone soft, its corners melted round and no two alike,
    its faces a little dished and wavy, narrower below, one shoulder further gone than the rest.
    """
    c = chance(seed)
    k = size / 2
    sx, sy, sz = k * c.uniform(1.0, 1.16), k * c.uniform(0.88, 1.02), k * c.uniform(0.8, 0.94)
    a, e = c.uniform(0, TAU), c.uniform(0.35, 0.8)
    gone = Vector((cos(a) * cos(e), sin(a) * cos(e), sin(e)))
    p, skew = c.uniform(3.7, 4.5), c.uniform(-0.14, 0.14)

    def at(x, y, z):
        d = Vector((x, y, z)).normalized()
        r = (abs(d.x) ** p + abs(d.y) ** p + abs(d.z) ** p) ** (-1 / p)
        flat = max(abs(d.x), abs(d.y), abs(d.z))
        r *= 1 + 0.085 * wob(d.x * 1.3, d.y * 1.3, d.z * 1.3, seed) + 0.03 * wob(d.x * 3.4, d.y * 3.4, d.z * 3.4, seed + 3)
        r *= 1 - 0.05 * smooth(0.86, 1.0, flat) - 0.17 * smooth(0.6, 1.0, d.dot(gone))
        n = 1 + 0.13 * d.z * r
        return Vector((d.x * r * sx * n + skew * d.z * r * sz, d.y * r * sy * n, d.z * r * sz))

    return at


def cubes(places, z, seed, size=2.4):
    """
    Ice afloat in a soup, `places` its (x, y): a clear melted skin, the cloudy heart every tray cube has, two
    wet lights painted on its shoulder, and the soup drawn up round it where it breaks the surface.
    """
    c = chance(seed)
    ice, heart, light, wet = [], [], [], []
    for i, (x, y) in enumerate(places):
        at = melted(size * c.uniform(0.88, 1.08), seed * 7 + i)
        turn = c.uniform(0, 360)
        how = dict(turn=turn, tip=c.uniform(-15, 15), roll=c.uniform(-15, 15))
        put = lambda part: place(part, (x, y, z + size * 0.1), **how)
        ball = lambda rows, seg, k, off=0.0: spun(rows, seg, lambda r, a: tuple(at(sin(pi * r / rows) * cos(a), sin(pi * r / rows) * sin(a), cos(pi * r / rows)) * k + Vector((0, 0, off))) , lambda r, a: (1.0, a / TAU))
        body = put(ball(17, 28, 1.0))
        ice.append(body)
        # (The heart: where the last of the water froze, full of air. It has no edge: one cloud inside another.)
        for k, sag in ((0.78, 0.02), (0.5, 0.05)):
            heart.append(put(bent(ball(8, 12, k, -sag * size), lambda a, b, d: (a * (1 + 0.1 * sin(b * 2 + i)), b * (1 + 0.1 * sin(a * 2 + i)), d))))
        # (The lights: along the melted edge of its top, on the side that faces the light, whichever way it has turned.)
        def gleam(a0, a1, w):
            way = [math.radians(a0 + (a1 - a0) * t - turn) for t in np.linspace(0, 1, 7)]
            over = lambda a: (lambda m: at(cos(a) / m, sin(a) / m, 0.98))(max(abs(cos(a)), abs(sin(a))) ** 0.55)
            return tube([tuple(over(a) * 0.985) for a in way], lambda t: w * size / 2.6 * (0.15 + 0.85 * sin(pi * t ** 0.75)), 12, 6)
        light += [put(gleam(178, 246, 0.13)), put(gleam(262, 276, 0.085))]
        # (Where it breaks the surface.)
        points, faces, _ = body
        cut = []
        for f in faces:
            for a, b in zip(f, list(f[1:]) + [f[0]]):
                (p, q) = (points[a], points[b])
                if (p[2] - z) * (q[2] - z) < 0:
                    t = (z - p[2]) / (q[2] - p[2])
                    cut.append((p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t))
        reach = []
        for n in range(36):
            a = TAU * n / 36
            reach.append(max(px * 1.0 for px in [math.hypot(u - x, v - y) for u, v in cut if abs((math.atan2(v - y, u - x) - a + pi) % TAU - pi) < 0.13] or [0]))
        shape = lambda a: (lambda f: reach[int(f) % 36] * (1 - f % 1) + reach[(int(f) + 1) % 36] * (f % 1))((a % TAU) / TAU * 36)
        rim = [(-0.08, 0.07), (0.02, 0.095), (0.09, 0.045), (0.22, -0.02), (0.1, -0.08), (-0.08, -0.08)]
        points = [(x + (shape(a) + o) * cos(a), y + (shape(a) + o) * sin(a), z + u) for a in [TAU * n / 30 for n in range(30)] for o, u in rim]
        faces = [((n * 6 + m), ((n + 1) % 30) * 6 + m, ((n + 1) % 30) * 6 + (m + 1) % 6, n * 6 + (m + 1) % 6) for n in range(30) for m in range(6)]
        wet.append((points, faces, [(0.9, n / 30) for n in range(30) for _ in rim]))
    return ('ice', join(*ice)), ('iceHeart', join(*heart)), ('iceEdge', join(*light)), ('broth', join(*wet))


@hero
def chilled_soup(h):
    # Served ice cold: the ice is in the soup (the user, 22 Dec), never in a bowl round it.
    # A wide rimmed soup plate.
    Z = 3.2
    wide = h.part(('dish', lathe([(0, 0), (5, 0), (6.2, 0.8), (8.0, 3.1), (11.0, 4.1), (11.3, 4.35), (11.0, 4.42), (7.8, 3.6), (6.5, 1.5), (4, 0.8), (0, 0.8)], 26, 56)))
    S = lambda x, y, z, w: [Slot('float', (x + 1.5, y + 0.5, z), (w, w * 0.8, 1.5)), Slot('croutons', (x + 0.8, y + 0.4, z), (w * 1.2, w * 1.1, 1.2)), Slot('leaf', (x - w * 0.36, y + w * 0.62, z), (w * 0.6, w * 0.55, 1.4))]
    soup, thread, oil, k = h.part(('broth', level(7.35, Z, 0.6, 44, ripple=0.04))), h.part(('cream', curl(5.5, Z + 0.05))), h.part(('oil', drops(11, 6.2, Z + 0.03, 3))), 6.5 / 7.35
    ice = h.part(*cubes([(-5.0, 0.9), (-2.4, -3.6), (1.3, -4.8)], Z, 5))
    h.variant('v01', [On(wide), On(soup), On(thread), On(oil), On(ice)], S(0, 0, Z, 5.0))
    # A deep bowl.
    B = 4.4
    deep = h.part(('dish', bowl(7.3, 5.4, 3.4, seg=52)))
    ice2 = h.part(*cubes([(-4.1, -1.0), (-0.7, -4.0), (-2.9, 2.9)], B, 9))
    h.variant('v02', [On(deep), On(soup, (0, 0, B - Z), scale=(k, k, 1)), On(thread, (0, 0, B - Z), turn=80, scale=(k, k, 1)), On(oil, (0, 0, B - Z), turn=40, scale=(k, k, 1)), On(ice2)], S(0, 0, B, 4.3))
    # Two small glasses, as it is handed round.
    tum = [(2.75, 0.5), (2.95, 1.6), (3.35, 5.6), (3.5, 7.6)]
    foot_ = lathe([(0, 0.7), (2.65, 0.7), (2.85, 0.4), (2.65, 0), (0, 0)], seg=32, smoothly=False)
    glass_ = h.part(*glassware(tum, foot_, 0.16, seg=32, n=14), ('broth', layer(tum, 0.85, 6.3, 0.03, 2)))
    top_ = h.part(('cream', curl(2.1, 6.36, 1.3, 0.12, 0.2)), ('oil', drops(5, 2.4, 6.34, 4, 0.16)), *cubes([(-1.05, -0.95)], 6.3, 4, 2.1))
    two = ((-4.3, 0.9), (4.1, -0.9))
    h.variant('v03', [On(p, (x, y, 0)) for x, y in two for p in (glass_, top_)], [Slot(n, (x + 0.5, y + 0.5, 6.35), (w, w, 1.2)) for x, y in two for n, w in (('float', 2.8),)] + [Slot('croutons', (two[0][0] + 0.4, two[0][1] + 0.4, 6.35), (3.6, 3.6, 1.0)), Slot('leaf', (0.4, -5.2, 0), (4.0, 3.4, 1.4))])


def porridge(r, z, seed=1, seg=52):
    """Congee in a bowl: thick and level, the last turn of the ladle still in it, its rice grains swollen soft."""
    c = chance(seed)
    fold = lambda x, y: 0.11 * sin(math.hypot(x, y) * 2.0 - math.atan2(y, x) + seed) * smooth(r, r * 0.7, math.hypot(x, y)) + 0.05 * wob(x * 1.6, y * 1.6, 0, seed)
    top = bent(level(r, z, 0.7, seg, dome=0.18), lambda x, y, zz: (x, y, zz + (fold(x, y) if zz > z - 0.05 else 0)))
    grain = lambda i: (lambda f, a: (lambda x, y: place(blob(0.2, i, 0.12, rows=3, seg=6, stretch=(0.75, 1.7, 0.5)), (x, y, z + 0.18 * (1 - f * f) + fold(x, y) + 0.01), turn=c.uniform(0, 180)))(r * 0.93 * f * cos(a), r * 0.93 * f * sin(a)))(math.sqrt((i + 0.5) / 60), i * 2.4)
    return ('congee', top), ('congeeGrain', many(60, grain))


@hero
def congee(h):
    rings_ = lambda n, r, z, seed: ('chiveRing', (lambda c: many(n, lambda i: (lambda a, d: place(hoop(0.27, 0.1, 0.1, 0.12, 8), (d * cos(a), d * sin(a), z), turn=0, tip=c.uniform(-12, 12)))(i * 2.4 + c.uniform(-0.3, 0.3), r * (0.35 + 0.6 * math.sqrt((i + 0.5) / n)))))(chance(seed)))
    # A fried bread stick (youtiao): two ropes of dough pulled long and blistered, side by side.
    puffed = lambda s: (lambda t, a: 1 + 0.12 * wob(t * 7, cos(a) * 1.4, sin(a) * 1.4, s) + 0.04 * wob(t * 22, cos(a) * 3, sin(a) * 3, s))
    rope = lambda x, s: tube([(x, -5.4, 0), (x * 1.1, 0, 0.1), (x, 5.4, 0)], lambda t: 0.72 + 0.16 * sin(pi * t), 26, 14, section=puffed(s), ends=0.7)
    stick = h.part(('churro', join(rope(-0.6, 2), rope(0.6, 5))))
    S = lambda z, w: [Slot('over', (0.8, 0.9, z), (w, w * 0.8, 1.8)), Slot('garlic', (0, 0, z), (w * 1.35, w * 1.2, 1.2))]
    # A soft-boiled egg in halves, sunk to its cut face.
    half = lambda x, y, t, dip_: (('eggWhite', place(lathe([(0, 0), (1.0, 0.05), (1.75, 0.7), (1.95, 1.5), (1.85, 1.62), (1.1, 1.6), (0, 1.6)], 12, 28, shape=lambda a: 1 + 0.22 * max(0, sin(a))), (x, y, 0), turn=t, tip=dip_)), ('eggYolk', place(place(lathe([(0, 0.42), (0.6, 0.36), (1.0, 0.12), (0.9, -0.1), (0, -0.1)], 10, 22), (0, -0.1, 1.5)), (x, y, 0), turn=t, tip=dip_)))
    halves = [half(-1.5, 0.4, 20, 12), half(2.1, -0.5, -40, 9)]
    egg = h.part(('eggWhite', join(*[e[0][1] for e in halves])), ('eggYolk', join(*[e[1][1] for e in halves])))
    eggs = lambda x, z, k=1.0: On(egg, (x - 2.6 * k, -2.7 * k, z - 0.95), group='egg', scale=0.92 * k)
    rice = h.part(*porridge(7.75, 4.65, 1, 44), rings_(16, 7.0, 4.82, 3))
    b = h.part(('dish', bowl(8.6, 5.8, 4.0, seg=50)))
    laid = [On(stick, (11.3, -1.6, 0.75), turn=9, group='stick')]
    h.variant('v01', [On(b), On(rice), eggs(0, 4.75)] + laid, S(4.75, 6.4))
    # A clay pot, two ears and a dark glazed lip.
    ear = tube([(8.0, -1.7, 4.6), (9.6, -1.4, 4.75), (10.1, 0, 4.8), (9.6, 1.4, 4.75), (8.0, 1.7, 4.6)], 0.55, 22, 9, flat=0.8)
    pot = h.part(('clay', join(vessel(8.5, 6.2, 0.55, 0.6, foot=5.6, seg=56, round_=1.6), ear, place(ear, turn=180))), ('scorch', hoop(8.2, 6.2, 0.4, 0.26, 56)))
    h.variant('v02', [On(pot, turn=58), On(rice, (0, 0, 0.35), turn=130), eggs(0, 5.1)] + [On(stick, (11.2, -1.8, 0.75), turn=9, group='stick')], S(5.1, 6.2))
    # A small bowl on a wooden tray, its spoon beside it.
    tray = h.part(('wood', slab(oval(12.6, 8.2, 64, 7), 1.0, 0.35, (0.6, 0.7), 0.8, rings=5, top=lambda x, y: -0.3 * smooth(1.0, 0.86, (abs(x / 12.6) ** 7 + abs(y / 8.2) ** 7) ** (1 / 7)))))
    bowl_ = bent(vessel(1.75, 1.0, 0.24, 0.24, foot=1.2, seg=30), lambda x, y, z: (x * 0.9, y * 1.35, z))
    handle = tube([(0, 1.9, 0.72), (0, 3.6, 1.15), (0, 5.6, 1.5), (0, 6.6, 1.5)], lambda t: 0.5 - 0.1 * sin(pi * t), 18, 10, flat=0.42)
    spoon = h.part(('dish', join(bowl_, handle)))
    low = h.part(('dish', bowl(7.2, 5.0, 3.4, seg=52)))
    x = -3.4
    h.variant('v03', [On(tray), On(low, (x, 0, 0.7)), On(rice, (x, 0, 0.05), turn=250, scale=(0.835, 0.835, 1)), eggs(x, 4.82, 0.86), On(spoon, (6.4, -3.4, 0.7), turn=-12), On(stick, (8.4, 0.8, 1.45), turn=6, group='stick', scale=0.92)], [Slot(s.name, (s.at[0] + x, s.at[1], s.at[2]), s.size) for s in S(4.85, 5.2)])


# ---------- rolls ----------

@hero
def summer_rolls(h):
    """Rice paper wound round noodles and a filling, cut on the slant: the paper thin, white and clinging, its folds seen."""
    cling = lambda s: (lambda t, a: 1 + 0.03 * wob(t * 6, cos(a) * 2, sin(a) * 2, s) + 0.045 * max(0, cos(a - 1.0 - t * 1.5)) ** 18)
    R = 1.75
    roll = h.part(('ricePaper', tube([(0, -5.2, R), (0, 0, R + 0.03), (0, 5.2, R)], lambda t: R * (1 - 0.1 * (2 * t - 1) ** 6), 30, 26, section=cling(2), ends=0.45)))
    # Cut on the slant and stood on its end: paper, a ring of noodles, the filling in the middle.
    H = 5.0
    slant = lambda p: bent(p, lambda x, y, z: (x, y, z - (0.42 * y + 0.0) * smooth(H * 0.35, H, z)))
    wall = lathe([(0, 0), (R * 0.75, 0.05), (R * 0.97, 0.45), (R, H * 0.5), (R, H - 0.04), (R - 0.1, H + 0.03), (R - 0.2, H - 0.06), (R - 0.22, H - 0.5), (0, H - 0.5)], 24, 34, shape=lambda a: 1 + 0.02 * cos(a * 2 + 1) + 0.03 * max(0, cos(a - 2.6)) ** 16)
    c = chance(9)
    loop = lambda i: (lambda a, r: tube([(r * cos(a + t * 1.5), r * sin(a + t * 1.5), H + 0.02 + 0.05 * sin(t * 5 + i)) for t in np.linspace(0, 1, 7)], 0.13, 10, 6))(i * 2.4, R * c.uniform(0.62, 0.84))
    face = place(slab(oval(R - 0.18, count=34), 0.5, 0.12, side=0.4, rings=5), (0, 0, H - 0.52))
    core = place(slab(oval(R * 0.6, R * 0.56, 26, rough=0.12, seed=4), 0.62, 0.16, side=0.2, rings=5, uv=lambda x, y, z, u: 0.7 if z > 0.4 else 0.2, top=lambda x, y: 0.08 * wob(x * 3, y * 3, 0, 2)), (0, 0, H - 0.5))
    half = h.part(('ricePaper', slant(wall)), ('noodleWhite', slant(join(face, many(13, loop)))), ('fill', slant(core)))
    # (The same half lying down, its cut face to the camera.)
    lie = lambda x, y, t: On(half, (x, y, R), turn=t, tip=90)
    dip = h.part(*cup(2.9, 2.0))
    tuft_ = lambda x, y, w=4.6: [Slot('tuft', (x, y, 0), (w, w * 0.85, 1.5))]
    up = lambda x, y, t: On(half, (x, y, 0), turn=t)
    h.variant('v01', [On(roll, (-4.4, 3.4, 0), turn=74), up(3.0, 4.2, 8), up(6.7, 3.2, -14), lie(-3.6, 0.2, 14), lie(0.3, 0.0, 2), On(dip, (6.2, -2.2, 0))], tuft_(-7.6, -1.8, 4.0))
    h.variant('v02', [up(-5.0, 4.2, 14), up(-1.2, 4.8, 6), up(2.7, 4.6, -4), lie(-5.4, 0.4, 14), lie(-1.6, 0.2, 4), lie(2.2, 0.3, -6), On(dip, (7.4, -1.6, 0))], tuft_(6.6, 3.0, 4.0))


@hero
def dango(h):
    """Rice dumplings threaded in threes on bamboo, a little squashed where they touch, glaze brushed over their backs and pooled under."""
    r, step = 1.72, 3.05
    ball = lambda y, s: place(lathe([(0, 1.86 * r), (0.55 * r, 1.74 * r), (0.93 * r, 1.3 * r), (1.02 * r, 0.86 * r), (0.9 * r, 0.3 * r), (0.62 * r, 0.03 * r), (0, 0)], 20, 30, shape=lambda a: 1 + 0.02 * cos(a * 2 + s) - 0.05 * abs(sin(a)) ** 8), (0, y, 0))
    at = [step, 0, -step]
    balls = h.part(('mochi', join(*[ball(y, i) for i, y in enumerate(at)])))
    prof = [(0, 1.88 * r), (0.55 * r, 1.76 * r), (0.95 * r, 1.31 * r), (1.04 * r, 0.86 * r), (0.93 * r, 0.32 * r)]
    glaze = h.part(('glaze', join(*[place(coat(prof, drips(1.35, 1.5, 1.2 + i * 2.1, 5), 0.13, 34, 9), (0, y, 0)) for i, y in enumerate(at)])))
    stick = h.part(('wood', tube([(0, -8.7, 1.5), (0, 0, 1.6), (0, 5.2, 1.62)], lambda t: 0.2 if t < 0.96 else 0.14, 16, 9, ends=0.4)))
    # (Where the grill caught them: short dark bands across, under the glaze's edge.)
    char = h.part(('toasted', join(*[place(blob(0.5, i, 0.2, rows=4, seg=10, stretch=(1.0, 0.75, 0.14)), (dx * r * 0.62, y + dy, 1.74 * r), roll=dx * 26) for i, (y, dx, dy) in enumerate((y, dx, dy) for y in at for dx, dy in ((-0.9, 0.3), (0.8, -0.35)))])))
    pool_ = lambda n, w, s: h.part(('glaze', slab(oval(n, w, 44, rough=0.2, seed=s), 0.2, 0.09, side=0.7, rings=4)))
    set_ = lambda x, y, t, z=0.16: [On(p, (x, y, z), turn=t) for p in (stick, balls, glaze)]
    h.variant('v01', [On(pool_(6.6, 5.4, 3), (-1.0, 0.2, 0))] + set_(-1.2, 4.1, 84) + set_(-0.6, 0.2, 80) + set_(-0.2, -3.7, 77))
    board = h.part(('leafWrap', bent(slab([(11.4 * sin(t) * 0.8 * (1 - 0.35 * abs(cos(t)) ** 3), 11.0 * cos(t)) for t in np.linspace(0, TAU, 60, endpoint=False)], 0.3, 0.12, (0.4, 0.8), 0.9, rings=6), lambda x, y, z: (x, y, z + 0.05 * math.cos(x * 2.2) ** 6))))
    grilled = lambda x, y, t: [On(p, (x, y, 0.3), turn=t) for p in (stick, balls, char, glaze)]
    # (Fanned on a leaf, their sticks to one hand.)
    fan = lambda t: grilled(9.4 - 9.7 * sin(math.radians(t)), 9.7 * cos(math.radians(t)) - 0.4, t)
    h.variant('v02', [On(board, turn=-84)] + fan(52) + fan(90) + fan(128))


# ---------- baked sweets ----------

def brownie_piece(w=5.6, d=5.6, t=3.1, seed=1):
    """A square cut from the tin: dark, damp sides with crumbs torn from them, a thin paler crust on top, cracked and lifting."""
    c = chance(seed)
    pts = [(c.uniform(-w * 0.52, w * 0.52), c.uniform(-d * 0.52, d * 0.52)) for _ in range(13)]
    def near(x, y):
        x, y = x + 0.25 * wob(x, y, 0, seed), y + 0.25 * wob(x, y, 5, seed)
        s = sorted(math.hypot(x - a, y - b) for a, b in pts)
        return s[1] - s[0]
    k = 0.45
    sq = rounded([(-w / 2, -d / 2), (w / 2, -d / 2), (w / 2, d / 2), (-w / 2, d / 2)], k, 44)
    crack = lambda x, y: 0.13 * smooth(0.02, 0.5, near(x, y)) + 0.09 * wob(x * 1.1, y * 1.1, 0, seed)
    torn = lambda x, y, z: (lambda n: (x * (1 + n), y * (1 + n), z))(0.022 * wob(x * 1.7, y * 1.7, z * 2.4, seed) + 0.014 * wob(x * 4, y * 4, z * 5, seed)) if 0.15 < z < t - 0.35 else (x, y, z)
    # (Rows down the side for the tear to show on.)
    rows = 7
    ring = lambda f, z, u: [(x * f, y * f, z) for x, y in sq]
    side = spun(rows + 4, 44, lambda i, a: (lambda j, zz, f: torn(sq[j][0] * f, sq[j][1] * f, zz))(round(a / TAU * 44) % 44, *(((t - 0.3), 0.0) if i == 0 else ((t - 0.3), 0.6) if i == 1 else (0.0, 0.6) if i == rows + 3 else (0.0, 0.0) if i == rows + 4 else ((t - 0.3) * (1 - (i - 2) / rows), 0.985 if i in (2, rows + 2) else 1.0))), lambda i, a: (0.75, a / TAU))
    crust = slab([(x * 1.01, y * 1.01) for x, y in sq], 0.42, 0.14, (0.25, 0.75), 0.95, rings=11, top=crack)
    crumbs_ = many(12, lambda i: (lambda j, z: place(blob(c.uniform(0.12, 0.26), i, 0.4, rows=3, seg=5), (sq[j][0] * 1.0, sq[j][1] * 1.0, z)))(c.randrange(44), c.uniform(0.4, t - 0.7)))
    return ('brownieSide', join(side, crumbs_)), ('brownieTop', place(crust, (0, 0, t - 0.42)))


@hero
def brownie(h):
    a, b = h.part(*brownie_piece(seed=2)), h.part(*brownie_piece(seed=7))
    T = 3.1
    ribbon = lambda s: tube([((-2.1 + 4.2 * t) , 1.5 * sin(t * 9.4 + s) * (0.75 + 0.25 * sin(t * 4)), T + 0.12) for t in np.linspace(0, 1, 40)], lambda t: 0.3 + 0.2 * sin(t * 19 + s), 40, 7, flat=0.42)
    swirl_ = h.part(('swirlCheese', ribbon(0.6)))
    loose = h.part(('brownieSide', crumbs(12, 7.4, 0.1, 5, 0.2)))
    # Three on a plate, each its own way round.
    h.variant('v01', [On(a, (-3.7, 1.9, 0), turn=12), On(swirl_, (-3.7, 1.9, 0), turn=12), On(b, (2.9, 2.4, 0), turn=-9), On(swirl_, (2.9, 2.4, 0), turn=-9), On(a, (-0.3, -4.2, 0), turn=-26), On(swirl_, (-0.3, -4.2, 0), turn=-26), On(loose)], [Slot('fruit', (5.6, -3.6, 0), (4.4, 4.0, 1.8))])
    # One big square, warm, ice cream melting on it and chocolate run down.
    big = h.part(*brownie_piece(7.2, 7.2, 3.3, 5))
    ball = h.part(('scoop', scoop(2.4, 3)), ('cream', bent(slab(oval(3.0, 2.7, 36, rough=0.16, seed=3), 0.26, 0.12, side=0.6, rings=3), lambda x, y, z: (x, y, z))))
    pour = h.part(('fudge', join(slab(oval(6.0, 4.9, 50, rough=0.2, seed=8), 0.22, 0.1, side=0.7, rings=4), *[tube([(x, -3.2, 3.45), (x, -3.72, 3.3), (x + 0.05, -3.84, 2.2), (x, -3.86, e)], lambda t: 0.26 + 0.12 * t, 14, 9, flat=0.9) for x, e in ((-2.4, 1.3), (-0.7, 0.5), (1.3, 1.0), (2.6, 1.7))])), )
    cap = h.part(('fudge', slab(oval(3.4, 3.3, 44, rough=0.16, seed=6), 0.24, 0.1, side=0.7, rings=4)))
    h.variant('v02', [On(pour, (0, 0, 0)), On(big, (0, 0, 0.12)), On(cap, (0, -0.1, 3.42)), On(h.part(('swirlCheese', ribbon(2.2))), (0, 0.2, 0.55)), On(ball, (0.3, 0.5, 3.6), group='scoop')], [Slot('fruit', (6.4, -3.4, 0), (4.6, 4.2, 1.8))])
    # The slab as it was cut on its board, one corner piece drawn away.
    board = h.part(('wood', slab(oval(11.0, 8.6, 64, 7), 1.0, 0.32, (0.6, 0.7), 0.8, rings=5)), ('paper', place(slab(rounded([(-8.2, -6.4), (8.0, -6.6), (8.3, 6.3), (-8.0, 6.6)], 0.6, 40), 0.1, 0.04, rings=5, top=lambda x, y: 0.06 * wob(x, y, 0, 2)), (0, 0, 1.0), turn=4)))
    s, g, z = 0.86, 4.98, 1.14
    sp = [(-g, g / 2 + 0.2, a, 0), (0, g / 2 + 0.2, b, 90), (g, g / 2 + 0.2, a, 180), (-g, -g / 2 + 0.1, b, 270), (0, -g / 2 + 0.1, a, 90), (g + 0.9, -g / 2 - 0.9, b, 196)]
    h.variant('v03', [On(board)] + [On(p, (x, y, z), turn=t, scale=s) for x, y, part, t in sp for p in (part, swirl_)], [Slot('fruit', (1.6, 0.2, z + T * s), (4.6, 4.2, 1.7))])


@hero
def bread_pudding(h):
    """Torn bread baked in custard: its corners stand out of it, toasted, the custard set gold between them."""
    c = chance(11)
    def chunk(i, k=1.0):
        w, d, t = c.uniform(2.5, 3.5) * k, c.uniform(2.2, 3.0) * k, c.uniform(1.5, 2.0) * k
        ol = rounded([(-w / 2, -d / 2), (w / 2 * c.uniform(0.8, 1), -d / 2 * c.uniform(0.8, 1.1)), (w / 2, d / 2), (-w / 2 * c.uniform(0.7, 1), d / 2 * c.uniform(0.9, 1.1))], 0.55 * k, 12)
        rough = lambda x, y: 0.09 * wob(x * 2.2, y * 2.2, i, 3)
        return (slab(ol, t, 0.34 * k, (0.35, 0.8), 1.0, rings=2, top=rough), t)
    def bed(spots, z, k=1.0):
        body, crust = [], []
        for i, (x, y) in enumerate(spots):
            p, t = chunk(i, k)
            body.append(place(p, (x, y, z - t * 0.42), turn=c.uniform(0, 360), tip=c.uniform(-20, 20), roll=c.uniform(-20, 20)))
        return join(*body)
    grid_ = lambda a, b, nx, ny, ok=lambda x, y: True: [(x + c.uniform(-0.3, 0.3), y + c.uniform(-0.3, 0.3)) for i in range(nx) for j in range(ny) for x, y in [((i - (nx - 1) / 2) * a + (j % 2 - 0.5) * a * 0.45, (j - (ny - 1) / 2) * b)] if ok(x, y)]
    A, B, H = 10.0, 6.6, 4.4
    box_ = boxy(1, 1, 3.2)
    shape_ = lambda a: 1 / (abs(cos(a) / A) ** 3 + abs(sin(a) / B) ** 3) ** (1 / 3)
    # (An oval dish with a rolled lip and two tab handles.)
    line = [(0, 0), (0.84, 0), (0.93, 0.5), (0.99, H - 0.35), (1.035, H - 0.2), (1.04, H), (1.0, H + 0.08), (0.94, H - 0.1), (0.89, 0.8), (0.8, 0.5), (0, 0.5)]
    tab = lambda s: place(slab(oval(1.5, 2.3, 32, 3), 0.6, 0.26, rings=2), (s * (A + 0.6), 0, H - 0.55))
    dish_ = h.part(('dish', join(lathe(line, seg=72, shape=shape_, smoothly=False), tab(1), tab(-1))))
    set_ = lambda f, z, seed: bent(lathe([(0, z), (0.4 * f, z), (0.75 * f, z), (0.925 * f, z - 0.03), (0.86 * f, z - 0.6), (0, z - 0.6)], 20, 64, shape=shape_), lambda x, y, zz: (x, y, zz + (0.13 * wob(x * 0.8, y * 0.8, 0, seed) if zz > z - 0.1 else 0)))
    inside_ = lambda x, y: (abs(x) / (A * 0.83)) ** 3 + (abs(y) / (B * 0.78)) ** 3 < 1
    top = h.part(('eggFold', set_(0.98, 3.75, 2)), ('puddingBread', bed(grid_(3.1, 2.7, 6, 5, inside_), 3.9)))
    h.variant('v01', [On(dish_), On(top)], [Slot('fruit', (0, 0, 4.1), (15.0, 8.6, 1.6))])
    # A square spooned out on a plate, warm custard round it.
    W, D = 7.6, 6.2
    cut = h.part(('puddingCut', slab(rounded([(-W / 2, -D / 2), (W / 2, -D / 2), (W / 2, D / 2), (-W / 2, D / 2)], 0.6, 56), 3.5, 0.3, side=0.55, rings=5, top=lambda x, y: 0.15 * wob(x * 0.9, y * 0.9, 0, 5))),
                 # (Its cut sides show the bread it is made of, layer over layer.)
                 ('puddingBread', bed(grid_(2.5, 2.1, 3, 3), 3.55, 0.92)), ('breadCut', join(*[place(slab(oval(c.uniform(1.05, 1.45), c.uniform(0.42, 0.56), 12, 4.5, 0.08, i), 0.24, 0.1, (0.1, 0.3), 0.6, rings=1), (x, s * (D / 2 - 0.08), z), tip=90 if s < 0 else -90) for i, (x, z) in enumerate(((-2.4, 0.9), (0.1, 0.8), (2.5, 1.0), (-1.3, 1.95), (1.4, 2.0), (-2.7, 2.7), (0.1, 2.9), (2.7, 2.8))) for s in (-1,)],
                                       *[place(slab(oval(c.uniform(0.95, 1.25), c.uniform(0.42, 0.54), 12, 4.5, 0.08, i + 20), 0.24, 0.1, (0.1, 0.3), 0.6, rings=1), (s * (W / 2 - 0.08), y, z), turn=90 * s, tip=90) for i, (y, z) in enumerate(((-1.7, 0.95), (0.8, 0.85), (-0.5, 1.95), (1.8, 2.0), (-1.7, 2.8), (0.9, 2.85))) for s in (1, -1)])))
    pool_ = h.part(('custard', slab(oval(8.4, 7.0, 56, rough=0.13, seed=6), 0.28, 0.13, side=0.7, rings=5)))
    h.variant('v02', [On(pool_), On(cut, (0, 0.6, 0.14), turn=-24)], [Slot('fruit', (0, 0.6, 3.6), (6.0, 5.2, 1.6), turn=-24)])
    # Two small ones, each in its own dish.
    rib = lambda a: 1 + 0.012 * cos(a * 36)
    r = h.part(('dish', straight(4.5, 4.2, 0.35, 0.4, shape=lambda a: 1 + 0.012 * cos(a * 24), seg=72, r2=4.8)))
    small_ = (lambda s: h.part(('eggFold', level(4.4, 3.6, 0.6, 40, ripple=0.12, seed=s)), ('puddingBread', bed([(1.9 * cos(i * 2.1 + s), 1.9 * sin(i * 2.1 + s)) for i in range(3)] + [(3.0 * cos(i * 1.57 + s * 2), 3.0 * sin(i * 1.57 + s * 2)) for i in range(4)] + [(0, 0)], 3.95, 0.72))))(2)
    sp = ((-5.4, 0.9), (5.3, -0.8))
    h.variant('v03', [On(p, (x, y, 0)) for x, y in sp for p in (r,)] + [On(small_, (x, y, 0), turn=t) for (x, y), t in zip(sp, (0, 140))], [Slot('fruit', (x, y, 4.0), (6.4, 6.4, 1.5)) for x, y in sp])


@hero
def chicken_pudding(h):
    """Tavuk gogsu and its scorched brother kazandibi: a thick white pudding set in a tray, cut in long pieces and rolled up, cinnamon over it."""
    # Rolled: a sheet wound once and a half, its end tucked under; the scorched side out.
    turns, t0, R0 = 1.42, 1.15, 1.0
    L = 8.4
    path = lambda v: (lambda a, r: (r * cos(a), r * sin(a)))(-pi / 2 - TAU * turns * (1 - v), R0 + (t0 * 1.02) * turns * v * 1.0)
    bow = lambda u: 1 - 0.05 * abs(2 * u - 1) ** 6
    sheet = lambda off, th, u0=0.0: thick(8, 64, lambda u, v: (lambda p, q, n: ((u - 0.5) * (L - u0), p[0] * bow(u) + n[0] * off, p[1] * bow(u) + n[1] * off))(path(v), path(min(1, v + 0.01)), (lambda p: (lambda l: (p[0] / l, p[1] / l))(math.hypot(*p) or 1))(path(v))), th, (0.5, 0.6))
    low = lambda p: bent(p, lambda x, y, z: (x, y * 1.12, max(z, -2.32) * 0.92 + 2.14))
    dust = lambda n, r, z, s, w=1.0: (lambda c: many(n, lambda i: (lambda x, a, q: place(blob(0.11 * c.uniform(0.6, 1.5), i, 0.3, rows=3, seg=5, stretch=(1, 1, 0.5)), (x, q * 1.12 * cos(a) * w, z + q * sin(a) * 0.92)))(*(lambda x, a: (x, a, (1 + 1.173 * (turns - (1.5 * pi - a) / TAU)) * bow(x / L + 0.5) + t0 * 0.47))(c.uniform(-r, r), c.gauss(1.72, 0.42)))))(chance(s))
    roll = h.part(('pannacotta', low(sheet(0, t0 * 0.94))))
    spice = h.part(('cinnamon', dust(130, 3.7, 2.14, 4)))
    one = lambda x, y, t: [On(p, (x, y, 0), turn=t, scale=0.84) for p in (roll, spice)]
    h.variant('v01', one(-1.0, 2.6, 24) + one(1.0, -2.6, 24), [Slot('fruit', (7.2, 0.2, 0), (4.6, 4.2, 1.8))])
    # Folded: a flat piece scorched brown on top, turned over on itself, its white side showing in the fold.
    W, D, T = 9.4, 5.2, 1.5
    body = lambda s: slab(oval(W / 2, D / 2, 60, 7), T, 0.42, (0.4, 0.5), 0.55, rings=6, top=lambda x, y: 0.09 * wob(x * 0.7, y * 0.7, 0, s))
    top = place(slab(oval(W / 2 - 0.22, D / 2 - 0.22, 60, 7), 0.16, 0.07, side=0.9, rings=9, uv=lambda x, y, z, u: 0.3 + 0.7 * min(1, max(0, 0.45 + 0.5 * wob(x * 0.7, y * 0.7, 0, 6))), top=lambda x, y: 0.09 * wob(x * 0.7, y * 0.7, 0, 3)), (0, 0, T - 0.05))
    piece = h.part(('pannacotta', body(3)), ('scorch', top))
    flat_ = h.part(('cinnamon', (lambda c: many(46, lambda i: place(blob(0.09 * c.uniform(0.6, 1.5), i, 0.3, rows=3, seg=5, stretch=(1, 1, 0.5)), (c.uniform(-3.9, 3.9), c.gauss(0, 0.9), T + 0.14))))(chance(3))))
    h.variant('v02', [On(piece, (-0.6, 3.1, 0), turn=14), On(flat_, (-0.6, 3.1, 0), turn=14), On(piece, (0.6, -2.9, 0), turn=9), On(flat_, (0.6, -2.9, 0), turn=9)], [Slot('fruit', (7.6, 0.4, 0), (4.4, 4.0, 1.8))])


@hero
def mince_pie(h):
    """Small deep pies: a fluted crust, a star for a lid with the dark sticky mincemeat shining between its points, sugar sifted over."""
    fl = fluted(18, 0.03)
    r, H = 3.5, 2.7
    case = lathe([(0, 0), (2.4, 0), (2.62, 0.2), (r - 0.06, H - 0.3), (r + 0.16, H), (r + 0.02, H + 0.2), (r - 0.34, H + 0.06), (r - 0.5, H - 0.45), (0, H - 0.7)], 26, 72, shape=fl, smoothly=False)
    c = chance(2)
    lumps = lambda n, rr, z, s: (lambda q: many(n, lambda i: (lambda f, a: place(blob(q.uniform(0.28, 0.46), i, 0.16, rows=5, seg=8, stretch=(1, 0.8, 0.7)), (rr * f * cos(a), rr * f * sin(a), z), turn=i * 47))(math.sqrt((i + 0.5) / n), i * 2.4)))(chance(s))
    fill_ = join(level(r - 0.42, H - 0.28, 0.4, 40, dome=0.22, ripple=0.1, seed=3), lumps(20, r - 0.9, H - 0.12, 4))
    bits = lumps(9, r - 0.8, H - 0.02, 9)
    star = [((3.0 if i % 2 == 0 else 1.42) * sin(i * pi / 5), (3.0 if i % 2 == 0 else 1.42) * cos(i * pi / 5)) for i in range(10)]
    lid = place(slab(rounded(star, [0.4, 0.3] * 5, 70), 0.5, 0.2, (0.35, 0.75), 0.95, rings=5, top=lambda x, y: 0.25 * (1 - (math.hypot(x, y) / 3.1) ** 2) + 0.05 * wob(x * 1.6, y * 1.6, 0, 2), bottom=lambda x, y: 0.2 * (1 - (math.hypot(x, y) / 3.1) ** 2)), (0, 0, H - 0.02))
    sugar = lambda s: (lambda q: many(44, lambda i: (lambda f, a: place(blob(0.08 * q.uniform(0.6, 1.5), i, 0.2, rows=3, seg=5, stretch=(1, 1, 0.5)), (2.1 * f * cos(a), 2.1 * f * sin(a), H + 0.51 + 0.25 * (1 - (2.1 * f / 3.1) ** 2))))(math.sqrt((i + 0.5) / 44) * 0.72 if i % 3 else 0.6 * math.sqrt((i + 0.5) / 44), i * 2.4 + q.uniform(-0.3, 0.3))))(chance(s))
    pie = h.part(('pastry', case), ('mincemeat', fill_), ('bitIn', bits), ('pastryTop', lid), ('salt', sugar(3)))
    # One cut through, its filling to the camera: everything behind the cut kept, a flat face closing it.
    keep = lambda p: bent(p, lambda x, y, z: (x, max(y, -0.02 + 0.0 * x), z))
    def halfed(p):
        return bent(p, lambda x, y, z: (x, y if y > 0 else y * 0.004, z))
    prof = [(-2.35, 0.55), (2.35, 0.55), (3.0, H - 0.5), (2.6, H - 0.2), (0, H), (-2.6, H - 0.2), (-3.0, H - 0.5)]
    crustface = place(slab(rounded([(-2.62, 0), (2.62, 0), (r - 0.05, H - 0.25), (r - 0.5, H - 0.05), (-(r - 0.5), H - 0.05), (-(r - 0.05), H - 0.25)], [0.2, 0.2, 0.2, 0.15, 0.15, 0.2], 50), 0.16, 0.05, (0.2, 0.25), 0.3, rings=3), (0, 0.0, 0), tip=90)
    meatface = place(slab(rounded(prof, [0.4, 0.4, 0.3, 0.5, 0.8, 0.5, 0.3], 50), 0.22, 0.08, side=0.6, rings=6, top=lambda x, y: 0.1 * wob(x * 2.4, y * 2.4, 0, 3)), (0, -0.05, 0), tip=90)
    q = chance(8)
    inface = many(13, lambda i: (lambda f, a: place(blob(q.uniform(0.2, 0.36), i, 0.15, rows=4, seg=8, stretch=(1, 0.4, 0.85)), (2.3 * f * cos(a), -0.26, 1.55 + 0.8 * f * sin(a)), turn=0))(math.sqrt((i + 0.5) / 13), i * 2.4))
    cut_ = h.part(('pastry', halfed(case)), ('pieCut', crustface), ('mincemeat', join(halfed(fill_), meatface)), ('bitIn', inface), ('pastryTop', halfed(lid)))
    whole = lambda x, y, t: On(pie, (x, y, 0), turn=t)
    h.variant('v01', [whole(-4.4, 1.5, 10), whole(3.4, 3.2, 40), On(cut_, (1.6, -2.6, 0), turn=6), On(h.part(('pastryTop', crumbs(9, 3.0, 0.1, 4, 0.16))), (-2.4, -4.6, 0))])
    h.variant('v02', [whole(-5.0, 2.4, 8), whole(2.6, 3.4, 30), whole(-1.2, -3.6, 52), whole(6.2, -2.7, 16)])


if __name__ == '__main__':
    run()
