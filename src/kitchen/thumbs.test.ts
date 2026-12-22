import { afterEach, describe, expect, it } from 'vitest';
import { foodAssetsOn, setFoodAssets } from '../dishes/assets/foodAssets';
import { RAW_ASSETS } from '../ingredients/rawManifest';
import { thumb } from './tray';

const repainted = new Set(Object.keys(import.meta.glob('./thumbs/raw/*.webp')).map((path) => path.slice('./thumbs/raw/'.length, -'.webp'.length)));

describe('the tray cards show the ingredient that lands on the table', () => {
  const before = foodAssetsOn();
  afterEach(() => setFoodAssets(before));

  it('every ingredient shown from Blender has its own repainted card', () => {
    for (const { id, status } of RAW_ASSETS) if (status === 'ready') expect(repainted.has(id), id).toBe(true);
  });

  it('with assets off, every card is the original one', () => {
    for (const { id } of RAW_ASSETS) {
      setFoodAssets(false);
      const original = thumb(id);
      expect(original, id).not.toBe('');
      setFoodAssets(true);
      expect(thumb(id) !== original, id).toBe(repainted.has(id));
    }
  });
});
