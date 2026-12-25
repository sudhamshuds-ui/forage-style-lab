import { describe, expect, it } from 'vitest';
import { orderRows, orderTags, orderText, wildBand } from './order';

const choices = { course: 'Main', taste: 'Savoury', wild: 60 };

describe('the order reads as a sentence', () => {
  it('for none, one, two and three ingredients', () => {
    expect(orderText([], choices)).toBe('Make me a savoury main, a little wild.');
    expect(orderText(['Spinach'], choices)).toBe('Turn spinach into a savoury main, a little wild.');
    expect(orderText(['Spinach', 'Lemon'], choices)).toBe('Turn spinach and lemon into a savoury main, a little wild.');
    expect(orderText(['Spinach', 'Lemon', 'Rice'], choices)).toBe('Turn spinach, lemon and rice into a savoury main, a little wild.');
  });

  it('with every choice', () => {
    expect(orderText(['Peach'], { course: 'Dessert', taste: 'Both', wild: 0 })).toBe('Turn peach into a sweet & savoury dessert, by the book.');
    expect(orderText(['Peach'], { course: 'Snack', taste: 'Sweet', wild: 100 })).toBe('Turn peach into a sweet snack, completely unhinged.');
    expect(orderText(['Peach'], { course: 'Drink', taste: 'Sweet', wild: 100 })).toBe('Turn peach into a sweet snack, completely unhinged.');
  });

  it('has one headline (the dish), and the mood on a row of its own', () => {
    for (const names of [[], ['Spinach'], ['Spinach', 'Lemon', 'Rice']]) {
      const rows = orderRows(names, choices);
      expect(rows.map((row) => row.size)).toEqual(['lead', 'head', 'tail']);
      expect(rows[1].parts.flatMap((part) => (part.kind === 'choice' ? [part.key] : []))).toEqual(['taste', 'course']);
      expect(rows[2].parts.flatMap((part) => (part.kind === 'choice' ? [part.key] : []))).toEqual(['wild']);
    }
  });

  it('changes mood where the recipes do', () => {
    expect([0, 29, 30, 69, 70, 100].map(wildBand)).toEqual([0, 0, 1, 1, 2, 2]);
  });
});

describe('a dish you kept, in a line and in tags', () => {
  it('says the same as the order did', () => {
    expect(orderTags(choices)).toEqual(['Main', 'Savoury', 'A little wild']);
    expect(orderTags({ course: 'Main', taste: 'Sweet', wild: 100 })).toEqual(['Main', 'Sweet', 'Unhinged']);
    expect(orderTags({ course: 'Dessert', taste: 'Both', wild: 0 })).toEqual(['Dessert', 'Sweet and savoury', 'By the book']);
  });
});
