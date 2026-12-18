/** The dishes of the Figma review boards (docs/forage-specs/golden/boards.json), for the tests. */
import type { FormBuilder, FormPiece } from '../../ingredients/forms/kit/piece';
import { seedFromId } from '../../ingredients/forms/kit/random';
import { registerFoodAssets, registerHero, setFoodAssets, setForcedHero } from '../assets/foodAssets';
import { FOOD_ASSETS } from '../assets/manifest';
import type { DishIdea } from '../catalog';
import { composedDish } from './build';
import { HERO_LAID, type Laid } from './heroBuild';
import { HEROES } from './heroList';
import { cookSeed, pickDish, type CookChoices } from './pick';

export interface BoardDish {
  cell: string;
  dish: string;
  table: string[];
  course: string;
  taste: string;
  hero: string | null;
  variant: number | null;
  status: string;
  may_change?: string;
}

type Read = (path: string) => Uint8Array;

/** Every GLB, read from disk by the test that asks. */
export async function loadAssets(read: Read): Promise<void> {
  const buffer = (file: string) => new Uint8Array(read(`public/assets/food/${file}`)).buffer;
  await registerFoodAssets(Object.fromEntries(FOOD_ASSETS.map(({ file }) => [file, buffer(file)])));
  for (const hero of HEROES) await registerHero(hero.id, buffer(`hero-${hero.id}.glb`));
}

export const boardDishes = (read: Read): BoardDish[] => JSON.parse(new TextDecoder().decode(read('docs/forage-specs/golden/boards.json')));

/** What a dish is painted with: each role's family, its skin, and whether it shines. */
export type Paint = Record<string, unknown>;

/** A dish as planned, built, and its pieces as laid. */
export function buildIdea(idea: DishIdea): { idea: DishIdea; parts: FormPiece[]; laid: Laid[]; paint: Paint } {
  const { entry } = composedDish(idea);
  const parts = (entry.form as FormBuilder)({ state: 'whole', seed: seedFromId(entry.spec.id) >>> 0 });
  const { skin, partSkins, glossy } = entry as { skin?: unknown; partSkins?: Record<string, unknown>; glossy?: string[] };
  const paint = Object.fromEntries((entry.spec.parts as string[]).map((text, i) => {
    const role = text.split('@')[0];
    return [role, [text, i === 0 ? skin : partSkins?.[role], glossy?.includes(role)]];
  }));
  return { idea, parts, laid: (idea.hero && HERO_LAID.get(idea.id)) || parts.map((p) => ({ what: p.role, pieces: [p] })), paint };
}

/** Cook a board's dish as its link does. */
export function cookBoard(d: BoardDish): ReturnType<typeof buildIdea> {
  setFoodAssets(true, d.variant ?? undefined);
  setForcedHero(d.hero ?? undefined);
  try {
    const choices: CookChoices = { course: d.course, taste: d.taste, wild: 0 };
    return buildIdea(pickDish(d.table, choices, cookSeed(d.table, choices, 0)));
  } finally {
    setForcedHero(undefined);
    setFoodAssets(true);
  }
}
