/**
 * The raw ingredients modelled in Blender, checked as both pages use them: the coded form's roles and
 * maps, real size, on the table, within the ingredient's triangle budget, nothing floating.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { foodAssetsOn, setFoodAssets } from '../dishes/assets/foodAssets';
import { TRIANGLE_BUDGET, allFinite, bodyPieces, boundsOf, signedVolume, sizeInCm, triangleCount } from './forms/kit/checks';
import type { FormPiece } from './forms/kit/piece';
import { seedFromId } from './forms/kit/random';
import { LAYOUT_COUNT } from './layout';
import { unitsToCm } from './scale';
import { rawPieces, rawReady, registerRawAsset } from './rawAssets';
import { RAW_ASSETS } from './rawManifest';
import { REGISTRY } from './registry';

const nodeFs = 'node:fs';
const { readFileSync } = await import(/* @vite-ignore */ nodeFs);

let wasOn = true;
beforeAll(() => {
  wasOn = foodAssetsOn();
  setFoodAssets(true);
});
afterAll(() => setFoodAssets(wasOn));

const entryOf = (id: string) => REGISTRY.find((entry) => entry.spec.id === id)!;
const mapsOf = (pieces: FormPiece[]) => {
  const out: Record<string, string> = {};
  for (const piece of pieces) out[piece.role] = [...Object.keys(piece.geometry.attributes).filter((name) => name !== 'position' && name !== 'normal').sort(), piece.doubleSided ? 'two sides' : '', piece.keepNormals ? 'decal' : ''].filter(Boolean).join(' ');
  return out;
};

it('has one asset for every ingredient', () => {
  expect(RAW_ASSETS.map(({ id }) => id).sort()).toEqual(REGISTRY.map((entry) => entry.spec.id).sort());
});

describe.each(RAW_ASSETS.filter(({ id }) => typeof entryOf(id).form === 'function'))('$id', ({ id, roles }) => {
  it('names the roles and maps the coded form has', () => {
    const { form, spec } = entryOf(id);
    const coded = mapsOf((form as (o: { state: string; seed: number }) => FormPiece[])({ state: 'whole', seed: seedFromId(spec.id) }));
    // (The coded romaine keeps the normals of its core; the asset brings its own.)
    if (id === 'romaine') coded.head = coded.head.replace(' decal', '');
    const named = Object.fromEntries(roles.map((r) => [r.role, [r.leafMap ? 'leafMap' : '', r.own ? 'ownPos' : '', r.uv ? 'uv' : '', r.doubleSided ? 'two sides' : '', r.decal ? 'decal' : ''].filter(Boolean).join(' ')]));
    expect(named).toEqual(coded);
  });
});

/** Every separate body in a member's pieces: its points, in cm, bodies split where no face joins them. */
function bodiesOf(pieces: FormPiece[]): { role: string; points: [number, number, number][] }[] {
  return pieces.flatMap(({ role, geometry }) => {
    const p = geometry.getAttribute('position');
    const index = geometry.getIndex()!;
    const parent = Array.from({ length: p.count }, (_, i) => i);
    const root = (i: number): number => {
      while (parent[i] !== i) i = parent[i] = parent[parent[i]];
      return i;
    };
    const first = new Map<string, number>();
    for (let i = 0; i < p.count; i++) {
      const key = `${p.getX(i)},${p.getY(i)},${p.getZ(i)}`;
      if (first.has(key)) parent[root(i)] = root(first.get(key)!);
      else first.set(key, i);
    }
    for (let t = 0; t < index.count; t += 3) for (const k of [1, 2]) parent[root(index.getX(t))] = root(index.getX(t + k));
    const bodies = new Map<number, [number, number, number][]>();
    for (let i = 0; i < p.count; i++) {
      const key = root(i);
      if (!bodies.has(key)) bodies.set(key, []);
      bodies.get(key)!.push([unitsToCm(p.getX(i)), unitsToCm(p.getY(i)), unitsToCm(p.getZ(i))]);
    }
    return [...bodies.values()].map((points) => ({ role, points }));
  });
}

/** Bodies that touch neither the table nor (through others) anything standing on it. `near`: about one mesh step. */
function floating(pieces: FormPiece[], near = 0.4): string[] {
  const bodies = bodiesOf(pieces);
  const cells = new Map<string, Set<number>>();
  const cell = (v: number) => Math.floor(v / near);
  bodies.forEach(({ points }, b) => points.forEach(([x, y, z]) => {
    const key = `${cell(x)},${cell(y)},${cell(z)}`;
    if (!cells.has(key)) cells.set(key, new Set());
    cells.get(key)!.add(b);
  }));
  const held = new Set(bodies.flatMap(({ points }, b) => (points.some(([, y]) => y < 0.03) ? [b] : [])));
  const todo = [...held];
  while (todo.length) {
    for (const [x, y, z] of bodies[todo.pop()!].points)
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++)
        for (const other of cells.get(`${cell(x) + i},${cell(y) + j},${cell(z) + k}`) ?? []) if (!held.has(other)) held.add(other), todo.push(other);
  }
  return bodies.filter((_, b) => !held.has(b)).map(({ role, points }) => `${role} at ${points[0].map((v) => v.toFixed(1))}`);
}

const ready = RAW_ASSETS.filter(({ status }) => status === 'ready');
describe.each(ready.length ? ready : [undefined])('$id from Blender', (asset) => {
  if (!asset) return void it('has none yet', () => undefined);
  const { id, file, roles, variants } = asset;
  const { spec, budget } = entryOf(id);
  const members: FormPiece[][] = [];
  let kilobytes = 0;
  beforeAll(async () => {
    const b = readFileSync(new URL(`../../public/assets/food/${file}`, import.meta.url));
    kilobytes = b.byteLength / 1024;
    await registerRawAsset(id, b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
    expect(rawReady(id)).toBe(true);
    for (let m = 0; m < LAYOUT_COUNT[spec.layout]; m++) members.push(rawPieces(id, (seedFromId(id) + m * 7919) >>> 0)!);
  });

  it('is a small file with a variant for each member, and the coded roles', () => {
    expect(kilobytes).toBeLessThanOrEqual(900);
    expect(variants).toBe(LAYOUT_COUNT[spec.layout]);
    // (Crystal glass is drawn with its painted line laid over it: `glassEdge...`, copies of the piece itself.)
    for (const pieces of members) expect([...new Set(pieces.map((piece) => piece.role).filter((role) => !role.startsWith('glassEdge')))]).toEqual(roles.map(({ role }) => role));
    const first = members.map((pieces) => Array.from(pieces[0].geometry.getAttribute('position').array.slice(0, 30)).join());
    expect(new Set(first).size).toBe(members.length);
  });

  it('is its real size, within 10%, resting on the table, centred', () => {
    // (Members of a cluster vary a little round it, as the coded ones do.)
    const [hero] = members;
    sizeInCm(bodyPieces(hero)).forEach((cm, i) => expect(Math.abs(cm - spec.size_cm[i]) / spec.size_cm[i], `axis ${'xyz'[i]}: ${cm.toFixed(2)} cm`).toBeLessThan(0.1));
    for (const pieces of members) {
      const box = boundsOf(pieces);
      expect(box.min.y).toBeCloseTo(0, 5);
      expect((box.min.x + box.max.x) / 2).toBeCloseTo(0, 5);
      expect((box.min.z + box.max.z) / 2).toBeCloseTo(0, 5);
    }
  });

  it('is within its triangles, whole and facing outward, with nothing floating', () => {
    const [min, max] = budget ?? TRIANGLE_BUDGET[spec.archetype];
    for (const pieces of members) {
      expect(allFinite(pieces)).toBe(true);
      expect(triangleCount(pieces)).toBeGreaterThanOrEqual(min);
      expect(triangleCount(pieces)).toBeLessThanOrEqual(max);
      for (const piece of pieces.filter((p) => !p.doubleSided)) expect(signedVolume(piece), piece.role).toBeGreaterThan(0);
      for (const piece of pieces.slice(1)) {
        const box = boundsOf([piece]).expandByScalar(0.02);
        expect(pieces.some((other) => other !== piece && boundsOf([other]).intersectsBox(box)), piece.role).toBe(true);
      }
      expect(floating(pieces)).toEqual([]);
    }
  });
});
