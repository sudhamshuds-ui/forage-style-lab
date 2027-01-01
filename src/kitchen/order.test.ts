import { describe, expect, it } from 'vitest';
import { LINE, fitOrder, orderUnits, orderText, wildBand } from './order';

const choices = { course: 'Main', taste: 'Savoury', wild: 60 };

describe('the order reads as a sentence', () => {
  it('for none, one, two and three ingredients', () => {
    expect(orderText([], choices)).toBe('Make me a savoury main, with a twist.');
    expect(orderText(['Spinach'], choices)).toBe('Turn spinach into a savoury main, with a twist.');
    expect(orderText(['Spinach', 'Lemon'], choices)).toBe('Turn spinach and lemon into a savoury main, with a twist.');
    expect(orderText(['Spinach', 'Lemon', 'Rice'], choices)).toBe('Turn spinach, lemon and rice into a savoury main, with a twist.');
  });

  it('with every choice', () => {
    expect(orderText(['Peach'], { course: 'Dessert', taste: 'Both', wild: 0 })).toBe('Turn peach into a sweet & savoury dessert, the classic way.');
    expect(orderText(['Peach'], { course: 'Snack', taste: 'Sweet', wild: 100 })).toBe('Turn peach into a sweet snack, with no rules.');
    expect(orderText(['Peach'], { course: 'Drink', taste: 'Sweet', wild: 100 })).toBe('Turn peach into a sweet snack, with no rules.');
  });

  it('never parts a choice from the little words round it', () => {
    const units = orderUnits(['Steak', 'Mushroom', 'Spinach'], { course: 'Starter', taste: 'Both', wild: 0 });
    expect(units.map((unit) => unit.parts.map((part) => part.text).join(''))).toEqual(['Turn', 'steak,', 'mushroom', 'and', 'spinach', 'into', 'a sweet & savoury', 'starter,', 'the classic way.']);
    expect(new Set(units.map((unit) => unit.key)).size).toBe(units.length);
  });

  it('changes mood where the recipes do', () => {
    expect([0, 29, 30, 69, 70, 100].map(wildBand)).toEqual([0, 0, 1, 1, 2, 2]);
  });
});

describe('its size follows its length', () => {
  /** About as wide as the real letters. */
  const widths = (names: string[], taste = 'Savoury') => orderUnits(names, { course: 'Starter', taste, wild: 60 }).map((unit) => unit.parts.map((part) => part.text).join('').length * 0.44);
  const place = { wide: 372, tall: 44 * LINE * 3.6, largest: 44 };
  const lineOf = (w: number[], breaks: number[]) => [0, ...breaks].map((from, i, all) => w.slice(from, all[i + 1]).reduce((sum, one) => sum + one, 0.2 * ((all[i + 1] ?? w.length) - from - 1)));
  const orders = [['Egg'], ['Cheese'], ['Spinach', 'Lemon'], ['Steak', 'Mushroom', 'Spinach'], ['Watermelon', 'Blueberries', 'Strawberry']];

  it('a short one is as large as it can be, a longer one never larger', () => {
    const sizes = orders.map((names) => fitOrder(widths(names), 0.2, place).size);
    expect(sizes[0]).toBe(44);
    expect([...sizes].sort((a, b) => b - a)).toEqual(sizes);
    expect(sizes.at(-1)).toBeLessThan(44);
    expect(sizes.at(-1)).toBeGreaterThanOrEqual(26);
  });

  it('always stays inside its place', () => {
    for (const names of orders)
      for (const taste of ['Savoury', 'Both'])
        for (const at of [place, { wide: 322, tall: 104, largest: 31 }, { wide: 640, tall: 170, largest: 48 }]) {
          const w = widths(names, taste);
          const { size, breaks } = fitOrder(w, 0.2, at);
          expect((breaks.length + 1) * size * LINE).toBeLessThanOrEqual(at.tall * 1.02);
          for (const wide of lineOf(w, breaks)) expect(wide * size).toBeLessThanOrEqual(at.wide + 0.01);
        }
  });

  it('still breaks somewhere when there is no room at all', () => {
    expect(fitOrder([3, 3, 3], 0.2, { wide: 20, tall: 10, largest: 40 }).breaks).toEqual([1, 2]);
  });
});
