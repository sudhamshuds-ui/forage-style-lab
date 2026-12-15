/**
 * The Blender food assets: which family file replaces which coded form, and with which variants.
 * Families and variants are described in `docs/forage-specs/blender-asset-list.md`, modelled by the
 * scripts in `assets-src/`, and exported to `public/assets/food/<id>.glb`.
 */
import type { RoleLook } from '../compose/elements';
import { FLESH_SKIN, SAUCE_SKIN } from '../../shading/effects/skinTexture';

export interface AssetForm {
  /** The variants this form may use (a variant in the file but in no form is kept for later wiring). */
  variants: string[];
  /** How often each comes up against the others (default 1). */
  weights?: Record<string, number>;
  /** Variants only used when the dish has one of this part (a pair of scoops never sits beside another). */
  single?: string[];
  /** Mesh name to role; a number is that place in the part's own `elementLooks` roles. Default: the mesh's name. */
  roleMap?: Record<string, string | number>;
  /** How far a piece may be turned either way (degrees); 180 is any way round. */
  turn: number;
  /** Scaled by this (a herb is modelled whole, and plated small). */
  scale?: number;
  /** Each piece gets its own number in its frame's height (the mushroom skin's whole tens). */
  ownNumber?: boolean;
  /** Changes to the part's looks (in its `elementLooks` order), only while the asset is used. The roles stay. */
  looks?: Partial<Omit<RoleLook, 'role'>>[];
}

export interface AssetFamily {
  id: string;
  /** Under `assets/food/`. */
  file: string;
  status: 'off' | 'ready';
  /** Most triangles a variant may have. */
  triangles: number;
  /** Each variant's modelled size in cm: long side (z), across (x), height. */
  sizeCm: Record<string, [number, number, number]>;
  /** Separate bodies in a variant, when more than one (each mesh counts its own). */
  islands?: Record<string, number>;
  /** Variants that are open leaf shells, painted on both sides; every other one is a closed body. */
  thin?: string[];
  /** Keyed by `ingredient:form`, as in elements.ts and components.ts; `smear:*` is every sauce. */
  forms: Record<string, AssetForm>;
}

// (Vanilla, matte and calm: the sauce skin's washes over a cream with a lilac shade read as a patterned ball.)
const SCOOP: AssetForm = { looks: [{ family: 'vanilla-ice', skin: { ...SAUCE_SKIN, amount: 0.12 }, glossy: false }], variants: ['v01', 'v02', 'v03', 'v04', 'v05'], weights: { v01: 1.2, v05: 0.8 }, single: ['v05'], roleMap: { scoop: 0 }, turn: 180, scale: 0.94 };

/** A cooked mushroom: light-brown skin (never the roast ramp's orange), a cream cut face browned at its edge. */
const MUSHROOM_LOOKS: AssetForm['looks'] = [
  { family: 'cooked-mushroom', skin: { kind: 'mushroom', size_mm: 2, amount: 0.75 } },
  { family: 'roast-chicken', skin: { ...FLESH_SKIN, pale: '#fbf0d8', green: '#6b3f26', seared: 0.35 } },
];

/** Herbs are modelled at true size and plated at about 60%, as picked small leaves: the garnish layer
 * then scales its own by 1.9. */
const HERB_SCALE = 0.6 / 1.9;

export const FOOD_ASSETS: AssetFamily[] = [
  {
    id: 'herb-garnish',
    file: 'herb-garnish.glb',
    status: 'ready',
    triangles: 2500,
    sizeCm: { v01: [2.6, 1.85, 0.8], v02: [1.75, 1.9, 0.55], v03: [1.9, 1.95, 0.25], v04: [1.65, 2.75, 0.7], v05: [3.15, 0.85, 0.35], v06: [3.1, 2.15, 0.3], v07: [2.4, 1.9, 0.23] },
    thin: ['v01', 'v02', 'v03', 'v04', 'v05', 'v06'],
    islands: { v01: 2, v03: 7, v04: 4, v05: 10, v06: 37, v07: 6 },
    forms: {
      'herb:basil': { variants: ['v01', 'v02'], turn: 180, scale: HERB_SCALE },
      'herb:parsley': { variants: ['v03'], turn: 180, scale: HERB_SCALE * 1.15 },
      'herb:mint': { variants: ['v04'], turn: 180, scale: HERB_SCALE },
      'herb:thyme': { variants: ['v05'], turn: 180, scale: HERB_SCALE },
      'herb:dill': { variants: ['v06'], turn: 180, scale: HERB_SCALE },
      'herb:chive': { variants: ['v07'], turn: 180, scale: 0.6 },
    },
  },
  {
    id: 'scoop-set',
    file: 'scoop-set.glb',
    status: 'ready',
    triangles: 2500,
    sizeCm: { v01: [4.45, 4.4, 3.8], v02: [4.45, 4.5, 3.75], v03: [6.2, 3.2, 2.9], v04: [4.5, 4.7, 3.8], v05: [7.4, 4.7, 4.5] },
    islands: { v05: 2 },
    forms: { 'quenelle:ice-cream': SCOOP, 'quenelle:custard': SCOOP },
  },
  {
    id: 'mushroom-cut',
    file: 'mushroom-cut.glb',
    status: 'ready',
    triangles: 1500,
    sizeCm: { v01: [4.05, 4.05, 0.7], v02: [3.9, 4.4, 0.75], v03: [4.2, 3.75, 0.67], v04: [3.75, 4.4, 1.7], v05: [3.8, 4.4, 2.05], v06: [2.3, 4.05, 2.2], v07: [3.8, 4.1, 0.72], v08: [3.0, 3.0, 2.8], v09: [3.8, 4.3, 1.65] },
    // (A slice has two cut faces, a quarter's two meet along its edge.)
    islands: { v01: 2, v02: 2, v03: 2, v07: 2 },
    forms: {
      'mushroom:slice': { variants: ['v01', 'v02', 'v03', 'v07'], turn: 8, ownNumber: true, looks: MUSHROOM_LOOKS },
      // (v05, a half face down, and v06, a quarter, can turn their plain backs to the camera: kept in the file for later.)
      'mushroom:half': { variants: ['v04', 'v09'], turn: 8, ownNumber: true, looks: MUSHROOM_LOOKS },
    },
  },
  {
    id: 'tuile-crisp',
    file: 'tuile-crisp.glb',
    status: 'ready',
    triangles: 2500,
    sizeCm: { v01: [7.3, 3.5, 1.4], v02: [6.8, 3.1, 0.34], v03: [7.8, 1.15, 1.1], v04: [4.65, 2.55, 0.48], v05: [5.5, 2.2, 0.52], v06: [6.15, 3.75, 1.3], v07: [4.9, 4.8, 0.37], v08: [3.1, 3.3, 1.5] },
    islands: { v06: 3, v08: 6 },
    forms: {
      'tuile:pastry': { variants: ['v01', 'v02', 'v03', 'v06', 'v07'], weights: { v01: 1.5, v07: 0.7 }, roleMap: { crisp: 0 }, turn: 8 },
      // (Glassy amber, as caramel sets. v08, the spun nest, is kept for later: these dishes say brittle or praline.)
      'tuile:caramel': { variants: ['v04', 'v05'], roleMap: { crisp: 0 }, turn: 8, looks: [{ skin: { ...FLESH_SKIN, pale: '#f5b25c', green: '#a8551a' }, glossy: true }] },
    },
  },
  {
    id: 'cream-set',
    file: 'cream-set.glb',
    status: 'ready',
    triangles: 2500,
    sizeCm: { v01: [2.6, 2.6, 2.25], v02: [2.8, 2.8, 1.15], v03: [3.0, 2.8, 2.3], v04: [3.6, 1.9, 1.6], v05: [5.35, 1.4, 0.86] },
    // (v05, the piped line, is kept for later: the same part is a drink's cap of cream.)
    forms: { 'whip:cream': { variants: ['v01', 'v02', 'v03', 'v04'], weights: { v01: 1.4 }, roleMap: { cream: 0 }, turn: 180 } },
  },
  {
    id: 'sauce-marks',
    file: 'sauce-marks.glb',
    status: 'ready',
    triangles: 2500,
    sizeCm: { v01: [9.0, 2.1, 0.46], v02: [7.75, 2.15, 0.27], v03: [5.8, 1.45, 0.36], v04: [9.1, 2.55, 0.31], v05: [7.45, 2.1, 0.21], v06: [4.5, 2.2, 1.6], v07: [4.1, 4.1, 0.97], v08: [3.65, 1.8, 0.26] },
    islands: { v02: 8, v03: 5, v08: 5 },
    forms: {
      // (The words say a swipe of sauce: v05, a drizzle, and v08, a splatter, wait for dishes that name them.)
      'smear:*': { variants: ['v01', 'v02', 'v03', 'v04'], weights: { v01: 1.5 }, roleMap: { sauce: 0 }, turn: 8 },
      'puree:*': { variants: ['v06', 'v07'], roleMap: { sauce: 0 }, turn: 180 },
    },
  },
  {
    id: 'garnish-micro',
    file: 'garnish-micro.glb',
    status: 'ready',
    triangles: 1500,
    sizeCm: { v01: [0.82, 0.87, 0.09], v02: [0.86, 0.91, 0.37], v03: [0.59, 0.6, 0.4], v04: [1.56, 1.23, 0.4], v05: [1.22, 0.81, 0.27], v06: [1.04, 1.11, 0.34], v07: [0.66, 0.72, 0.16], v08: [0.74, 0.68, 0.18] },
    thin: ['v04', 'v05', 'v06'],
    islands: { v01: 3, v02: 3, v04: 4, v05: 2, v06: 3, v07: 2, v08: 3 },
    forms: {
      'garnish:oil-dot': { variants: ['v01'], roleMap: { bit: 0 }, turn: 180 },
      'garnish:gel': { variants: ['v02', 'v03'], roleMap: { bit: 0 }, turn: 180 },
      // (A spoonful of jam is laid bead by bead.)
      'garnish:bead': { variants: ['v03'], roleMap: { bit: 0 }, turn: 180 },
      'garnish:microherb': { variants: ['v04', 'v05', 'v06'], roleMap: { bit: 0 }, turn: 180 },
      'garnish:ring': { variants: ['v07', 'v08'], roleMap: { bit: 0 }, turn: 180 },
    },
  },
];
