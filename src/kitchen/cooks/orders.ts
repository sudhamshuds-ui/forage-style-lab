import type { Dish } from '../../dishes/dishes';
import type { CookChoices } from '../panel';
import type { Parcel } from './parcel';

/** What the page and a cook say to each other (cooks.ts and cook.worker.ts). */

/** Which dish: a table, the choices, and which Cook press it stands for. The same order always gives the same dish. */
export interface Order {
  ids: string[];
  choices: CookChoices;
  attempt: number;
}

/** What a cook has to know of the page before it can start. */
export interface House {
  /** The page's address, to find the food files from. */
  base: string;
  /** Where the published preview keeps them (scripts/preview-kitchen.mjs); left out on the site itself. */
  food?: string;
  heroes?: string;
  assets: boolean;
  variant?: number;
  hero?: string;
}

export type ToCook = { say: 'house'; house: House } | { say: 'warm' } | { say: 'order'; id: number; order: Order } | { say: 'title'; id: number; order: Order } | { say: 'drop'; id: number };

/** A finished dish: all of it but how its pieces are made, which come with it. */
export interface Served {
  dish: Pick<Dish, 'title' | 'description'> & { entry: Omit<Dish['entry'], 'form'> };
  parcel: Parcel;
}

export type FromCook = { say: 'here' } | { say: 'served'; id: number; served: Served; ms: number } | { say: 'title'; id: number; title: string } | { say: 'failed'; id: number; why: string };
