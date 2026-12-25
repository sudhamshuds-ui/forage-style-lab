import { describe, expect, it } from 'vitest';
import { pull, rubber, smooth, Spring } from './spring';

const run = (spring: Spring, seconds: number, frame = 1 / 60) => {
  const path = [spring.value];
  for (let t = 0; t < seconds; t += frame) spring.step(frame), path.push(spring.value);
  return path;
};

describe("the room's springs", () => {
  it('go to their goal without ever swinging past it', () => {
    const spring = new Spring(0, 7);
    spring.to(1);
    const path = run(spring, 2);
    expect(Math.max(...path)).toBeLessThanOrEqual(1);
    expect(path.every((v, i) => !i || v >= path[i - 1])).toBe(true);
    expect(spring.value).toBe(1);
    expect(spring.step(1 / 60)).toBe(false);
  });

  it('give the same move on a slow machine', () => {
    const at = (frame: number) => {
      const spring = new Spring(0, 7);
      spring.to(10);
      run(spring, 0.4 - 1e-9, frame);
      return spring.value;
    };
    expect(at(1 / 10)).toBeCloseTo(at(1 / 120), 6);
  });

  it('can be sent somewhere else half way, with no jump in place or speed', () => {
    const spring = new Spring(0, 7);
    spring.to(1);
    run(spring, 0.2);
    const { value, speed } = spring;
    spring.to(-3);
    spring.step(0.001);
    expect(Math.abs(spring.value - value)).toBeLessThan(0.01);
    expect(Math.abs(spring.speed - speed)).toBeLessThan(0.3);
  });

  it('let go with a push, glide on and stop where friction would leave them', () => {
    const spring = new Spring(5, 3);
    spring.throw(12);
    const path = run(spring, 4);
    expect(spring.value).toBeCloseTo(9, 3);
    expect(path.every((v, i) => !i || v >= path[i - 1] - 1e-9)).toBe(true);
  });

  it('rubber gives less and less, and is honest between its ends', () => {
    expect(rubber(0.5, 0, 1, 0.2)).toBe(0.5);
    const near = rubber(1.1, 0, 1, 0.2);
    const far = rubber(3, 0, 1, 0.2);
    expect(near).toBeGreaterThan(1);
    expect(near).toBeLessThan(1.1);
    expect(far).toBeGreaterThan(near);
    expect(far).toBeLessThan(1.2);
    expect(rubber(-3, 0, 1, 0.2)).toBeCloseTo(-(far - 1) * (3 / 3.2) / (2 / 2.2), 6);
    expect([smooth(-1, 0, 1), smooth(0.5, 0, 1), smooth(2, 0, 1)]).toEqual([0, 0.5, 1]);
  });

  it('pulled bit by bit it gives the same as pulled at once, and comes back the same way', () => {
    let shown = 0.9;
    for (let i = 0; i < 10; i++) shown = pull(shown, 0.05, 0, 1, 0.2);
    expect(shown).toBeCloseTo(rubber(1.4, 0, 1, 0.2), 6);
    for (let i = 0; i < 10; i++) shown = pull(shown, -0.05, 0, 1, 0.2);
    expect(shown).toBeCloseTo(0.9, 6);
  });
});
