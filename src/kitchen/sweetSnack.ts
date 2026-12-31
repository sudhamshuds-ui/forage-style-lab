import type { CookChoices } from './panel';

/** With one of these on the table no sweet snack can be made: all the sweet snacks there are come from fruit, milk and the like. */
const SAVOURY = new Set(['steak', 'chicken', 'salmon', 'avocado', 'broccoli', 'cabbage', 'mushroom', 'onion', 'pepper', 'potato', 'romaine', 'spinach', 'tomato']);
/** Nor from these alone. */
const PLAIN = new Set([...SAVOURY, 'garlic', 'sauce']);

/**
 * What is really cooked for these choices. A sweet snack of steak and grapes was steak on toast, not sweet and the same
 * at every press, for there was nothing else (the user, 2026-12-31: "this always gives steak on toast...every time even
 * on cook differently"). Such a table is made as the desserts are: mince pies, pancakes, a tart. Asked only when a
 * dish is cooked, never of a dish that is kept: those stay what they were.
 */
export function toCook(ids: string[], choices: CookChoices): CookChoices {
  const stuck = choices.course === 'Snack' && choices.taste === 'Sweet' && ids.length > 0 && (ids.some((id) => SAVOURY.has(id)) || ids.every((id) => PLAIN.has(id)));
  return stuck ? { ...choices, course: 'Dessert' } : choices;
}
