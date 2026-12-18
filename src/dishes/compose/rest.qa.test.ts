import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { CATALOG, type DishIdea } from '../catalog';
import { LAST_QA, composedDish } from './build';
import { loadPhysics } from '../kit/physics';
import { cookSeed, pickDish, type CookChoices } from './pick';
import { RESTING } from './rest';
import { seedFromId } from '../../ingredients/forms/kit/random';
import type { FormBuilder } from '../../ingredients/forms/kit/piece';
import { foodAssetsOn, setFoodAssets } from '../assets/foodAssets';

// (The Blender assets are on by default now; these checks are on the coded kitchen, so they are turned off here.)
const wasOn = foodAssetsOn();
setFoodAssets(false);
beforeAll(() => setFoodAssets(false));
afterAll(() => setFoodAssets(wasOn));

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

/** The most the resting pass may move a body sideways (cm): back inside a bowl, or its centre over its support. */
const SCATTER = 4.5;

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
  // R12, the resting system: after it, a body may move sideways only to come back inside its bowl (or
  // onto its plate) or a little so its centre of mass comes over what holds it: never a scatter.
  it('after the hidden settle and the resting pass nothing floats, nothing is off its ware, nothing scattered', () => {
    RESTING.measure = true;
    const ideas: DishIdea[] = [...CATALOG];
    for (const [ids, choices] of [...LINKS, [['milk', 'strawberry', 'orange'], { course: 'Snack', taste: 'Sweet', wild: 0 }] as [string[], CookChoices]])
      ideas.push(pickDish(ids, choices, cookSeed(ids, choices, SEEDS[ids.join(',')] ?? 0)));
    let before = 0;
    let after = 0;
    let side = 0;
    let unstable = 0;
    const tipping: string[] = [];
    const offBase: string[] = [];
    const failing: string[] = [];
    for (const idea of ideas) {
      const dish = composedDish(idea);
      (dish.entry.form as FormBuilder)({ state: 'whole', seed: seedFromId(dish.entry.spec.id) >>> 0 });
      const qa = LAST_QA.get(idea.id)!;
      before += qa.floatingBefore ?? 0;
      after += qa.floating;
      side = Math.max(side, qa.restSideways ?? 0);
      if ((qa.restSideways ?? 0) > 0.01) console.log(`resting pass moved ${idea.id} (${idea.title}) ${(qa.restSideways ?? 0).toFixed(2)} cm sideways`);
      if (qa.floating || (qa.settleShift ?? 0) > 1e-4 || qa.outside || (qa.restSideways ?? 0) > SCATTER)
        failing.push(`${idea.id}: ${qa.floating} floating, settle moved ${(qa.settleShift ?? 0).toFixed(3)} cm and the resting pass ${(qa.restSideways ?? 0).toFixed(2)} cm sideways, ${qa.outside} outside`);
      // Island by island: nothing through a bowl's wall, no island in the air, no stack in the air, nothing over a rim or edge.
      const r = qa.rest!;
      unstable += r.unstable;
      // (Follow-up 3: a piece planned on a base, a toast, a pepper half, a tart, a leaf bed, ends on it.)
      if (r.offBase) offBase.push(`${idea.id}: ${r.labels.filter((l) => l.includes('off its base')).join('; ')}`);
      if (r.unstable) tipping.push(`${r.unstable} ${idea.id}: ${r.labels.filter((l) => l.includes('unstable')).join('; ')}`);
      // (In the air by more than the 0.2 cm the hidden settle allows: a crumb a hair over a cube is the other checks' business.)
      if (r.wall || r.floatWorst > 0.2 || r.hanging) failing.push(`${idea.id}: ${r.labels.join('; ')}`);
    }
    RESTING.measure = false;
    console.log(`resting pass: ${unstable} bodies still with their centre of mass outside their contact patch, by dish:\n${tipping.join('\n')}`);
    console.log(`off their base: ${offBase.length ? offBase.join('\n') : 'none'}`);
    expect(offBase, offBase.join('\n')).toEqual([]);
    console.log(`hidden settle: ${before} floating before, ${after} after, over ${ideas.length} dishes; the resting pass moved a body at most ${side.toFixed(2)} cm sideways`);
    expect(failing, failing.join('\n')).toEqual([]);
  }, 1800000);

  // R12, the resting system: the three links the user flagged on 3 Dec. Each is measured island by
  // island before the pass (so a lowest point that touches cannot hide the rest) and after it.
  it('the flagged links: no apple through the soup bowl, salmon slices on the rice, the crisp resting', () => {
    RESTING.measureBefore = true;
    RESTING.measure = true;
    const flagged: [string[], CookChoices][] = [
      [['potato', 'apple', 'garlic'], { course: 'Starter', taste: 'Savoury', wild: 0 }],
      [['salmon', 'rice', 'milk'], { course: 'Starter', taste: 'Savoury', wild: 0 }],
      [['pepper', 'orange'], { course: 'Starter', taste: 'Savoury', wild: 100 }],
    ];
    const reports = flagged.map(([ids, choices]) => {
      const idea = pickDish(ids, choices, cookSeed(ids, choices, 0));
      const dish = composedDish(idea);
      (dish.entry.form as FormBuilder)({ state: 'whole', seed: seedFromId(dish.entry.spec.id) >>> 0 });
      const qa = LAST_QA.get(idea.id)!;
      const line = (r: typeof qa.rest) => `wall ${r!.wall} (worst ${r!.wallWorst.toFixed(2)} cm, ${r!.pastWall} past the outer wall), floating ${r!.floating}, stack in the air ${r!.stackInAir}, air under a flat cut ${Math.round(r!.airShare * 100)}%, unstable ${r!.unstable}, hanging ${r!.hanging}${r!.middle['tuile:pastry'] !== undefined ? `, air under the crisp's middle ${r!.middle['tuile:pastry'].toFixed(2)} cm` : ''}`;
      console.log(`${idea.title}\n  before: ${line(qa.restBefore)}\n  after:  ${line(qa.rest)}\n  moved sideways ${(qa.restSideways ?? 0).toFixed(2)} cm`);
      return { before: qa.restBefore!, after: qa.rest! };
    });
    RESTING.measureBefore = false;
    RESTING.measure = false;
    const [soup, salmon, pepper] = reports;
    // Before: each fails as the user saw it.
    expect(soup.before.wall).toBeGreaterThan(0);
    expect(salmon.before.airShare).toBeGreaterThan(0.6);
    expect(pepper.before.unstable).toBeGreaterThan(0);
    // After: nothing through the wall, nothing in the air, nothing that would tip.
    for (const r of reports) {
      expect(r.after.wall).toBe(0);
      expect(r.after.floating).toBe(0);
      expect(r.after.stackInAir).toBe(0);
      expect(r.after.unstable).toBe(0);
      expect(r.after.hanging).toBe(0);
      expect(r.after.offBase).toBe(0);
    }
    expect(salmon.after.airShare).toBeLessThan(0.5);
    // (Follow-up 2: the stuffed pepper half is read from its triangles where the crisp lies on it, so the
    // crisp sees the stuffing; its middle rests on it, no gap under it.)
    expect(pepper.before.middle['tuile:pastry']).toBeGreaterThan(0.2);
    expect(pepper.after.middle['tuile:pastry']).toBeLessThan(0.2);
  }, 600000);
});
