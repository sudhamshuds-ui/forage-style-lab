import { describe, expect, it } from 'vitest';
import { canShare, COMMUNITY_SHOWN, everyone, STARTERS } from './community';
import { dishKey, Shelf } from './keep';
import { GROUPS } from './panel';
import { findIngredient } from '../ingredients/registry';
import { findPalette } from '../palettes';

describe('Community', () => {
  it('every starter dish can be cooked: real ingredients, choices the panel offers, a room that exists', () => {
    for (const dish of STARTERS) {
      expect(dish.table.length, dish.name).toBeLessThanOrEqual(3);
      for (const id of dish.table) expect(findIngredient(id), `${dish.name}: ${id}`).toBeTruthy();
      expect(GROUPS[0].options).toContain(dish.choices.course);
      expect(GROUPS[1].options).toContain(dish.choices.taste);
      expect(findPalette(dish.room), dish.room).toBeTruthy();
    }
    expect(new Set(STARTERS.map((dish) => dish.id)).size).toBe(STARTERS.length);
  });

  it('only what you share is there, with your nickname, first', () => {
    const shelf = new Shelf(() => null);
    const dish = { name: 'Lemon garden', title: 'Salad', description: '', room: 'thistle', table: ['lemon'], choices: { course: 'Main', taste: 'Savoury', wild: 0 }, attempt: 1 };
    expect(everyone(shelf)).toEqual(STARTERS);
    shelf.keep(dish);
    expect(everyone(shelf)).toEqual(STARTERS);
    shelf.keep({ ...dish, sharedAs: 'olivetree' });
    expect(everyone(shelf)[0]).toMatchObject({ name: 'Lemon garden', by: 'olivetree', yours: true });
    for (let attempt = 2; attempt < 60; attempt++) shelf.keep({ ...dish, attempt, sharedAs: 'olivetree' });
    expect(everyone(shelf)).toHaveLength(COMMUNITY_SHOWN);
  });

  it('nothing stands there twice: yours takes the place of a starter that looks the same', () => {
    const shelf = new Shelf(() => null);
    const { id, at, by, ...same } = STARTERS[3];
    void [id, at, by];
    shelf.keep({ ...same, name: 'Mine now', sharedAs: 'olivetree' });
    const list = everyone(shelf);
    expect(list).toHaveLength(STARTERS.length);
    expect(new Set(list.map(dishKey)).size).toBe(list.length);
    expect(list[0].name).toBe('Mine now');
  });

  it('sharing is not offered on the live site until it reaches somebody', () => {
    expect(['forage-style-lab.vercel.app', 'forage-kitchen.vercel.app'].map(canShare)).toEqual([false, false]);
    expect(['localhost', 'forage-style-abc123-somebody.vercel.app'].map(canShare)).toEqual([true, true]);
  });
});
