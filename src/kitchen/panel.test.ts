import { describe, expect, it } from 'vitest';
import { GROUPS } from './panel';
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

  it('a drink-friendly table gives a drink now and then for Snack and Dessert', () => {
    expect(drinks(['strawberry', 'milk'], 'Snack', 'Sweet', 60)).toBeGreaterThan(0);
    expect(drinks(['peach', 'milk'], 'Dessert', 'Sweet', 60)).toBeGreaterThan(0);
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
