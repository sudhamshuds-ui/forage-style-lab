import type { HeroSpec } from './heroes';

const FRUITS = 'strawberry blueberries apple pear peach orange grapes lemon lime watermelon';
/** Whether the table has any (or `n`) of these. */
const has = (ids: string[], list: string, n = 1) => list.split(' ').filter((id) => ids.includes(id)).length >= n;

/** Every hero dish, in the asset list's groups. What the fields mean: heroes.ts. */
export const HEROES: HeroSpec[] = [
  // ---- H1 ----
  {
    id: 'burger', group: 1, name: 'burger', say: 'Stacked in a toasted, seeded bun with {}.', into: 'the bun', courses: 'main snack', tables: 167, ware: 'plate', carrier: 'baguette', min: 2, variants: 4, cut: ['v03'],
    slots: [
      { name: 'patty', from: 'steak chicken salmon mushroom', need: true, max: 2, cut: { steak: 'tint', chicken: 'tint', mushroom: 'tint', salmon: 'fillet' }, sink: 0.2, words: { steak: 'a seared steak patty', chicken: 'a crisp crumbed chicken patty', salmon: 'a thick salmon fillet', mushroom: 'a roast portobello mushroom' } },
      { name: 'cheese', from: 'cheese', fill: 'tint' },
      { name: 'leaf', from: 'romaine spinach cabbage', fill: 'leaves' },
      { name: 'tomato', from: 'tomato' },
      { name: 'onion', from: 'onion' },
      { name: 'extra', from: 'avocado eggs pepper' },
      { name: 'side', from: 'potato', fill: 'heap', cut: { potato: 'fries' }, n: 9, size: 6.5 },
    ],
    stack: ['leaf', '~beef', '~crumbed', 'patty', '~cap', '~melt', '~beef2', '~crumbed2', '~cap2', '~melt2', 'tomato', 'onion', 'extra', '~top'],
    when: { beef: 'steak', crumbed: 'chicken', cap: 'mushroom', melt: 'cheese' },
  },
  {
    id: 'eggs-benedict', group: 1, name: 'eggs Benedict', say: 'Poached eggs on toasted muffins under hollandaise, with {}.', into: 'the muffins', courses: 'main snack', tables: 74, ware: 'plate', carrier: 'baguette', variants: 4,
    slots: [
      { name: 'egg', from: 'eggs', need: true, fill: 'tint', words: { eggs: 'runny yolks of egg' } },
      { name: 'layer', from: 'salmon chicken steak spinach mushroom tomato avocado', max: 2, cut: { salmon: 'ribbon', mushroom: 'slice', spinach: 'leaf' } },
      { name: 'sauce', from: 'butter milk', fill: 'tint' },
    ],
    stack: ['layer', '~egg'],
  },
  {
    id: 'cake-slice', group: 1, name: 'cake slice', say: 'A tall slice of layered sponge with {}.', courses: 'dessert snack', tables: 215, sweet: true, ware: 'plate', carrier: 'baguette butter milk eggs', variants: 4,
    slots: [
      { name: 'fruit', from: 'fruit', max: 2, fill: 'heap', n: 4, tint: 'jam' },
      { name: 'cheese', from: 'cheese', fill: 'tint' },
      { name: 'cream', from: 'milk' },
    ],
    also: (ids) => ids.includes('cheese') || (has(ids, FRUITS) && has(ids, 'butter milk eggs baguette')),
    only: { cheese: ['v02', 'v03'], '': ['v01', 'v04'] },
    as: { cheese: { name: 'cheesecake', say: 'A tall slice of baked cheesecake with {}.' } },
    into: 'the sponge',
  },
  // ---- H2 ----
  {
    id: 'burrito-cut', group: 2, name: 'burrito', say: 'A foil-wrapped burrito, cut to show {}.', into: 'the tortilla', courses: 'main snack', tables: 410, ware: 'plate', carrier: 'baguette', min: 2, variants: 4, herbs: 3,
    slots: [
      { name: 'protein', from: 'steak chicken salmon eggs mushroom', fill: 'heap', max: 2, tint: 'core', cut: { salmon: 'flake', eggs: 'half', mushroom: 'slice' }, n: 5, size: 2.5, again: false },
      { name: 'rice', from: 'rice', fill: 'tint', words: { rice: 'fluffy rice' } },
      { name: 'leaf', from: 'spinach romaine cabbage', fill: 'heap', n: 4, size: 2.6, tint: 'core' },
      { name: 'tomato', from: 'tomato', fill: 'heap', n: 4, size: 1.5, tint: 'core' },
      { name: 'cheese', from: 'cheese', fill: 'heap', n: 6, size: 1.2, tint: 'core' },
      { name: 'extra', from: 'avocado pepper onion potato broccoli', fill: 'heap', max: 2, n: 5, size: 1.7, cut: { onion: 'ring', pepper: 'strip' }, tint: 'core' },
    ],
    when: { grains: 'rice', core: '!rice' },
  },
  {
    id: 'croissant', group: 2, name: 'croissant', say: 'A flaky, golden croissant with {}.', into: 'the layered dough', courses: 'snack dessert', tables: 111, sweet: 'either', ware: 'plate', carrier: 'butter baguette', variants: 4, herbs: 0,
    slots: [
      { name: 'filling', from: 'cheese eggs spinach mushroom tomato chicken salmon steak', max: 2, fill: 'fan', cut: { salmon: 'ribbon', eggs: 'half', steak: 'steak' }, n: 3 },
      { name: 'fruit', from: 'fruit', max: 2, fill: 'fan' },
      { name: 'cream', from: 'milk' },
    ],
    also: (ids) => has(ids, 'butter baguette'),
    only: { filling: ['v01'], '': ['v02', 'v03', 'v04'] },
    as: { filling: { name: 'croissant', say: 'A flaky croissant, split and filled with {}.' }, fruit: { name: 'danish', say: 'Flaky laminated pastry with custard and {}.' } },
  },
  {
    id: 'stuffed-vegetable', group: 2, name: 'stuffed vegetable', say: 'Roast vegetables, hollowed and heaped with {}.', courses: 'main starter', tables: 145, ware: 'plate', variants: 4, min: 2,
    slots: [
      { name: 'shell', from: 'pepper tomato mushroom avocado', need: true, fill: 'tint', words: { pepper: 'sweet roast pepper', tomato: 'roast tomato', mushroom: 'portobello mushroom', avocado: 'ripe avocado' } },
      { name: 'filling', from: 'steak chicken salmon mushroom rice potato eggs broccoli spinach cabbage onion garlic tomato avocado', max: 2, fill: 'heap', tint: 'core', cut: { rice: 'tint', chicken: 'torn', salmon: 'flake' }, words: { rice: 'fluffy rice' } },
      { name: 'top', from: 'cheese baguette', fill: 'tint', words: { cheese: 'melted cheese', baguette: 'toasted bread crumbs' } },
    ],
    only: { pepper: ['v01'], tomato: ['v02'], mushroom: ['v03'], avocado: ['v04'] },
    as: { pepper: { name: 'stuffed peppers', say: 'Pepper halves, heaped with {}.' }, tomato: { name: 'stuffed tomatoes', say: 'Hollowed tomatoes, heaped with {}.' }, mushroom: { name: 'stuffed mushrooms', say: 'Portobello caps, heaped with {}.' }, avocado: { name: 'stuffed avocado', say: 'Avocado halves, heaped with {}.' } },
    when: { melt: 'cheese', crumbs: 'baguette' },
  },
  // ---- H3 ----
  {
    id: 'traybake', group: 3, name: 'traybake', say: 'Roasted together on a hot tray: {}.', courses: 'main', tables: 767, ware: 'own', min: 1, variants: 4,
    slots: [
      { name: 'protein', from: 'steak chicken salmon eggs' },
      { name: 'veg', from: 'potato pepper onion tomato broccoli mushroom cabbage avocado garlic spinach romaine baguette', max: 3, fill: 'heap', scale: 1.3, dense: 2.6, cut: { onion: 'wheel', tomato: 'half', potato: 'wedge', cabbage: 'wedge', pepper: 'strip', avocado: 'half' } },
      { name: 'fruit', from: 'lemon lime orange apple pear peach grapes watermelon strawberry blueberries', max: 2, fill: 'heap', scale: 1.3, dense: 2.2, cut: { peach: 'half', pear: 'half', apple: 'wedge' } },
      { name: 'top', from: 'cheese', fill: 'heap', n: 12, size: 1.4 },
    ],
    also: (ids) => ids.filter((id) => !['rice', 'butter', 'milk', 'sauce', 'herb'].includes(id)).length >= 2,
  },
  {
    id: 'pancake-stack', group: 3, name: 'pancake stack', say: 'Fat golden pancakes under syrup, with {}.', into: 'the batter', courses: 'snack dessert', tables: 152, sweet: 'either', ware: 'plate', variants: 4, herbs: 0,
    slots: [
      { name: 'fruit', from: 'fruit', max: 2, fill: 'heap' },
      { name: 'savoury', from: 'chicken steak salmon cheese spinach', max: 2, cut: { salmon: 'ribbon', cheese: 'slice' } },
      { name: 'butter', from: 'butter', fill: 'tint', words: { butter: 'a melting pat of butter' } },
      { name: 'cream', from: 'milk' },
    ],
    also: (ids) => has(ids, 'milk eggs'),
    when: { butterPat: 'butter' },
  },
  {
    id: 'fruit-tart', group: 3, name: 'fruit tart', say: 'A crisp fluted tart of {}.', into: 'the custard and pastry', courses: 'dessert snack', tables: 599, sweet: true, ware: 'plate', variants: 4,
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
    id: 'taco', group: 4, name: 'tacos', say: 'Folded shells full of {}.', into: 'the shells', courses: 'main snack', tables: 256, ware: 'board', carrier: 'baguette', min: 2, variants: 4, herbs: 6,
    slots: [
      { name: 'filling', from: 'steak chicken salmon mushroom potato eggs pepper broccoli cabbage', need: true, max: 2, fill: 'heap', tint: 'core', scale: 0.68, dense: 1.5, sink: 0.35, cut: { salmon: 'flake', cabbage: 'leaf' } },
      { name: 'topping', from: 'tomato onion avocado cheese spinach romaine pepper cabbage', need: true, max: 2, fill: 'heap', scale: 0.66, dense: 1.3, sink: 0.35, cut: { spinach: 'leaf' } },
    ],
  },
  {
    id: 'sandwich', group: 4, name: 'sandwich', say: 'Toasted bread, cut to show {}.', into: 'the sandwich', courses: 'main snack starter', tables: 607, ware: 'board', carrier: 'baguette', variants: 4, cut: ['v01', 'v03', 'v04'], herbs: 0,
    slots: [
      { name: 'filling', from: 'steak chicken salmon eggs mushroom avocado tomato pepper onion', max: 2, tint: 'core', cut: { mushroom: 'slice', eggs: 'half' } },
      { name: 'cheese', from: 'cheese', fill: 'tint', words: { cheese: 'melted cheese' } },
      { name: 'leaf', from: 'spinach romaine cabbage', fill: 'leaves' },
      { name: 'upper', from: 'tomato avocado onion pepper mushroom steak chicken salmon eggs', again: true, cut: { mushroom: 'slice', eggs: 'half' } },
    ],
    also: (ids) => has(ids, 'steak chicken salmon eggs mushroom avocado tomato pepper onion cheese'),
    press: 0.55,
    stack: ['leaf', '~core', '~melt', '~melt2', 'filling', '~mid', 'upper', '~top', '~bars', '~picks'],
    when: { melt: 'cheese', core: 'steak chicken salmon eggs mushroom potato' },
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
  },
  // ---- H5 ----
  {
    id: 'sundae', group: 5, name: 'sundae', say: 'Scooped high with sauce running down: {}.', into: 'the ice cream', courses: 'dessert', tables: 37, sweet: true, ware: 'plate', tall: true, variants: 4, min: 2,
    slots: [
      { name: 'scoop', from: 'milk', need: true, fill: 'tint', words: { milk: 'sweet milk ice cream' } },
      { name: 'fruit', from: 'fruit', max: 2, fill: 'heap', n: 5, tint: 'sauce scoop2' },
      { name: 'rim', from: 'strawberry orange lemon lime apple pear peach watermelon', again: true, fixed: true, sink: 0 },
      { name: 'sauce', from: 'butter', fill: 'tint', tint: 'sauce', words: { butter: 'butter caramel' } },
    ],
    looks: { sauce: { family: 'caramel' } },
  },
  {
    id: 'parfait', group: 5, name: 'parfait', say: 'Layered in a glass: {}.', into: 'the cream', courses: 'dessert snack', tables: 32, sweet: true, ware: 'plate', tall: true, variants: 4, min: 2,
    slots: [
      { name: 'cream', from: 'milk', need: true, fill: 'tint', words: { milk: 'whipped milk cream' } },
      { name: 'fruit', from: 'fruit', need: true, max: 2, fill: 'heap', tint: 'fruitFill' },
      { name: 'band', from: 'fruit', again: true, max: 2, fill: 'ring', size: 1.9, fixed: true, sink: 0 },
      { name: 'crumb', from: 'baguette butter', fill: 'tint', words: { baguette: 'toasted bread crumbs', butter: 'a butter crumble' } },
    ],
    when: { biscuit: 'crumb', cream2: '!crumb' },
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
    id: 'sushi-roll', group: 6, name: 'sushi rolls', say: 'Rolled in seaweed and rice, cut to show {}.', courses: 'starter main snack', tables: 42, ware: 'slate', variants: 4, herbs: 0,
    slots: [
      { name: 'rice', from: 'rice', need: true, fill: 'tint', words: { rice: 'seasoned rice' } },
      { name: 'filling', from: 'salmon avocado eggs steak chicken pepper spinach mushroom cabbage onion romaine tomato broccoli', need: true, max: 2, fill: 'heap', n: 3, size: 1.25, fixed: true, cut: { onion: 'ring', pepper: 'cube', spinach: 'leaf', mushroom: 'slice', eggs: 'cube' } },
      { name: 'over', from: 'salmon avocado eggs steak chicken pepper mushroom spinach cabbage onion romaine tomato broccoli', again: true, max: 2, sink: 0.35, cut: { salmon: 'slice', mushroom: 'slice', eggs: 'half' } },
    ],
  },
  {
    id: 'dumplings', group: 6, name: 'dumplings', say: 'Pleated and seared, with a dipping sauce, filled with {}.', into: 'the dough', courses: 'starter main snack', tables: 129, ware: 'plate', carrier: 'butter milk eggs baguette', variants: 4, herbs: 6,
    slots: [
      { name: 'filling', from: 'steak chicken salmon mushroom cabbage spinach onion cheese garlic', need: true, max: 2, fill: 'heap', tint: 'core', scale: 0.75, cut: { salmon: 'flake', steak: 'mince', chicken: 'mince' } },
      { name: 'extra', from: 'lemon lime tomato pepper broccoli romaine', fill: 'heap', n: 2 },
    ],
    also: (ids) => has(ids, 'butter milk eggs baguette'),
  },
  {
    id: 'quiche-pie', group: 6, name: 'quiche', say: 'A deep, fluted slice set with {}.', into: 'the custard and pastry', courses: 'main starter snack dessert', tables: 148, sweet: 'either', ware: 'plate', carrier: 'butter eggs milk', variants: 4, herbs: 0,
    slots: [
      { name: 'filling', from: 'cheese mushroom spinach broccoli onion tomato pepper potato steak chicken salmon garlic cabbage', max: 2, fill: 'heap', scale: 0.75, cut: { salmon: 'flake' } },
      { name: 'fruit', from: 'fruit', max: 2, fill: 'tint', tint: 'fruitFill', words: { strawberry: 'baked strawberries', blueberries: 'baked blueberries', apple: 'baked apple', pear: 'baked pear', peach: 'baked peach', orange: 'baked orange', grapes: 'baked grapes', lemon: 'lemon curd', lime: 'lime curd', watermelon: 'baked watermelon' } },
      { name: 'inside', from: 'mushroom spinach broccoli onion tomato pepper potato steak chicken salmon apple pear peach strawberry blueberries grapes orange', again: true, max: 2, fixed: true, sink: 0, cut: { steak: 'cube', chicken: 'cube', salmon: 'cube', potato: 'cube', broccoli: 'half', mushroom: 'slice', spinach: 'leaf', tomato: 'cube', strawberry: 'half', peach: 'cube', pear: 'cube', apple: 'cube', orange: 'cube' } },
      { name: 'cream', from: 'milk' },
    ],
    also: (ids) => has(ids, 'eggs milk butter'),
    only: { fruit: ['v02', 'v03'], '': ['v01', 'v04'] },
    as: { fruit: { name: 'pie slice', say: 'A deep slice of fruit pie with {}.' } },
  },
];
