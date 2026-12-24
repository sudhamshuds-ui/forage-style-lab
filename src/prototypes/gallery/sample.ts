/** Sample dishes: nothing is saved or shared yet. The first four are "yours", and shared. */
export interface Saved { name: string; by: string; made: string; table: string[]; choices: { course: string; taste: string; wild: number } }
const dish = (name: string, by: string, made: string, table: string, course: string, taste: string, wild: number): Saved => ({ name, by, made, table: table.split(','), choices: { course, taste, wild } });
export const DISHES: Saved[] = [
  dish('Sunday pancakes', 'you', 'A sweet dessert, by the book', 'strawberry,milk', 'Dessert', 'Sweet', 20),
  dish('Spinach and lemon salad', 'you', 'A savoury main, by the book', 'spinach,lemon', 'Main', 'Savoury', 0),
  dish('Rosti for two', 'you', 'A savoury main, by the book', 'eggs,potato,onion', 'Main', 'Savoury', 10),
  dish('Blueberry tower', 'you', 'A sweet snack, completely unhinged', 'blueberries,butter,eggs', 'Snack', 'Sweet', 90),
  dish('Toast of the gods', 'nonna.k', 'A savoury starter, by the book', 'tomato,cheese,baguette', 'Starter', 'Savoury', 20),
  dish('Beach burrito', 'tidepool', 'A savoury main, a little wild', 'salmon,avocado,lime', 'Main', 'Savoury', 30),
  dish('Peach cloud', 'momo', 'A sweet dessert, by the book', 'peach,rice,milk', 'Dessert', 'Sweet', 20),
  dish('Pink summer', 'fig.leaf', 'A sweet starter, a little wild', 'watermelon,lime', 'Starter', 'Sweet', 60),
  dish('Pocket lunch', 'saltyjo', 'A savoury main, a little wild', 'chicken,rice,lime', 'Main', 'Savoury', 40),
  dish('Caprese, sort of', 'nonna.k', 'A savoury main, a little wild', 'tomato,cheese', 'Main', 'Savoury', 50),
  dish('Midnight club', 'saltyjo', 'A savoury main, completely unhinged', 'steak,mushroom', 'Main', 'Savoury', 70),
  dish('Purple slice', 'momo', 'A sweet and savoury snack, a little wild', 'grapes,cheese', 'Snack', 'Both', 60),
];
/** My dishes, in the order they were kept. */
export const MINE = [0, 1, 2, 3];
/** Everyone's: yours among the others. */
export const ALL = [0, 5, 11, 1, 6, 10, 3, 7, 4, 2, 9, 8];
const NAMES: Record<string, string> = { grapes: 'Red grapes', eggs: 'Eggs', mushroom: 'Mushrooms', onion: 'Red onion', blueberries: 'Blueberries' };
export const ingredientName = (id: string): string => NAMES[id] ?? id[0].toUpperCase() + id.slice(1);
