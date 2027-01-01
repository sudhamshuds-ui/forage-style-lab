import { dishKey, type KeptDish, type Shelf } from './keep';
import type { NotShared, SharedPlace } from './shared';

/**
 * Community: everyone's dishes, in the same endless room as your own (room/room.ts).
 *
 * The ones people share live in a small shared table (shared.ts). A starter set of our own fills
 * the room until there are enough of them, and is all there is when nobody answers.
 */
export interface CommunityDish extends KeptDish {
  /** Who cooked it. */
  by: string;
  /** One of your own. */
  yours?: boolean;
}

/** False in a private preview on claude.ai, which may not reach out: sharing is only acted out there. */
export const reaches = (host: string = location.hostname): boolean => !/(^|\.)(claude\.ai|claudeusercontent\.com|claude\.site)$/.test(host);

const starter = (name: string, table: string, course: string, taste: string, wild: number, attempt: number, by: string, room: string): CommunityDish => ({
  id: `forage-${name.toLowerCase().replace(/[^a-z]+/g, '-')}`,
  name,
  title: name,
  description: '',
  room,
  table: table.split(','),
  choices: { course, taste, wild },
  attempt,
  at: 0,
  by,
});

/**
 * The starter set: dishes chosen by eye that you know at a glance, also from high up (the user, 2026-12-31: "choose good
 * dishes to showcase"). The names of who cooked them are made up. Sweet and savoury by turns, lookalikes far apart.
 */
export const STARTERS: CommunityDish[] = [
  starter('Cheeseburger', 'steak,cheese,onion', 'Main', 'Savoury', 0, 0, 'dan_w', 'iris'),
  starter('Lemon tarts', 'lemon,eggs', 'Dessert', 'Sweet', 0, 0, 'amira_s', 'iris'),
  starter('Avocado toast', 'avocado,eggs,baguette', 'Snack', 'Savoury', 0, 0, 'marcus.j', 'thistle'),
  starter('Pizza Margherita', 'tomato,cheese', 'Main', 'Savoury', 10, 4, 'nico.v', 'celadon'),
  starter('Watermelon and lime ice pops', 'watermelon,lime', 'Dessert', 'Sweet', 10, 2, 'junebug', 'celadon'),
  starter('Steak ramen', 'eggs,steak', 'Main', 'Savoury', 10, 3, 'theo_p', 'seafoam'),
  starter('Peach Melba', 'peach,milk', 'Dessert', 'Sweet', 0, 0, 'rita.m', 'mist'),
  starter('Salmon maki', 'salmon,rice', 'Starter', 'Savoury', 10, 2, 'hana.k', 'lavender'),
  starter('Blueberry pie', 'blueberries,butter', 'Snack', 'Sweet', 0, 0, 'kasia.z', 'apricot'),
  starter('Steak and avocado tacos', 'steak,avocado,lime', 'Main', 'Savoury', 10, 3, 'luisg', 'seafoam'),
  starter('Salmon Benedict', 'eggs,salmon', 'Main', 'Savoury', 10, 0, 'oli.t', 'lavender'),
  starter('Strawberry layer cake', 'strawberry,milk', 'Dessert', 'Sweet', 10, 7, 'emmabakes', 'celadon'),
  starter('Shakshuka', 'eggs,tomato', 'Main', 'Savoury', 10, 0, 'leila', 'mist'),
  starter('Strawberry pavlova', 'strawberry,eggs,milk', 'Dessert', 'Sweet', 50, 11, 'benj', 'celadon'),
  starter('Salmon poke', 'salmon,rice,avocado', 'Main', 'Savoury', 10, 1, 'priya_r', 'lavender'),
  starter('Mushroom bibimbap', 'eggs,mushroom,rice', 'Main', 'Savoury', 0, 0, 'minji92', 'mist'),
];

/** How many stand in the room at once: each has to be built, and this many already goes on for ever. */
export const COMMUNITY_SHOWN = 24;

/** At most this many of your own stand there before anybody else's do. */
const YOURS_FIRST = 6;

/** Everyone's dishes: some of your own first, so you find yourself at home, then the newest, then the starters. */
export function everyone(shelf: Pick<Shelf, 'all'>, others: CommunityDish[] = []): CommunityDish[] {
  const yours = shelf
    .all()
    .filter((dish) => dish.sharedAs)
    .map((dish): CommunityDish => ({ ...dish, by: dish.sharedAs!, yours: true }));
  // (Two that look exactly the same: only the first stands there.)
  const seen = new Set<string>();
  const list: CommunityDish[] = [];
  for (const dish of [...yours.slice(0, YOURS_FIRST), ...others, ...STARTERS, ...yours.slice(YOURS_FIRST)]) {
    const key = dishKey(dish);
    if (seen.has(key)) continue;
    seen.add(key);
    list.push(dish);
  }
  return list.slice(0, COMMUNITY_SHOWN);
}

/** Dishes to be taken back that could not be yet (nobody answered): tried again on the next visit. */
export const TAKE_BACK_KEY = 'forage:take-back';
/** The list is asked for again after this long (ms). */
const FRESH = 60_000;

export interface Community {
  list(): CommunityDish[];
  /** Ask for the newest, unless that was only just done; true when there is something new to show. */
  refresh(): Promise<boolean>;
  share(dish: Pick<KeptDish, 'name' | 'table' | 'choices' | 'attempt' | 'room'>, nickname: string): Promise<{ id: string } | { not: NotShared }>;
  /** One of yours was given another name, taken off your shelf, or put back on it. */
  renamed(dish: KeptDish): void;
  removed(dish: KeptDish): void;
  putBack(dish: KeptDish): void;
}

/** `place`: null where nothing may be reached: then it is the starters and your own, and sharing always works. */
export function createCommunity(shelf: Shelf, place: SharedPlace | null, store: () => Pick<Storage, 'getItem' | 'setItem'> | null, now: () => number = Date.now): Community {
  let others: CommunityDish[] = [];
  /** Taken back on this visit: a list from just before may still have them. */
  const gone = new Set<string>();
  let asked = -Infinity;
  let asking: Promise<boolean> | null = null;

  const waiting = (): string[] => {
    try {
      const list: unknown = JSON.parse(store()?.getItem(TAKE_BACK_KEY) ?? '[]');
      return Array.isArray(list) ? list.filter((id) => typeof id === 'string') : [];
    } catch {
      return [];
    }
  };
  const wait = (list: string[]) => {
    try {
      store()?.setItem(TAKE_BACK_KEY, JSON.stringify(list));
    } catch {
      /* then it stays shared until it is taken back by hand */
    }
  };
  async function takeBack(id: string): Promise<void> {
    if (!place) return;
    gone.add(id);
    others = others.filter((dish) => dish.id !== id);
    // (Written down first: the page may be closed before there is an answer.)
    if (!waiting().includes(id)) wait([...waiting(), id]);
    if (await place.takeBack(id)) wait(waiting().filter((one) => one !== id));
  }

  return {
    list: () => everyone(shelf, others),
    refresh() {
      if (!place || now() - asked < FRESH) return asking ?? Promise.resolve(false);
      asked = now();
      for (const id of waiting()) void takeBack(id);
      return (asking = place.newest().then((list) => {
        asking = null;
        // (Nobody answered: what was there stays, and the next time it is asked again.)
        if (!list) return (asked = -Infinity), false;
        const mine = new Set([...shelf.all().map((dish) => dish.shareId), ...gone]);
        const next = list.filter((dish) => !mine.has(dish.id));
        const changed = next.map((dish) => dish.id + dish.name).join() !== others.map((dish) => dish.id + dish.name).join();
        others = next;
        return changed;
      }));
    },
    share: (dish, nickname) => place?.share(dish, nickname) ?? Promise.resolve({ id: '' }),
    renamed(dish) {
      if (dish.shareId && dish.sharedAs) void place?.share(dish, dish.sharedAs);
    },
    removed(dish) {
      if (dish.shareId) void takeBack(dish.shareId);
    },
    putBack(dish) {
      if (!place || !dish.shareId || !dish.sharedAs) return;
      void place.share(dish, dish.sharedAs).then((said) => shelf.shared(dish.id, 'id' in said ? said.id : null));
    },
  };
}
