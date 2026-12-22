/**
 * With the Blender assets off (`?assets=0`), every raw ingredient is the coded form it was before the
 * raw assets existed, to the last bit. Both pages (standard Forage and the kitchen) make their
 * ingredients with `createSubject`, so this one test covers both.
 * The baseline was written at a38828e (`WRITE_RAW_PARITY=1 npx vitest run src/ingredients/raw.parity.test.ts`);
 * rewrite it only when a change to a coded form is meant.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Mesh } from 'three';
import { foodAssetsOn, setFoodAssets } from '../dishes/assets/foodAssets';
import { defaultSettings } from '../params';
import { EFFECT_STACK } from '../shading/effects';
import { StylizedLook } from '../shading/stylizedMaterial';
import { REGISTRY } from './registry';
import { createSubject } from './subject';

declare const process: { env: Record<string, string | undefined> };
const nodeFs = 'node:fs';
const nodeCrypto = 'node:crypto';
const { readFileSync, writeFileSync, existsSync } = await import(/* @vite-ignore */ nodeFs);
const { createHash } = await import(/* @vite-ignore */ nodeCrypto);

let wasOn = true;
beforeAll(() => {
  wasOn = foodAssetsOn();
  setFoodAssets(false);
});
afterAll(() => setFoodAssets(wasOn));

const FILE = new URL('./raw.parity.json', import.meta.url);

/** Every mesh of the subject as it stands on the table: its name, its points and its place. */
function hashOf(id: string): string {
  const entry = REGISTRY.find((e) => e.spec.id === id)!;
  const subject = createSubject(entry, new StylizedLook(EFFECT_STACK));
  subject.update(defaultSettings(), true);
  subject.group.updateMatrixWorld(true);
  const hash = createHash('sha256').update(`${subject.turn}|${subject.radius.toFixed(6)}|${subject.contacts.length}`);
  subject.group.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    hash.update(`|${object.name}|${object.matrixWorld.elements.map((v: number) => v.toFixed(6)).join()}`);
    const { attributes, index } = object.geometry;
    for (const name of Object.keys(attributes).sort()) hash.update(name).update(new Uint8Array(Float32Array.from(attributes[name].array).buffer));
    if (index) hash.update(new Uint8Array(Uint32Array.from(index.array).buffer));
  });
  subject.dispose();
  return hash.digest('hex').slice(0, 16);
}

describe('raw ingredients with the assets off', () => {
  it('are the coded forms, to the last bit', () => {
    const now = Object.fromEntries(REGISTRY.map((entry) => [entry.spec.id, hashOf(entry.spec.id)]));
    expect(Object.keys(now)).toHaveLength(31);
    if (process.env.WRITE_RAW_PARITY || !existsSync(FILE)) writeFileSync(FILE, JSON.stringify(now, null, 1) + '\n');
    expect(now).toEqual(JSON.parse(readFileSync(FILE, 'utf8')));
  }, 300000);
});
