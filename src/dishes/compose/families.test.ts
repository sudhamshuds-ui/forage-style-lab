/**
 * Only the families a dish needs are read before it is built (families.ts). The same table, choices and
 * seed must cook the same dish, point for point and in its paint, whether its families were read one by
 * one on a fresh page, all at once, or after other dishes; and a file that fails gives the coded form.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { FOOD_ASSETS } from '../assets/manifest';
import { FamilyNeeded, assetVariants, familiesAsked, forgetFamilies, loadFamilies, prefetchFoodAssets, registerFoodAssets, registerHero, setFoodAssets, setForcedHero } from '../assets/foodAssets';
import { buildIdea } from './boards';
import { dishFamilies, withFamilies } from './families';
import { cookSeed, pickDish, type CookChoices } from './pick';

const nodeFs = 'node:fs';
const { readFileSync } = await import(/* @vite-ignore */ nodeFs);
const bytes = (file: string): ArrayBuffer => new Uint8Array(readFileSync(new URL(`../../../public/assets/food/${file}`, import.meta.url))).buffer;

/** Table, course, taste, wild, then a forced hero, `plated` (no hero: as when its file did not load) or nothing; the Cook press. Between them they use every family. */
const DISHES: [string[], string, string, number, string?, number?][] = [
  [['eggs', 'mushroom'], 'Main', 'Savoury', 0],
  [['mushroom'], 'Starter', 'Savoury', 0],
  [['pear'], 'Dessert', 'Sweet', 0],
  [['potato'], 'Main', 'Savoury', 100, 'plated'],
  [['cheese', 'potato'], 'Dessert', 'Sweet', 100, 'plated'],
  [['salmon', 'lemon'], 'Main', 'Savoury', 0],
  [['strawberry', 'milk'], 'Dessert', 'Sweet', 0],
  [['strawberry', 'milk'], 'Drink', 'Sweet', 0, 'plated'],
  [['salmon', 'rice', 'avocado'], 'Main', 'Savoury', 0, 'sushi-roll'],
  [['eggs', 'spinach'], 'Main', 'Savoury', 0],
  [['mushroom', 'romaine'], 'Main', 'Savoury', 0],
  [['chicken', 'romaine'], 'Main', 'Savoury', 0, undefined, 1],
  [['steak', 'mushroom', 'pear'], 'Main', 'Savoury', 0, 'sandwich'],
];
const choicesOf = ([, course, taste, wild]: (typeof DISHES)[number]) => ({ course, taste, wild }) as CookChoices;

/** Fetched files, and those made to fail. */
let fetched: string[] = [];
let broken = new Set<string>();

const heroesRead = new Set<string>();
async function picked(d: (typeof DISHES)[number]) {
  const plated = d[4] === 'plated';
  setForcedHero(plated ? undefined : d[4]);
  const idea = pickDish(d[0], choicesOf(d), cookSeed(d[0], choicesOf(d), d[5] ?? 0), { attempt: d[5] ?? 0, ...(plated ? { heroes: false } : {}) });
  setForcedHero(undefined);
  if (idea.hero && !heroesRead.has(idea.hero.id)) (await registerHero(idea.hero.id, bytes(`hero-${idea.hero.id}.glb`)), heroesRead.add(idea.hero.id));
  return idea;
}

/** Everything the dish is: its pieces' points, maps and triangles, and its paint. */
function facts({ idea, parts, paint }: ReturnType<typeof buildIdea>): string {
  let hash = 5381;
  for (const { role, geometry, asset } of parts) {
    for (const c of `${role} ${asset ?? ''}`) hash = (Math.imul(hash, 33) ^ c.charCodeAt(0)) | 0;
    for (const { array } of [...Object.keys(geometry.attributes).sort().map((name) => geometry.getAttribute(name)), ...(geometry.getIndex() ? [geometry.getIndex()!] : [])]) {
      const bits = new Uint8Array(array.buffer, array.byteOffset, array.byteLength);
      for (let i = 0; i < bits.length; i++) hash = (Math.imul(hash, 33) ^ bits[i]) | 0;
    }
  }
  return JSON.stringify([idea.title, idea.description, parts.map((p) => [p.role, p.asset]), hash, paint]);
}

let whole: string[] = [];
let needs: Set<string>[] = [];
beforeAll(async () => {
  vi.stubGlobal('fetch', async (url: string) => {
    const file = String(url).split('/').pop()!;
    fetched.push(file);
    return broken.has(file) ? { ok: false, status: 404 } : { ok: true, arrayBuffer: async () => bytes(file) };
  });
  setFoodAssets(true);
  // All at once, as the kitchen did before.
  await registerFoodAssets(Object.fromEntries(FOOD_ASSETS.map(({ file }) => [file, bytes(file)])));
  whole = [];
  needs = [];
  for (const d of DISHES) {
    const idea = await picked(d);
    needs.push(familiesAsked(() => void whole.push(facts(buildIdea(idea)))));
  }
}, 120000);
beforeEach(() => {
  forgetFamilies();
  fetched = [];
  broken = new Set();
});
afterAll(() => {
  forgetFamilies();
  vi.unstubAllGlobals();
});

/** The families read so far. */
const read = () =>
  FOOD_ASSETS.map(({ id }) => id).filter((id) => {
    let there = false;
    familiesAsked(() => (there = !!assetVariants(id)));
    return there;
  });

describe('only the families a dish needs', () => {
  it('names every family each dish asks for, and picking a dish asks for none', async () => {
    for (const [i, d] of DISHES.entries()) {
      const idea = await picked(d);
      expect([...needs[i]].filter((id) => !dishFamilies(idea).has(id)), d[0].join('+')).toEqual([]);
      expect(familiesAsked(() => void pickDish(d[0], choicesOf(d), 1)).size).toBe(0);
    }
    const used = new Set(needs.flatMap((n) => [...n]));
    expect(FOOD_ASSETS.map(({ id }) => id).filter((id) => !used.has(id)), 'no dish here uses').toEqual([]);
  });

  it('cooks the same dish on a fresh page, reading only its own', async () => {
    for (const [i, d] of DISHES.entries()) {
      forgetFamilies();
      const idea = await picked(d);
      expect(facts(await withFamilies(idea, () => buildIdea(idea))), d[0].join('+')).toBe(whole[i]);
      expect(read().sort()).toEqual([...dishFamilies(idea)].sort());
      expect(read().length).toBeLessThan(FOOD_ASSETS.length / 2);
    }
  }, 120000);

  it('cooks the same dish after others, in any order, and two at once', async () => {
    const order = DISHES.map((_, i) => i).reverse();
    const made = await Promise.all(order.map(async (i) => {
      const idea = await picked(DISHES[i]);
      return [i, facts(await withFamilies(idea, () => buildIdea(idea)))] as const;
    }));
    for (const [i, is] of made) expect(is, DISHES[i][0].join('+')).toBe(whole[i]);
    // (Each file fetched once.)
    expect(fetched.length).toBe(new Set(fetched).size);
  }, 120000);

  it('never builds a coded piece for a family that is still to be read: it reads it and starts again', async () => {
    const i = needs.findIndex((n) => n.size > 1);
    const idea = await picked(DISHES[i]);
    prefetchFoodAssets();
    expect(() => buildIdea(idea)).toThrow(FamilyNeeded);
    let tries = 0;
    let built: string | undefined;
    for (; !built; tries++) {
      try {
        built = facts(buildIdea(idea));
      } catch (error) {
        if (!(error instanceof FamilyNeeded)) throw error;
        await loadFamilies([error.family]);
      }
    }
    expect(tries).toBeGreaterThan(1);
    expect(built).toBe(whole[i]);
  }, 60000);

  it('falls back to the coded form for a file that does not arrive or is broken, as before', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const i = 0;
    const lost = [...needs[i]].find((id) => id === 'mushroom-cut')!;
    broken.add(`${lost}.glb`);
    const idea = await picked(DISHES[i]);
    const without = facts(await withFamilies(idea, () => buildIdea(idea)));
    expect(warn).toHaveBeenCalled();
    expect(without).not.toBe(whole[i]);
    // (The same as when every other family was read at once and this one was missing.)
    forgetFamilies();
    await registerFoodAssets(Object.fromEntries(FOOD_ASSETS.filter(({ id }) => id !== lost).map(({ file }) => [file, bytes(file)])));
    expect(facts(buildIdea(idea))).toBe(without);
    warn.mockRestore();
  }, 60000);

  it('reads nothing with the assets off', async () => {
    const idea = await picked(DISHES[0]);
    setFoodAssets(false);
    await withFamilies(idea, () => undefined);
    setFoodAssets(true);
    expect(fetched).toEqual([]);
  });
});
