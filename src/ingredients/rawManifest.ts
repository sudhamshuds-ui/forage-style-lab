/**
 * The raw ingredients modelled in Blender (assets-src/raw_<id>.py, exported to
 * `public/assets/food/raw-<id>.glb`), read by rawAssets.ts. One file each; a file holds ONE member of
 * the ingredient (one strawberry, one peach) in one variant per member, so the three berries differ.
 * An ingredient with one member has one variant: its seed never changes.
 */

/** One role of the coded form: which maps its skin reads, and how its pieces are drawn. */
export interface RawRole {
  role: string;
  /** The piece has a map (uv), its own frame (`ownPos`), a leaf map: only what the coded piece has. */
  uv?: boolean;
  own?: boolean;
  leafMap?: boolean;
  /** Thin and open (a leaf): painted on both sides. */
  doubleSided?: boolean;
  /** A skin lying on another piece, always drawn in front of it (a cheese's rind). */
  decal?: boolean;
  seeThrough?: number;
  noShadow?: boolean;
  /** Painted as crystal-white glass (src/dishes/kit/crystal.ts), a solid block of it: its clear white, and a soft silver line where it turns away. */
  crystal?: boolean;
}

export interface RawAsset {
  id: string;
  /** Under `assets/food/`. */
  file: string;
  /** 'off': not modelled yet, or not good enough: the coded form is used. */
  status: 'off' | 'ready';
  /** In the coded form's order: the first is the hero. */
  roles: RawRole[];
  variants: number;
}

const leaf: RawRole = { role: 'leaf', uv: true, doubleSided: true };
const stem: RawRole = { role: 'stem' };

const raw = (id: string, roles: RawRole[], status: RawAsset['status'] = 'off', variants = 1): RawAsset => ({ id, file: `raw-${id}.glb`, status, roles, variants });

export const RAW_ASSETS: RawAsset[] = [
  // (The coded apple's leaf has no map; this one has, for the leaf skin every other leaf wears.)
  raw('apple', [{ role: 'skin' }, stem, leaf], 'off'),
  raw('lemon', [{ role: 'peel' }], 'ready'),
  raw('orange', [{ role: 'peel' }, { role: 'calyx' }, stem, leaf], 'ready'),
  raw('lime', [{ role: 'peel_glow', uv: true, own: true }, stem, leaf], 'ready'),
  raw('pear', [{ role: 'skin_glow', uv: true, own: true }, stem, leaf], 'ready'),
  raw('peach', [{ role: 'skin_glow', uv: true, own: true }, stem, leaf], 'ready', 2),
  raw('strawberry', [{ role: 'berry_glow' }, { role: 'calyx', uv: true, doubleSided: true }, stem], 'ready', 3),
  raw('grapes', [{ role: 'berry_glow', uv: true }, stem], 'ready'),
  raw('blueberries', [{ role: 'berry', uv: true }], 'ready'),
  raw('watermelon', [{ role: 'flesh_glow', uv: true }, { role: 'seeds' }], 'ready'),
  raw('tomato', [{ role: 'skin_glow', uv: true, own: true }, { role: 'calyx', uv: true, doubleSided: true }, { role: 'star' }, stem], 'off'),
  raw('broccoli', [{ role: 'florets' }, { role: 'stalk' }, leaf], 'ready'),
  raw('spinach', [{ role: 'blade', uv: true, own: true }], 'ready'),
  raw('romaine', [{ role: 'head', uv: true, own: true, leafMap: true }], 'ready'),
  raw('cabbage', [{ role: 'head', uv: true, own: true, leafMap: true }], 'ready'),
  raw('avocado', [{ role: 'skin_glow', uv: true, own: true }, stem, { role: 'pit' }], 'ready'),
  raw('onion', [{ role: 'bulb_glow', uv: true, own: true }, { role: 'tip' }, { role: 'roots' }], 'ready'),
  raw('garlic', [{ role: 'bulb', uv: true, own: true }], 'ready'),
  raw('potato', [{ role: 'skin', uv: true, own: true }], 'ready', 2),
  raw('mushroom', [{ role: 'cap', uv: true, own: true }], 'ready'),
  raw('pepper', [{ role: 'body_glow', uv: true }, { role: 'calyx' }, stem], 'ready'),
  raw('baguette', [{ role: 'crust' }, { role: 'crumb' }], 'ready'),
  raw('cheese', [{ role: 'cheese' }, { role: 'rind', doubleSided: true, decal: true }], 'off'),
  raw('butter', [{ role: 'butter' }, { role: 'curl' }, { role: 'paper', doubleSided: true }], 'ready'),
  raw('rice', [{ role: 'rice', uv: true }, { role: 'bowl', uv: true }], 'ready'),
  raw('milk', [{ role: 'carton', uv: true }, { role: 'cap' }], 'ready'),
  raw('sauce', [{ role: 'sauce_glow' }, { role: 'glass', crystal: true }, { role: 'collar' }, { role: 'cap' }, { role: 'label', uv: true, doubleSided: true }], 'ready'),
  raw('steak', [{ role: 'meat', uv: true }, { role: 'bone' }], 'ready'),
  raw('chicken', [{ role: 'meat_glow', uv: true }, { role: 'knuckle', uv: true }], 'ready'),
  raw('salmon', [{ role: 'flesh_glow', uv: true, own: true }], 'ready'),
  raw('eggs', [{ role: 'egg', uv: true, own: true }, { role: 'tray', uv: true }], 'ready'),
];
