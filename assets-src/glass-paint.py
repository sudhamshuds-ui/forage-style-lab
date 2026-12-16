"""
Glass as this painter would paint it (the polish round, P4): a tinted body that can be seen, a soft darker line
where it turns away, a soft band at the rim, and light as a painted shape that follows the bowl, never a white
stripe. Three ways, for the user to choose from, on the sundae's own tulip glass (heroes_final_c.py): the same
profile, foot and wall.

A body, line, one broad light shape; B body, a fuller line and rim, no light; C a stronger body, the light
shape, and the inner wall's own edge.

`edge1`: the glass's outside again, drawn only where it turns from the eye (the `rim` skin), twice in the
kitchen, narrow and wide, so the line is soft. `light1` `light2`: the light shape and a larger, fainter one round it.
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_kit import *
from lib import new_variant, check_and_export, start

start()

tulip = [(1.1, 2.3), (2.1, 3.0), (3.0, 5.2), (3.5, 7.6), (4.3, 9.3)]
T = 0.24
line = soft(tulip, 40)
rs, zs = [p[0] for p in line], [p[1] for p in line]
at = lambda z: float(np.interp(z, zs, rs))


def grown(by):
    """The outside of the bowl as one closed body, a hair larger."""
    return lathe([(0, zs[0] + 0.05)] + [(r + by, z) for r, z in line] + [(rs[-1] - 0.2, zs[-1] + 0.02), (rs[-1] - 0.5, zs[-1] - 0.4), (0, zs[-1] - 0.6)], 26, 48)


def inner(by):
    return lathe([(0, zs[0] + 0.5)] + [(max(0.2, r - by), z + 0.12) for r, z in line[:-2]] + [(0, zs[-1] - 0.9)], 24, 44)


def light(a0, w, z0, z1, off, bow=0.22):
    """A light shape on the bowl: broad in the middle, its ends round, bowed with the glass."""
    def p(u, v):
        z = z0 + (z1 - z0) * u
        f = 4 * u * (1 - u)
        a = a0 + bow * (f - 0.5) + (v - 0.5) * w * (0.12 + 0.88 * f ** 0.55) * (1 + 0.14 * sin(u * 7))
        return ((at(z) + off) * cos(a), (at(z) + off) * sin(a), z)
    return thick(16, 6, p, 0.02, (0.5, 0.5))


foot_ = foot(2.9, 0.5, 2.3)
body = tumbler(tulip, T, 44)
rim = lambda w, hh: hoop(rs[-1] - T * 0.5, zs[-1] + 0.02, w, hh, 48)

# One set of parts; the kitchen picks those each variant has, and how strongly each is laid on (heroBuild.ts).
new_variant('v01', [('body', body), ('foot', foot_), ('edge1', grown(0.025)), ('inner', inner(T + 0.12)), ('rim', rim(0.2, 0.17)),
                    ('light2', light(-2.07, 0.6, 4.4, 8.65, 0.05)), ('light1', light(-2.07, 0.35, 5.0, 8.25, 0.07)), ('light3', light(-0.95, 0.16, 5.4, 7.2, 0.06, 0.1))])

check_and_export('glass-paint', 13500, 300)
