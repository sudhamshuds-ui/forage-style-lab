import { expect, test } from 'vitest';
import { indexArray, samePlace } from './samePlace';

test('every point finds the first one in its place, as text keys would', () => {
  const points: number[] = [0, 0, 0, -0, 0, -0, 1, 2, 3, 1, 2, 3.0000000000000004, 1, 2, 3];
  for (let i = 0; i < 4000; i++) points.push(Math.round(Math.sin(i) * 9) / 7, Math.round(Math.cos(i * 1.7) * 5) / 3, i % 11);
  const seen = new Map<string, number>();
  const byText = Array.from({ length: points.length / 3 }, (_, i) => {
    const key = `${points[i * 3]},${points[i * 3 + 1]},${points[i * 3 + 2]}`;
    if (!seen.has(key)) seen.set(key, i);
    return seen.get(key)!;
  });
  expect([...samePlace(Float64Array.from(points))]).toEqual(byText);
});

test('an index is kept small while it can be', () => {
  expect(indexArray([0, 1, 65534])).toBeInstanceOf(Uint16Array);
  expect(indexArray([0, 1, 65535])).toBeInstanceOf(Uint32Array);
});
