/** A crisp lies on something, a scoop stands on something (build.ts, `seatLast`; the user, 2027-01-01). */
import { afterAll, beforeAll, expect, it } from 'vitest';
import { loadPhysics } from '../kit/physics';
import { setFoodAssets } from '../assets/foodAssets';
import { buildIdea, loadAssets } from './boards';
import { LAST_QA } from './build';
import { cookSeed, pickDish } from './pick';
import { RESTING } from './rest';

const nodeFs = 'node:fs';
const { readFileSync } = await import(/* @vite-ignore */ nodeFs);
beforeAll(async () => {
  await loadPhysics();
  await loadAssets((path) => readFileSync(new URL(`../../../${path}`, import.meta.url)));
  setFoodAssets(true);
  RESTING.measure = true;
}, 60000);
afterAll(() => ((RESTING.measure = false), setFoodAssets(false)));

it('crisps and scoops are not left hanging', () => {
  const orders: [string[], string, string, number, number][] = [
    [['steak', 'grapes'], 'Dessert', 'Sweet', 0, 3], [['steak', 'lemon'], 'Dessert', 'Sweet', 0, 3], [['steak', 'lemon'], 'Dessert', 'Sweet', 0, 5],
    [['steak', 'grapes'], 'Dessert', 'Sweet', 0, 5], [['steak', 'milk'], 'Dessert', 'Sweet', 0, 3], [['milk', 'chicken'], 'Dessert', 'Sweet', 100, 1],
  ];
  const wrong: string[] = [];
  for (const [table, course, taste, wild, attempt] of orders) {
    const choices = { course, taste, wild };
    const idea = pickDish(table, choices, cookSeed(table, choices, attempt), { attempt });
    buildIdea(idea);
    for (const label of LAST_QA.get(idea.id)?.rest?.labels ?? []) if (/^(tuile|quenelle)/.test(label) && /in the air|hanging/.test(label)) wrong.push(`${table.join('+')} ${attempt}: ${label}`);
  }
  // (The assembled tart with a scoop: on the slope of the plate's rim it stood on one side only.)
  const tart = { course: 'Dessert', taste: 'Sweet', wild: 0 };
  const idea = pickDish(['lime', 'pear'], tart, cookSeed(['lime', 'pear'], tart, 0), { heroes: false });
  buildIdea(idea);
  for (const label of LAST_QA.get(idea.id)?.rest?.labels ?? []) if (/^quenelle.*unstable/.test(label)) wrong.push(`lime+pear: ${label}`);
  expect(wrong, wrong.join('\n')).toEqual([]);
}, 110000);
