"""
Spice and zest to finish a dish with (the polish round, P1): small enough to read as a pinch let fall,
never as cut food. One mesh each (`bit`).

v01 v02 chilli flakes, curled as they dry; v03 a crack of pepper; v04 v05 curls of lemon zest.
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_kit import *
from lib import new_variant, check_and_export, start

start()

for k in range(2):
    out = oval(0.2, 0.3 - 0.05 * k, 9, 2.2, 0.22, 3 + k * 2)
    new_variant(f'v{k + 1:02d}', [('bit', bent(slab(out, 0.07, 0.025, (0.35, 0.7), 0.95, rings=1), lambda x, y, z, k=k: (x, y, z + 0.5 * x * x + 0.25 * y * y * (1 - k))))])
new_variant('v03', [('bit', blob(0.1, seed=4, rough=0.35, freq=2.5, rows=5, seg=7, stretch=(1, 1.2, 0.8), u=0.9))])
for k in range(2):
    r = 0.42 + 0.12 * k
    sweep = 2.6 - 0.6 * k
    new_variant(f'v{k + 4:02d}', [('bit', tube([(r * cos(a), r * sin(a), 0.06 + 0.07 * sin(a * 1.5) ** 2) for a in np.linspace(-sweep / 2, sweep / 2, 9)], lambda t: 0.065 * (1 - 0.6 * abs(2 * t - 1) ** 3), 12, 6, flat=1.5, uv=lambda t, a: 0.3 + 0.5 * smooth(-0.5, 1, cos(a))))])

check_and_export('garnish-fleck', 300)
