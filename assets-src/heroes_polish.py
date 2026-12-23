"""
The polish round's rebuilt heroes (P7): onigiri, the full breakfast, skewers, the loaf cake. From photos on
Wikimedia Commons where one could be had (reference-cards.md).
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_kit import *

P = lambda x, y, z, w=6.0, d=None, turn=0, name='pour': Slot(name, (x, y, z), (w, d or w, 1), turn=turn)


@hero
def onigiri(h):
    """Plump: a triangle whose corners are nearly round, fat through the middle, every grain seen; a broad band of
    seaweed over the lower half of its front, under it and up its back."""
    D, T, M = 2.85, 2.05, 2.9
    faces = (-pi / 2, pi / 6, 5 * pi / 6)
    out = lambda a: D * sum(max(0.0, cos(a - f)) ** 2.3 for f in faces) ** (-1 / 2.3)
    half = lambda x, z: T * max(0.0, 1 - (math.hypot(x, z) / out(math.atan2(z, x))) ** M) ** (1 / M)
    grain = lambda x, y, z: 0.11 * abs(sin(x * 5.6 + 0.8 * sin(z * 3.1)) * sin(z * 6.3 + 0.9 * sin(x * 2.7 + y))) ** 0.7 + 0.05 * wob(x * 1.4, y * 1.4, z * 1.4, 2)
    def ball(cut=None, rows=40, seg=76):
        def at(k, a):
            t = pi * k / rows
            r = sin(t) ** 0.62 if 0 < k < rows else 0
            y = -math.copysign(abs(cos(t)) ** 0.74, cos(t)) * T
            x, z = out(a) * r * cos(a), out(a) * r * sin(a)
            g = grain(x, y, z)
            n = max(0.3, math.hypot(x, z))
            x, z = x * (1 + g / n * r), z * (1 + g / n * r)
            y += math.copysign(g * (1 - r ** 3), y)
            if cut is not None and y < cut:
                y = cut + 0.05 * (y - cut) - 0.5 * g
            return (x, y, max(z, -D * 0.97))
        return spun(rows, seg, at, lambda k, a: (0.5, 0))
    def nori(top, cut=None, w=2.25):
        low = -D * 0.97
        front = lambda x, z: -(min(half(x, z), -cut) if cut is not None else half(x, z)) - 0.17
        def at(u, v):
            x = (v - 0.5) * 2 * w
            s = u * 2
            if s < 0.86:
                z = top + (low + 0.16 - top) * s / 0.86
                return (x, front(x, z), z)
            if s > 1.14:
                z = low + 0.16 + (top - low - 0.16) * (s - 1.14) / 0.86
                return (x, half(x, z) + 0.17, z)
            f = (s - 0.86) / 0.28
            return (x, front(x, low + 0.16) * (1 - f) + (half(x, low + 0.16) + 0.17) * f, low - 0.01)
        return thick(46, 12, lambda u, v: at(u, min(1, max(0, v)) + 0.008 * sin(u * 60)), 0.08, (1, 1))
    up = lambda p: place(p, (0, 0, D * 0.97 + 0.05))
    c = chance(3)
    loose = lambda seed: many(34, lambda i: (lambda a, r: (lambda x, z: place(tube([(-0.2, 0, 0), (0.2, 0, 0)], 0.085, 3, 5), (x, -half(x, z) - 0.08, z), turn=0, roll=c.uniform(0, 180)))(out(a) * r * cos(a), out(a) * r * sin(a)))(c.uniform(0.1, pi - 0.1), c.uniform(0.45, 0.85)))
    specks = lambda: many(16, lambda i: (lambda a, r: (lambda x, z: place(blob(0.11, 1, 0, rows=3, seg=5, stretch=(0.7, 1.3, 0.5)), (x, -half(x, z) - 0.1, z), tip=90, turn=i * 47))(out(a) * r * cos(a), out(a) * r * sin(a)))(0.75 + 1.65 * ((i * 0.618) % 1), 0.42 + 0.4 * ((i * 0.382 + 0.2 * (i % 3)) % 1)))
    one = h.part(('onigiriRice', up(join(ball(), loose(1)))), ('noriDark', up(nori(0.75))))
    two = h.part(('onigiriRice', up(ball())), ('noriDark', up(nori(0.75))), ('sesame', up(specks())))
    # One opened at its front: the filling in its middle, flush with the rice round it.
    heart = slab(oval(1.45, 1.2, 34, 2.2), 1.0, 0.35, side=0.2, rings=6, uv=lambda x, y, z, u: 0.7 if z > 0.62 else 0.2, top=lambda x, y: 0.1 * wob(x * 2, y * 2, 0, 3))
    open_ = h.part(('onigiriRice', up(ball(-0.95))), ('noriDark', up(nori(-0.75, -0.95))), ('fill', place(heart, (0, -0.28, D * 0.97 + 0.75), tip=90)))
    soy = h.part(('dish', vessel(2.3, 1.3, 0.28, 0.3, foot=1.6, round_=0.6, seg=34)), ('gravy', level(1.98, 0.95, 0.4, 30)))
    side = lambda x, y: [Slot('side', (x, y, 0), (4.8, 4.2, 1.5))]
    # (Whole, the filling kept inside: the user did not want it shown on the outside, 18 Dec.)
    h.variant('v01', [On(one, (-5.8, 1.6, 0), turn=16), On(two, (0.4, -0.6, 0), turn=2), On(one, (6.4, 1.8, 0), turn=-16), On(soy, (4.4, -5.0, 0))], side(-4.6, -4.8))
    h.variant('v02', [On(one, (-3.6, 1.4, 0), turn=14), On(two, (3.2, -0.4, 0), turn=-8), On(soy, (0.6, -5.0, 0))], side(-6.2, -4.2))


@hero
def breakfast_plate(h):
    """The full English: the plate covered, each thing against the next and none in another."""
    e = h.part(*fried(3.3, 2))
    toast_ = h.part(*toast(rounded([(0, 4.0), (-4.0, -2.4), (4.0, -2.4)], [0.6, 0.8, 0.8], 40), 1.2, toasted=0.45))
    banger = lambda s: tube([(-3.0, 0.15, 0.98), (-1.2, -0.12, 1.0), (1.2, -0.12, 1.0), (3.0, 0.2, 0.98)], lambda t: 0.98 * (0.9 + 0.12 * sin(pi * t)), 20, 16, section=lambda t, a: 1 + 0.03 * wob(t * 8, cos(a) * 2, sin(a) * 2, s))
    sausage = h.part(('sausage', banger(2)))
    c = chance(6)
    pool = h.part(('beanSauce', slab(oval(4.1, 3.2, 44, rough=0.1, seed=4), 0.5, 0.22, side=0.7, rings=5, top=lambda x, y: 0.1 * wob(x, y, 0, 2))))
    def beans():
        out, spots = [], []
        while len(out) < 58:
            x, y = c.uniform(-3.6, 3.6), c.uniform(-2.7, 2.7)
            f = (x / 3.6) ** 2 + (y / 2.7) ** 2
            if f > 1 or any(math.hypot(x - a, y - b) < 0.52 for a, b in spots):
                if len(spots) > 400 or c.uniform(0, 1) > 0.02:
                    continue
            spots.append((x, y))
            out.append(place(blob(0.36, len(out), 0.04, rows=5, seg=8, stretch=(1.35, 0.9, 0.8)), (x, y, 0.56 + 0.3 * (1 - f)), turn=c.uniform(0, 180), tip=c.uniform(-14, 14)))
        return join(*out)
    bean = h.part(('bakedBean', beans()))
    # A tomato cut across and grilled: its flesh, the seeds' chambers, charred at the rim.
    tom = h.part(('tomatoShell', lathe([(0, 1.5), (1.5, 1.5), (1.95, 1.38), (2.08, 0.95), (1.8, 0.35), (1.1, 0), (0, 0)], 18, 34)),
                 ('tomatoCut', place(slab(oval(1.78, count=34), 0.16, 0.07, (0.3, 0.8), 0.9, rings=5, top=lambda x, y: 0.05 * wob(x * 2, y * 2, 0, 1)), (0, 0, 1.46))),
                 ('tomatoSeed', many(5, lambda i: place(slab(oval(0.4, 0.5, 14), 0.1, 0.04, side=0.6, rings=2), (1.05 * cos(i * TAU / 5), 1.05 * sin(i * TAU / 5), 1.58), turn=math.degrees(i * TAU / 5) + 90))))
    S_ = lambda n, x, y, w, d, t=0, z=2.4: Slot(n, (x, y, 0), (w, d, z), turn=t)
    h.variant('v01', [On(e, (-0.9, -2.3, 0.02)), On(e, (4.0, -0.6, 0.05), turn=80, scale=0.92),
                      On(toast_, (-5.8, 6.4, 0), turn=18), On(toast_, (-3.2, 7.6, 1.05), turn=-12, roll=-13),
                      On(sausage, (1.4, 6.4, 0), turn=75), On(sausage, (3.7, 6.5, 0), turn=72),
                      On(pool, (8.0, 4.4, 0)), On(bean, (8.0, 4.4, 0)),
                      On(tom, (8.6, -1.9, 0)), On(tom, (6.4, -5.6, 0), turn=50)],
              [S_('tomato', -6.0, -7.0, 4.6, 4.4), S_('mushroom', 1.6, -7.8, 6.0, 3.8, 0, 1.8), S_('meat', -7.1, -1.7, 5.4, 8.2, 16), S_('potato', 1.6, -7.8, 4.8, 3.9, 0, 1.7), S_('leaf', -9.6, 5.0, 4.6, 4.4, 0, 1.6)])


@hero
def kebab(h):
    """Threaded tight: a chunk, two petals, a chunk, all touching, charred at their corners, on three sticks side by side."""
    stick = h.part(('wood', tube([(0, -10.4, 0), (0, 10.4, 0)], lambda t: 0.15 if t > 0.06 else 0.15 * (0.25 + 12 * t), 14, 7, ends=0.4, smoothly=False)))
    char = lambda x, y, z: 0.45 + 0.5 * smooth(0.75, 1.5, math.hypot(x, z)) + 0.15 * wob(x * 2, y * 2, z * 2, 3)
    chunk = [h.part(('skewered', blob(1.28, s, 0.16, 1.1, rows=9, seg=16, stretch=(1.0, 0.94, 0.96), uv=char))) for s in (2, 7)]
    def petal(s, w, t):
        """A square of pepper or a fold of onion, standing on the stick, curled."""
        sq = rounded([(-w, -w), (w, -w), (w, w), (-w, w)], w * 0.42, 30)
        return bent(place(slab(sq, t, t * 0.42, (0.4, 0.6), 0.9, rings=4), (0, t / 2, 0), tip=90), lambda x, y, z: (x, y + 0.16 * x * x + 0.1 * z * z * (1 if s % 2 else -0.5) - 0.12, z))
    two_, three_ = h.part(('skewered2', join(petal(1, 1.22, 0.46)))), h.part(('skewered3', petal(2, 1.12, 0.4)))
    three2 = h.part(('skewered2', petal(4, 1.06, 0.4)))
    def skewer(x, y, turn, first=0):
        m = Matrix.Translation((x, y, 1.28)) @ Matrix.Rotation(math.radians(turn), 4, 'Z')
        out, at, k = [On(stick, (x, y, 1.28), turn=turn)], -7.4, first
        order = [('c', 1.06), ('2', 0.3), ('3', 0.28), ('22', 0.26)]
        while at < 7.6:
            kind, r = order[k % 4]
            at += r
            p = tuple(m @ Vector((0, at, 0)))
            part = chunk[(k // 4) % 2] if kind == 'c' else two_ if kind == '2' else three_ if kind == '3' else three2
            out.append(On(part, p, turn=turn, roll=(k * 37) % 50 - 25 if kind != 'c' else k * 40))
            at += r
            k += 1
        return out
    cup_ = h.part(('dish', vessel(2.5, 1.8, 0.3, 0.35, foot=1.7, round_=0.8, seg=36)), ('dip', level(2.15, 1.4, 0.5, 30)))
    beside = [Slot('leaf', (-8.6, 1.4, 0), (6.4, 6.0, 1.6)), Slot('rice', (-8.4, 1.4, 0), (6.8, 6.4, 2.4))]
    h.variant('v01', skewer(-2.75, 0, 3) + skewer(0.0, 0.3, 0, 2) + skewer(2.75, 0, -3, 1) + [On(cup_, (7.4, -4.6, 0))], beside + [P(0, 0.2, 4, 5.4, 12)], turn=58)
    h.variant('v02', skewer(-1.4, 0, 3) + skewer(1.4, 0.2, -3, 2) + [On(cup_, (6.0, -4.2, 0))], [Slot('leaf', (-6.8, 1.0, 0), (6.4, 6.0, 1.6)), Slot('rice', (-6.6, 1.0, 0), (6.8, 6.4, 2.4)), P(0, 0.2, 4, 3.0, 12)], turn=56)


@hero
def fruit_loaf(h):
    """A tin loaf: straight sides a little wider at the top, a domed top split down its middle, its crumb open, the
    fruit in the crumb as soft flush patches with their juice run round them, icing over the top and down the side."""
    line = [(-3.45, 0), (3.45, 0), (3.95, 5.3), (3.5, 6.6), (2.2, 7.5), (0.7, 7.95), (0.0, 7.7), (-0.7, 7.95), (-2.2, 7.5), (-3.5, 6.6), (-3.95, 5.3)]
    tin = lambda k=1.0: [(x * k, 3.9 + (y - 3.9) * k) for x, y in rounded(line, [0.6, 0.6, 1.0, 1.2, 1.2, 0.8, 0.3, 0.8, 1.2, 1.2, 1.0], 46)]
    crumb = lambda s: (lambda x, y: 0.06 * wob(x * 2.4, y * 2.4, 0, s) - 0.05 * max(0, wob(x * 5, y * 5, 1, s + 2)) ** 2)
    c = chance(4)
    def patches(seed, n=11):
        """(place on the face, size): spread over it, none near the crust."""
        c_ = chance(seed)
        spots = []
        tries = 0
        while len(spots) < n and tries < 900:
            tries += 1
            x, y, r = c_.uniform(-2.9, 2.9), c_.uniform(0.9, 6.6), c_.uniform(0.34, 0.56)
            if all(math.hypot(x - a, y - b) > r + q + 0.35 for a, b, q in spots) and (y < 5.8 or abs(x) < 2.0):
                spots.append((x, y, r))
        return spots
    def face(seed, z):
        s = patches(seed)
        hole = lambda i: (lambda x, y: place(slab(oval(c.uniform(0.07, 0.16), c.uniform(0.06, 0.1), 6), 0.05, 0.02, side=0.9, rings=1), (x, y, z + 0.28)))(c.uniform(-3.0, 3.0), c.uniform(0.6, 6.6))
        return (('sponge', place(slab(tin(0.945), 0.3, 0.12, (0.3, 0.55), 0.75, rings=5, top=crumb(seed)), (0, 0, z))),
                ('bitHalo', many(len(s), lambda i: place(slab(oval(s[i][2] * 1.34, s[i][2] * 1.22, 12, rough=0.16, seed=i), 0.12, 0.05, side=0.5, rings=1), (s[i][0], s[i][1], z + 0.2)))),
                ('bitIn', many(len(s), lambda i: place(slab(oval(s[i][2], s[i][2] * 0.94, 12, rough=0.06, seed=i), 0.14, 0.06, side=0.5, rings=1), (s[i][0], s[i][1], z + 0.22)))),
                ('spongeDeep', many(14, hole)))
    stand = lambda p: place(p, (0, 0, 0), tip=90)
    L = 9.5
    body = bent(stand(slab(tin(), L, 0.45, (0.9, 0.9), 1.0, rings=2)), lambda x, y, z: (x, -y, z + 0.14 * wob(x * 0.8, y * 0.5, 0, 2) * smooth(5, 7, z)))
    whole = h.part(('cake', body), *[(r, stand(p)) for r, p in face(2, -0.16)])
    slice_ = h.part(('cake', slab(tin(), 1.7, 0.16, (0.9, 0.9), 1.0, rings=1)), *face(5, 1.52))
    ice = h.part(('icing', thick(14, 22, lambda u, v: (lambda x, y: (x, y, float(np.interp(abs(x), (0, 0.7, 2.2, 3.5, 4.0, 4.16), (7.86, 8.08, 7.64, 6.74, 5.5, 4.2)))))((u - 0.5) * 2 * (3.78 + 0.3 * sin(v * 6.5 + (1.4 if u > 0.5 else 0))), 0.15 + v * 8.9), 0.28, (0.4, 0.4))))
    pat = h.part(('butterPat', bent(slab(oval(1.25, 1.1, 28, 5), 0.7, 0.2, side=0.6), lambda x, y, z: (x, y, z - 0.05 * x))))
    lean_ = lambda x, y, t: On(slice_, (x, y, 0.0), turn=t, tip=64)
    h.variant('v01', [On(whole, (-1.4, 1.6, 0), turn=-24), On(ice, (-1.4, 1.6, 0), turn=-24), On(slice_, (0.4, -8.6, 0), turn=-14), On(pat, (4.4, -2.6, 0), turn=30)], [Slot('fruit', (6.4, -5.6, 0), (4.4, 4.2, 1.8))])
    h.variant('v02', [On(slice_, (0.15 * i, -3.6 + 0.2 * i, i * 1.84), turn=i * 9 - 12) for i in range(3)] + [On(pat, (0.4, -0.2, 5.5), turn=30)], [Slot('fruit', (7.2, -1.4, 0), (5, 4.6, 1.8))])
    s = 0.62
    sp = [(-5.4, 0.6, -20), (0.2, 1.6, -14), (5.6, 0.4, -8)]
    h.variant('v03', [On(p, (x, y, 0), turn=t, scale=s) for x, y, t in sp for p in (whole, ice)], [Slot('fruit', (0.2, -4.4, 0), (9, 3.4, 1.8))])
    h.variant('v04', [On(slice_, (-4.6, -4.0, 0), turn=14), On(slice_, (4.4, -3.4, 0), turn=-18), On(pat, (-4.4, 0.2, 1.9), turn=30)], [Slot('fruit', (0.0, -6.6, 0), (5, 3.6, 1.8))])


if __name__ == '__main__':
    run()
