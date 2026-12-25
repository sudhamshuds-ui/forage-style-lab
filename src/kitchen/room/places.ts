import type { CookChoices } from '../panel';

/**
 * Where the dishes stand in the endless room: your own in one loose row, everyone's spread over an open
 * field, set well apart (the user, 2026-12-24: "dishes placed not too close to eachother"). Only sums, so
 * the tests can check that the same dish never stands twice where you can see both.
 */

/** A dish as the room knows it: yours (keep.ts) or somebody else's (community.ts). */
export interface RoomDish {
  /** The same for two dishes that look exactly alike (keep.ts, dishKey). */
  key: string;
  id: string;
  name: string;
  title: string;
  /** What it says about itself, until it has been built here. */
  description?: string;
  /** "Cooked by you". */
  by: string;
  table: string[];
  choices: CookChoices;
  attempt: number;
  room: string;
  /** The plate that waits for your first dish. */
  empty?: boolean;
}

export interface Place {
  /** This dish in this spot. */
  key: string;
  dish: RoomDish;
  x: number;
  z: number;
  /** Its spot in the row (i), or in the field (i across, j down). */
  i: number;
  j: number;
}

const wrap = (n: number, m: number) => ((n % m) + m) % m;

/* ---------- The row ---------- */

export const ROW_STEP = 4.85;
/** Each stands a little nearer or further than its neighbour: a table laid by hand. */
const ROW_DEPTH = [0, -1.0, 0.15, -1.2];
/** With this many or more the row has no ends: after the last comes the first. With fewer you would see one twice. */
export const ENDLESS_FROM = 5;

export class Row {
  dishes: RoomDish[] = [];
  /** Spot `k` stands at `x`, `z`; the others go from there. */
  private anchor = { k: 0, x: 0, z: 0 };

  get endless(): boolean {
    return this.dishes.length >= ENDLESS_FROM;
  }

  /** From now on spot `k` is here. */
  put(k: number, x: number, z: number): void {
    this.anchor = { k, x, z };
  }

  /** Is there a dish at this spot? */
  has(k: number): boolean {
    return this.endless || (k >= 0 && k < this.dishes.length);
  }

  /** The nearest spot with a dish. */
  near(k: number): number {
    return this.endless ? k : Math.max(0, Math.min(this.dishes.length - 1, k));
  }

  place(k: number): Place {
    const { anchor, dishes } = this;
    const dish = dishes[wrap(k, Math.max(1, dishes.length))];
    return { key: `row ${k} ${dish.key}`, dish, x: anchor.x + (k - anchor.k) * ROW_STEP, z: anchor.z + (ROW_DEPTH[wrap(k, 4)] - ROW_DEPTH[wrap(anchor.k, 4)]), i: k, j: 0 };
  }

  /** How far along the row this is, in spots (2.5 is half way between the third and the fourth). */
  along(x: number): number {
    return (x - this.anchor.x) / ROW_STEP + this.anchor.k;
  }
}

/* ---------- The field ---------- */

export const FIELD = { x: 8.6, z: 7.4 };

/** How near two of the same dish stand, when each line of the field starts `step` dishes further on. */
export function apart(count: number, step: number): number {
  let least = Infinity;
  for (let j = 0; j <= count; j++) {
    for (let i = -count; i <= count; i++) {
      if ((!i && !j) || wrap(i + step * j, count)) continue;
      // (Every other line is moved half a spot: seen from the lines above and below, either way.)
      const across = j % 2 ? Math.min(Math.abs(i + 0.5), Math.abs(i - 0.5)) : Math.abs(i);
      least = Math.min(least, Math.hypot(across * FIELD.x, j * FIELD.z));
    }
  }
  return least;
}

/** The step that keeps lookalikes furthest from each other. */
export function bestStep(count: number): number {
  let best = 1;
  for (let step = 2; step < count; step++) if (apart(count, step) > apart(count, best) + 1e-6) best = step;
  return best;
}

export class Field {
  private list: RoomDish[] = [];
  private step = 1;
  private origin = { x: 0, z: 0, shift: 0 };
  /** Counts the fields laid so far: the same spot in a new one is another place. */
  private laid = 0;

  set dishes(list: RoomDish[]) {
    this.list = list;
    this.step = bestStep(list.length);
  }
  get dishes(): RoomDish[] {
    return this.list;
  }

  /** A dish that is only yours, in the middle of it: once, and only for this visit. */
  private middle: RoomDish | null = null;

  /** Lay it out again, with the dish number `shift` exactly here (or `middle`, a dish that is not in the list). */
  put(x: number, z: number, shift: number, middle: RoomDish | null = null): void {
    this.origin = { x, z, shift };
    this.middle = middle;
    this.laid += 1;
  }

  place(i: number, j: number): Place {
    const { origin, list } = this;
    const dish = (!i && !j && this.middle) || list[wrap(origin.shift + i + this.step * j, list.length)];
    // Each is a little off its mark, except the one it was laid out from.
    const off = i || j ? 1 : 0;
    return {
      key: `field ${this.laid} ${i},${j} ${dish.key}`,
      dish,
      x: origin.x + (i + (wrap(j, 2) ? 0.5 : 0)) * FIELD.x + off * jitter(i, j, 1) * 1.5,
      z: origin.z + j * FIELD.z + off * jitter(i, j, 2) * 1.3,
      i,
      j,
    };
  }

  /** The dish nearest to here. */
  nearest(x: number, z: number): Place {
    const line = Math.round((z - this.origin.z) / FIELD.z);
    let best: Place | null = null;
    let gap = Infinity;
    for (let j = line - 1; j <= line + 1; j++) {
      const spot = Math.round((x - this.origin.x) / FIELD.x - (wrap(j, 2) ? 0.5 : 0));
      for (let i = spot - 1; i <= spot + 1; i++) {
        const place = this.place(i, j);
        const distance = Math.hypot(place.x - x, place.z - z);
        if (distance < gap) (gap = distance), (best = place);
      }
    }
    return best!;
  }

  /** The nearest clear spot, half way between two neighbours: room for a dish that is not part of the field. */
  clearing(x: number, z: number): { x: number; z: number } {
    const { i, j } = this.nearest(x, z);
    const [left, here, right] = [this.place(i - 1, j), this.place(i, j), this.place(i + 1, j)];
    const other = x < here.x ? left : right;
    return { x: (here.x + other.x) / 2, z: (here.z + other.z) / 2 };
  }

  /** The spots around here: `rows` lines up and down, `across` to each side. */
  around(x: number, z: number, rows: number, across: number): Place[] {
    const line = Math.round((z - this.origin.z) / FIELD.z);
    const spot = Math.round((x - this.origin.x) / FIELD.x);
    const list: Place[] = [];
    for (let j = line - rows; j <= line + rows; j++) for (let i = spot - across; i <= spot + across; i++) list.push(this.place(i, j));
    return list;
  }
}

/** The same small nudge for the same spot every time (-0.5 to 0.5). */
function jitter(i: number, j: number, salt: number): number {
  const v = Math.sin(i * 127.1 + j * 311.7 + salt * 74.7) * 43758.5453;
  return v - Math.floor(v) - 0.5;
}
