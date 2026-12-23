import type { FormPiece } from '../../ingredients/forms/kit/piece';
import type { RoleLook } from '../compose/elements';
import { RIM_SKIN } from '../../shading/effects/skinTexture';

/**
 * Crystal-white glass, as this painter paints it (the user's pick, Variant C, "like crystal white"): a clear white
 * body, light laid on it as bowed shapes, and a soft silver line where the walls turn away. Nothing is mirrored and
 * nothing is pure white. Only with the Blender assets on.
 *
 * The walls' own surfaces make the line: their outside its outline, their inside its inner edge, so both follow any
 * glass whatever its shape. The light is modelled in Blender (`lights` in assets-src/hero_kit.py).
 */
export const CRYSTAL: Record<string, number> = {
  glass2: 0.16,
  glassBase: 0.42,
  glassRim2: 0.6,
  glassEdgeWide: 0.24,
  glassEdge: 0.6,
  glassStand: 0.6,
  glassStem: 0.62,
  glassHem: 0.5,
  glassLight2: 0.2,
  glassLight1: 0.38,
  glassLight3: 0.36,
};

/** What each part is painted with, in the order they are laid on: the body, its edges, its light. */
export const CRYSTAL_LOOKS: RoleLook[] = [
  { role: 'glassBase', family: 'glass-tint' },
  { role: 'glass2', family: 'glass-tint' },
  { role: 'glassEdgeWide', family: 'glass-line', skin: { ...RIM_SKIN, amount: 0.5 } },
  { role: 'glassEdge', family: 'glass-line', skin: { ...RIM_SKIN, amount: 0.28 } },
  // (A foot's flat top is nearly edge-on to the eye: drawn as a wall is, its line broke up over it. Only its stem is.)
  { role: 'glassStand', family: 'glass-line', skin: { ...RIM_SKIN, amount: 0.19 } },
  // (A dessert glass's short stem, pale on a pale table, seemed not to be there: its sides have a broader line.)
  { role: 'glassStem', family: 'glass-line', skin: { ...RIM_SKIN, amount: 0.55 } },
  { role: 'glassHem', family: 'glass-line' },
  { role: 'glassRim2', family: 'glass-lip' },
  { role: 'glassLight2', family: 'glass-light' },
  { role: 'glassLight1', family: 'glass-light' },
  { role: 'glassLight3', family: 'glass-light' },
];

/** What is only paint on a glass, modelled with it: its light, and the line round its foot. */
export const isGlassPaint = (role: string): boolean => /^glass(Light|Hem)/.test(role);

/** The painted line of these glasses' walls, wide and faint under narrow and firm, and of their stems. */
export function crystalEdges(glass: FormPiece[]): FormPiece[] {
  const line = (role: string, of: string) => glass.filter((p) => p.role === of).map((p) => ({ ...p, role, geometry: p.geometry.clone(), seeThrough: CRYSTAL[role], noShadow: true }));
  return [...line('glassEdgeWide', 'glass2'), ...line('glassEdge', 'glass2'), ...line('glassStand', 'glassBase')];
}

/** The line down the sides of these glasses' stems: what stands above the spread foot (0.75 cm over the table), and no more. */
export function stemEdges(glass: FormPiece[]): FormPiece[] {
  return glass
    .filter((p) => p.role === 'glassBase')
    .map((p) => {
      const geometry = p.geometry.index ? p.geometry.toNonIndexed() : p.geometry.clone();
      const y = geometry.getAttribute('position');
      let low = Infinity;
      for (let i = 0; i < y.count; i++) low = Math.min(low, y.getY(i));
      const keep: number[] = [];
      for (let i = 0; i < y.count; i += 3) if (Math.min(y.getY(i), y.getY(i + 1), y.getY(i + 2)) > low + 0.75) keep.push(i, i + 1, i + 2);
      geometry.setIndex(keep);
      return { ...p, role: 'glassStem', geometry, seeThrough: CRYSTAL.glassStem, noShadow: true };
    });
}

/** A drink's glass (kit/glass.ts) painted the same way; its light is the Blender shapes for its kind, if they are there. */
export function crystalDrink(pieces: FormPiece[], light: FormPiece[]): FormPiece[] {
  const as: Record<string, string> = { glass: 'glass2', glassFoot: 'glassBase', glassRim: 'glassRim2' };
  const glass = pieces.filter((p) => as[p.role]).map((p) => ({ ...p, role: as[p.role], seeThrough: CRYSTAL[as[p.role]], noShadow: true }));
  return [
    ...pieces.filter((p) => !as[p.role] && p.role !== 'glassGlint'),
    ...glass,
    ...crystalEdges(glass),
    ...light.map((p) => ({ ...p, seeThrough: CRYSTAL[p.role], noShadow: true })),
  ];
}
