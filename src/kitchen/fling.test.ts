import { describe, expect, it } from 'vitest';
import { carried, landing, remember, speedOf, type Moment } from './fling';

const table = { left: 100, top: 0, right: 500, bottom: 400 };

describe('letting go of an ingredient', () => {
  it('knows how fast the finger was, and that a held one was not moving', () => {
    const trail: Moment[] = [];
    for (let i = 0; i <= 10; i++) remember(trail, { t: i * 16, x: i * 4, y: 600 - i * 16 });
    expect(speedOf(trail, 165)).toEqual({ x: 0.25, y: -1 });
    expect(speedOf(trail, 300)).toEqual({ x: 0, y: 0 });
    expect(speedOf([], 0)).toEqual({ x: 0, y: 0 });
  });
  it('lands on the table when thrown at it, inside its edges', () => {
    expect(landing({ x: 300, y: 600 }, { x: 0, y: -1 }, table, 40)).toEqual({ x: 300, y: 280 });
    // Clean over it: just inside the far side.
    expect(landing({ x: 300, y: 600 }, { x: 0, y: -4 }, table, 40)).toEqual({ x: 300, y: 40 });
  });
  it('does not land when it is too slow, too short, or going another way', () => {
    expect(landing({ x: 300, y: 600 }, { x: 0, y: -0.3 }, table)).toBeNull();
    expect(landing({ x: 300, y: 600 }, { x: 0, y: -0.5 }, table)).toBeNull();
    expect(landing({ x: 300, y: 600 }, { x: 0, y: 1 }, table)).toBeNull();
    expect(landing({ x: 300, y: 600 }, { x: 3, y: -1 }, table)).toBeNull();
  });
  it('goes on at the speed of the hand, and ends where it should', () => {
    const line = (t: number) => t;
    const way = carried({ x: 0, y: 0 }, { x: 0, y: 300 }, { x: 1, y: -1 }, 400, line, 1, 400);
    expect(way[1].x).toBeCloseTo(1, 1);
    expect(way[1].y).toBeCloseTo(-1, 1);
    expect(way[400]).toEqual({ x: 0, y: 300 });
    // Let go gently: only the curve.
    expect(carried({ x: 0, y: 0 }, { x: 0, y: 300 }, { x: 0, y: 0 }, 400, line, 1, 2)[1]).toEqual({ x: 0, y: 150 });
  });
});
