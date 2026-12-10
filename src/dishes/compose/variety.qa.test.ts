import { describe, expect, it } from 'vitest';

declare const process: { env: Record<string, string | undefined> };
const nodeFs = 'node:fs';
import { TRAITS } from '../../ingredients/traits';
import { seededRandom } from '../../ingredients/forms/kit/random';
import { cookSeed, pickDish, namedIn, type CookChoices } from './pick';

/**
 * R13 (round 12 Part 4): different tables give different dishes. Every single ingredient, every
 * pair and 500 seeded triples (965 tables) for each course with its usual taste, at Wild 0 and
 * Wild 100, seed 0 (the first Cook press).
 */
const PANTRY = Object.keys(TRAITS).filter((id) => id !== 'sauce');

export function varietyTables(): string[][] {
  const tables: string[][] = PANTRY.map((id) => [id]);
  for (let i = 0; i < PANTRY.length; i++) for (let j = i + 1; j < PANTRY.length; j++) tables.push([PANTRY[i], PANTRY[j]]);
  const random = seededRandom(0x5eed13);
  const seen = new Set<string>();
  while (seen.size < 500) {
    const pick = new Set<string>();
    while (pick.size < 3) pick.add(PANTRY[Math.floor(random() * PANTRY.length)]);
    const t = [...pick];
    const key = [...t].sort().join(',');
    if (seen.has(key)) continue;
    seen.add(key);
    tables.push(t);
  }
  return tables;
}

export interface VarietyStats {
  tables: number;
  titles: number;
  singleTitles: number;
  topTitle: [string, number];
  top10Share: number;
  archetypes: [string, number][];
  proteinUnnamed: string[];
  top: [string, number, string[]][];
}

export function varietyStats(course: string, taste: string, wild: number): VarietyStats {
  const titles = new Map<string, number>();
  const examples = new Map<string, string[]>();
  const archetypes = new Map<string, number>();
  const proteinUnnamed: string[] = [];
  const tables = varietyTables();
  for (const ids of tables) {
    const choices: CookChoices = { course, taste, wild };
    const idea = pickDish(ids, choices, cookSeed(ids, choices, 0), { attempt: 0 });
    titles.set(idea.title, (titles.get(idea.title) ?? 0) + 1);
    examples.set(idea.title, [...(examples.get(idea.title) ?? []), ids.join(',')]);
    const arch = idea.layout ?? 'catalogue';
    archetypes.set(arch, (archetypes.get(arch) ?? 0) + 1);
    // (A world dish keeps its real name: an Asado, a Turkish Cilbir.)
    if (['steak', 'salmon', 'chicken', 'eggs'].includes(ids[0]) && !idea.world && !namedIn(idea.title.toLowerCase(), ids[0])) proteinUnnamed.push(`${ids.join(',')}: ${idea.title}`);
  }
  const byCount = [...titles.entries()].sort((a, b) => b[1] - a[1]);
  return {
    tables: tables.length,
    titles: titles.size,
    singleTitles: byCount.filter(([, n]) => n === 1).length,
    topTitle: byCount[0],
    top10Share: byCount.slice(0, 10).reduce((s, [, n]) => s + n, 0) / tables.length,
    archetypes: [...archetypes.entries()].sort((a, b) => b[1] - a[1]),
    proteinUnnamed,
    top: byCount.slice(0, 12).map(([t, n]) => [t, n, (examples.get(t) ?? []).slice(0, 6)]),
  };
}

const COURSES: [string, string][] = [['Starter', 'Savoury'], ['Main', 'Savoury'], ['Dessert', 'Sweet'], ['Snack', 'Both']];

/**
 * The limits, each just under what R13 achieves (the 3 Dec numbers in brackets, Wild 0): the least
 * share of distinct titles, the most share for the commonest title, for the ten commonest, and for the
 * commonest archetype; then the brief's own limits for one archetype.
 */
const LIMITS: Record<string, { titles: number; top: number; top10: number; arch: number; most?: [string, number]; most2?: [string, number] }> = {
  // Starter: commonest title under 3% (3.7%).
  'Starter 0': { titles: 0.68, top: 0.012, top10: 0.08, arch: 0.3 },
  'Starter 100': { titles: 0.68, top: 0.01, top10: 0.07, arch: 0.56 },
  // Main: commonest archetype under 55% (circular plate 66%).
  'Main 0': { titles: 0.62, top: 0.025, top10: 0.09, arch: 0.549, most: ['circular-plate', 0.549] },
  'Main 100': { titles: 0.57, top: 0.026, top10: 0.09, arch: 0.83 },
  // Dessert: three times the distinct titles (82), no title over 3% (7.6%), the ten commonest under 30%
  // (59%), tart under 55% (90%). (Tarts and pancakes lead, being built dishes; see construction.qa.)
  // (R13 follow-up: a table with nothing sweet is a tart or pancakes again, built dishes, for the built
  // share (construction.qa); still well inside the brief's limits: 376 titles, tart 31%.)
  'Dessert 0': { titles: 0.385, top: 0.027, top10: 0.21, arch: 0.39, most: ['tart', 0.32] },
  'Dessert 100': { titles: 0.6, top: 0.015, top10: 0.11, arch: 0.4, most: ['tart', 0.34] },
  // Snack: pancakes under 35% (48%), the ten commonest under 30% (43%). R13 follow-up: toast under 40%
  // at Wild 0 (52%), a snack led by a fruit is pancakes and a potato, cheese or egg one may bake; at
  // Wild 100 those tables take toast, the other choice.
  'Snack 0': { titles: 0.585, top: 0.03, top10: 0.14, arch: 0.395, most: ['toast-board', 0.395], most2: ['pancake-stack', 0.25] },
  'Snack 100': { titles: 0.58, top: 0.02, top10: 0.12, arch: 0.54, most: ['pancake-stack', 0.32] },
};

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
