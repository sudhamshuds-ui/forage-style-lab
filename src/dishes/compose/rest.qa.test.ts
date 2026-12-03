import { beforeAll, describe, expect, it } from 'vitest';
import { CATALOG, type DishIdea } from '../catalog';
import { LAST_QA, composedDish } from './build';
import { loadPhysics } from '../kit/physics';
import { cookSeed, pickDish, type CookChoices } from './pick';
import { seedFromId } from '../../ingredients/forms/kit/random';
import type { FormBuilder } from '../../ingredients/forms/kit/piece';

/**
 * R11 (1a, 1b): nothing levitates and sauce lies only on the ware. Over the whole catalogue and the
 * round's check links: no piece whose lowest point stands more than 0.1 cm off its support, none
 * with more than 40% of its footprint off its ware, and no smear or puree laid over another
 * ingredient. (Pieces leaning over an edge are moved in by the layout; the count is in LAST_QA.)
 */
const LINKS: [string[], CookChoices][] = [
  [['apple', 'milk'], { course: 'Snack', taste: 'Sweet', wild: 0 }],
  [['milk', 'peach'], { course: 'Snack', taste: 'Sweet', wild: 0 }],
  [['chicken', 'rice', 'tomato'], { course: 'Main', taste: 'Savoury', wild: 0 }],
  [['salmon', 'rice', 'avocado'], { course: 'Main', taste: 'Savoury', wild: 0 }],
  [['peach', 'pear'], { course: 'Dessert', taste: 'Sweet', wild: 0 }],
  [['cabbage', 'tomato', 'avocado'], { course: 'Starter', taste: 'Savoury', wild: 30 }],
  [['salmon', 'potato', 'butter'], { course: 'Main', taste: 'Savoury', wild: 100 }],
  [['lime'], { course: 'Dessert', taste: 'Sweet', wild: 0 }],
  [['strawberry', 'blueberries', 'grapes'], { course: 'Dessert', taste: 'Sweet', wild: 60 }],
  [['cheese', 'apple'], { course: 'Main', taste: 'Savoury', wild: 0 }],
  [['apple', 'eggs'], { course: 'Dessert', taste: 'Sweet', wild: 0 }],
  [['steak', 'potato'], { course: 'Main', taste: 'Savoury', wild: 0 }],
  [['tomato', 'romaine', 'lemon'], { course: 'Drink', taste: 'Savoury', wild: 100 }],
  [['cheese', 'milk'], { course: 'Dessert', taste: 'Sweet', wild: 0 }],
];
// The kitchen's URL seed (seed=N) is the Cook press it stands for.
const SEEDS: Record<string, number> = { 'cabbage,tomato,avocado': 5, 'salmon,potato,butter': 9, 'strawberry,blueberries,grapes': 3, 'tomato,romaine,lemon': 4 };

/**
 * Catalogue layouts this check may skip. R11 Group 2 (A1) fixed the nine round 11 left (their
 * traced toppings now rest on their toasts, board and rösti), so every dish is held to the check.
 */
const KNOWN = new Set<string>([]);

describe('rest QA (nothing levitates, sauce on the ware)', () => {
  beforeAll(async () => {
    await loadPhysics();
  });

  it('every piece rests on its support, inside its ware, sauce under the food', () => {
    const ideas: DishIdea[] = [...CATALOG];
    for (const [ids, choices] of LINKS) ideas.push(pickDish(ids, choices, cookSeed(ids, choices, SEEDS[ids.join(',')] ?? 0)));
    const failing: string[] = [];
    for (const idea of ideas) {
      const dish = composedDish(idea);
    (dish.entry.form as FormBuilder)({ state: 'whole', seed: seedFromId(dish.entry.spec.id) >>> 0 });
      const qa = LAST_QA.get(idea.id)!;
      const problems = [
        qa.hovering?.length ? `hovering ${qa.hovering.join(', ')}` : '',
        qa.overhanging?.length ? `off the ware ${qa.overhanging.join(', ')}` : '',
        qa.sauceOnFood?.length ? `sauce over food ${qa.sauceOnFood.join(', ')}` : '',
        qa.tipped?.length ? `tipped ${qa.tipped.join(', ')}` : '',
      ].filter(Boolean);
      if (problems.length && !KNOWN.has(idea.id)) failing.push(`${idea.id}: ${problems.join('; ')}`);
    }
    expect(failing, failing.join('\n')).toEqual([]);
  }, 1800000);

  // R12 2f: the hidden settle lowers a floating piece straight down onto what is under it, nothing else.
  it('after the hidden settle nothing floats, nothing moved sideways, nothing is off its ware', () => {
    const ideas: DishIdea[] = [...CATALOG];
    for (const [ids, choices] of [...LINKS, [['milk', 'strawberry', 'orange'], { course: 'Snack', taste: 'Sweet', wild: 0 }] as [string[], CookChoices]])
      ideas.push(pickDish(ids, choices, cookSeed(ids, choices, SEEDS[ids.join(',')] ?? 0)));
    let before = 0;
    let after = 0;
    const failing: string[] = [];
    for (const idea of ideas) {
      const dish = composedDish(idea);
      (dish.entry.form as FormBuilder)({ state: 'whole', seed: seedFromId(dish.entry.spec.id) >>> 0 });
      const qa = LAST_QA.get(idea.id)!;
      before += qa.floatingBefore ?? 0;
      after += qa.floating;
      if (qa.floating || (qa.settleShift ?? 0) > 1e-4 || qa.outside) failing.push(`${idea.id}: ${qa.floating} floating, moved ${(qa.settleShift ?? 0).toFixed(3)} cm sideways, ${qa.outside} outside`);
    }
    console.log(`hidden settle: ${before} floating before, ${after} after, over ${ideas.length} dishes`);
    expect(failing, failing.join('\n')).toEqual([]);
  }, 1800000);
});
