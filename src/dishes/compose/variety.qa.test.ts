import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { COURSES, LIMITS, varietyStats } from './variety';
import { foodAssetsOn, setFoodAssets } from '../assets/foodAssets';

// (The assets are on by default now: these limits are read off the coded kitchen, so they are turned off here.)
let wasOn = true;
beforeAll(() => {
  wasOn = foodAssetsOn();
  setFoodAssets(false);
});
afterAll(() => setFoodAssets(wasOn));

declare const process: { env: Record<string, string | undefined> };
const nodeFs = 'node:fs';

describe('variety (R13)', () => {
  for (const [course, taste] of COURSES)
    for (const wild of [0, 100]) {
      const key = `${course} ${wild}`;
      it(`${key}: varied titles and archetypes, every protein named`, () => {
        const v = varietyStats(course, taste, wild);
        const limit = LIMITS[key];
        const n = v.tables;
        const report = `${key}: ${v.titles} titles, top "${v.topTitle[0]}" ${v.topTitle[1]}, ten commonest ${(v.top10Share * 100).toFixed(1)}%, ${v.archetypes.slice(0, 4).map(([a, c]) => `${a} ${c}`).join(', ')}`;
        expect(v.titles / n, report).toBeGreaterThanOrEqual(limit.titles);
        expect(v.topTitle[1] / n, report).toBeLessThanOrEqual(limit.top);
        expect(v.top10Share, report).toBeLessThanOrEqual(limit.top10);
        expect(v.archetypes[0][1] / n, report).toBeLessThanOrEqual(limit.arch);
        for (const most of [limit.most, limit.most2]) if (most) expect((v.archetypes.find(([a]) => a === most[0])?.[1] ?? 0) / n, report).toBeLessThanOrEqual(most[1]);
        expect(v.proteinUnnamed, report).toEqual([]);
      });
    }


  it('reports', async () => {
    if (!process.env.WRITE_VARIETY) return;
    const { writeFileSync } = (await import(/* @vite-ignore */ nodeFs)) as { writeFileSync: (path: string, data: string) => void };
    const out: Record<string, unknown> = {};
    for (const [course, taste] of COURSES) for (const wild of [0, 100]) out[`${course} ${wild}`] = varietyStats(course, taste, wild);
    writeFileSync(process.env.WRITE_VARIETY, JSON.stringify(out, null, 1));
  }, 600000);
});
