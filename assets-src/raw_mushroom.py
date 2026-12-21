"""
Seven chestnut mushrooms fallen in a small heap, where the approved heap has them: each tipped over,
resting on its cap's rim and the end of its stem. Domed caps a little out of round, the rim rolled under,
real gills in thin blades, a ragged collar, a stout stem that swells to its trimmed foot.
Skin map: uv.x which part (0 cap, 0.5 gills, 1 stem), uv.y how far out or along; own each one's upright
frame, its number added to the height in tens.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from raw_kit import *

# Foot (x, z); the way it points, foot to cap; the way its own x points; cap, full height, stem, rim height.
HEAP = [[-0.83, 0.66, -0.2, 0.6, -0.78, 0.8, -0.36, -0.48, 2.7, 4.41, 1.02, 2.51], [1.56, 0.13, 0.18, 0.54, 0.82, 0.25, 0.78, -0.57, 2.52, 4.64, 1.0, 2.55], [3.23, 8.23, 0.29, 0.51, -0.81, -0.81, -0.32, -0.49, 2.36, 4.46, 0.94, 2.46], [-2.2, 4.7, 0.61, 0.56, 0.55, 0.77, -0.57, -0.27, 2.32, 3.95, 0.89, 2.17], [-3.05, 1.07, -0.51, 0.59, 0.63, -0.08, -0.76, 0.65, 2.32, 3.85, 0.92, 2.11], [-2.43, -3.86, 0.38, 0.58, -0.72, 0.71, 0.32, 0.63, 2.18, 3.6, 0.82, 2.09], [2.34, -4.5, -0.04, 0.57, -0.82, -0.98, -0.18, -0.08, 2.5, 4.51, 0.98, 2.38]]
SEG = 64
a = np.arange(SEG) * TAU / SEG
blade = np.where(np.arange(SEG) % 2 == 0, 1.0, -1.0)
heap = []
for n, (x, z, ax, ay, az, rx, ry, rz, cap, tall, stem, rim) in enumerate(HEAP):
    rnd = np.random.default_rng(60 + n)
    dome = tall - rim
    p1, p2, p3 = rnd.uniform(0, TAU, 3)
    wob = 0.03 * np.cos(2 * a + p1) + 0.02 * np.cos(3 * a + p2)
    dent = rnd.uniform(0.02, 0.06) * np.exp(-((wrap(a - p3) / 0.5) ** 2))
    lift = 0.09 * np.cos(2 * a + p2) + 0.05 * np.cos(5 * a + p1)
    bend, turn = rnd.uniform(0.05, 0.22), rnd.uniform(0, TAU)
    rings, maps = [], []

    def ring(r, y, u, v):
        r, y = np.broadcast_to(r, (SEG,)), np.broadcast_to(y, (SEG,))
        # The stem bends a little under the cap.
        off = bend * ss(rim, 0, y) ** 2
        rings.append(np.stack([r * np.cos(a) + off * math.cos(turn), y, r * np.sin(a) + off * math.sin(turn)], axis=1))
        maps.append(np.tile([u, v], (SEG, 1)))

    for q in (0.09, 0.2, 0.33, 0.47, 0.61, 0.74, 0.86, 0.95):
        t = q * math.pi / 2
        ring(cap * math.sin(t) ** 0.9 * (1 + (wob - dent) * q), rim + dome * math.cos(t) ** 1.12 + lift * q ** 3, 0, q)
    ring(cap * (1 + wob - dent), rim - 0.02 + lift, 0.03, 1)
    ring(cap * 0.985 * (1 + wob - dent), rim - 0.2 + lift, 0.17, 1)
    ring(cap * 0.92 * (1 + wob - dent), rim - 0.33 + lift, 0.3, 1)
    ring(cap * 0.85 * (1 + wob - dent), rim - 0.3 + lift * 0.9, 0.42, 0.95)
    # The gills: every other line a blade's edge, hanging lower than the gap beside it.
    for q in (0.12, 0.4, 0.7, 0.93):
        ring(cap * 0.85 + (stem * 1.12 - cap * 0.85) * q + 0 * a, rim - 0.26 + 0.5 * q ** 1.4 + lift * (1 - q) - blade * 0.1 * math.sin(math.pi * min(1, q * 1.02)) ** 0.5, 0.5, 1 - q)
    foot = 1 + 0.04 * np.cos(2 * a + p3) + 0.025 * np.cos(3 * a + p1)
    ring(stem * 1.03 * foot, rim + 0.02, 0.66, 0.05)
    ring(stem * 1.12 * (foot + 0.05 * np.sin(7 * a + p2)), rim - 0.32, 0.75, 0.15)
    for q, k in ((0.3, 1.0), (0.5, 0.98), (0.7, 1.06), (0.88, 1.17)):
        ring(stem * k * foot, rim * (1 - q) + 0.05, 1, q)
    ring(stem * 1.12 * foot, 0.1 + 0.03 * np.cos(a + p1), 1, 1)
    ring(stem * 0.95 * foot, 0.0 + 0.03 * np.cos(a + p1), 1, 1)
    ring(stem * 0.5 * foot, 0.05, 1, 1)
    P, F = loft(rings, A(0, tall - 0.02, 0), rings[-1].mean(axis=0) + A(0, 0.03, 0))
    m = Part('cap', P, F, np.concatenate([*maps, [[0, 0], [1, 1]]]))
    m.P[:, 1] += 0.05 * fbm(P, 0.7, 30 + n) * ss(rim, rim + 0.5, P[:, 1])
    m.own = m.P + A(0, 10 * n, 0)
    # Tipped until its rim and its foot are level, facing the way the approved one lies.
    way, roll = unit(A(ax, 0, az)), unit(A(rx, ry, rz))
    old = A(ax, ay, az)
    head, base = m.P[m.P[:, 1] > rim - 0.7], m.P[m.P[:, 1] < 0.7]

    def turned(tilt):
        up = way * math.cos(tilt) + A(0, math.sin(tilt), 0)
        # The roll carried over from the approved pose by the smallest turn.
        s = unit(roll - up * (roll @ up))
        return np.stack([s, up, np.cross(s, up)], axis=1)

    lo, hi = 0.15, 1.4
    for _ in range(30):
        t = (lo + hi) / 2
        M = turned(t)
        lo, hi = (t, hi) if (head @ M.T)[:, 1].min() < (base @ M.T)[:, 1].min() else (lo, t)
    m.turn(turned(t))
    m.move(A(x, -m.P[:, 1].min(), z))
    heap.append(m)
save('mushroom', [[merge(heap)]])
