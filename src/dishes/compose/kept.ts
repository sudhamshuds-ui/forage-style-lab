import type { DishIdea } from '../catalog';

/**
 * The dishes the user called finished (docs/forage-specs/golden/manifest.json), by hero and table. What the
 * polish round changes for every other dish (its scatter, its settling, its new forms) is left as it was
 * here, but for the one pass a dish is allowed, which its own code names.
 *
 * On 23 Dec the user opened them for one more ("go over the locked dishes too"): their doughs lost the fruit's
 * fibres (`heroLooks`), and the bao (cabbage, chicken, onion) left this list, to be filled like every other bao. Then
 * the loose pieces beside seven of them became a small pile, or went ("Clear them too": `locked` on a slot, heroes.ts).
 * Their manifest entries were written again for that alone.
 */
export const KEPT_DISHES: ReadonlySet<string> = new Set([
  'avocado-toast: avocado salmon',
  'baked-fruit: milk orange strawberry',
  'burger: baguette cheese steak',
  'burger: cheese mushroom onion',
  'cake-slice: butter pear',
  'chicken-wings: cabbage chicken milk',
  'coleslaw: apple cabbage milk',
  'creme-brulee: eggs milk strawberry',
  'deviled-eggs: avocado eggs',
  'donut: milk strawberry',
  'eggs-benedict: butter eggs salmon',
  'fruit-tart: blueberries milk strawberry',
  'fruit-tart: grapes milk orange',
  'garlic-bread: baguette butter garlic',
  'katsu: cabbage chicken rice',
  'macarons: eggs orange',
  'macarons: milk peach strawberry',
  'mochi: milk rice strawberry',
  'muffin: blueberries butter milk',
  'muffin: eggs strawberry',
  'onion-rings: onion tomato',
  'panna-cotta: milk strawberry',
  'pizza: cheese mushroom tomato',
  'ramen: eggs mushroom steak',
  'ravioli: cheese spinach tomato',
  'rice-pudding: milk rice strawberry',
  'scone: milk strawberry',
  'scotch-egg: eggs steak tomato',
  'shakshuka: eggs pepper tomato',
  'shepherds-pie: cheese potato steak',
  'soup-bread: baguette broccoli chicken',
  'spanakopita: cheese spinach',
  'stuffed-vegetable: cheese chicken mushroom',
  'tempura: broccoli lemon pepper',
  'tiramisu: cheese strawberry',
  'traybake: broccoli onion potato',
  'traybake: cheese pepper salmon',
  'traybake: chicken lemon tomato',
  'waffle: blueberries eggs peach',
  'waffle: butter milk strawberry',
]);

export const isKeptTable = (hero: string, table: string[]): boolean => KEPT_DISHES.has(`${hero}: ${[...table].sort().join(' ')}`);
/** A finished table made in a variant that was never locked: its fruit is set down beside each other, as on every other dish. */
const RELAID: Record<string, string> = { tiramisu: 'v02', 'panna-cotta': 'v02', 'rice-pudding': 'v03' };
export const isRelaid = (idea: DishIdea): boolean => !!idea.hero && RELAID[idea.hero.id] === idea.hero.variant;
export const isKept = (idea: DishIdea): boolean => !!idea.hero && isKeptTable(idea.hero.id, idea.table ?? []);

/**
 * Locked dishes served in their own vessel that the user unplated on 18 Dec ("never have 2 vessels in the same
 * plating"): the vessel stands on the table, what lies beside it on a small plate. Their manifest entries were
 * written again after that one change.
 */
export const UNPLATED: ReadonlySet<string> = new Set([
  'onion-rings: onion tomato',
  'deviled-eggs: avocado eggs',
  'coleslaw: apple cabbage milk',
  'creme-brulee: eggs milk strawberry',
]);
export const isUnplated = (idea: DishIdea): boolean => !!idea.hero && UNPLATED.has(`${idea.hero.id}: ${[...(idea.table ?? [])].sort().join(' ')}`);
