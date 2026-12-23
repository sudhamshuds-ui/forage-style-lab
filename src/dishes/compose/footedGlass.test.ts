import { beforeAll, expect, it } from 'vitest';
import { feetSpots } from '../../ingredients/subject';
import { Group, Mesh } from 'three';
import { UNITS_PER_CM } from '../../ingredients/scale';
import { buildIdea, loadAssets } from './boards';
import { heroIdea } from './heroIdea';
import { heroVariants } from '../assets/foodAssets';

const { readFileSync } = await import(/* @vite-ignore */ 'node:fs' as string);
beforeAll(async () => loadAssets((path: string) => readFileSync(new URL(`../../../${path}`, import.meta.url))), 60000);

it('a dessert in a glass on a foot stands on it: a line on its stem, no hard shadow under it, a soft spot for each foot', () => {
  const seen: string[] = [];
  for (const [id, table] of [['sundae', ['strawberry', 'milk']], ['sorbet-coupe', ['strawberry', 'lemon']], ['milkshake', ['strawberry', 'milk']]] as const)
    for (const [v, { shells }] of heroVariants(id)!) {
      const feet = shells.filter((s) => s.role === 'glassHem').length;
      if (!feet) continue;
      const idea = heroIdea(id, [...table], 'dessert', 'sweet', 0);
      idea.hero!.variant = v;
      const { parts } = buildIdea(idea);
      expect(parts.some((p) => p.role === 'glassStem'), `${id} ${v}: a line on the stem`).toBe(true);
      const member = new Group();
      for (const p of parts) {
        p.geometry.computeBoundingBox();
        if (!/^plate/.test(p.role) && p.geometry.boundingBox!.min.y > 1.2 * UNITS_PER_CM) expect(!!p.noShadow, `${id} ${v}: ${p.role} throws a shadow`).toBe(true);
        const mesh = new Mesh(p.geometry);
        mesh.name = p.role;
        if (!/^plate/.test(p.role)) member.add(mesh);
      }
      const spots = feetSpots(member, 8);
      expect(spots.length, `${id} ${v}: one spot a foot`).toBe(feet);
      expect(spots.every((s) => s.soft), `${id} ${v}: soft`).toBe(true);
      seen.push(`${id} ${v}`);
    }
  expect(seen).toEqual(['sundae v01', 'sundae v02', 'sorbet-coupe v01', 'sorbet-coupe v02', 'milkshake v01']);
}, 120000);
