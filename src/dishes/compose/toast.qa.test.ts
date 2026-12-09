import { beforeAll, describe, expect, it } from 'vitest';
import { CATALOG } from '../catalog';
import { LAST_QA, composedDish } from './build';
import { TRACES } from './traces';
import { loadPhysics } from '../kit/physics';
import { seedFromId } from '../../ingredients/forms/kit/random';
import type { FormBuilder } from '../../ingredients/forms/kit/piece';

/** R13: every topping of a catalogue toast lies on its toast, never on the board in front of it. */
describe('catalog toast toppings', () => {
  beforeAll(async () => {
    await loadPhysics();
  });

  it('every topping piece sits on the toast', () => {
    const toasts = CATALOG.filter((idea) => TRACES[idea.id] && idea.big.split(':')[1]?.startsWith('toast'));
    expect(toasts.length).toBeGreaterThan(5);
    const off: string[] = [];
    for (const idea of toasts) {
      const dish = composedDish(idea);
      (dish.entry.form as FormBuilder)({ state: 'whole', seed: seedFromId(dish.entry.spec.id) >>> 0 });
      const qa = LAST_QA.get(idea.id)!;
      if (qa.offToast?.length) off.push(`${idea.id}: ${qa.offToast.join(', ')}`);
    }
    expect(off).toEqual([]);
  }, 300000);
});
