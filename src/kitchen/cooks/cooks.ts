import type { Dish } from '../../dishes/dishes';
import { foodAssetsOn, forcedHero, forcedVariant } from '../../dishes/assets/foodAssets';
import type { FromCook, Order, Served, ToCook } from './orders';
import { unpack } from './parcel';

/**
 * The cooks, as the page sees them: one for the kitchen (Cook, and the dish built ahead) and one for the
 * endless room, each in a lane of its own beside the page (cook.worker.ts). They are only taken on once
 * there is something to make.
 *
 * Where a browser has no such lanes, or one breaks, `ask` says so and the page makes the dish itself, a
 * slice at a time, as it always did (plate.ts).
 */
export type Lane = 'kitchen' | 'room';

export interface Asked {
  /** The dish; null when no cook could make it. */
  dish: Promise<Dish | null>;
  /** Not wanted after all. */
  drop(): void;
}

interface Cook {
  worker: Worker;
  /** Seconds since it last said anything, while it has something to do; seconds without anything to do. */
  silent: number;
  idle: number;
  orders: Map<number, { lane: Lane; done: (served: Served | null) => void }>;
  /** Questions about a name, waiting for their answer. */
  titles: Map<number, (title: string | null) => void>;
}

/** (For the checks: `?cooks=0` makes the page do its own cooking.) */
const wanted = () => typeof Worker === 'function' && !/[?&#]cooks=0\b/.test(location.search + location.hash);
const cooks: Cook[] = [];
let broken = false;
let count = 0;

/** How many work side by side. (One, where there are few cores or little memory: the page itself comes first.) */
export function lanes(): number {
  if (broken || !wanted()) return 0;
  const { hardwareConcurrency = 4, deviceMemory = 8 } = navigator as { hardwareConcurrency?: number; deviceMemory?: number };
  return hardwareConcurrency >= 4 && deviceMemory > 2 ? 2 : 1;
}

function hire(): Cook | null {
  try {
    const worker = new Worker(new URL('./cook.worker.ts', import.meta.url), { type: 'module', name: 'forage-cook' });
    const cook: Cook = { worker, orders: new Map(), titles: new Map(), silent: 0, idle: 0 };
    const say = (message: ToCook) => worker.postMessage(message);
    const { forageFood: food, forageHeroes: heroes } = window as { forageFood?: string; forageHeroes?: string };
    say({ say: 'house', house: { base: document.baseURI, food, heroes, assets: foodAssetsOn(), variant: Number(forcedVariant()?.slice(1)) || undefined, hero: forcedHero() } });
    worker.onmessage = ({ data }: MessageEvent<FromCook>) => {
      cook.silent = 0;
      if (data.say === 'here') return;
      if (data.say === 'title') {
        cook.titles.get(data.id)?.(data.title);
        return void cook.titles.delete(data.id);
      }
      const order = cook.orders.get(data.id);
      cook.orders.delete(data.id);
      if (data.say === 'failed' && data.why !== 'dropped') console.warn('A cook could not make it:', data.why);
      order?.done(data.say === 'served' ? data.served : null);
    };
    worker.onerror = (event) => {
      event.preventDefault();
      closeKitchen(event.message);
    };
    cooks.push(cook);
    watch();
    return cook;
  } catch (error) {
    closeKitchen(error);
    return null;
  }
}

/** One never started, fell over or went quiet: from here on the page cooks for itself, what was ordered too. */
function closeKitchen(why: unknown): void {
  console.warn('No cooks here, the page makes its dishes itself:', why ?? '');
  broken = true;
  for (const { worker, orders, titles } of cooks.splice(0)) {
    worker.terminate();
    for (const { done } of orders.values()) done(null);
    for (const answer of titles.values()) answer(null);
    orders.clear();
    titles.clear();
  }
}

/** A phone short of memory can take one away without a word. (Counted, not timed: a page put away for a while stops counting too.) */
const QUIET = 20;
/** The room's cook goes home when there has been nothing to make for this long (seconds); the kitchen's stays. */
const HOME = 60;
let watching = 0;
function watch(): void {
  if (watching) return;
  watching = window.setInterval(() => {
    for (const cook of [...cooks]) {
      cook.silent = cook.orders.size ? cook.silent + 1 : 0;
      cook.idle = cook.orders.size ? 0 : cook.idle + 1;
      if (cook.idle < HOME || cook === cooks[0]) continue;
      cook.worker.terminate();
      cooks.splice(cooks.indexOf(cook), 1);
    }
    if (cooks.some(({ silent }) => silent > QUIET)) closeKitchen('one went quiet');
    if (broken) window.clearInterval(watching);
  }, 1000);
}

/** The cook for this lane: the kitchen's is the first; the room's the second, or whoever has less to do. */
function cookFor(lane: Lane): Cook | null {
  const many = lanes();
  if (!many) return null;
  if (lane === 'kitchen') return cooks[0] ?? hire();
  const free = cooks.find((cook) => !cook.orders.size);
  if (free) return free;
  if (cooks.length < many) return hire();
  return cooks.reduce((a, b) => (b.orders.size < a.orders.size ? b : a));
}

/** Ask a cook for a dish. Null: there are none, make it yourself. */
export function ask(order: Order, lane: Lane): Asked | null {
  const cook = cookFor(lane);
  if (!cook) return null;
  const id = ++count;
  const dish = new Promise<Served | null>((done) => cook.orders.set(id, { lane, done })).then((served): Dish | null => {
    if (!served) return null;
    const { dish: plain, parcel } = served;
    return { ...plain, entry: { ...plain.entry, form: () => unpack(parcel) } };
  });
  cook.worker.postMessage({ say: 'order', id, order } satisfies ToCook);
  return {
    dish,
    drop() {
      const waiting = cook.orders.get(id);
      if (!waiting) return;
      cook.orders.delete(id);
      cook.worker.postMessage({ say: 'drop', id } satisfies ToCook);
      waiting.done(null);
    },
  };
}

/** Get the kitchen's cook in and let it fetch the food files every dish shares, so the first Cook waits for nothing. */
export function warmCooks(): boolean {
  const cook = cookFor('kitchen');
  cook?.worker.postMessage({ say: 'warm' } satisfies ToCook);
  return !!cook;
}

/** What a dish will be called, without making it. */
export async function titleOf(order: Order): Promise<string> {
  const cook = cookFor('kitchen');
  const title =
    cook &&
    (await new Promise<string | null>((answer) => {
      const id = ++count;
      cook.titles.set(id, answer);
      cook.worker.postMessage({ say: 'title', id, order } satisfies ToCook);
    }));
  return title ?? (await import('./plateHere')).titleHere(order);
}
