import { HERO_IDS, type HeroLayoutId, type LayoutId } from './layouts';

/**
 * Dish construction (R11 Group 2, part B; the user: "a lot of the dishes are just ingredients
 * chopped up placed on the plate"). Every generated dish is built like a cook builds it, in four
 * parts, written on the dish idea so the builder, the caption and the QA can read it:
 * - base: what it sits on or in (a mash, rice, toast, leaves, a sauce pool, pastry, a broth);
 * - hero: a whole piece, one large cut, or a cooked-together mass (a stew, a bake, a stir-fry);
 * - binder: the sauce, dressing, cream, glaze, cheese or oil that links base and hero;
 * - finish: the last touch on top (herbs, shavings, a crumble, a swirl, seeds, a drizzle).
 * Each table ingredient ends up inside the construction, under it, or on it; at most a small group
 * of loose cut pieces (LOOSE_CAP) rests beside the hero.
 *
 * Data only, no 3D code: like a recipe card's method line, read by the builder and the checks.
 */

export type ConstructionKind =
  | 'plated'
  | 'rice-bowl'
  | 'stir-fry'
  | 'risotto'
  | 'stew'
  | 'bake'
  | 'omelette'
  | 'wrap'
  | 'skewer'
  | 'stuffed'
  | 'stack'
  | 'pressed-mash'
  | 'tossed-salad'
  | 'soup'
  | 'toast'
  | 'tart'
  | 'pancakes'
  | 'pudding'
  | 'drink'
  // A hero dish (heroes.ts): a whole recognisable dish, its shell modelled, its slots filled from the table.
  | 'hero';

export interface Construction {
  kind: ConstructionKind;
  /** What the dish sits on or in, in a few words ('' when it sits straight on the ware). */
  base: string;
  /** The hero, as a part (`chicken:slice`) or the mass it is cooked into (`stew`). */
  hero: string;
  /** What links base and hero ('' when nothing does). */
  binder: string;
  /** The last touch on top ('' when none). */
  finish: string;
}

/** At most this many loose cut pieces rest straight on the ware beside the hero (garnish excluded). */
export const LOOSE_CAP = 4;

/** Constructions whose base holds every piece in it or on it (nothing in them is ever loose). */
export const HOLDING: ConstructionKind[] = ['rice-bowl', 'stir-fry', 'risotto', 'stew', 'bake', 'soup', 'tossed-salad', 'drink', 'pudding'];

/** Platform constructions: toppings rest on the platform (the hero), not on the ware. */
export const PLATFORM_KINDS: ConstructionKind[] = ['toast', 'tart', 'pancakes', 'pressed-mash', 'omelette', 'stack', 'stuffed', 'wrap', 'hero'];

/** The construction each plating layout makes by default (B2 and B3 add the cooked-together ones). */
export const LAYOUT_CONSTRUCTION: Record<LayoutId, ConstructionKind> = {
  'circular-plate': 'plated',
  'rice-bowl': 'rice-bowl',
  'leaf-salad': 'tossed-salad',
  'toast-board': 'toast',
  'soup-bowl': 'soup',
  'skewer-platter': 'skewer',
  'glass-drink': 'drink',
  'dessert-bowl': 'pudding',
  'skillet-bake': 'bake',
  'mash-plate': 'pressed-mash',
  tart: 'tart',
  'plated-dessert': 'plated',
  'pancake-stack': 'pancakes',
  'tartare-crudo': 'plated',
  'composed-plate': 'plated',
  'stew-bowl': 'stew',
  'gratin-dish': 'bake',
  'stir-fry': 'stir-fry',
  risotto: 'risotto',
  'omelette-plate': 'omelette',
  ...(Object.fromEntries(HERO_IDS.map((id) => [`hero-${id}`, 'hero'])) as Record<HeroLayoutId, ConstructionKind>),
};

/** The forms that are a built thing in themselves (a platform, a mass, a whole), never a loose cut. */
export const BUILT_FORMS = ['mash', 'rosti', 'pancake', 'cake', 'pastry', 'toast', 'omelette', 'egg', 'skewer', 'steak', 'fillet', 'drumstick', 'whole', 'roll', 'stew', 'bake', 'stir-fry', 'risotto'];

/** Whether a construction has all three of base, hero and binder. */
export function isBuilt(c: Construction | undefined): boolean {
  return !!c && !!c.base && !!c.hero && !!c.binder;
}
