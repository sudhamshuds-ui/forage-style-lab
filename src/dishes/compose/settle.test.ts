/**
 * Which parts of each hero's model move as one when it is set down (settle.ts), kept in heroGroups.json so the
 * kitchen need not work it out. Run with WRITE_GROUPS=1 after a model changes.
 */
import { beforeAll, expect, it } from 'vitest';
import { heroVariants } from '../assets/foodAssets';
import { loadAssets } from './boards';
import { HEROES } from './heroList';
import { findGroups, fixedParts, type Baked } from './settle';

declare const process: { env: Record<string, string | undefined> };
const nodeFs = 'node:fs';
const { readFileSync, writeFileSync } = await import(/* @vite-ignore */ nodeFs);
const at = (path: string) => new URL(`../../../${path}`, import.meta.url);
const FILE = 'src/dishes/assets/heroGroups.json';

beforeAll(async () => loadAssets((path) => readFileSync(at(path))), 60000);

it('the groups of every model are as kept', () => {
  const now: Baked = {};
  for (const hero of HEROES)
    for (const [v, { shells }] of heroVariants(hero.id)!) {
      const groups = findGroups(fixedParts(shells).map((s) => s.geometry));
      // (A model that is all one thing needs no entry.)
      if (new Set(groups.flat()).size > 1) now[`${hero.id} ${v}`] = groups;
    }
  if (process.env.WRITE_GROUPS) writeFileSync(at(FILE), `{\n${Object.entries(now).map(([k, v]) => `"${k}": ${JSON.stringify(v)}`).join(',\n')}\n}\n`);
  else expect(now).toEqual(JSON.parse(readFileSync(at(FILE), 'utf8')));
}, 300000);
