import { describe, expect, it } from 'vitest';
import { COMMUNITY_SHOWN, createCommunity, everyone, reaches, STARTERS, TAKE_BACK_KEY, type CommunityDish } from './community';
import { cleanNickname, dishKey, Shelf } from './keep';
import { Field } from './room/places';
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
    // (Each by somebody else, under a name a person could have chosen.)
    expect(new Set(STARTERS.map((dish) => dish.by)).size).toBe(STARTERS.length);
    for (const dish of STARTERS) expect(cleanNickname(dish.by)).toBe(dish.by);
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

  it('lookalikes stand far from each other', () => {
    const field = new Field();
    field.dishes = STARTERS.map((dish) => ({ ...dish, key: dish.name }));
    field.put(0, 0, 0);
    const spots = field.around(0, 0, 6, 8);
    const gap = (a: string, b: string) => Math.min(...spots.filter((p) => p.dish.name === a).flatMap((p) => spots.filter((q) => q.dish.name === b).map((q) => Math.hypot(p.x - q.x, p.z - q.z))));
    for (const [a, b] of [['Salmon maki', 'Salmon poke'], ['Strawberry layer cake', 'Strawberry pavlova'], ['Steak ramen', 'Mushroom bibimbap']]) {
      expect(spots.some((p) => p.dish.name === a) && spots.some((p) => p.dish.name === b), `${a} and ${b}`).toBe(true);
      expect(gap(a, b), `${a} and ${b}`).toBeGreaterThan(12);
    }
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

  it('reaches out everywhere but in a private preview', () => {
    for (const host of ['forage-style-lab.vercel.app', 'localhost', 'a.vercel.app']) expect(reaches(host)).toBe(true);
    for (const host of ['claude.ai', 'x.claudeusercontent.com']) expect(reaches(host)).toBe(false);
  });
});

describe('Community with a shared place', () => {
  const memory = () => {
    const kept = new Map<string, string>();
    return { getItem: (key: string) => kept.get(key) ?? null, setItem: (key: string, value: string) => void kept.set(key, value) };
  };
  const other = (n: number): CommunityDish => ({ id: `r${n}`, shareId: `r${n}`, name: `Dish ${n}`, title: '', description: '', room: '', table: ['lemon'], choices: { course: 'Main', taste: 'Sweet', wild: 5 }, attempt: n, at: n, by: 'olive' });
  const setUp = (list: () => CommunityDish[] | null) => {
    const store = memory();
    const said: string[] = [];
    let works = true;
    const place = {
      newest: async () => (said.push('newest'), list()),
      share: async (dish: { name: string }) => (said.push(`share ${dish.name}`), { id: 'new' }),
      takeBack: async (id: string) => (said.push(`back ${id}`), works),
    };
    let time = 0;
    const shelf = new Shelf(() => store);
    return { store, said, shelf, community: createCommunity(shelf, place, () => store, () => time), later: () => (time += 61_000), fails: (on: boolean) => (works = !on) };
  };
  const kept = { name: 'Mine', title: 'Salad', description: '', room: '', table: ['lime'], choices: { course: 'Main', taste: 'Savoury', wild: 0 }, attempt: 0 };

  it('the newest stand before the starters, and are asked for once a minute', async () => {
    const { community, said, later } = setUp(() => [other(1), other(2)]);
    expect(await community.refresh()).toBe(true);
    expect(community.list().slice(0, 3).map((dish) => dish.name)).toEqual(['Dish 1', 'Dish 2', STARTERS[0].name]);
    await community.refresh();
    expect(said).toEqual(['newest']);
    later();
    expect(await community.refresh()).toBe(false);
    expect(said).toHaveLength(2);
  });

  it('when nobody answers the starters are there, and it is asked again', async () => {
    const { community, said } = setUp(() => null);
    expect(await community.refresh()).toBe(false);
    expect(community.list()).toEqual(STARTERS);
    await community.refresh();
    expect(said).toHaveLength(2);
  });

  it('your own is there once, as yours', async () => {
    const { community, shelf } = setUp(() => [{ ...other(1), shareId: 'mine', id: 'mine' }, other(2)]);
    shelf.keep({ ...kept, sharedAs: 'me', shareId: 'mine' });
    await community.refresh();
    expect(community.list().slice(0, 2).map((dish) => [dish.name, !!dish.yours])).toEqual([['Mine', true], ['Dish 2', false]]);
  });

  it('one you remove is taken back, on the next visit if nobody answers now', async () => {
    const { community, shelf, store, said, fails } = setUp(() => [{ ...other(1), id: 'mine', shareId: 'mine' }]);
    const dish = shelf.keep({ ...kept, sharedAs: 'me', shareId: 'mine' });
    fails(true);
    shelf.remove(dish.id);
    community.removed(dish);
    await Promise.resolve();
    expect(JSON.parse(store.getItem(TAKE_BACK_KEY)!)).toEqual(['mine']);
    fails(false);
    await community.refresh();
    expect(community.list()).toEqual(STARTERS);
    await Promise.resolve();
    expect(JSON.parse(store.getItem(TAKE_BACK_KEY)!)).toEqual([]);
    expect(said).toEqual(['back mine', 'back mine', 'newest']);
  });
});
