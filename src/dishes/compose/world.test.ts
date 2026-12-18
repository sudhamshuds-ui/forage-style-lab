import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { REGISTRY } from '../../ingredients/registry';
import { TRAITS } from '../../ingredients/traits';
import { DEFAULT_CHOICES } from '../../kitchen/panel';
import { LAYOUTS } from './layouts';
import { readPart } from './layout';
import { cookSeed, pickDish, type CookChoices } from './pick';
import { VESSEL_LAYOUTS, WORLD_DISHES, claimNeeds, renderable } from './world';
import { BASE_FAMILY, makeElement } from './elements';
import { seededRandom } from '../../ingredients/forms/kit/random';
import { foodAssetsOn, setFoodAssets } from '../assets/foodAssets';

// (The Blender assets are on by default now; these checks are on the coded kitchen, so they are turned off here.)
const wasOn = foodAssetsOn();
setFoodAssets(false);
beforeAll(() => setFoodAssets(false));
afterAll(() => setFoodAssets(wasOn));

/** The world dish library's acceptance checks (world-dishes-brief.md, section 6). */
const cook = (ids: string[], choices: CookChoices, attempt = 0) => pickDish(ids, choices, cookSeed(ids, choices, attempt));
const pieces = (idea: ReturnType<typeof pickDish>) => [idea.big, ...idea.medium, ...idea.small].map(readPart);

describe('world dish library', () => {
  it('every named dish earns its name, across random tables (R7)', () => {
    // Every dish name the cook gives: a world dish shows what its looks note's minimum to claim the
    // name asks for, every piece the note needs is on the table, and no table ingredient is left
    // without a place in it; a template never borrows a world dish's name. Every table ingredient
    // ends in the dish (a piece or cooked into the base), whatever the name.
    const ids = REGISTRY.filter((entry) => !entry.shelved).map((entry) => entry.spec.id);
    const random = seededRandom(0x7e57);
    const pick = <T,>(list: T[]) => list[Math.floor(random() * list.length)];
    // A world dish's own name without its cuisine word ("Caprese" in "Italian Caprese").
    const CUISINE = /^(italian|french|spanish|greek|indian|mexican|japanese|korean|thai|vietnamese|chinese|turkish|lebanese|persian|moroccan|egyptian|american|british|irish|german|austrian|swiss|polish|russian|georgian|peruvian|brazilian|nordic|hawaiian|andalusian|cordoban|sicilian|catalan|basque|tuscan|roman|neapolitan|punjabi|mumbai|bengali|south|north|east|west)\s+/i;
    const cores = WORLD_DISHES.map((d) => d.name.replace(CUISINE, '').toLowerCase()).filter((core) => core.split(/\s+/).some((w) => w.length > 3 && !ids.includes(w) && !/^(soup|salad|toast|bowl|rice|cream|tart|cake|juice|drink|plate|with|roast|grilled|seared|fried|baked|fresh|sweet|spicy|smoothie|lemonade|sauce|eggs|tomato|cheese|salmon|steak|chicken)s?$/.test(w)));
    const named: Record<string, number> = {};
    const problems: string[] = [];
    for (let n = 0; n < 700; n++) {
      const size = 1 + Math.floor(random() * 3);
      const table: string[] = [];
      while (table.length < size) {
        const id = pick(ids);
        if (!table.includes(id)) table.push(id);
      }
      const choices = { course: pick(['Starter', 'Main', 'Dessert', 'Snack', 'Drink']), taste: pick(['Savoury', 'Sweet', 'Both']), wild: pick([0, 30, 60, 100]) };
      const idea = cook(table, choices, Math.floor(random() * 3));
      const label = `${table.join(' + ')} (${choices.course}, ${choices.taste}, ${choices.wild}): ${idea.title}`;
      const shown = new Set([...pieces(idea).map((p) => p.ingredient), ...(idea.blended ?? [])]);
      for (const id of table) if (!shown.has(id)) problems.push(`${label}: dropped ${id}`);
      const dish = idea.world && WORLD_DISHES.find((d) => d.id === idea.world!.id);
      if (dish) {
        named[dish.id] = (named[dish.id] ?? 0) + 1;
        for (const need of dish.looks.claim ?? []) {
          const { ids: want, anyOf } = claimNeeds(need);
          const ok = !want.length || (anyOf ? want.some((id) => table.includes(id)) : want.every((id) => table.includes(id)));
          if (!ok) problems.push(`${label}: claim "${need}" needs ${want.join(', ')}`);
        }
        for (const p of dish.looks.pieces) if (p.required !== false && !table.includes(p.ingredient)) problems.push(`${label}: needs ${p.ingredient}`);
        const place = new Set([...dish.heroes, ...dish.coreIngredients, ...dish.looks.pieces.map((p) => p.ingredient), ...(dish.looks.base?.from ? [dish.looks.base.from] : [])]);
        for (const id of table) if (!place.has(id)) problems.push(`${label}: ${id} has no place in it`);
      } else {
        const title = idea.title.toLowerCase();
        const borrowed = cores.find((core) => title.includes(core));
        if (borrowed) problems.push(`${label}: a template titled with the world dish name "${borrowed}"`);
      }
    }
    expect(problems.slice(0, 20), problems.slice(0, 20).join('\n')).toEqual([]);
    // (Enough world dishes were named for this to mean something.)
    expect(Object.keys(named).length).toBeGreaterThan(25);
  });

  it('has clean data: short one-line names, no dashes, known ingredients and layouts (6.1)', () => {
    const pantry = new Set(REGISTRY.map((entry) => entry.spec.id));
    const layouts = new Set<string>(LAYOUTS.map((l) => l.id));
    for (const dish of WORLD_DISHES) {
      expect(dish.name.length, dish.name).toBeLessThanOrEqual(32);
      expect(dish.name + dish.blurb, dish.id).not.toMatch(/[—–]/);
      expect(['starter', 'main', 'dessert', 'snack', 'drink']).toContain(dish.course);
      expect(['savoury', 'sweet', 'both']).toContain(dish.taste);
      for (const id of [...dish.heroes, ...dish.coreIngredients]) expect(pantry.has(id), `${dish.id}: ${id}`).toBe(true);
      expect(layouts.has(dish.layout), `${dish.id}: ${dish.layout}`).toBe(true);
    }
  });

  it('cooks every pantry ingredient alone into a named dish (6.2)', () => {
    // A world dish wherever the library has one this table may legally be (the user's rules win: a
    // Main is never a salad, so apple alone as a savoury Main is a template dish); never a bare name.
    let world = 0;
    for (const id of Object.keys(TRAITS)) {
      const idea = cook([id], DEFAULT_CHOICES);
      if (idea.world) world++;
      expect(idea.title.toLowerCase(), id).not.toBe(id);
      expect(idea.title.split(/\s+/).length, idea.title).toBeGreaterThanOrEqual(idea.world ? 1 : 3);
    }
    // (Fewer since the looks notes: a dish the renderer cannot paint as it looks is refused, and a
    // single ingredient rarely shows everything a dish's minimum to claim its name asks for.)
    // (R7: and a dish names only what the table brings, every piece its note needs included.)
    expect(world).toBeGreaterThanOrEqual(4);
  });

  it('matches the key combinations (6.3)', () => {
    expect(cook(['watermelon', 'cheese'], { course: 'Starter', taste: 'Both', wild: 0 }).title).toBe('Gibna wa Bateeikh');
    // (At Classic the brief's scoring prefers the Italian omelette; the Persian dish leads at Unhinged.)
    // (Nargesi Esfenaj needs the onion its note shows: spinach and eggs alone cook a template, R7.)
    // (The hand-authored note's minimum to claim the name: smashed avocado, tomato and lime.)
    const guac = cook(['avocado', 'tomato', 'lime'], { course: 'Starter', taste: 'Savoury', wild: 0 });
    expect(guac.title).toBe('Mexican Guacamole');
    expect(pieces(guac).some((p) => p.ingredient === 'avocado' && ['half', 'pit'].includes(p.form))).toBe(false);
    // Tomato and bread: Salmorejo ties for first (with two toasts); a step out reaches it within a few
    // presses, a soup in the deep bowl with the table's bread in it (bread only when chosen, rule A).
    const soups = [0, 1, 2, 3, 4, 5].map((n) => cook(['tomato', 'baguette', 'eggs'], { course: 'Starter', taste: 'Savoury', wild: 50 }, n));
    // (The note's minimum to claim the name includes its egg garnish.)
    const tomatoBread = soups.find((idea) => idea.layout === 'soup-bowl')!;
    expect(tomatoBread?.title).toBe('Cordoban Salmorejo');
    expect(pieces(tomatoBread).some((p) => p.ingredient === 'baguette')).toBe(true);
    // (The note's stack has a melting butter pat on top: butter on the table, R7.)
    const pancakes = cook(['blueberries', 'milk', 'butter'], { course: 'Dessert', taste: 'Sweet', wild: 0 });
    expect([pancakes.title, pancakes.layout]).toEqual(['Blueberry Pancakes', 'pancake-stack']);
    expect(pancakes.sauce).not.toBe('pool:berry-sauce');
    const cider = cook(['apple'], { course: 'Drink', taste: 'Sweet', wild: 0 });
    expect([cider.title, cider.ware]).toEqual(['Spiced Apple Cider', 'glass']);
  });

  it('lets Wild choose another dish (6.4)', () => {
    for (const ids of [['watermelon', 'salmon', 'onion'], ['chicken', 'rice']]) {
      const a = cook(ids, { course: 'Main', taste: 'Savoury', wild: 0 });
      const b = cook(ids, { course: 'Main', taste: 'Savoury', wild: 100 });
      expect(a.title, ids.join('+')).not.toBe(b.title);
    }
  });

  it('keeps every table ingredient, whatever the dish (2.3)', () => {
    const ids = Object.keys(TRAITS);
    let seen = 0;
    for (let i = 0; i < 400; i++) {
      const table = [ids[(i * 7) % ids.length], ids[(i * 13 + 5) % ids.length], ids[(i * 29 + 11) % ids.length]].filter((id, k, all) => all.indexOf(id) === k);
      const choices = { course: ['Starter', 'Main', 'Dessert', 'Snack', 'Drink'][i % 5], taste: ['Savoury', 'Sweet', 'Both'][i % 3], wild: [0, 40, 100][i % 3] };
      const idea = cook(table, choices);
      if (idea.world) seen++;
      const used = new Set(pieces(idea).map((p) => p.ingredient));
      for (const id of table) expect(used.has(id) || idea.blended?.includes(id), `${table} ${JSON.stringify(choices)}: ${idea.title} lost ${id}`).toBe(true);
    }
    // (R7: a world dish only where every table ingredient has its place in it, so fewer.)
    expect(seen).toBeGreaterThan(0);
  });

  it('renders every choosable world dish as its looks note says (Group 1c)', () => {
    const failing: string[] = [];
    let checked = 0;
    for (const dish of WORLD_DISHES.filter(renderable)) {
      const table = dish.heroes.filter((id) => TRAITS[id]);
      const choices = { course: cap(dish.course), taste: cap(dish.taste), wild: 0 };
      const idea = pickDish(table, choices, cookSeed(table, choices), { world: dish.id });
      checked++;
      const looks = dish.looks;
      const problems: string[] = [];
      if (!VESSEL_LAYOUTS[looks.vessel].includes(idea.layout!)) problems.push(`vessel ${looks.vessel} but layout ${idea.layout}`);
      if (looks.base) {
        const family = idea.baseFamily ?? BASE_FAMILY[idea.base];
        if (family !== looks.base.family) problems.push(`base ${looks.base.family} but ${family}`);
        if (idea.base === 'none' && idea.ware !== 'deep') problems.push(`base ${looks.base.texture} but none painted`);
      }
      const shown = pieces(idea);
      for (const want of looks.pieces) {
        if (!table.includes(want.ingredient) || idea.blended?.includes(want.ingredient)) continue;
        // (R10 Group 3, the composer's meat rule: a whole drumstick only when it is the dish; on rice or
        // in a gravy the note's drumstick is sliced or cubed. A layer cut stands for the note's shape.)
        const cut: Record<string, string[]> = { 'chicken:drumstick': ['slice', 'cube', 'torn'], 'steak:steak': ['cube'], 'tomato:wedge': ['halfmoon'], 'tomato:wheel': ['halfmoon'], 'broccoli:half': ['crumb'], 'onion:wheel': ['ring'], 'cheese:wedge': ['shaving'], 'apple:wedge': ['slice'], 'pear:wedge': ['slice'] };
        const ok = [want.shape, ...(cut[`${want.ingredient}:${want.shape}`] ?? [])];
        if (!shown.some((p) => p.ingredient === want.ingredient && ok.includes(p.form))) problems.push(`${want.ingredient} ${want.shape} but ${shown.filter((p) => p.ingredient === want.ingredient).map((p) => p.form).join('/') || 'none'}`);
      }
      for (const word of looks.never) if (shown.some((p) => p.ingredient === word)) problems.push(`shows ${word}`);
      if (problems.length) failing.push(`${dish.id}: ${problems.join('; ')}`);
    }
    expect(checked).toBeGreaterThan(150);
    expect(failing, failing.join('\n')).toEqual([]);
  });

  it('can build every piece shape a looks note asks for', () => {
    const shapes = new Set(WORLD_DISHES.filter(renderable).flatMap((d) => d.looks.pieces.map((p) => `${p.ingredient}:${p.shape}`)));
    for (const key of shapes) {
      const [ingredient, form] = key.split(':');
      expect(() => makeElement({ ingredient, form, count: 1 } as never, seededRandom(1), 1), key).not.toThrow();
    }
  }, 120000);

  it('refuses the dishes the renderer cannot paint (honest names)', () => {
    for (const id of ['adjaruli-khachapuri', 'austrian-kaiserschmarrn', 'creme-brulee']) expect(renderable(WORLD_DISHES.find((d) => d.id === id)!), id).toBe(false);
    for (const id of ['palak-paneer', 'persian-doogh']) expect(renderable(WORLD_DISHES.find((d) => d.id === id)!), id).toBe(true);
    const palak = pickDish(['spinach', 'cheese'], { course: 'Main', taste: 'Savoury', wild: 0 }, 1, { world: 'palak-paneer' });
    expect(palak.baseFamily).toBe('green-gravy');
    expect(pieces(palak).some((p) => p.ingredient === 'cheese' && p.form === 'cube')).toBe(true);
    const doogh = pickDish(['milk', 'lemon'], { course: 'Drink', taste: 'Savoury', wild: 0 }, 1, { world: 'persian-doogh' });
    expect(doogh.description).not.toMatch(/vanilla|milkshake/i);
  });
});

function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
