/**
 * The raw ingredients modelled in Blender, checked as both pages use them: the coded form's roles and
 * maps, real size, on the table, within the ingredient's triangle budget, nothing floating.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { foodAssetsOn, setFoodAssets } from '../dishes/assets/foodAssets';
import { TRIANGLE_BUDGET, allFinite, bodyPieces, boundsOf, signedVolume, sizeInCm, triangleCount } from './forms/kit/checks';
import type { FormPiece } from './forms/kit/piece';
import { seedFromId } from './forms/kit/random';
import { LAYOUT_COUNT } from './layout';
import { rawPieces, rawReady, registerRawAsset } from './rawAssets';
import { RAW_ASSETS } from './rawManifest';
import { REGISTRY } from './registry';

const nodeFs = 'node:fs';
const { readFileSync } = await import(/* @vite-ignore */ nodeFs);

let wasOn = true;
beforeAll(() => {
  wasOn = foodAssetsOn();
  setFoodAssets(true);
});
afterAll(() => setFoodAssets(wasOn));

const entryOf = (id: string) => REGISTRY.find((entry) => entry.spec.id === id)!;
const mapsOf = (pieces: FormPiece[]) => {
  const out: Record<string, string> = {};
  for (const piece of pieces) out[piece.role] = [...Object.keys(piece.geometry.attributes).filter((name) => name !== 'position' && name !== 'normal').sort(), piece.doubleSided ? 'two sides' : '', piece.keepNormals ? 'decal' : ''].filter(Boolean).join(' ');
  return out;
};

it('has one asset for every ingredient', () => {
  expect(RAW_ASSETS.map(({ id }) => id).sort()).toEqual(REGISTRY.map((entry) => entry.spec.id).sort());
});

describe.each(RAW_ASSETS.filter(({ id }) => typeof entryOf(id).form === 'function'))('$id', ({ id, roles }) => {
  it('names the roles and maps the coded form has', () => {
    const { form, spec } = entryOf(id);
    const coded = mapsOf((form as (o: { state: string; seed: number }) => FormPiece[])({ state: 'whole', seed: seedFromId(spec.id) }));
    // (The coded romaine keeps the normals of its core; the asset brings its own.)
    if (id === 'romaine') coded.head = coded.head.replace(' decal', '');
    const named = Object.fromEntries(roles.map((r) => [r.role, [r.leafMap ? 'leafMap' : '', r.own ? 'ownPos' : '', r.uv ? 'uv' : '', r.doubleSided ? 'two sides' : '', r.decal ? 'decal' : ''].filter(Boolean).join(' ')]));
    expect(named).toEqual(coded);
  });
});

const ready = RAW_ASSETS.filter(({ status }) => status === 'ready');
describe.each(ready.length ? ready : [undefined])('$id from Blender', (asset) => {
  if (!asset) return void it('has none yet', () => undefined);
  const { id, file, roles, variants } = asset;
  const { spec, budget } = entryOf(id);
  const members: FormPiece[][] = [];
  let kilobytes = 0;
  beforeAll(async () => {
    const b = readFileSync(new URL(`../../public/assets/food/${file}`, import.meta.url));
    kilobytes = b.byteLength / 1024;
    await registerRawAsset(id, b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
    expect(rawReady(id)).toBe(true);
    for (let m = 0; m < LAYOUT_COUNT[spec.layout]; m++) members.push(rawPieces(id, (seedFromId(id) + m * 7919) >>> 0)!);
  });

  it('is a small file with a variant for each member, and the coded roles', () => {
    expect(kilobytes).toBeLessThanOrEqual(900);
    expect(variants).toBe(LAYOUT_COUNT[spec.layout]);
    for (const pieces of members) expect([...new Set(pieces.map((piece) => piece.role))]).toEqual(roles.map(({ role }) => role));
    const first = members.map((pieces) => Array.from(pieces[0].geometry.getAttribute('position').array.slice(0, 30)).join());
    expect(new Set(first).size).toBe(members.length);
  });

  it('is its real size, within 10%, resting on the table, centred', () => {
    // (Members of a cluster vary a little round it, as the coded ones do.)
    const [hero] = members;
    sizeInCm(bodyPieces(hero)).forEach((cm, i) => expect(Math.abs(cm - spec.size_cm[i]) / spec.size_cm[i], `axis ${'xyz'[i]}: ${cm.toFixed(2)} cm`).toBeLessThan(0.1));
    for (const pieces of members) {
      const box = boundsOf(pieces);
      expect(box.min.y).toBeCloseTo(0, 5);
      expect((box.min.x + box.max.x) / 2).toBeCloseTo(0, 5);
      expect((box.min.z + box.max.z) / 2).toBeCloseTo(0, 5);
    }
  });

  it('is within its triangles, whole and facing outward, with nothing floating', () => {
    const [min, max] = budget ?? TRIANGLE_BUDGET[spec.archetype];
    for (const pieces of members) {
      expect(allFinite(pieces)).toBe(true);
      expect(triangleCount(pieces)).toBeGreaterThanOrEqual(min);
      expect(triangleCount(pieces)).toBeLessThanOrEqual(max);
      for (const piece of pieces.filter((p) => !p.doubleSided)) expect(signedVolume(piece), piece.role).toBeGreaterThan(0);
      for (const piece of pieces.slice(1)) {
        const box = boundsOf([piece]).expandByScalar(0.02);
        expect(pieces.some((other) => other !== piece && boundsOf([other]).intersectsBox(box)), piece.role).toBe(true);
      }
    }
  });
});
