import type { CookChoices } from './panel';

/**
 * My dishes: the dishes somebody kept, in this browser.
 *
 * A dish is exactly the same every time it is cooked from the same table, the same choices and the same
 * Cook press (its `attempt`), so those three are all that has to be kept. No picture and no 3D is saved.
 */
export interface KeptDish {
  id: string;
  /** What it is called here: the dish's own name until somebody gives it another. */
  name: string;
  /** The dish's own name and words, as cooked. */
  title: string;
  description: string;
  /** Its room (a palette's id), so the room can take its colour before the dish itself is built. */
  room: string;
  table: string[];
  choices: CookChoices;
  attempt: number;
  /** When it was kept (ms). */
  at: number;
  /** The nickname it is shared with the community under; left out, it is only here. */
  sharedAs?: string;
  /** What it is called in the shared place (shared.ts), to give it a new name there or take it back. */
  shareId?: string;
}

export const DISHES_KEY = 'forage:dishes';
export const NICKNAME_KEY = 'forage:nickname';
/** How long a name may be (it fits on one line on a phone, more or less). */
export const NAME_MAX = 40;
export const NICKNAME_MAX = 20;
/** More than anybody looks through; the oldest go first. */
export const DISHES_KEPT = 300;

/** A name as it is kept: one line, no stray spaces, not too long. */
export const cleanName = (text: string): string => text.replace(/\s+/g, ' ').trim().slice(0, NAME_MAX).trim();
/** A nickname: letters and numbers of any language, and a few quiet marks. */
export const cleanNickname = (text: string): string =>
  text
    .replace(/[^\p{L}\p{N}\s._-]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, NICKNAME_MAX)
    .trim();
export const goodNickname = (text: string): boolean => cleanNickname(text).length >= 2;

/** Which dish it is, whatever it is called: two with the same key look exactly alike. */
export const dishKey = (dish: Pick<KeptDish, 'table' | 'choices' | 'attempt'>): string =>
  [dish.table.join('+'), dish.choices.course, dish.choices.taste, dish.choices.wild, dish.attempt].join('|');

type Store = Pick<Storage, 'getItem' | 'setItem'>;

export class Shelf {
  /** What this page knows, whatever the browser's storage does. Newest first. */
  private dishes: KeptDish[];
  private name: string;
  /** False when the browser would not keep the last change (private windows, a full store): it lives on this page only. */
  remembers = true;

  constructor(
    private readonly store: () => Store | null,
    private readonly now: () => number = Date.now,
  ) {
    this.dishes = this.read();
    this.name = cleanNickname(this.get(NICKNAME_KEY) ?? '');
  }

  all(): KeptDish[] {
    return [...this.dishes];
  }

  byId(id: string): KeptDish | undefined {
    return this.dishes.find((dish) => dish.id === id);
  }

  /** The same dish, if it is already kept. */
  find(dish: Pick<KeptDish, 'table' | 'choices' | 'attempt'>): KeptDish | undefined {
    const key = dishKey(dish);
    return this.dishes.find((kept) => dishKey(kept) === key);
  }

  /** Keep a dish. One that is kept already takes the new name instead of appearing twice. */
  keep(dish: Omit<KeptDish, 'id' | 'at'>): KeptDish {
    const before = this.find(dish);
    const kept: KeptDish = { ...dish, name: cleanName(dish.name) || dish.title, id: before?.id ?? this.newId(), at: before?.at ?? this.now() };
    this.dishes = before ? this.dishes.map((one) => (one === before ? kept : one)) : [kept, ...this.dishes].slice(0, DISHES_KEPT);
    this.write();
    return kept;
  }

  /** Another name for one; nothing at all gives it its own name back. */
  rename(id: string, name: string): KeptDish | undefined {
    const dish = this.byId(id);
    if (!dish) return undefined;
    const renamed = { ...dish, name: cleanName(name) || dish.title };
    this.dishes = this.dishes.map((one) => (one === dish ? renamed : one));
    this.write();
    return renamed;
  }

  /** It is shared under this id now; null: it is not shared any more. */
  shared(id: string, shareId: string | null): void {
    this.dishes = this.dishes.map((one) => (one.id === id ? { ...one, shareId: shareId ?? undefined, sharedAs: shareId === null ? undefined : one.sharedAs } : one));
    this.write();
  }

  /** Take one away. Returns a way to put it back exactly where it was. */
  remove(id: string): (() => void) | undefined {
    const at = this.dishes.findIndex((dish) => dish.id === id);
    if (at < 0) return undefined;
    const [gone] = this.dishes.splice(at, 1);
    this.write();
    return () => {
      if (this.byId(gone.id)) return;
      this.dishes.splice(Math.min(at, this.dishes.length), 0, gone);
      this.write();
    };
  }

  get nickname(): string {
    return this.name;
  }
  set nickname(text: string) {
    this.name = cleanNickname(text);
    this.set(NICKNAME_KEY, this.name);
  }

  private newId(): string {
    return `${this.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  }

  private get(key: string): string | null {
    try {
      return this.store()?.getItem(key) ?? null;
    } catch {
      return null;
    }
  }

  private set(key: string, value: string): void {
    try {
      const store = this.store();
      store?.setItem(key, value);
      this.remembers = !!store;
    } catch {
      this.remembers = false;
    }
  }

  private write(): void {
    this.set(DISHES_KEY, JSON.stringify(this.dishes));
  }

  private read(): KeptDish[] {
    try {
      const list: unknown = JSON.parse(this.get(DISHES_KEY) ?? '[]');
      return Array.isArray(list) ? list.filter(isDish) : [];
    } catch {
      return [];
    }
  }
}

/** One of ours, whole (an older version of the page, or a hand in the browser's storage, may have left something else). */
function isDish(value: unknown): value is KeptDish {
  const d = value as KeptDish;
  return (
    !!d &&
    typeof d === 'object' &&
    [d.id, d.name, d.title, d.description, d.room, d.choices?.course, d.choices?.taste].every((text) => typeof text === 'string') &&
    Array.isArray(d.table) &&
    d.table.length > 0 &&
    d.table.every((id) => typeof id === 'string') &&
    [d.choices.wild, d.attempt, d.at].every(Number.isFinite) &&
    (d.sharedAs === undefined || typeof d.sharedAs === 'string') &&
    (d.shareId === undefined || typeof d.shareId === 'string')
  );
}
