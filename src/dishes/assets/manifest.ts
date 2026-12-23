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
  // (The polish round, P3: sauce poured over food, laid on it by kit/pourOver.ts.)
  {
    id: 'sauce-pour',
    file: 'sauce-pour.glb',
    status: 'ready',
    triangles: 3000,
    sizeCm: { v01: [6.87, 6.86, 0.54], v02: [6.64, 7.73, 0.54], v03: [11.88, 13.71, 0.52], v04: [14.18, 12.63, 0.52], v05: [8.76, 8.55, 0.58], v06: [8.48, 8.95, 0.58], v07: [8.85, 9.71, 0.65], v08: [6.09, 4.91, 0.46], v09: [4.54, 5.16, 0.45] },
    forms: {},
  },
  // (Light painted on the drinks' five glasses, kit/crystal.ts; `frame` is each glass's own outside, never drawn.)
  {
    id: 'glass-paint',
    file: 'glass-paint.glb',
    status: 'ready',
    triangles: 2600,
    sizeCm: { v01: [6.2, 6.2, 13.5], v02: [8.3, 8.3, 8.5], v03: [10.4, 10.4, 11.7], v04: [8.2, 8.2, 21], v05: [6.81, 6.8, 12.1] },
    forms: {},
  },
  // (The polish round, P1 and P7: a pinch of chilli flakes or cracked pepper, curls of lemon zest.)
  {
    id: 'garnish-fleck',
    file: 'garnish-fleck.glb',
    status: 'ready',
    triangles: 300,
    sizeCm: { v01: [0.6, 0.43, 0.09], v02: [0.57, 0.42, 0.09], v03: [0.25, 0.18, 0.18], v04: [0.86, 0.39, 0.22], v05: [0.96, 0.33, 0.21] },
    forms: {
      'spice:flake': { variants: ['v01', 'v02', 'v03'], roleMap: { bit: 0 }, turn: 180 },
      'spice:zest': { variants: ['v04', 'v05'], roleMap: { bit: 0 }, turn: 180 },
    },
  },
  // ---- The final round: small pieces, filling masses and leaves, never a big cube ----
  {
    id: 'fill-bits',
    file: 'fill-bits.glb',
    status: 'ready',
    triangles: 700,
    sizeCm: { v01: [0.54, 0.65, 0.53], v02: [0.51, 0.71, 0.48], v03: [0.62, 0.56, 0.59], v04: [1.15, 0.71, 0.63], v05: [1.14, 0.78, 0.66], v06: [0.89, 0.92, 0.65], v07: [1.66, 0.49, 0.20], v08: [1.67, 0.66, 0.20], v09: [2.32, 0.96, 0.48], v10: [2.32, 1.02, 0.48], v11: [1.26, 0.82, 0.36], v12: [1.46, 0.82, 0.37], v13: [1.33, 0.48, 0.24], v14: [1.64, 0.55, 0.24], v15: [1.20, 1.10, 0.34], v16: [1.14, 0.99, 0.56], v17: [1.22, 0.94, 0.55], v18: [0.86, 0.81, 0.96], v19: [0.82, 0.79, 0.99], v20: [1.18, 1.27, 0.20], v21: [1.18, 1.15, 0.20], v22: [1.10, 0.82, 0.14], v23: [0.79, 0.82, 0.83] },
    islands: { v15: 5, v18: 6, v19: 6 },
    forms: {
      '*:dice': { variants: ['v01', 'v02', 'v03'], roleMap: { bit: 0 }, turn: 180 },
      '*:chunk': { variants: ['v04', 'v05', 'v06'], roleMap: { bit: 0 }, turn: 180 },
      '*:grated': { variants: ['v07', 'v08'], roleMap: { bit: 0 }, turn: 180 },
      '*:shred': { variants: ['v09', 'v10'], roleMap: { bit: 0 }, turn: 180 },
      '*:flakes': { variants: ['v11', 'v12'], roleMap: { bit: 0 }, turn: 180 },
      '*:sliver': { variants: ['v13', 'v14'], roleMap: { bit: 0 }, turn: 180 },
      '*:grain': { variants: ['v15'], roleMap: { bit: 0 }, turn: 180 },
      '*:guac': { variants: ['v16', 'v17'], roleMap: { bit: 0 }, turn: 180 },
      '*:curd': { variants: ['v16', 'v17'], roleMap: { bit: 0 }, turn: 180 },
      '*:morsel': { variants: ['v16', 'v17'], roleMap: { bit: 0 }, turn: 180 },
      '*:tip': { variants: ['v18', 'v19'], roleMap: { bit: 0 }, turn: 180 },
      '*:sliced': { variants: ['v20', 'v21'], roleMap: { bit: 0 }, turn: 180 },
      '*:flat': { variants: ['v22'], roleMap: { bit: 0 }, turn: 180 },
      '*:pearl': { variants: ['v23'], roleMap: { bit: 0 }, turn: 180 },
    },
  },
  {
    id: 'fill-mass',
    file: 'fill-mass.glb',
    status: 'ready',
    triangles: 4000,
    sizeCm: { v01: [10.32, 9.79, 2.88], v02: [11.05, 2.14, 2.09], v03: [10.00, 10.04, 0.98], v04: [10.03, 10.02, 0.99], v05: [9.95, 9.90, 2.48], v06: [9.83, 9.87, 4.39], v07: [9.40, 9.40, 1.08], v08: [6.89, 6.31, 2.05] },
    islands: { v08: 17 },
    forms: {
      'cheese:sheet': { variants: ['v07'], roleMap: { base: 0 }, turn: 8 },
      'eggs:scramble': { variants: ['v08'], roleMap: { base: 0 }, turn: 180 },
    },
  },
  // (A leftover beside a dish, in one neat small pile: matchsticks of apple and pear, small dice of other fruit.)
  {
    id: 'side-piles',
    file: 'side-piles.glb',
    status: 'ready',
    triangles: 6000,
    sizeCm: { v01: [5.90, 5.70, 2.17], v02: [5.33, 5.15, 1.92] },
    islands: { v01: 73, v02: 59 },
    forms: {
      '*:sticks': { variants: ['v01'], roleMap: { pile: 0 }, turn: 180 },
      '*:heaped': { variants: ['v02'], roleMap: { pile: 0 }, turn: 180 },
    },
  },
  {
    id: 'leaf-forms',
    file: 'leaf-forms.glb',
    status: 'ready',
    triangles: 5000,
    sizeCm: { v01: [10.10, 9.88, 1.31], v02: [10.41, 10.28, 1.42], v03: [10.14, 9.81, 3.79], v04: [8.79, 9.33, 2.61], v05: [7.72, 8.16, 1.78] },
    islands: { v03: 25, v04: 27, v05: 35 },
    forms: {
      '*:frill': { variants: ['v01'], roleMap: { leaf: 0 }, turn: 180 },
      '*:frillsquare': { variants: ['v02'], roleMap: { leaf: 0 }, turn: 0 },
      'romaine:salad': { variants: ['v03'], roleMap: { leaf: 0 }, turn: 180 },
      'cabbage:salad': { variants: ['v03'], roleMap: { leaf: 0 }, turn: 180 },
      'spinach:salad': { variants: ['v04'], roleMap: { leaf: 0 }, turn: 180 },
      '*:tuft': { variants: ['v05'], roleMap: { leaf: 0 }, turn: 180 },
    },
  },
  {
    id: 'salmon-cut',
    file: 'salmon-cut.glb',
    status: 'ready',
    triangles: 2600,
    sizeCm: { v01: [6.22, 3.36, 0.68], v02: [5.87, 3.09, 0.72], v03: [7.02, 3.52, 1.65] },
    islands: { v01: 6, v02: 6, v03: 6 },
    forms: {
      'salmon:sashimi': { variants: ['v01', 'v02'], roleMap: { flesh: 0, fat: 1 }, turn: 0 },
      'salmon:nigiri': { variants: ['v03'], roleMap: { flesh: 0, fat: 1 }, turn: 0 },
    },
  },
];
