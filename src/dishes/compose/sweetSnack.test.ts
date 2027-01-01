import { describe, expect, it } from 'vitest';
import { REGISTRY } from '../../ingredients/registry';
import { toCook } from '../../kitchen/sweetSnack';
import { heroCandidates } from './heroes';
import { cookSeed, pickDish } from './pick';

const ids = REGISTRY.map((entry) => entry.spec.id);
const tables = [...ids.map((a) => [a]), ...ids.flatMap((a, i) => ids.slice(i + 1).map((b) => [a, b]))];
const snack = { course: 'Snack', taste: 'Sweet', wild: 50 };

describe('a sweet snack', () => {
  it('is cooked as a dessert just where there is no sweet snack to make', () => {
    for (const table of tables) expect(toCook(table, snack).course, table.join()).toBe(heroCandidates(table, 'snack', 'Sweet').length ? 'Snack' : 'Dessert');
  });
  it('leaves every other order alone', () => {
    for (const choices of [{ ...snack, taste: 'Savoury' }, { ...snack, taste: 'Both' }, { ...snack, course: 'Main' }]) expect(toCook(['steak', 'grapes'], choices)).toBe(choices);
  });
  it('of steak and grapes is sweet, and another dish at the next press', () => {
    const choices = toCook(['steak', 'grapes'], snack);
    const made = [0, 1, 2, 3, 4, 5].map((attempt) => pickDish(['steak', 'grapes'], choices, cookSeed(['steak', 'grapes'], choices, attempt), { attempt }));
    const kinds = made.map((one) => one.hero?.id ?? one.archetype);
    for (let i = 1; i < kinds.length; i++) expect(kinds[i]).not.toBe(kinds[i - 1]);
    expect(new Set(kinds).size).toBeGreaterThanOrEqual(4);
    expect(made.every((one) => one.sweet)).toBe(true);
  });
});
