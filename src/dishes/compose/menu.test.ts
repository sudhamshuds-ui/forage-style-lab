import { describe, expect, it } from 'vitest';
import { seededRandom } from '../../ingredients/forms/kit/random';
import { REGISTRY } from '../../ingredients/registry';
import { dishName } from '../../kitchen/dishName';
import { shortLine } from '../../kitchen/shortLine';
import { MENU_NAME_MAX, menuWords } from './menu';
import { cookSeed, pickDish } from './pick';

const ids = REGISTRY.map((entry) => entry.spec.id);
const random = seededRandom(7);
const some = <T>(list: readonly T[]) => list[Math.floor(random() * list.length)];
const orders = Array.from({ length: 300 }, (_, i) => {
  const table = new Set<string>();
  while (table.size < 1 + (i % 3)) table.add(some(ids));
  const choices = { course: some(['Starter', 'Main', 'Dessert', 'Snack']), taste: some(['Savoury', 'Sweet', 'Both']), wild: some([0, 30, 60, 100]) };
  const idea = pickDish([...table], choices, cookSeed([...table], choices, i % 3), { attempt: i % 3 });
  return { table: [...table], idea, choices, ...menuWords(idea, choices.wild) };
});

describe('the menu', () => {
  it('writes a name that fits and a line that is short', () => {
    for (const { idea, name, line } of orders) {
      if (!idea.world) expect(name.length, name).toBeLessThanOrEqual(MENU_NAME_MAX);
      expect(name.length, name).toBeGreaterThan(3);
      expect(shortLine(line), name).toBe(line);
      expect(line.length, line).toBeLessThanOrEqual(90);
    }
  });

  it('writes clean sentences', () => {
    for (const { name, line } of orders) {
      expect(`${name} ${line}`).not.toMatch(/[{}|\u2014\u2013!]|undefined|\s\s|\s[,.]|,,| and and | with\.| (\w+) \1 /);
      expect(line, name).toMatch(/^[\p{Lu}\d].*\.$/u);
      expect(dishName(name)).toBe(name);
    }
  });

  it('never names an ingredient that is not on the table', () => {
    // (Words that belong to a dish itself, like the potato in gnocchi, are left out here.)
    const words: Record<string, RegExp> = { salmon: /salmon/i, mushroom: /mushroom/i, watermelon: /watermelon/i, peach: /peach/i, pear: /\bpears?\b/i, broccoli: /broccoli/i, spinach: /spinach/i, avocado: /avocado/i, strawberry: /strawberr/i, blueberries: /blueberr/i };
    for (const { table, idea, name, line } of orders) if (!idea.world) for (const [id, word] of Object.entries(words)) if (word.test(`${name} ${line}`)) expect(table, `${name}: ${line}`).toContain(id);
  });

  it('gives the same dish the same words', () => {
    for (const { idea, choices, name, line } of orders.slice(0, 40)) expect(menuWords(idea, choices.wild)).toEqual({ name, line });
  });

  it('does not say the same thing every time', () => {
    expect(new Set(orders.map((one) => one.name)).size).toBeGreaterThan(200);
  });
});
