/**
 * R12 part 2: one size table in centimetres for every ingredient and cut, read from
 * `docs/forage-specs/real-world-sizes.json` (the source of truth; its README says to size BODY,
 * elementInfo and the pantry forms from it). `BODY` and `elementInfo` read it, and every element is
 * built at its true length (`trueLength`), so a cut is the size it is in a kitchen. The plan then caps a
 * topping against its hero and its ware (`capTopping`).
 */
import table from '../../../docs/forage-specs/real-world-sizes.json';

export interface TrueSize {
  /** Longest side seen from above (cm). */
  l: number;
  /** Shorter side seen from above (cm). */
  w: number;
  /** Height (cm). */
  h: number;
}

interface Row {
  id: string;
  body_cm?: { r: number; h: number; long?: number };
  forms: { form: string; true_cm: { l_cm?: number; w_cm?: number; h_cm?: number; d_cm?: number } }[];
}

const rows = (table as unknown as { ingredients: Row[] }).ingredients;

/** Every `ingredient:form` the table gives, in centimetres. */
export const TRUE_SIZE: Record<string, TrueSize> = {};
for (const row of rows)
  for (const { form, true_cm: t } of row.forms) {
    const l = t.l_cm ?? t.d_cm;
    if (l === undefined) continue;
    TRUE_SIZE[`${row.id}:${form}`] = { l, w: t.w_cm ?? t.d_cm ?? l, h: t.h_cm ?? t.d_cm ?? l };
  }
// Cuts the table leaves out, sized the same way (a wedge from a whole of that size).
// (R12 part 2, the reviewer: an orange wedge is about 4 cm long and 2 cm wide, never the whole orange.)
Object.assign(TRUE_SIZE, {
  'orange:wedge': { l: 4.5, w: 2.4, h: 2.4 },
  'lemon:half': { l: 5.5, w: 2.8, h: 5.5 },
  'strawberry:half': { l: 3.2, w: 2.5, h: 1.7 },
});
// (R12 part 2d: steak cubes in a stew or a stir-fry are 2 to 2.5 cm, as the reviewer measured them;
// the table's 2.8 cm read as dark blocks bigger than anything else in the bowl. Within 15% of the table.)
TRUE_SIZE['steak:cube'] = { l: 2.45, w: 2.45, h: 2.45 };
// (And a potato chunk is about 2.5 cm, a clean rounded cube.)
TRUE_SIZE['potato:cube'] = { l: 2.45, w: 2.45, h: 2.45 };

/** The table's bodies (radius across, half height, half length), for BODY. */
export const TRUE_BODY: Record<string, { r: number; h: number; long?: number }> = Object.fromEntries(rows.filter((r) => r.body_cm).map((r) => [r.id, r.body_cm!]));

/**
 * Forms whose element is not the cut the table measures (a whole fruit drawn as a stand-in, a rice
 * mound, a built dish such as an omelette or a cheesecake, whose size the layout sets), left as built.
 */
const AS_BUILT = new Set(['rice:bowl-mound', 'rice:grain', 'baguette:loaf', 'eggs:whole-shell', 'eggs:omelette', 'butter:stick', 'milk:glass', 'sauce:pool', 'garlic:bulb', 'cheese:cake', 'potato:mash', 'milk:mash', 'milk:pancake', 'broccoli:whole', 'cabbage:whole', 'watermelon:whole', 'orange:whole', 'peach:whole', 'onion:whole', 'mushroom:whole', 'strawberry:whole', 'lemon:whole', 'avocado:whole', 'avocado:smash', 'salmon:skewer', 'steak:skewer', 'chicken:skewer', 'cabbage:roll']);

/** The true length (cm, the longest side seen from above) an element is built to, or undefined to leave it. */
export function trueLength(ingredient: string, form: string): number | undefined {
  const key = `${ingredient}:${form}`;
  return AS_BUILT.has(key) ? undefined : TRUE_SIZE[key]?.l;
}

/** The true size of a cut, or undefined. */
export function trueSize(ingredient: string, form: string): TrueSize | undefined {
  const key = `${ingredient}:${form}`;
  return AS_BUILT.has(key) ? undefined : TRUE_SIZE[key];
}

/**
 * The caps on a topping (R12 part 2a), as the most its scale may be: never wider than 40% of the
 * hero's footprint, never wider than 30% of the ware's reach, never longer than the reach.
 */
export function capTopping(long: number, wide: number, heroLong: number, reach: number): number {
  return Math.min(1, (0.4 * heroLong) / Math.max(0.01, wide), (0.3 * reach) / Math.max(0.01, wide), reach / Math.max(0.01, long));
}
