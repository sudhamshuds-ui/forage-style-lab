import { Box3, BufferAttribute, BufferGeometry, CylinderGeometry, Euler, Matrix4, Vector3 } from 'three';
import { seededRandom, signed } from '../../ingredients/forms/kit/random';
import { leafPiece } from '../../ingredients/forms/kit/stemLeaf';
import type { FormBuilder, FormPiece } from '../../ingredients/forms/kit/piece';
import type { FamilyId } from '../../ingredients/families';
import { riceBowlParts } from '../../ingredients/forms/rice';
import { SAUCE_SKIN, CERAMIC_SKIN, FLESH_SKIN } from '../../shading/effects/skinTexture';
import { roastHex } from '../../shading/roastRamp';
import { withFrame } from '../kit/cut';
import { Table, clearance, plate, posed } from '../kit/place';
import { drape, tongues } from '../kit/pour';
import { pourOver } from '../kit/pourOver';
import { drain, sliced } from '../../ingredients/forms/kit/slices';
import { seedFromId } from '../../ingredients/forms/kit/random';
import { drip, pool, wobble } from '../kit/pool';
import { CRYSTAL_LOOKS, crystalDrink, isGlassPaint } from '../kit/crystal';
import { glass, glassFor, glassRadius, takesIce, type Glass } from '../kit/glass';
import { DINNER_PLATE, PASTA_BOWL, PUDDING_BOWL, SOUP_BOWL, innerRadiusAt, ware } from '../kit/ware';
import type { DishIdea } from '../catalog';
import type { Dish } from '../dishes';
import { SLICE_FORMS, WARE_PLAN, elementInfo, footprint, readPart, varySlices, type ComposedPlan, type Placed } from './layout';
import { planFor, effectiveIdea, tracedParts, TRACES } from './traces';
import { refFamilies, refRoom } from './refLook';
import { layoutById } from './layouts';
import { PLATFORM_FORMS, ricePudding, riderOnMash } from './layoutPlan';
import { GARNISH_KINDS, chive, dot, garnishLook, garnishRing, isComponent, microherb } from './components';
import { WORLD_DISHES } from './world';
import { BUILT_FORMS, HOLDING } from './construction';
import { RESTING, RESTING_STATS, bowlWall, restFood, restMeasure, type RestReport } from './rest';
import { FAMILIES } from '../../ingredients/families';
import { TRAITS } from '../../ingredients/traits';
import { hexToOklch } from '../../utils/colour';
import { assetVariants, dishHerb, foodAssetsOn, foodGarnish, foodHerb } from '../assets/foodAssets';
import { heroLooks, heroSteps } from './heroBuild';
import { POUR_FORMS, heroById } from './heroes';
import { BASE_FAMILY, PLATE_LOOK, elementLooks, herbLeaf, makeElement, shaving, type Look, type RoleLook } from './elements';

/**
 * The composer's second step: the plan built in 3D (the user's rule: "and then recreate it using
 * the elements"). Each plan shape becomes its element, turned and placed where the plan says, then
 * set down with the table's `rest` so it settles onto the plate or onto what is under it; garnish
 * is slid clear of the hero (`clearOf`: never on top of it). Herbs fall last, over everything.
 *
 * Order, like building up a painting: ware, base, hero, medium, small, herbs.
 */

/** Cooked dishes (mains, snacks) sear their pieces; fresh starters, desserts and drinks do not. */
function isCooked(idea: DishIdea): boolean {
  if (idea.course === 'drink' || idea.course === 'dessert') return false;
  return !/salad|crudo|tartare|carpaccio|slaw|poke|salsa|gazpacho|caprese|board|smoothie|cooler/i.test(idea.id + idea.title);
}

/** Every role the dish uses, in order (the hero first: it takes the main highlight and the entry's skin). */
/** R11 Group 2 (B2): the colour of a gratin's vegetable layers. */
const BAKE_LAYER: Record<string, FamilyId> = { potato: 'potato-flesh', broccoli: 'green-gravy', spinach: 'green-gravy', cabbage: 'cabbage-flesh', mushroom: 'roast-mushroom', tomato: 'tomato-sauce' };

export function dishLooks(original: DishIdea): RoleLook[] {
  if (original.hero) return heroLooks(original);
  const idea = effectiveIdea(original);
  const seared = isCooked(idea);
  const looks: RoleLook[] = [];
  const add = (look: RoleLook) => {
    if (!looks.some((l) => l.role === look.role)) looks.push(look);
  };
  for (const text of tracedParts(original) ?? [idea.big, ...idea.medium, ...idea.small]) {
    const part = readPart(text);
    if (part.form === 'herb') add({ role: 'herb', family: 'leaf' });
    else for (const look of elementLooks(part, seared)) add(look);
  }
  // R12 part 3: a stuffed half's filling takes the colour of what the dish filled it with, browned on top.
  const filling = looks.find((l) => l.role === 'pepperFilling');
  if (filling && idea.stuffing) Object.assign(filling, { family: idea.stuffing.family, skin: { ...filling.skin, seared: idea.stuffing.browned } });
  const [kind] = idea.base.split(':');
  // A world dish's looks note may colour its base (a green gravy, red rice, a yoghurt drink).
  if (kind === 'pool' || kind === 'soup' || kind === 'mash') add({ role: 'pool', family: idea.baseFamily ?? BASE_FAMILY[idea.base] ?? 'cream', skin: SAUCE_SKIN, glossy: kind !== 'mash' });
  if (kind === 'leaves') add({ role: 'bed', family: BASE_FAMILY[idea.base] ?? 'leaf' });
  // R11 Group 2 (B2): a gratin's layers (its vegetable, cream, its vegetable again) and its browned top.
  if (kind === 'bake') {
    const veg = BAKE_LAYER[idea.base.split(':')[1]] ?? 'potato-flesh';
    add({ role: 'bakeLayer0', family: veg, skin: { ...SAUCE_SKIN, amount: 0.35 } });
    add({ role: 'bakeLayer1', family: idea.base.includes('cheese') ? 'cheese-sauce' : 'cream', skin: { ...SAUCE_SKIN, amount: 0.3 }, glossy: true });
    add({ role: 'bakeLayer2', family: veg, skin: { ...SAUCE_SKIN, amount: 0.35 } });
    add({ role: 'bakeTop', family: 'oven-baked', skin: { ...FLESH_SKIN, pale: '#f7cf7a', green: roastHex(0.62), seared: 0.7 } });
  }
  if (kind === 'drink') {
    add({ role: 'drink', family: idea.baseFamily ?? BASE_FAMILY[idea.base] ?? 'drink-pale', skin: { ...SAUCE_SKIN, amount: 0.5 }, glossy: true });
    add({ role: 'ice', family: 'ice', glossy: true });
    add({ role: 'glassRim', family: 'glass-rim' });
    add({ role: 'glassGlint', family: 'glass-glint' });
    add({ role: 'glassBand', family: 'glass-glint' });
    add({ role: 'glassFoot', family: 'glass', glossy: true });
    add({ role: 'glass', family: 'glass', glossy: true });
    // (With the Blender assets on, the glass is painted crystal white.)
    if (foodAssetsOn()) CRYSTAL_LOOKS.forEach(add);
  }
  // Sauce on top (generated dishes whose layout asks for it): the pool's own sauce drizzled over the
  // support bunch, after the mains are down, so the plate reads as one dish. The hero's top stays
  // mostly clear (the salmon lesson: no sauce on a seared top).
  const layout = layoutById(idea.layout);
  const sauceFamily = BASE_FAMILY[idea.base];
  if (layout?.wantsTopSauce && sauceFamily) {
    const colour = FAMILIES[sauceFamily].colours.base;
    const supportRoles = new Set(idea.medium.flatMap((text) => elementLooks(readPart(text), seared).map((l) => l.role)));
    for (const look of looks) if (supportRoles.has(look.role) && look.skin) look.skin = { ...look.skin, drizzle: { colour, amount: 0.35 } };
  }
  // R10 Group 3: the spread on each toast, and a glaze lacquered over the hero (a teriyaki salmon).
  if (idea.spread) add({ role: 'spread', family: idea.spread, skin: { ...SAUCE_SKIN, amount: 0.5 } });
  if (idea.glaze && looks[0]?.skin) looks[0].skin = { ...looks[0].skin, drizzle: { colour: idea.glaze, amount: 0.75 } };
  // R11 Group 2 (B2): a stir-fry's pieces share one glossy sauce coat.
  if (idea.layout === 'stir-fry')
    for (const look of looks) if (look.skin && !look.role.startsWith('comp_') && !['herb', 'pool', 'plate'].includes(look.role)) Object.assign(look, { glossy: true, skin: { ...look.skin, drizzle: { colour: idea.base === 'pool:chili' ? '#9a2a12' : '#5a2a10', amount: 0.55 } } });
  if (idea.layout === 'pancake-stack' && idea.sauce) add({ role: 'syrup', family: BASE_FAMILY[idea.sauce] ?? 'maple', skin: SAUCE_SKIN, glossy: true });
  for (const c of idea.components ?? []) if (GARNISH_KINDS.includes(c.kind)) add(garnishLook(c));
  if (idea.ware !== 'glass') {
    // The garnish layer every dish ends with: shavings in three colours, then herbs.
    add({ role: 'shaving_gold', family: 'shaving-gold' });
    add({ role: 'shaving_yellow', family: 'cheese' });
    add({ role: 'shaving_white', family: 'shaving-white' });
    add({ role: 'herb', family: 'leaf' });
  }
  if (idea.ware === 'deep') {
    add({ role: 'rice', family: idea.baseFamily && idea.baseFamily.includes('rice') ? idea.baseFamily : 'cooked-rice', skin: { kind: 'rice', size_mm: 5.5, amount: 0.9 } });
    if (idea.layout) {
      // Mixed rice: herbs, diced vegetables, corn.
      add({ role: 'riceFleckGreen', family: 'leaf' });
      add({ role: 'riceFleckOrange', family: 'pepper-flesh' });
      add({ role: 'riceFleckYellow', family: 'yolk' });
    }
    add({ role: 'bowl', family: 'glaze' });
  } else if (idea.ware !== 'glass') add(PLATE_LOOK[idea.ware]);
  return looks;
}

/** Ware: its geometry and the height of its top surface. */
/** How high the soup stands in its bowl (cm). */
const SOUP_LEVEL = 5;

/** A dish's rice bowl against the Style Lab's (13.2 cm to about 18 cm across). */
export const RICE_BOWL_SCALE = 1.36;

function scaledRiceBowl(parts: ReturnType<typeof riceBowlParts>, k: number): ReturnType<typeof riceBowlParts> {
  for (const g of [parts.rice, parts.bowl, ...(parts.flecks ? [parts.flecks.green, parts.flecks.orange, parts.flecks.yellow] : [])]) g.scale(k, k, k);
  const surface = parts.surfaceAt;
  return { ...parts, radius: parts.radius * k, surfaceAt: (x, z) => surface(x / k, z / k) * k };
}

/**
 * The ware fitted to the food (item 10: plates were sparse, the food tiny in the middle): a plate a
 * rim's width wider than the food and centred on it; a board a hand's width round it. Generated
 * dishes only; the catalogue's traced dishes keep their full-size ware.
 */
export interface WareFit {
  at: [number, number];
  /** Plate radius, or the board's half width and half depth (cm). */
  r: number;
  hx: number;
  hz: number;
}

function fitWare(idea: DishIdea, composed: ComposedPlan): WareFit | undefined {
  if (!idea.layout || !['plate', 'slate', 'board', 'round'].includes(idea.ware)) return undefined;
  const discs = composed.placed.map((p) => ({ c: p.at, r: p.target ? p.target / 2 : footprint(elementInfo(p.part.ingredient, p.part.form), p.scale) }));
  // Each piece's box seen from above, at its turn: a slice of toast is its rectangle, not the circle
  // round its diagonal (boards stood far wider than the bread, Group 2).
  const boxes = composed.placed.map((p) => {
    const info = elementInfo(p.part.ingredient, p.part.form);
    if (info.shape !== 'rect' || p.target) {
      const r = p.target ? p.target / 2 : footprint(info, p.scale);
      return { c: p.at, hx: r, hz: r };
    }
    const long = (Math.max(info.w!, info.h!) * p.scale) / 2;
    const short = (Math.min(info.w!, info.h!) * p.scale) / 2;
    const a = (p.angle * Math.PI) / 180;
    return { c: p.at, hx: Math.abs(long * Math.sin(a)) + Math.abs(short * Math.cos(a)), hz: Math.abs(long * Math.cos(a)) + Math.abs(short * Math.sin(a)) };
  });
  const { kind, at, r } = composed.base;
  if (['pool', 'leaves', 'mash'].includes(kind)) discs.push({ c: at, r }), boxes.push({ c: at, hx: r, hz: r });
  if (!discs.length) return undefined;
  const minX = Math.min(...boxes.map((d) => d.c[0] - d.hx)), maxX = Math.max(...boxes.map((d) => d.c[0] + d.hx));
  const minZ = Math.min(...boxes.map((d) => d.c[1] - d.hz)), maxZ = Math.max(...boxes.map((d) => d.c[1] + d.hz));
  const c: [number, number] = [(minX + maxX) / 2, (minZ + maxZ) / 2];
  const reach = Math.max(...discs.map((d) => Math.hypot(d.c[0] - c[0], d.c[1] - c[1]) + d.r));
  if (idea.ware === 'board') {
    // Tight to the bread: a finger's width of board round it.
    const hx = Math.min(16, Math.max(5.5, (maxX - minX) / 2 + 1.5));
    const hz = Math.min(12, Math.max(4.5, (maxZ - minZ) / 2 + 1.5));
    return { at: c, r: Math.max(hx, hz), hx, hz };
  }
  // A rim's width round the food, and a little room for a piece laid again beside the bunch.
  // (Skewers need room to be laid again whole, if one rolls.)
  // (A dinner plate is up to a 32 cm platter: true-size food needs the room.)
  // (R8: a solo ingredient gets a small plate, a narrower rim's width round it, 15 cm at the least.)
  const solo = (idea.table?.length ?? 0) === 1;
  const R = solo ? Math.min(16, Math.max(7.5, reach * 1.08 + 2.4)) : Math.min(16, Math.max(9.5, reach * 1.12 + (idea.layout === 'skewer-platter' ? 5 : 3.6)));
  return { at: c, r: R, hx: R, hz: R };
}

export function makeWare(idea: DishIdea, seed: number, fit?: WareFit): { pieces: FormPiece[]; floor: (x: number, z: number) => number; rice?: ReturnType<typeof riceBowlParts>; soup?: { level: number; radius: number; under: (x: number, z: number) => number } } {
  switch (idea.ware) {
    case 'plate':
    case 'slate': {
      if (fit) {
        // Scaled down to the food: the well, rim and foot keep their shares of the plate.
        const k = fit.r / DINNER_PLATE.radius;
        const w = ware({ ...DINNER_PLATE, radius: fit.r, well: DINNER_PLATE.well * k, foot: DINNER_PLATE.foot * k, rim: DINNER_PLATE.rim * (0.75 + 0.25 * k) });
        w.geometry.translate(fit.at[0], 0, fit.at[1]);
        return { pieces: [{ role: 'plate', geometry: w.geometry }], floor: (x, z) => w.floor(x - fit.at[0], z - fit.at[1]) };
      }
      const w = ware(DINNER_PLATE);
      return { pieces: [{ role: 'plate', geometry: w.geometry }], floor: w.floor };
    }
    case 'bowl': {
      if (idea.base.startsWith('soup:')) {
        // Soup: always a big deep bowl, the soup a level surface well up its side (the P0 and P1
        // lists: a shallow pasta bowl read as a plate floating over an oversized shadow).
        // (A set pudding fills a small dessert bowl nearly to its rim, R7.)
        const pudding = idea.base === 'soup:pudding';
        const shape = pudding ? PUDDING_BOWL : SOUP_BOWL;
        const level = pudding ? 4.6 : SOUP_LEVEL;
        const w = ware(shape);
        const edge = innerRadiusAt(shape, level);
        return { pieces: [{ role: 'plate', geometry: w.geometry }], floor: (x, z) => (Math.hypot(x, z) < edge ? level : w.floor(x, z)), soup: { level, radius: edge, under: w.floor } };
      }
      const w = ware(PASTA_BOWL);
      return { pieces: [{ role: 'plate', geometry: w.geometry }], floor: w.floor };
    }
    case 'deep': {
      // A generated rice bowl is mixed rice, nearly level, so its toppings sit in the bowl rather
      // than perched on a peak (the fix list, 2026-11-25).
      const mixed = !!idea.layout;
      // At a donburi's true size (real-world-sizes.json: 16 to 18 cm; the Style Lab's bowl is a 13 cm
      // chawan), so a loaded bowl's toppings have room (R7).
      const rice = scaledRiceBowl(riceBowlParts(seed, mixed ? 0.18 : 0.45, mixed), RICE_BOWL_SCALE);
      const wall = new Table(() => 0);
      wall.add([{ role: 'bowl', geometry: rice.bowl }]);
      const flecks: FormPiece[] = rice.flecks
        ? [
            { role: 'riceFleckGreen', geometry: rice.flecks.green },
            { role: 'riceFleckOrange', geometry: rice.flecks.orange },
            { role: 'riceFleckYellow', geometry: rice.flecks.yellow },
          ]
        : [];
      return {
        pieces: [
          { role: 'rice', geometry: rice.rice, noShadow: true },
          ...flecks,
          { role: 'bowl', geometry: rice.bowl },
        ],
        // The rice inside, the bowl's real wall and rim round it. (A flat ring at 8 cm stood 1.6 cm over
        // the real rim: pieces landing on it hovered beside the bowl, the P0 list.)
        floor: (x, z) => (Math.hypot(x, z) < rice.radius ? rice.surfaceAt(x, z) : wall.height(x, z)),
        rice,
      };
    }
    case 'board': {
      // A light wooden board, rounded at its corners and edges, 1.6 cm thick.
      const [bx, bz, hx, hz] = fit ? [fit.at[0], fit.at[1], fit.hx, fit.hz] : [0, 0, 15, 11];
      const board = boardGeometry(hx * 2, 1.6, hz * 2);
      board.translate(bx, 0, bz);
      return { pieces: [{ role: 'board', geometry: board }], floor: (x, z) => (Math.abs(x - bx) < hx && Math.abs(z - bz) < hz ? 1.6 : 0) };
    }
    case 'round': {
      // A round wooden board, 28 cm across, 1.6 cm thick, its edge softly rounded.
      const [bx, bz, R] = fit ? [fit.at[0], fit.at[1], fit.r] : [0, 0, 14];
      const board = new CylinderGeometry(R, R - 0.2, 1.6, 72, 1);
      board.translate(bx, 0.8, bz);
      return { pieces: [{ role: 'board', geometry: withFrame(board, false) }], floor: (x, z) => (Math.hypot(x - bx, z - bz) < R ? 1.6 : 0) };
    }
    case 'glass':
    default:
      return { pieces: [], floor: () => 0 };
  }
}

/** A board: a rounded slab (a box with soft edges), its top at y = h. */
function boardGeometry(w: number, h: number, d: number): BufferGeometry {
  // Spun is not right for a rectangle: a rounded box from a cylinder-like profile is enough here.
  const g = new CylinderGeometry(1, 1, h, 48, 1);
  const pos = g.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const a = Math.atan2(z, x);
    // A superellipse: a rectangle with rounded corners.
    const c = Math.cos(a);
    const s = Math.sin(a);
    const n = 8;
    const r = 1 / (Math.abs(c) ** n + Math.abs(s) ** n) ** (1 / n);
    const k = Math.hypot(x, z) > 1e-6 ? 1 : 0;
    pos.setXYZ(i, c * r * (w / 2) * k, pos.getY(i) + h / 2, s * r * (d / 2) * k);
  }
  g.computeVertexNormals();
  return withFrame(g, false);
}

/**
 * Syrup poured on a pancake stack (R11, 1c): a smooth rounded pool on the top pancake, kept inside
 * its flat top, and 2 to 4 drips that leave the pool, wrap over the rounded rim and run down the
 * stack's side following its curve, thin at the top and thicker toward a bead at the bottom.
 * The pool's shape, the number of drips, where they fall and how long they run are seeded.
 */
function syrupOn(stack: FormPiece[][], floor: (x: number, z: number) => number, random: () => number): FormPiece[] {
  if (!stack.length) return [];
  const all = stack.flat();
  // The top pancake: the one whose top is highest.
  const top = stack.reduce((a, b) => (boundsOf(b).max.y > boundsOf(a).max.y ? b : a));
  const tb = boundsOf(top);
  const c: [number, number] = [(tb.min.x + tb.max.x) / 2, (tb.min.z + tb.max.z) / 2];
  const R = (tb.max.x - tb.min.x + tb.max.z - tb.min.z) / 4;
  const onTop = new Table(floor);
  onTop.add(top);
  // (R11 Group 2, A3: a generous pool that reaches near the rim, so a drip is a short pour over it.)
  const pr = R * (0.7 + random() * 0.1);
  const off = R * 0.08;
  const oa = random() * Math.PI * 2;
  const pc: [number, number] = [c[0] + Math.cos(oa) * off, c[1] + Math.sin(oa) * off];
  const outline = wobble(pr, [[2, 0.06, random() * 6], [3, 0.05, random() * 6], [5, 0.025, random() * 6]]);
  const pieces: FormPiece[] = [
    { role: 'syrup', geometry: pool({ outline, at: pc, depth: 0.2, edge: 0.45, floor: (x, z) => onTop.height(x, z), rings: 30, segments: 140 }) },
  ];
  // The stack's side: the furthest any pancake reaches at each height, along one direction.
  const verts: Vector3[] = [];
  for (const piece of all) {
    const pos = piece.geometry.getAttribute('position');
    const step = Math.max(1, Math.floor(pos.count / 6000));
    for (let i = 0; i < pos.count; i += step) verts.push(new Vector3(pos.getX(i), pos.getY(i), pos.getZ(i)));
  }
  const topVerts = new Set<Vector3>();
  for (const piece of top) {
    const pos = piece.geometry.getAttribute('position');
    const step = Math.max(1, Math.floor(pos.count / 3000));
    for (let i = 0; i < pos.count; i += step) topVerts.add(new Vector3(pos.getX(i), pos.getY(i), pos.getZ(i)));
  }
  const all3 = boundsOf(all);
  const reach = (a: number, y: number, from: Iterable<Vector3> = verts): number => {
    let best = 0;
    for (const v of from) {
      const dx = v.x - c[0];
      const dz = v.z - c[1];
      const d = Math.hypot(dx, dz);
      if (d < R * 0.5 || Math.abs(v.y - y) > 0.09) continue;
      let da = Math.atan2(dz, dx) - a;
      da = Math.atan2(Math.sin(da), Math.cos(da));
      if (Math.abs(da) * d > 0.35) continue;
      best = Math.max(best, d * Math.cos(da));
    }
    return best;
  };
  // Toward the camera (+z) and its sides, never two drips side by side.
  const count = 2 + Math.floor(random() * 3);
  const angles: number[] = [];
  for (let k = 0; k < count; k++) {
    for (let tries = 0; tries < 20; tries++) {
      const a = Math.PI / 2 + signed(random) * 1.35;
      if (angles.every((b) => Math.abs(a - b) > 0.4)) {
        angles.push(a);
        break;
      }
    }
  }
  const yTop = tb.max.y;
  // (R11 Group 2, A3: a poured drip, never a tube. It leaves the pool's edge as a flat glossy ribbon
  // lying on the top pancake, wraps its own rounded rim, runs down the side following the stack's
  // curve a little wider, and ends in a small rounded bead. It never reaches past the stack.)
  for (const a of angles) {
    const dir = new Vector3(Math.cos(a), 0, Math.sin(a));
    const run = Math.min(yTop - all3.min.y - 0.4, 0.9 + random() * 1.7);
    const path: Vector3[] = [];
    const out: Vector3[] = [];
    const radius: number[] = [];
    const thick = 0.2 + random() * 0.07;
    // The top pancake's own edge in this direction (never a lower, wider one's).
    const rimR = reach(a, yTop - 0.35, topVerts) || reach(a, yTop - 0.2, topVerts) || R * 0.95;
    const from = Math.min(0.86, Math.max(0.5, (outline(a) - 0.25) / rimR));
    // On the top: a short flat run from the pool's edge to the rim, lying on the pancake.
    for (const f of [from, (from + 0.9) / 2, 0.9]) {
      const d = rimR * f;
      const x = c[0] + dir.x * d;
      const z = c[1] + dir.z * d;
      path.push(new Vector3(x, onTop.height(x, z) + 0.02, z));
      out.push(new Vector3(0, 1, 0));
      radius.push(thick * (1.05 - 0.15 * (f - from)));
    }
    // Over the rounded rim and down the side, lying on it.
    const steps = Math.max(5, Math.ceil((run + 0.5) / 0.1));
    let lastD = rimR * 0.9;
    for (let i = 0; i <= steps; i++) {
      const y = yTop - 0.05 - (i / steps) * (run + 0.05);
      const t = i / steps;
      const r = thick * (0.95 + 0.3 * t) + (t > 0.8 ? 0.14 * Math.sin(((t - 0.8) / 0.2) * Math.PI * 0.85) : 0);
      const side = (reach(a, y) * 2 + reach(a, y + 0.06) + reach(a, y - 0.06)) / 4;
      // (Where nothing is under it, it ends: the bead forms there, never in the air.)
      if (side < R * 0.5) break;
      const d = Math.min(side + 0.03, lastD + 0.25);
      lastD = d;
      path.push(new Vector3(c[0] + dir.x * d, y, c[1] + dir.z * d));
      // Outward: up on the top, out from the side lower down.
      const up = Math.max(0, 1 - i / 3);
      out.push(new Vector3(dir.x * (1 - up), up, dir.z * (1 - up)).normalize());
      radius.push(r);
    }
    pieces.push({ role: 'syrup', geometry: drip(path, radius, out, 14, { across: 1.9, out: 0.32 }) });
  }
  return pieces;
}

/** True while pieces lie on the dish: within 17 cm of its middle and not below the table. */
function onPlate(pieces: FormPiece[], floor?: (x: number, z: number) => number): boolean {
  for (const p of pieces) {
    p.geometry.computeBoundingBox();
    const b = p.geometry.boundingBox!;
    const x = (b.min.x + b.max.x) / 2;
    const z = (b.min.z + b.max.z) / 2;
    if (b.min.y < -0.5 || Math.hypot(x, z) > 17) return false;
    // Slipped over the rim: its middle is past the ware and it lies low, on the table.
    if (floor && b.min.y < 0.3 && (floor(x, z) <= 0.01 || floor(x, z) - b.min.y > 0.6)) return false;
  }
  return true;
}

/**
 * The support check, measured on the shapes themselves (the engine's own contact list missed
 * pieces resting on meshes): a piece floats when its lowest points stand more than 2 mm above
 * whatever lies under them; it overlaps when part of it sinks more than 3 mm into another piece.
 */
/**
 * Where a piece is off its ware (R11, 1b): on the table, or in a bowl over the top of its wall
 * (within 0.8 cm of the rim's inside, where a slice reads as hanging over the rim).
 */
function offTheWare(ware: DishIdea['ware'], floor: (x: number, z: number) => number, warePieces: FormPiece[]): ((x: number, z: number) => boolean) | undefined {
  if (ware === 'glass') return undefined;
  const bowl = warePieces.filter((p) => p.role === 'bowl' || p.role === 'plate');
  if ((ware === 'deep' || ware === 'bowl') && bowl.length) {
    const b = boundsOf(bowl);
    const [cx, cz] = [(b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2];
    let inner = Infinity;
    for (const p of bowl) {
      const pos = p.geometry.getAttribute('position');
      for (let i = 0; i < pos.count; i++) if (pos.getY(i) > b.max.y - 0.3) inner = Math.min(inner, Math.hypot(pos.getX(i) - cx, pos.getZ(i) - cz));
    }
    if (Number.isFinite(inner)) return (x, z) => floor(x, z) <= 0.01 || Math.hypot(x - cx, z - cz) > inner - 0.8;
  }
  return (x, z) => floor(x, z) <= 0.01;
}

/**
 * A flat cut turned so it lies flat again (R11, 1b): of the tips and rolls up to 50 degrees each
 * way, the one that leaves it lowest, about its middle.
 */
function flattened(pieces: FormPiece[]): FormPiece[] {
  const { c, ax, az } = flattest(pieces);
  const m = new Matrix4()
    .makeTranslation(c.x, c.y, c.z)
    .multiply(new Matrix4().makeRotationFromEuler(new Euler(ax, 0, az)))
    .multiply(new Matrix4().makeTranslation(-c.x, -c.y, -c.z));
  return posed(pieces, m);
}

/** R11 Group 2 (B2): how far a piece is tipped off lying flat (radians), measured against its flattest turn. */
export function tiltOf(pieces: FormPiece[]): number {
  const { ax, az } = flattest(pieces);
  return Math.hypot(ax, az);
}

function flattest(pieces: FormPiece[]): { c: Vector3; ax: number; az: number } {
  const pts: Vector3[] = [];
  for (const p of pieces) {
    const pos = p.geometry.getAttribute('position');
    const step = Math.max(1, Math.floor(pos.count / 400));
    for (let i = 0; i < pos.count; i += step) pts.push(new Vector3(pos.getX(i), pos.getY(i), pos.getZ(i)));
  }
  const c = pts.reduce((sum, q) => sum.add(q), new Vector3()).multiplyScalar(1 / pts.length);
  const q = new Vector3();
  let best = { h: Infinity, ax: 0, az: 0 };
  for (let i = -10; i <= 10; i++)
    for (let j = -10; j <= 10; j++) {
      const m = new Matrix4().makeRotationFromEuler(new Euler(i * 0.087, 0, j * 0.087));
      let lo = Infinity;
      let hi = -Infinity;
      for (const p of pts) {
        q.copy(p).sub(c).applyMatrix4(m);
        lo = Math.min(lo, q.y);
        hi = Math.max(hi, q.y);
      }
      if (hi - lo < best.h - 1e-4) best = { h: hi - lo, ax: i * 0.087, az: j * 0.087 };
    }
  return { c, ax: best.ax, az: best.az };
}

/** R11 Group 2 (B2): flat cuts, which lie flat or shingled, never stood up. */
export const FLAT_FORMS = ['slice', 'wheel', 'leaf', 'strip', 'ribbon', 'shaving'];
/** The most a flat cut may tip off lying flat (radians, about 15 degrees and a step of the measure). */
export const TILT_MOST = 0.3;
/** A flat cut tipped past about 10 degrees may have at most this much air under its far end (cm). */
export const WIDEST_AIR = 1.5;

/** R11 Group 2 (B2): a flat cut rising on a steep tilt, or on a tilt with its far end over air (the teriyaki slice: 14 degrees, 2.3 cm). */
export function isTipped(pieces: FormPiece[], widest: number): boolean {
  const tilt = tiltOf(pieces);
  return tilt > TILT_MOST || (tilt > 0.17 && widest > WIDEST_AIR);
}

/**
 * The two things that are set on last and were left perched (the user, 2027-01-01: "things hanging, levitating, without
 * center of gravity"): a crisp lying across the tip of some cream, and a scoop half on a tart's rim. The crisp goes
 * where most of it lies on the food, cut smaller if it must be; the scoop stands on the plate clear of everything, or
 * wholly on the food where there is no room. Returns how many were moved.
 */
function* seatLast(food: FormPiece[][], kindOf: (pieces: FormPiece[]) => string, floor: (x: number, z: number) => number, inside: (x: number, z: number) => boolean, flatWare: boolean): Generator<void, number> {
  const CUT = 0.2;
  let moved = 0;
  /** Where a piece is, seen from above, and its lowest point in each cell. */
  const soles = (pieces: FormPiece[]): [number, number, number][] => {
    const cells = new Map<string, [number, number, number]>();
    const b = boundsOf(pieces);
    const [cx, cz] = [(b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2];
    Table.sample(pieces, (q) => {
      const key = `${Math.round((q.x - cx) / CUT)},${Math.round((q.z - cz) / CUT)}`;
      const was = cells.get(key);
      if (!was) cells.set(key, [q.x - cx, q.z - cz, q.y]);
      else if (q.y < was[2]) was[2] = q.y;
    }, CUT);
    return [...cells.values()];
  };
  const shift = (pieces: FormPiece[], x: number, y: number, z: number) => pieces.forEach((p) => p.geometry.translate(x, y, z));
  // (The scoop goes first, as if no crisp were there; the crisp then finds its place by it.)
  const others = (i: number, but = 'smear') => {
    const t = new Table(floor, CUT);
    food.forEach((g, j) => j !== i && kindOf(g) !== 'smear' && kindOf(g) !== but && t.add(g));
    return t;
  };
  const middleOf = (pieces: FormPiece[]) => ((b) => [(b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2] as [number, number])(boundsOf(pieces));
  /** Let down at (x, z): how high it comes to lie, and how much of it is held, on every side of its middle. */
  const laidAt = (sole: [number, number, number][], on: Table, x: number, z: number) => {
    let y = -Infinity;
    for (const [dx, dz, low] of sole) y = Math.max(y, on.height(x + dx, z + dz) - low);
    let held = 0, onFood = 0, air = 0;
    const sides = new Set<number>();
    for (const [dx, dz, low] of sole) {
      const h = on.height(x + dx, z + dz);
      air += low + y - h;
      if (low + y - h < 0.3) (held++, sides.add(Math.floor(((Math.atan2(dz, dx) + Math.PI) / (2 * Math.PI)) * 7.999)));
      if (h > floor(x + dx, z + dz) + 0.3) onFood++;
    }
    return { y, held: held / sole.length, sides: sides.size, onFood: onFood / sole.length, air: air / sole.length };
  };
  const scoop = function* (pieces: FormPiece[], i: number): Generator<void, void> {
    if (!flatWare || kindOf(pieces) !== 'quenelle') return;
    const on = others(i, 'tuile');
    const [x0, z0] = middleOf(pieces);
    const sole = soles(pieces);
    const clear = (x: number, z: number) => sole.every(([dx, dz]) => inside(x + dx, z + dz) && on.height(x + dx, z + dz) < floor(x + dx, z + dz) + 0.12);
    const now = laidAt(sole, on, x0, z0);
    // (On the plate by itself, or wholly on the food: it is where it should be.)
    if (now.onFood < 0.03 || now.onFood > 0.97) return;
    yield;
    const rest = boundsOf(food.filter((g) => g !== pieces && !isSauce(kindOf(g))).flat());
    const [mx, mz] = [(rest.min.x + rest.max.x) / 2, (rest.min.z + rest.max.z) / 2];
    let to: [number, number] | undefined;
    // (Level ground first: on the slope of a plate's rim it stands on one side only.)
    let sloping: [number, number] | undefined;
    const level = (x: number, z: number) => {
      const y = laidAt(sole, on, x, z).y;
      const foot = sole.filter(([, , low]) => low < lowest + 0.35);
      return foot.every(([dx, dz, low]) => low + y - on.height(x + dx, z + dz) < 0.5);
    };
    const lowest = Math.min(...sole.map(([, , low]) => low));
    for (let far = 0; far < 7 && !to; far += 0.25)
      for (let k = 0; k < 16 && !to; k++) {
        // (Straight away from the dish first, then round it.)
        const a = Math.atan2(z0 - mz, x0 - mx) + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.2;
        const d = Math.hypot(x0 - mx, z0 - mz) + far;
        const [x, z] = [mx + Math.cos(a) * d, mz + Math.sin(a) * d];
        if (!clear(x, z)) continue;
        if (level(x, z)) to = [x, z];
        else sloping ??= [x, z];
      }
    if (!to) {
      let most = 0;
      for (let x = rest.min.x; x < rest.max.x; x += 0.4)
        for (let z = rest.min.z; z < rest.max.z; z += 0.4) {
          const at = laidAt(sole, on, x, z);
          if (at.onFood > 0.97 && at.sides >= 6 && at.held - at.y * 0.05 > most) (most = at.held - at.y * 0.05), (to = [x, z]);
        }
    }
    to ??= sloping;
    if (!to) return;
    shift(pieces, to[0] - x0, laidAt(sole, on, ...to).y - 0.03, to[1] - z0);
    moved++;
  };
  const crisp = function* (pieces: FormPiece[], i: number): Generator<void, void> {
    if (kindOf(pieces) !== 'tuile') return;
    const on = others(i);
    const [x0, z0] = middleOf(pieces);
    const now = laidAt(soles(pieces), on, x0, z0);
    if (now.held > 0.55 && now.sides >= 6) return;
    const flat = flattened(pieces);
    const all = boundsOf(food.filter((g) => g !== pieces && !isSauce(kindOf(g))).flat());
    let best: { score: number; held: number; pieces: FormPiece[]; x: number; y: number; z: number } | undefined;
    // (Roughly first, on a few of its places; the best of those are then let down on all of them.)
    const rough: { score: number; cut: FormPiece[]; x: number; z: number; scale: number }[] = [];
    const scoreOf = (at: ReturnType<typeof laidAt>, x: number, z: number, scale: number) => at.held + at.sides * 0.05 - at.air * 0.5 - Math.max(0, at.y) * 0.02 - Math.hypot(x - x0, z - z0) * 0.015 - (1 - scale) * 0.4;
    const [fx, fz] = middleOf(flat);
    for (const scale of [1, 0.8, 0.64])
      for (let k = 0; k < 6; k++) {
        const cut = posed(posed(flat, { at: [-fx, 0, -fz] }), { turn: (k * Math.PI) / 6, scale });
        yield;
        const sole = soles(cut);
        const few = sole.filter((_, n) => n % Math.max(1, Math.floor(sole.length / 26)) === 0);
        for (let x = all.min.x + 0.6; x < all.max.x; x += 0.6)
          for (let z = all.min.z + 0.6; z < all.max.z; z += 0.6) {
            const at = laidAt(few, on, x, z);
            if (at.onFood > 0.8) rough.push({ score: scoreOf(at, x, z, scale), cut, x, z, scale });
          }
      }
    yield;
    rough.sort((p, q) => q.score - p.score);
    for (const { cut, x, z, scale } of rough.slice(0, 24)) {
      const at = laidAt(soles(cut), on, x, z);
      if (at.onFood < 0.85) continue;
      const score = scoreOf(at, x, z, scale);
      if (!best || score > best.score) best = { score, held: at.held, pieces: cut, x, y: at.y, z };
    }
    // (Nothing flat enough to lie on, a wedge's ridge or a ball of ice cream: it lies on the plate, against the food.)
    if (!best || best.held < 0.6) {
      const cut = posed(flat, { at: [-fx, 0, -fz] });
      const sole = soles(cut);
      const [mx, mz] = [(all.min.x + all.max.x) / 2, (all.min.z + all.max.z) / 2];
      beside: for (let d = 1; d < 11; d += 0.25)
        for (let k = 0; k < 24; k++) {
          // (Toward the camera first.)
          const a = Math.PI / 2 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.262;
          const [x, z] = [mx + Math.cos(a) * d, mz + Math.sin(a) * d];
          if (!sole.every(([dx, dz]) => inside(x + dx, z + dz) && on.height(x + dx, z + dz) < floor(x + dx, z + dz) + 0.12)) continue;
          best = { score: 0, held: 1, pieces: cut, x, y: 0, z };
          break beside;
        }
    }
    if (!best) return;
    best.y = laidAt(soles(best.pieces), on, best.x, best.z).y;
    pieces.forEach((p, n) => (p.geometry = best!.pieces[n].geometry));
    const [cx, cz] = middleOf(pieces);
    shift(pieces, best.x - cx, best.y - 0.03, best.z - cz);
    // (Beside the food is against it: slid up until they touch.)
    if (best.score === 0) {
      const near = nearestPair(pieces, food.filter((g) => g !== pieces && !isSauce(kindOf(g))));
      if (near && near.gap > 0.15) shift(pieces, near.dx * (1 - 0.1 / near.gap), 0, near.dz * (1 - 0.1 / near.gap));
    }
    moved++;
  };
  for (const [i, pieces] of food.entries()) yield* scoop(pieces, i);
  for (const [i, pieces] of food.entries()) yield* crisp(pieces, i);
  return moved;
}
const isSauce = (kind: string) => SAUCE_PARTS.has(kind);

/** The sauce parts (R11, 1a): laid only on the ware, under the food, never over it. */
export const SAUCE_PARTS = new Set(['smear', 'puree']);

/** True when a sauce's footprint centre lies over another piece of food: food under its middle, below its bottom (under the food is fine). */
function sauceOverFood(sauce: FormPiece[], others: FormPiece[][]): boolean {
  const b = boundsOf(sauce);
  const [cx, cz] = [(b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2];
  // The sauce's own bottom near its middle.
  let bottom = Infinity;
  for (const p of sauce) {
    const pos = p.geometry.getAttribute('position');
    for (let i = 0; i < pos.count; i++) if (Math.hypot(pos.getX(i) - cx, pos.getZ(i) - cz) < 0.6) bottom = Math.min(bottom, pos.getY(i));
  }
  if (!Number.isFinite(bottom)) bottom = b.min.y;
  for (const f of others)
    for (const p of f) {
      const pos = p.geometry.getAttribute('position');
      for (let i = 0; i < pos.count; i++) if (Math.hypot(pos.getX(i) - cx, pos.getZ(i) - cz) < 0.6 && pos.getY(i) < bottom - 0.15) return true;
    }
  return false;
}

/**
 * How a piece rests (R11, 1b), raycast straight down from every cell of its footprint onto what is
 * under it (the ware, its base, every other piece): `gap`, how far its lowest point stands off its
 * support (cm); `supported`, the share of its footprint with something under it no more than
 * `drop` cm (0.5; a soft leaf bed's hollows 1.2) below its lowest point; `outside`, the share off the ware.
 */
export function restOf(pieces: FormPiece[], under: Table, off?: (x: number, z: number) => boolean, drop = 0.5): { gap: number; supported: number; outside: number; widest: number } {
  const cell = 0.3;
  const key = (x: number, z: number) => (Math.floor(x / cell) + 32768) * 65536 + (Math.floor(z / cell) + 32768);
  const low = new Map<number, [number, number, number]>();
  for (const p of pieces) {
    const pos = p.geometry.getAttribute('position');
    const step = Math.max(1, Math.floor(pos.count / 3000));
    for (let i = 0; i < pos.count; i += step) {
      const k = key(pos.getX(i), pos.getZ(i));
      const y = pos.getY(i);
      const had = low.get(k);
      if (!had || y < had[1]) low.set(k, [pos.getX(i), y, pos.getZ(i)]);
    }
  }
  let base = Infinity;
  for (const [, y] of low.values()) base = Math.min(base, y);
  let gap = Infinity;
  let cells = 0;
  let held = 0;
  let outside = 0;
  // (R11 Group 2, B2: the most air under any cell of the sole: a slice whose far end stands up off its support.)
  let widest = 0;
  for (const [x, y, z] of low.values()) {
    cells++;
    const h = under.height(x, z);
    // (Off the ware with nothing but the table under it: a topping on a toast that overhangs its board is on the toast.)
    if (off?.(x, z) && h < y - 0.5) outside++;
    // (Something over this cell higher than the piece itself: it is tucked under or into it there.)
    if (h > y + 0.3) {
      held++;
      continue;
    }
    gap = Math.min(gap, y - h);
    if (!off?.(x, z)) widest = Math.max(widest, y - h);
    if (base - h <= drop) held++;
  }
  return { gap: Number.isFinite(gap) ? gap : 0, supported: cells ? held / cells : 1, outside: cells ? outside / cells : 0, widest };
}

/** (As steps, R10: a pause after each piece is measured.) */
function* supportSteps(food: FormPiece[][], ground: Table): Generator<void, { floating: number; deepest: number; gaps: number[]; depths: number[] }> {
  const cell = 0.3;
  // (R10: a number for each cell, not a string: the same cells, many times sooner.)
  const key = (x: number, z: number) => (Math.floor(x / cell) + 32768) * 65536 + (Math.floor(z / cell) + 32768);
  const samples = food.map((pieces) => {
    const pts: [number, number, number][] = [];
    for (const p of pieces) {
      const pos = p.geometry.getAttribute('position');
      // Dense enough that a wide piece (a tart, a pancake) has a sample under every cell a topping
      // rests on; with 500 the cells went empty and toppings read as floating.
      const step = Math.max(1, Math.floor(pos.count / 4000));
      for (let i = 0; i < pos.count; i += step) pts.push([pos.getX(i), pos.getY(i), pos.getZ(i)]);
    }
    return pts;
  });
  // Each piece's top and bottom over each cell.
  const tops = samples.map((pts) => {
    const m = new Map<number, number>();
    for (const [x, y, z] of pts) m.set(key(x, z), Math.max(m.get(key(x, z)) ?? -Infinity, y));
    return m;
  });
  const bottoms = samples.map((pts) => {
    const m = new Map<number, number>();
    for (const [x, y, z] of pts) m.set(key(x, z), Math.min(m.get(key(x, z)) ?? Infinity, y));
    return m;
  });
  let floating = 0;
  let deepest = 0;
  const gaps: number[] = [];
  const depths: number[] = food.map(() => 0);
  yield;
  for (const [i, pts] of samples.entries()) {
    yield;
    let lowestGap = Infinity;
    for (const [x, y, z] of pts) {
      let under = ground.height(x, z);
      const here = key(x, z);
      for (let j = 0; j < tops.length; j++) {
        if (j === i) continue;
        const t = tops[j].get(here);
        const bt = bottoms[j].get(here);
        if (t === undefined || bt === undefined) continue;
        if (t <= y + 0.3) under = Math.max(under, t);
        // Inside another piece: between its bottom and its top, well below its top.
        if (y > bt + 0.1 && y < t) deepest = Math.max(deepest, Math.min(t - y, y - bt));
        if (y > bt + 0.1 && y < t) depths[i] = Math.max(depths[i], Math.min(t - y, y - bt));
        if ((globalThis as { DEBUG_FLOAT?: boolean }).DEBUG_FLOAT && y > bt + 0.1 && y < t && Math.min(t - y, y - bt) > 1) console.log('inside', food[i][0].role, 'in', food[j][0].role, Math.min(t - y, y - bt).toFixed(2), x.toFixed(1), z.toFixed(1));
      }
      lowestGap = Math.min(lowestGap, y - under);
    }
    gaps[i] = lowestGap;
    if (lowestGap > 0.2) floating++;
    if (lowestGap > 0.2 && (globalThis as { DEBUG_FLOAT?: boolean }).DEBUG_FLOAT) console.log('floating', food[i].map((p) => p.role).join('+'), lowestGap.toFixed(2));
  }
  return { floating, deepest, gaps, depths };
}

/**
 * A spread on a slice of toast (R10 Group 3): a thin layer (0.3 cm) laid over its top, a little in
 * from the crust, its edge soft and uneven as a knife leaves it.
 */
function spreadOn(toastPieces: FormPiece[], random: () => number): FormPiece {
  const b = boundsOf(toastPieces);
  const hx = (b.max.x - b.min.x) / 2 - 0.55;
  const hz = (b.max.z - b.min.z) / 2 - 0.55;
  const ph = random() * 6;
  const g = pool({
    at: [0, 0],
    depth: 0.3,
    floor: () => 0,
    edge: 0.4,
    // A rounded rectangle, its edge wandering where the knife stopped.
    outline: (a) => {
      const c = Math.abs(Math.cos(a)) / hx;
      const s2 = Math.abs(Math.sin(a)) / hz;
      return (1 / Math.pow(c ** 4 + s2 ** 4, 0.25)) * (1 + 0.05 * Math.sin(a * 5 + ph) + 0.03 * Math.sin(a * 11 + ph));
    },
    bumps: (x, z) => 0.05 * Math.sin(x * 2.1 + ph) * Math.sin(z * 1.7 - ph),
    rings: 14,
    segments: 64,
  });
  const geometry = withFrame(g, false);
  // The toast's top, under the spread's middle (its crumb dips a little: it sits just into it).
  geometry.translate((b.min.x + b.max.x) / 2, b.max.y - 0.12, (b.min.z + b.max.z) / 2);
  return { role: 'spread', geometry };
}

/** A slit through a rim garnish: the triangles where the glass wall (below the rim) passes through it. */
function slit(geometry: BufferGeometry, axis: [number, number], r: number, rimY: number): BufferGeometry {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry;
  const pos = flat.getAttribute('position');
  const keep: number[] = [];
  for (let t = 0; t < pos.count; t += 3) {
    let x = 0, y = 0, z = 0;
    for (let k = 0; k < 3; k++) (x += pos.getX(t + k) / 3), (y += pos.getY(t + k) / 3), (z += pos.getZ(t + k) / 3);
    const inWall = y < rimY + 0.05 && Math.abs(Math.hypot(x - axis[0], z - axis[1]) - r) < 0.14;
    if (!inWall) keep.push(t, t + 1, t + 2);
  }
  if (keep.length === pos.count) return geometry;
  const out = new BufferGeometry();
  for (const name of Object.keys(flat.attributes)) {
    const a = flat.getAttribute(name);
    const data = new Float32Array(keep.length * a.itemSize);
    keep.forEach((i, j) => {
      for (let c = 0; c < a.itemSize; c++) data[j * a.itemSize + c] = a.array[i * a.itemSize + c] as number;
    });
    out.setAttribute(name, new BufferAttribute(data, a.itemSize));
  }
  return out;
}

/**
 * A piece tucked under another's bulging side (a cheese crumble under a hasselback potato) is slid
 * out from under it, away from that piece's middle. False when it is not under a side (it is sunk
 * into a top, and is lifted instead).
 */
function slideOut(food: FormPiece[][], i: number, depth: number, anySide = false): boolean {
  const mine = boundsOf(food[i]);
  const [mx, mz] = [(mine.min.x + mine.max.x) / 2, (mine.min.z + mine.max.z) / 2];
  // The piece it is in: the one it overlaps most, seen from above.
  let host: Box3 | null = null;
  let most = 0;
  food.forEach((pieces, k) => {
    if (k === i) return;
    const b = boundsOf(pieces);
    const ox = Math.min(mine.max.x, b.max.x) - Math.max(mine.min.x, b.min.x);
    const oz = Math.min(mine.max.z, b.max.z) - Math.max(mine.min.z, b.min.z);
    if (ox <= 0 || oz <= 0 || ox * oz <= most) return;
    (host = b), (most = ox * oz);
  });
  const h = host as Box3 | null;
  if (!h) return false;
  // (Sunk into the other's top, it is lifted instead, unless the caller slides it whatever its side.)
  if (!anySide && (mine.min.y >= (h.min.y + h.max.y) / 2 || mine.max.y >= h.max.y)) return false;
  const [hx, hz] = [(h.min.x + h.max.x) / 2, (h.min.z + h.max.z) / 2];
  const d = Math.hypot(mx - hx, mz - hz) || 1;
  // (Whatever its side: in small steps, so it stops as soon as it is clear and still touches.)
  const step = anySide ? 0.25 : depth + 0.2;
  for (const piece of food[i]) piece.geometry.translate(((mx - hx) / d) * step, 0, ((mz - hz) / d) * step);
  return true;
}

/** The longest side of pieces seen from above (cm). */
function footprintOf(pieces: FormPiece[]): number {
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const p of pieces) {
    const pos = p.geometry.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      minX = Math.min(minX, pos.getX(i)); maxX = Math.max(maxX, pos.getX(i));
      minZ = Math.min(minZ, pos.getZ(i)); maxZ = Math.max(maxZ, pos.getZ(i));
    }
  }
  return Math.max(maxX - minX, maxZ - minZ);
}

/** The QA of the last build of each dish (by catalogue id): the layout checks, and how close the food sits. */
export const LAST_QA = new Map<string, LayoutReport & Cohesion>();

/** The layout checks (R10): measured on the shapes as laid. */
export interface LayoutReport {
  /** Pieces whose lowest points stand clear of whatever lies under them. */
  floating: number;
  /** R12 2f: pieces floating before the hidden settle, and how many it lowered. */
  floatingBefore?: number;
  settled?: number;
  /** How far the settle moved any piece sideways, its bounds in x or z (cm): always 0. */
  settleShift?: number;
  /** R12, the resting system: the island-by-island measures before (when asked) and after it, and how far it moved any body sideways (cm). */
  restBefore?: RestReport;
  rest?: RestReport;
  restSideways?: number;
  /** R13: a traced catalogue toast's toppings lying on the board instead of on the toast (0 passes). */
  offToast?: string[];
  /** The deepest a piece sits inside another (cm). */
  deepest: number;
  /** Pieces outside their ware (over the rim, on the table). */
  outside: number;
  /** R10 Group 3: how many pieces of each part (`ingredient:form`) are on the plate, as built. */
  counts?: Record<string, number>;
  /** R11 (1b): pieces whose lowest point stands more than 0.1 cm off their support (with the gap). */
  hovering?: string[];
  /** R11 (1b): pieces with less than 60% of their sole held up (leaning over an edge, on a rim). */
  unsupported?: string[];
  /** R11 (1b): pieces with more than 40% of their footprint off the ware. */
  overhanging?: string[];
  /** R11 (1a): sauce (a smear, a puree) laid over another ingredient instead of on the ware. */
  sauceOnFood?: string[];
  /** R11 Group 2 (B2): crisps (a tuile, a brittle) lying alone on the ware, and how many crisps the plate has. */
  crispAlone?: string[];
  crisps?: number;
  /** R11 Group 2 (B2): flat cuts tipped more than about 15 degrees, or with a far end in the air (with the measure). */
  tipped?: string[];
  /** R11 Group 2 (B1): table ingredients' cut pieces lying loose straight on the ware or its sauce, beside the hero. */
  loosePieces?: string[];
  /** The Blender asset pieces as they ended up (only while RESTING.measure is on). */
  assets?: AssetRest[];
}

/** How one asset piece lies after the resting pass. */
export interface AssetRest {
  /** `family/variant`, and the part it stands for. */
  asset: string;
  part: string;
  /** Its lowest point over what is under it (cm); below zero it is in it. */
  gap: number;
  /** How deep its lowest point is in the ground: the ware, its sauce, a bed (cm). */
  sunk: number;
  /** The most of its own box inside another food piece's box (0 to 1), and which. */
  overlap: number;
  by: string;
  /** How deep its shape is really inside another piece (cm): two boxes can cross with air between the shapes. */
  inside: number;
  /** Its longest side (cm). */
  long: number;
}

function assetRest(pieces: FormPiece[], part: string, gap: number, inside: number, ground: Table, others: { pieces: FormPiece[]; part: string }[]): AssetRest {
  const box = boundsOf(pieces);
  const size = box.getSize(new Vector3());
  let sunk = -Infinity;
  for (const p of pieces) {
    const pos = p.geometry.getAttribute('position');
    for (let i = 0; i < pos.count; i++) sunk = Math.max(sunk, ground.height(pos.getX(i), pos.getZ(i)) - pos.getY(i));
  }
  let overlap = 0;
  let by = '';
  for (const o of others) {
    const theirs = boundsOf(o.pieces);
    // (What it lies on, an omelette, a toast, a tart, is no neighbour it runs into.)
    if (box.min.y > (theirs.min.y + theirs.max.y) / 2) continue;
    const s = box.clone().intersect(theirs);
    if (s.isEmpty()) continue;
    const v = s.getSize(new Vector3());
    const share = (v.x * v.y * v.z) / Math.max(1e-6, size.x * size.y * size.z);
    if (share > overlap) (overlap = share), (by = o.part);
  }
  return { asset: pieces[0].asset!, part, gap, sunk, overlap, by, inside, long: Math.max(size.x, size.y, size.z) };
}

export interface Cohesion {
  /** The widest gap (cm, seen from above) between a piece and its nearest neighbour. */
  widestGap: number;
  /** Pieces standing more than a centimetre from any other. */
  apart: number;
  /** Pieces flung off the dish by the physics and left out. */
  lost?: number;
  /** Generated dishes: support and accent pieces further from the hero than its reach plus their own
   * plus 0.5 cm (the "one centre" check; 0 passes). */
  offCentre?: number;
  /** Generated dishes: the share of garnish (shavings and herbs) that landed over food or its pool. */
  garnishOnFood?: number;
  /** Generated dishes: pieces on their edge or piled on another loose piece (0 passes). */
  towering?: number;
  /** Generated dishes: the highest food point above the ware's floor or its base (cm; garnish left out). */
  maxFoodHeight?: number;
  /** The ingredients of every food piece that ended on the dish (after physics and replating). */
  served?: string[];
  /** Pieces loose on the table outside the vessel, the planned side pieces aside (0 passes, R7). */
  loose?: number;
}


/** The nearest pair of points between a piece and the food already laid, seen from above (gap, and the way to it). */
function nearestPair(pieces: FormPiece[], food: FormPiece[][]): { gap: number; dx: number; dz: number } | null {
  const sample = (list: FormPiece[], most: number) => {
    const pts: [number, number][] = [];
    for (const p of list) {
      const pos = p.geometry.getAttribute('position');
      const step = Math.max(1, Math.floor(pos.count / most));
      for (let i = 0; i < pos.count; i += step) pts.push([pos.getX(i), pos.getZ(i)]);
    }
    return pts;
  };
  const a = sample(pieces, 120);
  let best: { gap: number; dx: number; dz: number } | null = null;
  for (const other of food)
    for (const [bx, bz] of sample(other, 120))
      for (const [ax, az] of a) {
        const d = Math.hypot(bx - ax, bz - az);
        if (!best || d < best.gap) best = { gap: d, dx: bx - ax, dz: bz - az };
      }
  return best;
}

/** The points nearestPair samples, seen from above (x, z), at most `most` per piece. */
function samplePoints(list: FormPiece[], most: number): [number, number][] {
  const pts: [number, number][] = [];
  for (const p of list) {
    const pos = p.geometry.getAttribute('position');
    const step = Math.max(1, Math.floor(pos.count / most));
    for (let i = 0; i < pos.count; i += step) pts.push([pos.getX(i), pos.getZ(i)]);
  }
  return pts;
}

/**
 * R12 part 1: the same answer as `(nearestPair(pieces, food)?.gap ?? 0) <= limit`, quicker: the food's
 * points are sampled once (`near`) and kept in a grid of `limit`-sized cells, and the search stops at
 * the first pair within the limit.
 */
function nearGrid(food: FormPiece[][], limit: number): { empty: boolean; within: (pieces: FormPiece[]) => boolean } {
  const size = Math.max(0.05, limit);
  const grid = new Map<string, [number, number][]>();
  let count = 0;
  for (const other of food)
    for (const q of samplePoints(other, 120)) {
      const k = `${Math.floor(q[0] / size)},${Math.floor(q[1] / size)}`;
      const list = grid.get(k);
      if (list) list.push(q);
      else grid.set(k, [q]);
      count++;
    }
  return {
    empty: count === 0,
    within: (pieces) => {
      if (count === 0) return true;
      for (const [ax, az] of samplePoints(pieces, 120)) {
        const gx = Math.floor(ax / size);
        const gz = Math.floor(az / size);
        for (let i = -1; i <= 1; i++)
          for (let j = -1; j <= 1; j++) {
            const list = grid.get(`${gx + i},${gz + j}`);
            if (list) for (const [bx, bz] of list) if (Math.hypot(bx - ax, bz - az) <= limit) return true;
          }
      }
      return false;
    },
  };
}

/** For each point of `a`, the distance to the nearest point of the `others` (Infinity if none). */
function nearestEach(a: [number, number][], others: [number, number][][]): number[] {
  const size = 0.5;
  const grid = new Map<number, [number, number][]>();
  const key = (x: number, z: number) => x * 73856093 + z * 19349663;
  for (const pts of others)
    for (const q of pts) {
      const k = key(Math.floor(q[0] / size), Math.floor(q[1] / size));
      const list = grid.get(k);
      if (list) list.push(q);
      else grid.set(k, [q]);
    }
  return a.map(([ax, az]) => {
    if (!grid.size) return Infinity;
    let best = Infinity;
    const cx = Math.floor(ax / size);
    const cz = Math.floor(az / size);
    for (let r = 0; ; r++) {
      // Every point in ring r is at least (r - 1) cells away.
      if ((r - 1) * size >= best || r > 400) break;
      for (let x = cx - r; x <= cx + r; x++)
        for (let z = cz - r; z <= cz + r; z++) {
          if (Math.max(Math.abs(x - cx), Math.abs(z - cz)) !== r) continue;
          const list = grid.get(key(x, z));
          if (list) for (const [bx, bz] of list) best = Math.min(best, Math.hypot(bx - ax, bz - az));
        }
    }
    return best;
  });
}

/** An outline's box seen from above: [min x, min z, max x, max z]. */
function outlineBox(pts: [number, number][]): number[] {
  const b = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, z] of pts) (b[0] = Math.min(b[0], x)), (b[1] = Math.min(b[1], z)), (b[2] = Math.max(b[2], x)), (b[3] = Math.max(b[3], z));
  return b;
}

function cohesion(food: FormPiece[][], anchors: FormPiece[][] = []): Cohesion {
  // Anchors (a drink's glass) are neighbours the food may touch, but are not measured themselves.
  const anchorOutlines = anchors.map((pieces) => {
    const pts: [number, number][] = [];
    for (const p of pieces) {
      const pos = p.geometry.getAttribute('position');
      const step = Math.max(1, Math.floor(pos.count / 400));
      for (let i = 0; i < pos.count; i += step) pts.push([pos.getX(i), pos.getZ(i)]);
    }
    return pts;
  });
  const outlines = food.map((pieces) => {
    const pts: [number, number][] = [];
    for (const p of pieces) {
      const pos = p.geometry.getAttribute('position');
      const step = Math.max(1, Math.floor(pos.count / 160));
      for (let i = 0; i < pos.count; i += step) pts.push([pos.getX(i), pos.getZ(i)]);
    }
    return pts;
  });
  let widestGap = 0;
  let apart = 0;
  if (outlines.length + anchorOutlines.length < 2) return { widestGap, apart };
  // (R10: each outline's box first; a pair whose boxes are already farther apart than the nearest
  // found so far cannot be nearer, so its points are not compared. The same answer, much sooner.)
  const every = [...outlines, ...anchorOutlines];
  const boxes = every.map(outlineBox);
  const apartBoxes = (p: number[], q: number[]) => Math.hypot(Math.max(0, p[0] - q[2], q[0] - p[2]), Math.max(0, p[1] - q[3], q[1] - p[3]));
  outlines.forEach((a, i) => {
    let nearest = Infinity;
    const order = every.map((_, j) => j).filter((j) => j !== i).sort((p, q) => apartBoxes(boxes[i], boxes[p]) - apartBoxes(boxes[i], boxes[q]));
    for (const j of order) {
      if (apartBoxes(boxes[i], boxes[j]) >= nearest) break;
      const b = every[j];
      // (Plainly farther than the nearest so far: no need for its exact distance.)
      let least = nearest * nearest * (1 + 1e-9);
      for (const [ax, az] of a)
        for (const [bx, bz] of b) {
          const dx = ax - bx;
          const dz = az - bz;
          if (dx * dx + dz * dz > least) continue;
          nearest = Math.min(nearest, Math.hypot(dx, dz));
          least = nearest * nearest * (1 + 1e-9);
        }
    }
    widestGap = Math.max(widestGap, nearest);
    if (nearest > 1) apart++;
  });
  return { widestGap, apart };
}

/** Forms that should lie flat (cut face or belly down): one tipped past 35 degrees is on its edge. */
const LIES_FLAT = new Set(['wheel', 'slice', 'strip', 'fillet', 'half', 'wedge', 'leaf', 'chip', 'toast', 'mash', 'rosti', 'pancake', 'omelette', 'egg', 'steak', 'torn', 'halfmoon', 'shaving', 'ring', 'crumb', 'mince']);

function boundsOf(pieces: FormPiece[]): Box3 {
  const box = new Box3();
  for (const p of pieces) {
    p.geometry.computeBoundingBox();
    box.union(p.geometry.boundingBox!);
  }
  return box;
}

/**
 * How high a piece's lowest point sits above what it should rest on (cm), measured where its
 * footprint is: near 0 when it lies on the plate or its base, a centimetre or more when it rests on
 * another loose piece.
 */
function centreOf(pieces: FormPiece[]): [number, number] {
  const b = boundsOf(pieces);
  return [(b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2];
}

function liftAbove(pieces: FormPiece[], base: Table): number {
  let low = Infinity;
  for (const p of pieces) {
    const pos = p.geometry.getAttribute('position') as BufferAttribute;
    const step = Math.max(1, Math.floor(pos.count / 600));
    for (let i = 0; i < pos.count; i += step) low = Math.min(low, pos.getY(i) - base.height(pos.getX(i), pos.getZ(i)));
  }
  return low;
}

/**
 * The "one centre" check (the composable dishes spec): every support and accent piece sits within the
 * hero's reach plus its own plus 0.5 cm of the hero's middle, seen from above. Returns how many do
 * not. `heroCount` is how many of the food entries are the hero (the first layer).
 */
function offCentre(food: FormPiece[][], heroCount: number): number {
  if (heroCount <= 0 || heroCount >= food.length) return 0;
  const discOf = (pieces: FormPiece[]) => {
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const p of pieces) {
      p.geometry.computeBoundingBox();
      const b = p.geometry.boundingBox!;
      minX = Math.min(minX, b.min.x), maxX = Math.max(maxX, b.max.x), minZ = Math.min(minZ, b.min.z), maxZ = Math.max(maxZ, b.max.z);
    }
    return { c: [(minX + maxX) / 2, (minZ + maxZ) / 2] as [number, number], r: Math.hypot(maxX - minX, maxZ - minZ) / 2 };
  };
  const heroes = food.slice(0, heroCount).map(discOf);
  const hx = heroes.reduce((a, d) => a + d.c[0], 0) / heroes.length;
  const hz = heroes.reduce((a, d) => a + d.c[1], 0) / heroes.length;
  const heroReach = Math.max(...heroes.map((d) => Math.hypot(d.c[0] - hx, d.c[1] - hz) + d.r));
  return food.slice(heroCount).map(discOf).filter((d) => Math.hypot(d.c[0] - hx, d.c[1] - hz) > heroReach + d.r + 0.5).length;
}

/** Build a composed dish from its plan. */
export function composedBuilder(original: DishIdea): FormBuilder {
  const steps = composedSteps(original);
  return (options) => drain(steps(options.seed, Infinity));
}

/**
 * The composer as steps (R10, the Cook lag): a pause after every piece is built (and inside the
 * slow ones, slices.ts) and after every step of the physics, so the kitchen can build a dish while
 * the painted transition keeps playing. `budgetMs` is how long each slice may run (Infinity: in one go).
 */
export function composedSteps(original: DishIdea): (seed: number, budgetMs: number) => Generator<void, FormPiece[]> {
  if (original.hero) return heroSteps(original);
  return function* (seed, budgetMs) {
    const inSlices = <T>(build: (random: () => number) => T, random: () => number): Generator<void, T> =>
      sliced(build, random, () => budgetMs);
    const idea = effectiveIdea(original);
    const random = seededRandom(seed ^ 0xc0de);
    // (R11, 1d: slices in a row or fan each turned their own way, seeded per dish.)
    const planned: ComposedPlan = planFor(original);
    const composed: ComposedPlan = { ...planned, placed: varySlices(planned.placed, (seed ^ seedFromId(original.id)) >>> 0) };
    const seared = isCooked(idea);
    void seared;
    const fit = fitWare(idea, composed);
    const w = budgetMs === Infinity ? makeWare(idea, seed, fit) : yield* inSlices(() => makeWare(idea, seed, fit), Math.random);
    yield;
    // Plates and bowls cast from their foot only (R7: the whole ware's shadow fell offset and bigger
    // than it under the high key light, a hard blue second plate).
    w.pieces = w.pieces.map((piece) => {
      if (!['plate', 'bowl'].includes(piece.role)) return piece;
      piece.geometry.computeBoundingBox();
      const b = piece.geometry.boundingBox!;
      return { ...piece, shadowBelow: Math.min(1, 1.0 / Math.max(0.5, b.max.y - b.min.y)) };
    });
    /** True when a spot (with a half size) lies on the ware's top. */
    const onTheWare = (c: [number, number], hx: number, hz: number, margin = 1.2): boolean => {
      // Beside a glass: on the table, clear of the glass (a broccoli head was laid on its rim).
      if (served) return Math.hypot(c[0] - baseAt[0], c[1] - baseAt[1]) - Math.max(hx, hz) > glassRadius(served.kind) + 0.2 && Math.hypot(c[0] - baseAt[0], c[1] - baseAt[1]) < 14;
      if (fit && idea.ware === 'board') return Math.abs(c[0] - fit.at[0]) + hx < fit.hx - margin * 0.66 && Math.abs(c[1] - fit.at[1]) + hz < fit.hz - margin * 0.66;
      if (fit) return Math.hypot(c[0] - fit.at[0], c[1] - fit.at[1]) + Math.max(hx, hz) < fit.r - margin;
      // (R8: the rice bowl at its donburi size, as it is built.)
      if (idea.ware === 'deep') return Math.hypot(c[0], c[1]) + Math.max(hx, hz) < WARE_PLAN.deep.reach * RICE_BOWL_SCALE + 0.5;
      return idea.ware === 'board' ? Math.abs(c[0]) + hx < 13.5 && Math.abs(c[1]) + hz < 9.5 : Math.hypot(c[0], c[1]) + Math.max(hx, hz) < Math.max(WARE_PLAN[idea.ware].reach + 0.5, WARE_PLAN[idea.ware].plate - 1.5);
    };
    const table = new Table(w.floor);
    // R10 (item c): a dish is laid out by rules, never by a physics settle. Each piece is set where
    // the layout puts it and snapped down onto the surface under it (the height map: the ware, its
    // rice, sauce or soup, or the layer beneath), sunk a little where that surface is soft.

    const parts: FormPiece[] = [];
    /** The drink's glass, when the dish is a drink. */
    let served: Glass | undefined;
    const late: FormPiece[] = [...w.pieces];

    // The base.
    const { kind, what, at: baseAt, r: baseR } = composed.base;
    if (kind === 'soup' && w.soup) {
      // The soup's surface: a level disc meeting the bowl's side, a soft meniscus at its edge.
      const { level, radius } = w.soup;
      const geometry = pool({ outline: () => radius + 0.05, at: [0, 0], depth: 0.35, edge: 0.12, floor: () => level - 0.35, rings: 36, segments: 110 });
      // (Inside the bowl it casts nothing: its disc fell through to the table as a second bowl, R7.)
      late.push({ role: 'pool', geometry, noShadow: true });
    } else if (kind === 'pool' || kind === 'soup' || kind === 'mash') {
      const depth = kind === 'soup' ? 1.4 : kind === 'mash' ? 0.9 : 0.32;
      const geometry = pool({
        outline: wobble(baseR, [[3, 0.025, random() * 6], [5, 0.02, random() * 6], [7, 0.012, random() * 6]]),
        at: baseAt,
        depth,
        edge: kind === 'pool' ? 0.3 : 0.5,
        floor: w.floor,
        // (R12 part 2d: a risotto is mounded in its bowl, about 1.3 cm higher in the middle, its grains
        // showing in the surface: never a flat pale pool.)
        // (R13 follow-up, item 3: a rice pudding is mounded the same way, a creamy heap filling the bowl.)
        bumps: idea.layout === 'risotto' || ricePudding(idea) ? (x, z, rn) => (ricePudding(idea) ? 2 : 1.3) * (1 - rn * rn) + 0.07 * Math.abs(Math.sin(x * 10.7 + 1) * Math.sin(z * 12.3 + 2)) + 0.05 * Math.sin(x * 2.3 - z * 1.9) : kind === 'mash' ? (x, z) => 0.12 * Math.abs(Math.sin(x * 3.1 + 1) * Math.sin(z * 2.9 + 2)) : undefined,
        rings: 36,
        segments: 110,
      });
      table.add([{ role: 'pool', geometry }]);
      late.push({ role: 'pool', geometry });
    } else if (kind === 'bake') {
      // R11 Group 2 (B2): a gratin or bake: the table's vegetable layered with cream under a browned
      // cheese top, filling the dish, one spoonful cut out at the front so the layers show at the cut.
      const ph = [random() * 6, random() * 6];
      const notch = Math.PI / 2 + signed(random) * 0.35;
      // (The bottom layer stays whole; the spoonful is taken out of the layers above it, so the cut
      // shows as a step with the layers in its wall.)
      const outlineOf = (cut: number) => (a: number) => {
        const d = Math.atan2(Math.sin(a - notch), Math.cos(a - notch));
        const scoop = Math.max(0, 1 - (Math.abs(d) / 0.5) ** 2);
        return baseR * (1 + 0.02 * Math.sin(a * 3 + ph[0]) + 0.015 * Math.sin(a * 5 + ph[1])) * (1 - cut * scoop);
      };
      let floor = w.floor;
      for (const [role, depth] of [['bakeLayer0', 0.8], ['bakeLayer1', 0.55], ['bakeLayer2', 0.7], ['bakeTop', 0.45]] as [string, number][]) {
        const under = floor;
        const top = role === 'bakeTop';
        const geometry = pool({
          outline: outlineOf(role === 'bakeLayer0' ? 0 : 0.6),
          at: baseAt,
          depth,
          edge: 0.12,
          floor: under,
          // (The top is bubbled and browned, a little domed; the layers under it lie level.)
          bumps: top ? (x, z, rn) => 0.25 * (1 - rn * rn) + 0.14 * Math.abs(Math.sin(x * 2.3 + ph[0]) * Math.sin(z * 2.1 + ph[1])) : undefined,
          rings: 30,
          segments: 110,
        });
        table.add([{ role, geometry }]);
        late.push({ role, geometry });
        floor = (x, z) => under(x, z) + depth;
      }
    } else if (kind === 'leaves') {
      // A tossed, mounded nest of leaves (item 8, never a flat star): three tiers, each set down on
      // the ones below, the outer leaves lying low with their tips out, the inner ones shorter and
      // cupped higher, every leaf its own size, turn, fold and twist.
      const tiers = [
        { n: 7, at: 1.5, size: 1, lift: 0.9, fold: 0.4 },
        { n: 5, at: 0.8, size: 0.85, lift: 1.7, fold: 0.6 },
        { n: 3, at: 0.25, size: 0.68, lift: 2.3, fold: 0.75 },
      ];
      for (const [t, tier] of tiers.entries()) {
        for (let k = 0; k < tier.n; k++) {
          const a = (k / tier.n) * Math.PI * 2 + t * 0.45 + signed(random) * 0.35;
          const long = (what === 'romaine' ? 9 : what === 'cabbage' ? 7.5 : 6.5) * tier.size * (0.85 + random() * 0.3);
          const g = leafPiece({
            base: new Vector3(baseAt[0] + Math.cos(a) * tier.at, 0, baseAt[1] + Math.sin(a) * tier.at),
            turn: -a + signed(random) * 0.3,
            length: long,
            width: long * (what === 'romaine' ? 0.42 : 0.62),
            lift: (d) => tier.lift * (d / long) ** 1.6 + 0.15,
            fold: tier.fold + signed(random) * 0.15,
            twist: signed(random) * 0.45,
            rows: 12,
            cols: 6,
          });
          const leaf = table.rest([{ role: 'bed', geometry: g, doubleSided: true }], { tilt: 0.25 });
          parts.push(...leaf);
        }
      }
    } else if (kind === 'drink') {
      // The glass for this drink (item 12): picked by the drink, the drink inside it, ice when cold.
      const kindOfGlass = glassFor(idea.base, idea.glass);
      served = glass(kindOfGlass, baseAt, random, takesIce(idea.base, kindOfGlass));
      table.add(served.pieces.filter((piece) => !['glassGlint', 'ice'].includes(piece.role)));
      late.push(...served.pieces);
    }

    // Plated tier by tier, like by hand: the hero, then the medium pieces, then the small ones.
    // Each is set just above whatever is under its spot (so it starts clear of everything), then
    // all of a tier fall together and settle: a piece leans on its neighbour, slides off what
    // cannot hold it, and rests where its weight is held (the user, 2026-11-22: "obey real world
    // physics and centre of gravity"). Garnish is planned against the hero, so it leans on it.
    // Layers: a traced plan's own (bottom first); otherwise big, then medium, then small.
    const groups: Placed[][] = [];
    if (composed.placed.some((q) => q.layer !== undefined)) {
      for (const q of composed.placed) (groups[q.layer!] ??= []).push(q);
    } else for (const tier of ['big', 'medium', 'small'] as const) groups.push(composed.placed.filter((q) => q.size === tier));
    const food: FormPiece[][] = [];
    let lost = 0;
    // The ground alone (ware, sauce, leaves, glass), for the support check after plating.
    const groundOnly = new Table(w.floor);
    const groundList: FormPiece[] = [];
    // What the next layer lands on: the ground (sauce, leaves, glass) and every settled piece.
    const settled: FormPiece[] = [...parts, ...late.filter((p) => p.role !== 'plate' && p.role !== 'board')];
    groundOnly.add(settled);
    groundList.push(...settled);
    /** What a piece may rest on: the ware and its base, plus the hero for a platform's toppings. */
    // (R12 part 1: the ground's surface measured once and copied, while its pieces are the same ones.)
    let groundCache: { geometries: unknown[]; table: Table } | null = null;
    const baseUnder = (p: Placed) => {
      const geometries = groundList.map((piece) => piece.geometry);
      if (!groundCache || groundCache.geometries.length !== geometries.length || geometries.some((g, k) => g !== groundCache!.geometries[k])) {
        const fresh = new Table(w.floor);
        fresh.add(groundList);
        groundCache = { geometries, table: fresh };
      }
      const t = groundCache.table.clone();
      if (platformDish && (p.layer ?? 0) > 0) t.add(heroPieces);
      return t;
    };
    /** The planned stacks the layouts allow, with their most extra height (cm): fries in two layers. */
    // Crispy garlic and crumbs are garnish-sized: like the shavings, they may lie over the food.
    // A pancake stack is the one tall exception (item 5): three or four high.
    // (R10: on a platform a topping may lie over one layer of flat slices: spread, slices, then herbs.)
    // (R11 Group 2, B2: a crisp leans on the food: it is never piled.)
    const stackAllowance = (p: Placed) => (p.part.ingredient === 'tuile' ? 8 : p.part.form === 'fries' ? 2.6 : platformDish && (p.layer ?? 0) > 0 && LIES_FLAT.has(p.part.form) ? 0.9 : p.part.form === 'pancake' ? 6 : ['chip', 'crumble'].includes(p.part.form) ? 6 : 0.4);
    /** A piece that stands on its edge (when it should lie flat) or is piled on another loose piece. */
    const towers = (pieces: FormPiece[]): boolean => {
      const p = placedOf.get(pieces);
      if (!p) return false;
      const dbg = (globalThis as { DEBUG_TOWER?: boolean }).DEBUG_TOWER;
      const lift = liftAbove(pieces, baseUnder(p));
      if (dbg && lift > stackAllowance(p)) console.log('piled', p.part.ingredient, p.part.form, lift.toFixed(2));
      return lift > stackAllowance(p);
    };
    let heroFood = -1;
    let syrupPoured = false;
    /** Ingredients set straight onto a glass's rim (outside the physics). */
    const rimServed: string[] = [];
    /** Cuts floated in the drink (R11 Group 2, A2): a tomato wheel by the glass hung in the air. */
    let floated = 0;
    const floatedIds: string[] = [];
    const rimParts: string[] = [];
    // Which plan entry each drop came from, and the hero's pieces (the base a platform's toppings rest on).
    const placedOf = new Map<FormPiece[], Placed>();
    const heroPieces: FormPiece[] = [];
    const heroForm = readPart(idea.big).form;
    // (R11 Group 2, A1: a catalogue toast board's traced toppings rest on their toasts too; they were
    // pushed off onto the board, past its edge.)
    const platformDish = (!!idea.layout && (layoutById(idea.layout)?.packing === 'platform' || PLATFORM_FORMS.includes(heroForm) || readPart(idea.big).ingredient === 'tart')) || (!idea.layout && (heroForm === 'toast' || heroForm === 'rosti' || (heroForm === 'mash' && readPart(idea.big).ingredient === 'potato' && idea.id.startsWith('rosti'))));
    for (const group of groups) {
      if (!group) continue;
      // Food before the second layer is the hero.
      if (heroFood < 0 && food.length) heroFood = food.length;
      for (const p of group) {
        const elementSeed = (seed + p.index * 7919 + p.part.ingredient.length * 104729) >>> 0;
        const element = budgetMs === Infinity ? makeElement(p.part, random, elementSeed) : yield* inSlices((replayed) => makeElement(p.part, replayed, elementSeed), random);
        // R10 Group 3: a toast carries its spread first, as one piece with it (the layer under the slices).
        if (p.part.form === 'toast' && idea.spread) element.push(spreadOn(element, random));
        yield;
        // A traced piece is cut to its real size in the reference (its longest side, seen from above).
        // (R8: a drumstick is 12 cm long whatever the ware, never stretched to fill a rice bowl.)
        const scale = p.part.form === 'drumstick' ? 12 / Math.max(0.1, footprintOf(element)) : p.target ? p.target / Math.max(0.1, footprintOf(element)) : p.scale;
        // (R8: a sliced steak's cut faces, pink inside the crust, look toward the camera at +z.)
        const angle = p.part.form === 'steak' ? signed(random) * 18 : p.angle;
        // (R11, 1d: a slice in a row is tipped a hair its own way, never laid as a copy of the last.)
        const tip = SLICE_FORMS.has(p.part.form) ? signed(seededRandom(elementSeed ^ 0x7e1)) * 0.025 : 0;
        const turned = posed(element, { scale, turn: (-angle * Math.PI) / 180, tip });
        // (R8: a piece by a glass stands in front of it, toward the camera at +z, never hidden behind it.)
        // (R12 part 2: the whole bunch is brought round together; mirrored one by one, a berry behind
        // landed on the one already in front, a pile by the glass.)
        const bunch = group.filter((q) => q.part.ingredient === p.part.ingredient && q.part.form === p.part.form);
        const behind = bunch.reduce((a, q) => a + q.at[1], 0) / bunch.length < baseAt[1];
        const z = served && kind === 'drink' && behind ? 2 * baseAt[1] - p.at[1] : p.at[1];
        const lifted = posed(turned, { at: [p.at[0], 20, z] });
        // On a drink, the hero garnish sits on the glass's rim.
        // (Only the first: an Unhinged heap of fruit sits on the table round the glass's foot.)
        // (Only a cut of fruit or vegetable goes on the rim; a piece of meat or bread sits beside.)
        const rimCut = ['wheel', 'slice', 'wedge', 'half', 'strip', 'berry', 'cube', 'leaf'].includes(p.part.form) && !['steak', 'salmon', 'chicken', 'eggs', 'baguette', 'potato', 'cheese', 'butter', 'garlic'].includes(p.part.ingredient);
        // A citrus wheel or wedge beside the drink goes on the rim too (R4: one lay flat by the glass),
        // a second garnish on the far side of the rim.
        const citrusRim = ['lemon', 'lime', 'orange'].includes(p.part.ingredient) && ['wheel', 'wedge'].includes(p.part.form) && rimServed.length < 2 && !rimServed.includes(p.part.ingredient);
        // (A cap of cream or foam always sits on the drink, never on the table beside it: R7, the
        // Limonada's cream lay by the glass like a crumpled paper.)
        // (R11 Group 2, A2: any other flat cut of fruit or vegetable floats in the drink, never beside it.)
        const heroCut = p.size === 'big' && p.index === 0;
        const inDrink = kind === 'drink' && !!served && rimCut && ['wheel', 'slice'].includes(p.part.form) && !heroCut && !citrusRim && !['lemon', 'lime', 'orange'].includes(p.part.ingredient);
        if (kind === 'drink' && served && ((heroCut && (rimCut || isComponent(p.part.ingredient))) || (citrusRim && rimServed.length > 0) || isComponent(p.part.ingredient) || inDrink)) {
          // Every garnish stands upright on the rim through a slit (Group 3): the rim runs two fifths
          // of the way into it, half of it hangs outside the glass, and it leans about 12 degrees out.
          // Only a leaf floats in the drink.
          // (Whipped cream, a staple cap on a drink with nothing to cut, sits on the drink, not the rim.)
          const onRim = p.part.form !== 'leaf' && !isComponent(p.part.ingredient) && !inDrink;
          // (R10 Group 3: on the side, its face to the camera, so it reads as slid onto the rim.)
          const a = Math.PI * (rimServed.length ? 1.9 : 1.06);
          const radial = new Vector3(Math.cos(a), 0, Math.sin(a));
          const tangent = new Vector3(-Math.sin(a), 0, Math.cos(a));
          // Flat cuts are stood up, their face to the side (turned a quarter round the radial line).
          const standUp = ['wheel', 'slice', 'wedge', 'half', 'strip'].includes(p.part.form);
          // At true size, never the ware's fit scale (R4: the strawberry on the rim read as a big
          // wedge): a citrus wheel at most 5.5 cm, any other cut at most 3.2 cm (a small half berry).
          const own = posed(element, { turn: (-p.angle * Math.PI) / 180 });
          const most = Math.max(0.1, footprintOf(own), boundsOf(own).max.y - boundsOf(own).min.y);
          const cap = ['lemon', 'lime', 'orange'].includes(p.part.ingredient) ? 5.5 : 3.2;
          const sized = most > cap ? posed(own, { scale: cap / most }) : own;
          const stood = onRim && standUp ? posed(sized, new Matrix4().makeRotationAxis(radial, Math.PI / 2)) : onRim || inDrink ? sized : turned;
          // Then tipped outward (a turn about the tangent moves the top out for a negative angle).
          const upright = onRim ? posed(stood, new Matrix4().makeRotationAxis(tangent, (-12 * Math.PI) / 180)) : stood;
          const box = boundsOf(upright);
          const [cx, cz] = [(box.min.x + box.max.x) / 2, (box.min.z + box.max.z) / 2];
          const height = box.max.y - box.min.y;
          const fa = 0.7 + floated * 2.3;
          const spot: [number, number] = onRim
            ? [baseAt[0] + radial.x * served.rim.r, baseAt[1] + radial.z * served.rim.r]
            : inDrink
              ? [baseAt[0] + Math.cos(fa) * served.level.r * 0.3, baseAt[1] + Math.sin(fa) * served.level.r * 0.3]
              : [baseAt[0] + served.level.r * 0.25, baseAt[1] + served.level.r * 0.2];
          if (inDrink) floated++;
          // (R10 Group 3: the slit runs to its middle, so its middle sits on the rim and it hangs half below,
          // touching the glass, never perched above it.)
          const y = onRim ? served.rim.y - box.min.y - 0.55 * height : served.level.y - box.min.y - 0.45 * height;
          // Its shadow under the high light fell at the glass's foot like a grey pebble: none.
          let rim = posed(upright, { at: [spot[0] - cx, y, spot[1] - cz] }).map((piece) => ({ ...piece, noShadow: true }));
          // (R10 Group 3: a rim garnish has its cut, a slit from its edge to its middle where the
          // glass wall passes through it.)
          if (onRim && standUp) rim = rim.map((piece) => ({ ...piece, geometry: slit(piece.geometry, baseAt, served.rim.r, served.rim.y) }));
          parts.push(...rim);
          if (!inDrink) rimServed.push(p.part.ingredient);
          else floatedIds.push(p.part.ingredient);
          rimParts.push(`${p.part.ingredient}:${p.part.form}`);
          continue;
        }
        // (R11: a ribbon, a strip or a shaving lies flat too: rocked 0.3 rad a salmon ribbon stood on end.)
        const flat = ['wheel', 'slice', 'leaf', 'egg', 'toast', 'mash', 'rosti', 'ribbon', 'strip', 'shaving'].includes(p.part.form);
        // Snapped down onto what is under it: a third of its height into rice or a soup, a little into
        // a sauce or a mash, resting on toast, a plate or the layer beneath. A platform (toast, a
        // pancake, a rösti) and a flat cut stay as they were laid; the rest may rock a little to rest.
        const box0 = boundsOf(lifted);
        const cx = (box0.min.x + box0.max.x) / 2;
        const cz = (box0.min.z + box0.max.z) / 2;
        const ownHeight = box0.max.y - box0.min.y;
        const intoRice = !!w.rice && (p.layer ?? 0) === 0 && !platformDish;
        // (A leaf is soft: it settles into what is under it, the way a laid leaf flattens a little.)
        const sink = kind === 'soup' || intoRice ? ownHeight / 3 : p.part.form === 'leaf' ? 0.3 : p.part.form === 'crumble' ? 0.4 : kind === 'pool' || kind === 'mash' ? 0.12 : 0.03;
        const level = ['mash', 'rosti', 'pancake', 'cake', 'pastry', 'toast', 'omelette', 'egg'].includes(p.part.form) || p.part.ingredient === 'tart' || p.part.form === 'skewer' || (!!idea.layout && (LIES_FLAT.has(p.part.form) || isComponent(p.part.ingredient)));
        void cx;
        void cz;
        const restOpts = { tilt: level ? 0 : flat ? 0.15 : 0.3, sink, add: false };
        // Where it may go: not piled on another loose piece (a platform, toast or omelette, not on
        // another platform at all), and inside its ware.
        // (R11 Group 2, B2: a fried egg that tops something, a toast or a skewer, rests on it; only a hero egg is a platform.)
        const platformForm = ['toast', 'omelette'].includes(p.part.form) || (p.part.form === 'egg' && p.size === 'big');
        const loose = kind !== 'drink';
        const base = platformForm ? groundOnly : baseUnder(p);
        const allowance = platformForm ? 0.3 : stackAllowance(p);
        // (R11, 1a: a smear or a puree lies on the ware itself, never over another ingredient.)
        const fits = (candidate: FormPiece[]) =>
          (!loose || p.part.form === 'pancake' || liftAbove(candidate, base) <= allowance) && (idea.ware === 'glass' || onPlate(candidate, w.floor)) && (!SAUCE_PARTS.has(p.part.ingredient) || (liftAbove(candidate, groundOnly) < 0.1 && !sauceOverFood(candidate, food)));
        // (Spots are tried level, which is quick; the one chosen is then let rock to rest.)
        // (It sinks only into the ground it lies on, rice, soup, sauce: on another piece it rests.)
        const at = (dx: number, dz: number, rock = false) => {
          const placed = table.rest(posed(lifted, { at: [dx, 0, dz] }), { ...restOpts, sink: 0, tilt: rock ? restOpts.tilt : 0 });
          const down = liftAbove(placed, groundOnly) < 0.1 ? sink : Math.min(sink, 0.03);
          return posed(placed, { at: [0, -down, 0] });
        };
        let offset: [number, number] = [0, 0];
        let laid = at(0, 0, true);
        // (R13: a catalogue toast's traced topping planned on the toast looks for its free spot on the
        // toast too: the nearest free spot of the strawberry toast's ninth half was on the board.)
        // (And one laid mostly over the board past the toast's edge, a mushroom half with a fifth of its
        // sole on the toast, was tipped onto the board by the resting pass: it too looks for a spot
        // with its sole over the toast. Pieces mostly on the toast stay where they were laid.)
        const keepUp = platformDish && (p.layer ?? 0) > 0 && !!TRACES[idea.id] && liftAbove(laid, groundOnly) > 0.5;
        const platform = keepUp ? ((t) => (t.add(heroPieces), t))(new Table(w.floor)) : null;
        const heldShare = (candidate: FormPiece[]) => {
          if (!platform) return 1;
          let low = Infinity;
          for (const piece of candidate) {
            const pos = piece.geometry.getAttribute('position') as BufferAttribute;
            for (let i = 0; i < pos.count; i += Math.max(1, Math.floor(pos.count / 300))) low = Math.min(low, pos.getY(i));
          }
          let sole = 0;
          let held = 0;
          for (const piece of candidate) {
            const pos = piece.geometry.getAttribute('position') as BufferAttribute;
            for (let i = 0; i < pos.count; i += Math.max(1, Math.floor(pos.count / 300))) {
              if (pos.getY(i) > low + 0.4) continue;
              sole++;
              if (platform.height(pos.getX(i), pos.getZ(i)) > w.floor(pos.getX(i), pos.getZ(i)) + 0.5) held++;
            }
          }
          return sole ? held / sole : 1;
        };
        const firstHeld = heldShare(laid);
        const offEdge = firstHeld > 0 && firstHeld < 0.35;
        // Laid over another piece: the nearest free spot round where it was planned.
        if (!fits(laid) || offEdge) {
          found: for (let r = 0.4; r <= 10; r += 0.4)
            for (let k = 0; k < 12; k++) {
              const a = (k / 12) * Math.PI * 2;
              const tried = at(Math.cos(a) * r, Math.sin(a) * r);
              if (fits(tried) && (!keepUp || liftAbove(tried, groundOnly) > 0.5) && (!offEdge || heldShare(tried) >= 0.97)) {
                offset = [Math.cos(a) * r, Math.sin(a) * r];
                laid = tried;
                break found;
              }
            }
        }
        // Set spacing (the cohesion rule): a piece laid more than about half a centimetre from every
        // other piece of food moves toward its nearest neighbour until it sits 3 mm from it (or as
        // near as it can without piling on it). Never in a soup: there the pieces float apart.
        if (food.length && loose && kind !== 'soup') {
          const near = nearestPair(laid, food);
          if (near && near.gap > 0.45) {
            const k = (near.gap - 0.3) / near.gap;
            for (const share of [1, 0.75, 0.5, 0.25]) {
              const spot: [number, number] = [offset[0] + near.dx * k * share, offset[1] + near.dz * k * share];
              const tried = at(spot[0], spot[1]);
              if (fits(tried)) {
                laid = tried;
                break;
              }
            }
          }
        }
        table.add(laid);
        placedOf.set(laid, p);
        if (p.size === 'big') heroPieces.push(...laid);
        food.push(laid);
        parts.push(...laid);
        settled.push(...laid);
      }
      // Pancakes: syrup poured over the stack once it is down (item 5), pooling on top and running
      // over the edge in a few drips; the toppings then sit in it.
      if (idea.layout === 'pancake-stack' && heroPieces.length && !syrupPoured) {
        syrupPoured = true;
        parts.push(...syrupOn(food.filter((f) => f.some((piece) => heroPieces.includes(piece))), w.floor, random));
        table.add(parts.filter((piece) => piece.role === 'syrup'));
      }
    }
    // The layout checks (R10, item c; they replace the plating-physics QA): nothing floating, nothing
    // sunk into another piece beyond the tolerance, everything inside its ware, nothing lost.
    {
      // The finishing layout passes (geometry only, no physics): each piece set straight down onto
      // what is under it, the gaps closed toward the nearest neighbour without piling or leaving the
      // ware, a piece sunk into another lifted onto it, then all set down again.
      eachPiece1: for (const [i, pieces] of food.entries()) {
        yield;
        const under = new Table(groundOnly.height.bind(groundOnly));
        for (const [j, other] of food.entries()) {
          if (j !== i) under.add(other);
          yield;
        }
        const gap = clearance(pieces, (x, z) => under.height(x, z));
        if (gap > 0.1 && gap < 3) for (const piece of pieces) piece.geometry.translate(0, -gap, 0);
      }
      // Close the gaps (Group 2: plated mains showed pieces standing apart). A piece more than 0.45 cm
      // from every other slides toward its nearest neighbour until about 0.2 cm off, then is set down
      // on what is under it. Kept only if it still lies flat on the plate, its sauce or its base (never
      // piled, never off the ware); otherwise it goes back where it was.
      // In a soup the pieces float on its surface: they slide on it, never onto each other.
      const inSoup = idea.base.startsWith('soup:');
      // (R8: a single piece by a glass slides up to the glass too; and the catalogue's traced dishes
      // close their gaps the same way, now their pieces are at true size.)
      if (food.length > 1 || (served && food.length > 0)) {
        const outline = (pieces: FormPiece[]): [number, number][] => {
          const pts: [number, number][] = [];
          for (const piece of pieces) {
            const pos = piece.geometry.getAttribute('position');
            const step = Math.max(1, Math.floor(pos.count / 160));
            for (let i = 0; i < pos.count; i += step) pts.push([pos.getX(i), pos.getZ(i)]);
          }
          return pts;
        };
        const shift = (pieces: FormPiece[], x: number, y: number, z: number) => {
          for (const piece of pieces) piece.geometry.translate(x, y, z);
        };
        // A drink's glass is a neighbour to slide toward (never into: see clearOfGlass).
        const anchorOutlines = served ? [outline(served.pieces.filter((piece) => piece.role === 'glass'))] : [];
        for (let pass = 0; pass < 6; pass++) {
          const outlines = food.map(outline);
          eachPiece2: for (const [i, pieces] of food.entries()) {
            yield;
            let best = Infinity;
            let dx = 0;
            let dz = 0;
            // (R10: the nearest pair is found through a grid of the other outlines' points; then the
            // first pair at that distance, in the order the full search went, so it is the same pair.)
            const others = [...outlines, ...anchorOutlines];
            const each = nearestEach(outlines[i], others.filter((_, j) => j !== i));
            best = Math.min(Infinity, ...each);
            const first = each.indexOf(best);
            if (first >= 0) {
              const [ax, az] = outlines[i][first];
              found: for (let j = 0; j < others.length; j++) {
                if (j === i) continue;
                for (const [bx, bz] of others[j])
                  if (Math.hypot(bx - ax, bz - az) === best) {
                    (dx = bx - ax), (dz = bz - az);
                    break found;
                  }
              }
            }
            if (best <= 0.42 || !Number.isFinite(best)) continue eachPiece2;
            // Nearer on later rounds, in case a full slide was refused.
            const k = (best - (pass < 3 ? 0.15 : 0.3)) / best;
            shift(pieces, dx * k, 0, dz * k);
            // Beside a glass, pieces slide on the table only, and never into the glass (they were
            // set down on its top, Group 3).
            // A smear of sauce slides along the plate and goes under whatever it meets (it is sauce).
            const sauceLike = ['smear'].includes(placedOf.get(pieces)?.part.ingredient ?? '');
            const under = served || inSoup ? new Table(w.floor) : new Table(groundOnly.height.bind(groundOnly));
            if (!inSoup && !sauceLike) for (const [j, other] of food.entries()) {
              if (j !== i) under.add(other);
              yield;
            }
            const lift = clearance(pieces, (x, z) => under.height(x, z));
            shift(pieces, 0, -lift, 0);
            yield;
            const clearOfGlass = (list: FormPiece[]) =>
              !served || outline(list).every(([x, z]) => Math.hypot(x - baseAt[0], z - baseAt[1]) > glassRadius(served!.kind) + 0.15);
            const p = placedOf.get(pieces);
            const box = boundsOf(pieces);
            const centre: [number, number] = [(box.min.x + box.max.x) / 2, (box.min.z + box.max.z) / 2];
            // In a soup, still apart from every other piece by a hair (they float side by side).
            const apartInSoup = () => !inSoup || outlines.every((other, j) => j === i || outline(pieces).every(([x, z]) => other.every(([ox, oz]) => Math.hypot(x - ox, z - oz) > 0.08)));
            const ok = clearOfGlass(pieces) && apartInSoup() && onPlate(pieces, idea.ware === 'glass' ? undefined : w.floor) && (idea.ware === 'glass' || idea.ware === 'deep' || onTheWare(centre, 0, 0)) && (!p || liftAbove(pieces, baseUnder(p)) <= stackAllowance(p));
            yield;
            // Nothing else may end up on it or hanging over it: every other piece still lies as before.
            const box2 = boundsOf(pieces);
            const near = food.filter((other, j) => {
              if (j === i) return false;
              const b = boundsOf(other);
              return b.min.x < box2.max.x && b.max.x > box2.min.x && b.min.z < box2.max.z && b.max.z > box2.min.z;
            });
            const disturbs = near.some((other) => {
              const q = placedOf.get(other);
              return !!q && liftAbove(other, baseUnder(q)) > stackAllowance(q);
            });
            if (sauceLike && ok) {
              outlines[i] = outline(pieces);
              continue eachPiece2;
            }
            if ((globalThis as { DEBUG_TIGHT?: boolean }).DEBUG_TIGHT) console.log('tighten', placedOf.get(pieces)?.part.ingredient, placedOf.get(pieces)?.part.form, best.toFixed(2), 'ok', ok, 'disturbs', disturbs, 'glass', clearOfGlass(pieces), 'plate', onPlate(pieces, idea.ware === 'glass' ? undefined : w.floor), 'lift', p ? liftAbove(pieces, baseUnder(p)).toFixed(2) : '-');
            if (!ok || disturbs) {
              shift(pieces, -dx * k, lift, -dz * k);
              // (R8: refused, a shorter slide is tried first: the full one rode up a slope or an edge.)
              for (const frac of [0.6, 0.35]) {
                yield;
                shift(pieces, dx * k * frac, 0, dz * k * frac);
                const lift3 = clearance(pieces, (x, z) => under.height(x, z));
                shift(pieces, 0, -lift3, 0);
                const b3 = boundsOf(pieces);
                const c3: [number, number] = [(b3.min.x + b3.max.x) / 2, (b3.min.z + b3.max.z) / 2];
                const fits = clearOfGlass(pieces) && apartInSoup() && onPlate(pieces, idea.ware === 'glass' ? undefined : w.floor) && (idea.ware === 'glass' || idea.ware === 'deep' || onTheWare(c3, 0, 0)) && (!p || liftAbove(pieces, baseUnder(p)) <= stackAllowance(p));
                const crowds = food.some((other, j) => {
                  if (j === i) return false;
                  const b = boundsOf(other);
                  const q = placedOf.get(other);
                  return b.min.x < b3.max.x && b.max.x > b3.min.x && b.min.z < b3.max.z && b.max.z > b3.min.z && !!q && liftAbove(other, baseUnder(q)) > stackAllowance(q);
                });
                if (fits && !crowds) {
                  outlines[i] = outline(pieces);
                  continue eachPiece2;
                }
                shift(pieces, -dx * k * frac, lift3, -dz * k * frac);
              }
              // Refused: on the later rounds, try sliding toward the middle of the food instead.
              if (pass < 3) continue eachPiece2;
              const all = boundsOf(food.flat());
              const mid: [number, number] = [(all.min.x + all.max.x) / 2, (all.min.z + all.max.z) / 2];
              const [cx, cz] = centreOf(pieces);
              const len = Math.hypot(mid[0] - cx, mid[1] - cz);
              if (len < 0.05) continue eachPiece2;
              const step = Math.min(len, best - 0.25);
              const mx = ((mid[0] - cx) / len) * step;
              const mz = ((mid[1] - cz) / len) * step;
              shift(pieces, mx, 0, mz);
              const under2 = served || inSoup ? new Table(w.floor) : new Table(groundOnly.height.bind(groundOnly));
              if (!inSoup) for (const [j, other] of food.entries()) {
                if (j !== i) under2.add(other);
                yield;
              }
              const lift2 = clearance(pieces, (x, z) => under2.height(x, z));
              shift(pieces, 0, -lift2, 0);
              const fine = clearOfGlass(pieces) && apartInSoup() && onPlate(pieces, idea.ware === 'glass' ? undefined : w.floor) && (!p || liftAbove(pieces, baseUnder(p)) <= stackAllowance(p));
              if (!fine) shift(pieces, -mx, lift2, -mz);
              else outlines[i] = outline(pieces);
            } else outlines[i] = outline(pieces);
          }
        }
      }
      // Once more, after the gaps are closed: anything left over air (what it leaned on moved) is set
      // down on what is under it now.
      eachPiece3: for (const [i, pieces] of food.entries()) {
        yield;
        const under = new Table(groundOnly.height.bind(groundOnly));
        for (const [j, other] of food.entries()) {
          if (j !== i) under.add(other);
          yield;
        }
        const gap = clearance(pieces, (x, z) => under.height(x, z));
        if (gap > 0.05 && gap < 3) for (const piece of pieces) piece.geometry.translate(0, -gap, 0);
      }
      // Into the soup or the rice (R4): each piece sinks about a third of its height, tilted its own
      // way, so some break the surface and none sit on top like toys on a table.
      // (R11 Group 2, B2: and into a stew's sauce, a gratin's top or a risotto, as set into one mass.)
      const mass = idea.base.startsWith('bake:') || idea.layout === 'risotto';
      if (idea.base.startsWith('soup:') || idea.ware === 'deep' || mass) {
        for (const pieces of food) {
          // (R8: onion rings float flat on the surface, never tipped in to show as arcs and rods.)
          if (placedOf.get(pieces)?.part.ingredient === 'onion' && placedOf.get(pieces)?.part.form === 'wheel') {
            const box = boundsOf(pieces);
            for (const piece of pieces) piece.geometry.translate(0, -(box.max.y - box.min.y) * 0.35, 0);
            continue;
          }
          const box = boundsOf(pieces);
          const h = box.max.y - box.min.y;
          const centre = new Vector3((box.min.x + box.max.x) / 2, (box.min.y + box.max.y) / 2, (box.min.z + box.max.z) / 2);
          // (R8: a drumstick sinks a third into the rice, never perched on it.)
          const stew = idea.layout === 'stew-bowl';
          const sink = placedOf.get(pieces)?.part.form === 'drumstick' ? 0.34 : stew ? 0.45 + random() * 0.12 : mass ? 0.3 + random() * 0.1 : 0.22 + random() * 0.2;
          // (R11 Group 2, B2: a flat cut, an avocado slice, lies on the rice, tipped only a little: tipped
          // as far as a chunk it stood up over the rim.)
          const lean = FLAT_FORMS.includes(placedOf.get(pieces)?.part.form ?? '') ? 0.06 : 0.24;
          const tilt = new Matrix4()
            .makeTranslation(centre.x, centre.y - h * sink, centre.z)
            .multiply(new Matrix4().makeRotationFromEuler(new Euler(signed(random) * lean, random() * 0.6, signed(random) * lean)))
            .multiply(new Matrix4().makeTranslation(-centre.x, -centre.y, -centre.z));
          for (const piece of pieces) piece.geometry.applyMatrix4(tilt);
        }
        // (R8: tipped as they sank, pieces in a soup drifted a little apart again: each slides
        // level on the surface toward its nearest neighbour, never touching it.)
        if (idea.base.startsWith('soup:') && food.length > 1) {
          const rim = (pieces: FormPiece[]): [number, number][] => {
            const pts: [number, number][] = [];
            for (const piece of pieces) {
              const pos = piece.geometry.getAttribute('position');
              const step = Math.max(1, Math.floor(pos.count / 600));
              for (let i = 0; i < pos.count; i += step) pts.push([pos.getX(i), pos.getZ(i)]);
            }
            return pts;
          };
          for (let pass = 0; pass < 4; pass++) {
            const rims = food.map(rim);
            eachPiece4: for (const [i, pieces] of food.entries()) {
              yield;
              let best = Infinity;
              let dir: [number, number] = [0, 0];
              for (const [ax, az] of rims[i])
                rims.forEach((other, j) => {
                  if (j === i) return;
                  for (const [bx, bz] of other) {
                    const d = Math.hypot(bx - ax, bz - az);
                    if (d < best) (best = d), (dir = [bx - ax, bz - az]);
                  }
                });
              if (!Number.isFinite(best) || best <= 0.35) continue eachPiece4;
              const k = (best - 0.2) / best;
              for (const piece of pieces) piece.geometry.translate(dir[0] * k, 0, dir[1] * k);
              rims[i] = rim(pieces);
            }
          }
        }
      }
      // R11 (1b): nothing levitates (after the rice and soup sink, so what rests on a sunk piece
      // follows it down). Each piece, bottom layer first, is checked straight down from
      // every cell of its footprint: one leaning over an edge (a rim, a tart's side, a pile of
      // berries) with less than 60% of its sole held, or more than 40% of it off the ware, is moved
      // inward to the nearest spot where it lies held and on the ware (never piled), or else tipped
      // onto the edge; then everything is set straight down onto its support again.
      // (Generated dishes: the catalogue's traced dishes keep their own layout passes below.)
      if (idea.layout && !served && !inSoup) {
        // (Kept only if it leaves the dish as one group, nothing sunk in or piled: else undone.)
        const before = food.map((pieces) => pieces.map((piece) => piece.geometry.clone()));
        const gap0 = cohesion(food).widestGap;
        const s0 = yield* supportSteps(food, groundOnly);
        const deep0 = s0.deepest;
        const sunk0 = s0.depths.filter((d) => d > 0.8).length;
        // (R11 Group 2, A1: in a rice bowl the settle may lay a flat cut half on the hero or shingled on another, up to 2 cm,
        // rather than over the rim; that is not a pile, so it does not undo the pass.)
        const settleTower = (pieces: FormPiece[]) => {
          const p = placedOf.get(pieces);
          if (idea.ware === 'deep' && p && ['slice', 'wheel', 'leaf', 'strip', 'ribbon', 'shaving'].includes(p.part.form)) return liftAbove(pieces, baseUnder(p)) > 2;
          return towers(pieces);
        };
        const tower0 = food.filter(settleTower).length;
        const centre: [number, number] = fit ? fit.at : [0, 0];
        const leafDrop = kind === 'leaves' ? 1.2 : 0.5;
        const offWare = offTheWare(idea.ware, w.floor, w.pieces);
        for (let round = 0; round < 2; round++) {
          eachPiece4: for (const [i, pieces] of food.entries()) {
            yield;
            const p = placedOf.get(pieces);
            // (A pancake is the one planned stack: it stays as stacked.)
            // (R11 Group 2, B2: nor is a crisp leaning on the dish: moved to a clean spot it lay alone on the ware.)
            if (!p || SAUCE_PARTS.has(p.part.ingredient) || p.part.form === 'pancake' || p.part.ingredient === 'tuile') continue;
            // (In a rice bowl the rice holds what is set into it: only a flat cut, a wheel or a slice, is moved.)
            if (idea.ware === 'deep' && !['slice', 'wheel', 'leaf', 'strip', 'ribbon', 'shaving'].includes(p.part.form)) continue;
            const others = food.filter((_, j) => j !== i);
            const under = new Table(groundOnly.height.bind(groundOnly));
            for (const other of others) under.add(other);
            const r0 = restOf(pieces, under, offWare, leafDrop);
            // (R11 Group 2, B2: a fillet on a mash swoosh is pressed into the mash until it is held along
            // its sole, never moved off it: the swoosh's top is domed, so a level fillet touched its crest only.)
            if (p.part.form === 'fillet' && riderOnMash(idea)) {
              for (let k = 0; k < 8 && restOf(pieces, under, offWare, leafDrop).supported < 0.7; k++) for (const piece of pieces) piece.geometry.translate(0, -0.1, 0);
              continue;
            }
            // (A flat cut standing steep, against a bowl's wall or a neighbour, is laid flat again.)
            const flatCut0 = ['slice', 'wheel', 'leaf', 'strip', 'ribbon', 'shaving'].includes(p.part.form);
            const bx = boundsOf(pieces);
            // (R11 Group 2, B2: or tipped more than about 15 degrees, or with its far end up in the air: a
            // teriyaki avocado slice stood diagonally over the rim with its box no taller than the rule allowed.)
            const steep = flatCut0 && p.size !== 'big' && (bx.max.y - bx.min.y > 0.45 * Math.min(bx.max.x - bx.min.x, bx.max.z - bx.min.z) + 0.6 || isTipped(pieces, r0.widest));
            if (steep) {
              const flatter = flattened(pieces);
              pieces.forEach((piece, k) => (piece.geometry = flatter[k].geometry));
            }
            const b0 = boundsOf(pieces);
            if ((globalThis as { DEBUG_REST?: boolean }).DEBUG_REST) console.log('rest', round, p.part.ingredient, p.part.form, r0.gap.toFixed(2), r0.supported.toFixed(2), r0.outside.toFixed(2), 'box', (b0.max.x - b0.min.x).toFixed(1), (b0.max.y - b0.min.y).toFixed(1), (b0.max.z - b0.min.z).toFixed(1), 'at', ((b0.max.x + b0.min.x) / 2).toFixed(1), b0.min.y.toFixed(1), ((b0.max.z + b0.min.z) / 2).toFixed(1));
            // (Over a bowl's rim at all reads as hanging: moved in once an eighth of it is outside.)
            // (R11 Group 2, A1: in a rice bowl nothing may reach over the rim at all: a slice there read as hanging.)
            const rimShare = idea.ware === 'deep' ? 0 : 0.12;
            if (!steep && r0.supported >= 0.6 && r0.outside <= rimShare) continue;
            const [cx, cz] = centreOf(pieces);
            const away = Math.hypot(cx - centre[0], cz - centre[1]);
            const toward = away > 0.05 ? Math.atan2(centre[1] - cz, centre[0] - cx) : 0;
            const tries: [number, number, number][] = [];
            // (R11 Group 2, A1: in a rice bowl, round the hero too: the free rice may lie to its side.)
            const turns = idea.ware === 'deep' ? [0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2, -2] : [0, 0.5, -0.5, 1, -1];
            for (let d = 0.4; d <= 9.6; d += 0.4) for (const turn of turns) tries.push([d, toward + turn, d + Math.abs(turn) * 1.5]);
            tries.sort((a, b) => a[2] - b[2]);
            const allowance = stackAllowance(p);
            // (On a platform dish the platform, a toast or a tart, is what any topping rests on.)
            const restBase = platformDish && p.size !== 'big' ? ((t) => (t.add(heroPieces), t))(baseUnder(p)) : baseUnder(p);
            const lift0 = liftAbove(pieces, restBase);
            // (A flat cut rocks only a little: tipped further it stood on its edge on a leaf bed.)
            const flatCut = ['slice', 'wheel', 'leaf', 'strip', 'ribbon', 'shaving'].includes(p.part.form);
            const tilt = flatCut ? 0.12 : 0.3;
            // (And never further from its neighbours than it was: the dish stays one group.)
            const near0 = nearestPair(pieces, others)?.gap ?? 0;
            // (R12 part 1: the neighbours sampled once for every spot tried, and the cheap checks first; the same answers.)
            const neighbours = nearGrid(others, Math.max(0.45, near0));
            const good = (list: FormPiece[], lift: number) => {
              const r = restOf(list, under, offWare, leafDrop);
              if (!(r.supported >= (lift === Infinity ? 0.45 : 0.6) && r.outside <= rimShare && r.gap <= 0.1)) return false;
              if (!(idea.ware === 'glass' || onPlate(list, w.floor))) return false;
              if (!(liftAbove(list, restBase) <= Math.max(lift, lift0 + 0.05))) return false;
              return neighbours.within(list);
            };
            // Clean spots first (never piled); then, for a flat cut in a rice bowl, a spot overlapping the
            // food a little (a tomato wheel half on the chicken, never hanging over the bowl's rim).
            // (Then a size smaller: a 7 cm tomato wheel that fits nowhere in a bowl is cut from a smaller tomato.)
            const [mx, mz] = centreOf(pieces);
            const my = boundsOf(pieces).min.y;
            const sized = (k: number) => (k === 1 ? pieces : posed(posed(posed(pieces, { at: [-mx, -my, -mz] }), { scale: k }), { at: [mx, my, mz] }));
            for (const [k, lift] of (flatCut && idea.ware === 'deep' ? [[1, allowance], [0.85, allowance], [0.72, allowance], [0.6, allowance], [0.85, 1.4], [0.72, 1.4], [0.72, Infinity]] : [[1, allowance], [0.85, allowance]]) as [number, number][]) {
              const base = sized(k);
              for (const [n, [d, a]] of tries.entries()) {
                if (n % 6 === 0) yield;
                const moved = posed(base, { at: [Math.cos(a) * d, 0, Math.sin(a) * d] });
                // (Sunk as deep as it was: a piece set into the rice stays set into it.)
                // (Only into the ground it lies on, the rice or a sauce, never into another piece.)
                const into = (list: FormPiece[]) => (liftAbove(list, groundOnly) < 0.1 ? posed(list, { at: [0, -Math.min(1, Math.max(0, -r0.gap)), 0] }) : list);
                const level = into(under.rest(moved, { tilt: 0, sink: 0, add: false }));
                if (!good(level, lift)) continue;
                const rocked = into(under.rest(moved, { tilt, sink: 0, add: false }));
                const laid = good(rocked, lift) ? rocked : level;
                pieces.forEach((piece, k) => (piece.geometry = laid[k].geometry));
                continue eachPiece4;
              }
            }
            // Nowhere near: tipped onto the edge where it is.
            const tipped = under.rest(pieces, { tilt: flatCut ? 0.25 : 0.6, sink: 0, add: false });
            const r1 = restOf(tipped, under, offWare, leafDrop);
            if (r1.supported > r0.supported && (idea.ware === 'glass' || onPlate(tipped, w.floor))) pieces.forEach((piece, k) => (piece.geometry = tipped[k].geometry));
          }
          // Then each set straight down onto its support (what it rested on may have moved).
          for (const [i, pieces] of food.entries()) {
            yield;
            if (idea.ware === 'deep' && !['slice', 'wheel', 'leaf', 'strip', 'ribbon', 'shaving'].includes(placedOf.get(pieces)?.part.form ?? '')) continue;
            // (Against the ground and what lies lower than it only: a piece partly under another still
            // comes down, and never into what is under it.)
            const low = boundsOf(pieces).min.y;
            const under = new Table(groundOnly.height.bind(groundOnly));
            const lower = new Table(groundOnly.height.bind(groundOnly));
            for (const [j, other] of food.entries()) {
              if (j === i) continue;
              under.add(other);
              if (boundsOf(other).min.y < low + 0.05) lower.add(other);
            }
            // (Measured cell by cell as the QA measures, at most 0.1 cm into what lies lower.)
            const gap = Math.min(restOf(pieces, under).gap, clearance(pieces, (x, z) => lower.height(x, z)) + 0.1);
            if (gap > 0.02 && gap < 20) for (const piece of pieces) piece.geometry.translate(0, -gap, 0);
            // (Never set down off its ware onto the table: then it stays where it was.)
            if (gap > 0.02 && gap < 20 && idea.ware !== 'glass' && !onPlate(pieces, w.floor)) for (const piece of pieces) piece.geometry.translate(0, gap, 0);
          }
        }
        const gap1 = cohesion(food).widestGap;
        const s1 = yield* supportSteps(food, groundOnly);
        const deep1 = s1.deepest;
        const sunk1 = s1.depths.filter((d) => d > 0.8).length;
        const tower1 = food.filter(settleTower).length;
        // (R11 Group 2, A1: on a platform, a topping moved in onto its tart may leave the cream or the
        // scoop beside it up to a centimetre away; that is not the dish breaking apart.)
        const spread = platformDish && !idea.world ? Math.max(1, gap0) : Math.max(0.45, gap0);
        // (In a rice bowl a cut moved in off the rim may touch the hero, up to 0.4 cm in: a slice laid against it.)
        if (gap1 > spread + 0.02 || deep1 > Math.max(deep0 + 0.02, idea.ware === 'deep' ? 0.4 : 0) || sunk1 > sunk0 || tower1 > tower0)
          food.forEach((pieces, i) => pieces.forEach((piece, k) => (piece.geometry = before[i][k])));
      }
      // (R8: a leaf tucked under another at one end hung over air at the other, 0.3 cm up; the
      // set-down above measured from the leaf over it. Measured as the QA measures, it is set down.)
      // (The catalogue's traced dishes too, now at true size: their cabbage leaves hung over air.)
      // And a piece sunk into another (an apple slice into its toast, one cube into the next) is
      // lifted until it rests on it, the deeper of the two first; then set down again if that
      // left it over air.
      // (The catalogue's own dishes only: a generated dish lays a piece again rather than stack it.)
      // (R11 Group 2, B2: and a stew, whose chunks sank into each other as they sank into the sauce.)
      if ((!idea.layout && !idea.base.startsWith('soup:')) || idea.layout === 'stew-bowl') {
        for (let round = 0; round < 40; round++) {
          yield;
          const { depths } = yield* supportSteps(food, groundOnly);
          // One at a time, the deepest, highest first: lifting both of a pair kept them inside each other.
          let i = -1;
          food.forEach((pieces, k) => {
            if (depths[k] > 0.8 && (i < 0 || depths[k] > depths[i] + 0.05 || (Math.abs(depths[k] - depths[i]) <= 0.05 && boundsOf(pieces).max.y > boundsOf(food[i]).max.y))) i = k;
          });
          if (i < 0) break;
          for (const piece of food[i]) piece.geometry.translate(0, depths[i] - 0.12, 0);
        }
      }
      // Set down, lowest first, a few rounds (a leaf on a leaf moves when the one under it does).
      for (let round = 0; round < 16; round++) {
        yield;
        const { gaps } = yield* supportSteps(food, groundOnly);
        const order = food.map((_, i) => i).filter((i) => gaps[i] > 0.08 && gaps[i] < 30).sort((a, b) => boundsOf(food[a]).min.y - boundsOf(food[b]).min.y);
        if (!order.length) break;
        const i = order[0];
        for (const piece of food[i]) piece.geometry.translate(0, -(gaps[i] - 0.03), 0);
      }
      // (R10 Group 3: a piece still more than a centimetre into another, a cheese crumble on a
      // hasselback potato's shoulder, is slid clear of it in small steps and set down again.)
      if (!idea.layout && !idea.base.startsWith('soup:'))
        {
          // (Each slide is undone if it leaves the piece standing apart from the food: an overlap a
          // little over the limit reads better than a crumb alone on the board.)
          const moved = new Map<number, Vector3>();
          const done = new Set<number>();
          const shift = (i: number, by: Vector3) => {
            for (const piece of food[i]) piece.geometry.translate(by.x, by.y, by.z);
            moved.set(i, (moved.get(i) ?? new Vector3()).add(by));
          };
          for (let round = 0; round < 24; round++) {
            yield;
            const { depths } = yield* supportSteps(food, groundOnly);
            const i = depths.findIndex((d, k) => d > 1 && !done.has(k));
            if (i < 0) break;
            const before = boundsOf(food[i]).getCenter(new Vector3());
            if (!slideOut(food, i, depths[i], true)) break;
            const after = boundsOf(food[i]).getCenter(new Vector3());
            moved.set(i, (moved.get(i) ?? new Vector3()).add(after.clone().sub(before)));
            // Then set down where it now is (off a shoulder it rests on the plate or the sauce).
            for (let k = 0; k < 4; k++) {
              const { gaps } = yield* supportSteps(food, groundOnly);
              if (!(gaps[i] > 0.15 && gaps[i] < 8)) break;
              shift(i, new Vector3(0, -(gaps[i] - 0.03), 0));
            }
            // (Apart, or fallen off what it lay on, a toast or a potato, down to the board: undone.)
            const near = nearestPair(food[i], food.filter((_, k) => k !== i));
            if (!near || near.gap > 0.45 || moved.get(i)!.y < -1) {
              shift(i, moved.get(i)!.clone().negate());
              done.add(i);
            }
          }
          // A piece left standing apart (more than about half a centimetre from all the food) moves
          // toward its nearest neighbour, as the placement's spacing rule does, while it still rests
          // on the ground it lay on and sinks no more than a centimetre into anything.
          for (let i = 0; i < food.length; i++) {
            const others = food.filter((_, k) => k !== i);
            const near = nearestPair(food[i], others);
            if (!near || near.gap <= 0.45) continue;
            const k = (near.gap - 0.3) / near.gap;
            for (const share of [1, 0.75, 0.5]) {
              const by = new Vector3(near.dx * k * share, 0, near.dz * k * share);
              for (const piece of food[i]) piece.geometry.translate(by.x, 0, by.z);
              yield;
              const { depths, gaps } = yield* supportSteps(food, groundOnly);
              if (depths[i] <= 1 && gaps[i] <= 0.2) break;
              for (const piece of food[i]) piece.geometry.translate(-by.x, 0, -by.z);
            }
          }
        }
      // R11 Group 2 (B2): no flat cut rises on a tilt with its far end in the air (a teriyaki avocado
      // slice stood diagonally over the bowl's rim): one tipped is laid flat about its middle and set
      // down on what lies under it (traced dishes too).
      let laidFlat = 0;
      if (!served)
        for (const [i, pieces] of food.entries()) {
          const p = placedOf.get(pieces);
          if (!p || !FLAT_FORMS.includes(p.part.form) || isComponent(p.part.ingredient) || p.part.ingredient === 'herb') continue;
          yield;
          const low = boundsOf(pieces).min.y;
          const under = new Table(groundOnly.height.bind(groundOnly));
          const lower = new Table(groundOnly.height.bind(groundOnly));
          for (const [j, other] of food.entries()) {
            if (j === i) continue;
            under.add(other);
            if (boundsOf(other).min.y < low + 0.05) lower.add(other);
          }
          if (!isTipped(pieces, restOf(pieces, under, offTheWare(idea.ware, w.floor, w.pieces)).widest)) continue;
          const flat = flattened(pieces);
          const dy = -clearance(flat, (x, z) => lower.height(x, z)) - 0.05;
          const laid = posed(flat, { at: [0, dy, 0] });
          if (idea.ware !== 'glass' && !onPlate(laid, w.floor)) continue;
          pieces.forEach((piece, k) => (piece.geometry = laid[k].geometry));
          laidFlat++;
        }
      // (What rested on a piece laid flat is set down onto it again: never left over air.)
      for (let pass = 0; laidFlat && pass < 3; pass++) {
        const { gaps } = yield* supportSteps(food, groundOnly);
        let moved = false;
        gaps.forEach((g, i) => {
          if (!(g > 0.08 && g < 5)) return;
          for (const piece of food[i]) piece.geometry.translate(0, -(g - 0.02), 0);
          moved = true;
        });
        if (!moved) break;
      }
      // R12 2f, the hidden settle (the user, 3 Dec: "phy settle as long as it doesnt affect performance"):
      // the layout has placed every piece; each still floating (more than 0.2 cm over what is under it,
      // measured as the QA measures) is lowered straight down, once, lower layers first, until its lowest
      // point touches the highest surface under its footprint. Never moved in x or z, never turned, never
      // sunk into what is under it; a piece with one end already touching is left. It runs inside the
      // sliced build, before the reveal, so nobody sees it. No physics engine.
      const settleStart = performance.now();
      const settle = yield* supportSteps(food, groundOnly);
      const floatingBefore = settle.floating;
      let settled = 0;
      let settleShift = 0;
      if (floatingBefore) {
        const lowest = food.map((pieces) => boundsOf(pieces).min.y);
        const order = food.map((_, i) => i).filter((i) => settle.gaps[i] > 0.2 && settle.gaps[i] < 30).sort((a, b) => lowest[a] - lowest[b]);
        for (const i of order) {
          const was = boundsOf(food[i]);
          for (const piece of food[i]) piece.geometry.translate(0, -(settle.gaps[i] - 0.03), 0);
          const now = boundsOf(food[i]);
          settleShift = Math.max(settleShift, Math.abs(now.min.x - was.min.x), Math.abs(now.min.z - was.min.z), Math.abs(now.max.x - was.max.x), Math.abs(now.max.z - was.max.z));
          settled++;
        }
      }
      SETTLE_STATS.ms += performance.now() - settleStart;
      SETTLE_STATS.dishes++;
      // R12, the resting system: each separate piece (each island of a mesh) rests under gravity, over
      // its centre of mass, inside its bowl (never through the wall at any height) and on its plate.
      // A short fixed pass on the shapes as laid, inside the sliced build, before the reveal. No physics engine.
      yield;
      const soupy = idea.base.startsWith('soup:');
      const rules = food.map((pieces) => {
          const p = placedOf.get(pieces);
          const form = p?.part.form ?? '';
          const flat = FLAT_FORMS.includes(form);
          return { move: !!p && !served && idea.ware !== 'glass' && !SAUCE_PARTS.has(p.part.ingredient), turn: !soupy && form !== 'pancake', flat, soup: soupy, whole: !p || BUILT_FORMS.includes(form) || isComponent(p.part.ingredient) };
        });
      // (Follow-up 2: a round plate's edge, past which is the table: the ware's own floor keeps its rim's
      // height out there, so a fry lying past the rim read as resting on the plate.)
      const plate = idea.ware === 'plate' ? w.pieces.filter((piece) => piece.role === 'plate') : [];
      const restAt = centreOf(w.pieces) as [number, number];
      const edge = plate.length ? ((b) => Math.max(b.max.x - b.min.x, b.max.z - b.min.z) / 2)(boundsOf(plate)) : undefined;
      const restGround = ((t) => (t.add(groundList.filter((piece) => !piece.role.startsWith('riceFleck'))), t.height.bind(t)))(new Table(w.floor));
      const basePieces = groundList.filter((piece) => piece.role === 'bed' || piece.role.startsWith('bake'));
      const restBase = basePieces.length ? ((t) => (t.add(basePieces), t))(new Table(w.floor)) : undefined;
      const restWorld = {
          ground: edge ? (x: number, z: number) => (Math.hypot(x - restAt[0], z - restAt[1]) > edge ? 0 : restGround(x, z)) : restGround,
          soft: idea.ware === 'deep' ? 0.35 : 0,
          // (A bed of leaves gives: a chunky piece nestles into it.)
          springy: idea.base.startsWith('leaves:') && idea.ware !== 'bowl' && idea.ware !== 'deep' ? 1 : 0,
          bowl: idea.ware === 'bowl' || idea.ware === 'deep' ? bowlWall(w.pieces.filter((piece) => piece.role === 'bowl' || piece.role === 'plate')) : undefined,
          ware: idea.ware === 'bowl' || idea.ware === 'deep' || idea.ware === 'glass' ? undefined : { floor: w.floor, at: restAt, edge },
          // (The dish's own base in the ground, a bed of leaves or a bake: a piece planned on it stays on it.)
          base: restBase ? (x: number, z: number) => restBase.height(x, z) > w.floor(x, z) + 0.05 : undefined,
        };
      const restLabel = (i: number) => `${placedOf.get(food[i])?.part.ingredient ?? food[i][0]?.role}:${placedOf.get(food[i])?.part.form ?? ''}`;
      const rested = restFood(food, rules, restWorld, restLabel);
      if (rested.moved) {
        // (Then, as the hidden settle measures: a piece left over air by what moved under it, a crumb on a
        // cube that was set down, comes straight down onto it.)
        const checkStart = performance.now();
        let lowered = 0;
        // (A few rounds, lowest first: what rests on a piece set down follows it.)
        for (let round = 0; round < 3; round++) {
          const now = yield* supportSteps(food, groundOnly);
          const lowest = food.map((pieces) => boundsOf(pieces).min.y);
          const order = food.map((_, k) => k).filter((k) => now.gaps[k] > 0.1 && now.gaps[k] < 30).sort((a, b) => lowest[a] - lowest[b]);
          if (!order.length) break;
          for (const i of order) for (const piece of food[i]) piece.geometry.translate(0, -(now.gaps[i] - 0.03), 0);
          lowered += order.length;
        }
        RESTING_STATS.ms += performance.now() - checkStart;
        // (The QA measures again what it set down; the kitchen does not measure.)
        if (lowered && rested.after) rested.after = restMeasure(food, rules, restWorld, restLabel, rested.bases);
      }
      // (Then the crisp and the scoop, and whatever lay on them comes down after.)
      if (!served && !soupy && idea.ware !== 'glass') {
        yield;
        const off = offTheWare(idea.ware, w.floor, w.pieces);
        if (yield* seatLast(food, (pieces) => placedOf.get(pieces)?.part.ingredient ?? '', groundOnly.height.bind(groundOnly), (x, z) => !off?.(x, z), idea.ware !== 'bowl' && idea.ware !== 'deep')) {
          const now = yield* supportSteps(food, groundOnly);
          for (let k = 0; k < food.length; k++) if (now.gaps[k] > 0.1 && now.gaps[k] < 30) for (const piece of food[k]) piece.geometry.translate(0, -(now.gaps[k] - 0.03), 0);
          // (Where each was first planned no longer counts.)
          if (rested.after) rested.after = restMeasure(food, rules, restWorld, restLabel);
        }
      }
      yield;
      const height = food.reduce((most, pieces) => {
        const b = boundsOf(pieces);
        return Math.max(most, b.max.y - w.floor((b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2));
      }, 0);
      const outside = idea.ware === 'glass' ? 0 : food.filter((f) => !onPlate(f, w.floor)).length;
      // R11 (1b, 1a): how each piece rests, and whether any sauce lies over food.
      const rests = food.map((f, i) => ({ f, i, label: `${placedOf.get(f)?.part.ingredient ?? f[0]?.role}:${placedOf.get(f)?.part.form ?? ''}`, r: restOf(f, ((t) => (food.forEach((g, j) => j !== i && t.add(g)), t))(new Table(groundOnly.height.bind(groundOnly))), offTheWare(idea.ware, w.floor, w.pieces), kind === 'leaves' ? 1.2 : 0.5) }));
      const restChecked = served ? [] : rests;
      const support = yield* supportSteps(food, groundOnly);
      // R11 Group 2 (B1): the loose cut pieces: a table ingredient's cut lying straight on the ware or
      // its sauce (not in rice, a soup or leaves, not on the hero or a platform), the hero's first piece aside.
      const ckind = idea.construction?.kind;
      let heroSeen = false;
      const loosePieces = !ckind || served || HOLDING.includes(ckind) ? [] : food.flatMap((f) => {
        const p = placedOf.get(f);
        if (!p || isComponent(p.part.ingredient) || SAUCE_PARTS.has(p.part.ingredient) || ['herb', 'whip', 'tart', 'puree', 'quenelle'].includes(p.part.ingredient) || BUILT_FORMS.includes(p.part.form)) return [];
        if (p.size === 'big' && !heroSeen) return ((heroSeen = true), []);
        return liftAbove(f, groundOnly) < 0.15 ? [`${p.part.ingredient}:${p.part.form}`] : [];
      });
      // R11 Group 2 (B2): a crisp lying alone on the ware (not on or against the food) counts as loose.
      const crispAlone = served ? [] : food.filter((f) => placedOf.get(f)?.part.ingredient === 'tuile' && liftAbove(f, groundOnly) < 0.15 && (nearestPair(f, food.filter((g) => g !== f && !SAUCE_PARTS.has(placedOf.get(g)?.part.ingredient ?? '')))?.gap ?? 9) > 0.3).map((f) => `tuile:${placedOf.get(f)!.part.form}`);
      loosePieces.push(...crispAlone);
      LAST_QA.set(idea.id, {
        assets: RESTING.measure ? food.flatMap((f, i) => (f[0]?.asset ? [assetRest(f, restLabel(i), support.gaps[i], support.depths[i], groundOnly, food.flatMap((g, j) => (j === i ? [] : [{ pieces: g, part: restLabel(j) }])))] : [])) : undefined,
        restBefore: rested.before,
        rest: rested.after,
        restSideways: rested.sideways,
        offToast: TRACES[idea.id] && heroForm === 'toast' ? food.filter((f) => (placedOf.get(f)?.layer ?? 0) > 0 && liftAbove(f, groundOnly) < 0.5).map((f) => `${placedOf.get(f)!.part.ingredient}:${placedOf.get(f)!.part.form}`) : [],
        floatingBefore,
        settled,
        settleShift,
        loosePieces,
        crispAlone,
        crisps: food.filter((f) => placedOf.get(f)?.part.ingredient === 'tuile').length,
        hovering: served ? [] : rests.filter(({ i }) => support.gaps[i] > 0.1).map(({ label, i }) => `${label} ${support.gaps[i].toFixed(2)}`),
        tipped: restChecked.filter(({ f, r }) => {
          const p = placedOf.get(f);
          return !!p && FLAT_FORMS.includes(p.part.form) && !isComponent(p.part.ingredient) && p.part.ingredient !== 'herb' && isTipped(f, r.widest);
        }).map(({ f, label, r }) => `${label} ${Math.round((tiltOf(f) * 180) / Math.PI)} deg, ${r.widest.toFixed(1)} cm air`),
        unsupported: restChecked.filter(({ r }) => r.supported < 0.6).map(({ label, r }) => `${label} ${Math.round(r.supported * 100)}%`),
        overhanging: restChecked.filter(({ r }) => r.outside > 0.4).map(({ label, r }) => `${label} ${Math.round(r.outside * 100)}%`),
        sauceOnFood: food.filter((f) => SAUCE_PARTS.has(placedOf.get(f)?.part.ingredient ?? '') && sauceOverFood(f, food.filter((g) => g !== f && !SAUCE_PARTS.has(placedOf.get(g)?.part.ingredient ?? '')))).map((f) => `${placedOf.get(f)!.part.ingredient}`),
        outside,
        // Fruit by a glass touches the glass: the glass is its neighbour.
        ...cohesion(food, served ? [served.pieces.filter((piece) => piece.role === 'glass')] : []),
        ...(({ floating, deepest }) => ({ floating, deepest }))(support),
        lost,
        // A piece loose on the table (R7): a component by a drink, off the glass (only the planned
        // side pieces of table ingredients may stand beside it).
        loose: served ? food.filter((f) => {
          const part = placedOf.get(f)?.part;
          // (R8: only produce or leaves may stand by a glass; a bread cube there is loose. Before, every table
          // ingredient counted as a planned side piece, so the check never saw it.)
          if (!part || (!isComponent(part.ingredient) && ['produce', 'leafy'].includes(TRAITS[part.ingredient]?.category ?? ''))) return false;
          const b = boundsOf(f);
          return Math.hypot((b.min.x + b.max.x) / 2 - baseAt[0], (b.min.z + b.max.z) / 2 - baseAt[1]) > served!.rim.r + 0.3;
        }).length : 0,
        ...(idea.layout ? { offCentre: offCentre(food, heroFood), towering: food.filter(towers).length, maxFoodHeight: height } : {}),
        served: [...new Set([...food.map((f) => placedOf.get(f)?.part.ingredient), ...rimServed, ...floatedIds])].filter((id): id is string => !!id),
        counts: food.reduce<Record<string, number>>((all, f) => {
          const part = placedOf.get(f)?.part;
          if (part) all[`${part.ingredient}:${part.form}`] = (all[`${part.ingredient}:${part.form}`] ?? 0) + 1;
          return all;
        }, Object.fromEntries(rimParts.map((k) => [k, rimParts.filter((o) => o === k).length]))),
      });
    }

    // A fresh map of every surface, after the gaps were closed and pieces settled: garnish set on the
    // old heights hovered where a piece had moved away (R4). Each bit rests on the lowest point under
    // its footprint, so it touches, never floats.
    // (R12, the resting system: measured again from the shapes where they now lie. The placement's map
    // kept every piece's first height, so a bit fell on a slice's old top and hung over it once the
    // slice was set down into the rice.)
    const surfaceStart = performance.now();
    const surface = idea.ware === 'glass' ? table : ((t) => (t.add(parts.filter((piece) => !['plate', 'board', 'bowl', 'glassGlint', 'ice'].includes(piece.role))), t))(new Table(w.floor));
    RESTING_STATS.ms += performance.now() - surfaceStart;
    const restAt = (x: number, z: number, r = 0.3) => Math.min(...[[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].map(([dx, dz]) => surface.height(x + dx, z + dz))) - 0.03;
    let garnishHover = 0;
    const placeOn = (made: FormPiece[], x: number, z: number, options: { scale?: number; turn?: number } = {}) => {
      const at = posed(made, { ...options, at: [x, 0, z] });
      // Its lowest point onto the surface under it.
      const bottom = boundsOf(at).min.y;
      const y = restAt(x, z) - bottom;
      const out = posed(at, { at: [0, y, 0] });
      if (bottom + y > surface.height(x, z) + 0.1) garnishHover++;
      if ((globalThis as { DEBUG_TOWER?: boolean }).DEBUG_TOWER && bottom + y > surface.height(x, z) + 0.1) console.log('hover', made[0]?.role, x.toFixed(1), z.toFixed(1), (bottom + y - surface.height(x, z)).toFixed(2));
      parts.push(...out);
      if (RESTING.measure && made[0]?.asset) LAST_QA.get(idea.id)?.assets?.push(assetRest(out, made[0].role, bottom + y - (restAt(x, z) + 0.03), 0, surface, []));
    };

    // (With the Blender assets on, one kind of herb for the whole dish; undefined off, and the coded leaf.)
    const herbKind = dishHerb(seed, !!idea.sweet);
    // Herbs last, over everything (never round a glass: they lay on the table as stray dots).
    for (const [x, z] of idea.ware === 'glass' ? [] : composed.herbs) placeOn(foodHerb(herbKind, random) ?? [herbLeaf(random)], x, z);

    // The garnish layer, the last step of every dish (the user, 2026-11-25: "approach dishes in
    // terms of layers ... sprinkle some bits of yellow, golden and white shavings as garnish, then
    // some herb garnish", so it "feels like food, not just 2-3 big elements"). Bits fall over and
    // round the food, never out on the bare rim.
    if (idea.ware !== 'glass') {
      const skip = new Set(['pool', 'bed', 'rice', 'herb', 'plate', 'board', 'bowl']);
      const boxes = parts.filter((p) => !skip.has(p.role)).map((p) => {
        p.geometry.computeBoundingBox();
        return p.geometry.boundingBox!.clone();
      });
      const inside = (x: number, z: number) =>
        fit ? onTheWare([x, z], 0, 0) : idea.ware === 'board' ? Math.abs(x) < 13.5 && Math.abs(z) < 9.5 : Math.hypot(x, z) < (idea.ware === 'deep' ? 4.8 * RICE_BOWL_SCALE : idea.ware === 'round' ? 12.5 : 10.5);
      // Over food or its sauce: a bounding box round a thin skewer or a round pancake covers bare
      // plate too, so a spot is kept only where something lies under it (any spot, if none is found).
      const { kind: poolKind, at: poolCentre, r: poolRadius } = composed.base;
      const onSomething = (x: number, z: number) =>
        idea.ware === 'deep' || surface.height(x, z) > groundOnly.height(x, z) + 0.05 || (['pool', 'soup', 'leaves', 'mash'].includes(poolKind) && Math.hypot(x - poolCentre[0], z - poolCentre[1]) < poolRadius * 0.92);
      const pick = (): [number, number] | null => {
        let fallback: [number, number] | null = null;
        for (let tries = 0; tries < 40 && boxes.length; tries++) {
          const b = boxes[Math.floor(random() * boxes.length)];
          const x = b.min.x - 1 + random() * (b.max.x - b.min.x + 2);
          const z = b.min.z - 1 + random() * (b.max.z - b.min.z + 2);
          if (!inside(x, z)) continue;
          if (onSomething(x, z)) return [x, z];
          fallback ??= [x, z];
        }
        return fallback;
      };
      // A bare spot on the ware just beside the food, for a spoonful set apart (R12 part 2c).
      const besideFood = (): [number, number] | null => {
        const all = new Box3();
        boxes.forEach((b) => all.union(b));
        if (all.isEmpty()) return null;
        const cx = (all.min.x + all.max.x) / 2, cz = (all.min.z + all.max.z) / 2;
        const bare = (x: number, z: number) => inside(x, z) && [[0, 0], [1.1, 0], [-1.1, 0], [0, 1.1], [0, -1.1]].every(([dx, dz]) => inside(x + dx, z + dz) && surface.height(x + dx, z + dz) <= groundOnly.height(x + dx, z + dz) + 0.05);
        const turn0 = random() * Math.PI * 2;
        for (let reach = 0.5; reach < 14; reach += 0.5)
          for (let k = 0; k < 16; k++) {
            const a = turn0 + (k / 16) * Math.PI * 2;
            const x = cx + Math.cos(a) * reach, z = cz + Math.sin(a) * reach;
            if (bare(x, z)) return [x, z];
          }
        return null;
      };
      // Puddings and sweet plates take a light dusting of buttery crumbs, not the savoury layer
      // (the layout's `savoryGarnish`).
      // A sweet dish never takes the savoury layer, nor herbs (Group 1).
      const savoury = (layoutById(idea.layout)?.savoryGarnish ?? true) && !idea.sweet;
      const kinds = savoury ? ['shaving_gold', 'shaving_yellow', 'shaving_white'] : ['shaving_gold', 'shaving_white'];
      const count = savoury ? 40 + Math.floor(random() * 12) : 10 + Math.floor(random() * 4);
      // How much of the garnish lands over food or its pool (a check for generated dishes).
      const { kind: baseKind, at: poolAt, r: poolR } = composed.base;
      let onFood = 0;
      let dropped = 0;
      const count1 = (x: number, z: number) => {
        dropped++;
        const overPool = ['pool', 'soup', 'leaves', 'mash'].includes(baseKind) && Math.hypot(x - poolAt[0], z - poolAt[1]) < poolR;
        if (overPool || surface.height(x, z) > groundOnly.height(x, z) + 0.05 || idea.ware === 'deep') onFood++;
      };
      for (let i = 0; i < count; i++) {
        const at = pick();
        if (!at) break;
        count1(at[0], at[1]);
        placeOn([shaving(kinds[i % kinds.length], random)], at[0], at[1], { turn: random() * Math.PI * 2 });
      }
      // (R8: a dish its looks note finishes with chives, a Vichyssoise, gets snipped chives instead.)
      const chives = !!idea.world && /chive/.test(WORLD_DISHES.find((d) => d.id === idea.world!.id)?.looks?.finish ?? '');
      // Chopped herbs, big enough to read as herbs from the starting view (about 1 cm).
      for (let i = 0; i < (savoury ? 18 : idea.sweet ? 0 : 5); i++) {
        const at = pick();
        if (!at) break;
        count1(at[0], at[1]);
        // (A modelled chive piece is six batons in one, so a third as many.)
        if (chives && foodAssetsOn() && i % 3) continue;
        const herb = foodHerb(chives ? 'chive' : herbKind, random);
        placeOn(herb ?? [chives ? chive(random) : herbLeaf(random)], at[0], at[1], chives ? { turn: random() * Math.PI * 2 } : { scale: 1.9, turn: random() * Math.PI * 2 });
      }
      // The library's garnish (the fix list, P1): oil dots and gel beads on the sauce and round the
      // food, microherbs over it.
      for (const c of idea.components ?? []) {
        if (!GARNISH_KINDS.includes(c.kind)) continue;
        // (R12 part 2c: a jam made from a table ingredient, sweet pepper jam on pancakes, is a small
        // spoonful of glossy beads on the ware beside the food, where it shows: never scattered under the fruit.)
        if (c.kind === 'gel' && c.from) {
          const spot = besideFood();
          if (spot) {
            for (let i = 0; i < Math.max(5, c.count); i++) {
              const a = i === 0 ? 0 : ((i - 1) / Math.max(1, Math.max(5, c.count) - 1)) * Math.PI * 2;
              const d = i === 0 ? 0 : 0.75 + random() * 0.2;
              const bead = posed(foodGarnish('bead', c.role, random) ?? [dot('gel', c.role, random)], { scale: 1.35 });
              placeOn(bead, spot[0] + Math.cos(a) * d, spot[1] + Math.sin(a) * d, { turn: random() * Math.PI * 2 });
            }
            continue;
          }
        }
        for (let i = 0; i < c.count; i++) {
          const at = pick();
          if (!at) break;
          count1(at[0], at[1]);
          const made = foodGarnish(c.kind, c.role, random) ?? (c.kind === 'microherb' ? microherb(c.role, random) : c.kind === 'ring' ? [garnishRing(c.role, random)] : [dot(c.kind as 'oil-dot' | 'gel', c.role, random)]);
          placeOn(made, at[0], at[1], { turn: random() * Math.PI * 2 });
        }
      }
      const qa = LAST_QA.get(idea.id);
      if (qa && idea.layout && dropped) qa.garnishOnFood = onFood / dropped;
      // Garnish over air counts as floating (R4).
      if (qa) qa.floating += garnishHover;
    }

    // The hero's role first in the finished list (it takes the entry's skin and main highlight).
    const looks = dishLooks(idea);
    const order = new Map(looks.map((l, i) => [l.role, i]));
    // Plates and bowls: a soft contact shadow tight under the ware (R7: no hard, offset disc). Only
    // the ware's lowest centimetre casts; what sits in a bowl casts nothing through it onto the table.
    if (foodAssetsOn() && idea.world?.id === 'strawberry-pancakes') repour(parts, w.floor);
    if (foodAssetsOn() && idea.ware === 'glass') {
      const wall = late.find((p) => p.role === 'glass');
      if (wall && served) {
        const b = boundsOf([wall]);
        const light = assetVariants('glass-paint')?.get(GLASS_LIGHT[served.kind])?.meshes.filter((m) => isGlassPaint(m.name)) ?? [];
        late.splice(0, late.length, ...crystalDrink(late, light.map((m) => ({ role: m.name, geometry: m.geometry.clone().translate((b.min.x + b.max.x) / 2, 0, (b.min.z + b.max.z) / 2) }))));
      }
    }
    const inBowl = idea.ware === 'bowl' || idea.ware === 'deep';
    const finished = [...parts, ...late].map((p) => (inBowl && !['plate', 'bowl'].includes(p.role) ? { ...p, noShadow: true } : p));
    const all = finished.filter((p) => order.has(p.role));
    all.sort((a, b) => (order.get(a.role) ?? 99) - (order.get(b.role) ?? 99));
    // (R8, for the painter: how big a typical piece of food is against the whole dish, so its
    // strokes can follow the food's size on screen.)
    PIECE_SHARE.set(idea.id, pieceShare(all));
    return plate(all);
  };
}

/** The Blender light for each drink's glass (assets-src/glass-paint.py). */
const GLASS_LIGHT: Record<Glass['kind'], string> = { highball: 'v01', rocks: 'v02', coupe: 'v03', wine: 'v04', 'nick-and-nora': 'v05' };

/**
 * Strawberry pancakes with the Blender assets on (the user kept this dish as it was but for two things):
 * the syrup follows the stack, over its edge and down in soft runs, and the cream sits beside the
 * stack, never on its corner. Everything else stays exactly where it was.
 */
function repour(parts: FormPiece[], floor: (x: number, z: number) => number): void {
  const stack = parts.filter((p) => /pancake/i.test(p.role));
  if (!stack.length) return;
  const box = new Box3();
  for (const p of stack) (p.geometry.computeBoundingBox(), box.union(p.geometry.boundingBox!));
  const top = new Table(floor, 0.12);
  top.add(stack);
  const shell = assetVariants('sauce-pour')?.get('v03')?.meshes[0].geometry;
  const at: [number, number] = [(box.min.x + box.max.x) / 2, (box.min.z + box.max.z) / 2];
  const geometry = withFrame(shell ? pourOver(top, { shell, rim: POUR_FORMS.stack.rim, at }) : drape(top, { at, reach: tongues(3.5, 5.0, 8, 3.7), t: 0.15 }), true);
  for (let i = parts.length - 1; i >= 0; i--) if (parts[i].role === 'syrup') parts.splice(i, 1);
  parts.push({ role: 'syrup', geometry });
  const cream = parts.filter((p) => p.role === 'comp_whip_cream');
  if (!cream.length) return;
  const c = new Box3();
  for (const p of cream) (p.geometry.computeBoundingBox(), c.union(p.geometry.boundingBox!));
  // (In front of the stack and to its right, touching the plate.)
  const r = (box.max.x - box.min.x) / 2 + (c.max.x - c.min.x) / 2 + 0.15;
  const [x, z] = [(box.min.x + box.max.x) / 2 + r * Math.cos(0.85), (box.min.z + box.max.z) / 2 + r * Math.sin(0.85)];
  for (const p of cream) p.geometry.translate(x - (c.min.x + c.max.x) / 2, floor(x, z) + 0.02 - c.min.y, z - (c.min.z + c.max.z) / 2);
}

/** R12 2f: the hidden settle's CPU time (ms) over the dishes built, for the performance check. */
export const SETTLE_STATS = { ms: 0, dishes: 0 };

/** A dish's typical food piece (its longest side, the median) against the dish's own width (R8). */
export const PIECE_SHARE = new Map<string, number>();

const NOT_FOOD = /^(plate|bowl|board|pool|rice|riceFleck|herb|shaving|comp_|glass|drink|ice|skewer)/;
function pieceShare(parts: FormPiece[]): number {
  const all = new Box3();
  const sizes: number[] = [];
  for (const p of parts) {
    p.geometry.computeBoundingBox();
    const b = p.geometry.boundingBox!;
    all.union(b);
    if (!NOT_FOOD.test(p.role)) sizes.push(Math.max(b.max.x - b.min.x, b.max.z - b.min.z, b.max.y - b.min.y));
  }
  if (!sizes.length || all.isEmpty()) return 0.3;
  sizes.sort((a, b) => a - b);
  const width = Math.max(all.max.x - all.min.x, all.max.z - all.min.z, 1e-3);
  return Math.min(1, sizes[Math.floor(sizes.length / 2)] / width);
}

/** The room a dish opens in: chosen for its hero's colour, from the soft rooms. */
const ROOM: Record<string, string> = {
  salmon: 'lavender', steak: 'seafoam', cabbage: 'iris', potato: 'iris', pear: 'lavender', chicken: 'seafoam', eggs: 'mist',
  apple: 'seafoam', baguette: 'mist', watermelon: 'celadon', strawberry: 'celadon', broccoli: 'thistle', peach: 'mist',
  milk: 'iris', blueberries: 'apricot', orange: 'lavender', pepper: 'seafoam', rice: 'rosewater', tomato: 'celadon',
  avocado: 'thistle', cheese: 'iris', mushroom: 'mist', lemon: 'iris', lime: 'thistle', grapes: 'spruce', spinach: 'thistle',
  onion: 'celadon', garlic: 'lavender', romaine: 'thistle', butter: 'iris', strawberries: 'celadon',
};

/**
 * The pantry's watercolour, not realistic texture (the user, 2026-11-22: "it should feel like a
 * vibrant, washed watercolour painting. sometimes adding too realistic textures doesnt make it look
 * like a painting"): every skin painted at a lighter touch, so the family's warm light and cool,
 * coloured shadow bands carry the form, as on the apple and the orange. Plates keep their own.
 */
const PAINT_TOUCH = 0.45;
function painterly(skin: Look): Look {
  if (skin.kind === 'ceramic' || skin.kind === 'none') return skin;
  return { ...skin, amount: skin.amount * PAINT_TOUCH, seared: skin.seared ? skin.seared * 0.7 : skin.seared };
}

/** A catalogue idea's looks, each role in its reference's sampled colour where that agrees. */
export function catalogLooks(idea: DishIdea): RoleLook[] {
  const sampled = refFamilies(idea.id);
  // Colours the user set by hand stay their own (the steak's saturated pink, golden fries and chips).
  const KEEP_OWN = new Set<FamilyId>(['rare', 'fries', 'garlic-chip']);
  const agrees = (own: FamilyId, ref: FamilyId) => {
    const a = hexToOklch(FAMILIES[own].colours.base);
    const b = hexToOklch(FAMILIES[ref].colours.base);
    if (a.c < 0.05 || b.c < 0.05) return Math.abs(a.l - b.l) < 0.25;
    const gap = Math.abs(((((a.h - b.h) % 360) + 540) % 360) - 180);
    return gap < 50;
  };
  return dishLooks(idea).map((l) => (sampled[l.role] && (l.role === 'pool' ? !!TRACES[idea.id]?.base : l.role === 'plate' || (!KEEP_OWN.has(l.family) && agrees(l.family, sampled[l.role]))) ? { ...l, family: sampled[l.role] } : l));
}

/** A catalogue idea as a dish for the review and the kitchen. */
export function composedDish(idea: DishIdea): Dish {
  // A traced dish takes its colours and its room from its reference.
  // A sample is kept only when it agrees with the ingredient's own colour: a small piece's sample
  // can catch what lies under it (blueberries on a pancake read pancake-brown).
  const looks = catalogLooks(idea);
  const [hero, ...rest] = looks;
  const partSkins: Record<string, Look> = {};
  for (const l of rest) if (l.skin) partSkins[l.role] = painterly(l.skin);
  const heroIngredient = readPart(idea.big).ingredient;
  const steps = composedSteps(idea);
  let built: { seed: number; pieces: FormPiece[] } | null = null;
  const dishEntry: Dish['entry'] = {
    spec: {
      id: `dish-${idea.id}`,
      name: idea.title,
      archetype: 'contained',
      family: hero.family as FamilyId,
      layout: 'solo',
      show: idea.description,
      forms: ['whole'],
      scale: 'M',
      size_cm: [27, 8, 27],
      parts: looks.map((l) => `${l.role}@${l.family}`),
      light_case: 'pale',
      notes: `Composed dish (batch 2, 2026-11-19) from the catalogue (src/dishes/catalog.ts): planned in 2D, built by the composer.`,
    },
    form: (options) => {
      // Built ahead (prebuild, below): handed over once, as it is.
      const out = built && built.seed === options.seed ? built.pieces : drain(steps(options.seed, Infinity));
      built = null;
      dishEntry.pieceShare = PIECE_SHARE.get(idea.id);
      return out;
    },
    turn: 0,
    skin: painterly((hero.skin ?? { kind: 'none', size_mm: 1, amount: 0 }) as Look),
    partSkins,
    matte: true,
    glossy: looks.filter((l) => l.glossy).map((l) => l.role),
    noShine: foodAssetsOn(),
    rimGlints: false,
    // Full coloured shadows, like the pantry's apple and orange (the user, 2026-11-22: vibrant watercolour).
    shadowTint: 1,
    contactsFromFeet: true,
    // Bowls and glasses stand tall on a narrow foot: a higher light keeps their shadow under them.
    lightLift: ['deep', 'bowl', 'glass'].includes(idea.ware) || (idea.hero && heroById(idea.hero.id).tall) ? 0.75 : idea.ware === 'board' ? 0 : 0.3,
    room: refRoom(idea.id) ?? ROOM[heroIngredient] ?? 'lavender',
  };
  // The seed the subject builds its one member with (subject.ts: the entry's id).
  const seed = seedFromId(dishEntry.spec.id) >>> 0;
  function* prebuild(budgetMs: number): Generator<void, void> {
    built = { seed, pieces: yield* steps(seed, budgetMs) };
  }
  return { title: idea.title, description: idea.description, entry: dishEntry, prebuild };
}

export { CERAMIC_SKIN };
