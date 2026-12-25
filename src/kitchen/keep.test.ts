import { describe, expect, it } from 'vitest';
import { cleanName, cleanNickname, DISHES_KEY, DISHES_KEPT, goodNickname, NAME_MAX, Shelf, type KeptDish } from './keep';

const browser = () => {
  const kept = new Map<string, string>();
  return { getItem: (key: string) => kept.get(key) ?? null, setItem: (key: string, value: string) => void kept.set(key, value), kept };
};
const salad = (more: Partial<KeptDish> = {}) => ({
  name: 'Spinach and lemon salad',
  title: 'Spinach and lemon salad',
  description: 'A big tossed bowl.',
  room: 'thistle',
  table: ['spinach', 'lemon'],
  choices: { course: 'Main', taste: 'Savoury', wild: 60 },
  attempt: 3,
  ...more,
});

describe('My dishes', () => {
  it('keeps a dish, newest first, and remembers it on the next visit', () => {
    const store = browser();
    let clock = 100;
    const shelf = new Shelf(() => store, () => clock++);
    shelf.keep(salad());
    shelf.keep(salad({ attempt: 4, name: 'Lemon garden' }));
    expect(new Shelf(() => store).all().map((dish) => dish.name)).toEqual(['Lemon garden', 'Spinach and lemon salad']);
  });

  it('the same dish is never there twice: keeping it again only gives it the new name', () => {
    const shelf = new Shelf(browser);
    const first = shelf.keep(salad());
    const again = shelf.keep(salad({ name: 'Lemon garden', sharedAs: 'olive' }));
    expect(again.id).toBe(first.id);
    expect(again.at).toBe(first.at);
    expect(shelf.all()).toEqual([{ ...first, name: 'Lemon garden', sharedAs: 'olive' }]);
    // Another press of Cook, or another setting, is another dish.
    shelf.keep(salad({ attempt: 9 }));
    shelf.keep(salad({ choices: { course: 'Main', taste: 'Savoury', wild: 0 } }));
    expect(shelf.all()).toHaveLength(3);
  });

  it('renames one; an empty name gives it its own back', () => {
    const shelf = new Shelf(browser);
    const { id } = shelf.keep(salad({ name: '  Lemon   garden ' }));
    expect(shelf.byId(id)!.name).toBe('Lemon garden');
    expect(shelf.rename(id, '   ')!.name).toBe('Spinach and lemon salad');
    expect(shelf.rename('nobody', 'x')).toBeUndefined();
  });

  it('removes one, and puts it back where it was', () => {
    const store = browser();
    const shelf = new Shelf(() => store);
    const [a, b, c] = [1, 2, 3].map((attempt) => shelf.keep(salad({ attempt })).id);
    const undo = shelf.remove(b)!;
    expect(new Shelf(() => store).all().map((dish) => dish.id)).toEqual([c, a]);
    undo();
    undo(); // (pressed twice)
    expect(shelf.all().map((dish) => dish.id)).toEqual([c, b, a]);
    expect(shelf.remove('nobody')).toBeUndefined();
  });

  it('leaves out whatever is not a whole dish, and starts empty when the store is broken', () => {
    const store = browser();
    const good = new Shelf(() => store).keep(salad());
    store.setItem(DISHES_KEY, JSON.stringify([good, null, 7, { ...good, table: [] }, { ...good, choices: undefined }, { ...good, attempt: 'two' }]));
    expect(new Shelf(() => store).all()).toEqual([good]);
    store.setItem(DISHES_KEY, '{not json');
    expect(new Shelf(() => store).all()).toEqual([]);
  });

  it('works for this visit when the browser keeps nothing, and says so', () => {
    const full = { getItem: () => null, setItem: () => { throw new Error('full'); } };
    for (const store of [() => full, () => null, () => { throw new Error('blocked'); }]) {
      const shelf = new Shelf(store);
      shelf.keep(salad());
      expect(shelf.all()).toHaveLength(1);
      expect(shelf.remembers).toBe(false);
    }
    const fine = new Shelf(browser);
    fine.keep(salad());
    expect(fine.remembers).toBe(true);
  });

  it('keeps only so many', () => {
    const shelf = new Shelf(() => null);
    for (let attempt = 0; attempt < DISHES_KEPT + 5; attempt++) shelf.keep(salad({ attempt }));
    expect(shelf.all()).toHaveLength(DISHES_KEPT);
    expect(shelf.all()[0].attempt).toBe(DISHES_KEPT + 4);
  });

  it('names and nicknames are tidied', () => {
    expect(cleanName('  a \n b  ')).toBe('a b');
    expect(cleanName('x'.repeat(90))).toHaveLength(NAME_MAX);
    expect(cleanNickname(' <b>olive   tree</b>! ')).toBe('bolive treeb');
    expect(cleanNickname('Zoë_08.k-t')).toBe('Zoë_08.k-t');
    expect([goodNickname(''), goodNickname('a'), goodNickname('ab'), goodNickname('李明')]).toEqual([false, false, true, true]);
    const store = browser();
    new Shelf(() => store).nickname = ' olivetree ';
    expect(new Shelf(() => store).nickname).toBe('olivetree');
  });
});
