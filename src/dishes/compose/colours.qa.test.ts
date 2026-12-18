import { describe, expect, it } from 'vitest';
import { CATALOG } from '../catalog';
import { FAMILIES } from '../../ingredients/families';
import { hexToOklch } from '../../utils/colour';
import { catalogLooks } from './build';

/**
 * Round 13: no catalog dish takes a muddy sampled colour. Toast stays golden brown (never olive,
 * never grey) and spinach stays green.
 */
describe('catalog colours', () => {
  const looks = CATALOG.flatMap((idea) => catalogLooks(idea).map((l) => ({ id: idea.id, role: l.role, ...hexToOklch(FAMILIES[l.family].colours.base) })));

  it('toast is golden, not olive or grey', () => {
    const bad = looks.filter((l) => /toast/i.test(l.role) && (l.c < 0.07 || l.h < 35 || l.h > 85)).map((l) => `${l.id} ${l.role}`);
    expect(bad).toEqual([]);
  });

  it('spinach is green', () => {
    const bad = looks.filter((l) => /spinach/i.test(l.role) && (l.c < 0.07 || l.h < 125 || l.h > 165)).map((l) => `${l.id} ${l.role}`);
    expect(bad).toEqual([]);
  });

  it('mushrooms are warm tan or browned, not olive', () => {
    const bad = looks.filter((l) => /mushroom/i.test(l.role) && (l.c < 0.06 || l.h > 85)).map((l) => `${l.id} ${l.role}`);
    expect(bad).toEqual([]);
  });
});
