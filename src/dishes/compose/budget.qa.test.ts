/**
 * R12 part 1: a generated dish stays light to build. One mesh per piece role (pieces sharing a role are
 * already one geometry), so the mesh count is the piece count; a material per mesh, and the shader
 * programs they need are one per skin kind and side. Measured on a 160-dish sweep: at most 15 meshes,
 * 15 materials and 7 programs. The budget leaves a little margin over that.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { composedDish } from './build';
import { cookSeed, pickDish, type CookChoices } from './pick';
import { seedFromId, seededRandom } from '../../ingredients/forms/kit/random';
import { TRAITS } from '../../ingredients/traits';
import type { FormBuilder } from '../../ingredients/forms/kit/piece';
import { foodAssetsOn, setFoodAssets } from '../assets/foodAssets';

// (The Blender assets are on by default now; these checks are on the coded kitchen, so they are turned off here.)
const wasOn = foodAssetsOn();
setFoodAssets(false);
beforeAll(() => setFoodAssets(false));
afterAll(() => setFoodAssets(wasOn));

const MESHES = 20;
const MATERIALS = 20;
const PROGRAMS = 9;

describe('build budget', () => {
  it('every generated dish keeps within the mesh, material and program budget', () => {
    const ids = Object.keys(TRAITS).sort();
    const random = seededRandom(20261203);
    const courses = ['Starter', 'Main', 'Dessert', 'Snack'];
    const over: string[] = [];
    for (let i = 0; i < 24; i++) {
      const table = new Set<string>();
      const k = 1 + Math.floor(random() * 3);
      while (table.size < k) table.add(ids[Math.floor(random() * ids.length)]);
      const ids3 = [...table];
      const choices = { course: courses[i % 4], taste: i % 4 === 2 ? 'Sweet' : 'Savoury', wild: [0, 30, 100][i % 3] } as CookChoices;
      const dish = composedDish(pickDish(ids3, choices, cookSeed(ids3, choices, 0)));
      const parts = (dish.entry.form as FormBuilder)({ state: 'whole', seed: seedFromId(dish.entry.spec.id) >>> 0 });
      const entry = dish.entry as { skin?: { kind?: string }; partSkins?: Record<string, { kind?: string }> };
      const programs = new Set<string>();
      parts.forEach((p, n) => programs.add(`${n === 0 ? entry.skin?.kind : entry.partSkins?.[p.role]?.kind ?? (p.geometry.getAttribute('uv') ? 'leaf' : 'none')}${p.doubleSided ? '+2' : ''}`));
      const what = `${ids3.join(',')} ${choices.course} ${choices.wild}: ${parts.length} meshes, ${programs.size} programs`;
      if (parts.length > MESHES || parts.length > MATERIALS || programs.size > PROGRAMS) over.push(what);
    }
    expect(over, over.join('\n')).toEqual([]);
  }, 600000);
});
