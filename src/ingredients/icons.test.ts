import { describe, expect, it } from 'vitest';
import { ingredientIcon } from './icons';
import { REGISTRY } from './registry';

describe('ingredient icons', () => {
  it('every ingredient in the pantry has its own', () => {
    const icons = REGISTRY.filter((entry) => !entry.shelved).map((entry) => [entry.spec.id, ingredientIcon(entry.spec.id)]);
    expect(icons.filter(([, icon]) => !icon).map(([id]) => id)).toEqual([]);
    expect(new Set(icons.map(([, icon]) => icon)).size).toBe(icons.length);
  });
});
