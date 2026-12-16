/**
 * The final round's patterns, swept over every hero on the tables that make it (docs/forage-specs,
 * `claude-prompt-blender-final.md`, G1 to G12): stacks touch, nothing is a big cube, fillings stay in their
 * cavity, sauces lie on the food, glasses hold what is in them, every dish has one vessel. The locked
 * dishes (golden.qa.test.ts) are only logged here.
 */
import { beforeAll, afterAll, describe, expect, it } from 'vitest';
import { Box3, Vector3 } from 'three';
import type { FormPiece } from '../../ingredients/forms/kit/piece';
import { seedFromId, seededRandom } from '../../ingredients/forms/kit/random';
import { heroVariants, setFoodAssets, setForcedHero } from '../assets/foodAssets';
import { Table } from '../kit/place';
import { boardDishes, buildIdea, cookBoard, loadAssets } from './boards';
import type { Laid } from './heroBuild';
import { HEROES } from './heroList';
import { assignHero, type HeroSpec } from './heroes';
import { cookSeed, pickDish, type CookChoices } from './pick';
import { RESTING } from './rest';
import { COURSES, varietyTables } from './variety';

const nodeFs = 'node:fs';
const { readFileSync } = await import(/* @vite-ignore */ nodeFs);
const read = (path: string): Uint8Array => readFileSync(new URL(`../../../${path}`, import.meta.url));

const live = HEROES.filter((h) => !h.dropped);
/** Heroes whose dishes the user locked: their models are kept as they are, so they are let off here. */
const locked = new Set<string>();

beforeAll(async () => {
  await loadAssets(read);
  setFoodAssets(true);
  RESTING.measure = true;
  for (const d of boardDishes(read)) if (d.status.startsWith('LOCK') && d.hero) locked.add(`${d.hero} v0${d.variant ?? 0}`);
  locked.add('stuffed-vegetable v03');
}, 60000);
afterAll(() => {
  RESTING.measure = false;
  setForcedHero(undefined);
  setFoodAssets(false);
});

const courseOf = (hero: HeroSpec) => hero.courses.split(' ')[0].replace(/^./, (c) => c.toUpperCase());
type Built = ReturnType<typeof buildIdea>;
const cooked = new Map<string, Built[]>();

/** A hero as two tables make it, in each of its variants. */
function dishesOf(hero: HeroSpec): Built[] {
  const kept = cooked.get(hero.id);
  if (kept) return kept;
  const tables = varietyTables().filter((t) => t.length > 1 && assignHero(hero, t));
  const random = seededRandom(seedFromId(`pattern ${hero.id}`));
  const out: Built[] = [];
  for (let v = 1; v <= hero.variants; v++)
    for (let k = 0; k < 2 && tables.length; k++) {
      const table = tables[Math.floor(random() * tables.length)];
      setFoodAssets(true, v);
      setForcedHero(hero.id);
      const choices: CookChoices = { course: courseOf(hero), taste: hero.sweet ? 'Sweet' : 'Savoury', wild: 0 };
      const idea = pickDish(table, choices, cookSeed(table, choices, 0));
      setForcedHero(undefined);
      if (idea.hero?.id === hero.id) out.push(buildIdea(idea));
    }
  setFoodAssets(true);
  cooked.set(hero.id, out);
  return out;
}

const box = (pieces: FormPiece[]): Box3 => {
  const b = new Box3();
  for (const p of pieces) (p.geometry.computeBoundingBox(), b.union(p.geometry.boundingBox!));
  return b;
};
const name = (d: Built) => `${d.idea.hero!.id} ${d.idea.hero!.variant} (${d.idea.table?.join(',')})`;
const open = (d: Built) => !locked.has(`${d.idea.hero!.id} ${d.idea.hero!.variant}`);
const everyDish = () => live.flatMap(dishesOf);

/** How far a piece's lowest point is over what it lies on (cm): below zero, it is pressed in. */
function gapUnder(l: Laid, all: Laid[]): number {
  const mates = l.mass ? all.filter((o) => o.mass === l.mass) : [l];
  const under = new Table(() => 0);
  under.add(all.filter((o) => !mates.includes(o)).flatMap((o) => o.pieces));
  let gap = Infinity;
  for (const m of mates)
    for (const p of m.pieces) {
      const pos = p.geometry.getAttribute('position');
      for (let i = 0; i < pos.count; i++) gap = Math.min(gap, pos.getY(i) - under.height(pos.getX(i), pos.getZ(i)));
    }
  return gap;
}

describe('pattern: the final round over every hero', () => {
  it('G1: nothing hovers, the pieces held by a model included', () => {
    const bad: string[] = [], let_off: string[] = [];
    for (const d of everyDish())
      for (const l of d.laid) {
        if (!l.pieces.length || l.what === 'ware') continue;
        const gap = gapUnder(l, d.laid);
        if (gap > 0.1) (open(d) ? bad : let_off).push(`${name(d)}: ${l.what} ${gap.toFixed(2)} cm`);
      }
    if (let_off.length) console.log(`locked, let off: ${let_off.join('; ')}`);
    expect(bad, bad.join('\n')).toEqual([]);
  }, 600000);

  it('G1: the layers of a stack touch, middle to middle', () => {
    const bad: string[] = [];
    for (const hero of live.filter((h) => h.layers))
      for (const d of dishesOf(hero)) {
        if (hero.cut?.includes(d.idea.hero!.variant)) continue;
        for (const l of d.laid.filter((x) => / top/.test(x.what))) {
          const b = box(l.pieces);
          const under = new Table(() => 0);
          under.add(d.laid.filter((o) => o !== l && !o.side && !/ (pour|egg|side)/.test(o.what) && box(o.pieces).min.y < b.min.y + 0.05).flatMap((o) => o.pieces));
          // Round the middle of the bread, its underside against the layer below.
          const [cx, cz, r] = [(b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2, Math.min(b.max.x - b.min.x, b.max.z - b.min.z) * 0.3];
          let near = Infinity;
          for (let k = 0; k < 12; k++) near = Math.min(near, b.min.y - under.height(cx + Math.cos(k * 2.4) * r * Math.sqrt(k / 12), cz + Math.sin(k * 2.4) * r * Math.sqrt(k / 12)));
          if (near > 0.3) bad.push(`${name(d)}: ${l.what} is ${near.toFixed(2)} cm over the layer below`);
        }
      }
    expect(bad, bad.join('\n')).toEqual([]);
  }, 600000);

  it('G2: no cubes of food', () => {
    const bad = everyDish().filter(open).flatMap((d) => [d.idea.big, ...d.idea.medium, ...d.idea.small].filter((p) => /:cube/.test(p) && !p.startsWith('butter')).map((p) => `${name(d)}: ${p}`));
    expect(bad, bad.join('\n')).toEqual([]);
  }, 600000);

  it('G3: a filling stays inside its cavity', () => {
    const bad: string[] = [];
    for (const hero of live.filter((h) => h.slots.some((s) => s.into)))
      for (const d of dishesOf(hero).filter(open)) {
        const shell = box(d.laid.filter((l) => l.what.startsWith(`${hero.id} `) && !l.side).flatMap((l) => l.pieces));
        const fill = d.laid.filter((l) => l.held && l.mass);
        if (!fill.length) {
          if (heroVariants(hero.id)!.get(d.idea.hero!.variant)!.shells.some((s) => s.role === 'fill')) bad.push(`${name(d)}: its cavity is empty`);
          continue;
        }
        const b = box(fill.flatMap((l) => l.pieces));
        const out = Math.max(shell.min.x - b.min.x, b.max.x - shell.max.x, shell.min.z - b.min.z, b.max.z - shell.max.z, shell.min.y - b.min.y);
        // (Pieces stand a little proud of a cut face, as they should.)
        if (out > 0.8) bad.push(`${name(d)}: ${out.toFixed(2)} cm outside`);
      }
    expect(bad, bad.join('\n')).toEqual([]);
  }, 600000);

  it('G4: bowls, trays and boxes are filled, and no compartment is empty', () => {
    const bad: string[] = [];
    for (const id of ['traybake', 'risotto', 'grain-bowl', 'poke-bowl', 'salad-bowl', 'bento'])
      for (const d of dishesOf(HEROES.find((h) => h.id === id)!)) {
        const shell = box(d.laid[0].pieces);
        const food = d.laid.filter((l) => l.what !== 'ware' && l.what !== 'herbs' && !l.what.endsWith(' shell') && !l.side);
        const b = box(food.flatMap((l) => l.pieces));
        const share = Math.min((b.max.x - b.min.x) / (shell.max.x - shell.min.x), (b.max.z - b.min.z) / (shell.max.z - shell.min.z));
        if (id === 'bento') {
          if (new Set(food.map((l) => l.mass)).size < 2) bad.push(`${name(d)}: an empty compartment`);
        } else if (share < (id === 'risotto' || id === 'salad-bowl' ? 0.58 : 0.66)) bad.push(`${name(d)}: ${(share * 100).toFixed(0)}% across`);
        if (b.min.x < shell.min.x || b.max.x > shell.max.x || b.min.z < shell.min.z || b.max.z > shell.max.z) bad.push(`${name(d)}: food outside the vessel ${[b.min.x - shell.min.x, shell.max.x - b.max.x, b.min.z - shell.min.z, shell.max.z - b.max.z].map((v) => v.toFixed(1))} ${food.map((l) => l.what)}`);
      }
    expect(bad, bad.join('\n')).toEqual([]);
  }, 600000);

  it('G5: a poured sauce lies on the food or runs down it, never over it in the air', () => {
    const bad: string[] = [];
    for (const hero of live.filter((h) => h.pours))
      for (const d of dishesOf(hero))
        for (const l of d.laid.filter((x) => x.what.endsWith(' pour'))) {
          const under = new Table(() => 0);
          under.add(d.laid.filter((o) => o !== l && o.what !== 'herbs').flatMap((o) => o.pieces));
          const pos = l.pieces[0].geometry.getAttribute('position');
          if (!l.pieces[0].geometry.getAttribute('normal')) l.pieces[0].geometry.computeVertexNormals();
          const up = l.pieces[0].geometry.getAttribute('normal');
          let off = 0;
          for (let i = 0; i < pos.count; i++) {
            // (A drip hangs beside the food: only what faces up is held to the surface.)
            if (up.getY(i) < 0.7) continue;
            const [x, z] = [pos.getX(i), pos.getZ(i)];
            let high = -Infinity;
            for (const [a, b] of [[0, 0], [0.45, 0], [-0.45, 0], [0, 0.45], [0, -0.45]]) high = Math.max(high, under.height(x + a, z + b));
            if (pos.getY(i) - high > 0.75) off++;
          }
          // (An icing that fills a bun's own spiral bridges its gaps: that share is let be.)
          if (off / pos.count > (hero.pours!.some((p) => p.wells) ? 0.12 : 0.02)) bad.push(`${name(d)}: ${l.pieces[0].role}, ${((off / pos.count) * 100).toFixed(0)}% of it in the air`);
        }
    expect(bad, bad.join('\n')).toEqual([]);
  }, 600000);

  it('G6: what is in a glass stays inside its walls', () => {
    const bad: string[] = [];
    for (const hero of live)
      for (const [v, variant] of heroVariants(hero.id)!) {
        const wall = variant.shells.filter((s) => s.role === 'glass2');
        for (const { geometry } of wall) {
          const g = box([{ role: '', geometry }]);
          const [cx, cz] = [(g.min.x + g.max.x) / 2, (g.min.z + g.max.z) / 2];
          // The glass's own outside radius at each height.
          const rim = new Map<number, number>();
          const pos = geometry.getAttribute('position');
          const at = (y: number) => Math.round(y * 2);
          for (let i = 0; i < pos.count; i++) rim.set(at(pos.getY(i)), Math.max(rim.get(at(pos.getY(i))) ?? 0, Math.hypot(pos.getX(i) - cx, pos.getZ(i) - cz)));
          const others = wall.filter((w) => w.geometry !== geometry).map((w) => box([{ role: '', geometry: w.geometry }]).getCenter(new Vector3()));
          for (const s of variant.shells) {
            if (!/^(scoop|sorbet|shake|cream|fruitFill|cheesecake|biscuit|granola|fill)\d*$/.test(s.role)) continue;
            const p = s.geometry.getAttribute('position');
            let out = 0;
            for (let i = 0; i < p.count; i++) {
              const r = Math.hypot(p.getX(i) - cx, p.getZ(i) - cz);
              const y = p.getY(i);
              if (others.some((o) => Math.hypot(p.getX(i) - o.x, p.getZ(i) - o.z) < r)) continue;
              if (r > 8 || y > g.max.y - 0.5 || y < g.min.y + 0.5) continue;
              const R = Math.max(rim.get(at(y)) ?? 0, rim.get(at(y) + 1) ?? 0, rim.get(at(y) - 1) ?? 0);
              if (R && r > R + 0.05 && r < R + 2.5) out++;
            }
            if (out > p.count * 0.01) bad.push(`${hero.id} ${v}: ${s.role} goes through the glass`);
          }
        }
      }
    expect(bad, bad.join('\n')).toEqual([]);
  }, 600000);

  it('G7: one vessel each, no wok, no cone of fries', () => {
    const bad: string[] = [];
    for (const d of everyDish()) {
      const hero = live.find((h) => h.id === d.idea.hero!.id)!;
      const shells = heroVariants(hero.id)!.get(d.idea.hero!.variant)!.shells;
      const ware = d.laid.find((l) => l.what === 'ware')!.pieces.length > 0;
      const own = !shells.some((s) => s.role === 'glass2') && shells.some((s) => ['iron', 'copper', 'granite', 'pot'].includes(s.role));
      if (own && ware && !['nachos', 'cinnamon-roll', 'fajitas'].includes(hero.id) && open(d)) bad.push(`${name(d)}: a pan on a plate`);
      if (!ware && !own && !shells.some((s) => /^(dish|dish2|stone|wood|steel|paperRed|boxOut|coconut|slateDish|glass2?|foil|tortilla)$/.test(s.role))) bad.push(`${name(d)}: no vessel`);
    }
    expect(bad, bad.join('\n')).toEqual([]);
  }, 600000);

  it('G9: a whole salmon fillet only where it is the star', () => {
    const bad = everyDish().filter((d) => d.idea.hero!.id !== 'salmon-veg').flatMap((d) => [d.idea.big, ...d.idea.medium, ...d.idea.small].filter((p) => p.startsWith('salmon:fillet')).map(() => name(d)));
    expect(bad, bad.join('\n')).toEqual([]);
  }, 600000);

  it('G10: cakes, baklava, mochi and milkshakes say their fruit by colour, not by cut fruit', () => {
    const bad = ['cake-slice', 'baklava', 'mochi', 'milkshake', 'eclair', 'donut', 'toffee-apple'].flatMap((id) => dishesOf(HEROES.find((h) => h.id === id)!)).flatMap((d) => [d.idea.big, ...d.idea.medium, ...d.idea.small].filter((p) => /:(wedge|half|slice|wheel|cube)/.test(p)).map((p) => `${name(d)}: ${p}`));
    expect(bad, bad.join('\n')).toEqual([]);
  }, 600000);

  it('G11: burgers are whole, pizzas round, no paper round a wrap', () => {
    expect(HEROES.find((h) => h.id === 'burger')!.cut).toBeUndefined();
    const bad: string[] = [];
    for (const id of ['wrap', 'burrito-cut', 'shawarma', 'spring-rolls']) for (const [v, { shells }] of heroVariants(id)!) if (shells.some((s) => ['paper', 'foil'].includes(s.role))) bad.push(`${id} ${v}: paper`);
    for (const [v, { shells }] of heroVariants('pizza')!) {
      const b = box(shells.filter((s) => s.role === 'pastry').map((s) => ({ role: '', geometry: s.geometry })));
      const ratio = (b.max.x - b.min.x) / (b.max.z - b.min.z);
      if (ratio < 0.8 || ratio > 1.25) bad.push(`pizza ${v}: not round`);
    }
    expect(bad, bad.join('\n')).toEqual([]);
  });

  it('every piece laid is painted (none lost for want of a colour)', () => {
    const bad: string[] = [];
    for (const d of everyDish()) {
      const roles = new Set(d.laid.flatMap((l) => l.pieces.map((p) => p.role)));
      for (const role of roles) if (!(role in d.paint)) bad.push(`${name(d)}: ${role}`);
    }
    expect(bad, bad.join('\n')).toEqual([]);
  }, 600000);

  it('G12: every table gives a dish: a hero, or a composed plate', () => {
    const bad: string[] = [];
    for (const [course, taste] of COURSES)
      for (const table of varietyTables()) {
        const choices: CookChoices = { course, taste, wild: 0 };
        const idea = pickDish(table, choices, cookSeed(table, choices, 0));
        if (!idea.title || (!idea.hero && !idea.layout && !idea.archetype)) bad.push(`${course} ${table.join(',')}`);
        if (idea.hero && HEROES.find((h) => h.id === idea.hero!.id)?.dropped) bad.push(`${course} ${table.join(',')}: ${idea.hero.id} was dropped`);
      }
    expect(bad, bad.join('\n')).toEqual([]);
  }, 600000);

  it('the review boards: nothing on them floats', () => {
    const bad: string[] = [];
    for (const b of boardDishes(read)) {
      const d = cookBoard(b);
      if (!d.idea.hero) continue;
      for (const l of d.laid) {
        if (!l.pieces.length || l.what === 'ware') continue;
        const gap = gapUnder(l, d.laid);
        if (gap > 0.1 && !b.status.startsWith('LOCK')) bad.push(`${b.cell} ${d.idea.title}: ${l.what} ${gap.toFixed(2)} cm`);
      }
    }
    expect(bad, bad.join('\n')).toEqual([]);
  }, 600000);
});
