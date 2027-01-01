/** Nothing in these models runs into its neighbour or leans on air (seat.ts; the user, 2027-01-01). */
import { beforeAll, describe, expect, it } from 'vitest';
import { Box3, type BufferGeometry } from 'three';
import { looseParts } from '../compose/contact';
import { loadAssets } from '../compose/boards';
import { heroVariants } from './foodAssets';

const nodeFs = 'node:fs';
const { readFileSync } = await import(/* @vite-ignore */ nodeFs);
beforeAll(async () => loadAssets((path) => readFileSync(new URL(`../../../${path}`, import.meta.url))), 60000);

const CELL = 0.16;
type Column = Map<string, [number, number]>;
/** From above: the lowest and the highest point in each cell. */
function columnOf(g: BufferGeometry): Column {
  const at = g.getAttribute('position'), out: Column = new Map();
  for (const part of looseParts(g, false))
    for (let t = 0; t < part.length; t += 3) {
      const [a, b, c] = [part[t], part[t + 1], part[t + 2]];
      const [ax, az, bx, bz, cx, cz] = [at.getX(a), at.getZ(a), at.getX(b), at.getZ(b), at.getX(c), at.getZ(c)];
      const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
      if (Math.abs(d) < 1e-9) continue;
      for (let i = Math.ceil(Math.min(ax, bx, cx) / CELL); i <= Math.max(ax, bx, cx) / CELL; i++)
        for (let j = Math.ceil(Math.min(az, bz, cz) / CELL); j <= Math.max(az, bz, cz) / CELL; j++) {
          const [x, z] = [i * CELL - cx, j * CELL - cz];
          const u = ((bz - cz) * x + (cx - bx) * z) / d, v = ((cz - az) * x + (ax - cx) * z) / d;
          if (u < 0 || v < 0 || u + v > 1) continue;
          const y = u * at.getY(a) + v * at.getY(b) + (1 - u - v) * at.getY(c);
          const was = out.get(`${i},${j}`);
          out.set(`${i},${j}`, was ? [Math.min(was[0], y), Math.max(was[1], y)] : [y, y]);
        }
    }
  return out;
}
/** The share of the smaller one that is inside the other. */
function inside(a: Column, b: Column): number {
  const size = (c: Column) => [...c.values()].reduce((sum, [low, high]) => sum + high - low, 0);
  let both = 0;
  for (const [key, [low, high]] of a) {
    const other = b.get(key);
    if (other) both += Math.max(0, Math.min(high, other[1]) - Math.max(low, other[0]));
  }
  return both / Math.min(size(a), size(b));
}
const shellsOf = (id: string, v: string) => heroVariants(id)!.get(v)!.shells;
const box = (g: BufferGeometry) => (g.computeBoundingBox(), g.boundingBox as Box3);

describe('models, seated', () => {
  it('a bowl of dip stands clear of the food', () => {
    for (const [id, v, food] of [['spring-rolls', 'v01', 'wrapper'], ['spring-rolls', 'v03', 'wrapper'], ['chicken-wings', 'v01', 'sauced'], ['chicken-wings', 'v04', 'sauced'], ['onion-rings', 'v04', 'tempura'], ['dumplings', 'v01', 'dough'], ['dumplings', 'v03', 'dough'], ['falafel', 'v02', 'falafel']]) {
      const bowl = columnOf(shellsOf(id, v).find((s) => s.role === 'dish')!.geometry);
      for (const s of shellsOf(id, v).filter((one) => one.role === food)) expect(inside(bowl, columnOf(s.geometry)), `${id} ${v}`).toBeLessThan(0.005);
    }
  });

  it('dumplings lie side by side', () => {
    for (const v of ['v01', 'v03']) {
      const each = shellsOf('dumplings', v).filter((s) => s.role === 'dough').map((s) => columnOf(s.geometry));
      each.forEach((a, i) => each.slice(i + 1).forEach((b) => expect(inside(a, b), v).toBeLessThan(0.01)));
    }
  });

  it('the doughnut that leans lies on the other one', () => {
    const [a, b] = shellsOf('donut', 'v01').filter((s) => s.role === 'donutDough').map((s) => s.geometry);
    const [flat, lean] = box(a).max.y - box(a).min.y < box(b).max.y - box(b).min.y ? [a, b] : [b, a];
    expect(Math.abs(box(lean).min.y - box(flat).min.y)).toBeLessThan(0.05);
    // (Over its edge, touching it, and not through it.)
    let gap = Infinity;
    const under = columnOf(flat);
    for (const [key, [low]] of columnOf(lean)) gap = Math.min(gap, low - (under.get(key)?.[1] ?? -Infinity));
    expect(Math.abs(gap)).toBeLessThan(0.35);
  });
});
