import { describe, expect, it } from 'vitest';
import { ATTEMPTS_KEY, CookAttempts, TABLES_KEPT } from './attempts';

function browser() {
  const kept = new Map<string, string>();
  return { kept, getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) };
}

describe('which press a table is on', () => {
  it('starts a new table in the first dozen, and saves it', () => {
    const store = browser();
    expect(new CookAttempts(() => store, () => 0.999).next('a')).toBe(11);
    expect(new CookAttempts(() => store, () => 0).next('b')).toBe(0);
    // The next visit, and the dish built ahead, get the same answer.
    expect(new CookAttempts(() => store, () => 0.5).next('a')).toBe(11);
  });

  it('takes the next one each press, across visits, and goes round', () => {
    const store = browser();
    const first = new CookAttempts(() => store, () => 0);
    first.cooked('a', first.next('a'));
    expect(first.next('a')).toBe(1);
    const second = new CookAttempts(() => store);
    expect(second.next('a')).toBe(1);
    second.cooked('a', 31);
    expect(new CookAttempts(() => store).next('a')).toBe(0);
  });

  it('keeps the latest tables only', () => {
    const store = browser();
    const attempts = new CookAttempts(() => store);
    for (let i = 0; i < TABLES_KEPT + 20; i++) attempts.cooked(`t${i}`, 3);
    const saved = JSON.parse(store.kept.get(ATTEMPTS_KEY)!);
    expect(saved.length).toBe(TABLES_KEPT);
    expect(saved.at(-1)).toEqual([`t${TABLES_KEPT + 19}`, 4]);
  });

  it('cooks on when the storage throws or holds nonsense', () => {
    const throwing = new CookAttempts(() => { throw new Error('denied'); }, () => 0.5);
    expect(throwing.next('a')).toBe(6);
    throwing.cooked('a', 6);
    expect(throwing.next('a')).toBe(7);
    const store = browser();
    for (const text of ['{', '{"a":1}', '[["a",-1],["a","x"],[1]]', 'null']) {
      store.kept.set(ATTEMPTS_KEY, text);
      expect(new CookAttempts(() => store, () => 0.25).next('a')).toBe(3);
    }
  });

  it('writes nothing for a test link', () => {
    const store = browser();
    const attempts = new CookAttempts(() => store);
    attempts.hold('a', 1);
    expect(attempts.held('a')).toBe(1);
    expect(attempts.held('b')).toBe(0);
    expect(store.kept.size).toBe(0);
  });
});
