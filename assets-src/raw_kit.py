"""
The kit for the raw pantry ingredients (docs/forage-specs/blender-assets-progress.md, "Raw
ingredients"). One script each, `raw_<id>.py`, one file each, `raw-<id>.glb`: one empty per member
(v01, v02, ...), its meshes named by role as the coded form names them.

Frame: CENTIMETRES in the page's own axes, x to the right, y up, z toward the viewer, so a model sits
where the coded one sat and the registry's turn still faces it the right way. `save` turns it into
Blender's axes, builds the meshes there, checks them and exports.

Maps: `uv` and `leaf` (the page's leafMap) go out as UV layers; `own` (the page's ownPos, a point in
its own body's frame) as a mesh attribute. What each means is the skin's business: see the coded form
of the same name in src/ingredients/forms/.

Run one:  blender -b --factory-startup -P assets-src/raw_<id>.py
"""
import math
import os
import sys

import bmesh
import bpy
import numpy as np

from lib import compress

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'public', 'assets', 'food')
TAU = math.pi * 2
A = lambda *v: np.array(v, dtype=float)


# ---------- numbers ----------

def ss(a, b, x):
    t = np.clip((np.asarray(x, dtype=float) - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def bump(x, at, w):
    return np.exp(-(((np.asarray(x, dtype=float) - at) / w) ** 2))


def smin(a, b, k):
    h = np.maximum(k - np.abs(a - b), 0) / k
    return np.minimum(a, b) - h * h * k * 0.25


def smax(a, b, k):
    return -smin(-a, -b, k)


def unit(v):
    v = np.asarray(v, dtype=float)
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)


def wrap(a):
    """An angle brought back to -pi to pi."""
    return (np.asarray(a) + math.pi) % TAU - math.pi


def _hash(i, j, k, seed):
    n = (i * 73856093) ^ (j * 19349663) ^ (k * 83492791) ^ (int(seed) * 2654435)
    n = (n ^ (n >> 13)) * 1274126177
    return ((n ^ (n >> 16)) & 0xffffff) / 0xffffff


def noise(P, freq=1.0, seed=0):
    """Smooth seeded noise at points (n, 3): -1 to 1."""
    P = np.asarray(P, dtype=float) * freq + 100
    i = np.floor(P).astype(np.int64)
    f = P - i
    f = f * f * f * (f * (f * 6 - 15) + 10)
    out = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                w = (f[..., 0] if dx else 1 - f[..., 0]) * (f[..., 1] if dy else 1 - f[..., 1]) * (f[..., 2] if dz else 1 - f[..., 2])
                out = out + w * _hash(i[..., 0] + dx, i[..., 1] + dy, i[..., 2] + dz, seed)
    return out * 2 - 1


def fbm(P, freq=1.0, seed=0, octaves=3):
    return sum(noise(P, freq * 2 ** o, seed + o * 7) * 0.5 ** o for o in range(octaves)) / 1.6


def rotx(a):
    c, s = math.cos(a), math.sin(a)
    return A([1, 0, 0], [0, c, -s], [0, s, c])


def roty(a):
    c, s = math.cos(a), math.sin(a)
    return A([c, 0, s], [0, 1, 0], [-s, 0, c])


def rotz(a):
    c, s = math.cos(a), math.sin(a)
    return A([c, -s, 0], [s, c, 0], [0, 0, 1])


def curve(points, n):
    """`n` + 1 points evenly along a smooth line through `points`."""
    p = [np.asarray(q, dtype=float) for q in points]
    if len(p) == 2:
        dense = [p[0] + (p[1] - p[0]) * t for t in np.linspace(0, 1, 60)]
    else:
        e = [2 * p[0] - p[1]] + p + [2 * p[-1] - p[-2]]
        dense = []
        for i in range(1, len(e) - 2):
            a, b, c, d = e[i - 1:i + 3]
            for t in np.linspace(0, 1, 40, endpoint=False):
                dense.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
        dense.append(p[-1])
    dense = np.array(dense)
    s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(dense, axis=0), axis=1))])
    at = np.linspace(0, s[-1], n + 1)
    return np.stack([np.interp(at, s, dense[:, k]) for k in range(dense.shape[1])], axis=1)


# ---------- meshes: a Part is points, faces and what the skin reads ----------

class Part:
    def __init__(self, role, P, F, uv=None, own=None, leaf=None, thin=False):
        self.role, self.P, self.F, self.thin = role, np.asarray(P, dtype=float), [tuple(int(i) for i in f) for f in F], thin
        n = len(self.P)
        self.uv = np.zeros((n, 2)) if uv is None else np.asarray(uv, dtype=float)
        self.own = None if own is None else np.asarray(own, dtype=float)
        self.leaf = None if leaf is None else np.asarray(leaf, dtype=float)

    def move(self, by):
        self.P = self.P + np.asarray(by, dtype=float)
        return self

    def turn(self, m):
        self.P = self.P @ np.asarray(m).T
        return self


def merge(parts, role=None):
    """Several bodies as one mesh."""
    F, base = [], 0
    for p in parts:
        F += [tuple(i + base for i in f) for f in p.F]
        base += len(p.P)
    cat = lambda name: None if any(getattr(p, name) is None for p in parts) else np.concatenate([getattr(p, name) for p in parts])
    return Part(role or parts[0].role, np.concatenate([p.P for p in parts]), F, cat('uv'), cat('own'), cat('leaf'), parts[0].thin)


def loft(rings, start=True, end=True):
    """
    A skin over a row of rings, each (n, 3). `start` and `end`: True closes that end with a point at
    the ring's middle, a point closes it there, False leaves it open. Returns points and faces.
    """
    rings = [np.asarray(r, dtype=float) for r in rings]
    n = len(rings[0])
    P = [r for r in rings]
    F = []
    for i in range(len(rings) - 1):
        for j in range(n):
            k = (j + 1) % n
            F.append((i * n + j, i * n + k, (i + 1) * n + k, (i + 1) * n + j))
    count = len(rings) * n
    for which, i in ((start, 0), (end, len(rings) - 1)):
        if which is False:
            continue
        P.append((rings[i].mean(axis=0) if which is True else np.asarray(which, dtype=float))[None])
        for j in range(n):
            k = (j + 1) % n
            F.append((count, i * n + k, i * n + j) if i == 0 else (count, i * n + j, i * n + k))
        count += 1
    return np.concatenate(P), F


def frames(path):
    """Two directions square to a path at each of its points, without twisting."""
    path = np.asarray(path, dtype=float)
    t = unit(np.gradient(path, axis=0))
    side = np.cross(t[0], A(0, 1, 0) if abs(t[0][1]) < 0.9 else A(1, 0, 0))
    sides, ups = [], []
    for k in range(len(path)):
        side = side - t[k] * np.dot(side, t[k])
        side = side / np.linalg.norm(side)
        sides.append(side)
        ups.append(np.cross(t[k], side))
    return t, np.array(sides), np.array(ups)


def tube(role, points, radius, n=20, sides=10, section=None, blunt=0.6, uv=None):
    """
    A stem along a smooth line. `radius(t)`; `section(t, a)` scales it round the stem (ridges, an
    oval). Its ends are rounded over by `blunt` of their radius.
    """
    path = curve(points, n)
    t, s, u = frames(path)
    a = np.arange(sides) * TAU / sides
    rings = []

    def ring(k, share, push):
        f = k / n
        r = float(radius(f)) * share * (section(f, a) if section else np.ones(sides))
        return path[k] + t[k] * push + s[k] * (np.cos(a) * r)[:, None] + u[k] * (np.sin(a) * r)[:, None]

    r0, r1 = float(radius(0)) * blunt, float(radius(1)) * blunt
    rings += [ring(0, 0.62, -r0 * 0.8), ring(0, 0.9, -r0 * 0.45)]
    rings += [ring(k, 1, 0) for k in range(n + 1)]
    rings += [ring(n, 0.9, r1 * 0.45), ring(n, 0.62, r1 * 0.8)]
    P, F = loft(rings, path[0] - t[0] * r0, path[-1] + t[-1] * r1)
    return Part(role, P, F, uv)


def spun(role, rows, seg, place, pinch=1.0):
    """
    A round body: `place(v, a)` gives the points at height share v (arrays, 0 the foot to 1 the top)
    and angle a round it (0 toward +x, a quarter turn toward +z). Rows gather at both poles.
    """
    v = 0.5 - 0.5 * np.cos(np.pi * np.linspace(0, 1, rows + 1))
    v = v * pinch + np.linspace(0, 1, rows + 1) * (1 - pinch)
    a = np.arange(seg) * TAU / seg
    rings = [place(np.full(seg, x), a) for x in v[1:-1]]
    ends = [place(np.full(seg, x), a).mean(axis=0) for x in (0, 1)]
    P, F = loft(rings, ends[0], ends[1])
    return Part(role, P, F)


def sheet(role, rows, cols, place, uv=None, leaf=None):
    """A thin open sheet, top up: `place(u, v)` with u along (0 to 1) and v across (-1 to 1), arrays."""
    u, v = np.meshgrid(np.linspace(0, 1, rows + 1), np.linspace(-1, 1, cols + 1), indexing='ij')
    u, v = u.ravel(), v.ravel()
    F = []
    c = cols + 1
    for i in range(rows):
        for j in range(cols):
            F.append((i * c + j, i * c + j + 1, (i + 1) * c + j + 1, (i + 1) * c + j))
    own_uv = np.stack([u, (v + 1) / 2], axis=1) if uv is None else uv(u, v)
    return Part(role, place(u, v), F, own_uv, leaf=None if leaf is None else leaf(u, v), thin=True)


def leaf(role, spine, width, rows=18, cols=8, fold=0.3, petiole=0.1, widest=0.42, tip=1.25, up=(0, 1, 0), twist=0.0, quilt=0.05, veins=7, wave=0.05, teeth=0.0, curl=0.0, seed=1, uv=None):
    """
    A leaf along a smooth line: a short stalk, a blade widest at `widest`, a drawn-out tip; the two
    halves fold up from a sunk midrib, the blade puckers between its side veins, its edge ripples and
    (with `teeth`) is finely toothed; `curl` rolls the edges under. Its map is the leaf skin's.
    """
    path = curve(spine, rows)
    t = unit(np.gradient(path, axis=0))
    side = unit(np.cross(t, np.asarray(up, dtype=float)))
    top = np.cross(side, t)
    length = np.sum(np.linalg.norm(np.diff(path, axis=0), axis=1))

    def place(u, v):
        k = np.rint(u * rows).astype(int)
        b = np.clip((u - petiole) / (1 - petiole), 0, 1)
        # (Widest at `widest`, a rounded shoulder, a longer point.)
        q = b ** (math.log(0.5) / math.log(widest))
        half = width / 2 * np.sin(np.pi * q) ** np.where(q > 0.5, tip * 0.8, 0.75)
        half = half * (1 + teeth * np.abs((u * rows * 1.0) % 2 - 1) * ss(0.02, 0.2, b) * ss(1, 0.85, b))
        stalk = min(0.09, width * 0.045)
        half = np.maximum(half, stalk * (1 - ss(0.9, 1, u)) + 0.004)
        a = np.abs(v)
        body = ss(petiole * 0.7, petiole + 0.12, u)
        tw = twist * u
        rise = a * half * fold * (1 - curl * a * a * 1.6)
        # The side veins run forward: the blade swells between them.
        rise = rise + quilt * width * body * np.abs(np.sin(np.pi * (b * veins - a * 1.5))) ** 0.7 * np.sin(np.pi * np.clip(a, 0, 1)) * (1 - b * 0.5)
        rise = rise - 0.03 * width * body * np.exp(-((a / 0.14) ** 2))
        rise = rise + wave * width * body * a ** 2 * np.sin(b * 9.5 + seed * 1.7 + np.sign(v) * 1.1)
        x = v * half * np.cos(np.arctan(fold) * 0.5)
        across = x * np.cos(tw) - rise * np.sin(tw)
        high = x * np.sin(tw) + rise * np.cos(tw)
        return path[k] + side[k] * across[:, None] + top[k] * high[:, None]

    del length
    return sheet(role, rows, cols, place, uv)


# ---------- bodies from a distance (inside below 0): a mesh laid over them, evenly ----------

def isosurface(fn, lo, hi, step, relax=6, target=None):
    """`_isosurface`, with any pinched edge cut out and the small hole closed again."""
    P, F = _isosurface(fn, lo, hi, step, relax, target)
    return mended(P, F)


def mended(P, F):
    bm = bmesh.new()
    vs = [bm.verts.new(tuple(p)) for p in P]
    for f in F:
        try:
            bm.faces.new([vs[int(i)] for i in f])
        except ValueError:
            pass
    for _ in range(12):
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=2e-5)
        bad = {v for e in bm.edges if len(e.link_faces) != 2 or e.link_loops[0].vert == e.link_loops[1].vert for v in e.verts}
        bad |= {v for v in bm.verts if not v.is_manifold}
        if not bad:
            break
        bmesh.ops.delete(bm, geom=list(bad), context='VERTS')
        loose = [v for v in bm.verts if not v.link_faces]
        bmesh.ops.delete(bm, geom=loose, context='VERTS')
        made = bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if len(e.link_faces) == 1], sides=0)['faces']
        bmesh.ops.triangulate(bm, faces=[f for f in made if f.is_valid])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.verts.index_update()
    P = np.array([v.co[:] for v in bm.verts], dtype=float)
    F = [tuple(v.index for v in f.verts) for f in bm.faces]
    bm.free()
    return P, F


def _isosurface(fn, lo, hi, step, relax=6, target=None):
    """
    A closed, even mesh over `fn(P) = 0` (surface nets), slid along the surface until its points are
    evenly spread and lie on it. `target` triangles: Blender's collapse thins the flat parts first.
    """
    lo, hi = np.asarray(lo, dtype=float), np.asarray(hi, dtype=float)
    dims = np.ceil((hi - lo) / step).astype(int) + 1
    axes = [lo[k] + np.arange(dims[k]) * step for k in range(3)]
    G = np.stack(np.meshgrid(*axes, indexing='ij'), axis=-1)
    V = np.concatenate([fn(part) for part in np.array_split(G.reshape(-1, 3), max(1, G.size // 600000))]).reshape(dims)
    S = V < 0
    if S[0].any() or S[-1].any() or S[:, 0].any() or S[:, -1].any() or S[:, :, 0].any() or S[:, :, -1].any():
        raise ValueError('the body reaches the edge of its box')
    cells = np.array(dims) - 1
    total, count = np.zeros((*cells, 3)), np.zeros(cells)
    corner = lambda d: tuple(slice(d[k], d[k] + cells[k]) for k in range(3))
    for d0 in np.ndindex(2, 2, 2):
        for k in range(3):
            if d0[k]:
                continue
            d1 = tuple(d0[m] + (m == k) for m in range(3))
            a, b = V[corner(d0)], V[corner(d1)]
            cross = (a < 0) != (b < 0)
            with np.errstate(divide='ignore', invalid='ignore'):
                t = np.where(cross, a / (a - b), 0)
            for m in range(3):
                total[..., m] += cross * (d0[m] + (t if m == k else 0))
            count += cross
    used = count > 0
    number = np.full(cells, -1)
    number[used] = np.arange(used.sum())
    P = lo + (np.argwhere(used) + total[used] / count[used][:, None]) * step
    F = []
    for k in range(3):
        m, n = (k + 1) % 3, (k + 2) % 3
        a = np.take(S, range(dims[k] - 1), axis=k)
        b = np.take(S, range(1, dims[k]), axis=k)
        for flip, where in ((False, a & ~b), (True, ~a & b)):
            idx = np.argwhere(where)
            idx = idx[(idx[:, m] > 0) & (idx[:, n] > 0)]
            quad = []
            for dm, dn in ((0, 0), (1, 0), (1, 1), (0, 1)):
                c = idx.copy()
                c[:, m] -= 1 - dm
                c[:, n] -= 1 - dn
                quad.append(number[c[:, 0], c[:, 1], c[:, 2]])
            q = np.stack(quad, axis=1)
            F.append(q[:, ::-1] if flip else q)
    F = np.concatenate(F)

    def onto(P, rounds=3):
        for _ in range(rounds):
            e = step * 0.05
            v = fn(P)
            g = np.stack([fn(P + e * np.eye(3)[k]) - fn(P - e * np.eye(3)[k]) for k in range(3)], axis=1) / (2 * e)
            m = np.sum(g * g, axis=1)
            P = P - np.clip(v / np.maximum(m, 0.04), -step * 0.5, step * 0.5)[:, None] * g
        return P

    def even(P, F, rounds):
        E = np.unique(np.sort(np.concatenate([F[:, [i, (i + 1) % F.shape[1]]] for i in range(F.shape[1])]), axis=1), axis=0)
        deg = np.bincount(E.ravel(), minlength=len(P))[:, None]
        for _ in range(rounds):
            s = np.zeros_like(P)
            np.add.at(s, E[:, 0], P[E[:, 1]])
            np.add.at(s, E[:, 1], P[E[:, 0]])
            P = onto(P + 0.55 * (s / deg - P), 1)
        return onto(P, 2)

    P = even(onto(P), F, relax)
    if target:
        P, F = thinned(P, F, target)
        P = onto(P, 2)
    return P, [tuple(f) for f in F]


def thinned(P, F, target):
    """Blender's Decimate (collapse), down to about `target` triangles."""
    mesh = bpy.data.meshes.new('thin')
    mesh.from_pydata([tuple(p) for p in P], [], [tuple(int(i) for i in f) for f in F])
    obj = bpy.data.objects.new('thin', mesh)
    bpy.context.scene.collection.objects.link(obj)
    now = sum(len(f) - 2 for f in F)
    if now > target:
        m = obj.modifiers.new('thin', 'DECIMATE')
        m.ratio = target / now
        m.use_collapse_triangulate = True
    done = obj.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    P = np.array([v.co[:] for v in done.vertices], dtype=float)
    F = np.array([p.vertices[:] for p in done.polygons]) if len({len(p.vertices) for p in done.polygons}) == 1 else [tuple(p.vertices) for p in done.polygons]
    bpy.data.objects.remove(obj)
    return P, F


def segment(P, a, b):
    """Where along a line each point is nearest (0 to 1), and how far from it."""
    a, b = np.asarray(a, dtype=float), np.asarray(b, dtype=float)
    d = b - a
    t = np.clip(((P - a) @ d) / (d @ d), 0, 1)
    return t, np.linalg.norm(P - a - t[:, None] * d, axis=1)


# ---------- out ----------

def outward(part, at):
    """Turn every body in the part the right way out, each on its own."""
    top = list(range(max(at) + 1))

    def find(i):
        while top[i] != i:
            top[i] = top[top[i]]
            i = top[i]
        return i

    for f in part.F:
        for i in f[1:]:
            top[find(at[i])] = find(at[f[0]])
    volume = {}
    for f in part.F:
        body_ = find(at[f[0]])
        a = part.P[f[0]]
        volume[body_] = volume.get(body_, 0) + sum(np.dot(a, np.cross(part.P[f[i]], part.P[f[i + 1]])) for i in range(1, len(f) - 1))
    part.F = [f[::-1] if volume[find(at[f[0]])] < 0 else f for f in part.F]


def checked(part):
    """The part turned the right way out; a closed one must be closed."""
    seen = {}
    at = [seen.setdefault(tuple(np.round(p, 5)), len(seen)) for p in part.P]
    bm = bmesh.new()
    spots = {}
    for i, p in zip(at, part.P):
        if i not in spots:
            spots[i] = bm.verts.new(tuple(p))
    bad = []
    for f in part.F:
        c = []
        for i in f:
            if spots[at[i]] not in c:
                c.append(spots[at[i]])
        if len(c) > 2:
            try:
                bm.faces.new(c)
            except ValueError:
                bad.append('two faces in one place')
    if not part.thin:
        open_edges = sum(len(e.link_faces) != 2 for e in bm.edges)
        same = sum(len(e.link_loops) == 2 and e.link_loops[0].vert == e.link_loops[1].vert for e in bm.edges)
        if open_edges:
            bad.append(f'{open_edges} open or crossed edges')
        if same:
            bad.append(f'{same} edges wound two ways')
        outward(part, at)
    bm.free()
    return bad


def save(id, variants, kilobytes=700):
    """Set each member down, build its meshes, check them and write raw-<id>.glb."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bad = []
    for v, parts in enumerate(variants):
        name = f'v{v + 1:02d}'
        for p in parts:
            bad += [f'{name} {p.role}: {what}' for what in checked(p)]
        every = np.concatenate([p.P for p in parts])
        lo, hi = every.min(axis=0), every.max(axis=0)
        down = A((lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2)
        empty = bpy.data.objects.new(name, None)
        bpy.context.scene.collection.objects.link(empty)
        for p in parts:
            q = (p.P - down) / 100
            mesh = bpy.data.meshes.new(f'{name}_{p.role}')
            mesh.from_pydata([(a, -c, b) for a, b, c in q], [], p.F)
            loops = np.empty(len(mesh.loops), dtype=np.int32)
            mesh.loops.foreach_get('vertex_index', loops)
            for layer, data in (('UVMap', p.uv), ('leaf', p.leaf)):
                if data is not None:
                    mesh.uv_layers.new(name=layer).data.foreach_set('uv', data[loops].astype(np.float32).ravel())
            if p.own is not None:
                mesh.attributes.new('_OWNPOS', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', p.own.astype(np.float32).ravel())
            mesh.polygons.foreach_set('use_smooth', [True] * len(mesh.polygons))
            obj = bpy.data.objects.new(p.role, mesh)
            obj.parent = empty
            bpy.context.scene.collection.objects.link(obj)
        body = np.concatenate([p.P for p in parts if p.role not in ('stem', 'leaf', 'calyx', 'star', 'curl', 'paper')])
        print(f'raw-{id} {name}: {sum(len(f) - 2 for p in parts for f in p.F)} triangles, body {np.round(np.ptp(body, axis=0), 2)} cm, ' + ', '.join(f'{p.role} {sum(len(f) - 2 for f in p.F)}' for p in parts))
    path = os.path.abspath(os.path.join(OUT, f'raw-{id}.glb'))
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_yup=True, export_apply=True, export_materials='NONE', export_normals=False, export_texcoords=True, export_attributes=True, use_selection=True, export_animations=False, export_cameras=False, export_lights=False, export_extras=False)
    size = os.path.getsize(path) / 1024
    print(f'raw-{id}.glb: {size:.0f} KB')
    if size > kilobytes:
        bad.append(f'the file is {size:.0f} KB, over {kilobytes}')
    compress(path)
    if bad:
        print('\n'.join('FAILED ' + b for b in bad))
        sys.exit(1)


# ---------- fruit: a body from an outline, its maps, the small parts they share ----------

def body(role, outline, rows, seg, shape=None):
    """
    A round body from its outline, (radius, height) from the foot's middle to the top's middle, one
    smooth line. `shape(P, v, a)` sculpts it: points, share along the outline (0 foot, 1 top), angle.
    """
    line = curve([A(r, y) for r, y in outline], 400)
    s = np.linspace(0, 1, 401)

    def place(v, a):
        r, y = np.interp(v, s, line[:, 0]), np.interp(v, s, line[:, 1])
        P = np.stack([r * np.cos(a), y, r * np.sin(a)], axis=1)
        return shape(P, v, a) if shape else P

    return spun(role, rows, seg, place, 0.35)


def turned(role, path, angles, section=None, uv=None):
    """
    Turned on a wheel: a path of (radius, height) from axis to axis, set round the upright axis at
    `angles`. `section(a, y)` scales it (a soft square, ribs). `uv(i)` gives each path point's map.
    """
    path = [A(*p) for p in path]
    a = np.asarray(angles, dtype=float)
    rings = []
    for r, y in path[1:-1]:
        k = r * (section(a, y) if section else np.ones(len(a)))
        rings.append(np.stack([k * np.cos(a), np.full(len(a), y), k * np.sin(a)], axis=1))
    P, F = loft(rings, A(0, path[0][1], 0), A(0, path[-1][1], 0))
    maps = None
    if uv:
        m = [uv(i) for i in range(len(path))]
        maps = np.concatenate([np.repeat([q], len(a), axis=0) for q in m[1:-1]] + [[m[0]], [m[-1]]])
    return Part(role, P, F, maps)


def edged(corners, bevel, n=3):
    """A path through corners, each cut off with a small round bevel (`bevel`, or one per corner)."""
    c = [A(*p) for p in corners]
    out = [c[0]]
    for i in range(1, len(c) - 1):
        b = bevel[i - 1] if hasattr(bevel, '__len__') else bevel
        if not b:
            out.append(c[i])
            continue
        p, q = c[i] + unit(c[i - 1] - c[i]) * b, c[i] + unit(c[i + 1] - c[i]) * b
        out += [(1 - t) ** 2 * p + 2 * t * (1 - t) * c[i] + t * t * q for t in np.linspace(0, 1, n + 1)]
    return out + [c[-1]]


def height_map(part, flag=None):
    """uv: x the height as a share of the body, y the angle round it (or `flag`); own: its own frame, middle at 0."""
    y = part.P[:, 1]
    lo, hi = y.min(), y.max()
    part.uv = np.stack([(y - lo) / (hi - lo), np.full(len(y), flag) if flag is not None else np.arctan2(part.P[:, 2], part.P[:, 0]) / TAU + 0.5], axis=1)
    part.own = part.P - A(0, (lo + hi) / 2, 0)
    return part


def round_scale(P, k):
    """Scale points out from the upright axis."""
    return np.stack([P[:, 0] * k, P[:, 1], P[:, 2] * k], axis=1)


def rested(P, amount):
    """The foot pressed a little flat where it rests."""
    lo = P[:, 1].min() + amount
    P = P.copy()
    P[:, 1] = smax(P[:, 1], np.full(len(P), lo), amount * 1.6)
    return P


# ---------- leafy: closed thin leaves with a real thickness ----------

class Leafy(Part):
    """A closed thin leaf: rings of points along it. Keeps u (along) and c (-1 to 1 across) for its maps."""


def thick_leaf(role, us, around, mid, thick):
    """
    A leaf with a body: `mid(u, c)` its middle surface, `thick(u, c)` its thickness, both over arrays.
    Rings run round its cross-section, so it is one closed skin with soft edges.
    """
    us = np.asarray(us, dtype=float)
    half = around // 2
    psi = np.arange(around) * TAU / around
    c = np.cos(np.pi * np.arange(half + 1) / half)
    U, C = np.meshgrid(us, c, indexing='ij')
    S = mid(U.ravel(), C.ravel()).reshape(len(us), half + 1, 3)
    T = np.broadcast_to(thick(U.ravel(), C.ravel()), U.size).reshape(U.shape)
    n = unit(np.cross(np.gradient(S, axis=0), np.gradient(S, axis=1)))
    # (Near a narrow tip the directions collapse: carry the last good one on.)
    for k in range(1, len(us)):
        flip = np.sum(n[k] * n[k - 1], axis=1) < 0
        n[k][flip] *= -1
    col = np.minimum(np.arange(around), around - np.arange(around))
    push = np.sin(psi)[None, :, None] * T[:, col, None] / 2 * n[:, col]
    P, F = loft(list(S[:, col] + push))
    part = Leafy(role, P, F)
    ends = lambda q, a, b: np.concatenate([q.ravel(), [a, b]])
    part.u = ends(np.repeat(us[:, None], around, axis=1), us[0], us[-1])
    part.c = ends(np.repeat(c[col][None], len(us), axis=0), 0, 0)
    part.top = ends(np.repeat(np.sin(psi)[None], len(us), axis=0), 0, 0)
    part.rows, part.around, part.col = len(us), around, col
    return part


class Pile:
    """What already lies on the table, as a height map: each new leaf settles over it like cloth."""

    def __init__(self, reach=16.0, cell=0.15):
        self.lo, self.cell = -reach, cell
        n = int(2 * reach / cell) + 1
        self.H = np.zeros((n, n))

    def at(self, x, z):
        i = np.clip(np.rint((x - self.lo) / self.cell).astype(int), 0, len(self.H) - 1)
        j = np.clip(np.rint((z - self.lo) / self.cell).astype(int), 0, len(self.H) - 1)
        return self.H[i, j], i, j

    def settle(self, leaf, clear=0.1, soft=10):
        k, a = leaf.rows, leaf.around
        half = a // 2
        G = leaf.P[:k * a].reshape(k, a, 3)
        need = np.maximum(0, self.at(G[..., 0], G[..., 2])[0] + clear - G[..., 1])
        # A point and its partner on the other face rise together.
        columns = np.stack([np.maximum(need[:, j], need[:, (a - j) % a]) for j in range(half + 1)], axis=1)
        rise = columns.copy()
        for _ in range(soft):
            q = np.pad(rise, 1, mode='edge')
            rise = np.maximum(columns, (q[2:, 1:-1] + q[:-2, 1:-1] + q[1:-1, 2:] + q[1:-1, :-2]) / 4)
        G[..., 1] += rise[:, leaf.col]
        leaf.P[:k * a] = G.reshape(-1, 3)
        leaf.P[k * a, 1] += rise[0].mean()
        leaf.P[k * a + 1, 1] += rise[-1].mean()
        self.add(G[:, :half + 1])
        return leaf

    def add(self, S, fine=6):
        k, m = S.shape[:2]
        r, c = np.linspace(0, k - 1, (k - 1) * fine + 1), np.linspace(0, m - 1, (m - 1) * fine + 1)
        i, j = np.minimum(r.astype(int), k - 2), np.minimum(c.astype(int), m - 2)
        fr, fc = (r - i)[:, None, None], (c - j)[None, :, None]
        at = lambda a, b: S[i + a][:, j + b]
        D = (at(0, 0) * (1 - fr) + at(1, 0) * fr) * (1 - fc) + (at(0, 1) * (1 - fr) + at(1, 1) * fr) * fc
        _, x, z = self.at(D[..., 0], D[..., 2])
        for dx in (-1, 0, 1):
            for dz in (-1, 0, 1):
                np.maximum.at(self.H, (np.clip(x + dx, 0, len(self.H) - 1), np.clip(z + dz, 0, len(self.H) - 1)), D[..., 1])
