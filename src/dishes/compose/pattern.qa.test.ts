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
import { FAMILIES } from '../../ingredients/families';
import { CRYSTAL, CRYSTAL_LOOKS } from '../kit/crystal';
import { heroVariants, setFoodAssets, setForcedHero } from '../assets/foodAssets';
import { composedDish } from './build';
import { HERO_LOOKS } from './heroLooks';
import { Table } from '../kit/place';
import { boardDishes, buildIdea, cookBoard, loadAssets } from './boards';
import { contactOf, cover, looseParts, type Contact } from './contact';
import { VESSEL, type Laid } from './heroBuild';
import { HEROES } from './heroList';
import { assignHero, type HeroSpec } from './heroes';
import { isKept } from './kept';
import { TURNS, heaped, spread } from './scatter';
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

// ---------- The polish round (P1 to P7, `claude-prompt-blender-polish.md`) ----------

/** Every dish of the boards and of the sweep, measured piece by piece once (the bodies themselves are not kept). */
interface Measured {
  name: string;
  board: boolean;
  kept: boolean;
  built: Built;
  contact: Contact;
}
let measuredAll: Measured[] | undefined;
function measured(): Measured[] {
  if (measuredAll) return measuredAll;
  const out = new Map<string, Measured>();
  const add = (d: Built, board: boolean, at: string) => {
    if (!d.idea.hero) return;
    const key = `${d.idea.hero.id} ${d.idea.hero.variant} ${[...(d.idea.table ?? [])].sort()} ${d.idea.course ?? ''}`;
    if (out.has(key)) return;
    out.set(key, { name: `${at} ${d.idea.title} (${d.idea.hero.id} ${d.idea.hero.variant})`, board, kept: isKept(d.idea), built: d, contact: contactOf(d.laid, (p) => TURNS.get(p.geometry), (role) => VESSEL.has(role.replace(/\d+$/, ''))) });
  };
  for (const b of boardDishes(read)) add(cookBoard(b), true, b.cell);
  for (const d of everyDish()) add(d, false, 'sweep');
  return (measuredAll = [...out.values()]);
}
/** What a locked dish shows is logged, not failed. */
function report(list: [Measured, string][]): string[] {
  const kept = list.filter(([m]) => m.kept).map(([m, why]) => `${m.name}: ${why}`);
  if (kept.length) console.log(`locked, let off:\n${kept.join('\n')}`);
  return list.filter(([m]) => !m.kept).map(([m, why]) => `${m.name}: ${why}`);
}

describe('pattern: the polish round', () => {
  it('P1: garnish is scattered: its own turns, uneven, lying on the food and inside its outline', () => {
    const bad: [Measured, string][] = [];
    for (const m of measured())
      for (const g of m.contact.garnish) {
        if (g.loose.length) bad.push([m, `${g.what}: not lying: ${g.loose.join(', ')}`]);
        if (g.outside.length) bad.push([m, `${g.what}: over the edge: ${g.outside.join(', ')}`]);
        if (g.places.length < 4 || m.kept) continue;
        // No more than a third of them turned within 10 degrees of one another.
        const turns = g.turns.map((t) => (((t * 180) / Math.PI) % 360 + 360) % 360);
        const same = Math.max(...turns.map((t) => turns.filter((u) => ((u - t + 360) % 360) <= 10).length));
        if (turns.length !== g.places.length) bad.push([m, `${g.what}: ${turns.length} turns for ${g.places.length} pieces`]);
        else if (same > Math.max(2, g.places.length / 3)) bad.push([m, `${g.what}: ${same} of ${turns.length} turned the same`]);
        // And their spacing is uneven (a grid or a ring is under a tenth).
        const uneven = spread(g.places);
        // (Berries heaped on a cone touch, so they are all one berry apart: that is a heap, not a grid.)
        if (uneven < 0.15 && !heaped(g.places, g.size)) bad.push([m, `${g.what}: evenly spaced (${uneven.toFixed(2)})`]);
      }
    const open = report(bad);
    expect(open, open.join('\n')).toEqual([]);
  }, 1800000);

  it('P3: a poured sauce lies on the food, spreads over its top and runs over its rim', () => {
    const bad: [Measured, string][] = [];
    for (const m of measured()) {
      for (const l of m.built.laid.filter((x) => x.poured)) {
        const g = l.pieces[0].geometry;
        const under = new Table(() => 0, 0.15);
        under.add(m.built.laid.filter((o) => o !== l && !o.what.endsWith(' pour') && o.what !== 'herbs' && !o.fallen && box(o.pieces).min.y < box(l.pieces).max.y - 0.2).flatMap((o) => o.pieces.filter((p) => !p.seeThrough)));
        // The sauce's own underside, over each small place: that is what must lie on the food.
        const skin: number[] = [];
        cover(g, g.getIndex()!.array, skin, 0.1);
        const low = new Map<string, number>(), high = new Map<string, number>();
        for (let i = 0; i < skin.length; i += 3) {
          const k = `${Math.floor(skin[i] / 0.2)},${Math.floor(skin[i + 2] / 0.2)}`;
          low.set(k, Math.min(low.get(k) ?? Infinity, skin[i + 1]));
          high.set(k, Math.max(high.get(k) ?? -Infinity, skin[i + 1]));
        }
        let [on, all] = [0, 0];
        for (const [k, y] of low) {
          // (Where it hangs down a side there is no top under it to lie on.)
          if (high.get(k)! - y > 0.75) continue;
          const [x, z] = k.split(',').map((v) => (Number(v) + 0.5) * 0.2);
          all++;
          if (y - Math.max(...[[0, 0], [0.12, 0], [-0.12, 0], [0, 0.12], [0, -0.12]].map(([a, b]) => under.height(x + a, z + b))) <= 0.15) on++;
        }
        if (on / all < 0.6) bad.push([m, `${l.pieces[0].role}: ${((100 * on) / all).toFixed(0)}% of it lies on the food`]);
        const b = box(l.pieces);
        const middle = high.get(`${Math.floor((b.min.x + b.max.x) / 0.4)},${Math.floor((b.min.z + b.max.z) / 0.4)}`) ?? b.max.y;
        if (middle - b.min.y < 0.6) bad.push([m, `${l.pieces[0].role}: no run goes over the rim (${(middle - b.min.y).toFixed(2)} cm)`]);
      }
    }
    const open = [...report(bad), ...bad.filter(([m]) => m.kept).map(([m, why]) => `${m.name}: ${why}`)];
    expect(open, open.join('\n')).toEqual([]);
  }, 1800000);

  it('P2: every separate piece lies on something, and none is sunk in another', () => {
    const open = report(measured().flatMap((m): [Measured, string][] => [...(m.contact.floating.length ? [[m, `floats: ${[...new Set(m.contact.floating)].slice(0, 6).join(', ')} (${m.contact.floating.length})`] as [Measured, string]] : []), ...(m.contact.hanging.length ? [[m, `not held up: ${[...new Set(m.contact.hanging)].slice(0, 4).join(', ')}`] as [Measured, string]] : []), ...(m.contact.sunk.length && m.board ? [[m, `sunk: ${m.contact.sunk.slice(0, 5).join(', ')} (${m.contact.sunk.length})`] as [Measured, string]] : [])]));
    expect(open, open.join('\n')).toEqual([]);
  }, 1800000);

  it('P4: painted glass, crystal white on every glass: never pure white, no white stripe or ring, only with the assets on', () => {
    const light = (hex: string) => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      return 116 * Math.cbrt(y) - 16;
    };
    const tinge = (hex: string) => {
      const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
      return Math.max(...c) - Math.min(...c);
    };
    for (const { role, family } of CRYSTAL_LOOKS) {
      const { colours } = FAMILIES[family];
      for (const shade of [colours.lit, colours.base, colours.shadow]) expect(light(shade), `${role} ${shade}`).toBeLessThan(92.5);
      // (White, a breath cool: never the blue-teal of the prototypes, whose body was 43 apart.)
      if (family === 'glass-tint' || family === 'glass-light') expect(tinge(colours.base), `${role} is tinted`).toBeLessThan(20);
      // (What is behind it shows through.)
      expect(CRYSTAL[role], role).toBeLessThan(role === 'glass2' ? 0.25 : 0.65);
    }
    // Every glass on the boards and every variant of every model that has one, and the drinks' own five.
    const parts = ['glassBase', 'glass2', 'glassEdgeWide', 'glassEdge', 'glassStand', 'glassRim2', 'glassLight2', 'glassLight1', 'glassLight3'];
    const bad: string[] = [];
    const look = (name: string, d: { parts: { role: string; seeThrough?: number }[]; paint: Record<string, unknown> }, footed = true) => {
      const roles = new Set(d.parts.map((p) => p.role));
      for (const r of parts) if ((footed || !/Base|Stand/.test(r)) && (!roles.has(r) || !(r in d.paint))) bad.push(`${name}: no ${r}`);
      for (const r of ['glass', 'glint', 'glassRim', 'glassGlint', 'glassFoot']) if (roles.has(r)) bad.push(`${name}: still has ${r}`);
      for (const p of d.parts) if (CRYSTAL[p.role] && p.seeThrough !== CRYSTAL[p.role]) bad.push(`${name}: ${p.role} is not see-through`);
    };
    let seen = 0;
    for (const d of boardDishes(read)) {
      const built = cookBoard(d);
      const hero = built.idea.hero;
      if (!hero || !heroVariants(hero.id)!.get(hero.variant)!.shells.some((s) => s.role === 'glass2')) continue;
      look(`${d.cell} ${d.dish}`, built);
      seen++;
    }
    expect(seen).toBe(6);
    for (const hero of live) for (const [v, { shells }] of heroVariants(hero.id)!) {
      const n = (role: string) => shells.filter((s) => s.role === role).length;
      if (n('glass')) bad.push(`${hero.id} ${v}: an unpainted glass`);
      for (const r of ['glassBase', 'glassRim2', 'glassLight1', 'glassLight2', 'glassLight3']) if (n(r) !== n('glass2')) bad.push(`${hero.id} ${v}: ${n('glass2')} glasses, ${n(r)} ${r}`);
    }
    const drink = (table: string[]) => buildIdea(pickDish(table, { course: 'Drink', taste: 'Sweet', wild: 0 }, 0));
    // (The highball and the rocks glass are one piece, with no foot of their own.)
    for (const table of [['strawberry'], ['watermelon', 'lime']]) look(`${table} drink`, drink(table), false);
    for (const table of [['grapes', 'lemon'], ['apple'], ['pear']]) look(`${table} drink`, drink(table));
    setFoodAssets(false);
    const plain = new Set(drink(['apple']).parts.map((p) => p.role));
    setFoodAssets(true);
    expect([plain.has('glass'), plain.has('glassGlint'), plain.has('glass2')], 'with the flag off, as ever').toEqual([true, true, false]);
    expect(bad, bad.join('\n')).toEqual([]);
  }, 600000);

  it('every dish stands on the table, its lowest point on it (18 Dec: a dish in its own bowl stood a centimetre up)', () => {
    const bad: [Measured, string][] = [];
    for (const m of measured()) {
      const low = box(m.built.laid.flatMap((l) => l.pieces)).min.y;
      // (A pan is pressed a little into the table, for its contact shadow: a dish a centimetre up is what this catches.)
      if (Math.abs(low) > 0.1) bad.push([m, `its lowest point is ${low.toFixed(2)} cm off the table`]);
    }
    const open = report(bad);
    expect(open, open.join('\n')).toEqual([]);
  }, 1800000);

  it('P5: no mirrored light on any dish made with the assets, no white streak on glass or toffee', () => {
    const bad: string[] = [];
    for (const m of measured()) {
      if (composedDish(m.built.idea).entry.noShine !== true) bad.push(`${m.name}: shines`);
      for (const l of m.built.laid) for (const p of l.pieces) if (p.role === 'glint') bad.push(`${m.name}: a white streak on its glass`);
    }
    expect(HERO_LOOKS.toffeeShine.family).toBe('toffee-light');
    setFoodAssets(false);
    const plain = composedDish(pickDish(['eggs', 'mushroom'], { course: 'Main', taste: 'Savoury', wild: 0 }, 0)).entry.noShine;
    setFoodAssets(true);
    expect(plain, 'with the flag off, as ever').toBe(false);
    expect(bad, bad.join('\n')).toEqual([]);
  }, 1800000);

  describe('P6: forms and presentation', () => {
    const shellsOf = (id: string) => [...heroVariants(id)!].map(([v, { shells, slots }]) => ({ v, shells, slots }));
    it('no pick goes through a sandwich', () => {
      for (const id of ['sandwich', 'club-sandwich']) for (const { v, shells } of shellsOf(id)) expect(shells.filter((s) => s.role === 'wood' || s.group.startsWith('pick')).map((s) => s.role), `${id} ${v}`).toEqual([]);
    });
    it('no cheese pull on a pizza', () => {
      for (const { v, shells } of shellsOf('pizza')) expect(shells.filter((s) => s.group === 'strings').length, v).toBe(0);
    });
    it('a wrap lies down, and so does an ice lolly, with no fruit out of it', () => {
      for (const { v, shells } of shellsOf('wrap')) for (const s of shells.filter((x) => x.role === 'tortilla')) {
        const b = box([s]);
        expect(b.max.y - b.min.y, `wrap ${v}`).toBeLessThan(Math.max(b.max.x - b.min.x, b.max.z - b.min.z) * 0.95);
      }
      for (const { v, shells, slots } of shellsOf('ice-lolly')) {
        const b = box(shells);
        expect(b.max.y - b.min.y, `lolly ${v}`).toBeLessThan(3);
        expect(slots.filter((s) => s.name === 'fruit'), `lolly ${v}`).toEqual([]);
      }
    });
    it('no macaron lies flat on another, but in the dish that is kept', () => {
      const hero = HEROES.find((h) => h.id === 'macarons')!;
      expect(hero.keptOnly).toEqual(['v04']);
      for (const { v, shells } of shellsOf('macarons')) {
        if (hero.keptOnly!.includes(v)) continue;
        for (const s of shells.filter((x) => x.role.startsWith('macaron'))) expect(box([s]).min.y, `${v} ${s.role}`).toBeLessThan(0.4);
      }
    });
    it('no wavy line along the side of a slice', () => {
      // (A line drawn along a face is one long thin body; bits of fruit set in a layer are each small.)
      for (const id of ['cake-slice', 'quiche-pie', 'pie-slice', 'lemon-meringue', 'tiramisu', 'lasagne'])
        for (const { v, shells } of shellsOf(id)) for (const s of shells.filter((x) => /^jam[2-9]$/.test(x.role))) for (const part of looseParts(s.geometry)) {
          const pos = s.geometry.getAttribute('position');
          const b = new Box3().setFromPoints(part.map((i) => new Vector3().fromBufferAttribute(pos, i)));
          expect(b.getSize(new Vector3()).length(), `${id} ${v}`).toBeLessThan(2);
        }
    });
    it('the fruit of a pie stays in it, a dosa keeps its filling, a rosti has no pale threads', () => {
      for (const { v, slots } of shellsOf('pie-slice')) expect(slots.filter((s) => s.name === 'inside'), v).toEqual([]);
      for (const { v, shells } of shellsOf('dosa')) expect(box(shells.filter((s) => s.role === 'fill')).max.x, v).toBeLessThan(box(shells.filter((s) => s.role === 'crepe')).max.x - 1);
      for (const { v, shells } of shellsOf('rosti-egg')) expect(shells.some((s) => s.role === 'fries'), v).toBe(false);
    });
  });

  it('P7: what was redone is there, and the sashimi is never cooked', () => {
    expect(HEROES.find((h) => h.id === 'sashimi')!.dropped).toBe(true);
    const cooked = (cell: string) => cookBoard(boardDishes(read).find((b) => b.cell === cell)!);
    expect(cooked('304:22r1c2').idea.hero?.id).not.toBe('sashimi');
    const roles = (cell: string) => new Set(cooked(cell).laid.flatMap((l) => l.pieces.map((p) => p.role)));
    const has = (cell: string, ...want: string[]) => expect(want.filter((r) => !roles(cell).has(r)), cell).toEqual([]);
    has('304:28r3c3', 'eggYolk', 'sausage', 'bakedBean', 'tomatoShell', 'loaf');
    has('304:26r1c4', 'eggFold', 'pea', 'carrotBit', 'chiveRing');
    has('304:10r3c3', 'pastry', 'custard', 'bitIn', 'bitIn2', 'quicheTop');
    has('304:28r1c4', 'onigiriRice', 'noriDark');
    has('304:18r1c2', 'bitIn', 'sponge', 'icing');
    has('304:28r1c3', 'samosaSkin', 'pastryDark');
    // The mushroom omelette is the folded one, and nothing of it is on the plate.
    const omelette = cooked('302:3r1c1');
    expect(omelette.idea.hero?.variant).toBe('v03');
    const shell = box(omelette.laid[0].pieces);
    for (const l of omelette.laid.filter((x) => x.what === 'mushroom')) expect(box(l.pieces).min.y, 'a mushroom on the plate').toBeGreaterThan(shell.min.y + 0.2);
  }, 120000);
});
