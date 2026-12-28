import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { registerFoodAssets, registerHero, setFoodAssets, heroVariants } from '../assets/foodAssets';
import { FOOD_ASSETS } from '../assets/manifest';
import { HEROES } from './heroList';
import { cookSeed, pickDish, type CookChoices } from './pick';
import { isKept } from './kept';
import { varietyTables } from './variety';

const nodeFs = 'node:fs';
const { readFileSync } = (await import(/* @vite-ignore */ nodeFs)) as { readFileSync: (path: URL) => Uint8Array };

/** The user, 29 Dec: "one rule....always in a bowl...never on just a plate....salads always in a bowl". */

const read = (file: string): ArrayBuffer => new Uint8Array(readFileSync(new URL(`../../../public/assets/food/${file}`, import.meta.url))).buffer;

beforeAll(async () => {
  await registerFoodAssets(Object.fromEntries(FOOD_ASSETS.map(({ file }) => [file, read(file)])));
  for (const hero of HEROES) await registerHero(hero.id, read(`hero-${hero.id}.glb`));
  setFoodAssets(true);
}, 60000);
afterAll(() => setFoodAssets(false));

describe('salads', () => {
  it('has a bowl in every variant: a vessel with a side to it, the salad inside its width', () => {
    for (const id of ['salad-bowl', 'coleslaw'])
      for (const [name, { shells }] of heroVariants(id as never)!) {
        const vessel = shells.find((s) => ['wood', 'dish', 'stone'].includes(s.role));
        expect(vessel, `${id} ${name}`).toBeDefined();
        vessel!.geometry.computeBoundingBox();
        const b = vessel!.geometry.boundingBox!;
        expect((b.max.y - b.min.y) / (b.max.x - b.min.x), `${id} ${name}: as deep as a bowl`).toBeGreaterThan(0.25);
        for (const s of shells) {
          s.geometry.computeBoundingBox();
          const f = s.geometry.boundingBox!;
          expect(Math.max(b.min.x - f.min.x, f.max.x - b.max.x, b.min.z - f.min.z, f.max.z - b.max.z), `${id} ${name} ${s.role}`).toBeLessThan(0.05);
        }
      }
  });

  it('is never cooked on a plate, whatever the table, the course, the Wild or the press', () => {
    const bad = new Set<string>();
    let salads = 0;
    for (const table of varietyTables())
      for (const course of ['Starter', 'Main', 'Snack'])
        for (const wild of [0, 50, 100])
          for (const attempt of [0, 1, 2, 3]) {
            const choices: CookChoices = { course, taste: 'Savoury', wild };
            const idea = pickDish(table, choices, cookSeed(table, choices, attempt), { attempt });
            if (!/\b(salad|slaw)\b/i.test(idea.title) && idea.layout !== 'leaf-salad') continue;
            salads++;
            const hero = idea.hero && HEROES.find((h) => h.id === idea.hero!.id)!;
            const inBowl = hero ? hero.ware === 'own' || !!hero.bare?.includes(idea.hero!.variant) || isKept(idea) : idea.ware === 'bowl';
            if (!inBowl) bad.add(`${idea.title} (${table}) ${idea.hero?.variant ?? idea.ware}`);
          }
    expect(salads).toBeGreaterThan(500);
    expect([...bad], [...bad].join('\n')).toEqual([]);
  }, 600000);
});
