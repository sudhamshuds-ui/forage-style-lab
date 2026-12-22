/**
 * How the picker spreads the heroes (the assets on), over the sweep's 965 tables (variety.ts): how many tables are a
 * hero in each course, that no one hero leads a course, and that Cook again gives another dish. The floors are what
 * Round 66 (22 Dec 2026) reached; the numbers before it are in docs/forage-specs/blender-assets-progress.md.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { DishIdea } from '../catalog';
import { setFoodAssets } from '../assets/foodAssets';
import { loadAssets } from './boards';
import { heldIn, heroById } from './heroes';
import { cookSeed, namedIn, pickDish } from './pick';
import { COURSES, varietyTables } from './variety';

const nodeFs = 'node:fs';
const { readFileSync } = await import(/* @vite-ignore */ nodeFs);

beforeAll(async () => {
  await loadAssets((path) => readFileSync(new URL(`../../../${path}`, import.meta.url)));
  setFoodAssets(true);
}, 60000);
afterAll(() => setFoodAssets(false));

/** hero: least share of tables that are a hero; titles and heroes: least distinct; again: least distinct dishes over four presses, on average; same: most presses that give the dish just served. */
const FLOORS: Record<string, { hero: number; titles: number; heroes: number; again: number; same: number }> = {
  'Starter 0': { hero: 0.924, titles: 898, heroes: 39, again: 3.91, same: 0.012 },
  'Starter 100': { hero: 0.944, titles: 913, heroes: 42, again: 3.88, same: 0.02 },
  'Main 0': { hero: 0.947, titles: 879, heroes: 49, again: 3.92, same: 0.007 },
  'Main 100': { hero: 0.985, titles: 924, heroes: 56, again: 3.92, same: 0.007 },
  'Dessert 0': { hero: 0.836, titles: 842, heroes: 34, again: 3.79, same: 0.007 },
  'Dessert 100': { hero: 0.79, titles: 828, heroes: 39, again: 3.7, same: 0.026 },
  'Snack 0': { hero: 0.931, titles: 878, heroes: 46, again: 3.95, same: 0.006 },
  'Snack 100': { hero: 0.908, titles: 877, heroes: 74, again: 3.81, same: 0.037 },
};
/** The desserts that are made of meat, and which. */
const MEAT_SWEETS: Partial<Record<string, string>> = { 'chicken-pudding': 'chicken', 'mince-pie': 'steak' };
/** No one hero is more than this share of a course. */
const MOST = 0.15;

const dishOf = (d: DishIdea) => (d.hero ? `${d.hero.id} ${d.hero.variant}` : `plated ${d.layout}`);

describe('the heroes over every table, and Cook again', () => {
  for (const [course, taste] of COURSES)
    for (const wild of [0, 100]) {
      const key = `${course} ${wild}`;
      it(key, () => {
        const floor = FLOORS[key];
        const tables = varietyTables();
        const titles = new Set<string>();
        const count = new Map<string, number>();
        const bad: string[] = [];
        let heroes = 0, distinct = 0, same = 0;
        for (const ids of tables) {
          const choices = { course, taste, wild };
          const press = (a: number) => pickDish(ids, choices, cookSeed(ids, choices, a), { attempt: a });
          const dishes = [0, 1, 2, 3].map(press);
          if (JSON.stringify(press(2)) !== JSON.stringify(dishes[2])) bad.push(`${ids}: another dish the second time`);
          titles.add(dishes[0].title);
          if (dishes[0].hero) heroes++, count.set(dishes[0].hero.id, (count.get(dishes[0].hero.id) ?? 0) + 1);
          distinct += new Set(dishes.map(dishOf)).size;
          for (let a = 1; a < 4; a++) if (dishOf(dishes[a]) === dishOf(dishes[a - 1])) same++;
          for (const d of dishes) {
            const inIt = new Set([...[d.big, ...d.medium, ...d.small].map((p) => p.split(':')[0]), ...(d.blended ?? [])]);
            for (const id of ids) if (!inIt.has(id) || !namedIn(`${d.title} ${d.description}`.toLowerCase(), id)) bad.push(`${ids}: ${d.title} leaves out ${id}`);
            // (A dessert made with a vegetable shows none of it as a piece. Meat is only in the two real desserts made of it, and
            // never a piece: chicken beaten into tavuk gogsu, beef in old-fashioned mincemeat. No sweet has fish.)
            if (d.hero && course === 'Dessert') {
              for (const id of heldIn(heroById(d.hero.id), d.hero)) if ([d.big, ...d.medium, ...d.small].some((p) => p.startsWith(`${id}:`) && !p.endsWith(':puree'))) bad.push(`${ids}: ${d.title} has a piece of ${id}`);
              const meats = ids.filter((id) => ['steak', 'salmon', 'chicken'].includes(id));
              const honest = meats.every((id) => MEAT_SWEETS[d.hero!.id] === id && ![d.big, ...d.medium, ...d.small].some((p) => p.startsWith(`${id}:`) && !p.endsWith(':puree')));
              if (!honest) bad.push(`${ids}: ${d.title} is a sweet with meat`);
            }
          }
        }
        const n = tables.length;
        const top = [...count].sort((a, b) => b[1] - a[1])[0];
        const report = `${key}: ${((heroes / n) * 100).toFixed(1)}% heroes, ${count.size} of them, most ${top[0]} ${((top[1] / n) * 100).toFixed(1)}%, ${titles.size} titles, ${(distinct / n).toFixed(2)} dishes in four presses, ${((same / n / 3) * 100).toFixed(1)}% the same again`;
        console.log(report);
        expect(bad, bad.slice(0, 20).join('\n')).toEqual([]);
        expect(heroes / n, report).toBeGreaterThanOrEqual(floor.hero);
        expect(titles.size, report).toBeGreaterThanOrEqual(floor.titles);
        expect(count.size, report).toBeGreaterThanOrEqual(floor.heroes);
        expect(top[1] / n, report).toBeLessThanOrEqual(MOST);
        expect(distinct / n, report).toBeGreaterThanOrEqual(floor.again);
        expect(same / n / 3, report).toBeLessThanOrEqual(floor.same);
      }, 600000);
    }
});
