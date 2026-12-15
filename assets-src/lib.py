"""
Shared helpers for the food assets. Every family script models in CENTIMETRES with Blender's axes
(Z up, the long side along Y, the flat side of a half toward +Y) and this file turns that into one
GLB per family: one empty per variant (v01, v02, ...), its meshes named by role.

Run one family:   blender -b --factory-startup -P assets-src/<family-id>.py
Look at it too:   blender -b --factory-startup -P assets-src/<family-id>.py -- --sheet out.png

Nothing random is used but seeded noise, so a script always writes the same file.
"""
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Euler, Matrix, Vector, geometry, noise

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'public', 'assets', 'food')
TAU = math.pi * 2


def start():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = 'METRIC'
    bpy.context.scene.unit_settings.scale_length = 1.0


def smooth(a, b, x):
    t = min(1.0, max(0.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def wob(x, y, z, seed=0.0):
    """Soft seeded noise, about -1 to 1."""
    return noise.noise(Vector((x + seed * 17.3, y - seed * 9.1, z + seed * 5.7))) * 1.6


# ---------- shapes: each returns (points, faces, uvs), in cm ----------

def join(*parts):
    points, faces, uvs = [], [], []
    for p, f, u in parts:
        base = len(points)
        points += [tuple(q) for q in p]
        faces += [tuple(i + base for i in face) for face in f]
        uvs += list(u)
    return points, faces, uvs


def moved(part, matrix):
    p, f, u = part
    return [tuple(matrix @ Vector(q)) for q in p], f, u


def spun(rows, segments, point, uv, start=0.0, sweep=TAU):
    """
    A skin run round the upright axis: `point(k, a)` for row k (top to bottom) at angle a. A full
    sweep closes on itself; the first and last rows are single points (the poles).
    """
    closed = abs(sweep - TAU) < 1e-6
    n = segments if closed else segments + 1
    points, uvs, faces = [], [], []
    for k in range(rows + 1):
        for j in range(n):
            a = start + sweep * j / segments
            points.append(point(k, a))
            uvs.append(uv(k, a))
    for k in range(rows):
        for j in range(segments):
            j2 = (j + 1) % n
            faces.append((k * n + j, (k + 1) * n + j, (k + 1) * n + j2, k * n + j2))
    return points, faces, uvs


def sheet(rows, cols, point, uv):
    """A thin open sheet (a leaf), its top facing up."""
    points, uvs, faces = [], [], []
    for i in range(rows + 1):
        for j in range(cols + 1):
            u, v = i / rows, j / cols * 2 - 1
            points.append(point(u, v))
            uvs.append(uv(u, v))
    c = cols + 1
    for i in range(rows):
        for j in range(cols):
            faces.append((i * c + j, i * c + j + 1, (i + 1) * c + j + 1, (i + 1) * c + j))
    return points, faces, uvs


def rod(path, radius, sides=6, uv=lambda t, a: (0.5, 0.5)):
    """A round stem along a list of points, closed at both ends."""
    path = [Vector(p) for p in path]
    points, uvs, faces = [], [], []
    for i, p in enumerate(path):
        t = i / (len(path) - 1)
        along = (path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]).normalized()
        side = along.cross(Vector((0, 0, 1)) if abs(along.z) < 0.9 else Vector((1, 0, 0))).normalized()
        up = side.cross(along)
        r = radius(t) if callable(radius) else radius
        for j in range(sides):
            a = TAU * j / sides
            points.append(tuple(p + (side * math.cos(a) + up * math.sin(a)) * r))
            uvs.append(uv(t, a))
    for i in range(len(path) - 1):
        for j in range(sides):
            k = (j + 1) % sides
            faces.append((i * sides + j, i * sides + k, (i + 1) * sides + k, (i + 1) * sides + j))
    for i, p, t in ((0, path[0], 0), (len(path) - 1, path[-1], 1)):
        points.append(tuple(p))
        uvs.append(uv(t, 0))
        mid = len(points) - 1
        for j in range(sides):
            k = (j + 1) % sides
            faces.append((mid, i * sides + k, i * sides + j) if i == 0 else (mid, i * sides + j, i * sides + k))
    return points, faces, uvs


def filled(outline, inner):
    """A flat face: a 2D outline filled, with extra points inside. Returns 2D points and triangles."""
    n = len(outline)
    verts = [Vector(p) for p in outline] + [Vector(p) for p in inner]
    edges = [(i, (i + 1) % n) for i in range(n)]
    out, _, faces, *_ = geometry.delaunay_2d_cdt(verts, edges, [], 1, 1e-5)
    return [tuple(p) for p in out], [tuple(f) for f in faces]


def inset(loop, by):
    """A closed counter-clockwise 2D loop moved inward."""
    out = []
    n = len(loop)
    for i in range(n):
        ax, ay = loop[i - 1]
        bx, by2 = loop[(i + 1) % n]
        dx, dy = bx - ax, by2 - ay
        d = math.hypot(dx, dy) or 1
        out.append((loop[i][0] - dy / d * by, loop[i][1] + dx / d * by))
    return out


def inside(p, loop):
    c = False
    j = len(loop) - 1
    for i in range(len(loop)):
        (xi, yi), (xj, yj) = loop[i], loop[j]
        if (yi > p[1]) != (yj > p[1]) and p[0] < (xj - xi) * (p[1] - yi) / (yj - yi) + xi:
            c = not c
        j = i
    return c


def to_line(p, line, closed=False):
    """How far a 2D point is from a line of points."""
    best = 1e9
    n = len(line)
    for i in range(n if closed else n - 1):
        (ax, ay), (bx, by) = line[i], line[(i + 1) % n]
        dx, dy = bx - ax, by - ay
        t = max(0, min(1, ((p[0] - ax) * dx + (p[1] - ay) * dy) / (dx * dx + dy * dy + 1e-12)))
        best = min(best, math.hypot(p[0] - ax - dx * t, p[1] - ay - dy * t))
    return best


# ---------- variants ----------

VARIANTS = []


def new_variant(name, meshes, pose=None):
    """
    One variant: `meshes` is [(role, (points, faces, uvs)), ...] in cm, in the body's own upright
    frame. `pose` (a rotation Matrix) is how it lies: it goes on the mesh nodes, so the loader can
    read each point's own place first. It is then set down on z = 0 with its middle over the origin.
    """
    empty = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(empty)
    pose = (pose or Matrix()).to_4x4()
    low = Vector((1e9, 1e9, 1e9))
    high = -low
    for _, (points, _, _) in meshes:
        for p in points:
            q = pose @ Vector(p)
            low = Vector(map(min, low, q))
            high = Vector(map(max, high, q))
    shift = Vector((-(low.x + high.x) / 2, -(low.y + high.y) / 2, -low.z)) / 100
    for role, (points, faces, uvs) in meshes:
        # (The role is kept on the object: Blender renames a second object of the same name.)
        mesh = bpy.data.meshes.new(f'{name}_{role}')
        mesh.from_pydata([(p[0] / 100, p[1] / 100, p[2] / 100) for p in points], [], faces)
        layer = mesh.uv_layers.new(name='UVMap')
        index = np.empty(len(mesh.loops), dtype=np.int32)
        mesh.loops.foreach_get('vertex_index', index)
        layer.data.foreach_set('uv', np.asarray(uvs, dtype=np.float32)[index].ravel())
        mesh.polygons.foreach_set('use_smooth', [True] * len(mesh.polygons))
        mesh.validate()
        obj = bpy.data.objects.new(f'{name}_{role}', mesh)
        obj['role'] = role
        obj.parent = empty
        obj.matrix_local = Matrix.Translation(shift) @ pose
        bpy.context.scene.collection.objects.link(obj)
    VARIANTS.append((name, empty, high - low))
    return empty


def whole(objects):
    """All of a variant's meshes as one body (points in the same place made one), and where each face came from."""
    bm = bmesh.new()
    at, source, bad = {}, {}, []
    for o in objects:
        mesh = o.data
        points = []
        for v in mesh.vertices:
            key = tuple(round(c * 1e6) for c in v.co)
            if key not in at:
                at[key] = bm.verts.new(v.co)
            points.append(at[key])
        for polygon in mesh.polygons:
            corners = []
            for i in polygon.vertices:
                if points[i] not in corners:
                    corners.append(points[i])
            # (A pole's flat faces have no area: the loader drops them too.)
            if len(corners) < 3:
                continue
            try:
                source[bm.faces.new(corners)] = (o, polygon.index)
            except ValueError:
                bad.append('two faces in the same place')
    bm.normal_update()
    return bm, source, bad


def make_solid(empty, thin):
    """
    Turn every face outward, the cap's skin and the knife's faces as one closed body (each mesh alone
    is an open shell, and they were wound against each other). Returns what is still wrong: an open or
    crossed edge, two neighbours wound the same way, a body inside out. `thin` leaves stay open.
    """
    objects = list(empty.children)
    if not thin:
        bm, source, _ = whole(objects)
        was = {f: f.normal.copy() for f in bm.faces}
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        bm.normal_update()
        for f, (o, i) in source.items():
            if f.normal.dot(was[f]) < 0:
                o.data.polygons[i].flip()
        bm.free()
        for o in objects:
            o.data.update()
    bm, _, bad = whole(objects)
    open_edges = sum(len(e.link_faces) == 1 for e in bm.edges)
    crossed = sum(len(e.link_faces) > 2 for e in bm.edges)
    same = sum(len(e.link_loops) == 2 and e.link_loops[0].vert == e.link_loops[1].vert for e in bm.edges)
    if open_edges and not thin:
        bad.append(f'{open_edges} open edges')
    if crossed:
        bad.append(f'{crossed} edges with more than two faces')
    if same:
        bad.append(f'{same} edges wound the same way twice')
    if not thin and bm.calc_volume(signed=True) <= 0:
        bad.append('inside out')
    bm.free()
    return bad


def triangles(obj):
    return sum(len(p.vertices) - 2 for p in obj.data.polygons)


def check_and_export(family, budget, kilobytes=300, thin=()):
    """Check every variant (`thin`: open leaf shells, not solid), write the GLB, then (with `-- --sheet file.png`) draw the family from 3 sides."""
    bad = []
    for name, empty, size in VARIANTS:
        bad += [f'{name}: {what}' for what in make_solid(empty, name in thin)]
        tris = sum(triangles(o) for o in empty.children)
        print(f'{family} {name}: {tris} triangles, {size.y:.2f} x {size.x:.2f} x {size.z:.2f} cm (l x w x h), {", ".join(o["role"] for o in empty.children)}')
        if tris > budget:
            bad.append(f'{name} has {tris} triangles, over {budget}')
    path = os.path.abspath(os.path.join(OUT, f'{family}.glb'))
    os.makedirs(os.path.dirname(path), exist_ok=True)
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    # Objects take their role as their name only for the export (one variant at a time would
    # collide, so Blender's own .001 endings are left on: the loader takes them off).
    for o in bpy.data.objects:
        if o.type == 'MESH':
            o.name = o['role']
            del o['role']
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_yup=True, export_apply=True, export_materials='NONE', export_normals=True, export_texcoords=True, use_selection=True, export_animations=False, export_cameras=False, export_lights=False, export_extras=False)
    size = os.path.getsize(path) / 1024
    print(f'{family}.glb: {size:.0f} KB')
    if size > kilobytes:
        bad.append(f'the file is {size:.0f} KB, over {kilobytes}')
    if '--sheet' in argv:
        contact_sheet(argv[argv.index('--sheet') + 1])
    if bad:
        print('\n'.join('FAILED ' + b for b in bad))
        sys.exit(1)


def contact_sheet(path):
    """Each variant (a column) from three sides (the rows): the kitchen's own view, above, and the side."""
    scene = bpy.context.scene
    widest = max(max(s.x, s.y, s.z) for _, _, s in VARIANTS) / 100 * 1.25
    views = [Euler((math.radians(32), 0, math.radians(20))), Euler((0, 0, 0)), Euler((math.radians(80), 0, math.radians(90)))]
    originals = [(e, [(o, o.matrix_local.copy()) for o in e.children]) for _, e, _ in VARIANTS]
    for column, (empty, children) in enumerate(originals):
        for row, turn in enumerate(views):
            # The camera looks straight down; each copy is turned to show its side.
            m = Matrix.Translation(((column + 0.5) * widest, -(row + 0.5) * widest, 0)) @ turn.to_matrix().inverted().to_4x4()
            size = VARIANTS[column][2]
            m = m @ Matrix.Translation((0, 0, -size.z / 200))
            for o, local in children:
                copy = bpy.data.objects.new('view', o.data)
                copy.matrix_world = m @ local
                copy.color = (0.93, 0.86, 0.72, 1) if 'Cut' in o.name else (0.62, 0.42, 0.28, 1) if 'mushroom' in o.name else (0.42, 0.62, 0.3, 1) if 'herb' in o.name else (0.95, 0.88, 0.75, 1)
                scene.collection.objects.link(copy)
    for e, children in originals:
        for o, _ in children:
            o.hide_render = True
    camera = bpy.data.objects.new('camera', bpy.data.cameras.new('camera'))
    camera.data.type = 'ORTHO'
    w, h = widest * len(VARIANTS), widest * len(views)
    camera.data.ortho_scale = max(w, h)
    camera.data.clip_start = 0.001
    camera.location = (w / 2, -h / 2, 1)
    scene.collection.objects.link(camera)
    scene.camera = camera
    scene.render.engine = 'BLENDER_WORKBENCH'
    shading = scene.display.shading
    shading.light = 'STUDIO'
    shading.color_type = 'OBJECT'
    shading.show_cavity = True
    shading.cavity_type = 'BOTH'
    shading.show_backface_culling = False
    scene.render.film_transparent = False
    scene.world = bpy.data.worlds.new('grey')
    scene.world.color = (0.2, 0.22, 0.25)
    cell = min(300, 2000 // len(VARIANTS))
    scene.render.resolution_x = cell * len(VARIANTS)
    scene.render.resolution_y = cell * len(views)
    scene.render.filepath = os.path.abspath(path)
    bpy.ops.render.render(write_still=True)
