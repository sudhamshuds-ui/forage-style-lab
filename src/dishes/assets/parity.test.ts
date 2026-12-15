/**
 * With the Blender assets off, the kitchen must build exactly what it built before they existed:
 * 40 fixed tables over the four courses give the same idea and the same geometry, to the last bit.
 * The baseline was written at fbf6c1c (`WRITE_PARITY=1 npx vitest run src/dishes/assets/parity.test.ts`);
 * rewrite it only when a change to the coded dishes is meant.
 */
import { describe, expect, it } from 'vitest';
import { composedDish } from '../compose/build';
import { cookSeed, pickDish, type CookChoices } from '../compose/pick';
import { seedFromId, seededRandom } from '../../ingredients/forms/kit/random';
import { TRAITS } from '../../ingredients/traits';
import type { FormBuilder } from '../../ingredients/forms/kit/piece';

declare const process: { env: Record<string, string | undefined> };
// (The project has no Node types: the names are kept in variables, as in plans.test.ts.)
const nodeFs = 'node:fs';
const nodeCrypto = 'node:crypto';
const { readFileSync, writeFileSync } = await import(/* @vite-ignore */ nodeFs);
const { createHash } = await import(/* @vite-ignore */ nodeCrypto);

const FILE = new URL('./parity.json', import.meta.url);
const COURSES = ['Starter', 'Main', 'Dessert', 'Snack'];
const TASTE: Record<string, string> = { Starter: 'Savoury', Main: 'Savoury', Dessert: 'Sweet', Snack: 'Both' };

function hashes(): Record<string, string> {
  const ids = Object.keys(TRAITS).sort();
  const random = seededRandom(20261215);
  const out: Record<string, string> = {};
  for (let i = 0; i < 40; i++) {
    const table = new Set<string>();
    const size = 1 + (i % 3);
    while (table.size < size) table.add(ids[Math.floor(random() * ids.length)]);
    const course = COURSES[i % 4];
    const choices = { course, taste: TASTE[course], wild: i % 8 < 4 ? 0 : 100 } as CookChoices;
    const idea = pickDish([...table], choices, cookSeed([...table], choices, 0));
    const dish = composedDish(idea);
    const pieces = (dish.entry.form as FormBuilder)({ state: 'whole', seed: seedFromId(dish.entry.spec.id) >>> 0 });
    const hash = createHash('sha256').update(`${idea.id}|${dish.title}`);
    for (const p of pieces) {
      hash.update(p.role);
      for (const name of Object.keys(p.geometry.attributes).sort()) hash.update(name).update(new Uint8Array(Float32Array.from(p.geometry.getAttribute(name).array).buffer));
    }
    out[`${i} ${[...table].join(',')} ${course} ${choices.wild}`] = `${idea.id} ${hash.digest('hex').slice(0, 16)}`;
  }
  return out;
}

describe('assets off', () => {
  it('gives the same ideas and the same geometry as before the assets', () => {
    const now = hashes();
    if (process.env.WRITE_PARITY) writeFileSync(FILE, JSON.stringify(now, null, 1) + '\n');
    expect(now).toEqual(JSON.parse(readFileSync(FILE, 'utf8')));
  }, 600000);
});
