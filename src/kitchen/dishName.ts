/**
 * A dish's own name, written as the page writes everything else: in sentence case ("Strawberry cream
 * pancakes"). The classics (dishes/worldDishes.json) are kept there like titles; people and places in the
 * middle of a name stay as they are (Chicken Caesar salad). A first word is never touched.
 */
const REAL_NAMES = new Set(['Ali', 'Bourdaloue', 'Caesar', 'Eton', 'Gorgonzola', 'Helene', 'Lorraine', 'Melba', 'Stilton', 'Suzette', 'Tajin', 'Tatin']);

export const dishName = (title: string): string =>
  title
    .split(' ')
    .map((word, i) => (i === 0 || REAL_NAMES.has(word) ? word : word.toLowerCase()))
    .join(' ');
