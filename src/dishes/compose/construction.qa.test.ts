import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { LAST_QA, composedDish } from './build';
import { loadPhysics } from '../kit/physics';
import { cookSeed, namedIn, pickDish, type CookChoices } from './pick';
import { seededRandom, seedFromId } from '../../ingredients/forms/kit/random';
import type { FormBuilder } from '../../ingredients/forms/kit/piece';
import { BUILT_FORMS, HOLDING, LOOSE_CAP, PLATFORM_KINDS, isBuilt } from './construction';
import { readPart } from './layout';
import type { DishIdea } from '../catalog';
import { TRAITS } from '../../ingredients/traits';
import { foodAssetsOn, setFoodAssets } from '../assets/foodAssets';

// (The Blender assets are on by default now; these checks are on the coded kitchen, so they are turned off here.)
const wasOn = foodAssetsOn();
setFoodAssets(false);
beforeAll(() => setFoodAssets(false));
afterAll(() => setFoodAssets(wasOn));

/**
 * R11 Group 2 (part B): dishes are built things, not chopped ingredients laid on a plate. A sweep of
 * cooks over random tables (one to three ingredients), the four courses, the three tastes, Wild 0
 * to 100 and seeds, drinks left out. It fails when too few generated dishes have a base, a hero and
 * a binder, when any has more than LOOSE_CAP loose cut pieces on the ware, when a table ingredient
 * is not accounted for, or when the rest QA fails (nothing floating, nothing over the ware's edge).
 * World dishes are kept out of the share, but held to the loose cap and the rest QA.
 */
// TODO(R11 Group 2, B3): raise to 0.8 once B3's constructions (wraps, skewers, stuffed, stacks, pressed
// mash, tossed salads, soups) are in. "Built" now means visibly built (visiblyBuilt below): B2 measures
// 73 of 146 (50%) on this sweep, most loose pieces 4.
const BUILT_SHARE = 0.5;
const COOKS = 160;

describe('construction QA (built dishes, few loose pieces)', () => {
  beforeAll(async () => {
    await loadPhysics();
  });

  it('most dishes have a base, a hero and a binder; few loose pieces; every ingredient used', () => {
    const ids = Object.keys(TRAITS).filter((id) => !['sauce', 'herb'].includes(id));
    const random = seededRandom(0x5eed);
    const courses = ['Starter', 'Main', 'Dessert', 'Snack'];
    const tastes = ['Savoury', 'Sweet', 'Both'];
    let generated = 0;
    let built = 0;
    let worst = { n: -1, what: '' };
    const failing: string[] = [];
    const unbuilt: string[] = [];
    for (let k = 0; k < COOKS; k++) {
      const n = 1 + Math.floor(random() * 3);
      const table: string[] = [];
      while (table.length < n) {
        const id = ids[Math.floor(random() * ids.length)];
        if (!table.includes(id)) table.push(id);
      }
      const choices: CookChoices = { course: courses[k % 4], taste: tastes[Math.floor(random() * 3)], wild: Math.round(random() * 10) * 10 };
      const idea = pickDish(table, choices, cookSeed(table, choices, Math.floor(random() * 6)));
      if (idea.ware === 'glass') continue;
      const what = `${table.join(',')} ${choices.course} ${choices.taste} ${choices.wild}: ${idea.title} (${idea.construction?.kind ?? 'none'})`;
      if (!idea.world) {
        generated++;
        if (visiblyBuilt(idea)) built++;
        else unbuilt.push(`${what} base=${idea.construction?.base} binder=${idea.construction?.binder}`);
      }
      const dish = composedDish(idea);
      (dish.entry.form as FormBuilder)({ state: 'whole', seed: seedFromId(dish.entry.spec.id) >>> 0 });
      const qa = LAST_QA.get(idea.id)!;
      const loose = qa.loosePieces ?? [];
      if (loose.length > worst.n) worst = { n: loose.length, what: `${what}: ${loose.join(', ')}` };
      const problems = [
        loose.length > LOOSE_CAP ? `${loose.length} loose (${loose.join(', ')})` : '',
        qa.hovering?.length ? `hovering ${qa.hovering.join(', ')}` : '',
        qa.overhanging?.length ? `off the ware ${qa.overhanging.join(', ')}` : '',
        qa.sauceOnFood?.length ? `sauce over food ${qa.sauceOnFood.join(', ')}` : '',
        ...table.filter((id) => !(idea.table ?? []).includes(id) || !accounted(idea, id)).map((id) => `${id} not in the dish`),
        // (B2: every table ingredient is named in the title or the caption, by its name or its form word.)
        ...table.filter((id) => !namedIn(`${idea.title} ${idea.description}`.toLowerCase(), id)).map((id) => `${id} not named`),
        // (B2: a caption that names a filling never shows an empty shell.)
        /\b(filling|filled)\b/.test(idea.description) && /^tart:pastry/.test(idea.big) ? 'empty tart shell under a named filling' : '',
        // (B2: at most one crisp on a plate, and never alone on the ware.)
        (qa.crisps ?? 0) > 1 ? `${qa.crisps} crisps` : '',
        qa.crispAlone?.length ? `crisp alone on the ware` : '',
        qa.tipped?.length ? `tipped ${qa.tipped.join(', ')}` : '',
      ].filter(Boolean);
      if (problems.length) failing.push(`${what}: ${problems.join('; ')}`);
    }
    const share = built / Math.max(1, generated);
    console.log(`construction QA: ${built}/${generated} built (${(share * 100).toFixed(0)}%), most loose ${worst.n}: ${worst.what}\nnot built (${unbuilt.length}):\n${unbuilt.join('\n')}`);
    expect(failing, failing.join('\n')).toEqual([]);
    expect(share, `built share ${share.toFixed(2)}; not built:\n${unbuilt.slice(0, 20).join('\n')}`).toBeGreaterThanOrEqual(BUILT_SHARE);
  }, 3600000);
});

/** A table ingredient is in the dish: a piece of it, in its base or sauce, or made into a component. */
function accounted(idea: ReturnType<typeof pickDish>, id: string): boolean {
  const parts = [idea.big, ...idea.medium, ...idea.small].map((p) => p.split(':')[0]);
  return parts.includes(id) || (idea.blended ?? []).includes(id) || (idea.components ?? []).some((c) => c.from === id) || idea.base.includes(id);
}

/**
 * R11 Group 2 (B2): built in the picture, not only in words: the hero is a mass or a built form (a
 * stew, a bake, a platform, a whole fillet) AND the binder is a real element on the plate (a sauce body,
 * a pool the hero sits in, rice or mash it is set into, a glaze, a spread, a tart's filling, a melted top).
 */
export function visiblyBuilt(idea: DishIdea): boolean {
  const c = idea.construction;
  if (!c || !isBuilt(c)) return false;
  const hero = readPart(idea.big);
  const mass = HOLDING.includes(c.kind) || PLATFORM_KINDS.includes(c.kind) || BUILT_FORMS.includes(hero.form) || hero.ingredient === 'tart';
  const [bk] = idea.base.split(':');
  const binder = ['pool', 'soup', 'rice', 'mash', 'bake'].includes(bk) || !!idea.glaze || !!idea.spread || hero.ingredient === 'tart' || c.kind === 'pancakes' || c.kind === 'omelette';
  return mass && binder;
}

/** R11 Group 2 (B2): the five cooked-together constructions rest right and name what is in them. */
const B2_TABLES: [string[], string][] = [
  [['chicken', 'tomato', 'onion'], 'Main'], [['steak', 'potato', 'pepper'], 'Starter'],
  [['potato', 'cheese', 'milk'], 'Main'], [['broccoli', 'cheese', 'butter'], 'Snack'],
  [['chicken', 'pepper', 'broccoli'], 'Main'], [['steak', 'mushroom', 'onion'], 'Main'],
  [['rice', 'mushroom', 'cheese'], 'Main'], [['rice', 'spinach', 'butter'], 'Starter'],
  [['eggs', 'spinach', 'mushroom'], 'Snack'], [['eggs', 'potato', 'onion'], 'Main'],
];

describe('cooked-together constructions (B2)', () => {
  beforeAll(async () => {
    await loadPhysics();
  });
  it('Classic makes the construction; nothing floats or hangs off the ware; every ingredient named', () => {
    const failing: string[] = [];
    for (const [table, course] of B2_TABLES)
      for (const wild of [0, 30, 100]) {
        const choices: CookChoices = { course, taste: 'Savoury', wild };
        const idea = pickDish(table, choices, cookSeed(table, choices, 1));
        const dish = composedDish(idea);
        (dish.entry.form as FormBuilder)({ state: 'whole', seed: seedFromId(dish.entry.spec.id) >>> 0 });
        const qa = LAST_QA.get(idea.id)!;
        const what = `${table.join(',')} ${course} ${wild}: ${idea.title} (${idea.construction?.kind})`;
        const problems = [
          wild === 0 && !['stew', 'bake', 'stir-fry', 'risotto', 'omelette'].includes(idea.construction?.kind ?? '') && !idea.world ? 'not a cooked-together dish at Classic' : '',
          qa.hovering?.length ? `hovering ${qa.hovering.join(', ')}` : '',
          qa.overhanging?.length ? `off the ware ${qa.overhanging.join(', ')}` : '',
          qa.outside ? `${qa.outside} outside the ware` : '',
          ...table.filter((id) => !namedIn(`${idea.title} ${idea.description}`.toLowerCase(), id)).map((id) => `${id} not named`),
        ].filter(Boolean);
        if (problems.length) failing.push(`${what}: ${problems.join('; ')}`);
      }
    expect(failing, failing.join('\n')).toEqual([]);
  }, 1800000);
});
