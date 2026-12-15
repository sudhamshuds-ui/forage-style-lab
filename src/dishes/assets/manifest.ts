/**
 * The Blender food assets: which family file replaces which coded form, and with which variants.
 * Families and variants are described in `docs/forage-specs/blender-asset-list.md`, modelled by the
 * scripts in `assets-src/`, and exported to `public/assets/food/<id>.glb`.
 */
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
  /** Keyed by `ingredient:form`, as in elements.ts and components.ts. */
  forms: Record<string, AssetForm>;
}

const SCOOP: AssetForm = { variants: ['v01', 'v02', 'v03', 'v04', 'v05'], weights: { v01: 1.2, v05: 0.8 }, single: ['v05'], roleMap: { scoop: 0 }, turn: 180, scale: 0.94 };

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
    sizeCm: { v01: [4.5, 4.4, 3.8], v02: [4.5, 4.6, 3.8], v03: [6.2, 3.2, 2.9], v04: [4.5, 4.7, 3.8], v05: [7.4, 4.7, 4.5] },
    islands: { v05: 2 },
    forms: { 'quenelle:ice-cream': SCOOP, 'quenelle:custard': SCOOP },
  },
  {
    id: 'mushroom-cut',
    file: 'mushroom-cut.glb',
    status: 'ready',
    triangles: 1500,
    sizeCm: { v01: [4.0, 4.0, 0.5], v02: [3.9, 4.4, 0.5], v03: [4.2, 3.7, 0.45], v04: [3.8, 4.4, 2.85], v05: [3.8, 4.4, 2.0], v06: [4.0, 3.2, 2.85], v07: [3.8, 4.1, 0.55], v08: [3.0, 3.0, 2.8] },
    // (A slice has two cut faces, a quarter's two meet along its edge.)
    islands: { v01: 2, v02: 2, v03: 2, v07: 2 },
    forms: {
      'mushroom:slice': { variants: ['v01', 'v02', 'v03', 'v07'], turn: 8, ownNumber: true },
      'mushroom:half': { variants: ['v04', 'v05', 'v06'], weights: { v04: 1.4 }, turn: 8, ownNumber: true },
    },
  },
];
