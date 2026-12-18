"""
Small cut pieces for fillings, toppings and garnish (final round, G2 and G3): never a big cube. One
mesh each (`bit`), painted in the ingredient's own cooked colour by the kitchen; a filling is dozens
of them pressed into a mass (fill-mass.py). Maps: x 0 the pale inside to 1 the skin or browned edge.

v01 to v03 dice, v04 to v06 torn chunks, v07 v08 grated shreds, v09 v10 leaf shreds, v11 v12 fish
flakes, v13 v14 onion and pepper slivers, v15 rice grains, v16 v17 soft lumps (smashed avocado,
scrambled egg), v18 v19 broccoli tips, v20 v21 little mushroom slices, v22 a garlic chip, v23 a berry.
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_kit import *
from lib import new_variant, check_and_export, start

start()
N = [0]


def bit(part):
    N[0] += 1
    new_variant(f'v{N[0]:02d}', [('bit', part)])


# Dice: a knife's cut, so nearly square, but no two alike, their corners soft.
for k, (a, b, h) in enumerate(((0.30, 0.27, 0.5), (0.33, 0.25, 0.44), (0.26, 0.29, 0.56))):
    out = [(x * (1 + 0.1 * sin(i * 1.3 + k)), y * (1 + 0.08 * cos(i * 0.9 + k * 2))) for i, (x, y) in enumerate(oval(a, b, 12, 4.5))]
    bit(slab(out, h, 0.1, (0.3 + 0.1 * k, 0.5), 0.78, rings=1, top=lambda x, y: 0.12 * x + 0.05 * k * y))

# Torn chunks: longer than wide, ragged, flat enough to lie.
for k in range(3):
    bit(blob(0.42, seed=3 + k * 2.7, rough=0.3, freq=1.5, rows=6, seg=9, stretch=(0.8 + 0.1 * k, 1.35 - 0.12 * k, 0.72), uv=lambda x, y, z: 0.3 + 0.65 * smooth(-0.1, 0.32, z + 0.2 * wob(x * 3, y * 3, z * 3, 2))))

# Grated: a thin curled shred.
for k in range(2):
    c = 0.22 + 0.16 * k
    bit(tube([(0, -0.75, 0.05), (c, -0.25, 0.16), (c * 0.8, 0.3, 0.12), (-0.1, 0.8, 0.06)], lambda t: 0.1 - 0.03 * abs(2 * t - 1), 7, 6, flat=0.6, uv=lambda t, a: 0.35 + 0.3 * t))

# Leaf shreds: a narrow ribbon of leaf, waved.
for k in range(2):
    bit(thick(8, 2, lambda u, v, k=k: ((v - 0.5) * 0.46 + 0.28 * sin(u * 4 + k), (u - 0.5) * 2.3, 0.2 + 0.17 * sin(u * 7 + k * 2) + 0.1 * (v - 0.5)), 0.07, (0.4, 0.75)))

# Fish flakes: a curved plate with the flake's own steps.
for k in range(2):
    bit(bent(slab(oval(0.42, 0.62 + 0.1 * k, 12, 2.6, 0.08, k + 1), 0.26, 0.1, (0.15, 0.5), 0.8, rings=3, top=lambda x, y: 0.05 * sin(y * 9)), lambda x, y, z: (x, y, z + 0.25 * x * x + 0.16 * y * y)))

# Slivers: a short arc of onion or pepper.
for k in range(2):
    r = 0.75 + 0.2 * k
    bit(tube([(r * cos(a), r * sin(a), 0.11) for a in np.linspace(-0.85, 0.85, 8)], 0.12, 8, 6, flat=1.15, uv=lambda t, a: 0.25 + 0.65 * smooth(-0.2, 0.9, cos(a))))

# Rice: five grains lying any way.
r = chance(5)
bit(join(*[tube([(x - 0.3 * cos(a), y - 0.3 * sin(a), z), (x, y, z + 0.03), (x + 0.3 * cos(a), y + 0.3 * sin(a), z)], lambda t: 0.095 * (1 - 0.5 * abs(2 * t - 1) ** 3), 4, 6, u=0.4) for x, y, z, a in ((0, 0, 0.1, 0.4), (0.34, 0.22, 0.11, 1.9), (-0.32, 0.2, 0.1, 2.6), (0.12, -0.34, 0.12, 1.2), (-0.12, 0.05, 0.27, 2.0))]))

# Soft lumps: smashed avocado, scrambled egg.
for k in range(2):
    bit(blob(0.45, seed=9 + k * 3, rough=0.22, freq=1.8, rows=7, seg=10, stretch=(1.0, 1.25, 0.7), foot=0.35, uv=lambda x, y, z: 0.35 + 0.35 * wob(x * 4, y * 4, z * 4, 1)))

# Broccoli tips: a tight head on a stub.
for k in range(2):
    head = lambda x, y, z, k=k: blob(0.2, seed=k + x * 5, rough=0.22, freq=2.5, rows=5, seg=7, uv=lambda *_: 0.75)
    bit(join(tube([(0, 0, 0), (0, 0, 0.42)], 0.13, 3, 6, u=0.15, smoothly=False), *[place(head(x, y, z), (x, y, z)) for x, y, z in ((0, 0, 0.66), (0.22, 0.04, 0.54), (-0.18, 0.14, 0.55), (-0.04, -0.22, 0.54), (0.1, 0.24, 0.5))]))

# Little mushroom slices: cap and stem seen flat.
shroom = [(-0.13, -0.62), (0.13, -0.62), (0.15, -0.1), (0.62, -0.12), (0.66, 0.12), (0.42, 0.45), (0, 0.58), (-0.42, 0.45), (-0.66, 0.12), (-0.62, -0.12), (-0.15, -0.1)]
for k in range(2):
    bit(slab(rounded([(x * (1 - 0.1 * k), y + 0.05 * k * x) for x, y in shroom], 0.12, 20), 0.2, 0.07, (0.1, 0.25), 0.95, rings=1))

bit(slab(oval(0.42, 0.55, 14, 2.3, 0.08), 0.12, 0.05, (0.2, 0.6), 0.9, rings=2, top=lambda x, y: 0.12 * x * x + 0.08 * y * y))
bit(blob(0.42, seed=2, rough=0.05, rows=7, seg=10, u=0.6))

check_and_export('fill-bits', 600)
