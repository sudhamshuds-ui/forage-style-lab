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
];
