"""
A squat hot sauce bottle: a soft square body flaring to its base, round shoulders into a short neck, a
collar, a tall ridged screw cap wider at its top, a printed label wrapped all the way round. The sauce
ends in a round-cornered floor and stands on a thick block of clear glass.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from raw_kit import *

BODY, BLOCK, NECK, NECK_TOP = 3.25, 10.4, 1.5, 12.2
LOW, HIGH = 2.44, 8.14
FLOOR, GLASS = 0.7, 1.4
# Points crowd to the four corners, so each is round and the faces stay flat.
n = 80
TH = np.arange(n) * TAU / n + math.pi / 2
ANGLES = TH + 0.17 * np.sin(4 * TH)


def square(a):
    return (np.abs(np.cos(a)) ** 6.5 + np.abs(np.sin(a)) ** 6.5) ** (-1 / 6.5)


def section(a, y):
    return 1 + (square(a) - 1) * (1 - ss(BLOCK - 1.5, BLOCK + 0.2, y))


def wall(y):
    """The bottle's side at a height: a soft triangle of a block, its shoulders flowing into the neck."""
    u = max(0, 2 * y / BLOCK - 1)
    block = 0 if y >= BLOCK else BODY * (1 - 0.11 * float(ss(0, BLOCK, y))) * (1 - u ** 5) ** 0.2
    return float(smax(A(block), A(NECK * float(ss(7.5, 8.5, y))), 1.0)[0])


def sauce():
    ys = np.concatenate([np.linspace(FLOOR + 0.5, LOW, 4), np.linspace(LOW, HIGH, 7)[1:], [8.6, 9.0, 9.3, 9.6, 9.85, 10.05, 10.2, 10.35, 10.5, 10.7, 11.0, 11.6, 12.1]])
    foot = wall(FLOOR + 0.5)
    path = [(0, FLOOR), (foot * 0.6, FLOOR), (foot - 0.5, FLOOR + 0.03), (foot - 0.2, FLOOR + 0.13), (foot - 0.05, FLOOR + 0.3)] + [(wall(y), y) for y in ys] + [(1.3, NECK_TOP), (0, NECK_TOP)]
    return turned('sauce_glow', path, ANGLES, section)


def glass():
    w = lambda y: wall(y) + 0.05
    path = [(0, 0.05), (2.5, 0.05), (2.75, 0), (w(0) - 0.14, 0), (w(0) - 0.03, 0.05), (w(0.16), 0.16), (w(0.7), 0.7), (w(GLASS - 0.2), GLASS - 0.2), (w(GLASS) - 0.02, GLASS - 0.05), (w(GLASS) - 0.12, GLASS), (0, GLASS)]
    return turned('glass', path, ANGLES, section)


def label():
    ys = np.linspace(LOW, HIGH, 7)
    a = np.concatenate([ANGLES, ANGLES[:1] + TAU])
    a = np.roll(ANGLES, n // 2)
    a = np.concatenate([a, a[:1]])
    P, uv = [], []
    for y in ys:
        r = (wall(y) + 0.045) * section(a, y)
        P.append(np.stack([r * np.cos(a), np.full(n + 1, y), r * np.sin(a)], axis=1))
        # u runs once round from the back, the front in the middle.
        share = 1 - ((a + math.pi / 2) % TAU) / TAU
        share[0], share[-1] = 1, 0
        uv.append(np.stack([share, np.full(n + 1, (y - LOW) / (HIGH - LOW))], axis=1))
    c = n + 1
    F = [(i * c + j, i * c + j + 1, (i + 1) * c + j + 1, (i + 1) * c + j) for i in range(len(ys) - 1) for j in range(n)]
    return Part('label', np.concatenate(P), [f[::-1] for f in F], np.concatenate(uv), thin=True)


def collar():
    return turned('collar', edged([(0, 11.05), (1.95, 11.05), (1.95, 11.62), (0, 11.62)], 0.16, 4), np.arange(48) * TAU / 48)


def cap():
    lo, hi = 11.56, 15.0
    ribs = lambda a, y: 1 + 0.035 * np.cos(24 * a) * (1 - ss(hi - 0.75, hi - 0.25, y)) * ss(lo, lo + 0.12, y)
    side = [(2.1 + 0.26 * float(ss(lo, hi - 0.4, y)), y) for y in np.linspace(lo + 0.16, hi - 0.3, 9)]
    path = [(0, lo), (1.96, lo), (2.07, lo + 0.06)] + side + [(2.33, hi - 0.14), (2.24, hi - 0.03), (2.08, hi), (0, hi)]
    return turned('cap', path, np.arange(96) * TAU / 96, ribs)


save('sauce', [[sauce(), glass(), collar(), cap(), label()]])
