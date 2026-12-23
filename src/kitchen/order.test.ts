import { describe, expect, it } from 'vitest';
import { orderText, wildBand } from './order';

const choices = { course: 'Main', taste: 'Savoury', wild: 60 };

describe('the order reads as a sentence', () => {
  it('for none, one, two and three ingredients', () => {
    expect(orderText([], choices)).toBe('Make me a savoury main, a little wild.');
    expect(orderText(['Spinach'], choices)).toBe('Turn spinach into a savoury main, a little wild.');
    expect(orderText(['Spinach', 'Lemon'], choices)).toBe('Turn spinach and lemon into a savoury main, a little wild.');
    expect(orderText(['Spinach', 'Lemon', 'Rice'], choices)).toBe('Turn spinach, lemon and rice into a savoury main, a little wild.');
  });

  it('with every choice', () => {
    expect(orderText(['Peach'], { course: 'Dessert', taste: 'Both', wild: 0 })).toBe('Turn peach into a sweet and savoury dessert, by the book.');
    expect(orderText(['Peach'], { course: 'Snack', taste: 'Sweet', wild: 100 })).toBe('Turn peach into a sweet snack, completely unhinged.');
    expect(orderText(['Peach'], { course: 'Drink', taste: 'Sweet', wild: 100 })).toBe('Turn peach into a sweet snack, completely unhinged.');
  });

  it('changes mood where the recipes do', () => {
    expect([0, 29, 30, 69, 70, 100].map(wildBand)).toEqual([0, 0, 1, 1, 2, 2]);
  });
});
