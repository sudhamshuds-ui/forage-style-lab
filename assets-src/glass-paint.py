"""
Light painted on the drinks' five glasses (the user's pick, Variant C, in crystal white): the glasses themselves are
the kitchen's own lathes (src/dishes/kit/glass.ts, `SHAPES`), and these shapes lie on them. The glasses of the hero
dishes carry theirs in their own models (`glassware` in hero_kit.py), from the same `lights`.

v01 highball, v02 rocks, v03 coupe, v04 wine, v05 nick-and-nora. `frame` is the glass's own outside, so each stands as
its glass does; the kitchen does not draw it.
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_kit import *
from lib import new_variant, check_and_export, start

start()

stemmed = lambda foot_, stem, rows: ([(foot_, 0), (foot_ * 0.96, 0.22), (0.42, 0.42), (0.3, 1), (0.3, stem)], [(r, stem + y) for r, y in rows])
# (Each: its foot and stem, then its bowl or wall.)
GLASSES = [
    ([], [(2.75, 0), (2.85, 0.4), (2.95, 6), (3.1, 13.5)]),
    ([], [(3.9, 0), (4.0, 0.5), (4.05, 4), (4.15, 8.5)]),
    stemmed(3.6, 7.5, [(0.5, 0), (2.6, 0.6), (4.2, 1.8), (5.0, 3.3), (5.2, 4.2)]),
    stemmed(3.8, 11, [(0.5, 0), (2.6, 1.0), (3.8, 3.3), (4.1, 6), (3.7, 10)]),
    stemmed(3.1, 6.5, [(0.45, 0), (2.2, 0.7), (3.2, 2.4), (3.4, 4.2), (3.25, 5.6)]),
]
for i, (stand, outer) in enumerate(GLASSES):
    # (A hair above the stem's end: two rings of one height would lie on each other.)
    side = stand + [(r, z + (0.02 if stand and k == 0 else 0)) for k, (r, z) in enumerate(outer)]
    new_variant(f'v0{i + 1}', [('frame', lathe([(0, 0), *side, (0, outer[-1][1])], seg=32, smoothly=False)), *(hem(lathe([(0, 0), *stand, (0, stand[-1][1])], seg=44, smoothly=False)) if stand else ()), *lights(outer)])

check_and_export('glass-paint', 2600, 200)
