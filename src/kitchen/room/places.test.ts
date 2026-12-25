import { describe, expect, it } from 'vitest';
import { STARTERS } from '../community';
import { apart, bestStep, ENDLESS_FROM, Field, FIELD, Row, ROW_STEP, type RoomDish } from './places';

const dishes = (count: number): RoomDish[] =>
  Array.from({ length: count }, (_, n) => ({ key: `d${n}`, id: `d${n}`, name: `Dish ${n}`, title: '', by: '', table: [], choices: { course: 'Main', taste: 'Savoury', wild: 0 }, attempt: 0, room: 'mist' }));

describe('the row of My dishes', () => {
  it('a few dishes stand once each, with two ends', () => {
    const row = new Row();
    row.dishes = dishes(3);
    expect([-1, 0, 2, 3].map((k) => row.has(k))).toEqual([false, true, true, false]);
    expect([row.near(-4), row.near(1), row.near(9)]).toEqual([0, 1, 2]);
  });

  it('enough of them go on for ever, and five in view are five different ones', () => {
    const row = new Row();
    row.dishes = dishes(ENDLESS_FROM);
    expect(row.place(7).dish.key).toBe('d2');
    expect(row.place(-1).dish.key).toBe('d4');
    for (const from of [-9, 0, 4]) expect(new Set([0, 1, 2, 3, 4].map((n) => row.place(from + n).dish.key)).size).toBe(5);
  });

  it('is laid out from the dish you are at: that one keeps its place exactly', () => {
    const row = new Row();
    row.dishes = dishes(6);
    row.put(3, 20, -7);
    expect(row.place(3)).toMatchObject({ x: 20, z: -7 });
    expect(row.place(4).x).toBeCloseTo(20 + ROW_STEP);
    expect(row.along(row.place(5).x)).toBeCloseTo(5);
  });
});

describe('the field of Community', () => {
  it('two of the same dish are never both in sight from above', () => {
    // From the opening height a wide window shows about 32 by 20 of the room's units.
    for (const count of [STARTERS.length, 13, 16, 20, 24]) expect(apart(count, bestStep(count)), `${count} dishes`).toBeGreaterThan(21);
  });

  it('a dish that is only yours can stand in the middle: exactly there, and only once', () => {
    const field = new Field();
    field.dishes = dishes(13);
    const [mine] = dishes(1).map((dish) => ({ ...dish, key: 'mine' }));
    field.put(4, -2, 0, mine);
    expect(field.place(0, 0)).toMatchObject({ x: 4, z: -2, dish: { key: 'mine' } });
    expect(field.around(4, -2, 6, 6).filter((place) => place.dish.key === 'mine')).toHaveLength(1);
    field.put(0, 0, 0);
    expect(field.place(0, 0).dish.key).toBe('d0');
  });

  it('dishes stand well apart, whatever their nudge', () => {
    const field = new Field();
    field.dishes = dishes(12);
    field.put(3, 4, 5);
    const places = field.around(3, 4, 4, 4);
    for (const a of places) for (const b of places) if (a !== b) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(5.5);
  });

  it('is laid out from the dish you are at, and finds the nearest', () => {
    const field = new Field();
    field.dishes = dishes(12);
    field.put(10, -4, 7);
    expect(field.place(0, 0)).toMatchObject({ x: 10, z: -4, dish: { key: 'd7' } });
    for (const place of field.around(10, -4, 3, 3)) expect(field.nearest(place.x + 0.6, place.z - 0.5).key).toBe(place.key);
    expect(new Set(field.around(0, 0, 3, 3).map((place) => place.key)).size).toBe(49);
    const before = field.place(1, 1).key;
    field.put(10, -4, 7);
    expect(field.place(1, 1).key).not.toBe(before);
  });

  it('has a clearing between two neighbours, with room for a plate', () => {
    const field = new Field();
    field.dishes = dishes(12);
    field.put(0, 0, 0);
    for (const [x, z] of [[1, 0], [-3, 9], [40, -31]]) {
      const spot = field.clearing(x, z);
      const next = field.nearest(spot.x, spot.z);
      expect(Math.hypot(next.x - spot.x, next.z - spot.z)).toBeGreaterThan(3.3);
      expect(Math.hypot(spot.x - x, spot.z - z)).toBeLessThan(FIELD.x);
    }
  });
});
