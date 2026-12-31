import { describe, expect, it } from 'vitest';
import { seededRandom } from '../../ingredients/forms/kit/random';
import { REGISTRY } from '../../ingredients/registry';
import { dishName } from '../../kitchen/dishName';
import { shortLine } from '../../kitchen/shortLine';
import worldDishes from '../worldDishes.json';
import { MENU_NAME_MAX, classicLine, menuWords } from './menu';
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
      expect(line.length, line).toBeLessThanOrEqual(96);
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

  it('is named after its food, never after a mood', () => {
    // (2026-12-31: "First crush traybake" was strawberries and potato. "lets not have cringy titles like this")
    const food: Record<string, RegExp> = {
      apple: /apple/, avocado: /avocado/, baguette: /bread|crumb/, blueberries: /blueberr|berry/, broccoli: /broccoli|greens/, butter: /butter/, cabbage: /cabbage|greens/, cheese: /chees/, chicken: /chicken/, eggs: /egg|custard/, garlic: /garlic/, grapes: /grape/, lemon: /lemon|citrus/, lime: /lime|citrus/, milk: /cream|milk/, mushroom: /mushroom/,
      onion: /onion/, orange: /orange|citrus/, peach: /peach/, pear: /pear/, pepper: /pepper/, potato: /potato/, rice: /rice/, romaine: /romaine|greens/, salmon: /salmon|turf|fish/, sauce: /chili/, spinach: /spinach|greens/, steak: /steak|beef|ribs|turf/, strawberry: /strawberr|berry/, tomato: /tomato/, watermelon: /watermelon/,
    };
    /** Real dishes, and those made of nothing more than themselves. */
    const known = /^house |caesar|panzanella|margherita|gazpacho|vichyssoise|smash burger|pan con tomate|steak frites/i;
    for (const { table, idea, name } of orders) if (!idea.world && !known.test(name)) expect(table.some((id) => food[id].test(name.toLowerCase())), `${name}: ${table}`).toBe(true);
  });

  it('gives the same dish the same words', () => {
    for (const { idea, choices, name, line } of orders.slice(0, 40)) expect(menuWords(idea, choices.wild)).toEqual({ name, line });
  });

  it('does not say the same thing every time', () => {
    expect(new Set(orders.map((one) => one.name)).size).toBeGreaterThan(200);
  });

  it('leaves a classic\'s line whole: only praise in front of it goes', () => {
    for (const { id, name, blurb } of worldDishes as { id: string; name: string; blurb: string }[]) {
      const line = classicLine(id)!;
      const plain = (text: string) => text.toLowerCase().replace(/\b(?:juicy|fluffy) /g, '').replace(/savory/g, 'savoury');
      const [short, whole] = [plain(line), plain(blurb)];
      expect(whole.endsWith(short.slice(1)), `${name}: ${line}`).toBe(true);
      expect(whole.length - short.length, `${name}: ${line}`).toBeLessThanOrEqual('traditional '.length);
      expect(shortLine(line), name).toBe(line);
    }
    // (2026-12-31: it said "Delhi of tandoor-style chicken...".)
    expect(classicLine((worldDishes as { id: string; name: string }[]).find((one) => one.name === 'Butter Chicken')!.id)).toBe('Delhi classic of tandoor-style chicken simmered in spiced tomato, butter and cream.');
  });

  /** One dish of this kind for this table, whatever the choices it takes. */
  const served = (table: string[], hero: string) => {
    for (const course of ['Starter', 'Main', 'Snack']) for (const attempt of [0, 1, 2, 3, 4, 5, 6, 7]) {
      const choices = { course, taste: 'Savoury', wild: 0 };
      const idea = pickDish(table, choices, cookSeed(table, choices, attempt), { attempt });
      if (idea.hero?.id === hero) return menuWords(idea, 0);
    }
    return null;
  };
  it('says the main thing first, not only what came with it', () => {
    const [fries, toast] = [served(['potato', 'baguette'], 'fries-cone'), served(['broccoli', 'mushroom'], 'mushroom-toast')];
    expect(fries?.line).toBe('Thick-cut potatoes, salted hot, with toasted bread and a dip.');
    expect(toast?.line).toBe('Roast mushrooms on thick grilled bread, with charred broccoli.');
  });

  it('leaves nothing out that lies on the plate, with one or two on the table', () => {
    const said: Record<string, RegExp> = {
      apple: /apple/, avocado: /avocado/, baguette: /bread|toast|crumb|bun|muffin|sandwich|soldiers|croque|bagel|burger|club|dog/, blueberries: /blueberr/, broccoli: /broccoli/, butter: /butter/, cabbage: /cabbage|slaw/, cheese: /chees|margherita|caprese/, chicken: /chicken/, eggs: /egg|yolk|omelette|custard|quiche|meringue|benedict|carbonara|brûlée/,
      garlic: /garlic/, grapes: /grape/, lemon: /lemon|citrus/, lime: /lime|citrus/, milk: /milk|cream|brûlée|gelato|panna cotta|custard/, mushroom: /mushroom/, onion: /onion/, orange: /orange|citrus/, peach: /peach/, pear: /pear/, pepper: /pepper/, potato: /potato|fries|frites|chips|mash|cottage|gnocchi|rösti|poutine/,
      rice: /rice|risotto|congee|paella|biryani|mochi|dango|onigiri|maki|poke|arancini|bibimbap|dosa|pudding|katsu|curry/, romaine: /romaine|caesar/, salmon: /salmon|fish|fillet/, sauce: /chili/, spinach: /spinach/, steak: /steak|beef|ribs/, strawberry: /strawberr/, tomato: /tomato|gazpacho|margherita/, watermelon: /watermelon/,
    };
    const choices = { course: 'Main', taste: 'Savoury', wild: 0 };
    for (const table of [...ids.map((a) => [a]), ...ids.flatMap((a, i) => ids.slice(i + 1).map((b) => [a, b]))]) {
      const idea = pickDish(table, choices, cookSeed(table, choices, 0), { attempt: 0 });
      if (idea.world || !idea.hero) continue;
      const { name, line } = menuWords(idea, 0);
      const plate = new Set([...Object.values(idea.hero.fills).flat(), ...idea.hero.sides]);
      for (const id of table) if (plate.has(id)) expect(`${name}. ${line}`.toLowerCase(), `${id} in ${table}`).toMatch(said[id]);
    }
  });
});
