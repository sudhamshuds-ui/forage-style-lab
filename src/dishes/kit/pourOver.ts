import { BufferAttribute, BufferGeometry } from 'three';
import { Table } from './place';

/**
 * Sauce poured over food (the polish round, P3). The shape is modelled (assets-src/sauce-pour.py): a pool with an
 * uneven round edge, a few broad runs and a fat drop at each one's end, laid out flat as if peeled off. Here it
 * is laid back over whatever is under it, like a cloth set down on the food and let hang: from the middle out
 * along the food's own surface, over its rim, and so many centimetres down its side. So it touches everywhere,
 * follows the bumps, and runs over the edge where the food ends and not where the model guessed.
 */
export interface Pouring {
  /** The flat shell, in its own place (`ownPos`), and how far its rim circle is from the middle (cm). */
  shell: BufferGeometry;
  rim: number;
  /** Where it is poured. */
  at: [number, number];
  /** Turned round by this (radians). */
  turn?: number;
  /** The farthest the pool may go when the food has no rim (cm along it), and the least. */
  reach?: number;
  least?: number;
  /** A smaller pool with its runs still over the rim: 1 is as modelled, more draws it in. */
  tight?: number;
  /** How far down the side it runs, and how thick it is, against the model's. */
  deep?: number;
  thick?: number;
  /** A waffle's or a spiral's hollows are filled up to this height within this far of the middle. */
  wells?: [number, number];
  /** Nothing goes below this (the plate). */
  floor?: number;
}

/** One angle's way over the food: how far out and how high, every `STEP` cm along it. */
interface Way {
  r: number[];
  y: number[];
  /** How far along it the food's rim is. */
  rim: number;
}
const STEP = 0.1;
const ANGLES = 120;

export function pourOver(food: Table, o: Pouring): BufferGeometry {
  const own = o.shell.getAttribute('ownPos') ?? o.shell.getAttribute('position');
  const uv = o.shell.getAttribute('uv');
  const deep = o.deep ?? 1;
  const thick = o.thick ?? 1;
  const reach = o.reach ?? 7;
  let past = 0;
  for (let i = 0; i < own.count; i++) past = Math.max(past, Math.hypot(own.getX(i), own.getZ(i)) - o.rim);
  const length = reach + past * deep + 1;

  // The heights on a round grid, each the highest close by (a thick sauce bridges a crack), then softened.
  const rings = Math.ceil(length / STEP);
  const [x0, z0] = o.at;
  const raw: number[][] = [];
  for (let j = 0; j < ANGLES; j++) {
    const a = (j / ANGLES) * Math.PI * 2;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    raw.push(Array.from({ length: rings }, (_, i) => {
      const r = i * STEP;
      let h = -Infinity;
      for (const [u, v] of [[0, 0], [0.12, 0], [-0.12, 0], [0, 0.12], [0, -0.12]]) h = Math.max(h, food.height(x0 + c * (r + u) - s * v, z0 + s * (r + u) + c * v));
      return Math.max(h, o.floor ?? -Infinity, o.wells && r < o.wells[1] ? o.wells[0] : -Infinity);
    }));
  }
  const ways: Way[] = raw.map((line, j) => {
    const soft = line.map((h, i) => {
      // (Only among heights that are one surface: an edge stays an edge.)
      let [sum, n] = [0, 0];
      for (let di = -2; di <= 2; di++) for (let dj = -1; dj <= 1; dj++) {
        const v = raw[(j + dj + ANGLES) % ANGLES][Math.min(rings - 1, Math.abs(i + di))];
        if (Math.abs(v - h) > 0.35) continue;
        const w = 1 / (1 + Math.abs(di) + Math.abs(dj));
        (sum += v * w), (n += w);
      }
      return Math.max(sum / n, h - 0.05);
    });
    // Out along it as a line, a step at a time, straight down where it drops.
    const points: [number, number][] = [[0, soft[0]]];
    for (let i = 1; i < rings; i++) {
      const [r, y] = [i * STEP, soft[i]];
      const [, was] = points[points.length - 1];
      const fall = Math.abs(y - was);
      const n = Math.max(1, Math.ceil(fall / STEP));
      for (let k = 1; k <= n; k++) points.push(fall > STEP ? [r, was + ((y - was) * k) / n] : [r, y]);
      if (points.length * STEP > length + 2) break;
    }
    // Its corners rounded, as a sauce goes over them.
    for (let pass = 0; pass < 5; pass++) {
      const p = points.map((q) => [...q] as [number, number]);
      for (let i = 1; i + 1 < points.length; i++) points[i] = [(p[i - 1][0] + p[i][0] * 2 + p[i + 1][0]) / 4, (p[i - 1][1] + p[i][1] * 2 + p[i + 1][1]) / 4];
    }
    // Evenly spaced along it.
    const way: Way = { r: [0], y: [points[0][1]], rim: Infinity };
    let [left, at] = [STEP, points[0]];
    for (let i = 1; i < points.length; i++) {
      let d = Math.hypot(points[i][0] - at[0], points[i][1] - at[1]);
      while (d >= left) {
        const f = left / d;
        at = [at[0] + (points[i][0] - at[0]) * f, at[1] + (points[i][1] - at[1]) * f];
        way.r.push(at[0]);
        way.y.push(at[1]);
        d -= left;
        left = STEP;
      }
      left -= d;
      at = points[i];
    }
    // The rim: where it turns down for good (steeper than 50 degrees over a third of a centimetre).
    for (let i = 3; i + 4 < way.r.length; i++) {
      const [dr, dy] = [way.r[i + 3] - way.r[i], way.y[i] - way.y[i + 3]];
      if (dy > 0.2 && dy > dr * 1.2) {
        way.rim = i * STEP;
        break;
      }
    }
    way.rim = Math.max(o.least ?? 0.8, Math.min(way.rim, reach));
    return way;
  });
  // (No one angle's rim jumps from its neighbours': a nick in the edge does not notch the sauce.)
  for (let pass = 0; pass < 4; pass++) {
    const was = ways.map((w) => w.rim);
    ways.forEach((w, j) => (w.rim = (was[(j + ANGLES - 1) % ANGLES] + was[j] * 2 + was[(j + 1) % ANGLES]) / 4));
  }

  const position = new Float32Array(own.count * 3);
  const map = new Float32Array(own.count * 2);
  const on = (w: Way, s: number): [number, number, number, number] => {
    const f = Math.min(w.r.length - 2, Math.max(0, s / STEP));
    const i = Math.floor(f);
    const g = f - i;
    const [p, q] = [Math.max(0, i - 2), Math.min(w.r.length - 1, i + 3)];
    const d = Math.hypot(w.r[q] - w.r[p], w.y[q] - w.y[p]) || 1;
    return [w.r[i] + (w.r[i + 1] - w.r[i]) * g, w.y[i] + (w.y[i + 1] - w.y[i]) * g, (w.y[p] - w.y[q]) / d, (w.r[q] - w.r[p]) / d];
  };
  for (let i = 0; i < own.count; i++) {
    const [x, z] = [own.getX(i), own.getZ(i)];
    const out = Math.hypot(x, z);
    const a = (((Math.atan2(z, x) + (o.turn ?? 0)) / (Math.PI * 2)) % 1 + 1) % 1;
    const f = a * ANGLES;
    const j = Math.floor(f) % ANGLES;
    const g = f - Math.floor(f);
    const [w0, w1] = [ways[j], ways[(j + 1) % ANGLES]];
    const rim = w0.rim + (w1.rim - w0.rim) * g;
    const s = out <= o.rim ? (out / o.rim) ** (o.tight ?? 1) * rim : rim + (out - o.rim) * deep;
    const [p, q] = [on(w0, s), on(w1, s)];
    const mix = (k: number) => p[k] + (q[k] - p[k]) * g;
    const up = own.getY(i) * (own.getY(i) > 0 ? thick : 1);
    const [r, y] = [Math.max(0, mix(0) + mix(2) * up), mix(1) + mix(3) * up];
    const angle = a * Math.PI * 2;
    const [px, pz] = [x0 + Math.cos(angle) * r, z0 + Math.sin(angle) * r];
    // (A hollow is filled to its bottom, not roofed over.)
    const bottom = o.wells && up <= 0 && r < o.wells[1] ? Math.min(y, food.height(px, pz) - 0.02) : y;
    position.set([px, Math.max(bottom, y - 1.2), pz], i * 3);
    map.set([uv.getX(i), uv.getY(i)], i * 2);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(position, 3));
  g.setAttribute('uv', new BufferAttribute(map, 2));
  g.setIndex(o.shell.getIndex()!.clone());
  g.computeVertexNormals();
  return g;
}
