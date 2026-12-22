import { FamilyNeeded, familiesAsked, foodAssetsOn, loadFamilies } from '../assets/foodAssets';
import type { DishIdea } from '../catalog';
import { dishLooks } from './build';
import { GARNISH_KINDS } from './components';
import { heroFamilies } from './heroBuild';

/**
 * The Blender food families a picked dish uses, so only their files are read before it is built
 * (`loadFamilies`). Its parts are the ones it paints: `dishLooks` asks for each part's entry in the
 * manifest. The rest is what the builder adds by itself: herbs, garnish, a poured sauce, painted glass.
 *
 * A hero's own file is read first (its variant says which slots it has). A family left out here would
 * not change the dish: the builder stops for it (`FamilyNeeded`), and it is read and built again.
 */
export function dishFamilies(idea: DishIdea): Set<string> {
  let roles: string[] = [];
  const families = familiesAsked(() => (roles = dishLooks(idea).map((look) => look.role)));
  if (roles.includes('herb')) families.add('herb-garnish');
  if (roles.includes('fleck')) families.add('garnish-fleck');
  if (idea.hero) for (const id of heroFamilies(idea)) families.add(id);
  else {
    if (idea.components?.some((c) => GARNISH_KINDS.includes(c.kind))) families.add('garnish-micro');
    if (idea.ware === 'glass') families.add('glass-paint');
    if (idea.world?.id === 'strawberry-pancakes') families.add('sauce-pour');
  }
  return families;
}

/**
 * Build a picked dish once its families are read (every dish the kitchen cooks goes through here), so the
 * same table, choices and seed give the same dish whatever was read before. `stop` throws when the dish is
 * no longer wanted.
 */
export async function withFamilies<T>(idea: DishIdea, build: () => T | Promise<T>, stop: () => void = () => undefined): Promise<T> {
  if (!foodAssetsOn()) return build();
  await loadFamilies(dishFamilies(idea));
  stop();
  for (;;) {
    try {
      return await build();
    } catch (error) {
      // (It asked for a family nobody named: read it too and start again, never with a coded piece in its place.)
      if (!(error instanceof FamilyNeeded)) throw error;
      await loadFamilies([error.family]);
      stop();
    }
  }
}
