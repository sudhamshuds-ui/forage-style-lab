import { BufferAttribute, BufferGeometry, Vector3 } from 'three';

/**
 * Sauce: a pool of something poured on a plate (tomato jam, a glaze, a lime foam, brown butter).
 *
 * A low puddle with a soft wobbly outline: flat and wet on top, its edge rounding down to the
 * plate like a meniscus (no hard cut-out line). It follows the plate's floor under it, so it lies
 * in the well and runs a little way up the side. `bumps` adds what sits in it (a foam's bubbles,
 * a jam's chunks); `outline` gives its shape.
 *
 * Built in centimetres, closed underneath (a flat skin just under the plate's surface).
 */
export interface PoolOptions {
  /** The outline: its radius (cm) at each angle round its middle. */
  outline: (angle: number) => number;
  /** Where its middle is (cm). */
  at: [number, number];
  /** Its depth at the middle (cm). */
  depth: number;
  /** The surface it lies on. */
  floor: (x: number, z: number) => number;
  /** Extra height at a point (cm); `rn` runs 0 at the middle to 1 at the edge. */
  bumps?: (x: number, z: number, rn: number) => number;
  /** How wide the rounded edge is, as a share of the radius (default 0.25). */
  edge?: number;
  rings?: number;
  segments?: number;
}

export function pool(o: PoolOptions): BufferGeometry {
  const rings = o.rings ?? 36;
  const segments = o.segments ?? 96;
  const edge = o.edge ?? 0.25;
  const positions: number[] = [];
  const uvs: number[] = [];
  const height = (x: number, z: number, rn: number) => {
    // A rounded edge: full depth inside, falling in a quarter circle to nothing at the rim.
    const e = Math.min(1, (1 - rn) / edge);
    const shoulder = Math.sqrt(Math.max(0, 1 - (1 - e) ** 2));
    return o.floor(x, z) + o.depth * shoulder + (o.bumps ? o.bumps(x, z, rn) * shoulder : 0);
  };
  const [cx, cz] = o.at;
  positions.push(cx, height(cx, cz, 0), cz);
  uvs.push(0, 0);
  for (let i = 1; i <= rings; i++) {
    // Rings closer together near the edge, where the surface turns.
    const rn = 1 - (1 - i / rings) ** 1.6;
    for (let j = 0; j < segments; j++) {
      const a = (2 * Math.PI * j) / segments;
      const r = o.outline(a) * rn;
      const x = cx + Math.cos(a) * r;
      const z = cz + Math.sin(a) * r;
      positions.push(x, i === rings ? o.floor(x, z) - 0.02 : height(x, z, rn), z);
      uvs.push(rn, j / segments);
    }
  }
  // Underneath: a flat skin just under the plate's surface, closing it.
  const under = positions.length / 3;
  positions.push(cx, o.floor(cx, cz) - 0.08, cz);
  uvs.push(0, 0);
  const at = (i: number, j: number) => 1 + (i - 1) * segments + (j % segments);
  const index: number[] = [];
  for (let j = 0; j < segments; j++) {
    index.push(0, at(1, j + 1), at(1, j));
    for (let i = 1; i < rings; i++) index.push(at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i, j), at(i + 1, j + 1), at(i + 1, j));
    index.push(under, at(rings, j), at(rings, j + 1));
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uvs), 2));
  g.setIndex(index);
  return g;
}

/** A wobbly outline: a base radius with a few soft lobes (seeded by the phases given). */
export function wobble(radius: number, lobes: [number, number, number][]): (angle: number) => number {
  return (a) => radius * (1 + lobes.reduce((sum, [k, amount, phase]) => sum + amount * Math.cos(k * a + phase), 0));
}

/**
 * A drip of syrup running down a side (R11, 1c): a soft tube along `path`, its radius at each
 * point from `radius`, a little flattened against the surface it runs on (`outward` is the
 * surface's outward direction at each point), closed at both ends with rounded caps.
 * Thin where it leaves the pool, thicker toward its bead at the bottom.
 */
export function drip(path: Vector3[], radius: number[], outward: Vector3[], sides = 14, shape: { across: number; out: number } = { across: 1.25, out: 0.8 }): BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const index: number[] = [];
  const n = path.length;
  const ring = (centre: Vector3, t: Vector3, out: Vector3, r: number, v: number) => {
    // The ring's frame: across the surface (side) and out from it.
    // (Outward made square to the path, so the frame never folds where the drip turns over the rim.)
    const o = out.clone().addScaledVector(t, -out.dot(t));
    if (o.lengthSq() < 1e-6) o.set(0, 1, 0).addScaledVector(t, -t.y);
    o.normalize();
    const side = new Vector3().crossVectors(t, o).normalize();
    for (let j = 0; j < sides; j++) {
      const a = (j / sides) * Math.PI * 2;
      // Wider across than out (a drip lies flat against what it runs on).
      // (A flat ribbon, R11 Group 2: its underside lies flat on what it runs on, its top domed.)
      const up = Math.sin(a);
      const p = centre.clone().addScaledVector(side, Math.cos(a) * r * shape.across).addScaledVector(o, (up < 0 && shape.out < 0.5 ? up * 0.25 : up) * r * shape.out);
      positions.push(p.x, p.y, p.z);
      uvs.push(0.95, v);
    }
  };
  const tangent = (i: number) => path[Math.min(n - 1, i + 1)].clone().sub(path[Math.max(0, i - 1)]).normalize();
  // The top cap, the rings along the path, the bottom cap (a half dome of shrinking rings).
  const capRings = 4;
  let rings = 0;
  const t0 = tangent(0);
  for (let k = capRings; k >= 1; k--) {
    const a = (k / capRings) * (Math.PI / 2);
    ring(path[0].clone().addScaledVector(t0, -Math.sin(a) * radius[0]), t0, outward[0], Math.max(0.004, Math.cos(a) * radius[0]), 0);
    rings++;
  }
  for (let i = 0; i < n; i++) {
    ring(path[i], tangent(i), outward[i], radius[i], i / (n - 1));
    rings++;
  }
  const tn = tangent(n - 1);
  for (let k = 1; k <= capRings; k++) {
    const a = (k / capRings) * (Math.PI / 2);
    ring(path[n - 1].clone().addScaledVector(tn, Math.sin(a) * radius[n - 1]), tn, outward[n - 1], Math.max(0.004, Math.cos(a) * radius[n - 1]), 1);
    rings++;
  }
  for (let i = 0; i + 1 < rings; i++)
    for (let j = 0; j < sides; j++) {
      const a = i * sides + j;
      const b = i * sides + ((j + 1) % sides);
      const c = (i + 1) * sides + ((j + 1) % sides);
      const d = (i + 1) * sides + j;
      index.push(a, d, c, a, c, b);
    }
  // The two tips, closed.
  const top = positions.length / 3;
  const p0 = path[0].clone().addScaledVector(t0, -radius[0]);
  positions.push(p0.x, p0.y, p0.z);
  uvs.push(0.95, 0);
  const bottom = top + 1;
  const p1 = path[n - 1].clone().addScaledVector(tn, radius[n - 1]);
  positions.push(p1.x, p1.y, p1.z);
  uvs.push(0.95, 1);
  const last = (rings - 1) * sides;
  for (let j = 0; j < sides; j++) {
    index.push(top, j, (j + 1) % sides);
    index.push(bottom, last + ((j + 1) % sides), last + j);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uvs), 2));
  g.setIndex(index);
  return g;
}
