import { BufferAttribute, BufferGeometry, Matrix4, Plane, Vector3 } from 'three';
import type { FormPiece } from '../../ingredients/forms/kit/piece';
import { seededRandom, signed } from '../../ingredients/forms/kit/random';
import { sliced } from '../../ingredients/forms/kit/slices';
import { cutPieces, withFrame } from '../kit/cut';
import { Table, plate, posed } from '../kit/place';
import { pool } from '../kit/pool';
import { dishHerb, foodHerb, heroVariants, type HeroSlotPlace } from '../assets/foodAssets';
import type { DishIdea } from '../catalog';
import { LAST_QA, PIECE_SHARE, makeWare, type WareFit } from './build';
import { PLATE_LOOK, elementLooks, herbLeaf, makeElement, type RoleLook } from './elements';
import { BRIGHT, SOLID, TINT, heroById, sidePart, type HeroSlot } from './heroes';
import { heroParts } from './heroIdea';
import { CUT_FACE, HERO_LOOKS } from './heroLooks';
import { readPart } from './layout';
import { RESTING } from './rest';

/**
 * A hero dish put together: the modelled shell on its ware, each slot filled with the table's own
 * ingredients (the same pieces, in the same paint, as on any other dish), then whatever closes over
 * them (a bun's top) set down on them. Like dressing a template: the frames are placed once, the
 * pictures change. Laid by rule and by a height map, never by physics.
 */

/** Shell parts that are food seen in section, not a sauce: they take an ingredient's solid colour. */
const SEEN = new Set(['core', 'fruitFill', 'inner', 'slawMix']);
/** And these are ices and sugar shells: clear and bright. */
const CLEAR = new Set(['lolly', 'sorbet', 'smoothie', 'macaron', 'shake', 'jelly', 'donutGlaze', 'shell', 'mochi']);

/** What a shell part is made from when a table ingredient colours it, and where it is not shown. */
function shellLooks(idea: DishIdea): Map<string, RoleLook> {
  const pick = idea.hero!;
  const hero = heroById(pick.id);
  const out = new Map<string, RoleLook>();
  const variant = heroVariants(pick.id)?.get(pick.variant);
  for (const { role, group } of variant?.shells ?? []) {
    if (out.has(role) || !shown(idea, role, group)) continue;
    const look = { ...(HERO_LOOKS[role] ?? HERO_LOOKS.pastry), ...hero.looks?.[role] } as RoleLook;
    // (A numbered part, `glaze2`, is painted like its first and may take a second ingredient's colour.)
    const base = role.replace(/\d+$/, '');
    if (!HERO_LOOKS[role] && HERO_LOOKS[base]) Object.assign(look, HERO_LOOKS[base], hero.looks?.[base], hero.looks?.[role]);
    let tinted = false;
    for (const slot of hero.slots) {
      // (The first filled slot that colours it, in the hero's own order.)
      if (tinted || !slot.tint?.split(' ').includes(base)) continue;
      const ids = pick.fills[slot.name];
      if (!ids?.length) continue;
      const id = ids[role === base ? 0 : (Number(role.slice(base.length)) - 1) % ids.length];
      const colour = (SEEN.has(base) ? SOLID : CLEAR.has(base) ? BRIGHT : TINT)[id];
      if (colour) (look.family = colour), (tinted = true);
    }
    out.set(role, { ...look, role });
    const face = hero.cut?.includes(pick.variant) ? CUT_FACE[role] : undefined;
    if (face && !out.has(face)) out.set(face, { ...HERO_LOOKS[face], role: face });
  }
  return out;
}

/** Whether a shell part is there, by the hero's `when`. */
function shown(idea: DishIdea, role: string, group: string): boolean {
  const pick = idea.hero!;
  const rule = heroById(pick.id).when;
  const there = (w: string) => !!pick.fills[w]?.length || !!idea.table?.includes(w);
  return [role, group].every((name) => {
    const words = name && (rule?.[name] ?? rule?.[name.replace(/\d+$/, '')])?.split(' ');
    return !words || words.some((w) => (w.startsWith('!') ? !there(w.slice(1)) : there(w)));
  });
}

/** Every role a hero paints, its star first. */
export function heroLooks(idea: DishIdea): RoleLook[] {
  const pick = idea.hero!;
  const hero = heroById(pick.id);
  const looks: RoleLook[] = [];
  const add = (look: RoleLook) => {
    if (!looks.some((l) => l.role === look.role)) looks.push(look);
  };
  const parts = [...heroParts(pick).flatMap((p) => (p.part ? [p.part] : [])), ...pick.sides.map((id) => sidePart(id).part)];
  // (The shell takes the main highlight: it is what the dish is known by.)
  for (const look of shellLooks(idea).values()) add(look);
  for (const text of parts) for (const look of elementLooks(readPart(text), !idea.sweet)) add(look);
  if (hero.slots.some((s) => s.fill === 'rice' && pick.fills[s.name])) add({ role: 'grains', ...HERO_LOOKS.grains });
  if ((hero.herbs ?? (idea.sweet ? 0 : 5)) > 0) add({ role: 'herb', family: 'leaf' });
  if (hero.ware !== 'own' || pick.sides.length) add(PLATE_LOOK[hero.ware === 'own' ? 'plate' : hero.ware]);
  return looks;
}

interface Box {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  z0: number;
  z1: number;
}

function boxOf(pieces: FormPiece[]): Box {
  const b: Box = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity, z0: Infinity, z1: -Infinity };
  for (const p of pieces) {
    const pos = p.geometry.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      if (x < b.x0) b.x0 = x;
      if (x > b.x1) b.x1 = x;
      if (y < b.y0) b.y0 = y;
      if (y > b.y1) b.y1 = y;
      if (z < b.z0) b.z0 = z;
      if (z > b.z1) b.z1 = z;
    }
  }
  return b;
}

/** How far pieces can come down before they touch what is under them. */
function dropOnto(pieces: FormPiece[], table: Table): number {
  let drop = Infinity;
  for (const p of pieces) {
    const pos = p.geometry.getAttribute('position');
    for (let i = 0; i < pos.count; i++) drop = Math.min(drop, pos.getY(i) - table.height(pos.getX(i), pos.getZ(i)));
  }
  return drop;
}

/** A sauce runs down over what it covers: what it lies on is found by the solid parts under it. */
const RUNS = new Set(['hollandaise', 'syrup', 'sauce', 'eggYolk', 'icing', 'caramel', 'honey', 'melt', 'gravy', 'glaze']);
const solid = (pieces: FormPiece[]): FormPiece[] => {
  const kept = pieces.filter((p) => !RUNS.has(p.role));
  return kept.length ? kept : pieces;
};

const lowered = (pieces: FormPiece[], by: number): FormPiece[] => {
  for (const p of pieces) p.geometry.translate(0, -by, 0);
  return pieces;
};

/** How long a piece is in a heap or a ring when its slot does not say (cm). */
const SMALL: Record<string, number> = { blueberries: 1.3, grapes: 1.9, garlic: 1.5, cheese: 1.3, butter: 1.6, strawberry: 2.8, apple: 4, pear: 4.2, peach: 3.8, orange: 3.6, lemon: 3.4, lime: 3.2, watermelon: 2.2, tomato: 1.7, avocado: 1.8, onion: 3.6, pepper: 5, steak: 2.4, chicken: 3.6, salmon: 2.3, mushroom: 3.2, broccoli: 3.4, potato: 2.2, spinach: 4.5, romaine: 5, cabbage: 4.6, milk: 2.8, eggs: 4.6, baguette: 2.2 };

/**
 * A small piece with fewer points: those in the same small cell become one (a 2 cm cube has 8,000,
 * and a heap has a dozen cubes). Its shape and its map stay as they are to the eye.
 */
function lighter(pieces: FormPiece[], most = 1500): FormPiece[] {
  return pieces.map((p) => {
    const g = p.geometry;
    const pos = g.getAttribute('position');
    const index = g.getIndex();
    if (!index || pos.count <= most * 1.5) return p;
    g.computeBoundingBox();
    const size = g.boundingBox!.getSize(new Vector3());
    // (About `most` cells over its skin.)
    const cell = Math.sqrt((2 * (size.x * size.y + size.y * size.z + size.x * size.z)) / most);
    const at = new Int32Array(pos.count);
    const cells = new Map<string, number>();
    const sums: { name: string; size: number; data: number[] }[] = Object.entries(g.attributes).filter(([name]) => name !== 'normal').map(([name, a]) => ({ name, size: a.itemSize, data: [] }));
    const n: number[] = [];
    for (let i = 0; i < pos.count; i++) {
      const key = `${Math.round(pos.getX(i) / cell)},${Math.round(pos.getY(i) / cell)},${Math.round(pos.getZ(i) / cell)}`;
      let k = cells.get(key);
      if (k === undefined) {
        cells.set(key, (k = n.length));
        n.push(0);
        for (const s of sums) for (let j = 0; j < s.size; j++) s.data.push(0);
      }
      n[k]++;
      at[i] = k;
      for (const s of sums) {
        const a = g.getAttribute(s.name).array;
        for (let j = 0; j < s.size; j++) s.data[k * s.size + j] += a[i * s.size + j];
      }
    }
    const faces: number[] = [];
    const seen = new Set<string>();
    for (let t = 0; t < index.count; t += 3) {
      const [a, b, c] = [at[index.getX(t)], at[index.getX(t + 1)], at[index.getX(t + 2)]];
      if (a === b || b === c || c === a) continue;
      const key = [a, b, c].sort((x, y) => x - y).join();
      if (seen.has(key)) continue;
      seen.add(key);
      faces.push(a, b, c);
    }
    const out = new BufferGeometry();
    for (const s of sums) out.setAttribute(s.name, new BufferAttribute(Float32Array.from(s.data, (v, i) => v / n[Math.floor(i / s.size)]), s.size));
    out.setIndex(faces);
    return { ...p, geometry: out };
  });
}

/** One food piece as laid, for the checks. */
export interface Laid {
  what: string;
  pieces: FormPiece[];
  side?: boolean;
  /** Set by the model on a tilted face or inside a glass: held there, not resting. */
  held?: boolean;
}

/** The pieces of each hero as laid, by dish id: only kept while the tests measure (RESTING.measure). */
export const HERO_LAID = new Map<string, Laid[]>();

export function heroSteps(idea: DishIdea): (seed: number, budgetMs: number) => Generator<void, FormPiece[]> {
  return function* (seed, budgetMs) {
    const pick = idea.hero!;
    const hero = heroById(pick.id);
    const variants = heroVariants(pick.id);
    const variant = variants?.get(pick.variant) ?? variants?.get('v01');
    if (!variant) throw new Error(`Hero ${pick.id} is not loaded`);
    const random = seededRandom(seed ^ 0x4e40);
    const order = [...(hero.stack ?? []), ...hero.slots.map((s) => s.name).filter((name) => !hero.stack?.includes(name))];
    const groups = new Set(variant.shells.map((s) => s.group).filter(Boolean));
    for (const g of groups) if (!order.includes(`~${g}`)) order.push(`~${g}`);

    const laid: Laid[] = [];
    const table = new Table(() => 0);
    const lay = (what: string, pieces: FormPiece[], o: { side?: boolean; held?: boolean } = {}) => {
      // (Beside the shell a piece lies on the ware, never in it: the shell would stand on its toes.)
      if (pieces.length) lowered(pieces, Math.min(0, boxOf(pieces).y0));
      table.add(pieces);
      laid.push({ what, pieces, ...o });
    };
    const shell = (group: string): FormPiece[] =>
      variant.shells
        .filter((s) => s.group === group && shown(idea, s.role, s.group))
        .map((s) => ({ role: s.role, geometry: s.geometry.clone(), asset: `hero-${pick.id}/${pick.variant}`, ...(s.role === 'glass' ? { seeThrough: 0.22, noShadow: true } : s.role === 'ice' ? { seeThrough: 0.4 } : {}) }));

    // Each cut is built once or twice and copied: a heap of twelve cubes costs two.
    const made = new Map<string, { pieces: FormPiece[]; l: number; w: number; h: number }>();
    const element = function* (part: string, k: number): Generator<void, { pieces: FormPiece[]; l: number; w: number; h: number }> {
      const key = `${part}#${k % 2}`;
      let e = made.get(key);
      if (!e) {
        const p = readPart(part);
        let pieces = yield* sliced((r) => makeElement({ ...p, count: 2 }, r, (seed + (k % 2) * 77) >>> 0), random, () => budgetMs);
        let b = boxOf(pieces);
        // Its long side along z.
        if (b.x1 - b.x0 > (b.z1 - b.z0) * 1.15) (pieces = posed(pieces, { turn: Math.PI / 2 })), (b = boxOf(pieces));
        pieces = posed(lighter(pieces, b.z1 - b.z0 > 9 ? 4000 : 1500), { at: [-(b.x0 + b.x1) / 2, -b.y0, -(b.z0 + b.z1) / 2] });
        e = { pieces, l: b.z1 - b.z0, w: b.x1 - b.x0, h: b.y1 - b.y0 };
        made.set(key, e);
      }
      yield;
      return e;
    };

    /** A copy of a piece, scaled and turned in its slot's own frame, then put where the slot is. */
    const put = (e: { pieces: FormPiece[] }, pose: Matrix4, o: { at: [number, number, number]; turn?: number; tip?: number; roll?: number; scale: number | [number, number, number] }): FormPiece[] =>
      posed(posed(e.pieces, { at: o.at, turn: o.turn, tip: o.tip, roll: o.roll, scale: o.scale }), pose);

    const up = new Vector3();
    const level = (s: HeroSlotPlace) => up.set(0, 1, 0).transformDirection(s.pose).y > 0.97;

    const fill = function* (slot: HeroSlot): Generator<void, void> {
      const ids = pick.fills[slot.name] ?? [];
      const kind = slot.fill ?? 'lay';
      const places = variant.slots.filter((s) => s.name === slot.name);
      if (!ids.length || !places.length || kind === 'tint') return;
      const filled = heroParts(pick).filter((p) => p.slot === slot.name && (p.part || kind === 'rice' || kind === 'lay'));
      if (!filled.length) return;
      if (kind === 'rice') {
        for (const s of places) {
          const geometry = pool({ outline: (a) => 1 / Math.hypot(Math.cos(a) / (s.size.x / 2), Math.sin(a) / (s.size.z / 2)) * (1 + 0.03 * Math.sin(a * 5)), at: [0, 0], depth: 0.5, edge: 0.4, floor: () => 0, bumps: (x, z, rn) => (s.size.y - 0.5) * (1 - rn ** 2.2) + 0.09 * Math.abs(Math.sin(x * 9.7 + 1) * Math.sin(z * 11.3 + 2)), rings: 26, segments: 64 });
          let rice = posed([{ role: 'grains', geometry: withFrame(geometry, true) }], s.pose);
          if (!slot.fixed) rice = lowered(rice, dropOnto(rice, table) + 0.1);
          lay('rice', rice);
          yield;
        }
        return;
      }
      let k = 0;
      for (const [place, s] of places.entries()) {
        const parts = slot.apart ? [filled[place % filled.length]] : filled;
        const still = slot.fixed || !level(s);
        const sink = slot.sink ?? 0.12;
        const settle = (what: string, pieces: FormPiece[]) => lay(what, still ? pieces : lowered(pieces, dropOnto(pieces, table) + sink), { held: still });
        const across = s.size.x > s.size.z * 1.05;
        const [long, wide] = across ? [s.size.x, s.size.z] : [s.size.z, s.size.x];
        const quarter = across ? Math.PI / 2 : 0;
        // (A slice is never blown up past its true size to fill a place; round berries are never a fan.)
        const real = 1.2;
        const loose = kind === 'heap' || ((kind === 'fan' || kind === 'row') && parts.every((p) => ['blueberries', 'grapes'].includes(p.id)));
        if (kind === 'lay') {
          const { id, part } = parts[place % parts.length];
          if (!part) continue;
          const e = yield* element(part, k++);
          const scale = Math.min(long / e.l, wide / e.w, slot.size ? slot.size / e.l : real * 1.1);
          const tall = Math.min(scale, s.size.y / e.h);
          settle(id, put(e, s.pose, { at: [0, 0, 0], turn: quarter + signed(random) * 0.08, scale: [scale, tall, scale] }));
        } else if (kind === 'leaves') {
          // (Each leaf a little over the last: set on their tips alone they climbed into a tower.)
          const before = table.clone();
          const n = slot.n ?? 5;
          const turn0 = random() * 6;
          for (let i = 0; i < n; i++) {
            const { id, part } = parts[i % parts.length];
            const e = yield* element(part!, k++);
            const a = turn0 + (i / n) * Math.PI * 2;
            // From near the middle out over the edge, its tip ruffled up a little.
            const length = long * 0.62;
            const scale = length / e.l;
            const r = long / 2 - length / 2;
            const leaf = put(e, s.pose, { at: [Math.sin(a) * r, 0, Math.cos(a) * r], turn: a, tip: signed(random) * 0.05, roll: signed(random) * 0.12, scale: [scale * 1.15, scale, scale] });
            lay(id, still ? leaf : lowered(leaf, Math.max(dropOnto(leaf, table) + sink, dropOnto(leaf, before) + sink - i * 0.14)), { held: still });
          }
        } else if (loose) {
          const size = (id: string) => slot.size ?? (SMALL[id] ?? 2.2) * (slot.scale ?? 1);
          const mean = parts.reduce((sum, p) => sum + size(p.id), 0) / parts.length;
          const n = slot.n ?? Math.max(3, Math.min(16, Math.round((long * wide * 0.95 * (slot.dense ?? 1)) / mean ** 2)));
          // The outer ones first, then the middle: they lie up on each other as a spoonful does, a layer at
          // a time, pressed a little into the one below (set on points alone, they climbed into a tower).
          const before = table.clone();
          const fits = Math.max(2, Math.round((long * wide * 0.8) / mean ** 2));
          for (let i = 0; i < n; i++) {
            const { id, part } = parts[(i + place) % parts.length];
            const e = yield* element(part!, k++);
            const f = Math.sqrt(1 - (i + 0.5) / n) * 0.96;
            const a = i * 2.39996 + place;
            const scale = (size(id) / Math.max(e.l, e.w)) * (0.9 + random() * 0.2);
            const rx = Math.max(0, s.size.x / 2 - (e.w * scale) / 2.4), rz = Math.max(0, s.size.z / 2 - (e.l * scale) / 2.4);
            const pieces = put(e, s.pose, { at: [Math.cos(a) * f * rx, 0.01, Math.sin(a) * f * rz], turn: a * 1.7 + random(), tip: signed(random) * 0.18, roll: signed(random) * 0.18, scale });
            if (still) lay(id, pieces, { held: true });
            else {
              const layer = Math.floor(i / fits) * Math.min(e.h, e.w) * scale * 0.6;
              lay(id, lowered(pieces, Math.max(dropOnto(pieces, table) + sink, dropOnto(pieces, before) + sink - layer)));
            }
          }
        } else if (kind === 'ring') {
          const sizeOf = (id: string) => slot.size ?? Math.min((SMALL[id] ?? 2.6) * (slot.scale ?? 1), long * 0.4);
          const size = parts.reduce((sum, p) => sum + sizeOf(p.id), 0) / parts.length;
          const n = slot.n ?? Math.max(4, Math.round((Math.PI * Math.max(1, (long + wide) * 0.5 - size)) / size));
          const before = table.clone();
          for (let i = 0; i < n; i++) {
            const { id: own, part } = parts[(i + place) % parts.length];
            const e = yield* element(part!, k++);
            const a = (i / n) * Math.PI * 2 + place * 0.5;
            const scale = sizeOf(own) / e.l;
            const rx = s.size.x / 2 - size / 2, rz = s.size.z / 2 - size / 2;
            let pieces = put(e, s.pose, { at: [Math.sin(a) * rx, 0, Math.cos(a) * rz], turn: a, roll: n > 5 ? 0.22 : 0, scale });
            if (!still) pieces = lowered(pieces, dropOnto(pieces, before) + sink * 0.4);
            lay(own, pieces, { held: still });
          }
        } else {
          // A fan (each slice shingled on the last) or a row (side by side).
          const { id: first } = parts[place % parts.length];
          const e0 = yield* element(parts[place % parts.length].part!, k);
          // (Slices lie across the line of the fan: their long side is the slot's width.)
          const scale0 = Math.min(wide / e0.l, slot.size ? slot.size / e0.l : real);
          const step = e0.w * scale0 * (kind === 'fan' ? 0.42 : 1.04);
          const n = slot.n ?? Math.max(2, Math.min(9, Math.floor((long - e0.w * scale0) / step) + 1));
          const gap = n > 1 ? Math.min(step * (slot.n ? 9 : 1.25), (long - e0.w * scale0) / (n - 1)) : 0;
          const before = table.clone();
          void first;
          for (let i = 0; i < n; i++) {
            const { id, part } = parts[parts.length > places.length ? i % parts.length : place % parts.length];
            const e = yield* element(part!, k++);
            const scale = Math.min(wide / e.l, slot.size ? slot.size / e.l : real);
            const along = (i - (n - 1) / 2) * gap;
            const lean = kind === 'fan' && n > 1 ? Math.min(0.5, Math.atan2(e.h * scale * 1.1, gap)) : 0;
            // In the slot's frame the line runs along its long side; a slice's long side lies across it.
            let pieces = put(e, s.pose, { at: across ? [along, 0, 0] : [0, 0, along], turn: across ? 0 : Math.PI / 2, roll: across ? lean : -lean, scale });
            if (!still) pieces = lowered(pieces, dropOnto(pieces, before) + sink * 0.5);
            lay(id, pieces, { held: still });
          }
        }
        yield;
      }
    };

    // The shell's fixed parts, then each slot and each part that closes over them, bottom to top.
    lay(`${pick.id} shell`, shell(''));
    yield;
    for (const name of order) {
      if (name.startsWith('~')) {
        const pieces = shell(name.slice(1));
        if (pieces.length) lay(`${pick.id} ${name.slice(1)}`, lowered(pieces, dropOnto(solid(pieces), table) + (hero.press ?? 0.25)));
      } else yield* fill(hero.slots.find((s) => s.name === name)!);
      yield;
    }

    // Cut through the middle and opened to the camera.
    let body = laid;
    if (hero.cut?.includes(pick.variant)) {
      const whole = boxOf(laid.flatMap((l) => l.pieces));
      const cx = (whole.x0 + whole.x1) / 2, cz = (whole.z0 + whole.z1) / 2;
      const apart = (whole.x1 - whole.x0) / 2 + 0.5;
      const halves: Laid[] = [];
      for (const back of [true, false]) {
        const plane = new Plane().setFromNormalAndCoplanarPoint(new Vector3(0, 0, back ? 1 : -1), new Vector3(0, 0, cz));
        for (const l of laid) {
          const b = boxOf(l.pieces);
          if (back ? b.z0 >= cz : b.z1 <= cz) continue;
          const crosses = b.z0 < cz && b.z1 > cz;
          // (A shell's parts are bodies of their own, each with its own cut face; an ingredient's are one body.)
          const copies = l.pieces.map((p) => ({ ...p, geometry: p.geometry.clone() }));
          const bodies = l.pieces[0]?.asset?.startsWith('hero-') ? copies.map((p) => [p]) : [copies];
          const pieces = crosses ? bodies.flatMap((b2) => cutPieces(b2, plane, CUT_FACE[b2[0].role] ?? b2[0].role, 'radial')) : copies;
          const pose = new Matrix4().makeTranslation(back ? -apart : apart, 0, back ? 0.6 : 0).multiply(new Matrix4().makeRotationY(back ? 0.16 : Math.PI - 0.16)).multiply(new Matrix4().makeTranslation(-cx, 0, -cz));
          halves.push({ ...l, pieces: posed(pieces, pose) });
          yield;
        }
      }
      body = halves;
    }

    // What no slot takes goes beside it, in a small group.
    const food = boxOf(body.flatMap((l) => l.pieces));
    const beside: Laid[] = [];
    // (Nor is anything lost in a variant with no place for its slot: it goes beside too.)
    const homeless = hero.slots.filter((s) => !variant.slots.some((v) => v.name === s.name)).flatMap((s) => heroParts(pick).filter((p) => p.slot === s.name && p.part).map((p) => ({ part: p.part!, id: p.id, count: 1 })));
    for (const { id, part, count } of [...pick.sides.map((id) => ({ id, ...sidePart(id) })), ...homeless.filter((h) => !body.some((l) => l.what === h.id) && !heroParts(pick).some((p) => p.id === h.id && !p.part))]) {
      const e = yield* element(part, 0);
      const scale = Math.min(1, 7 / e.l);
      const [l, w] = [e.l * scale, e.w * scale];
      for (let i = 0; i < count; i++) {
        const z = (food.z0 + food.z1) / 2 + (i - (count - 1) / 2) * Math.min(w * 0.9 + 0.5, 3.2) + (food.z1 - food.z0) * 0.12;
        beside.push({ what: id, side: true, pieces: posed((yield* element(part, i)).pieces, { at: [food.x1 + l * 0.45 + 0.5 + (i % 2) * 0.5, 0, z], turn: Math.PI / 2 + signed(random) * 0.35, scale }) });
      }
    }

    // The ware, sized to the food: its flat middle under the hero's foot.
    const all = boxOf([...body, ...beside].flatMap((l) => l.pieces));
    const at: [number, number] = [(all.x0 + all.x1) / 2, (all.z0 + all.z1) / 2];
    let reach = 0;
    let foot = 0;
    for (const l of [...body, ...beside])
      for (const p of l.pieces) {
        const pos = p.geometry.getAttribute('position');
        for (let i = 0; i < pos.count; i += 2) {
          const r = Math.hypot(pos.getX(i) - at[0], pos.getZ(i) - at[1]);
          reach = Math.max(reach, r);
          if (pos.getY(i) < 0.6) foot = Math.max(foot, r);
        }
      }
    const kind = hero.ware === 'own' ? (pick.sides.length ? 'plate' : undefined) : hero.ware;
    let floor: (x: number, z: number) => number = () => 0;
    let ware: FormPiece[] = [];
    let wareR = Infinity;
    if (kind) {
      const r = Math.min(17, Math.max(9.5, reach + 2, Math.min(reach + 5, foot / 0.6)));
      const fit: WareFit = { at, r: kind === 'round' ? Math.min(16.5, reach + 1.6) : r, hx: Math.min(17, (all.x1 - all.x0) / 2 + 1.8), hz: Math.min(13.5, (all.z1 - all.z0) / 2 + 1.8) };
      wareR = fit.r;
      const w = makeWare({ ...idea, ware: kind, base: 'none' }, seed, fit);
      floor = w.floor;
      ware = w.pieces.map((piece) => {
        const b = boxOf([piece]);
        return piece.role === 'plate' ? { ...piece, shadowBelow: Math.min(1, 1 / Math.max(0.5, b.y1 - b.y0)) } : piece;
      });
    }
    yield;
    // The hero is one body: it comes down as a whole until its lowest point is on the ware.
    const ground = new Table(floor);
    // (What only lies beside the shell comes down by itself: a plate rises toward its rim.)
    const apart = new Set(hero.cut?.includes(pick.variant) ? [] : body.filter((l) => !l.held && !/ shell$/.test(l.what) && !l.what.startsWith(`${pick.id} `) && boxOf(l.pieces).y0 < 0.03));
    const bodyPieces = body.filter((l) => !apart.has(l)).flatMap((l) => l.pieces);
    const down = dropOnto(bodyPieces, ground);
    lowered(bodyPieces, down);
    for (const l of apart) lowered(l.pieces, dropOnto(l.pieces, ground) + 0.01);
    for (const l of beside) lowered(l.pieces, dropOnto(l.pieces, ground) + 0.06);

    // Herbs last, on the food.
    const parts: FormPiece[] = [...body, ...beside].flatMap((l) => l.pieces);
    const herbs = hero.herbs ?? (idea.sweet ? 0 : 5);
    let hover = 0;
    if (herbs) {
      const top = new Table(floor);
      top.add(parts);
      const kindOf = dishHerb(seed, !!idea.sweet);
      for (let i = 0, tries = 0; i < herbs && tries < 60; tries++) {
        const x = food.x0 + (0.12 + random() * 0.76) * (food.x1 - food.x0), z = food.z0 + (0.12 + random() * 0.76) * (food.z1 - food.z0);
        if (top.height(x, z) < floor(x, z) + 0.5) continue;
        const bit = posed(foodHerb(kindOf, random) ?? [herbLeaf(random)], { scale: 1.7, turn: random() * 6, at: [x, 0, z] });
        const drop = dropOnto(bit, top);
        parts.push(...lowered(bit, drop + 0.03));
        i++;
      }
    }

    LAST_QA.set(idea.id, heroReport(idea, body, beside, floor, at, kind === 'board' ? undefined : wareR, hover, ground));
    const laidAll = [...body, ...beside];
    if (RESTING.measure) HERO_LAID.set(idea.id, [...laidAll, { what: 'herbs', pieces: parts.slice(laidAll.flatMap((l) => l.pieces).length) }, { what: 'ware', pieces: ware }]);
    const looks = heroLooks(idea);
    const rank = new Map(looks.map((l, i) => [l.role, i]));
    const finished = [...parts, ...ware].filter((p) => rank.has(p.role));
    finished.sort((a, b) => rank.get(a.role)! - rank.get(b.role)!);
    const width = Math.max(all.x1 - all.x0, all.z1 - all.z0);
    PIECE_SHARE.set(idea.id, Math.min(0.5, 4 / Math.max(4, width)));
    return plate(finished);
  };
}

/** The checks' measures of a hero as it stands (how well each piece rests is only measured for the tests). */
function heroReport(idea: DishIdea, body: Laid[], beside: Laid[], floor: (x: number, z: number) => number, at: [number, number], wareR: number | undefined, hover: number, ground: Table) {
  const counts: Record<string, number> = {};
  for (const text of [idea.big, ...idea.medium, ...idea.small]) {
    const p = readPart(text);
    counts[`${p.ingredient}:${p.form}`] = [...body, ...beside].filter((l) => l.what === p.ingredient).length;
  }
  const hovering: string[] = [];
  const overhanging: string[] = [];
  if (RESTING.measure) {
    const lowest = dropOnto(body.flatMap((l) => l.pieces), ground);
    if (Math.abs(lowest) > 0.02) hovering.push(`${idea.hero!.id} ${lowest.toFixed(2)} cm off its ware`);
    for (const l of [...body, ...beside]) {
      if (l.held) continue;
      const under = new Table(floor);
      under.add([...body, ...beside].filter((o) => o !== l).flatMap((o) => o.pieces.filter((p) => boxOf([p]).y0 < boxOf(l.pieces).y0 + 0.01 || !l.side)));
      const gap = l.what.endsWith(' shell') ? dropOnto(l.pieces, under) : dropOnto(solid(l.pieces), under);
      if (gap > 0.1) hovering.push(`${l.what} (${gap.toFixed(2)} cm)`);
    }
    if (wareR !== undefined && Number.isFinite(wareR))
      for (const l of [...body, ...beside]) {
        const b = boxOf(l.pieces);
        if (Math.hypot((b.x0 + b.x1) / 2 - at[0], (b.z0 + b.z1) / 2 - at[1]) > wareR) overhanging.push(l.what);
      }
  }
  const served = [...new Set([...body, ...beside].map((l) => l.what))].filter((w) => idea.table?.includes(w));
  return {
    floating: hover + hovering.length, deepest: 0, outside: 0, counts, hovering, overhanging, unsupported: [], sauceOnFood: [], crispAlone: [], crisps: 0, tipped: [],
    loosePieces: beside.map((l) => l.what), widestGap: 0, apart: 0, served, assets: [],
  };
}
