import { composedDish } from '../../dishes/compose/build';
import { withFamilies } from '../../dishes/compose/families';
import { menuWords } from '../../dishes/compose/menu';
import { cookSeed, pickDish } from '../../dishes/compose/pick';
import { loadHero } from '../../dishes/assets/foodAssets';
import type { Dish } from '../../dishes/dishes';
import type { CookChoices } from '../panel';
import type { Order } from './orders';
import { SLICE_MS, type Pace } from './pace';

/**
 * From a table, the choices and a Cook press to the dish on its plate, made right here (in a cook's own lane,
 * or on the page where there are none), a slice at a time: planned, its pieces built and settled, then `make`
 * puts it together. `slice`: how long its longest piece of work may run before it is set aside for a moment.
 */
export async function plateHere<T>(ids: string[], choices: CookChoices, attempt: number, make: (dish: Dish) => T, pace: Pace, slice = SLICE_MS): Promise<{ dish: Dish; made: T }> {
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
      // (On the page it has its name and its line from the menu.)
      const { name, line } = menuWords(idea, choices.wild);
      const dish = { ...composedDish(idea), title: name, description: line };
      if (dish.prebuild) {
        const steps = dish.prebuild(slice);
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

/** What an order's dish will be called, without making it. */
export const titleHere = ({ ids, choices, attempt }: Order): string => menuWords(pickDish(ids, choices, cookSeed(ids, choices, attempt), { attempt }), choices.wild).name;
