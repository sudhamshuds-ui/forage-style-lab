"""
The final round, recognition and vessels (G7, G8, G9, G11): dishes rebuilt to their telling cues
(docs/forage-specs/reference-cards.md), each in one vessel of its own, no wok, no paper cone, no cubes.
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_kit import *
from heroes_final_b import rolled, marks, rice_bed, SESAME
HEROES.clear()  # (theirs are built by their own file)

P = lambda x, y, z, w=6.0, d=None, turn=0, name='pour': Slot(name, (x, y, z), (w, d or w, 1), turn=turn)
grainy_ = lambda s, k=0.07: (lambda x, y: k * abs(sin(x * 8.3 + s) * sin(y * 9.1 + 1.3 * s)) + 0.04 * wob(x * 2, y * 2, 0, s))
PLATE = [(0, 0), (5, 0), (7.6, 0.4), (10.8, 1.5), (11.2, 1.75), (10.8, 1.85), (7.6, 0.85), (5, 0.6), (0, 0.6)]
COUPE = [(0, 0), (5, 0), (6.4, 0.9), (8.8, 2.6), (11.2, 3.2), (11.4, 3.45), (11.1, 3.5), (8.6, 3.1), (6.8, 1.6), (4, 0.8), (0, 0.8)]


# ---------- pastry ----------

def horned(L=14.5, W=5.4, H=4.5, curve=5.6, steps=7, seed=1, lo=-1e9, hi=1e9):
    """A croissant: one long triangle of dough rolled up, so fat steps rise to the middle, each with its edge; its horns drawn in and forward."""
    path = [((2 * t - 1) * L / 2 * (1 - 0.1 * (2 * t - 1) ** 2), -curve * (abs(2 * t - 1) ** 1.9) + curve * 0.42, H * 0.47) for t in np.linspace(0, 1, 17)]
    def r(t):
        q = abs(2 * t - 1)
        k = (1 - q) * (steps / 2 + 0.5)
        f = k - math.floor(k)
        env = max(0.0, 1 - q ** 1.55) ** 0.8
        # Each wrap swells to its edge, then drops to the one under it.
        return W / 2 * (0.17 + 0.83 * env) * (0.9 + 0.13 * f ** 0.6)
    leafy = lambda t, a: 1 + 0.014 * sin(t * 150 + a * 2) + 0.02 * wob(t * 12, cos(a) * 2, sin(a) * 2, seed)
    body = tube(path, r, 46, 10, flat=H / W, ends=0.5, section=leafy, uv=lambda t, a: (lambda q: 0.62 + 0.38 * (q - math.floor(q)) ** 1.5)((1 - abs(2 * t - 1)) * (steps / 2 + 0.5)))
    return pressed(body, max(lo, 0.3), hi, 0.05)


@hero
def croissant(h):
    up = h.part(('pastry', horned()))
    low = h.part(('pastry', horned(hi=1.75)))
    face = h.part(('pastryCut', place(bent(slab(oval(5.2, 1.9, 36, 2.2), 0.24, 0.1, (0.3, 0.5), 0.6, rings=5), lambda x, y, z: (x, y + 2.1 - 0.085 * x * x, z)), (0, 0, 1.66))))
    top = h.part(('pastry', place(horned(lo=1.75), (0, 0, -1.72))))
    h.variant('v01', [On(low), On(face), On(top, (0, 0, 7), group='top')], [Slot('stack', (-2.5, 1.5, 1.8), (4.8, 4.4, 1)), Slot('stack', (2.5, 1.5, 1.8), (4.8, 4.4, 1))])
    # A Danish: a square of layered dough, its border folded up in a twist, custard baked in the middle.
    sq = lambda k, s: rounded([(-4.7 * k, -4.7 * k), (4.7 * k, -4.7 * k), (4.7 * k, 4.7 * k), (-4.7 * k, 4.7 * k)], 0.5, 28)
    c = chance(5)
    floor_ = join(*[place(slab([(x * (1 + 0.012 * sin(i * 1.7 + j)), y * (1 + 0.012 * cos(i * 1.3 + j))) for j, (x, y) in enumerate(sq(1 - 0.012 * (i % 2), i))], 0.2, 0.07, (0.5, 0.6), 0.95 if i % 2 else 0.6, rings=1), (0, 0, 0.17 * i)) for i in range(5)])
    def border(i):
        L = 9.5
        layers_ = []
        for k in range(5):
            w = 1.85 - 0.1 * k
            o = rounded([(-L / 2, -w / 2), (L / 2, -w / 2), (L / 2 - 0.3, w / 2), (-L / 2 + 0.3, w / 2)], 0.3, 26)
            lift = lambda x, y, k=k: 0.16 * sin(x * 1.05 + i) * (0.4 + 0.15 * k)
            layers_.append(place(slab(o, 0.24, 0.08, (0.75, 0.9), 1.0 if k % 2 else 0.6, rings=1, top=lift, bottom=lift), (0, 0.06 * k, 0.8 + 0.2 * k)))
        return place(join(*layers_), (0, 0, 0), turn=0)
    sides_ = join(*[place(bent(border(i), lambda x, y, z: (x, y - 3.85, z)), (0, 0, 0.06 * (i % 2)), turn=i * 90) for i in range(4)])
    tart = h.part(('pastry', join(floor_, sides_)), ('custard', place(slab(oval(3.1, 3.1, 28, 4), 0.75, 0.3, (0.3, 0.6), 0.6, rings=6, top=lambda x, y: 0.12 * wob(x, y, 0, 2)), (0, 0, 0.75))))
    h.variant('v02', [On(tart)], [Slot('fruit', (0, 0, 1.75), (6.6, 5.6, 1.8)), P(0, 0, 2, 8.4, 6.0, 64, 'icing')], turn=20)
    # The pinwheel: a square cut from its corners, every other point folded to the middle.
    blade = [(0.0, 0.0), (1.2, -0.5), (4.7, -0.3), (4.5, 1.5), (2.6, 2.7), (0.6, 1.2)]
    bl = join(*[place(slab([(x * (1 - 0.02 * k), y * (1 - 0.03 * k)) for x, y in rounded(blade, 0.35, 20)], 0.26, 0.09, (0.75, 0.9), 1.0 if k % 2 else 0.6, rings=2, top=lambda x, y: 0.75 * math.exp(-((y - 1.1) / 0.8) ** 2) * smooth(0, 1.6, x), bottom=lambda x, y: 0.75 * math.exp(-((y - 1.1) / 0.8) ** 2) * smooth(0, 1.6, x) * (1 if k else 0)), (0, 0, 0.62 + 0.2 * k)) for k in range(4)])
    base = join(*[place(slab([(x * 0.9 * (1 - 0.015 * (k % 2)), y * 0.9) for x, y in sq(1, k)], 0.2, 0.07, (0.5, 0.6), 0.95 if k % 2 else 0.6, rings=1), (0, 0, 0.22 * k)) for k in range(2)])
    wheel = h.part(('pastry', join(base, *[place(bl, turn=i * 90) for i in range(4)])), ('custard', place(slab(oval(1.75, count=32), 0.6, 0.25, side=0.6, rings=4), (0, 0, 1.35))))
    h.variant('v03', [On(wheel, (-4.9, 0.4, 0), turn=12), On(wheel, (4.9, -0.2, 0), turn=40)], [s for x, y in ((-4.9, 0.4), (4.9, -0.2)) for s in (Slot('fruit', (x, y, 1.95), (4.2, 3.8, 1.6)), P(x, y, 2, 6.2, 4.0, 64, 'icing'))])


@hero
def samosa(h):
    # A fat little pyramid: three bulging faces, its seam crimped, the pastry blistered.
    k3 = lambda a: 1 / max(cos(((a + pi / 2) % (TAU / 3)) - pi / 3), 0.5)
    tri = lambda a: 0.78 * (0.55 * k3(a) + 0.45 * 1.18)
    prof = [(0, 5.7), (0.32, 5.55), (0.9, 4.95), (1.9, 3.75), (2.95, 2.3), (3.6, 1.0), (3.55, 0.3), (3.0, 0.02), (0, 0)]
    blister = lambda s: (lambda x, y, z: 0.1 * wob(x * 1.5, y * 1.5, z * 1.5, s) + 0.1 * abs(wob(x * 3.8, y * 3.8, z * 3.8, s + 2)) if z > 0.2 else 0)
    def seam(a0):
        pts = []
        line = soft(prof[:7], 12)
        for r, z in line[1:]:
            pts.append((r * tri(a0) * cos(a0) * 1.02, r * tri(a0) * sin(a0) * 1.02, z))
        return join(*[place(blob(0.34, i, 0.1, rows=4, seg=7, stretch=(0.8, 1.2, 0.8)), p, turn=math.degrees(a0) + 40) for i, p in enumerate(pts[1:-1])])
    body = lambda s: join(lathe(prof, 34, 54, shape=tri, bump=blister(s)), seam(-pi / 2))
    a, b = h.part(('pastry', body(1))), h.part(('pastry', body(5)))
    # Broken open at the front: the filling bulging out of it.
    def opened(s):
        p, f, u = lathe(prof, 34, 54, shape=tri, bump=blister(s))
        out = []
        for x, y, z in p:
            lim = -0.5 + 0.22 * sin(x * 3.1 + z) + 0.16 * z
            out.append((x, lim + (y - lim) * 0.04 if y < lim else y, z))
        return out, f, u
    inside_ = bent(blob(1, 4, 0.09, 1.3, rows=16, seg=26, stretch=(2.35, 1.25, 1.75), uv=lambda x, y, z: 0.7 if y < -0.25 else 0.2), lambda x, y, z: (x * (1 - 0.22 * (z + 1.75) / 3.5), y - 0.45, max(0.08, z + 1.85)))
    broken = h.part(('pastry', opened(3)), ('fill', inside_))
    dip = h.part(*cup(2.6, 1.9))
    h.variant('v01', [On(a, (-5.0, 1.6, 0), turn=14), On(b, (0.6, 3.0, 0), turn=-30), On(broken, (4.6, -1.0, 0), turn=-8), On(dip, (-2.4, -4.4, 0))], [Slot('tuft', (7.4, 4.0, 0), (4.4, 4.2, 1.2))])
    h.variant('v02', [On(a, (-3.4, 1.8, 0), turn=10), On(broken, (3.2, 0.2, 0), turn=-10), On(dip, (-2.0, -4.6, 0))], [Slot('tuft', (6.6, 4.6, 0), (4.0, 3.8, 1.2))])


@hero
def onigiri(h):
    grain = grainy_(1, 0.08)
    tri = rounded([(0, 4.4), (-4.1, -2.9), (4.1, -2.9)], [2.5, 2.3, 2.3], 64)
    rice = slab(tri, 3.3, 1.25, (0.4, 0.6), 0.8, rings=11, top=lambda x, y: grain(x, y) + 0.22 * (1 - (x * x + y * y) / 18), bottom=lambda x, y: -grain(x, y) - 0.22 * (1 - (x * x + y * y) / 18))
    up = lambda p: place(p, (0, 1.65, 2.9), tip=90)
    # The seaweed: one strip, up the front, under, up the back, following the rice.
    def strip():
        w = 1.75
        def at(u, v):
            x = (v - 0.5) * 2 * w
            s = u * 8.2 - 4.1
            zt = 0.22 * (1 - x * x / 18)
            if abs(s) <= 1.2:
                return (x, -s * 1.5, 0.015)
            q = abs(s) - 1.2
            z = min(q, 2.95)
            y = 1.8 * smooth(-0.6, 0.9, z) + 0.12 + zt * smooth(0, 1.5, z) if z > 0.02 else 1.1
            return (x, -math.copysign(max(y, 1.1), s), z + 0.015)
        return thick(44, 6, at, 0.09, (1, 1))
    ses = lambda seed: many(14, lambda i: (lambda x, z: place(blob(0.12, 1, 0, rows=3, seg=5, stretch=(0.7, 1.3, 0.5)), (x, -0.22 - 0.02 * i % 0.04, z), tip=90, turn=i * 47))(1.5 * sin(i * 2.4 + seed) * (0.4 + 0.05 * i), 4.4 + 1.1 * cos(i * 1.9 + seed)))
    one = h.part(('grains', up(rice)), ('noriDark', strip()), ('sesame', ses(0)))
    two = h.part(('grains', up(rice)), ('noriDark', strip()), ('paprika', ses(2)))
    # One cut down its face: what is in the middle of it, flush with the rice.
    half = slab(tri, 1.9, 0.8, (0.4, 0.6), 0.8, rings=11, top=lambda x, y: grain(x, y) * 0.8, bottom=lambda x, y: -grain(x, y) - 0.2)
    heart = slab(oval(1.75, 1.35, 34, 2.2), 0.9, 0.3, side=0.2, rings=6, uv=lambda x, y, z, u: 0.7 if z > 0.6 else 0.2, top=lambda x, y: 0.1 * wob(x * 2, y * 2, 0, 3))
    band = lambda: thick(30, 5, lambda u, v: (lambda x, s: (x, 0.95 - s * 0.95, 0.015) if abs(s) <= 1.0 else (x, 0.95 - math.copysign(1.0 + 0.3 * smooth(0, 1.2, abs(s) - 1), s), min(abs(s) - 1.0, 2.0)))((v - 0.5) * 3.3, u * 6.0 - 3.0), 0.09, (1, 1))
    cut_ = h.part(('grains', place(half, (0, 1.9, 2.9), tip=90)), ('noriDark', band()), ('fill', place(heart, (0, 0.62, 3.35), tip=90)))
    soy = h.part(('dish', vessel(2.3, 1.3, 0.28, 0.3, foot=1.6, round_=0.6, seg=34)), ('gravy', level(1.98, 0.95, 0.4, 30)))
    side = lambda x, y: [Slot('side', (x, y, 0), (4.8, 4.2, 1.5))]
    h.variant('v01', [On(one, (-6.2, 1.4, 0), turn=10), On(cut_, (0.6, -0.4, 0), turn=2), On(two, (7.0, 1.4, 0), turn=-12), On(soy, (3.4, -5.4, 0))], side(-4.4, -4.8))
    h.variant('v02', [On(one, (-3.9, 1.2, 0), turn=10), On(cut_, (3.6, -0.4, 0), turn=-8), On(soy, (0.4, -5.0, 0))], side(-6.4, -4.4))


def condiments(h, x, y, z=0.0):
    """What comes with raw fish: wasabi, pink ginger, soy in its dish."""
    c = chance(4)
    was = bent(lathe([(0, 1.0), (0.5, 0.9), (0.95, 0.4), (1.0, 0.05), (0, 0)], 10, 18), lambda a, b, d: (a + 0.2 * d, b, d + 0.06 * wob(a * 4, b * 4, d, 2)))
    gin = join(*[place(thick(5, 7, lambda u, v: ((v - 0.5) * 1.7, (u - 0.5) * 1.3 + 0.2 * sin(v * 8), 0.3 + 0.22 * sin(v * 9 + i) + 0.25 * u), 0.07, (0.5, 0.5)), (0.5 * cos(i * 2.2), 0.4 * sin(i * 2.2), 0.08 + 0.1 * i), turn=i * 66) for i in range(5)])
    part = h.part(('wasabi', was), ('ginger', place(gin, (2.6, -0.2, 0))))
    soy = h.part(('dish', vessel(2.1, 1.3, 0.26, 0.3, foot=1.4, round_=0.6, seg=32)), ('gravy', level(1.8, 0.95, 0.4, 28)))
    return [On(part, (x, y, z)), On(soy, (x + 6.2, y - 0.1, z))]


def shiso(h):
    leaf = lambda i: place(thick(9, 8, lambda u, v: (lambda s, w: (s * w, u * 4.4, 0.14 + 0.6 * u * u * 0.4 + 0.22 * s * s))((v - 0.5) * 2, 1.75 * sin(pi * min(1, 0.06 + 0.94 * u)) ** 0.7 * (1 + 0.06 * sin(u * 40))), 0.07, (0.4, 0.7)), turn=i)
    return h.part(('greens', join(leaf(-16), place(leaf(22), (0.7, 0.1, 0.12)))))


def radish(h, r=2.6, seed=2):
    c = chance(seed)
    return h.part(('slawPale', join(place(heap(r, 1.0, seed, 0.2, 22, 6)), *[(lambda a, f: place(tube([(-1.5, 0, 0), (0, 0.3, 0.22), (1.5, 0, 0)], 0.085, 8, 5), (r * 0.8 * f * cos(a), r * 0.8 * f * sin(a), 1.1 - 0.8 * f * f + 0.1), turn=c.uniform(0, 180), tip=c.uniform(-14, 14)))(i * 2.4, math.sqrt((i + 0.5) / 34)) for i in range(34)])))


@hero
def sashimi(h):
    slab_ = h.part(('stone', slab(oval(13.0, 6.4, 64, 8), 1.1, 0.35, (0.6, 0.7), 0.85, rings=6, top=lambda x, y: -0.16 * smooth(1.0, 0.8, max(abs(x) / 13, abs(y) / 6.4)))))
    bed, leaf = radish(h), shiso(h)
    Z = 0.96
    h.variant('v01', [On(slab_), On(bed, (-9.0, 2.0, Z)), On(leaf, (-6.6, 0.6, Z), turn=-60)] + condiments(h, 4.8, -4.0, Z), [Slot('fish', (-0.4, 0.9, Z), (12.6, 5.6, 1.3)), Slot('garnish', (8.8, 2.4, Z), (5.4, 4.0, 1.4)), Slot('leaf', (9.2, 2.4, Z), (4, 3.6, 1.2))], turn=4)
    round_ = h.part(('slateDish', lathe([(0, 0), (6, 0), (8.2, 0.3), (11.2, 1.1), (11.5, 1.35), (11.1, 1.45), (8.2, 0.8), (6, 0.6), (0, 0.6)], 22, 60)))
    h.variant('v02', [On(round_), On(bed, (0, 4.6, 0.6), scale=1.2), On(leaf, (-2.6, 3.4, 0.6), turn=-30), On(leaf, (3.4, 3.2, 0.6), turn=-100)] + condiments(h, -5.0, -5.0, 0.62), [Slot('fish', (-0.2, -0.4, 0.62), (13.4, 5.8, 1.3)), Slot('garnish', (5.8, 3.6, 0.62), (5, 4, 1.4)), Slot('leaf', (-6.4, 3.2, 0.62), (4, 3.6, 1.2))])


@hero
def sushi_roll(h):
    wav = lambda a: 1 + 0.018 * cos(a * 3 + 1)
    def piece(r, t, core):
        rice = slab(oval(r - 0.1, count=44), t - 0.05, 0.16, (0.4, 0.6), 0.8, rings=9, top=grainy_(1, 0.08))
        band = hoop_of([(r - 0.14, 0.04), (r, 0.0), (r + 0.03, t * 0.5), (r, t), (r - 0.14, t - 0.04), (r - 0.14, t * 0.5)], 48, wav, 1.0)
        fill_ = place(slab(oval(core, count=26), 0.7, 0.16, side=0.2, rings=4, uv=lambda x, y, z, u: 0.7 if z > 0.45 else 0.2, top=lambda x, y: 0.07 * wob(x * 3, y * 3, 0, 2)), (0, 0, t - 0.56))
        return h.part(('noriDark', band), ('riceCut', rice), ('fill', fill_))
    maki, big = piece(2.0, 2.5, 0.98), piece(2.65, 2.2, 1.55)
    ses = h.part(('sesame', many(9, lambda i: place(blob(0.11, 1, 0, rows=3, seg=5, stretch=(0.7, 1.3, 0.5)), (1.45 * cos(i * 0.7), 1.45 * sin(i * 0.7), 0.04), turn=i * 47))))
    def laid(spots, part, t, leaning=()):
        out = [On(part, (x, y, 0), turn=(x * 50) % 360) for x, y in spots] + [On(ses, (x, y, t + 0.02)) for x, y in spots]
        for x, y, turn in leaning:
            m = Matrix.Translation((x, y, 1.95)) @ Matrix.Rotation(math.radians(turn), 4, 'Z') @ Matrix.Rotation(math.radians(77), 4, 'X') @ Matrix.Translation((0, 0, -t / 2))
            out.append(On(part, tuple(m.translation), turn=turn, tip=77))
        return out
    h.variant('v01', laid([(-6.4, 2.2), (-2.2, 1.7), (2.1, 2.3), (6.3, 1.7)], maki, 2.5, [(-5.2, -2.7, 12), (-0.6, -2.6, -4)]) + condiments(h, 3.4, -3.6))
    h.variant('v02', laid([(-5.9, 1.8), (0, 2.3), (5.9, 1.8)], big, 2.2, [(-4.2, -3.4, 8)]) + condiments(h, 0.6, -4.0))
    block = h.part(('grains', slab(rounded([(-1.4, -2.9), (1.4, -2.9), (1.4, 2.9), (-1.4, 2.9)], 0.95, 44), 2.0, 0.75, (0.4, 0.6), 0.8, rings=8, top=lambda x, y: 0.3 * (1 - (x / 1.5) ** 2) - 0.1 * (y / 2.9) ** 2 + grainy_(6, 0.06)(x, y))))
    belt = h.part(('noriDark', thick(4, 30, lambda u, v: (lambda a: (1.72 * cos(a), (u - 0.5) * 0.9, 1.42 + 1.62 * sin(a)))(pi * 1.1 * v - 0.16), 0.1, (1, 1))))
    sp = [(-5.4, 1.0, 12), (-0.6, 0.8, 9), (4.2, 0.8, 6)]
    h.variant('v03', [On(block, (x, y, 0), turn=t) for x, y, t in sp] + condiments(h, 1.4, -4.8), [Slot('over', (x, y, 2.0), (3.4, 7.2, 1.7), turn=t) for x, y, t in sp])


# ---------- bowls and plates ----------

@hero
def katsu(h):
    crumb_ = lambda s: (lambda x, y: 0.09 * wob(x * 3.4, y * 3.4, 0, s) + 0.16 * abs(wob(x * 1.2, y * 1.2, 0, s + 2)) + 0.07 * abs(wob(x * 6, y * 6, 0, s + 1)))
    def strip(i, n=7):
        x0, w = (i - (n - 1) / 2) * 1.95, 1.72
        hh = 3.2 * math.sqrt(max(0.2, 1 - (x0 / 8.0) ** 2))
        o = rounded([(-w / 2, -hh), (w / 2, -hh), (w / 2, hh), (-w / 2, hh)], 0.35, 30)
        inner = place(slab(rounded([(-hh * 0.92, -0.58), (hh * 0.92, -0.58), (hh * 0.92, 0.58), (-hh * 0.92, 0.58)], 0.4, 32), w * 1.04, 0.06, (0.3, 0.5), 0.6, rings=3, top=lambda x, y: 0.03 * wob(x * 4, y * 4, 0, i)), (-w * 0.52, 0, 0.92), tip=90, turn=90)
        return h.part(('crumbs', slab(o, 1.85, 0.4, (0.85, 0.9), 0.95, rings=5, top=crumb_(i + 3))), ('inner', inner)), x0
    strips = [strip(i) for i in range(7)]
    def sliced(x, y, t, z, lean=16):
        m = Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(t), 4, 'Z')
        return [On(p, tuple(m @ Vector((x0, 0, 0.35 * cos(x0 / 5)))), turn=t, roll=-lean, group='cutlet') for p, x0 in strips]
    Z = 5.4
    bowl_ = h.part(('dish', bowl(10.2, 6.4, 5.0)))
    bed = h.part(('grains', rice_bed(9.2, Z, 0.8)))
    h.variant('v01', [On(bowl_), On(bed)] + sliced(0.6, -1.6, -8, Z + 0.9), [Slot('slaw', (-1.0, 4.4, Z + 0.3), (11.0, 4.6, 2.2)), Slot('pour', (0.6, -1.6, 9), (3.6, 12.0, 1), turn=82)])
    wide = h.part(('dish', lathe(COUPE, 26, 60)), ('curry', level(8.5, 2.5, 0.6, ripple=0.1)))
    dome = h.part(('grains', lathe([(0, 3.2), (2.0, 3.05), (3.7, 2.2), (4.8, 0.9), (5.0, 0.1), (0, 0)], 26, 44, bump=lambda x, y, z: 0.07 * abs(sin(x * 8.1 + 4) * sin(y * 9.3 + 8)))))
    h.variant('v02', [On(wide), On(dome, (-4.0, 2.2, 1.8))] + sliced(2.4, -1.4, 12, 2.6, 14), [Slot('slaw', (4.4, 4.4, 2.3), (6.4, 4.2, 1.8)), Slot('pour', (2.4, -1.4, 9), (3.4, 11.6, 1), turn=102)])


@hero
def pad_thai(h):
    ribbon = lambda r, z, n, s, hh: noodles(r, z, n, 0.34, s, flat=0.34, n=24, heaped=hh)
    nuts = h.part(('granola', crumbs(22, 4.6, 0, 4, 0.2, 1.3)))
    sprout = lambda n, seed: h.part(('slawPale', join(*[(lambda a: place(tube([(-1.4, 0, 0), (0, 0.2, 0.24), (1.4, 0, 0)], 0.12, 8, 5), (1.2 * cos(i * 2.4) * math.sqrt(i / n), 1.0 * sin(i * 2.4) * math.sqrt(i / n), 0.16 + 0.09 * (n - i) * 0.5), turn=i * 53))(i) for i in range(n)])))
    over = lambda z, k=1.0: [Slot('protein', (-1.0 * k, 1.2 * k, z), (9.4 * k, 4.8 * k, 1.6), turn=-14), Slot('veg', (0.8 * k, -2.2 * k, z - 0.3), (9.6 * k, 6.4 * k, 1.4)), Slot('egg', (2.2 * k, 1.4 * k, z), (6 * k, 5 * k, 1)), Slot('lime', (5.6 * k, -3.2 * k, z - 0.9), (3.6, 3.6, 2.2))]
    wide = h.part(('dish', lathe(COUPE, 26, 56)))
    bed = h.part(('noodles2', join(heap(6.9, 2.1, 4, 0.18, 40, 9), ribbon(7.2, 0.6, 28, 3, 2.1))))
    h.variant('v01', [On(wide), On(bed, (0, 0, 1.0)), On(nuts, (0.4, -0.8, 3.0)), On(sprout(16, 2), (-5.4, -2.6, 2.6))], over(3.9))
    deep = h.part(('stone', bowl(9.6, 5.8, 4.8, 0.6)))
    h.variant('v02', [On(deep), On(bed, (0, 0, 3.2), scale=(1.1, 1.1, 1)), On(nuts, (0.4, -0.8, 5.2)), On(sprout(16, 2), (-5.2, -2.2, 4.6))], over(6.1))


@hero
def fried_rice(h):
    c = chance(3)
    def dome_(r, hh, s):
        g = lambda x, y, z: 0.07 * abs(sin(x * 8.1 + s) * sin(y * 9.3 + 2 * s)) + 0.07 * wob(x, y, z, s)
        grains = many(70, lambda i: (lambda f, a: place(tube([(-0.36, 0, 0), (0.36, 0, 0)], 0.13, 3, 5), (r * f * cos(a), r * f * sin(a), hh * (1 - f ** 2.2) + 0.08), turn=c.uniform(0, 180), tip=c.uniform(-20, 20)))(math.sqrt((i + 0.5) / 70) * 0.93, i * 2.4))
        return h.part(('yellowRice', join(lathe([(0, hh), (r * 0.4, hh * 0.93), (r * 0.75, hh * 0.6), (r * 0.96, hh * 0.2), (r, 0.1), (r * 0.8, 0), (0, 0)], 26, 46, bump=g), grains)), ('eggBits', many(26, lambda i: (lambda f, a: place(blob(c.uniform(0.28, 0.5), i, 0.35, rows=4, seg=7, stretch=(1.2, 1, 0.6)), (r * f * cos(a), r * f * sin(a), hh * (1 - f ** 2.2) + 0.1)))(math.sqrt((i + 0.5) / 26) * 0.9, i * 2.4 + 1))))
    egg = h.part(*fried(3.2, 2))
    d = dome_(7.2, 2.9, 2)
    over = lambda z: [Slot('veg', (0, 0, z), (12.4, 11.6, 1)), Slot('protein', (-3.4, 2.2, z), (4.8, 7.0, 2), turn=70)]
    h.variant('v01', [On(h.part(('dish', lathe(PLATE, 22, 56)))), On(d, (0, 0, 0.58)), On(egg, (0.6, -0.2, 9), group='egg')], over(3.4))
    h.variant('v02', [On(h.part(('stone', bowl(9.2, 5.4, 4.6, 0.55)))), On(d, (0, 0, 3.6), scale=(1.12, 1.12, 0.8)), On(egg, (0.6, -0.2, 11), group='egg')], over(6))


@hero
def curry_rice(h):
    plate_ = h.part(('dish', lathe([(0, 0), (6, 0), (7.6, 0.5), (10.6, 2.4), (12.0, 2.9), (12.1, 3.2), (11.7, 3.25), (10.2, 2.9), (7.4, 1.2), (5, 0.8), (0, 0.8)], 26, 60)))
    saucy = lambda r, z, s=1: h.part(('curry', level(r, z, 0.6, dome=0.25, ripple=0.16, seed=s)))
    dome = h.part(('grains', lathe([(0, 3.3), (2.2, 3.1), (4.1, 2.2), (5.3, 0.9), (5.5, 0.1), (4, 0), (0, 0)], 26, 46, bump=lambda x, y, z: 0.07 * abs(sin(x * 8.1 + 3) * sin(y * 9.3 + 6)))), ('sesame', SESAME(1.6, 3.22, 14, 0.1)))
    h.variant('v01', [On(plate_), On(saucy(9.6, 2.2)), On(dome, (-4.4, 2.0, 1.4), turn=20)], [Slot('pieces', (2.8, -1.6, 2.4), (11.4, 10.4, 1)), P(4.4, -2.6, 3, 1.2, 8, 60)])
    deep = h.part(('stone', bowl(9.8, 5.8, 4.8)))
    h.variant('v02', [On(deep), On(saucy(8.9, 4.6, 3)), On(dome, (-3.4, 2.4, 3.6), scale=(0.9, 0.9, 0.9))], [Slot('pieces', (2.0, -1.8, 4.8), (10.6, 9.6, 1)), P(3.4, -3.0, 5, 1.0, 7, 60)])


@hero
def ratatouille(h):
    # Thin rounds standing on their edges, each leaning on the last, ring inside ring: a flat white dish.
    lean = 52
    def ring_of(n, R, z, size, phase=0.0):
        out = []
        for i in range(n):
            a = TAU * i / n + phase
            out.append(Slot('spiral', (R * cos(a), R * sin(a), z), (size, size, 0.56), turn=math.degrees(a) + 90, roll=-lean))
        return out
    flat = h.part(('dish', lathe([(0, 0), (7, 0), (9.6, 0.1), (10.7, 1.4), (11.1, 1.9), (10.7, 2.0), (10.1, 1.5), (9.2, 0.6), (6, 0.55), (0, 0.55)], 26, 60)))
    sauce_ = h.part(('red', lathe([(0, 1.1), (6, 1.1), (8.8, 1.05), (9.4, 0.9), (9.0, 0.5), (0, 0.5)], 18, 56, bump=lambda x, y, z: 0.09 * wob(x, y, 0, 3))))
    h.variant('v01', [On(flat), On(sauce_)], ring_of(26, 7.4, 1.75, 3.75) + ring_of(16, 4.2, 1.95, 3.6, 0.2) + ring_of(6, 1.75, 2.1, 3.2, 0.4) + [Slot('cheese', (0, 0, 4), (12, 12, 1))])
    ov = lambda a: 1 / (abs(cos(a) / 11.6) ** 5 + abs(sin(a) / 7.4) ** 5) ** 0.2
    box = h.part(('dish', lathe([(0, 0), (0.6, 0), (0.88, 0.05), (0.96, 0.9), (1.0, 2.2), (0.985, 2.35), (0.95, 2.2), (0.9, 0.9), (0.8, 0.5), (0, 0.5)], seg=72, shape=ov, smoothly=False)), ('red', lathe([(0, 1.05), (0.6, 1.05), (0.92, 1.0), (0.9, 0.5), (0, 0.5)], seg=60, shape=ov, smoothly=False)))
    h.variant('v02', [On(box)], [Slot('spiral', (-9.0 + i * 1.06, y, 1.8), (3.9, 3.9, 0.62), roll=-lean) for y in (-4.3, 0, 4.3) for i in range(18)] + [Slot('cheese', (0, 0, 4), (16, 10, 1))])


@hero
def enchiladas(h):
    roll = h.part(('tortilla', tube([(0, -5.0, 1.5), (0, 0, 1.55), (0, 5.0, 1.5)], 1.52, 18, 20, flat=0.95, ends=0.2, section=lambda t, a: 1 + 0.03 * sin(a * 3 + 1), uv=lambda t, a: 0.6 + 0.4 * max(0, sin(a)))), ('fill', join(*[place(slab(oval(1.16, 1.08, 24), 0.5, 0.16, side=0.2, rings=4, uv=lambda x, y, z, u: 0.7 if z > 0.3 else 0.2, top=lambda x, y: 0.12 * wob(x * 3, y * 3, 0, 3)), (0, -5.0, 1.5), tip=90)])))
    ear = lambda s, a, b, hh: place(slab(oval(1.2, b * 0.4, 32, 4), 0.6, 0.25, side=0.8, rings=2), (s * (a + 0.5), 0, hh - 0.8))
    box = h.part(('dish', join(lathe([(0, 0), (0.55, 0), (0.88, 0), (0.94, 0.4), (1.0, 3.0), (0.985, 3.14), (0.95, 3.0), (0.9, 0.9), (0.85, 0.5), (0, 0.5)], seg=80, shape=boxy(9.4, 7.0, 8), smoothly=False), ear(1, 9.4, 7, 3.0), ear(-1, 9.4, 7, 3.0))),
                 ('red', lathe([(0, 1.2), (0.5, 1.2), (0.9, 1.18), (0.91, 1.0), (0.8, 0.5), (0, 0.5)], seg=64, shape=boxy(9.0, 6.6, 8), smoothly=False)))
    four = (-4.8, -1.6, 1.6, 4.8)
    h.variant('v01', [On(box)] + [On(roll, (x, 0.2, 0.5)) for x in four], [P(x, 0.4, 3.5, 6, 6, 0, 'red') for x in four] + [P(0, 0.4, 3.8, 6, 6, 0, 'melt'), Slot('garnish', (0, 0.2, 4), (11, 8, 1))])
    pool_ = h.part(('red', slab(oval(7.8, 6.6, 48, rough=0.12, seed=5), 0.26, 0.12, side=0.8, rings=4)))
    three = (-3.3, 0.0, 3.3)
    h.variant('v02', [On(pool_)] + [On(roll, (x, 0, 0.1)) for x in three], [P(x, 0.6, 3.1, 6, 6, 0, 'red') for x in three] + [P(0, 0.6, 3.4, 6, 6, 0, 'melt'), Slot('garnish', (0, 0.2, 4), (8, 7, 1))])


@hero
def cabbage_rolls(h):
    def roll(seed, L=4.5, r=2.0):
        """A parcel of leaf: wrapped round in overlapping turns, its ribs running along, its ends tucked."""
        rib = lambda t, a: 1 + 0.05 * abs(sin(a * 3.5 + t * 2 + seed)) ** 3 + 0.05 * math.exp(-(((a - 1.1 - 0.9 * t) % TAU) / 0.16) ** 2) + 0.03 * wob(t * 7, cos(a) * 3, sin(a) * 3, seed) + 0.02 * sin(t * 42 + a * 4)
        body = tube([(-L, 0, r), (0, 0, r * 1.03), (L, 0, r)], lambda t: r * (1 - 0.16 * (2 * t - 1) ** 4), 34, 34, section=rib, ends=0.75, uv=lambda t, a: 0.3 + 0.6 * abs(sin(a * 3.5 + t * 2 + seed)) ** 2)
        flap = thick(8, 18, lambda u, v: (lambda x, a: (x, (r + 0.13) * 1.02 * cos(a), r * 1.02 + (r + 0.13) * sin(a)))((v - 0.5) * 2 * L * 0.93 * (1 - 0.3 * u * u) + 0.2 * sin(u * 9), 0.2 + u * 1.75 + 0.07 * sin(v * 17)), 0.13, lambda u, v, side: 0.25 + 0.6 * u)
        return join(body, flap)
    a, b = h.part(('leafWrap', pressed(roll(1), 0.06))), h.part(('leafWrap', pressed(roll(4), 0.06)))
    hull = pressed(place(lathe([(0, 4.8), (1.2, 4.7), (1.95, 3.8), (2.08, 1.0), (2.04, 0.0), (1.84, -0.03), (1.78, 0.7), (0, 0.8)], 24, 36, shape=lambda t: 1 + 0.035 * cos(t * 7)), (0, 0, 2.05), tip=-90), 0.06)
    cut_ = h.part(('leafWrap', hull), ('fill', place(slab(oval(1.82, count=34), 1.0, 0.2, side=0.2, rings=6, uv=lambda x, y, z, u: 0.7 if z > 0.7 else 0.2, top=lambda x, y: 0.12 * wob(x * 3, y * 3, 0, 3)), (0, 0.98, 2.05), tip=90)))
    pool_ = h.part(('red', slab(oval(8.8, 6.8, 54, rough=0.1, seed=2), 0.32, 0.14, side=0.8, rings=6)))
    R_ = lambda x, y, z=3: P(x, y, z, 6, 6, 0, 'red')
    h.variant('v01', [On(pool_), On(a, (-1.8, 3.6, 0.15), turn=8), On(b, (0.2, -0.9, 0.15), turn=4), On(cut_, (4.4, -5.6, 0.15), turn=-14)], [R_(-1.8, 3.6), R_(0.2, -0.9)])
    ear = lambda s: place(slab(oval(1.2, 3.0, 32, 4), 0.6, 0.25, side=0.8, rings=2), (s * 10.9, 0, 2.4))
    box = h.part(('dish', join(lathe([(0, 0), (0.55, 0), (0.88, 0), (0.94, 0.4), (1.0, 3.2), (0.985, 3.34), (0.95, 3.2), (0.9, 0.9), (0.85, 0.5), (0, 0.5)], seg=80, shape=boxy(10.4, 7.6, 8), smoothly=False), ear(1), ear(-1))), ('red', lathe([(0, 1.3), (0.5, 1.3), (0.9, 1.28), (0.91, 1.1), (0.8, 0.5), (0, 0.5)], seg=64, shape=boxy(10.0, 7.2, 8), smoothly=False)))
    h.variant('v02', [On(box)] + [On((a, b)[(i + j) % 2], (-4.7 + i * 9.4, -4.0 + j * 4.0, 0.6), scale=(0.97, 0.94, 0.94)) for i in range(2) for j in range(3)], [R_(-4.7 + i * 9.4, -4.0 + j * 4.0, 5) for i in range(2) for j in range(3)])


@hero
def calzone(h):
    prof = lambda x, y: 2.5 * smooth(1.0, 0.3, math.hypot(x / 9.4, (y - 0.2) / 5.4)) + 0.12 * wob(x * 0.8, y * 0.8, 0, 3)
    moon = rounded([(-9.4, -3.6), (9.4, -3.6)] + [(9.4 * cos(a), 8.2 * sin(a) - 3.2) for a in np.linspace(0.12, pi - 0.12, 14)], 1.0, 72)
    body = slab(moon, 1.4, 0.6, (0.9, 0.95), 1.0, rings=11, top=prof)
    ropes = [(lambda a: (9.0 * cos(a), 7.8 * sin(a) - 3.1, math.degrees(a) + 28))(0.1 + (pi - 0.2) * i / 19) for i in range(20)]
    rope = lambda keep: [place(blob(0.82, i, 0.08, rows=6, seg=10, stretch=(0.8, 1.25, 0.8)), (x, y, 0.85), turn=t) for i, (x, y, t) in enumerate(ropes) if keep(x)]
    char = lambda keep: many(11, lambda i: (lambda x, y: place(blob(0.5, i, 0.2, rows=4, seg=9, stretch=(1.3, 0.9, 0.16)), (x, y, 1.38 + prof(x, y)), turn=i * 40))(*(lambda f: ((5.8 * f * cos(i * 2.4)), 2.6 * f * sin(i * 2.4)))(math.sqrt((i + 0.5) / 11))) if True else None)
    whole = h.part(('pastry', join(body, *rope(lambda x: True))), ('pastryDark', char(None)))
    dip = h.part(*cup(2.7, 1.9))
    # Cut across: the two halves set with their cut faces to the front, cheese and filling to the edge.
    def halfed():
        keep = lambda p: bent(p, lambda x, y, z: (max(x, 0.15) if x > 0.15 else 0.15 + (x - 0.15) * 0.02, y, z))
        line = [(-3.5, 0.32)] + [(y, 1.0 + prof(0, y)) for y in np.linspace(-3.2, 4.2, 12)] + [(4.5, 0.32)]
        o = rounded([(y, z - 0.3) for y, z in line], 0.2, 48)
        my, mz = sum(p[0] for p in o) / 48, sum(p[1] for p in o) / 48
        face = [((y - my) * 0.80 + my, (z - mz) * 0.86 + mz + 0.2) for y, z in o]
        f_ = slab(face, 0.6, 0.14, side=0.2, rings=6, uv=lambda x, y, z, u: 0.7 if z > 0.4 else 0.2, top=lambda x, y: 0.1 * wob(x * 2, y * 2, 0, 2))
        return h.part(('pastry', join(keep(body), *rope(lambda x: x > 0.6))), ('fill', place(f_, (0.5, 0, 0), tip=90, turn=-90)))
    R_ = halfed()
    h.variant('v01', [On(R_, (-5.2, -2.8, 0), turn=78), On(R_, (4.8, -2.6, 0), turn=101), On(dip, (0, -6.4, 0))])
    h.variant('v02', [On(whole, (0, 0.8, 0), turn=8), On(dip, (6.4, -6.6, 0))])


@hero
def dosa(h):
    spots = lambda u, v, side: 0.62 + 0.38 * wob(u * 9, v * 5, side * 2, 4)
    L, r = 21.0, 2.2
    roll = h.part(('crepe', thick(30, 44, lambda u, v: (lambda a, rr, x: (x + 0.3 * sin(v * 9), rr * cos(a), 0.1 + r + rr * sin(a)))(TAU * 1.22 * v - 1.2, r * (1 - 0.16 * v) * (1 + 0.02 * sin(u * 30)), (u - 0.5) * L), 0.14, spots)),
                  ('fill', bent(tube([(-L / 2 + 1, 0, 2.15), (0, 0, 2.2), (L / 2 - 0.1, 0, 2.15), (L / 2 + 1.0, -0.2, 1.7)], lambda t: 1.5 + 0.15 * smooth(0.85, 1, t), 30, 16, section=lambda t, a: 1 + 0.1 * wob(t * 24, cos(a) * 3, sin(a) * 3, 3), uv=lambda t, a: 0.7 if t > 0.94 else 0.2), lambda x, y, z: (x, y, max(0.1, z)))))
    steel = h.part(('steel', lathe([(0, 0), (9, 0), (12.6, 0), (13.0, 0.9), (12.8, 1.05), (12.3, 0.4), (0, 0.35)], seg=64, smoothly=False)))
    leafy = h.part(('greens', slab(rounded([(-11.0, -2.8), (11.0, -2.4), (11.4, 4.8), (-11.2, 5.0)], 1.4, 48), 0.1, 0.04, side=0.7, rings=4, top=lambda x, y: 0.06 * sin(x * 2.2))))
    cups = [h.part(*cup(2.3, 1.7)), h.part(('dish2', vessel(2.3, 1.7, 0.28, 0.3, foot=1.5, round_=0.7, seg=34)), ('chutney', level(1.98, 1.35, 0.5, 30, ripple=0.04)))]
    h.variant('v01', [On(steel), On(leafy, (0, 1.0, 0.36)), On(roll, (-0.8, 2.6, 0.42), turn=-5), On(cups[0], (-4.4, -5.0, 0.36)), On(cups[1], (1.2, -5.6, 0.36))], [Slot('over', (6.4, -4.6, 0.4), (4, 3.6, 1.2))])


# ---------- pans, pies, pasta ----------

@hero
def carbonara(h):
    wide = h.part(('dish', lathe(COUPE, 26, 56)))
    nest = h.part(('noodles3', join(heap(6.2, 2.3, 4, 0.14, 40, 9), noodles(7.2, 0.5, 40, 0.17, 5, n=24, heaped=2.7))), ('carbSauce', slab(oval(7.6, 7.2, 50, rough=0.08, seed=3), 0.3, 0.14, side=0.7, rings=5)))
    fleck = h.part(('pepperFleck', crumbs(26, 5.4, 0, 3, 0.09, 2.2)))
    yolk = h.part(('eggYolk', lathe([(0, 1.35), (0.8, 1.25), (1.45, 0.75), (1.6, 0.3), (1.2, 0.02), (0, 0)], 14, 28)))
    h.variant('v01', [On(wide), On(nest, (0, 0, 0.8)), On(fleck, (0, 0, 1.9)), On(yolk, (0, 0.2, 9), group='yolk')], [Slot('meat', (0, 0, 4), (11.4, 10.8, 1)), Slot('cheese', (0, 0, 4), (10.4, 9.8, 1))])


@hero
def meatballs(h):
    ball = h.part(('meatball', blob(1.9, 3, 0.1, 1.6, rows=12, seg=20)))
    ball2 = h.part(('meatball', blob(1.78, 7, 0.1, 1.6, rows=12, seg=20)))
    nest = h.part(('noodles', join(heap(6.8, 2.1, 4, 0.16, 40, 8), noodles(7.8, 0.5, 38, 0.18, 5, n=24, heaped=2.4))))
    wide = h.part(('dish', lathe(COUPE, 26, 56)))
    put_ = lambda l: [On((ball, ball2)[i % 2], (a, b, z), turn=i * 60) for i, (a, b, z) in enumerate(l)]
    pan_ = lambda r, hh: h.part(('iron', join(vessel(r, hh, 0.5, 0.5, foot=r - 1.4, round_=1.4, seg=56), place(bent(slab(rounded([(-1.1, 0), (1.1, 0), (1.5, 9.0), (-1.5, 9.0)], [0.2, 0.2, 1.4, 1.4], 36), 0.8, 0.3, side=0.8), lambda x, y, z: (x, y, z + 0.8 * smooth(0, 5, y))), ((r - 2.4) * 0.98, -(r - 2.4) * 0.7, hh - 1.6), turn=-126))))
    ring = [(5.8 * cos(a), 5.6 * sin(a), 2.5) for a in np.linspace(0.3, 0.3 + TAU, 8)[:-1]] + [(-1.5, 1.2, 2.55), (2.0, -0.4, 2.55), (-0.9, -2.5, 2.5)]
    h.variant('v01', [On(pan_(10.6, 3.6)), On(h.part(('red', level(9.6, 2.2, 0.6, 52, ripple=0.14))))] + put_(ring), [P(x, y, 5, 3) for x, y, z in ring] + [Slot('over', (0, 0, 5), (14, 13, 1))])
    on = [(-2.3, 1.5, 4.5), (2.1, 1.7, 4.45), (0.2, -1.9, 4.5), (0.0, 0.5, 6.9)]
    h.variant('v02', [On(wide), On(nest, (0, 0, 0.8))] + put_(on), [P(0.0, 0.4, 9, 6)] + [Slot('over', (0, 0, 8), (9, 8.6, 1))])


@hero
def lasagne(h):
    sq = lambda k=1.0, s=0: [(x * (1 + 0.012 * sin(i * 1.3 + s)), y * (1 + 0.012 * cos(i * 1.7 + s))) for i, (x, y) in enumerate(oval(5.2 * k, 4.2 * k, 34, 9))]
    wavy = lambda s: (lambda x, y: 0.12 * sin(x * 1.6 + s) + 0.05 * wob(x * 2, y * 2, 0, s))
    sheets, red, white, mince = [], [], [], []
    z, c = 0.0, chance(6)
    for i in range(4):
        sheets.append(place(slab(sq(1.015, i), 0.3, 0.12, (0.5, 0.5), 0.6, rings=1, top=wavy(i), bottom=wavy(i)), (0, 0, z)))
        red.append(place(slab(sq(0.985, i + 3), 0.74, 0.28, (0.5, 0.5), 0.7, rings=1, top=wavy(i), bottom=wavy(i)), (0, 0, z + 0.26)))
        white.append(place(slab(sq(1.0, i + 6), 0.32, 0.14, (0.5, 0.5), 0.6, rings=1, top=wavy(i), bottom=wavy(i)), (0, 0, z + 0.9)))
        # Mince in the sauce: little crumbs of it along every side, never cubes.
        for j in range(22):
            t = (j + c.uniform(-0.3, 0.3)) / 22 * 34
            x, y = sq(0.975, i + 3)[int(t) % 34]
            mince.append(place(blob(c.uniform(0.16, 0.26), j, 0.35, rows=4, seg=6), (x, y, z + 0.6 + c.uniform(-0.16, 0.16))))
        z += 1.14
    crust = place(slab(sq(1.03, 2), 0.5, 0.22, (0.4, 0.5), 0.5, rings=8, top=lambda x, y: 0.14 * wob(x * 1.1, y * 1.1, 0, 3)), (0, 0, z))
    brown = many(12, lambda i: place(blob(0.6, i, 0.3, rows=4, seg=9, stretch=(1.3, 0.9, 0.2)), (3.9 * math.sqrt(i / 12) * cos(i * 2.4), 3.1 * math.sqrt(i / 12) * sin(i * 2.4), z + 0.56), turn=i * 40))
    one = h.part(('pasta', join(*sheets)), ('red', join(*red)), ('mince', join(*mince)), ('cream', join(*white)), ('melt', crust), ('gratin', brown))
    h.variant('v01', [On(one, (0, 0, 0.14), turn=26)], [P(0, 0, 0, 14.4, 11.6, 26, 'pool'), P(0, 0, 6, 6), Slot('topping', (0, 0, 6), (7.0, 5.8, 1), turn=26)])
    h.variant('v02', [On(one, (-5.3, 1.6, 0.14), turn=20, scale=(0.84, 0.84, 1)), On(one, (5.1, -1.4, 0.14), turn=-16, scale=(0.84, 0.84, 1))], [P(0, 0, 0, 21, 11, 0, 'pool'), P(-5.3, 1.6, 6, 5), P(5.1, -1.4, 6, 5), Slot('topping', (-5.3, 1.6, 6), (5.6, 4.6, 1)), Slot('topping', (5.1, -1.4, 6), (5.6, 4.6, 1))])


@hero
def paella(h):
    grain = lambda x, y: 0.07 * abs(sin(x * 8.1 + 1) * sin(y * 9.3 + 2)) + 0.1 * wob(x * 0.7, y * 0.7, 0, 3)
    ear = lambda x, y, z, t, k=1.0: place(tube([(0, -1.9, 0), (1.6, -1.3, 0.4), (1.8, 0, 0.5), (1.6, 1.3, 0.4), (0, 1.9, 0)], 0.34, 16, 8), (x, y, z), turn=t, scale=k)
    def pan_(R, hh=2.5):
        return h.part(('iron', join(lathe([(0, 0), (R * 0.5, 0), (R * 0.82, 0.08), (R * 0.97, hh * 0.75), (R, hh), (R * 0.985, hh + 0.12), (R * 0.957, hh), (R * 0.93, hh * 0.7), (R * 0.8, 0.42), (0, 0.4)], seg=72, smoothly=False), ear(R * 0.97, 0, hh * 0.8, 0), ear(-R * 0.97, 0, hh * 0.8, 180))))
    def bed(r, z):
        return h.part(('yellowRice', bent(lathe([(0, z + 0.35), (r * 0.4, z + 0.33), (r * 0.7, z + 0.22), (r * 0.94, z), (r, z - 0.14), (r * 0.97, z - 0.5), (r * 0.5, z - 0.9), (0, z - 0.9)], 26, 60), lambda x, y, zz: (x, y, zz + (grain(x, y) if zz > z - 0.2 else 0)))))
    lem = lambda R, z, n=4: [Slot('lemon', (R * cos(a), R * sin(a), z), (4.0, 2.6, 2.2), turn=math.degrees(a) + 90) for a in [0.7 + i * TAU / n for i in range(n)]]
    h.variant('v01', [On(pan_(11.6)), On(bed(10.6, 1.75))], [Slot('topping', (0, 0, 2.2), (17.4, 17.0, 1))] + lem(8.2, 2.0))
    h.variant('v02', [On(pan_(8.8, 2.4)), On(bed(8.0, 1.7))], [Slot('topping', (0, 0, 2.2), (13.0, 12.6, 1))] + lem(6.0, 1.95, 3))


@hero
def poutine(h):
    c = chance(8)
    curd_ = [h.part(('curd', blob(0.72, i, 0.22, 1.4, rows=7, seg=11, stretch=(1.2, 0.95, 0.8)))) for i in (2, 5)]
    over = lambda z, w, d: [P(0, 0, z, 6)] + [Slot('gravyBits', (0, 0, z), (w, d, 1)), Slot('topping', (0, 0, z), (w, d, 1))]
    pile = h.part(('fries', fries_pile(5.6, 6.6, 6, 4, 0.72)))
    ring = lambda R, z, n, k=1.0: [On(curd_[i % 2], (R * f * cos(a) * k, R * f * sin(a), z + 1.5 * (1 - f * f)), turn=i * 47, group=f'c{i}') for i, (f, a) in enumerate((math.sqrt((i + 0.6) / n), i * 2.4 + 0.5) for i in range(n))]
    h.variant('v01', [On(h.part(('dish', bowl(9.2, 5.0, 4.4)))), On(pile, (0, 0, 2.2), scale=(1.12, 1.12, 1.05))] + ring(5.2, 8, 13), over(8, 9.5, 9))
    tray = h.part(('paperRed', lathe([(0, 0), (0.6, 0), (0.86, 0.02), (1.0, 3.2), (1.02, 3.3), (0.98, 3.3), (0.82, 0.26), (0, 0.24)], seg=72, shape=boxy(9.8, 6.8, 9), smoothly=False)))
    h.variant('v02', [On(tray), On(pile, (0, 0, 0.3), scale=(1.22, 0.86, 1))] + ring(4.2, 7, 13, 1.3), over(7, 11, 7.4))


@hero
def chili_bowl(h):
    Z = 4.9
    bean = lambda r, n, z: many(n, lambda i: place(blob(0.5, i, 0.08, rows=5, seg=8, stretch=(0.8, 1.35, 0.6)), (r * math.sqrt((i + 0.4) / n) * cos(i * 2.4), r * math.sqrt((i + 0.4) / n) * sin(i * 2.4), z), turn=i * 67))
    chunky = lambda r, z, n: h.part(('red', level(r, z, 0.6, 48, dome=0.5, ripple=0.3, seed=3)), ('bean', bean(r * 0.86, n, z + 0.36)))
    T = lambda z, k=1.0: [Slot('meat', (0, 0, z), (12.4 * k, 12 * k, 1)), Slot('veg', (0, 0, z), (12 * k, 11.6 * k, 1)), Slot('cream', (-1.4 * k, 0.8 * k, z + 0.6), (3.2, 3.2, 1.6)), Slot('top', (0.6 * k, -0.4 * k, z + 0.8), (6.6 * k, 6.2 * k, 1))]
    h.variant('v01', [On(h.part(('dish', bowl(8.8, 6.2, 4.2)))), On(chunky(7.8, Z, 18))], T(Z + 0.3))
    h.variant('v02', [On(h.part(('pot', join(straight(8.0, 5.0, 0.55, 0.6, r2=8.6, seg=52), *[place(slab(oval(1.3, 1.9, 24, 4), 0.7, 0.28, side=0.8, rings=2), (s * 9.0, 0, 3.8)) for s in (1, -1)])))), On(chunky(7.8, 4.0, 18))], T(4.3))


@hero
def steak_eggs(h):
    e = h.part(*fried(3.5, 2))
    skillet = h.part(('iron', join(vessel(11.0, 3.2, 0.5, 0.5, foot=9.6, round_=1.2, seg=56), place(bent(slab(rounded([(-1.1, 0), (1.1, 0), (1.5, 9.0), (-1.5, 9.0)], [0.2, 0.2, 1.4, 1.4], 36), 0.8, 0.3, side=0.8), lambda x, y, z: (x, y, z + 0.8 * smooth(0, 5, y))), (8.5, -6.0, 1.7), turn=-126))))
    pat = h.part(('butterPat', bent(slab(oval(1.0, 0.9, 24, 5), 0.5, 0.16, side=0.6), lambda x, y, z: (x, y, z - 0.04 * x))))
    h.variant('v01', [On(skillet), On(e, (4.0, 3.6, 0.5)), On(e, (4.6, -2.8, 0.52), turn=70, scale=0.94), On(pat, (-4.0, 0.8, 6), group='pat')], [Slot('steak', (-4.0, 0.8, 0.5), (8.0, 13.0, 2.6), turn=12), Slot('side', (0.4, 0.2, 0.5), (15.0, 15.6, 1))])
    h.variant('v02', [On(e, (5.0, 3.0, 0)), On(e, (6.2, -2.9, 0.02), turn=70, scale=0.94), On(pat, (-3.4, 0.8, 6), group='pat')], [Slot('steak', (-3.4, 0.8, 0), (8.2, 13.4, 2.8), turn=18), Slot('side', (0.2, -6.8, 0), (8.0, 4.4, 1))])


@hero
def breakfast_plate(h):
    e = h.part(*fried(3.4, 2))
    toast_ = h.part(*bread(rounded([(0, 4.2), (-4.2, -2.4), (4.2, -2.4)], [0.6, 0.8, 0.8], 48), 1.3, toasted=0.4))
    S_ = lambda n, x, y, w, d, t=0, z=2.4: Slot(n, (x, y, 0), (w, d, z), turn=t)
    h.variant('v01', [On(e, (-1.4, -1.0, 0.02)), On(e, (3.6, 0.8, 0.05), turn=80, scale=0.94), On(toast_, (-6.6, 5.0, 0), turn=24, group='toast')],
              [S_('tomato', 6.6, 4.8, 5.0, 5.0), S_('mushroom', 5.6, -5.0, 6.4, 5.0, 0, 1.8), S_('meat', -6.4, -2.6, 6.0, 10.0, 22), S_('potato', 0.2, -6.8, 6.0, 4.2, 0, 1.7), S_('leaf', 0.4, 6.0, 6.6, 4.4, 0, 1.6)])


@hero
def fries_cone(h):
    """Fries, never in a cone: loaded in a box, or a heap on the board with their dip."""
    pile = h.part(('fries', fries_pile(4.7, 7.0, 7, 3, 0.66)))
    dip = h.part(*cup(2.7, 1.9))
    box = h.part(('paperRed', lathe([(0, 0), (0.6, 0), (0.84, 0.02), (1.0, 3.6), (1.02, 3.7), (0.975, 3.7), (0.8, 0.26), (0, 0.24)], seg=72, shape=boxy(8.4, 6.2, 9), smoothly=False)))
    h.variant('v01', [On(box, scale=(1, 1, 0.66)), On(pile, (0, 0, 0.3), scale=(1.3, 1.0, 1.35)), On(dip, (11.2, -2.4, 0))], [P(0, 0, 8, 6), Slot('topping', (0, 0, 8), (10, 7.6, 1))])
    h.variant('v02', [On(pile, (-1.6, 0.4, 0), scale=1.1), On(dip, (6.8, -2.8, 0))], [Slot('topping', (-1.6, 0.4, 6), (7.6, 7.4, 1))])
    wedge_ = h.part(('fries', tube([(0, -3.6, 1.0), (0.5, 0, 1.15), (0, 3.6, 1.0)], lambda t: 1.35 * sin(pi * (0.12 + 0.76 * t)) ** 0.6, 16, 9, section=lambda t, a: 1 + 0.28 * cos(3 * a + 1.5))))
    h.variant('v03', [On(wedge_, (x, y, z), turn=t) for x, y, z, t in ((-4.6, 1.4, 0, 20), (-1.6, 0.6, 0, 40), (1.4, 1.2, 0, 10), (-3.4, -1.6, 0, 70), (0.4, -2.2, 0, 100), (-2.4, 0.8, 1.7, -20), (0.4, 0.2, 1.7, 60), (-1.0, -0.4, 3.2, 20))] + [On(dip, (6.4, -2.0, 0))], [Slot('topping', (-1.2, 0, 4), (7.6, 6, 1))])


@hero
def kebab(h):
    """Skewers laid close, side by side, everything on them touching; a spoon of sauce over the lot."""
    stick = h.part(('wood', tube([(0, -10.2, 0), (0, 10.2, 0)], lambda t: 0.15 if t > 0.06 else 0.15 * (0.25 + 12 * t), 14, 7, ends=0.4, smoothly=False)))
    def skewer(x, y, turn, n=7, z=1.2, gap=2.05):
        m = Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(turn), 4, 'Z')
        return [On(stick, (x, y, z), turn=turn)], [Slot('chunk', tuple(m @ Vector((0, (i - (n - 1) / 2) * gap + 0.6, -1.1))), (3.4, 2.7, 2.5), turn=turn + (i * 37) % 24 - 12) for i in range(n)]
    def some(*l):
        out = [skewer(*i) for i in l]
        return [s for a, _ in out for s in a], [s for _, b in out for s in b]
    cup_ = h.part(('dish', vessel(2.5, 1.8, 0.3, 0.35, foot=1.7, round_=0.8, seg=36)), ('dip', level(2.15, 1.4, 0.5, 30)))
    beside = [Slot('leaf', (-8.6, 1.4, 0), (6.4, 6.0, 1.6)), Slot('rice', (-8.4, 1.4, 0), (6.8, 6.4, 2.4))]
    s, t = some((-2.9, 0, 4), (0.0, 0.3, 0), (2.9, 0, -4))
    h.variant('v01', s + [On(cup_, (7.2, -4.4, 0))], t + beside + [P(0, 0.4, 4, 6.0, 13)], turn=58)
    s, t = some((-1.5, 0, 3), (1.5, 0.2, -3))
    h.variant('v02', s + [On(cup_, (6.0, -4.2, 0))], t + [Slot('leaf', (-6.8, 1.0, 0), (6.4, 6.0, 1.6)), Slot('rice', (-6.6, 1.0, 0), (6.8, 6.4, 2.4)), P(0, 0.4, 4, 3.4, 13)], turn=56)


if __name__ == '__main__':
    run()
