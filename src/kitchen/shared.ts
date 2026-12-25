import { GROUPS } from './panel';
import { cleanName, cleanNickname, goodNickname, type KeptDish } from './keep';
import { findIngredient } from '../ingredients/registry';

/**
 * The shared place where Community's dishes live: a small table in Supabase (supabase/migrations). Reading it is
 * open to everybody; sharing and taking back go through two functions there that check names, words and how much
 * is shared. What leaves this page is only the dish, its name and the nickname, and `hand`: a random number this
 * browser made up, so that it, and nobody else, can take its own dishes back.
 */
const PLACE = 'https://edvuhjlnabwvynmfsriu.supabase.co/rest/v1';
/** (Meant to be public: it opens only what the database lets everybody do.) */
const KEY = 'sb_publishable_Uov6HTig4ECUYNVlWVWKlg_7-jAY6fd';
export const HAND_KEY = 'forage:hand';
/** How many of the newest are read: some of them may be yours, or made with things this page does not know. */
const NEWEST = 48;
const PATIENCE = 7000;

/** Why a dish was not shared: a word that may not be there, enough for today, or nobody answered. */
export type NotShared = 'words' | 'limit' | 'away';

export interface SharedDish extends KeptDish {
  by: string;
}

type Fetch = (input: string, init?: RequestInit) => Promise<Response>;

/** One row of the table as a dish of this game, or nothing if it is not one. */
export function asDish(row: unknown): SharedDish | null {
  const r = row as Record<string, unknown>;
  if (!r || typeof r !== 'object' || typeof r.id !== 'string' || typeof r.name !== 'string' || typeof r.nickname !== 'string') return null;
  const table = r.ingredients;
  if (!Array.isArray(table) || !table.length || table.length > 3 || !table.every((id) => typeof id === 'string' && findIngredient(id))) return null;
  if (!GROUPS[0].options.includes(r.course as string) || !GROUPS[1].options.includes(r.taste as string)) return null;
  const { wild, attempt } = r;
  if (!Number.isInteger(wild) || !Number.isInteger(attempt) || (wild as number) < 0 || (wild as number) > 100 || (attempt as number) < 0) return null;
  const name = cleanName(r.name);
  const by = cleanNickname(r.nickname);
  if (!name || !goodNickname(by)) return null;
  return {
    id: r.id, shareId: r.id, name, title: name, description: '', room: typeof r.room === 'string' ? r.room : '', table: table as string[],
    choices: { course: r.course as string, taste: r.taste as string, wild: wild as number }, attempt: attempt as number, at: Date.parse(String(r.shared_at)) || 0, by,
  };
}

export function sharedPlace(store: () => Pick<Storage, 'getItem' | 'setItem'> | null, ask: Fetch = (input, init) => fetch(input, init)) {
  let made = '';
  /** This browser's own number, made the first time something is shared. */
  function hand(): string {
    if (made) return made;
    try {
      made = store()?.getItem(HAND_KEY) ?? '';
    } catch {
      /* made up below, for this visit */
    }
    if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(made)) {
      const bytes = [...crypto.getRandomValues(new Uint8Array(16))].map((byte) => byte.toString(16).padStart(2, '0')).join('');
      made = bytes.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5');
      try {
        store()?.setItem(HAND_KEY, made);
      } catch {
        /* a private window: its dishes stay shared, but only this visit can take them back */
      }
    }
    return made;
  }

  async function call(path: string, body?: unknown): Promise<Response> {
    const stop = new AbortController();
    const late = setTimeout(() => stop.abort(), PATIENCE);
    try {
      return await ask(`${PLACE}/${path}`, {
        method: body ? 'POST' : 'GET',
        headers: { apikey: KEY, ...(body ? { 'content-type': 'application/json' } : {}) },
        body: body ? JSON.stringify(body) : undefined,
        signal: stop.signal,
      });
    } finally {
      clearTimeout(late);
    }
  }

  return {
    /** The newest dishes; nothing at all when nobody answers. */
    async newest(): Promise<SharedDish[] | null> {
      try {
        const answer = await call(`dishes?select=id,shared_at,name,nickname,ingredients,course,taste,wild,attempt,room&order=shared_at.desc&limit=${NEWEST}`);
        if (!answer.ok) return null;
        const rows: unknown = await answer.json();
        return Array.isArray(rows) ? rows.map(asDish).filter((dish) => dish !== null) : null;
      } catch {
        return null;
      }
    },
    /** Share a dish (or give one you share already its new name). Its id there, or why not. */
    async share(dish: Pick<KeptDish, 'name' | 'table' | 'choices' | 'attempt' | 'room'>, nickname: string): Promise<{ id: string } | { not: NotShared }> {
      try {
        const answer = await call('rpc/share_dish', {
          p_hand: hand(), p_name: dish.name, p_nickname: nickname, p_ingredients: dish.table, p_course: dish.choices.course, p_taste: dish.choices.taste,
          p_wild: Math.round(dish.choices.wild), p_attempt: dish.attempt, p_room: dish.room,
        });
        const said: unknown = await answer.json();
        if (answer.ok && typeof said === 'string') return { id: said };
        const why = (said as { message?: string } | null)?.message;
        return { not: why === 'words' || why === 'limit' ? why : 'away' };
      } catch {
        return { not: 'away' };
      }
    },
    /** Take one of yours back. */
    async takeBack(id: string): Promise<boolean> {
      try {
        const answer = await call('rpc/unshare_dish', { p_hand: hand(), p_id: id });
        return answer.ok;
      } catch {
        return false;
      }
    },
  };
}
export type SharedPlace = ReturnType<typeof sharedPlace>;
