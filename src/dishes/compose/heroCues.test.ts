import { beforeAll, describe, expect, it } from 'vitest';
import { heroVariants } from '../assets/foodAssets';
import { loadAssets } from './boards';
import { HERO_CUES } from './heroCues';
import { heroById } from './heroes';

const nodeFs = 'node:fs';
const { readFileSync } = await import(/* @vite-ignore */ nodeFs);
beforeAll(() => loadAssets((path) => readFileSync(new URL(`../../../${path}`, import.meta.url))), 60000);

describe('each dish shows its telling cues', () => {
  it.each(Object.entries(HERO_CUES))('%s', (id, cues) => {
    const hero = heroById(id);
    const used = new Set(hero.only ? Object.values(hero.only).flat() : [...heroVariants(id)!.keys()]);
    const missing: string[] = [];
    for (const [name, { shells, slots }] of heroVariants(id)!) {
      if (!used.has(name)) continue;
      for (const { cue, by } of cues!) {
        const there = by.startsWith('slot:') ? slots.some((s) => s.name === by.slice(5)) : by.split('|').some((role) => shells.some((s) => s.role === role) || hero.pours?.some((p) => p.role === role));
        if (!there) missing.push(`${name}: ${cue} (${by})`);
      }
    }
    expect(missing, missing.join('\n')).toEqual([]);
  });
});
