"""
The salads (29 Dec: "sculpt the full salad forms....with croutons and other stuff", "always in a bowl").
Each is a whole toss, modelled once: a bowl filled past its rim with single leaves, laid one on the other
over a height map as they fall, with toasted croutons caught among them. What the table brings (tomato,
egg, chicken) is set down on that by the kitchen, on the places left for it.

    blender -b --factory-startup -P assets-src/heroes_salads.py -- [--only salad-bowl]
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_kit import *
from hero_kit import _pose


# ---------- bowls: the outside, and how far the inside reaches ----------

class Vessel:
    def __init__(self, profile, n=30, seg=50):
        self.shape = lathe(profile, n, seg)
        line = soft(profile, n)
        k = max(range(len(line)), key=lambda i: line[i][1])
        self.rim = line[k][1]
        self.zs, self.rs = zip(*sorted((z, r) for r, z in line[k:]))
        self.reach = self.rs[-1]
        self.floor = lambda r: float(np.interp(r, self.rs, self.zs))
        self.inner = lambda z: float(np.interp(z, self.zs, self.rs))


def deep(r, h, foot, wall):
    return Vessel([(0, 0.35), (foot * 0.8, 0.35), (foot * 0.86, 0), (foot, 0), (foot * 1.04, 0.5), (r * 0.72, h * 0.22), (r * 0.94, h * 0.6), (r, h - 0.1), (r - wall * 0.4, h + 0.06), (r - wall, h - 0.1),
                   (r * 0.94 - wall, h * 0.6), (r * 0.7 - wall * 0.6, h * 0.22 + wall), (foot * 0.6, 0.9), (0, 0.85)])


def flared(r, h, foot, wall):
    """A wide bowl whose side opens straight out, as an Italian salad bowl's does."""
    return Vessel([(0, 0.35), (foot * 0.82, 0.35), (foot * 0.88, 0), (foot, 0), (foot * 1.03, 0.55), (r * 0.66, h * 0.3), (r * 0.86, h * 0.68), (r, h - 0.12), (r - wall * 0.3, h + 0.06), (r - wall * 1.1, h - 0.1),
                   (r * 0.86 - wall, h * 0.7), (r * 0.64 - wall * 0.6, h * 0.3 + wall), (foot * 0.6, 0.95), (0, 0.85)])


# ---------- leaves: x of the map runs from the pale rib (0) to the green of the blade (1) ----------

def cos_leaf(L, W, seed, curl=0.9, cup=0.5, ruffle=0.42, tone=1.0, rows=10, cols=7):
    """A torn piece of cos: a thick pale rib, a crisp blade that cups round it, its margin ruffled and its tip rolling back."""
    c = chance(seed)
    f1, f2, p1, p2 = c.uniform(8, 11), c.uniform(8, 11), c.uniform(0, 6), c.uniform(0, 6)
    side = c.uniform(-0.25, 0.25)

    def width(u):
        return W / 2 * (0.42 + 0.62 * smooth(0, 0.55, u)) * (1 - 0.62 * smooth(0.72, 1.0, u) ** 1.5)

    def at(u, v):
        s = 2 * v - 1
        w = width(u) * (1 + 0.07 * sin(u * 13 + (p1 if s > 0 else p2)) * abs(s))
        # (Bowed along its length: up first, then over.)
        a = curl * (u - 0.35) * 1.5
        y, z = L * (u - 0.5), L * 0.16 * (1 - cos(a * 1.6)) * (1 if u > 0.35 else 0.6)
        lift = cup * abs(s) ** 1.7 * w
        wave = ruffle * abs(s) ** 2.4 * sin(u * (f1 if s > 0 else f2) + (p1 if s > 0 else p2)) * (0.35 + 0.65 * u)
        tip = ruffle * 0.8 * smooth(0.7, 1, u) * sin(s * 5 + p1)
        # (The end of the blade is round, not cut straight.)
        y -= L * 0.13 * s * s * smooth(0.7, 1, u)
        blister = 0.05 * sin(u * 21 + s * 3) * sin(s * 9 + p2) * (abs(s) > 0.2)
        return (s * w * (1 - 0.1 * cup * s * s) + side * (u - 0.5) * L * 0.4, y, z + lift + wave + tip + blister)

    def t(u, v):
        s = abs(2 * v - 1)
        return 0.11 + 0.34 * math.exp(-(s / 0.13) ** 2) * (1 - 0.8 * u)

    def uv(u, v, side_):
        s = abs(2 * v - 1)
        rib = smooth(0.02 + 0.2 * (1 - u), 0.22 + 0.34 * (1 - u), s)
        vein = 0.2 * max(0, cos((u * 4.6 - s * 1.5) * TAU)) * (1 - s)
        return max(0.0, min(1.0, tone * rib * (0.62 + 0.38 * smooth(0.2, 1, s * 0.6 + u * 0.5)) - vein * rib))

    return thick(rows, cols, at, t, uv)


def spinach_leaf(L, W, seed, fold=0.35, curl=0.7, tone=1.0, rows=7, cols=4):
    """A baby spinach leaf on its stalk: a smooth spoon of a leaf, folded a little along its middle."""
    c = chance(seed)
    p, twist = c.uniform(0, 6), c.uniform(-0.3, 0.3)

    def at(u, v):
        s = 2 * v - 1
        w = W / 2 * max(0.05, math.sqrt(max(0, 1 - ((u - 0.47) / 0.54) ** 2)) * (1.08 - 0.22 * u))
        y, z = L * (u - 0.5), L * 0.24 * (1 - cos(curl * (u - 0.4) * 2.2))
        roll = twist * (u - 0.5) * 2
        dz = fold * abs(s) ** 1.3 * w + 0.1 * sin(u * 8 + p) * s * s
        return (s * w * cos(roll) - dz * sin(roll), y, z + dz * cos(roll) + s * w * sin(roll))

    def uv(u, v, side_):
        s = abs(2 * v - 1)
        vein = 0.28 * max(0, cos((u * 3.6 - s * 1.1) * TAU)) * (1 - s)
        return max(0.0, min(1.0, tone * (0.25 + 0.75 * smooth(0.0, 0.3, s)) - vein))

    blade = thick(rows, cols, at, 0.09, uv)
    stalk = tube([(0, -L * 0.5 - 1.3, 0.12), (0.06, -L * 0.5 - 0.5, 0.02), (0, -L * 0.44, 0.07), (0, -L * 0.2, 0.02)], lambda t: 0.1 - 0.03 * t, 3, 4, u=0.05)
    return join(blade, stalk)


def cabbage_leaf(L, W, seed, curl=1.0, tone=1.0, rows=8, cols=6):
    """A torn piece of cabbage: stiff, cupped both ways, white veins fanning from its foot, a wavy margin."""
    c = chance(seed)
    p1, p2 = c.uniform(0, 6), c.uniform(0, 6)

    def at(u, v):
        s = 2 * v - 1
        w = W / 2 * (0.62 + 0.38 * sin(pi * min(1, u * 0.9 + 0.12))) * (1 + 0.1 * sin(u * 9 + p1) * s)
        y = L * (u - 0.5) * (1 + 0.08 * sin(s * 5 + p2)) - L * 0.1 * s * s * smooth(0.6, 1, u)
        r = math.hypot(s, (u - 0.45) * 2)
        return (s * w, y, curl * 0.62 * r ** 2 + 0.2 * r ** 2 * sin(math.atan2(u - 0.5, s) * 5 + p1))

    def uv(u, v, side_):
        s = 2 * v - 1
        fan = abs(((math.atan2(s, u + 0.35) * 2.6 + 0.5) % 1) - 0.5) * 2
        return max(0.0, min(1.0, tone * (0.18 + 0.82 * smooth(0.05, 0.5, fan)) * (0.5 + 0.5 * smooth(0.1, 0.9, u))))

    return thick(rows, cols, at, lambda u, v: 0.15 + 0.12 * (1 - u) * math.exp(-((2 * v - 1) / 0.25) ** 2), uv)


def shred(L, w, seed, curl=0.5, n=8):
    """One knife-cut ribbon of cabbage, curling as it falls."""
    c = chance(seed)
    p, q = c.uniform(0, 6), c.uniform(2.6, 4.6)
    return thick(n, 1, lambda u, v: ((v - 0.5) * w + curl * L * 0.22 * sin(u * q + p), L * (u - 0.5), 0.16 * L * curl * sin(u * q * 1.2 + p * 1.7) + 0.35 * w * (v - 0.5) * sin(u * 5 + p)), 0.1, (0.35, 0.65))


def crouton(seed, a=0.92, b=0.86, h=1.55):
    """A cube of bread fried golden: the knife's corners softened, the crumb pale and pitted, the edges browned, one side its crust."""
    out = oval(a, b, 14, 7)
    top = lambda x, y: 0.07 * wob(x * 2.6, y * 2.6, 0, seed) - 0.05 * max(0, wob(x * 5, y * 5, 1, seed + 3))
    points, faces, _ = slab(out, h, 0.16, (0.1, 0.5), 0.5, top=top, bottom=top, rings=1)
    points = [(x + 0.07 * wob(y * 2.2, z * 2.2, 2, seed) + 0.05 * (z - h / 2), y + 0.07 * wob(x * 2.2, z * 2.2, 5, seed), z) for x, y, z in points]
    def brown(p):
        e = sorted((abs(p[0]) / a, abs(p[1]) / b, abs(p[2] - h / 2) / (h / 2)))[1]
        crust = smooth(0.5, 0.95, p[1] / b) * 0.55
        return max(0.0, min(1.0, 0.16 + 0.62 * smooth(0.62, 1.0, e) + crust + 0.16 * wob(p[0] * 3, p[1] * 3, p[2] * 3, seed)))
    return points, faces, [(brown(p), p[1]) for p in points]


# ---------- what lies on a salad ----------

def carved(length, high, t, seed, face, side):
    """One slice carved across a breast or a steak: the cut face pale, its long upper edge the seared outside."""
    pts = [(-0.5, -0.1), (-0.36, 0.34), (-0.05, 0.5), (0.3, 0.42), (0.5, 0.02), (0.36, -0.4), (0, -0.5), (-0.36, -0.42)]
    c = chance(seed)
    out = rounded([(x * high * c.uniform(0.94, 1.06), y * length * c.uniform(0.95, 1.05)) for x, y in [(b, a) for a, b in pts]], 0.5, 18)
    return bent(slab(out, t, 0.14, face, side, rings=1, top=lambda x, y: 0.05 * wob(x * 2.4, y * 2.4, 0, seed) + 0.03 * sin(x * 7 + y * 2)), lambda x, y, z: (x, y, z + 0.03 * y * y))


def flaked(seed, a=1.25, b=1.7, h=1.3):
    """A chunk of cooked salmon broken off along its flakes: curved steps on its face."""
    top = lambda x, y: 0.16 * (((y * 1.15 + 0.22 * x * x) % 0.75) / 0.75) + 0.08 * wob(x * 1.6, y * 1.6, 0, seed)
    return slab(oval(a, b, 16, 2.8, 0.16, seed), h, 0.28, (0.1, 0.55), 0.85, rings=4, top=top)


def egg_half():
    """A boiled egg cut the long way, its face up, the yolk standing a hair proud."""
    long = lambda a: 1.24 + 0.09 * sin(a)
    egg = lambda a: math.hypot(cos(a), sin(a) * long(a))
    white = lathe([(0, 0), (0.9, 0.12), (1.55, 0.7), (1.8, 1.45), (1.76, 1.62), (1.6, 1.66), (0, 1.66)], 11, 20, shape=egg)
    yolk = lathe([(0, 1.5), (0.95, 1.5), (1.06, 1.66), (0.9, 1.78), (0.45, 1.86), (0, 1.88)], 7, 16)
    return ('eggWhite', white), ('eggYolk', moved(yolk, Matrix.Translation((0, -0.16, 0))))


def shaving(L, w, seed):
    """Parmesan off a peeler: a thin, curling, brittle ribbon."""
    c = chance(seed)
    k = c.uniform(1.1, 1.9)
    return thick(8, 3, lambda u, v: ((v - 0.5) * w * (1 + 0.14 * sin(u * 11 + seed)), L * 0.42 * sin((u - 0.5) * 2 * k) / k * 1.4, L * 0.36 * (1 - cos((u - 0.5) * 2 * k)) / k + 0.06 * sin(v * 5 + u * 3)), 0.1, (0.3, 0.6))


# ---------- how it falls: a height map of what is already in the bowl ----------

class Ground:
    STEP = 0.22

    def __init__(self, vessel):
        self.v = vessel
        self.n = int(12 / self.STEP)
        g = (np.arange(-self.n, self.n + 1)) * self.STEP
        x, y = np.meshgrid(g, g, indexing='ij')
        self.h = np.vectorize(vessel.floor)(np.hypot(x, y))

    def cells(self, p):
        i = np.clip(np.rint(p[:, :2] / self.STEP).astype(int) + self.n, 0, 2 * self.n)
        return i[:, 0], i[:, 1]

    def height(self, x, y, r=0.5):
        g = np.arange(-self.n, self.n + 1) * self.STEP
        X, Y = np.meshgrid(g, g, indexing='ij')
        return float(np.mean(self.h[np.hypot(X - x, Y - y) < r]))

    def add(self, p):
        i, j = self.cells(p)
        np.maximum.at(self.h, (i, j), p[:, 2])


def dense(mesh_points, faces):
    """Points all over a shape's skin, close enough together for the height map."""
    v = np.array(mesh_points, dtype=float)
    out = [v]
    for f in faces:
        q = v[list(f)]
        for a, b in ((0.5, 0.5), (0.25, 0.75), (0.75, 0.25), (0.25, 0.25), (0.75, 0.75)):
            m = (q[0] * (1 - a) + q[1] * a) * (1 - b) + ((q[3] if len(q) > 3 else q[2]) * (1 - a) + q[2] * a) * b
            out.append(m[None])
    return np.concatenate(out)


class Piece:
    def __init__(self, h, *roles):
        if isinstance(roles[0], str):
            roles = (roles,)
        self.part = h.part(*roles) if h else []
        self.points = np.concatenate([dense(shape[0], shape[1]) for _, shape in roles])


def fall(ground, piece, at, turn, tip, roll, scale=1.0, through=0.2, top=None, group='leaves', add=True, margin=0.14):
    """
    A piece let go over (x, y): it slides in from the side until the bowl's wall is clear of it, then comes down
    until `through` of its skin (a share of it) has settled among what is there, no higher than `top`.
    """
    x, y = at
    for _ in range(40):
        on = On(piece.part, (x, y, 0), turn=turn, tip=tip, roll=roll, scale=scale, group=group)
        m, k = _pose(on)
        R = np.array(m.to_3x3()) @ np.diag(k)
        p = piece.points @ R.T + np.array([x, y, 0])
        i, j = ground.cells(p)
        gap = p[:, 2] - ground.h[i, j]
        z = -float(np.quantile(gap, through))
        if top is not None:
            z = min(z, top - float(np.max(p[:, 2])))
        # (Never into the wall: whatever is under the rim stays inside it, whatever is over it inside the bowl's own width.)
        zz = p[:, 2] + z
        r = np.hypot(p[:, 0], p[:, 1])
        limit = np.where(zz < ground.v.rim + 0.1, np.interp(np.minimum(zz, ground.v.rim), ground.v.zs, ground.v.rs), ground.v.reach + 0.15) - margin
        low = np.array([ground.v.floor(q) for q in r[::7]]) - zz[::7]
        over = r - limit
        w = int(np.argmax(over))
        if over[w] <= 0.02 or r[w] < 0.5:
            break
        x -= p[w, 0] / r[w] * (over[w] + 0.03)
        y -= p[w, 1] / r[w] * (over[w] + 0.03)
    if add:
        ground.add(p + np.array([0, 0, z]))
    return On(piece.part, (x, y, z), turn=turn, tip=tip, roll=roll, scale=scale, group=group)


def bedding(vessel, top, dome, seed, u=0.9):
    """The leaves nobody sees: one body that fills the bowl under the toss, following its inside."""
    R = vessel.inner(top) - 0.12
    line = [(0, top + dome), (R * 0.5, top + dome * 0.75), (R * 0.85, top + dome * 0.2), (R, top)]
    down = [(max(0.0, vessel.inner(z) - 0.12), z) for z in np.linspace(top - 0.4, vessel.zs[0] + 0.25, 7)]
    base = vessel.floor(0) + 0.06
    return lathe(line + down + [(0, base)], 13, 28, u=u, bump=lambda x, y, z: 0.3 * wob(x * 0.9, y * 0.9, 1, seed) if z > top + 0.1 else 0)


def tossed(h, vessel, role, leaves, bed, count, dome, seed, lean=34, extra=()):
    """The whole toss: a bedding, then `count` leaves from the wall inward, each on those before it."""
    c = chance(seed)
    g = Ground(vessel)
    under = h.part((role + '2', bed))
    g.add(dense(bed[0], bed[1]))
    out = [On(under, group='leaves')]
    R = vessel.reach
    for i in range(count):
        # (First a ring that lies along the wall and shows its blades over the rim, then one that leans on it, then a middle, then a top.)
        f = i / count
        ring, slope, along = (0.95, 26, True) if f < 0.46 else (0.68, lean, False) if f < 0.68 else (0.42, lean * 0.55, False) if f < 0.86 else (0.18, 8, False)
        a = i * 2.39996 + c.uniform(-0.25, 0.25)
        r = R * ring * c.uniform(0.92, 1.06)
        # (Along the wall a leaf lies on its side, its back to the wood.)
        out_turn = math.degrees(a) - 90 + ((90 if c.random() < 0.5 else -90) + c.uniform(-24, 24) if along else c.uniform(-42, 42) + (180 if c.random() < 0.15 else 0))
        side = (1 if (out_turn - math.degrees(a) + 90) > 0 else -1) if along else 0
        tip = (c.uniform(-6, 16) if along else slope + c.uniform(-14, 14))
        roll = side * c.uniform(12, 32) if along else c.uniform(-22, 22)
        peak = vessel.rim + (1.1 + c.uniform(-0.4, 0.5) if along else dome * (1 - 0.66 * (r / R) ** 2) + c.uniform(-0.2, 0.5))
        out.append(fall(g, leaves[i % len(leaves)], (r * cos(a), r * sin(a)), out_turn, tip, roll, c.uniform(0.74, 0.92) if along else c.uniform(0.9, 1.12), top=peak, through=0.25))
    return out, g


def toasted_in(ground, cubes, places, seed, group='leaves', role2=None):
    c = chance(seed)
    return [fall(ground, cubes[i % len(cubes)], (x, y), c.uniform(0, 360), c.uniform(-34, 34), c.uniform(-34, 34), c.uniform(0.7, 0.88), through=0.1, group=group) for i, (x, y) in enumerate(places)]


@hero
def salad_bowl(h):
    vessels = [('wood', deep(9.6, 6.0, 4.8, 0.62)), ('dish', flared(10.2, 5.6, 4.4, 0.42)), ('stone', deep(9.2, 6.4, 4.4, 0.5))]
    cos_ = [Piece(h, r, s) for r, s in (
        ('cosLeaf', cos_leaf(7.2, 4.8, 1, 1.0, 0.5, 0.42)), ('cosLeaf2', cos_leaf(6.4, 4.4, 2, 1.3, 0.62, 0.46)), ('cosLeaf', cos_leaf(5.6, 4.2, 3, 0.7, 0.4, 0.5, 0.72)),
        ('cosLeaf', cos_leaf(6.6, 5.0, 4, 1.5, 0.35, 0.5)), ('cosLeaf2', cos_leaf(5.8, 4.0, 5, 0.9, 0.7, 0.4)))]
    spin = [Piece(h, r, s) for r, s in (
        ('spinLeaf', spinach_leaf(4.9, 3.9, 1, 0.22, 0.6)), ('spinLeaf2', spinach_leaf(4.5, 3.7, 2, 0.34, 0.9)), ('spinLeaf', spinach_leaf(5.2, 4.2, 3, 0.15, 0.5)), ('spinLeaf2', spinach_leaf(4.0, 3.2, 4, 0.4, 0.8)), ('spinLeaf', spinach_leaf(4.6, 3.9, 5, 0.2, 1.0)))]
    cab = [Piece(h, r, s) for r, s in (
        ('cabLeaf', cabbage_leaf(5.4, 4.6, 1)), ('cabLeaf2', cabbage_leaf(4.8, 4.0, 2, 1.3)), ('cabLeaf', cabbage_leaf(5.8, 3.8, 3, 0.8)), ('cabLeaf', cabbage_leaf(4.6, 4.4, 4, 1.4, 0.7)))]
    cubes = [Piece(h, 'crouton', crouton(s, *d)) for s, d in ((1, (0.95, 0.88, 1.6)), (2, (0.86, 0.9, 1.45)), (3, (1.0, 0.82, 1.3)))]
    more = [Piece(h, 'crouton2', crouton(s, *d)) for s, d in ((4, (0.92, 0.9, 1.5)), (5, (0.98, 0.84, 1.4)))]
    breast = [Piece(h, 'breastCut', carved(5.2, 2.5, 0.8, k, (0.05, 0.3), 0.95)) for k in (1, 2)]
    sirloin = [Piece(h, 'steakSlice', carved(5.4, 2.1, 0.66, k, (0.05, 0.45), 1.0)) for k in (3, 4)]
    flakes = [Piece(h, 'salmonFlake', flaked(k, *d)) for k, d in ((1, (1.15, 1.6, 0.95)), (2, (0.95, 1.35, 0.85)))]
    eggs = [Piece(h, *egg_half())]
    chip = Piece(h, 'garlicChip', slab(oval(0.62, 0.82, 10, 2.3, 0.08), 0.16, 0.06, (0.2, 0.6), 0.9, rings=1, top=lambda x, y: 0.12 * x * x + 0.08 * y * y))
    curls = [Piece(h, 'shavedCheese', shaving(*d)) for d in ((3.4, 1.3, 1), (2.8, 1.5, 2), (3.8, 1.1, 3))]
    for i, (role, v) in enumerate(vessels):
        dome = (3.0, 3.2, 2.9)[i]
        shells = [On(h.part((role, v.shape)))]
        top = None
        for kind, leaves, n, lean in (('cosLeaf', cos_, 26, 36), ('spinLeaf', spin, 40, 30), ('cabLeaf', cab, 31, 30)):
            on, g = tossed(h, v, kind, leaves, bedding(v, v.rim - 2.6, dome * 0.8, i + 2), n, dome, 11 + i * 5, lean)
            shells += on
            # (What lies on the leaves lies on whichever are there: it is let down to the lowest of the three.)
            if top is None:
                top = g
            else:
                top.h = np.minimum(top.h, g.h)
        s = v.reach / 9.6
        # (Let fall in loose twos and threes, as a hand strews them, never in a ring.)
        spots = [(5.4, 2.2), (4.2, 3.6), (-5.9, -1.6), (0.9, -6.0), (2.2, -5.2), (-1.6, 5.6), (1.5, 0.3), (-4.6, -3.6)]
        bits = toasted_in(top, cubes, [(x * s, y * s) for x, y in spots], 3 + i)
        shells += bits + toasted_in(top, more, [(x * s, y * s) for x, y in ((-6.2, 1.2), (5.9, -2.4), (4.8, -3.8), (0.4, 4.9), (2.6, 1.6))], 7 + i)
        # (Each protein in the same place, a little left of the middle: only one of them is ever there. It lies on the leaves
        # as they were left, so each has a height map of its own.)
        def laid_on(pieces, places, through=0.2):
            g = Ground.__new__(Ground)
            g.v, g.n, g.h = v, top.n, top.h.copy()
            return [fall(g, pieces[k % len(pieces)], (x * s, y * s), turn, tip, roll, 1, through) for k, (x, y, turn, tip, roll) in enumerate(places)], g
        fan = [(-4.6 + 1.5 * k, -1.0 + 0.34 * k, 34 - 11 * k, 24, -14) for k in range(5)]
        on_top = [laid_on(*q) for q in ((breast, fan), (sirloin, fan), (flakes, [(-4.2, -0.6, 20, 22, -14), (-2.0, 1.5, 70, 14, -20), (-4.0, 2.4, -30, 16, -10), (-1.2, -1.9, 110, 10, 24), (-0.4, 0.4, 30, 20, 10)], 0.07), (eggs, [(-3.9, -0.9, 28, 20, -16), (-0.9, -1.9, -24, 24, 8), (-1.9, 1.8, 80, -8, 14)], 0.13))]
        for q, _ in on_top:
            shells += q
        # (Where the vegetables and fruit go: a small thing let fall there, and the place left as that came to lie. No two
        # are near enough to touch, and none is where the croutons or the meat lie.)
        def fresh():
            g = Ground.__new__(Ground)
            g.v, g.n, g.h = v, top.n, top.h.copy()
            return g
        def spread(count, piece, gap, clear, c, through, scale=1):
            """`count` of them let fall at chance, each at least `gap` from the others and clear of (x, y, how far)."""
            out = []
            for _ in range(4000):
                if len(out) == count:
                    break
                f, a = math.sqrt(c.random()) * v.reach * 0.74, c.uniform(0, TAU)
                far = lambda x, y: all(math.hypot(x - q.at[0], y - q.at[1]) >= gap for q in out) and all(math.hypot(x - q[0], y - q[1]) >= q[2] for q in clear)
                if not far(f * cos(a), f * sin(a)):
                    continue
                q = fall(fresh(), piece[len(out) % len(piece)], (f * cos(a), f * sin(a)), c.uniform(0, 360), c.uniform(-12, 20), c.uniform(-16, 16), scale, through)
                if far(q.at[0], q.at[1]):
                    out.append(q)
            print('spread', count, len(out))
            return out
        c = chance(21 + i)
        meat = [(-3.4 * s, -0.2 * s, 3.0), (-0.8 * s, 0.6 * s, 2.9)]
        bread_ = [(o.at[0], o.at[1], 2.0) for o in bits]
        w, d = 2.8, 3.3
        found = spread(8, [Piece(None, 'x', slab(oval(w / 2, d / 2, 18), 1.2, 0.3))], 3.75, meat + bread_, c, 0.13)
        places = [Slot('pieces', q.at, (w, d, 1.9), turn=q.turn, tip=q.tip, roll=q.roll) for q in found]
        taken = [(q.at[0], q.at[1], 2.1) for q in found]
        shells += spread(8, curls, 2.6, [(x, y, r - 1.2) for x, y, r in meat + bread_ + taken], c, 0.16)
        shells += spread(9, [chip], 1.7, [(x, y, r - 0.8) for x, y, r in meat + bread_ + taken], c, 0.25)
        h.variant(f'v0{i + 1}', shells, [*places])


@hero
def coleslaw(h):
    # (v01 is the slaw the user called finished: just as it was, and only for that table (heroList.ts, keptOnly).)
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
    # (29 Dec: every other slaw is cut fine and piled in a bowl of its own, hundreds of ribbons in loose tangles.)
    def tangle(n, r, seed, L=(2.4, 3.9), w=(0.2, 0.34)):
        s = chance(seed)
        out = []
        for k in range(n):
            f, a = math.sqrt(s.random()) * r, s.uniform(0, TAU)
            out.append(place(shred(s.uniform(*L), s.uniform(*w), seed * 31 + k, s.uniform(0.4, 1.0), 6), (f * cos(a), f * sin(a), 0.32 * s.random()), turn=s.uniform(0, 360), tip=s.uniform(-16, 16), roll=s.uniform(-30, 30)))
        return join(*out)
    pale = [Piece(h, 'slawPale', tangle(13, 1.5, k)) for k in (1, 2)]
    green = [Piece(h, 'slawGreen', tangle(7, 1.5, k, w=(0.18, 0.3))) for k in (3, 4)]
    third = [Piece(h, 'slawMix', tangle(5, 1.5, k, (1.7, 2.8), (0.2, 0.28))) for k in (5, 6)]
    for i, (role, v) in enumerate((('wood', deep(7.9, 5.0, 4.0, 0.55)), ('stone', flared(8.6, 4.9, 3.8, 0.4)), ('dish', deep(7.7, 5.4, 3.7, 0.4)))):
        dome = (2.5, 2.7, 2.4)[i]
        g = Ground(v)
        bed_ = bedding(v, v.rim - 1.1, dome * 0.85, i + 4, 0.6)
        g.add(dense(bed_[0], bed_[1]))
        shells = [On(h.part((role, v.shape))), On(h.part(('slawPale', bed_)), group='leaves')]
        c = chance(30 + i)
        for n in range(54):
            f = math.sqrt(1 - (n + 0.5) / 54)
            a = n * 2.39996
            r = f * v.reach * 0.84
            kind = green if n % 3 == 1 else third if n % 3 == 2 else pale
            shells.append(fall(g, kind[n % 2], (r * cos(a), r * sin(a)), c.uniform(0, 360), c.uniform(-14, 14), c.uniform(-14, 14), c.uniform(0.85, 1.1), through=0.5, top=v.rim + dome * (1 - 0.7 * (r / v.reach) ** 2) + c.uniform(0, 0.5)))
        places = []
        for x, y, w_, d, t in ((2.6, -2.2, 2.4, 3.0, 30), (-2.4, -2.9, 2.4, 3.0, -40), (-3.2, 1.4, 2.4, 3.0, 80), (3.4, 1.7, 2.4, 3.0, 110), (0.2, 0.2, 2.4, 3.0, 10), (0.3, 3.7, 2.4, 3.0, 60)):
            q = fall(g, Piece(None, 'x', slab(oval(w_ / 2, d / 2, 18), 1.0, 0.3)), (x, y), t, c.uniform(-14, 18), c.uniform(-16, 16), through=0.4)
            places.append(Slot('mix', q.at, (w_, d, 1.6), turn=t, tip=q.tip, roll=q.roll))
        h.variant(f'v0{i + 2}', shells, places)


run()
