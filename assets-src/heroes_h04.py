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
    h.variant('v01', [On(round_), On(pool_(4.4, 1)), On(pat, (2.2, 2.6, 1.8), turn=20)], s(0, 0, 1.75) + [Slot('pour', (0, 0, 1.75), (6, 6, 1))])
    h.variant('v02', [On(square), On(pool_(4.2, 0.8)), On(pat, (2.4, 2.2, 1.8), turn=20)], s(0, 0, 1.75) + [Slot('pour', (0, 0, 1.75), (6, 6, 1))], turn=14)
    h.variant('v03', [On(square), On(square, (0.8, 0.5, 1.75), turn=34), On(pool_(4.2, 0.8), (0.8, 0.5, 1.75), turn=34), On(pat, (2.4, 2.4, 3.6), turn=20)], s(0.5, 0.3, 3.5))
    cutter = lambda x, y: math.hypot(x, y) < R - 0.25 and y > 0.2
    halfway = h.part(('waffle', join(grid(cutter, R, 1.8), place(slab(rounded([(R * cos(a), R * sin(a)) for a in np.linspace(0, pi, 24)], 0.3, 56), 1.0, 0.3, (0.6, 0.8), 0.95, rings=2), (0, 0, 0)), tube([((R - 0.15) * cos(a), (R - 0.15) * sin(a), 0.9) for a in np.linspace(0.02, pi - 0.02, 20)], 0.62, 30, 8, flat=1.3))))
    h.variant('v04', [On(halfway, (-1.5, -1.0, 0), turn=12), On(halfway, (1.2, -1.6, 1.2), turn=-30, roll=9), On(pat, (-2.4, 2.8, 1.8), turn=20), On(pool_(2.6, 0.8), (-2.2, 2.6, 0.02))], [Slot('fruit', (-0.4, -3.6, 0), (9.5, 4.4, 2)), Slot('cream', (3.4, 2.6, 3.3), (3, 3, 2.6)), Slot('savoury', (-0.4, -3.6, 0), (8, 5, 2))])


run()
