import { Box3, Euler, Matrix3, Matrix4, Vector3, type BufferAttribute, type BufferGeometry } from 'three';
import type { FormPiece } from '../../ingredients/forms/kit/piece';
import { Table } from '../kit/place';

/**
 * R12, the resting system (the user, 3 Dec: "fixing things not levitating, hanging, intersecting out
 * of bowls, stacking wierdly and not ibeying gravity and centre of mass"). One short, fixed,
 * deterministic pass on the shapes as laid, after the layout and the hidden settle, before the
 * reveal. No physics engine.
 *
 * Each separate piece is its own body: a mesh with several islands (thin salmon slices in one
 * geometry) is split by its connected vertices for this pass only, and each island is checked and
 * moved on its own by moving only its vertices (no new draw calls, painted the same).
 *
 * - Bowls: nothing through the wall at any height (the inner wall is measured all the way down, a
 *   flared bowl is narrower lower down) and nothing hanging over the rim: slid toward the middle.
 *   Plates and boards: nothing hanging off the edge over the table: slid inward.
 * - Gravity: a body in the air is lowered until its underside meets what is under it, lower bodies
 *   first, so a slice on a slice follows it down. Never sunk into what is under it.
 * - Centre of mass: the centroid of the body over its contact patch (the convex hull of where it
 *   touches the ware, the base or another piece, from below or the side). Outside it, the body would
 *   tip: a flat cut is laid onto its broad face (a bounded turn, no spin), or the body is shifted a
 *   little so its centre comes over the contact; the smaller change that leaves it stable is kept.
 */

const CELL = 0.2;
/** How far a centre of mass may lie outside the contact patch (cm): the patch is measured to a cell. */
const BALANCE = 0.3;
const key = (x: number, z: number) => (Math.floor(x / CELL) + 32768) * 65536 + (Math.floor(z / CELL) + 32768);

/** The inside of a bowl, measured from its mesh: per direction round the middle, the inner surface's height out to the rim. */
export interface BowlWall {
  cx: number;
  cz: number;
  /** The height of the bowl's inner floor (cm). */
  floorY: number;
  /** The inside radius at a height, in the direction of (x, z) from the middle. */
  innerAt: (x: number, z: number, y: number) => number;
  /** The inner rim's radius and the rim's top, in that direction. */
  rimAt: (x: number, z: number) => { r: number; y: number };
}

const BINS = 32;
const DR = 0.05;

export function bowlWall(bowl: FormPiece[]): BowlWall | undefined {
  if (!bowl.length) return undefined;
  const box = new Box3();
  for (const p of bowl) {
    p.geometry.computeBoundingBox();
    box.union(p.geometry.boundingBox!);
  }
  const cx = (box.min.x + box.max.x) / 2;
  const cz = (box.min.z + box.max.z) / 2;
  const R = Math.max(box.max.x - box.min.x, box.max.z - box.min.z) / 2 + 0.3;
  const t = new Table(() => -Infinity, 0.1);
  t.add(bowl);
  const n = Math.ceil(R / DR) + 1;
  const profiles: Float32Array[] = [];
  const rimIdx: number[] = [];
  for (let k = 0; k < BINS; k++) {
    const a = ((k + 0.5) / BINS) * Math.PI * 2;
    const h = new Float32Array(n);
    let best = 0;
    for (let i = 0; i < n; i++) {
      const v = t.height(cx + Math.cos(a) * i * DR, cz + Math.sin(a) * i * DR);
      h[i] = Number.isFinite(v) ? v : -1;
      if (h[i] > h[best]) best = i;
    }
    // (Rising to the rim: the inner surface, kept rising.)
    for (let i = 1; i <= best; i++) h[i] = Math.max(h[i], h[i - 1]);
    profiles.push(h);
    rimIdx.push(best);
  }
  const floorY = Math.min(...profiles.map((h) => h[0]));
  const bin = (x: number, z: number) => {
    const a = Math.atan2(z - cz, x - cx);
    return ((Math.floor(((a < 0 ? a + Math.PI * 2 : a) / (Math.PI * 2)) * BINS) % BINS) + BINS) % BINS;
  };
  return {
    cx,
    cz,
    floorY,
    innerAt: (x, z, y) => {
      const k = bin(x, z);
      const h = profiles[k];
      const top = rimIdx[k];
      if (y >= h[top]) return top * DR;
      // The last radius whose inner surface is still at or below this height.
      let lo = 0;
      let hi = top;
      if (h[0] > y) return 0;
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (h[mid] <= y) lo = mid;
        else hi = mid;
      }
      const f = h[hi] > h[lo] ? (y - h[lo]) / (h[hi] - h[lo]) : 0;
      // (A cell of the map holds its highest point, a little up the slope: the wall is about 0.07 cm further out.)
      return (lo + Math.min(1, Math.max(0, f))) * DR + 0.07;
    },
    rimAt: (x, z) => {
      const k = bin(x, z);
      return { r: rimIdx[k] * DR, y: profiles[k][rimIdx[k]] };
    },
  };
}

/** How a placed entry may rest: moved at all, turned onto its face, a flat cut, held by a soup. */
export interface EntryRule {
  move: boolean;
  turn: boolean;
  flat: boolean;
  soup: boolean;
  /** One body whatever its islands (a built form: a skewer, a whole fruit with its stem). */
  whole: boolean;
}

export interface RestWorld {
  /** The ground alone: the ware and its base (rice, a soup's surface, sauce, leaves). */
  ground: (x: number, z: number) => number;
  /** A bowl's inside (bowl and deep ware). */
  bowl?: BowlWall;
  /** How far a flat cut may settle into the ground (cm): rice is soft, a plate is not. */
  soft?: number;
  /** Plates and boards: the ware's own top (0 on the table) and its middle; a round plate's edge (cm from its middle). */
  ware?: { floor: (x: number, z: number) => number; at: [number, number]; edge?: number };
  /** A bed of leaves (cm): how far a chunky piece may settle into it, as it nestles among the leaves. */
  springy?: number;
  /** Where the dish's own base lies under the food (a bed of leaves, a bake), seen from above. */
  base?: (x: number, z: number) => boolean;
}

interface Part {
  geometry: BufferGeometry;
  verts: Uint32Array;
  /** Which of the geometry's vertices are this part's (made when first needed). */
  mask?: Uint8Array;
}

interface Body {
  entry: number;
  parts: Part[];
  rule: EntryRule;
  /** Sampled points, x y z. */
  pts: Float32Array;
  bottom: Map<number, number>;
  top: Map<number, number>;
  /** The underside: per cell, the lowest sampled point (x, y, z). */
  under: Map<number, [number, number, number]>;
  min: Vector3;
  max: Vector3;
  com: Vector3;
  /** A flat cut's broad face (measured once, turned with it). */
  face?: Vector3;
  /** A large body something rests on: its top and bottom are read from every triangle, not the sampled points. */
  dense?: boolean;
  /** The base it was planned on (a toast, a pepper half, the leaf bed): a large body under it, or the dish's base in the ground. */
  base?: Body | 'ground';
  /** How much of its sole lay over that base as planned. */
  base0?: number;
  /** Where its centre was as planned (x, z). */
  from?: [number, number];
}

/** Connected islands of one geometry (by triangles, vertices welded by position). */
function islandsOf(geometry: BufferGeometry): Uint32Array[] {
  const pos = geometry.getAttribute('position') as BufferAttribute;
  const n = pos.count;
  const parent = new Int32Array(n);
  for (let i = 0; i < n; i++) parent[i] = i;
  const find = (i: number): number => {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]];
      i = parent[i];
    }
    return i;
  };
  const join = (a: number, b: number) => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent[ra] = rb;
  };
  const weld = new Map<number, number>();
  const arr = pos.array as ArrayLike<number>;
  for (let i = 0; i < n; i++) {
    const qx = Math.round(arr[i * 3] * 1000) + 65536;
    const qy = Math.round(arr[i * 3 + 1] * 1000) + 65536;
    const qz = Math.round(arr[i * 3 + 2] * 1000) + 65536;
    const k = (qx * 131072 + qy) * 131072 + qz;
    const had = weld.get(k);
    if (had === undefined) weld.set(k, i);
    else join(i, had);
  }
  const index = geometry.getIndex();
  const count = index ? index.count : n;
  for (let t = 0; t + 2 < count; t += 3) {
    const a = index ? index.getX(t) : t;
    const b = index ? index.getX(t + 1) : t + 1;
    const c = index ? index.getX(t + 2) : t + 2;
    join(a, b);
    join(b, c);
  }
  const groups = new Map<number, number[]>();
  for (let i = 0; i < n; i++) {
    const r = find(i);
    const g = groups.get(r);
    if (g) g.push(i);
    else groups.set(r, [i]);
  }
  return [...groups.values()].map((g) => Uint32Array.from(g));
}

function boxOf(geometry: BufferGeometry, verts: Uint32Array): Box3 {
  const arr = geometry.getAttribute('position').array as ArrayLike<number>;
  const b = new Box3();
  const v = new Vector3();
  for (const i of verts) b.expandByPoint(v.set(arr[i * 3], arr[i * 3 + 1], arr[i * 3 + 2]));
  return b;
}

function overlap(a: Box3, b: Box3, pad: number): number {
  const ox = Math.min(a.max.x, b.max.x) - Math.max(a.min.x, b.min.x) + pad;
  const oy = Math.min(a.max.y, b.max.y) - Math.max(a.min.y, b.min.y) + pad;
  const oz = Math.min(a.max.z, b.max.z) - Math.max(a.min.z, b.min.z) + pad;
  return ox > 0 && oy > 0 && oz > 0 ? ox * oy * oz : 0;
}

/** The bodies of the food: each island its own, another piece's islands going with the island they overlap most. */
function bodiesOf(food: FormPiece[][], rules: EntryRule[]): Body[] {
  const bodies: Body[] = [];
  food.forEach((pieces, entry) => {
    const rule = rules[entry];
    const all = pieces.map((p) => ({ geometry: p.geometry, islands: rule.whole ? [allVerts(p.geometry)] : islandsOf(p.geometry) }));
    if (rule.whole || !all.length) {
      bodies.push(made(entry, rule, all.map((a) => ({ geometry: a.geometry, verts: a.islands[0] }))));
      return;
    }
    // The piece with the most vertices sets the bodies; the others' islands join the one they overlap most.
    const main = all.reduce((a, b) => (b.geometry.getAttribute('position').count > a.geometry.getAttribute('position').count ? b : a));
    const groups: { box: Box3; parts: Part[] }[] = main.islands.map((verts) => ({ box: boxOf(main.geometry, verts), parts: [{ geometry: main.geometry, verts }] }));
    for (const a of all) {
      if (a === main) continue;
      for (const verts of a.islands) {
        const box = boxOf(a.geometry, verts);
        let best = -1;
        let most = 0;
        groups.forEach((g, k) => {
          const o = overlap(g.box, box, 0.05);
          if (o > most) (most = o), (best = k);
        });
        if (best >= 0) groups[best].parts.push({ geometry: a.geometry, verts });
        else groups.push({ box, parts: [{ geometry: a.geometry, verts }] });
      }
    }
    // (Crumbs and specks under 3 mm go with the nearest body: they are not pieces of their own.)
    const big = groups.filter((g) => Math.max(g.box.max.x - g.box.min.x, g.box.max.z - g.box.min.z, g.box.max.y - g.box.min.y) >= 0.3);
    if (!big.length) {
      bodies.push(made(entry, rule, groups.flatMap((g) => g.parts)));
      return;
    }
    for (const g of groups) {
      if (big.includes(g)) continue;
      const c = g.box.getCenter(new Vector3());
      const near = big.reduce((a, b) => (b.box.distanceToPoint(c) < a.box.distanceToPoint(c) ? b : a));
      near.parts.push(...g.parts);
    }
    for (const g of big) bodies.push(made(entry, rule, g.parts));
  });
  // (A large body, a stuffed pepper half, a toast, a mound of leaves, read densely only where a piece rests on it.)
  for (const b of bodies) {
    if ((b.max.x - b.min.x) * (b.max.z - b.min.z) < LARGE) continue;
    const on = bodies.some((o) => o !== b && o.min.y > b.min.y + 0.5 && o.min.y < b.max.y + 0.5 && Math.min(o.max.x, b.max.x) - Math.max(o.min.x, b.min.x) > 0.3 && Math.min(o.max.z, b.max.z) - Math.max(o.min.z, b.min.z) > 0.3);
    if (on) (b.dense = true), raster(b);
  }
  return bodies;
}

/** A large body (its footprint, cm²): read from its triangles where a piece rests on it. */
const LARGE = 9;

function allVerts(geometry: BufferGeometry): Uint32Array {
  const n = geometry.getAttribute('position').count;
  const out = new Uint32Array(n);
  for (let i = 0; i < n; i++) out[i] = i;
  return out;
}

function made(entry: number, rule: EntryRule, parts: Part[]): Body {
  const body: Body = { entry, parts, rule, pts: new Float32Array(0), bottom: new Map(), top: new Map(), under: new Map(), min: new Vector3(), max: new Vector3(), com: new Vector3() };
  sample(body);
  return body;
}

/** At most this many points per body: enough that every cell of its sole has one. */
const MOST = 2500;

function sample(b: Body): void {
  let total = 0;
  for (const p of b.parts) total += p.verts.length;
  const step = Math.max(1, Math.floor(total / MOST));
  const out: number[] = [];
  let k = 0;
  for (const p of b.parts) {
    const arr = p.geometry.getAttribute('position').array as ArrayLike<number>;
    for (const i of p.verts) if (k++ % step === 0) out.push(arr[i * 3], arr[i * 3 + 1], arr[i * 3 + 2]);
  }
  b.pts = Float32Array.from(out);
  index(b);
}

function index(b: Body): void {
  b.bottom.clear();
  b.top.clear();
  b.under.clear();
  b.min.set(Infinity, Infinity, Infinity);
  b.max.set(-Infinity, -Infinity, -Infinity);
  b.com.set(0, 0, 0);
  const p = b.pts;
  for (let i = 0; i < p.length; i += 3) {
    const [x, y, z] = [p[i], p[i + 1], p[i + 2]];
    const k = key(x, z);
    const lo = b.bottom.get(k);
    if (lo === undefined || y < lo) {
      b.bottom.set(k, y);
      b.under.set(k, [x, y, z]);
    }
    const hi = b.top.get(k);
    if (hi === undefined || y > hi) b.top.set(k, y);
    b.min.min(new Vector3(x, y, z));
    b.max.max(new Vector3(x, y, z));
    b.com.x += x;
    b.com.y += y;
    b.com.z += z;
  }
  if (p.length) b.com.multiplyScalar(3 / p.length);
  if (b.dense) raster(b);
}

/**
 * A large body's top and bottom, cell by cell, from its triangles: the sampled points of a stuffed
 * pepper half are too far apart for a crisp laid on it to see the stuffing between them.
 */
function raster(b: Body): void {
  for (const part of b.parts) {
    const g = part.geometry;
    const arr = g.getAttribute('position').array as ArrayLike<number>;
    const count = g.getAttribute('position').count;
    if (!part.mask && part.verts.length < count) {
      part.mask = new Uint8Array(count);
      for (const i of part.verts) part.mask[i] = 1;
    }
    const mask = part.mask;
    const idx = g.index?.array as ArrayLike<number> | undefined;
    const n = idx ? idx.length : count;
    for (let t = 0; t + 2 < n; t += 3) {
      const [a, c, d] = idx ? [idx[t], idx[t + 1], idx[t + 2]] : [t, t + 1, t + 2];
      if (mask && !(mask[a] && mask[c] && mask[d])) continue;
      const ax = arr[a * 3], ay = arr[a * 3 + 1], az = arr[a * 3 + 2];
      const bx = arr[c * 3], by = arr[c * 3 + 1], bz = arr[c * 3 + 2];
      const cx = arr[d * 3], cy = arr[d * 3 + 1], cz = arr[d * 3 + 2];
      const det = (bx - ax) * (cz - az) - (cx - ax) * (bz - az);
      // (Upright faces add nothing their corners do not.)
      if (Math.abs(det) < 1e-6) continue;
      const i0 = Math.floor(Math.min(ax, bx, cx) / CELL);
      const i1 = Math.floor(Math.max(ax, bx, cx) / CELL);
      const j0 = Math.floor(Math.min(az, bz, cz) / CELL);
      const j1 = Math.floor(Math.max(az, bz, cz) / CELL);
      for (let i = i0; i <= i1; i++)
        for (let j = j0; j <= j1; j++) {
          const x = (i + 0.5) * CELL;
          const z = (j + 0.5) * CELL;
          const u = ((x - ax) * (cz - az) - (cx - ax) * (z - az)) / det;
          const v = ((bx - ax) * (z - az) - (x - ax) * (bz - az)) / det;
          if (u < -1e-4 || v < -1e-4 || u + v > 1 + 1e-4) continue;
          const y = ay + u * (by - ay) + v * (cy - ay);
          const k = key(x, z);
          const lo = b.bottom.get(k);
          if (lo === undefined || y < lo) b.bottom.set(k, y);
          const hi = b.top.get(k);
          if (hi === undefined || y > hi) b.top.set(k, y);
        }
    }
  }
}

/** Moves the body's own vertices only (its normals turned with it). */
function apply(b: Body, m: Matrix4, turned: boolean): void {
  const normal = new Matrix3().getNormalMatrix(m);
  const v = new Vector3();
  const done = new Set<BufferGeometry>();
  for (const part of b.parts) {
    const pos = part.geometry.getAttribute('position') as BufferAttribute;
    const nor = turned ? (part.geometry.getAttribute('normal') as BufferAttribute | undefined) : undefined;
    for (const i of part.verts) {
      v.fromBufferAttribute(pos, i).applyMatrix4(m);
      pos.setXYZ(i, v.x, v.y, v.z);
      if (nor) {
        v.fromBufferAttribute(nor, i).applyMatrix3(normal).normalize();
        nor.setXYZ(i, v.x, v.y, v.z);
      }
    }
    pos.needsUpdate = true;
    if (nor) nor.needsUpdate = true;
    done.add(part.geometry);
  }
  for (const g of done) {
    g.boundingBox = null;
    g.boundingSphere = null;
  }
}

function shift(b: Body, dx: number, dy: number, dz: number): void {
  apply(b, new Matrix4().makeTranslation(dx, dy, dz), false);
  const p = b.pts;
  for (let i = 0; i < p.length; i += 3) (p[i] += dx), (p[i + 1] += dy), (p[i + 2] += dz);
  if (dx === 0 && dz === 0) {
    for (const [k, y] of b.bottom) b.bottom.set(k, y + dy);
    for (const [k, y] of b.top) b.top.set(k, y + dy);
    for (const u of b.under.values()) u[1] += dy;
    b.min.y += dy;
    b.max.y += dy;
    b.com.y += dy;
  } else index(b);
}

function turn(b: Body, m: Matrix4): void {
  if (b.face) b.face.applyMatrix3(new Matrix3().setFromMatrix4(m)).normalize();
  apply(b, m, true);
  sample(b);
}

/** A snapshot of a body's vertices (and normals), to undo a change. */
function snapshot(b: Body): () => void {
  const saved = b.parts.map((part) => {
    const pos = part.geometry.getAttribute('position') as BufferAttribute;
    const nor = part.geometry.getAttribute('normal') as BufferAttribute | undefined;
    const p = new Float32Array(part.verts.length * 3);
    const n = nor ? new Float32Array(part.verts.length * 3) : undefined;
    part.verts.forEach((i, j) => {
      p[j * 3] = pos.getX(i), p[j * 3 + 1] = pos.getY(i), p[j * 3 + 2] = pos.getZ(i);
      if (n && nor) (n[j * 3] = nor.getX(i)), (n[j * 3 + 1] = nor.getY(i)), (n[j * 3 + 2] = nor.getZ(i));
    });
    return { part, p, n };
  });
  const pts = b.pts.slice();
  const face = b.face?.clone();
  return () => {
    b.face = face;
    for (const { part, p, n } of saved) {
      const pos = part.geometry.getAttribute('position') as BufferAttribute;
      const nor = part.geometry.getAttribute('normal') as BufferAttribute | undefined;
      part.verts.forEach((i, j) => {
        pos.setXYZ(i, p[j * 3], p[j * 3 + 1], p[j * 3 + 2]);
        if (n && nor) nor.setXYZ(i, n[j * 3], n[j * 3 + 1], n[j * 3 + 2]);
      });
      pos.needsUpdate = true;
      if (nor) nor.needsUpdate = true;
      part.geometry.boundingBox = null;
      part.geometry.boundingSphere = null;
    }
    b.pts = pts;
    index(b);
  };
}

/** What holds a point of a body's sole up: the ground, or another body reaching under it (its top, or the point itself when it is set into it). */
function supportAt(bodies: Body[], self: Body, world: RestWorld, x: number, y: number, z: number): { s: number; by: Body | null } {
  let s = world.ground(x, z);
  let by: Body | null = null;
  const k = key(x, z);
  for (const o of bodies) {
    if (o === self || x < o.min.x - CELL || x > o.max.x + CELL || z < o.min.z - CELL || z > o.max.z + CELL) continue;
    const lo = o.bottom.get(k);
    if (lo === undefined || lo > y + 0.05) continue;
    const t = Math.min(o.top.get(k)!, y);
    if (t > s) (s = t), (by = o);
  }
  return { s, by };
}

/** The air under each cell of the sole: its least (how far the body could come down) and what lies under that spot. */
function soleOf(bodies: Body[], b: Body, world: RestWorld): { gap: number; by: Body | null; air: number; cells: number; mean: number; widest: number } {
  let gap = Infinity;
  let widest = 0;
  let by: Body | null = null;
  let air = 0;
  let cells = 0;
  let sum = 0;
  for (const [x, y, z] of b.under.values()) {
    const sup = supportAt(bodies, b, world, x, y, z);
    const g = y - sup.s;
    cells++;
    if (g > 0.1) air++;
    sum += Math.max(0, g);
    widest = Math.max(widest, g);
    if (g < gap) (gap = g), (by = sup.by);
  }
  return { gap: Number.isFinite(gap) ? gap : 0, by, air, cells, mean: cells ? sum / cells : 0, widest };
}

/** Where a body touches the ware, the base or another body (from below or the side), seen from above. */
function contactsOf(bodies: Body[], b: Body, world: RestWorld): [number, number][] {
  const out: [number, number][] = [];
  const p = b.pts;
  const near = bodies.filter((o) => o !== b && o.max.x >= b.min.x - CELL && o.min.x <= b.max.x + CELL && o.max.z >= b.min.z - CELL && o.min.z <= b.max.z + CELL);
  // (About 800 points: the patch's outline, not every vertex.)
  const step = 3 * Math.max(1, Math.floor(p.length / 3 / 800));
  for (let i = 0; i < p.length; i += step) {
    const [x, y, z] = [p[i], p[i + 1], p[i + 2]];
    if (y - world.ground(x, z) <= 0.12) {
      out.push([x, z]);
      continue;
    }
    const k = key(x, z);
    for (const o of near) {
      const lo = o.bottom.get(k);
      if (lo !== undefined && lo - 0.1 <= y && y <= o.top.get(k)! + 0.12) {
        out.push([x, z]);
        break;
      }
    }
  }
  return out;
}

function hull(points: [number, number][]): [number, number][] {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length < 3) return p;
  const cross = (o: number[], a: number[], b: number[]) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower: [number, number][] = [];
  for (const q of p) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], q) <= 0) lower.pop();
    lower.push(q);
  }
  const upper: [number, number][] = [];
  for (let i = p.length - 1; i >= 0; i--) {
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p[i]) <= 0) upper.pop();
    upper.push(p[i]);
  }
  return lower.slice(0, -1).concat(upper.slice(0, -1));
}

/** How far a point lies outside a convex outline (0 inside), and the nearest point of it. */
function outsideOf(h: [number, number][], x: number, z: number): { d: number; at: [number, number] } {
  if (!h.length) return { d: Infinity, at: [x, z] };
  if (h.length === 1) return { d: Math.hypot(x - h[0][0], z - h[0][1]), at: h[0] };
  let inside = h.length >= 3;
  let best = Infinity;
  let at: [number, number] = h[0];
  for (let i = 0; i < h.length; i++) {
    const a = h[i];
    const b = h[(i + 1) % h.length];
    const ex = b[0] - a[0];
    const ez = b[1] - a[1];
    if (h.length >= 3 && ex * (z - a[1]) - ez * (x - a[0]) < 0) inside = false;
    const t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / (ex * ex + ez * ez || 1)));
    const px = a[0] + ex * t;
    const pz = a[1] + ez * t;
    const d = Math.hypot(x - px, z - pz);
    if (d < best) (best = d), (at = [px, pz]);
  }
  return { d: inside ? 0 : best, at };
}

/** A body's centre of mass against its contact patch: how far outside it (0 over it), and the way back. */
function balanceOf(bodies: Body[], b: Body, world: RestWorld): { off: number; toward: [number, number]; contacts: number } {
  const c = contactsOf(bodies, b, world);
  if (!c.length) return { off: Infinity, toward: [0, 0], contacts: 0 };
  const o = outsideOf(hull(c), b.com.x, b.com.z);
  return { off: o.d, toward: [o.at[0] - b.com.x, o.at[1] - b.com.z], contacts: c.length };
}

/** The worst a body passes through a bowl's wall, below the rim (cm), and how many of its points do. */
function throughWall(b: Body, bowl: BowlWall): { worst: number; count: number; past: number } {
  let worst = 0;
  let count = 0;
  let past = 0;
  const p = b.pts;
  for (let i = 0; i < p.length; i += 3) {
    const [x, y, z] = [p[i], p[i + 1], p[i + 2]];
    const rim = bowl.rimAt(x, z);
    if (y >= rim.y - 0.02) continue;
    // (Sunk into the floor is not the wall: measured at the floor's height.)
    const r = Math.hypot(x - bowl.cx, z - bowl.cz);
    const d = r - bowl.innerAt(x, z, Math.max(y, bowl.floorY + 0.05));
    if (d > 0.1) {
      count++;
      worst = Math.max(worst, d);
      if (d > 0.45 || r > rim.r + 0.3) past++;
    }
  }
  return { worst, count, past };
}

/** The share of a body's sole over the rim (or off the plate) with air under it, and how far out it reaches. */
function overhangOf(bodies: Body[], b: Body, world: RestWorld): { share: number; reach: number } {
  let out = 0;
  let cells = 0;
  let reach = 0;
  for (const [x, y, z] of b.under.values()) {
    cells++;
    let past = 0;
    if (world.bowl) {
      const rim = world.bowl.rimAt(x, z);
      past = Math.hypot(x - world.bowl.cx, z - world.bowl.cz) - (rim.r - 0.1);
    } else if (world.ware) {
      const r = world.ware.edge ? Math.hypot(x - world.ware.at[0], z - world.ware.at[1]) - (world.ware.edge - 0.2) : 0;
      past = r > 0 ? r : world.ware.floor(x, z) <= 0.01 ? 0.3 : 0;
    }
    if (past <= 0) continue;
    if (y - supportAt(bodies, b, world, x, y, z).s > 0.3) {
      out++;
      reach = Math.max(reach, past);
    }
  }
  return { share: cells ? out / cells : 0, reach };
}

/** The deepest a body sits inside another (cm), measured column by column as the QA measures. */
function depthIn(bodies: Body[], b: Body): number {
  let deepest = 0;
  const p = b.pts;
  const near = bodies.filter((o) => o !== b && o.max.x >= b.min.x && o.min.x <= b.max.x && o.max.z >= b.min.z && o.min.z <= b.max.z && o.max.y >= b.min.y && o.min.y <= b.max.y);
  if (!near.length) return 0;
  for (let i = 0; i < p.length; i += 3) {
    const k = key(p[i], p[i + 2]);
    const y = p[i + 1];
    for (const o of near) {
      const lo = o.bottom.get(k);
      if (lo === undefined) continue;
      const hi = o.top.get(k)!;
      if (y > lo + 0.1 && y < hi) deepest = Math.max(deepest, Math.min(hi - y, y - lo));
    }
  }
  return deepest;
}

/** Set a body down (or up) onto what lies lower than its middle, keeping how far it was set into soft ground. */
function setOn(bodies: Body[], b: Body, world: RestWorld, sink: number): void {
  const lower = lowerThan(bodies, b);
  let gap = Infinity;
  for (const [x, y, z] of b.under.values()) {
    let s = world.ground(x, z);
    const k = key(x, z);
    for (const o of lower) {
      const t = o.top.get(k);
      if (t !== undefined && t > s) s = t;
    }
    gap = Math.min(gap, y - s);
  }
  if (Number.isFinite(gap) && Math.abs(gap - sink) > 0.01 && gap < 30) shift(b, 0, -(gap - sink), 0);
}

/** The flattest turn of a body's points (tips and rolls up to about 50 degrees, no spin). */
function flattestTurn(b: Body, least = 0.09): Matrix4 | null {
  const p = b.pts;
  const step = Math.max(1, Math.floor(p.length / 3 / 250));
  const c = b.com;
  const q = new Vector3();
  const m = new Matrix4();
  const height = (ax: number, az: number) => {
    m.makeRotationFromEuler(new Euler(ax, 0, az));
    let lo = Infinity;
    let hi = -Infinity;
    for (let n = 0; n < p.length; n += 3 * step) {
      q.set(p[n] - c.x, p[n + 1] - c.y, p[n + 2] - c.z).applyMatrix4(m);
      lo = Math.min(lo, q.y);
      hi = Math.max(hi, q.y);
    }
    return hi - lo;
  };
  // (Coarse, then a step finer round the best: tips and rolls up to about 50 degrees.)
  let best = { h: Infinity, ax: 0, az: 0 };
  for (let i = -5; i <= 5; i++)
    for (let j = -5; j <= 5; j++) {
      const h = height(i * 0.174, j * 0.174);
      if (h < best.h - 1e-4) best = { h, ax: i * 0.174, az: j * 0.174 };
    }
  const [cx, cz] = [best.ax, best.az];
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++) {
      if (!i && !j) continue;
      const h = height(cx + i * 0.087, cz + j * 0.087);
      if (h < best.h - 1e-4) best = { h, ax: cx + i * 0.087, az: cz + j * 0.087 };
    }
  if (Math.hypot(best.ax, best.az) < Math.max(least, 1e-6)) return null;
  return new Matrix4()
    .makeTranslation(c.x, c.y, c.z)
    .multiply(new Matrix4().makeRotationFromEuler(new Euler(best.ax, 0, best.az)))
    .multiply(new Matrix4().makeTranslation(-c.x, -c.y, -c.z));
}

/** The bodies a body may rest on: the ones lower than it. */
function lowerThan(bodies: Body[], b: Body): Body[] {
  return bodies.filter((o) => o !== b && (o.com.y < b.com.y - 0.05 || o.max.y <= b.com.y + 0.05));
}

/**
 * Toppled (follow-up 2): a body whose centre lies outside what holds it tips over the edge of its
 * contact patch nearest its centre, toward the side it leans, a step at a time (at most `most`
 * radians, a bounded turn, no spin, no roll on), until its leaning side lands on what is under it.
 * Then, if `slide` cm is given, it slides that far on down the way it leans (off the side of a heap,
 * a slice onto the plate beside it) and is laid onto what is under it there.
 */
function topple(bodies: Body[], b: Body, world: RestWorld, most: number, slide = 0): void {
  const c = contactsOf(bodies, b, world);
  if (!c.length) return;
  const o = outsideOf(hull(c), b.com.x, b.com.z);
  let [dx, dz] = [b.com.x - o.at[0], b.com.z - o.at[1]];
  const len = Math.hypot(dx, dz);
  if (len < 1e-3) return;
  (dx /= len), (dz /= len);
  // (What it may land on: the ground, and any piece reaching under the point, its top: it lands on a
  // neighbour beside it as on one under it, never into it.)
  const near = bodies.filter((n) => n !== b && n.max.x >= b.min.x - 4 && n.min.x <= b.max.x + 4 && n.max.z >= b.min.z - 4 && n.min.z <= b.max.z + 4);
  const support = (x: number, y: number, z: number) => {
    let s = world.ground(x, z);
    const k = key(x, z);
    for (const n of near) {
      const lo = n.bottom.get(k);
      if (lo === undefined || lo > y + 0.05) continue;
      const t = n.top.get(k)!;
      if (t > s) s = t;
    }
    return s;
  };
  // (The pivot: the body's own underside where it rests on the edge.)
  const py = b.under.get(key(o.at[0], o.at[1]))?.[1] ?? b.min.y;
  const pivot = new Vector3(o.at[0], py, o.at[1]);
  const axis = new Vector3(dz, 0, -dx);
  const p = b.pts;
  const step = Math.max(1, Math.floor(p.length / 3 / 300));
  const q = new Vector3();
  const m = new Matrix4();
  const at = (a: number) => new Matrix4().makeTranslation(pivot.x, pivot.y, pivot.z).multiply(m.makeRotationAxis(axis, a)).multiply(new Matrix4().makeTranslation(-pivot.x, -pivot.y, -pivot.z));
  // (Its leaning side: the points past the edge with air under them now; one already touching or set
  // into a neighbour is what it rests on, not where it lands.)
  const free: number[] = [];
  for (let k = 0; k < p.length; k += 3 * step) {
    if ((p[k] - pivot.x) * dx + (p[k + 2] - pivot.z) * dz < 0.3) continue;
    if (p[k + 1] - support(p[k], p[k + 1], p[k + 2]) > 0.1) free.push(k);
  }
  if (!free.length) return;
  /** The least air under its leaning side in this pose (cm). */
  const lean = (pose: Matrix4) => {
    let g = Infinity;
    for (const k of free) {
      q.set(p[k], p[k + 1], p[k + 2]).applyMatrix4(pose);
      g = Math.min(g, q.y - support(q.x, q.y, q.z));
    }
    return g;
  };
  let angle = 0;
  for (let a = 0.05; a <= most + 1e-6; a += 0.05) {
    const g = lean(at(a));
    if (g < -0.02) break;
    angle = a;
    if (g <= 0.05) break;
  }
  if (angle > 0) turn(b, at(angle));
  if (slide > 0) {
    shift(b, dx * slide, 0, dz * slide);
    if (b.rule.flat) fitFlat(bodies, b, world, 0.27);
    else setOn(bodies, b, world, 0);
  }
}

/** Round (a berry, a cube, a strawberry half): about as thick across its broad face as it is long. */
function roundOf(b: Body): boolean {
  const face = faceOf(b);
  const p = b.pts;
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0; i < p.length; i += 3) {
    const d = (p[i] - b.com.x) * face.x + (p[i + 1] - b.com.y) * face.y + (p[i + 2] - b.com.z) * face.z;
    lo = Math.min(lo, d);
    hi = Math.max(hi, d);
  }
  const size = b.max.clone().sub(b.min);
  return hi - lo >= 0.6 * Math.max(size.x, size.y, size.z);
}

/**
 * Nestled (follow-up 2): a chunky piece on a bed of leaves settles into the leaves, straight down,
 * a step at a time (at most `world.springy` cm, never below the plate under the leaves), until its
 * centre is over what holds it.
 */
function nestle(bodies: Body[], b: Body, world: RestWorld): void {
  const most = world.springy ?? 0;
  const floor = world.ware?.floor;
  if (!(most > 0) || !floor) return;
  let room = Infinity;
  const p = b.pts;
  for (let i = 0; i < p.length; i += 3) room = Math.min(room, p[i + 1] - floor(p[i], p[i + 2]) - 0.1);
  const deepest = Math.min(most, room);
  for (let d = 0.1; d <= deepest + 1e-6; d += 0.1) {
    shift(b, 0, -0.1, 0);
    if (balanceOf(bodies, b, world).off <= BALANCE) return;
  }
}

/**
 * Rocked onto what is under it (a bounded turn, tips and rolls only, no spin): of the turns up to
 * `most` radians each way, the one whose centre comes to rest lowest, then set down onto it.
 */
function rock(bodies: Body[], b: Body, world: RestWorld, most: number): void {
  const lower = lowerThan(bodies, b);
  const p = b.pts;
  const step = Math.max(1, Math.floor(p.length / 3 / 300));
  const c = b.com.clone();
  const q = new Vector3();
  const m = new Matrix4();
  const support = (x: number, z: number) => {
    let s = world.ground(x, z);
    const k = key(x, z);
    for (const o of lower) {
      const t = o.top.get(k);
      if (t !== undefined && t > s) s = t;
    }
    return s;
  };
  let best = { h: Infinity, drop: 0, ax: 0, az: 0 };
  const n = 4;
  for (let i = -n; i <= n; i++)
    for (let j = -n; j <= n; j++) {
      const ax = (i / n) * most;
      const az = (j / n) * most;
      m.makeRotationFromEuler(new Euler(ax, 0, az));
      let drop = Infinity;
      for (let k = 0; k < p.length; k += 3 * step) {
        q.set(p[k] - c.x, p[k + 1] - c.y, p[k + 2] - c.z).applyMatrix4(m).add(c);
        drop = Math.min(drop, q.y - support(q.x, q.z));
      }
      const h = c.y - drop + (Math.abs(ax) + Math.abs(az)) * 0.02;
      if (h < best.h) best = { h, drop, ax, az };
    }
  if (!Number.isFinite(best.h)) return;
  const pose = new Matrix4()
    .makeTranslation(0, -(best.drop - 0.02), 0)
    .multiply(new Matrix4().makeTranslation(c.x, c.y, c.z))
    .multiply(new Matrix4().makeRotationFromEuler(new Euler(best.ax, 0, best.az)))
    .multiply(new Matrix4().makeTranslation(-c.x, -c.y, -c.z));
  turn(b, pose);
}

/**
 * A flat cut laid onto what is under it (a soft slice settles onto the rice or the slice below): of
 * the tips and rolls up to `most` radians each way (no spin), the one that leaves the least of its
 * sole in the air, set down until it touches what lies lower or sinks into the soft ground (no
 * deeper than the layout set it, nor than the ground's allowance). Only where no turn alone brings
 * most of its sole down onto what is under it, a small shift toward the dish's `middle` (up to
 * `reach` cm), or a turn of at most 0.2 radians about the upright, is tried as well; the smaller
 * change is preferred.
 */
function fitFlat(bodies: Body[], b: Body, world: RestWorld, most: number, reach = 0, middle: [number, number] = [0, 0]): void {
  const lower = lowerThan(bodies, b);
  const others = bodies.filter((o) => o !== b && o.max.x >= b.min.x - 2 - reach && o.min.x <= b.max.x + 2 + reach && o.max.z >= b.min.z - 2 - reach && o.min.z <= b.max.z + 2 + reach);
  // (Measured on its sole: per cell its lowest point, as the QA measures the air under it.)
  const cells = [...b.under.values()];
  const stride = Math.max(1, Math.round(cells.length / 300));
  const sole = stride === 1 ? cells : cells.filter((_, k) => k % stride === 0);
  const c = b.com.clone();
  const q = new Vector3();
  const m = new Matrix4();
  const onBody = (x: number, z: number) => {
    let s = -Infinity;
    const k = key(x, z);
    for (const o of lower) {
      const t = o.top.get(k);
      if (t !== undefined && t > s) s = t;
    }
    return s;
  };
  // (Never deeper into the soft ground, nor into what lies under it, than the layout set it.)
  let sinkGround = 0;
  let sinkBody = 0;
  for (const [x, y, z] of sole) {
    sinkGround = Math.max(sinkGround, world.ground(x, z) - y);
    sinkBody = Math.max(sinkBody, onBody(x, z) - y);
  }
  sinkGround = Math.min(0.35, Math.max(sinkGround, world.soft ?? 0));
  sinkBody = Math.min(0.3, sinkBody);
  const xs = new Float32Array(sole.length);
  const ys = new Float32Array(sole.length);
  const zs = new Float32Array(sole.length);
  // (Its broad face's normal: no turn may leave it tipped more than about 15 degrees off flat.)
  const face = faceOf(b);
  const cap = Math.max(0.27, Math.acos(Math.min(1, face.y)));
  const nrm = new Vector3();
  const euler = new Euler();
  /** The share of the sole left over air once set down in this pose, the mean air, and how far it drops. */
  const pose = (ax: number, yaw: number, az: number, dx: number, dz: number) => {
    m.makeRotationFromEuler(euler.set(ax, yaw, az));
    if (Math.acos(Math.min(1, nrm.copy(face).applyMatrix4(m).y)) > cap + 1e-3) return undefined;
    let drop = Infinity;
    for (let k = 0; k < sole.length; k++) {
      const [x, y, z] = sole[k];
      q.set(x - c.x, y - c.y, z - c.z).applyMatrix4(m).add(c);
      q.x += dx;
      q.z += dz;
      xs[k] = q.x;
      ys[k] = q.y;
      zs[k] = q.z;
      drop = Math.min(drop, q.y - world.ground(q.x, q.z) + sinkGround, q.y - onBody(q.x, q.z) + sinkBody);
    }
    if (!(drop < 30)) return undefined;
    let open = 0;
    let air = 0;
    for (let k = 0; k < sole.length; k++) {
      const y = ys[k] - drop;
      let sup = world.ground(xs[k], zs[k]);
      const cell = key(xs[k], zs[k]);
      for (const o of others) {
        const lo = o.bottom.get(cell);
        if (lo !== undefined && lo <= y + 0.05) sup = Math.max(sup, Math.min(o.top.get(cell)!, y));
      }
      const g = y - sup;
      if (g > 0.1) open++;
      air += Math.max(0, g);
    }
    const n = Math.max(1, sole.length);
    return { share: open / n, mean: air / n, drop };
  };
  let best = { score: Infinity, share: 1, drop: 0, ax: 0, yaw: 0, az: 0, dx: 0, dz: 0 };
  const n = 3;
  const search = (yaw: number, dx: number, dz: number, cost: number, near?: { ax: number; az: number }) => {
    // (Every tip and roll; or, with `near`, only those next to it.)
    const [i0, j0, w] = near ? [Math.round((near.ax / most) * n), Math.round((near.az / most) * n), 1] : [0, 0, n];
    for (let i = Math.max(-n, i0 - w); i <= Math.min(n, i0 + w); i++)
      for (let j = Math.max(-n, j0 - w); j <= Math.min(n, j0 + w); j++) {
        const ax = (i / n) * most;
        const az = (j / n) * most;
        const r = pose(ax, yaw, az, dx, dz);
        if (!r) continue;
        const score = r.share + r.mean + (Math.abs(ax) + Math.abs(az)) * 0.03 + cost;
        if (score < best.score) best = { score, share: r.share, drop: r.drop, ax, yaw, az, dx, dz };
      }
  };
  search(0, 0, 0, 0);
  // (A turn alone leaves most of it over air: a small shift too, the smaller the better.)
  // (Round the best turn only: the shift is the change, not a new pose.)
  if (reach > 0 && best.share > 0.45) {
    const near = { ax: best.ax, az: best.az };
    for (const yaw of [0.2, -0.2]) search(yaw, 0, 0, Math.abs(yaw) * 0.1, near);
    // (Never away from the dish's middle: a slice comes in onto the rice, it does not leave the others.)
    const [mx, mz] = [middle[0] - c.x, middle[1] - c.z];
    for (const r of [reach / 2, reach])
      for (let a = 0; a < 8; a++) {
        const [dx, dz] = [Math.cos((a * Math.PI) / 4) * r, Math.sin((a * Math.PI) / 4) * r];
        if (dx * mx + dz * mz > 0) search(0, dx, dz, r * 0.04, near);
      }
  }
  if (!Number.isFinite(best.score)) return;
  const move = new Matrix4()
    .makeTranslation(best.dx, -best.drop, best.dz)
    .multiply(new Matrix4().makeTranslation(c.x, c.y, c.z))
    .multiply(new Matrix4().makeRotationFromEuler(new Euler(best.ax, best.yaw, best.az)))
    .multiply(new Matrix4().makeTranslation(-c.x, -c.y, -c.z));
  turn(b, move);
}

/** A flat cut's broad face, the way it points (up when it lies flat): measured once, then turned with it. */
function faceOf(b: Body): Vector3 {
  if (!b.face) {
    const m = flattestTurn(b, 0);
    b.face = m ? new Vector3(0, 1, 0).applyMatrix4(new Matrix4().extractRotation(m).transpose()).normalize() : new Vector3(0, 1, 0);
  }
  return b.face;
}

/** The layout's own tilt measure (as `tiltOf` in build.ts: the flattest of the tips and rolls in 5 degree steps), for the final say. */
function tiltAsMeasured(b: Body): number {
  const p = b.pts;
  const step = Math.max(1, Math.floor(p.length / 3 / 400));
  const c = b.com;
  const q = new Vector3();
  const m = new Matrix4();
  let best = { h: Infinity, t: 0 };
  for (let i = -10; i <= 10; i++)
    for (let j = -10; j <= 10; j++) {
      m.makeRotationFromEuler(new Euler(i * 0.087, 0, j * 0.087));
      let lo = Infinity;
      let hi = -Infinity;
      for (let n = 0; n < p.length; n += 3 * step) {
        q.set(p[n] - c.x, p[n + 1] - c.y, p[n + 2] - c.z).applyMatrix4(m);
        lo = Math.min(lo, q.y);
        hi = Math.max(hi, q.y);
      }
      if (hi - lo < best.h - 1e-4) best = { h: hi - lo, t: Math.hypot(i, j) * 0.087 };
    }
  return best.t;
}

/** In the air: nothing under its sole, and not held from the side either (wedged between two pieces, its centre between them). */
function inAir(bodies: Body[], b: Body, world: RestWorld, gap: number): boolean {
  if (!(gap > 0.1 && gap < 30)) return false;
  const bal = balanceOf(bodies, b, world);
  return !(bal.contacts >= 3 && bal.off <= BALANCE);
}

/** Lowered by `drop` cm, or by half or a quarter of it, whichever sinks it no deeper into another piece (and no further through a bowl's wall). */
function lowerSafely(bodies: Body[], b: Body, world: RestWorld, drop: number): boolean {
  const deep0 = depthIn(bodies, b);
  const coarse0 = coarseDepth(bodies, b);
  const ok = () => depthIn(bodies, b) <= deep0 + 0.3 && coarseDepth(bodies, b) <= Math.max(coarse0, 0.9) && !(world.bowl && throughWall(b, world.bowl).worst > 0.1);
  // (Straight down; else nudged a little to one side, clear of a neighbour, then down; else part way.)
  const tries: [number, number, number][] = [[0, 0, 1]];
  for (const r of [0.3, 0.6, 1]) for (let a = 0; a < 8; a++) tries.push([Math.cos((a * Math.PI) / 4) * r, Math.sin((a * Math.PI) / 4) * r, 1]);
  tries.push([0, 0, 0.5], [0, 0, 0.25]);
  for (const [dx, dz, share] of tries) {
    const undo = snapshot(b);
    shift(b, dx, 0, dz);
    if (dx || dz) {
      // (Down onto what is under it there.)
      const g = soleOf(bodies, b, world).gap;
      if (!(g < 30)) {
        undo();
        continue;
      }
      if (g > 0.05) shift(b, 0, -(g - 0.03), 0);
    } else shift(b, 0, -drop * share, 0);
    if (ok() && !(world.ware && overhangOf(bodies, b, world).share > 0.25)) return true;
    undo();
  }
  return false;
}

/**
 * How deep a body sits in another dish part's pieces as the layout's own check reads it (0.3 cm
 * columns): set down beside a neighbour, it must not read as sunk into it.
 */
function coarseDepth(bodies: Body[], b: Body): number {
  const near = bodies.filter((o) => o.max.x >= b.min.x - 0.3 && o.min.x <= b.max.x + 0.3 && o.max.z >= b.min.z - 0.3 && o.min.z <= b.max.z + 0.3);
  // (As that check reads a dish part: all its pieces together, over each column.)
  const own = near.filter((o) => o.entry === b.entry);
  const parts = new Map<number, Body[]>();
  for (const o of near) if (o.entry !== b.entry && o.max.y >= b.min.y - 0.3 && o.min.y <= b.max.y + 0.3) parts.set(o.entry, [...(parts.get(o.entry) ?? []), o]);
  let deepest = 0;
  // (Both ways: it in its neighbours, and they in it.)
  for (const other of parts.values()) deepest = Math.max(deepest, within([b], other), within(other, own));
  return deepest;
}

/** The deepest any point of `inner` sits between the bottom and top of `outer` over a 0.3 cm column. */
function within(inner: Body[], outer: Body[]): number {
  const C = 0.3;
  const ck = (x: number, z: number) => (Math.floor(x / C) + 32768) * 65536 + (Math.floor(z / C) + 32768);
  const lo = new Map<number, number>();
  const hi = new Map<number, number>();
  for (const o of outer)
    for (let i = 0; i < o.pts.length; i += 3) {
      const k = ck(o.pts[i], o.pts[i + 2]);
      const y = o.pts[i + 1];
      lo.set(k, Math.min(lo.get(k) ?? Infinity, y));
      hi.set(k, Math.max(hi.get(k) ?? -Infinity, y));
    }
  let deepest = 0;
  for (const b of inner) {
    const p = b.pts;
    for (let i = 0; i < p.length; i += 3) {
      const k = ck(p[i], p[i + 2]);
      const l = lo.get(k);
      if (l === undefined) continue;
      const y = p[i + 1];
      const h = hi.get(k)!;
      if (y > l + 0.1 && y < h) deepest = Math.max(deepest, Math.min(h - y, y - l));
    }
  }
  return deepest;
}

/** How far a body stands from its nearest neighbour seen from above (between their boxes, cm). */
function nearestOf(bodies: Body[], b: Body): number {
  let near = Infinity;
  for (const o of bodies) {
    if (o === b) continue;
    near = Math.min(near, Math.hypot(Math.max(0, o.min.x - b.max.x, b.min.x - o.max.x), Math.max(0, o.min.z - b.max.z, b.min.z - o.max.z)));
  }
  return near;
}

/**
 * How far a dish part stands from every other part, seen from above (cm), as the layout's own
 * cohesion check reads it: the nearest any of its pieces comes to a piece of another part.
 */
function partGap(bodies: Body[], entry: number): number {
  const own = bodies.filter((o) => o.entry === entry);
  let best = Infinity;
  for (const a of own)
    for (const o of bodies) {
      if (o.entry === entry) continue;
      const box = Math.hypot(Math.max(0, o.min.x - a.max.x, a.min.x - o.max.x), Math.max(0, o.min.z - a.max.z, a.min.z - o.max.z));
      if (box >= best) continue;
      const sa = 3 * Math.max(1, Math.floor(a.pts.length / 3 / 160));
      const so = 3 * Math.max(1, Math.floor(o.pts.length / 3 / 160));
      for (let i = 0; i < a.pts.length; i += sa)
        for (let j = 0; j < o.pts.length; j += so) best = Math.min(best, Math.hypot(a.pts[i] - o.pts[j], a.pts[i + 2] - o.pts[j + 2]));
    }
  return best;
}

/** How high a body's lowest point stands over the ground alone (the ware and its base). */
function liftOf(b: Body, world: RestWorld): number {
  let low = Infinity;
  const p = b.pts;
  for (let i = 0; i < p.length; i += 3) low = Math.min(low, p[i + 1] - world.ground(p[i], p[i + 2]));
  return low;
}

export interface RestReport {
  bodies: number;
  /** Food points through a bowl's wall below the rim, past its outer wall, and the worst (cm). */
  wall: number;
  pastWall: number;
  wallWorst: number;
  /** Bodies in the air (their whole sole off what is under it), and of those, ones on another piece. */
  floating: number;
  /** The most any body stands in the air (cm). */
  floatWorst: number;
  stackInAir: number;
  /** The largest share of a flat cut's sole with air under it. */
  airShare: number;
  /** Bodies whose centre of mass is outside their contact patch. */
  unstable: number;
  /** Bodies hanging over a bowl's rim or a plate's edge. */
  hanging: number;
  /** Per dish part, the most air under a body's middle (cm, within 1 cm of its centre): a crisp bridging a stuffed pepper's rim. */
  middle: Record<string, number>;
  /** Bodies planned on a base (a toast, a pepper half, a leaf bed) whose sole ended off it. */
  offBase: number;
  labels: string[];
}

/** A large body under another: a toast, a stuffed pepper half, a tart (its footprint at least LARGE). */
function largeUnder(b: Body, o: Body): boolean {
  return o !== b && o.min.y < b.min.y - 0.1 && (o.max.x - o.min.x) * (o.max.z - o.min.z) >= LARGE;
}

/** The share of a body's sole over a base, seen from above. */
function overBase(b: Body, base: Body | 'ground', world: RestWorld): number {
  let on = 0;
  let cells = 0;
  for (const [x, , z] of b.under.values()) {
    cells++;
    // (A body's top read from its sampled points has holes: a cell beside one counts.)
    if (base === 'ground' ? world.base?.(x, z) : [0, CELL, -CELL].some((dx) => [0, CELL, -CELL].some((dz) => base.top.has(key(x + dx, z + dz))))) on++;
  }
  return cells ? on / cells : 0;
}

/** The base each piece was planned on, as laid: the large body or the ground's base under most of its sole. */
function plannedBases(bodies: Body[], world: RestWorld): void {
  for (const b of bodies) {
    if (!b.rule.move || b.rule.soup) continue;
    let best: Body | 'ground' | undefined;
    let most = 0.5;
    for (const o of bodies) {
      if (!largeUnder(b, o) || o.max.x < b.min.x || o.min.x > b.max.x || o.max.z < b.min.z || o.min.z > b.max.z) continue;
      const share = overBase(b, o, world);
      if (share >= most) (most = share), (best = o);
    }
    if (!best && world.base && (most = overBase(b, 'ground', world)) >= 0.5) best = 'ground';
    b.base = best;
    b.base0 = best ? most : undefined;
    b.from = [b.com.x, b.com.z];
  }
}

/** Planned on a base and now off it: less than half its sole over it. */
const offBase = (b: Body, world: RestWorld) => !!b.base && movedOf(b) > 0.1 && ((s) => s < 0.5 && s < b.base0! - 0.15)(overBase(b, b.base, world));
const movedOf = (b: Body) => (b.from ? Math.hypot(b.com.x - b.from[0], b.com.z - b.from[1]) : 0);

/** The air under a body's middle (cm): the mean gap under the cells of its sole within 1 cm of its centre. */
function middleGap(bodies: Body[], b: Body, world: RestWorld): number {
  let sum = 0;
  let n = 0;
  for (const [x, y, z] of b.under.values()) {
    if (Math.hypot(x - b.com.x, z - b.com.z) > 1) continue;
    sum += Math.max(0, y - supportAt(bodies, b, world, x, y, z).s);
    n++;
  }
  return n ? sum / n : 0;
}

function measure(bodies: Body[], world: RestWorld, label: (b: Body) => string): RestReport {
  const r: RestReport = { bodies: bodies.length, wall: 0, pastWall: 0, wallWorst: 0, floating: 0, floatWorst: 0, stackInAir: 0, airShare: 0, unstable: 0, hanging: 0, middle: {}, offBase: 0, labels: [] };
  for (const b of bodies) {
    if (!b.rule.move) continue;
    if (world.bowl) {
      const w = throughWall(b, world.bowl);
      r.wall += w.count;
      r.pastWall += w.past;
      r.wallWorst = Math.max(r.wallWorst, w.worst);
      if (w.count) r.labels.push(`${label(b)} through the wall ${w.worst.toFixed(2)} cm`);
    }
    if (b.rule.soup) continue;
    const sole = soleOf(bodies, b, world);
    if (inAir(bodies, b, world, sole.gap)) {
      r.floating++;
      r.floatWorst = Math.max(r.floatWorst, sole.gap);
      if (sole.by) r.stackInAir++;
      r.labels.push(`${label(b)} in the air ${sole.gap.toFixed(2)} cm${sole.by ? ' over a piece' : ''}`);
    }
    if (b.rule.flat && sole.cells) r.airShare = Math.max(r.airShare, sole.air / sole.cells);
    r.middle[label(b)] = Math.max(r.middle[label(b)] ?? 0, middleGap(bodies, b, world));
    const bal = balanceOf(bodies, b, world);
    if (sole.gap <= 0.1 && bal.off > BALANCE) {
      r.unstable++;
      r.labels.push(`${label(b)} unstable ${bal.off.toFixed(2)} cm`);
    }
    if (offBase(b, world)) {
      r.offBase++;
      r.labels.push(`${label(b)} off its base (${Math.round(b.base0! * 100)}% to ${Math.round(overBase(b, b.base!, world) * 100)}%, moved ${movedOf(b).toFixed(2)} cm)`);
    }
    const o = overhangOf(bodies, b, world);
    if (o.share > 0.25) {
      r.hanging++;
      r.labels.push(`${label(b)} hanging ${Math.round(o.share * 100)}%`);
    }
  }
  return r;
}

/** The resting pass's own CPU time (ms) and how many dishes it ran on, for the performance check. */
export const RESTING_STATS = { ms: 0, dishes: 0, parts: {} as Record<string, number> };
const lap = (name: string, since: number) => ((RESTING_STATS.parts[name] = (RESTING_STATS.parts[name] ?? 0) + performance.now() - since), performance.now());
/** Measure the pass's result (and before it): the QA tests turn these on; the kitchen does not pay for them. */
export const RESTING = { measureBefore: false, measure: false };

/** The island-by-island measures alone, for the QA. */
export function restMeasure(food: FormPiece[][], rules: EntryRule[], world: RestWorld, label: (entry: number) => string, bases?: number[][]): RestReport {
  const bodies = bodiesOf(food, rules);
  // (The bases as planned, from the resting pass: by index, -1 none, -2 the ground's base.)
  if (bases && bases.length === bodies.length) bodies.forEach((b, i) => ((b.base = bases[i][0] === -2 ? 'ground' : bases[i][0] >= 0 ? bodies[bases[i][0]] : undefined), (b.base0 = bases[i][1]), (b.from = [bases[i][2], bases[i][3]])));
  return measure(bodies, world, (b) => label(b.entry));
}

/**
 * The resting pass. Returns the measures after it (and before, when asked), and how far any body
 * moved sideways (cm), for the QA.
 */
export function restFood(food: FormPiece[][], rules: EntryRule[], world: RestWorld, label: (entry: number) => string): { before?: RestReport; after?: RestReport; sideways: number; moved: number; bases: number[][] } {
  const start = performance.now();
  let t = start;
  const bodies = bodiesOf(food, rules);
  plannedBases(bodies, world);
  t = lap('bodies', t);
  const name = (b: Body) => label(b.entry);
  const t0 = performance.now();
  const before = RESTING.measureBefore ? measure(bodies, world, name) : undefined;
  const beforeMs = performance.now() - t0;
  let sideways = 0;
  let moved = 0;
  const movable = bodies.filter((b) => b.rule.move);
  const centre: [number, number] = world.bowl ? [world.bowl.cx, world.bowl.cz] : world.ware ? world.ware.at : [0, 0];
  /** Set down onto what is under it (nudged a little to one side at most), counting how far it went sideways. */
  const down = (b: Body, drop: number) => {
    const x0 = b.com.x;
    const z0 = b.com.z;
    const done = lowerSafely(bodies, b, world, drop);
    if (done) sideways = Math.max(sideways, Math.hypot(b.com.x - x0, b.com.z - z0));
    return done;
  };
  const inward = (b: Body, d: number) => {
    const dx = centre[0] - b.com.x;
    const dz = centre[1] - b.com.z;
    const len = Math.hypot(dx, dz);
    if (len < 1e-3) return;
    const k = Math.min(d, len) / len;
    shift(b, dx * k, 0, dz * k);
  };

  /** Slid in off the bowl's wall, toward the middle turned by `a` (radians) to one side. */
  const slideIn = (b: Body, bowl: BowlWall, a: number) => {
    for (let k = 0; k < 12; k++) {
      const w = throughWall(b, bowl);
      if (w.worst <= 0.1) break;
      const dx = centre[0] - b.com.x;
      const dz = centre[1] - b.com.z;
      const len = Math.hypot(dx, dz);
      if (len < 1e-3) break;
      // (Just clear of the wall: no further into what lies inside.)
      const d = Math.min(Math.max(0.05, w.worst - 0.06), len) / len;
      const c = Math.cos(a);
      const sn = Math.sin(a);
      shift(b, (dx * c - dz * sn) * d, 0, (dx * sn + dz * c) * d);
    }
  };
  /**
   * Off the wall the nearest way in: straight toward the middle, or, where that leaves it sunk in a
   * neighbour (as the layout's own check reads it), a little to one side. `settle` sets it down after.
   */
  /**
   * A piece in the middle wider than the bowl's floor cannot slide in: it rests higher, on the
   * sloped wall, and what is stacked on it comes up with it.
   */
  const upWall = (b: Body, bowl: BowlWall) => {
    const above = bodies.filter((o) => o !== b && o.rule.move && o.min.y >= b.min.y + 0.05 && o.max.x >= b.min.x && o.min.x <= b.max.x && o.max.z >= b.min.z && o.min.z <= b.max.z);
    let up = 0;
    while (up < 3 && throughWall(b, bowl).worst > 0.1) {
      shift(b, 0, 0.05, 0);
      up += 0.05;
    }
    for (const o of above) shift(o, 0, up, 0);
  };
  const offWall = (b: Body, bowl: BowlWall, settle: () => void) => {
    if (Math.hypot(centre[0] - b.com.x, centre[1] - b.com.z) < 0.3) return upWall(b, bowl);
    const c0 = Math.max(coarseDepth(bodies, b), 0.9);
    const from = b.com.clone();
    const undo = snapshot(b);
    // (Else the way in that leaves it least sunk in a neighbour.)
    let best: { keep: () => void; deep: number } | undefined;
    const ways: [number, number][] = b.rule.soup ? [[0, 0]] : [0, 0.5, -0.5, 1, -1, 1.4, -1.4].map((a) => [a, 0]);
    // (Turned a little about the upright too, to fit beside its neighbour.)
    if (b.rule.turn) for (const yaw of [0.35, -0.35]) for (const a of [0, 0.5, -0.5]) ways.push([a, yaw]);
    for (const [a, yaw] of ways) {
      if (yaw) {
        const c = b.com.clone();
        turn(b, new Matrix4().makeTranslation(c.x, c.y, c.z).multiply(new Matrix4().makeRotationY(yaw)).multiply(new Matrix4().makeTranslation(-c.x, -c.y, -c.z)));
      }
      // (Set down the sloped wall it may pass through again: in, down, in again.)
      for (let n = 0; n < 4; n++) {
        slideIn(b, bowl, a);
        settle();
        if (b.rule.soup || throughWall(b, bowl).worst <= 0.1) break;
      }
      if (b.rule.soup) return;
      const clear = throughWall(b, bowl).worst <= 0.1;
      const deep = coarseDepth(bodies, b);
      if (clear && deep <= c0) return;
      if (!best || (clear && deep < best.deep)) best = { keep: snapshot(b), deep: clear ? deep : Infinity };
      undo();
    }
    best?.keep();
    // (Pressed into a neighbour all the same: that neighbour gives way inward by as much, if it can.)
    if (!best || !Number.isFinite(best.deep)) return;
    const dx = b.com.x - from.x;
    const dz = b.com.z - from.z;
    if (Math.hypot(dx, dz) < 1e-3) return;
    for (const o of bodies) {
      if (o === b || o.entry === b.entry || !o.rule.move || o.rule.soup) continue;
      if (o.max.x < b.min.x - 0.3 || o.min.x > b.max.x + 0.3 || o.max.z < b.min.z - 0.3 || o.min.z > b.max.z + 0.3) continue;
      if (Math.max(within([b], [o]), within([o], [b])) <= c0) continue;
      const o0 = Math.max(coarseDepth(bodies, o), 0.9);
      const oSole = Math.min(0, Math.max(-1, soleOf(bodies, o, world).gap));
      const back = snapshot(o);
      shift(o, dx, 0, dz);
      setOn(bodies, o, world, oSole);
      if (throughWall(o, bowl).worst > 0.1 || coarseDepth(bodies, o) > o0 || Math.max(within([b], [o]), within([o], [b])) > c0) back();
      else sideways = Math.max(sideways, Math.hypot(dx, dz));
    }
  };
  // 1. Inside the ware: nothing through a bowl's wall, nothing hanging over its rim or a plate's edge.
  for (const b of movable) {
    const x0 = b.com.x;
    const z0 = b.com.z;
    const sole0 = b.rule.soup ? 0 : Math.min(0, Math.max(-1, soleOf(bodies, b, world).gap));
    const lift0 = b.rule.soup ? 0 : liftOf(b, world);
    const coarse0 = world.ware ? Math.max(coarseDepth(bodies, b), 0.9) : 0;
    let changed = false;
    const settle = () => {
      if (b.rule.soup) return;
      setOn(bodies, b, world, sole0);
      // (Slid in against a neighbour: it settles beside it, never lifted onto it as a pile.)
      const most = Math.max(lift0 + 0.1, 0.38);
      const lift = liftOf(b, world);
      if (lift > most) shift(b, 0, most - lift, 0);
    };
    if (world.bowl && throughWall(b, world.bowl).worst > 0.1) {
      offWall(b, world.bowl, settle);
      changed = true;
    }
    let over = false;
    if (!b.rule.soup)
      for (let k = 0; k < 12; k++) {
        const o = overhangOf(bodies, b, world);
        if (o.share <= 0.2) break;
        inward(b, Math.max(0.3, Math.min(1, o.reach)));
        changed = over = true;
        if (world.bowl && throughWall(b, world.bowl).worst > 0.1) break;
      }
    if (changed) {
      if (over) settle();
      // (Brought in off a plate's edge against a neighbour: it rests on it, not in it.)
      if (over && world.ware) for (let up = 0; up < 2.5 && coarseDepth(bodies, b) > coarse0; up += 0.1) shift(b, 0, 0.1, 0);
      sideways = Math.max(sideways, Math.hypot(b.com.x - x0, b.com.z - z0));
      moved++;
    }
  }

  t = lap('contain', t);
  // 2. Gravity: lowest first, each body in the air set down onto what is under it, twice round (what
  // rests on a piece follows it down).
  for (let round = 0; round < 2; round++) {
    let any = false;
    const order = movable.filter((b) => !b.rule.soup).sort((a, b) => a.min.y - b.min.y);
    for (const b of order) {
      const sole = soleOf(bodies, b, world);
      if (inAir(bodies, b, world, sole.gap) && down(b, sole.gap - 0.03)) {
        any = true;
        moved++;
      }
    }
    if (!any) break;
  }

  t = lap('gravity', t);
  // 3. Centre of mass: a body that would tip (its centre outside what holds it), or a flat cut with
  // most of its sole in the air (lying on another's edge), comes to rest: rocked a little onto what is
  // under it (the lowest its centre can come, as a real piece settles), shifted a little so its centre
  // comes over what holds it, or laid onto its broad face; the smallest change that leaves it resting,
  // stable and no deeper in anything is kept.
  const order = movable.filter((b) => !b.rule.soup).sort((a, b) => a.min.y - b.min.y);
  for (const b of order) {
    const bal = balanceOf(bodies, b, world);
    const sole = soleOf(bodies, b, world);
    const air0 = sole.cells ? sole.air / sole.cells : 0;
    const mean0 = sole.mean;
    const airy = b.rule.flat && air0 > 0.5;
    if (!Number.isFinite(bal.off) || (bal.off <= BALANCE && !airy)) continue;
    const deep0 = depthIn(bodies, b);
    const coarse0 = Math.max(coarseDepth(bodies, b), 0.9);
    const near0 = Math.max(nearestOf(bodies, b), 0.5);
    const sole0 = Math.min(0, Math.max(-1, sole.gap));
    const x0 = b.com.x;
    const z0 = b.com.z;
    const box0 = { min: b.min.clone(), max: b.max.clone() };
    const tilt0 = b.rule.flat ? tiltAsMeasured(b) : 0;
    const lift0 = liftOf(b, world);
    /** How much farther from its nearest neighbour a toppled or slid body may end (cm): it left them by falling. */
    let apart = 0;
    let gap0: number | undefined;
    const undoAll = snapshot(b);
    const partGapBefore = () => {
      // (Measured where it lay before any try.)
      const now = snapshot(b);
      undoAll();
      const g = partGap(bodies, b.entry);
      now();
      return g;
    };
    /** Follow-up 3: refused only for leaving its base, the least lean still on it (with its restore). */
    let offTried = false;
    let lean: { off: number; keep: () => void } | undefined;
    const fine = () => {
      // (The cheap checks first.)
      const now = soleOf(bodies, b, world);
      if (now.gap > 0.1 && inAir(bodies, b, world, now.gap)) return false;
      if (airy && now.cells && now.air / now.cells > 0.5 && now.mean > mean0 * 0.8) return false;
      // (Never left tipped as the layout's own check reads tipped: past about 10 degrees with a far end in the air.)
      if (b.rule.flat) {
        const tilt = tiltAsMeasured(b);
        if (tilt > Math.max(0.27, tilt0 + 0.01) || (tilt > Math.max(0.16, tilt0 + 0.01) && now.widest > 1.2)) return false;
      }
      if (world.bowl && throughWall(b, world.bowl).worst > 0.1) return false;
      if (overhangOf(bodies, b, world).share > 0.25) return false;
      // (A flat cut over air may come down onto the food under it as far as a set-down does: 0.3 cm.)
      if (depthIn(bodies, b) > deep0 + (airy || apart ? 0.3 : 0.1)) return false;
      if (coarseDepth(bodies, b) > coarse0) return false;
      // (Never moved off on its own: no farther from its nearest neighbour, seen from above.)
      if (nearestOf(bodies, b) > near0 + apart) return false;
      // (One that fell never leaves its dish part standing apart from the others.)
      if (apart && partGap(bodies, b.entry) > Math.max(gap0 ??= partGapBefore(), 0.9)) return false;
      // (Never piled where it lay on the ware: no higher over the ground than it was, or than a topping's allowance.)
      if (liftOf(b, world) > Math.max(lift0 + 0.1, 0.4)) return false;
      const off = balanceOf(bodies, b, world).off;
      // (Follow-up 3: it stays on the base it was planned on, a toast, a pepper half, a leaf bed; never fallen off it.)
      if (offBase(b, world)) {
        if (off <= BALANCE) offTried = true;
        return false;
      }
      if (off <= BALANCE) return true;
      if (off < bal.off - 0.05 && (!lean || off < lean.off)) lean = { off, keep: snapshot(b) };
      return false;
    };
    const tries: (() => void)[] = [];
    if (b.rule.turn && b.rule.flat) tries.push(() => fitFlat(bodies, b, world, 0.27, airy ? 1 : 0, centre));
    // (Balanced, only lying on an edge with air under it: laid along what is under it, nothing more.)
    const tipping = bal.off > BALANCE;
    if (b.rule.turn && tipping) tries.push(() => rock(bodies, b, world, b.rule.flat ? 0.25 : 0.3));
    const len = Math.hypot(bal.toward[0], bal.toward[1]);
    if (tipping && len > 1e-3)
      for (const d of [bal.off + 0.2, bal.off + 0.6]) if (d <= 2) tries.push(() => (shift(b, (bal.toward[0] / len) * d, 0, (bal.toward[1] / len) * d), setOn(bodies, b, world, sole0)));
    if (b.rule.turn && b.rule.flat && tipping)
      tries.push(() => {
        const m = flattestTurn(b);
        if (m) turn(b, m);
        setOn(bodies, b, world, sole0);
      });
    // (Follow-up 2: still tipping, it topples over the edge it leans past, onto what is under it; or,
    // off the side of a heap, it slides on down that way and comes to rest below.)
    const falls: [number, () => void][] = [];
    if (b.rule.turn && tipping) {
      falls.push([0.5, () => topple(bodies, b, world, b.rule.flat ? 0.27 : 0.6)]);
      // (A slice, a crisp or a fry slides on; a round piece, a berry or a cube, does not roll free.)
      if (b.rule.flat || !roundOf(b)) for (const d of [1, 2, 3]) falls.push([d + 0.5, () => topple(bodies, b, world, b.rule.flat ? 0.27 : 0.6, d)]);
    }
    // (On a bed of leaves a chunky piece nestles into them; or topples, then nestles.)
    if (tipping && !b.rule.flat && world.springy) {
      falls.unshift([0, () => nestle(bodies, b, world)]);
      if (b.rule.turn) falls.splice(2, 0, [0.5, () => (topple(bodies, b, world, 0.6), nestle(bodies, b, world))]);
    }
    let kept = false;
    for (const [k, attempt] of [...tries.map((t) => [0, t] as [number, () => void]), ...falls]) {
      apart = k;
      const undo = snapshot(b);
      attempt();
      if (fine()) {
        kept = true;
        break;
      }
      undo();
    }
    // (Its only stable rest was off its base: the nearest rest still on it, leaning a little less, counted unstable.)
    if (!kept && offTried && lean) {
      lean.keep();
      kept = true;
    }
    if (kept) {
      moved++;
      sideways = Math.max(sideways, Math.hypot(b.com.x - x0, b.com.z - z0));
      // (What lay on it, where it was or where it is now, is set down again, lowest first.)
      for (const o of order) {
        if (o === b || o.max.x < Math.min(b.min.x, box0.min.x) || o.min.x > Math.max(b.max.x, box0.max.x) || o.max.z < Math.min(b.min.z, box0.min.z) || o.min.z > Math.max(b.max.z, box0.max.z)) continue;
        const above = soleOf(bodies, o, world);
        if (inAir(bodies, o, world, above.gap)) down(o, above.gap - 0.03);
      }
    }
  }
  t = lap('balance', t);
  // 4. Once more inside the bowl: what was set down or turned is never left through its wall.
  if (world.bowl)
    for (const b of movable) {
      const x0 = b.com.x;
      const z0 = b.com.z;
      const bowl = world.bowl;
      if (throughWall(b, bowl).worst <= 0.1) continue;
      // (Moved in off the slope it may stand over air: set down, and in again, until it rests inside.)
      offWall(b, bowl, () => {
        if (!b.rule.soup)
          for (let k = 0; k < 4; k++) {
            const sole = soleOf(bodies, b, world);
            if (!inAir(bodies, b, world, sole.gap)) break;
            shift(b, 0, -(sole.gap - 0.03), 0);
            slideIn(b, bowl, 0);
          }
      });
      sideways = Math.max(sideways, Math.hypot(b.com.x - x0, b.com.z - z0));
      moved++;
    }
  // 5. A last round of gravity, lowest first: nothing left over what moved from under it.
  for (const b of movable.filter((o) => !o.rule.soup).sort((x, y) => x.min.y - y.min.y)) {
    const sole = soleOf(bodies, b, world);
    if (inAir(bodies, b, world, sole.gap)) down(b, sole.gap - 0.03);
  }
  t = lap('wall2', t);
  const after = RESTING.measure || RESTING.measureBefore ? measure(bodies, world, name) : undefined;
  lap('measure', t);
  RESTING_STATS.ms += performance.now() - start - (before ? beforeMs : 0);
  RESTING_STATS.dishes++;
  const bases = bodies.map((b) => [b.base === 'ground' ? -2 : b.base ? bodies.indexOf(b.base) : -1, b.base0 ?? 0, b.from?.[0] ?? b.com.x, b.from?.[1] ?? b.com.z]);
  return { before, after, sideways, moved, bases };
}
