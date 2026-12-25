import { composedDish } from '../dishes/compose/build';
import { withFamilies } from '../dishes/compose/families';
import { cookSeed, pickDish } from '../dishes/compose/pick';
import { loadHero } from '../dishes/assets/foodAssets';
import type { Dish } from '../dishes/dishes';
import type { CookChoices } from './panel';

/** How long each slice of a dish's build may run (ms): well inside a frame. */
export const SLICE_MS = 8;

/** How a build shares the page with everything else. */
export interface Pace {
  /** Wait for the next slice; says how long it may run (ms). */
  next: () => Promise<number>;
  /** Throws when the dish is no longer wanted. */
  stop: () => void;
}

/**
 * From a table, the choices and a Cook press to the dish on its plate, a slice at a time so nothing on the
 * page ever stops for it: planned, its pieces built and settled, then `make` puts it together. The kitchen's
 * Cook and the room of My dishes both plate this way, so a kept dish is the very dish that was cooked.
 */
export async function plateDish<T>(ids: string[], choices: CookChoices, attempt: number, make: (dish: Dish) => T, pace: Pace): Promise<{ dish: Dish; made: T }> {
  const seed = cookSeed(ids, choices, attempt);
  let budget = await pace.next();
  pace.stop();
  let idea = pickDish(ids, choices, seed, { attempt });
  // (A hero's own file, read when it is first cooked; without it the table is plated as before.)
  if (idea.hero && !(await loadHero(idea.hero.id))) idea = pickDish(ids, choices, seed, { attempt, heroes: false });
  // (The asset families it uses are read before it is built, so the same link always gives the same dish.)
  return withFamilies(
    idea,
    async () => {
      const dish = composedDish(idea);
      if (dish.prebuild) {
        const steps = dish.prebuild(SLICE_MS);
        for (let done = false; !done; ) {
          const end = performance.now() + budget;
          do done = !!steps.next().done;
          while (!done && performance.now() < end);
          budget = await pace.next();
          pace.stop();
        }
      }
      return { dish, made: make(dish) };
    },
    pace.stop,
  );
}
