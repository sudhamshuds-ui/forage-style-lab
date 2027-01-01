import { Box3, BufferAttribute, BufferGeometry, Matrix4, Plane, Vector3 } from 'three';
import type { FormPiece } from '../../ingredients/forms/kit/piece';
import { seededRandom, signed } from '../../ingredients/forms/kit/random';
import { sliced } from '../../ingredients/forms/kit/slices';
import { CRYSTAL, CRYSTAL_LOOKS, crystalEdges, isGlassPaint, stemEdges } from '../kit/crystal';
import { cutPieces, withFrame } from '../kit/cut';
import { Table, plate, posed } from '../kit/place';
import { pool } from '../kit/pool';
import { drape, drizzle, tongues } from '../kit/pour';
import { pourOver } from '../kit/pourOver';
import { assetVariants, dishHerb, foodHerb, foodPieces, heroVariants, type HeroSlotPlace } from '../assets/foodAssets';
import type { DishIdea } from '../catalog';
import { LAST_QA, PIECE_SHARE, makeWare, type WareFit } from './build';
import type { FamilyId } from '../../ingredients/families';
import { holdUp, seat, unheld } from './held';
import { PLATE_LOOK, elementLooks, herbLeaf, makeElement, type RoleLook } from './elements';
import { small, BRIGHT, POUR_FORMS, SOLID, TINT, specOf, sidePile, slotPart, type HeroPour, type HeroSlot, heldIn } from './heroes';
import { BIT_FORMS, bitForm, letFall, massPieces, strewn, type MassPart, type MassShape } from './fillings';
import { cover, intoEachOther } from './contact';
import { isKept, isUnplated, isRelaid } from './kept';
import { copyOf, dropCrumbs, fallAgain, restLoose, standEach } from './settle';
import { TURNS, scatter, settled } from './scatter';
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
const SEEN = new Set(['core', 'fruitFill', 'inner', 'slawMix', 'skewered', 'bitHalo']);
/** And these are ices and sugar shells: clear and bright. */
const CLEAR = new Set(['lolly', 'sorbet', 'smoothie', 'macaron', 'shake', 'jelly', 'donutGlaze', 'shell', 'mochi', 'mochiFill', 'swirlCake']);

/** Fruit seen through ice, where it must be deeper than the ice's own bright colour. */
const FROZEN: Record<string, FamilyId> = { strawberry: 'berry-jam', blueberries: 'blueberry', grapes: 'grape', peach: 'orange', orange: 'orange', lemon: 'yellow', lime: 'lime', apple: 'apple-flesh', watermelon: 'melon' };

/** A vegetable made sweet: its jam, its syrup, its ice. */
const SWEETENED: Record<string, FamilyId> = { tomato: 'tomato-sauce', pepper: 'drink-orange', onion: 'caramel', avocado: 'avocado-flesh', spinach: 'drink-green', romaine: 'drink-green', broccoli: 'drink-green', mushroom: 'caramel', potato: 'custard', cabbage: 'drink-pale' };
/** And baked into a crumb: its colour, its inside and its edge. */
const BATTERED: Record<string, { family: FamilyId; pale: string; green: string }> = {
  spinach: { family: 'lime-flesh', pale: '#e3efa6', green: '#a9c95a' }, romaine: { family: 'lime-flesh', pale: '#ecf4b8', green: '#bfd672' }, broccoli: { family: 'lime-flesh', pale: '#e8f0ae', green: '#b4c95e' },
  avocado: { family: 'avocado-flesh', pale: '#f6f3ac', green: '#d0d060' }, tomato: { family: 'peach-flesh', pale: '#ffd2a0', green: '#f29a5c' }, pepper: { family: 'peach-flesh', pale: '#ffdb9c', green: '#f5ab4e' },
};

/** What a shell part is made from when a table ingredient colours it, and where it is not shown. */
function shellLooks(idea: DishIdea): Map<string, RoleLook> {
  const pick = idea.hero!;
  const hero = specOf(pick);
  const out = new Map<string, RoleLook>();
  const variant = heroVariants(pick.id)?.get(pick.variant);
  const held = heldIn(hero, pick);
  const poured = (hero.pours ?? []).filter((p) => pours(idea, p)).map((p) => ({ role: p.role, group: '', poured: true }));
  for (const { role, group, ...rest } of [...(variant?.shells ?? []), ...poured]) {
    if (role === 'fill' || out.has(role) || (!('poured' in rest) && !shown(idea, role, group))) continue;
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
      const colour = slot.sweet?.[id] ? (SEEN.has(base) || base === 'bitIn' ? SOLID : SWEETENED)[id] : base === 'lollyBit' || base === 'bitIn' ? (FROZEN[id] ?? SOLID[id]) : (SEEN.has(base) ? SOLID : CLEAR.has(base) ? BRIGHT : TINT)[id];
      if (colour) (look.family = colour), (tinted = true);
    }
    // (A vegetable in the batter colours it; and with no fruit on the table, nothing is berry red.)
    if (held.length) {
      const id = held.find((h) => hero.holds?.[h] && (BATTERED[h] || SWEETENED[h]));
      const skin = look.skin as { pale?: string } | undefined;
      if (id && hero.holdsIn?.split(' ').includes(base)) {
        const { family, ...crumb } = BATTERED[id] ?? {};
        if (skin?.pale && family) Object.assign(look, { family, skin: { ...look.skin!, ...crumb } });
        else if (!skin?.pale && SWEETENED[id]) look.family = SWEETENED[id];
      } else if (!tinted && ['berry-sauce', 'berry-jam', 'drink-pink', 'drink-purple'].includes(look.family)) look.family = 'honey';
    }
    out.set(role, { ...look, role });
    const face = hero.cut?.includes(pick.variant) ? CUT_FACE[role] : undefined;
    if (face && !out.has(face)) out.set(face, { ...HERO_LOOKS[face], role: face });
  }
  return out;
}

/** Whether a sauce is poured on this dish. */
function pours(idea: DishIdea, p: HeroPour): boolean {
  const pick = idea.hero!;
  return (!p.in || p.in.includes(pick.variant)) && (!p.need || p.need.split(' ').some((w) => !!pick.fills[w]?.length || !!idea.table?.includes(w)));
}

/** Whether a shell part is there, by the hero's `hide` and `when`. */
function shown(idea: DishIdea, role: string, group: string): boolean {
  const pick = idea.hero!;
  const { when: rule, hide } = specOf(pick);
  const hidden = (name: string) => !!name && (hide?.[name] === true || (hide?.[name] as string[] | undefined)?.includes(pick.variant));
  if (hidden(role) || hidden(group)) return false;
  const there = (w: string) => !!pick.fills[w]?.length || !!idea.table?.includes(w);
  return [role, group].every((name) => {
    const words = name && (rule?.[name] ?? rule?.[name.replace(/_?\d+$/, '')])?.split(' ');
    return !words || words.some((w) => (w.startsWith('!') ? !there(w.slice(1)) : there(w)));
  });
}

/**
 * What lies beside the dish, each one small pile (`sidePile`): what no slot takes, and what this variant has no
 * place for, so nothing is lost. A dish the user called finished keeps the pieces it had for the second.
 */
function piles(idea: DishIdea): { id: string; part: string; honey: boolean }[] {
  const pick = idea.hero!;
  const variant = heroVariants(pick.id)?.get(pick.variant);
  const parts = heroParts(pick);
  const slots = specOf(pick).slots;
  // (A stack lays its layers itself; a filling goes into the model's own cavity, or in with another's.)
  const has = (slot?: HeroSlot): boolean => {
    if (!slot || !variant || specOf(pick).layers?.order.includes(slot.name)) return true;
    if (slot.into) return variant.shells.some((s) => s.role === 'fill');
    if (slot.join) return has(slots.find((s) => s.name === slot.join));
    return variant.slots.some((s) => s.name === slot.name || s.name === slot.place);
  };
  const named = (name: string) => slots.find((s) => s.name === name);
  const homeless = isKept(idea) ? [] : slots.filter((s) => !has(s)).flatMap((s) => parts.filter((p) => p.slot === s.name && p.part && !parts.some((o) => o.id === p.id && (!o.part || has(named(o.slot))))).map((p) => p.id));
  return [...new Set([...pick.sides, ...homeless])].flatMap((id) => { const pile = sidePile(id); return pile ? [{ id, ...pile }] : []; });
}

/** The families of what is made of flour, egg, milk or sugar: painted without a cut fruit's fibres. */
const COOKED_DOUGH = new Set<FamilyId>(['crumb', 'cream', 'custard', 'fries', 'oven-baked', 'caramel', 'chocolate', 'yolk', 'milk', 'rice', 'cheese', 'brown-butter', 'butter', 'drink-pink', 'wood']);

/** Every role a hero paints, its star first. */
export function heroLooks(idea: DishIdea): RoleLook[] {
  const pick = idea.hero!;
  const hero = specOf(pick);
  const looks: RoleLook[] = [];
  const add = (look: RoleLook) => {
    if (!looks.some((l) => l.role === look.role)) looks.push(look);
  };
  // (Not what a slot of small pieces would be in a variant that has no place for it.)
  const variant = heroVariants(pick.id)?.get(pick.variant);
  const placed = (slot: HeroSlot) => !small(slot) || !variant || (slot.into ? variant.shells.some((s) => s.role === 'fill') : variant.slots.some((s) => s.name === (slot.join ?? slot.name)) || (!!slot.join && variant.shells.some((s) => s.role === 'fill')));
  const bySlot = new Map(hero.slots.map((s) => [s.name, placed(s)]));
  const parts = [...heroParts(pick).flatMap((p) => (p.part && bySlot.get(p.slot) ? [p.part] : [])), ...piles(idea).map((p) => p.part)];
  // (The shell takes the main highlight: it is what the dish is known by.)
  for (const look of shellLooks(idea).values()) add(look);
  // (Over the glass's contents, the body first and its light last.)
  if (looks.some((l) => l.role === 'glass2')) {
    for (let i = looks.length - 1; i >= 0; i--) if (CRYSTAL[looks[i].role]) looks.splice(i, 1);
    CRYSTAL_LOOKS.forEach(add);
  }
  for (const text of parts) for (const look of elementLooks(readPart(text), !idea.sweet)) add(look);
  for (const slot of hero.slots) if (slot.body && bySlot.get(slot.name) && filling(idea, slot).length) add({ role: slot.body, ...HERO_LOOKS[slot.body] });
  // (What a variant has no place for goes beside the dish, in its own small pieces.)
  const here = new Set(heroParts(pick).filter((p) => bySlot.get(p.slot)).map((p) => p.id));
  for (const slot of hero.slots) if (!bySlot.get(slot.name)) for (const id of mixed(slot, pick.fills[slot.name] ?? [])) if (!here.has(id)) for (const look of elementLooks({ ingredient: id, form: bitForm(id), count: 1 }, !idea.sweet)) add(look);
  // (A mixed filling takes the small cut of what is usually laid whole.)
  for (const slot of hero.slots) if (bySlot.get(slot.name)) for (const id of mixed(slot, pick.fills[slot.name] ?? [])) for (const look of elementLooks({ ingredient: id, form: bitForm(id, slot.cut), count: 1 }, !idea.sweet)) add(look);
  if (hero.slots.some((s) => s.fill === 'rice' && pick.fills[s.name])) add({ role: 'grains', ...HERO_LOOKS.grains });
  if ((hero.herbs ?? (idea.sweet ? 0 : 5)) > 0 || piles(idea).length) add({ role: 'herb', family: 'leaf' });
  if (piles(idea).some((p) => p.honey)) add({ role: 'honey', ...HERO_LOOKS.honey });
  if (hero.flecks && !isKept(idea)) add({ role: 'fleck', ...HERO_LOOKS.fleck });
  if (hero.ware !== 'own' && !hero.bare?.includes(pick.variant)) add(PLATE_LOOK[hero.ware]);
  // (A small plate for what is beside a dish served in its own vessel.)
  if (!isKept(idea) || isUnplated(idea)) add(PLATE_LOOK.plate);
  // (What is baked, steamed or fried has no core like a fruit's, so no fibres fan out from its middle: on bread and
  // on a bun they read as lines, the user, 2026-12-23. The finished dishes too ("go over the locked dishes too"): their
  // shells alone, not a piece of an ingredient laid on them.)
  const shells = isKept(idea) ? shellLooks(idea) : undefined;
  return looks.map((l) => (l.skin?.kind === 'flesh' && COOKED_DOUGH.has(l.family) && (!shells || shells.has(l.role)) ? { ...l, skin: { ...l.skin, kind: 'dough' } } : l));
}

/** The ingredients of a slot laid as a mixed filling (their small pieces), or none: it is laid piece by piece. */
function mixed(slot: HeroSlot, ids: string[]): string[] {
  if (slot.fill !== 'heap' && !small(slot)) return [];
  const cuts = ids.filter((id) => slot.cut?.[id] !== 'tint' && !slot.sweet?.[id]).map((id) => ({ id, form: slotPart(slot, id)?.split(':')[1] ?? '' }));
  return small(slot) || cuts.some(({ form }) => BIT_FORMS.has(form)) ? cuts.map((c) => c.id) : [];
}
/** Everything in a filling: its own ingredients, then those of the slots that join it. */
const filling = (idea: DishIdea, slot: HeroSlot): string[] => [...new Set([slot, ...specOf(idea.hero!).slots.filter((s) => s.join === slot.name)].flatMap((s) => mixed(s, idea.hero!.fills[s.name] ?? [])))];

/** The asset families a hero uses besides those of its parts (families.ts): its poured sauce, its fillings' soft bodies. */
export function heroFamilies(idea: DishIdea): string[] {
  const pick = idea.hero!;
  const hero = specOf(pick);
  const parts = [...heroParts(pick).map((p) => p.part), ...piles(idea).map((p) => p.part)];
  const mass = !!hero.layers || hero.slots.some((s) => !s.into && filling(idea, s).length > 0) || parts.some((part) => part && BIT_FORMS.has(readPart(part).form));
  return [...((hero.pours ?? []).some((p) => pours(idea, p)) ? ['sauce-pour'] : []), ...(mass ? ['fill-mass'] : [])];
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

/** The same, by points all over its faces: a broad cut face has few points of its own, and what lies under its middle came through it. */
function dropFine(pieces: FormPiece[], table: Table): number {
  let drop = Infinity;
  for (const q of skinOf(pieces)) drop = Math.min(drop, q[1] - table.height(q[0], q[2]));
  return drop;
}
function skinOf(pieces: FormPiece[]): [number, number, number][] {
  const flat: number[] = [];
  for (const p of pieces) {
    const index = p.geometry.getIndex();
    cover(p.geometry, index ? index.array : Array.from({ length: p.geometry.getAttribute('position').count }, (_, i) => i), flat, 0.25);
  }
  return Array.from({ length: flat.length / 3 }, (_, i) => [flat[i * 3], flat[i * 3 + 1], flat[i * 3 + 2]]);
}

/** How far one piece may press into another beside or below it (cm). */
const PRESSED = 0.06;

/** A sauce runs down over what it covers: what it lies on is found by the solid parts under it. */
const RUNS = new Set(['hollandaise', 'syrup', 'sauce', 'eggYolk', 'icing', 'caramel', 'honey', 'melt', 'gravy', 'glaze']);
const solid = (pieces: FormPiece[]): FormPiece[] => {
  const kept = pieces.filter((p) => !RUNS.has(p.role));
  return kept.length ? kept : pieces;
};

/** Shell parts that are the vessel, not the food: no garnish is let fall on them. */
export const VESSEL = new Set(['dish', 'stone', 'iron', 'copper', 'granite', 'clay', 'pot', 'wood', 'steel', 'boxOut', 'boxIn', 'paper', 'paperRed', 'foil', 'slateDish', 'coconut', 'glass', 'glassBase', 'glassRim', 'case', 'straw', 'stick']);
const edible = (pieces: FormPiece[]): FormPiece[] => pieces.filter((p) => !VESSEL.has(p.role.replace(/\d+$/, '')));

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

/**
 * How each ingredient lies as a layer between two breads: its cut, how many side by side (in a row, or
 * round), how long against the bread, and how thick it really is (cm). Without a cut it is a thin mixed
 * layer of its small pieces. `loose` keeps a leaf's ruffle and a slice of cheese's falling corners.
 */
const LAYERS: Record<string, { part?: string; n: number; len: number; thick: number; row?: boolean; loose?: boolean }> = {
  mass: { n: 1, len: 1, thick: 0.95 },
  romaine: { part: 'frill', n: 1, len: 1.12, thick: 0.28, loose: true },
  cabbage: { part: 'frill', n: 1, len: 1.12, thick: 0.28, loose: true },
  spinach: { part: 'frill', n: 1, len: 1.06, thick: 0.26, loose: true },
  cheese: { part: 'sheet', n: 1, len: 1.0, thick: 0.34, loose: true },
  tomato: { part: 'wheel', n: 3, len: 0.56, thick: 0.5 },
  onion: { part: 'ring', n: 4, len: 0.52, thick: 0.22 },
  avocado: { part: 'slice', n: 5, len: 0.8, thick: 0.45, row: true },
  pepper: { part: 'strip', n: 4, len: 0.86, thick: 0.4, row: true },
  chicken: { part: 'slice', n: 4, len: 0.94, thick: 0.75, row: true },
  salmon: { part: 'ribbon', n: 4, len: 0.98, thick: 0.5, row: true },
  eggs: { part: 'egg', n: 1, len: 0.92, thick: 0.75 },
  mushroom: { part: 'slice', n: 5, len: 0.44, thick: 0.36 },
};

/** Glass and ice: how much of them is painted over what is behind (a real glass's parts: kit/crystal.ts). */
const CLEARLY: Record<string, number> = { glass: 0.22, ice: 0.5, iceHeart: 0.3, iceEdge: 0.7, toffeeShine: 0.6, ...CRYSTAL };

/** What a dish is served in, its own vessel: a box, a basket, a tray, a pan, a bowl, a glass, a board. */
const CONTAINER = new Set(['dish', 'stone', 'iron', 'copper', 'granite', 'clay', 'pot', 'wood', 'steel', 'boxOut', 'paperRed', 'slateDish', 'coconut', 'glass2', 'glass']);
/**
 * Whether a model is served in a vessel of its own, most of it inside: then it stands on the table, never on a plate as
 * well (the user, 18 Dec 2026: "never have 2 vessels in the same plating"). A dip's little cup beside it is no vessel.
 */
export function servedIn(shells: { role: string; group: string; geometry: BufferGeometry }[]): boolean {
  const own = shells.filter((s) => s.group !== 'side');
  const box = (list: typeof own) => list.reduce((b, s) => (s.geometry.computeBoundingBox(), b.union(s.geometry.boundingBox!)), new Box3());
  const holds = own.filter((s) => CONTAINER.has(s.role.replace(/\d+$/, '')));
  if (!holds.length) return false;
  const area = (b: Box3) => Math.max(0, b.max.x - b.min.x) * Math.max(0, b.max.z - b.min.z);
  // (One of them holds most of the food, its lid beside it or not: three skewer sticks across a plate are no vessel.)
  const food = own.filter((s) => !CONTAINER.has(s.role.replace(/\d+$/, '')) && !s.role.startsWith('glass'));
  if (!food.length) return false;
  const eats = box(food), cover = (b: Box3) => area(new Box3(b.min.clone().max(eats.min), b.max.clone().min(eats.max)));
  return holds.some((s) => cover(box([s])) >= 0.6 * area(eats));
}

/** One food piece as laid, for the checks. */
export interface Laid {
  what: string;
  pieces: FormPiece[];
  side?: boolean;
  /** Set by the model on a tilted face or inside a glass: held there, not resting. */
  held?: boolean;
  /** The parts of one mixed filling move together. */
  mass?: number;
  /** Small pieces let fall over the food (scatter.ts). */
  fallen?: boolean;
  /** A modelled sauce poured over it (kit/pourOver.ts). */
  poured?: boolean;
  /** A layer of a sandwich, pressed between its neighbours: never measured for depth against them. */
  stacked?: boolean;
}

/** The pieces of each hero as laid, by dish id: only kept while the tests measure (RESTING.measure). */
export const HERO_LAID = new Map<string, Laid[]>();

export function heroSteps(idea: DishIdea): (seed: number, budgetMs: number) => Generator<void, FormPiece[]> {
  return function* (seed, budgetMs) {
    const pick = idea.hero!;
    const hero = specOf(pick);
    const variants = heroVariants(pick.id);
    const variant = variants?.get(pick.variant) ?? variants?.get('v01');
    if (!variant) throw new Error(`Hero ${pick.id} is not loaded`);
    const random = seededRandom(seed ^ 0x4e40);
    // (A dish the user called finished keeps its scatter; every other is let fall anew, from numbers of its own.)
    const kept = isKept(idea);
    const relaid = isRelaid(idea);
    const unplated = isUnplated(idea);
    const fall = seededRandom(seed ^ 0x5ca7);
    const order = [...(hero.stack ?? []), ...hero.slots.map((s) => s.name).filter((name) => !hero.stack?.includes(name))];
    // (A group named `side` is set beside the finished dish: a heap of fries, a spoonful of mash.)
    const groups = new Set(variant.shells.map((s) => s.group).filter((g) => g && g !== 'side'));
    for (const g of groups) if (!order.includes(`~${g}`)) order.push(`~${g}`);

    const laid: Laid[] = [];
    const table = new Table(() => 0);
    const lay = (what: string, pieces: FormPiece[], o: { side?: boolean; held?: boolean; stacked?: boolean; poured?: boolean } = {}) => {
      // (Beside the shell a piece lies on the ware, never in it: the shell would stand on its toes.)
      if (pieces.length) lowered(pieces, Math.min(0, boxOf(pieces).y0));
      table.add(pieces);
      laid.push({ what, pieces, ...o });
    };
    /** Everything laid so far that can be eaten, as ground. */
    const edibleTable = () => {
      const t = new Table(() => 0, 0.15);
      for (const l of laid) if (!l.fallen) t.add(edible(l.pieces));
      return t;
    };
    const fineTable = () => {
      const t = new Table(() => 0, 0.15);
      for (const l of laid) t.add(l.pieces);
      return t;
    };
    let masses = 0;
    /** A mixed filling, laid as one thing. */
    const layMass = (parts: MassPart[], o: { side?: boolean; held?: boolean } = {}) => {
      if (!parts.length) return;
      lowered(parts.flatMap((p) => p.pieces), Math.min(0, boxOf(parts.flatMap((p) => p.pieces)).y0));
      masses++;
      for (const { id, pieces, fallen } of parts) {
        table.add(pieces);
        laid.push({ what: id, pieces, mass: masses, ...(fallen ? { fallen } : {}), ...o });
      }
    };
    const shell = (group: string): FormPiece[] =>
      variant.shells
        .filter((s) => s.group === group && s.role !== 'fill' && shown(idea, s.role, s.group))
        .map((s) => ({ role: s.role, geometry: copyOf(s.geometry), asset: `hero-${pick.id}/${pick.variant}`, ...(CLEARLY[s.role] ? { seeThrough: CLEARLY[s.role], ...(s.role === 'ice' ? {} : { noShadow: true }) } : {}) }));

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
        // (A pile is many small cuts: thinned out, their edges and the skin on them go.)
        const least = p.form === 'sticks' || p.form === 'heaped' ? 6000 : b.z1 - b.z0 > 9 ? 4000 : 1500;
        pieces = posed(lighter(pieces, least), { at: [-(b.x0 + b.x1) / 2, -b.y0, -(b.z0 + b.z1) / 2] });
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

    const fill = function* (of: HeroSlot): Generator<void, void> {
      const slot = of.in?.[pick.variant] ? { ...of, ...of.in[pick.variant] } : of;
      const ids = pick.fills[slot.name] ?? [];
      const kind = slot.fill ?? 'lay';
      const set = variant.slots.filter((s) => s.name === slot.place);
      const places = set.length ? set : variant.slots.filter((s) => s.name === slot.name);
      if (slot.join) return;
      if (slot.into) {
        // Inside a cavity: the model's own body for it, the small pieces pressed in where it shows.
        const all = filling(idea, slot);
        for (const [n, { geometry }] of variant.shells.filter((s) => s.role === 'fill').entries()) {
          if (!all.length) break;
          const own = slot.apart ? [all[n % all.length]] : all;
          layMass(massPieces({ geometry, size: [1, 1, 1], ids: own, random, pose: new Matrix4(), dense: slot.dense, bits: slot.scale, body: slot.body && (slot.body !== 'grains' || all.includes('rice')) ? slot.body : undefined, forms: slot.cut }), { held: true });
          yield;
        }
        return;
      }
      if (!ids.length || !places.length || kind === 'tint') return;
      const filled = heroParts(pick).filter((p) => p.slot === slot.name && (p.part || kind === 'rice' || kind === 'lay'));
      if (!filled.length) return;
      const mass = filling(idea, slot);
      if (mass.length) {
        for (const [place, s] of places.entries()) {
          const still = slot.fixed || !level(s);
          const own = slot.apart ? [mass[place % mass.length]] : mass;
          const [x, y, z] = [s.size.x, s.size.y, s.size.z];
          const [long, wide] = [Math.max(x, z), Math.min(x, z)];
          if (slot.strew || (!slot.mass && !still && own.every((id) => id === 'cheese' || id === 'garlic'))) layMass((kept ? strewn : letFall)({ size: [x, z], ids: own, random: kept ? random : fall, pose: s.pose, on: kept ? table : fineTable(), n: slot.n && slot.n * 2, bits: slot.scale, forms: slot.cut, food: () => edibleTable(), clear: slot.clear?.includes(pick.variant) }));
          else {
            const shape: MassShape = slot.mass ?? (long / wide > 2 ? 'strip' : y / wide > 0.62 ? 'heap' : 'mound');
            const across = shape === 'strip' && x > z;
            const pose = across ? s.pose.clone().multiply(new Matrix4().makeRotationY(Math.PI / 2)) : s.pose;
            layMass(massPieces({ shape, size: across ? [z, y, x] : [x, shape === 'mound' ? Math.min(y, wide * 0.5) : y, z], ids: own, random, pose, on: still ? undefined : table, dense: slot.dense, bits: slot.scale, body: slot.body, forms: slot.cut, apart: shape === 'square' && !kept }), { held: still });
          }
          yield;
        }
        return;
      }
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
        // (Tilted where the model has it, but let down until it touches, when it is smaller than the place it was given.)
        const touching = (pieces: FormPiece[]) => { const gap = slot.touch ? dropFine(pieces, table) : 0; return gap > -0.1 && slot.touch ? lowered(pieces, gap + 0.2) : pieces; };
        const settle = (what: string, pieces: FormPiece[]) => lay(what, still ? touching(pieces) : lowered(pieces, (kept ? dropOnto : dropFine)(pieces, table) + sink), { held: still });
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
          const whole = put(e, s.pose, { at: [0, 0, 0], turn: quarter + signed(random) * 0.08, scale: [scale, tall, scale] });
          if (slot.seat && !kept && !still)
            // (Too broad to lie anywhere in its bowl, it is made a little smaller, as a cook would put in fewer leaves.)
            for (let k = 0; k < 4 && !(yield* seat(whole, laid.flatMap((l) => l.pieces), (x, z) => table.height(x, z), sink, skinOf)); k++) {
              const b = boxOf(whole);
              const [x, z] = [(b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2];
              for (const { geometry } of whole) geometry.translate(-x, 0, -z).scale(0.93, 0.93, 0.93).translate(x, 0, z);
            }
          settle(id, whole);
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
          // (A berry is never grown to fill its place.)
          const size = (id: string) => (slot.size && !kept && ['blueberries', 'grapes'].includes(id) ? Math.min(slot.size, SMALL[id] * 1.15) : slot.size ?? (SMALL[id] ?? 2.2) * (slot.scale ?? 1));
          const mean = parts.reduce((sum, p) => sum + size(p.id), 0) / parts.length;
          const n = slot.n ?? Math.max(3, Math.min(16, Math.round((long * wide * 0.95 * (slot.dense ?? 1)) / mean ** 2)));
          // The outer ones first, then the middle: they lie up on each other as a spoonful does, a layer at
          // a time, pressed a little into the one below (set on points alone, they climbed into a tower).
          const before = table.clone();
          const fits = Math.max(2, Math.round((long * wide * 0.8) / mean ** 2));
          const each: { id: string; e: { pieces: FormPiece[]; l: number; w: number; h: number }; r: number[] }[] = [];
          for (let i = 0; i < n; i++) {
            const { id, part } = parts[(i + place) % parts.length];
            const e = yield* element(part!, k++);
            each.push({ id, e, r: [random(), random(), signed(random), signed(random)] });
          }
          /** The i-th as it falls: where its turn in the heap puts it, `fit` of its usual size. */
          const falling = (i: number, fit: number) => {
            const { id, e, r } = each[i];
            const f = Math.sqrt(1 - (i + 0.5) / n) * 0.96;
            const a = i * 2.39996 + place;
            const scale = ((size(id) * fit) / Math.max(e.l, e.w)) * (0.9 + r[0] * 0.2);
            const rx = Math.max(0, s.size.x / 2 - (e.w * scale) / 2.4), rz = Math.max(0, s.size.z / 2 - (e.l * scale) / 2.4);
            return { id, e, scale, rx, rz, pieces: put(e, s.pose, { at: [Math.cos(a) * f * rx, 0.01, Math.sin(a) * f * rz], turn: a * 1.7 + r[1], tip: r[2] * 0.18, roll: r[3] * 0.18, scale }) };
          };
          if (still) for (let i = 0; i < n; i++) lay(each[i].id, falling(i, 1).pieces, { held: true });
          else if (kept && !relaid)
            for (let i = 0; i < n; i++) {
              const { id, e, scale, pieces } = falling(i, 1);
              const layer = Math.floor(i / fits) * Math.min(e.h, e.w) * scale * 0.6;
              lay(id, lowered(pieces, Math.max(dropOnto(pieces, table) + sink, dropOnto(pieces, before) + sink - layer)));
            }
          else {
            // (A heap never climbs: a piece lies on what is under the heap, or in the hollow between two others, never balanced
            // on one, nor on a third layer (a third only for berries). Where they do not all fit so, they are cut smaller, and
            // what still has no place is left out.)
            let heap: { id: string; pieces: FormPiece[] }[] = [];
            const all = new Set(each.map((x) => x.id)).size;
            for (const fit of [1, 0.84, 0.7, 0.58]) {
              if (fit < 1 && mean * fit < 1.35) break;
              const on = table.clone();
              const down: { id: string; pieces: FormPiece[]; b: Box; deep: number }[] = [];
              for (let i = 0; i < n; i++) {
                const { id, e, scale, rx, rz, pieces } = falling(i, fit);
                // (As a piece let go on a pile does, it ends in the lowest place near where it fell, beside the others and not in them.)
                const [half, far] = [Math.max(e.l, e.w) * scale * 0.5, slot.n ? 1.6 : 1.1];
                const [cx, cz] = [s.pose.elements[12], s.pose.elements[14]];
                const at = boxOf(pieces);
                const [px, pz] = [(at.x0 + at.x1) / 2 - cx, (at.z0 + at.z1) / 2 - cz];
                const skin = skinOf(pieces);
                let best = { by: 0, dx: 0, dz: 0, cost: Infinity };
                for (let t = 0; t < (fit < 1 ? 80 : 40); t++) {
                  const [b, d] = [t * 2.39996, half * 0.42 * Math.sqrt(t)];
                  const [dx, dz] = [Math.cos(b) * d, Math.sin(b) * d];
                  if (t && Math.hypot((px + dx) / Math.max(0.2, rx), (pz + dz) / Math.max(0.2, rz)) > far) continue;
                  let by = Infinity;
                  for (const [x, y, z] of skin) {
                    const here = y - on.height(x + dx, z + dz);
                    // (It only gets worse from here: once this spot cannot win, the rest of it is not looked at.)
                    if (here < by && -(by = here) + d * 0.1 >= best.cost - 0.02) break;
                  }
                  const cost = -by + d * 0.1;
                  if (cost < best.cost - 0.02) best = { by, dx, dz, cost };
                }
                for (const p of pieces) p.geometry.translate(best.dx, 0, best.dz);
                // (Pressed in as far as its slot says, into broth or a soft filling, up to a few millimetres.)
                lowered(pieces, best.by + (slot.sink !== undefined ? Math.min(slot.sink, 0.25) : PRESSED));
                const b = boxOf(pieces);
                const least = 0.22 * Math.min(b.x1 - b.x0, b.z1 - b.z0);
                const under = down.filter((o) => Math.min(o.b.x1, b.x1) - Math.max(o.b.x0, b.x0) > least && Math.min(o.b.z1, b.z1) - Math.max(o.b.z0, b.z0) > least && b.y0 > (o.b.y0 + o.b.y1) / 2);
                const deep = 1 + Math.max(0, ...under.map((o) => o.deep));
                // (Only berries lie in a second layer, in the hollow of two; anything else lies on what is under the heap.)
                const berries = parts.every((p) => ['blueberries', 'grapes'].includes(p.id));
                if (under.length && (slot.one || !berries || deep > 3 || under.length < 2)) continue;
                down.push({ id, pieces, b, deep });
                on.add(pieces);
              }
              // (The first that takes them all, else the one that takes the most, so long as nothing is left out altogether.)
              const whole = new Set(down.map((d) => d.id)).size;
              const had = new Set(heap.map((d) => d.id)).size;
              if (whole > had || (whole === had && down.length > heap.length)) heap = down;
              if (whole === all && down.length === n) break;
              yield;
            }
            for (const { id, pieces } of heap) lay(id, pieces);
          }
        } else if (kind === 'ring') {
          const sizeOf = (id: string) => slot.size ?? Math.min((SMALL[id] ?? 2.6) * (slot.scale ?? 1), long * 0.4);
          const size = parts.reduce((sum, p) => sum + sizeOf(p.id), 0) / parts.length;
          let n = slot.n ?? Math.max(4, Math.round((Math.PI * Math.max(1, (long + wide) * 0.5 - size)) / size));
          if (!kept) {
            // (Round the ring side by side, never in each other: as many as it has room for.)
            const e0 = yield* element(parts[place % parts.length].part!, k);
            const across0 = (e0.w * sizeOf(parts[place % parts.length].id)) / e0.l;
            n = Math.max(2, Math.min(n, Math.floor((Math.PI * Math.max(1, (long + wide) * 0.5 - size)) / (across0 * 0.96))));
          }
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
          let n = slot.n ?? Math.max(2, Math.min(9, Math.floor((long - e0.w * scale0) / step) + 1));
          let gap = n > 1 ? Math.min(step * (slot.n ? 9 : 1.25), (long - e0.w * scale0) / (n - 1)) : 0;
          if (!kept && n > 1) {
            // (Slices lie against each other, not in each other: a fat one takes more room, so fewer fit.)
            // (Of a mix, by the thickest.)
            let fat = e0;
            for (const p of parts) {
              const e = yield* element(p.part!, 0);
              if (e.h * Math.min(wide / e.l, real) > fat.h * Math.min(wide / fat.l, real)) fat = e;
            }
            const k0 = Math.min(wide / fat.l, slot.size ? slot.size / fat.l : real);
            const want = gap;
            const deep = () => {
              const lean0 = kind === 'fan' ? Math.min(0.5, Math.atan2(fat.h * k0 * 1.1, gap)) : 0;
              const one = posed(fat.pieces, { turn: across ? 0 : Math.PI / 2, roll: across ? lean0 : -lean0, scale: k0 });
              return intoEachOther(one, one, across ? gap : 0, across ? 0 : gap);
            };
            for (let k = 0; k < 10 && deep() > 0.15; k++) gap *= 1.13;
            if (gap > want) n = Math.max(2, Math.min(n, Math.floor((long * 1.06 - e0.w * scale0) / gap) + 1));
            yield;
          }
          const before = table.clone();
          let last: FormPiece[] | undefined;
          let slid = 0;
          void first;
          for (let i = 0; i < n; i++) {
            const { id, part } = parts[parts.length > places.length ? i % parts.length : place % parts.length];
            const e = yield* element(part!, k++);
            const scale = Math.min(wide / e.l, slot.size ? slot.size / e.l : real);
            const along = (i - (n - 1) / 2 + slid * 0.14) * gap;
            const lean = kind === 'fan' && n > 1 ? Math.min(0.5, Math.atan2(e.h * scale * 1.1, gap)) : 0;
            // In the slot's frame the line runs along its long side; a slice's long side lies across it.
            let pieces = put(e, s.pose, { at: across ? [along, 0, 0] : [0, 0, along], turn: across ? 0 : Math.PI / 2, roll: across ? lean : -lean, scale });
            if (!still) {
              pieces = lowered(pieces, dropOnto(pieces, before) + sink * 0.5);
              // (Where what they lie on rises or dips, one more nudge along keeps it off the one before.)
              const on = new Vector3(across ? 1 : 0, 0, across ? 0 : 1).transformDirection(s.pose).multiplyScalar(gap * 0.14);
              for (let t = 0; t < 8 && !kept && last && intoEachOther(last, pieces) > 0.24; t++) {
                for (const p of pieces) p.geometry.translate(on.x, 0, on.z);
                slid++;
                pieces = lowered(pieces, dropOnto(pieces, before) + sink * 0.5);
              }
            }
            last = pieces;
            lay(id, pieces, { held: still });
          }
        }
        yield;
      }
    };

    /** How high a thing's middle is: what it stands on there, and what the next thing will. */
    const middle = (pieces: FormPiece[], at: [number, number], r: number) => {
      let low = Infinity;
      const own = new Table(() => -Infinity);
      own.add(pieces);
      const tops: number[] = [];
      for (const p of pieces) {
        const pos = p.geometry.getAttribute('position');
        for (let i = 0; i < pos.count; i++) if (Math.hypot(pos.getX(i) - at[0], pos.getZ(i) - at[1]) < r) low = Math.min(low, pos.getY(i));
      }
      for (let k = 0; k < 24; k++) {
        const h = own.height(at[0] + Math.cos(k * 2.4) * r * Math.sqrt((k + 0.5) / 24), at[1] + Math.sin(k * 2.4) * r * Math.sqrt((k + 0.5) / 24));
        if (Number.isFinite(h)) tops.push(h);
      }
      return { low: Number.isFinite(low) ? low : boxOf(pieces).y0, top: tops.length ? tops.reduce((a, b) => a + b, 0) / tops.length : boxOf(pieces).y1 };
    };

    /** One ingredient as a flat layer of a stack, its own real thickness, its underside on `plane`. Gives the next plane. */
    const layer = function* (id: string, slot: HeroSlot, at: [number, number], foot: [number, number], square: boolean, turn: number, plane: number): Generator<void, number> {
      const own = LAYERS[id];
      const kind = slot.cut?.[id] === 'mass' || !own ? LAYERS.mass : own;
      const pose = new Matrix4().makeTranslation(at[0], plane, at[1]).multiply(new Matrix4().makeRotationY(turn));
      // (A slider's layers are thinner than a burger's.)
      const fit = Math.max(0.62, Math.min(1, Math.min(...foot) / 8));
      const thick = kind.thick * fit * (kind.loose ? 1 : hero.layers!.thick ?? 1);
      if (!kind.part) {
        layMass(massPieces({ shape: square ? 'square' : 'round', size: [foot[0] * 0.95, thick, foot[1] * 0.95], ids: [id], random, pose: pose.clone().multiply(new Matrix4().makeTranslation(0, -0.04, 0)), dense: 1.1, facing: -0.35 }));
        return plane + thick * 0.95;
      }
      const spots = kind.row
        ? Array.from({ length: kind.n }, (_, i) => [((i - (kind.n - 1) / 2) / kind.n) * 0.94, 0] as const)
        : kind.n === 1 ? [[0, 0] as const] : square ? ([[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]] as const).slice(0, kind.n).map(([x, z]) => [x * 0.24, z * 0.24] as const) : Array.from({ length: kind.n }, (_, i) => [Math.cos(i * ((Math.PI * 2) / kind.n) + 0.5) * 0.24, Math.sin(i * ((Math.PI * 2) / kind.n) + 0.5) * 0.24] as const);
      const part = slotPart(slot, id)!;
      const all: FormPiece[] = [];
      for (const [i, [x, z]] of spots.entries()) {
        const e = yield* element(part, i);
        const k = (foot[1] * kind.len) / e.l;
        // (A leaf or a melting slice keeps its ruffles and its falling corners: only its middle is this thin.)
        const tall = kind.loose ? k : thick / e.h;
        const piece = posed(e.pieces, { turn: kind.row || kind.loose ? 0 : random() * 6, scale: [kind.row ? Math.min(k, ((foot[0] * 1.25) / kind.n) / e.w) : k, tall, k] });
        all.push(...posed(posed(piece, { at: [x * foot[0], 0.03 * i, z * foot[1]] }), pose));
      }
      const r = Math.min(foot[0], foot[1]) * 0.28;
      lowered(all, middle(all, at, r).low - plane + 0.04);
      lay(id, all, { stacked: true });
      return plane + thick * 0.9;
    };

    /** The whole stack, bottom to top: each layer's underside is the last one's top, never a high point. */
    const stacked = function* (): Generator<void, void> {
      const { order: list, foot, square = false, turn = 0 } = hero.layers!;
      const places = variant.slots.filter((s) => s.name === 'stack');
      const base = boxOf(shell(''));
      const stacks = places.length ? places.map((s) => ({ at: [s.pose.elements[12], s.pose.elements[14]] as [number, number], foot: [s.size.x, s.size.z] as [number, number], turn: Math.atan2(s.pose.elements[8], s.pose.elements[10]) })) : [{ at: [(base.x0 + base.x1) / 2, (base.z0 + base.z1) / 2] as [number, number], foot, turn: (turn * Math.PI) / 180 }];
      for (const [n, stack] of stacks.entries()) {
        const r = Math.min(...stack.foot) * 0.3;
        let plane = middle(shell(''), stack.at, r).top;
        const named = (g: string) => (n ? `${g}_${n + 1}` : g);
        for (const name of list) {
          if (name.startsWith('~')) {
            const pieces = shell(named(name.slice(1)));
            if (!pieces.length) continue;
            const { low, top } = middle(solid(pieces), stack.at, r);
            // (A pick goes down through it all, its head standing clear.)
            const down = name.startsWith('~pick') ? boxOf(pieces).y1 - plane - 2.1 : low - plane + (name.startsWith('~top') ? 0.12 : 0.05);
            lay(`${pick.id} ${named(name.slice(1))}`, lowered(pieces, down));
            if (!name.startsWith('~pick')) plane = top - down;
          } else {
            const slot = hero.slots.find((s) => s.name === name)!;
            if (slot.fill === 'tint') continue;
            for (const id of pick.fills[name] ?? []) if (slot.cut?.[id] !== 'tint') plane = yield* layer(id, slot, stack.at, stack.foot, square, stack.turn, plane);
          }
          yield;
        }
      }
    };

    /** The modelled sauce laid over what is there (kit/pourOver.ts), `k` the how-manieth of its kind. */
    const overIt = (p: HeroPour, at: [number, number], k: number, o: { level?: number; fit?: number } = {}) => {
      const form = POUR_FORMS[p.form ?? 'stack'];
      const name = form.variants[(seed + k) % form.variants.length];
      const shell2 = assetVariants('sauce-pour')?.get(name)?.meshes[0].geometry;
      if (!shell2) return;
      const ground = new Table(() => 0, 0.12);
      ground.add(p.under ? laid[0].pieces : laid.flatMap((l) => l.pieces));
      const fit = o.fit ?? 1;
      const geometry = pourOver(ground, { shell: shell2, rim: form.rim, at: [at[0] + (p.off?.[0] ?? 0), at[1] + (p.off?.[1] ?? 0)], turn: ((p.turn ?? 0) * Math.PI) / 180 + Math.sin(seed * 1.7 + k * 2.4) * 0.14, reach: (p.far ?? 7) * fit, least: p.least && p.least * fit, tight: p.tight, deep: (p.down ?? 1) * fit, thick: (p.thick ?? 1) * fit, wells: p.wells && [p.wells[0] + (o.level ?? 0), p.wells[1] * fit] });
      lay(`${pick.id} pour`, [{ role: p.role, geometry: withFrame(geometry, true), asset: `hero-${pick.id}/${pick.variant}` }], { poured: true });
    };
    /** A sauce, poured on what is there now. */
    const pour = (p: HeroPour) => {
      const bare = new Table(() => 0);
      if (p.under) bare.add(laid[0].pieces);
      const on = p.under ? bare : table;
      const named = p.over?.startsWith('~') ? `${pick.id} ${p.over.slice(1)}` : undefined;
      // (Along a slot's own line when the model gives one: a hot dog lies at a slant.)
      const frames = variant.slots.filter((s) => s.name === (p.over ?? 'pour'));
      for (const [k, f] of frames.entries()) {
        if (p.kind === 'over') {
          const m = f.pose.elements;
          overIt(p, [m[12], m[14]], k, { level: m[13], fit: p.fit ? f.size.x / 6 : 1 });
          continue;
        }
        if (p.kind === 'pool') {
          const m = f.pose.elements;
          const out = tongues(1, p.deep ?? 0.18, p.lobes ?? 5, (seed % 97) + k * 3.1, 2.2);
          lay(`${pick.id} pour`, [{ role: p.role, geometry: withFrame(pool({ outline: (a) => ((p.reach ?? 1) * out(a)) / Math.hypot((2 * Math.cos(a)) / f.size.x, (2 * Math.sin(a)) / f.size.z), at: [m[12], m[14]], depth: p.t ?? 0.22, edge: 0.18, floor: () => m[13] }), true), asset: `hero-${pick.id}/${pick.variant}` }]);
          continue;
        }
        if (p.kind === 'drape') {
          const m = f.pose.elements;
          const fit = p.fit ? f.size.x / 6 : 1;
          lay(`${pick.id} pour`, [{ role: p.role, geometry: withFrame(drape(on, { wells: p.wells && [p.wells[0] + m[13], p.wells[1] * fit], at: [m[12] + (p.off?.[0] ?? 0), m[14] + (p.off?.[1] ?? 0)], reach: tongues((p.reach ?? Math.min(f.size.x, f.size.z) / 2) * fit, (p.deep ?? 2) * fit, p.lobes ?? 6, (seed % 97) + k * 7.3, p.wide), t: p.t ?? 0.2 }), true), asset: `hero-${pick.id}/${pick.variant}` }]);
          continue;
        }
        const turns = p.turns ?? 6;
        const path = Array.from({ length: turns * 12 + 1 }, (_, i): [number, number] => {
          const g = i / (turns * 12);
          const q = new Vector3((Math.sin(g * turns * Math.PI * 2) * f.size.x) / 2, 0, (g - 0.5) * f.size.z).applyMatrix4(f.pose);
          return [q.x, q.z];
        });
        lay(`${pick.id} pour`, [{ role: p.role, geometry: withFrame(drizzle(on, { path, width: p.t ?? 0.2, t: (p.t ?? 0.2) * 0.6 }), true), asset: `hero-${pick.id}/${pick.variant}` }]);
      }
      if (frames.length) return;
      const bodies = p.over ? laid.filter((l) => (named ? l.what.replace(/[_\d]+$/, '') === named : pick.fills[p.over!]?.includes(l.what) || l.what === p.over)) : [{ pieces: laid.flatMap((l) => l.pieces) }];
      for (const [k, body] of bodies.entries()) {
        const b = boxOf(body.pieces);
        const at: [number, number] = [(b.x0 + b.x1) / 2 + (p.off?.[0] ?? 0), (b.z0 + b.z1) / 2 + (p.off?.[1] ?? 0)];
        if (p.kind === 'over') {
          overIt(p, at, k);
          continue;
        }
        const span = p.span ?? 0.8;
        const [hx, hz] = [((b.x1 - b.x0) / 2) * span, ((b.z1 - b.z0) / 2) * span];
        let geometry: BufferGeometry;
        if (p.kind === 'drape') geometry = drape(on, { wells: p.wells, at, reach: tongues(p.reach ?? Math.min(hx, hz), p.deep ?? 2, p.lobes ?? 6, (seed % 97) + k * 7.3, p.wide), t: p.t ?? 0.2 });
        else {
          const turns = p.turns ?? 5;
          const path: [number, number][] = p.kind === 'spiral'
            ? Array.from({ length: turns * 24 + 1 }, (_, i) => { const f = i / (turns * 24); return [at[0] + Math.cos(f * turns * 6.283) * hx * f, at[1] + Math.sin(f * turns * 6.283) * hz * f]; })
            : Array.from({ length: turns * 12 + 1 }, (_, i) => { const f = i / (turns * 12); const w = Math.sin(f * turns * Math.PI * 2 + 0.4); return hx >= hz ? [at[0] + (f * 2 - 1) * hx, at[1] + w * hz] : [at[0] + w * hx, at[1] + (f * 2 - 1) * hz]; });
          geometry = drizzle(on, { path, width: p.t ?? 0.2, t: (p.t ?? 0.2) * 0.6 });
        }
        lay(`${pick.id} pour`, [{ role: p.role, geometry: withFrame(geometry, true), asset: `hero-${pick.id}/${pick.variant}` }]);
      }
    };
    const toPour = (hero.pours ?? []).filter((p) => pours(idea, p));

    // The shell's fixed parts, then each slot and each part that closes over them, bottom to top.
    const isGhost = (p: FormPiece) => !!hero.ghost?.[p.role]?.includes(pick.variant);
    const base = shell('');
    // (Light and line painted on a glass are no thing that stands or falls: they are laid on at the end, where its glass came to be.)
    const lights = base.filter((p) => isGlassPaint(p.role));
    for (const p of lights) base.splice(base.indexOf(p), 1);
    const glasses = base.filter((p) => p.role === 'glass2').map((p) => ({ p, was: boxOf([p]) }));
    // (Its peanuts lie on the noodles before anything is strewn on them.)
    if (!kept && pick.id === 'pad-thai') dropCrumbs(base, [], () => 0);
    lay(`${pick.id} shell`, base);
    // (A sauce now poured instead: it still holds up what was laid on it, but is not drawn.)
    const ghosts = base.filter(isGhost);
    if (ghosts.length) laid[0].pieces = base.filter((p) => !isGhost(p));
    yield;
    if (hero.layers) {
      yield* stacked();
      for (const name of [...hero.layers.order]) if (order.includes(name)) order.splice(order.indexOf(name), 1);
      // (A numbered group belongs to its own stack.)
      for (const name of [...order]) if (/_\d+$/.test(name) && hero.layers.order.includes(name.replace(/_\d+$/, ''))) order.splice(order.indexOf(name), 1);
    }
    for (const p of toPour) if (!order.includes(`^${p.role}`)) order.push(`^${p.role}`);
    for (const name of order) {
      if (name.startsWith('^')) {
        for (const p of toPour) if (p.role === name.slice(1)) pour(p);
        yield;
        continue;
      }
      if (name.startsWith('~')) {
        const pieces = shell(name.slice(1));
        if (pieces.length && (hero.layers || hero.seat)) {
          // Set down on the mean height under its middle, pressed in a little: never on one high point.
          const b = boxOf(pieces);
          const at: [number, number] = [(b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2];
          const r = Math.min(b.x1 - b.x0, b.z1 - b.z0) * 0.33;
          let under = 0;
          for (let k = 0; k < 32; k++) under += table.height(at[0] + Math.cos(k * 2.4) * r * Math.sqrt((k + 0.5) / 32), at[1] + Math.sin(k * 2.4) * r * Math.sqrt((k + 0.5) / 32)) / 32;
          lay(`${pick.id} ${name.slice(1)}`, lowered(pieces, middle(solid(pieces), at, r).low - under + (hero.press ?? 0.12)));
        } else if (pieces.length) lay(`${pick.id} ${name.slice(1)}`, lowered(pieces, dropOnto(solid(pieces), table) + (hero.press ?? 0.25)));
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
      // (A stack's layers are long, low strips: coloured from their edge in, not round a middle.)
      const map = hero.layers ? 'edge' : 'radial';
      for (const back of [true, false]) {
        const plane = new Plane().setFromNormalAndCoplanarPoint(new Vector3(0, 0, back ? 1 : -1), new Vector3(0, 0, cz));
        for (const l of laid) {
          if (l.pieces.some((p) => p.bit)) {
            // (A small piece stays whole, on the side its middle is; what it lies in is cut.)
            const kept = l.pieces.filter((p) => p.bit && (boxOf([p]).z0 + boxOf([p]).z1) / 2 < cz === back);
            const soft = l.pieces.filter((p) => !p.bit).flatMap((p) => cutPieces([{ ...p, geometry: p.geometry.clone() }], plane, p.role, map));
            const pose = new Matrix4().makeTranslation(back ? -apart : apart, 0, back ? 0.6 : 0).multiply(new Matrix4().makeRotationY(back ? 0.16 : Math.PI - 0.16)).multiply(new Matrix4().makeTranslation(-cx, 0, -cz));
            if (kept.length || soft.length) halves.push({ ...l, pieces: posed([...soft, ...kept], pose) });
            continue;
          }
          const b = boxOf(l.pieces);
          if (back ? b.z0 >= cz : b.z1 <= cz) continue;
          const crosses = b.z0 < cz && b.z1 > cz;
          // (A shell's parts are bodies of their own, each with its own cut face; an ingredient's are one body.)
          const copies = l.pieces.map((p) => ({ ...p, geometry: p.geometry.clone() }));
          const bodies = l.pieces[0]?.asset?.startsWith('hero-') ? copies.map((p) => [p]) : [copies];
          const pieces = crosses ? bodies.flatMap((b2) => cutPieces(b2, plane, CUT_FACE[b2[0].role] ?? b2[0].role, map)) : copies;
          const pose = new Matrix4().makeTranslation(back ? -apart : apart, 0, back ? 0.6 : 0).multiply(new Matrix4().makeRotationY(back ? 0.16 : Math.PI - 0.16)).multiply(new Matrix4().makeTranslation(-cx, 0, -cz));
          halves.push({ ...l, pieces: posed(pieces, pose) });
          yield;
        }
      }
      body = halves;
    }

    // What no slot takes goes beside it, each in one neat, small pile (`sidePile`).
    const food = boxOf(body.flatMap((l) => l.pieces));
    const beside: Laid[] = [];
    const heaped: { laid: Laid[]; honey: boolean }[] = [];
    // (Nor is anything lost in a variant with no place for its slot: it goes beside too, `piles`.)
    const mine = piles(idea).filter((p) => pick.sides.includes(p.id) || !body.some((l) => l.what === p.id));
    for (const [i, { id, part, honey }] of mine.entries()) {
      // (Beside a long dish on a plate it would push that up the plate's rim: it lies in front of its right end.)
      const long = hero.ware === 'plate' && food.x1 - food.x0 > 17 && food.z1 - food.z0 < 12;
      // (Two halves stand tall and hide what is level with them: there it lies toward the front.)
      const z = hero.cut?.includes(pick.variant) ? food.z1 - 0.6 : (food.z0 + food.z1) / 2 + (food.z1 - food.z0) * 0.12;
      const at: [number, number] = long ? [food.x1 - 3.4 - i * 5.8, food.z1 + 3.2] : [food.x1 + 3.2, z + (i - (mine.length - 1) / 2) * 5.6];
      const own: Laid[] = [];
      if (BIT_FORMS.has(readPart(part).form)) {
        const mass = ++masses;
        for (const m of massPieces({ shape: 'mound', size: [5, 2.1, 4.6], ids: [id], random, pose: new Matrix4().makeTranslation(at[0], 0, at[1]) })) own.push({ what: id, side: true, pieces: m.pieces, mass });
      } else {
        const e = yield* element(part, 0);
        const scale = 4.9 / Math.max(e.l, e.w);
        own.push({ what: id, side: true, pieces: posed(e.pieces, { at: [at[0], 0, at[1]], turn: random() * 6.283, scale }) });
      }
      beside.push(...own);
      heaped.push({ laid: own, honey });
    }
    // (A dish the user called finished keeps the loose pieces it had from a slot with no place.)
    if (kept) {
      const homeless = hero.slots.filter((s) => !variant.slots.some((v) => v.name === s.name)).flatMap((s) => heroParts(pick).filter((p) => p.slot === s.name && p.part).map((p) => ({ part: p.part!, id: p.id })));
      for (const { id, part } of homeless.filter((h) => !body.some((l) => l.what === h.id) && !heroParts(pick).some((p) => p.id === h.id && !p.part))) {
        const z = (food.z0 + food.z1) / 2 + (food.z1 - food.z0) * 0.12;
        if (BIT_FORMS.has(readPart(part).form)) {
          for (const m of massPieces({ shape: 'mound', size: [5.4, 1.9, 4.8], ids: [id], random, pose: new Matrix4().makeTranslation(food.x1 + 3.2, 0, z) })) beside.push({ what: id, side: true, pieces: m.pieces, mass: ++masses });
          continue;
        }
        const e = yield* element(part, 0);
        const scale = Math.min(1, 7 / e.l);
        beside.push({ what: id, side: true, pieces: posed(e.pieces, { at: [food.x1 + e.l * scale * 0.45 + 0.5, 0, z], turn: Math.PI / 2 + signed(random) * 0.35, scale }) });
      }
    }

    const aside = shell('side');
    if (aside.length) {
      const b = boxOf(aside);
      beside.push({ what: `${pick.id} side`, side: true, pieces: posed(aside, { at: [food.x1 - b.x0 + 0.9, 0, (food.z0 + food.z1) / 2 - (b.z0 + b.z1) / 2 + (food.z1 - food.z0) * 0.06] }) });
    }

    // The ware, sized to the food: its flat middle under the hero's foot.
    // (With a ghost, the dish stands and is sized as it did when that sauce was its own.)
    const sized = ghosts.length ? [...body.filter((l) => !l.what.endsWith(' pour')), { what: '', pieces: ghosts }] : body;
    const all = boxOf([...sized, ...beside].flatMap((l) => l.pieces));
    const at: [number, number] = [(all.x0 + all.x1) / 2, (all.z0 + all.z1) / 2];
    let reach = 0;
    let foot = 0;
    for (const l of [...sized, ...beside])
      for (const p of l.pieces) {
        const pos = p.geometry.getAttribute('position');
        for (let i = 0; i < pos.count; i += 2) {
          const r = Math.hypot(pos.getX(i) - at[0], pos.getZ(i) - at[1]);
          reach = Math.max(reach, r);
          if (pos.getY(i) < 0.6) foot = Math.max(foot, r);
        }
      }
    let sidePlated = false;
    const alone = hero.ware === 'own' || hero.bare?.includes(pick.variant) || ((!kept || unplated) && servedIn(variant.shells));
    // (A pan never stands on a plate: what goes with it lies beside it on the table.)
    const kind = alone ? undefined : (hero.ware as DishIdea['ware']);
    let floor: (x: number, z: number) => number = () => 0;
    let ware: FormPiece[] = [];
    let wareR = Infinity;
    // (Served in its own vessel, what lies beside it is not left loose on the table: each heap has a small plate of its own.)
    // (Not by a pan: a pan is the one vessel there, G7.)
    if (!kind && (!kept || unplated) && !variant.shells.some((s) => ['iron', 'copper', 'granite', 'pot'].includes(s.role))) {
      const held = boxOf(body.filter((l) => / shell$/.test(l.what)).flatMap((l) => l.pieces));
      const outside = (bx: Box) => bx.x0 > held.x1 - 0.3 || bx.x1 < held.x0 + 0.3 || bx.z0 > held.z1 - 0.3 || bx.z1 < held.z0 + 0.3;
      const loose = [...beside.filter((l) => !l.what.endsWith(' side')), ...body.filter((l) => !l.held && !/ shell$/.test(l.what) && !l.what.startsWith(`${pick.id} `) && boxOf(l.pieces).y0 < 0.03 && outside(boxOf(l.pieces)))];
      // (Heaps near each other share one.)
      const heaps: Laid[][] = [];
      for (const l of loose) {
        const bl = boxOf(l.pieces);
        const near = heaps.filter((h) => { const bh = boxOf(h.flatMap((o) => o.pieces)); return bl.x0 < bh.x1 + 2.5 && bl.x1 > bh.x0 - 2.5 && bl.z0 < bh.z1 + 2.5 && bl.z1 > bh.z0 - 2.5; });
        const one = [l, ...near.flat()];
        for (const h of near) heaps.splice(heaps.indexOf(h), 1);
        heaps.push(one);
      }
      const floors: ((x: number, z: number) => number)[] = [];
      for (const heap of heaps) {
        const b = boxOf(heap.flatMap((l) => l.pieces));
        const r = Math.max(3.2, Math.hypot(b.x1 - b.x0, b.z1 - b.z0) / 2 + 1.1);
        const mid: [number, number] = [(b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2];
        // (Clear of the vessel: moved straight away from it.)
        const [hx, hz] = [(held.x0 + held.x1) / 2, (held.z0 + held.z1) / 2];
        const d = Math.hypot(mid[0] - hx, mid[1] - hz) || 1;
        const [ux, uz] = [(mid[0] - hx) / d, (mid[1] - hz) / d];
        const reach = Math.abs(ux) * (held.x1 - held.x0) / 2 + Math.abs(uz) * (held.z1 - held.z0) / 2;
        const push = Math.max(0, reach + r + 0.4 - d);
        if (push) for (const l of heap) for (const p of l.pieces) p.geometry.translate(ux * push, 0, uz * push);
        const at: [number, number] = [mid[0] + ux * push, mid[1] + uz * push];
        const w = makeWare({ ...idea, ware: 'plate', base: 'none' }, seed, { at, r, hx: r, hz: r });
        // (Its height is its own, inside its rim: past it is the table.)
        floors.push((x, z) => (Math.hypot(x - at[0], z - at[1]) < r ? w.floor(x, z) : 0));
        ware.push(...w.pieces.map((piece) => ({ ...piece, shadowBelow: Math.min(1, 1 / Math.max(0.5, boxOf([piece]).y1 - boxOf([piece]).y0)) })));
      }
      if (floors.length) (floor = (x, z) => Math.max(...floors.map((f) => f(x, z)))), (sidePlated = true);
    }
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
    const whole = (l: Laid) => (l.mass ? [...body, ...beside].filter((o) => o.mass === l.mass) : [l]).flatMap((o) => o.pieces);
    const apart = new Set(hero.cut?.includes(pick.variant) ? [] : body.filter((l) => !l.held && !/ shell$/.test(l.what) && !l.what.startsWith(`${pick.id} `) && boxOf(whole(l)).y0 < 0.03));
    const bodyPieces = body.filter((l) => !apart.has(l)).flatMap((l) => l.pieces);
    const down = dropOnto([...(ghosts.length ? sized.filter((l) => !apart.has(l)).flatMap((l) => l.pieces) : bodyPieces)], sidePlated ? new Table(() => 0) : ground);
    // (The dish stands on the table; only what is beside it is on its small plate.)
    lowered(bodyPieces, down);
    const drops = new Map<Laid, number>([...apart, ...beside].map((l) => [l, dropOnto(whole(l), ground) + (l.side ? 0.06 : 0.01)]));
    for (const [l, by] of drops) lowered(l.pieces, by);
    if (!hero.cut?.includes(pick.variant)) {
      // (Nothing hangs: what the model set down by itself comes down by itself, and so does each crumb.)
      // (On a dish the user called finished, only what plainly hung.)
      const least = kept ? 0.35 : undefined;
      // (Skewers lie on what is threaded on them, not on the plate.)
      if (!ghosts.length && pick.id !== 'kebab' && (!kept || pick.id === 'donut')) standEach(body[0].pieces, body.filter((l) => l !== body[0] && !apart.has(l)), floor, pick.id, variants!.get(pick.variant) ? pick.variant : 'v01', least);
      yield;
      // (A bowl's granola is clumps the fruit lies on, not crumbs.)
      if (pick.id !== 'granola-bowl' && pick.id !== 'smoothie-bowl') for (const l of [...body, ...beside]) if (l.pieces.some((p) => p.asset?.startsWith('hero-'))) dropCrumbs(l.pieces, [...body, ...beside].filter((o) => o !== l).flatMap((o) => o.pieces), floor, least, kept ? 'greens' : undefined);
      if (!kept) restLoose([...body, ...beside], floor);
      yield;
      // (And nothing hangs by a corner: each is set where it is held up.)
      if (!kept || unplated) {
        const all2 = [...body, ...beside];
        const own = boxOf(body[0].pieces);
        // (In its own vessel, inside that vessel's outline: the corners of the square round a bowl are the bare table. A dish the user called finished keeps what it had.)
        const outline = new Table(() => -1);
        outline.add(body[0].pieces);
        // (In a tray with paper, inside its walls: the paper's edge lies out over the rim.)
        const rim = body[0].pieces.some((p) => p.role === 'paper') && pick.id === 'traybake' ? 2.6 : 0;
        const inside = (x: number, z: number) => (wareR === Infinity ? x > own.x0 + rim && x < own.x1 - rim && z > own.z0 + rim && z < own.z1 - rim && (kept || [[0, 0], [0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]].every(([a, b]) => outline.height(x + a, z + b) > -1)) : Math.hypot(x - at[0], z - at[1]) < wareR - 0.4);
        const shifted = holdUp([...all2, { what: 'ware', pieces: ware }], floor, inside);
        for (const list of [body, beside]) for (let i = list.length - 1; i >= 0; i--) if (!all2.includes(list[i])) list.splice(i, 1);
        // (Each set down on what is really under it, point by point: the grid it was found on is coarser.)
        for (const l of shifted) {
          const under = new Table(floor, 0.15);
          for (const o of all2) if (o !== l && !(shifted.has(o) && boxOf(o.pieces).y0 > boxOf(l.pieces).y0)) under.add(o.pieces);
          // (Down, or up a hair off the ware: on a coarser grid a neighbour's edge can read as under it, a centimetre up.)
          lowered(l.pieces, Math.max(-0.1, dropFine(l.pieces, under)));
          // (Never into the table.)
          const low = boxOf(l.pieces).y0;
          if (low < 0) lowered(l.pieces, low);
        }
        // (A piece with no place to lie, one of several of the same thing, is left off, as a cook would leave the extra berry in the punnet.)
        // (One at a time, from the top: what lay on it may hang once it is gone.)
        // (What was strewn on a piece that has moved falls again, before anything is said to lie on it.)
        const strewnDown = () => {
          const strewn = [...body, ...beside].filter((l) => l.fallen);
          if (strewn.length) fallAgain(strewn.flatMap((l) => l.pieces), [...body, ...beside].filter((l) => !l.fallen).flatMap((l) => l.pieces), floor);
        };
        if (shifted.size) strewnDown();
        for (let k = 0; k < 12; k++) {
          const left = [...body, ...beside];
          const found = unheld([...left, { what: 'ware', pieces: ware }], floor, 0.6).filter(({ l }) => !l.held && !l.what.endsWith(' shell') && left.filter((o) => o.what === l.what).length > 1);
          if (!found.length) break;
          const top = found.reduce((a, b) => (boxOf(b.l.pieces).y0 > boxOf(a.l.pieces).y0 ? b : a)).l;
          for (const list of [body, beside]) { const i = list.indexOf(top); if (i >= 0) list.splice(i, 1); }
          // (There may be a place for another now.)
          for (const l of holdUp([...body, ...beside, { what: 'ware', pieces: ware }], floor, inside)) shifted.add(l);
          strewnDown();
        }
      }
    }
    yield;

    // Honey over a pile of fruit, in one loose thread, now that it lies where it will.
    for (const { laid: own, honey } of heaped) {
      if (!honey || !beside.includes(own[0])) continue;
      const on = new Table(floor, 0.15);
      on.add(own.flatMap((l) => l.pieces));
      const b = boxOf(own.flatMap((l) => l.pieces));
      const [cx, cz, hx, hz] = [(b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2, ((b.x1 - b.x0) / 2) * 0.62, ((b.z1 - b.z0) / 2) * 0.56];
      const path = Array.from({ length: 145 }, (_, i): [number, number] => { const f = i / 144; const w = Math.sin(f * 4 * Math.PI * 2 + 0.4); return [cx + (f * 2 - 1) * hx, cz + w * hz * Math.sqrt(Math.max(0.12, 1 - (f * 2 - 1) ** 2))]; });
      own[0].pieces.push({ role: 'honey', geometry: withFrame(drizzle(on, { path, width: 0.085, t: 0.075 }), true) });
    }

    // Herbs last, on the food.
    const parts: FormPiece[] = [...body, ...beside].flatMap((l) => l.pieces);
    const herbs = hero.herbs ?? (idea.sweet ? 0 : 5);
    let hover = 0;
    if (herbs) {
      const top = new Table(floor, kept ? 0.2 : 0.15);
      top.add(parts);
      const kindOf = dishHerb(seed, !!idea.sweet);
      const food2 = new Table(floor, kept ? 0.2 : 0.15);
      // (On what is in a bun, never on the bun: a sprig would hang on its lip.)
      food2.add(edible(parts).filter((p) => kept || !(pick.id === 'bao' && p.role === 'dough')));
      if (kept) {
        // (Each stays where it was; one that stood on a point is leaned and let down, moved no further than it must be.)
        for (let i = 0, tries = 0; i < herbs && tries < 60; tries++) {
          const x = food.x0 + (0.12 + random() * 0.76) * (food.x1 - food.x0), z = food.z0 + (0.12 + random() * 0.76) * (food.z1 - food.z0);
          if (top.height(x, z) < floor(x, z) + 0.5) continue;
          const leaf = foodHerb(kindOf, random) ?? [herbLeaf(random)];
          const turn = random() * 6;
          const bit = posed(leaf, { scale: 1.7, turn, at: [x, 0, z] });
          const flat = settled(bit, top, { random: () => 0, tilt: 0, food: food2 });
          const was = lying(bit, top);
          if (was >= 3 && flat.on > 0.5) parts.push(...lowered(bit, dropOnto(bit, top) + 0.03));
          else {
            let best = flat;
            for (let k = 1; k < 90 && (best.touching < 4 || best.on < 0.9); k++) {
              const [a, r] = [k * 2.39996, 0.22 * Math.sqrt(k)];
              const [x2, z2] = [x + Math.cos(a) * r, z + Math.sin(a) * r];
              if (food2.height(x2, z2) < floor(x2, z2) + 0.5) continue;
              const tried = settled(posed(leaf, { scale: 1.7, turn, at: [x2, 0, z2] }), top, { random: () => 0, tilt: 0, food: food2 });
              if (tried.touching + tried.on * 2 - tried.slope * 0.3 > best.touching + best.on * 2 - best.slope * 0.3 + 0.05) best = tried;
            }
            parts.push(...best.pieces);
          }
          i++;
        }
      } else {
        const spot = (): [number, number] | undefined => {
          const x = food.x0 + (0.06 + fall() * 0.88) * (food.x1 - food.x0), z = food.z0 + (0.06 + fall() * 0.88) * (food.z1 - food.z0);
          return food2.height(x, z) < floor(x, z) + 0.5 ? undefined : [x, z];
        };
        const strewOver = (n: number, make: () => FormPiece[], scale: number, near: [number, number]) => {
          const down = scatter(n, fall, {
            spot, near, tries: 170,
            lay: (_, at2, turn) => {
              if (food2.height(...at2) < floor(...at2) + 0.4) return undefined;
              const lies = settled(posed(make(), { scale, turn, at: [at2[0], 0, at2[1]] }), top, { random: fall, food: food2, floor, press: 0.07 });
              if (lies.on < 0.86) return undefined;
              // (A fleck is too thin to be pressed in that far: it goes where it lies by itself.)
              if (scale < 1.5 && lies.touching < 3) return undefined;
              // (On ground this rough a leaf lies a little into it, or it stands on its bumps.)
              if (lies.touching < 4) lowered(lies.pieces, lies.touching < 3 ? 0.22 : 0.14);
              for (const p of lies.pieces) TURNS.set(p.geometry, turn);
              return { done: lies.pieces, good: Math.min(1, lies.touching / 4) * (lies.slope < 0.9 ? 1 : 0.55) * (lies.on > 0.96 ? 1 : lies.on * 0.6) };
            },
          });
          for (const pieces of down) parts.push(...pieces);
        };
        strewOver(herbs, () => foodHerb(kindOf, fall) ?? [herbLeaf(fall)], 1.7, [1.3, 2.3]);
        if (hero.flecks) strewOver(hero.flecks, () => foodPieces({ ingredient: 'spice', form: 'flake' }, fall, ['fleck']) ?? [], 1, [0.4, 1.1]);
      }
    }

    // (And one sprig on each pile beside it, near its top.)
    for (const { laid: own } of heaped) {
      if (!beside.includes(own[0])) continue;
      const pieces = own.flatMap((l) => l.pieces);
      const heap = new Table(floor, 0.15);
      heap.add(pieces);
      const b = boxOf(pieces);
      const make = foodHerb(dishHerb(seed, !!idea.sweet), fall) ?? [herbLeaf(fall)];
      let best: { lies: ReturnType<typeof settled>; turn: number } | undefined;
      for (let k = 0; k < 40; k++) {
        const [a, r] = [k * 2.39996 + seed, 0.16 * Math.sqrt(k)];
        const turn = (k * 1.7 + seed) % 6.283;
        const lies = settled(posed(make, { scale: 1.7, turn, at: [(b.x0 + b.x1) / 2 + Math.cos(a) * r, 0, (b.z0 + b.z1) / 2 + Math.sin(a) * r] }), heap, { random: () => 0.5, tilt: 0, food: heap, floor, press: 0.07 });
        const good = (o: typeof lies) => Math.min(4, o.touching) + o.on * 3 - o.slope * 0.8;
        if (!best || good(lies) > good(best.lies) + 0.05) best = { lies, turn };
      }
      if (!best) continue;
      const { lies, turn } = best;
      if (lies.touching < 4) lowered(lies.pieces, lies.touching < 3 ? 0.22 : 0.14);
      for (const p of lies.pieces) TURNS.set(p.geometry, turn);
      parts.push(...lies.pieces);
    }

    LAST_QA.set(idea.id, heroReport(idea, body, beside, floor, at, kind === 'board' ? undefined : wareR, hover, sidePlated ? new Table(() => 0) : ground));
    const laidAll = [...body, ...beside];
    if (RESTING.measure) HERO_LAID.set(idea.id, [...laidAll, { what: 'herbs', pieces: parts.slice(laidAll.flatMap((l) => l.pieces).length) }, { what: 'ware', pieces: ware }]);
    const looks = heroLooks(idea);
    const rank = new Map(looks.map((l, i) => [l.role, i]));
    for (const p of lights) {
      const b = boxOf([p]);
      const off = (g: { was: Box }) => Math.hypot(g.was.x0 + g.was.x1 - b.x0 - b.x1, g.was.z0 + g.was.z1 - b.z0 - b.z1);
      const on = glasses.reduce((a, c) => (off(c) < off(a) ? c : a));
      const is = boxOf([on.p]);
      p.geometry.translate(is.x0 - on.was.x0, is.y0 - on.was.y0, is.z0 - on.was.z0);
    }
    // (In a glass on a foot the food casts no shadow of its own, as in the kitchen's stemmed drinks: under the clear foot it
    // was a hard dark patch, and the glass seemed to hang over it. What lies on the table beside it keeps its own.)
    const footed = lights.some((p) => p.role === 'glassHem');
    const edges = [...crystalEdges(parts.filter((p) => p.role === 'glass2' || p.role === 'glassBase')), ...(footed ? stemEdges(parts) : [])];
    const lit = footed ? parts.map((p) => (boxOf([p]).y0 > 0.6 ? { ...p, noShadow: true } : p)) : parts;
    const finished = [...lit, ...edges, ...lights, ...ware].filter((p) => rank.has(p.role));
    finished.sort((a, b) => rank.get(a.role)! - rank.get(b.role)!);
    const width = Math.max(all.x1 - all.x0, all.z1 - all.z0);
    PIECE_SHARE.set(idea.id, Math.min(0.5, 4 / Math.max(4, width)));
    return plate(finished);
  };
}

/** Of five places over a flat piece's footprint, how many would lie within 0.3 cm of the ground when it is let down as it is. */
function lying(pieces: FormPiece[], ground: Table): number {
  const b = boxOf(pieces);
  const drop = dropOnto(pieces, ground) + 0.03;
  let n = 0;
  for (const [u, v] of [[0, 0], [0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]]) {
    const [x, z] = [(b.x0 + b.x1) / 2 + u * (b.x1 - b.x0), (b.z0 + b.z1) / 2 + v * (b.z1 - b.z0)];
    let near = Infinity, gap = Infinity;
    for (const p of pieces) {
      const pos = p.geometry.getAttribute('position');
      for (let i = 0; i < pos.count; i++) {
        const d = (pos.getX(i) - x) ** 2 + (pos.getZ(i) - z) ** 2;
        if (d < near) (near = d), (gap = pos.getY(i) - drop - ground.height(pos.getX(i), pos.getZ(i)));
      }
    }
    if (gap <= 0.3) n++;
  }
  return n;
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
