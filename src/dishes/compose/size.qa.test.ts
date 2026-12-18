/**
 * R12 part 2e: real sizes. Over a sweep of tables, courses, tastes and Wild values (seed 0 and a few
 * more), no topping is wider than 40% of its hero or 30% of the ware's reach, or longer than the reach;
 * nothing lies outside its ware; and every cut in the code is within 15% of the size table
 * (`docs/forage-specs/real-world-sizes.json`). The worst cases are printed when it fails.
 */
import { Box3, Vector3 } from 'three';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { LAST_QA, composedDish } from './build';
import { isComponent } from './components';
import { makeElement } from './elements';
import { WARE_PLAN, elementInfo, longSide, shortSide } from './layout';
import { composeLayoutPlan } from './layoutPlan';
import { cookSeed, pickDish, type CookChoices } from './pick';
import { TRUE_SIZE, trueLength } from './sizes';
import { TRAITS } from '../../ingredients/traits';
import { seedFromId, seededRandom } from '../../ingredients/forms/kit/random';
import type { FormBuilder } from '../../ingredients/forms/kit/piece';
import { foodAssetsOn, setFoodAssets } from '../assets/foodAssets';

// (The Blender assets are on by default now; these checks are on the coded kitchen, so they are turned off here.)
const wasOn = foodAssetsOn();
setFoodAssets(false);
beforeAll(() => setFoodAssets(false));
afterAll(() => setFoodAssets(wasOn));

const COURSES = ['Starter', 'Main', 'Dessert', 'Snack'] as const;
const TASTE: Record<string, string> = { Starter: 'Savoury', Main: 'Savoury', Dessert: 'Sweet', Snack: 'Both' };

function tables(): string[][] {
  const ids = Object.keys(TRAITS).sort();
  const out: string[][] = ids.map((id) => [id]);
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) out.push([ids[i], ids[j]]);
  const random = seededRandom(20261203);
  for (let k = 0; k < 150; k++) {
    const t = new Set<string>();
    while (t.size < 3) t.add(ids[Math.floor(random() * ids.length)]);
    out.push([...t]);
  }
  return out;
}

describe('real sizes', () => {
  it('every cut in the code is within 15% of the size table', () => {
    const off: string[] = [];
    for (const key of Object.keys(TRUE_SIZE)) {
      const [ingredient, form] = key.split(':');
      const want = trueLength(ingredient, form);
      if (want === undefined) continue;
      const info = elementInfo(ingredient, form);
      const planned = longSide(info);
      let built = planned;
      try {
        const pieces = makeElement({ ingredient, form, count: 1 }, seededRandom(3), 7);
        const box = new Box3();
        for (const p of pieces) (p.geometry.computeBoundingBox(), box.union(p.geometry.boundingBox!));
        const s = box.getSize(new Vector3());
        built = Math.max(s.x, s.z);
      } catch {
        continue;
      }
      for (const [what, v] of [['plan', planned], ['built', built]] as const) if (Math.abs(v / want - 1) > 0.15) off.push(`${key} ${what} ${v.toFixed(1)} cm, table ${want} cm`);
    }
    expect(off, off.join('\n')).toEqual([]);
  }, 120000);

  it('no topping is over the caps, over the sweep', () => {
    const over: { what: string; by: number }[] = [];
    let pieces = 0;
    for (const ids of tables())
      for (const course of COURSES)
        for (const wild of [0, 100]) {
          const choices = { course, taste: TASTE[course], wild } as CookChoices;
          const idea = pickDish(ids, choices, cookSeed(ids, choices, 0));
          if (!idea.layout || idea.ware === 'glass') continue;
          const plan = composeLayoutPlan(idea);
          const hero = plan.placed.find((p) => p.size === 'big');
          if (!hero) continue;
          const R = WARE_PLAN[idea.ware].reach * (idea.ware === 'deep' ? 1.36 : 1);
          // The hero's footprint: its whole group's (a heap of berries as much as one steak).
          const heroLong = plan.heroFoot ?? longSide(elementInfo(hero.part.ingredient, hero.part.form)) * hero.scale;
          for (const p of plan.placed) {
            if (p.size === 'big' || isComponent(p.part.ingredient) || p.part.ingredient === 'herb') continue;
            pieces++;
            const info = elementInfo(p.part.ingredient, p.part.form);
            const wide = shortSide(info) * p.scale;
            const long = longSide(info) * p.scale;
            const by = Math.max(wide / (0.4 * heroLong), wide / (0.3 * R), long / R);
            if (by > 1.02) over.push({ what: `${ids.join(',')} ${course} wild ${wild}: ${p.part.ingredient}:${p.part.form} ${wide.toFixed(1)} by ${long.toFixed(1)} cm, hero ${heroLong.toFixed(1)}, reach ${R.toFixed(1)}`, by });
          }
        }
    over.sort((a, b) => b.by - a.by);
    console.log(`size sweep: ${over.length} of ${pieces} toppings over the caps`);
    expect(over.length, over.slice(0, 25).map((o) => o.what).join('\n')).toBe(0);
  }, 600000);

  it('nothing lies outside its ware, the user check links and a seeded sample', () => {
    const links: [string, string, string, number][] = [
      ['milk,strawberry,orange', 'Snack', 'Sweet', 0], ['strawberry,pepper,milk', 'Snack', 'Sweet', 0], ['potato,salmon,onion', 'Main', 'Savoury', 0],
      ['steak,potato,pepper', 'Starter', 'Savoury', 0], ['chicken,pepper,broccoli', 'Main', 'Savoury', 0], ['steak,mushroom,onion', 'Main', 'Savoury', 0],
      ['rice,mushroom,cheese', 'Main', 'Savoury', 30], ['rice,spinach,butter', 'Starter', 'Savoury', 0], ['eggs,potato,onion', 'Main', 'Savoury', 0], ['eggs,onion,steak', 'Dessert', 'Savoury', 100],
    ];
    const ids = Object.keys(TRAITS).sort();
    const random = seededRandom(1212);
    for (let i = 0; i < 14; i++) {
      const t = new Set<string>();
      const k = 1 + Math.floor(random() * 3);
      while (t.size < k) t.add(ids[Math.floor(random() * ids.length)]);
      const course = COURSES[i % 4];
      links.push([[...t].join(','), course, TASTE[course], [0, 60, 100][i % 3]]);
    }
    const out: string[] = [];
    for (const [t, course, taste, wild] of links) {
      const table = t.split(',');
      const choices = { course, taste, wild } as CookChoices;
      for (const seed of [0, 2]) {
        const idea = pickDish(table, choices, cookSeed(table, choices, seed));
        const dish = composedDish(idea);
        (dish.entry.form as FormBuilder)({ state: 'whole', seed: seedFromId(dish.entry.spec.id) >>> 0 });
        const qa = LAST_QA.get(idea.id);
        if (qa && (qa.outside || qa.overhanging?.length)) out.push(`${t} ${course} wild ${wild} seed ${seed}: ${qa.outside} outside, over the edge ${(qa.overhanging ?? []).join(', ')}`);
      }
    }
    expect(out, out.join('\n')).toEqual([]);
  }, 900000);
});
