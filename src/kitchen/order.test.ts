import { describe, expect, it } from 'vitest';
import { orderRows, orderText, WORDINGS, wildBand } from './order';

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

  it('in every wording: one headline at most, all three choices, and the mood on a row of its own', () => {
    for (const { id } of WORDINGS)
      for (const names of [[], ['Spinach'], ['Spinach', 'Lemon', 'Rice']]) {
        const rows = orderRows(names, choices, id);
        expect(rows.filter((row) => row.size === 'head').length, id).toBe(id === 'quiet' || id === 'even' ? 0 : 1);
        expect(rows.flatMap((row) => row.parts).filter((part) => part.kind === 'choice').map((part) => (part as { key: string }).key).sort(), id).toEqual(['course', 'taste', 'wild']);
        const mood = rows.find((row) => row.parts.some((part) => part.kind === 'choice' && part.key === 'wild'))!;
        expect(mood.parts.length, id).toBe(2);
      }
    expect(orderText(['Spinach', 'Lemon'], choices, 'menu')).toBe('Spinach and lemon as a savoury main, a little wild.');
    expect(orderText(['Spinach', 'Lemon'], choices, 'mood')).toBe('Make me something a little wild, a savoury main with spinach and lemon.');
  });

  it('changes mood where the recipes do', () => {
    expect([0, 29, 30, 69, 70, 100].map(wildBand)).toEqual([0, 0, 1, 1, 2, 2]);
  });
});
