"""
A raw drumstick at rest: a full bulb with a groove between its two big muscles, a slim shank, the skin
drawn back and gathered in folds where it ends, bare meat and tendon below it, then the bone and its
knuckle: two lobes side by side with a dip between them. The bulb and the knuckle both touch the table.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from raw_kit import *

# Built along an axis: u from the bulb's end (cm), v up, w across.
FAT, AT, TAIL, STOP, KNOB, LAST = 2.75, 3.6, 6.0, 12.9, 14.25, 14.95
SKIN = 0.13
cv = lambda u: 0.18 * np.sin(np.pi * u / 13)
cw = lambda u: 0.32 * np.sin(np.pi * u / 14) - 0.1
hem = lambda a: 10.4 + 0.6 * np.cos(a - 2.1) + 0.25 * np.cos(2 * a + 0.7) + 0.1 * np.cos(5 * a + 2.0)
band = lambda x, a, b, c, d: ss(a, b, x) * (1 - ss(c, d, x))


def girth(u):
    t = np.where(u < AT, (u - AT) / (AT + 0.05), (u - AT) / TAIL)
    bulb = FAT * np.sqrt(np.maximum(0, 1 - t * t)) * np.where(u < AT, 1, 1 - 0.25 * t * t)
    shank = np.where(u < 3.5, -2, 1.08 - 0.36 * np.clip((u - 4) / (STOP - 4), 0, 1))
    end = np.sqrt(np.maximum(0, 1 - (np.maximum(u - 11.6, 0) / (STOP - 11.6)) ** 2)) * 0.45 + 0.55 * (1 - ss(11.6, STOP, u))
    return smax(bulb, np.where(u > 11.6, shank * end, shank), 1.1)


U = np.linspace(-0.8, STOP + 0.5, 1500)
G = girth(U)


def meat(P):
    u, v, w = P.T
    dv, dw = v - cv(u), w - cw(u)
    a = np.arctan2(dv, dw)
    r = np.interp(u, U, G)
    on = 1 - ss(6, 9, u)
    swell = lambda at, k: np.exp((np.cos(a - at) - 1) / k)
    s = 1 + on * (0.03 * np.sin(2 * a + 1 + 0.3 * u) + 0.02 * np.sin(3 * a + 4 + 0.4 * u) + 0.035 * np.cos(3 * a - 0.6 + 0.08 * u))
    s = s - 0.12 * swell(0.85 + 0.11 * u, 0.045) * band(u, 0.6, 2.4, 6.5, 9.5) - 0.05 * swell(-2.4 + 0.08 * u, 0.05) * band(u, 1.5, 3.2, 6, 8.5) + 0.03 * swell(-1.9, 0.4) * band(u, 1, 3, 5, 8)
    # Tendons down the bare shank, and the shank itself never a clean pipe.
    s = s + 0.05 * np.cos(5 * a + 0.5 * u) * band(u, 9.8, 11, 12, 12.7)
    # Loose skin in soft folds round the leg before its hem; a pucker at the far end where it was cut.
    to = hem(a) - u
    s = s + 0.045 * np.sin(to * 3.9 + 1.1 * np.cos(a) + 0.7 * np.sin(2 * a)) * band(to, 0.15, 0.6, 1.8, 3.4)
    s = s + 0.025 * np.sin(7 * a + 2 * np.sin(u)) * band(u, -0.2, 0.3, 0.9, 1.8)
    r = r * s + SKIN * (1 - ss(-0.3, 0.25, u - hem(a))) * ss(0.05, 0.6, r) + 0.04 * noise(P, 0.6, 3) * ss(0.05, 0.6, r)
    d = np.hypot(dv / 0.88, dw / (1 - 0.06 * on)) - r
    return np.where((u < -0.6) | (u > STOP + 0.4), 1, d)


def bone(P):
    u, v, w = P.T
    dv, dw = v - cv(u), w - cw(u)
    along = np.clip(u, 11, KNOB - 0.3)
    shaft = np.sqrt((u - along) ** 2 + dv ** 2 + dw ** 2) - 0.5 * (1 + 0.12 * ss(12, 14, u))
    c, s = math.cos(0.4), math.sin(0.4)
    kv, kw = dv * c - dw * s, dv * s + dw * c
    knob = lambda off, size: np.sqrt(((u - KNOB) / 0.9) ** 2 + ((kv + 0.02) / 0.8) ** 2 + ((kw - off) / 0.95) ** 2) * size - size
    d = smin(knob(0.43, 0.6), knob(-0.41, 0.55), 0.14)
    d = smin(smin(shaft, d, 0.5), np.sqrt(((u - KNOB + 0.5) / 1.2) ** 2 + (kv - 0.3) ** 2 + (kw * 0.9) ** 2) - 0.42, 0.32)
    return d + 0.02 * noise(P, 1.6, 8)


P, F = isosurface(meat, (-1.013, -3.309, -3.409), (13.7, 3.4, 3.6), 0.17, relax=5, target=12800)
Q, G2 = isosurface(bone, (10.113, -1.509, -1.709), (15.7, 1.9, 1.8), 0.115, relax=5, target=4000)
round_ = lambda P: np.arctan2(P[:, 1] - cv(P[:, 0]), P[:, 2] - cw(P[:, 0]))
leg = Part('meat_glow', P, F, np.stack([P[:, 0], hem(round_(P)) - P[:, 0]], axis=1))
knuckle = Part('knuckle', Q, G2, np.repeat((LAST - Q[:, :1]), 2, axis=1))
# Tipped until the bulb, settled 0.14 cm flat, and the knuckle rest on one table.
lo, hi = 0, 0.4
for _ in range(40):
    tip = (lo + hi) / 2
    m = rotz(-tip)
    gap = (P @ m.T)[:, 1].min() - (Q @ m.T)[:, 1].min()
    lo, hi = (tip, hi) if gap < -0.14 else (lo, tip)
leg.turn(rotz(-tip)), knuckle.turn(rotz(-tip))
floor = knuckle.P[:, 1].min()
leg.P[:, 1] = np.maximum(smax(leg.P[:, 1], np.full(len(leg.P), floor), 0.05), floor)
leg.P[:, 1] -= leg.P[:, 1].min()
knuckle.P[:, 1] -= floor
save('chicken', [[leg, knuckle]])
