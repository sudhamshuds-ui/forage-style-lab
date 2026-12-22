/** Every Blender file is packed (scripts/compress-glbs.mjs), nothing in it was thinned out, and it reads. */
import { expect, it } from 'vitest';
import type { Mesh } from 'three';
import { readGlb } from './glb';

const nodeFs = 'node:fs';
const { readFileSync, readdirSync } = await import(/* @vite-ignore */ nodeFs);
const FOOD = new URL('../../../public/assets/food/', import.meta.url);

it('packs every file without quantizing or filtering, and reads it back', async () => {
  const bad: string[] = [];
  for (const file of readdirSync(FOOD).filter((name: string) => name.endsWith('.glb'))) {
    const bytes = new Uint8Array(readFileSync(new URL(file, FOOD))).buffer;
    const json = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 20, new DataView(bytes).getUint32(12, true))));
    if (!json.extensionsRequired?.includes('EXT_meshopt_compression')) bad.push(`${file} is not packed: run node scripts/compress-glbs.mjs`);
    if (json.bufferViews.some((view: { extensions?: Record<string, { filter?: string }> }) => view.extensions?.EXT_meshopt_compression.filter)) bad.push(`${file} uses a filter`);
    const names: string[] = [];
    (await readGlb(bytes)).traverse((object) => {
      const { geometry } = object as Mesh;
      if (!geometry) return void names.push(object.name);
      for (const [name, attribute] of Object.entries(geometry.attributes)) if (!(attribute.array instanceof Float32Array)) bad.push(`${file} ${object.name} ${name} is not float32`);
      if (!geometry.getIndex()?.count) bad.push(`${file} ${object.name} has no triangles`);
      if (Array.from(geometry.getIndex()!.array).some((i) => i >= geometry.getAttribute('position').count)) bad.push(`${file} ${object.name} names a point it does not have`);
    });
    if (names.length < 2) bad.push(`${file} is empty`);
  }
  expect(bad).toEqual([]);
});
