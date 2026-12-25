import { describe, expect, it } from 'vitest';
import { asDish, HAND_KEY, sharedPlace } from './shared';

const row = { id: 'a1', shared_at: '2026-12-25T10:00:00Z', name: 'Lemon garden', nickname: 'olive', ingredients: ['lemon', 'spinach'], course: 'Main', taste: 'Savoury', wild: 30, attempt: 2, room: 'mist' };
const memory = () => {
  const kept = new Map<string, string>();
  return { getItem: (key: string) => kept.get(key) ?? null, setItem: (key: string, value: string) => void kept.set(key, value) };
};
const answers = (status: number, body: unknown) => {
  const asked: { url: string; body: Record<string, unknown> }[] = [];
  return { asked, ask: async (url: string, init?: RequestInit) => (asked.push({ url, body: JSON.parse(String(init?.body ?? '{}')) }), new Response(JSON.stringify(body), { status })) };
};
const dish = { name: 'Lemon garden', table: ['lemon'], choices: { course: 'Main', taste: 'Savoury', wild: 30 }, attempt: 2, room: 'mist' };

describe('the shared place', () => {
  it('a row is a dish only if this game can cook it', () => {
    expect(asDish(row)).toMatchObject({ name: 'Lemon garden', by: 'olive', table: ['lemon', 'spinach'], choices: { wild: 30 }, attempt: 2 });
    for (const wrong of [{ ingredients: ['plutonium'] }, { ingredients: [] }, { course: 'Drink' }, { wild: 400 }, { wild: '3' }, { attempt: -1 }, { nickname: '' }, { name: 7 }]) expect(asDish({ ...row, ...wrong })).toBeNull();
    expect(asDish(null)).toBeNull();
  });

  it('reads the newest, and leaves out what it cannot use', async () => {
    const { ask } = answers(200, [row, { ...row, id: 'b', ingredients: ['mystery'] }]);
    expect((await sharedPlace(memory, ask).newest())!.map((one) => one.id)).toEqual(['a1']);
    expect(await sharedPlace(memory, answers(500, {}).ask).newest()).toBeNull();
    expect(await sharedPlace(memory, () => Promise.reject(new Error('offline'))).newest()).toBeNull();
  });

  it('shares with a number of its own that stays the same', async () => {
    const store = memory();
    const { ask, asked } = answers(200, 'new-id');
    expect(await sharedPlace(() => store, ask).share(dish, 'olive')).toEqual({ id: 'new-id' });
    await sharedPlace(() => store, ask).takeBack('new-id');
    expect(asked[0].body).toMatchObject({ p_name: 'Lemon garden', p_nickname: 'olive', p_ingredients: ['lemon'], p_wild: 30 });
    expect(asked[0].body.p_hand).toBe(store.getItem(HAND_KEY));
    expect(asked[1].body).toEqual({ p_hand: asked[0].body.p_hand, p_id: 'new-id' });
  });

  it('says why not', async () => {
    for (const why of ['words', 'limit'] as const) expect(await sharedPlace(memory, answers(400, { message: why }).ask).share(dish, 'olive')).toEqual({ not: why });
    expect(await sharedPlace(memory, answers(503, { message: 'down' }).ask).share(dish, 'olive')).toEqual({ not: 'away' });
    expect(await sharedPlace(memory, () => Promise.reject(new Error('offline'))).share(dish, 'olive')).toEqual({ not: 'away' });
  });
});
