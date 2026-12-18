import { Matrix4, Quaternion, Vector3, type BufferGeometry } from 'three';
import type { FormPiece } from '../../ingredients/forms/kit/piece';
import { posed, type Table } from '../kit/place';

/**
 * Garnish as a hand lets it fall (the polish round, P1): every piece turned its own way, a little tilted,
 * in loose clusters with bare places between, and lying on what is under it. Set flat and dropped until one
 * point touched, a leaf on a round egg stood in the air on that point; so here a piece first leans the way
 * the food slopes under it, and a place where it would still not lie is passed over for another.
 */

const UP = new Vector3(0, 1, 0);

/** How each fallen piece was turned (radians), for the checks. */
export const TURNS = new WeakMap<BufferGeometry, number>();

/** A piece's own points, thinned (its lowest are always among them). */
function pointsOf(pieces: FormPiece[], most = 260): Vector3[] {
  const all: Vector3[] = [];
  for (const p of pieces) {
    const pos = p.geometry.getAttribute('position');
    const step = Math.max(1, Math.floor((pos.count * pieces.length) / most));
    for (let i = 0; i < pos.count; i += step) all.push(new Vector3(pos.getX(i), pos.getY(i), pos.getZ(i)));
  }
  return all;
}

export interface Rest {
  pieces: FormPiece[];
  /** Of five places over its footprint, how many lie within 0.2 cm of what is under them. */
  touching: number;
  /** How steep the ground is (radians). */
  slope: number;
  /** The share of it that is over `food`. */
  on: number;
}

/**
 * A light piece laid down where it is: leaned to the ground under it (a plane through the heights under its
 * footprint), tilted by up to `tilt`, then let down until it touches, pressed in `press`.
 */
export function settled(pieces: FormPiece[], ground: Table, o: { random: () => number; tilt?: number; press?: number; food?: Table; floor?: (x: number, z: number) => number }): Rest {
  const points = pointsOf(pieces);
  const middle = points.reduce((s, p) => s.add(p), new Vector3()).multiplyScalar(1 / points.length);
  const turn = new Quaternion();
  const q = new Vector3();
  let slope = 0;
  for (let pass = 0; pass < 3; pass++) {
    // The plane y = a x + b z + c that fits the ground under it best.
    let [xx, xz, zz, xy, zy, my, mx, mz] = [0, 0, 0, 0, 0, 0, 0, 0];
    const at = points.map((p) => {
      q.copy(p).sub(middle).applyQuaternion(turn);
      return [q.x, ground.height(middle.x + q.x, middle.z + q.z), q.z];
    });
    for (const [x, y, z] of at) (mx += x), (my += y), (mz += z);
    (mx /= at.length), (my /= at.length), (mz /= at.length);
    for (const [x, y, z] of at) (xx += (x - mx) ** 2), (xz += (x - mx) * (z - mz)), (zz += (z - mz) ** 2), (xy += (x - mx) * (y - my)), (zy += (z - mz) * (y - my));
    const det = xx * zz - xz * xz;
    if (det < 1e-9) break;
    const [a, b] = [(xy * zz - zy * xz) / det, (zy * xx - xy * xz) / det];
    const normal = new Vector3(-a, 1, -b).normalize();
    slope = Math.acos(normal.y);
    turn.setFromUnitVectors(UP, normal);
    if (slope < 0.01) break;
  }
  const tilt = o.tilt ?? 0.14;
  const lean = new Quaternion().setFromAxisAngle(new Vector3(Math.cos(o.random() * 6.283), 0, Math.sin(o.random() * 6.283)).normalize(), tilt * o.random());
  turn.multiply(lean);
  const m = new Matrix4().makeTranslation(middle.x, middle.y, middle.z).multiply(new Matrix4().makeRotationFromQuaternion(turn)).multiply(new Matrix4().makeTranslation(-middle.x, -middle.y, -middle.z));
  let laid = posed(pieces, m);
  let drop = Infinity;
  for (const p of laid) {
    const pos = p.geometry.getAttribute('position');
    for (let i = 0; i < pos.count; i++) drop = Math.min(drop, pos.getY(i) - ground.height(pos.getX(i), pos.getZ(i)));
  }
  laid = posed(laid, { at: [0, -drop - (o.press ?? 0.04), 0] });
  const now = pointsOf(laid, 900);
  const [x0, x1, z0, z1] = now.reduce(([a, b, c, d], p) => [Math.min(a, p.x), Math.max(b, p.x), Math.min(c, p.z), Math.max(d, p.z)], [Infinity, -Infinity, Infinity, -Infinity]);
  const [cx, cz, hx, hz] = [(x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) * 0.3, (z1 - z0) * 0.3];
  let touching = 0;
  for (const [x, z] of [[cx, cz], [cx + hx, cz], [cx - hx, cz], [cx, cz + hz], [cx, cz - hz]]) {
    let best = now[0], near = Infinity;
    for (const p of now) {
      const d = (p.x - x) ** 2 + (p.z - z) ** 2 + p.y * 1e-4;
      if (d < near) (near = d), (best = p);
    }
    if (best.y - ground.height(best.x, best.z) <= 0.2) touching++;
  }
  const on = o.food ? now.filter((p) => o.food!.height(p.x, p.z) > ground.height(p.x, p.z) - 0.12 && o.food!.height(p.x, p.z) > (o.floor?.(p.x, p.z) ?? -Infinity) + 0.2).length / now.length : 1;
  return { pieces: laid, touching, slope, on };
}

/** How uneven places are: the spread of each one's distance to its nearest, against their mean. */
export function spread(places: [number, number][]): number {
  const near = places.map((a) => Math.min(...places.filter((b) => b !== a).map((b) => Math.hypot(a[0] - b[0], a[1] - b[1]))));
  const mean = near.reduce((s, v) => s + v, 0) / near.length;
  return Math.sqrt(near.reduce((s, v) => s + (v - mean) ** 2, 0) / near.length) / mean;
}

/** Whether pieces this big lie in one heap (each against its neighbours): then how evenly they are spread says nothing. */
export function heaped(places: [number, number][], size: number): boolean {
  const near = places.map((a) => Math.min(...places.filter((b) => b !== a).map((b) => Math.hypot(a[0] - b[0], a[1] - b[1]))));
  return near.reduce((s, v) => s + v, 0) / near.length < size * 1.3;
}

const apart = (a: number, b: number) => Math.abs(((((a - b) % 6.2832) + 9.4248) % 6.2832) - 3.1416);

/**
 * Places and turns for `n` pieces, uneven on purpose: a few loose clusters, some pieces by themselves, bare
 * places between, and no turn near one already used. The places are drawn first (again until they are uneven
 * enough), then each piece is laid at its own, or as near it as it will lie. `spot` gives a place; `lay`
 * tries a piece there (undefined when it cannot), and the best try is kept when none will quite do.
 */
export function scatter<T>(n: number, random: () => number, o: { spot: () => [number, number] | undefined; lay: (i: number, at: [number, number], turn: number) => { done: T; good: number } | undefined; near?: [number, number]; tries?: number; placed?: (done: T) => void }): T[] {
  const [least, most] = o.near ?? [0.9, 1.9];
  const tries = o.tries ?? 26;
  const far = (a: [number, number], b: [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  let plan: [number, number][] = [];
  let uneven = -1;
  for (let go = 0; go < 24 && uneven < 0.42; go++) {
    const places: [number, number][] = [];
    const heads: [number, number][] = [];
    for (let i = 0; i < n; i++) {
      // About one in four stands alone; the rest gather round a few places.
      const alone = i % 4 === 3;
      const head = heads.length && (alone || heads.length * 3 > i) ? heads[Math.floor(random() * heads.length)] : undefined;
      let at: [number, number] | undefined;
      for (let t = 0; t < 14 && !at; t++) {
        let p: [number, number] | undefined;
        if (head && !alone) {
          const [a, r] = [random() * 6.2832, least * (0.4 + random() * 0.9)];
          p = [head[0] + Math.cos(a) * r, head[1] + Math.sin(a) * r];
        } else p = o.spot();
        if (!p) continue;
        const clear = alone || !head ? (t < 6 ? most * 1.3 : t < 10 ? most : least * 0.8) : least * 0.38;
        if (places.every((q) => far(p!, q) >= clear)) at = p;
      }
      at ??= o.spot();
      if (!at) continue;
      if (!alone && !head) heads.push(at);
      places.push(at);
    }
    const now = places.length > 2 ? spread(places) : 1;
    if (places.length > plan.length || (places.length === plan.length && now > uneven)) (plan = places), (uneven = now);
  }
  const out: T[] = [];
  const turns: number[] = [];
  for (let i = 0; i < n; i++) {
    const want = plan[i] ?? o.spot();
    if (!want) continue;
    let best: { done: T; good: number; turn: number } | undefined;
    for (let t = 0; t < tries; t++) {
      const [a, r] = [t * 2.39996, t < tries * 0.6 ? least * 0.1 * Math.sqrt(t) : 0];
      const at = t < tries * 0.6 ? ([want[0] + Math.cos(a) * r, want[1] + Math.sin(a) * r] as [number, number]) : o.spot();
      if (!at) continue;
      let turn = random() * 6.2832;
      for (let k = 0; k < 6 && turns.some((u) => apart(u, turn) < 0.2); k++) turn = random() * 6.2832;
      const tried = o.lay(i, at, turn);
      if (!tried) continue;
      if (!best || tried.good > best.good) best = { ...tried, turn };
      // (Good enough where it was meant to fall beats perfect somewhere else.)
      if (tried.good >= 1 || (t > 5 && best.good >= 0.55)) break;
    }
    if (!best) continue;
    out.push(best.done);
    o.placed?.(best.done);
    turns.push(best.turn);
  }
  return out;
}
