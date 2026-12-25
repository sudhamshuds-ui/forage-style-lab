import { dishKey, type KeptDish, type Shelf } from './keep';

/**
 * Community: everyone's dishes, in the same endless room as your own (room/room.ts).
 *
 * There is no shared place to keep them yet, so this file is the one to change when there is: the room
 * only ever asks `everyone()` for the list. Until then it is a starter set cooked by Forage itself, with
 * the dishes you have shared yourself among them, seen in this browser only. `canShare` keeps the promise
 * honest: on the live site nobody is offered sharing before it reaches anybody else.
 */
export interface CommunityDish extends KeptDish {
  /** Who cooked it. */
  by: string;
  /** One of your own. */
  yours?: boolean;
}

const LIVE = /^forage-(style-lab|kitchen)\.vercel\.app$/;
export const canShare = (host: string = location.hostname): boolean => !LIVE.test(host);

const starter = (name: string, table: string, course: string, taste: string, wild: number, room: string): CommunityDish => ({
  id: `forage-${name.toLowerCase().replace(/[^a-z]+/g, '-')}`,
  name,
  title: name,
  description: '',
  room,
  table: table.split(','),
  choices: { course, taste, wild },
  attempt: 0,
  at: 0,
  by: 'Forage',
});

/** The starter set, in an order that keeps lookalikes (the two wraps, the two stacks) far from each other in the field. */
export const STARTERS: CommunityDish[] = [
  starter('Sunday pancakes', 'strawberry,milk', 'Dessert', 'Sweet', 20, 'celadon'),
  starter('Purple slice', 'grapes,cheese', 'Snack', 'Both', 60, 'spruce'),
  starter('Beach burrito', 'salmon,avocado,lime', 'Main', 'Savoury', 30, 'lavender'),
  starter('Midnight club', 'steak,mushroom', 'Main', 'Savoury', 70, 'seafoam'),
  starter('Caprese, sort of', 'tomato,cheese', 'Main', 'Savoury', 50, 'celadon'),
  starter('Blueberry tower', 'blueberries,butter,eggs', 'Snack', 'Sweet', 90, 'apricot'),
  starter('Rosti for two', 'eggs,potato,onion', 'Main', 'Savoury', 10, 'mist'),
  starter('Pocket lunch', 'chicken,rice,lime', 'Main', 'Savoury', 40, 'seafoam'),
  starter('Peach cloud', 'peach,rice,milk', 'Dessert', 'Sweet', 20, 'mist'),
  starter('Toast of the gods', 'tomato,cheese,baguette', 'Starter', 'Savoury', 20, 'celadon'),
  starter('Garden bowl', 'spinach,lemon', 'Main', 'Savoury', 0, 'thistle'),
  starter('Pink summer', 'watermelon,lime', 'Starter', 'Sweet', 60, 'celadon'),
];

/** How many stand in the room at once: each has to be built, and this many already goes on for ever. */
export const COMMUNITY_SHOWN = 24;

/** Everyone's dishes: the ones you share first, so you find yourself at home. */
export function everyone(shelf: Pick<Shelf, 'all'>): CommunityDish[] {
  const yours = shelf
    .all()
    .filter((dish) => dish.sharedAs)
    .map((dish): CommunityDish => ({ ...dish, by: dish.sharedAs!, yours: true }));
  // (Yours in place of a starter that looks exactly the same: nothing stands there twice.)
  const mine = new Set(yours.map(dishKey));
  return [...yours, ...STARTERS.filter((dish) => !mine.has(dishKey(dish)))].slice(0, COMMUNITY_SHOWN);
}
