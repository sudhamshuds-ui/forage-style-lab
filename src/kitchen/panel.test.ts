import { describe, expect, it } from 'vitest';
import { freshChoices, GROUPS } from './panel';
import { wildBand } from './order';
import { cookSeed, drinkInstead, pickDish } from '../dishes/compose/pick';

// R11 (Group 4): no Drink chip; drinks come from the other choices on a drink-friendly table.
describe('the Drink chip is gone', () => {
  it('the Course row has four chips', () => {
    expect(GROUPS.find((g) => g.key === 'course')!.options).toEqual(['Starter', 'Main', 'Dessert', 'Snack']);
  });

  const drinks = (ids: string[], course: string, taste: string, wild: number) => {
    let n = 0;
    for (let s = 0; s < 40; s++) {
      const choices = { course, taste, wild };
      if (pickDish(ids, choices, cookSeed(ids, choices, s)).ware === 'glass') n++;
    }
    return n;
  };

  it('a drink-friendly table gives a drink now and then at Wild 100, more often than at Wild 30', () => {
    expect(drinks(['strawberry', 'milk'], 'Snack', 'Sweet', 100)).toBeGreaterThan(0);
    expect(drinks(['peach', 'milk'], 'Dessert', 'Sweet', 100)).toBeGreaterThan(0);
    expect(drinks(['strawberry', 'milk'], 'Snack', 'Sweet', 100)).toBeGreaterThan(drinks(['strawberry', 'milk'], 'Snack', 'Sweet', 30));
  });

  it('never a drink at Wild 0 (R11 Group 2, A4)', () => {
    for (const [ids, course] of [[['strawberry', 'milk'], 'Snack'], [['peach', 'milk'], 'Dessert'], [['apple', 'milk'], 'Snack'], [['tomato', 'pepper'], 'Starter']] as [string[], string][])
      expect(drinks(ids, course, course === 'Starter' ? 'Savoury' : 'Sweet', 0)).toBe(0);
  });

  it('never a drink when any item on the table is not drink-friendly (R11 Group 2, A4)', () => {
    for (const ids of [['cheese', 'milk'], ['eggs', 'apple'], ['baguette', 'tomato'], ['peach', 'rice'], ['salmon', 'lemon']])
      for (const course of ['Snack', 'Starter', 'Dessert'])
        for (let s = 0; s < 40; s++) expect(drinkInstead(ids, { course, taste: 'Sweet', wild: 100 }, s)).toBe(false);
  });

  it('a table with nothing drink-friendly never gives one', () => {
    for (const course of ['Snack', 'Starter', 'Dessert'])
      for (let s = 0; s < 40; s++) expect(drinkInstead(['steak', 'potato'], { course, taste: 'Savoury', wild: 100 }, s)).toBe(false);
    expect(drinks(['steak', 'potato', 'garlic'], 'Snack', 'Savoury', 100)).toBe(0);
  });

  it('course=drink still forces a drink (the hidden test hook), the check links included', () => {
    for (const [ids, taste, wild, seed] of [[['watermelon', 'lime', 'orange'], 'Sweet', 30, 8], [['baguette', 'tomato', 'broccoli'], 'Savoury', 60, 0]] as [string[], string, number, number][]) {
      const choices = { course: 'Drink', taste, wild };
      expect(pickDish(ids, choices, cookSeed(ids, choices, seed)).ware).toBe('glass');
    }
  });
});

describe('the order you come in to', () => {
  it('is another one every time: course, taste and mood', () => {
    const kept = new Map<string, string>();
    const store = () => ({ getItem: (key: string) => kept.get(key) ?? null, setItem: (key: string, value: string) => void kept.set(key, value) });
    let last = { course: 'Main', taste: 'Savoury', wild: 60 };
    const moods = new Set<number>();
    for (let i = 0; i < 60; i++) {
      const next = freshChoices(store);
      expect(next.course).not.toBe(last.course);
      expect(next.taste).not.toBe(last.taste);
      expect(wildBand(next.wild)).not.toBe(wildBand(last.wild));
      expect(next.wild % 5).toBe(0);
      moods.add(wildBand(next.wild));
      last = next;
    }
    expect(moods.size).toBe(3);
  });
  it('still opens where nothing can be kept, or something odd was', () => {
    const shut = () => {
      throw new Error('no storage');
    };
    expect(GROUPS[0].options).toContain(freshChoices(shut).course);
    expect(GROUPS[1].options).toContain(freshChoices(() => ({ getItem: () => '{"wild":', setItem: () => undefined })).taste);
  });
});
