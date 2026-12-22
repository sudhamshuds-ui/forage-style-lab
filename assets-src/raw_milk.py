"""
A gable-top carton: tall, square, crisp folds. The front and back lean in to the ridge; each end is
folded in as cartons are, a flat triangle tucked under with a flap folded over either side of it; the
sealed fin stands along the top with its pressed lines. A ribbed screw cap sits square on the slope.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from raw_kit import *

HALF, SHOULDER, RIDGE, TOP, CORNER, FIN = 3.5, 16.2, 19.5, 20.4, 0.26, 0.13
ALONG, ARC = 10, 4


def ring(y, t=0.0, inset=0.0, fat=0.0):
    hx = HALF - inset
    hz = (HALF - inset) * (1 - t) + (FIN + fat) * t
    r = min(CORNER, hz * 0.9)
    full = 0 if t > 0 else 0.07 * math.sin(math.pi * y / SHOULDER)
    out = []
    corners = [(-1, 1), (1, 1), (1, -1), (-1, -1)]
    # On an end, a point sits right on each crease of the tucked triangle (`t` / 2 in from the corners).
    crease = min(0.47, max(0.1, t / 2))
    side_q = np.concatenate([np.linspace(0, crease, 4), np.linspace(crease, 1 - crease, ALONG - 5)[1:-1], np.linspace(1 - crease, 1, 4)])
    front_q = np.linspace(0, 1, len(side_q))
    for f, (ax, az) in enumerate(corners):
        bx, bz = corners[(f + 1) % 4]
        end = f % 2 == 1
        for q in (side_q if end else front_q):
            x = (ax + (bx - ax) * q) * (hx - r) + (ax * r if end else 0)
            z = (az + (bz - az) * q) * (hz - r) + (0 if end else az * r)
            swell = full * math.sin(math.pi * q)
            if end:
                m = min(q, 1 - q)
                x = ax * (hx + swell - 2.3 * t * min(1, m / crease))
            else:
                z = az * (hz + swell)
            out.append((x, y, z, (f + 0.06 + 0.88 * q) / 4))
        for k in range(1, ARC):
            a = math.pi / 2 * k / ARC
            p, q = ((bx, 0), (0, bz)) if end else ((0, bz), (bx, 0))
            out.append((bx * (hx - r) + r * (p[0] * math.cos(a) + q[0] * math.sin(a)), y, bz * (hz - r) + r * (p[1] * math.cos(a) + q[1] * math.sin(a)), (f + 0.94 + 0.12 * k / ARC) / 4))
    return np.array(out)


def carton():
    rows = [ring(0, 0, 0.13), ring(0.05, 0, 0.04), ring(0.14), ring(0.45)] + [ring(y) for y in np.linspace(2, SHOULDER - 1.4, 8)]
    rows += [ring(SHOULDER - d) for d in (0.45, 0.12, 0.02)]
    rows += [ring(SHOULDER + (RIDGE - SHOULDER) * t, t) for t in (0.02, 0.06, 0.16, 0.3, 0.45, 0.6, 0.75, 0.88, 0.96, 1)]
    # The fin: two pressed lines along it.
    for d, fat in ((0.08, 0), (0.2, 0.03), (0.3, -0.02), (0.42, 0.03), (0.54, -0.02), (0.68, 0.02), (0.84, 0.01)):
        rows.append(ring(RIDGE + d, 1, 0, fat))
    rows.append(ring(TOP, 1, 0.05, -0.04))
    n = len(rows[0])
    P, F = loft([np.concatenate([r, r[:1] + A(0, 0, 0, 1)])[:, :3] for r in rows], A(0, 0, 0), A(0, TOP, 0))
    F = [f for f in F if len({tuple(np.round(P[i], 6)) for i in f}) > 2]
    u = np.concatenate([np.concatenate([r[:, 3], r[:1, 3] + 1]) for r in rows] + [[0.5, 0.5]])
    # (The ends of the fin wave a hair.)
    high = np.maximum(0, P[:, 1] - RIDGE) / (TOP - RIDGE)
    v = P[:, 1] / TOP
    P[:, 2] += 0.05 * np.sin(P[:, 0] * 1.1 + 0.8) * high
    del n
    return Part('carton', P, F, np.stack([u, v], axis=1))


def cap():
    a = np.arange(120) * TAU / 120
    ribs = lambda b, y: 1 + 0.03 * np.cos(30 * b) * (ss(0.24, 0.34, y) - ss(1.05, 1.16, y))
    collar = turned('cap', edged([(0, -0.25), (1.52, -0.25), (1.52, 0.24), (0, 0.24)], 0.08), np.arange(48) * TAU / 48)
    top = edged([(0, 0.14), (1.27, 0.14), (1.24, 1.3), (0.98, 1.3), (0.92, 1.24), (0, 1.24)], [0.05, 0.14, 0.03, 0.03])
    top = [p for q in range(len(top) - 1) for p in ([top[q]] + ([top[q] + (top[q + 1] - top[q]) * k / 7 for k in range(1, 7)] if abs(top[q][1] - top[q + 1][1]) > 0.5 else []))] + [top[-1]]
    part = merge([collar, turned('cap', top, a, ribs)])
    part.turn(rotx(math.pi / 2 - math.atan2(HALF - FIN, RIDGE - SHOULDER)))
    return part.move((0, SHOULDER + (RIDGE - SHOULDER) * 0.47, (HALF - FIN) * 0.53 + FIN))


save('milk', [[carton(), cap()]])
