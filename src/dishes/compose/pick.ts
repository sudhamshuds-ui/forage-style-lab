import { seededRandom } from '../../ingredients/forms/kit/random';
import { TRAITS, heroPriority } from '../../ingredients/traits';
import type { FamilyId } from '../../ingredients/families';
import type { DishIdea } from '../catalog';
import { componentGarnish, componentPiece, isComponent, type DishComponent } from './components';
import { BUILT_FORMS, HOLDING, LAYOUT_CONSTRUCTION, LOOSE_CAP, PLATFORM_KINDS, type Construction, type ConstructionKind } from './construction';
import { SKEWERS } from './elements';
import { BODY, elementInfo } from './layout';
import { glassFor, glassFromNote, takesIce, type GlassKind } from '../kit/glass';
import { composeLayoutPlan } from './layoutPlan';
import { NAME_WORDS, WORLD_DISHES, applyLooks, pickWorldDish, worldComponents, type WorldDish } from './world';
import { layoutById, type HeroId, type LayoutId, type LayoutSpec } from './layouts';
import { assignHero, heroById, heroCandidates, heroMenu, isHeroLayout, pickHero, wildHero, worldHero } from './heroes';
import { heroIdea } from './heroIdea';
import { foodAssetsOn, forcedHero } from '../assets/foodAssets';
import { cookSeed, hashText } from './seed';

/**
 * The Kitchen's Cook (the composable dishes spec, 2026-11-26; reworked by the fix list, 2026-11-25):
 * the ingredients on the table (one, two or three) plus the cooking choices become one plated dish
 * idea, which the composer then builds and paints like any other dish.
 *
 * Rule based and seeded, never an AI model: the same table, choices and seed always cook the same
 * dish; another seed varies counts, cuts, sides and sometimes the ware, never the plating rules.
 *
 * Like art directing a shoot, in four steps:
 * 1. `pickArchetype`: the course picks the kind of dish (Dessert: a tart, a plated dessert, a
 *    pudding bowl or pancakes; Drink: always a glass; ...). Wild picks how far from the classic.
 * 2. `assignSlots`: who plays which part: the hero, the bunch beside it, the accents, the base.
 * 3. `chooseComponents`: the library pieces that complete the dish (a tart shell, cream, a
 *    quenelle, a smear, oil dots, microherbs). The table's ingredients stay the only heroes.
 * 4. `titleDish`: a short dish name (3 to 5 words, at most 32 characters) and one sentence.
 */

export interface CookChoices {
  /** 'Starter' | 'Main' | 'Dessert' | 'Snack' | 'Drink' (the Kitchen panel's own words). */
  course: string;
  /** 'Savoury' | 'Sweet' | 'Both'. */
  taste: string;
  /** 0 to 100: Classic to Unhinged. */
  wild: number;
}

type Course = DishIdea['course'];

interface Piece {
  id: string;
  form: string;
  count: number;
  /** R12 part 3: what a stuffed half is filled with, in the caption's words. */
  stuffing?: string;
}

export interface Slots {
  layout: LayoutSpec;
  hero: Piece;
  support: Piece[];
  accent: Piece[];
  base: string;
  /** Table ingredients used as the base or sauce (they appear, but not as pieces). */
  inBase: string[];
  ware: DishIdea['ware'];
  course: Course;
  /** The table ingredient the dish is named after (the hero's own, or the one inside a tart). */
  star: string;
  /** The dish's chosen sauce (the pool, or for a dry dish the smear and drizzle beside it). */
  sauce: string;
  /** A sweet dish (Group 1): only sweet-compatible pieces, no herbs, no savoury garnish. */
  sweet?: boolean;
  /** Savoury table ingredients made sweet for a sweet dish (a curd, a jam, a brittle). */
  made?: DishComponent[];
  /** The one savoury piece kept on purpose in an Unhinged sweet dish (one egg with a tart). */
  twist?: Piece;
  /** A world dish's base in its own words ("smooth, fully green spinach gravy"), for the caption. */
  texture?: string;
  /** A drink's glass, from its world dish's looks note (R7). */
  glass?: GlassKind;
  /** R11 Group 2 (B2): a sweet tart filled with a table ingredient made sweet (a tomato jam), never an empty-looking cream. */
  filling?: { from: string; label: string };
  /** R10 Group 3: the spread on each toast (its colour family and its name in the caption). */
  spread?: { family: FamilyId; words: string };
  /** R10 Group 3: a glaze lacquered over the hero (a teriyaki salmon), as a colour. */
  glaze?: string;
}

/** The longest a title may be: it must fit on one line on the result screen (the fix list). */
export const TITLE_MAX = 32;

const PROTEINS = ['steak', 'salmon', 'chicken', 'eggs'];
const LEAFY = ['romaine', 'spinach', 'cabbage'];
const BERRIES = ['strawberry', 'blueberries', 'grapes'];
const CITRUS = ['lemon', 'lime', 'orange'];
/** What can go in a tart or on pancakes: fruit, and the dairy that makes a cream or cheese tart. */
const TART_FILLING = ['apple', 'pear', 'peach', 'strawberry', 'blueberries', 'grapes', 'lemon', 'lime', 'orange', 'cheese', 'butter', 'milk', 'watermelon'];
/** What is good cut small and raw: a crudo or a tartare. */
const CRUDO = ['salmon', 'steak', 'watermelon', 'peach', 'tomato', 'avocado', 'pear', 'apple', 'strawberry'];

/** True for ingredients that read sweet as they are (fruit, dairy). */
const SWEET_OK_TASTE = (id: string) => TRAITS[id]?.taste === 'sweet' || TRAITS[id]?.taste === 'both';

/** Layouts that are sweet dishes, whatever the taste chip says. */
const SWEET_LAYOUTS: LayoutId[] = ['tart', 'plated-dessert', 'dessert-bowl', 'pancake-stack'];

/** A sweet dish: a dessert, a sweet layout, or toast chosen sweet (strawberry toast). */
export function isSweetDish(layout: LayoutId, course: string, taste: string, ids: string[] = []): boolean {
  // Toast is sweet only when what goes on it is sweet (strawberry toast); salmon on toast stays
  // savoury whatever the taste chip says (it got "green syrup" beside it, R4).
  const sweetToast = taste === 'Sweet' && layout === 'toast-board' && ids.every((id) => SWEET_OK_TASTE(id) || ['baguette', 'butter', 'milk'].includes(id));
  return course.toLowerCase() === 'dessert' || SWEET_LAYOUTS.includes(layout) || sweetToast;
}

/** A piece a sweet dish may carry as it is. Citrus wheels, herbs, a fried egg, croutons do not. */
export function sweetPiece(id: string, form: string): boolean {
  if (isComponent(id) || id === 'whip' || id === 'tart') return true;
  if (id === 'baguette') return form === 'toast';
  if (id === 'milk') return form === 'pancake' || form === 'mash';
  if (id === 'lemon' || id === 'lime') return false;
  return SWEET_OK_TASTE(id);
}

/**
 * What a savoury table ingredient becomes in a sweet dish (Group 1): kept, but made sweet, never
 * dropped: an egg is a custard, citrus a curd, a tomato a jam, meat a brittle shard of caramel.
 */
const SWEETENED: Record<string, { kind: 'smear' | 'gel' | 'tuile'; family: FamilyId; label: string }> = {
  eggs: { kind: 'smear', family: 'custard', label: 'a vanilla egg custard' },
  lemon: { kind: 'smear', family: 'lemon-flesh', label: 'a lemon curd' },
  lime: { kind: 'smear', family: 'lime-flesh', label: 'a lime curd' },
  tomato: { kind: 'gel', family: 'tomato-sauce', label: 'beads of tomato jam' },
  pepper: { kind: 'gel', family: 'pepper-flesh', label: 'beads of sweet pepper jam' },
  onion: { kind: 'smear', family: 'caramel', label: 'a sweet onion jam' },
  garlic: { kind: 'gel', family: 'honey', label: 'beads of garlic honey' },
  avocado: { kind: 'smear', family: 'avocado-flesh', label: 'an avocado mousse' },
  spinach: { kind: 'gel', family: 'lime-flesh', label: 'beads of green spinach syrup' },
  romaine: { kind: 'gel', family: 'lime-flesh', label: 'beads of green romaine syrup' },
  cabbage: { kind: 'gel', family: 'lime-flesh', label: 'beads of green cabbage syrup' },
  broccoli: { kind: 'gel', family: 'lime-flesh', label: 'beads of green broccoli syrup' },
  mushroom: { kind: 'gel', family: 'caramel', label: 'beads of mushroom caramel' },
  potato: { kind: 'tuile', family: 'pastry', label: 'a candied potato crisp' },
  rice: { kind: 'tuile', family: 'pastry', label: 'a puffed rice crisp' },
  baguette: { kind: 'tuile', family: 'pastry', label: 'a toasted bread crisp' },
  steak: { kind: 'tuile', family: 'caramel', label: 'a steak caramel brittle' },
  chicken: { kind: 'tuile', family: 'caramel', label: 'a chicken skin brittle' },
  salmon: { kind: 'tuile', family: 'caramel', label: 'a salmon praline' },
  sauce: { kind: 'smear', family: 'caramel', label: 'a chili caramel' },
};

/** A number from a string (for seeds): the same text always gives the same number. */
export { cookSeed, hashText };

function between(random: () => number, [lo, hi]: [number, number]): number {
  return lo + Math.floor(random() * (hi - lo + 1));
}

/** Odd counts read as natural (3, 5, 7): an even roll is nudged up by one. */
function odd(n: number): number {
  return n % 2 === 0 ? n + 1 : n;
}

/** Calm, a step out, or unhinged: the three bands Wild works in. */
function band(wild: number): 0 | 1 | 2 {
  return wild < 30 ? 0 : wild < 70 ? 1 : 2;
}

/**
 * The dish archetypes this table can become for its course, the classic first (the fix list's
 * per-course table). Drink is always a glass. Rice is always a rice bowl and romaine a leaf bed,
 * except as a drink or a dessert.
 */
export function layoutCandidates(ids: string[], course: Course, taste: string): LayoutId[] {
  const plated = platedCandidates(ids, course, taste);
  // The hero dishes first (a burger, a cake slice), most specific first; none with the Blender assets off.
  const heroes = heroCandidates(ids, course, taste);
  return heroes.length ? [...heroes, ...plated] : plated;
}

function platedCandidates(ids: string[], course: Course, taste: string): LayoutId[] {
  const classic = classicCandidates(ids, course, taste);
  const has = (id: string) => ids.includes(id);
  const out = [...classic];
  for (const id of extraCandidates(ids, course, taste)) if (!out.includes(id)) out.push(id);
  if (out.length < 2) return out;
  // R13 (round 12 Part 4): ranked by what the table brings, so different tables give different dishes.
  // The classic order still counts (its first gets the most), then each ingredient's leanings, then a
  // small tie-break from the table itself (never the seed or the press, so Cook again still steps
  // through the same list).
  const key = [...ids].sort().join(',');
  // (R11 B2: a classic first that is a cooked-together construction stays first.)
  const together = cookedTogether(ids, course, taste);
  // (R13 follow-up, item 5: a snack led by a fruit, with no bread and no meat, is pancakes first, the
  // classic order's own rule for a sweet snack; toast is for what suits it, bread, a meat, a vegetable.)
  const sweetSnack = course === 'snack' && taste !== 'Savoury' && TART_FILLING.includes(ids[0]) && SWEET_OK_TASTE(ids[0]) && !has('baguette') && !ids.some((id) => PROTEIN_MEAT.includes(id));
  const lean = (id: LayoutId) => (sweetSnack ? (id === 'pancake-stack' ? 1.5 : id === 'toast-board' ? -1.5 : 0) : 0);
  const score = (id: LayoutId, i: number) => lean(id) + (id === classic[0] && together.includes(id) ? 10 : 0) + (classic.includes(id) ? (classic.length - classic.indexOf(id)) * 0.6 : 0) - i * 0.001 + ids.reduce((sum, ing) => sum + affinity(ing, id, course), 0) + (BUILT_LEAN[course]?.[id] ?? 0) + (hashText(`${key}|${id}`) % 1000) / 1000 * TIE_BREAK;
  // (A gratin of vegetables hides a meat on the table: never one with steak, salmon or chicken.)
  const meat = ids.some((id) => PROTEIN_MEAT.includes(id));
  // (Nor chicken served raw as a crudo, sweet snack pancakes carrying a meat as a crisp, or one risotto
  // for two meats.)
  const hidden = (id: LayoutId) =>
    (meat && id === 'gratin-dish') ||
    (has('chicken') && id === 'tartare-crudo') ||
    (meat && course === 'snack' && id === 'pancake-stack') ||
    (ids.filter((m) => PROTEIN_MEAT.includes(m)).length > 1 && id === 'risotto') ||
    // (R13 follow-up: nor a pudding hiding a meat as a brittle. A meat shows on a plated dessert beside
    // a fruit or a cheese; with neither, a table that brings eggs or milk makes their batter or custard,
    // pancakes or a custard tart, built dishes.)
    (meat && course === 'dessert' && (id === 'dessert-bowl' || (id === 'plated-dessert' && (has('eggs') || has('milk')) && !ids.some((m) => PLATE_PARTNER.includes(m)))));
  const kept = out.filter((id) => !hidden(id));
  const scored = (kept.length ? kept : out).map((id, i) => ({ id, s: score(id, i) }));
  return scored.sort((a, b) => b.s - a.s).map((x) => x.id);
}

/** How much the table's own order can reorder two close archetypes (R13). */
const TIE_BREAK = 2.2;

const PROTEIN_MEAT = ['steak', 'salmon', 'chicken'];
/** A meat on a plated dessert (R13 follow-up, item 2): its existing cooked piece. */
const PLATED_MEAT: Record<string, { form: string; count: number }> = { steak: { form: 'steak', count: 1 }, salmon: { form: 'fillet', count: 1 }, chicken: { form: 'slice', count: 1 } };
/** What a meat sits beside on a plated dessert (R13 follow-up): a fruit or a cheese. */
const PLATE_PARTNER = ['apple', 'pear', 'peach', 'strawberry', 'blueberries', 'grapes', 'orange', 'lemon', 'lime', 'watermelon', 'cheese', 'avocado'];
/** True for a meat shown as itself on a plated dessert, beside a fruit or a cheese (R13 follow-up, item 2). */
export function platedMeat(layout: string | undefined, p: { id?: string; ingredient?: string; form: string }, ids: string[]): boolean {
  const id = p.id ?? p.ingredient ?? '';
  return layout === 'plated-dessert' && PLATED_MEAT[id]?.form === p.form && ids.some((t) => PLATE_PARTNER.includes(t));
}

/**
 * R13: an ingredient's leaning toward each archetype, by course (round 12 Part 4): milk and eggs a
 * custard, a pudding or pancakes; cheese a baked cheese tart or a gratin; rice a pudding or a
 * risotto; potato a gratin or a mash; fruit a tart, a plated dessert, a pudding bowl or pancakes by
 * the fruit; a protein its own plated or stewed dish, and on a sweet course a dish that shows it
 * (a plated dessert with its brittle), never a fruit tart that hides it.
 */
/** (R13: a tart and pancakes are built dishes, base, hero and binder; a dessert leans to them first,
 * and a plated dessert or a pudding bowl comes where a meat or a vegetable must show or Wild is high.) */
const BUILT_LEAN: Partial<Record<Course, Partial<Record<LayoutId, number>>>> = { dessert: { tart: 2, 'pancake-stack': 2 } };

function affinity(id: string, layout: LayoutId, course: Course): number {
  const A: Record<string, Partial<Record<LayoutId, number>>> =
    course === 'dessert'
      ? {
          // (A tart and pancakes are built dishes, a base, a hero and a binder (R11 B2): fruit and dairy
          // lean to them; a plated dessert is for what must show, a meat or a vegetable made sweet.)
          milk: { 'pancake-stack': 2.5, 'dessert-bowl': 2 },
          eggs: { 'pancake-stack': 2, 'dessert-bowl': 1.5, tart: 1 },
          cheese: { tart: 3, 'plated-dessert': 0.5 },
          butter: { 'pancake-stack': 2, tart: 2 },
          baguette: { 'pancake-stack': 1.5, 'plated-dessert': 1 },
          apple: { tart: 2, 'pancake-stack': 1.5, 'dessert-bowl': 0.5 },
          pear: { tart: 2, 'plated-dessert': 1, 'pancake-stack': 1 },
          peach: { 'pancake-stack': 2, tart: 1.5, 'plated-dessert': 1 },
          strawberry: { 'pancake-stack': 2.5, tart: 1.5 },
          blueberries: { 'pancake-stack': 2, tart: 1.5, 'dessert-bowl': 1 },
          grapes: { tart: 2, 'plated-dessert': 1 },
          watermelon: { 'plated-dessert': 2.5, 'pancake-stack': 1 },
          orange: { 'pancake-stack': 2, tart: 1, 'plated-dessert': 1 },
          lemon: { tart: 3, 'pancake-stack': 1 },
          lime: { tart: 3, 'dessert-bowl': 1 },
          avocado: { 'dessert-bowl': 2 },
          potato: { 'plated-dessert': 1.5, 'pancake-stack': 1 },
          ...Object.fromEntries(PROTEIN_MEAT.map((m) => [m, { 'plated-dessert': 4, 'pancake-stack': -2, tart: -5 }])),
          ...Object.fromEntries(['tomato', 'pepper', 'onion', 'garlic', 'spinach', 'romaine', 'cabbage', 'broccoli', 'mushroom'].map((m) => [m, { 'plated-dessert': 0.5, 'pancake-stack': 1, 'dessert-bowl': 1, tart: -1 }])),
        }
      : course === 'snack'
        ? {
            baguette: { 'toast-board': 3 },
            cheese: { 'toast-board': 2, 'gratin-dish': 1, 'skillet-bake': 1.5 },
            eggs: { 'omelette-plate': 2, 'toast-board': 1 },
            milk: { 'pancake-stack': 2 },
            butter: { 'pancake-stack': 1, 'toast-board': 1 },
            blueberries: { 'pancake-stack': 2 },
            strawberry: { 'pancake-stack': 1.5, 'toast-board': 1 },
            apple: { 'pancake-stack': 1, 'toast-board': 1 },
            pear: { 'toast-board': 1.5 },
            peach: { 'toast-board': 1.5, 'pancake-stack': 0.5 },
            avocado: { 'toast-board': 2.5 },
            tomato: { 'toast-board': 2 },
            mushroom: { 'toast-board': 1.5, 'gratin-dish': 1 },
            potato: { 'gratin-dish': 2.5, 'toast-board': -1 },
            ...Object.fromEntries(PROTEIN_MEAT.map((m) => [m, { 'skewer-platter': 3, 'toast-board': 2.5, 'pancake-stack': -3 }])),
            ...Object.fromEntries(['pepper', 'onion', 'garlic'].map((m) => [m, { 'toast-board': 1, 'pancake-stack': -1 }])),
            ...Object.fromEntries(['spinach', 'cabbage', 'broccoli'].map((m) => [m, { 'toast-board': 0.5, 'gratin-dish': 1, 'skillet-bake': 1, 'pancake-stack': -1 }])),
          }
        : course === 'starter'
          ? {
              salmon: { 'tartare-crudo': 2, 'composed-plate': 1 },
              steak: { 'tartare-crudo': 2, 'composed-plate': 1 },
              chicken: { 'composed-plate': 2, 'stew-bowl': 1, 'tartare-crudo': -5 },
              eggs: { 'omelette-plate': 1.5 },
              potato: { 'soup-bowl': 2 },
              tomato: { 'soup-bowl': 1.5, 'tartare-crudo': 0.5 },
              pepper: { 'soup-bowl': 1.5 },
              spinach: { 'leaf-salad': 2 },
              cabbage: { 'leaf-salad': 1.5 },
              romaine: { 'leaf-salad': 3 },
              watermelon: { 'tartare-crudo': 1.5 },
              avocado: { 'tartare-crudo': 1 },
              peach: { 'composed-plate': 1 },
              pear: { 'composed-plate': 1, 'leaf-salad': 0.5 },
              apple: { 'leaf-salad': 1 },
              cheese: { 'composed-plate': 1, 'leaf-salad': 1 },
            }
          : {
              // (A gratin or a skillet of vegetables hides a protein: it stews or is plated instead.)
              steak: { 'circular-plate': 0.5, 'stew-bowl': 2.5, 'skewer-platter': 1, 'gratin-dish': -4, 'skillet-bake': -4 },
              chicken: { 'stew-bowl': 2.5, 'skewer-platter': 1, 'gratin-dish': -4, 'skillet-bake': -4 },
              salmon: { 'circular-plate': 1, 'stew-bowl': 2, 'skewer-platter': 0.5, 'gratin-dish': -4, 'skillet-bake': -4 },
              eggs: { 'omelette-plate': 2, 'skillet-bake': 1.5 },
              potato: { 'mash-plate': 2, 'gratin-dish': 2 },
              cheese: { 'gratin-dish': 2, 'skillet-bake': 1.5 },
              milk: { 'gratin-dish': 1.5 },
              butter: { 'gratin-dish': 1 },
              baguette: { 'toast-board': 2 },
              broccoli: { 'stir-fry': 1, 'gratin-dish': 1 },
              mushroom: { 'stir-fry': 1, 'gratin-dish': 0.5, 'stew-bowl': 0.5 },
              tomato: { 'stew-bowl': 1.5, 'skillet-bake': 1 },
              pepper: { 'stir-fry': 1, 'stew-bowl': 1 },
              onion: { 'stew-bowl': 1 },
              cabbage: { 'stir-fry': 1, 'gratin-dish': 0.5 },
              spinach: { 'gratin-dish': 1, 'stew-bowl': 0.5 },
            };
  return A[id]?.[layout] ?? 0;
}

/**
 * R13: other archetypes that already exist and render well, which a table may also become on this
 * course (ranked with the classic ones). Never a salad or a soup for a main, nothing new.
 */
function extraCandidates(ids: string[], course: Course, taste: string): LayoutId[] {
  const has = (id: string) => ids.includes(id);
  const out: LayoutId[] = [];
  if (course === 'drink') return out;
  if (course === 'dessert') {
    if (has('rice')) return out;
    // (R13 follow-up: a table with nothing sweet and no meat to show stays a vehicle dessert, a tart or
    // pancakes carrying it made sweet, built dishes; never a broccoli syrup pudding.)
    if (!ids.some((id) => SWEET_OK_TASTE(id) || PROTEIN_MEAT.includes(id))) return out;
    out.push('plated-dessert', 'dessert-bowl', 'pancake-stack');
    if (ids.some((id) => TART_FILLING.includes(id) || PROTEIN_MEAT.includes(id) || id === 'eggs')) out.push('tart');
    return out;
  }
  if (has('rice') || (has('romaine') && course !== 'main')) return out;
  // (R13 follow-up, item 5: a snack that does not suit toast bakes instead: a potato gratin, a cheese or
  // egg skillet with its vegetable. Never with a meat, which would hide in it.)
  // (Only where everything on the table bakes: no fruit in a potato gratin.)
  const bakes = ids.every((id) => ['potato', 'onion', 'garlic', 'cheese', 'milk', 'butter', 'eggs', 'mushroom', 'spinach', 'broccoli', 'cabbage', 'tomato', 'pepper', 'baguette'].includes(id));
  if (course === 'snack' && bakes) {
    if (has('potato') && !has('eggs')) out.push('gratin-dish');
    if ((has('cheese') || has('eggs')) && ['tomato', 'pepper', 'mushroom', 'spinach', 'onion', 'broccoli'].some(has)) out.push('skillet-bake');
  }
  if (course === 'main' && taste !== 'Sweet') {
    const protein = ids.some((id) => PROTEIN_MEAT.includes(id));
    const dairy = ['cheese', 'milk', 'butter'].some(has);
    // A protein stews with any vegetable; a gratin bakes its own vegetable (potato alone too), a
    // cheese bakes with a vegetable in a skillet. Only with the vegetable on the table.
    // (A braise with orchard fruit or citrus too: chicken with apple, beef with orange.)
    if (protein && ['tomato', 'onion', 'pepper', 'potato', 'mushroom', 'spinach', 'broccoli', 'cabbage', 'garlic', 'apple', 'pear', 'peach', 'orange', 'lemon', 'lime'].some(has)) out.push('stew-bowl');
    if (['potato', 'broccoli', 'cabbage', 'spinach', 'mushroom', 'tomato'].some(has) && (dairy || has('potato'))) out.push('gratin-dish');
    if (has('cheese') && ['tomato', 'pepper', 'mushroom', 'spinach', 'onion', 'broccoli'].some(has)) out.push('skillet-bake');
  }
  return out.filter((id) => layoutById(id)!.courses.includes(course));
}

/** The classic order of the archetypes this table can become (before R13's ranking). */
function classicCandidates(ids: string[], course: Course, taste: string): LayoutId[] {
  const has = (id: string) => ids.includes(id);
  const out: LayoutId[] = [];
  const add = (id: LayoutId) => !out.includes(id) && out.push(id);
  const protein = ids.some((id) => PROTEINS.includes(id));
  if (course === 'drink') return ['glass-drink'];
  if (course === 'dessert') {
    // Rice is a rice pudding. A table with nothing sweet becomes a vehicle dessert (a custard or
    // cream tart, pancakes) carrying the rest made sweet (Group 1: never leaves or a fried egg).
    if (has('rice')) return ['dessert-bowl'];
    const fruit = ids.some((id) => TART_FILLING.includes(id));
    if (!ids.some((id) => SWEET_OK_TASTE(id))) return ['tart', 'pancake-stack'];
    if (has('milk') && !fruit) add('pancake-stack');
    if (fruit) add('tart');
    add('plated-dessert');
    add('dessert-bowl');
    add('pancake-stack');
    return out;
  }
  // R11 Group 2 (B2): the cooked-together constructions come first where the table clearly suits them.
  const built = cookedTogether(ids, course, taste);
  if (has('rice')) return built.includes('risotto') ? (protein ? ['rice-bowl', 'risotto'] : ['risotto', 'rice-bowl']) : ['rice-bowl'];
  for (const id of built) add(id);
  // A main is always plated, never a salad or a soup (Group 1): its leaves are wilted beside the food.
  if (has('romaine') && course !== 'main') return ['leaf-salad'];
  const threaded = ['chicken', 'steak', 'salmon'].find((p) => has(p) && SKEWERS[p].some((bead) => bead.ingredient !== p && has(bead.ingredient)));
  const skillet = (has('eggs') && ids.some((id) => ['tomato', 'pepper', 'mushroom', 'spinach'].includes(id))) || (has('broccoli') && has('cheese'));
  const soupy = ['potato', 'tomato', 'pepper'].some(has);
  if (course === 'starter') {
    if (has('salmon') || has('steak')) add('tartare-crudo');
    if (ids.some((id) => LEAFY.includes(id))) add('leaf-salad');
    if (soupy && !protein) add('soup-bowl');
    add('composed-plate');
    if (ids.some((id) => CRUDO.includes(id))) add('tartare-crudo');
    // A salad only when the table brings leaves (a "salad" of chicken and onion had none, item B).
    if (ids.some((id) => LEAFY.includes(id))) add('leaf-salad');
    return out;
  }
  if (course === 'snack') {
    if (threaded) add('skewer-platter');
    // A sweet snack of fruit or milk is pancakes first; anything else is toast.
    const sweetSnack = taste !== 'Savoury' && ids.some((id) => TART_FILLING.includes(id));
    // (R10 Group 3, item n: one fruit alone at Classic stays about that fruit, a few pieces on a
    // small plate; pancakes or toast carrying it only as a step out.)
    if (sweetSnack && ids.length === 1) add('plated-dessert');
    if (sweetSnack && !ids.includes('baguette')) add('pancake-stack');
    add('toast-board');
    if (sweetSnack) add('pancake-stack');
    return out;
  }
  // Main.
  if (skillet) add('skillet-bake');
  if (has('baguette') && !protein) add('toast-board');
  add('circular-plate');
  // Mash only when the table brings the potato (never a library mash: the P0 list).
  if (has('potato')) add('mash-plate');
  if (threaded) add('skewer-platter');
  // A main is always a plated dish, never a soup (item H); soup is a starter.
  void soupy;
  return out;
}

/**
 * R11 Group 2 (B2): the cooked-together dishes a savoury table suits, most recognisable first: an
 * omelette (eggs with anything), a stir-fry (a protein with two or more stir-fry vegetables), a stew or
 * curry (a protein with a vegetable that stews), a gratin (a vegetable with cheese, milk or butter), a
 * risotto (rice with mushroom, spinach, cheese, butter, tomato, pepper or a protein). Never on a sweet table.
 */
export function cookedTogether(ids: string[], course: Course, taste: string): LayoutId[] {
  if (taste === 'Sweet' || course === 'dessert' || course === 'drink') return [];
  const has = (id: string) => ids.includes(id);
  const count = (list: string[]) => list.filter(has).length;
  const protein = ids.some((id) => ['chicken', 'steak', 'salmon'].includes(id));
  const out: LayoutId[] = [];
  if (has('eggs') && ids.length > 1) out.push('omelette-plate');
  if (has('rice') && (protein || count(['mushroom', 'spinach', 'cheese', 'butter', 'tomato', 'pepper']) > 0) && course !== 'snack') out.push('risotto');
  if (has('rice')) return out;
  if (protein && course === 'main' && count(['pepper', 'broccoli', 'mushroom', 'onion', 'cabbage', 'garlic']) >= 2) out.push('stir-fry');
  if (protein && course !== 'snack' && count(['tomato', 'onion', 'pepper', 'potato', 'mushroom', 'spinach']) >= 1) out.push('stew-bowl');
  if (course !== 'starter' && count(['potato', 'broccoli', 'cabbage', 'spinach', 'mushroom', 'tomato']) >= 1 && count(['cheese', 'milk', 'butter']) >= 1) out.push('gratin-dish');
  return out.filter((id) => layoutById(id)!.courses.includes(course));
}

/**
 * The archetype for this cook. Classic (Wild under 30) takes the first; a step out (30 to 69)
 * either of the first two; Unhinged (70 and up) one of the others, never the classic, so Wild 0
 * and Wild 100 always come out as different dishes when the table allows.
 */
export function pickArchetype(ids: string[], choices: CookChoices, random: () => number, candidates = layoutCandidates(ids, choices.course.toLowerCase() as Course, choices.taste)): LayoutSpec {
  const b = band(choices.wild);
  const n = candidates.length;
  // (Unhinged with heroes about: never the first hero, nor the plated classic behind them, and each
  // other hero counts twice against a plated dish.)
  if (b === 2 && isHeroLayout(candidates[0]) && n > 1) {
    // (Another hero when the table can be one, pickDish has it; a plated dish only when it cannot.)
    const classic = candidates.find((id) => !isHeroLayout(id));
    const rest = candidates.slice(1).filter((id) => id !== classic);
    const pool = (rest.length ? rest : candidates.slice(1)).flatMap((id) => (isHeroLayout(id) ? [id, id] : [id]));
    return layoutById(pool[Math.floor(random() * pool.length)])!;
  }
  const index = b === 0 || n === 1 ? 0 : b === 1 ? Math.floor(random() * Math.min(2, n)) : 1 + Math.floor(random() * (n - 1));
  return layoutById(candidates[index])!;
}

/** The older name, kept for callers. */
export const pickLayout = pickArchetype;

/**
 * The sauce, chosen for the dish (the fix list: never the berry sauce on every fruit dish). The
 * table's own sauce first; then by archetype, taste and who the heroes are.
 */
function chooseSauce(layout: LayoutSpec, ids: string[], lead: string, taste: string, wild: number, sweetDish = false): string {
  const has = (id: string) => ids.includes(id);
  const sweet = sweetDish || ['tart', 'plated-dessert', 'dessert-bowl', 'pancake-stack'].includes(layout.id);
  if (has('sauce') && !sweet) return has('tomato') ? 'pool:tomato-sauce' : 'pool:chili';
  // Pancakes take a syrup, never a fruit sauce (item 5): maple, honey or caramel.
  if (layout.id === 'pancake-stack') return wild < 30 ? 'pool:maple' : wild < 70 ? (CITRUS.includes(lead) || lead === 'peach' ? 'pool:honey' : 'pool:maple') : 'pool:caramel';
  if (sweet) {
    if (BERRIES.includes(lead)) return 'pool:berry-sauce';
    if (['apple', 'pear', 'milk', 'butter', 'cheese', 'rice'].includes(lead)) return 'pool:caramel';
    if (CITRUS.includes(lead) || ['peach', 'watermelon'].includes(lead)) return 'pool:honey';
    return ids.some((id) => BERRIES.includes(id)) ? 'pool:berry-sauce' : 'pool:caramel';
  }
  if (layout.id === 'skillet-bake') return has('cheese') || has('broccoli') ? 'pool:cheese-sauce' : 'pool:tomato-sauce';
  if (ids.some((id) => ['lemon', 'lime'].includes(id))) return 'pool:citrus-oil';
  if (has('butter')) return 'pool:brown-butter';
  if (['steak', 'chicken', 'mushroom'].includes(lead)) return 'pool:jus';
  if (['salmon', 'eggs', 'potato'].includes(lead)) return has('milk') || wild < 50 ? 'pool:cream' : 'pool:herb-oil';
  if (has('milk')) return 'pool:cream';
  if (lead === 'tomato') return 'pool:tomato-sauce';
  if (lead === 'pepper' && taste !== 'Sweet' && wild >= 50) return 'pool:chili';
  if (layout.id === 'tartare-crudo' || layout.id === 'composed-plate') return 'pool:citrus-oil';
  if (taste === 'Sweet') return 'pool:honey';
  return 'pool:herb-oil';
}

/** The family of a sauce (for smears, oil dots and gels that match it). */
const SAUCE_FAMILY: Record<string, FamilyId> = {
  'pool:caramel': 'caramel', 'pool:maple': 'maple', 'pool:berry-sauce': 'berry-sauce', 'pool:honey': 'honey', 'pool:citrus-oil': 'citrus-oil', 'pool:chili': 'chili-oil',
  'pool:herb-oil': 'herb-oil', 'pool:jus': 'jus', 'pool:cream': 'cream-sauce', 'pool:tomato-sauce': 'tomato-sauce', 'pool:cheese-sauce': 'cheese-sauce',
  'pool:brown-butter': 'brown-butter',
};

/** The juice a drink is made of: the juiciest table ingredient, else a savoury glass. */
const DRINK_OF: Record<string, string> = {
  watermelon: 'drink:watermelon', strawberry: 'drink:strawberry', orange: 'drink:orange', apple: 'drink:apple', pear: 'drink:pear', peach: 'drink:peach',
  grapes: 'drink:grape', blueberries: 'drink:blueberry', lime: 'drink:lime', lemon: 'drink:lemon', tomato: 'drink:tomato', pepper: 'drink:pepper',
  spinach: 'drink:spinach', avocado: 'drink:avocado', cabbage: 'drink:green', romaine: 'drink:green', broccoli: 'drink:green', milk: 'drink:milk',
  cheese: 'drink:milk', butter: 'drink:milk', rice: 'drink:horchata', sauce: 'drink:bloody',
};
const JUICE_ORDER = ['watermelon', 'strawberry', 'orange', 'apple', 'pear', 'peach', 'grapes', 'blueberries', 'lime', 'lemon', 'tomato', 'pepper', 'spinach', 'avocado', 'cabbage', 'romaine', 'broccoli', 'sauce', 'rice', 'milk', 'cheese', 'butter'];
/** The cut that rests against the glass. */
const GLASS_CUT: Record<string, string> = {
  watermelon: 'cube', strawberry: 'half', orange: 'wheel', apple: 'slice', pear: 'slice', peach: 'slice', grapes: 'berry', blueberries: 'berry',
  lime: 'wheel', lemon: 'wheel', tomato: 'wheel', pepper: 'strip', avocado: 'slice', spinach: 'leaf', onion: 'wheel',
};

/** What may stand by a glass as its garnish (R8): produce or leaves, never bread, meat, cheese or garlic. */
export function byGlassOk(id: string): boolean {
  return ['produce', 'leafy'].includes(TRAITS[id]?.category ?? '');
}

/** Unhinged's other cut by the glass. */
const GLASS_CUT_WILD: Record<string, string> = { orange: 'wedge', apple: 'wedge', pear: 'half', peach: 'wedge', lime: 'wedge', lemon: 'wedge', strawberry: 'slice', pepper: 'slice' };

/** The cut a fruit takes on a tart or pancakes. */
const TOPPING_CUT: Record<string, string> = {
  apple: 'slice', pear: 'slice', peach: 'slice', strawberry: 'half', blueberries: 'berry', grapes: 'berry', lemon: 'wheel', lime: 'wheel', orange: 'wheel',
  cheese: 'crumble', watermelon: 'cube', tomato: 'wheel', avocado: 'slice', pepper: 'strip', mushroom: 'slice', onion: 'wheel', spinach: 'leaf', cabbage: 'leaf',
  baguette: 'cube', potato: 'wheel', salmon: 'ribbon', eggs: 'egg', broccoli: 'half', garlic: 'chip', chicken: 'slice', steak: 'steak',
};
/** How many of a topping, by its cut. */
function toppingCount(form: string, random: () => number): number {
  // (True-size pieces: fewer of them, so they fit their platform without piling.)
  if (form === 'berry') return between(random, [7, 9]);
  if (form === 'ribbon') return between(random, [4, 5]);
  if (form === 'flake') return between(random, [7, 9]);
  if (form === 'slice' || form === 'strip') return odd(between(random, [5, 7]));
  if (form === 'crumble' || form === 'chip') return between(random, [5, 7]);
  if (form === 'whole' || form === 'egg') return 1;
  return odd(between(random, [5, 7]));
}

/** True when the slots serve this table ingredient: as a piece, the vehicle (toast, mash) or in the base. */
export function servedBy(slots: Pick<Slots, 'hero' | 'support' | 'accent' | 'inBase' | 'layout'>, id: string): boolean {
  if (slots.hero.id === id || slots.support.some((p) => p.id === id) || slots.accent.some((p) => p.id === id) || slots.inBase.includes(id)) return true;
  return id === 'baguette' && slots.layout.id === 'toast-board';
}

/**
 * Counts that fit at true size (R4: pieces are never shrunk to fit): a cut of a big fruit (an orange
 * wheel is 7 cm) comes in threes at most, a middling one in fours; a rice bowl holds five of anything.
 */
function capForTrueSize(slots: Slots): void {
  // A fried or poached egg is 9 cm of white: two at most (a Cilbir's pair), one on a toast board.
  for (const p of [slots.hero, ...slots.support, ...slots.accent]) if (p.id === 'eggs' && p.form === 'egg') p.count = Math.min(p.count, slots.layout.id === 'toast-board' ? 1 : 2);
  // A mound of leaves as a dish's lead (Goma-ae): five, so none is left draped over air.
  if (slots.hero.form === 'leaf' && slots.layout.id !== 'leaf-salad') slots.hero.count = Math.min(slots.hero.count, 5);
  // In a soup, a few pieces gathered in the middle, never a field of them drifting apart.
  if (slots.layout.id === 'soup-bowl') for (const p of [slots.hero, ...slots.support, ...slots.accent]) if (['torn', 'cube', 'slice', 'strip'].includes(p.form)) p.count = Math.min(p.count, 4);
  const many = ['wheel', 'half', 'wedge', 'slice', 'cube', 'berry', 'strip'];
  for (const p of [slots.hero, ...slots.support, ...slots.accent]) {
    if (!many.includes(p.form) || p.id === 'baguette') continue;
    const r = BODY[p.id]?.r ?? 2;
    // (A full 7 cm onion slice is a big flat piece: two at most.)
    // (R12 part 2: a cube is cut to its true 2 to 2.5 cm whatever the body it came from, so a steak's
    // cubes are not held to three as its whole steak would be.)
    const cap = p.id === 'onion' && p.form === 'wheel' ? 2 : p.form === 'cube' ? 99 : r >= 3.2 ? 3 : r >= 2.4 ? 4 : 99;
    p.count = Math.min(p.count, cap, slots.layout.id === 'rice-bowl' ? 5 : 99);
  }
  // An area budget (cm², seen from above): what the vessel holds at true size without piling. The
  // biggest group gives up a piece at a time, never below one, so every ingredient still shows.
  const budget: Partial<Record<LayoutId, number>> = { 'rice-bowl': 110, 'soup-bowl': 110, 'skillet-bake': 170, 'dessert-bowl': 150 };
  const limit = budget[slots.layout.id] ?? (['toast-board', 'tart', 'pancake-stack', 'glass-drink', 'mash-plate'].includes(slots.layout.id) ? Infinity : 240);
  const area = (p: Piece) => {
    if (isComponent(p.id)) return 0;
    const info = elementInfo(p.id, p.form);
    const one = info.shape === 'rect' ? info.w! * info.h! : info.shape === 'half' ? (Math.PI * info.r! ** 2) / 2 : Math.PI * info.r! ** 2;
    // (R10 Group 3: a fan overlaps, each slice covering about a third of a new slice's area.)
    return info.group === 'fan' ? one * (1 + 0.3 * (p.count - 1)) : one * p.count;
  };
  // (A fan of avocado on a bowl is three slices at least: one slice read as a stray, item i.)
  for (const p of [...slots.support, ...slots.accent]) if (p.id === 'avocado' && p.form === 'slice' && slots.layout.id === 'rice-bowl') p.count = Math.max(p.count, 3);
  const groups = [slots.hero, ...slots.support, ...slots.accent];
  for (let guard = 0; guard < 40 && groups.reduce((sum, p) => sum + area(p), 0) > limit; guard++) {
    const biggest = groups.filter((p) => p.count > 1).sort((a, b) => area(b) - area(a))[0];
    if (!biggest) break;
    biggest.count--;
  }
}

/** Forms only an archetype may use: skewers, pancakes and mash. */
const ARCHETYPE_FORMS = ['skewer', 'pancake', 'mash'];

/** A table ingredient's cut for a role, from its traits (skewers only as a skewer hero). */
function formFor(id: string, slot: 'hero' | 'support' | 'accent', wild: number, random: () => number, dessert = false): string | undefined {
  // A tall cheesecake only for dessert (the fix list: a savoury cheese is a wedge or a melt).
  // Platform forms belong to their own archetype (pancakes to the stack, mash to the mash plate):
  // never picked as a plain cut, so a savoury starter never becomes pancakes (the P0 list).
  const forms = (TRAITS[id]?.forms[slot] ?? []).filter((f) => !ARCHETYPE_FORMS.includes(f) && (dessert || !['cake', 'pastry'].includes(f)));
  if (!forms.length) return undefined;
  // Classic takes the first (the signature cut); higher Wild may take another.
  return wild >= 30 && forms.length > 1 && random() < (wild >= 70 ? 0.7 : 0.4) ? forms[1 + Math.floor(random() * (forms.length - 1))] : forms[0];
}

/** Who plays which part. Every table ingredient appears, in a slot and form its traits allow. */
export function assignSlots(ids: string[], choices: CookChoices, layout: LayoutSpec, random: () => number): Slots {
  const course = choices.course.toLowerCase() as Course;
  const wild = choices.wild;
  const left = new Set(ids);
  const inBase: string[] = [];
  const take = (id: string) => left.delete(id);
  const sweetFirst = course === 'dessert' || choices.taste === 'Sweet';
  // A sweet dish is led by something sweet whenever the table has it (Group 1: never an egg first).
  const rank = (id: string) => heroPriority(id) - (sweetFirst && TRAITS[id]?.taste !== 'savoury' ? (course === 'dessert' ? 10 : 2.5) : 0);
  const byRank = (list: string[]) => [...list].sort((a, b) => rank(a) - rank(b));

  let base = 'none';
  let hero = undefined as Piece | undefined;
  let star = byRank(ids)[0];
  const heroFrom = (id: string, form: string, count: number) => {
    hero = { id, form, count };
    take(id);
  };
  const support: Piece[] = [];
  const accent: Piece[] = [];

  // ---- The base: what the food sits in ----
  if (layout.id === 'rice-bowl') (base = 'rice'), take('rice'), inBase.push('rice');
  if (layout.id === 'leaf-salad') {
    const leafy = ['romaine', 'spinach', 'cabbage'].find((id) => left.has(id));
    if (leafy) (base = `leaves:${leafy}`), take(leafy), inBase.push(leafy);
  }
  if (layout.id === 'soup-bowl') {
    const soup = ['potato', 'tomato', 'pepper'].find((id) => left.has(id));
    // No soup ingredient on the table: a cream soup, still in the deep soup bowl.
    base = soup ? `soup:${soup}` : 'soup:cream';
    // The soup's own ingredient is the soup (not fries floating in it), when something else can go in.
    if (soup && [...left].some((id) => id !== soup && id !== 'milk')) take(soup), inBase.push(soup);
    if (left.has('milk')) take('milk'), inBase.push('milk');
  }
  if (layout.id === 'dessert-bowl' && left.has('rice')) (base = 'mash:risotto'), take('rice'), inBase.push('rice');
  // R11 Group 2 (B2): the cooked-together bases. A stew's sauce body takes its colour from what is
  // cooked into it (tomato or pepper red, spinach green, else a brown braise); a gratin's layers are its
  // vegetable with the dairy; a risotto is the rice itself; a stir-fry's coat is a glossy dark sauce.
  const into = (id: string) => left.has(id) && (take(id), inBase.push(id));
  if (layout.id === 'stew-bowl') {
    base = left.has('tomato') || left.has('pepper') ? 'soup:stew-red' : left.has('spinach') ? 'soup:stew-green' : 'soup:stew-brown';
    for (const id of ['tomato', 'milk', 'butter', 'sauce']) into(id);
    if (base === 'soup:stew-green') into('spinach');
  }
  if (layout.id === 'gratin-dish') {
    const veg = ['potato', 'broccoli', 'cabbage', 'spinach', 'mushroom', 'tomato'].find((id) => left.has(id)) ?? 'potato';
    base = `bake:${veg}${left.has('cheese') ? ':cheese' : ''}`;
    for (const id of ['cheese', 'milk', 'butter']) into(id);
  }
  if (layout.id === 'risotto') {
    base = 'mash:risotto';
    for (const id of ['rice', 'cheese', 'butter', 'milk']) into(id);
  }
  if (layout.id === 'stir-fry') {
    base = left.has('sauce') ? 'pool:chili' : 'pool:jus';
    into('sauce');
  }

  if (layout.id === 'glass-drink') {
    // Any juicable hero makes the drink; milk makes it a shake; a table with nothing to juice
    // becomes a savoury glass, a golden consommé (named so in the title).
    const fruit = JUICE_ORDER.find((id) => left.has(id) && id !== 'milk' && id !== 'cheese' && id !== 'butter');
    const pour = fruit ?? JUICE_ORDER.find((id) => left.has(id));
    base = pour ? DRINK_OF[pour] : 'drink:consomme';
    star = pour ?? byRank(ids)[0];
    if (pour) take(pour), inBase.push(pour);
    for (const dairy of ['milk', 'cheese', 'butter']) if (left.has(dairy)) take(dairy), inBase.push(dairy);
    // The cut against the glass: the drink's own fruit where it has one; else a lemon wheel.
    // Unhinged stacks a little heap of it against the glass, in another cut where there is one.
    const cut = pour && GLASS_CUT[pour];
    const wildCut = pour && GLASS_CUT_WILD[pour] && Object.values(TRAITS[pour].forms).flat().includes(GLASS_CUT_WILD[pour]) ? GLASS_CUT_WILD[pour] : undefined;
    const heap = band(wild) === 2;
    // Only what is on the table (Group 2: a lemon wheel appeared with no lemon). The rim garnish is
    // the drink's own fruit, else another table ingredient with a cut; with nothing to cut, a cap of
    // whipped cream (a staple), never an invented fruit.
    // (By a glass, broccoli is a small halved floret, never a whole head.)
    // Leaves beside a glass read as litter: cabbage and romaine are blended into the drink.
    const GLASS_PIECE: Record<string, string> = { broccoli: 'half', cabbage: 'blend', romaine: 'blend' };
    const garnishFrom = [...left].find((id) => GLASS_CUT[id]);
    if (cut) hero = { id: pour!, form: heap && wildCut ? wildCut : cut, count: heap ? 3 : 1 };
    else if (garnishFrom) (hero = { id: garnishFrom, form: GLASS_CUT[garnishFrom], count: 1 }), take(garnishFrom);
    else {
      // Nothing to cut: the table's other ingredient is the garnish beside the glass (a savoury
      // glass never gets a cap of cream); only a glass of nothing but its drink gets the cream.
      const other = [...left].find((id) => byGlassOk(id) && GLASS_PIECE[id] !== 'blend' && (GLASS_PIECE[id] ?? formFor(id, 'support', 0, random) ?? formFor(id, 'accent', 0, random)));
      if (other) (hero = { id: other, form: GLASS_PIECE[other] ?? formFor(other, 'support', 0, random) ?? formFor(other, 'accent', 0, random)!, count: 1 }), take(other);
      else hero = heap ? { id: 'quenelle', form: 'ice-cream', count: 1 } : { id: 'whip', form: 'cream', count: 1 };
    }
    // Unhinged piles it on: three of the garnish (by the glass) instead of one.
    if (heap && !isComponent(hero.id)) hero.count = 3;
    // Every other table ingredient shows: a cut by the glass, or a small piece beside it (a crisp of
    // bread, a slice of steak), never hidden in the glass where nobody sees it.
    // (R8: only produce stands by a glass; bread, meat, cheese or garlic loose on the table beside a
    // drink is litter, so it is blended in, as bread is in a salmorejo.)
    for (const id of [...left]) {
      const c = GLASS_CUT[id];
      const piece = c ?? GLASS_PIECE[id] ?? formFor(id, 'support', 0, random) ?? formFor(id, 'accent', 0, random) ?? formFor(id, 'hero', 0, random);
      if (piece && byGlassOk(id) && !['mash', 'pancake', 'cake', 'pastry', 'blend'].includes(piece)) support.push({ id, form: piece, count: c === 'berry' || heap ? 3 : 1 });
      else inBase.push(id);
      take(id);
    }
    return { layout, hero, support, accent, base, inBase, ware: 'glass', course: 'drink', star, sauce: 'none' };
  }

  // The table's sauce never becomes a piece: it is the pool (or the drizzle on a dry layout).
  if (left.has('sauce') && !isSweetDish(layout.id, course, choices.taste, ids)) {
    if (base === 'none') base = left.has('tomato') ? 'pool:tomato-sauce' : 'pool:chili';
    take('sauce');
    inBase.push('sauce');
  } else if (left.has('sauce')) {
    // In a sweet dish the hot sauce is a chili caramel (made sweet below), never a pool.
    take('sauce');
    inBase.push('sauce');
  }

  // ---- The hero ----
  const b = band(wild);
  switch (layout.id) {
    case 'tart':
    case 'pancake-stack': {
      // The vehicle is the platform; the table's best filling is the star on it.
      const filling = byRank([...left].filter((id) => TART_FILLING.includes(id) && id !== 'butter' && id !== 'milk'));
      // Eggs in a tart are its custard (Group 1: an egg in a dessert is never a fried egg); in pancakes,
      // they are in the batter.
      const custard = left.has('eggs');
      // A citrus tart is a curd tart: the lemon or lime is its filling, not wheels on top.
      const curd = filling.length === 0 ? (['lemon', 'lime'] as const).find((id) => left.has(id)) : undefined;
      const vehicle = layout.id === 'tart' ? componentPiece('tart', curd ? (curd === 'lemon' ? 'lemon-flesh' : 'lime-flesh') : custard ? 'custard' : left.has('milk') || left.has('cheese') || filling.length === 0 ? 'cream' : 'pastry', 1, 'under').part! : 'milk:pancake';
      if (curd && layout.id === 'tart') take(curd), inBase.push(curd), (star = curd);
      if (custard) take('eggs'), inBase.push('eggs');
      // Pancakes come as a stack of three or four (item 5).
      hero = { id: vehicle.split(':')[0], form: vehicle.split(':')[1], count: layout.id === 'pancake-stack' ? between(random, [3, 4]) : 1 };
      if (layout.id === 'pancake-stack' && left.has('milk')) take('milk');
      if (left.has('butter')) take('butter'), inBase.push('butter');
      if (left.has('milk')) take('milk'), inBase.push('milk');
      const top = filling[0] ?? byRank([...left])[0];
      if (top) {
        let form = TOPPING_CUT[top] ?? formFor(top, 'support', wild, random) ?? 'slice';
        // (R12 part 2d: on a pancake stack a steak is seared bites at true size, on top, never a whole
        // 14 cm steak hanging over the stack and the rim.)
        if (layout.id === 'pancake-stack' && form === 'steak') form = 'cube';
        support.push({ id: top, form, count: toppingCount(form, random) });
        take(top);
        star = top;
      } else star = ids.includes('milk') ? 'milk' : ids.includes('butter') ? 'butter' : star;
      break;
    }
    case 'skewer-platter': {
      const p = ['chicken', 'steak', 'salmon'].find((id) => left.has(id) && SKEWERS[id].some((bd) => bd.ingredient !== id && left.has(bd.ingredient)));
      if (p) {
        // Two skewers: a third crowded the plate and rolled off it.
        heroFrom(p, 'skewer', 2);
        // Its partners are already threaded on the stick: they are in the dish, not a second heap.
        for (const bead of SKEWERS[p]) if (left.has(bead.ingredient)) take(bead.ingredient), inBase.push(bead.ingredient);
        star = p;
      }
      break;
    }
    case 'toast-board': {
      // Toast is the vehicle: the table's bread, or the library's.
      if (left.has('baguette')) take('baguette');
      // Two slices (item 6); one crostini under a whole seared salmon fillet (item D).
      hero = { id: 'baguette', form: 'toast', count: 2 };
      break;
    }
    // R11 Group 2 (B2): the cooked-together heroes.
    case 'stew-bowl':
    case 'stir-fry': {
      // Big pieces of the protein, sunk into the stew; small pieces of it in the stir-fry heap.
      const p = ['chicken', 'steak', 'salmon'].find((id) => left.has(id));
      if (p) heroFrom(p, p === 'chicken' ? 'torn' : 'cube', layout.id === 'stir-fry' ? 7 : 5);
      break;
    }
    case 'gratin-dish': {
      // The vegetable's slices on the browned top, set into it.
      const veg = ['potato', 'broccoli', 'mushroom', 'tomato', 'cabbage', 'spinach'].find((id) => left.has(id));
      const cut: Record<string, [string, number]> = { potato: ['wheel', 5], broccoli: ['half', 3], mushroom: ['slice', 5], tomato: ['wheel', 3], cabbage: ['leaf', 3], spinach: ['leaf', 4] };
      if (veg) heroFrom(veg, cut[veg][0], cut[veg][1]);
      break;
    }
    case 'risotto': {
      // One hero on top of the rice: mushroom slices, the protein, a tomato or pepper, spinach.
      const lead = ['mushroom', 'salmon', 'chicken', 'steak', 'tomato', 'pepper', 'spinach'].find((id) => left.has(id));
      const cut: Record<string, [string, number]> = { mushroom: ['slice', 5], salmon: ['flake', 5], chicken: ['torn', 5], steak: ['cube', 4], tomato: ['wedge', 3], pepper: ['strip', 3], spinach: ['leaf', 4] };
      if (lead) heroFrom(lead, cut[lead][0], cut[lead][1]);
      break;
    }
    case 'omelette-plate': {
      if (left.has('eggs')) heroFrom('eggs', 'omelette', 1);
      break;
    }
    case 'mash-plate': {
      // Only cooked when the table has a potato (layoutCandidates).
      if (left.has('potato')) heroFrom('potato', 'mash', 1);
      break;
    }
    case 'skillet-bake': {
      // Two fried eggs fit a pan with their vegetables round them; three crowded it.
      if (left.has('eggs')) heroFrom('eggs', b === 2 && random() < 0.5 ? 'omelette' : 'egg', 2);
      else if (left.has('broccoli')) heroFrom('broccoli', 'whole', 3);
      break;
    }
    case 'soup-bowl': {
      const p = byRank([...left].filter((id) => id !== 'baguette' && (id === 'eggs' || TRAITS[id]?.forms.stew?.length || TRAITS[id]?.forms.support?.includes('cube'))));
      if (p[0] === 'eggs') heroFrom('eggs', 'egg', 2);
      else if (p[0]) heroFrom(p[0], TRAITS[p[0]].forms.stew?.[0] ?? 'cube', between(random, [5, 7]));
      break;
    }
    case 'rice-bowl': {
      // Proper pieces laid in the rice: sliced or torn chicken, salmon slices, an egg (the fix list).
      const p = byRank([...left].filter((id) => TRAITS[id]?.forms.hero?.length || TRAITS[id]?.forms.support?.length));
      const lead = p[0];
      if (lead === 'eggs') heroFrom('eggs', 'egg', 1);
      else if (lead === 'chicken') heroFrom('chicken', b === 0 ? 'slice' : random() < 0.5 ? 'torn' : 'slice', 1);
      else if (lead === 'chicken' || lead === 'steak') heroFrom(lead, 'steak', 1);
      else if (lead === 'salmon') heroFrom('salmon', b === 2 ? 'cube' : 'slice', b === 2 ? 7 : 5);
      else if (lead) {
        let form = formFor(lead, 'support', wild, random) ?? formFor(lead, 'hero', wild, random)!;
        // (R12 part 2d: cheese in a rice bowl is diced, never 5 cm slabs a third of the bowl across.)
        if (lead === 'cheese' && ['slice', 'wedge'].includes(form)) form = 'cube';
        heroFrom(lead, form, form === 'whole' ? 1 : odd(between(random, [5, 7])));
        if (lead === 'avocado') hero!.count = 5;
      }
      if (hero && hero.id === 'chicken' && hero.form === 'torn') hero.count = odd(between(random, [7, 9]));
      break;
    }
    case 'tartare-crudo': {
      // Cut small or thin and packed as one mound (raw: a crudo is never seared).
      // (Only an ingredient that can be cut into pieces leads; milk alone goes into the sauce.)
      const cuttable = (id: string) => !!(formFor(id, 'support', 0, random) ?? formFor(id, 'hero', 0, random) ?? TRAITS[id]?.forms.accent?.[0]);
      const lead = byRank([...left].filter((id) => CRUDO.includes(id)))[0] ?? byRank([...left].filter(cuttable))[0];
      if (lead) {
        const cut = lead === 'salmon' ? (b === 0 ? 'slice' : 'cube') : lead === 'avocado' ? 'slice' : lead === 'tomato' ? 'wedge' : 'cube';
        const allowed = Object.values(TRAITS[lead]?.forms ?? {}).flat();
        heroFrom(lead, allowed.includes(cut) ? cut : formFor(lead, 'support', wild, random) ?? formFor(lead, 'hero', wild, random) ?? TRAITS[lead]?.forms.accent?.[0] ?? 'cube', cut === 'slice' ? 5 : odd(between(random, [7, 9])));
      }
      break;
    }
    case 'composed-plate': {
      // The hero cut properly: citrus in thin wheels (a carpaccio), the rest in its signature cut.
      const lead = byRank([...left])[0];
      if (lead && ['lemon', 'lime', 'orange'].includes(lead)) heroFrom(lead, 'wheel', 3);
      break;
    }
    default:
      break;
  }

  if (!hero) {
    // The highest-ranking ingredient that can lead, in its signature cut.
    // In a salad or a soup the bread is croutons, never the hero (a toast slab on the leaves).
    const crouton = ['leaf-salad', 'soup-bowl'].includes(layout.id);
    const lead = byRank([...left].filter((id) => !(crouton && id === 'baguette') && formFor(id, 'hero', 0, random, course === 'dessert')))[0];
    if (lead) {
      const form = formFor(lead, 'hero', wild, random, course === 'dessert')!;
      // Big single pieces lead alone (a cheese wedge, a cabbage wedge, a sliced chicken breast);
      // small cuts lead as a group; a pepper is a pair of charred halves or a bunch of strips.
      let count = 1;
      if (form === 'drumstick') count = 2;
      else if (form === 'egg') count = between(random, [1, 2]);
      else if (form === 'whole' && lead === 'broccoli') count = 2;
      else if (lead === 'pepper') count = form === 'half' ? 2 : 5;
      else if (form === 'torn') count = odd(between(random, [7, 9]));
      else if (['half', 'wedge', 'cube', 'whole'].includes(form) && !['cabbage', 'avocado', 'cheese'].includes(lead)) count = odd(between(random, [3, 5]));
      else if (form === 'slice' && !['chicken'].includes(lead)) count = odd(between(random, [5, 7]));
      heroFrom(lead, form, count);
    }
  }
  if (!hero) {
    // Nothing can lead (lime, garlic, sauce on their own): the most substantial accent becomes a
    // generous group, still honestly plated. With everything already in the base (romaine alone),
    // crispy garlic over the leaves leads.
    const any = byRank([...left]).find((id) => TRAITS[id]?.forms.accent?.length || TRAITS[id]?.forms.support?.length);
    if (any) {
      const form = (TRAITS[any].forms.accent ?? TRAITS[any].forms.support!)[0];
      heroFrom(any, form, any === 'garlic' ? 9 : 5);
    } else if (course === 'dessert') hero = { id: 'whip', form: 'cream', count: 3 };
    else hero = { id: 'whip', form: 'cream', count: 1 };
  }
  // (Never invented garlic: the last resort is a staple, a little whipped cream.)
  hero ??= { id: 'whip', form: 'cream', count: 1 };
  if (ids.includes(hero.id) && !['tart', 'pancake-stack', 'toast-board'].includes(layout.id)) star = hero.id;

  // ---- The support bunch, then accents: generous counts (volume, never one lonely piece) ----
  const platform = layout.packing === 'platform';
  const supportCount = (form: string) => (['steak', 'fillet', 'drumstick'].includes(form) ? 1 : form === 'fries' ? between(random, [12, 16]) : form === 'whole' ? 2 : form === 'egg' ? 2 : form === 'half' && platform ? 3 : between(random, layout.support));
  for (const id of byRank([...left])) {
    const traits = TRAITS[id];
    if (!traits) continue;
    // Garlic is always a handful of chips; lemon and lime are accents.
    const asAccent = id === 'garlic' || (!traits.forms.support?.length && traits.forms.accent?.length) || (support.length >= 1 && traits.forms.accent?.length);
    if (!asAccent && traits.forms.support?.length) {
      let form = formFor(id, 'support', wild, random)!;
      if (platform && form === 'fries') form = 'wedge';
      if (platform && TOPPING_CUT[id]) form = TOPPING_CUT[id];
      // Bread beside a plated dish is croutons (a whole slice found no room on the plate, R4).
      if (!platform && id === 'baguette' && form === 'toast') form = 'cube';
      // Salmon on toast lies flat and cut to size (R4): smoked-style ribbons, or seared flakes on a
      // step out; never a whole fillet block.
      if (layout.id === 'toast-board' && id === 'salmon') form = band(wild) >= 1 && random() < 0.5 ? 'flake' : 'ribbon';
      // (R11 Group 2, A2: on a mash the salmon is a fillet lying on it, never a twisted ribbon over air;
      // among salad leaves a tomato lies flat in wheels, never a wedge stood on its curved edge.)
      if (layout.id === 'mash-plate' && id === 'salmon') form = 'fillet';
      if (layout.id === 'leaf-salad' && id === 'tomato' && form === 'wedge') form = 'wheel';
      // (R12 part 2d: on a pancake stack a steak is seared bites at true size, on top, never a whole
      // 14 cm steak hanging over the stack and the rim.)
      if (layout.id === 'pancake-stack' && id === 'steak' && form === 'steak') form = 'cube';
      // A carved breast or a steak is one piece (sliced), never four of them.
      const single = ['steak', 'fillet', 'drumstick'].includes(form) || (id === 'chicken' && form === 'slice' && !platform);
      // Avocado slices fan in a short curve of five to seven (twelve read as a pile of cucumber).
      const fan = id === 'avocado' && form === 'slice' ? odd(between(random, [5, 6])) : form === 'leaf' ? between(random, [4, 5]) : undefined;
      support.push({ id, form, count: single ? 1 : fan ?? Math.max(1, supportCount(form)) });
    } else if (traits.forms.accent?.length) {
      const form = formFor(id, 'accent', wild, random)!;
      // Never one lonely piece: strips and wheels come at least in threes.
      // Citrus as an accent is a couple of small wedges at true size (one in a bowl of rice): whole
      // wheels at full size crowded the plate and fell off it (R4).
      const citrus = ['lemon', 'lime', 'orange'].includes(id);
      // In a soup it is one thin wheel at most, never wedges floating in it (R7: the gazpacho).
      if (citrus) accent.push(layout.id === 'soup-bowl' ? { id, form: 'wheel', count: 1 } : { id, form: 'wedge', count: layout.id === 'rice-bowl' ? 1 : 2 });
      else accent.push({ id, form, count: id === 'garlic' ? 5 : Math.max(['strip', 'wheel', 'slice'].includes(form) ? 3 : 1, odd(between(random, layout.accent))) });
    } else if (traits.forms.support?.length) {
      const form = formFor(id, 'support', wild, random)!;
      support.push({ id, form, count: supportCount(form) });
    } else if (traits.forms.base?.length || traits.forms.sauce?.length) {
      // Base-only ingredients that did not get the base (milk on a plate): they are in the sauce.
      inBase.push(id);
    }
    take(id);
  }
  // R11 Group 2 (B2): in a cooked-together dish everything else is cut to cook with it: chunks in a
  // stew, small pieces in a stir-fry, a risotto or an omelette, a few pieces set into a gratin's top.
  const COOK_CUT: Partial<Record<LayoutId, Record<string, string>>> = {
    'stew-bowl': { potato: 'cube', pepper: 'strip', onion: 'wheel', mushroom: 'half', spinach: 'leaf', broccoli: 'half', cabbage: 'leaf', baguette: 'cube', garlic: 'chip' },
    'stir-fry': { pepper: 'strip', broccoli: 'half', mushroom: 'slice', onion: 'wheel', cabbage: 'leaf', potato: 'cube', tomato: 'wedge', spinach: 'leaf', avocado: 'cube' },
    risotto: { mushroom: 'slice', pepper: 'strip', tomato: 'wedge', spinach: 'leaf', onion: 'wheel', broccoli: 'half', chicken: 'torn', steak: 'cube', salmon: 'flake' },
    'omelette-plate': { spinach: 'leaf', mushroom: 'slice', tomato: 'wedge', potato: 'cube', onion: 'wheel', pepper: 'strip', cheese: 'crumble', steak: 'cube', chicken: 'torn', salmon: 'flake', avocado: 'slice', broccoli: 'half' },
    'gratin-dish': { broccoli: 'half', mushroom: 'slice', tomato: 'wheel', potato: 'wheel', spinach: 'leaf', onion: 'wheel', steak: 'cube', chicken: 'torn', salmon: 'flake' },
  };
  // (A stir-fry's onion is cooked into its sauce: a whole ring hung over the bowl's rim.)
  if (layout.id === 'stir-fry')
    for (const list of [support, accent])
      for (const p of [...list]) if (p.id === 'onion') list.splice(list.indexOf(p), 1), inBase.push('onion');
  const cookCut = COOK_CUT[layout.id];
  if (cookCut)
    for (const p of [...support, ...accent]) {
      if (cookCut[p.id]) p.form = cookCut[p.id];
      const most = layout.id === 'stir-fry' ? 5 : layout.id === 'gratin-dish' ? 2 : 3;
      p.count = p.id === 'garlic' ? Math.min(p.count, 5) : p.form === 'wheel' && p.id === 'onion' ? 1 : Math.min(Math.max(p.count, 2), most);
    }
  // A second protein never sits beside the first as a second giant: it is cut small.
  for (const s of support) if (PROTEINS.includes(s.id) && PROTEINS.includes(hero.id) && s.id !== 'eggs') s.form = s.id === 'chicken' ? 'torn' : TRAITS[s.id].forms.support?.includes('cube') ? 'cube' : s.form;

  // ---- The sauce ----
  const wantsPool = layout.wantsUnderPool || layout.id === 'circular-plate';
  if (wantsPool && (base === 'none' || base === 'pool:chili') && !inBase.includes('sauce')) base = chooseSauce(layout, ids, star, choices.taste, wild, isSweetDish(layout.id, course, choices.taste, ids));
  if (base === 'none' && wantsPool) base = chooseSauce(layout, ids, star, choices.taste, wild, isSweetDish(layout.id, course, choices.taste, ids));
  // Milk or butter that went into the sauce is the sauce (it must be on the plate, as the caption says).
  // A toast board has no pool (a cream pool spread over the board, item 6): milk and butter are in the toast.
  const sauceable = (base === 'none' || base.startsWith('pool:')) && layout.id !== 'toast-board';
  if (inBase.includes('milk') && sauceable && !inBase.includes('sauce') && !['tart', 'pancake-stack'].includes(layout.id)) base = 'pool:cream';
  else if (inBase.includes('butter') && sauceable && !inBase.includes('sauce') && !['tart', 'pancake-stack'].includes(layout.id)) base = 'pool:brown-butter';

  // (No garlic chips unless the table brought garlic: never invent an ingredient, Group 2.)

  // The ware: Unhinged always takes the layout's alternative; a step out sometimes does.
  const ware = layout.wildWare && (b === 2 || (b === 1 && random() < 0.3)) ? layout.wildWare : layout.ware;
  // A sweet dish carries only sweet-compatible pieces (Group 1). Classic and a step out: every
  // savoury piece is made sweet (an egg a custard, a lime a curd, a tomato a jam). Unhinged keeps one
  // savoury piece, a single one, on purpose (one fried egg by a tart), never a pile of leftovers.
  const sweet = isSweetDish(layout.id, course, choices.taste, ids);
  const made: DishComponent[] = [];
  let twist: Piece | undefined;
  let filling: Slots['filling'];
  if (sweet) {
    // R13 follow-up (item 2): on a plated dessert a meat shows as itself, a cooked piece of it lying on
    // the plate beside the fruit or the cheese (sliced seared steak, a piece of seared salmon, sliced
    // roast chicken), never a crisp balanced on the food.
    // (Only beside a fruit or a cheese; first of the supports, so the plate always has room for it.)
    if (layout.id === 'plated-dessert' && ids.some((id) => PLATE_PARTNER.includes(id)))
      for (const id of ids)
        if (PLATED_MEAT[id] && hero.id !== id) {
          for (const list of [support, accent]) for (const p of [...list]) if (p.id === id) list.splice(list.indexOf(p), 1);
          if (inBase.includes(id)) inBase.splice(inBase.indexOf(id), 1);
          support.unshift({ id, ...PLATED_MEAT[id] });
        }
    const savoury = [...support, ...accent].filter((p) => !sweetPiece(p.id, p.form) && !platedMeat(layout.id, p, ids));
    // The twist is something with a presence (an egg, a slice of meat, a pepper strip), never a lone leaf.
    const candidates = savoury.filter((p) => p.form !== 'leaf' && p.id !== 'lemon' && p.id !== 'lime');
    if (b === 2 && candidates.length) {
      twist = candidates.find((p) => p.id === 'eggs') ?? candidates[0];
      twist.count = 1;
      if (twist.id === 'eggs') twist.form = 'egg';
      if (twist.id === 'chicken') twist.form = 'slice';
      // (A steak twist is one seared steak, sliced, never a lone cube.)
      if (twist.id === 'steak') twist.form = 'steak';
      savoury.splice(savoury.indexOf(twist), 1);
    }
    const sweeten = (id: string) => {
      const m = SWEETENED[id];
      if (!m || made.some((c) => c.from === id)) return;
      const c = m.kind === 'gel' ? componentGarnish('gel', m.family, 7) : componentPiece(m.kind, m.family, 1, 'beside');
      made.push({ ...c, label: m.label, from: id });
    };
    for (const p of savoury) {
      for (const list of [support, accent]) if (list.includes(p)) list.splice(list.indexOf(p), 1);
      inBase.push(p.id);
      sweeten(p.id);
    }
    // A savoury lead in a sweet dish is a scoop of custard ice cream (an egg) or the ingredient made
    // sweet beside a scoop of vanilla.
    if (!sweetPiece(hero.id, hero.form)) {
      inBase.push(hero.id);
      if (hero.id !== 'eggs') sweeten(hero.id);
      hero = { id: 'quenelle', form: hero.id === 'eggs' ? 'custard' : 'ice-cream', count: 1 };
    }
    // Savoury table ingredients already in the base (a lime in the sauce) are made sweet too.
    const curdTart = hero.id === 'tart' && ['lemon-flesh', 'lime-flesh'].includes(hero.form);
    for (const id of inBase) if (ids.includes(id) && !SWEET_OK_TASTE(id) && !['eggs', 'rice', 'baguette', 'milk', 'butter'].includes(id) && !(curdTart && ['lemon', 'lime'].includes(id))) sweeten(id);
    if (ids.includes('eggs') && !made.some((c) => c.from === 'eggs') && !['tart', 'pancake-stack'].includes(layout.id) && hero.form !== 'custard' && twist?.id !== 'eggs') sweeten('eggs');
    // R11 Group 2 (B2): a plain cream tart with a table ingredient made into a jam, a curd or a mousse is
    // filled with it (a steak, bread and tomato tart read as empty pastry with three beads of jam).
    const jam = hero.id === 'tart' && hero.form === 'cream' && !ids.includes('cheese') && !ids.includes('milk') ? made.find((c) => c.kind === 'gel' || c.kind === 'smear') : undefined;
    if (jam) {
      hero = { ...hero, form: jam.family };
      made.splice(made.indexOf(jam), 1);
      filling = { from: jam.from!, label: jam.label!.replace(/^(an? |beads of )/, '').replace(/^vanilla egg custard$/, 'egg custard') };
    }
  }

  // Never drop an ingredient (the P0 list): one that found no part above joins as an accent in any
  // cut it has, or goes into the sauce.
  for (const id of ids) {
    if (servedBy({ hero, support, accent, inBase, layout } as Slots, id)) continue;
    const forms = TRAITS[id]?.forms;
    const form = forms && [...(forms.accent ?? []), ...(forms.support ?? []), ...(forms.hero ?? [])].find((f) => !ARCHETYPE_FORMS.includes(f) && f !== 'cake' && f !== 'pastry');
    if (form) accent.push({ id, form, count: Math.max(3, odd(between(random, layout.accent))) });
    else inBase.push(id);
  }
  const dishCourse: Course = course === 'drink' ? 'snack' : course;
  const sauce = base.startsWith('pool:') ? base : chooseSauce(layout, ids, star, choices.taste, wild, isSweetDish(layout.id, course, choices.taste, ids));
  return { layout, hero, support, accent, base, inBase, ware, course: dishCourse, star, sauce, sweet, made, twist, filling };
}

/**
 * The library pieces that complete the dish (the fix list's per-course table). Classic keeps a
 * calm set; a step out adds one; Unhinged reaches for the unusual ones (gel, a tuile), still
 * cohesive. Pieces go into the idea's parts, garnish into its components.
 */
export function chooseComponents(slots: Slots, wild: number, random: () => number = Math.random): DishComponent[] {
  const b = band(wild);
  const sauce = SAUCE_FAMILY[slots.sauce];
  const out: DishComponent[] = [];
  const oil: FamilyId = slots.sauce === 'pool:chili' ? 'chili-oil' : slots.sauce === 'pool:citrus-oil' ? 'citrus-oil' : 'herb-oil';
  const gelFamily: FamilyId = BERRIES.includes(slots.star) ? 'berry-sauce' : slots.star === 'lime' ? 'lime-flesh' : slots.star === 'lemon' ? 'lemon-flesh' : slots.star === 'orange' ? 'orange-flesh' : sauce === 'caramel' ? 'honey' : 'berry-sauce';
  const savouryGel: FamilyId = slots.base === 'pool:tomato-sauce' ? 'herb-oil' : 'tomato-sauce';
  const hasTable = (id: string) => slots.inBase.includes(id) || slots.hero.id === id || slots.support.some((p) => p.id === id);
  switch (slots.layout.id) {
    case 'tart':
      // Shell (the hero), cream on it, ice cream beside; then a smear of the chosen sauce, a crumb.
      out.push(componentPiece('whip', 'cream', b === 2 ? 3 : 1, 'on-hero-allowed'));
      out.push(componentPiece('quenelle', 'ice-cream', 1, 'beside'));
      if (b >= 1) out.push(componentPiece('smear', sauce ?? 'caramel', 1, 'beside'));
      if (b === 2) out.push(componentPiece('tuile', 'pastry', 1, 'beside'), componentGarnish('gel', gelFamily, 7));
      break;
    case 'pancake-stack':
      out.push(componentPiece('whip', 'cream', 1, 'on-hero-allowed'));
      if (b >= 1) out.push(componentGarnish('gel', gelFamily, 5));
      if (b === 2) out.push(componentPiece('quenelle', 'ice-cream', 1, 'beside'));
      break;
    case 'plated-dessert':
      // (R13 follow-up, item 2: a meat shown on the plate takes the scoop's place; no pale scoop beside it.)
      if (!slots.support.some((p) => PLATED_MEAT[p.id]?.form === p.form)) out.push(componentPiece('quenelle', 'ice-cream', 1, 'beside'));
      out.push(componentPiece('smear', sauce ?? 'caramel', 1, 'beside'));
      if (b >= 1) out.push(componentPiece('tuile', 'pastry', 1, 'beside'));
      if (b === 2) out.push(componentGarnish('gel', gelFamily, 7), componentGarnish('microherb', 'leaf', 5));
      break;
    case 'dessert-bowl':
      out.push(componentPiece('quenelle', 'ice-cream', 1, 'beside'));
      if (b >= 1) out.push(componentPiece('whip', 'cream', 1, 'beside'));
      if (b === 2) out.push(componentPiece('tuile', 'pastry', 1, 'beside'), componentGarnish('gel', gelFamily, 5));
      break;
    case 'tartare-crudo':
      out.push(componentGarnish('oil-dot', oil, 9), componentGarnish('microherb', 'leaf', 9));
      if (b >= 1) out.push(componentPiece('tuile', 'pastry', 1, 'beside'));
      if (b === 2) out.push(componentGarnish('gel', savouryGel, 5));
      break;
    case 'composed-plate':
      out.push(componentPiece('smear', slots.star === 'lemon' || slots.star === 'lime' ? 'cream-sauce' : sauce ?? 'cream-sauce', 1, 'beside'));
      out.push(componentGarnish('oil-dot', oil, 7), componentGarnish('microherb', 'leaf', 7));
      if (b >= 1) out.push(componentPiece('tuile', 'pastry', 1, 'beside'));
      if (b === 2) out.push(componentGarnish('gel', savouryGel, 5));
      break;
    case 'leaf-salad':
      // Croutons only from the table's own bread (item A: never invented); the baguette is then a
      // support piece, cut in cubes.
      out.push(componentGarnish('microherb', 'leaf', 7));
      if (b >= 1) out.push(componentGarnish('oil-dot', oil, 7));
      if (b === 2) out.push(componentPiece('tuile', 'pastry', 1, 'beside'));
      break;
    case 'soup-bowl':
      // Bread only when the table brings it (item A): then it is croutons in the soup.
      out.push(componentGarnish('oil-dot', oil, 9));
      if (b >= 1) out.push(componentGarnish('microherb', 'leaf', 7));
      if (b === 2) out.push(componentGarnish('gel', savouryGel, 5));
      break;
    case 'rice-bowl':
      // In the rice, never beside it: herbs and oil, gel beads for Unhinged (a puree or a tuile slid
      // off the rice and was lost).
      out.push(componentGarnish('microherb', 'leaf', 7));
      if (b >= 1) out.push(componentGarnish('oil-dot', oil, 7));
      if (b === 2) out.push(componentGarnish('gel', savouryGel, 5));
      break;
    case 'glass-drink':
      // The drink's froth or meniscus is its finish (the glass itself is the vehicle).
      out.push({ kind: 'foam', family: 'foam', role: 'drink', count: 1, place: 'on-base' });
      break;
    case 'toast-board':
      out.push(componentGarnish('microherb', 'leaf', 9));
      if (b >= 1) out.push(componentGarnish('oil-dot', oil, 7));
      if (b === 2) out.push(componentGarnish('gel', savouryGel, 5));
      break;
    case 'skewer-platter':
      out.push(componentPiece('smear', sauce ?? 'herb-oil', 1, 'beside'), componentGarnish('microherb', 'leaf', 7));
      if (b === 2) out.push(componentGarnish('gel', savouryGel, 5));
      break;
    default:
      // Mains: a real accompaniment beside the hero (a puree when the table brings none), oil dots
      // and microherbs; Unhinged adds a crisp tuile and gel beads.
      // Never a mash puree unless the table brought the potato (the P0 list: no invented mash).
      if (slots.support.length === 0 && !['mash-plate', 'rice-bowl'].includes(slots.layout.id)) out.push(componentPiece('puree', hasTable('potato') ? 'mash' : 'cream-sauce', 1, 'beside'));
      out.push(componentGarnish('oil-dot', oil, 7));
      // A step out varies the finish from dish to dish (the fix list: not the same herb-and-shaving
      // stamp on every main): microherbs, a smear of the sauce, or a crisp tuile.
      if (b === 1) {
        const pickOne = Math.floor(random() * 3);
        if (pickOne === 0) out.push(componentGarnish('microherb', 'leaf', 7));
        // (A smear only where there is no pool already: the two together crowded the plate.)
        else if (pickOne === 1 && sauce && !slots.base.startsWith('pool:')) out.push(componentPiece('smear', sauce, 1, 'beside'));
        else out.push(componentPiece('tuile', 'pastry', 1, 'beside'));
      }
      if (b === 2) out.push(componentGarnish('microherb', 'leaf', 7));
      if (b === 2) out.push(componentPiece('tuile', 'pastry', 1, 'beside'), componentGarnish('gel', savouryGel, 5));
  }
  if (slots.sweet) {
    // A sweet dish keeps only sweet finishes (Group 1): no herbs, croutons, savoury oils or gels.
    const savouryFamilies: FamilyId[] = ['herb-oil', 'chili-oil', 'citrus-oil', 'tomato-sauce', 'jus', 'leaf', 'cream-sauce'];
    for (let i = out.length - 1; i >= 0; i--) {
      const c = out[i];
      if (c.kind === 'microherb' || c.kind === 'crouton' || savouryFamilies.includes(c.family)) out.splice(i, 1);
    }
    // Sweet toast: whipped cream and honey over the fruit.
    if (slots.layout.id === 'toast-board') out.push(componentPiece('whip', 'cream', 1, 'on-hero-allowed'), componentGarnish('gel', 'honey', 7));
  }
  // Savoury table ingredients made sweet (a curd, a jam, a brittle) come last, as they are.
  out.push(...(slots.made ?? []));
  return out;
}

export const NOUN: Record<string, string> = {
  steak: 'steak', salmon: 'salmon', chicken: 'chicken', eggs: 'egg', potato: 'potato', rice: 'rice', baguette: 'bread', broccoli: 'broccoli',
  apple: 'apple', pear: 'pear', peach: 'peach', orange: 'orange', lemon: 'lemon', lime: 'lime', strawberry: 'strawberry', watermelon: 'watermelon',
  tomato: 'tomato', onion: 'red onion', pepper: 'pepper', avocado: 'avocado', grapes: 'grape', blueberries: 'blueberry', mushroom: 'mushroom',
  cabbage: 'cabbage', spinach: 'spinach', romaine: 'romaine', cheese: 'cheese', butter: 'butter', milk: 'milk', sauce: 'chili', garlic: 'garlic', cream: 'cream',
};
const PLURAL: Record<string, string> = {
  strawberry: 'strawberries', blueberries: 'blueberries', grapes: 'grapes', peach: 'peaches', tomato: 'tomatoes', potato: 'potatoes', mushroom: 'mushrooms',
  apple: 'apples', pear: 'pears', lemon: 'lemons', lime: 'limes', orange: 'oranges', pepper: 'peppers', eggs: 'eggs', avocado: 'avocado',
};

/** How a piece is named in a title ("fries", "crispy garlic", "peach wedges"). */
function pieceWords(p: Piece): string {
  const n = NOUN[p.id] ?? p.id;
  switch (p.form) {
    case 'fries': return 'fries';
    case 'chip': return 'crispy garlic';
    case 'mash': return p.id === 'milk' ? 'milk pudding' : 'mash';
    case 'toast': return 'toast';
    case 'egg': return p.count > 1 ? 'eggs' : 'egg';
    case 'omelette': return 'omelette';
    case 'cake': return `${n} cake`;
    case 'pancake': return 'pancakes';
    case 'skewer': return `${n} skewers`;
    case 'berry': return PLURAL[p.id] ?? n;
    case 'wheel': return p.id === 'onion' ? 'red onion' : n;
    case 'strip': return 'roast pepper';
    case 'torn': return 'pulled chicken';
    case 'crumble': return n;
    default: return n;
  }
}

const COOKED: Record<string, string> = { steak: 'Seared', salmon: 'Seared', chicken: 'Roast', potato: 'Golden', mushroom: 'Seared', cabbage: 'Roast', pepper: 'Roast', peach: 'Grilled', pear: 'Roast', eggs: 'Soft', broccoli: 'Charred', tomato: 'Roast', onion: 'Roast' };
const SAUCE_WORDS: Record<string, string> = {
  'pool:jus': 'jus', 'pool:cream': 'cream sauce', 'pool:herb-oil': 'herb oil', 'pool:berry-sauce': 'berry sauce', 'pool:brown-butter': 'brown butter',
  'pool:chili': 'chili oil', 'pool:tomato-sauce': 'tomato sauce', 'pool:cheese-sauce': 'cheese sauce', 'pool:honey': 'honey', 'pool:citrus-oil': 'citrus oil',
  'pool:caramel': 'caramel', 'pool:maple': 'maple syrup',
};
const DRINK_WORDS: Record<string, string> = {
  'drink:apple': 'Apple cider cooler', 'drink:pear': 'Pear juice spritz', 'drink:peach': 'Fresh peach cooler', 'drink:lemon': 'Classic fresh lemonade', 'drink:lime': 'Fresh lime cooler',
  'drink:orange': 'Fresh orange juice', 'drink:strawberry': 'Fresh strawberry cooler', 'drink:watermelon': 'Fresh watermelon cooler', 'drink:grape': 'Sparkling grape cooler',
  'drink:blueberry': 'Blueberry cooler', 'drink:tomato': 'Chilled tomato juice', 'drink:pepper': 'Roast pepper cooler', 'drink:spinach': 'Green spinach juice',
  'drink:avocado': 'Avocado smoothie', 'drink:green': 'Green garden juice', 'drink:milk': 'Thick milkshake', 'drink:horchata': 'Cinnamon rice milk',
  'drink:bloody': 'Spiced tomato sip', 'drink:consomme': 'Clear golden consommé',
};

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** A title fits on one line, has at least two words, and never repeats one ("Rice rice bowl"). */
const fits = (t: string) => {
  const words = t.toLowerCase().trim().split(/\s+/);
  const content = words.filter((w) => !['with', 'and', 'on', 'a'].includes(w));
  // 3 to 5 words, one line (the user's rule for titles).
  return t.length <= TITLE_MAX && words.length >= 3 && words.length <= 5 && new Set(content).size === content.length;
};

/** The first candidate that fits on one line (at most 32 characters, at least two words). */
function firstFit(candidates: string[], fallback: string): string {
  return cap(candidates.find((c) => fits(cap(c))) ?? fallback);
}

/**
 * R12 part 3: what fills a stuffed pepper half, from the table: rice (or a cooked grain), minced chicken,
 * steak or mushroom, or diced vegetables, under melted cheese when the table has it, finished with a herb.
 * With nothing on the table to fill it, a pantry filling named so (herbed grains). The ingredients used
 * are in the filling (served by it).
 */
export function chooseStuffing(table: string[]): { family: FamilyId; label: string; browned: number; uses: string[] } {
  const has = (id: string) => table.includes(id);
  const cheese = has('cheese');
  const meat = ['steak', 'chicken', 'mushroom'].find(has);
  const veg = ['tomato', 'onion', 'spinach', 'broccoli'].filter(has);
  let body: { family: FamilyId; label: string; uses: string[] };
  if (has('rice')) body = { family: 'cooked-rice', label: meat ? `rice and minced ${NOUN[meat] ?? meat}` : 'herbed rice', uses: ['rice', ...(meat ? [meat] : [])] };
  else if (meat) body = { family: meat === 'steak' ? 'bone-roast' : meat === 'chicken' ? 'roast-chicken' : 'mushroom', label: `minced ${meat === 'steak' ? 'beef' : NOUN[meat] ?? meat}${veg.length ? ` and ${NOUN[veg[0]] ?? veg[0]}` : ''}`, uses: [meat, ...veg.slice(0, 1)] };
  else if (veg.length) body = { family: veg[0] === 'tomato' ? 'tomato-sauce' : veg[0] === 'onion' ? 'onion-flesh' : 'green', label: `diced ${listOf(veg.slice(0, 2).map((v) => NOUN[v] ?? v))} and grains`, uses: veg.slice(0, 2) };
  else body = { family: 'cooked-rice', label: 'herbed grains', uses: [] };
  return cheese ? { family: 'cheese', label: `${body.label} under melted cheese`, browned: 0.75, uses: [...body.uses, 'cheese'] } : { ...body, browned: 0.45 };
}

/** How a piece reads in a sentence ("a fan of avocado slices", "crisp garlic chips"). */
export function piecePhrase(p: Piece): string {
  if (p.id === 'quenelle') return p.form === 'custard' ? 'a scoop of egg custard ice cream' : 'a scoop of vanilla ice cream';
  if (p.id === 'puree') return ({ 'drink-pink': 'a thin glaze of rose syrup', caramel: 'a thin caramel glaze', honey: 'a thread of honey', custard: 'a spoonful of custard' } as Record<string, string>)[p.form] ?? 'a spoonful of cream';
  if (p.id === 'whip') return 'a cap of whipped cream';
  if (p.id === 'tart') return p.form === 'custard' ? 'a vanilla custard tart' : p.form === 'lemon-flesh' ? 'a lemon curd tart' : p.form === 'lime-flesh' ? 'a lime curd tart' : 'a crisp pastry tart';
  const n = NOUN[p.id] ?? p.id;
  const many = p.count > 1;
  switch (p.form) {
    case 'slice': return p.id === 'avocado' ? (p.count >= 3 ? 'a fan of avocado slices' : many ? `${numberWord(p.count)} slices of avocado` : 'a slice of avocado') : p.id === 'chicken' ? 'sliced roast chicken' : p.id === 'steak' ? 'sliced steak' : many ? `thin ${n} slices` : `a slice of ${n}`;
    case 'steak': return p.id === 'chicken' ? 'a carved chicken breast' : 'a seared steak, sliced';
    case 'fillet': return `a ${p.id === 'salmon' ? 'salmon' : n} fillet with a seared top`;
    case 'wheel': return p.id === 'onion' ? 'rings of red onion' : many ? `${n} wheels` : `a ${n} wheel`;
    case 'wedge': return many ? `${n} wedges` : p.id === 'cheese' ? 'a wedge of cheese with its rind' : `a ${n} wedge`;
    case 'half': return p.id === 'pepper' ? `roast pepper ${many ? 'halves' : 'half'} stuffed with ${p.stuffing ?? 'herbed grains'}` : many ? `${n} halves` : `half a ${n}`;
    case 'cube': return p.id === 'baguette' ? 'golden croutons' : p.id === 'chicken' ? 'diced roast chicken' : `diced ${n}`;
    case 'strip': return 'roast pepper strips';
    case 'torn': return 'pulled chicken';
    case 'chip': return 'crisp garlic chips';
    case 'crumble': return `crumbled ${n}`;
    case 'berry': return PLURAL[p.id] ?? n;
    case 'leaf': return `${n} leaves`;
    case 'fries': return 'golden fries';
    case 'drumstick': return many ? 'roast drumsticks' : 'a roast drumstick';
    case 'egg': return many ? 'fried eggs' : 'a fried egg';
    case 'omelette': return 'a soft omelette';
    case 'skewer': return `${n} skewers`;
    case 'whole': return many ? PLURAL[p.id] ?? n : `a whole ${n}`;
    case 'toast': return many ? `${numberWord(p.count)} slices of toast` : 'a slice of toast';
    case 'mash': return p.id === 'milk' ? 'a dome of milk pudding' : 'a swoosh of buttery mash';
    case 'halfmoon': return 'thin slices of tomato';
    case 'crumb': return 'tiny broccoli florets';
    case 'mince': return `minced ${n}`;
    case 'shaving': return `shaved ${n}`;
    case 'ring': return p.id === 'onion' ? (many ? 'thin rings of red onion' : 'a thin ring of red onion') : `${n} rings`;
    case 'pancake': return 'a stack of pancakes';
    // (The final round's forms: small pieces in a filling, leaves in a layer or a heap.)
    case 'done': return `sliced ${n}, seared and well rested`;
    case 'dice': return p.id === 'baguette' ? 'golden croutons' : `finely diced ${n}`;
    case 'chunk': return p.id === 'chicken' ? 'roast chicken pieces' : `browned ${n}`;
    case 'grated': return `grated ${n}`;
    case 'shred': case 'tuft': return `shredded ${n}`;
    case 'flakes': return `${n} flakes`;
    case 'sliver': return p.id === 'onion' ? 'slivers of red onion' : `${n} slivers`;
    case 'grain': return 'fluffy rice';
    case 'guac': return 'chunky smashed avocado';
    case 'curd': case 'scramble': return p.id === 'eggs' ? 'soft scrambled egg' : `curds of ${n}`;
    case 'morsel': return `little pieces of ${n}`;
    case 'sticks': return `${n} matchsticks`;
    case 'heaped': return `diced ${n}`;
    case 'tip': return 'tiny broccoli florets';
    case 'sliced': return `little ${n} slices`;
    case 'flat': return 'crisp garlic chips';
    case 'pearl': return PLURAL[p.id] ?? n;
    case 'puree': return `${n} puree`;
    case 'frill': case 'frillsquare': case 'salad': return `${n} leaves`;
    case 'sheet': return 'a melting slice of cheese';
    case 'sashimi': case 'nigiri': return `thick slices of raw ${n}`;
    default: return pieceWords(p);
  }
}

/** A list in words: "a, b and c". */
const listOf = (items: string[]) => (items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`);

/**
 * One sentence for the card, written from what is on the plate (item B: never leaves that are not
 * there) and varied by the seed (item 11: not the same "over cream sauce, finished with drops of oil"
 * every time).
 */
function describeDish(slots: Slots, components: DishComponent[], random: () => number): string {
  const { layout, hero, support, accent, base } = slots;
  const pick = <T,>(list: T[]) => list[Math.floor(random() * list.length) % list.length];
  const sauceWords = SAUCE_WORDS[base] ?? (slots.sauce !== 'none' ? SAUCE_WORDS[slots.sauce] : undefined);
  // On a platform (toast, mash, a tart) the topping leads and the vehicle is the "where".
  const platform = ['toast-board', 'mash-plate', 'tart'].includes(layout.id) && support.length > 0;
  const toppings = [...support, ...accent].filter((p) => !(p.id === hero.id && p.form === hero.form));
  const lead = platform ? piecePhrase(toppings[0]) : piecePhrase(hero);
  const sides = (platform ? toppings.slice(1) : toppings).map(piecePhrase);
  if (layout.id === 'glass-drink') {
    // (R8: what is blended in, apart from the juice and the dairy, is named, so nothing on the table goes unsaid.)
    const blendedIn = slots.inBase.filter((id) => id !== slots.star && !['milk', 'cheese', 'butter'].includes(id) && !(DRINK_OF[id] && DRINK_OF[id] === base));
    const glass = slots.texture ? cap(slots.texture) : DRINK_WORDS[base] ?? 'A cold drink';
    const blendNote = blendedIn.length ? ` ${cap(blendedIn.map((id) => NOUN[id] ?? id).join(' and '))} ${blendedIn.length > 1 ? 'are' : 'is'} blended in.` : '';
    // (R11 Group 2, A2: a wheel or slice of fruit or vegetable floats in the drink, as the build lays it.)
    const sidePieces = (platform ? toppings.slice(1) : toppings).slice(0, 2);
    const floats = (p: Piece) => ['wheel', 'slice'].includes(p.form) && !['lemon', 'lime', 'orange', 'steak', 'salmon', 'chicken', 'eggs', 'baguette', 'potato', 'cheese', 'butter', 'garlic'].includes(p.id) && !isComponent(p.id);
    const inIt = sidePieces.filter(floats).map(piecePhrase);
    const by = sidePieces.filter((p) => !floats(p)).map(piecePhrase);
    const sideNote = (inIt.length ? ` ${cap(listOf(inIt))} floating in it.` : '') + (by.length ? ` ${cap(listOf(by))} beside the glass.` : '');
    void sides;
    // "Over ice" only when the glass has ice in it (Group 3).
    const kind = glassFor(base, slots.glass);
    return (takesIce(base, kind)
      ? pick([`${glass} over ice, ${lead} on the rim.`, `${glass}, poured over ice and finished with ${lead}.`])
      : pick([`${glass}, poured cold, ${lead} on the rim.`, `${glass}, served chilled with ${lead}.`])) + sideNote + blendNote;
  }
  // Where it sits: only what is really under it.
  let where = '';
  if (slots.texture && base === 'soup:pudding') where = `on ${slots.texture.startsWith('a ') ? '' : 'a '}${slots.texture}`;
  else if (slots.texture && (base.startsWith('soup:') || base.startsWith('pool:'))) where = `in ${slots.texture.startsWith('a ') ? '' : 'a '}${slots.texture}`;
  else if (slots.texture && base === 'rice') where = `over ${slots.texture}`;
  else if (base.startsWith('soup:')) where = pick([`in a velvety ${NOUN[base.split(':')[1]]} soup`, `floating in a creamy ${NOUN[base.split(':')[1]]} soup`]);
  else if (base === 'rice') where = pick(['over warm mixed rice', 'on a bowl of herbed rice']);
  else if (base.startsWith('leaves:')) where = pick([`tossed with crisp ${NOUN[base.split(':')[1]]} leaves`, `on a mound of ${NOUN[base.split(':')[1]]} leaves`]);
  else if (base === 'mash:risotto') where = 'in a creamy rice pudding';
  else if (layout.id === 'tart') where = 'in a crisp pastry shell';
  else if (layout.id === 'pancake-stack') where = `, ${sauceWords ?? 'syrup'} poured over`;
  else if (layout.id === 'toast-board') {
    // (R10 Group 3: the toasts counted as they are, and the spread under the toppings named.)
    const toasts = hero.count > 1 ? `${numberWord(hero.count)} slices of toast` : 'a slice of toast';
    where = platform ? (slots.spread ? `on ${toasts} spread with ${slots.spread.words}` : pick([`laid on ${toasts}`, `on ${toasts}`])) : 'golden from the pan';
  }
  else if (layout.id === 'mash-plate') where = platform ? pick(['on a swoosh of buttery mash', 'over a swirl of potato mash']) : '';
  else if (sauceWords) where = pick([`over ${sauceWords}`, `on a pool of ${sauceWords}`, `with ${sauceWords} spooned round`]);
  const extras = components
    .map((c) => c.label ?? ({ quenelle: 'a scoop of ice cream', 'whipped-cream': 'whipped cream', smear: 'a swipe of sauce', tuile: 'a crisp tuile', puree: 'a silky puree', gel: 'bright gel beads', 'oil-dot': pick(['a few drops of oil', 'a thread of oil']), microherb: pick(['microherbs', 'a scatter of fresh herbs']) } as Record<string, string>)[c.kind])
    .filter(Boolean);
  // A sweet dish names its made-sweet ingredients first (a lime curd), and its one Unhinged savoury
  // piece as the deliberate contrast it is.
  extras.sort((a, b) => Number(components.some((c) => c.label === b)) - Number(components.some((c) => c.label === a)));
  const twistAt = slots.twist ? sides.indexOf(piecePhrase(slots.twist)) : -1;
  if (twistAt >= 0) sides.splice(twistAt, 1);
  // (No finish that repeats the lead or a side: "a scoop of custard ice cream ... a scoop of ice cream".)
  const opening = (t: string) => t.toLowerCase().split(' ').slice(0, 3).join(' ');
  const said = [lead, ...sides].map(opening);
  for (let i = extras.length - 1; i >= 0; i--) if (said.includes(opening(extras[i]))) extras.splice(i, 1);
  const withSides = sides.length ? ` with ${listOf(sides.slice(0, 2))}` : '';
  const finish = extras.length ? pick([`, finished with ${extras[0]}`, `. ${cap(extras[0])} to finish`, base.startsWith('soup:') ? `, finished with ${extras[0]}` : `, ${extras[0]} on the side`]) : '';
  // (R13: never the lead again as its own contrast, "sliced chicken, and sliced chicken for contrast": the lead is it.)
  const twist = !slots.twist ? '' : said.includes(opening(piecePhrase(slots.twist))) ? ' for contrast' : `, and ${piecePhrase(slots.twist).replace(/^an? /, 'a single ')} for contrast`;
  // (Never say the same thing twice: "a crisp pastry tart in a crisp pastry shell".)
  if (where && lead.toLowerCase().includes(where.replace(/^(in|on|over) (a |an )?/, '').split(' ').slice(0, 2).join(' '))) where = '';
  // (R10 Group 3: a smooth soup says what is blended into it: a Vichyssoise's onion.)
  const soupOwn = base.startsWith('soup:') ? base.split(':')[1] : '';
  const blended = layout.id === 'soup-bowl' ? slots.inBase.filter((id) => id !== soupOwn && !['milk', 'butter', 'sauce'].includes(id) && TRAITS[id]) : [];
  const blendNote = blended.length ? `, the ${listOf([...new Set(blended)].map((id) => NOUN[id] ?? id))} blended in` : '';
  const sentence = `${cap(lead)}${withSides}${twist}${where ? ` ${where}` : ''}${finish}${blendNote}.`;
  return sentence.replace(/\s+/g, ' ').replace(/ ,/g, ',');
}

/** A short dish name in sentence case and one sentence for the card (no em dashes). */
export function titleDish(slots: Slots, cooked: boolean, components: DishComponent[] = [], random: () => number = () => 0, table: string[] = []): { title: string; description: string } {
  const together = cookedWords(slots, components, random);
  // (A dish name is at least three words: a short one gets the cooking in front, "creamy mushroom risotto".)
  const how: Partial<Record<LayoutId, string>> = { 'stew-bowl': 'slow-cooked', 'gratin-dish': 'golden', 'stir-fry': 'quick', risotto: 'creamy', 'omelette-plate': 'golden' };
  if (together && together.title.split(/\s+/).length < 3) together.title = cap(`${how[slots.layout.id] ?? 'home-cooked'} ${together.title.toLowerCase()}`);
  if (together && together.title.split(/\s+/).length < 3) together.title = cap(`${together.title.toLowerCase().replace(/ (\S+)$/, ' egg $1')}`);
  if (together) return together;
  const { layout, hero, support, accent, base } = slots;
  // In a sweet dish a savoury star is named as what it became ("lime curd tart", Group 1).
  const madeStar = slots.sweet ? slots.made?.find((c) => c.from === slots.star) : undefined;
  const star = madeStar ? madeStar.label!.replace(/^(an? |beads of )/, '').replace(/^vanilla egg custard$/, 'egg custard') : NOUN[slots.star] ?? slots.star;
  const heroWords = pieceWords(hero);
  const sides = support.map(pieceWords).filter((w) => w !== heroWords);
  const bits = accent.map(pieceWords);
  const sauce = SAUCE_WORDS[base];
  const has = (kind: string) => components.some((c) => c.kind === kind);
  const cream = has('quenelle') ? 'ice cream' : has('whipped-cream') ? 'cream' : '';
  const side1 = sides[0] ?? bits[0];
  let candidates: string[];
  switch (layout.id) {
    case 'tart': {
      const second = support.find((p) => p.id !== slots.star);
      candidates = [
        `${star} tart with ${cream || 'cream'}`,
        second ? `${star} and ${NOUN[second.id]} tart` : '',
        `${star} tart`,
        slots.star === 'milk' || slots.star === 'butter' ? 'Vanilla custard tart' : '',
      ];
      if (slots.star === 'cheese') candidates.unshift('Baked cheese tart with cream');
      break;
    }
    case 'pancake-stack': candidates = [`pancakes with ${PLURAL[slots.star] ?? star}`, `${star} pancakes with cream`, `${star} pancakes`, 'Buttermilk pancakes']; break;
    case 'plated-dessert': candidates = [`caramelised ${star} with ${cream || 'cream'}`, `${star} with ${cream || 'cream'}`, `${star} and ${sauce ?? 'cream'}`, `${star} dessert`]; break;
    case 'dessert-bowl':
      candidates = base === 'mash:risotto' ? [`rice pudding with ${PLURAL[slots.star] ?? star}`, 'Creamy rice pudding'] : [`${star} pudding with ${cream || 'cream'}`, `${star} cream pudding`, `${star} pudding`];
      if (slots.star === 'milk') candidates.unshift(side1 ? `milk pudding with ${side1}` : 'Vanilla milk pudding');
      break;
    case 'tartare-crudo':
      candidates = slots.star === 'steak' ? [`steak tartare with ${sauce ?? 'herb oil'}`, 'Steak tartare with herbs'] : [`${star} crudo with ${sauce ?? 'citrus oil'}`, `${star} crudo`, `raw ${star} crudo`];
      break;
    case 'composed-plate':
      candidates = ['lemon', 'lime', 'orange'].includes(slots.star)
        ? [`${star} carpaccio with ${sauce ?? 'herb oil'}`, `${star} carpaccio`]
        : [`${cooked && COOKED[hero.id] && !heroWords.startsWith(COOKED[hero.id].toLowerCase()) ? `${COOKED[hero.id]} ` : ''}${heroWords} with ${sauce ?? 'herbs'}`, `${heroWords} with ${side1 ?? 'herbs'}`, `${star} starter plate`];
      break;
    case 'glass-drink':
      candidates = slots.inBase.includes('milk') && base !== 'drink:milk' ? [`thick ${star} milkshake`, `${star} milk shake`] : [DRINK_WORDS[base] ?? `fresh ${star} cooler`, `fresh ${star} cooler`];
      break;
    case 'rice-bowl': candidates = [`${star} rice bowl${side1 ? ` with ${side1}` : ''}`, `${star} rice bowl`, `mixed rice bowl with ${heroWords}`, 'Herbed mixed rice bowl']; break;
    case 'leaf-salad': {
      // Named after the leaves when the hero is only a scatter on them (romaine with crispy garlic).
      const leaves = base.startsWith('leaves:') ? NOUN[base.split(':')[1]] : '';
      candidates = hero.form === 'chip' && leaves ? [`${leaves} salad with ${heroWords}`, `${leaves} salad`] : [side1 ? `${heroWords} salad with ${side1}` : '', leaves ? `${heroWords} and ${leaves} salad` : '', `${heroWords} green salad`, `${star} green salad`];
      break;
    }
    case 'toast-board': {
      // Never a plain "X on toast" (item 11): the topping names the toast.
      // The topping in the singular, as a name: "blueberry toast", "avocado toast".
      const first = support[0] ? NOUN[support[0].id] ?? support[0].id : star;
      const second = sides[1] ?? bits[0];
      candidates = slots.sweet
        ? [second ? `${first} toast with ${second}` : '', `${first} toast with cream`, `${first} and honey toast`, 'Sweet toast with cream']
        : [second ? `${first} toast with ${second}` : '', `${first} toast with herbs`, `${first} crostini with herbs`, 'Toast with fresh herbs'];
      break;
    }
    case 'soup-bowl': candidates = base === `soup:${hero.id}` ? [`creamy ${NOUN[hero.id]} soup${side1 ? ` with ${side1}` : ''}`, `creamy ${NOUN[hero.id]} soup`] : [`${cap(base.startsWith('soup:') ? NOUN[base.split(':')[1]] : 'creamy')} soup with ${heroWords}`, `${base.startsWith('soup:') ? NOUN[base.split(':')[1]] : star} soup`, `${star} soup`]; break;
    case 'skewer-platter': candidates = [`${heroWords} with ${sauce ?? 'herbs'}`, `${heroWords}`, `grilled ${star} skewers`]; break;
    case 'skillet-bake': candidates = hero.id === 'eggs' ? [`baked ${heroWords} with ${side1 ?? 'herbs'}`, `baked ${heroWords} skillet`] : [`${heroWords} cheese bake`, `${star} skillet bake`]; break;
    case 'mash-plate': candidates = [side1 ? `${side1} with buttery mash` : '', side1 ? `${side1} and potato mash` : '', 'Buttery mash with herbs']; break;
    default: {
      const lead = `${cooked && COOKED[hero.id] && !heroWords.toLowerCase().startsWith(COOKED[hero.id].toLowerCase()) ? `${COOKED[hero.id]} ` : ''}${heroWords}`;
      candidates = [`${lead} with ${side1 ?? sauce ?? 'herbs'}`, `${lead} with ${sauce ?? 'herbs'}`, side1 ? `${heroWords} with ${side1}` : '', `${lead} plate`, `${star} plate`];
    }
  }
  // R13 (round 12 Part 4): the dish names a second table ingredient where it is on the plate, the
  // table's first one when it is not the star ("Watermelon with steak brittle", "Salmon crudo with
  // apple"), so a steak, a salmon and a chicken table no longer share the fruit's one name.
  const other = otherWords(slots, table);
  if (other) {
    const withOther: Partial<Record<LayoutId, string[]>> = {
      tart: [`${star} tart with ${other}`, `${star} and ${other} tart`],
      'plated-dessert': [`${star} with ${other}`, `caramelised ${star} with ${other}`, ...(madeStar && MADE_SHORT[slots.star] ? [`${MADE_SHORT[slots.star]} with ${other}`, `${MADE_SHORT[slots.star]} and ${other}`] : [])],
      'dessert-bowl': base === 'mash:risotto' ? [`rice pudding with ${other}`] : [`${star} pudding with ${other}`, `${star} cream with ${other}`],
      'pancake-stack': [`${star} pancakes with ${other}`, `pancakes with ${PLURAL[slots.star] ?? star} and ${other}`],
      'tartare-crudo': slots.star === 'steak' ? [`steak tartare with ${other}`] : [`${star} crudo with ${other}`],
      'composed-plate': [`${cooked && COOKED[hero.id] && !heroWords.startsWith(COOKED[hero.id].toLowerCase()) ? `${COOKED[hero.id]} ` : ''}${heroWords} with ${other}`, `${heroWords} with ${other}`],
    };
    candidates.unshift(...(withOther[layout.id] ?? []));
  }
  // (A savoury star made sweet in a rice pudding: "Rice pudding with steak brittle".)
  if (layout.id === 'dessert-bowl' && base === 'mash:risotto' && madeStar && MADE_SHORT[slots.star]) candidates.unshift(`rice pudding with ${MADE_SHORT[slots.star]}`);
  // (Eggs first on a sweet table are the tart's custard or the pancakes' batter: named so.)
  if (slots.sweet && table[0] === 'eggs' && slots.star !== 'eggs') {
    if (layout.id === 'tart') candidates.unshift(`${star} egg custard tart`);
    if (layout.id === 'pancake-stack') candidates.unshift(`egg pancakes with ${PLURAL[slots.star] ?? star}`);
  }
  // (A savoury star made sweet is named short where its full name does not fit: "steak brittle".)
  if (madeStar && MADE_SHORT[slots.star]) candidates = candidates.flatMap((c) => (c.includes(star) ? [c, c.replace(star, MADE_SHORT[slots.star])] : [c]));
  const title = firstFit(candidates.filter(Boolean), `${cap(star)} tasting plate`);
  const description = describeDish(slots, components, random);
  return { title, description };
}

/** R13: a short name for what a sweet dish made of a savoury table ingredient. */
const MADE_SHORT: Record<string, string> = {
  steak: 'steak brittle', chicken: 'chicken crisp', salmon: 'salmon crisp', eggs: 'egg custard', tomato: 'tomato jam', pepper: 'pepper jam',
  onion: 'onion jam', garlic: 'garlic honey', avocado: 'avocado mousse', spinach: 'spinach syrup', romaine: 'romaine syrup', cabbage: 'cabbage syrup',
  broccoli: 'broccoli syrup', mushroom: 'mushroom caramel', potato: 'potato crisp', rice: 'rice crisp', baguette: 'bread crisp', lemon: 'lemon curd', lime: 'lime curd',
};

/**
 * R13: how a second table ingredient on the plate is named in the title: the table's first one when
 * it is not the star, else the next; made sweet it is what it became (steak brittle); a sweet one in
 * its plural (peaches); a savoury one as its piece (roast pepper). Milk and butter are in the dish
 * itself, never its second name.
 */
function otherWords(slots: Slots, table: string[]): string | undefined {
  const pieces = [slots.hero, ...slots.support, ...slots.accent];
  for (const id of table) {
    if (id === slots.star || id === slots.hero.id || ['milk', 'butter', 'sauce'].includes(id)) continue;
    if (slots.base === 'mash:risotto' && id === 'rice') continue;
    if (slots.sweet && slots.made?.some((c) => c.from === id) && MADE_SHORT[id]) return MADE_SHORT[id];
    if (slots.sweet && slots.filling?.from === id) continue;
    const piece = pieces.find((p) => p.id === id);
    if (piece) return slots.sweet ? PLURAL[id] ?? NOUN[id] ?? id : pieceWords(piece);
  }
  return undefined;
}

/** The table and the choices as one plated dish idea. Never throws, never the stand-in salmon. */
/** Plan the dish as it will be built (composeLayoutPlan) and keep each group to the pieces it laid. */
function fitToPlan(slots: Slots, components: DishComponent[], seed: number): Slots {
  const part = (p: Piece) => `${p.id}:${p.form}${p.count > 1 ? `*${p.count}` : ''}`;
  const pieces = components.filter((c) => c.part).map((c) => c.part!);
  const draft = {
    id: 'plan', title: '', heroes: ['', '', ''] as [string, string, string], course: slots.course, description: '', ware: slots.ware, base: slots.base,
    big: part(slots.hero), medium: slots.support.map(part), small: [...slots.accent.map(part), ...pieces], layout: slots.layout.id, seed, glass: slots.glass, spread: slots.spread?.family,
  };
  let plan;
  try {
    plan = composeLayoutPlan(draft, slots.layout, seed);
  } catch {
    return slots;
  }
  const fit = (p: Piece): Piece => {
    const laid = plan.placed.filter((q) => q.size !== 'big' && q.part.ingredient === p.id && q.part.form === p.form).length;
    return laid > 0 && laid < p.count ? { ...p, count: laid } : p;
  };
  return { ...slots, support: slots.support.map(fit), accent: slots.accent.map(fit) };
}

/** A table ingredient's cut piece that lies loose on the ware in a plated dish (never a built form or a component). */
const looseCut = (p: Piece) => !isComponent(p.id) && !['whip', 'tart', 'puree', 'quenelle'].includes(p.id) && !BUILT_FORMS.includes(p.form);

/** The loose cut pieces a plated construction lays straight on the ware: the hero's beyond its first, the rest. */
export function plannedLoose(slots: Pick<Slots, 'hero' | 'support' | 'accent'>, kind: ConstructionKind): number {
  if (HOLDING.includes(kind) || PLATFORM_KINDS.includes(kind) || kind === 'skewer') return 0;
  const hero = looseCut(slots.hero) ? slots.hero.count - 1 : 0;
  return hero + [...slots.support, ...slots.accent].filter(looseCut).reduce((sum, p) => sum + p.count, 0);
}

/**
 * The loose-piece cap (R11 Group 2, B1): a plated dish lays at most LOOSE_CAP cut pieces straight on
 * the ware beside its hero, and never three ingredients each as its own loose pile. The biggest
 * group gives a piece first (never below one); a third loose ingredient is cooked into the sauce
 * (it stays in the dish, named in the caption, never dropped).
 */
function capLoose(slots: Slots, kind: ConstructionKind): void {
  if (plannedLoose(slots, kind) === 0) return;
  const loosePiles = () => [...(looseCut(slots.hero) ? [slots.hero] : []), ...[...slots.support, ...slots.accent].filter(looseCut)];
  while (new Set(loosePiles().map((p) => p.id)).size >= 3) {
    // (R13 follow-up, item 2: a meat shown on a plated dessert stays on the plate; another goes first.)
    const loose = [...slots.accent, ...slots.support].filter(looseCut);
    const last = loose.filter((p) => !(slots.layout.id === 'plated-dessert' && PLATED_MEAT[p.id]?.form === p.form)).pop() ?? loose.pop()!;
    for (const list of [slots.support, slots.accent]) if (list.includes(last)) list.splice(list.indexOf(last), 1);
    if (!slots.support.concat(slots.accent).some((p) => p.id === last.id)) slots.inBase.push(last.id);
  }
  for (let guard = 0; guard < 40 && plannedLoose(slots, kind) > LOOSE_CAP; guard++) {
    // (Pepper stays two strips at least: one strip reads as a stray, the P2 fix list.)
    const least = (p: Piece) => (p.id === 'pepper' ? 2 : 1);
    const most = [...slots.support, ...slots.accent].filter((p) => looseCut(p) && p.count > least(p)).sort((a, b) => b.count - a.count)[0];
    if (most) most.count--;
    else if (looseCut(slots.hero) && slots.hero.count > 1) slots.hero.count--;
    else break;
  }
}

/** The dish's construction plan (R11 Group 2, B1): base, hero, binder and finish, in words. */
export function planConstruction(slots: Slots, kind: ConstructionKind, components: DishComponent[]): Construction {
  const [bk, bw = ''] = slots.base.split(':');
  const words = (w: string) => w.replace(/-/g, ' ');
  const heroPart = `${slots.hero.id}:${slots.hero.form}`;
  const topping = slots.support[0] ?? slots.accent[0];
  const PLATFORM_BASE: Partial<Record<ConstructionKind, string>> = { toast: 'toast', tart: 'pastry shell', pancakes: 'pancake stack', 'pressed-mash': 'mash', omelette: 'omelette', bake: 'baking dish' };
  const base =
    PLATFORM_BASE[kind] ??
    (bk === 'rice' ? 'rice' : bk === 'leaves' ? `${bw} leaves` : bk === 'soup' ? `${words(bw)} soup` : bk === 'mash' ? (bw === 'risotto' ? 'creamy rice' : 'mash') : bk === 'drink' ? 'the drink' : kind === 'skewer' && bk === 'pool' ? `${words(bw)} pool` : '');
  const hero = ['toast', 'tart', 'pancakes'].includes(kind) && topping ? `${topping.id}:${topping.form}` : heroPart;
  const sauceWords = slots.sauce.startsWith('pool:') ? `${words(slots.sauce.slice(5))} sauce` : slots.sauce !== 'none' ? words(slots.sauce) : '';
  const binder =
    slots.glaze ? 'glaze' :
    kind === 'toast' ? slots.spread?.words ?? (sauceWords || 'olive oil') :
    kind === 'tart' ? `${words(slots.hero.form)} filling` :
    kind === 'pancakes' ? 'syrup' :
    kind === 'tossed-salad' ? 'dressing' :
    kind === 'soup' ? 'cream' :
    kind === 'drink' ? 'ice' :
    sauceWords;
  const garnish = components.find((c) => ['microherb', 'ring', 'crumble', 'whipped-cream', 'quenelle', 'tuile', 'oil-dot', 'gel'].includes(c.kind));
  const finish = garnish ? garnish.label ?? words(garnish.kind) : slots.layout.savoryGarnish && !slots.sweet ? 'herbs' : '';
  // R11 Group 2 (B2): a cooked-together dish's hero is the mass itself, its binder what holds it.
  const COOKED: Partial<Record<ConstructionKind, [string, string, string]>> = {
    stew: ['deep bowl', 'stew', `${words(bw).replace(/^stew /, '')} stew sauce`],
    bake: ['baking dish', 'bake', bw === 'cheese' || slots.base.endsWith(':cheese') ? 'melted cheese top' : 'baked cream top'],
    'stir-fry': ['bowl', 'stir-fry', `glossy ${words(bw)} coat`],
    risotto: ['shallow bowl', 'risotto', 'creamy rice'],
    omelette: ['omelette', 'omelette', 'set egg'],
  };
  const cooked = COOKED[kind];
  if (cooked) return { kind, base: cooked[0], hero: cooked[1], binder: cooked[2], finish };
  return { kind, base, hero, binder, finish };
}

/** Number words for captions (R10 Group 3, item m: the caption counts what is on the plate). */
const NUMBER = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
export const numberWord = (n: number) => NUMBER[n] ?? String(n);

/** What makes a table drink-friendly (R11, Group 4): fruit, citrus, juicy vegetables, milk. */
export const DRINK_FRIENDLY = ['apple', 'pear', 'peach', 'orange', 'lemon', 'lime', 'strawberry', 'watermelon', 'grapes', 'blueberries', 'tomato', 'pepper', 'spinach', 'avocado', 'milk'];

/**
 * True when this cook serves a drink though Drink was not asked for (R11, Group 4): only for a
 * Snack (a juice, a cooler, a shake), a Starter (a savoury juice) or a Dessert (a milkshake), only
 * when EVERY item on the table is drink-friendly (R11 Group 2, A4: cheese, eggs, meat, fish, bread,
 * potato or rice never become a drink), never at Wild 0 and more likely as Wild rises. Seeded on
 * its own stream, so every cook that stays a dish is the dish it was.
 */
export function drinkInstead(table: string[], choices: CookChoices, seed: number): boolean {
  const course = (choices.course ?? '').toLowerCase();
  if (!['snack', 'starter', 'dessert'].includes(course)) return false;
  if (!table.length || !table.every((id) => DRINK_FRIENDLY.includes(id))) return false;
  if (choices.wild <= 0) return false;
  // A starter drink is a savoury one: a sweet starter stays a dish.
  if (course === 'starter' && choices.taste === 'Sweet') return false;
  const chance = ({ snack: 0.42, starter: 0.2, dessert: 0.3 } as Record<string, number>)[course] * (choices.wild / 100);
  return seededRandom((seed ^ 0xd51c) >>> 0)() < chance;
}

/**
 * R10 Group 3, the composer's form rules: one pass over every dish, after the slots are filled and
 * the world dish's looks applied, so the rules hold for every dish, not dish by dish.
 * - Toast is built in layers: a spread first, then flat overlapping slices, then herbs. Never a
 *   raw chunk on toast.
 * - Meat is the dish's cut: a whole drumstick, fillet or steak only when the piece is the dish;
 *   sliced on rice bowls, shredded in wraps, cubes in a curry or a stew.
 * - Bowls and rice get plated layers and colour (a drizzle, spring onion, chilli, peas, sesame).
 * - A soup's onion is thin separate rings; a smooth soup's onion is blended in.
 * - Cheese is a real form for its dish (shaved, crumbled, sliced or a board wedge with a rind).
 */
function finishForms(slots: Slots, table: string[], world: WorldDish | undefined, random: () => number): void {
  const all = () => [slots.hero, ...slots.support, ...slots.accent];
  const layout = slots.layout.id;
  // ---- Toast: spread, flat slices, herbs ----
  if (layout === 'toast-board' && slots.hero.form === 'toast') {
    const tops = [...slots.support, ...slots.accent];
    const on = (id: string) => tops.some((p) => p.id === id);
    const flat: Record<string, string> = { tomato: 'halfmoon', broccoli: 'crumb', cheese: 'shaving', onion: 'ring', apple: 'slice', pear: 'slice', peach: 'slice', avocado: 'slice', salmon: 'ribbon', chicken: 'torn', mushroom: 'slice', potato: 'wheel', strawberry: 'half', pepper: 'strip' };
    for (const p of tops) {
      const form = flat[p.id];
      if (!form || p.form === form) continue;
      // Only raw chunks are recut (a wedge, a half, a whole piece, a full wheel of tomato or onion);
      // what is already flat or fine stays (a salmon flake, a bruschetta's diced tomato, crumbled feta).
      const chunk = ['wedge', 'half', 'whole', 'fillet'].includes(p.form) || (p.form === 'cube' && !['tomato', 'cheese'].includes(p.id)) || (p.form === 'wheel' && ['tomato', 'onion'].includes(p.id));
      if (!chunk || (p.id === 'strawberry' && p.form === 'half')) continue;
      p.form = form;
      p.count = Math.max(p.count, form === 'crumb' ? 7 : form === 'halfmoon' ? 2 * slots.hero.count : 3);
    }
    // Avocado on toast is smashed with a few slices on top; broccoli is a green purée; otherwise a
    // whipped cheese (or, on sweet toast, cream cheese).
    const avocado = tops.find((p) => p.id === 'avocado');
    if (avocado) avocado.count = Math.min(avocado.count, slots.hero.count + 1);
    slots.spread = avocado
      ? { family: 'avocado-flesh', words: 'smashed avocado' }
      : on('broccoli')
        ? { family: 'green-gravy', words: 'a broccoli purée' }
        : on('cheese') || table.includes('cheese')
          ? { family: 'cream', words: 'whipped cheese' }
          : slots.sweet
            ? { family: 'cream', words: 'cream cheese' }
            : { family: 'cream', words: 'whipped ricotta' };
  }
  // ---- Pancakes carry their fruit where it shows: a fan of slices on top (item n) ----
  if (layout === 'pancake-stack') for (const p of slots.support) if (p.form === 'slice' && p !== slots.twist && SWEET_OK_TASTE(p.id)) p.count = Math.max(p.count, 5);
  // ---- Meat: the dish's cut, a composer rule ----
  const bowl = layout === 'rice-bowl' || slots.base === 'rice' || slots.ware === 'deep';
  const gravy = slots.base.startsWith('soup:') && layout !== 'soup-bowl';
  for (const p of all()) {
    if (p.id === 'chicken') {
      if (p.form === 'drumstick' && (bowl || gravy || p !== slots.hero || ['leaf-salad', 'soup-bowl', 'toast-board', 'tartare-crudo'].includes(layout))) {
        // Sliced on rice, cubes in a gravy or a soup, shredded in a salad.
        Object.assign(p, bowl ? { form: 'slice', count: 1 } : gravy || layout === 'soup-bowl' ? { form: 'cube', count: odd(between(random, [5, 7])) } : { form: 'torn', count: odd(between(random, [7, 9])) });
      }
      if (gravy && p.form === 'slice') Object.assign(p, { form: 'cube', count: odd(between(random, [5, 7])) });
    }
    if (p.id === 'steak') {
      if (gravy && p.form === 'steak') Object.assign(p, { form: 'cube', count: odd(between(random, [5, 7])) });
    }
  }
  // ---- Bowls and rice: plated layers and colour ----
  if (bowl && !slots.sweet) {
    const finishText = (world?.looks?.finish ?? '') + ' ' + (world?.supportingComponents ?? []).join(' ') + ' ' + (world?.name ?? '');
    if (/teriyaki|glaze|lacquer/i.test(finishText) && ['salmon', 'chicken', 'steak'].includes(slots.hero.id)) slots.glaze = '#7a3412';
  }
  // ---- Soups: onion rings, or the onion blended in ----
  if (layout === 'soup-bowl') {
    const smooth = !!world?.looks?.base && /smooth|velvety|puree|purée|cream/.test(world.looks.base.texture);
    for (const list of [slots.support, slots.accent]) {
      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i];
        if (p.id !== 'onion') continue;
        if (smooth) {
          list.splice(i, 1);
          if (!slots.inBase.includes('onion')) slots.inBase.push('onion');
        } else Object.assign(p, { form: 'ring', count: 2 + Math.floor(random() * 2) });
      }
    }
    if (slots.hero.id === 'onion') {
      if (smooth && !slots.inBase.includes('onion')) slots.inBase.push('onion');
      Object.assign(slots.hero, smooth ? { id: 'puree', form: 'cream', count: 1 } : { form: 'ring', count: 3 });
    }
    // A smooth soup shows no chunks of what it is made of: its own ingredient is blended in, and a
    // swirl of cream sits on it with the chives (a Vichyssoise).
    const from = world?.looks?.base?.from;
    if (smooth && from && slots.hero.id === from) {
      if (!slots.inBase.includes(from)) slots.inBase.push(from);
      slots.hero = slots.support.shift() ?? slots.accent.shift() ?? { id: 'puree', form: 'cream', count: 1 };
    }
  }
  // ---- Cheese and fruit on a savoury plate: real forms, never a raw chunk ----
  if (!slots.sweet && ['circular-plate', 'composed-plate', 'leaf-salad', 'mash-plate', 'skillet-bake'].includes(layout)) {
    for (const p of all()) {
      // (Beside a lead, never a raw chunk; an apple that leads stays a few tidy wedges.)
      if (['apple', 'pear'].includes(p.id) && p.form === 'wedge' && p !== slots.hero) Object.assign(p, { form: 'slice', count: odd(between(random, [5, 7])) });
      if (p.id === 'cheese' && p.form === 'wedge' && p !== slots.hero) Object.assign(p, { form: 'shaving', count: 7 });
    }
    // A cheese wedge as the hero is one board wedge (two read as a cartoon pair).
    if (slots.hero.id === 'cheese' && slots.hero.form === 'wedge') slots.hero.count = 1;
  }
}

/**
 * Cook again with the assets on: the heroes this table can be, in turn (heroes.ts, `heroMenu`), then a plated dish
 * (another each time round), then the heroes again; a table that is no hero steps through its plated ones. Undefined
 * on the first press, which cooks as ever.
 */
function againHero(table: string[], choices: CookChoices, attempt: number): { hero: HeroId; step: number } | { plate: LayoutId; world?: WorldDish } | undefined {
  if (!attempt || !foodAssetsOn() || forcedHero()) return undefined;
  const course = choices.course.toLowerCase();
  const first = cookSeed(table, choices, 0);
  const opened = pickDish(table, choices, first, { attempt: 0 });
  const menu = heroMenu(table, course, choices.taste, band(choices.wild) === 2, opened.hero);
  // (A press that was served as a drink does not use up a turn.)
  let turn = 0;
  for (let a = 1; a < attempt; a++) if (!drinkInstead(table, choices, cookSeed(table, choices, a))) turn++;
  // (With one hero only, a plated dish comes between its variants: the same name twice running reads as no change.)
  const alone = new Set(menu.map((m) => m.id)).size === 1;
  const turns = !alone ? [...menu, undefined] : menu.flatMap((m) => (menu[0].id === opened.hero?.id ? [undefined, m] : [m, undefined]));
  const next = turns[turn % turns.length];
  const round = Math.floor(turn / turns.length) * turns.filter((m) => !m).length + turns.slice(0, turn % turns.length).filter((m) => !m).length;
  if (next) return { hero: next.id, step: next.step };
  // (The plated salad is the tossed bowl itself, which has had its own turns: another plate where there is one.)
  const all = platedCandidates(table, course as Course, choices.taste);
  const plated = all.some((id) => id !== 'leaf-salad') ? all.filter((id) => id !== 'leaf-salad') : all;
  const others = plated.filter((id) => id !== opened.layout);
  // (A world dish not served yet still comes first.)
  const world = pickWorldDish(table, choices, cookSeed(table, choices, attempt), attempt);
  const served = world && Array.from({ length: attempt }, (_, a) => pickWorldDish(table, choices, cookSeed(table, choices, a), a)?.id).includes(world.id);
  // (The first dish comes round again after the others.)
  const line = others.length ? [...others, ...plated.filter((id) => id === opened.layout)] : plated;
  const plate = line[round % line.length];
  // (Only a salad is left: the tossed bowl, in the vessel that neither the dish before it nor the one after it has.)
  if (plate === 'leaf-salad' && (served || !world) && assignHero(heroById('salad-bowl'), table)) {
    const [before, after] = [turn ? turns[(turn - 1) % turns.length] : opened.hero && { id: opened.hero.id, variant: opened.hero.variant }, turns[(turn + 1) % turns.length]];
    const variantOf = (m: typeof before | typeof after) => (m?.id !== 'salad-bowl' ? undefined : 'variant' in m ? m.variant : pickHero(m.id, table, course, choices.taste, (m as { step: number }).step).variant);
    const near = [variantOf(before), variantOf(after)];
    const free = [0, 1, 2].find((step) => !near.includes(pickHero('salad-bowl', table, course, choices.taste, step).variant));
    return { hero: 'salad-bowl', step: free ?? round };
  }
  return { plate, world: served ? undefined : world };
}

export function pickDish(ids: string[], choices: CookChoices, seed: number, options: { world?: string; attempt?: number; heroes?: boolean } = {}): DishIdea {
  const table = [...new Set(ids)].filter((id) => TRAITS[id]).slice(0, 3);
  if (!table.length) table.push('apple');
  const random = seededRandom(seed);
  const asked = choices;
  // R11 (Group 4): no Drink chip. A drink-friendly table may be served as a drink for a Snack, a
  // Starter or a Dessert, more often as Wild rises. (course=drink stays a hidden test hook.)
  if (drinkInstead(table, choices, seed)) choices = { ...choices, course: 'Drink' };
  // A real world dish first (world-dishes-brief.md): it lends the name, the layout and its finishing
  // touches; the table's ingredients still fill the plate. Otherwise the templates cook.
  // (Tests may name the world dish, to check it renders as its looks note says.)
  const attempt = options.attempt ?? 0;
  const withHeroes = options.heroes !== false;
  const again = withHeroes && !options.world && choices === asked ? againHero(table, choices, attempt) : undefined;
  if (again && 'hero' in again) return heroIdea(again.hero, table, choices.course.toLowerCase() as Course, choices.taste, seed, undefined, again.step);
  const world = options.world ? WORLD_DISHES.find((d) => d.id === options.world) : again ? again.world : pickWorldDish(table, choices, seed, attempt);
  // Another press of Cook at Classic varies like a step out (other cuts, another layout), still
  // within the sweet rules (they follow the Wild band, which this never raises to Unhinged).
  const varied = attempt % 2 === 1 && choices.wild < 30 ? { ...choices, wild: 45 } : choices;
  // A second press at Classic takes the next archetype in line when there is one.
  // (Unhinged: another hero of this table's, or its only one made another way, when no world dish is served.)
  const unhinged = withHeroes && !again && !world && !forcedHero() && band(choices.wild) === 2 ? heroCandidates(table, choices.course.toLowerCase(), choices.taste) : [];
  const other = unhinged.length ? wildHero(unhinged, table, choices.course.toLowerCase(), choices.taste) : undefined;
  if (other) return heroIdea(other.id, table, choices.course.toLowerCase() as Course, choices.taste, seed, undefined, other.step);
  const candidates = again ? [again.plate] : withHeroes ? layoutCandidates(table, choices.course.toLowerCase() as Course, choices.taste) : platedCandidates(table, choices.course.toLowerCase() as Course, choices.taste);
  const archetype = attempt > 0 && choices.wild < 30 && candidates.length > 1 ? layoutById(candidates[attempt % candidates.length])! : pickArchetype(table, varied, random, candidates);
  // A hero dish (the Blender assets on): a world dish that is one comes in its shell, under its own name.
  const own = withHeroes && !again && world && !forcedHero() && worldHero(world.id, table, choices);
  if (own) return heroIdea(own, table, choices.course.toLowerCase() as Course, choices.taste, seed, world);
  if ((!world || forcedHero()) && isHeroLayout(archetype.id)) return heroIdea(archetype.id.slice(5) as HeroId, table, choices.course.toLowerCase() as Course, choices.taste, seed);
  const layout = (world && layoutById(world.layout)) || (isHeroLayout(archetype.id) ? layoutById(platedCandidates(table, choices.course.toLowerCase() as Course, choices.taste)[0])! : archetype);
  // (A salad is always served in a bowl, the user, 29 Dec: with the assets on it is the tossed bowl itself, made another way
  // on each press; what cannot be that, and a world dish of leaves, is plated as it was but in a bowl.)
  const bowled = withHeroes && foodAssetsOn() && layout.id === 'leaf-salad';
  if (bowled && !world && !forcedHero() && assignHero(heroById('salad-bowl'), table)) return heroIdea('salad-bowl', table, choices.course.toLowerCase() as Course, choices.taste, seed, undefined, attempt);
  const slots = assignSlots(table, varied, layout, random);
  // A world dish is rendered from its looks note: the shapes, the base and its colour.
  const look = world ? applyLooks(slots, world, table) : {};
  // The ware is the note's vessel (guacamole in a bowl, palak paneer deep), not the layout's default.
  // ('deep' is the rice bowl; a soup or a gravy goes in the deep soup bowl, ware 'bowl' with a soup base.)
  if (world?.looks) {
    const v = world.looks.vessel;
    const rice = layout.id === 'rice-bowl';
    slots.ware = v === 'plate' ? (slots.ware === 'slate' ? 'slate' : 'plate') : v === 'bowl' || v === 'deep-bowl' ? (rice ? 'deep' : 'bowl') : v === 'board' ? 'board' : v === 'glass' ? 'glass' : slots.ware;
  }
  if (bowled) slots.ware = 'bowl';
  const GENERIC_TEXTURES = ['a glossy sauce pool', 'a smooth drink', 'a smooth soup', 'a sparkling drink', 'mixed rice with herb and vegetable flecks', 'a clear broth'];
  if (look.texture && !GENERIC_TEXTURES.includes(look.texture)) slots.texture = look.texture;
  // No scoop of ice cream where the note serves none (R7: a Muhallabieh of "custard ice cream").
  if (world?.looks && !world.looks.scoop && slots.hero.id === 'quenelle') slots.hero = { id: 'puree', form: slots.hero.form === 'custard' ? 'custard' : 'cream', count: 1 };
  if (world?.looks && slots.layout.id === 'glass-drink') {
    const l = world.looks;
    slots.glass = glassFromNote([world.name, l.base?.texture ?? '', l.finish, ...(l.claim ?? [])].join(' '));
  }
  capForTrueSize(slots);
  let components = chooseComponents(slots, varied.wild, random);
  if (world)
    for (const c of worldComponents(world, table, !!slots.sweet)) {
      const same = components.find((o) => o.kind === c.kind && o.family === c.family);
      // (The note's own words win: a Vichyssoise's oil dots come with its snipped chives, R8.)
      if (same) same.label = c.label ?? same.label;
      else components.push(c);
    }
  if (world?.looks && !world.looks.scoop) components = components.filter((c) => c.kind !== 'quenelle');
  // (R10 Group 3, item l: leaves alone on a plate carry no stray puree; the herb oil is their dressing.)
  if (slots.hero.form === 'leaf' && !slots.support.length) components = components.filter((c) => c.kind !== 'puree');
  // A swipe of sauce belongs on a flat plate; in a bowl it slid away from everything (R7 QA).
  if (['dessert-bowl', 'soup-bowl', 'rice-bowl'].includes(slots.layout.id) || slots.ware === 'bowl' || slots.ware === 'deep') components = components.filter((c) => c.kind !== 'smear');
  // R11 Group 2 (B2): a cooked-together dish is one mass: no purée, crisp or scoop beside it, only its
  // finish on top (a stew's swirl of cream, herbs over the rest).
  if (COOKED_LAYOUTS.includes(slots.layout.id)) {
    components = components.filter((c) => ['oil-dot', 'microherb', 'ring', 'gel'].includes(c.kind) && !c.part);
    if (slots.layout.id === 'stew-bowl') components = [...components.filter((c) => c.kind !== 'oil-dot'), { ...componentGarnish('oil-dot', 'cream', 9), label: 'a swirl of cream' }];
  }
  if (world?.looks && !world.looks.whip) {
    components = components.filter((c) => c.kind !== 'whipped-cream');
    if (slots.hero.id === 'whip') slots.hero = { id: 'puree', form: 'cream', count: 1 };
    slots.support = slots.support.filter((p) => p.id !== 'whip');
  }
  // A citrus fruit in a soup is one thin wheel, never wedges floating in it (R7: the gazpacho).
  // (And a pepper in a soup is a few thin strips, never one half floating.)
  if (slots.layout.id === 'soup-bowl')
    for (const p of [slots.hero, ...slots.support, ...slots.accent]) {
      if (['lemon', 'lime', 'orange'].includes(p.id)) Object.assign(p, { form: 'wheel', count: 1 });
      if (p.id === 'pepper' && p.form === 'half') Object.assign(p, { form: 'strip', count: 3 });
      // (R8: an onion in a soup is one slice fallen into its rings.)
      if (p.id === 'onion' && p.form === 'wheel') p.count = 1;
    }
  finishForms(slots, table, world, random);
  // (R11 Group 2, A1: a rice bowl has room on its rice for one wheel beside the hero; a second rode
  // up on the hero and read as floating.)
  if (slots.layout.id === 'rice-bowl') for (const p of [...slots.support, ...slots.accent]) if (p.form === 'wheel' && ['tomato', 'onion', 'orange'].includes(p.id)) p.count = 1;
  // R10 Group 3 (item i): a rice bowl gets plated layers and colour, never one microherb: spring
  // onion and chilli over it, and from the dish's looks note sesame, peas and carrot (a jollof).
  if ((slots.layout.id === 'rice-bowl' || slots.ware === 'deep') && !slots.sweet) {
    const note = `${world?.name ?? ''} ${world?.looks?.finish ?? ''} ${(world?.supportingComponents ?? []).join(' ')} ${(world?.looks?.claim ?? []).join(' ')}`.toLowerCase();
    components = components.filter((c) => c.kind !== 'microherb');
    const add = (c: DishComponent) => {
      if (!components.some((o) => o.kind === c.kind && o.family === c.family)) components.push(c);
    };
    add({ ...componentGarnish('ring', 'leaf', 11), label: 'spring onion' });
    add({ ...componentGarnish('ring', 'chili-oil', 5), label: 'sliced chilli' });
    if (/jollof|pepper rice|tomato rice|plantain/.test(note) || look.family === 'rice-red') {
      add({ ...componentGarnish('gel', 'leaf', 9), label: 'green peas' });
      add({ ...componentGarnish('gel', 'pepper-flesh', 7), label: 'diced carrot' });
    }
    if (/teriyaki|sesame|japanese|korean|poke|don\b/.test(note) && !components.some((c) => /seed|sesame/.test(c.label ?? ''))) add({ ...componentGarnish('gel', 'pastry', 13), label: 'toasted sesame' });
  }
  // Toppings that fit their toasts (R8: salmon, avocado and pepper on two true-size toasts piled
  // up and three were lost): a third toast when they need it, then the biggest group one fewer
  // until what lies on the toasts covers at most about half of them (they lie side by side, never piled).
  if (layout.id === 'toast-board' && slots.hero.form === 'toast') {
    const area = (p: Piece) => {
      const info = elementInfo(p.id, p.form);
      const one = info.shape === 'rect' ? info.w! * info.h! : Math.PI * (info.r ?? 2) ** 2;
      // (R13 follow-up, item 4: a seared steak on toast is cut to its toast, a quarter of it each.)
      return (p.id === 'steak' && p.form === 'steak' ? Math.min(one, 8 * 11 * 0.25) : one) * p.count;
    };
    const tops = [...slots.support, ...slots.accent].filter((p) => !isComponent(p.id));
    const room = (n: number) => n * 8 * 11 * 0.5;
    const need = () => tops.reduce((sum, p) => sum + area(p), 0);
    if (need() > room(slots.hero.count) && slots.hero.count < 3) slots.hero.count = Math.min(3, Math.max(slots.hero.count, Math.ceil(need() / room(1))));
    // (R13 follow-up, item 4: a seared steak on toast is sliced across every toast, a portion on each.)
    for (const p of tops) if (p.id === 'steak' && p.form === 'steak') p.count = Math.max(p.count, slots.hero.count);
    for (let guard = 0; guard < 12 && need() > room(slots.hero.count); guard++) {
      // (Pepper stays two strips at least: one strip reads as a stray, the P2 fix list.)
      const most = tops.filter((p) => p.count > (p.id === 'pepper' ? 2 : 1)).sort((a, b) => area(b) - area(a))[0];
      if (!most) break;
      most.count--;
    }
  }
  // A solo ingredient (R8: one toast slice sat lonely on a big plate): where it is natural, two or
  // three pieces of it, and the ware is sized to the food (fitWare).
  if (table.length === 1 && slots.hero.count === 1 && slots.ware !== 'glass' && !slots.support.length) {
    const natural: Record<string, number> = { toast: 2, wedge: 3, half: 2, slice: 3, wheel: 3, egg: 2, fillet: 1, steak: 1 };
    const n = natural[slots.hero.form];
    if (n && n > 1 && !['bowl', 'deep'].includes(slots.ware)) slots.hero.count = n;
  }
  // R11 Group 2 (B1): the dish's construction, and at most LOOSE_CAP loose cut pieces beside the hero.
  const kind = LAYOUT_CONSTRUCTION[slots.layout.id];
  capLoose(slots, kind);
  // R11 Group 2 (B2): at most one crisp (a tuile, a brittle) on a plate, and it leans on the dish (layoutPlan);
  // a second one carrying a table ingredient is crumbled over it instead (toasted bread crumbs).
  const crisps = components.filter((c) => c.kind === 'tuile');
  if (crisps.length > 1) {
    const keep = crisps.find((c) => c.label) ?? crisps[0];
    for (const c of crisps) {
      if (c === keep) continue;
      components.splice(components.indexOf(c), 1);
      if (c.label && c.from) components.push({ ...componentGarnish('gel', 'pastry', 9), label: `${c.label.replace(/^an? /, '').replace(/ (crisp|brittle|praline)$/, '')} crumbs`, from: c.from });
    }
  }
  // R11 Group 2 (B2): a leafy green cooked into a savoury plate's sauce shows as a green purée swiped
  // beside it (spinach in a citrus oil was never seen); the plate's plain swipe of sauce becomes it.
  if (!slots.sweet && slots.layout.id !== 'glass-drink') {
    const leafy = table.find((id) => ['spinach', 'romaine', 'cabbage', 'broccoli'].includes(id) && slots.inBase.includes(id) && !slots.base.endsWith(`:${id}`) && !components.some((c) => c.from === id) && ![slots.hero, ...slots.support, ...slots.accent].some((p) => p.id === id));
    if (leafy) {
      const label = `a swipe of ${NOUN[leafy] ?? leafy} purée`;
      const plain = components.find((c) => c.kind === 'smear' && !c.label);
      if (plain) Object.assign(plain, componentPiece('smear', 'green-gravy', 1, plain.place), { label, from: leafy });
      else if (!slots.base.startsWith('soup:') && slots.base !== 'rice') components.push({ ...componentPiece('smear', 'green-gravy', 1, 'beside'), label, from: leafy });
    }
  }
  const construction = planConstruction(slots, kind, components);
  const part = (p: Piece) => `${p.id}:${p.form}${p.count > 1 ? `*${p.count}` : ''}`;
  // R10 Group 3 (item m): the caption counts what is plated. The plate is planned here, and a group
  // the plan could only fit in part is cut to what it laid, before a word is written.
  // (The build plans from the same counts, so it lays the same pieces: only the words use the fit.)
  const raw = ['tartare-crudo', 'leaf-salad', 'glass-drink'].includes(layout.id) || slots.course === 'dessert';
  // R12 part 3: a pepper half is always stuffed, its filling from the table and named in the caption.
  const halves = [slots.hero, ...slots.support, ...slots.accent].filter((p) => p.id === 'pepper' && p.form === 'half');
  const stuffing = halves.length ? chooseStuffing(table.filter((id) => id !== 'pepper')) : undefined;
  if (stuffing) {
    for (const p of halves) p.stuffing = stuffing.label;
    for (const id of stuffing.uses) if (!slots.inBase.includes(id)) slots.inBase.push(id);
  }
  const made = titleDish(fitToPlan(slots, components, seed), !raw, components, seededRandom(seed ^ 0x7e57), table);
  // A world dish keeps its real name; its caption still says what is on the plate, and where from.
  const title = world ? world.name : made.title;
  // (With the heroes on, a plated dish whose name leaves out the table's meat, fish or egg gives way to
  // a hero, whose name always has it: the second in line, as the first is the classic.)
  const others = withHeroes && !world ? candidates.filter(isHeroLayout) : [];
  if (others.length && PROTEINS.includes(table[0]) && !namedIn(title.toLowerCase(), table[0])) return heroIdea((others[1] ?? others[0]).slice(5) as HeroId, table, choices.course.toLowerCase() as Course, choices.taste, seed);
  const said = nameEvery(title, made.description, table, components, slots);
  const description = world ? `${said.replace(/\.$/, '')}, the ${world.cuisine} way.` : said;
  const heroes = [...table, ...table, ...table].slice(0, 3) as [string, string, string];
  const pieces = components.filter((c) => c.part).map((c) => c.part!);
  // On a platform, library cream sits with the toppings (on it); everything else beside.
  return {
    id: `gen-${table.slice().sort().join('-')}-${seed.toString(36)}`,
    title,
    heroes,
    course: slots.course,
    description,
    ware: slots.ware,
    base: slots.base,
    big: part(slots.hero),
    medium: slots.support.map(part),
    // Herbs only on a savoury dish (Group 1: never savoury herbs on pancakes, tarts or sweet toast).
    small: [...slots.accent.map(part), ...pieces, ...(slots.sweet ? [] : [`herb*${slots.layout.savoryGarnish ? 8 : 3}`])],
    layout: slots.layout.id,
    seed,
    archetype: slots.layout.id,
    components,
    table,
    blended: [...new Set(slots.inBase)],
    sauce: slots.sauce,
    sweet: slots.sweet,
    baseFamily: look.family,
    glass: slots.glass,
    spread: slots.spread?.family,
    glaze: slots.glaze,
    construction,
    stuffing: stuffing ? { family: stuffing.family, label: stuffing.label, browned: stuffing.browned } : undefined,
    world: world ? { id: world.id, cuisine: world.cuisine, region: world.region } : undefined,
  };
}

/**
 * R11 Group 2 (B2): every table ingredient is named in the title or the caption (its name or its form
 * word): one cooked into a component by its label ("a toasted bread crisp"), one filling a tart as its
 * filling, one cooked into the sauce or the base as such. (A steak, bread and tomato tart named only
 * the steak; spinach in a citrus oil was never said.)
 */
export function nameEvery(title: string, description: string, table: string[], components: DishComponent[], slots: Slots): string {
  const text = () => `${title} ${description}`.toLowerCase();
  const clauses: string[] = [];
  const cooked: { how: string; nouns: string[] }[] = [];
  for (const id of table) {
    if (namedIn(text() + ' ' + clauses.join(' ') + ' ' + cooked.flatMap((c) => c.nouns).join(' '), id)) continue;
    const c = components.find((k) => k.from === id && k.label);
    if (c) clauses.push(c.label!);
    else if (slots.filling?.from === id) clauses.push(`${/^[aeiou]/.test(slots.filling.label) ? 'an' : 'a'} ${slots.filling.label} filling`);
    else if (TRAITS[id]) {
      const sauce = SAUCE_WORDS[slots.base] ?? (slots.sauce !== 'none' ? SAUCE_WORDS[slots.sauce] : undefined);
      const noun = NOUN[id] ?? id;
      const how = slots.layout.id === 'skewer-platter' ? 'threaded on the skewers' : slots.base.startsWith('soup:') ? 'blended into the soup' : sauce ? `cooked into the ${sauce.replace(/^(an? |the )/, '')}` : 'cooked in';
      const same = cooked.find((c) => c.how === how);
      if (same) same.nouns.push(noun);
      else cooked.push({ how, nouns: [noun] });
    }
  }
  // (One clause per way of cooking in: "grape and pepper threaded on the skewers", never the phrase twice.)
  for (const c of cooked) clauses.push(`${listOf(c.nouns)} ${c.how}`);
  if (!clauses.length) return description;
  // (Never a phrase twice: "finished with beads of green syrup, with beads of tomato jam" reads as tomato jam beads.)
  const said = clauses.map((c) => (/^beads of /.test(c) ? `${c.replace(/^beads of /, '')} beads` : c));
  return `${description.replace(/\.$/, '')}${description.includes(' with ') ? ', and' : ', with'} ${listOf(said)}.`;
}

/** Whether a caption names a table ingredient (its own name, or a form word that means it: mash for potato). */
export function namedIn(text: string, id: string): boolean {
  const words = NAME_WORDS[id];
  const noun = (NOUN[id] ?? id).toLowerCase();
  return text.includes(noun) || text.includes(id) || (!!words && words.test(text));
}

/**
 * R11 Group 2 (B2): the name and caption of a cooked-together dish, saying what it is ("Chicken and
 * tomato stew", "Potato and cheese gratin", "Mushroom risotto", "Chicken stir-fry", "Spinach omelette")
 * and what is cooked into it. Sentence case, no em dashes.
 */
function cookedWords(slots: Slots, components: DishComponent[], random: () => number): { title: string; description: string } | undefined {
  const { layout, hero, support, accent, base, inBase } = slots;
  const pick = <T,>(list: T[]) => list[Math.floor(random() * list.length) % list.length];
  const noun = (id: string) => NOUN[id] ?? id;
  const others = [...support, ...accent].filter((p) => !isComponent(p.id) && p.id !== hero.id).map((p) => p.id);
  const cookedIn = inBase.filter((id) => TRAITS[id] && !['rice', 'sauce'].includes(id) && id !== hero.id);
  const swirl = components.find((c) => c.kind === 'oil-dot' || c.kind === 'microherb');
  const finish = swirl ? `, finished with ${swirl.label ?? (swirl.kind === 'microherb' ? 'fresh herbs' : 'a swirl of oil')}` : '';
  switch (layout.id) {
    case 'stew-bowl': {
      const veg = [...cookedIn.filter((id) => !['milk', 'butter', 'cheese'].includes(id)), ...others][0];
      const sauce = base === 'soup:stew-red' ? (inBase.includes('tomato') ? 'tomato' : 'rich red') : base === 'soup:stew-green' ? 'spinach' : 'rich brown';
      const kind = pick(['stew', 'stew', 'braise']);
      return {
        title: cap(`${hero.id === 'steak' ? 'beef' : noun(hero.id)}${veg ? ` and ${noun(veg)}` : ''} ${kind}`),
        description: `${cap(PLURAL_CHUNK[hero.id] ?? `pieces of ${noun(hero.id)}`)} simmered in a glossy ${sauce} sauce${others.length ? ` with ${listOf(others.map(noun))}` : ''}${finish}.`,
      };
    }
    case 'gratin-dish': {
      const veg = base.split(':')[1];
      const dairy = inBase.includes('cheese') ? 'cheese' : inBase.includes('butter') ? 'butter' : 'cream';
      return {
        title: cap(`${noun(veg)} and ${dairy} gratin`),
        description: `Layers of ${noun(veg)} baked in ${listOf([...cookedIn.filter((id) => ['milk', 'butter'].includes(id)).map(noun), 'cream'])} under a golden ${dairy === 'cheese' ? 'cheese' : 'crumb'} crust${others.length ? `, ${listOf(others.map(noun))} set into the top` : ''}, one spoonful scooped out to show the layers.`,
      };
    }
    case 'stir-fry': {
      const veg = others.slice(0, 2).map(noun);
      return {
        title: cap(`${hero.id === 'steak' ? 'beef' : noun(hero.id)} stir-fry${veg.length ? ` with ${listOf(veg)}` : ''}`),
        description: `${cap(hero.id === 'steak' ? 'beef' : noun(hero.id))} tossed hot with ${veg.length ? listOf(others.map(noun)) : 'its vegetables'} in one glossy ${base === 'pool:chili' ? 'chilli' : 'soy'} sauce${cookedIn.length ? ` with ${listOf(cookedIn.map(noun))} cooked into it` : ''}, piled up and glistening.`,
      };
    }
    case 'risotto': {
      const lead = noun(hero.id);
      const creamy = cookedIn.filter((id) => ['cheese', 'butter', 'milk'].includes(id)).map(noun);
      const also = others.map(noun);
      return {
        title: cap(`${lead} risotto`),
        description: `Creamy rice cooked slowly${creamy.length ? ` with ${listOf(creamy)}` : ''}${also.length ? ` and ${listOf(also)} stirred through` : ''}, ${lead} on top${finish}.`,
      };
    }
    case 'omelette-plate': {
      const fill = others.map(noun);
      const kind = pick(['omelette', 'omelette', 'frittata']);
      return {
        title: cap(`${fill.length ? `${listOf(fill.slice(0, 2))} ` : ''}${kind}`),
        description: `A golden folded ${kind === 'frittata' ? 'frittata' : 'omelette'}${fill.length ? ` filled and topped with ${listOf(fill)}` : ''}${finish}.`,
      };
    }
    default:
      return undefined;
  }
}

/** What a stew's protein is cut into, in words. */
const PLURAL_CHUNK: Record<string, string> = { chicken: 'tender chunks of chicken', steak: 'chunks of beef', salmon: 'flakes of salmon' };

/** R11 Group 2 (B2): the cooked-together layouts (one merged mass each). */
export const COOKED_LAYOUTS: LayoutId[] = ['stew-bowl', 'gratin-dish', 'stir-fry', 'risotto', 'omelette-plate'];
