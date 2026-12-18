/**
 * The hero dishes (heroes.ts), with the Blender assets on: every shell is solid, every hero rests on
 * its ware and holds its fillings, every table ingredient is in it and named, the same table always
 * gives the same dish, and the variety and construction sweeps keep the limits they have with the
 * assets off. HERO=burger,taco checks only those heroes (and leaves the sweeps out).
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FormBuilder } from '../../ingredients/forms/kit/piece';
import { seedFromId, seededRandom } from '../../ingredients/forms/kit/random';
import { TRAITS } from '../../ingredients/traits';
import { heroVariants, registerFoodAssets, registerHero, setFoodAssets, setForcedHero } from '../assets/foodAssets';
import { FOOD_ASSETS } from '../assets/manifest';
import type { DishIdea } from '../catalog';
import { LAST_QA, composedDish } from './build';
import { LOOSE_CAP, isBuilt } from './construction';
import { HEROES } from './heroList';
import { assignHero, type HeroSpec } from './heroes';
import { cookSeed, namedIn, pickDish, type CookChoices } from './pick';
import { RESTING } from './rest';
import { COURSES, LIMITS, varietyStats, varietyTables } from './variety';

declare const process: { env: Record<string, string | undefined> };
const nodeFs = 'node:fs';
const { readFileSync } = await import(/* @vite-ignore */ nodeFs);
const read = (file: string): ArrayBuffer => new Uint8Array(readFileSync(new URL(`../../../public/assets/food/${file}`, import.meta.url))).buffer;

const only = process.env.HERO?.split(',');
const checked = HEROES.filter((h) => !only || only.includes(h.id));
const MESHES = 20;
const PROGRAMS = 9;

beforeAll(async () => {
  await registerFoodAssets(Object.fromEntries(FOOD_ASSETS.map(({ file }) => [file, read(file)])));
  for (const hero of HEROES) await registerHero(hero.id, read(`hero-${hero.id}.glb`));
  setFoodAssets(true);
  RESTING.measure = true;
}, 60000);
afterAll(() => {
  setFoodAssets(false);
  setForcedHero(undefined);
  RESTING.measure = false;
});

const course = (hero: HeroSpec) => hero.courses.split(' ')[0].replace(/^./, (c) => c.toUpperCase());
const choicesFor = (hero: HeroSpec): CookChoices => ({ course: course(hero), taste: hero.sweet ? 'Sweet' : 'Savoury', wild: 0 });

/** What is wrong with a dish as built: rest, size, budget, and that every ingredient is in it and named. */
function problemsOf(idea: DishIdea, table: string[]): string[] {
  const dish = composedDish(idea);
  const parts = (dish.entry.form as FormBuilder)({ state: 'whole', seed: seedFromId(dish.entry.spec.id) >>> 0 });
  const qa = LAST_QA.get(idea.id)!;
  const entry = dish.entry as { skin?: { kind?: string }; partSkins?: Record<string, { kind?: string }> };
  const programs = new Set(parts.map((p, n) => `${n === 0 ? entry.skin?.kind : entry.partSkins?.[p.role]?.kind ?? (p.geometry.getAttribute('uv') ? 'leaf' : 'none')}${p.doubleSided ? '+2' : ''}`));
  const inIt = new Set([...[idea.big, ...idea.medium, ...idea.small].map((p) => p.split(':')[0]), ...(idea.blended ?? [])]);
  const points = parts.reduce((sum, p) => sum + p.geometry.getAttribute('position').count, 0);
  return [
    ...(qa.hovering ?? []).map((h) => `hovering ${h}`),
    ...(qa.overhanging ?? []).map((h) => `off the ware ${h}`),
    (qa.loosePieces?.length ?? 0) > LOOSE_CAP ? `${qa.loosePieces!.length} loose` : '',
    parts.length > MESHES ? `${parts.length} meshes` : '',
    programs.size > PROGRAMS ? `${programs.size} programs` : '',
    points > 160000 ? `${points} points` : '',
    ...table.filter((id) => !idea.blended?.includes(id) && !qa.served?.includes(id)).map((id) => `${id} not on the plate`),
    ...table.filter((id) => !inIt.has(id)).map((id) => `${id} not in the dish`),
    ...table.filter((id) => !namedIn(`${idea.title} ${idea.description}`.toLowerCase(), id)).map((id) => `${id} not named`),
    ...idea.big.length ? [] : ['no star'],
    /—|undefined|\{\}/.test(`${idea.title} ${idea.description}`) ? `words: ${idea.title}: ${idea.description}` : '',
    idea.title.length > 32 ? `title over 32: ${idea.title}` : '',
    parts.some((p) => Array.from(p.geometry.getAttribute('position').array as ArrayLike<number>).some((v) => !Number.isFinite(v))) ? 'a point that is not a number' : '',
  ].filter(Boolean);
}

describe.each(checked)('hero $id', (hero) => {
  it('has solid shells, its slots, and tables that make it', () => {
    const variants = heroVariants(hero.id)!;
    expect(variants.size).toBe(hero.variants);
    const bad: string[] = [];
    for (const [name, v] of variants) {
      for (const shell of v.shells) {
        const pos = shell.geometry.getAttribute('position');
        const index = shell.geometry.getIndex()!;
        const edges = new Map<string, number>();
        let volume = 0;
        for (let t = 0; t < index.count; t += 3) {
          const [a, b, c] = [0, 1, 2].map((k) => index.getX(t + k));
          for (const [p, q] of [[a, b], [b, c], [c, a]]) {
            const key = p < q ? `${p},${q}` : `${q},${p}`;
            edges.set(key, (edges.get(key) ?? 0) + (p < q ? 1 : 1000));
          }
          const P = (i: number) => [pos.getX(i), pos.getY(i), pos.getZ(i)];
          const [A, B, C] = [P(a), P(b), P(c)];
          volume += (A[0] * (B[1] * C[2] - B[2] * C[1]) + A[1] * (B[2] * C[0] - B[0] * C[2]) + A[2] * (B[0] * C[1] - B[1] * C[0])) / 6;
        }
        // (1001: once each way, as two neighbours that face the same side share an edge.)
        const wrong = [...edges.values()].filter((n) => n !== 1001).length;
        if (wrong || volume <= 0) bad.push(`${name} ${shell.group}~${shell.role}: ${wrong} bad edges, volume ${volume.toFixed(2)}`);
      }
    }
    expect(bad, bad.join('\n')).toEqual([]);
  });

  it('rests on its ware, holds its fillings, and names every ingredient', () => {
    const tables = varietyTables().filter((t) => assignHero(hero, t));
    expect(tables.length, 'tables that make it').toBeGreaterThan(0);
    const random = seededRandom(seedFromId(hero.id));
    const some = [tables[0], ...Array.from({ length: hero.variants + 1 }, () => tables[Math.floor(random() * tables.length)])];
    const bad: string[] = [];
    setForcedHero(hero.id);
    some.forEach((table, i) => {
      setFoodAssets(true, (i % hero.variants) + 1);
      const choices = choicesFor(hero);
      const idea = pickDish(table, choices, cookSeed(table, choices, 0));
      const again = pickDish(table, choices, cookSeed(table, choices, 0));
      expect(JSON.stringify(again)).toBe(JSON.stringify(idea));
      for (const what of problemsOf(idea, table)) bad.push(`${table.join(',')} ${idea.hero?.variant}: ${what}`);
    });
    setFoodAssets(true);
    setForcedHero(undefined);
    expect(bad, bad.join('\n')).toEqual([]);
  }, 120000);
});

describe.skipIf(!!only)('heroes over every table', () => {
  for (const [course, taste] of COURSES)
    for (const wild of [0, 100]) {
      const key = `${course} ${wild}`;
      it(`variety ${key}: the limits hold with the heroes on`, () => {
        const v = varietyStats(course, taste, wild);
        const limit = LIMITS[key];
        const heroes = v.archetypes.filter(([a]) => a.startsWith('hero-')).reduce((sum, [, n]) => sum + n, 0);
        const report = `${key}: ${v.titles} titles, ${((heroes / v.tables) * 100).toFixed(0)}% heroes, top "${v.topTitle[0]}" ${v.topTitle[1]}, ten commonest ${(v.top10Share * 100).toFixed(1)}%, ${v.archetypes.slice(0, 8).map(([a, c]) => `${a} ${c}`).join(', ')}`;
        console.log(report);
        expect(v.titles / v.tables, report).toBeGreaterThanOrEqual(limit.titles);
        expect(v.topTitle[1] / v.tables, report).toBeLessThanOrEqual(limit.top);
        expect(v.top10Share, report).toBeLessThanOrEqual(limit.top10);
        expect(v.archetypes[0][1] / v.tables, report).toBeLessThanOrEqual(limit.arch);
        for (const most of [limit.most, limit.most2]) if (most) expect((v.archetypes.find(([a]) => a === most[0])?.[1] ?? 0) / v.tables, report).toBeLessThanOrEqual(most[1]);
        expect(v.proteinUnnamed, report).toEqual([]);
      }, 600000);
    }

  it('construction: built dishes, every ingredient used and named', () => {
    const ids = Object.keys(TRAITS).filter((id) => !['sauce', 'herb'].includes(id));
    const random = seededRandom(0x5eed);
    const courses = ['Starter', 'Main', 'Dessert', 'Snack'];
    const tastes = ['Savoury', 'Sweet', 'Both'];
    const failing: string[] = [];
    let generated = 0, built = 0, heroes = 0;
    for (let k = 0; k < 160; k++) {
      const n = 1 + Math.floor(random() * 3);
      const table: string[] = [];
      while (table.length < n) {
        const id = ids[Math.floor(random() * ids.length)];
        if (!table.includes(id)) table.push(id);
      }
      const choices: CookChoices = { course: courses[k % 4], taste: tastes[Math.floor(random() * 3)], wild: Math.round(random() * 10) * 10 };
      const idea = pickDish(table, choices, cookSeed(table, choices, Math.floor(random() * 6)));
      if (idea.ware === 'glass') continue;
      if (!idea.world) {
        generated++;
        // (A plated dish counts when it has its base, hero and binder; construction.qa holds it to more.)
        if (isBuilt(idea.construction)) built++;
      }
      if (!idea.hero) continue;
      heroes++;
      const problems = problemsOf(idea, table);
      if (problems.length) failing.push(`${table.join(',')} ${choices.course} ${choices.wild}: ${idea.title} (${idea.hero.id} ${idea.hero.variant}): ${problems.join('; ')}`);
    }
    console.log(`hero construction: ${built}/${generated} built, ${heroes} heroes`);
    expect(failing, failing.join('\n')).toEqual([]);
    expect(built / generated).toBeGreaterThanOrEqual(0.5);
  }, 3600000);
});
