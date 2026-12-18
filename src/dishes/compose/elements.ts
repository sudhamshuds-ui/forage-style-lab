import { ROAST, roastHex } from '../../shading/roastRamp';
import { newFormLooks } from './fillings';
import { Box3, BufferAttribute, CylinderGeometry, IcosahedronGeometry, LatheGeometry, Matrix4, Vector2, Quaternion, SphereGeometry, Vector3, type BufferGeometry } from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { relaxOnSurface, surfaceNets } from '../../ingredients/forms/kit/surfaceNets';
import { roundedIntersection } from '../../ingredients/forms/kit/wedge';
import { leafPiece } from '../../ingredients/forms/kit/stemLeaf';
import { signed } from '../../ingredients/forms/kit/random';
import type { FormPiece } from '../../ingredients/forms/kit/piece';
import type { FamilyId } from '../../ingredients/families';
import { salmonFillet } from '../../ingredients/forms/salmon';
import { mushroomUpright } from '../../ingredients/forms/mushroom';
import { assetLooks, foodAssetsOn, foodPieces } from '../assets/foodAssets';
import { oneBlueberry } from '../../ingredients/forms/blueberries';
import { buildChicken } from '../../ingredients/forms/chicken';
import { buildPotato } from '../../ingredients/forms/potato';
import { buildBroccoli } from '../../ingredients/forms/broccoli';
import { buildCheese } from '../../ingredients/forms/cheese';
import { CERAMIC_SKIN, FLESH_SKIN, NO_SKIN, SAUCE_SKIN, type Skin } from '../../shading/effects/skinTexture';
import { cutPieces, knife, withFrame } from '../kit/cut';
import { inCm, posed } from '../kit/place';
import { trueLength } from './sizes';
import { pool, wobble } from '../kit/pool';
import { COOKED_PORTION } from '../forms/salmonPeach';

/** A plated salmon portion at its true size (real-world-sizes.json: 12 x 5 x 2.5 cm). */
const PLATED_PORTION = { ...COOKED_PORTION, length: 12, width: 5, height: 2.5 };
import { BODY, type Part } from './layout';
import { componentLooks, isComponent, makeComponent } from './components';

/**
 * The composer's element library: every `ingredient:form` a catalogue dish asks for, built in
 * code from the pantry's own forms where one fits (a drumstick, a broccoli head, a cheese wedge, a
 * mushroom, a blueberry, the cooked salmon) and otherwise from one recipe: a smooth body cut with
 * flat knives whose edges are rounded (DESIGN.md: cut fruit comes from a smooth body, cut pieces
 * have soft edges), meshed whole, and painted as one piece from its core out to its skin (the
 * watermelon treatment: no seam where skin meets flesh).
 *
 * Each element comes back in centimetres, its middle over (0, 0), resting on y = 0, laid the way
 * its plan shape is drawn at no turn: a rectangle's long side along z, a half circle's flat side
 * toward -z (up the page).
 */

export type Look = Skin & { pale?: string; green?: string };

/** One role a dish uses: its family, its skin, and whether it keeps a glossy highlight. */
export interface RoleLook {
  role: string;
  family: FamilyId;
  skin?: Look;
  glossy?: boolean;
}

/** What each skewer threads, in order along the stick. */
export const SKEWERS: Record<string, Part[]> = {
  chicken: [{ ingredient: 'chicken', form: 'cube', count: 1 }, { ingredient: 'pepper', form: 'slice', count: 1 }, { ingredient: 'grapes', form: 'berry', count: 1 }],
  steak: [{ ingredient: 'steak', form: 'cube', count: 1 }, { ingredient: 'mushroom', form: 'half', count: 1 }, { ingredient: 'pepper', form: 'slice', count: 1 }],
  salmon: [{ ingredient: 'salmon', form: 'cube', count: 1 }, { ingredient: 'peach', form: 'cube', count: 1 }],
};

/** The colour of each ingredient's flesh: the family, its core colour and its skin's colour. */
const FLESH: Record<string, { family: FamilyId; core: string; skin: string; segments?: number }> = {
  apple: { family: 'apple-flesh', core: '#f2e2a6', skin: '#c8303a' },
  pear: { family: 'pear-flesh', core: '#ece0a4', skin: '#b4b84a' },
  peach: { family: 'peach-flesh', core: '#e8783a', skin: '#c8384a' },
  orange: { family: 'orange-flesh', core: '#ffd27a', skin: '#f0821e', segments: 10 },
  lemon: { family: 'lemon-flesh', core: '#fff3a8', skin: '#f2c81e', segments: 9 },
  // (A greener core than a lemon's: on a glass's rim a pale core read yellow, R7.)
  lime: { family: 'lime-flesh', core: '#cfe69a', skin: '#4f9a2a', segments: 10 },
  tomato: { family: 'tomato-flesh', core: '#f8c08a', skin: '#d8301e', segments: 4 },
  onion: { family: 'onion-flesh', core: '#fbeef4', skin: '#9a2a6a' },
  potato: { family: 'potato-flesh', core: '#ffe9a8', skin: '#b07a3c' },
  avocado: { family: 'avocado-flesh', core: '#f8ee7a', skin: '#2f5420' },
  strawberry: { family: 'berry-flesh', core: '#ffd8d2', skin: '#c8203c' },
  garlic: { family: 'garlic-roast', core: '#fff0c4', skin: '#e8d8bc', segments: 8 },
  pepper: { family: 'pepper-flesh', core: '#ffd2a0', skin: '#ee6a14' },
  cabbage: { family: 'cabbage-flesh', core: '#fbfbe4', skin: '#8eb45a', segments: 12 },
  eggs: { family: 'egg-white', core: '#f6b62a', skin: '#fffaf0' },
  watermelon: { family: 'melon', core: '#ff8a96', skin: '#ff5a6e' },
  peachCube: { family: 'peach-flesh', core: '#ffb05a', skin: '#f6a040' },
  steak: { family: 'rare', core: '#e0606a', skin: '#7a3a22' },
  chicken: { family: 'roast-chicken', core: '#fff6e8', skin: '#b8692a' },
  baguette: { family: 'crumb', core: '#fff6e0', skin: '#b06a2c' },
  rice: { family: 'cooked-rice', core: '#fffaea', skin: '#d8a050' },
  salmon: { family: 'salmon', core: '#ff9a6a', skin: '#f07848' },
  cheese: { family: 'cheese', core: '#fff0b0', skin: '#f2c460' },
  butter: { family: 'butter', core: '#fff4c0', skin: '#f6e08a' },
};

/** Cooked elements take a sear (the DESIGN rule: seared, not charred). */
const SEARED: Record<string, number> = {
  // Potatoes roast golden, not brown (the user, 2026-11-25: "golden brown bright").
  potato: 0.45, chicken: 0.85, steak: 0.9, baguette: 0.7, rice: 0.8, peach: 0.5, pear: 0.4, garlic: 0.5, cabbage: 0.85, mushroom: 0.6, pepper: 0.4,
};

/** The roles an element needs, decided from the idea alone (the entry lists its parts before building). */
export function elementLooks(part: Part, seared: boolean): RoleLook[] {
  return assetLooks(part, codedLooks(part, seared));
}

function codedLooks(part: Part, seared: boolean): RoleLook[] {
  const { ingredient, form } = part;
  if (isComponent(ingredient)) return componentLooks(ingredient, form as FamilyId);
  const id = `${ingredient}${form[0].toUpperCase()}${form.slice(1)}`;
  const added = newFormLooks(ingredient, form, id);
  if (added) return added;
  // Chicken is never served raw: seared in a salad or a bowl too (item C).
  const sear = seared || ingredient === 'chicken' ? (SEARED[ingredient] ?? 0) : 0;
  const flesh = FLESH[ingredient];
  switch (`${ingredient}:${form}`) {
    case 'salmon:fillet':
      return [{ role: id, family: 'cooked-salmon', skin: { kind: 'salmon', size_mm: 4, amount: 0.9, seared: 0.95, pale: '#fffaf6', green: '#efc0b0' } }];
    case 'salmon:ribbon':
      // Smoked salmon folded in thin ribbons (R4: on toast, never a whole fillet block).
      return [{ role: id, family: 'salmon', skin: { ...FLESH_SKIN, pale: '#ffa07a', green: '#ff6a40', amount: 0.6 }, glossy: true }];
    case 'salmon:flake':
      // Seared salmon flaked into chunks: pale pink inside, golden where the pan caught it.
      return [{ role: id, family: 'cooked-salmon', skin: { ...FLESH_SKIN, pale: '#ffc8b0', green: roastHex(0.4), seared: 0.6 } }];
    case 'potato:cube':
      // Diced roast potato (R4: golden and irregular, never a pale crouton).
      return [{ role: id, family: 'fries', skin: { ...FLESH_SKIN, pale: '#fbd77e', green: roastHex(0.55), seared: 0.6 } }];
    case 'salmon:slice':
    case 'salmon:cube':
      // Raw salmon cut small: the flesh skin in the salmon's own colours (its fillet skin needs a whole fillet's map).
      return [{ role: id, family: 'salmon', skin: { ...FLESH_SKIN, pale: '#ff8a5a', green: '#ff7448' }, glossy: true }];
    case 'steak:steak':
      // Pink inside (the user, 2026-11-25), R8: a medium-rare rose, not a raw hot pink, inside a
      // browned seared crust.
      // (R10: the crust is the roast ramp's red-brown, never a dull brown.)
      // (R10 Group 3: the steak skin paints three bands, a dark crust, a grey-brown band and a pink centre.)
      return [{ role: id, family: 'steak-cut', skin: { kind: 'steak', size_mm: 2, amount: 1, pale: '#e2667a', green: roastHex(ROAST.redBrown), seared: 0.72 } }];
    case 'chicken:drumstick':
      return [
        // R8: roast, browned skin (the pink poultry family read as raw).
        { role: 'chicken_meat_glow', family: 'bone-roast', skin: { kind: 'poultry', size_mm: 3, amount: 0.5, seared: 1, pale: roastHex(0.72), green: roastHex(0.3) } },
        { role: 'knuckle', family: 'bone' },
      ];
    case 'potato:whole':
      return [{ role: id, family: 'roast-potato', skin: { kind: 'potato', size_mm: 2.2, amount: 0.9, seared: 0.6 } }];
    case 'broccoli:whole':
    case 'broccoli:half':
      return [
        { role: 'broccoli_florets', family: 'green', skin: { kind: 'florets', size_mm: 4, amount: 0.9, seared: 0.35 } },
        { role: 'broccoli_stalk', family: 'pale-green' },
        { role: 'broccoli_leaf', family: 'leaf' },
      ];
    case 'cheese:wedge':
      // A board wedge: a pale cut paste, a darker rind round its back (no holes, R10 Group 3).
      return [{ role: 'cheese_body', family: 'cheese', skin: { ...FLESH_SKIN, pale: '#fdf0c4', green: '#c99a4e', amount: 0.9 } }];
    case 'cheese:shaving':
      return [{ role: id, family: 'cheese', skin: { ...FLESH_SKIN, pale: '#fdf2cc', green: '#f0d48a', amount: 0.5 } }];
    case 'tomato:halfmoon':
      return [
        { role: id, family: FLESH.tomato.family, skin: { ...FLESH_SKIN, pale: FLESH.tomato.core, green: FLESH.tomato.skin }, glossy: true },
        { role: 'tomato_seed', family: 'pear-flesh' },
      ];
    case 'broccoli:crumb':
      return [{ role: 'broccoli_florets', family: 'green', skin: { kind: 'florets', size_mm: 2, amount: 0.9, seared: 0.2 } }];
    case 'chicken:mince':
    case 'steak:mince':
      // Browned all over (the roast ramp), never grey.
      return [{ role: id, family: ingredient === 'steak' ? 'bone-roast' : 'roast-chicken', skin: { ...FLESH_SKIN, pale: roastHex(ingredient === 'steak' ? 0.6 : 0.3), green: roastHex(ingredient === 'steak' ? 0.95 : 0.7), seared: 0.6 } }];
    case 'onion:ring':
      return [{ role: id, family: 'onion-flesh', skin: { ...FLESH_SKIN, pale: '#fbeef4', green: '#b04080' } }];
    case 'chicken:cube':
      // Curry or skewer cubes: browned on every face (the roast ramp), the inside a warm ivory.
      return [{ role: id, family: 'roast-chicken', skin: { ...FLESH_SKIN, pale: '#fbe6c8', green: roastHex(0.55), seared: 0.85 } }];
    case 'steak:cube':
      return [{ role: id, family: 'steak-cut', skin: { kind: 'steak', size_mm: 2, amount: 1, pale: '#e2667a', green: roastHex(ROAST.redBrown), seared: 0.72 } }];
    case 'eggs:egg':
      return [
        { role: 'white', family: 'albumen', skin: { ...SAUCE_SKIN, amount: 0.6 } },
        { role: 'yolk', family: 'yolk', glossy: true },
      ];
    case 'blueberries:berry':
      return [{ role: id, family: 'blueberry', skin: { kind: 'blueberry', size_mm: 1.5, amount: 0.9 } }];
    case 'grapes:berry':
      return [{ role: id, family: 'grape', skin: { kind: 'grape', size_mm: 2, amount: 0.9 }, glossy: true }];
    case 'mushroom:half':
    case 'mushroom:slice':
      return [
        { role: 'mushroom', family: 'roast-mushroom', skin: { kind: 'mushroom', size_mm: 2, amount: 0.9, seared: 0.6 } },
        // (R10: its cut face cooked ivory with a warm roast shade, not the garlic's lilac.)
        { role: 'mushroomCut', family: 'roast-chicken', skin: { ...FLESH_SKIN, pale: '#f2e2c4', green: roastHex(0.6), seared: 0.6 } },
      ];
    case 'spinach:leaf':
      return [{ role: id, family: 'spinach' }];
    case 'cabbage:leaf':
      return [{ role: id, family: 'cabbage' }];
    case 'romaine:leaf':
      return [
        { role: id, family: 'romaine' },
        { role: 'romaine_rib', family: 'pale-green' },
      ];
    case 'onion:wheel':
      return [{ role: id, family: 'onion-flesh', skin: { ...FLESH_SKIN, pale: '#fbeef4', green: '#9a2a6a' } }];
    case 'pepper:slice':
      return [{ role: id, family: 'pepper', skin: { kind: 'pepper', size_mm: 4, amount: 0.8, seared: sear }, glossy: true }];
    case 'pepper:strip':
    case 'pepper:half': {
      // Roasted pepper: its glossy skin, blistered and touched with char (the fix list: lobes and a
      // little char, never a smooth ovoid).
      // Bright and glossy with only a touch of char on a strip (more read as bacon); a half chars more.
      const roast: RoleLook = { role: id, family: 'pepper', skin: { kind: 'pepper', size_mm: 4, amount: 0.8, seared: form === 'strip' ? 0.2 : 0.45 }, glossy: true };
      // (R12 part 3: never a green stem; a half is stuffed, its filling's colour set by the dish.)
      return form === 'half' ? [roast, { role: 'pepperFilling', family: 'cooked-rice', skin: { ...FLESH_SKIN, pale: '#f4ead2', green: roastHex(0.5), seared: 0.5 } }] : [roast];
    }
    case 'cheese:crumble':
    case 'cheese:slice':
      return [{ role: id, family: 'cheese', skin: { kind: 'pores', size_mm: 1.2, amount: 0.3 } }];
    case 'cheese:cube':
      // Cubes are a fresh white cheese (paneer in a palak, feta in a salad), never orange cheddar.
      return [{ role: id, family: 'shaving-white', skin: { ...FLESH_SKIN, pale: '#fffaf0', green: '#f3dcb0', seared: 0.25 } }];
    case 'potato:fries':
      // Thick-cut fries, golden brown and bright (the user, 2026-11-25), toasted a little at the ends.
      return [{ role: id, family: 'fries', skin: { kind: 'potato', size_mm: 2, amount: 0.3, seared: 0.25 } }];
    case 'garlic:chip':
      // Garlic shows only as crisp golden chips, never a bulb (the user, 2026-11-25).
      return [{ role: id, family: 'garlic-chip' }];
    case 'butter:cube':
    case 'butter:crumble':
      // Small pale pats (R4: never big yellow or pink blocks), never seared.
      return [{ role: id, family: 'butter', skin: { kind: 'pores', size_mm: 1.1, amount: 0.12 }, glossy: true }];
    case 'avocado:smash':
      // Smashed avocado (guacamole): a rough green dome, paler where it is pressed (never a half or seed).
      return [{ role: id, family: 'avocado-flesh', skin: { ...SAUCE_SKIN, amount: 0.5 } }];
    case 'potato:mash':
      // Never seared brown: mash stays vibrant yellow-white (item 9).
      return [{ role: id, family: 'mash', skin: { ...SAUCE_SKIN, amount: 0.4 } }];
    case 'potato:rosti':
      // Golden and crisp, browned at the edge (never the pale mash).
      return [{ role: id, family: 'fries', skin: { ...FLESH_SKIN, pale: '#fbd77e', green: roastHex(0.5), seared: 0.55 } }];
    case 'milk:mash':
      return [{ role: id, family: 'cream', skin: { ...SAUCE_SKIN, amount: 0.4 } }];
    case 'avocado:half':
      return [
        { role: id, family: 'avocado-flesh', skin: { ...FLESH_SKIN, pale: flesh.core, green: flesh.skin } },
        { role: 'pit', family: 'pit', glossy: true },
      ];
    // Bakes and folds: one piece each, a pale inside (where cut or folded) and a golden outside.
    case 'butter:cake':
      return [{ role: id, family: 'oven-baked', skin: { ...FLESH_SKIN, pale: '#fff1cc', green: roastHex(0.2) } }];
    case 'butter:pastry':
      return [{ role: id, family: 'oven-baked', skin: { ...FLESH_SKIN, pale: '#f6d48c', green: roastHex(0.45) } }];
    case 'cheese:cake':
      return [{ role: id, family: 'cheese', skin: { ...FLESH_SKIN, pale: '#fff8e0', green: '#c99a5a' } }];
    case 'eggs:omelette':
      return [{ role: id, family: 'yolk', skin: { ...FLESH_SKIN, pale: '#ffe58a', green: '#f0c040' } }];
    case 'milk:pancake':
      return [{ role: id, family: 'oven-baked', skin: { ...FLESH_SKIN, pale: roastHex(0.45), green: '#f2d8a0' } }];
    case 'cabbage:roll':
      return [{ role: id, family: 'cabbage', skin: { ...FLESH_SKIN, pale: '#e8f0b0', green: '#b8d070' } }];
    // A tomato wedge (R8: it read as a strawberry): satin, not glossy, its seeds and a green stem
    // end showing.
    case 'tomato:wedge':
      return [
        { role: id, family: FLESH.tomato.family, skin: { ...FLESH_SKIN, pale: FLESH.tomato.core, green: FLESH.tomato.skin, seared: sear } },
        { role: 'tomato_seed', family: 'pear-flesh' },
        { role: 'tomato_calyx', family: 'leaf' },
      ];
    // Skewers: the stick and the pieces threaded on it, each piece its own role.
    case 'chicken:skewer':
    case 'steak:skewer':
    case 'salmon:skewer':
      return [
        { role: 'skewer', family: 'wood' },
        ...SKEWERS[ingredient].flatMap((p) => elementLooks(p, seared)),
      ];
    default: {
      // A cut body (wheel, half, wedge, slice, cube, toast): one piece, flesh to skin.
      // (R10 Group 3: carved chicken is always a cooked colour, a warm roast ivory inside its golden edge.)
      if (ingredient === 'chicken') return [{ role: id, family: 'roast-chicken', skin: { ...FLESH_SKIN, pale: '#f3d39c', green: roastHex(0.5), seared: 0.85 } }];
      const f = (ingredient === 'peach' && form === 'cube' ? FLESH.peachCube : flesh) ?? { family: 'crumb' as FamilyId, core: '#fff6e0', skin: '#c08040' };
      return [{ role: id, family: f.family, skin: { ...FLESH_SKIN, pale: f.core, green: f.skin, seared: sear }, glossy: ['tomato', 'peach', 'orange', 'lemon', 'lime', 'strawberry', 'watermelon'].includes(ingredient) }];
    }
  }
}

// ---- The cut-body recipe ----------------------------------------------------------------------

/** A body's distance field (cm): negative inside. Each ingredient has its own soft silhouette. */
function bodyField(ingredient: string, random: () => number, scaleR = 1): (x: number, y: number, z: number) => number {
  const b = BODY[ingredient] ?? { r: 2.5, h: 2.5 };
  const R = b.r * scaleR;
  const H = (b.long ?? b.h) * scaleR;
  const lump = random() * 6;
  return (x, y, z) => {
    const t = Math.max(-1, Math.min(1, y / H));
    const angle = Math.atan2(z, x + 1e-6);
    let k = 1 + 0.025 * Math.sin(2 * angle + lump) + 0.02 * Math.sin(3 * y + lump);
    if (ingredient === 'pear') k *= 1 - 0.38 * Math.max(0, t + 0.1) ** 1.3;
    if (ingredient === 'avocado') k *= 1 - 0.22 * Math.max(0, t + 0.2);
    if (ingredient === 'strawberry') k *= 0.45 + 0.55 * Math.min(1, (t + 1.15) / 1.6);
    if (ingredient === 'eggs') k *= 1 - 0.12 * t;
    if (ingredient === 'garlic' || ingredient === 'onion') k *= 1 - 0.3 * Math.max(0, t) ** 2;
    if (ingredient === 'pepper') k *= 1 + 0.07 * Math.cos(4 * angle + lump);
    if (ingredient === 'tomato') k *= 1 + 0.03 * Math.cos(6 * angle + lump);
    if (ingredient === 'potato') k *= 1 + 0.05 * Math.sin(x * 1.3 + lump) * Math.sin(z * 1.1 + y);
    const q = Math.hypot(x / (R * k), y / H, z / (R * k));
    return (q - 1) * Math.min(R * k, H);
  };
}

/** Round off a shape's edges by `r` (cm): shrink, then grow back as a smooth shell. */
function roundBox(d: number, r: number): number {
  return d - r;
}

/** A rounded box's distance field (cm), half sizes. */
function boxField(hx: number, hy: number, hz: number, round: number): (x: number, y: number, z: number) => number {
  return (x, y, z) => {
    const qx = Math.abs(x) - hx + round;
    const qy = Math.abs(y) - hy + round;
    const qz = Math.abs(z) - hz + round;
    return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - round;
  };
}

export type Field = (x: number, y: number, z: number) => number;

/**
 * Cut a body with flat knives (each a plane `n . p <= d` kept), rounded where they meet, meshed whole.
 * Its map: on the cut faces x runs 0 at the deepest point to 1 at the skin (the flesh skin paints
 * the core colour deep in, the skin's colour at the rim), and past 1 over the skin itself, blended
 * across the rounded edge; y counts segments round the middle (citrus, garlic, tomato).
 */
export function cutBody(body: Field, cuts: [Vector3, number][], o: { reach: number; depth: number; rounding: number; segments?: number; turn?: number }): BufferGeometry {
  const planes = cuts.map(([n, d]) => (x: number, y: number, z: number) => x * n.x + y * n.y + z * n.z - d);
  const shape: Field = (x, y, z) => (planes.length ? roundedIntersection([body(x, y, z), ...planes.map((p) => p(x, y, z))], o.rounding) : body(x, y, z));
  const cell = Math.max(0.06, o.reach / 24);
  const m = o.reach + cell * 3;
  const geometry = relaxOnSurface(surfaceNets(shape, new Vector3(-m, -m, -m), new Vector3(m, m, m), cell), shape, cell);
  const pos = geometry.getAttribute('position');
  const uv = new Float32Array(pos.count * 2);
  const own = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const toSkin = Math.abs(body(x, y, z));
    const toCut = planes.length ? Math.min(...planes.map((p) => Math.abs(p(x, y, z)))) : Infinity;
    const t = Math.min(1, Math.max(0, (toCut - toSkin + 0.25) / 0.5));
    const skinness = t * t * (3 - 2 * t);
    const inside = Math.max(0, -body(x, y, z));
    const r = 1 - Math.min(1, inside / o.depth);
    uv[2 * i] = r * (1 - skinness) + 1.3 * skinness;
    uv[2 * i + 1] = o.segments ? ((Math.atan2(z, x + 1e-4) + Math.PI) / (2 * Math.PI)) * o.segments + (o.turn ?? 0) + 0.001 : 0;
    own.set([x, y, z], 3 * i);
  }
  geometry.setAttribute('uv', new BufferAttribute(uv, 2));
  geometry.setAttribute('ownPos', new BufferAttribute(own, 3));
  return geometry;
}

/** Turn and move a geometry so its lowest point is at y = 0 and its middle over the origin. */
export function settle(pieces: FormPiece[]): FormPiece[] {
  let minY = Infinity;
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const p of pieces) {
    const pos = p.geometry.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      minY = Math.min(minY, pos.getY(i));
      minX = Math.min(minX, pos.getX(i));
      maxX = Math.max(maxX, pos.getX(i));
      minZ = Math.min(minZ, pos.getZ(i));
      maxZ = Math.max(maxZ, pos.getZ(i));
    }
  }
  for (const p of pieces) p.geometry.translate(-(minX + maxX) / 2, -minY, -(minZ + maxZ) / 2);
  return pieces;
}

/** A rotation turning one direction onto another. */
function turnOnto(from: Vector3, to: Vector3): Matrix4 {
  return new Matrix4().makeRotationFromQuaternion(new Quaternion().setFromUnitVectors(from.clone().normalize(), to.clone().normalize()));
}

/** Turn pieces round the upright axis so their bulk lies toward +z (a wedge's round back, a half moon's curve). */
function bulgeToFront(pieces: FormPiece[]): FormPiece[] {
  let sx = 0;
  let sz = 0;
  let n = 0;
  for (const p of pieces) {
    const pos = p.geometry.getAttribute('position');
    for (let i = 0; i < pos.count; i += 3) {
      sx += pos.getX(i);
      sz += pos.getZ(i);
      n++;
    }
  }
  const a = Math.atan2(sx / n, sz / n);
  return posed(pieces, { turn: -a });
}

/**
 * A slice of onion fallen apart into its rings (R8: a solid disc read as a slice of ham): two or
 * three separate thin rings, the biggest about 7 cm across, each about 0.3 cm thick and 0.4 cm wide,
 * the centres open, lying flat, one inside the other a little off centre. The map runs pale on top
 * to the violet skin at each ring's outer edge.
 */
function onionRings(role: string, random: () => number): FormPiece[] {
  const out: FormPiece[] = [];
  const width = 0.42;
  const t = 0.3;
  const radii = [3.5 - width / 2, 2.65 - width / 2, 1.85 - width / 2].slice(0, random() < 0.5 ? 2 : 3);
  let ox = 0;
  let oz = 0;
  radii.forEach((R, k) => {
    const profile: Vector2[] = [];
    for (let i = 0; i <= 14; i++) {
      const a = (i / 14) * Math.PI * 2 - Math.PI / 2;
      profile.push(new Vector2(R + (Math.cos(a) * width) / 2, (Math.sin(a) * t) / 2 + t / 2));
    }
    const g = new LatheGeometry(profile, 56);
    if (k > 0) {
      // Off centre inside the last ring, never touching it.
      const room = radii[k - 1] - R - width - 0.08;
      const a = random() * Math.PI * 2;
      ox += Math.cos(a) * room * 0.6;
      oz += Math.sin(a) * room * 0.6;
    }
    g.translate(ox, 0, oz);
    const pos = g.getAttribute('position');
    const uv = new Float32Array(pos.count * 2);
    const own = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) - ox;
      const z = pos.getZ(i) - oz;
      const across = (Math.hypot(x, z) - R) / (width / 2); // -1 inside edge, 1 outside edge
      uv[2 * i] = across > 0.55 ? 1.3 : 0.55 + 0.35 * Math.max(0, across + 1) / 1.55;
      own.set([pos.getX(i), pos.getY(i), pos.getZ(i)], 3 * i);
    }
    g.setAttribute('uv', new BufferAttribute(uv, 2));
    g.setAttribute('ownPos', new BufferAttribute(own, 3));
    out.push({ role, geometry: g });
  });
  return out;
}

/**
 * A tomato wedge (R8: glossy and plain red it read as a strawberry): lying on one cut face with
 * the other turned up to the camera, pale seeds set in that face, and a small green stem end at the
 * wedge's tip.
 */
function tomatoWedge(role: string, random: () => number): FormPiece[] {
  const b = BODY.tomato;
  const body = bodyField('tomato', random);
  const reach = Math.max(b.r, b.h) * 1.08;
  const angle = 0.8 + random() * 0.25;
  const a = random() * Math.PI * 2;
  const n1 = new Vector3(Math.sin(a), 0, -Math.cos(a));
  const n2 = new Vector3(-Math.sin(a + angle), 0, Math.cos(a + angle));
  const geometry = cutBody(body, [[n1, 0], [n2, 0]], { reach, depth: Math.min(b.r, b.h) * 0.9, rounding: 0.3, segments: 4, turn: random() * 6 });
  const pieces: FormPiece[] = [{ role, geometry }];
  // Seeds in the face cut by n2: points on that plane, inside the flesh, a hair proud of it.
  // (In the plane and away from the axis, toward the wedge's skin.)
  const along = new Vector3(0, 1, 0).cross(n2).normalize();
  const out = new Vector3(0, 0, 0).sub(n1).sub(n2).setY(0).normalize();
  if (along.dot(out) < 0) along.negate();
  for (let i = 0; i < 9; i++) {
    const d = b.r * (0.35 + random() * 0.32);
    const y = signed(random) * b.h * 0.42;
    const seed = new SphereGeometry(0.16, 6, 4);
    seed.scale(1, 0.55, 0.7);
    seed.rotateY(random() * Math.PI);
    const at = along.clone().multiplyScalar(d).addScaledVector(n2, 0.04);
    seed.translate(at.x, y + at.y, at.z);
    pieces.push({ role: 'tomato_seed', geometry: seed });
  }
  // The stem end: a small green star at the top of the axis.
  const calyx = new SphereGeometry(0.6, 8, 4);
  calyx.scale(1, 0.32, 1);
  calyx.translate(out.x * 0.3, b.h * 0.99, out.z * 0.3);
  pieces.push({ role: 'tomato_calyx', geometry: calyx });
  // Lying on the n1 face, the bulk turned away so the seeded face looks toward the camera (+z).
  let laid = posed(pieces, turnOnto(n1, new Vector3(0, -1, 0)));
  laid = bulgeToFront(laid);
  return posed(laid, { turn: Math.PI });
}

/** A cut piece of fruit or vegetable: wheel, half, wedge, slice or cube, by the recipe above. */
function cutElement(part: Part, role: string, random: () => number): FormPiece[] {
  const { ingredient, form } = part;
  const b = BODY[ingredient] ?? { r: 2.5, h: 2.5 };
  const flesh = FLESH[ingredient];
  const segments = flesh?.segments;
  const body = bodyField(ingredient, random);
  const R = b.r;
  const H = b.long ?? b.h;
  const reach = Math.max(R, H) * 1.08;
  const depth = Math.min(R, H) * 0.9;
  const rounding = Math.min(0.3, Math.min(R, H) * 0.12);
  const up = new Vector3(0, 1, 0);
  const lengthwise = ['pear', 'avocado', 'pepper', 'strawberry', 'eggs', 'garlic', 'potato'].includes(ingredient);
  let geometry: BufferGeometry;
  let pieces: FormPiece[];
  switch (form) {
    case 'wheel': {
      const t = ingredient === 'potato' ? 0.45 : ['tomato', 'orange'].includes(ingredient) ? 0.6 : 0.3;
      const y = signed(random) * R * 0.15;
      // A wheel of a long fruit is cut across its long axis: here the body's axis is y, so cut across y.
      geometry = cutBody(body, [[up, y + t / 2], [up.clone().negate(), -(y - t / 2)]], { reach, depth, rounding: Math.min(rounding, t * 0.3), segments, turn: random() * 6 });
      pieces = [{ role, geometry }];
      break;
    }
    case 'half': {
      if (lengthwise) {
        // Halved through its long axis, lying on its back with the cut face up.
        geometry = cutBody(body, [[new Vector3(0, 0, 1), 0]], { reach, depth, rounding, segments: ingredient === 'garlic' ? 8 : undefined });
        pieces = posed([{ role, geometry }], turnOnto(new Vector3(0, 0, 1), up));
      } else {
        // Halved across its middle, the cut face up.
        geometry = cutBody(body, [[up, 0]], { reach, depth, rounding, segments, turn: random() * 6 });
        pieces = [{ role, geometry }];
        // (R12 part 3: a peach half read as an empty cup, its stone's hollow a deep bowl: it lies cut face
        // down, its blushed skin up, as a roasted half is served.)
        if (ingredient === 'peach') pieces = posed(pieces, new Matrix4().makeRotationX(Math.PI));
      }
      break;
    }
    case 'wedge': {
      const angle = 0.75 + random() * 0.3;
      const a = random() * Math.PI * 2;
      const n1 = new Vector3(Math.sin(a), 0, -Math.cos(a));
      const n2 = new Vector3(-Math.sin(a + angle), 0, Math.cos(a + angle));
      geometry = cutBody(body, [[n1, 0], [n2, 0]], { reach, depth, rounding, segments: segments ? segments : undefined, turn: random() * 6 });
      const flip = random() < 0.5;
      // Lying on a cut face: that face's outward direction turned down.
      pieces = posed([{ role, geometry }], turnOnto(flip ? n2 : n1, new Vector3(0, -1, 0)));
      pieces = bulgeToFront(pieces);
      if (ingredient === 'potato') pieces = posed(pieces, { turn: Math.PI / 2 });
      break;
    }
    case 'slice': {
      const t = 0.35;
      // A half-moon slice through the middle, laid flat.
      const cuts: [Vector3, number][] = [[new Vector3(1, 0, 0), t / 2], [new Vector3(-1, 0, 0), t / 2]];
      if (!['strawberry', 'cheese'].includes(ingredient)) cuts.push([new Vector3(0, 0, -1), 0]);
      geometry = cutBody(body, cuts, { reach, depth, rounding: t * 0.3 });
      pieces = posed([{ role, geometry }], turnOnto(new Vector3(1, 0, 0), up));
      if (ingredient === 'avocado') pieces = posed(pieces, { turn: Math.PI / 2 });
      pieces = bulgeToFront(pieces);
      if (ingredient === 'avocado') pieces = posed(pieces, { turn: Math.PI / 2 });
      break;
    }
    case 'cube':
    default: {
      // A cube cut from the flesh: a rounded box, its edges softly caught by the sear or the skin's colour.
      const s = ['steak', 'chicken'].includes(ingredient) ? 1.4 : ingredient === 'rice' ? 0 : 1.1;
      // (R12 part 2d: a potato chunk is a clean rounded cube, its corners softened; the old knocked-off
      // corners read as misshapen lumps with horns.)
      const field = ingredient === 'rice' ? boxField(2.1, 0.7, 3, 0.45) : boxField(s, s * 0.92, s, s * (ingredient === 'potato' ? 0.4 : 0.28));
      const rough = 0.04;
      const ph = random() * 6;
      const lumpy: Field = (x, y, z) => field(x, y, z) + rough * Math.sin(x * 4.1 + y * 2.3 + ph) * Math.sin(z * 3.7 - y);
      geometry = cutBody(lumpy, [], { reach: ingredient === 'rice' ? 3.4 : s * 1.3, depth: ingredient === 'rice' ? 0.7 : s, rounding: 0 });
      // A cube's map from its own middle: the edges and corners reach the skin's band.
      const pos = geometry.getAttribute('position');
      const uv = geometry.getAttribute('uv') as BufferAttribute;
      const hx = ingredient === 'rice' ? 2.1 : s;
      const hz = ingredient === 'rice' ? 3 : s;
      for (let i = 0; i < pos.count; i++) {
        const e = Math.max(Math.abs(pos.getX(i)) / hx, Math.abs(pos.getZ(i)) / hz, Math.abs(pos.getY(i)) / (ingredient === 'rice' ? 0.7 : s * 0.92));
        const corners = (Math.abs(pos.getX(i)) / hx) * (Math.abs(pos.getZ(i)) / hz) + (Math.abs(pos.getY(i)) / (ingredient === 'rice' ? 0.7 : s)) * 0.5;
        const crust = ['steak', 'chicken', 'baguette', 'rice'].includes(ingredient);
        uv.setX(i, crust ? Math.min(1.1, 0.8 + 0.3 * e) : Math.min(1.05, 0.35 + 0.45 * e * e + 0.35 * corners));
      }
      pieces = posed([{ role, geometry }], { turn: random() * 0.6 });
      break;
    }
  }
  return pieces;
}

/**
 * A long strip of roasted pepper (NEW, the fix list 2026-11-25): a band cut from the pepper's
 * curved wall, about 1.6 cm wide and 6 to 8 cm long, lying skin up, its edges a little wavy and its
 * length gently curled the way roasted strips slump.
 */
function pepperStrip(random: () => number): BufferGeometry {
  const half = 3 + random() * 1;
  const wall = 2.4 + random() * 0.6; // the pepper's radius where the strip was cut
  const width = 0.4 + random() * 0.08; // half the strip's angle (radians)
  const curl = signed(random) * 0.08;
  const ph = random() * 6;
  const field: Field = (x0, y, z) => {
    const x = x0 - curl * z * z;
    const cy = y + wall - 0.45; // the wall's centre, below the strip
    const r = Math.hypot(x, cy);
    const a = Math.atan2(x, cy);
    const edge = width * (1 + 0.05 * Math.sin(z * 1.7 + ph));
    const shell = Math.abs(r - wall) - 0.16;
    const sides = (Math.abs(a) - edge) * wall;
    const ends = Math.abs(z) - half * (1 - 0.08 * Math.abs(Math.sin(x * 3 + ph)));
    return Math.max(shell, sides, ends);
  };
  return cutBody(field, [], { reach: half + 0.6, depth: 0.3, rounding: 0 });
}

/**
 * Half a roasted pepper, lengthwise (NEW): a hollow boat lying on its back, its lobed wall thin, cut
 * face up. R12 part 3: never a green stem (the stalk end is a plain cut in the pepper's own colour), and
 * never an empty cup: it is stuffed, the filling one painted mass mounding a little above the cut edge,
 * inside the rim, its top browned.
 */
function pepperHalf(role: string, random: () => number): FormPiece[] {
  const body = bodyField('pepper', random);
  // Squarer and lobed, like the pantry's pepper; a little slumped from roasting.
  const lobed: Field = (x, y, z) => body(x * 0.95, y * 1.05, z * 0.95);
  const shell: Field = (x, y, z) => {
    const d = lobed(x, y, z);
    return Math.max(d, -d - 0.32);
  };
  const g = cutBody(shell, [[new Vector3(0, 0, 1), 0.2]], { reach: 4.8, depth: 0.32, rounding: 0.12 });
  const boat = posed(posed([{ role, geometry: g }], turnOnto(new Vector3(0, 0, 1), new Vector3(0, 1, 0))), { turn: Math.PI / 2 });
  return [...boat, stuffingFor(boat, random)];
}

/**
 * The filling of a stuffed half (R12 part 3, the stuffed-vegetable construction Part 5 reuses for a
 * tomato, an onion or a mushroom half): a soft mound inside the opening, its edge tucked in from the rim,
 * mounding about a centimetre over the cut edge, lumpy as a spooned filling.
 */
export function stuffingFor(boat: FormPiece[], random: () => number, role = 'pepperFilling'): FormPiece {
  const b = new Box3();
  for (const p of boat) (p.geometry.computeBoundingBox(), b.union(p.geometry.boundingBox!));
  const hx = (b.max.x - b.min.x) / 2, hz = (b.max.z - b.min.z) / 2;
  const depth = b.max.y - b.min.y;
  const sy = Math.min(1.6, depth * 0.38);
  const g = new SphereGeometry(1, 28, 16);
  const ph = random() * 6;
  const pos = g.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const lump = 1 + 0.06 * Math.sin(x * 5.1 + ph) * Math.sin(z * 4.3 - ph) + 0.04 * Math.sin(y * 7 + x * 3);
    pos.setXYZ(i, x * hx * 0.84 * lump, y * sy * lump, z * hz * 0.86 * lump);
  }
  g.computeVertexNormals();
  // (Its top about 0.8 cm over the cut edge, its bottom well inside the shell: never through its wall.)
  g.translate((b.min.x + b.max.x) / 2, b.max.y + Math.min(0.8, sy * 0.55) - sy, (b.min.z + b.max.z) / 2);
  return { role, geometry: withFrame(g, false) };
}

/**
 * A roast chicken breast carved into slices (NEW): pale inside, golden at the crust, laid as a
 * short fan of five slices leaning on each other so their faces show, like the carved steak.
 */
function slicedBreast(role: string, random: () => number): FormPiece[] {
  const L = 6.2;
  const body: Field = (x, y, z) => {
    const t = Math.max(-1, Math.min(1, z / L));
    const w = 3.1 * (1 - 0.28 * Math.max(0, t)) * (1 - 0.12 * t * t);
    const h = 1.5 * (1 - 0.35 * Math.max(0, t)) * (1 - 0.1 * t * t);
    const q = Math.hypot(x / w, Math.max(0, y) / h, Math.min(0, y) / (h * 0.55), z / L);
    return (q - 1) * Math.min(w, h) + 0.05 * Math.sin(x * 1.7 + z * 0.9);
  };
  const n = 5;
  const pieces: FormPiece[] = [];
  const width = (2 * L) / n;
  for (let k = 0; k < n; k++) {
    const z0 = -L + k * width;
    const z1 = z0 + width - 0.12;
    const g = cutBody(body, [[new Vector3(0, 0, 1), z1], [new Vector3(0, 0, -1), -z0]], { reach: L + 0.6, depth: 1.4, rounding: 0.15 });
    g.translate(0, 0, -(z0 + z1) / 2);
    g.rotateX(-0.8 + signed(random) * 0.08);
    g.translate(signed(random) * 0.25, 0, -4.6 + k * (width + 0.2));
    pieces.push({ role, geometry: g });
  }
  return pieces;
}

/**
 * A piece of torn roast chicken (NEW): an irregular pulled strip about 4 cm long, ridged along its
 * fibres, golden where the crust was and pale where it was torn open (the flat top).
 */
function tornChicken(random: () => number): BufferGeometry {
  const half = 1.6 + random() * 0.6;
  const fat = 0.55 + random() * 0.15;
  const ph = random() * 6;
  const bend = signed(random) * 0.12;
  const field: Field = (x0, y, z) => {
    const x = x0 - bend * z * z;
    const along = Math.max(0, Math.abs(z) - half);
    const taper = 1 - 0.35 * (Math.abs(z) / (half + fat)) ** 2;
    const a = Math.atan2(y, x);
    const r = fat * taper * (1 + 0.12 * Math.sin(5 * a + z * 1.3 + ph) + 0.06 * Math.sin(11 * a - z * 2 + ph));
    return Math.hypot(Math.hypot(x / 1.25, y), along) - r;
  };
  return cutBody(field, [[new Vector3(0, 1, 0), fat * 0.35]], { reach: half + fat + 0.4, depth: 0.5, rounding: 0.1 });
}

/**
 * A seared steak carved into thick slices, leaning on each other like fallen dominoes so their rosy
 * cut faces show: one rounded slab, cut five times across, each slice tipped a little.
 */
function slicedSteak(role: string, random: () => number): FormPiece[] {
  // R10 Group 3: about 1 cm slices (a stack of thick blocks read as ham), from a 2.4 cm thick steak,
  // fanned flat and overlapping: each slice leans well back onto the one before it, like shingles,
  // so its pink face, grey-brown band and dark crust all show, along a gentle arc.
  const half = 3.6;
  const slab = boxField(3.6, 1.15, half, 0.85);
  const body: Field = (x, y, z) => slab(x, y, z) + 0.07 * Math.sin(x * 1.3 + 1) * Math.sin(z * 0.8 + 2);
  const n = 7;
  const pieces: FormPiece[] = [];
  const width = (2 * half) / n;
  const lean = 1.08 + random() * 0.06;
  // (Parallel slices this far apart along the run never cut into each other at this lean.)
  const step = (width + 0.02) / Math.cos(lean);
  const fan = 0.05 + random() * 0.03;
  for (let k = 0; k < n; k++) {
    const z0 = -half + k * width;
    const z1 = z0 + width - 0.08;
    const g = cutBody(body, [[new Vector3(0, 0, 1), z1], [new Vector3(0, 0, -1), -z0]], { reach: 4.4, depth: 1.05, rounding: 0.12 });
    g.translate(0, 0, -(z0 + z1) / 2);
    g.rotateX(-lean + signed(random) * 0.03);
    const t = k - (n - 1) / 2;
    g.rotateY(t * fan);
    g.translate(Math.sin(t * fan) * 1.2 + t * t * 0.08 + signed(random) * 0.06, 0, t * step);
    pieces.push({ role, geometry: g });
  }
  // Each slice rests on the plate (they share one floor), the lower edge of one under the next.
  let lo = Infinity;
  for (const p of pieces) {
    p.geometry.computeBoundingBox();
    lo = Math.min(lo, p.geometry.boundingBox!.min.y);
  }
  for (const p of pieces) {
    p.geometry.computeBoundingBox();
    p.geometry.translate(0, lo - p.geometry.boundingBox!.min.y, 0);
  }
  return pieces;
}

/** A toast: a slice of loaf, crumb on top and bottom, crust round its sides. */
function toast(role: string, random: () => number, ingredient: string): FormPiece[] {
  const crumb = ingredient === 'baguette' ? 0 : 0;
  const field = boxField(4, 2.5, 5.5, 1.6);
  const lumpy: Field = (x, y, z) => field(x, y, z) + 0.12 * Math.sin(x * 1.1 + 2) * Math.sin(z * 0.9 + y) + crumb;
  const up = new Vector3(0, 1, 0);
  const geometry = cutBody(lumpy, [[up, 0.85], [up.clone().negate(), 0.85]], { reach: 6.2, depth: 2.5, rounding: 0.25 });
  return posed([{ role, geometry }], { turn: signed(random) * 0.1 });
}

/** A soft mound (mash, a scoop of milk ice, a rösti): a pool with height and soft bumps. */
function mound(role: string, random: () => number, r: number, height: number, dome = 0): FormPiece[] {
  const ph = [random() * 6, random() * 6, random() * 6];
  const geometry = pool({
    outline: wobble(r, [[3, 0.04, ph[0]], [5, 0.025, ph[1]]]),
    at: [0, 0],
    depth: height,
    edge: 0.75,
    floor: () => 0,
    bumps: (x, z, rn) =>
      dome * (1 - rn * rn) +
      (dome ? 0.14 * Math.sin(Math.atan2(z, x) * 3 + Math.hypot(x, z) * 1.6 + ph[1]) * (1 - rn) : 0) +
      (0.18 * Math.sin(x * 2.1 + ph[2]) * Math.sin(z * 1.9 + ph[0]) + 0.1 * Math.sin(x * 4.3 + z * 1.7)) * (1 - rn * 0.5),
    rings: 26,
    segments: 80,
  });
  return [{ role, geometry: withFrame(geometry, false) }];
}

/** A spoon's swoosh of mash: fat where the spoon landed, thinning to a tail, a groove along it. */
function swoosh(random: () => number): BufferGeometry {
  const L = 5.4 + random() * 0.4;
  const W = 2.5 + random() * 0.3;
  const ph = random() * 6;
  const bend = 0.12 + random() * 0.05;
  const geometry = pool({
    at: [0, 0],
    depth: 1.15,
    floor: () => 0,
    edge: 0.6,
    outline: (a) => {
      const along = Math.cos(a); // +1 the fat end, -1 the tail
      const w = W * (0.78 + 0.22 * along) * (1 + 0.04 * Math.sin(a * 7 + ph));
      return 1 / Math.hypot(Math.cos(a) / L, Math.sin(a) / w);
    },
    // The groove the spoon's back pressed along the middle (bending with the stroke), a raised
    // lip either side of it, and the fat end standing a little taller.
    bumps: (x, z, rn) => {
      const mid = z - bend * x * x * 0.2;
      const groove = Math.exp(-((mid / (W * 0.35)) ** 2)) * smoothRange(x, -L * 0.8, L * 0.7);
      return -0.45 * groove + 0.18 * Math.exp(-(((Math.abs(mid) - W * 0.5) / (W * 0.2)) ** 2)) + 0.25 * (x / L) * (1 - rn) + 0.05 * Math.sin(x * 2.3 + ph);
    },
    rings: 24,
    segments: 80,
  });
  return withFrame(geometry, false);
}

/** 1 between a and b, easing to 0 a little outside them. */
function smoothRange(x: number, a: number, b: number): number {
  const s = (t: number) => Math.min(1, Math.max(0, t));
  return s((x - a) / 1.2) * s((b - x) / 1.2);
}

/** A fried egg: a round soft white and a domed yolk. */
function friedEgg(random: () => number): FormPiece[] {
  const white = pool({
    outline: wobble(4.2, [[2, 0.05, random() * 6], [3, 0.04, random() * 6], [5, 0.02, random() * 6]]),
    at: [0, 0],
    depth: 0.5,
    edge: 0.55,
    floor: () => 0,
    bumps: (x, z, rn) => 0.12 * Math.sin(x * 1.3 + 1) * Math.sin(z * 1.1 + 2) * (1 - rn),
    rings: 26,
    segments: 80,
  });
  const yolk = new SphereGeometry(1.45, 36, 22);
  yolk.scale(1, 0.62, 1);
  yolk.translate(0.35, 0.95, -0.1);
  return [
    { role: 'white', geometry: withFrame(white, false) },
    { role: 'yolk', geometry: withFrame(yolk, false) },
  ];
}

/** A small crumble (cheese, butter): a lumpy little stone. */
function crumble(role: string, random: () => number): FormPiece[] {
  const g = new IcosahedronGeometry(0.6 + random() * 0.25, 1);
  const pos = g.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const k = 1 + signed(random) * 0.18;
    pos.setXYZ(i, pos.getX(i) * k, pos.getY(i) * k * 0.75, pos.getZ(i) * k);
  }
  return [{ role, geometry: withFrame(g.toNonIndexed(), false) }];
}

/**
 * A garnish shaving (the user, 2026-11-25: "sprinkle some bits of yellow, golden and white shavings
 * as garnish"): a thin, irregular flake of 3 to 9 mm, lying flat, its foot at y = 0.
 */
export function shaving(role: string, random: () => number): FormPiece {
  const r = 0.16 + random() * 0.28;
  const g = new IcosahedronGeometry(r, 0);
  const pos = g.getAttribute('position');
  const sx = 1 + random() * 0.6;
  for (let i = 0; i < pos.count; i++) {
    const k = 1 + signed(random) * 0.25;
    pos.setXYZ(i, pos.getX(i) * k * sx, pos.getY(i) * 0.22 + r * 0.22, pos.getZ(i) * k * 0.7);
  }
  return { role, geometry: withFrame(g.toNonIndexed(), false) };
}

/** A pantry form at real size, its roles renamed for the dish. */
function pantry(pieces: FormPiece[], names: Record<string, string>): FormPiece[] {
  return inCm(pieces)
    .filter((p) => names[p.role])
    .map((p) => ({ ...p, role: names[p.role] }));
}

/** A herb fleck: a tiny leaf lying flat. */
export function herbLeaf(random: () => number): FormPiece {
  return {
    role: 'herb',
    doubleSided: true,
    geometry: leafPiece({ base: new Vector3(0, 0.02, 0), turn: random() * Math.PI * 2, length: 0.34 + random() * 0.24, width: 0.15 + random() * 0.07, lift: () => 0.02, fold: 0.1, twist: 0, rows: 4, cols: 2 }),
  };
}

/**
 * Build one element. `role` is its first role from `elementLooks` (the others are fixed names).
 * Comes back resting on y = 0, its middle over the origin, at scale 1 (the caller scales it).
 */
/**
 * R10 Group 3, the layer pieces. Each is thin and flat with a known thickness, so it lies on toast,
 * rice or a spread, and later stacks in a sandwich or a burger.
 */
export const LAYER_THICKNESS: Record<string, number> = { halfmoon: 0.4, crumb: 0.7, mince: 0.9, shaving: 0.12, ring: 0.25, spread: 0.3, slice: 0.35, ribbon: 0.6 };

/** A thin half-moon of tomato (0.4 cm) lying flat, its pale seeds set in the face. */
function tomatoHalfmoon(role: string, random: () => number): FormPiece[] {
  const R = 2.7 + random() * 0.3;
  const t = LAYER_THICKNESS.halfmoon;
  const field: Field = (x, y, z) => Math.max(Math.hypot(x, z) * (1 + 0.03 * Math.sin(Math.atan2(z, x) * 5)) - R, Math.abs(y - t / 2) - t / 2, -z);
  const geometry = cutBody(field, [], { reach: R + 0.3, depth: 0.35, rounding: 0 });
  // The face: core in the middle, the skin's red at the rim (uv 0 the middle, 1 the skin).
  const pos = geometry.getAttribute('position');
  const uv = geometry.getAttribute('uv') as BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const r = Math.hypot(pos.getX(i), pos.getZ(i)) / R;
    uv.setX(i, Math.abs(pos.getY(i) - t / 2) < t / 2 - 0.02 ? 1.3 : 0.25 + 0.75 * r * r);
    uv.setY(i, ((Math.atan2(pos.getZ(i), pos.getX(i) + 1e-4) + Math.PI) / (2 * Math.PI)) * 4 + 0.001);
  }
  const pieces: FormPiece[] = [{ role, geometry }];
  // Seeds in two of the half's chambers, a hair proud of the face.
  for (let i = 0; i < 8; i++) {
    const a = (i < 4 ? 0.7 : 2.0) + signed(random) * 0.35;
    const d = R * (0.4 + random() * 0.25);
    const seedG = new SphereGeometry(0.15, 6, 4);
    seedG.scale(1, 0.4, 0.7);
    seedG.rotateY(random() * Math.PI);
    seedG.translate(Math.cos(a) * d, t + 0.01, Math.sin(a) * d);
    pieces.push({ role: 'tomato_seed', geometry: seedG });
  }
  return pieces;
}

/** Small broccoli floret crumbs (about 2.5 cm): a few soft green buds on a stub of stalk. */
function broccoliCrumb(random: () => number): FormPiece[] {
  const buds: [number, number, number, number][] = [];
  const n = 4 + Math.floor(random() * 3);
  for (let i = 0; i < n; i++) {
    const a = random() * Math.PI * 2;
    const d = random() * 0.35;
    buds.push([Math.cos(a) * d * 1.8, 0.6 + random() * 0.25, Math.sin(a) * d * 1.8, 0.5 + random() * 0.14]);
  }
  const field: Field = (x, y, z) => {
    let f = Math.max(Math.hypot(x, z) - 0.22, Math.abs(y - 0.3) - 0.3);
    for (const [bx, by, bz, br] of buds) f = Math.min(f, Math.hypot(x - bx, y - by, z - bz) - br);
    return f + 0.03 * Math.sin(x * 19) * Math.sin(z * 17 + y * 9);
  };
  return [{ role: 'broccoli_florets', geometry: cutBody(field, [], { reach: 1.6, depth: 0.5, rounding: 0 }) }];
}

/** Minced meat (a stir-fry, noodles): a small loose heap of browned crumbs, about 3 cm. */
function minced(role: string, random: () => number): BufferGeometry {
  const lumps: [number, number, number, number][] = [];
  for (let i = 0; i < 9; i++) {
    const a = random() * Math.PI * 2;
    const d = Math.sqrt(random()) * 1.1;
    lumps.push([Math.cos(a) * d, 0.25 + random() * 0.35 * (1 - d / 1.3), Math.sin(a) * d, 0.28 + random() * 0.14]);
  }
  void role;
  const field: Field = (x, y, z) => {
    let f = Infinity;
    for (const [lx, ly, lz, lr] of lumps) f = Math.min(f, Math.hypot(x - lx, y - ly, z - lz) - lr);
    return Math.max(f + 0.04 * Math.sin(x * 11) * Math.sin(z * 13 + y * 7), -y);
  };
  return cutBody(field, [], { reach: 1.7, depth: 0.3, rounding: 0 });
}

/** A cheese-board wedge (R10 Group 3): a 40 degree cut from an 11 cm wheel, 3.2 cm tall, a rind round it, no holes. */
function cheeseWedge(role: string, random: () => number): FormPiece[] {
  const R = 5.4;
  const H = 1.6;
  const angle = 0.65 + random() * 0.1;
  const wheel: Field = (x, y, z) => {
    const r = Math.hypot(x, z);
    return Math.max(r - R, Math.abs(y) - H) + 0.03 * Math.sin(y * 5 + x);
  };
  const n1 = new Vector3(0, 0, -1);
  const n2 = new Vector3(-Math.sin(angle), 0, Math.cos(angle));
  const geometry = cutBody(wheel, [[n1, 0], [n2, 0]], { reach: R + 0.4, depth: 3.2, rounding: 0.2 });
  // Centred on its own middle, lying on its base.
  return posed([{ role, geometry }], { turn: -angle / 2 + Math.PI / 2 + signed(random) * 0.3 });
}

/** A cheese shaving: a thin curled ribbon, about 4 x 1.5 cm and 1 mm thick. */
function cheeseShaving(random: () => number): BufferGeometry {
  const half = 1.8 + random() * 0.5;
  const w = 0.65 + random() * 0.15;
  const curl = 0.18 + random() * 0.1;
  const ph = random() * 6;
  const field: Field = (x, y, z) => {
    const lift = curl * z * z * 0.5 + 0.08 * Math.sin(z * 2.3 + ph);
    const edge = w * (1 + 0.12 * Math.sin(z * 4.1 + ph));
    return Math.max(Math.abs(x) - edge, Math.abs(y - lift) - 0.06, Math.abs(z) - half);
  };
  return cutBody(field, [], { reach: half + 0.5, depth: 0.1, rounding: 0 });
}

/** One thin flat onion ring (0.25 cm), floating or lying on its own. */
function onionRing(role: string, random: () => number): FormPiece {
  const R = 1.4 + random() * 1.1;
  const width = 0.32;
  const t = LAYER_THICKNESS.ring;
  const profile: Vector2[] = [];
  for (let i = 0; i <= 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    profile.push(new Vector2(R + (Math.cos(a) * width) / 2, (Math.sin(a) * t) / 2 + t / 2));
  }
  const g = new LatheGeometry(profile, 48);
  g.scale(1, 1, 0.9 + random() * 0.15);
  const pos = g.getAttribute('position');
  const uv = new Float32Array(pos.count * 2);
  const own = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const across = (Math.hypot(pos.getX(i), pos.getZ(i)) - R) / (width / 2);
    uv[2 * i] = across > 0.55 ? 1.3 : 0.55 + (0.35 * Math.max(0, across + 1)) / 1.55;
    own.set([pos.getX(i), pos.getY(i), pos.getZ(i)], 3 * i);
  }
  g.setAttribute('uv', new BufferAttribute(uv, 2));
  g.setAttribute('ownPos', new BufferAttribute(own, 3));
  return { role, geometry: g };
}

/** A long ribbed romaine leaf (R10 Group 3): a pale crisp rib down the middle, ruffled green tips. */
function romaineLeaf(role: string, random: () => number): FormPiece[] {
  const length = 9 + random() * 1.5;
  const width = 4.2 + random() * 0.6;
  const ph = random() * 6;
  const base = new Vector3(0, 0.05, -length / 2);
  const lift = (d: number) => 0.3 * (d / length) ** 2 + 0.12;
  const leaf = leafPiece({ base, turn: Math.PI / 2, length, width, lift, fold: 0.3, twist: signed(random) * 0.15, rows: 24, cols: 12 });
  const pos = leaf.getAttribute('position');
  const uv = leaf.getAttribute('uv');
  for (let i = 0; i < pos.count; i++) {
    const u = uv.getX(i);
    const v = uv.getY(i) * 2 - 1;
    // Ruffled: the edges wave, more toward the tip; the blade puckers a little between the veins.
    const ruffle = 0.28 * Math.sin(u * 40 + v * 4 + ph) * Math.abs(v) ** 1.4 * (0.3 + 0.7 * u) + 0.05 * Math.sin(u * 22 + ph) * Math.sin(v * 9);
    pos.setY(i, pos.getY(i) + ruffle);
  }
  pos.needsUpdate = true;
  leaf.computeVertexNormals();
  // The rib: a pale, rounded strip down the middle, broad at the stalk end, thinning to the tip.
  const rib = leafPiece({ base: new Vector3(0, 0.1, -length / 2), turn: Math.PI / 2, length: length * 0.85, width: 1.1, lift: (d) => lift(d) + 0.06, fold: -0.35, twist: 0, rows: 16, cols: 4 });
  return [
    { role, geometry: leaf, doubleSided: true },
    { role: 'romaine_rib', geometry: rib, doubleSided: true },
  ];
}

export function makeElement(part: Part, random: () => number, seed: number): FormPiece[] {
  const pieces = builtElement(part, random, seed);
  // (R12 part 2: built to its true length, from the size table: a tomato wedge 4 cm, a steak 14 cm.)
  const l = isComponent(part.ingredient) ? undefined : trueLength(part.ingredient, part.form);
  if (l === undefined || !pieces.length) return pieces;
  let lo = [Infinity, Infinity];
  let hi = [-Infinity, -Infinity];
  for (const p of pieces) {
    const pos = p.geometry.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      lo = [Math.min(lo[0], pos.getX(i)), Math.min(lo[1], pos.getZ(i))];
      hi = [Math.max(hi[0], pos.getX(i)), Math.max(hi[1], pos.getZ(i))];
    }
  }
  const k = l / Math.max(0.01, hi[0] - lo[0], hi[1] - lo[1]);
  return Math.abs(k - 1) < 0.02 ? pieces : posed(pieces, { scale: k });
}

function builtElement(part: Part, random: () => number, seed: number): FormPiece[] {
  const { ingredient, form } = part;
  if (foodAssetsOn()) {
    // The Blender asset for this part, if it has one; else its coded form below.
    const asset = foodPieces(part, random, elementLooks(part, false).map((look) => look.role));
    if (asset) return asset;
  }
  if (isComponent(ingredient)) return makeComponent(ingredient, form, random);
  const role = elementLooks(part, false)[0].role;
  switch (`${ingredient}:${form}`) {
    case 'salmon:fillet':
      // The approved cooked portion, its long side along z.
      return settle(posed([{ role, geometry: salmonFillet(seed, PLATED_PORTION) }], { turn: Math.PI / 2 }));
    case 'salmon:slice': {
      const field = boxField(1.7, 0.28, 3.75, 0.25);
      const wavy: Field = (x, y, z) => field(x, y - 0.18 * Math.sin(z * 0.9 + x * 0.4), z);
      const g = cutBody(wavy, [], { reach: 4.2, depth: 1, rounding: 0 });
      return settle([{ role, geometry: g }]);
    }
    case 'salmon:ribbon': {
      // A thin ribbon folded over itself in soft waves, lying flat (about 6 x 2 cm).
      const phase = random() * 6;
      const field = boxField(1.05, 0.12, 3.1, 0.1);
      const folded: Field = (x, y, z) => field(x, y - 0.42 * Math.max(0, Math.sin(z * 1.9 + phase)) - 0.08 * Math.sin(x * 2 + z), z);
      return settle([{ role, geometry: cutBody(folded, [], { reach: 3.5, depth: 0.3, rounding: 0 }) }]);
    }
    case 'salmon:flake': {
      // An irregular flaked chunk, about 2 cm, its layers showing as ridges.
      const ax = 0.9 + random() * 0.3;
      const ph = random() * 6;
      const field: Field = (x, y, z) => Math.hypot(x / ax, y / 0.55, z / 0.75) - 1 + 0.12 * Math.sin(x * 5 + ph) * Math.sin(z * 4.3) + 0.06 * Math.sin(y * 9 + x * 2);
      return settle([{ role, geometry: cutBody(field, [], { reach: 1.5, depth: 0.6, rounding: 0 }) }]);
    }
    case 'broccoli:half': {
      // A halved floret lying on its cut side (R4: never a whole head standing up like a tree).
      // R8: really halved. Laid on its side, everything below its middle is pressed onto the cut
      // plane, so it lies flat on that face, half as tall, and can never stand up again.
      const floret = posed(pantry(buildBroccoli({ state: 'whole', seed }), { florets: 'broccoli_florets', stalk: 'broccoli_stalk', leaf: 'broccoli_leaf' }), { scale: 0.32 });
      const lying = posed(floret.filter((p) => p.role !== 'broccoli_leaf'), new Matrix4().makeRotationX(Math.PI / 2));
      let lo = Infinity;
      let hi = -Infinity;
      for (const p of lying) {
        p.geometry.computeBoundingBox();
        lo = Math.min(lo, p.geometry.boundingBox!.min.y);
        hi = Math.max(hi, p.geometry.boundingBox!.max.y);
      }
      const cut = (lo + hi) / 2;
      for (const p of lying) {
        const pos = p.geometry.getAttribute('position');
        for (let i = 0; i < pos.count; i++) if (pos.getY(i) < cut) pos.setY(i, cut);
        pos.needsUpdate = true;
        p.geometry.computeVertexNormals();
      }
      return settle(lying);
    }
    case 'tomato:wedge':
      return settle(tomatoWedge(role, random));
    case 'pepper:slice': {
      const field = boxField(0.65, 0.22, 3, 0.2);
      const bent: Field = (x, y, z) => field(x, y - 0.25 * Math.cos(x * 1.6) - 0.15 * Math.sin(z * 0.6), z);
      return settle([{ role, geometry: cutBody(bent, [], { reach: 3.4, depth: 0.5, rounding: 0 }) }]);
    }
    case 'cheese:slice': {
      const field = boxField(2, 0.25, 2.5, 0.2);
      return settle([{ role, geometry: cutBody(field, [], { reach: 3, depth: 0.5, rounding: 0 }) }]);
    }
    case 'steak:done':
    case 'steak:steak':
      return settle(slicedSteak(role, random));
    case 'potato:wedge':
      return settle(posed(cutElement(part, role, random), { scale: 0.68 }));
    case 'pepper:strip':
      return settle([{ role, geometry: pepperStrip(random) }]);
    case 'pepper:half':
      return settle(pepperHalf(role, random));
    case 'chicken:slice':
      return settle(slicedBreast(role, random));
    case 'chicken:torn':
      return settle([{ role, geometry: tornChicken(random) }]);
    case 'chicken:drumstick':
      // True size: 12 x 4 cm (real-world-sizes.json), not the pantry's long 15 cm leg.
      return settle(posed(pantry(buildChicken({ state: 'whole', seed }), { meat_glow: 'chicken_meat_glow', knuckle: 'knuckle' }), { scale: 0.8 }));
    case 'potato:whole':
      return settle(pantry(buildPotato({ state: 'whole', seed }), { skin: role }));
    case 'broccoli:whole':
      return settle(posed(pantry(buildBroccoli({ state: 'whole', seed }), { florets: 'broccoli_florets', stalk: 'broccoli_stalk', leaf: 'broccoli_leaf' }), { scale: 0.5 }));
    case 'cheese:wedge':
      // (R10 Group 3: a cheese-board wedge with a rind, never the pantry's cartoon wedge full of holes.)
      void buildCheese;
      return settle(cheeseWedge('cheese_body', random));
    case 'cheese:shaving':
      return settle([{ role, geometry: cheeseShaving(random) }]);
    case 'tomato:halfmoon':
      return settle(tomatoHalfmoon(role, random));
    case 'broccoli:crumb':
      return settle(broccoliCrumb(random));
    case 'chicken:mince':
    case 'steak:mince':
      return settle([{ role, geometry: minced(role, random) }]);
    case 'onion:ring':
      return settle([onionRing(role, random)]);
    case 'eggs:egg':
      return settle(friedEgg(random));
    case 'blueberries:berry':
      return settle([{ role, geometry: withFrame(oneBlueberry(random), false) }]);
    case 'grapes:berry': {
      const g = new SphereGeometry(1, 28, 20);
      g.scale(0.95 + random() * 0.1, 1.15, 0.95);
      g.rotateZ(Math.PI / 2 + signed(random) * 0.4);
      return settle([{ role, geometry: withFrame(g, true) }]);
    }
    case 'mushroom:half':
    case 'mushroom:slice': {
      const { geometry } = mushroomUpright(0.62 + random() * 0.14, seed % 97, random);
      let m: FormPiece[] = [{ role: 'mushroom', geometry }];
      m = cutPieces(m, knife(new Vector3(0, 0, form === 'slice' ? 0.25 : 0), new Vector3(0, 0, 1)), 'mushroomCut', 'radial');
      if (form === 'slice') m = cutPieces(m, knife(new Vector3(0, 0, -0.25), new Vector3(0, 0, -1)), 'mushroomCut', 'radial');
      return settle(posed(m, { tip: -Math.PI / 2 }));
    }
    case 'romaine:leaf':
      return settle(romaineLeaf(role, random));
    case 'spinach:leaf':
    case 'cabbage:leaf': {
      const big = ingredient !== 'spinach';
      const g = leafPiece({ base: new Vector3(0, 0.05, -3), turn: Math.PI / 2, length: big ? 7 : 6.2, width: big ? 5.5 : 3.4, lift: (d) => 0.5 * (d / (big ? 7 : 6.2)) ** 2 + 0.08, fold: big ? 0.5 : 0.35, twist: signed(random) * 0.2, rows: 10, cols: 6 });
      return settle([{ role, geometry: g, doubleSided: true }]);
    }
    case 'onion:wheel':
      // A full slice of a 7 cm red onion fallen into its separate thin rings (R8, onionRings).
      return settle(onionRings(role, random));
    case 'cheese:crumble':
    case 'butter:crumble':
      return settle(crumble(role, random));
    case 'potato:fries': {
      // One thick-cut fry: a square baton about 1.2 cm across, 6 to 8 cm long, a slight bend.
      const half = 3 + random() * 1;
      const t = 0.55 + random() * 0.1;
      const baton = boxField(t, t, half, 0.22);
      const bend = signed(random) * 0.05;
      const bent: Field = (x, y, z) => baton(x - bend * z * z, y, z);
      return settle([{ role, geometry: cutBody(bent, [], { reach: half + 0.5, depth: 0.6, rounding: 0 }) }]);
    }
    case 'garlic:chip': {
      // A thin slice of a clove, crisp and slightly curled.
      const a2 = 0.75 + random() * 0.2;
      const field: Field = (x, y, z) => Math.max(Math.hypot(x / a2, z / (a2 * 0.72)) - 1, Math.abs(y - 0.12 * (x * x)) - 0.07);
      return settle([{ role, geometry: cutBody(field, [], { reach: 1.1, depth: 0.1, rounding: 0 }) }]);
    }
    case 'butter:cube': {
      // A small pat, about 2 x 1.7 cm and half a centimetre thick, its edges soft.
      const g = cutBody(boxField(1.0, 0.28, 0.85, 0.18), [], { reach: 1.3, depth: 0.4, rounding: 0 });
      return settle([{ role, geometry: g }]);
    }
    case 'baguette:toast':
      return settle(toast(role, random, ingredient));
    case 'avocado:smash':
      // A rough dome 8 cm across, 3 cm tall (real-world-sizes.json), never a puddle.
      return mound(role, random, 4.0, 1.1, 1.9);
    case 'potato:mash':
      // R10 Group 3 (item h): never a big dome on the side. A back-of-the-spoon swoosh on the plate,
      // 11 cm long and a little over a centimetre high, the spoon's groove running along it: a flat
      // base the main sits on or against.
      return [{ role, geometry: swoosh(random) }];
    case 'milk:mash':
      return mound(role, random, 4.2, 2.4);
    case 'potato:rosti':
      // R11 Group 2 (B2): a rösti is a round, flat, golden disc about 12.5 cm across and a centimetre
      // thick, its top a little crisp and uneven (traced from the 17 cm swoosh it came out 7.7 x 17).
      return mound(role, random, 6.25, 1.0, 0.15);
    case 'avocado:half': {
      const body = bodyField('avocado', random);
      const g = cutBody(body, [[new Vector3(0, 0, 1), 0]], { reach: 5.3, depth: 3, rounding: 0.3 });
      const pit = new SphereGeometry(1.5, 28, 18);
      pit.scale(1, 1.15, 0.85);
      pit.translate(0, -0.6, -0.15);
      const pieces = posed(
        [
          { role, geometry: g },
          { role: 'pit', geometry: withFrame(pit, false) },
        ],
        turnOnto(new Vector3(0, 0, 1), new Vector3(0, 1, 0)),
      );
      return settle(pieces);
    }
    case 'butter:cake': {
      // A round sponge, a little domed, its top a soft golden crust (cut level, so the inside shows pale at the rim).
      const field: Field = (x, y, z) => Math.max(Math.hypot(x, z) - 5, Math.abs(y) - 2.2) + 0.0;
      const soft: Field = (x, y, z) => roundBox(field(x, y, z), 0.5) + 0.06 * Math.sin(x * 1.7) * Math.sin(z * 1.9 + y);
      return settle([{ role, geometry: cutBody(soft, [], { reach: 5.8, depth: 2, rounding: 0 }) }]);
    }
    case 'butter:pastry': {
      // A tart shell: a thin round base and a fluted rim standing round it.
      const base: Field = (x, y, z) => Math.max(Math.hypot(x, z) - 7, Math.abs(y) - 0.35);
      const rim: Field = (x, y, z) => {
        const r = Math.hypot(x, z);
        const flute = 0.12 * Math.cos(Math.atan2(z, x + 1e-6) * 28);
        return Math.hypot(r - 6.7 - flute, Math.max(0, Math.abs(y - 0.5) - 0.6)) - 0.45;
      };
      const shell: Field = (x, y, z) => Math.min(base(x, y, z), rim(x, y, z)) - 0.05;
      return settle([{ role, geometry: cutBody(shell, [], { reach: 7.8, depth: 0.5, rounding: 0 }) }]);
    }
    case 'cheese:cake': {
      // A slice of cheesecake: a tall wedge of a round cake, its cut faces pale, its outside baked.
      const body: Field = (x, y, z) => roundBox(Math.max(Math.hypot(x, z) - 7, Math.abs(y) - 2.4), 0.25);
      const a = 0.55;
      const n1 = new Vector3(Math.sin(a), 0, -Math.cos(a));
      const n2 = new Vector3(Math.sin(a), 0, Math.cos(a));
      const g = cutBody(body, [[n1, 0], [n2, 0]], { reach: 7.6, depth: 2.4, rounding: 0.2 });
      return settle(bulgeToFront([{ role, geometry: g }]));
    }
    case 'eggs:omelette': {
      // A folded omelette: a soft half moon, plump in the middle, thin at its curved edge.
      const field: Field = (x, y, z) => Math.max(Math.hypot(x / 6, y / 1.3, z / 6) - 1, -z - 0.2) * 1.3;
      const g = cutBody(field, [], { reach: 6.5, depth: 1.2, rounding: 0 });
      return settle(posed([{ role, geometry: g }], { turn: Math.PI / 2 }));
    }
    case 'milk:pancake': {
      // R11 (1c): turned on a lathe, a smooth rounded rim (the surface-nets grid, a cell a third of
      // its thickness, cut the rim into a saw). A soft dome on top, a seeded gentle wobble round it.
      const R = 6;
      const H = 0.8;
      const e = H / 2;
      const profile: Vector2[] = [];
      for (let i = 0; i <= 8; i++) profile.push(new Vector2(((R - e) * i) / 8, 0.012 * (i / 8) ** 2));
      for (let i = 1; i < 24; i++) {
        const a = -Math.PI / 2 + (i / 24) * Math.PI;
        // A rounded edge, a little squarer than a half circle.
        const c = Math.cos(a);
        const sn = Math.sin(a);
        profile.push(new Vector2(R - e + e * Math.sign(c) * Math.abs(c) ** 0.8, e + e * Math.sign(sn) * Math.abs(sn) ** 0.85));
      }
      for (let i = 8; i >= 0; i--) profile.push(new Vector2(((R - e) * i) / 8 + (i === 0 ? 0.0001 : 0), H + 0.07 * (1 - (i / 8) ** 2)));
      profile[0].x = 0.0001;
      const g = new LatheGeometry(profile, 120);
      const lobes: [number, number, number][] = [[2, 0.012, random() * 6], [3, 0.014, random() * 6], [5, 0.008, random() * 6]];
      const pos = g.getAttribute('position');
      const uv = new Float32Array(pos.count * 2);
      const own = new Float32Array(pos.count * 3);
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const z = pos.getZ(i);
        const a = Math.atan2(z, x);
        const k = 1 + lobes.reduce((sum, [n, amount, phase]) => sum + amount * Math.cos(n * a + phase), 0);
        pos.setXYZ(i, x * k, pos.getY(i), z * k);
        // Golden on top and underneath, pale round its edge.
        uv[2 * i] = Math.min(1.2, Math.hypot(x, z) / R);
        own.set([x * k, pos.getY(i), z * k], 3 * i);
      }
      g.setAttribute('uv', new BufferAttribute(uv, 2));
      g.setAttribute('ownPos', new BufferAttribute(own, 3));
      g.deleteAttribute('normal');
      // (The lathe's seam welded, so the rim shades as one smooth band.)
      return settle([{ role, geometry: mergeVertices(g, 1e-4) }]);
    }
    case 'cabbage:roll': {
      // A stuffed cabbage leaf, rolled: a plump soft log, its leaf wrinkles running round it.
      const field: Field = (x, y, z) => {
        const along = Math.max(0, Math.abs(z) - 2.4);
        return Math.hypot(x, y, along) - 1.8 - 0.08 * Math.sin(z * 3 + x) - 0.05 * Math.sin(Math.atan2(y, x) * 5);
      };
      return settle([{ role, geometry: cutBody(field, [], { reach: 4.6, depth: 1.5, rounding: 0 }) }]);
    }
    case 'chicken:skewer':
    case 'steak:skewer':
    case 'salmon:skewer': {
      // A wooden skewer with pieces threaded along it, turn about, all at one height.
      const stick = new CylinderGeometry(0.18, 0.18, 24, 10);
      stick.rotateX(Math.PI / 2);
      stick.translate(0, 1.8, 0);
      const pieces: FormPiece[] = [{ role: 'skewer', geometry: withFrame(stick, false) }];
      const order = SKEWERS[ingredient];
      for (let k = 0; k < 6; k++) {
        const p = order[k % order.length];
        let el = makeElement(p, random, seed + k * 31);
        const size = p.form === 'berry' ? 2.8 : p.form === 'slice' ? 3.2 : 3.6;
        let ex = 0;
        for (const q of el) {
          q.geometry.computeBoundingBox();
          const b = q.geometry.boundingBox!;
          ex = Math.max(ex, b.max.x - b.min.x, b.max.z - b.min.z, b.max.y - b.min.y);
        }
        el = posed(el, { scale: size / Math.max(0.1, ex), turn: random() * 6, tip: signed(random) * 0.3 });
        // Centred on the stick: its middle at the stick's height.
        let minY = Infinity, maxY = -Infinity;
        for (const q of el) { q.geometry.computeBoundingBox(); minY = Math.min(minY, q.geometry.boundingBox!.min.y); maxY = Math.max(maxY, q.geometry.boundingBox!.max.y); }
        pieces.push(...posed(el, { at: [0, 1.8 - (minY + maxY) / 2, -9 + k * 3.6] }));
      }
      return settle(pieces);
    }
    case 'pepper:whole':
    case 'tomato:whole':
    case 'apple:whole':
    case 'pear:whole':
    case 'avocado:whole':
    case 'lemon:whole':
    case 'lime:whole': {
      // A whole fruit: its smooth body, painted all in its skin's colour.
      const body = bodyField(ingredient, random);
      const b = BODY[ingredient] ?? { r: 2.5, h: 2.5 };
      const g = cutBody(body, [], { reach: Math.max(b.r, b.long ?? b.h) * 1.1, depth: 1, rounding: 0 });
      const uv = g.getAttribute('uv') as BufferAttribute;
      for (let i = 0; i < uv.count; i++) uv.setX(i, 1.3);
      return settle([{ role, geometry: g }]);
    }
    default:
      return settle(cutElement(part, role, random));
  }
}

/** The whole-plate parts: tableware's looks. */
export const PLATE_LOOK: Record<string, RoleLook> = {
  plate: { role: 'plate', family: 'porcelain', skin: { ...CERAMIC_SKIN, amount: 0.12, pale: '#ece8e2' } },
  bowl: { role: 'plate', family: 'porcelain', skin: { ...CERAMIC_SKIN, amount: 0.12, pale: '#ece8e2' } },
  slate: { role: 'plate', family: 'slate', skin: { ...CERAMIC_SKIN, pale: '#b9b1a4' } },
  board: { role: 'board', family: 'wood', skin: NO_SKIN },
  round: { role: 'board', family: 'wood', skin: NO_SKIN },
};

/** Sauces, bases and drinks: their family. */
export const BASE_FAMILY: Record<string, FamilyId> = {
  'pool:citrus-oil': 'citrus-oil',
  'pool:brown-butter': 'brown-butter',
  'pool:honey': 'honey',
  'pool:chili': 'chili-oil',
  'pool:tomato-sauce': 'tomato-sauce',
  'pool:cream': 'cream-sauce',
  'pool:herb-oil': 'herb-oil',
  'pool:berry-sauce': 'berry-sauce',
  'pool:cheese-sauce': 'cheese-sauce',
  'pool:jus': 'jus',
  'soup:potato': 'soup-potato',
  'soup:tomato': 'soup-tomato',
  'soup:cream': 'cream-sauce',
  'soup:pudding': 'cream',
  'soup:spinach': 'green-gravy',
  'soup:pepper': 'drink-orange',
  'mash:potato': 'mash',
  'mash:risotto': 'cooked-rice',
  // R11 Group 2 (B2): a stew's sauce body.
  'soup:stew-red': 'tomato-sauce',
  'soup:stew-brown': 'jus',
  'soup:stew-green': 'green-gravy',
  // (A gratin or bake: its browned top; the layers under it have their own looks.)
  ...Object.fromEntries(['potato', 'broccoli', 'cabbage', 'spinach', 'mushroom', 'tomato'].flatMap((v) => [[`bake:${v}`, 'oven-baked'], [`bake:${v}:cheese`, 'oven-baked']])),
  'leaves:cabbage': 'cabbage',
  'leaves:romaine': 'romaine',
  'leaves:spinach': 'spinach',
  'drink:avocado': 'avocado-flesh',
  'drink:strawberry': 'drink-pink',
  'drink:orange': 'drink-orange',
  'drink:blueberry': 'drink-purple',
  'drink:watermelon': 'drink-pink',
  'drink:tomato': 'drink-red',
  'drink:green': 'drink-green',
  'drink:grape': 'drink-pale',
  // Drinks from any juicable hero, and savoury glasses (the fix list, 2026-11-25).
  'drink:apple': 'drink-gold',
  'drink:pear': 'drink-pale',
  'drink:peach': 'drink-orange',
  'drink:lemon': 'drink-pale',
  'drink:lime': 'drink-green',
  'drink:pepper': 'drink-orange',
  'drink:spinach': 'drink-green',
  'drink:milk': 'cream',
  'drink:horchata': 'cream',
  'drink:consomme': 'drink-gold',
  'drink:bloody': 'drink-red',
  'pool:caramel': 'caramel',
  'pool:maple': 'maple',
  rice: 'cooked-rice',
};
