import { BufferAttribute, BufferGeometry } from 'three';
import type { Table } from './place';

/**
 * Pouring: a sauce poured over food, spreading the way a thick liquid does (the user, 2026-11-19:
 * "can u use some liquid physics...and pour the foam on top of the fillet ... rather than this
 * awkward dollop").
 *
 * A small flow simulation on a height map, like water on a terrain in a game: the plate and
 * everything on it (the table) is the ground; the sauce is poured in, a little at a time, at a few
 * spots; every step each cell passes some of its sauce to lower neighbours, so it runs downhill,
 * spreads over the top, pools in hollows and spills over the edges. A thick sauce has a yield: it
 * stops moving once the slope of its surface is gentle, so it sets in soft rounded tongues instead
 * of draining away. Then the settled sauce is turned into a sheet lying on the food, its edges
 * thinning to nothing (no cut-out line).
 *
 * Built in centimetres. The sheet's map: x 0 where the sauce is deepest, 1 at its thin edge (the
 * sauce skin paints thin edges paler).
 */
export interface PourOptions {
  /** Where to pour (cm) and how much (cubic cm) at each spot. */
  sources: { x: number; z: number; amount: number }[];
  /** The area to simulate: its middle and half size (cm). */
  centre: [number, number];
  half: number;
  /** Grid size (cm) and how many steps to let it flow. */
  cell?: number;
  steps?: number;
  /** How steep the sauce's own surface must be before it moves (cm per cell): its thickness. */
  yieldHeight?: number;
  /** Share of the difference passed on each step (0 to 0.25). */
  rate?: number;
}

export function pour(table: Table, o: PourOptions): BufferGeometry {
  const cell = o.cell ?? 0.15;
  const n = Math.ceil((o.half * 2) / cell) + 1;
  const x0 = o.centre[0] - o.half;
  const z0 = o.centre[1] - o.half;
  const ground = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) ground[j * n + i] = table.height(x0 + i * cell, z0 + j * cell);
  const depth = new Float32Array(n * n);
  const flow = new Float32Array(n * n);
  const steps = o.steps ?? 900;
  const yieldHeight = o.yieldHeight ?? 0.05;
  const rate = o.rate ?? 0.2;
  const pourSteps = Math.floor(steps * 0.45);
  const neighbours = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (let step = 0; step < steps; step++) {
    // Pour a little each step for the first part of the run.
    if (step < pourSteps) {
      for (const s of o.sources) {
        const i = Math.round((s.x - x0) / cell);
        const j = Math.round((s.z - z0) / cell);
        // Spread over a small round mouth, so it lands as a stream, not a needle.
        for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) {
          if (di * di + dj * dj > 5) continue;
          const k = (j + dj) * n + (i + di);
          if (k >= 0 && k < n * n) depth[k] += s.amount / (pourSteps * 21 * cell * cell);
        }
      }
    }
    flow.fill(0);
    for (let j = 1; j < n - 1; j++) {
      for (let i = 1; i < n - 1; i++) {
        const k = j * n + i;
        const d = depth[k];
        if (d <= 1e-5) continue;
        const h = ground[k] + d;
        let total = 0;
        const out = [0, 0, 0, 0];
        neighbours.forEach(([di, dj], m) => {
          const kk = (j + dj) * n + (i + di);
          const drop = h - (ground[kk] + depth[kk]) - yieldHeight;
          if (drop > 0) {
            out[m] = drop * rate;
            total += out[m];
          }
        });
        if (total <= 0) continue;
        // Never more than it holds.
        const scale = Math.min(1, d / total);
        neighbours.forEach(([di, dj], m) => {
          if (!out[m]) return;
          const amount = out[m] * scale;
          flow[k] -= amount;
          flow[(j + dj) * n + (i + di)] += amount;
        });
      }
    }
    for (let k = 0; k < n * n; k++) depth[k] = Math.max(0, depth[k] + flow[k]);
  }

  // A soft blur, so the edges are round and the stair steps of the grid melt away.
  const soft = new Float32Array(n * n);
  for (let pass = 0; pass < 3; pass++) {
    for (let j = 1; j < n - 1; j++) {
      for (let i = 1; i < n - 1; i++) {
        const k = j * n + i;
        soft[k] = depth[k] * 0.4 + (depth[k - 1] + depth[k + 1] + depth[k - n] + depth[k + n]) * 0.15;
      }
    }
    depth.set(soft);
  }

  // The sheet: the grid's triangles where the sauce lies, each cut along the sauce's edge (where
  // its depth falls to nothing), so the outline runs smoothly instead of in the grid's steps.
  const wet = 0.012;
  const deepest = Math.max(...depth);
  const positions: number[] = [];
  const uvs: number[] = [];
  const index: number[] = [];
  type P = { x: number; z: number; g: number; d: number };
  const at = (k: number): P => ({ x: x0 + (k % n) * cell, z: z0 + Math.floor(k / n) * cell, g: ground[k], d: depth[k] - wet });
  const emit = (p: P) => {
    const d = Math.max(0, p.d);
    positions.push(p.x, p.g + d + 0.02, p.z);
    uvs.push(1 - Math.min(1, d / Math.max(0.01, deepest * 0.6)), 0);
    return positions.length / 3 - 1;
  };
  const between = (a: P, b: P): P => {
    const t = a.d / (a.d - b.d);
    return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, g: a.g + (b.g - a.g) * t, d: 0 };
  };
  const triangle = (a: P, b: P, c: P) => {
    const tri = [a, b, c];
    const inside = tri.filter((p) => p.d > 0).length;
    if (inside === 0) return;
    const polygon: P[] = [];
    for (let m = 0; m < 3; m++) {
      const p = tri[m];
      const q = tri[(m + 1) % 3];
      if (p.d > 0) polygon.push(p);
      if (p.d > 0 !== q.d > 0) polygon.push(between(p, q));
    }
    const ids = polygon.map(emit);
    for (let m = 1; m + 1 < ids.length; m++) index.push(ids[0], ids[m], ids[m + 1]);
  };
  for (let j = 0; j < n - 1; j++) {
    for (let i = 0; i < n - 1; i++) {
      const a = j * n + i;
      if (Math.max(depth[a], depth[a + 1], depth[a + n], depth[a + n + 1]) <= wet) continue;
      // Wound so the sheet faces up.
      triangle(at(a), at(a + n), at(a + 1));
      triangle(at(a + 1), at(a + n), at(a + n + 1));
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uvs), 2));
  g.setIndex(index);
  return g;
}

// ---------- Pours that follow what they lie on (the final round, G5) ----------

/**
 * A sauce poured on a spot and let run: from its middle it follows the food's own surface outward,
 * over the edge and down the side in soft tongues, `reach(angle)` cm of it, and ends in a fat drop.
 * Found by walking the height map out along each angle, so it never floats and never bridges a gap:
 * hollandaise over an egg and its muffin, syrup over a stack, a glaze over a bun.
 */
export function drape(table: Table, o: { at: [number, number]; reach: (a: number) => number; t?: number; segments?: number; rows?: number; floor?: number; wells?: [number, number] }): BufferGeometry {
  const seg = o.segments ?? 112;
  const rows = o.rows ?? 22;
  const t = o.t ?? 0.22;
  const step = 0.1;
  const grid: { r: number; y: number }[][] = [];
  const ends: number[] = [];
  // (The height at the middle: the mean of a small ring, so one crumb does not lift it.)
  let middle = 0;
  for (let k = 0; k < 8; k++) middle += Math.max(table.height(o.at[0] + Math.cos(k) * 0.25, o.at[1] + Math.sin(k) * 0.25), o.wells?.[0] ?? -Infinity) / 8;
  for (let j = 0; j < seg; j++) {
    const a = (j / seg) * Math.PI * 2;
    const want = o.reach(a);
    const raw: number[] = [middle];
    const n = Math.ceil((want + 1) / step);
    for (let i = 1; i <= n; i++) {
      const r = i * step;
      let h = -Infinity;
      // (A thick sauce bridges a crack narrower than itself.)
      for (const d of [-0.12, 0, 0.12]) h = Math.max(h, table.height(o.at[0] + Math.cos(a) * (r + d), o.at[1] + Math.sin(a) * (r + d)));
      raw.push(Math.max(h, o.floor ?? -Infinity, o.wells && r < o.wells[1] ? o.wells[0] : -Infinity));
    }
    const line: { r: number; y: number; s: number }[] = [{ r: 0, y: middle, s: 0 }];
    for (let i = 1; i < raw.length; i++) {
      const last = line[line.length - 1];
      const soft = Math.abs(raw[i] - raw[i - 1]) < 0.4 && i + 1 < raw.length && Math.abs(raw[i + 1] - raw[i]) < 0.4 ? (raw[i - 1] + raw[i] * 2 + raw[i + 1]) / 4 : raw[i];
      line.push({ r: i * step, y: soft, s: last.s + Math.hypot(step, soft - last.y) });
      if (line[line.length - 1].s > want + 0.3) break;
    }
    const whole = Math.min(want, line[line.length - 1].s);
    ends.push(whole);
    let k = 0;
    grid.push(Array.from({ length: rows + 1 }, (_, i) => {
      const s = (i / rows) * whole;
      while (k < line.length - 2 && line[k + 1].s < s) k++;
      const [p, q] = [line[k], line[k + 1]];
      const f = q.s > p.s ? Math.min(1, Math.max(0, (s - p.s) / (q.s - p.s))) : 0;
      return { r: p.r + (q.r - p.r) * f, y: p.y + (q.y - p.y) * f };
    }));
  }
  // Neighbouring tongues pull at each other a little, as a thick liquid's skin does.
  for (let pass = 0; pass < 2; pass++)
    for (let i = 1; i <= rows; i++) {
      const was = grid.map((g) => ({ ...g[i] }));
      for (let j = 0; j < seg; j++) {
        const [p, q] = [was[(j + seg - 1) % seg], was[(j + 1) % seg]];
        // (Only up and out, never down into the food.)
        // (Nor does a tongue that has gone over an edge pull on one that has not: that made webs in the air.)
        if (Math.abs(p.y - was[j].y) > 0.35 || Math.abs(q.y - was[j].y) > 0.35) continue;
        grid[j][i].r = Math.max(was[j].r, was[j].r * 0.6 + (p.r + q.r) * 0.2);
        grid[j][i].y = Math.max(was[j].y, was[j].y * 0.6 + (p.y + q.y) * 0.2 - 0.02);
      }
    }
  const positions: number[] = [];
  const uvs: number[] = [];
  const index: number[] = [];
  const point = (j: number, i: number, side: number) => {
    const g = grid[j];
    const [p, q] = [g[Math.max(0, i - 1)], g[Math.min(rows, i + 1)]];
    const d = Math.hypot(q.r - p.r, q.y - p.y) || 1;
    const [nr, ny] = [-(q.y - p.y) / d, (q.r - p.r) / d];
    const f = i / rows;
    // Thin on top, fat at its end, closing round to nothing.
    const bead = 1 + 0.7 * Math.exp(-(((f * ends[j] - ends[j] + 0.35) / 0.4) ** 2));
    const th = side > 0 ? t * bead * (i === rows ? 0.35 : 1) : -0.05;
    const a = (j / seg) * Math.PI * 2;
    const r = Math.max(0, g[i].r + nr * th);
    positions.push(o.at[0] + Math.cos(a) * r, g[i].y + ny * th, o.at[1] + Math.sin(a) * r);
    uvs.push(0.2 + 0.6 * f, j / seg);
  };
  for (const side of [1, -1]) {
    positions.push(o.at[0], middle + (side > 0 ? t : -0.05), o.at[1]);
    uvs.push(0.2, 0);
    for (let i = 1; i <= rows; i++) for (let j = 0; j < seg; j++) point(j, i, side);
  }
  const half = 1 + rows * seg;
  const at = (side: number, i: number, j: number) => (side ? half : 0) + (i === 0 ? 0 : 1 + (i - 1) * seg + (j % seg));
  for (const side of [0, 1])
    for (let i = 0; i < rows; i++)
      for (let j = 0; j < seg; j++) {
        const [a, b, c, d] = [at(side, i, j), at(side, i, j + 1), at(side, i + 1, j + 1), at(side, i + 1, j)];
        const tris = i === 0 ? [[a, c, d]] : [[a, b, c], [a, c, d]];
        for (const [x, y, z] of tris) side ? index.push(x, z, y) : index.push(x, y, z);
      }
  for (let j = 0; j < seg; j++) {
    const [a, b, c, d] = [at(0, rows, j), at(0, rows, j + 1), at(1, rows, j + 1), at(1, rows, j)];
    index.push(a, b, c, a, c, d);
  }
  return finish(positions, uvs, index);
}

/** How far a pour runs at each angle: `base` cm all round, with `lobes` tongues up to `deep` further, no two alike. */
export function tongues(base: number, deep: number, lobes: number, seed: number, width = 1): (a: number) => number {
  const list = Array.from({ length: lobes }, (_, k) => {
    const w = Math.abs(Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453) % 1;
    const v = Math.abs(Math.sin(seed * 39.346 + k * 11.135) * 24634.6345) % 1;
    return { a: ((k + 0.25 + w * 0.5) / lobes) * Math.PI * 2, deep: deep * (0.3 + 0.7 * v), wide: (0.17 + 0.1 * w) * width };
  });
  return (a) => base * (1 + 0.04 * Math.sin(a * 3 + seed)) + list.reduce((s, l) => {
    const d = Math.abs(((((a - l.a) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
    // (Round-ended and nearly straight-sided, as a drip is: a bell curve ran to a point, like a star.)
    const x = d / l.wide;
    return Math.max(s, x < 1 ? l.deep * (1 - x ** 4) ** 0.8 * (1 - 0.25 * x * x) : 0);
  }, 0);
}

/** A thin ribbon of sauce squeezed along a line, lying on whatever is under it, thinner at its ends. */
export function drizzle(table: Table, o: { path: [number, number][]; width?: number; t?: number }): BufferGeometry {
  const w = o.width ?? 0.22;
  const t = o.t ?? 0.13;
  const line: { x: number; z: number }[] = [];
  for (let i = 0; i + 1 < o.path.length; i++) {
    const [[x0, z0], [x1, z1]] = [o.path[i], o.path[i + 1]];
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.16));
    for (let k = 0; k < n; k++) line.push({ x: x0 + ((x1 - x0) * k) / n, z: z0 + ((z1 - z0) * k) / n });
  }
  const last = o.path[o.path.length - 1];
  line.push({ x: last[0], z: last[1] });
  const n = line.length - 1;
  const side = line.map((_, i) => {
    const [p, q] = [line[Math.max(0, i - 1)], line[Math.min(n, i + 1)]];
    const d = Math.hypot(q.x - p.x, q.z - p.z) || 1;
    return [-(q.z - p.z) / d, (q.x - p.x) / d];
  });
  const ring = 8;
  const positions: number[] = [];
  const uvs: number[] = [];
  const index: number[] = [];
  const ground = line.map((p, i) => Math.max(...[-1, 0, 1].map((k) => table.height(p.x + side[i][0] * w * 0.6 * k, p.z + side[i][1] * w * 0.6 * k))));
  const laid = ground.map((h, i) => Math.max(h, ((ground[Math.max(0, i - 1)] + h * 2 + ground[Math.min(n, i + 1)]) / 4)));
  line.forEach((p, i) => {
    const f = i / n;
    const k = Math.min(1, Math.min(f, 1 - f) * n * 0.16 + 0.25) * (1 + 0.18 * Math.sin(i * 0.7) + 0.1 * Math.sin(i * 0.29 + 2));
    for (let j = 0; j < ring; j++) {
      const a = (j / ring) * Math.PI * 2;
      const across = Math.cos(a) * w * k;
      positions.push(p.x + side[i][0] * across, laid[i] + 0.04 + Math.sin(a) * t * k * (Math.sin(a) < 0 ? 0.5 : 1), p.z + side[i][1] * across);
      uvs.push(0.3 + 0.4 * Math.abs(Math.cos(a)), f);
    }
  });
  for (let i = 0; i < n; i++)
    for (let j = 0; j < ring; j++) {
      const [a, b, c, d] = [i * ring + j, i * ring + ((j + 1) % ring), (i + 1) * ring + ((j + 1) % ring), (i + 1) * ring + j];
      index.push(a, b, c, a, c, d);
    }
  for (const [i, flip] of [[0, false], [n, true]] as const) for (let j = 1; j + 1 < ring; j++) flip ? index.push(i * ring, i * ring + j + 1, i * ring + j) : index.push(i * ring, i * ring + j, i * ring + j + 1);
  return finish(positions, uvs, index);
}

/** One closed body, its faces turned outward (by its volume). */
function finish(positions: number[], uvs: number[], index: number[]): BufferGeometry {
  let volume = 0;
  const p = (i: number) => [positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2]];
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [p(index[i]), p(index[i + 1]), p(index[i + 2])];
    volume += a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0]);
  }
  if (volume < 0) for (let i = 0; i < index.length; i += 3) [index[i + 1], index[i + 2]] = [index[i + 2], index[i + 1]];
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uvs), 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
