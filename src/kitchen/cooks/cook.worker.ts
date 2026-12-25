import { setFoodAssets, setForcedHero, prefetchFoodAssets } from '../../dishes/assets/foodAssets';
import type { Dish } from '../../dishes/dishes';
import type { FormPiece } from '../../ingredients/forms/kit/piece';
import { seedFromId } from '../../ingredients/forms/kit/random';
import { plateHere, titleHere } from './plateHere';
import type { FromCook, ToCook } from './orders';
import { pack } from './parcel';

/**
 * A cook: makes dishes in a lane of its own beside the page (a Web Worker), so nothing on the page ever
 * waits for one: a drag, the painted transition and the endless room keep their whole frame. It runs the
 * very same code the page would, so the same order gives the same dish, bit for bit.
 *
 * One dish at a time, in the order they were asked for. Between two slices it listens: an order that is
 * dropped is set aside at once.
 */
const page = self as unknown as { postMessage(message: FromCook, transfer?: Transferable[]): void; onmessage: ((event: MessageEvent<ToCook>) => void) | null };

/** How long it works before it listens again (ms). (Longer slices also waste less: see slices.ts.) */
const LISTEN_MS = 90;

const orders: (Extract<ToCook, { say: 'order' }> & { dropped?: boolean })[] = [];
let working = false;

/** A turn of its own for whatever the page has said meanwhile. */
const channel = new MessageChannel();
const waiting: (() => void)[] = [];
channel.port1.onmessage = () => waiting.shift()?.();
const listen = () =>
  new Promise<void>((resolve) => {
    waiting.push(resolve);
    channel.port2.postMessage(0);
  });

async function work(): Promise<void> {
  if (working) return;
  working = true;
  // (While it works it says so now and then, also while it waits for a file: silence means it is gone.)
  const here = setInterval(() => page.postMessage({ say: 'here' }), 1000);
  for (let next = orders[0]; next; next = orders[0]) {
    const { id, order } = next;
    const stop = () => {
      if (next.dropped) throw new Error('dropped');
    };
    const from = performance.now();
    try {
      stop();
      const { dish, made } = await plateHere(order.ids, order.choices, order.attempt, pieces, { next: () => listen().then(() => LISTEN_MS), stop }, LISTEN_MS);
      const { form: _, ...entry } = dish.entry;
      const { parcel, buffers } = pack(made);
      page.postMessage({ say: 'served', id, served: { dish: { title: dish.title, description: dish.description, entry }, parcel }, ms: performance.now() - from }, buffers);
    } catch (error) {
      page.postMessage({ say: 'failed', id, why: String((error as Error)?.message ?? error) });
    }
    orders.shift();
  }
  clearInterval(here);
  working = false;
}

/** Its pieces, asked for just as the page's own subject would (subject.ts: one member, by the entry's seed). */
function pieces({ entry }: Dish): FormPiece[] {
  if (typeof entry.form !== 'function') throw new Error('no form');
  return entry.form({ state: 'whole', seed: seedFromId(entry.spec.id) >>> 0 });
}

page.onmessage = ({ data }) => {
  if (data.say === 'house') {
    const { base, food, heroes, assets, variant, hero } = data.house;
    Object.assign(globalThis, { forageBase: base, forageFood: food, forageHeroes: heroes });
    setFoodAssets(assets, variant);
    setForcedHero(hero);
  } else if (data.say === 'warm') prefetchFoodAssets();
  else if (data.say === 'title') page.postMessage({ say: 'title', id: data.id, title: titleHere(data.order) });
  else if (data.say === 'order') {
    orders.push(data);
    void work();
  } else {
    const order = orders.find(({ id }) => id === data.id);
    if (order) order.dropped = true;
  }
};
page.postMessage({ say: 'here' });
