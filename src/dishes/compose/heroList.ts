import { FLESH_SKIN } from '../../shading/effects/skinTexture';
import { GLAZES } from './heroLooks';
import type { HeroSpec } from './heroes';

const FRUITS = 'strawberry blueberries apple pear peach orange grapes lemon lime watermelon';
/** Whether the table has any (or `n`) of these. */
const has = (ids: string[], list: string, n = 1) => list.split(' ').filter((id) => ids.includes(id)).length >= n;

/** A fruit that only colours the shell is named by itself. */
const OF_ITSELF: Record<string, string> = { strawberry: 'strawberry', blueberries: 'blueberry', apple: 'apple', pear: 'pear', peach: 'peach', orange: 'orange', grapes: 'grape', lemon: 'lemon', lime: 'lime', watermelon: 'watermelon' };

/** Toast shown in section: a golden crust round a pale crumb, so each slice reads against its filling. */
const TOASTED: HeroSpec['looks'] = { breadCut: { family: 'crumb', skin: { ...FLESH_SKIN, pale: '#fff6de', green: '#eab264', seared: 0.15 } } };

/** Every hero dish, in the asset list's groups. What the fields mean: heroes.ts. */
export const HEROES: HeroSpec[] = [
  // ---- H1 ----
  {
    id: 'burger', group: 1, name: 'burger', say: 'Stacked in a toasted, seeded bun with {}.', into: 'the bun', courses: 'main snack', tables: 167, ware: 'plate', carrier: 'baguette', min: 2, variants: 3,
    slots: [
      { name: 'patty', from: 'steak chicken salmon mushroom', need: true, max: 2, fill: 'tint', words: { steak: 'a seared steak patty', chicken: 'a crisp crumbed chicken patty', salmon: 'a flaky seared salmon patty', mushroom: 'a roast portobello mushroom' } },
      { name: 'cheese', from: 'cheese', cut: { cheese: 'sheet' } },
      { name: 'leaf', from: 'romaine spinach cabbage', cut: { romaine: 'frill', spinach: 'frill', cabbage: 'frill' } },
      { name: 'tomato', from: 'tomato' },
      { name: 'onion', from: 'onion' },
      { name: 'extra', from: 'avocado eggs pepper', max: 2 },
      { name: 'side', from: 'potato', fill: 'tint', words: { potato: 'golden fries' } },
    ],
    layers: { order: ['leaf', '~beef', '~crumbed', '~cap', '~fish', 'cheese', '~beef2', '~crumbed2', '~cap2', '~fish2', 'tomato', 'onion', 'extra', '~top'], foot: [9.4, 9.4] },
    when: { beef: 'steak', crumbed: 'chicken', cap: 'mushroom', fish: 'salmon', fries: 'potato' },
  },
  {
    id: 'eggs-benedict', group: 1, name: 'eggs Benedict', short: 'Benedict', say: 'Poached eggs on toasted muffins under hollandaise, with {}.', into: 'the muffins', courses: 'main snack', tables: 74, ware: 'plate', carrier: 'baguette', variants: 3, herbs: 9,
    slots: [
      { name: 'egg', from: 'eggs', need: true, fill: 'tint', words: { eggs: 'runny yolks of egg' } },
      { name: 'layer', from: 'salmon chicken steak spinach mushroom tomato avocado', max: 2, cut: { salmon: 'ribbon', mushroom: 'slice', spinach: 'frill' } },
      { name: 'sauce', from: 'butter milk', fill: 'tint' },
    ],
    layers: { order: ['layer', '~egg'], foot: [7.2, 7.2] },
    pours: [{ role: 'hollandaise', kind: 'over', form: 'dome', over: '~egg', far: 3.4 }],
  },
  {
    id: 'cake-slice', group: 1, name: 'cake slice', say: 'A tall slice of layered sponge with {}.', courses: 'dessert snack', tables: 215, sweet: true, ware: 'plate', carrier: 'baguette butter milk eggs', variants: 3,
    holds: { spinach: true, potato: true, broccoli: true, cabbage: true, romaine: true }, holdsIn: 'sponge',
    slots: [
      { name: 'fruit', from: 'fruit', max: 2, strew: true, n: 8, scale: 1.15, tint: 'jam swirlCake', sweet: { tomato: 'tomato jam', pepper: 'sweet pepper jam', onion: 'sweet onion jam', avocado: 'avocado cream' } },
      { name: 'cheese', from: 'cheese', fill: 'tint' },
      { name: 'cream', from: 'milk', fill: 'tint', words: { milk: 'whipped milk cream' } },
    ],
    also: (ids) => ids.includes('cheese') || (has(ids, FRUITS) && has(ids, 'butter milk eggs baguette')),
    only: { cheese: ['v02', 'v03'], '': ['v01'] },
    as: { cheese: { name: 'cheesecake', say: 'A tall slice of baked cheesecake, rippled with {}.' } },
    into: 'the sponge',
    pours: [{ role: 'jam', kind: 'drape', over: 'pour', reach: 1.7, deep: 2.4, lobes: 7, t: 0.17, in: ['v01', 'v02'] }],
    stack: ['^jam', 'fruit'],
  },
  // ---- H2 ----
  {
    id: 'burrito-cut', group: 2, name: 'burrito', say: 'Rolled, toasted and cut to show {}.', into: 'the tortilla', courses: 'main snack', tables: 410, share: { main: 0.9, snack: 0.85 }, ware: 'plate', carrier: 'baguette', min: 2, variants: 2, herbs: 5,
    slots: [
      { name: 'protein', from: 'steak chicken salmon eggs mushroom', max: 2, into: true, scale: 1.15, dense: 1.35, body: 'grains' },
      { name: 'rice', from: 'rice', join: 'protein', words: { rice: 'fluffy rice' } },
      { name: 'leaf', from: 'spinach romaine cabbage', join: 'protein' },
      { name: 'tomato', from: 'tomato', join: 'protein' },
      { name: 'cheese', from: 'cheese', join: 'protein' },
      { name: 'extra', from: 'avocado pepper onion potato broccoli', max: 2, join: 'protein' },
    ],
  },
  {
    id: 'croissant', group: 2, name: 'croissant', say: 'A flaky, golden croissant with {}.', into: 'the layered dough', courses: 'snack dessert', tables: 111, sweet: 'either', ware: 'plate', carrier: 'butter baguette', variants: 3, herbs: 0,
    slots: [
      { name: 'filling', from: 'cheese eggs spinach mushroom tomato chicken salmon steak', max: 2, cut: { cheese: 'sheet', salmon: 'ribbon', eggs: 'mass', steak: 'mass', chicken: 'mass', mushroom: 'mass', spinach: 'frill' } },
      { name: 'fruit', from: 'fruit', max: 2, fill: 'fan' },
      { name: 'cream', from: 'milk', fill: 'tint', words: { milk: 'sweet milk custard' } },
    ],
    also: (ids) => has(ids, 'butter baguette'),
    only: { filling: ['v01'], '': ['v02', 'v03'] },
    as: { filling: { name: 'croissant', say: 'A flaky croissant, split and filled with {}.' }, fruit: { name: 'danish', say: 'Flaky laminated pastry with custard and {}.' } },
    layers: { order: ['filling', '~top'], foot: [4.6, 4.4] },
    pours: [{ role: 'icing', kind: 'zigzag', over: 'icing', turns: 3, t: 0.1, in: ['v02', 'v03'] }],
    stack: ['fruit', '^icing'],
  },
  {
    id: 'stuffed-vegetable', group: 2, name: 'stuffed vegetable', say: 'Roast vegetables, hollowed and heaped with {}.', courses: 'main starter', tables: 145, ware: 'plate', variants: 3, min: 2,
    slots: [
      { name: 'shell', from: 'pepper tomato mushroom', need: true, fill: 'tint', words: { pepper: 'sweet roast pepper', tomato: 'roast tomato', mushroom: 'portobello mushroom' } },
      { name: 'filling', from: 'steak chicken salmon mushroom rice potato eggs broccoli spinach cabbage onion garlic tomato avocado', max: 2, fill: 'heap', tint: 'core', cut: { rice: 'tint', chicken: 'torn', salmon: 'flake' }, words: { rice: 'fluffy rice' } },
      { name: 'stuffing', from: 'steak chicken salmon mushroom rice potato eggs broccoli spinach cabbage onion garlic tomato avocado', again: true, max: 3, into: true, dense: 1.4, body: 'grains' },
      { name: 'crust', from: 'cheese baguette', again: true, strew: true, n: 12 },
      { name: 'top', from: 'cheese baguette', fill: 'tint', words: { cheese: 'melted cheese', baguette: 'toasted bread crumbs' } },
    ],
    only: { pepper: ['v01'], tomato: ['v02'], mushroom: ['v03'] },
    as: { pepper: { name: 'stuffed peppers', say: 'Pepper halves, heaped with {}.' }, tomato: { name: 'stuffed tomatoes', say: 'Hollowed tomatoes, heaped with {}.' }, mushroom: { name: 'stuffed mushrooms', say: 'Portobello caps, heaped with {}.' } },
    also: (ids) => ids.length >= 2,
    when: { melt: 'cheese', crumbs: 'baguette' },
  },
  // ---- H3 ----
  {
    id: 'traybake', group: 3, name: 'traybake', say: 'Roasted together on a hot tray: {}.', courses: 'main', tables: 767, share: { main: 0.72 }, ware: 'own', min: 1, variants: 3, herbs: 10,
    slots: [
      { name: 'bed', from: 'potato pepper onion tomato broccoli mushroom cabbage avocado garlic spinach romaine salmon baguette chicken steak apple pear peach grapes orange', need: true, max: 3, mass: 'square', scale: 2.1, dense: 1.25, words: { baguette: 'toasted bread', salmon: 'roast salmon pieces', potato: 'roast potato', onion: 'roast red onion', tomato: 'blistered tomato', broccoli: 'charred broccoli', pepper: 'roast pepper', mushroom: 'roast mushroom' } },
      { name: 'star', from: 'chicken steak eggs', cut: { chicken: 'drumstick' }, sink: 0.7 },
      { name: 'citrus', from: 'lemon lime orange', max: 2, sink: 0.15 },
      { name: 'top', from: 'cheese', strew: true, n: 26, scale: 1.2 },
    ],
    also: (ids) => ids.filter((id) => !['rice', 'butter', 'milk', 'sauce', 'herb'].includes(id)).length >= 2,
  },
  {
    id: 'pancake-stack', group: 3, name: 'pancake stack', say: 'Fat golden pancakes under syrup, with {}.', into: 'the batter', courses: 'snack dessert', tables: 152, sweet: 'either', ware: 'plate', variants: 2, herbs: 0,
    holds: { potato: true, broccoli: true, avocado: true, tomato: true, pepper: true, cabbage: true }, holdsIn: 'pancake',
    slots: [
      { name: 'cream', from: 'milk', sink: 0.2 },
      { name: 'fruit', from: 'fruit', max: 2, fill: 'ring', scale: 0.95, sink: 0.35 },
      { name: 'savoury', from: 'chicken steak salmon cheese spinach', max: 2, cut: { salmon: 'ribbon', cheese: 'sheet', spinach: 'frill' } },
      { name: 'butter', from: 'butter', fill: 'tint', words: { butter: 'a melting pat of butter' } },
    ],
    also: (ids) => has(ids, 'milk eggs'),
    pours: [{ role: 'syrup', kind: 'over', form: 'stack', over: 'pour' }],
    stack: ['^syrup', 'savoury', 'cream', 'fruit', '~pat'],
    when: { butterPat: 'butter' },
  },
  {
    id: 'fruit-tart', group: 3, name: 'fruit tart', say: 'A crisp fluted tart of {}.', into: 'the custard and pastry', courses: 'dessert snack', tables: 599, sweet: true, ware: 'plate', variants: 4,
    holds: { avocado: true, spinach: true, potato: true, tomato: 'a layer of tomato jam', pepper: 'a layer of sweet pepper jam', onion: 'a layer of sweet onion jam' }, holdsIn: 'custard',
    slots: [
      { name: 'fruit', from: 'fruit', need: true, max: 3, fill: 'ring', tint: 'glaze' },
      { name: 'fruit2', from: 'fruit', again: true, max: 3, fill: 'ring' },
      { name: 'middle', from: 'fruit', again: true, max: 3, fill: 'heap', n: 3 },
      { name: 'row', from: 'fruit', again: true, max: 3, fill: 'fan', n: 9 },
      { name: 'heap', from: 'fruit', again: true, max: 3, fill: 'heap' },
      { name: 'cheese', from: 'cheese', fill: 'tint', words: { cheese: 'sweet cheese' } },
      { name: 'cream', from: 'milk' },
    ],
  },
  // ---- H4 ----
  {
    id: 'taco', group: 4, name: 'tacos', say: 'Folded shells full of {}.', into: 'the shells', courses: 'main snack', tables: 256, ware: 'board', carrier: 'baguette', min: 2, variants: 4, herbs: 9,
    slots: [
      { name: 'filling', from: 'steak chicken salmon mushroom potato eggs pepper broccoli cabbage', need: true, max: 2, into: true, scale: 1.05, dense: 1.25 },
      { name: 'topping', from: 'tomato onion avocado cheese spinach romaine pepper cabbage', need: true, max: 2, join: 'filling' },
    ],
  },
  {
    id: 'sandwich', group: 4, name: 'sandwich', say: 'Toasted bread, cut to show {}.', into: 'the sandwich', courses: 'main snack starter', tables: 607, ware: 'board', carrier: 'baguette', variants: 4, cut: ['v01', 'v02', 'v03', 'v04'], herbs: 0,
    slots: [
      { name: 'filling', from: 'steak chicken salmon eggs mushroom avocado tomato pepper onion', max: 2, cut: { salmon: 'ribbon', onion: 'mass', mushroom: 'mass', eggs: 'mass', chicken: 'mass', steak: 'mass' } },
      { name: 'cheese', from: 'cheese', cut: { cheese: 'sheet' } },
      { name: 'leaf', from: 'spinach romaine cabbage', cut: { romaine: 'frillsquare', spinach: 'frillsquare', cabbage: 'frillsquare' } },
      { name: 'upper', from: 'tomato avocado onion pepper mushroom steak chicken salmon eggs', again: true, cut: { salmon: 'ribbon', onion: 'mass', mushroom: 'mass', eggs: 'mass', chicken: 'mass', steak: 'mass' } },
    ],
    also: (ids) => has(ids, 'steak chicken salmon eggs mushroom avocado tomato pepper onion cheese'),
    layers: { order: ['leaf', 'filling', 'cheese', '~mid', 'upper', '~top', '~bars'], foot: [9.0, 9.0], square: true, turn: 45, thick: 1.45 },
    looks: TOASTED,
  },
  {
    id: 'waffle', group: 4, name: 'waffle', say: 'A crisp, deep-welled waffle with {}.', into: 'the batter', courses: 'snack dessert', tables: 140, sweet: 'either', ware: 'plate', variants: 4, herbs: 0,
    slots: [
      { name: 'fruit', from: 'fruit', max: 2, fill: 'heap' },
      { name: 'savoury', from: 'chicken cheese', max: 2, cut: { cheese: 'slice', chicken: 'drumstick' } },
      { name: 'butter', from: 'butter', fill: 'tint', words: { butter: 'a melting pat of butter' } },
      { name: 'cream', from: 'milk' },
    ],
    also: (ids) => has(ids, 'milk eggs butter') && (has(ids, FRUITS) || has(ids, 'chicken cheese')),
    when: { butterPat: 'butter' },
    ghost: { syrup: ['v01', 'v02'] },
    pours: [{ role: 'syrup', kind: 'over', form: 'stack', over: 'pour', under: true, down: 0.6, thick: 0.75, tight: 1.9, wells: [-0.11, 6.7], in: ['v01', 'v02'] }],
    only: { '': ['v01', 'v02', 'v03'] },
  },
  // ---- H5 ----
  {
    id: 'sundae', group: 5, name: 'sundae', say: 'Scooped high with sauce running down: {}.', into: 'the ice cream', courses: 'dessert', tables: 37, sweet: true, ware: 'plate', tall: true, variants: 3, min: 2,
    slots: [
      { name: 'scoop', from: 'milk', need: true, fill: 'tint', words: { milk: 'sweet milk ice cream' } },
      { name: 'fruit', from: 'fruit', max: 2, strew: true, n: 5, scale: 1.2, tint: 'sauce scoop2', sweet: { tomato: 'tomato jam', pepper: 'sweet pepper jam', onion: 'sweet onion jam', avocado: 'avocado ice cream', mushroom: 'mushroom caramel' } },
      { name: 'sauce', from: 'butter', fill: 'tint', tint: 'sauce', words: { butter: 'butter caramel' } },
    ],
    looks: { sauce: { family: 'caramel' } },
    pours: [{ role: 'sauce', kind: 'over', form: 'scoop', over: 'pour', far: 2.5, least: 1.7, down: 1.25, thick: 1.15 }],
    // (No nut crumbs: beside the sauce they read as its crumbs.)
    hide: { biscuit: true },
    stack: ['^sauce', 'fruit'],
  },
  {
    id: 'parfait', group: 5, name: 'parfait', say: 'Layered in a glass: {}.', into: 'the cream', courses: 'dessert snack', tables: 32, sweet: true, ware: 'plate', tall: true, variants: 2, min: 2,
    slots: [
      { name: 'cream', from: 'milk', need: true, fill: 'tint', words: { milk: 'whipped milk cream' } },
      { name: 'band', from: 'fruit', need: true, max: 2, into: true, scale: 0.95, dense: 1.1, tint: 'fruitFill' },
      { name: 'fruit', from: 'fruit', again: true, max: 2, strew: true, n: 8, scale: 1.2 },
      { name: 'crumb', from: 'baguette butter', fill: 'tint', words: { baguette: 'toasted bread crumbs', butter: 'a butter crumble' } },
    ],
    when: { biscuit: 'crumb', cream2: '!crumb' },
    pours: [{ role: 'honey', kind: 'over', form: 'scoop', over: 'pour', far: 1.8 }],
    stack: ['^honey', 'fruit'],
  },
  {
    id: 'baked-fruit', group: 5, name: 'baked fruit', say: 'Baked soft in its own caramel: {}.', into: 'the filling', courses: 'dessert', tables: 292, sweet: true, ware: 'plate', carrier: 'baguette', variants: 4,
    slots: [
      { name: 'fruit', from: 'apple pear peach orange', need: true, fill: 'tint', words: { apple: 'whole apple', pear: 'whole pears', peach: 'peach halves', orange: 'orange halves' } },
      { name: 'filling', from: 'butter cheese strawberry blueberries grapes lemon lime apple pear peach orange', fill: 'heap', n: 3, size: 1.5, max: 2 },
      { name: 'cream', from: 'milk' },
    ],
    only: { apple: ['v01'], pear: ['v02'], peach: ['v03'], orange: ['v04'] },
    as: { apple: { name: 'baked apple', say: 'Baked soft in its own caramel: {}.' }, pear: { name: 'baked pears', say: 'Baked soft in their own caramel: {}.' }, peach: { name: 'baked peaches', say: 'Baked soft in their own caramel: {}.' }, orange: { name: 'baked oranges', say: 'Baked soft in their own caramel: {}.' } },
  },
  // ---- H6 ----
  {
    id: 'sushi-roll', group: 6, name: 'sushi rolls', say: 'Rolled in seaweed and rice and cut to show {}, with wasabi, ginger and soy.', courses: 'starter main snack', tables: 42, ware: 'slate', variants: 3, herbs: 0,
    slots: [
      { name: 'rice', from: 'rice', need: true, fill: 'tint', words: { rice: 'seasoned rice' } },
      { name: 'filling', from: 'salmon avocado eggs steak chicken pepper spinach mushroom cabbage onion romaine tomato broccoli', need: true, max: 2, into: true, dense: 1.6, scale: 0.8 },
      { name: 'over', from: 'salmon', again: true, sink: 0.3, cut: { salmon: 'nigiri' }, size: 7 },
    ],
    only: { salmon: ['v01', 'v02', 'v03'], '': ['v01', 'v02'] },
  },
  {
    id: 'dumplings', group: 6, name: 'dumplings', say: 'Pleated and seared, with a dipping sauce, filled with {}.', into: 'the dough', courses: 'starter main snack', tables: 129, ware: 'plate', carrier: 'butter milk eggs baguette', variants: 4, herbs: 6,
    slots: [
      { name: 'filling', from: 'steak chicken salmon mushroom cabbage spinach onion cheese garlic', need: true, max: 2, fill: 'heap', tint: 'core', scale: 0.75, cut: { salmon: 'flake', steak: 'mince', chicken: 'mince' } },
      { name: 'extra', from: 'lemon lime tomato pepper broccoli romaine', fill: 'heap', n: 2, now: { pile: 'tomato pepper broccoli romaine' } },
    ],
    also: (ids) => has(ids, 'butter milk eggs baguette'),
  },
  {
    id: 'quiche-pie', group: 6, name: 'quiche', say: 'A deep, fluted slice set with {}.', into: 'the custard and pastry', courses: 'main starter snack dessert', tables: 148, sweet: 'either', ware: 'plate', carrier: 'butter eggs milk', variants: 4, herbs: 0,
    slots: [
      { name: 'filling', from: 'mushroom cheese spinach broccoli onion tomato pepper potato steak chicken salmon garlic cabbage', max: 2, fill: 'tint', tint: 'bitIn' },
      { name: 'fruit', from: 'fruit', max: 2, fill: 'tint', tint: 'fruitFill', words: { strawberry: 'baked strawberries', blueberries: 'baked blueberries', apple: 'baked apple', pear: 'baked pear', peach: 'baked peach', orange: 'baked orange', grapes: 'baked grapes', lemon: 'lemon curd', lime: 'lime curd', watermelon: 'baked watermelon' } },
      { name: 'over', from: 'cheese mushroom spinach broccoli onion tomato pepper potato steak chicken salmon garlic cabbage', again: true, max: 1, strew: true, n: 4, scale: 1.7 },
      { name: 'cream', from: 'milk' },
    ],
    also: (ids) => has(ids, 'eggs milk butter'),
    only: { fruit: ['v02', 'v03'], '': ['v01', 'v04'] },
    as: { fruit: { name: 'pie slice', say: 'A deep slice of fruit pie with {}.' } },
  },
  // ---- H7 ----
  {
    id: 'ramen', group: 7, name: 'ramen', say: 'A deep bowl of noodles in hot broth with {}.', into: 'the noodles', courses: 'main starter', tables: 82, ware: 'own', variants: 4, herbs: 0, press: 0.95,
    slots: [
      { name: 'egg', from: 'eggs', fill: 'tint', words: { eggs: 'a soft-boiled egg' } },
      { name: 'noodles', from: 'rice', fill: 'tint', words: { rice: 'rice noodles' } },
      { name: 'protein', from: 'steak chicken salmon', sink: 0.5, cut: { salmon: 'sashimi' } },
      { name: 'veg', from: 'mushroom cabbage spinach onion broccoli tomato pepper garlic potato romaine avocado', max: 2, fill: 'heap', apart: true, sink: 0.4, cut: { mushroom: 'slice', tomato: 'wedge' } },
    ],
    also: (ids) => has(ids, 'eggs rice') && has(ids, 'steak chicken salmon mushroom cabbage spinach onion broccoli tomato pepper garlic potato romaine avocado'),
    when: { egg: 'eggs' },
    looks: { nori: { family: 'nori', glossy: true } },
  },
  {
    id: 'grain-bowl', group: 7, name: 'rice bowl', say: 'Warm rice with {} all through it.', courses: 'main', tables: 82, ware: 'own', variants: 3, min: 2, herbs: 8,
    slots: [
      { name: 'base', from: 'rice', need: true, fill: 'tint', words: { rice: 'seasoned rice' } },
      { name: 'egg', from: 'eggs', cut: { eggs: 'egg' }, sink: 0.4 },
      { name: 'protein', from: 'steak chicken', sink: 0.7 },
      { name: 'mix', from: 'salmon avocado spinach cabbage tomato pepper mushroom onion broccoli potato romaine cheese garlic steak chicken baguette fruit', again: true, need: true, max: 3, mass: 'mound', body: 'grains', scale: 1.5, dense: 1.1 },
    ],
    stack: ['mix', 'protein', 'egg'],
  },
  {
    id: 'soup-bread', group: 7, name: 'soup', say: 'A bowl of smooth soup, swirled with cream, with {}.', into: 'the bread beside it', courses: 'starter', tables: 578, ware: 'plate', tall: true, carrier: 'baguette', variants: 4, bare: ['v01'], only: { '': ['v01', 'v02', 'v03'] }, herbs: 4,
    slots: [
      { name: 'base', from: 'tomato potato pepper broccoli mushroom onion spinach cabbage avocado', need: true, fill: 'tint', tint: 'broth', words: { tomato: 'ripe tomato', potato: 'silky potato', pepper: 'sweet pepper', broccoli: 'green broccoli', mushroom: 'roast mushroom', onion: 'slow-cooked onion', spinach: 'green spinach', cabbage: 'sweet cabbage', avocado: 'cool avocado' } },
      { name: 'protein', from: 'chicken salmon steak eggs', fill: 'heap', n: 5, scale: 0.8, sink: 0.4, cut: { eggs: 'half' }, now: { one: true } },
      { name: 'garnish', from: 'cheese garlic', fill: 'heap', n: 7, scale: 0.9, sink: 0.3, now: { one: true } },
      { name: 'float', from: 'tomato potato pepper broccoli mushroom onion spinach cabbage avocado romaine', again: true, max: 2, fill: 'heap', n: 3, scale: 0.9, sink: 0.45, cut: { tomato: 'wheel' }, now: { one: true } },
      { name: 'bread', from: 'baguette', fill: 'tint', words: { baguette: 'toasted bread' } },
    ],
    when: { bread: 'baguette' },
  },
  // ---- H8 ----
  {
    id: 'pizza', group: 8, name: 'pizza', say: 'A blistered crust under {}.', into: 'the crust', courses: 'main snack', tables: 152, ware: 'round', carrier: 'baguette', variants: 3, herbs: 8,
    slots: [
      { name: 'cheese', from: 'cheese', fill: 'tint', words: { cheese: 'bubbling melted cheese' } },
      { name: 'sauce', from: 'tomato', fill: 'tint', words: { tomato: 'tomato sauce' } },
      { name: 'top', from: 'mushroom pepper onion spinach avocado steak chicken salmon eggs tomato potato broccoli garlic romaine', again: true, max: 3, fill: 'heap', n: 4, scale: 0.72, sink: 0.14, cut: { steak: 'mince', tomato: 'wheel', potato: 'wheel', broccoli: 'crumb', chicken: 'torn', eggs: 'half' } },
    ],
    also: (ids) => has(ids, 'cheese tomato') && ids.length >= 2,
    when: { melt: 'cheese' },
  },
  {
    id: 'wrap', group: 8, name: 'wrap', say: 'Rolled tight and cut on the slant, full of {}.', into: 'the flatbread', courses: 'main snack', tables: 288, ware: 'plate', carrier: 'baguette', min: 2, variants: 2, herbs: 5,
    slots: [
      { name: 'protein', from: 'steak chicken salmon eggs', into: true, scale: 1.1, dense: 1.4, body: 'grains' },
      { name: 'veg', from: 'tomato pepper onion avocado spinach romaine cabbage mushroom potato broccoli', max: 3, join: 'protein' },
      { name: 'cheese', from: 'cheese', join: 'protein' },
      { name: 'rice', from: 'rice', join: 'protein', words: { rice: 'fluffy rice' } },
    ],
  },
  {
    id: 'kebab', group: 8, name: 'skewers', say: 'Charred on skewers under a spoon of sauce: {}.', courses: 'main snack starter', tables: 265, ware: 'plate', variants: 2, herbs: 11,
    slots: [
      { name: 'chunk', from: 'steak chicken salmon pepper onion tomato mushroom broccoli potato apple peach watermelon cheese pear', need: true, max: 3, fill: 'tint', tint: 'skewered', words: { steak: 'charred steak', chicken: 'golden chicken', salmon: 'seared salmon', pepper: 'sweet pepper', onion: 'soft onion', tomato: 'blistered tomato', mushroom: 'browned mushroom', broccoli: 'charred broccoli', potato: 'crisp potato', apple: 'grilled apple', peach: 'grilled peach', watermelon: 'grilled watermelon', cheese: 'grilled cheese', pear: 'grilled pear' } },
      { name: 'leaf', from: 'romaine spinach cabbage', cut: { romaine: 'salad', spinach: 'salad', cabbage: 'tuft' } },
      { name: 'rice', from: 'rice', fill: 'rice' },
    ],
    also: (ids) => has(ids, 'steak chicken salmon pepper onion tomato mushroom broccoli potato apple peach watermelon cheese pear', 2),
    pours: [{ role: 'sauce', kind: 'zigzag', over: 'pour', turns: 4, t: 0.2 }],
  },
  // ---- H9 ----
  {
    id: 'salad-bowl', group: 9, name: 'salad', say: 'A big tossed bowl of {}, with crisp croutons and a bright dressing.', into: 'the dressing', courses: 'starter main snack', tables: 360, ware: 'own', carrier: 'milk butter', variants: 3, herbs: 4,
    // (The user, 29 Dec: "sculpt the full salad forms....with croutons and other stuff", "salads always in a bowl". The toss is
    // the model's own, one for each leaf; the table's other ingredients lie on it, in places the croutons leave free.)
    slots: [
      { name: 'leaf', from: 'romaine spinach cabbage', fill: 'tint', words: { romaine: 'crisp romaine leaves', spinach: 'baby spinach leaves', cabbage: 'torn cabbage leaves' } },
      { name: 'protein', from: 'steak chicken salmon eggs', fill: 'tint', words: { steak: 'slices of seared steak', chicken: 'sliced roast chicken', salmon: 'flakes of warm salmon', eggs: 'halved boiled eggs' } },
      { name: 'crunch', from: 'baguette', fill: 'tint', words: { baguette: 'golden bread croutons' } },
      { name: 'pieces', from: 'tomato avocado pepper onion mushroom broccoli potato fruit', max: 3, fixed: true, touch: true, cut: { tomato: 'half', avocado: 'slice', potato: 'wedge', mushroom: 'slice', onion: 'ring', watermelon: 'wedge' }, words: { tomato: 'halved cherry tomatoes', avocado: 'slices of ripe avocado' } },
      { name: 'cheese', from: 'cheese', fill: 'tint', words: { cheese: 'shavings of cheese' } },
      { name: 'sprinkle', from: 'garlic', fill: 'tint', words: { garlic: 'crisp garlic chips' } },
    ],
    also: (ids) => has(ids, 'romaine spinach cabbage'),
    stack: ['~leaves'],
    as: { baguette: { name: 'salad', say: 'A big tossed bowl of {}, bright with dressing.' } },
    when: { cosLeaf: 'romaine', spinLeaf: 'spinach', cabLeaf: 'cabbage', crouton2: 'baguette', breastCut: 'chicken', steakSlice: 'steak', salmonFlake: 'salmon', eggWhite: 'eggs', eggYolk: 'eggs', shavedCheese: 'cheese', garlicChip: 'garlic' },
    looks: { stone: GLAZES.honey },
  },
  {
    id: 'omelette', group: 9, name: 'omelette', say: 'A golden, softly folded omelette with {}.', courses: 'main snack starter', tables: 74, ware: 'plate', variants: 4, min: 1, only: { cheese: ['v01', 'v02'], potato: ['v04', 'v01', 'v02'], mushroom: ['v03'], '': ['v01', 'v02', 'v03'] },
    slots: [
      { name: 'eggs', from: 'eggs', need: true, fill: 'tint', words: { eggs: 'fresh eggs' } },
      { name: 'filling', from: 'cheese mushroom spinach tomato pepper onion broccoli potato steak chicken salmon avocado garlic cabbage romaine', max: 2, fill: 'heap', scale: 0.85, dense: 1.3 },
      { name: 'spill', from: 'cheese mushroom spinach tomato pepper onion broccoli potato steak chicken salmon avocado cabbage romaine', again: true, max: 2, fill: 'heap', scale: 0.85, n: 5, now: { off: true } },
      // (The French fold: a little tucked in its lip, a little over it, none on the plate.)
      { name: 'tucked', from: 'mushroom cheese spinach tomato pepper onion broccoli potato steak chicken salmon avocado garlic cabbage romaine', again: true, max: 2, mass: 'mound', scale: 1.05, dense: 1.2 },
      { name: 'scattered', from: 'mushroom cheese spinach tomato pepper onion broccoli potato steak chicken salmon avocado garlic cabbage romaine', again: true, max: 1, strew: true, n: 3, scale: 1.4 },
    ],
  },
  {
    id: 'shakshuka', group: 9, name: 'shakshuka', say: 'Eggs set in a pan of simmered tomato sauce, with {}.', courses: 'main snack', tables: 3, stars: 2, ware: 'own', variants: 4, min: 2, herbs: 8,
    slots: [
      { name: 'egg', from: 'eggs', need: true, fill: 'tint', words: { eggs: 'runny eggs' } },
      { name: 'sauce', from: 'tomato', need: true, fill: 'tint', words: { tomato: 'ripe tomatoes' } },
      { name: 'veg', from: 'pepper onion spinach mushroom garlic potato broccoli avocado cabbage', max: 2, fill: 'heap', sink: 0.35, cut: { onion: 'ring' } },
      { name: 'cheese', from: 'cheese', fill: 'heap', n: 14, size: 1.1, sink: 0.2 },
    ],
    // (With bread on the table it is eaten on toast: shakshuka-toast.)
    also: (ids) => !ids.includes('baguette'),
  },
  // ---- H10 ----
  {
    id: 'loaded-potato', group: 10, name: 'baked potato', say: 'Split, fluffy and loaded with {}.', courses: 'main snack starter', tables: 45, ware: 'plate', variants: 2, min: 2, herbs: 9, seat: true,
    slots: [
      { name: 'potato', from: 'potato', need: true, fill: 'tint', words: { potato: 'its own buttery mash' } },
      { name: 'top', from: 'broccoli onion mushroom spinach tomato avocado eggs steak chicken salmon pepper garlic cabbage', max: 2, strew: true, n: 12, scale: 1.45 },
      { name: 'melt', from: 'cheese', fill: 'tint', words: { cheese: 'melted cheese' } },
      { name: 'butter', from: 'butter', fill: 'tint', words: { butter: 'a melting pat of butter' } },
    ],
    pours: [{ role: 'melt', kind: 'drape', over: 'pour', reach: 1.7, deep: 2.6, lobes: 6, t: 0.16, need: 'cheese', fit: true }],
    stack: ['^melt', 'top', '~pat', '~pat2'],
    when: { butterPat: 'butter' },
  },
  {
    id: 'caprese-stack', dropped: true, group: 10, name: 'caprese', say: 'Ripe tomato layered with {}, under green oil.', courses: 'starter snack', tables: 14, ware: 'plate', variants: 4, min: 2, herbs: 5,
    slots: [
      { name: 'tomato', from: 'tomato', need: true },
      { name: 'cheese', from: 'cheese', fill: 'tint', words: { cheese: 'milky fresh cheese' } },
      { name: 'second', from: 'avocado', cut: { avocado: 'slice' } },
      { name: 'leaf', from: 'spinach romaine' },
    ],
    also: (ids) => has(ids, 'cheese avocado'),
    when: { curd: 'cheese' },
  },
  {
    id: 'fruit-cheese-board', group: 10, name: 'cheese board', say: 'Cheeses cut on a board with crackers and {}.', courses: 'snack starter', tables: 36, ware: 'board', variants: 4, min: 2, herbs: 0,
    slots: [
      { name: 'cheese', from: 'cheese', need: true, fill: 'tint', words: { cheese: 'ripe cheese' } },
      { name: 'fruit', from: 'grapes apple pear peach strawberry blueberries orange watermelon lemon lime', need: true, max: 2, fill: 'heap', apart: true, dense: 1.5, cut: { apple: 'slice' } },
      { name: 'bread', from: 'baguette' },
    ],
  },
  {
    id: 'muffin', group: 10, name: 'muffin', say: 'A domed, cracked muffin with {}.', into: 'the batter', courses: 'snack dessert', tables: 103, sweet: true, ware: 'plate', carrier: 'butter milk eggs', variants: 4, cut: ['v02'],
    holds: { spinach: true, potato: true, broccoli: true, avocado: true, tomato: true, pepper: true, cabbage: true, mushroom: true }, holdsIn: 'muffinTop',
    slots: [
      { name: 'fruit', from: 'blueberries strawberry apple peach pear orange lemon lime grapes', need: true, max: 2, fill: 'heap', n: 6, sink: 0.4, tint: 'frosting', now: { fill: undefined, strew: true, n: 9, scale: 1.3, sink: undefined, place: 'stud', offIn: ['v02'] }, locked: { fill: 'tint', words: OF_ITSELF, not: ['v01', 'v02', 'v04'] } },
      { name: 'within', from: 'blueberries strawberry apple peach pear orange lemon lime grapes', again: true, max: 2, size: 1.5, fixed: true, sink: 0, cut: { strawberry: 'half', apple: 'chunk', peach: 'chunk', pear: 'chunk', orange: 'chunk', lemon: 'chunk', lime: 'chunk' } },
      { name: 'crown', from: 'blueberries strawberry apple peach pear orange lemon lime grapes', again: true, sink: 0.6 },
    ],
    also: (ids) => has(ids, 'butter milk eggs'),
  },
  // ---- H11 ----
  {
    id: 'ice-lolly', group: 11, name: 'ice lolly', say: 'Frozen on a stick and laid down before it melts: {}.', into: 'the ice', courses: 'dessert snack', tables: 599, sweet: true, ware: 'slate', variants: 4,
    slots: [
      { name: 'fruit', from: 'fruit', need: true, max: 3, fill: 'tint', tint: 'lolly lollyBit', sweet: { avocado: 'creamy avocado', tomato: 'sweet tomato', pepper: 'sweet red pepper', spinach: 'spinach juice', romaine: 'romaine juice' } },
      { name: 'cream', from: 'milk', fill: 'tint', words: { milk: 'a band of sweet milk cream' } },
    ],
    when: { lollyCream: 'milk' },
  },
  {
    id: 'sorbet-coupe', group: 11, name: 'sorbet', say: 'Cold scoops of {}, served in a coupe.', into: 'the sorbet', courses: 'dessert', tables: 599, sweet: true, ware: 'plate', tall: true, variants: 2, herbs: 3,
    slots: [
      { name: 'fruit', from: 'fruit', need: true, max: 2, strew: true, n: 9, scale: 1.25, tint: 'sorbet', sweet: { avocado: 'creamy avocado', tomato: 'sweet tomato', pepper: 'sweet red pepper', spinach: 'sweet spinach', romaine: 'sweet romaine' } },
      { name: 'cream', from: 'milk', fill: 'tint', words: { milk: 'whipped milk cream' } },
    ],
    when: { cream: 'milk' },
    pours: [{ role: 'honey', kind: 'over', form: 'scoop', over: 'pour', far: 1.8 }],
    stack: ['^honey', 'fruit'],
  },
  {
    id: 'tempura', group: 11, name: 'tempura', say: 'Fried in a lacy, crisp batter with a dip: {}.', into: 'the batter', courses: 'starter main snack', tables: 409, ware: 'plate', carrier: 'eggs', variants: 4, herbs: 0,
    slots: [
      { name: 'piece', from: 'broccoli pepper potato mushroom salmon onion', need: true, max: 3, sink: 0.9, cut: { mushroom: 'half', onion: 'tint', salmon: 'slice', pepper: 'strip' }, words: { onion: 'battered onion' } },
      { name: 'lemon', from: 'lemon lime', cut: { lemon: 'wedge', lime: 'wedge' } },
    ],
    looks: { dip: { family: 'jus' } },
  },
  // ---- H12 ----
  {
    id: 'bao', group: 12, name: 'bao buns', say: 'Soft steamed buns folded round {}.', into: 'the dough', courses: 'starter snack main', tables: 280, ware: 'plate', carrier: 'milk butter', variants: 4, herbs: 6,
    slots: [
      { name: 'filling', from: 'steak chicken salmon mushroom', need: true, max: 2, fill: 'heap', tint: 'core', scale: 0.75, dense: 1.4, sink: 0.3, cut: { salmon: 'flake' }, now: { fill: undefined, place: 'stuffed', mass: 'strip', fixed: true, scale: 1.25, dense: 1.5, cut: undefined, sink: undefined } },
      { name: 'pickle', from: 'cabbage onion pepper avocado spinach romaine tomato', max: 2, fill: 'heap', scale: 0.72, dense: 1.3, sink: 0.3, now: { fill: undefined, strew: true, n: 9, scale: 1, sink: undefined } },
    ],
  },
  {
    id: 'churros', group: 12, name: 'churros', say: 'Ridged, golden and sugared, with {}.', into: 'the dough', courses: 'snack dessert', tables: 223, sweet: true, ware: 'plate', carrier: 'butter eggs milk', variants: 3,
    holds: { potato: true },
    slots: [
      { name: 'fruit', from: 'fruit', max: 2, fill: 'tint', tint: 'dip', words: { strawberry: 'a strawberry dip', blueberries: 'a blueberry dip', apple: 'an apple dip', pear: 'a pear dip', peach: 'a peach dip', orange: 'an orange dip', grapes: 'a grape dip', lemon: 'a lemon dip', lime: 'a lime dip', watermelon: 'a watermelon dip' }, sweet: { tomato: 'a tomato jam dip', pepper: 'a sweet pepper jam dip', onion: 'a sweet onion jam dip', avocado: 'an avocado cream dip' } },
      { name: 'dip', from: 'butter milk', fill: 'tint', tint: 'dip', words: { butter: 'a butter caramel dip', milk: 'a sweet milk dip' } },
    ],
    also: (ids) => has(ids, 'butter eggs milk'),
    min: 0,
    looks: { dip: { family: 'caramel' } },
  },
  {
    id: 'smoothie-bowl', group: 12, name: 'smoothie bowl', short: 'smoothie bowl', say: 'Thick and cold, with a drift of toasted granola, coconut and seeds, and rows of {}.', into: 'the smoothie', courses: 'snack dessert', tables: 192, sweet: true, ware: 'own', variants: 2,
    holds: { avocado: true, spinach: true, romaine: true, cabbage: true, broccoli: true }, holdsIn: 'smoothie',
    slots: [
      { name: 'row', from: 'fruit', need: true, max: 3, fill: 'fan', apart: true, tint: 'smoothie' },
      { name: 'milk', from: 'milk', fill: 'tint', words: { milk: 'a swirl of milk' } },
    ],
    also: (ids) => has(ids, FRUITS, 2) || ids.includes('milk'),
    pours: [{ role: 'cream', kind: 'zigzag', over: 'pour', turns: 3, t: 0.17, need: 'milk' }],
  },
  // ---- H13 ----
  {
    id: 'fruit-platter', dropped: true, group: 13, name: 'fruit platter', say: 'Cut and laid in generous heaps: {}.', into: 'the dip', courses: 'starter snack dessert', tables: 163, sweet: true, ware: 'own', variants: 4,
    slots: [
      { name: 'section', from: 'fruit', need: true, max: 3, fill: 'heap', apart: true, dense: 1.6, tint: 'core', cut: { watermelon: 'wedge', orange: 'wedge', peach: 'wedge' } },
      { name: 'dip', from: 'milk cheese', fill: 'tint', tint: 'dip', words: { milk: 'a sweet milk dip', cheese: 'a whipped cheese dip' } },
    ],
    also: (ids) => has(ids, FRUITS, 2),
    when: { dip: 'dip', dish2: 'dip' },
  },
  {
    id: 'pretzel', group: 13, name: 'soft pretzel', say: 'Knotted, glossy and salted, with {}.', into: 'the dough', courses: 'snack starter', tables: 159, ware: 'board', carrier: 'baguette eggs', variants: 4, herbs: 0,
    slots: [
      { name: 'dip', from: 'cheese butter milk', need: true, fill: 'tint', tint: 'dip', words: { cheese: 'a warm cheese dip', butter: 'a melted butter dip', milk: 'a creamy milk dip' } },
      { name: 'side', from: 'onion pepper tomato potato broccoli mushroom', fill: 'heap', now: { pile: true } },
    ],
    also: (ids) => has(ids, 'cheese butter'),
    looks: { dip: { family: 'cheese-sauce' } },
  },
  {
    id: 'cinnamon-roll', group: 13, name: 'cinnamon roll', say: 'A soft spiral bun under white icing, with {}.', into: 'the dough', courses: 'snack dessert', tables: 158, sweet: true, ware: 'plate', carrier: 'butter milk eggs baguette', variants: 3, min: 0,
    holds: { potato: true, spinach: true, mushroom: 'a mushroom caramel swirl', onion: 'a sweet onion jam swirl' }, holdsIn: 'roll',
    slots: [
      { name: 'fruit', from: 'apple pear peach orange strawberry blueberries grapes lemon lime', max: 2, strew: true, n: 6, scale: 1.15 },
    ],
    also: (ids) => has(ids, 'butter milk'),
    pours: [{ role: 'icing', kind: 'over', form: 'roll', over: 'pour', fit: true, wells: [0.1, 4.2] }],
    stack: ['^icing', 'fruit'],
  },
  // ---- H14 ----
  {
    id: 'hot-dog', group: 14, name: 'hot dog', short: 'hot dog', say: 'A long sausage in a split bun, zigzagged with mustard, made with {}.', into: 'the bun', courses: 'snack main', tables: 151, ware: 'board', carrier: 'baguette', variants: 3, herbs: 7,
    slots: [
      { name: 'sausage', from: 'steak chicken', need: true, max: 2, fill: 'tint', words: { steak: 'a seared steak sausage', chicken: 'a roast chicken sausage' } },
      { name: 'topping', from: 'onion tomato cheese pepper cabbage avocado spinach romaine mushroom potato', max: 2, mass: 'strip', scale: 0.72, dense: 1.1, cut: { onion: 'dice', pepper: 'dice' } },
    ],
    pours: [{ role: 'mustard', kind: 'zigzag', over: 'mustard', turns: 7, t: 0.2 }],
  },
  {
    id: 'fruit-loaf', group: 14, name: 'loaf cake', short: 'loaf cake', say: 'A golden tin loaf, sliced thick to show {}.', into: 'the batter', courses: 'snack dessert', tables: 103, sweet: true, ware: 'board', carrier: 'butter milk eggs baguette', variants: 4,
    holds: { spinach: true, potato: true, broccoli: true, cabbage: true, romaine: true, avocado: true, tomato: true, pepper: true }, holdsIn: 'sponge spongeDeep',
    slots: [
      { name: 'within', from: 'apple pear peach blueberries strawberry orange lemon lime grapes', need: true, max: 2, fill: 'tint', tint: 'bitIn bitHalo', sweet: { potato: 'soft potato', broccoli: 'flecks of broccoli', spinach: 'ribbons of spinach', cabbage: 'shredded cabbage', tomato: 'sweet tomato', pepper: 'sweet pepper', avocado: 'ripe avocado' } },
      { name: 'fruit', from: 'apple pear peach blueberries strawberry orange lemon lime grapes watermelon', again: true, max: 2, fill: 'heap', now: { pile: true } },
      { name: 'butter', from: 'butter', fill: 'tint', words: { butter: 'a pat of butter' } },
      { name: 'glaze', from: 'milk', fill: 'tint', words: { milk: 'a milk icing' } },
    ],
    also: (ids) => has(ids, 'butter milk eggs baguette'),
    when: { butterPat: 'butter', icing: 'milk' },
  },
  {
    id: 'macarons', group: 14, name: 'macarons', say: 'Crisp shells with ruffled feet, filled with cream and coloured with {}.', into: 'the filling', courses: 'dessert snack', tables: 103, sweet: true, ware: 'plate', carrier: 'milk butter eggs', variants: 4,
    // (Stacked into a tower only for the dish the user called finished: the rest lie flat or lean.)
    keptOnly: ['v04'],
    slots: [
      { name: 'fruit', from: 'fruit', need: true, max: 3, fill: 'heap', tint: 'macaron', sweet: { tomato: 'tomato jam', pepper: 'sweet pepper jam', onion: 'sweet onion jam', avocado: 'avocado cream' }, now: { fill: 'tint', pile: true, words: OF_ITSELF }, locked: { fill: 'tint', pile: true, words: OF_ITSELF } },
    ],
    also: (ids) => has(ids, 'milk butter eggs'),
  },
  // ---- H15 ----
  {
    id: 'avocado-toast', group: 15, name: 'avocado toast', short: 'avocado toast', say: 'Thick toast piled with {}.', into: 'the toast', courses: 'snack starter main', tables: 97, ware: 'board', carrier: 'baguette', variants: 4, herbs: 4,
    slots: [
      { name: 'avocado', from: 'avocado', need: true, fill: 'fan', words: { avocado: 'ripe avocado' } },
      { name: 'mash', from: 'avocado', again: true, mass: 'square', scale: 1.1 },
      { name: 'egg', from: 'eggs', fill: 'tint', words: { eggs: 'a poached egg' } },
      { name: 'topping', from: 'tomato cheese onion pepper salmon mushroom chicken steak spinach romaine lemon lime', max: 2, fill: 'heap', scale: 0.8, n: 5, cut: { salmon: 'ribbon' } },
      { name: 'over', from: 'tomato cheese onion pepper salmon mushroom chicken steak spinach romaine lemon lime', again: true, max: 2, strew: true, n: 13 },
    ],
    only: { egg: ['v02', 'v03', 'v04'], '': ['v01', 'v02'] },
    when: { egg: 'eggs' },
    seat: true, press: 0.2,
    pours: [{ role: 'eggYolk', kind: 'over', form: 'dome', over: '~egg', far: 2.3, down: 1.1, thick: 0.85, need: 'eggs', in: ['v02', 'v03', 'v04'] }],
    stack: ['avocado', 'mash', 'topping', 'over', '~egg', '~egg2', '^eggYolk'],
  },
  {
    id: 'club-sandwich', group: 15, name: 'club sandwich', short: 'club', say: 'Triple-decked on toast and pinned with picks: {}.', into: 'the toast', courses: 'main snack', tables: 94, ware: 'board', carrier: 'baguette', variants: 2, min: 2, herbs: 0, cut: ['v01', 'v02'],
    slots: [
      { name: 'low', from: 'chicken steak salmon eggs', need: true, max: 2, cut: { salmon: 'ribbon', eggs: 'mass', chicken: 'mass', steak: 'mass' } },
      { name: 'leaf', from: 'romaine spinach cabbage', cut: { romaine: 'frillsquare', spinach: 'frillsquare', cabbage: 'frillsquare' } },
      { name: 'high', from: 'tomato avocado cheese onion mushroom pepper chicken steak salmon eggs romaine spinach cabbage', again: true, max: 2, cut: { romaine: 'frillsquare', spinach: 'frillsquare', cabbage: 'frillsquare', salmon: 'ribbon', cheese: 'sheet', mushroom: 'mass', eggs: 'mass', chicken: 'mass', steak: 'mass' } },
      { name: 'side', from: 'potato', fill: 'tint', words: { potato: 'golden fries' } },
    ],
    also: (ids) => has(ids, 'chicken steak salmon eggs') && has(ids, 'chicken steak salmon eggs tomato avocado cheese romaine spinach cabbage onion mushroom pepper', 2),
    layers: { order: ['leaf', 'low', '~mid', 'high', '~top'], foot: [9.0, 9.0], square: true, turn: 45, thick: 1.35 },
    looks: TOASTED,
    when: { fries: 'potato' },
  },
  {
    id: 'ribs', group: 15, name: 'sticky ribs', say: 'A glossy rack, glazed dark and sticky: {}.', into: 'the glaze', courses: 'main', tables: 86, ware: 'board', variants: 2, herbs: 12,
    slots: [
      { name: 'ribs', from: 'steak', need: true, fill: 'tint', words: { steak: 'beef steak ribs' } },
      { name: 'tuft', from: 'cabbage romaine spinach onion pepper tomato broccoli mushroom avocado', max: 1, cut: { cabbage: 'tuft', romaine: 'salad', spinach: 'salad', onion: 'ring', pepper: 'strip', tomato: 'half', broccoli: 'half', mushroom: 'half', avocado: 'half' } },
      { name: 'side', from: 'potato', fill: 'tint', words: { potato: 'golden fries' } },
    ],
    when: { chips: 'potato', fries: 'potato' },
    pours: [{ role: 'glaze', kind: 'over', form: 'flat', over: 'pour', far: 3.1, down: 1.2 }],
    looks: { glaze: { family: 'maple' } },
  },
  // ---- H16 ----
  {
    id: 'spring-rolls', group: 16, name: 'spring rolls', say: 'Fried crisp and cut on the slant to show {}, with a dip.', into: 'the wrappers', courses: 'starter snack', tables: 86, ware: 'plate', carrier: 'eggs', variants: 3, herbs: 11,
    slots: [
      { name: 'filling', from: 'cabbage mushroom onion pepper chicken steak broccoli spinach potato salmon', need: true, max: 3, into: true, dense: 1.8, scale: 0.7 },
      { name: 'lime', from: 'lime lemon', cut: { lime: 'wedge', lemon: 'wedge' } },
      { name: 'tuft', from: 'cabbage', again: true, cut: { cabbage: 'tuft' } },
    ],
    also: (ids) => ids.includes('cabbage'),
    looks: { dip: { family: 'chili-oil' } },
  },
  {
    id: 'tiramisu', group: 16, name: 'tiramisu', say: 'Soaked sponge and cream in layers under cocoa, with {}.', into: 'the cream and sponge', courses: 'dessert', tables: 84, sweet: true, ware: 'plate', carrier: 'baguette', variants: 4, min: 1,
    holds: { mushroom: 'mushroom cocoa', avocado: true, spinach: true, potato: true },
    slots: [
      { name: 'cream', from: 'cheese milk eggs', need: true, fill: 'tint', words: { cheese: 'whipped sweet cheese', milk: 'whipped milk cream', eggs: 'a rich egg custard' } },
      { name: 'fruit', from: 'strawberry blueberries peach pear apple orange grapes lemon lime', max: 2, fill: 'heap', n: 3, now: { fill: undefined, clear: ['v02'], strew: true, n: 7, scale: 1.35 } },
    ],
    also: (ids) => ids.includes('cheese') || (ids.includes('milk') && ids.includes('eggs')),
  },
  {
    id: 'fries-cone', group: 16, name: 'fries', say: 'A heap of golden fries with a dip: {}.', courses: 'snack starter', tables: 82, ware: 'board', variants: 3, herbs: 8,
    slots: [
      { name: 'fries', from: 'potato', need: true, fill: 'tint', words: { potato: 'crisp potato' } },
      { name: 'dip', from: 'tomato milk garlic butter', fill: 'tint', tint: 'dip', words: { tomato: 'a tomato dip', milk: 'a creamy milk dip', garlic: 'a garlic dip', butter: 'a melted butter dip' } },
      { name: 'topping', from: 'cheese onion garlic spinach mushroom', again: true, strew: true, n: 11, scale: 1.1 },
    ],
    only: { cheese: ['v01'], '': ['v02', 'v03'] },
    as: { cheese: { name: 'fries', say: 'Loaded fries in their box, under melted cheese, with a dip: {}.' } },
    pours: [{ role: 'melt', kind: 'drape', over: 'pour', reach: 3.4, deep: 3.4, lobes: 9, t: 0.17, need: 'cheese', in: ['v01'] }],
    stack: ['^melt', 'topping'],
  },
  // ---- H17 ----
  {
    id: 'gelato-cone', group: 17, name: 'gelato cone', say: 'Scooped into a crisp waffle cone: {}.', into: 'the cone', courses: 'dessert snack', tables: 82, sweet: true, ware: 'plate', tall: true, variants: 3,
    slots: [
      { name: 'scoop', from: 'milk', need: true, fill: 'tint', words: { milk: 'sweet milk gelato' } },
      { name: 'fruit', from: 'fruit', max: 2, strew: true, n: 3, scale: 1.15, tint: 'sauce scoop2', sweet: { tomato: 'tomato jam', pepper: 'sweet pepper jam', onion: 'sweet onion jam', avocado: 'avocado gelato', mushroom: 'mushroom caramel' } },
    ],
    looks: { sauce: { family: 'caramel' } },
    pours: [{ role: 'sauce', kind: 'over', form: 'scoop', over: 'pour', far: 2.4, least: 1.7, down: 1.4, thick: 1.15 }],
    hide: { nuts: true },
    stack: ['^sauce', 'fruit'],
  },
  {
    id: 'milkshake', group: 17, name: 'milkshake', say: 'Shaken thick, its glass streaked with jam, and crowned with cream: {}.', into: 'the shake', courses: 'snack dessert', tables: 82, sweet: true, ware: 'plate', tall: true, variants: 2,
    slots: [
      { name: 'shake', from: 'milk', need: true, fill: 'tint', words: { milk: 'cold whole milk' } },
      { name: 'fruit', from: 'fruit', max: 2, fill: 'tint', tint: 'shake sauce', words: { strawberry: 'strawberry jam', blueberries: 'blueberry jam', apple: 'apple butter', pear: 'pear butter', peach: 'peach jam', orange: 'orange marmalade', grapes: 'grape jelly', lemon: 'lemon curd', lime: 'lime curd', watermelon: 'watermelon syrup' }, sweet: { avocado: 'avocado', tomato: 'tomato jam', pepper: 'sweet pepper jam', spinach: 'spinach' } },
      { name: 'butter', from: 'butter', fill: 'tint', tint: 'sauce', words: { butter: 'a butter caramel drizzle' } },
    ],
    looks: { shake: { family: 'cream' }, sauce: { family: 'caramel' } },
    pours: [{ role: 'sauce', kind: 'drape', over: 'pour', reach: 0.8, deep: 2.6, lobes: 5, t: 0.15 }],
  },
  {
    id: 'watermelon-wedge', dropped: true, group: 17, name: 'watermelon', say: 'Cold and thick-cut: {}.', courses: 'starter snack dessert', tables: 82, sweet: 'either', ware: 'plate', variants: 4, herbs: 3,
    slots: [
      { name: 'melon', from: 'watermelon', need: true, fill: 'tint', words: { watermelon: 'ripe watermelon' } },
      { name: 'top', from: 'lime lemon strawberry blueberries grapes orange apple pear peach', fill: 'heap', n: 4, scale: 0.8 },
      { name: 'savoury', from: 'cheese tomato', fill: 'heap' },
      { name: 'leaf', from: 'spinach romaine', fill: 'heap', n: 4 },
    ],
  },
  // ---- H18 ----
  {
    id: 'baklava', group: 18, name: 'baklava', say: 'Paper-thin layers with nuts under syrup, with {}.', into: 'the pastry', courses: 'dessert', tables: 81, sweet: true, ware: 'plate', carrier: 'butter', variants: 2, min: 0,
    slots: [
      { name: 'butter', from: 'butter', need: true, fill: 'tint', words: { butter: 'golden butter' } },
      { name: 'fruit', from: 'fruit', max: 2, fill: 'tint', tint: 'glaze', words: { strawberry: 'strawberry syrup', blueberries: 'blueberry syrup', apple: 'apple syrup', pear: 'pear syrup', peach: 'peach syrup', orange: 'orange syrup', grapes: 'grape syrup', lemon: 'lemon syrup', lime: 'lime syrup', watermelon: 'watermelon syrup' } },
    ],
    looks: { glaze: { family: 'honey' }, glaze2: { family: 'honey' } },
    pours: [{ role: 'glaze', kind: 'pool', over: 'pool', reach: 1, t: 0.16, deep: 0.2 }],
  },
  {
    id: 'bruschetta', group: 18, name: 'bruschetta', say: 'Grilled bread heaped with {}.', into: 'the toast', courses: 'starter snack', tables: 81, ware: 'board', carrier: 'baguette', variants: 4, herbs: 8, stack: ['topping', 'second', 'leaf'],
    slots: [
      { name: 'topping', from: 'tomato', need: true, mass: 'mound', dense: 1.5 },
      { name: 'second', from: 'avocado cheese mushroom onion garlic pepper chicken salmon steak eggs broccoli potato', max: 2, strew: true, n: 9 },
      { name: 'leaf', from: 'spinach romaine cabbage', strew: true, n: 7 },
    ],
  },
  {
    id: 'nachos', group: 18, name: 'nachos', say: 'Corn chips under melted cheese, loaded with {}.', into: 'the chips', courses: 'snack starter main', tables: 80, ware: 'board', variants: 3, herbs: 9,
    slots: [
      { name: 'melt', from: 'cheese', need: true, fill: 'tint', words: { cheese: 'bubbling cheese' } },
      { name: 'top', from: 'tomato pepper onion steak chicken spinach mushroom potato broccoli avocado eggs salmon cabbage romaine', max: 3, strew: true, n: 28, scale: 1.25 },
    ],
    pours: [{ role: 'melt', kind: 'over', form: 'stack', over: 'melt', far: 5.2, least: 4.4, thick: 0.9 }],
    stack: ['^melt', 'top'],
  },
  // ---- H19 ----
  {
    id: 'onion-rings', group: 19, name: 'onion rings', say: 'Stacked high in crisp batter, with a dip: {}.', into: 'the batter', courses: 'snack starter', tables: 80, ware: 'board', carrier: 'eggs', tall: true, variants: 4, herbs: 0,
    slots: [
      { name: 'rings', from: 'onion', need: true, fill: 'tint', words: { onion: 'sweet onion' } },
      { name: 'dip', from: 'tomato cheese milk garlic butter', fill: 'tint', tint: 'dip', words: { tomato: 'a tomato dip', cheese: 'a melted cheese dip', milk: 'a creamy milk dip', garlic: 'a garlic dip', butter: 'a melted butter dip' } },
      { name: 'beside', from: 'lemon lime pepper spinach romaine cabbage', fill: 'heap', n: 3, now: { pile: 'pepper spinach romaine cabbage' } },
    ],
  },
  {
    id: 'sashimi', dropped: true, group: 19, name: 'sashimi', say: 'Cut thick and laid in a cool row on shredded radish, with wasabi, ginger and soy: {}.', courses: 'starter main', tables: 80, ware: 'own', variants: 2, herbs: 0,
    slots: [
      { name: 'fish', from: 'salmon', need: true, fill: 'fan', n: 7, cut: { salmon: 'sashimi' }, words: { salmon: 'thick slices of raw salmon' } },
      { name: 'garnish', from: 'lemon lime avocado onion orange pepper', max: 2, fill: 'row', n: 3, size: 3.6, cut: { avocado: 'slice' } },
      { name: 'leaf', from: 'romaine spinach cabbage', cut: { romaine: 'tuft', spinach: 'tuft', cabbage: 'tuft' } },
    ],
  },
  {
    id: 'falafel', group: 19, name: 'falafel', say: 'Crisp fritters, one broken open, with a dip and {}.', into: 'the dip', courses: 'main starter snack', tables: 105, ware: 'plate', variants: 4, herbs: 5,
    slots: [
      { name: 'fritter', from: 'spinach broccoli garlic onion', need: true, fill: 'tint', tint: 'core', words: { spinach: 'green spinach', broccoli: 'green broccoli', garlic: 'plenty of garlic', onion: 'sweet onion' } },
      { name: 'salad', from: 'tomato avocado cabbage romaine pepper onion spinach', need: true, max: 2, fill: 'heap', apart: true, cut: { tomato: 'wedge', avocado: 'slice' }, now: { pile: true, not: ['v02'] } },
      // (In a pita it is pressed in round the falafel, small.)
      { name: 'pocket', from: 'tomato avocado cabbage romaine pepper onion spinach', again: true, max: 2, into: true, dense: 1.5, scale: 1.1 },
      { name: 'dip', from: 'milk cheese', fill: 'tint', tint: 'dip', words: { milk: 'a creamy milk dip', cheese: 'a whipped cheese dip' } },
    ],
  },
  // ---- H20 ----
  {
    id: 'eclair', group: 20, name: 'eclairs', say: 'Long choux buns piped with cream under a shiny glaze, with {}.', into: 'the choux and cream', courses: 'snack dessert', tables: 75, sweet: true, ware: 'plate', carrier: 'butter milk eggs', variants: 2, min: 0,
    slots: [
      { name: 'row', from: 'fruit', max: 2, fill: 'tint', tint: 'glaze', words: { strawberry: 'a strawberry glaze', blueberries: 'a blueberry glaze', apple: 'an apple glaze', pear: 'a pear glaze', peach: 'a peach glaze', orange: 'an orange glaze', grapes: 'a grape glaze', lemon: 'a lemon glaze', lime: 'a lime glaze', watermelon: 'a watermelon glaze' }, sweet: { tomato: 'a tomato jam glaze', pepper: 'a sweet pepper glaze', avocado: 'an avocado glaze', onion: 'a sweet onion glaze', mushroom: 'a mushroom caramel glaze' } },
    ],
    also: (ids) => has(ids, 'milk butter') && (has(ids, 'eggs') || has(ids, FRUITS)),
    looks: { glaze: { family: 'caramel' } },
    pours: [{ role: 'glaze', kind: 'pool', over: 'pool', reach: 1, t: 0.16, deep: 0.12 }],
  },
  {
    id: 'deviled-eggs', group: 20, name: 'deviled eggs', say: 'Halved and piped with whipped yolk: {}.', into: 'the filling', courses: 'starter snack', tables: 74, ware: 'plate', variants: 4, herbs: 4,
    slots: [
      { name: 'egg', from: 'eggs', need: true, fill: 'tint', words: { eggs: 'soft-boiled eggs' } },
      { name: 'top', from: 'tomato avocado cheese onion pepper salmon steak chicken mushroom broccoli garlic', max: 2, size: 1.3, sink: 0.35, cut: { tomato: 'morsel', avocado: 'cube', cheese: 'crumble', onion: 'ring', pepper: 'sliver', salmon: 'flakes', steak: 'chunk', chicken: 'chunk', mushroom: 'slice', broccoli: 'crumb' } },
    ],
  },
  {
    id: 'soft-egg-soldiers', dropped: true, group: 20, name: 'egg and soldiers', short: 'soldiers', say: 'Soft-boiled in its cup, the yolk running, with buttered toast and {}.', into: 'the toast', courses: 'snack main', tables: 74, ware: 'plate', carrier: 'baguette butter', variants: 4, herbs: 0,
    slots: [
      { name: 'egg', from: 'eggs', need: true, fill: 'tint', words: { eggs: 'a fresh egg' } },
      { name: 'side', from: 'spinach avocado tomato mushroom cheese salmon chicken steak romaine broccoli pepper onion', max: 2, fill: 'heap', cut: { tomato: 'wedge', avocado: 'slice' }, now: { pile: true } },
    ],
  },
  // ---- H21 ----
  {
    id: 'mushroom-toast', group: 21, name: 'mushroom toast', say: 'Thick toast heaped with {}.', into: 'the toast', courses: 'starter snack', tables: 73, ware: 'board', carrier: 'baguette', variants: 3, herbs: 14, flecks: 26, seat: true, press: 0.75,
    slots: [
      { name: 'mushroom', from: 'mushroom', need: true, mass: 'mound', scale: 1.7, dense: 1.5 },
      { name: 'egg', from: 'eggs', fill: 'tint', words: { eggs: 'a poached egg' } },
      { name: 'leaf', from: 'spinach romaine cabbage', strew: true, n: 16, scale: 1.1 },
      { name: 'spread', from: 'cheese milk butter', fill: 'tint', words: { cheese: 'whipped cheese', milk: 'a milky cream', butter: 'melted butter' } },
    ],
    pours: [{ role: 'cream', kind: 'drape', over: 'mushroom-toast shell', reach: 3.9, deep: 0.8, lobes: 7, t: 0.16, need: 'spread' }, { role: 'eggYolk', kind: 'over', form: 'dome', over: '~egg', far: 2.3, down: 1.1, thick: 0.85, need: 'eggs' }],
    stack: ['^cream', 'mushroom', 'leaf', '~egg', '~egg2', '~egg3', '^eggYolk'],
    when: { egg: 'eggs' },
  },
  {
    id: 'ravioli', group: 21, name: 'ravioli', say: 'Plump, crimped pasta in sauce, filled with {}.', into: 'the pasta', courses: 'main starter', tables: 94, ware: 'plate', carrier: 'eggs', variants: 4, herbs: 7,
    slots: [
      { name: 'filling', from: 'cheese mushroom spinach steak chicken salmon', need: true, max: 2, fill: 'heap', n: 6, scale: 0.75, tint: 'core', strew: true },
      { name: 'sauce', from: 'tomato butter milk garlic', need: true, fill: 'tint', tint: 'sauce', words: { tomato: 'tomato sauce', butter: 'browned butter', milk: 'a creamy milk sauce', garlic: 'a garlic sauce' } },
      { name: 'spill', from: 'cheese mushroom spinach steak chicken salmon', again: true, max: 2, strew: true, n: 6, scale: 1.1 },
    ],
  },
  {
    id: 'chicken-wings', group: 21, name: 'chicken wings', say: 'Sticky, glazed wings piled up with a dip: {}.', into: 'the glaze', courses: 'snack starter main', tables: 69, ware: 'plate', variants: 4, herbs: 5,
    slots: [
      { name: 'wings', from: 'chicken', need: true, fill: 'tint', words: { chicken: 'crisp chicken' } },
      { name: 'dip', from: 'cheese tomato milk garlic butter', fill: 'tint', tint: 'dip', words: { cheese: 'a melted cheese dip', tomato: 'a tomato dip', milk: 'a creamy milk dip', garlic: 'a garlic dip', butter: 'a melted butter dip' } },
      { name: 'leaf', from: 'cabbage romaine spinach pepper avocado onion', fill: 'heap', now: { pile: true }, locked: { pile: true } },
      { name: 'lemon', from: 'lemon lime orange', fill: 'heap', n: 2 },
    ],
  },
  // ---- H22 ----
  {
    id: 'roast-chicken', group: 22, name: 'roast chicken', say: 'Roasted golden in its own jus, with {}.', into: 'the jus', courses: 'main', tables: 69, ware: 'plate', variants: 3, herbs: 11,
    slots: [
      { name: 'chicken', from: 'chicken', need: true, fill: 'tint', words: { chicken: 'crisp chicken skin' } },
      { name: 'potato', from: 'potato', fill: 'tint', words: { potato: 'potato as mash and fries' } },
      { name: 'veg', from: 'onion tomato pepper broccoli mushroom garlic cabbage spinach avocado romaine', max: 2, mass: 'mound', apart: true, scale: 1.7, dense: 1.1, cut: { broccoli: 'tip' } },
      { name: 'citrus', from: 'lemon orange lime apple pear peach grapes', cut: { lemon: 'wheel', orange: 'wheel', lime: 'wheel', apple: 'wedge', pear: 'half', peach: 'half' } },
    ],
    when: { mash: 'potato', fries: 'potato', gravy2: 'potato' },
  },
  {
    id: 'crepes', group: 22, name: 'crepes', say: 'Thin, lacy and folded, with {}.', into: 'the batter', courses: 'snack dessert', tables: 68, sweet: true, ware: 'plate', carrier: 'milk eggs', variants: 4,
    holds: { spinach: true, romaine: true, broccoli: true, potato: true, mushroom: 'mushroom caramel', onion: 'sweet onion jam' }, holdsIn: 'crepe',
    slots: [
      { name: 'fruit', from: 'fruit', need: true, max: 2, fill: 'heap' },
      { name: 'butter', from: 'butter', fill: 'tint', words: { butter: 'a melting pat of butter' } },
      { name: 'cream', from: 'milk' },
    ],
    also: (ids) => has(ids, 'milk eggs'),
    when: { butterPat: 'butter' },
  },
  {
    id: 'donut', group: 22, name: 'donut', say: 'Soft rings under a bright, shiny glaze, with {} and sprinkles.', into: 'the dough', courses: 'snack dessert', tables: 68, sweet: true, ware: 'plate', carrier: 'milk butter eggs', variants: 4, only: { '': ['v01'] },
    holds: { potato: true },
    slots: [
      { name: 'fruit', from: 'strawberry blueberries lemon lime orange peach apple pear grapes watermelon', need: true, max: 2, fill: 'tint', tint: 'donutGlaze', words: { strawberry: 'strawberry icing', blueberries: 'blueberry icing', lemon: 'lemon icing', lime: 'lime icing', orange: 'orange icing', peach: 'peach icing', apple: 'apple icing', pear: 'pear icing', grapes: 'grape icing', watermelon: 'watermelon icing' }, sweet: { avocado: 'avocado icing', tomato: 'tomato jam icing', pepper: 'sweet pepper icing', spinach: 'green spinach icing', mushroom: 'mushroom caramel icing' } },
    ],
    also: (ids) => has(ids, 'milk butter'),
  },
  // ---- H23 ----
  {
    id: 'scone', group: 23, name: 'scones', say: 'Split warm under jam and cream, with {}.', into: 'the dough', courses: 'snack dessert', tables: 68, sweet: true, ware: 'plate', carrier: 'butter milk eggs', variants: 4,
    holds: { potato: true, spinach: true, broccoli: true }, holdsIn: 'pastryCut',
    slots: [
      { name: 'top', from: 'strawberry blueberries peach apple pear orange lemon lime grapes', need: true, max: 2, fill: 'heap', n: 2, size: 1.9, tint: 'jam', sweet: { tomato: 'tomato jam', pepper: 'sweet pepper jam', onion: 'sweet onion jam' }, now: { fill: undefined, strew: true, n: 5, scale: 1.2, size: undefined, not: ['v04'] } },
      { name: 'fruit', from: 'fruit', again: true, max: 2, fill: 'heap', now: { off: true }, locked: { off: true } },
    ],
    also: (ids) => has(ids, 'butter milk'),
  },
  {
    id: 'pie-slice', group: 23, name: 'pie', say: 'A tall slice with {} oozing out, ice cream melting beside it.', into: 'the pastry', courses: 'dessert', tables: 63, sweet: true, ware: 'plate', carrier: 'butter eggs', variants: 4,
    slots: [
      { name: 'inside', from: 'apple pear peach blueberries strawberry grapes orange', need: true, max: 2, fill: 'tint', tint: 'fruitFill', sweet: { potato: 'a smooth, sweet potato custard', tomato: 'sweet tomato jam', onion: 'sweet onion jam', pepper: 'sweet pepper jam' } },
      { name: 'scoop', from: 'milk', fill: 'tint', words: { milk: 'sweet milk ice cream' } },
    ],
    also: (ids) => has(ids, 'butter eggs milk'),
  },
  {
    id: 'charred-broccoli', dropped: true, group: 23, name: 'charred broccoli', say: 'Roasted until the tips blacken, with {}.', into: 'the dressing', courses: 'starter main', tables: 76, ware: 'plate', variants: 4, herbs: 0,
    slots: [
      { name: 'broccoli', from: 'broccoli', need: true, fill: 'tint', words: { broccoli: 'whole broccoli florets' } },
      { name: 'melt', from: 'cheese', fill: 'tint', words: { cheese: 'melted cheese' } },
      { name: 'lemon', from: 'lemon lime orange', fill: 'heap', n: 2 },
      { name: 'garlic', from: 'garlic', fill: 'heap', n: 12 },
    ],
    when: { melt: 'cheese' },
  },
  // ---- H24 ----
  {
    id: 'toffee-apple', group: 24, name: 'toffee apple', say: 'On a stick, in a hard and shiny shell: {}.', into: 'the toffee', courses: 'dessert snack', tables: 74, sweet: true, ware: 'plate', tall: true, variants: 2,
    slots: [
      { name: 'apple', from: 'apple', need: true, fill: 'tint', words: { apple: 'a whole red apple' } },
      { name: 'topping', from: 'strawberry blueberries grapes orange peach pear lemon lime watermelon', max: 2, fill: 'tint', words: { strawberry: 'strawberry sugar', blueberries: 'blueberry sugar', grapes: 'grape sugar', orange: 'orange sugar', peach: 'peach sugar', pear: 'pear sugar', lemon: 'lemon sugar', lime: 'lime sugar', watermelon: 'watermelon sugar' } },
      { name: 'glaze', from: 'butter milk', fill: 'tint', words: { butter: 'butter caramel', milk: 'milk caramel' } },
    ],
  },
  {
    id: 'bento', group: 24, name: 'bento box', short: 'bento', say: 'Packed in neat compartments: {}.', courses: 'main snack', tables: 53, ware: 'own', variants: 2, min: 3, herbs: 0,
    slots: [
      { name: 'rice', from: 'rice', need: true, fill: 'tint', words: { rice: 'pressed rice' } },
      { name: 'main', from: 'chicken steak salmon eggs spinach cabbage broccoli pepper tomato mushroom onion avocado potato romaine cheese garlic', need: true, mass: 'square', scale: 1.45, dense: 1.1 },
      { name: 'veg', from: 'spinach cabbage broccoli pepper tomato mushroom onion avocado potato romaine eggs steak salmon fruit cheese garlic', need: true, mass: 'square', scale: 1.4, dense: 1.1 },
    ],
    also: (ids) => ids.length >= 3,
  },
  {
    id: 'quesadilla', group: 24, name: 'quesadilla', say: 'Toasted and cut, cheese stretching from the edge: {}.', into: 'the tortilla', courses: 'snack main starter', tables: 49, ware: 'board', carrier: 'baguette', variants: 3, herbs: 7,
    slots: [
      { name: 'cheese', from: 'cheese', need: true, fill: 'tint', words: { cheese: 'molten cheese' } },
      { name: 'filling', from: 'steak chicken mushroom pepper onion tomato spinach avocado eggs broccoli salmon potato', need: true, max: 2, into: true, scale: 1.05, dense: 1.5 },
    ],
    looks: { dip: { family: 'tomato-sauce' } },
  },
  // ---- H25 ----
  {
    id: 'french-toast', group: 25, name: 'French toast', say: 'Soaked in egg and fried golden, under syrup, with {}.', into: 'the custard', courses: 'snack dessert', tables: 44, sweet: true, ware: 'plate', carrier: 'baguette', variants: 2,
    slots: [
      { name: 'egg', from: 'eggs', need: true, fill: 'tint', words: { eggs: 'a rich egg custard' } },
      { name: 'cream', from: 'milk', sink: 0.2 },
      { name: 'fruit', from: 'fruit', max: 2, fill: 'heap' },
      { name: 'butter', from: 'butter', fill: 'tint', words: { butter: 'a melting pat of butter' } },
    ],
    also: (ids) => ids.length >= 2,
    pours: [{ role: 'syrup', kind: 'over', form: 'stack', over: 'pour' }],
    stack: ['^syrup', 'cream', 'fruit', '~pat'],
    when: { butterPat: 'butter' },
  },
  {
    id: 'shawarma', group: 25, name: 'shawarma', say: 'Shaved from the spit under a pale sauce: {}.', into: 'the flatbread', courses: 'main snack', tables: 58, ware: 'plate', carrier: 'baguette', variants: 2, herbs: 7,
    slots: [
      { name: 'meat', from: 'chicken steak', need: true, max: 2, fill: 'tint', tint: 'core', words: { chicken: 'shaved roast chicken', steak: 'shaved roast steak' } },
      { name: 'veg', from: 'tomato onion cabbage romaine avocado pepper potato spinach mushroom broccoli', need: true, max: 2, fill: 'heap', apart: true, cut: { tomato: 'wedge', onion: 'ring', cabbage: 'shred', avocado: 'slice', potato: 'wedge' }, now: { pile: true, not: ['v02'] } },
      { name: 'mouth', from: 'chicken steak', again: true, into: true, scale: 1.2, dense: 1.4 },
      { name: 'within', from: 'tomato onion cabbage romaine avocado pepper potato spinach mushroom broccoli', again: true, max: 2, join: 'mouth' },
      { name: 'sauce', from: 'milk cheese garlic', fill: 'tint', words: { milk: 'a creamy milk sauce', cheese: 'a whipped cheese sauce', garlic: 'a garlic sauce' } },
    ],
    hide: { sauce: true },
    pours: [{ role: 'sauce', kind: 'zigzag', over: 'sauce', turns: 5, t: 0.24 }],
  },
  {
    id: 'coleslaw', group: 25, name: 'slaw', say: 'Shredded fine and tossed in a creamy dressing: {}.', into: 'the dressing', courses: 'starter snack', tables: 86, ware: 'plate', variants: 4, herbs: 4,
    // (Always in a bowl of its own, 29 Dec; v01, on its plate, is the one the user called finished.)
    bare: ['v02', 'v03', 'v04'], keptOnly: ['v01'], stack: ['~leaves'], looks: { stone: GLAZES.peach },
    slots: [
      { name: 'cabbage', from: 'cabbage', need: true, fill: 'tint', words: { cabbage: 'crisp cabbage' } },
      { name: 'mix', from: 'onion pepper apple pear tomato orange grapes broccoli avocado lemon lime peach spinach romaine mushroom chicken', need: true, max: 2, fill: 'heap', n: 6, scale: 0.8, tint: 'slawMix', cut: { apple: 'slice' }, now: { fill: 'lay', fixed: true, touch: true, cut: { apple: 'slice', mushroom: 'slice', tomato: 'half', avocado: 'slice', orange: 'wheel', lemon: 'wheel', lime: 'wheel', chicken: 'torn' } } },
      { name: 'dressing', from: 'milk cheese', fill: 'tint', words: { milk: 'a milky dressing', cheese: 'a cheese dressing' } },
    ],
  },
  // ---- H26 ----
  {
    id: 'fried-rice', group: 26, name: 'fried rice', say: 'Tossed golden over a high flame with peas, carrot and {}.', courses: 'main snack', tables: 55, ware: 'own', variants: 2, min: 2, herbs: 10, seat: true, press: 0.2,
    slots: [
      { name: 'rice', from: 'rice', need: true, fill: 'tint', words: { rice: 'golden rice' } },
      { name: 'egg', from: 'eggs', fill: 'tint', words: { eggs: 'a fried egg' } },
      { name: 'veg', from: 'pepper onion broccoli cabbage spinach tomato mushroom garlic potato avocado romaine cheese salmon', max: 2, strew: true, n: 17, scale: 1.35, cut: { onion: 'dice' } },
      { name: 'protein', from: 'chicken steak', sink: 0.7, cut: { steak: 'done' } },
    ],
    when: { egg: 'eggs' },
  },
  {
    id: 'mochi', group: 26, name: 'mochi', say: 'Soft, chewy rice dough, one cut open on {}.', into: 'the filling', courses: 'dessert snack', tables: 40, sweet: true, ware: 'plate', variants: 2,
    slots: [
      { name: 'dough', from: 'rice', need: true, fill: 'tint', words: { rice: 'sweet rice' } },
      { name: 'heart', from: 'strawberry blueberries peach grapes apple orange pear lemon lime watermelon', need: true, max: 2, fill: 'tint', tint: 'mochi2 mochiFill', words: { strawberry: 'strawberry paste', blueberries: 'blueberry paste', peach: 'peach paste', grapes: 'grape paste', apple: 'apple paste', orange: 'orange paste', pear: 'pear paste', lemon: 'lemon paste', lime: 'lime paste', watermelon: 'watermelon paste' }, sweet: { avocado: 'avocado cream', potato: 'potato paste', spinach: 'spinach paste', tomato: 'tomato jam', pepper: 'sweet pepper jam', onion: 'sweet onion jam', mushroom: 'mushroom caramel' } },
    ],
  },
  {
    id: 'pavlova', group: 26, name: 'pavlova', say: 'Crisp meringue and clouds of cream piled with {}.', into: 'the meringue', courses: 'dessert', tables: 37, sweet: true, ware: 'plate', variants: 2, herbs: 3,
    slots: [
      { name: 'meringue', from: 'eggs', need: true, fill: 'tint', words: { eggs: 'whipped egg white' } },
      { name: 'fruit', from: 'fruit', need: true, max: 3, fill: 'heap', dense: 1.3, tint: 'coulis' },
      { name: 'cream', from: 'milk', fill: 'tint', words: { milk: 'whipped milk cream' } },
    ],
    pours: [{ role: 'coulis', kind: 'over', form: 'stack', over: 'pour', fit: true }],
    stack: ['^coulis', 'fruit'],
  },
  // ---- H27 ----
  {
    id: 'cheesecake-jar', group: 27, name: 'cheesecake jar', short: 'cheesecake', say: 'Layered in a little jar: {}.', into: 'the crumb', courses: 'dessert snack', tables: 36, sweet: true, ware: 'plate', tall: true, variants: 2,
    slots: [
      { name: 'cream', from: 'cheese', need: true, fill: 'tint', words: { cheese: 'whipped sweet cheese' } },
      { name: 'band', from: 'fruit', need: true, max: 2, into: true, scale: 0.95, dense: 1.1, tint: 'fruitFill' },
      { name: 'fruit', from: 'fruit', again: true, max: 2, strew: true, n: 9, scale: 1.25 },
      { name: 'crumb', from: 'baguette butter', fill: 'tint', words: { baguette: 'toasted bread crumbs', butter: 'a butter crumble' } },
    ],
    when: { cheesecake2: '!crumb' },
  },
  {
    id: 'curry-rice', group: 27, name: 'curry with rice', short: 'curry', say: 'A glossy, golden curry round a mound of rice, with {}.', into: 'the curry', courses: 'main', tables: 36, ware: 'own', variants: 2, min: 2, herbs: 10,
    slots: [
      { name: 'rice', from: 'rice', need: true, fill: 'tint', words: { rice: 'steamed rice' } },
      { name: 'pieces', from: 'chicken steak salmon potato spinach tomato mushroom broccoli cheese pepper onion cabbage avocado garlic eggs', need: true, max: 2, strew: true, n: 9, scale: 2.0 },
      { name: 'cream', from: 'milk', fill: 'tint', words: { milk: 'a swirl of milk cream' } },
    ],
    pours: [{ role: 'cream', kind: 'zigzag', over: 'pour', turns: 4, t: 0.17 }],
  },
  {
    id: 'croque-monsieur', group: 27, name: 'croque monsieur', short: 'croque', say: 'Grilled under a bubbling, golden top: {}.', into: 'the toast', courses: 'main snack', tables: 35, ware: 'plate', carrier: 'baguette', variants: 3, cut: ['v03'], herbs: 4,
    slots: [
      { name: 'cheese', from: 'cheese', need: true, cut: { cheese: 'sheet' }, words: { cheese: 'molten cheese' } },
      { name: 'filling', from: 'chicken steak salmon mushroom tomato spinach onion pepper avocado', need: true, max: 2, cut: { salmon: 'ribbon', steak: 'mass', chicken: 'mass', mushroom: 'mass', spinach: 'frillsquare' } },
      { name: 'egg', from: 'eggs', fill: 'tint', words: { eggs: 'a fried egg' } },
      { name: 'sauce', from: 'milk butter', fill: 'tint', words: { milk: 'a creamy milk sauce', butter: 'melted butter' } },
    ],
    layers: { order: ['filling', 'cheese', '~top'], foot: [9.2, 9.2], square: true, thick: 1.4 },
    pours: [{ role: 'gratin', kind: 'drape', over: '~top', reach: 4.6, deep: 1.7, lobes: 8, t: 0.3 }],
    stack: ['^gratin', '~egg'],
    only: { eggs: ['v02'], '': ['v01', 'v03'] },
    when: { egg: 'eggs' },
    looks: TOASTED,
  },
  // ---- H28 ----
  {
    id: 'katsu', group: 28, name: 'katsu', say: 'Crumbed, fried and sliced over a bowl of rice, under a dark sauce: {}.', into: 'the crumb', courses: 'main', tables: 35, ware: 'own', carrier: 'baguette eggs', variants: 2, herbs: 6, seat: true, press: 0.35,
    slots: [
      { name: 'cutlet', from: 'chicken steak salmon', need: true, fill: 'tint', tint: 'inner', words: { chicken: 'a chicken cutlet', steak: 'a steak cutlet', salmon: 'a salmon cutlet' } },
      { name: 'rice', from: 'rice', fill: 'tint', words: { rice: 'steamed rice' } },
      { name: 'slaw', from: 'cabbage romaine spinach onion broccoli tomato pepper', mass: 'mound', dense: 1.4 },
    ],
    also: (ids) => has(ids, 'rice cabbage'),
    stack: ['slaw', '~cutlet', '^gravy'],
    pours: [{ role: 'gravy', kind: 'zigzag', over: 'pour', turns: 7, t: 0.2 }],
  },
  {
    id: 'cheese-fondue', dropped: true, group: 28, name: 'fondue', say: 'A bubbling pot of {}, for dipping.', into: 'the dippers', courses: 'snack starter main', tables: 34, ware: 'board', variants: 4, herbs: 0,
    slots: [
      { name: 'cheese', from: 'cheese', need: true, fill: 'tint', words: { cheese: 'molten cheese' } },
      { name: 'dippers', from: 'baguette broccoli potato apple pear grapes mushroom tomato pepper onion chicken steak peach', need: true, max: 3, fill: 'heap', apart: true, cut: { baguette: 'cube', mushroom: 'half', tomato: 'wedge', steak: 'cube', onion: 'wedge' } },
    ],
  },
  {
    id: 'enchiladas', group: 28, name: 'enchiladas', say: 'Rolled and baked under red sauce, full of {}.', into: 'the tortillas', courses: 'main', tables: 32, ware: 'plate', carrier: 'baguette', variants: 2, herbs: 9,
    slots: [
      { name: 'sauce', from: 'tomato', need: true, fill: 'tint', words: { tomato: 'tomato sauce' } },
      { name: 'filling', from: 'chicken steak mushroom spinach pepper onion potato avocado broccoli eggs salmon cheese', need: true, into: true, dense: 1.5 },
      { name: 'garnish', from: 'avocado onion pepper chicken steak mushroom spinach potato broccoli salmon eggs', again: true, max: 2, strew: true, n: 9, scale: 1.05 },
      { name: 'top', from: 'cheese', again: true, fill: 'tint', words: { cheese: 'melted cheese' } },
    ],
    pours: [{ role: 'red', kind: 'drape', over: 'red', reach: 2.6, deep: 3.0, lobes: 6, t: 0.2 }, { role: 'melt', kind: 'drape', over: 'melt', reach: 4.2, deep: 3.4, lobes: 10, t: 0.16, need: 'cheese' }],
    stack: ['^red', '^melt', 'garnish'],
    bare: ['v01'],
  },
  // ---- H29 ----
  {
    id: 'granola-bowl', group: 29, name: 'granola bowl', short: 'granola', say: 'Cool yoghurt rippled with fruit, under crunchy clusters, almonds and coconut, with {}.', into: 'the granola', courses: 'snack dessert', tables: 32, sweet: true, ware: 'own', carrier: 'baguette butter', variants: 2,
    slots: [
      { name: 'yoghurt', from: 'milk', need: true, fill: 'tint', words: { milk: 'thick milk yoghurt' } },
      { name: 'fruit', from: 'fruit', need: true, max: 3, fill: 'fan', apart: true, size: 2.7, tint: 'fruitFill' },
      { name: 'beside', from: 'fruit', again: true, max: 2, strew: true, n: 5, scale: 1.2 },
    ],
  },
  {
    id: 'guacamole-chips', group: 29, name: 'guacamole', say: 'Smashed chunky with corn chips for scooping: {}.', into: 'the chips', courses: 'starter snack', tables: 32, ware: 'board', variants: 4, herbs: 6,
    slots: [
      { name: 'avocado', from: 'avocado', need: true, fill: 'tint', words: { avocado: 'ripe avocado' } },
      { name: 'mix', from: 'tomato onion pepper garlic cheese broccoli mushroom', need: true, max: 2, fill: 'heap', scale: 0.75, n: 9, sink: 0.35 },
      { name: 'lime', from: 'lime lemon', fill: 'heap', n: 2 },
    ],
  },
  {
    id: 'samosa', group: 29, name: 'samosas', say: 'Crisp, blistered pastry folded round {}, with a dip.', into: 'the pastry', courses: 'starter snack', tables: 30, ware: 'plate', carrier: 'butter', variants: 2, herbs: 8,
    slots: [
      { name: 'potato', from: 'potato', need: true, fill: 'tint', words: { potato: 'spiced potato' } },
      { name: 'filling', from: 'spinach steak chicken cheese onion broccoli cabbage pepper mushroom salmon tomato garlic', need: true, fill: 'tint' },
      { name: 'dip', from: 'tomato milk garlic', fill: 'tint', tint: 'dip', words: { tomato: 'a tomato dip', milk: 'a creamy milk dip', garlic: 'a garlic dip' } },
      { name: 'tuft', from: 'spinach cabbage romaine onion', again: true, cut: { spinach: 'tuft', cabbage: 'tuft', romaine: 'tuft', onion: 'ring' } },
    ],
    looks: { dip: { family: 'chili-oil' } },
  },
  // ---- H30 ----
  {
    id: 'onigiri', group: 30, name: 'onigiri', say: 'Pressed by hand round {} and wrapped in seaweed.', courses: 'snack starter main', tables: 39, ware: 'slate', variants: 2, min: 2, herbs: 0,
    slots: [
      { name: 'rice', from: 'rice', need: true, fill: 'tint', words: { rice: 'warm rice' } },
      { name: 'filling', from: 'salmon chicken steak eggs avocado spinach mushroom pepper tomato broccoli cheese', need: true, max: 2, fill: 'tint', words: { salmon: 'flaked salmon', chicken: 'shredded chicken', steak: 'seared steak', eggs: 'soft egg', avocado: 'ripe avocado', spinach: 'spinach', mushroom: 'mushroom', pepper: 'sweet pepper', tomato: 'tomato', broccoli: 'broccoli', cheese: 'cheese' } },
      { name: 'side', from: 'cabbage onion lemon lime potato garlic romaine', cut: { cabbage: 'tuft', romaine: 'tuft', onion: 'ring', potato: 'wedge' }, now: { pile: true } },
    ],
  },
  {
    id: 'salmon-veg', group: 30, name: 'roast salmon', say: 'Roasted until it flakes, under a spoon of butter sauce, beside {}.', into: 'the sauce', courses: 'main', tables: 39, ware: 'plate', variants: 4, min: 2, herbs: 6,
    slots: [
      { name: 'salmon', from: 'salmon', need: true, cut: { salmon: 'fillet' } },
      { name: 'veg', from: 'broccoli pepper tomato onion potato spinach mushroom avocado cabbage garlic romaine', need: true, max: 2, fill: 'heap', apart: true, dense: 1.3, cut: { tomato: 'half', potato: 'wedge', onion: 'wedge' } },
      { name: 'lemon', from: 'lemon lime orange', fill: 'heap', n: 2 },
      { name: 'onTop', from: 'lemon lime orange', again: true, fill: 'fan', n: 3, size: 3.2, cut: { lemon: 'wheel', lime: 'wheel', orange: 'wheel' } },
    ],
    pours: [{ role: 'butterSauce', kind: 'over', form: 'flat', over: 'spoon', far: 3.0, down: 1.1, thick: 0.75, in: ['v01'] }],
    stack: ['salmon', '^butterSauce', 'onTop', 'veg', 'lemon'],
    flecks: 14,
  },
  {
    id: 'calzone', group: 30, name: 'calzone', say: 'Folded, crimped and blistered, cut to show {}.', into: 'the dough', courses: 'main snack', tables: 29, ware: 'board', carrier: 'baguette', variants: 2, only: { '': ['v01'] }, herbs: 7,
    slots: [
      { name: 'inside', from: 'mushroom spinach steak chicken pepper onion salmon broccoli potato tomato cheese', need: true, max: 2, into: true, dense: 1.6, scale: 0.8, body: 'melt' },
      { name: 'cheese', from: 'cheese', again: true, join: 'inside', words: { cheese: 'melting cheese' } },
      { name: 'sauce', from: 'tomato', fill: 'tint', words: { tomato: 'tomato sauce' } },
    ],
    also: (ids) => has(ids, 'cheese mushroom spinach tomato', 2),
    looks: { dip: { family: 'tomato-sauce' } },
  },
  // ---- H31 ----
  {
    id: 'breakfast-plate', group: 31, name: 'breakfast plate', short: 'breakfast', say: 'The full English, with sausages, beans and grilled tomato: {}.', into: 'the toast', courses: 'main snack', tables: 28, ware: 'plate', variants: 1, min: 3, herbs: 6,
    slots: [
      { name: 'egg', from: 'eggs', need: true, fill: 'tint', words: { eggs: 'two fried eggs' } },
      { name: 'meat', from: 'steak chicken', need: true, cut: { steak: 'done' } },
      // (The plate's own two grilled halves are the tomato: a third lay in the steak.)
      { name: 'tomato', from: 'tomato', fill: 'tint', words: { tomato: 'tomato halves' } },
      { name: 'mushroom', from: 'mushroom', fill: 'heap' },
      { name: 'toast', from: 'baguette', fill: 'tint', words: { baguette: 'buttered toast' } },
      { name: 'potato', from: 'potato', fill: 'heap' },
      { name: 'leaf', from: 'spinach', cut: { spinach: 'salad' } },
    ],
  },
  {
    id: 'bagel-lox', group: 31, name: 'bagel', say: 'A seeded bagel under a thick schmear, with {}.', into: 'the bagel', courses: 'snack starter', tables: 26, ware: 'board', carrier: 'baguette', variants: 4, min: 2, herbs: 6,
    slots: [
      { name: 'salmon', from: 'salmon', need: true, cut: { salmon: 'ribbon' } },
      { name: 'veg', from: 'onion tomato avocado pepper spinach romaine cabbage', max: 2 },
      { name: 'spread', from: 'cheese milk', fill: 'tint', words: { cheese: 'whipped cheese', milk: 'soft milk cream' } },
      { name: 'lemon', from: 'lemon lime', fill: 'heap', n: 2 },
    ],
    layers: { order: ['salmon', 'veg', '~top'], foot: [8.8, 8.8] },
  },
  {
    id: 'pad-thai', group: 31, name: 'pad thai', short: 'pad thai', say: 'Flat noodles tossed hot and heaped in a bowl, with peanuts, sprouts and {}.', into: 'the noodles', courses: 'main', tables: 25, ware: 'own', variants: 2, herbs: 9,
    slots: [
      { name: 'noodles', from: 'rice', fill: 'tint', words: { rice: 'rice noodles' } },
      { name: 'egg', from: 'eggs', strew: true, n: 8, scale: 1.4 },
      { name: 'protein', from: 'chicken salmon steak', fill: 'fan', n: 6, sink: 0.6, cut: { salmon: 'sashimi', steak: 'done' } },
      { name: 'veg', from: 'cabbage onion pepper broccoli spinach mushroom tomato garlic', max: 2, strew: true, n: 14, scale: 1.2 },
      { name: 'lime', from: 'lime lemon', fill: 'row', n: 2, cut: { lime: 'wedge', lemon: 'wedge' } },
    ],
    also: (ids) => has(ids, 'rice eggs') && has(ids, 'chicken salmon steak eggs') && has(ids, 'cabbage onion pepper broccoli lime lemon'),
    stack: ['veg', 'egg', 'protein', 'lime'],
  },
  // ---- H32 ----
  {
    id: 'fish-tacos', group: 32, name: 'fish tacos', say: 'Crisp battered fish folded into soft shells with {}.', into: 'the shells', courses: 'main snack', tables: 24, ware: 'board', carrier: 'baguette', variants: 4, min: 2, herbs: 6,
    slots: [
      { name: 'fish', from: 'salmon', need: true, fill: 'tint', words: { salmon: 'battered salmon' } },
      { name: 'slaw', from: 'cabbage romaine spinach', fill: 'heap', scale: 0.7, sink: 0.3 },
      { name: 'toppings', from: 'avocado tomato onion pepper cheese', max: 2, fill: 'heap', scale: 0.66, dense: 1.2, sink: 0.3 },
      { name: 'lime', from: 'lime lemon', fill: 'heap', n: 2 },
    ],
    also: (ids) => has(ids, 'cabbage romaine avocado tomato onion'),
  },
  {
    id: 'panna-cotta', group: 32, name: 'panna cotta', say: 'Barely set and wobbling in a bright pool of coulis: {}.', into: 'the cream', courses: 'dessert', tables: 32, sweet: true, ware: 'plate', variants: 4,
    slots: [
      { name: 'dome', from: 'milk', need: true, fill: 'tint', words: { milk: 'sweet set milk' } },
      { name: 'fruit', from: 'fruit', need: true, max: 2, fill: 'heap', n: 3, tint: 'coulis', sweet: { tomato: 'a tomato coulis', pepper: 'a sweet pepper coulis', avocado: 'an avocado cream' }, now: { fill: undefined, strew: true, n: 6, scale: 1.25, not: ['v02'] } },
      { name: 'beside', from: 'fruit', again: true, max: 2, fill: 'heap', n: 3, now: { offIn: ['v02', 'v04'] } },
    ],
    only: { '': ['v01', 'v02'] },
    ghost: { coulis: ['v01'] },
    pours: [{ role: 'coulis', kind: 'pool', over: 'pool', under: true, reach: 1, deep: 0.12, t: 0.24, in: ['v01'] }, { role: 'coulis', kind: 'over', form: 'dome', over: 'pour', under: true, down: 1.15, in: ['v01'] }],
  },
  {
    id: 'crumble', group: 32, name: 'crumble', say: 'Baked until the juices bubble under a golden crust, with {}.', into: 'the crumble', courses: 'dessert', tables: 22, sweet: true, ware: 'plate', carrier: 'baguette', variants: 4,
    slots: [
      // (The jar's mouth is 6 cm wide: its wedges are fanned round in a ring, where a heap climbed into a tower.)
      { name: 'fruit', from: 'apple pear peach blueberries strawberry orange grapes', need: true, max: 2, fill: 'heap', n: 4, tint: 'fruitFill', in: { v04: { fill: 'ring', n: undefined } }, now: { fill: undefined, strew: true, n: 7, scale: 1.5, not: ['v04'] } },
      { name: 'crumb', from: 'butter', need: true, fill: 'tint', words: { butter: 'a butter crumble' } },
      { name: 'cream', from: 'milk' },
    ],
  },
  // ---- H33 ----
  {
    id: 'gnocchi', group: 33, name: 'gnocchi', say: 'Ridged pillows, seared on one side and tossed with {}.', into: 'the dough', courses: 'main starter', tables: 26, ware: 'plate', carrier: 'eggs', variants: 3, min: 2, herbs: 10, bare: ['v01', 'v02', 'v03'],
    slots: [
      { name: 'gnocchi', from: 'potato', need: true, fill: 'tint', words: { potato: 'soft potato' } },
      { name: 'sauce', from: 'tomato butter cheese milk garlic', fill: 'tint', tint: 'sauce', words: { tomato: 'tomato sauce', butter: 'browned butter', cheese: 'a melted cheese sauce', milk: 'a creamy milk sauce', garlic: 'a garlic sauce' } },
      { name: 'leaf', from: 'spinach romaine cabbage', strew: true, n: 11, scale: 1.2 },
      { name: 'veg', from: 'mushroom pepper broccoli onion chicken steak salmon avocado', max: 2, strew: true, n: 13, scale: 1.4 },
      { name: 'crumble', from: 'cheese', again: true, strew: true, n: 12 },
    ],
  },
  {
    id: 'pierogi', group: 33, name: 'pierogi', say: 'Pinched shut and fried golden, filled with {}.', into: 'the dough', courses: 'main starter', tables: 25, ware: 'plate', carrier: 'eggs butter', variants: 2, min: 2, herbs: 13, bare: ['v02'],
    slots: [
      { name: 'potato', from: 'potato', need: true, fill: 'tint', words: { potato: 'smooth potato' } },
      { name: 'spill', from: 'cheese mushroom cabbage spinach onion garlic chicken steak broccoli', need: true, strew: true, n: 16, scale: 1.1 },
      { name: 'cream', from: 'milk' },
    ],
    looks: { core: { family: 'mash' }, dough: { family: 'crumb', skin: { ...FLESH_SKIN, pale: '#fff3d2', green: '#eecb86', seared: 0.2 } } },
    pours: [{ role: 'garlicButter', kind: 'drape', over: 'pour', reach: 1.9, deep: 2.2, lobes: 6, t: 0.12 }],
    stack: ['^garlicButter', 'spill'],
  },
  {
    id: 'baked-eggs', group: 33, name: 'baked eggs', say: 'Set just until the yolk runs, over {}.', into: 'the cream', courses: 'snack starter main', tables: 18, ware: 'plate', carrier: 'baguette butter', variants: 3, min: 2, herbs: 11, bare: ['v01', 'v02', 'v03'], seat: true,
    slots: [
      { name: 'egg', from: 'eggs', need: true, fill: 'tint', words: { eggs: 'softly set eggs' } },
      { name: 'base', from: 'spinach tomato mushroom potato pepper onion broccoli salmon chicken steak avocado', max: 2, strew: true, n: 14, scale: 1.2 },
      { name: 'cheese', from: 'cheese', strew: true, n: 12 },
      { name: 'cream', from: 'milk', fill: 'tint', words: { milk: 'warm milk cream' } },
    ],
    stack: ['base', '~egg', '~egg2', 'cheese'],
  },
  // ---- H34 ----
  {
    id: 'garlic-bread', group: 34, name: 'garlic bread', say: 'Toasted until the edges crisp, spread with {}.', into: 'the loaf', courses: 'snack starter', tables: 16, ware: 'board', carrier: 'baguette', variants: 4, herbs: 0,
    slots: [
      { name: 'garlic', from: 'garlic', need: true, fill: 'heap', n: 8 },
      { name: 'butter', from: 'butter', fill: 'tint', words: { butter: 'melted butter' } },
      { name: 'cheese', from: 'cheese', fill: 'tint', words: { cheese: 'bubbling cheese' } },
      { name: 'extra', from: 'tomato mushroom onion spinach pepper', fill: 'heap', n: 6, scale: 0.75 },
    ],
    also: (ids) => has(ids, 'butter baguette cheese'),
    when: { melt: 'cheese' },
  },
  {
    id: 'cabbage-rolls', group: 34, name: 'cabbage rolls', say: 'Neat leaf parcels under red sauce, one cut open on {}.', into: 'the filling', courses: 'main starter', tables: 21, ware: 'plate', variants: 2, min: 2, herbs: 9,
    slots: [
      { name: 'wrap', from: 'cabbage', need: true, fill: 'tint', words: { cabbage: 'tender cabbage' } },
      { name: 'filling', from: 'steak chicken mushroom salmon', into: true, dense: 1.3, body: 'grains' },
      { name: 'rice', from: 'rice', join: 'filling', words: { rice: 'steamed rice' } },
      { name: 'sauce', from: 'tomato', fill: 'tint', words: { tomato: 'tomato sauce' } },
      { name: 'top', from: 'cheese', strew: true, n: 14, words: { cheese: 'grated cheese' } },
    ],
    also: (ids) => has(ids, 'rice steak chicken'),
    pours: [{ role: 'red', kind: 'drape', over: 'red', reach: 2.9, deep: 2.2, lobes: 7, wide: 1.2, t: 0.2 }],
    looks: { leafWrap: { family: 'cabbage-flesh', skin: { ...FLESH_SKIN, pale: '#f6f4c4', green: '#b4c964' } } },
    bare: ['v02'],
  },
  {
    id: 'pot-pie', group: 34, name: 'pot pie', say: 'A domed, golden crust over creamy {}.', into: 'the sauce and crust', courses: 'main', tables: 15, ware: 'own', tall: true, carrier: 'butter milk eggs', variants: 2, herbs: 0,
    slots: [
      { name: 'filling', from: 'chicken', need: true, fill: 'tint', words: { chicken: 'tender chicken' } },
      { name: 'spill', from: 'potato mushroom onion spinach broccoli pepper tomato garlic cabbage', need: true, max: 2, fill: 'tint', words: { potato: 'potato', mushroom: 'mushrooms', onion: 'onion', spinach: 'spinach', broccoli: 'broccoli', pepper: 'pepper', tomato: 'tomato', garlic: 'garlic', cabbage: 'cabbage' } },
    ],
  },
  // ---- H35 ----
  {
    id: 'chili-bowl', group: 35, name: 'chili', say: 'Simmered thick, dark and chunky with {}.', into: 'the bread', courses: 'main starter', tables: 19, ware: 'own', tall: true, carrier: 'baguette', variants: 2, min: 2, herbs: 9,
    slots: [
      { name: 'base', from: 'tomato', need: true, fill: 'tint', words: { tomato: 'slow-cooked tomato' } },
      { name: 'meat', from: 'steak mushroom chicken', strew: true, n: 17, scale: 1.3 },
      { name: 'veg', from: 'pepper onion garlic potato', max: 2, strew: true, n: 12, scale: 1.1 },
      { name: 'cream', from: 'milk', words: { milk: 'a spoon of milk cream' } },
      { name: 'top', from: 'cheese avocado', max: 2, strew: true, n: 13, scale: 1.1 },
    ],
    also: (ids) => has(ids, 'steak mushroom pepper onion'),
  },
  {
    id: 'lemon-meringue', group: 35, name: 'meringue pie', say: 'Sharp curd under toasted meringue peaks, with {}.', into: 'the crust', courses: 'dessert', tables: 14, sweet: true, ware: 'plate', carrier: 'butter', variants: 2,
    slots: [
      { name: 'citrus', from: 'lemon lime orange', need: true, max: 2, fill: 'row', n: 2, size: 4, tint: 'lemonCurd', cut: { lemon: 'wheel', lime: 'wheel', orange: 'wheel' }, now: { fill: 'tint', words: OF_ITSELF } },
      { name: 'meringue', from: 'eggs', need: true, fill: 'tint', words: { eggs: 'whipped egg white' } },
    ],
  },
  {
    id: 'fajitas', group: 35, name: 'fajitas', say: 'Sizzling on hot iron with folded tortillas: {}.', into: 'the tortillas', courses: 'main', tables: 13, ware: 'own', carrier: 'baguette', variants: 4, min: 2, herbs: 7,
    slots: [
      { name: 'meat', from: 'steak chicken', need: true, fill: 'fan', cut: { steak: 'done' } },
      { name: 'veg', from: 'pepper onion tomato avocado', need: true, max: 2, strew: true, n: 26, scale: 1.6 },
      { name: 'side', from: 'cheese rice spinach romaine cabbage lime lemon avocado tomato', fill: 'heap', cut: { rice: 'tint' }, n: 6, words: { rice: 'steamed rice' }, now: { pile: true } },
    ],
    also: (ids) => has(ids, 'pepper onion'),
  },
  // ---- H36 ----
  {
    id: 'ratatouille', group: 36, name: 'ratatouille', say: 'Thin rounds laid in a spiral over red sauce: {}.', courses: 'main starter', tables: 13, ware: 'own', variants: 2, herbs: 11,
    slots: [
      { name: 'spiral', from: 'tomato potato onion pepper avocado mushroom', need: true, max: 3, fixed: true, sink: 0, cut: { tomato: 'wheel', potato: 'wheel', onion: 'wheel', pepper: 'wheel', avocado: 'slice', mushroom: 'slice' }, words: { pepper: 'sweet pepper' } },
      { name: 'cheese', from: 'cheese', strew: true, n: 12 },
      { name: 'garlic', from: 'garlic', fill: 'tint', words: { garlic: 'slow-cooked garlic' } },
    ],
    also: (ids) => ids.includes('tomato') && has(ids, 'potato onion pepper avocado'),
  },
  {
    id: 'biryani', group: 36, name: 'biryani', say: 'Steamed and layered in its bowl, gold and white, with {}.', courses: 'main', tables: 14, ware: 'own', variants: 2, min: 2, herbs: 12,
    slots: [
      { name: 'rice', from: 'rice', need: true, fill: 'tint', words: { rice: 'saffron rice' } },
      { name: 'protein', from: 'chicken steak salmon', need: true, strew: true, n: 11, scale: 2.1 },
      { name: 'onion', from: 'onion garlic tomato pepper potato mushroom spinach', max: 2, strew: true, n: 13, scale: 1.25 },
      { name: 'yoghurt', from: 'milk', sink: 0.3 },
    ],
  },
  {
    id: 'chicken-waffles', group: 36, name: 'chicken and waffles', short: 'waffles', say: 'Crumbed and fried on a crisp waffle, syrup running down: {}.', into: 'the batter', courses: 'main snack', tables: 12, ware: 'plate', carrier: 'milk eggs butter', variants: 4, herbs: 0,
    slots: [
      { name: 'chicken', from: 'chicken', need: true, fill: 'tint', words: { chicken: 'fried chicken' } },
      { name: 'side', from: 'fruit', again: false, fill: 'heap', now: { pile: true } },
    ],
    only: { '': ['v01', 'v02'] },
    pours: [{ role: 'syrup', kind: 'over', form: 'stack', over: 'pour', down: 0.6, thick: 0.8, tight: 1.5, wells: [-0.15, 6.7], in: ['v01'] }],
    stack: ['^syrup', '~a', '~b'],
    also: (ids) => has(ids, 'milk eggs butter'),
  },
  // ---- H37 ----
  {
    id: 'meatballs', group: 37, stars: 2, name: 'meatballs', say: 'Browned and simmered in red sauce: {}.', into: 'the meatballs', courses: 'main', tables: 8, ware: 'own', carrier: 'baguette eggs', variants: 2, min: 2, herbs: 10,
    slots: [
      { name: 'meatball', from: 'steak chicken', need: true, max: 2, fill: 'tint', words: { steak: 'steak meatballs', chicken: 'chicken meatballs' } },
      { name: 'sauce', from: 'tomato', need: true, fill: 'tint', words: { tomato: 'tomato sauce' } },
      { name: 'over', from: 'cheese spinach romaine', max: 2, strew: true, n: 15 },
    ],
    pours: [{ role: 'red2', kind: 'over', form: 'scoop', over: 'pour', far: 2.4, down: 1.6, in: ['v01'] }, { role: 'red2', kind: 'over', form: 'stack', over: 'pour', far: 5.2, least: 3.2, down: 0.8, in: ['v02'] }],
    stack: ['^red2', 'over'],
  },
  {
    id: 'lasagne', group: 37, stars: 2, name: 'lasagne', say: 'Baked in deep layers: {}.', into: 'the pasta', courses: 'main', tables: 7, ware: 'plate', carrier: 'eggs', variants: 2, min: 2, herbs: 6,
    slots: [
      { name: 'sauce', from: 'tomato', need: true, fill: 'tint', words: { tomato: 'tomato sauce' } },
      { name: 'cheese', from: 'cheese', need: true, fill: 'tint', words: { cheese: 'browned cheese' } },
      { name: 'topping', from: 'steak chicken mushroom spinach onion pepper broccoli potato salmon', strew: true, n: 8, scale: 0.75, tint: 'mince' },
      { name: 'white', from: 'milk butter', fill: 'tint', words: { milk: 'a white milk sauce', butter: 'a white butter sauce' } },
    ],
    pours: [{ role: 'red2', kind: 'pool', over: 'pool', reach: 1, deep: 0.14, t: 0.22 }, { role: 'red2', kind: 'over', form: 'flat', over: 'pour', down: 1.7 }],
    stack: ['^red2', 'topping'],
  },
  {
    id: 'paella', group: 37, name: 'paella', say: 'Golden rice in its wide pan, crowned with {}.', courses: 'main', tables: 6, stars: 2, ware: 'own', variants: 2, min: 2, herbs: 12,
    slots: [
      { name: 'rice', from: 'rice', need: true, fill: 'tint', words: { rice: 'saffron rice' } },
      { name: 'topping', from: 'salmon chicken steak pepper tomato onion garlic mushroom', need: true, max: 2, strew: true, n: 26, scale: 1.75 },
      { name: 'lemon', from: 'lemon lime', cut: { lemon: 'wedge', lime: 'wedge' }, sink: 0.4 },
    ],
    also: (ids) => has(ids, 'salmon chicken steak pepper tomato onion garlic mushroom', 2),
  },
  // ---- H38 ----
  {
    id: 'poutine', group: 38, stars: 2, name: 'poutine', say: 'Fries under squeaky curds and hot gravy: {}.', courses: 'snack main', tables: 6, ware: 'own', variants: 2, min: 2, herbs: 6, seat: true, press: 0.35,
    slots: [
      { name: 'fries', from: 'potato', need: true, fill: 'tint', words: { potato: 'crisp potato' } },
      { name: 'curds', from: 'cheese', need: true, fill: 'tint', words: { cheese: 'cheese curds' } },
      { name: 'gravyBits', from: 'steak mushroom chicken', strew: true, n: 9, scale: 1.1 },
      { name: 'topping', from: 'onion tomato spinach pepper broccoli avocado garlic', strew: true, n: 9 },
    ],
    pours: [{ role: 'gravy', kind: 'drape', over: 'pour', reach: 3.6, deep: 3.8, lobes: 9, t: 0.2 }],
    stack: ['^gravy', '~c0', '~c1', '~c2', '~c3', '~c4', '~c5', '~c6', '~c7', '~c8', '~c9', '~c10', '~c11', '~c12', 'gravyBits', 'topping'],
  },
  {
    id: 'scotch-egg', group: 38, stars: 2, name: 'Scotch eggs', say: 'Crumbed, fried and halved to show the yolk: {}.', into: 'the crumb', courses: 'snack starter', tables: 6, ware: 'plate', carrier: 'baguette', variants: 4, min: 2, herbs: 5,
    slots: [
      { name: 'egg', from: 'eggs', need: true, fill: 'tint', words: { eggs: 'soft-boiled eggs' } },
      { name: 'meat', from: 'steak chicken', need: true, fill: 'tint', words: { steak: 'minced steak', chicken: 'minced chicken' } },
      { name: 'side', from: 'tomato cabbage onion romaine spinach pepper potato', fill: 'heap', cut: { tomato: 'wedge' }, now: { pile: true }, locked: { pile: true } },
    ],
  },
  {
    id: 'rice-pudding', group: 38, stars: 2, name: 'rice pudding', say: 'Creamy and slow-cooked under a golden skin, with {}.', into: 'the pudding', courses: 'dessert', tables: 7, sweet: true, ware: 'own', variants: 4, min: 2,
    holds: { potato: true, spinach: true, avocado: true },
    slots: [
      { name: 'pudding', from: 'rice', need: true, fill: 'tint', words: { rice: 'soft rice' } },
      { name: 'milk', from: 'milk', need: true, fill: 'tint', words: { milk: 'sweet milk' } },
      { name: 'fruit', from: 'fruit', max: 2, fill: 'heap', n: 4, tint: 'jam', sweet: { tomato: 'tomato jam', pepper: 'sweet pepper jam', onion: 'sweet onion jam' }, now: { fill: undefined, clear: ['v03'], strew: true, n: 7, scale: 1.35 } },
      { name: 'beside', from: 'fruit', again: true, max: 2, fill: 'heap', now: { off: true } },
    ],
    when: { jam: 'fruit' },
  },
  // ---- H39 ----
  {
    id: 'fish-chips', group: 39, stars: 2, name: 'fish and chips', short: 'and chips', say: 'A crisp, blistered fillet beside thick chips: {}.', into: 'the batter', courses: 'main', tables: 5, ware: 'plate', carrier: 'eggs', variants: 2, min: 2, herbs: 0,
    slots: [
      { name: 'fish', from: 'salmon', need: true, fill: 'tint', words: { salmon: 'battered salmon' } },
      { name: 'chips', from: 'potato', need: true, fill: 'tint', words: { potato: 'golden potato chips' } },
      { name: 'lemon', from: 'lemon lime', fill: 'heap', n: 2 },
      { name: 'side', from: 'cabbage tomato onion spinach broccoli romaine pepper', fill: 'heap', now: { pile: true } },
    ],
  },
  {
    id: 'mac-cheese', group: 39, stars: 2, name: 'mac and cheese', short: 'mac', say: 'Macaroni in a glossy sauce under browned crumbs: {}.', into: 'the crumbs', courses: 'main snack', tables: 5, ware: 'own', carrier: 'baguette', variants: 4, min: 2, herbs: 4,
    slots: [
      { name: 'sauce', from: 'cheese', need: true, fill: 'tint', words: { cheese: 'molten cheese' } },
      { name: 'cream', from: 'milk butter', need: true, max: 2, fill: 'tint', words: { milk: 'a creamy milk sauce', butter: 'melted butter' } },
      { name: 'addin', from: 'broccoli tomato mushroom chicken steak spinach onion pepper potato salmon', fill: 'heap', scale: 0.8, n: 6 },
    ],
  },
  {
    id: 'poke-bowl', group: 39, stars: 2, name: 'poke bowl', say: 'Cool raw salmon over warm rice, tossed with {}.', courses: 'main starter', tables: 5, ware: 'own', variants: 3, min: 2, herbs: 7,
    slots: [
      { name: 'fish', from: 'salmon', need: true, fill: 'fan', n: 5, cut: { salmon: 'sashimi' }, size: 5.2, words: { salmon: 'thick slices of raw salmon' } },
      { name: 'rice', from: 'rice', need: true, fill: 'tint', words: { rice: 'seasoned rice' } },
      { name: 'mix', from: 'avocado cabbage pepper onion spinach tomato mushroom broccoli romaine salmon', again: true, need: true, max: 2, mass: 'mound', body: 'grains', scale: 1.5, dense: 1.1 },
      { name: 'fruit', from: 'watermelon lime lemon orange peach', fill: 'heap', n: 3 },
    ],
    stack: ['mix', 'fish', 'fruit'],
  },
  // ---- H40 ----
  {
    id: 'spanakopita', group: 40, stars: 2, name: 'spanakopita', say: 'Crackling layers of pastry round {}.', into: 'the pastry', courses: 'starter main', tables: 5, ware: 'plate', carrier: 'eggs butter', variants: 4, min: 2, herbs: 4,
    slots: [
      { name: 'spinach', from: 'spinach', need: true, fill: 'tint', words: { spinach: 'green spinach' } },
      { name: 'cheese', from: 'cheese', need: true, fill: 'tint', words: { cheese: 'crumbled cheese' } },
      { name: 'spill', from: 'spinach cheese', again: true, max: 2, fill: 'heap', n: 5, scale: 0.7, cut: { cheese: 'crumble' }, now: { off: true }, locked: { off: true } },
    ],
  },
  {
    id: 'steak-eggs', group: 40, stars: 2, name: 'steak and eggs', short: 'and eggs', say: 'Seared hard and sliced, with {}.', courses: 'main snack', tables: 6, ware: 'plate', variants: 2, min: 2, herbs: 9, seat: true, bare: ['v01'],
    slots: [
      { name: 'steak', from: 'steak', need: true, cut: { steak: 'done' } },
      { name: 'egg', from: 'eggs', need: true, fill: 'tint', words: { eggs: 'two fried eggs' } },
      { name: 'side', from: 'potato tomato mushroom spinach avocado pepper onion broccoli romaine', strew: true, n: 15, scale: 1.5, now: { pile: true } },
    ],
  },
  {
    id: 'arancini', group: 40, stars: 2, name: 'arancini', say: 'Fried golden and broken open on {}.', into: 'the crumb', courses: 'starter snack', tables: 4, ware: 'plate', carrier: 'baguette eggs', variants: 4, min: 2, herbs: 5,
    slots: [
      { name: 'rice', from: 'rice', need: true, fill: 'tint', words: { rice: 'soft rice' } },
      { name: 'cheese', from: 'cheese', need: true, fill: 'tint', words: { cheese: 'stretching cheese' } },
      { name: 'sauce', from: 'tomato', fill: 'tint', words: { tomato: 'tomato sauce' } },
      { name: 'leaf', from: 'spinach romaine', cut: { spinach: 'salad', romaine: 'salad' } },
    ],
    when: { red: 'tomato' },
  },
  // ---- H41 ----
  {
    id: 'creme-brulee', group: 41, stars: 2, name: 'creme brulee', say: 'Cold custard under a crackling sugar top: {}.', into: 'the custard', courses: 'dessert', tables: 4, sweet: true, ware: 'plate', variants: 4, min: 2,
    holds: { avocado: true, spinach: true, potato: true },
    slots: [
      { name: 'custard', from: 'eggs', need: true, fill: 'tint', words: { eggs: 'rich egg yolk' } },
      { name: 'milk', from: 'milk', need: true, fill: 'tint', words: { milk: 'sweet milk' } },
      { name: 'berries', from: 'strawberry blueberries peach apple pear orange grapes lemon lime watermelon', max: 2, fill: 'row', n: 3, size: 2.6, now: { pile: true, not: ['v01', 'v04'] }, locked: { pile: true, not: ['v01', 'v04'] } },
    ],
  },
  {
    id: 'dosa', group: 41, stars: 2, name: 'dosa', say: 'A long, crisp rice crepe rolled round {}, with two dips.', into: 'the batter', courses: 'main snack', tables: 4, ware: 'own', variants: 1, min: 2, herbs: 5,
    slots: [
      { name: 'crepe', from: 'rice', need: true, fill: 'tint', words: { rice: 'a rice batter' } },
      { name: 'filling', from: 'potato', need: true, into: true, dense: 1.5, words: { potato: 'spiced potato' } },
      { name: 'onion', from: 'onion pepper spinach cheese mushroom chicken', join: 'filling' },
      { name: 'dip', from: 'tomato milk', fill: 'tint', tint: 'dip', words: { tomato: 'a tomato dip', milk: 'a creamy milk dip' } },
    ],
  },
  {
    id: 'rosti-egg', group: 41, stars: 2, name: 'rosti', say: 'Shredded, fried crisp and topped: {}.', courses: 'main snack', tables: 4, ware: 'plate', variants: 4, only: { '': ['v01', 'v02', 'v03'] }, min: 2, herbs: 5,
    slots: [
      { name: 'rosti', from: 'potato', need: true, fill: 'tint', words: { potato: 'golden potato' } },
      { name: 'egg', from: 'eggs', need: true, fill: 'tint', words: { eggs: 'a fried egg' } },
      { name: 'topping', from: 'salmon spinach cheese avocado tomato mushroom onion chicken pepper', fill: 'heap', n: 8, scale: 0.8, cut: { salmon: 'ribbon', avocado: 'slice' }, now: { pile: true, not: ['v01', 'v02', 'v04'] } },
    ],
    stack: ['topping', '~egg', '~egg2'],
  },
  // ---- H42 ----
  {
    id: 'shepherds-pie', group: 42, stars: 2, name: 'cottage pie', say: 'Fork-ridged and browned over a dark, rich filling: {}.', into: 'the mash', courses: 'main', tables: 4, ware: 'plate', carrier: 'milk butter', variants: 4, min: 2, herbs: 4,
    slots: [
      { name: 'mash', from: 'potato', need: true, fill: 'tint', words: { potato: 'buttery potato mash' } },
      { name: 'filling', from: 'steak', need: true, fill: 'tint', words: { steak: 'minced steak' } },
      { name: 'veg', from: 'tomato onion pepper mushroom spinach broccoli cabbage', fill: 'heap', n: 4, scale: 0.8, now: { pile: true } },
      { name: 'cheese', from: 'cheese', fill: 'heap', n: 12, size: 1, cut: { cheese: 'crumble' } },
    ],
  },
  {
    id: 'steak-frites', group: 42, stars: 2, name: 'steak frites', short: 'frites', say: 'Rested, sliced and laid beside a heap of fries: {}.', courses: 'main', tables: 4, ware: 'plate', variants: 3, min: 2, herbs: 4,
    slots: [
      { name: 'steak', from: 'steak', need: true },
      { name: 'fries', from: 'potato', need: true, fill: 'tint', words: { potato: 'crisp potato fries' } },
      { name: 'butter', from: 'butter', fill: 'tint', words: { butter: 'a melting pat of butter' } },
      { name: 'side', from: 'romaine spinach cabbage tomato onion broccoli pepper mushroom', fill: 'heap', cut: { tomato: 'wedge', romaine: 'shred', spinach: 'shred', cabbage: 'shred' }, now: { pile: true } },
    ],
    stack: ['steak', '~pat'],
    seat: true,
    when: { butterPat: 'butter' },
  },
  {
    id: 'carbonara', group: 42, stars: 2, name: 'carbonara', say: 'Twirled in its glossy sauce under a whole yolk: {}.', into: 'the sauce', courses: 'main', tables: 3, ware: 'own', variants: 1, min: 2, herbs: 6, seat: true, press: 0.2,
    slots: [
      { name: 'yolk', from: 'eggs', need: true, fill: 'tint', words: { eggs: 'a raw egg yolk' } },
      { name: 'cheese', from: 'cheese', need: true, strew: true, n: 18 },
      { name: 'meat', from: 'chicken steak mushroom salmon broccoli spinach onion', strew: true, n: 12, scale: 1.25 },
    ],
    stack: ['meat', 'cheese', '~yolk'],
  },
  // ---- H43 ----
  {
    id: 'shakshuka-toast', group: 43, stars: 2, name: 'tomato egg toast', short: 'toast', say: 'Spicy red and running on thick toast: {}.', into: 'the toast', courses: 'snack main', tables: 3, ware: 'board', carrier: 'baguette', variants: 2, min: 2, herbs: 7, seat: true, press: 0.1,
    slots: [
      { name: 'tomato', from: 'tomato', need: true, strew: true, n: 11, scale: 0.9 },
      { name: 'egg', from: 'eggs', need: true, fill: 'tint', words: { eggs: 'a runny egg' } },
      { name: 'side', from: 'spinach pepper onion mushroom avocado cheese', strew: true, n: 11, scale: 1.1 },
    ],
    pours: [{ role: 'red', kind: 'drape', over: 'sauce', reach: 3.9, deep: 1.9, lobes: 6, wide: 1.3, t: 0.3 }],
    stack: ['^red', 'tomato', 'side', '~egg', '~egg2'],
  },
  {
    id: 'bibimbap', group: 43, stars: 2, name: 'bibimbap', say: 'Colour by colour in a hot stone pot, egg in the middle, with sprouts, carrot and chili paste: {}.', courses: 'main', tables: 1, ware: 'own', variants: 2, min: 3, herbs: 0, seat: true,
    slots: [
      { name: 'rice', from: 'rice', need: true, fill: 'tint', words: { rice: 'crisped rice' } },
      { name: 'egg', from: 'eggs', need: true, fill: 'tint', words: { eggs: 'a fried egg' } },
      { name: 'veg', from: 'spinach cabbage mushroom pepper onion tomato broccoli potato avocado', need: true, max: 2, mass: 'heap', apart: true, scale: 1.15, dense: 1.3 },
      { name: 'meat', from: 'steak chicken salmon spinach cabbage mushroom', again: true, mass: 'heap', scale: 1.15, dense: 1.3 },
    ],
    stack: ['veg', 'meat', '~egg'],
  },
  // ---- The final round ----
  {
    id: 'risotto', group: 44, stars: 2, name: 'risotto', say: 'Stirred slowly until it flows, with {}.', courses: 'main', tables: 60, ware: 'own', variants: 2, min: 2, herbs: 8,
    slots: [
      { name: 'rice', from: 'rice', need: true, fill: 'tint', words: { rice: 'creamy rice' } },
      { name: 'mix', from: 'pepper salmon mushroom spinach tomato broccoli onion chicken steak garlic cabbage potato avocado', need: true, max: 2, mass: 'bowl', body: 'risotto', scale: 1, dense: 0.5, cut: { pepper: 'dice', onion: 'dice' } },
      { name: 'over', from: 'cheese', need: true, strew: true, n: 12, words: { cheese: 'grated cheese' } },
    ],
  },
  // ---- H45: dishes for tables that had none (Round 66) ----
  {
    id: 'chilled-soup', group: 45, name: 'chilled soup', say: 'Blended smooth and served ice cold: {}.', courses: 'starter main snack', tables: 220, ware: 'own', tall: true, carrier: 'baguette', variants: 3, herbs: 5, share: { starter: 0.75, main: 0.93 },
    slots: [
      { name: 'base', from: 'watermelon strawberry peach grapes orange pear apple blueberries lime lemon tomato pepper', need: true, max: 2, fill: 'tint', tint: 'broth', words: { watermelon: 'sweet watermelon', strawberry: 'ripe strawberry', peach: 'ripe peach', grapes: 'ripe grapes', orange: 'bright orange', pear: 'ripe pear', apple: 'crisp apple', blueberries: 'dark blueberries', lime: 'sharp lime', lemon: 'sharp lemon', tomato: 'ripe tomato', pepper: 'sweet pepper' } },
      { name: 'float', from: 'watermelon strawberry peach grapes orange pear apple blueberries lime lemon tomato pepper', again: true, max: 2, fill: 'heap', n: 4, scale: 0.8, sink: 0.45, one: true, cut: { apple: 'slice', pear: 'slice', peach: 'slice', orange: 'wheel', lemon: 'wheel', lime: 'wheel' } },
      { name: 'croutons', from: 'baguette', strew: true, n: 7, scale: 1.5, words: { baguette: 'golden bread croutons' } },
      { name: 'garlic', from: 'garlic', fill: 'tint', words: { garlic: 'a little garlic' } },
      { name: 'cream', from: 'milk', fill: 'tint', words: { milk: 'a swirl of milk' } },
      { name: 'leaf', from: 'romaine spinach', cut: { romaine: 'tuft', spinach: 'tuft' }, sink: 0.4 },
    ],
    // (A soup of ripe fruit, sharpened by a citrus and never made of one alone; nothing stands beside it.)
    also: (ids) => has(ids, 'watermelon strawberry peach grapes orange pear apple blueberries') && ids.every((id) => has([id], `${FRUITS} tomato pepper garlic milk butter baguette romaine spinach`)),
    when: { cream: 'milk' },
  },
  {
    id: 'summer-rolls', group: 45, name: 'summer rolls', say: 'Soft rice paper rolled tight and cut to show {}, with a dip.', into: 'the dip', courses: 'starter main snack', tables: 180, ware: 'plate', carrier: 'butter milk', variants: 2, herbs: 6,
    slots: [
      { name: 'rice', from: 'rice', need: true, fill: 'tint', words: { rice: 'rice noodles' } },
      { name: 'filling', from: 'salmon chicken steak eggs avocado pepper mushroom romaine cabbage spinach tomato onion broccoli watermelon peach strawberry apple pear orange grapes lime lemon blueberries', need: true, max: 2, into: true, dense: 1.6, scale: 0.8 },
      { name: 'garlic', from: 'garlic', fill: 'tint', words: { garlic: 'a garlic dip' } },
      { name: 'tuft', from: 'romaine spinach cabbage', again: true, cut: { romaine: 'tuft', spinach: 'tuft', cabbage: 'tuft' } },
    ],
  },
  {
    id: 'congee', group: 45, name: 'congee', say: 'Simmered until it turns to silk: {}.', into: 'the rice', courses: 'starter main snack', tables: 170, ware: 'own', tall: true, carrier: 'butter milk', variants: 3, herbs: 7,
    slots: [
      { name: 'rice', from: 'rice', need: true, fill: 'tint', words: { rice: 'soft rice' } },
      { name: 'egg', from: 'eggs', fill: 'tint', words: { eggs: 'a soft-boiled egg' } },
      { name: 'over', from: 'chicken salmon steak mushroom spinach cabbage romaine onion pepper tomato broccoli potato avocado cheese', max: 2, fill: 'heap', n: 7, scale: 0.9, sink: 0.35 },
      { name: 'stick', from: 'baguette', fill: 'tint', words: { baguette: 'crisp bread sticks' } },
      { name: 'garlic', from: 'garlic', strew: true, n: 9, scale: 1.1, words: { garlic: 'crisp garlic' } },
    ],
    when: { stick: 'baguette', egg: 'eggs' },
  },
  {
    id: 'dango', group: 45, name: 'dango', say: 'Chewy dumplings on bamboo sticks, glazed while warm: {}.', into: 'the dough', courses: 'dessert snack', tables: 60, sweet: true, ware: 'plate', variants: 2, min: 1,
    holds: { spinach: true, broccoli: true, cabbage: true, romaine: true, avocado: true, potato: true, tomato: true, pepper: true, onion: 'a sweet onion glaze', garlic: 'a black garlic glaze', mushroom: 'a mushroom caramel glaze' }, holdsIn: 'mochi',
    slots: [
      { name: 'dough', from: 'rice', need: true, fill: 'tint', words: { rice: 'pounded sweet rice' } },
      { name: 'glaze', from: 'strawberry blueberries peach grapes orange apple pear lemon lime watermelon', max: 2, fill: 'tint', tint: 'glaze', words: { strawberry: 'strawberry glaze', blueberries: 'blueberry glaze', peach: 'peach glaze', grapes: 'grape glaze', orange: 'orange glaze', apple: 'apple glaze', pear: 'pear glaze', lemon: 'lemon glaze', lime: 'lime glaze', watermelon: 'watermelon glaze' } },
      { name: 'cheese', from: 'cheese', fill: 'tint', tint: 'glaze', words: { cheese: 'a sweet cheese glaze' } },
    ],
    // (No fruit: the amber sugar and soy glaze of mitarashi dango.)
    looks: { glaze: { family: 'caramel' } },
  },
  {
    id: 'brownie', group: 45, name: 'brownies', short: 'brownies', say: 'Fudgy inside under a crackled top, with {}.', into: 'the batter', courses: 'dessert snack', tables: 160, sweet: true, ware: 'plate', carrier: 'butter milk eggs', variants: 3, min: 1,
    holds: { mushroom: true, spinach: true, broccoli: true, cabbage: true, romaine: true, avocado: true, potato: true, tomato: true, pepper: true, onion: 'a swirl of sweet onion jam', garlic: 'black garlic' },
    slots: [
      { name: 'cheese', from: 'cheese', fill: 'tint', words: { cheese: 'a sweet cheese swirl' } },
      { name: 'fruit', from: 'strawberry blueberries orange peach pear grapes apple', max: 2, fill: 'heap', n: 3, now: { pile: true, not: ['v03'] } },
      { name: 'cream', from: 'milk', fill: 'tint', words: { milk: 'sweet milk ice cream' } },
    ],
    also: (ids) => ids.length === 1 ? ids[0] === 'cheese' || ids[0] === 'butter' : has(ids, 'butter eggs milk cheese'),
    when: { swirlCheese: 'cheese', scoop: 'milk' },
  },
  {
    id: 'bread-pudding', group: 45, name: 'bread pudding', say: 'Soaked in custard and baked until golden: {}.', into: 'the custard', courses: 'dessert snack', tables: 120, sweet: true, ware: 'plate', bare: ['v01', 'v03'], variants: 3, min: 1,
    holds: { potato: true, spinach: true, avocado: true, onion: 'sweet onion jam', tomato: 'sweet tomato jam', pepper: 'sweet pepper jam', garlic: 'black garlic', mushroom: 'mushroom caramel' },
    slots: [
      { name: 'bread', from: 'baguette', need: true, fill: 'tint', words: { baguette: 'torn baguette' } },
      { name: 'fruit', from: 'blueberries strawberry apple peach pear orange grapes lemon lime', max: 2, strew: true, n: 9, scale: 1.2 },
      { name: 'cheese', from: 'cheese', fill: 'tint', words: { cheese: 'sweet cheese' } },
    ],
  },
  {
    // (Tavuk gogsu, the palace pudding of Istanbul: chicken breast beaten to threads in sweet milk and rice flour. Never a piece of chicken seen.)
    id: 'chicken-pudding', group: 45, name: 'milk pudding', say: 'Tavuk gogsu, an old Istanbul sweet dusted with cinnamon: {}.', into: 'the pudding', courses: 'dessert', tables: 24, sweet: true, ware: 'plate', variants: 2, min: 1,
    slots: [
      { name: 'chicken', from: 'chicken', need: true, fill: 'tint', words: { chicken: 'fine threads of chicken breast' } },
      { name: 'rice', from: 'rice', fill: 'tint', words: { rice: 'rice flour' } },
      { name: 'fruit', from: 'fruit', max: 2, fill: 'heap', n: 4, now: { pile: true } },
    ],
  },
  {
    // (Mincemeat as it was first made: beef chopped fine with fruit, sugar and spice.)
    id: 'mince-pie', group: 45, name: 'mince pies', say: 'Old-fashioned sweet mincemeat in crisp pastry, dusted with sugar: {}.', into: 'the pastry', courses: 'dessert', tables: 45, sweet: true, ware: 'plate', carrier: 'butter eggs milk baguette', variants: 2, min: 1,
    holds: { tomato: 'green tomato mincemeat', potato: true, rice: true },
    slots: [
      { name: 'mince', from: 'steak', need: true, fill: 'tint', words: { steak: 'spiced beef mincemeat' } },
      { name: 'cheese', from: 'cheese', fill: 'tint', words: { cheese: 'a sharp cheese crust' } },
      { name: 'inside', from: 'apple orange pear lemon grapes peach strawberry blueberries lime', max: 2, fill: 'tint', words: { apple: 'chopped apple', orange: 'orange peel', pear: 'chopped pear', lemon: 'lemon peel', grapes: 'plump grapes', peach: 'chopped peach', strawberry: 'strawberry', blueberries: 'blueberries', lime: 'lime peel' } },
    ],
  },
];
