import type { Dish } from '../dishes/dishes';
import { ask, type Asked, type Lane } from './cooks/cooks';
import type { Pace } from './cooks/pace';
import type { CookChoices } from './panel';

/**
 * From a table, the choices and a Cook press to the dish on its plate. A cook makes it, in a lane of its own
 * beside the page (cooks/cooks.ts); then `make` puts it together here. The kitchen's Cook and the room of
 * My dishes both plate this way, so a kept dish is the very dish that was cooked.
 *
 * Without a cook the page makes it itself, a slice at a time so nothing on it ever stops for long.
 */
export async function plateDish<T>(ids: string[], choices: CookChoices, attempt: number, make: (dish: Dish) => T, pace: Pace, lane: Lane): Promise<{ dish: Dish; made: T }> {
  const asked = ask({ ids, choices, attempt }, lane);
  const dish = asked && (await unlessDropped(asked, pace));
  if (!dish) {
    const { plateHere } = await import('./cooks/plateHere');
    return plateHere(ids, choices, attempt, make, pace);
  }
  // (Setting its pieces on the plate is the page's own work: in a moment of its own.)
  await pace.next();
  pace.stop();
  return { dish, made: make(dish) };
}

/** Wait for a cook, but not a moment longer than the dish is wanted. */
function unlessDropped(asked: Asked, pace: Pace): Promise<Dish | null> {
  return new Promise((resolve, reject) => {
    const watch = window.setInterval(() => {
      try {
        pace.stop();
      } catch (error) {
        window.clearInterval(watch);
        reject(error);
        asked.drop();
      }
    }, 60);
    void asked.dish.then((dish) => {
      window.clearInterval(watch);
      resolve(dish);
    });
  });
}
