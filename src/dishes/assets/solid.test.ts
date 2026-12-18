/**
 * Every Blender asset is a solid body: its meshes together (a mushroom's skin and its cut faces)
 * close without a gap, every face looks outward. The kitchen paints one side only, so a face wound
 * the wrong way is a hole you see through. Leaves are open sheets, painted on both sides: they are
 * let off the open edges and the volume, nothing else.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { assetVariants, registerFoodAssets } from './foodAssets';
import { FOOD_ASSETS } from './manifest';

const nodeFs = 'node:fs';
const { readFileSync } = await import(/* @vite-ignore */ nodeFs);

/** Open leaf shells, by family and variant. */
const THIN_SHELLS = new Set(FOOD_ASSETS.flatMap((family) => (family.thin ?? []).map((name) => `${family.id}/${name}`)));

beforeAll(async () => {
  const bytes: Record<string, ArrayBuffer> = {};
  for (const { file } of FOOD_ASSETS) bytes[file] = new Uint8Array(readFileSync(new URL(`../../../public/assets/food/${file}`, import.meta.url))).buffer;
  await registerFoodAssets(bytes);
});

describe.each(FOOD_ASSETS)('$id is solid', (family) => {
  it.each(Object.keys(family.sizeCm))('%s', (name) => {
    const points = new Map<string, number>();
    const at: number[][] = [];
    // Each edge by its two points, with how often it runs each way.
    const edges = new Map<string, [number, number]>();
    let volume = 0;
    for (const { geometry } of assetVariants(family.id)!.get(name)!.meshes) {
      const pos = geometry.getAttribute('position');
      const index = geometry.getIndex()!;
      const point = (i: number) => {
        const p = [pos.getX(i), pos.getY(i), pos.getZ(i)];
        const key = p.map((v) => Math.round(v * 2000)).join();
        let n = points.get(key);
        if (n === undefined) points.set(key, (n = at.push(p) - 1));
        return n;
      };
      for (let t = 0; t < index.count; t += 3) {
        const [a, b, c] = [0, 1, 2].map((k) => point(index.getX(t + k)));
        if (a === b || b === c || c === a) continue;
        for (const [p, q] of [[a, b], [b, c], [c, a]]) {
          const key = p < q ? `${p},${q}` : `${q},${p}`;
          const e = edges.get(key) ?? edges.set(key, [0, 0]).get(key)!;
          e[p < q ? 0 : 1]++;
        }
        const [A, B, C] = [at[a], at[b], at[c]];
        volume += (A[0] * (B[1] * C[2] - B[2] * C[1]) + A[1] * (B[2] * C[0] - B[0] * C[2]) + A[2] * (B[0] * C[1] - B[1] * C[0])) / 6;
      }
    }
    const all = [...edges.values()];
    const thin = THIN_SHELLS.has(`${family.id}/${name}`);
    expect({
      open: thin ? 0 : all.filter(([p, q]) => p + q === 1).length,
      crossed: all.filter(([p, q]) => p + q > 2).length,
      sameWay: all.filter(([p, q]) => p + q === 2 && p !== q).length,
      insideOut: !thin && volume <= 0,
    }).toEqual({ open: 0, crossed: 0, sameWay: 0, insideOut: false });
  });
});
