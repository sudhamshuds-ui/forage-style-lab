"""H4: taco trio, sandwich or toastie cut, waffle."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_kit import *


def taco_shell(R=5.2, gap=1.15, lean=0.16, t=0.26, seed=1.0, ruffle=0.12):
    """A round folded along X, standing on its fold, open at the top."""
    def at(u, v):
        x = (u - 0.5) * 2 * R * 0.985
        w = R * max(0.16, (1 - abs(x / R) ** 2.2)) ** 0.5
        s = (v - 0.5) * 2 * w
        b = gap
        if abs(s) < b * pi / 2:
            y, z = b * sin(s / b), b * (1 - cos(s / b))
        else:
            e = abs(s) - b * pi / 2
            y, z = math.copysign(b + e * lean, s), b + e * math.sqrt(1 - lean * lean)
        return (x, y + ruffle * wob(x * 0.8, s * 0.5, 0, seed), z + 0.35 * (x / R) ** 2)
    return thick(24, 26, at, t, (0.55, 1.0))


@hero
def taco(h):
    soft_ = h.part(('tortilla', taco_shell()))
    crisp = h.part(('batter', taco_shell(5.3, 1.35, 0.12, 0.24, 4, 0.04)))
    core = h.part(('core', tube([(-4.0, 0, 2.2), (-2, 0, 2.0), (0, 0, 1.95), (2, 0, 2.0), (4.0, 0, 2.2)], lambda t: 1.25 * (1 - 0.35 * abs(2 * t - 1) ** 3), 20, 12, flat=1.35, section=lambda t, a: 1 + 0.07 * wob(t * 14, cos(a) * 2, sin(a) * 2, 2))))
    def one(shell, x, y, turn, tip=0, z=0.0):
        m = Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(turn), 4, 'Z') @ Matrix.Rotation(math.radians(tip), 4, 'X')
        put_ = lambda name, p, size: Slot(name, tuple(m @ Vector(p)), size, turn=turn, tip=tip)
        return [On(shell, (x, y, z), turn=turn, tip=tip), On(core, (x, y, z), turn=turn, tip=tip)], [put_('filling', (0, 0, 3.3), (7.6, 1.7, 1.5)), put_('topping', (0, 0, 4.1), (7.2, 1.8, 1.6))]
    def several(*list_):
        shells, slots = [], []
        for item in list_:
            a, b = one(*item)
            shells += a
            slots += b
        return shells, slots
    h.variant('v01', *several((soft_, -3.6, 4.0, 10), (soft_, 0.4, 0, 6), (soft_, 4.0, -4.2, 3)))
    h.variant('v02', *several((soft_, -2.6, 2.6, 14), (soft_, 2.8, -2.4, 6)))
    h.variant('v03', *several((soft_, -2.0, 2.9, 12), (soft_, 2.6, -3.2, 16, 62, 2.0)))
    h.variant('v04', *several((crisp, -3.4, 3.9, 4), (crisp, 0.2, 0, 4), (crisp, 3.8, -3.9, 4)))


@hero
def sandwich(h):
    turned = [(x * cos(pi / 4) - y * sin(pi / 4), x * sin(pi / 4) + y * cos(pi / 4)) for x, y in slice_shape(1.0)]
    slice_ = h.part(*bread(turned, 1.3, toasted=0.3))
    # The grill's bars on a toastie's top.
    bars = h.part(('pastryDark', many(5, lambda i: bar(-5.2 + abs(i - 2) * 0.9 + (i - 2) * 1.7, -0.2 + (i - 2) * 1.7 - 3.6 + abs(i - 2), 3.6 - abs(i - 2) * 0.9 + (i - 2) * 1.5, 3.6 + (i - 2) * 1.2 - abs(i - 2) * 0.8, 0.55, 0.1))))
    melt = h.part(('melt', place(thick(14, 14, lambda u, v: (lambda x, y: (x, y, -0.8 * smooth(4.3, 5.8, max(abs(x), abs(y))) * (0.6 + 0.4 * sin(x * 2 + y * 1.4))))((u - 0.5) * 10.6, (v - 0.5) * 10.4), 0.34, (0.4, 0.4)), turn=45)))
    core = h.part(('core', place(slab([(x * 0.93, y * 0.93) for x, y in turned], 0.7, 0.2, (0.5, 0.7), 0.8, rings=4, top=lambda x, y: 0.14 * wob(x * 1.5, y * 1.5, 0, 2)), (0, 0, 0))))
    S = lambda z: [Slot('leaf', (0, 0, z), (12.5, 12.5, 1)), Slot('filling', (-2.6, -2.2, z), (5.2, 8.6, 1.5), turn=45), Slot('filling', (2.6, 2.2, z), (5.2, 8.6, 1.5), turn=45)]
    h.variant('v01', [On(slice_), On(core, (0, 0, 1.3), group='core'), On(melt, (0, 0, 2.6), group='melt'), On(slice_, (0, 0, 3.4), turn=0, group='top'), On(bars, (0, 0, 4.72), group='bars')], S(1.4))
    open_ = h.part(*bread(slice_shape(1.0), 1.5, toasted=0.35))
    cheese = h.part(('melt', thick(12, 12, lambda u, v: (lambda x, y: (x, y, -0.9 * smooth(4.0, 5.4, max(abs(x), abs(y) * 0.95)) * (0.5 + 0.5 * sin(x * 2.3 + y)) ** 2))((u - 0.5) * 10.2, (v - 0.5) * 10.4), 0.3, (0.4, 0.4))))
    h.variant('v02', [On(open_, (-5.2, 0.8, 0), turn=10), On(open_, (5.4, -0.6, 0), turn=-8), On(cheese, (-5.2, 0.8, 1.75), turn=10, group='melt'), On(cheese, (5.4, -0.6, 1.75), turn=-8, group='melt2')],
              [Slot('leaf', (-5.2, 0.8, 1.5), (10.5, 10.5, 1)), Slot('leaf', (5.4, -0.6, 1.5), (10.5, 10.5, 1)), Slot('filling', (-5.2, 0.8, 1.6), (8.4, 8.6, 1.6), turn=10), Slot('filling', (5.4, -0.6, 1.6), (8.4, 8.6, 1.6), turn=-8)])
    picks = h.part(('wood', join(*[tube([(x, y, -5.6), (x, y, 1.1)], 0.11, 6, 6, smoothly=False) for x, y in ((-2.3, 1.6), (2.3, 1.6), (-2.3, -1.6), (2.3, -1.6))])))
    h.variant('v03', [On(slice_), On(core, (0, 0, 1.3), group='core'), On(melt, (0, 0, 2.6), group='melt'), On(slice_, (0, 0, 3.4), group='mid'), On(slice_, (0, 0, 6.2), group='top'), On(picks, (0, 0, 9.0), group='picks')], S(1.4) + [Slot('upper', (0, 0, 4.9), (9, 9, 1.5), turn=45)])
    # A bar of baguette, split along its length and cut across.
    half = lambda top: lathe([(0, 2.3), (1.8, 2.15), (2.9, 1.2), (3.05, 0.3), (2.6, 0), (0, 0)] if top else [(0, 1.5), (2.5, 1.5), (3.0, 1.2), (2.9, 0.5), (1.9, 0), (0, 0)], 20, 44, shape=lambda a: 1 / (abs(cos(a)) ** 3 + abs(sin(a) / 2.9) ** 3) ** (1 / 3), bump=(lambda x, y, z: 0.22 * max(0, sin(y * 1.25 + x * 0.5)) ** 3 * smooth(0.9, 2, z)) if top else None)
    crumb = slab(oval(2.75, 8.2, 44, 3), 0.24, 0.1, (0.25, 0.55), 0.7, rings=3, top=lambda x, y: 0.05 * wob(x * 2, y * 2, 0, 3))
    low = h.part(('loaf', half(False)), ('breadCut', place(crumb, (0, 0, 1.36))))
    up = h.part(('loaf', half(True)), ('breadCut', place(crumb, (0, 0, -0.1))))
    strip = h.part(('melt', thick(6, 18, lambda u, v: (lambda x, y: (x, y, -0.7 * smooth(2.3, 3.4, abs(x)) * (0.6 + 0.4 * sin(y * 1.7))))((u - 0.5) * 7, (v - 0.5) * 15.4), 0.3, (0.4, 0.4))))
    h.variant('v04', [On(low), On(strip, (0, 0, 2.6), group='melt'), On(up, (0, 0, 3.6), group='top')], [Slot('leaf', (0, -4, 1.6), (7, 7, 1)), Slot('leaf', (0, 4, 1.6), (7, 7, 1)), Slot('filling', (0, -4.0, 1.6), (5.4, 7.8, 1.5)), Slot('filling', (0, 4.0, 1.6), (5.4, 7.8, 1.5))])


@hero
def waffle(h):
    def grid(inside_, r, step, w=0.62, hh=1.75, half=None):
        """A waffle: a thin sheet with a deep lattice on it, held by its rim."""
        out = []
        n = int(r / step) + 1
        for k in range(-n, n + 1):
            for flip in (False, True):
                pts = [t for t in np.linspace(-r - 1, r + 1, 160) if inside_(*((k * step, t) if flip else (t, k * step)))]
                if len(pts) > 6:
                    a, b = min(pts), max(pts)
                    out.append(bar(k * step, a, k * step, b, w, hh) if flip else bar(a, k * step, b, k * step, w, hh - 0.012))
        return join(*out)
    R = 7.2
    round_ = h.part(('waffle', join(grid(lambda x, y: math.hypot(x, y) < R - 0.25, R, 1.8), place(bent(lathe([(0, 1.0), (R * 0.6, 1.0), (R - 0.7, 1.02), (R - 0.55, 1.6), (R - 0.15, 1.72), (R + 0.1, 0.95), (R - 0.15, 0.2), (R - 0.7, 0.02), (0, 0.02)], seg=56, smoothly=False), lambda x, y, z: (x, y, z)), (0, 0, 0)))))
    sq = boxy(1, 0.86, 9)
    square = h.part(('waffle', join(grid(lambda x, y: abs(x) < 6.5 and abs(y) < 5.6, 6.6, 1.85), lathe([(0, 1.0), (4, 1.0), (6.1, 1.02), (6.25, 1.6), (6.6, 1.72), (6.85, 0.95), (6.6, 0.2), (6.1, 0.02), (0, 0.02)], seg=56, shape=sq, smoothly=False))))
    pat = h.part(('butterPat', bent(slab(oval(1.25, 1.15, 28, 5), 0.7, 0.2, side=0.6), lambda x, y, z: (x, y, z - 0.05 * x))))
    pool_ = lambda r, sy: h.part(('syrup', join(place(slab(oval(r, r * sy, 44, rough=0.14, seed=4), 0.16, 0.07, side=0.6, rings=4), (0, 0, 1.66)), *[tube([(r * 0.8 * cos(a), r * sy * 0.8 * sin(a), 1.74), (e * cos(a), e * sin(a), 1.7), ((e + 0.28) * cos(a), (e + 0.28) * sin(a), 1.2), ((e + 0.3) * cos(a), (e + 0.3) * sin(a), 0.5)], lambda t: 0.3 + 0.12 * t, 12, 8, flat=0.7) for a, e in ((-1.9, R - 0.1), (-0.9, R - 0.1))] if sy == 1 else [place(slab(oval(r * 0.5, r * 0.3, 24, rough=0.2, seed=2), 0.14, 0.06, side=0.6), (2, -2.4, 1.66))])))
    s = lambda x, y, z, k=1.0: [Slot('fruit', (x - 1.2, y - 0.8, z), (7.4 * k, 7.0 * k, 2)), Slot('cream', (x + 3.4, y + 1.2, z), (3.1, 3.1, 2.8)), Slot('savoury', (x - 0.6, y - 0.3, z), (7.5 * k, 8 * k, 2))]
    h.variant('v01', [On(round_), On(pool_(4.4, 1)), On(pat, (2.2, 2.6, 1.8), turn=20)], s(0, 0, 1.75))
    h.variant('v02', [On(square), On(pool_(4.2, 0.8)), On(pat, (2.4, 2.2, 1.8), turn=20)], s(0, 0, 1.75), turn=14)
    h.variant('v03', [On(square), On(square, (0.8, 0.5, 1.75), turn=34), On(pool_(4.2, 0.8), (0.8, 0.5, 1.75), turn=34), On(pat, (2.4, 2.4, 3.6), turn=20)], s(0.5, 0.3, 3.5))
    cutter = lambda x, y: math.hypot(x, y) < R - 0.25 and y > 0.2
    halfway = h.part(('waffle', join(grid(cutter, R, 1.8), place(slab(rounded([(R * cos(a), R * sin(a)) for a in np.linspace(0, pi, 24)], 0.3, 56), 1.0, 0.3, (0.6, 0.8), 0.95, rings=2), (0, 0, 0)), tube([((R - 0.15) * cos(a), (R - 0.15) * sin(a), 0.9) for a in np.linspace(0.02, pi - 0.02, 20)], 0.62, 30, 8, flat=1.3))))
    h.variant('v04', [On(halfway, (-1.5, -1.0, 0), turn=12), On(halfway, (1.2, -1.6, 1.2), turn=-30, roll=9), On(pat, (-2.4, 2.8, 1.8), turn=20), On(pool_(2.6, 0.8), (-2.2, 2.6, 0.02))], [Slot('fruit', (-0.4, -3.6, 0), (9.5, 4.4, 2)), Slot('cream', (3.4, 2.6, 3.3), (3, 3, 2.6)), Slot('savoury', (-0.4, -3.6, 0), (8, 5, 2))])


run()
