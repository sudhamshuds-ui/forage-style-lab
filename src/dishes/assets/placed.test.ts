/**
 * Where the Blender assets end up in a dish, after the resting pass: touching what they lie on,
 * never sunk in it, never through a neighbour, and the size they were modelled.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { LAST_QA, composedDish } from '../compose/build';
import { cookSeed, pickDish, type CookChoices } from '../compose/pick';
import { RESTING } from '../compose/rest';
import { seedFromId } from '../../ingredients/forms/kit/random';
import type { FormBuilder } from '../../ingredients/forms/kit/piece';
import { registerFoodAssets, setFoodAssets } from './foodAssets';
import { FOOD_ASSETS } from './manifest';
import { ASSET_DISHES } from './dishes';

const nodeFs = 'node:fs';
const { readFileSync } = await import(/* @vite-ignore */ nodeFs);

/** The most air under a piece (cm). */
const TOUCH = 0.05;
/** The layout sets every piece, coded or not, 0.12 cm into what it lies on (`Table.rest`'s sink), so it never hovers on a slope. */
const SET_DOWN = 0.16;

beforeAll(async () => {
  const bytes: Record<string, ArrayBuffer> = {};
  for (const { file } of FOOD_ASSETS) bytes[file] = new Uint8Array(readFileSync(new URL(`../../../public/assets/food/${file}`, import.meta.url))).buffer;
  await registerFoodAssets(bytes);
  setFoodAssets(true);
  RESTING.measure = true;
});
afterAll(() => {
  setFoodAssets(false);
  RESTING.measure = false;
});

describe('assets in their dishes', () => {
  it.each(ASSET_DISHES)('$what: $table $course', ({ table, course, taste, wild, shows }) => {
    const choices = { course, taste, wild } as CookChoices;
    const idea = pickDish(table, choices, cookSeed(table, choices, 0), { heroes: false });
    const build = (assets: boolean) => {
      setFoodAssets(assets);
      const dish = composedDish(idea);
      (dish.entry.form as FormBuilder)({ state: 'whole', seed: seedFromId(dish.entry.spec.id) >>> 0 });
      return { dish, qa: LAST_QA.get(idea.id)! };
    };
    // (The same dish with its coded pieces: an asset may never rest worse than the piece it stands for.)
    const coded = build(false).qa;
    const { dish, qa } = build(true);
    const pieces = qa.assets ?? [];
    const stew = idea.base.startsWith('soup:') || idea.ware === 'bowl';
    expect(pieces.filter((p) => p.asset.startsWith(shows)).length, `${shows} in ${dish.title}`).toBeGreaterThan(0);
    const wrong = pieces.flatMap((p) => {
      const [id, name] = p.asset.split('/');
      const want = Math.max(...FOOD_ASSETS.find((family) => family.id === id)!.sizeCm[name]);
      const herb = id === 'herb-garnish' || id === 'garnish-micro';
      return [
        p.gap > TOUCH ? `${p.gap.toFixed(2)} cm in the air` : '',
        // (In a stew the pieces lie in the sauce; a herb is measured against the top of whatever it fell on.)
        !stew && !herb && p.sunk > SET_DOWN ? `${p.sunk.toFixed(2)} cm into its plate or sauce` : '',
        !stew && p.gap < -2 * SET_DOWN ? `${(-p.gap).toFixed(2)} cm into what it lies on` : '',
        p.overlap > 0.2 && p.inside > Math.max(0.15, coded.deepest) ? `${Math.round(p.overlap * 100)}% inside ${p.by}, ${p.inside.toFixed(2)} cm deep` : '',
        // (A herb is plated at about 60%, its smallest flecks at a third.)
        p.long > want * 1.5 || p.long < want * (herb ? 0.2 : stew ? 0.4 : 0.5) ? `${p.long.toFixed(1)} cm long, modelled ${want}` : '',
      ].filter(Boolean).map((what) => `${p.asset} (${p.part}): ${what}`);
    });
    expect(wrong, wrong.join('\n')).toEqual([]);
    const kind = (label: string) => label.replace(/ [\d.]+ cm.*| \d+%.*/, '');
    const known = (coded.rest?.labels ?? []).map(kind);
    const labels = (qa.rest?.labels ?? []).filter((l) => pieces.some((p) => l.startsWith(p.part)) && !known.includes(kind(l)));
    expect(labels, labels.join('\n')).toEqual([]);
  }, 120000);
});
