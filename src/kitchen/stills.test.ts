import { describe, expect, it } from 'vitest';
import { REGISTRY } from '../ingredients/registry';

const stills = new Set(Object.keys(import.meta.glob('./stills/*.webp')).map((path) => path.slice('./stills/'.length, -'.webp'.length)));

describe('the first picture of the kitchen', () => {
  it('is there for every ingredient the table can start with (scripts/kitchen-stills.mjs)', () => {
    for (const { spec } of REGISTRY.filter((entry) => !entry.shelved)) expect(stills.has(spec.id), spec.id).toBe(true);
  });
});
