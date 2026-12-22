/**
 * Which Cook press a table is on (its attempt), kept in this browser, so the same ingredients cook another dish on
 * every visit. A table never cooked here starts somewhere in the first dozen; after that each press takes the next.
 */
export const ATTEMPTS_KEY = 'forage:cookAttempts';
/** A new table's first attempt is under this (small, so the picker's own count of the presses before it stays short). */
export const FIRST_ATTEMPTS = 12;
/** The attempts go round after this many. */
export const ATTEMPTS_ROUND = 32;
/** How many tables are remembered, the latest cooked. */
export const TABLES_KEPT = 100;

type Store = Pick<Storage, 'getItem' | 'setItem'>;

export class CookAttempts {
  /** What this page knows, whatever the browser's storage does. */
  private readonly known = new Map<string, number>();
  private readonly store: () => Store | null;
  private readonly random: () => number;

  constructor(store: () => Store | null, random: () => number = Math.random) {
    this.store = store;
    this.random = random;
  }

  /** The attempt the next Cook of this table is. Asking twice gives the same answer. */
  next(key: string): number {
    const known = this.known.get(key) ?? this.saved().get(key);
    if (known !== undefined) {
      this.known.set(key, known);
      return known;
    }
    const first = Math.floor(this.random() * FIRST_ATTEMPTS);
    this.save(key, first);
    return first;
  }

  /** The table was cooked at this attempt: the next press takes the one after. */
  cooked(key: string, attempt: number): void {
    this.save(key, (attempt + 1) % ATTEMPTS_ROUND);
  }

  /** On this page only, nothing written to the browser (a test link's seed, and the assets off). */
  hold(key: string, attempt: number): void {
    this.known.set(key, attempt);
  }

  /** On this page only: the attempt held, or the first. */
  held(key: string): number {
    return this.known.get(key) ?? 0;
  }

  private saved(): Map<string, number> {
    try {
      const list: unknown = JSON.parse(this.store()?.getItem(ATTEMPTS_KEY) ?? '[]');
      if (!Array.isArray(list)) return new Map();
      return new Map(list.filter((e): e is [string, number] => Array.isArray(e) && typeof e[0] === 'string' && Number.isInteger(e[1]) && e[1] >= 0 && e[1] < ATTEMPTS_ROUND));
    } catch {
      return new Map();
    }
  }

  private save(key: string, attempt: number): void {
    this.known.set(key, attempt);
    try {
      const all = this.saved();
      all.delete(key);
      all.set(key, attempt);
      this.store()?.setItem(ATTEMPTS_KEY, JSON.stringify([...all].slice(-TABLES_KEPT)));
    } catch {
      // (No storage, or it is full: this page still counts.)
    }
  }
}
