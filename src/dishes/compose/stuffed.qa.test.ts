/**
 * R12 part 3: peppers never show a green stem, and a pepper half in a dish is always stuffed, its
 * filling named in the caption. A peach half lies cut face down (never an empty cup).
 */
import { Box3 } from 'three';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { composedDish } from './build';
import { elementLooks, makeElement } from './elements';
import { cookSeed, pickDish, type CookChoices } from './pick';
import { TRAITS } from '../../ingredients/traits';
import { seedFromId, seededRandom } from '../../ingredients/forms/kit/random';
import type { FormBuilder } from '../../ingredients/forms/kit/piece';
import { foodAssetsOn, setFoodAssets } from '../assets/foodAssets';

// (The Blender assets are on by default now; these checks are on the coded kitchen, so they are turned off here.)
const wasOn = foodAssetsOn();
setFoodAssets(false);
beforeAll(() => setFoodAssets(false));
afterAll(() => setFoodAssets(wasOn));

const GREEN = ['leaf', 'green', 'herb'];

describe('peppers and cut-open fruit', () => {
  it('no pepper form has a green stem, calyx or stalk', () => {
    const bad: string[] = [];
    for (const form of ['whole', 'half', 'strip', 'slice']) {
      const part = { ingredient: 'pepper', form, count: 1 };
      for (const look of elementLooks(part, true)) if (/stem|calyx|stalk/i.test(look.role) || GREEN.includes(look.family)) bad.push(`pepper:${form} look ${look.role} (${look.family})`);
      for (const piece of makeElement(part, seededRandom(5), 11)) if (/stem|calyx|stalk/i.test(piece.role)) bad.push(`pepper:${form} piece ${piece.role}`);
    }
    expect(bad, bad.join('\n')).toEqual([]);
  });

  it('a pepper half in a dish is stuffed, and the caption names the filling', () => {
    const ids = Object.keys(TRAITS).sort();
    const bad: string[] = [];
    let halves = 0;
    const tables: string[][] = [['pepper'], ...ids.filter((id) => id !== 'pepper').map((id) => ['pepper', id])];
    for (const table of tables)
      for (const course of ['Starter', 'Main'])
        for (const wild of [0, 100]) {
          const choices = { course, taste: 'Savoury', wild } as CookChoices;
          const idea = pickDish(table, choices, cookSeed(table, choices, 0));
          if (![idea.big, ...idea.medium, ...idea.small].some((t) => t.startsWith('pepper:half'))) continue;
          halves++;
          if (!/stuffed with/.test(idea.description) || !idea.stuffing) bad.push(`${table.join(',')} ${course} ${wild}: ${idea.description}`);
          if (halves > 6) continue;
          const dish = composedDish(idea);
          const parts = (dish.entry.form as FormBuilder)({ state: 'whole', seed: seedFromId(dish.entry.spec.id) >>> 0 });
          if (!parts.some((p) => p.role === 'pepperFilling')) bad.push(`${table.join(',')} ${course} ${wild}: no filling built`);
          if (parts.some((p) => /stem/i.test(p.role))) bad.push(`${table.join(',')} ${course} ${wild}: a stem`);
        }
    console.log(`stuffed pepper halves: ${halves} dishes`);
    expect(halves).toBeGreaterThan(0);
    expect(bad, bad.join('\n')).toEqual([]);
  }, 600000);

  it('a peach half lies cut face down: its widest part low, never a cup open to the camera', () => {
    const pieces = makeElement({ ingredient: 'peach', form: 'half', count: 1 }, seededRandom(3), 7);
    const box = new Box3();
    for (const p of pieces) (p.geometry.computeBoundingBox(), box.union(p.geometry.boundingBox!));
    // Cut face down: the flat cut is the lowest face, so the lowest tenth holds a wide ring of points.
    const pos = pieces[0].geometry.getAttribute('position');
    let low = 0;
    for (let i = 0; i < pos.count; i++) if (pos.getY(i) < box.min.y + (box.max.y - box.min.y) * 0.1) low++;
    expect(low / pos.count).toBeGreaterThan(0.2);
  });
});
