/**
 * Every Blender food asset, checked as the kitchen will use it: its roles are the ones the dish
 * paints, its triangles and file are within budget, it is the size it says (and its cut the size in
 * the size table), it rests on y = 0, and its points are whole numbers of separate bodies.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Box3, Vector3, type BufferGeometry } from 'three';
import { seededRandom } from '../../ingredients/forms/kit/random';
import { LAST_QA, composedDish } from '../compose/build';
import { elementLooks, makeElement } from '../compose/elements';
import { cookSeed, pickDish, type CookChoices } from '../compose/pick';
import { trueLength } from '../compose/sizes';
import type { FormBuilder } from '../../ingredients/forms/kit/piece';
import { assetVariants, foodPieces, registerFoodAssets, setFoodAssets } from './foodAssets';
import { FOOD_ASSETS } from './manifest';

const nodeFs = 'node:fs';
const { readFileSync } = await import(/* @vite-ignore */ nodeFs);

/** Separate bodies in a geometry (its points are already welded). */
function islands(geometry: BufferGeometry): number {
  const index = geometry.getIndex()!;
  const parent = Array.from({ length: geometry.getAttribute('position').count }, (_, i) => i);
  const root = (i: number): number => (parent[i] === i ? i : (parent[i] = root(parent[i])));
  for (let t = 0; t < index.count; t += 3) for (const k of [1, 2]) parent[root(index.getX(t))] = root(index.getX(t + k));
  const used = new Set<number>();
  for (let t = 0; t < index.count; t++) used.add(root(index.getX(t)));
  return used.size;
}

const bytes: Record<string, ArrayBuffer> = {};
beforeAll(async () => {
  for (const { file } of FOOD_ASSETS) {
    const b = readFileSync(new URL(`../../../public/assets/food/${file}`, import.meta.url));
    bytes[file] = b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
  }
  await registerFoodAssets(bytes);
  setFoodAssets(true);
});
afterAll(() => setFoodAssets(false));

describe.each(FOOD_ASSETS)('$id', (family) => {
  it('is a small file with every variant the manifest names', () => {
    expect(bytes[family.file].byteLength / 1024).toBeLessThanOrEqual(300);
    expect([...assetVariants(family.id)!.keys()].sort()).toEqual(Object.keys(family.sizeCm).sort());
    for (const form of Object.values(family.forms)) for (const name of form.variants) expect(family.sizeCm[name], name).toBeDefined();
  });

  it('keeps each variant to its size, its triangles and its bodies, resting on the plate', () => {
    const bodies: Record<string, number> = {};
    for (const [name, { meshes, triangles }] of assetVariants(family.id)!) {
      const box = new Box3();
      for (const { geometry } of meshes) {
        geometry.computeBoundingBox();
        box.union(geometry.boundingBox!);
        for (const key of ['position', 'uv', 'ownPos', 'normal']) {
          const a = geometry.getAttribute(key);
          expect(a, `${name} ${key}`).toBeDefined();
          expect(Array.from(a.array).every(Number.isFinite), `${name} ${key}`).toBe(true);
        }
      }
      const s = box.getSize(new Vector3());
      const want = family.sizeCm[name];
      [s.z, s.x, s.y].forEach((v, i) => expect(Math.abs(v / want[i] - 1), `${name} side ${i}: ${v.toFixed(2)} cm, manifest ${want[i]}`).toBeLessThanOrEqual(0.15));
      expect(Math.abs(box.min.y), `${name} rests`).toBeLessThan(0.005);
      expect(Math.hypot(box.min.x + box.max.x, box.min.z + box.max.z) / 2, `${name} centred`).toBeLessThan(0.01);
      expect(triangles, name).toBeLessThanOrEqual(family.triangles);
      const n = Math.max(...meshes.map((m) => islands(m.geometry)));
      if (n > 1) bodies[name] = n;
    }
    expect(bodies).toEqual(family.islands ?? {});
  });

  it('gives every form the roles the dish paints, at the size table length', () => {
    for (const [key, form] of Object.entries(family.forms)) {
      const [ingredient, kind] = key.replace('*', 'caramel').split(':');
      const bit = ingredient === 'herb' || ingredient === 'garnish';
      const part = { ingredient, form: kind, count: 1 };
      const roles = bit ? [ingredient] : elementLooks(part as never, false).map((look) => look.role);
      form.variants.forEach((name) => {
        setFoodAssets(true, Number(name.slice(1)));
        const pieces = foodPieces(part, seededRandom(5), roles);
        expect(pieces?.map((p) => p.role).sort(), `${key} ${name}`).toEqual([...roles].sort());
        const length = bit ? undefined : trueLength(ingredient, kind);
        if (length === undefined) return;
        const box = new Box3();
        for (const p of makeElement(part as never, seededRandom(5), 5)) (p.geometry.computeBoundingBox(), box.union(p.geometry.boundingBox!));
        const s = box.getSize(new Vector3());
        expect(Math.abs(Math.max(s.x, s.z) / length - 1), `${key} ${name}`).toBeLessThanOrEqual(0.15);
      });
      setFoodAssets(true);
    }
  });
});

// (The plated dishes, where these pieces are used: a hero has checks of its own, compose/hero.qa.test.ts.)
describe('assets on', () => {
  const build = (table: string[], course: string, taste: string) => {
    const choices = { course, taste, wild: 0 } as CookChoices;
    const dish = composedDish(pickDish(table, choices, cookSeed(table, choices, 0), { heroes: false }));
    return { title: dish.title, pieces: (dish.entry.form as FormBuilder)({ state: 'whole', seed: 11 }) };
  };
  const points = (made: ReturnType<typeof build>) => made.pieces.map((p) => [p.role, Array.from(p.geometry.getAttribute('position').array)]);

  it('the same table always gives the same dish, and keeps the title it has with them off', () => {
    for (const [table, course, taste] of [[['milk', 'pear'], 'Dessert', 'Sweet'], [['mushroom', 'spinach'], 'Snack', 'Savoury']] as const) {
      const first = build([...table], course, taste);
      expect(points(build([...table], course, taste))).toEqual(points(first));
      setFoodAssets(false);
      const coded = build([...table], course, taste);
      setFoodAssets(true);
      expect(coded.title).toBe(first.title);
      expect(points(coded)).not.toEqual(points(first));
    }
  }, 120000);

  it('rests, stays on its ware and keeps the mesh budget as well as the coded dish', () => {
    const tables: [string[], string, string, number][] = [
      [['mushroom', 'romaine'], 'Main', 'Savoury', 0], [['lime', 'mushroom'], 'Main', 'Savoury', 0], [['mushroom', 'sauce'], 'Starter', 'Savoury', 0], [['mushroom', 'orange'], 'Starter', 'Savoury', 100],
      [['mushroom', 'rice'], 'Starter', 'Savoury', 100], [['cabbage', 'mushroom'], 'Snack', 'Both', 0], [['milk', 'pear'], 'Dessert', 'Sweet', 0], [['apple'], 'Dessert', 'Sweet', 0],
      [['lime', 'peach'], 'Dessert', 'Sweet', 0], [['potato', 'rice'], 'Dessert', 'Sweet', 100], [['eggs', 'rice'], 'Dessert', 'Sweet', 0], [['salmon', 'lemon'], 'Main', 'Savoury', 0],
    ];
    const worse: string[] = [];
    for (const [table, course, taste, wild] of tables) {
      const choices = { course, taste, wild } as CookChoices;
      const idea = pickDish(table, choices, cookSeed(table, choices, 0), { heroes: false });
      const look = (assets: boolean) => {
        setFoodAssets(assets);
        const pieces = (composedDish(idea).entry.form as FormBuilder)({ state: 'whole', seed: 11 });
        const qa = LAST_QA.get(idea.id)!;
        return { meshes: pieces.length, floating: qa.floating, outside: qa.outside };
      };
      const coded = look(false);
      const asset = look(true);
      if (asset.meshes > 20 || asset.floating > coded.floating || asset.outside > coded.outside) worse.push(`${table} ${course} ${wild}: ${JSON.stringify(asset)}, coded ${JSON.stringify(coded)}`);
    }
    expect(worse, worse.join('\n')).toEqual([]);
  }, 300000);

  it('a part with no asset, or a broken file, is left to its coded form', async () => {
    expect(foodPieces({ ingredient: 'steak', form: 'steak', count: 1 }, seededRandom(1), ['steak'])).toBeUndefined();
    expect(foodPieces({ ingredient: 'mushroom', form: 'slice', count: 1 }, seededRandom(1), ['mushroom', 'other'])).toBeUndefined();
    await expect(registerFoodAssets({ 'scoop-set.glb': new ArrayBuffer(12) })).resolves.toBeUndefined();
  });
});
