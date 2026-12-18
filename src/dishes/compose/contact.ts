import { Vector3, type BufferGeometry } from 'three';
import type { FormPiece } from '../../ingredients/forms/kit/piece';
import { Table } from '../kit/place';
import { unheld } from './held';
import type { Laid } from './heroBuild';

/**
 * Whether every separate piece of a dish lies on something (the polish round, P2). A group's lowest point
 * says nothing about its others: one fry on the board hid six in the air. So each piece is its own body
 * here (each herb, each crumb, each fry of a modelled heap), and a piece is held only if it touches
 * something that is itself held, all the way down to the ware.
 */

export interface Body {
  /** What it is, for the report. */
  what: string;
  role: string;
  points: Float32Array;
  min: [number, number, number];
  max: [number, number, number];
  /** Where it came from. */
  laid: Laid;
  /** A shell's own part, modelled in place. */
  shell: boolean;
  /** One of many like it in its part: a fry, a seed. */
  loose: boolean;
}

/** The separate bodies of one geometry, as lists of triangles (points at the same place are one). */
export function looseParts(g: BufferGeometry, weld = true): number[][] {
  const pos = g.getAttribute('position');
  const index = g.getIndex();
  const n = index ? index.count : pos.count;
  const parent = new Int32Array(pos.count).map((_, i) => i);
  const find = (i: number): number => {
    while (parent[i] !== i) i = parent[i] = parent[parent[i]];
    return i;
  };
  const at = new Map<string, number>();
  if (weld) for (let i = 0; i < pos.count; i++) {
    const key = `${Math.round(pos.getX(i) * 500)},${Math.round(pos.getY(i) * 500)},${Math.round(pos.getZ(i) * 500)}`;
    const first = at.get(key);
    if (first === undefined) at.set(key, i);
    else parent[find(i)] = find(first);
  }
  const corner = (t: number) => (index ? index.getX(t) : t);
  for (let t = 0; t + 2 < n; t += 3) {
    const a = find(corner(t));
    parent[find(corner(t + 1))] = a;
    parent[find(corner(t + 2))] = a;
  }
  const out = new Map<number, number[]>();
  for (let t = 0; t + 2 < n; t += 3) {
    const root = find(corner(t));
    let list = out.get(root);
    if (!list) out.set(root, (list = []));
    list.push(corner(t), corner(t + 1), corner(t + 2));
  }
  return [...out.values()];
}

const STEP = 0.1;

/** Points all over a list of triangles, about `step` apart. */
export function cover(g: BufferGeometry, corners: ArrayLike<number>, into: number[], step = STEP): void {
  const pos = g.getAttribute('position');
  const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
  for (let t = 0; t < corners.length; t += 3) {
    a.fromBufferAttribute(pos, corners[t]);
    b.fromBufferAttribute(pos, corners[t + 1]);
    c.fromBufferAttribute(pos, corners[t + 2]);
    const n = Math.max(1, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / step));
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= n - i; j++) {
        const [u, v] = [i / n, j / n];
        const w = 1 - u - v;
        into.push(a.x * w + b.x * u + c.x * v, a.y * w + b.y * u + c.y * v, a.z * w + b.z * u + c.z * v);
      }
  }
}

function body(what: string, role: string, laid: Laid, points: number[], o: { shell: boolean; loose: boolean }): Body {
  const min: [number, number, number] = [Infinity, Infinity, Infinity];
  const max: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < points.length; i++) {
    const k = i % 3;
    if (points[i] < min[k]) min[k] = points[i];
    if (points[i] > max[k]) max[k] = points[i];
  }
  return { what, role, points: Float32Array.from(points), min, max, laid, ...o };
}

/** A dish as its separate bodies. An ingredient's skin and flesh are one; each small piece and each loose part of a shell is its own. */
export function bodiesOf(laid: Laid[]): Body[] {
  const out: Body[] = [];
  for (const l of laid) {
    const own = l.pieces.filter((p) => !p.bit && !p.asset?.startsWith('hero-') && l.what !== 'herbs' && l.what !== 'ware');
    if (own.length) {
      const points: number[] = [];
      for (const p of own) cover(p.geometry, all(p), points);
      out.push(body(l.what, own[0].role, l, points, { shell: false, loose: false }));
    }
    for (const p of l.pieces) {
      if (own.includes(p)) continue;
      if (p.bit || l.what === 'herbs' || l.what === 'ware') {
        const points: number[] = [];
        cover(p.geometry, all(p), points, l.what === 'ware' ? 0.2 : STEP);
        out.push(body(l.what, p.role, l, points, { shell: false, loose: false }));
        continue;
      }
      const parts = looseParts(p.geometry);
      for (const part of parts) {
        const points: number[] = [];
        cover(p.geometry, part, points);
        out.push(body(l.what, p.role, l, points, { shell: true, loose: parts.length > 1 }));
      }
    }
  }
  return out;
}

function all(p: FormPiece): number[] {
  const index = p.geometry.getIndex();
  return index ? Array.from(index.array as ArrayLike<number>) : Array.from({ length: p.geometry.getAttribute('position').count }, (_, i) => i);
}

/** The bodies that hang in the air: not touching (within `reach` cm) anything held up from the ware. */
export function floaters(bodies: Body[], reach = 0.14): { body: Body; gap: number }[] {
  const cell = reach;
  const key = (x: number, y: number, z: number) => (Math.floor(x / cell) + 4096) * 67108864 + (Math.floor(y / cell) + 512) * 8192 + (Math.floor(z / cell) + 4096);
  // The first body in each small cell; a second one there touches it.
  const grid = new Map<number, number>();
  const parent = bodies.map((_, n) => n);
  const find = (n: number): number => {
    while (parent[n] !== n) n = parent[n] = parent[parent[n]];
    return n;
  };
  const cells = bodies.map((b, n) => {
    const own = new Set<number>();
    for (let i = 0; i < b.points.length; i += 3) own.add(key(b.points[i], b.points[i + 1], b.points[i + 2]));
    for (const k of own) {
      const first = grid.get(k);
      if (first === undefined) grid.set(k, n);
      else parent[find(n)] = find(first);
    }
    return own;
  });
  const around: number[] = [];
  for (const dx of [-1, 0, 1]) for (const dy of [-1, 0, 1]) for (const dz of [-1, 0, 1]) if (dx || dy || dz) around.push(dx * 67108864 + dy * 8192 + dz);
  bodies.forEach((b, n) => {
    if (b.laid.what === 'ware') return;
    for (const k of cells[n]) for (const d of around) {
      const m = grid.get(k + d);
      if (m !== undefined && m !== n) parent[find(n)] = find(m);
    }
  });
  // (Straight on the table when there is no ware: what stands lowest is the ground. The table itself always is: a dish in its
  // own bowl stands on it beside the small plate its side is on.)
  const floor = Math.min(...bodies.map((b) => b.min[1]));
  const ware = bodies.some((b) => b.laid.what === 'ware');
  const ground = new Set(bodies.flatMap((b, n) => (b.laid.what === 'ware' || (!ware && b.min[1] < floor + 0.1) || b.min[1] < 0.1 ? [find(n)] : [])));
  const held = bodies.map((_, n) => ground.has(find(n)));
  const out: { body: Body; gap: number }[] = [];
  bodies.forEach((b, n) => {
    if (held[n]) return;
    // How far it would fall.
    const under = new Table(() => floor);
    for (const [m, o] of bodies.entries()) if (held[m] && o.max[0] > b.min[0] && o.min[0] < b.max[0] && o.max[2] > b.min[2] && o.min[2] < b.max[2]) addPoints(under, o, b.min[1] + 0.1);
    let gap = Infinity;
    for (let i = 0; i < b.points.length; i += 3) gap = Math.min(gap, b.points[i + 1] - under.height(b.points[i], b.points[i + 2]));
    out.push({ body: b, gap });
  });
  return out;
}

/** A body's points under a height, as ground. */
function addPoints(table: Table, b: Body, below = Infinity): void {
  for (let i = 0; i < b.points.length; i += 3) if (b.points[i + 1] < below) table.raise(b.points[i], b.points[i + 2], b.points[i + 1]);
}

/**
 * How a flat little piece lies: of five places over its footprint (its middle and four toward its ends),
 * how many are within `near` cm of what is under them; and how far its lowest point is off it.
 */
export function lie(b: Body, under: { height: (x: number, z: number) => number }, near = 0.3): { touching: number; gap: number } {
  let gap = Infinity;
  for (let i = 0; i < b.points.length; i += 3) gap = Math.min(gap, b.points[i + 1] - under.height(b.points[i], b.points[i + 2]));
  const [cx, cz] = [(b.min[0] + b.max[0]) / 2, (b.min[2] + b.max[2]) / 2];
  const [hx, hz] = [(b.max[0] - b.min[0]) * 0.3, (b.max[2] - b.min[2]) * 0.3];
  let touching = 0;
  for (const [x, z] of [[cx, cz], [cx + hx, cz], [cx - hx, cz], [cx, cz + hz], [cx, cz - hz]]) {
    // (The piece's own point nearest that place: a fern has gaps.)
    let best = Infinity, at = 0;
    for (let i = 0; i < b.points.length; i += 3) {
      const d = (b.points[i] - x) ** 2 + (b.points[i + 2] - z) ** 2;
      if (d < best - 1e-6 || (d < best + 1e-6 && b.points[i + 1] < b.points[at + 1])) (best = d), (at = i);
    }
    if (b.points[at + 1] - under.height(b.points[at], b.points[at + 2]) <= near) touching++;
  }
  return { touching, gap };
}

/** The top of everything but `except`, as ground. */
export function groundWithout(bodies: Body[], except: (b: Body) => boolean): Table {
  const table = new Table(() => -Infinity, 0.15);
  for (const b of bodies) if (!except(b)) addPoints(table, b);
  return table;
}

/** How deep two solid pieces are in each other (cm): the deepest point of one inside the other, by the shortest way out. */
export function overlap(a: Body, b: Body): number {
  for (let k = 0; k < 3; k++) if (a.max[k] <= b.min[k] || b.max[k] <= a.min[k]) return 0;
  const cell = 0.15;
  const tops = new Map<string, [number, number]>();
  for (let i = 0; i < b.points.length; i += 3) {
    const k = `${Math.floor(b.points[i] / cell)},${Math.floor(b.points[i + 2] / cell)}`;
    const t = tops.get(k);
    const y = b.points[i + 1];
    if (!t) tops.set(k, [y, y]);
    else (t[0] = Math.min(t[0], y)), (t[1] = Math.max(t[1], y));
  }
  const inside = (x: number, y: number, z: number) => {
    const t = tops.get(`${Math.floor(x / cell)},${Math.floor(z / cell)}`);
    return t ? Math.min(t[1] - y, y - t[0]) : -1;
  };
  let deepest = 0;
  const step = Math.max(1, Math.floor(a.points.length / 3 / 900)) * 3;
  for (let i = 0; i < a.points.length; i += step) {
    const [x, y, z] = [a.points[i], a.points[i + 1], a.points[i + 2]];
    let d = inside(x, y, z);
    if (d <= deepest) continue;
    for (let r = cell; r < d; r += cell)
      if ([[r, 0], [-r, 0], [0, r], [0, -r], [r * 0.7, r * 0.7], [-r * 0.7, r * 0.7], [r * 0.7, -r * 0.7], [-r * 0.7, -r * 0.7]].some(([dx, dz]) => inside(x + dx, y, z + dz) <= 0)) {
        d = r;
        break;
      }
    deepest = Math.max(deepest, d);
  }
  return deepest;
}

/** How deep two pieces (each its own parts) are in each other, the second moved over by (dx, dz). */
export function intoEachOther(one: FormPiece[], other: FormPiece[], dx = 0, dz = 0): number {
  const none = {} as Laid;
  const skin = (pieces: FormPiece[], x: number, z: number) => {
    const points: number[] = [];
    for (const p of pieces) cover(p.geometry, all(p), points, 0.16);
    return body('', '', none, x || z ? points.map((v, i) => v + (i % 3 === 0 ? x : i % 3 === 2 ? z : 0)) : points, { shell: false, loose: false });
  };
  const [a, b] = [skin(one, 0, 0), skin(other, dx, dz)];
  return Math.max(overlap(a, b), overlap(b, a));
}

/** The three highest bodies over each cell, so each piece can be asked what is there without it. */
class Tops {
  private readonly cells = new Map<number, [number, number][]>();
  constructor(bodies: Body[], private readonly cell = 0.15) {
    bodies.forEach((b, n) => {
      const own = new Map<number, number>();
      for (let i = 0; i < b.points.length; i += 3) {
        const k = this.key(b.points[i], b.points[i + 2]);
        const h = own.get(k);
        if (h === undefined || b.points[i + 1] > h) own.set(k, b.points[i + 1]);
      }
      for (const [k, y] of own) {
        const list = this.cells.get(k);
        if (!list) this.cells.set(k, [[y, n]]);
        else {
          list.push([y, n]);
          list.sort((p, q) => q[0] - p[0]);
          if (list.length > 3) list.length = 3;
        }
      }
    });
  }
  private key(x: number, z: number): number {
    return Math.floor(x / this.cell) * 100003 + Math.floor(z / this.cell);
  }
  without(n: number): { height: (x: number, z: number) => number } {
    return { height: (x, z) => this.cells.get(this.key(x, z))?.find(([, m]) => m !== n)?.[0] ?? -Infinity };
  }
}

/** Leaves and soft things: what lies against them presses in, so they are not measured for depth. */
const SOFT = new Set(['spinach', 'romaine', 'cabbage', 'milk', 'rice']);

export interface Contact {
  /** Pieces in the air, and how far each would fall (cm). */
  floating: string[];
  /** Pieces that touch something, but are not held up by it. */
  hanging: string[];
  /** Pieces deeper than 0.3 cm in another. */
  sunk: string[];
  /** Each scattered group (the herbs, a strewn topping): its pieces' turns, places and mean size, and any that do not lie. */
  garnish: { what: string; turns: number[]; places: [number, number][]; size: number; loose: string[]; outside: string[] }[];
}

/** Measure a finished dish, piece by piece (`turn` gives how a fallen piece was turned). */
export function contactOf(laid: Laid[], turn: (p: FormPiece) => number | undefined, vessel: (role: string) => boolean): Contact {
  const bodies = bodiesOf(laid);
  const hanging = floaters(bodies);
  const inAir = new Set(hanging.map((h) => h.body));
  const floating = hanging.map(({ body: b, gap }) => `${b.what}/${b.role} ${gap.toFixed(2)} cm`);
  const solid = bodies.filter((b) => !b.shell && b.what !== 'ware' && b.what !== 'herbs' && !b.laid.mass && !b.laid.stacked);
  const sunk: string[] = [];
  for (const a of solid) for (const b of solid) if (a !== b && !SOFT.has(a.what) && !SOFT.has(b.what)) {
    const d = overlap(a, b);
    if (d > 0.3) sunk.push(`${a.what} in ${b.what} ${d.toFixed(2)} cm`);
  }
  const garnish: Contact['garnish'] = [];
  const tops = new Tops(bodies);
  const numbers = new Map(bodies.map((b, n) => [b, n]));
  const food = groundWithout(bodies, (b) => b.what === 'herbs' || !!b.laid.fallen || b.what === 'ware' || vessel(b.role));
  const masses = new Set(laid.filter((l) => l.fallen).map((l) => l.mass));
  for (const group of [undefined, ...masses]) {
    const own = bodies.filter((b) => (group === undefined ? b.what === 'herbs' : b.laid.mass === group));
    if (!own.length) continue;
    const entry: Contact['garnish'][number] = { what: group === undefined ? 'herbs' : [...new Set(own.map((b) => b.what))].join('+'), turns: [], places: [], size: own.reduce((sum, b) => sum + Math.max(b.max[0] - b.min[0], b.max[2] - b.min[2]), 0) / own.length, loose: [], outside: [] };
    const pieces = laid.filter((l) => (group === undefined ? l.what === 'herbs' : l.mass === group)).flatMap((l) => l.pieces);
    for (const p of pieces) {
      const t = turn(p);
      if (t !== undefined) entry.turns.push(t);
    }
    const beside = own.filter((b) => !Number.isFinite(food.height((b.min[0] + b.max[0]) / 2, (b.min[2] + b.max[2]) / 2))).length > own.length / 2;
    for (const b of own) {
      entry.places.push([(b.min[0] + b.max[0]) / 2, (b.min[2] + b.max[2]) / 2]);
      const { touching, gap } = lie(b, tops.without(numbers.get(b)!));
      // (A crumb is as thick as it is wide: it lies when it touches. A leaf has to lie along the food.)
      const flat = b.max[1] - b.min[1] < 0.45 * Math.max(b.max[0] - b.min[0], b.max[2] - b.min[2]);
      // (On a steep side the cell under a round crumb is not where it touches: there it is asked in the round.)
      if (inAir.has(b) || (flat && gap > 0.1) || (group === undefined && flat && touching < 3)) entry.loose.push(`${b.role} ${touching} of 5, ${gap.toFixed(2)} cm`);
      if (beside) continue;
      let out = 0;
      for (let i = 0; i < b.points.length; i += 3) {
        const [x, z] = [b.points[i], b.points[i + 2]];
        if (![[0, 0], [0.2, 0], [-0.2, 0], [0, 0.2], [0, -0.2]].some(([dx, dz]) => Number.isFinite(food.height(x + dx, z + dz)))) out++;
      }
      if (out > (b.points.length / 3) * 0.1) entry.outside.push(`${b.role} ${((300 * out) / b.points.length).toFixed(0)}%`);
    }
    garnish.push(entry);
  }
  return { floating, hanging: unheld(laid).map((h) => `${h.l.what} hangs with ${h.air.toFixed(1)} cm of air under it`), sunk, garnish };
}
