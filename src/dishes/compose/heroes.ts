import type { FamilyId } from '../../ingredients/families';
import { forcedHero, forcedVariant, foodAssetsOn } from '../assets/foodAssets';
import type { DishIdea } from '../catalog';
import { HERO_IDS, type HeroId, type HeroLayoutId, type LayoutId } from './layouts';
import type { RoleLook } from './elements';
import { bitForm, type MassShape } from './fillings';
import { HEROES } from './heroList';
import { isKeptTable } from './kept';

/**
 * The hero dishes (docs/forage-specs/blender-asset-list.md, section 0): whole, recognisable dishes
 * (a burger, a cake slice, a pan of shakshuka). Each is a modelled shell with named slots, like a
 * template with picture frames: the kitchen fills each frame with the table's own ingredients.
 *
 * This file is the rules: which hero a table can become, what goes in which slot, in what order the
 * picker tries them, and the words. The heroes themselves are data, in heroList.ts; heroBuild.ts
 * puts one together. Only used with the Blender assets on (`foodAssetsOn`).
 */

/**
 * The user's decision (asset list, 0.1): a bread or pastry shell may appear when the star slots are
 * filled. False: the table must bring it (baguette; or butter, milk or eggs for pastry and batter).
 */
export const HERO_CARRIER_SHELLS = true;

/** How a slot is filled: one piece laid on each place, a loose heap, a shingled fan, a ring, a row,
 * leaves laid round, a spoonful, a bed of rice, or only a tint of a shell part. */
export type Fill = 'lay' | 'heap' | 'fan' | 'ring' | 'row' | 'leaves' | 'rice' | 'tint';

/** How a slot is made another way: `not`, variants it is not for; `off` and `offIn`, left out in all or in these. */
type Remade = Partial<Omit<HeroSlot, 'name' | 'now' | 'locked'>> & { not?: string[]; off?: boolean; offIn?: string[] };

export interface HeroSlot {
  /** The slot's places in the model are `slot_<name>_<n>`. */
  name: string;
  /** Pantry ids it takes, best first (space separated; `fruit` is every fruit). */
  from: string;
  /** The dish is not this dish without it. */
  need?: boolean;
  /** How many ingredients share it (1 unless said). */
  max?: number;
  fill?: Fill;
  /** The cut for an ingredient here (`tomato:wheel`, or a library part, `whip:cream`), over the fill's own. */
  cut?: Record<string, string>;
  /** Pieces on each place (heap, fan, ring, row), and how long each is (cm). */
  n?: number;
  size?: number;
  /** A heap's pieces against their usual size, and how closely they are packed (1 unless said). */
  scale?: number;
  dense?: number;
  /** Each place takes one ingredient by itself (a bowl's segments), turn about; else they are mixed. */
  apart?: boolean;
  /** How deep a piece settles into what is under it (cm). */
  sink?: number;
  /** A broad soft thing: turned and nudged in its vessel until that holds it all round. */
  seat?: boolean;
  /** Stays just where the model puts it (a piece standing in a glass, a fan on a tilted face). */
  fixed?: boolean;
  /** Of those, a piece too small for its place is let down as it is until it touches what is under it. */
  touch?: boolean;
  /** This shell part takes the ingredient's colour (a glaze, a sauce, a scoop). */
  tint?: string;
  /** How an ingredient reads in the caption here, when its piece's own words are wrong ("a seared beef patty"). */
  words?: Record<string, string>;
  /** The filling's soft body, when not chosen by the slot's shape (fillings.ts), and the role it is painted as. */
  mass?: MassShape;
  body?: string;
  /** A mixed filling inside the model's own cavity: pressed into its `fill` parts. */
  into?: boolean;
  /** Laid in with another slot's filling, as one mass (a taco's topping in its filling). */
  join?: string;
  /** Small pieces strewn over what is there, with nothing under them (grated cheese). */
  strew?: boolean;
  /** Laid another way in one variant, its pieces and its words the same (a heap that a jar's mouth has no room for is fanned). */
  in?: Record<string, Partial<Pick<HeroSlot, 'fill' | 'n' | 'size' | 'sink'>>>;
  /** A heap of one layer only (what floats on a soup). */
  one?: boolean;
  /** Strewn pieces lie beside each other in these variants, touching but never pressed into one another. */
  clear?: string[];
  /**
   * What it takes lies beside the dish as one small pile (`sidePile`), never as loose wedges or slices on a place of its own:
   * all of it, or only these ids (a lemon keeps its wedge). A slot that only colours the shell (`fill: 'tint'`) still does.
   */
  pile?: boolean | string;
  /** Set on another of the model's places, where it has one by this name. */
  place?: string;
  /**
   * How a cook would do it, on every dish but the ones the user called finished (kept.ts): fruit baked in or scattered
   * small, not wedges on a muffin. `not`: variants it is not for; `off`: the slot is left out.
   */
  now?: Remade;
  /** The same for a dish the user called finished, and all that is remade on it: its loose pieces beside it became a pile, or went (the user, 23 Dec: "Clear them too"). */
  locked?: Remade;
  /** For a dessert only: vegetables it may be made with here, as a jam, an icing or an ice, never a piece, and how each reads. */
  sweet?: Record<string, string>;
  /** May be filled by an ingredient another slot already has (the sauce and the topping are both tomato). */
  again?: boolean;
}

export interface HeroSpec {
  id: HeroId;
  /** Its group in the asset list (H1 is 1). */
  group: number;
  /** What it is called, after its ingredients ("burger"), and its sentence; `{}` is what is in it. */
  name: string;
  /** A shorter name for a long list of ingredients (its last word unless said). */
  short?: string;
  say: string;
  courses: string;
  /** How many star ingredients its name promises by themselves (0.6): 2 comes first. */
  stars?: 1 | 2;
  /** Tables of the 965 that qualify (the asset list's count): fewer is more specific. */
  tables: number;
  /** A sweet dish; `either`: sweet unless a savoury slot (`filling`, `savoury`) is filled. */
  sweet?: boolean | 'either';
  /** The ware it stands on; `own`: its own dish straight on the table (a plate under it when it has a side). */
  ware: DishIdea['ware'] | 'own';
  /** Bread, pastry or batter the shell is made of: these ids are used up by it. */
  carrier?: string;
  slots: HeroSlot[];
  /** Slots that must be filled, at the least. */
  min?: number;
  /** A further rule, when the slots do not say it all. */
  also?: (ids: string[], course?: string) => boolean;
  /** What comes down in turn, bottom to top: slot names and shell groups (`~top`). Others follow. */
  stack?: string[];
  /** Shell parts (a role or a group) only there when one of these slots or ids is (`!x`: is not). */
  when?: Record<string, string>;
  /** How far a part that closes over the filling presses into it (0.25 cm unless said). */
  press?: number;
  /** Stands tall (a glass): lit from higher, so its shadow stays under it. */
  tall?: boolean;
  /** Never picked (the final round, G12): the user dropped it. Its model is kept. */
  dropped?: boolean;
  /**
   * Built as a stack of flat layers (G1): from the shell's base up, each thing in this order lies on the
   * one before it, its real thickness high, then the part that closes it. `foot` is how wide the stack
   * is (cm), `turn` which way a square one lies, `thick` how generous the fillings are. A model with `slot_stack_n` has one stack on each.
   */
  layers?: { order: string[]; foot: [number, number]; square?: boolean; turn?: number; thick?: number };
  /** Sauces poured on the finished dish, following it (G5): laid after all else, or at `^role` in the stack. */
  pours?: HeroPour[];
  /** Variants in a vessel of their own (a pan, a ramekin): never on a plate as well. */
  bare?: string[];
  /** Parts that close over the filling sit on the mean height under them, not on its highest point. */
  seat?: boolean;
  /** Shell parts (roles or groups) left out, in these variants or in all (a sauce that is now poured). */
  hide?: Record<string, string[] | true>;
  /** Shell sauces now poured instead, in these variants: what lies on them stays where it was, they are not drawn. */
  ghost?: Record<string, string[]>;
  /** Changes to a shell part's look (heroLooks.ts has each role's own). */
  looks?: Record<string, Partial<RoleLook>>;
  /** Variants cut through the middle and opened to the camera, the layers showing. */
  cut?: string[];
  variants: number;
  /** Variants only the dishes the user called finished are made in (kept.ts). */
  keptOnly?: string[];
  /** Variants kept for a table with these slots or ids filled (a cheesecake for cheese); '' is every other table. */
  only?: Record<string, string[]>;
  /** Its name and sentence when one of these slots or ids is there (cheese makes the cake a cheesecake). */
  as?: Record<string, { name: string; say: string }>;
  /** Where butter, eggs, milk or bread go when only the shell takes them ("the batter"). */
  into?: string;
  /**
   * For a dessert only: vegetables cooked into it, never seen as a piece (a spinach sponge, a potato doughnut). `true`
   * goes into its batter (`into`); words say it otherwise. `holdsIn`: the shell parts that take its colour.
   */
  holds?: Record<string, string | true>;
  holdsIn?: string;
  /** Herb bits over it (5 on a savoury hero, 0 on a sweet one, unless said). */
  herbs?: number;
  /** Chilli flakes and cracked pepper let fall with the herbs (none unless said). */
  flecks?: number;
  /** The most often it may be first choice for a course (0 to 1), where a variety limit asks for less. */
  share?: Record<string, number>;
}

/** The shapes the poured sauce is modelled for: its variants, and their rim (cm), as in assets-src/sauce-pour.py. */
export const POUR_FORMS = { dome: { variants: ['v01', 'v02'], rim: 2.6 }, stack: { variants: ['v03', 'v04'], rim: 5 }, flat: { variants: ['v05', 'v06'], rim: 4 }, roll: { variants: ['v07'], rim: 3.8 }, scoop: { variants: ['v08', 'v09'], rim: 1.6 } } as const;
export type PourForm = keyof typeof POUR_FORMS;

/** A sauce poured over a hero (kit/pour.ts: `drape` and `drizzle`). */
export interface HeroPour {
  role: string;
  /** `over`: the modelled sauce (kit/pourOver.ts), shaped for `form`; `drape` runs down over what is under it; `zigzag`, `spiral` and `lines` are thin ribbons; a `pool` lies flat under the food. */
  kind: 'over' | 'drape' | 'pool' | 'zigzag' | 'spiral' | 'lines';
  /** `over`: what it is poured on, the farthest its pool goes (cm), how far down it runs and how thick it is (1 unless said), and its turn (degrees). */
  form?: PourForm;
  far?: number;
  down?: number;
  thick?: number;
  turn?: number;
  /** `over`: the least its pool goes, whatever the food's rim (cm); and how far the pool is drawn in (1 unless said). */
  least?: number;
  tight?: number;
  /** Poured before the toppings went on: only the shell is under it. */
  under?: boolean;
  /** Scaled with its slot (6 cm across is its own size): a small roll takes a small pour. */
  fit?: boolean;
  /** Wells (a waffle's, a spiral's) are filled up to this height (cm, from the slot) within this far of the middle. */
  wells?: [number, number];
  /** Poured on each of these: a slot, an ingredient or a shell group (`~egg`); the whole dish unless said. */
  over?: string;
  /** Only there when one of these slots or ids is. */
  need?: string;
  /** Only in these variants. */
  in?: string[];
  /** `drape`: how far it runs all round and how much further its tongues go (cm), and how many. */
  reach?: number;
  deep?: number;
  lobes?: number;
  /** How wide each tongue is, against the usual. */
  wide?: number;
  /** A ribbon's width, or a drape's thickness (cm); how many passes; how much of the food it covers (0 to 1). */
  t?: number;
  turns?: number;
  span?: number;
  /** Off the middle by this much (cm, x and z). */
  off?: [number, number];
}

/** What the dish idea carries for a hero. */
export interface HeroPick {
  id: HeroId;
  variant: string;
  /** Slot name to the ingredients in it. */
  fills: Record<string, string[]>;
  /** One of the dishes the user called finished: made just as it was. */
  kept?: boolean;
  /** Cooked into the shell or a sauce (never a piece), and laid beside it. */
  tints: string[];
  sides: string[];
}

export const FRUIT = ['strawberry', 'blueberries', 'apple', 'pear', 'peach', 'orange', 'grapes', 'lemon', 'lime', 'watermelon'];
/** Subtle ingredients: a tint or a spoonful when no slot takes them (asset list, 0.1). */
export const SUBTLE = ['garlic', 'butter', 'milk', 'herb', 'sauce', 'cream'];
/** In a sweet shell: the batter, the custard, the pastry. */
const BAKED_IN = ['butter', 'milk', 'eggs', 'baguette'];

const takes = new Map<HeroSlot, string[]>();
export function slotTakes(slot: HeroSlot): string[] {
  let list = takes.get(slot);
  if (!list) takes.set(slot, (list = slot.from.split(' ').flatMap((id) => (id === 'fruit' ? FRUIT : [id]))));
  return list;
}

export function heroById(id: string): HeroSpec {
  return HEROES.find((h) => h.id === id)!;
}

/** On a sweet dish fruit is sliced thin, citrus in wheels: a raw wedge is for squeezing or for the lunch box. */
const SLICED: Record<string, string> = { apple: 'slice', pear: 'slice', peach: 'slice', orange: 'wheel', lemon: 'wheel', lime: 'wheel' };
const asCooked = new Map<string, HeroSpec>();
/** The hero as it is made for this pick: as it was for a dish the user called finished (but for `locked`), else as a cook would (`now`). */
export function specOf(pick: Pick<HeroPick, 'id' | 'variant' | 'kept'>): HeroSpec {
  const hero = heroById(pick.id);
  const how = pick.kept ? 'locked' : 'now';
  if ((pick.kept || !hero.sweet) && !hero.slots.some((s) => s[how])) return hero;
  const key = `${pick.id} ${pick.variant} ${how}`;
  let spec = asCooked.get(key);
  if (!spec) {
    const slots = hero.slots.flatMap((slot) => {
      if (slot.in?.[pick.variant] || (pick.kept && !slot.locked)) return [slot];
      const { not, off, offIn, ...now } = slot[how] ?? {};
      if (not?.includes(pick.variant)) return [slot];
      if (off || offIn?.includes(pick.variant)) return [];
      const made: HeroSlot = { ...slot, ...now };
      return [made.fill === 'heap' && hero.sweet && !pick.kept ? { ...made, cut: { ...SLICED, ...made.cut } } : made];
    });
    asCooked.set(key, (spec = { ...hero, slots }));
  }
  return spec;
}

/** Whether it comes as a sweet dish. */
export function heroSweet(hero: HeroSpec, fills: Record<string, string[]>): boolean {
  return hero.sweet === 'either' ? !fills.filling && !fills.savoury : !!hero.sweet;
}

/** What goes where, or undefined when the table cannot be this dish. */
export function assignHero(hero: HeroSpec, ids: string[], course?: string): Omit<HeroPick, 'id' | 'variant'> | undefined {
  const fills: Record<string, string[]> = {};
  const used = new Set<string>();
  // (A dessert may be made with a vegetable as a jam, an ice or in its batter: `sweet` and `holds`.)
  const dessert = course === undefined || course === 'dessert';
  const takesHere = (slot: HeroSlot) => (dessert && slot.sweet ? [...slotTakes(slot), ...Object.keys(slot.sweet)] : slotTakes(slot));
  // The slots it cannot be without first, then the rest, each in the asset list's order.
  const order = [...hero.slots.filter((s) => s.need), ...hero.slots.filter((s) => !s.need)];
  for (const slot of order) {
    if (slot.again) continue;
    const list = takesHere(slot).filter((id) => ids.includes(id) && !used.has(id)).slice(0, slot.max ?? 1);
    if (!list.length) {
      if (slot.need) return undefined;
      continue;
    }
    fills[slot.name] = list;
    for (const id of list) used.add(id);
  }
  for (const slot of hero.slots) {
    if (!slot.again) continue;
    const all = slotTakes(slot).filter((id) => ids.includes(id));
    const list = [...all.filter((id) => !used.has(id)), ...all.filter((id) => used.has(id))].slice(0, slot.max ?? 1);
    if (!list.length) {
      if (slot.need) return undefined;
      continue;
    }
    fills[slot.name] = list;
    for (const id of list) used.add(id);
  }
  const carrier = hero.carrier?.split(' ') ?? [];
  if (!HERO_CARRIER_SHELLS && carrier.length && !ids.some((id) => carrier.includes(id))) return undefined;
  const held = dessert ? ids.filter((id) => (!used.has(id) && hero.holds?.[id]) || hero.slots.some((s) => s.sweet?.[id] && fills[s.name]?.includes(id))) : [];
  if (Object.keys(fills).length + held.filter((id) => !used.has(id)).length < (hero.min ?? 1)) return undefined;
  // (`also` keeps a hero for the tables that suit it best; one that can hold this vegetable is rare enough.)
  if (hero.also && !held.length && !hero.also(ids, course)) return undefined;
  const sweet = heroSweet(hero, fills);
  if (hero.sweet === 'either' && course === 'dessert' && !sweet) return undefined;
  const tints: string[] = [];
  const sides: string[] = [];
  for (const id of ids) {
    if (used.has(id)) continue;
    if (held.includes(id) || carrier.includes(id) || SUBTLE.includes(id) || (sweet && BAKED_IN.includes(id))) tints.push(id);
    else sides.push(id);
  }
  // A dessert takes a fruit beside it, never a vegetable or a meat; nothing takes two sides.
  if (sides.length > 1 || (sweet && sides.some((id) => !FRUIT.includes(id)))) return undefined;
  return { fills, tints, sides };
}

/** The vegetables a sweet dish is made with, none of them a piece. */
export function heldIn(hero: HeroSpec, pick: Pick<HeroPick, 'fills' | 'tints'>): string[] {
  return [...hero.slots.flatMap((s) => (pick.fills[s.name] ?? []).filter((id) => s.sweet?.[id])), ...pick.tints.filter((id) => hero.holds?.[id])];
}

/** The first group's own order (asset list, 0.2), most specific first; the broad ones come after the rest. */
const FIRST: HeroId[] = ['eggs-benedict', 'burger', 'burrito-cut', 'taco', 'wrap', 'pizza', 'sushi-roll', 'ramen', 'dumplings', 'quiche-pie', 'shakshuka', 'stuffed-vegetable', 'sundae', 'parfait', 'croissant', 'waffle', 'pancake-stack', 'muffin', 'cake-slice', 'fruit-tart', 'baked-fruit'];
const BROAD: HeroId[] = ['sandwich', 'omelette', 'grain-bowl', 'loaded-potato', 'caprese-stack', 'fruit-cheese-board', 'kebab', 'salad-bowl', 'soup-bread', 'traybake', 'chilled-soup'];

/**
 * Where a hero stands in line. Two named stars first (0.6), then 0.2's order; the later one-star
 * heroes stand before 0.2's broad ones (a sandwich takes 607 tables), the rarer first, then by
 * group and by id.
 */
const RANKED: HeroSpec[] = (() => {
  const place = (h: HeroSpec): [number, number] => {
    if (h.stars === 2) return [0, h.group];
    if (FIRST.includes(h.id)) return [1, FIRST.indexOf(h.id)];
    if (BROAD.includes(h.id)) return [3, BROAD.indexOf(h.id)];
    return [2, h.tables];
  };
  return [...HEROES].sort((a, b) => {
    const [p, q] = [place(a), place(b)];
    return p[0] - q[0] || p[1] - q[1] || a.group - b.group || (a.id < b.id ? -1 : 1);
  });
})();

/** A number from text, the kitchen's own (pick.ts has the same). */
function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** The heroes this table can become for its course, the first choice first. Empty with the assets off. */
export function heroCandidates(ids: string[], course: string, taste: string): HeroLayoutId[] {
  if (!foodAssetsOn()) return [];
  const key = [...ids].sort().join(',');
  const front: HeroLayoutId[] = [];
  const back: HeroLayoutId[] = [];
  // (Desserts made with a vegetable: no one of them is the classic, so each table has its own order.)
  const made: HeroLayoutId[] = [];
  const asked = forcedHero();
  if (asked && (HERO_IDS as readonly string[]).includes(asked)) {
    const hero = HEROES.find((h) => h.id === asked);
    if (hero && !hero.dropped && assignHero(hero, ids)) return [`hero-${hero.id}`];
  }
  for (const hero of RANKED) {
    if (hero.dropped || !hero.courses.split(' ').includes(course)) continue;
    // (A snack follows its taste: never a cake for a savoury one.)
    const given = assignHero(hero, ids, course);
    if (!given) continue;
    const sweet = heroSweet(hero, given.fills);
    if (course === 'snack' && ((taste === 'Savoury' && sweet) || (taste === 'Sweet' && !sweet))) continue;
    if (course === 'dessert' && heldIn(hero, given).length) {
      made.push(`hero-${hero.id}`);
      continue;
    }
    const share = hero.share?.[course] ?? 1;
    (share >= 1 || hash(`${key}|${hero.id}`) % 1000 < share * 1000 ? front : back).push(`hero-${hero.id}`);
  }
  return [...front, ...back, ...made.sort((a, b) => hash(`${key}|${a}`) - hash(`${key}|${b}`))];
}

/**
 * A hero against the others when Wild is high: the more tables it can be, the less it is called on, or a traybake
 * (767 tables) was one dish in four.
 */
const rarity = (id: HeroLayoutId): number => 1 / heroById(id.slice(5)).tables ** UNHINGED_RARITY;
const UNHINGED_RARITY = 0.75;

/** These in an order of their own for `key`, the rarer sooner (weighted, without putting back). */
function shuffled(list: HeroLayoutId[], key: string): HeroLayoutId[] {
  const at = (id: HeroLayoutId) => Math.log((hash(`${key}|${id}`) % 99991 + 1) / 99992) / rarity(id);
  return [...list].sort((a, b) => at(b) - at(a));
}


/** How many variants a hero has for this table. */
function variantsOf(id: HeroId, ids: string[]): string[] {
  const hero = heroById(id);
  const given = assignHero(hero, ids)!;
  const there = (what: string) => what.split(' ').some((w) => !!given.fills[w]?.length || ids.includes(w));
  const kept = hero.only && (Object.entries(hero.only).find(([what]) => what && there(what))?.[1] ?? hero.only['']);
  const all = kept ?? Array.from({ length: hero.variants }, (_, i) => `v${String(i + 1).padStart(2, '0')}`);
  return hero.keptOnly && !isKeptTable(id, ids) ? all.filter((v) => !hero.keptOnly!.includes(v)) : all;
}

/**
 * Unhinged's hero (the first press): one of the table's others, never its first. A table that can only be one dish is
 * that dish made another way (`step`): a real dish rather than a plain plate. Undefined when there is no other way. A
 * hero held back by its `share` gives way to the next, or to the first made another way (`step`) when there is none.
 */
export function wildHero(heroes: HeroLayoutId[], ids: string[], course: string, taste: string): { id: HeroId; step: number } | undefined {
  const table = [...ids].sort().join(',');
  const [other, next] = shuffled(heroes.slice(1), `${table}|${course}|${taste}`).map((id) => id.slice(5) as HeroId);
  if (!heroes.length) return undefined;
  const first = heroes[0].slice(5) as HeroId;
  if (!other) return variantsOf(first, ids).length > 1 ? { id: first, step: 1 } : undefined;
  const often = heroById(other).share?.[course] ?? 1;
  if (often < 1 && hash(`${table}|wild ${other}`) % 1000 >= often * 1000) {
    if (next) return { id: next, step: 0 };
    if (variantsOf(first, ids).length > 1) return { id: first, step: 1 };
  }
  return { id: other, step: 0 };
}

/**
 * Cook again (the assets on): every hero this table can be, one after the other, then each again in its next variant,
 * and so on. `opened` is what the first press gave, left out of the list; `wild` gives the heroes Unhinged's order.
 */
export function heroMenu(ids: string[], course: string, taste: string, wild: boolean, opened?: HeroPick): { id: HeroId; step: number }[] {
  const ranked = heroCandidates(ids, course, taste);
  const key = `${[...ids].sort().join(',')}|${course}|${taste}`;
  const order = (wild ? [...shuffled(ranked.slice(1), key), ...ranked.slice(0, 1)] : ranked).map((id) => id.slice(5) as HeroId);
  // (The one just served waits for its next variant until the others have been.)
  if (opened && order.includes(opened.id)) order.push(...order.splice(order.indexOf(opened.id), 1));
  const counts = order.map((id) => variantsOf(id, ids).length);
  const menu: { id: HeroId; step: number }[] = [];
  for (let step = 0; step < Math.max(0, ...counts); step++)
    order.forEach((id, i) => {
      if (step < counts[i] && !(id === opened?.id && pickHero(id, ids, course, taste, step).variant === opened.variant)) menu.push({ id, step });
    });
  return menu;
}

/** World dishes that are a hero (asset list, 0.5): they keep their name and take its shell. */
const WORLD_HEROES: Record<string, HeroId> = {
  'shakshouka': 'shakshuka', 'turkish-menemen': 'shakshuka', 'croque-monsieur': 'croque-monsieur', 'quiche-lorraine': 'quiche-pie',
  'banh-mi-op-la': 'sandwich', 'okonomiyaki': 'rosti-egg', 'chicken-biryani': 'biryani', 'bibimbap': 'bibimbap',
  'kimchi-bokkeumbap': 'fried-rice', 'yangzhou-fried-rice': 'fried-rice', 'egg-fried-rice': 'fried-rice', 'thai-khao-pad': 'fried-rice',
  'filipino-sinangag': 'fried-rice', 'mexican-guacamole': 'guacamole-chips', 'steak-fajitas': 'fajitas', 'italian-caprese': 'caprese-stack',
  'bruschetta-pomodoro': 'bruschetta', 'garlic-bread': 'garlic-bread', 'sicilian-arancini': 'arancini', 'panna-cotta': 'panna-cotta',
  'steak-frites': 'steak-frites', 'tarte-tatin': 'fruit-tart', 'apple-galette-normande': 'fruit-tart', 'tarte-au-citron': 'fruit-tart',
  'tarte-bourdaloue': 'fruit-tart', 'chilled-blueberry-tart': 'fruit-tart', 'strawberry-tart': 'fruit-tart', 'peach-tart': 'fruit-tart',
  'crepes-suzette': 'crepes', 'creme-brulee': 'creme-brulee', 'pain-perdu': 'french-toast', 'grape-cheese-board': 'fruit-cheese-board',
  'florentine-omelette': 'omelette', 'french-mushroom-omelette': 'omelette', 'tortilla-espanola': 'omelette', 'broccoli-masala-omelette': 'omelette',
  'basque-cheesecake': 'cake-slice', 'blueberry-lemon-cake': 'cake-slice', 'valencian-paella': 'paella', 'greek-spanakopita': 'spanakopita',
  'hawaiian-salmon-poke': 'poke-bowl', 'polish-golabki': 'cabbage-rolls', 'swiss-fondue': 'cheese-fondue', 'british-apple-crumble': 'crumble',
  'mushroom-toast': 'mushroom-toast', 'caesar-salad': 'salad-bowl', 'chicken-caesar-salad': 'salad-bowl', 'blueberry-pancakes': 'pancake-stack',
  'peach-pancakes': 'pancake-stack', 'apple-pancakes': 'pancake-stack', 'avocado-egg-toast': 'avocado-toast',
  'salmon-avocado-toast': 'avocado-toast', 'roasted-broccoli-lemon': 'charred-broccoli', 'indian-rice-kheer': 'rice-pudding', 'roz-bel-laban': 'rice-pudding',
  'turkish-sutlac': 'rice-pudding', 'shish-taouk': 'kebab', 'chicken-yakitori': 'kebab', 'steak-mushroom-skewer': 'kebab',
  'joojeh-kabab': 'kebab', 'salmon-grape-skewer': 'kebab', 'grape-yogurt-bowl': 'granola-bowl',
  'watermelon-gazpacho': 'chilled-soup', 'peach-melba': 'sundae', 'key-lime-pie': 'fruit-tart',
};

/** The hero a world dish is served as, when the table fills it; undefined with the assets off. */
export function worldHero(world: string, ids: string[], choices: { course: string }): HeroId | undefined {
  const id = foodAssetsOn() ? WORLD_HEROES[world] : undefined;
  const hero = id && HEROES.find((h) => h.id === id);
  return hero && !hero.dropped && hero.courses.split(' ').includes(choices.course.toLowerCase()) && assignHero(hero, ids) ? id : undefined;
}

export function isHeroLayout(id: LayoutId | undefined): id is HeroLayoutId {
  return !!id && id.startsWith('hero-');
}

/** This cook's hero: what fills it and which variant, from the table, the course and the taste alone; `step` is how many variants on (Cook again). */
export function pickHero(id: HeroId, ids: string[], course: string, taste: string, step = 0): HeroPick {
  const given = assignHero(heroById(id), ids)!;
  const list = variantsOf(id, ids);
  const asked = forcedVariant();
  const variant = asked && list.includes(asked) ? asked : list[(hash(`${[...ids].sort().join(',')}|${course}|${taste}|${id}`) % list.length + step) % list.length];
  const kept = isKeptTable(id, ids);
  if (!kept || heroById(id).slots.some((s) => s.locked)) {
    // (What only goes with the dish is a pile beside it, as what no slot takes is; a bed of rice stays where it is.)
    const hero = specOf({ id, variant, kept });
    const aside = (ids: string[]) => given.sides.push(...ids.filter((one) => !given.sides.includes(one)));
    for (const slot of hero.slots) {
      const all = given.fills[slot.name];
      if (!slot.pile || !all) continue;
      // (Several fruits may colour a shell: the first is the one laid beside it.)
      if (slot.fill === 'tint') {
        aside(all.filter((one) => !slot.sweet?.[one]).slice(0, 1));
        continue;
      }
      const out = all.filter((one) => slotPart(slot, one) && (slot.pile === true || (slot.pile as string).split(' ').includes(one)));
      aside(out);
      const left = all.filter((one) => !out.includes(one));
      if (left.length) given.fills[slot.name] = left;
      else delete given.fills[slot.name];
    }
    // (A slot this variant leaves out may have held the only piece of something: that is not lost, it lies beside.)
    const there = new Set([...given.tints, ...given.sides, ...hero.slots.flatMap((s) => given.fills[s.name] ?? [])]);
    for (const slot of heroById(id).slots) if (!hero.slots.some((s) => s.name === slot.name)) aside((given.fills[slot.name] ?? []).filter((one) => !there.has(one)));
  }
  return { id, variant, kept, ...given };
}

// ---------- The cuts ----------

/** The cut an ingredient takes for each way of filling a slot. */
const CUTS: Record<'lay' | 'heap' | 'fan' | 'leaves', Record<string, string>> = {
  lay: {
    steak: 'steak', salmon: 'fillet', chicken: 'slice', mushroom: 'half', eggs: 'egg', tomato: 'wheel', onion: 'ring', pepper: 'strip', avocado: 'slice', cheese: 'slice',
    romaine: 'leaf', spinach: 'leaf', cabbage: 'leaf', broccoli: 'half', potato: 'wedge', garlic: 'chip', apple: 'slice', pear: 'slice', peach: 'slice', strawberry: 'half',
    orange: 'wheel', lemon: 'wheel', lime: 'wheel', watermelon: 'wedge', grapes: 'berry', blueberries: 'berry', butter: 'cube', baguette: 'toast', milk: 'whip:cream', rice: 'grain', sauce: 'dice',
  },
  heap: {
    steak: 'chunk', salmon: 'flakes', chicken: 'torn', mushroom: 'slice', eggs: 'half', tomato: 'dice', onion: 'ring', pepper: 'strip', avocado: 'guac', cheese: 'grated',
    romaine: 'leaf', spinach: 'leaf', cabbage: 'leaf', broccoli: 'half', potato: 'dice', garlic: 'chip', apple: 'wedge', pear: 'slice', peach: 'wedge', strawberry: 'half',
    orange: 'wedge', lemon: 'wedge', lime: 'wedge', watermelon: 'dice', grapes: 'berry', blueberries: 'berry', butter: 'crumble', baguette: 'dice', milk: 'whip:cream', rice: 'grain', sauce: 'dice',
  },
  fan: {
    steak: 'steak', salmon: 'slice', chicken: 'slice', mushroom: 'slice', eggs: 'half', tomato: 'wheel', onion: 'ring', pepper: 'strip', avocado: 'slice', cheese: 'slice',
    romaine: 'leaf', spinach: 'leaf', cabbage: 'leaf', broccoli: 'half', potato: 'wheel', garlic: 'chip', apple: 'slice', pear: 'slice', peach: 'slice', strawberry: 'half',
    orange: 'wheel', lemon: 'wheel', lime: 'wheel', watermelon: 'slice', grapes: 'berry', blueberries: 'berry', butter: 'cube', baguette: 'toast', milk: 'whip:cream', rice: 'grain', sauce: 'dice',
  },
  leaves: { romaine: 'leaf', spinach: 'leaf', cabbage: 'leaf' },
};

/** Whether a slot is a mixed filling of small pieces. */
export const small = (slot: HeroSlot): boolean => !!(slot.mass || slot.strew || slot.into || slot.join);

/** The part (`ingredient:form`) an ingredient is in a slot; undefined for a tint or a bed of rice. */
export function slotPart(slot: HeroSlot, id: string): string | undefined {
  const fill = slot.fill ?? 'lay';
  if (fill === 'tint' || fill === 'rice' || slot.cut?.[id] === 'tint' || slot.sweet?.[id]) return undefined;
  if (small(slot) || slot.cut?.[id] === 'mass') return `${id}:${bitForm(id, slot.cut)}`;
  const cut = slot.cut?.[id] ?? (CUTS[fill === 'ring' || fill === 'row' ? 'fan' : fill][id] ?? CUTS.lay[id] ?? 'dice');
  return cut.includes(':') ? cut : `${id}:${cut}`;
}

/** The fruit that takes a thread of honey over its pile; everything else takes a herb alone. */
const HONEYED = ['apple', 'pear', 'peach', 'orange', 'strawberry', 'watermelon', 'grapes', 'blueberries'];

/** The cut a leftover is heaped in, where its small piece in a filling would not read by itself. */
const PILED: Record<string, string> = { cabbage: 'tuft', romaine: 'tuft', spinach: 'tuft', apple: 'sticks', pear: 'sticks', peach: 'heaped', strawberry: 'heaped', orange: 'heaped', watermelon: 'heaped' };

/** What a leftover is beside the hero. */
export interface SidePile {
  /** The ingredient and its cut. */
  part: string;
  honey: boolean;
}

/**
 * What no slot takes, beside the hero: always one neat, small pile, dressed with a herb (and a fruit with a
 * thread of honey), as the shredded cabbage beside a kebab is; never loose slices or wedges laid out for
 * garnish (the user, 2026-12-23). A lemon or a lime is squeezed over instead, and leaves no piece.
 */
export function sidePile(id: string): SidePile | undefined {
  if (id === 'lemon' || id === 'lime') return undefined;
  return { part: `${id}:${PILED[id] ?? bitForm(id)}`, honey: HONEYED.includes(id) };
}

/** The colour an ingredient gives a glaze, a sauce, a scoop or a drink. */
export const TINT: Record<string, FamilyId> = {
  strawberry: 'berry-sauce', blueberries: 'drink-purple', apple: 'drink-gold', pear: 'drink-pale', peach: 'drink-orange', orange: 'drink-orange', grapes: 'drink-purple', lemon: 'lemon-flesh', lime: 'drink-green',
  watermelon: 'drink-pink', tomato: 'tomato-sauce', pepper: 'drink-orange', butter: 'brown-butter', milk: 'cream', cheese: 'cheese-sauce', garlic: 'cream-sauce', eggs: 'custard', spinach: 'green-gravy', broccoli: 'green-gravy',
  avocado: 'avocado-flesh', cabbage: 'cabbage-flesh', romaine: 'green-gravy', potato: 'soup-potato', onion: 'onion-flesh', mushroom: 'jus', steak: 'jus', chicken: 'jus', salmon: 'salmon', rice: 'cooked-rice', baguette: 'crumb', sauce: 'chili-oil',
};

/** The colour an ingredient gives a filling seen in section (a burrito's, a pie's): solid food, not a sauce. */
export const SOLID: Record<string, FamilyId> = {
  steak: 'bone-roast', chicken: 'roast-chicken', salmon: 'cooked-salmon', eggs: 'custard', mushroom: 'cooked-mushroom', potato: 'mash', avocado: 'avocado-flesh', spinach: 'green-gravy', romaine: 'romaine', cabbage: 'cabbage-flesh',
  broccoli: 'green', cheese: 'cheese', rice: 'cooked-rice', tomato: 'tomato-sauce', pepper: 'pepper-flesh', onion: 'onion-flesh', garlic: 'garlic-roast', apple: 'apple-flesh', pear: 'pear-flesh', peach: 'peach-flesh', strawberry: 'berry-jam',
  blueberries: 'drink-purple', orange: 'orange-flesh', lemon: 'lemon-flesh', lime: 'lime-flesh', grapes: 'grape-flesh', watermelon: 'melon', milk: 'cream', butter: 'custard', baguette: 'crumb',
};

/** The clear, bright colour of an ice, a smoothie or a sugar shell made with a fruit. */
export const BRIGHT: Record<string, FamilyId> = {
  strawberry: 'drink-pink', blueberries: 'drink-purple', apple: 'drink-green', pear: 'drink-pale', peach: 'drink-orange', orange: 'drink-orange', grapes: 'drink-purple', lemon: 'lemon-flesh', lime: 'drink-green', watermelon: 'drink-pink',
  milk: 'cream', butter: 'caramel', cheese: 'cream', tomato: 'drink-red', eggs: 'custard', rice: 'cream',
};
