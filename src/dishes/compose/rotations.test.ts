import { describe, expect, it } from 'vitest';
import { CATALOG } from '../catalog';
import { planFor } from './traces';
import { SLICE_FORMS, varySlices, yawSteps, type Placed } from './layout';
import { cookSeed, pickDish } from './pick';
import { seedFromId } from '../../ingredients/forms/kit/random';

// R11 (1d): slices of one ingredient in a row or fan never share one rotation, and no neighbour
// sits at an exact half turn from the last (a copy laid the other way round).
const TABLES: [string[], string, string, number][] = [
  [['cabbage', 'tomato', 'avocado'], 'Starter', 'Savoury', 30],
  [['cheese', 'apple'], 'Main', 'Savoury', 0],
  [['apple', 'baguette'], 'Snack', 'Savoury', 0],
  [['peach', 'pear'], 'Dessert', 'Sweet', 0],
  [['apple', 'milk'], 'Snack', 'Sweet', 0],
  [['salmon', 'rice', 'avocado'], 'Main', 'Savoury', 0],
  [['apple', 'eggs'], 'Dessert', 'Sweet', 0],
];

function check(name: string, placed: Placed[], failing: string[]): void {
  const groups = new Map<string, Placed[]>();
  for (const p of placed) {
    if (!SLICE_FORMS.has(p.part.form)) continue;
    const key = `${p.part.ingredient}:${p.part.form}:${p.layer ?? -1}`;
    (groups.get(key) ?? groups.set(key, []).get(key)!).push(p);
  }
  for (const [key, group] of groups) {
    if (group.length < 3) continue;
    const steps = yawSteps(group);
    const turn = steps.map((d) => Math.min(d, 360 - d));
    if (turn.every((d) => d <= 5)) failing.push(`${name} ${key}: one rotation down the row (${turn.map((d) => d.toFixed(0)).join(', ')})`);
    if (steps.some((d) => Math.abs(d - 180) < 3)) failing.push(`${name} ${key}: a neighbour at a half turn`);
  }
}

describe('slice rotations', () => {
  it('no row or fan of slices shares one rotation, none is flipped a half turn', () => {
    const failing: string[] = [];
    for (const idea of CATALOG) for (const seed of [0, 1, 7]) check(`${idea.id}#${seed}`, varySlices(planFor(idea).placed, (seed ^ seedFromId(idea.id)) >>> 0), failing);
    for (const [ids, course, taste, wild] of TABLES) {
      for (const s of [0, 3, 5]) {
        const choices = { course, taste, wild };
        const idea = pickDish(ids, choices, cookSeed(ids, choices) + s);
        check(`${ids.join('+')}#${s}`, varySlices(planFor(idea).placed, (s ^ seedFromId(idea.id)) >>> 0), failing);
      }
    }
    expect(failing, failing.join('\n')).toEqual([]);
  });
});
