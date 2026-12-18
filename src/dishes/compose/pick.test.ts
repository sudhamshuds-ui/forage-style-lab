import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { TRAITS } from '../../ingredients/traits';
import { BASE_FAMILY, SKEWERS } from './elements';
import { readPart } from './layout';
import { TITLE_MAX, cookSeed, pickDish, platedMeat, sweetPiece, type CookChoices } from './pick';
import { isComponent } from './components';
import { WORLD_DISHES } from './world';
import { foodAssetsOn, setFoodAssets } from '../assets/foodAssets';

// (The Blender assets are on by default now; these checks are on the coded kitchen, so they are turned off here.)
const wasOn = foodAssetsOn();
setFoodAssets(false);
beforeAll(() => setFoodAssets(false));
afterAll(() => setFoodAssets(wasOn));

const COURSES = ['Starter', 'Main', 'Dessert', 'Snack', 'Drink'];
const TASTES = ['Savoury', 'Sweet', 'Both'];
const WILD = [0, 60, 100];

const PAIRS_AND_TRIOS: string[][] = [
  ['steak', 'potato'], ['salmon', 'rice'], ['baguette', 'avocado'], ['romaine', 'eggs'], ['lime', 'sauce'],
  ['steak', 'potato', 'garlic'], ['salmon', 'rice', 'avocado'], ['baguette', 'avocado', 'tomato'], ['steak', 'romaine', 'tomato'],
  ['lime', 'garlic', 'sauce'], ['steak', 'blueberries', 'milk'], ['rice', 'baguette', 'potato'], ['strawberry', 'milk', 'blueberries'],
  ['eggs', 'tomato', 'pepper'], ['chicken', 'grapes', 'pepper'], ['potato', 'salmon', 'onion'], ['peach', 'milk', 'strawberry'],
  ['potato', 'onion', 'milk'], ['broccoli', 'cheese', 'milk'], ['steak', 'salmon', 'chicken'], ['cabbage', 'spinach', 'apple'],
  ['butter', 'pear', 'grapes'], ['watermelon', 'lime', 'mushroom'], ['orange', 'lemon', 'lime'],
];

const TABLES = [...Object.keys(TRAITS).map((id) => [id]), ...PAIRS_AND_TRIOS];

function* everyCook(): Generator<{ ids: string[]; choices: CookChoices; seed: number }> {
  for (const ids of TABLES)
    for (const course of COURSES)
      for (const taste of TASTES)
        for (const wild of WILD) {
          const choices = { course, taste, wild };
          yield { ids, choices, seed: cookSeed(ids, choices) };
        }
}

const piecesOf = (idea: ReturnType<typeof pickDish>) => [idea.big, ...idea.medium, ...idea.small].map(readPart).filter((p) => p.form !== 'herb');
/** Library pieces: components, and the pantry forms the library borrows (a pancake, toast, croutons, a mash, a lemon wheel by a glass). */
const LIBRARY = new Set(['milk:pancake', 'baguette:toast', 'baguette:cube', 'potato:mash', 'lemon:wheel']);
const isLibrary = (p: { ingredient: string; form: string }, ids: string[]) => isComponent(p.ingredient) || (!ids.includes(p.ingredient) && LIBRARY.has(`${p.ingredient}:${p.form}`));

describe('pickDish (the P0 list)', () => {
  it('never drops a table ingredient', () => {
    for (const { ids, choices, seed } of everyCook()) {
      const idea = pickDish(ids, choices, seed);
      const parts = piecesOf(idea).map((p) => p.ingredient);
      for (const id of ids) expect(parts.includes(id) || idea.blended?.includes(id), `${ids.join('+')} ${choices.course} ${choices.taste} ${choices.wild}: ${id} missing from ${idea.title}`).toBe(true);
    }
  });

  it('never invents a mash, and every course picks a legal dish type', () => {
    for (const { ids, choices, seed } of everyCook()) {
      const idea = pickDish(ids, choices, seed);
      const where = `${ids.join('+')} ${choices.course} ${choices.taste} ${choices.wild}: ${idea.title}`;
      const pieces = piecesOf(idea);
      if (!ids.includes('potato')) {
        expect(idea.layout, where).not.toBe('mash-plate');
        // (A panna cotta's set cream dome is the kit's milk mound, not a mash.)
        expect(pieces.some((p) => (p.form === 'mash' && p.ingredient !== 'milk') || (p.ingredient === 'puree' && p.form === 'mash')), where).toBe(false);
      }
      if (choices.course === 'Drink') expect(idea.layout, where).toBe('glass-drink');
      if (choices.course === 'Starter' || choices.course === 'Main') {
        expect(idea.layout, where).not.toBe('pancake-stack');
        expect(pieces.some((p) => p.form === 'pancake'), where).toBe(false);
      }
    }
  });

  it('names and captions match the plate (items A, B, H, 11)', () => {
    const captions = new Set<string>();
    for (const { ids, choices, seed } of everyCook()) {
      const idea = pickDish(ids, choices, seed);
      const where = `${ids.join('+')} ${choices.course} ${choices.taste} ${choices.wild}: ${idea.title} / ${idea.description}`;
      expect(idea.title, where).not.toMatch(/ on /i);
      expect(idea.title.split(/\s+/).length, where).toBeLessThanOrEqual(5);
      // Template names are 3 to 5 words; a real world dish keeps its own name (Salmorejo, Chawanmushi).
      if (!idea.world) expect(idea.title.split(/\s+/).length, where).toBeGreaterThanOrEqual(3);
      if (!idea.base.startsWith('leaves:') && !piecesOf(idea).some((p) => p.form === 'leaf')) expect(idea.description, where).not.toMatch(/leaves/);
      if (!ids.includes('baguette')) expect(piecesOf(idea).some((p) => p.ingredient === 'baguette' && p.form === 'cube'), where).toBe(false);
      if (choices.course === 'Main') expect(idea.layout, where).not.toBe('soup-bowl');
      if (/crouton/i.test(idea.title + idea.description)) expect(piecesOf(idea).some((p) => p.ingredient === 'baguette' && p.form === 'cube'), where).toBe(true);
      if (idea.layout === 'leaf-salad') expect(idea.base, where).toMatch(/^leaves:/);
      if (idea.layout === 'pancake-stack' && !ids.includes('sauce')) expect(['pool:maple', 'pool:honey', 'pool:caramel'], where).toContain(idea.base === 'none' ? idea.sauce : idea.base);
      captions.add(idea.description.replace(/^[^,]*/, ''));
    }
    // Captions vary (not one stamp on every plate).
    expect(captions.size).toBeGreaterThan(200);
  });

  it('keeps sweet dishes sweet below the top Wild level, and the top level deliberate (Group 1a)', () => {
    let sweetSeen = 0;
    let twists = 0;
    for (const { ids, choices, seed } of everyCook()) {
      const idea = pickDish(ids, choices, seed);
      if (!idea.sweet) continue;
      sweetSeen++;
      const where = `${ids.join('+')} ${choices.course} ${choices.taste} wild ${choices.wild}: ${idea.title} / ${idea.description} [${idea.big}; ${idea.medium}; ${idea.small}]`;
      // (R13 follow-up, item 2: a meat on a plated dessert shows as itself, cooked, beside the fruit or cheese.)
      const savoury = piecesOf(idea).filter((p) => !sweetPiece(p.ingredient, p.form) && !platedMeat(idea.layout, p, ids));
      // Never herbs, microherbs, croutons or savoury oils on a sweet dish, at any Wild level.
      expect(idea.small.some((t) => t.startsWith('herb')), where).toBe(false);
      expect((idea.components ?? []).some((c) => c.kind === 'microherb' || c.kind === 'crouton' || ['herb-oil', 'chili-oil', 'citrus-oil'].includes(c.family)), where).toBe(false);
      if (choices.wild < 70) {
        expect(savoury.map((p) => `${p.ingredient}:${p.form}`), where).toEqual([]);
        expect(idea.description, where).not.toMatch(/herb|oil|garlic chip|crouton|fried egg|lime wheel|lemon wheel/i);
      } else {
        // Unhinged may mix, but on purpose: at most one savoury piece, a single one, named as contrast.
        expect(savoury.length, where).toBeLessThanOrEqual(1);
        if (savoury.length) {
          twists++;
          expect(savoury[0].count, where).toBe(1);
          expect(idea.description, where).toMatch(/for contrast/);
        }
      }
      // An egg in a dessert is custard, a soufflé or ice cream, never a fried egg (below Unhinged).
      if (choices.course === 'Dessert' && choices.wild < 70) expect(piecesOf(idea).some((p) => p.ingredient === 'eggs'), where).toBe(false);
    }
    expect(sweetSeen).toBeGreaterThan(300);
    expect(twists).toBeGreaterThan(0);
  });

  it('plates every Main, never a salad or a soup (Group 1b)', () => {
    for (const { ids, choices, seed } of everyCook()) {
      if (choices.course !== 'Main') continue;
      const idea = pickDish(ids, choices, seed);
      expect(['leaf-salad', 'soup-bowl'], `${ids.join('+')} ${choices.taste} ${choices.wild}: ${idea.title}`).not.toContain(idea.layout);
    }
    const c = { course: 'Main', taste: 'Savoury', wild: 60 };
    const idea = pickDish(['chicken', 'potato', 'spinach'], c, cookSeed(['chicken', 'potato', 'spinach'], c));
    expect(idea.title).not.toMatch(/salad/i);
  });

  it('writes captions that never repeat a phrase, and no syrup on a savoury dish (R4 l)', () => {
    for (const { ids, choices, seed } of everyCook()) {
      const idea = pickDish(ids, choices, seed);
      const words = idea.description.toLowerCase().replace(/[^a-z\s]/g, ' ').split(/\s+/).filter(Boolean);
      const seen = new Set<string>();
      for (let i = 0; i + 2 < words.length; i++) {
        const phrase = words.slice(i, i + 3).join(' ');
        expect(seen.has(phrase), `${ids.join('+')} ${choices.course} ${choices.taste} ${choices.wild}: "${idea.description}" repeats "${phrase}"`).toBe(false);
        seen.add(phrase);
      }
      if (!idea.sweet && choices.taste === 'Savoury') expect(idea.description, `${ids.join('+')}: ${idea.description}`).not.toMatch(/syrup|caramel|honey/i);
    }
  });

  it('cooks the same table differently on another press (R4 k)', () => {
    let differ = 0;
    let total = 0;
    for (const ids of TABLES) for (const course of COURSES) {
      const choices = { course, taste: 'Savoury', wild: 0 };
      const a = pickDish(ids, choices, cookSeed(ids, choices, 0), { attempt: 0 });
      const b = pickDish(ids, choices, cookSeed(ids, choices, 1), { attempt: 1 });
      total++;
      // Another dish, other pieces or cuts, or another garnish (the arrangement always moves: new seed).
      const garnish = (i: typeof a) => (i.components ?? []).map((c) => `${c.kind}:${c.family}`).sort().join();
      if (a.title !== b.title || a.big !== b.big || a.medium.join() !== b.medium.join() || a.small.join() !== b.small.join() || a.layout !== b.layout || garnish(a) !== garnish(b)) differ++;
    }
    expect(differ / total).toBeGreaterThan(0.6);
  });

  it('renders only what is on the table, or a staple (Group 2)', () => {
    // Staples a kitchen always has: toast and pancake batter; and the library's components.
    const STAPLES = new Set(['baguette:toast', 'milk:pancake']);
    for (const { ids, choices, seed } of everyCook()) {
      const idea = pickDish(ids, choices, seed);
      const where = `${ids.join('+')} ${choices.course} ${choices.taste} ${choices.wild}: ${idea.title} [${idea.big}; ${idea.medium}; ${idea.small}]`;
      for (const p of piecesOf(idea)) {
        if (ids.includes(p.ingredient) || isComponent(p.ingredient) || STAPLES.has(`${p.ingredient}:${p.form}`)) continue;
        throw new Error(`${where}: ${p.ingredient}:${p.form} is not on the table`);
      }
    }
    // The reported cases: a drink of bread, tomato and broccoli; milk and red onion as a drink.
    const tomatoDrink = pickDish(['baguette', 'tomato', 'broccoli'], { course: 'Drink', taste: 'Savoury', wild: 60 }, 1);
    expect(tomatoDrink.base === 'drink:tomato' || tomatoDrink.blended?.includes('tomato')).toBe(true);
    expect(piecesOf(tomatoDrink).every((p) => ['baguette', 'tomato', 'broccoli'].includes(p.ingredient) || isComponent(p.ingredient))).toBe(true);
    const onionDrink = pickDish(['milk', 'onion'], { course: 'Drink', taste: 'Savoury', wild: 60 }, 1);
    expect(piecesOf(onionDrink).some((p) => p.ingredient === 'onion')).toBe(true);
    expect(piecesOf(onionDrink).some((p) => p.ingredient === 'lemon')).toBe(false);
  });

  it('never shows an avocado half or its seed', () => {
    for (const { ids, choices, seed } of everyCook()) {
      if (!ids.includes('avocado')) continue;
      const idea = pickDish(ids, choices, seed);
      for (const p of piecesOf(idea)) if (p.ingredient === 'avocado') expect(['half', 'pit', 'whole'], `${ids.join('+')} ${choices.course}: ${p.form}`).not.toContain(p.form);
    }
  });
});

describe('pickDish', () => {
  it('always cooks a dish the composer can build', () => {
    for (const { ids, choices, seed } of everyCook()) {
      const idea = pickDish(ids, choices, seed);
      const where = `${ids.join('+')} ${choices.course} ${choices.taste} ${choices.wild}`;
      expect(idea.layout, where).toBeDefined();
      for (const p of piecesOf(idea)) {
        if (isComponent(p.ingredient)) continue;
        // (A world dish may also use the shapes its looks note asks for: an apple wheel by a cider.)
        const looksShapes = idea.world ? (WORLD_DISHES.find((d) => d.id === idea.world!.id)?.looks.pieces ?? []).filter((q) => q.ingredient === p.ingredient).map((q) => q.shape) : [];
        const allowed = [...Object.values(TRAITS[p.ingredient]?.forms ?? {}).flat(), ...looksShapes, ...(isLibrary(p, ids) ? [p.form] : [])];
        expect(allowed, `${where}: ${p.ingredient}:${p.form}`).toContain(p.form);
        expect(p.count, where).toBeGreaterThan(0);
      }
      const ok = idea.base === 'none' || idea.base === 'rice' || idea.base in BASE_FAMILY;
      expect(ok, `${where}: base ${idea.base}`).toBe(true);
      expect(idea.title, where).not.toMatch(/—/);
      expect(idea.description, where).not.toMatch(/—/);
      // The title fits on one line and is a dish name, never one ingredient word (the fix list).
      expect(idea.title.length, `${where}: ${idea.title}`).toBeLessThanOrEqual(TITLE_MAX);
      if (!idea.world) expect(idea.title.trim().split(/\s+/).length, `${where}: ${idea.title}`).toBeGreaterThanOrEqual(2);
      // No word twice ("Roast roast pepper", "Potato soup with potato").
      const words = idea.title.toLowerCase().split(/\s+/).filter((w) => !['with', 'and', 'on', 'a'].includes(w));
      expect(new Set(words).size, `${where}: ${idea.title}`).toBe(words.length);
      // Every dish has at least one library component beyond a bare pool.
      // (A world dish shows what its looks note serves, which may be no library piece at all.)
      if (!idea.world) expect(idea.components?.length ?? 0, `${where}: no components`).toBeGreaterThan(0);
      // Drink is always a glass.
      if (choices.course === 'Drink') expect(idea.ware, where).toBe('glass');
    }
  });

  it('puts every table ingredient in the dish, and only table ingredients in heroes', () => {
    for (const { ids, choices, seed } of everyCook()) {
      const idea = pickDish(ids, choices, seed);
      const where = `${ids.join('+')} ${choices.course} ${choices.taste} ${choices.wild}`;
      for (const h of idea.heroes) expect(ids, where).toContain(h);
      const used = new Set(piecesOf(idea).filter((p) => !isLibrary(p, ids)).map((p) => p.ingredient));
      // In a drink, anything that cannot sit by a glass is in the glass; butter and milk go into a tart or pancakes.
      if (idea.ware === 'glass' || /^(tart|milk:pancake)/.test(idea.big)) for (const id of ids) used.add(id);
      const base = idea.base.split(':')[1] ?? idea.base;
      for (const p of piecesOf(idea)) if (p.form === 'skewer') for (const bead of SKEWERS[p.ingredient]) used.add(bead.ingredient);
      for (const id of ids) {
        const inBase =
          base === id || idea.base === id || (id === 'rice' && idea.base === 'mash:risotto') || (id === 'sauce' && idea.base.startsWith('pool:')) || (id === 'butter' && idea.base === 'pool:brown-butter') ||
          (id === 'milk' && (idea.base === 'pool:cream' || idea.base.startsWith('drink:') || idea.base.startsWith('soup:'))) ||
          (TRAITS[id]?.forms.liquid?.includes(idea.base) ?? false);
        expect(used.has(id) || inBase || !!idea.blended?.includes(id), `${where}: ${id} missing (${idea.big}; ${idea.medium}; ${idea.small}; ${idea.base})`).toBe(true);
      }
    }
  });

  it('never shows a garlic bulb, never makes the sauce a piece, keeps romaine a bed', () => {
    for (const { ids, choices, seed } of everyCook()) {
      const idea = pickDish(ids, choices, seed);
      for (const p of piecesOf(idea)) {
        if (p.ingredient === 'garlic') expect(p.form).toBe('chip');
        expect(p.ingredient).not.toBe('sauce');
        // Romaine is a leaf bed, or wilted leaves beside a main (Group 1b: a main is never a salad).
        if (p.ingredient === 'romaine') expect([p.form, idea.layout === 'leaf-salad']).toEqual(['leaf', false]);
      }
      if (idea.layout === 'leaf-salad' && ids.includes('romaine')) expect(idea.base).toBe('leaves:romaine');
    }
  });

  it('cooks the same dish from the same seed, and varies with another', () => {
    const ids = ['steak', 'potato', 'garlic'];
    const choices = { course: 'Main', taste: 'Savoury', wild: 60 };
    expect(pickDish(ids, choices, 7)).toEqual(pickDish(ids, choices, 7));
    const seen = new Set<string>();
    for (let s = 0; s < 12; s++) seen.add(JSON.stringify({ ...pickDish(ids, choices, cookSeed(ids, choices, s)), id: '', seed: 0 }));
    expect(seen.size).toBeGreaterThan(1);
  });

  it('plates the spec examples as described', () => {
    const steakFrites = pickDish(['steak', 'potato', 'garlic'], { course: 'Main', taste: 'Savoury', wild: 0 }, 1);
    // (A plated main: Steak Frites, or Bistro Steak & Mash where the looks note earns it.)
    expect(['circular-plate', 'mash-plate']).toContain(steakFrites.layout);
    if (steakFrites.layout === 'circular-plate') {
      expect(steakFrites.big).toBe('steak:steak');
      expect(steakFrites.medium[0]).toMatch(/^potato:fries\*1\d$/);
    } else expect([steakFrites.big, ...steakFrites.medium]).toContain('steak:steak');
    expect(steakFrites.small).toContain('garlic:chip*5');
    const bowl = pickDish(['salmon', 'rice', 'avocado'], { course: 'Main', taste: 'Savoury', wild: 0 }, 1);
    expect([bowl.layout, bowl.ware, bowl.base]).toEqual(['rice-bowl', 'deep', 'rice']);
    const toast = pickDish(['baguette', 'avocado', 'tomato'], { course: 'Snack', taste: 'Savoury', wild: 0 }, 1);
    expect([toast.layout, toast.big.split('*')[0]]).toEqual(['toast-board', 'baguette:toast']);
    const drink = pickDish(['strawberry', 'milk', 'blueberries'], { course: 'Drink', taste: 'Sweet', wild: 0 }, 1);
    expect([drink.layout, drink.ware, drink.base]).toEqual(['glass-drink', 'glass', 'drink:strawberry']);
    // A protein drink is a savoury glass, and says so.
    const steakDrink = pickDish(['steak'], { course: 'Drink', taste: 'Savoury', wild: 0 }, 1);
    expect([steakDrink.ware, steakDrink.base, steakDrink.title]).toEqual(['glass', 'drink:consomme', 'Clear golden consommé']);
  });

  it('cooks one apple into a dish for each course (the fix list, P1)', () => {
    for (const wild of [0, 60, 100]) {
      const tart = pickDish(['apple'], { course: 'Dessert', taste: 'Sweet', wild }, 3);
      const library = (tart.components ?? []).filter((c) => c.part);
      expect(['tart', 'plated-dessert', 'dessert-bowl', 'pancake-stack'], tart.title).toContain(tart.layout);
      expect(library.length + (/^(tart|milk:pancake)/.test(tart.big) ? 1 : 0), tart.title).toBeGreaterThanOrEqual(2);
      expect(tart.base).not.toBe('pool:berry-sauce');
      const juice = pickDish(['apple'], { course: 'Drink', taste: 'Sweet', wild }, 3);
      expect([juice.ware, juice.base, juice.big.split(':')[0]]).toEqual(['glass', 'drink:apple', 'apple']);
    }
    const classic = pickDish(['apple'], { course: 'Dessert', taste: 'Sweet', wild: 0 }, 3);
    // (A real apple tart from the world library, or the template's.)
    expect(classic.layout).toBe('tart');
    expect(classic.title).toMatch(/apple/i);
    const main = pickDish(['apple'], { course: 'Main', taste: 'Savoury', wild: 0 }, 3);
    expect(main.layout).not.toBe(classic.layout);
  });

  it('makes Wild visible: Wild 0 and 100 differ for the same table', () => {
    // A different dish: another real dish (its name), or another plating.
    const sig = (i: ReturnType<typeof pickDish>) => JSON.stringify([i.title, i.layout, i.ware, i.big, (i.components ?? []).map((c) => c.kind).sort(), i.medium.map((m) => readPart(m).form)]);
    let same = 0;
    for (const ids of TABLES) for (const course of COURSES) {
      const a = pickDish(ids, { course, taste: 'Savoury', wild: 0 }, cookSeed(ids, { course, taste: 'Savoury', wild: 0 }));
      const b = pickDish(ids, { course, taste: 'Savoury', wild: 100 }, cookSeed(ids, { course, taste: 'Savoury', wild: 100 }));
      if (sig(a) === sig(b)) same++;
    }
    expect(same).toBe(0);
  });

  it('never puts the berry sauce on every fruit dish', () => {
    const lemon = pickDish(['lemon'], { course: 'Starter', taste: 'Sweet', wild: 0 }, 1);
    const apple = pickDish(['apple'], { course: 'Drink', taste: 'Sweet', wild: 100 }, 1);
    const pepperLime = pickDish(['lime', 'pepper'], { course: 'Dessert', taste: 'Both', wild: 100 }, 1);
    for (const idea of [lemon, apple, pepperLime]) expect(idea.base, idea.title).not.toBe('pool:berry-sauce');
    expect(lemon.title).not.toBe('Lemon');
    expect(lemon.base).toBe('pool:citrus-oil');
  });

  it('cuts pepper and chicken properly (the fix list, P2)', () => {
    for (const { ids, choices, seed } of everyCook()) {
      const idea = pickDish(ids, choices, seed);
      const pieces = piecesOf(idea);
      for (const p of pieces) {
        expect(`${p.ingredient}:${p.form}`).not.toBe('pepper:whole');
        // (Cubes in a soup, or in a curry's gravy: R10 Group 3's meat rule.)
        if (p.ingredient === 'chicken' && p.form === 'cube') expect(idea.layout === 'soup-bowl' || idea.base.startsWith('soup:'), idea.title).toBe(true);
      }
      // (An Unhinged sweet dish's single savoury piece is the deliberate exception.)
      for (const p of pieces.filter((q) => q.ingredient === 'pepper' && idea.ware !== 'glass' && !idea.sweet)) expect(p.count, `${idea.title}`).toBeGreaterThanOrEqual(2);
    }
    const bowl = pickDish(['chicken', 'rice'], { course: 'Main', taste: 'Savoury', wild: 0 }, 1);
    // (Sliced, or a drumstick when the world dish's looks note says so: never cubes on a plate.)
    expect(['chicken:slice', 'chicken:drumstick']).toContain(bowl.big);
  });
});
