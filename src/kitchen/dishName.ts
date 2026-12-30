/**
 * A dish's own name, written as the page writes everything else: in sentence case ("Strawberry cream
 * pancakes"). The classics (dishes/worldDishes.json) are kept there like titles; people and places in the
 * middle of a name stay as they are (Chicken Caesar salad). A first word is never touched.
 */
const REAL_NAMES = new Set(['Ali', 'August', 'Baja', 'Benedict', 'Bourdaloue', 'Caesar', 'Eton', 'French', 'Gorgonzola', 'Helene', 'Lorraine', 'Margherita', 'Melba', 'October', 'Scotch', 'Stilton', 'Suzette', 'Tajin', 'Tatin']);

export const dishName = (title: string): string =>
  title
    .split(' ')
    .map((word, i) => (i === 0 || REAL_NAMES.has(word) ? word : word.toLowerCase()))
    .join(' ');
