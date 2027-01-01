import { BufferGeometry, Matrix4, Quaternion, Vector3 } from 'three';
import type { Box3 } from 'three';
import type { FamilyId } from '../../ingredients/families';
import type { FormPiece } from '../../ingredients/forms/kit/piece';
import { FLESH_SKIN, NO_SKIN, SAUCE_SKIN } from '../../shading/effects/skinTexture';
import { roastHex } from '../../shading/roastRamp';
import { assetVariants, foodPieces } from '../assets/foodAssets';
import type { Table } from '../kit/place';
import { intoEachOther } from './contact';
import { TURNS, scatter, settled } from './scatter';
import type { RoleLook } from './elements';

/**
 * Fillings as one mixed mass (the final round, G2 and G3): never big cubes. A soft body, scaled to its
 * place, with dozens of small pieces of each ingredient pressed into it, each in its own cooked colour:
 * a burrito's inside, a taco's, a poke bowl's. The shapes are modelled (assets-src/fill-*.py); this
 * file chooses, paints and places them.
 */

/** The small piece each ingredient is in a mass: browned chunks, shreds, flakes, grains, fine dice. */
export const BIT: Record<string, string> = {
  steak: 'chunk', chicken: 'chunk', salmon: 'flakes', mushroom: 'sliced', eggs: 'curd', tomato: 'dice', onion: 'sliver', pepper: 'sliver', avocado: 'guac', cheese: 'grated',
  spinach: 'shred', romaine: 'shred', cabbage: 'shred', broccoli: 'tip', potato: 'dice', garlic: 'flat', rice: 'grain', baguette: 'dice', butter: 'dice', milk: 'curd', sauce: 'dice',
  blueberries: 'pearl', grapes: 'pearl', strawberry: 'morsel', apple: 'morsel', pear: 'morsel', peach: 'morsel', orange: 'morsel', lemon: 'morsel', lime: 'morsel', watermelon: 'morsel',
};
/** The small piece an ingredient is in a given slot: the slot's own word for it, else its usual one. */
export const bitForm = (id: string, forms?: Record<string, string>): string => (forms && BIT_FORMS.has(forms[id]) ? forms[id] : BIT[id] ?? 'dice');
/** Forms only these families have: a part in one of them is a mass, not single pieces. */
export const BIT_FORMS = new Set(['dice', 'chunk', 'grated', 'shred', 'flakes', 'sliver', 'grain', 'guac', 'curd', 'tip', 'sliced', 'flat', 'pearl', 'morsel', 'puree']);
/** How closely each is scattered (more of a fine shred, fewer of a big chunk), and its size against the model's. */
const SPREAD: Record<string, [number, number]> = { dice: [1, 1], chunk: [0.75, 1.15], grated: [1.1, 0.95], shred: [0.65, 0.9], flakes: [0.85, 1.1], sliver: [0.75, 1], grain: [1, 0.8], guac: [0.95, 1], curd: [0.9, 1.1], tip: [0.75, 1.05], sliced: [0.7, 1.2], flat: [0.7, 1], pearl: [0.8, 1.1], morsel: [0.9, 0.85] };

type Paint = Omit<RoleLook, 'role'>;
const flesh = (family: FamilyId, pale: string, green: string, seared = 0, glossy = false, amount = 0.9): Paint => ({ family, skin: { ...FLESH_SKIN, pale, green, seared, amount }, glossy });

/** Each ingredient's own colour when it is cut small: cooked, bright, never muddy. */
const PAINT: Record<string, Paint> = {
  steak: flesh('bone-roast', roastHex(0.62), roastHex(0.9), 0.4),
  chicken: flesh('roast-chicken', '#ffedcf', roastHex(0.35), 0.5),
  salmon: flesh('salmon', '#ffc09a', '#ff7f4e', 0.05, true),
  mushroom: flesh('cooked-mushroom', '#fff1d6', '#8a4f2a', 0.1, false, 1),
  eggs: flesh('yolk', '#fff0a0', '#f9c63c', 0, false, 0.7),
  tomato: flesh('tomato-flesh', '#ff7a4a', '#e2301e', 0, true),
  onion: flesh('onion-flesh', '#fff0f6', '#c46aa8'),
  pepper: flesh('pepper', '#ffa23a', '#f2641a', 0.1, true),
  avocado: flesh('avocado-flesh', '#e9ee7c', '#93b840', 0, false, 0.7),
  cheese: flesh('cheese', '#fff0ae', '#f7cc58', 0, false, 0.5),
  spinach: flesh('leaf', '#7fb84e', '#347a34', 0, false, 0.7),
  romaine: flesh('romaine', '#e6f2a6', '#7cba46', 0, false, 0.8),
  cabbage: flesh('cabbage', '#eef4b8', '#8cbf58', 0, false, 0.7),
  broccoli: { family: 'green', skin: { kind: 'florets', size_mm: 2, amount: 0.8, seared: 0.15 } },
  potato: flesh('fries', '#ffe493', roastHex(0.3), 0.35),
  garlic: flesh('garlic-chip', '#fff2bc', '#e8b450'),
  rice: { family: 'cooked-rice', skin: { kind: 'rice', size_mm: 4.5, amount: 0.5 } },
  baguette: flesh('fries', '#ffe3a0', roastHex(0.4), 0.4),
  butter: { family: 'butter', skin: NO_SKIN, glossy: true },
  milk: { family: 'cream', skin: { ...SAUCE_SKIN, amount: 0.2 } },
  strawberry: flesh('berry-flesh', '#ff8c8c', '#e02a46', 0, true),
  blueberries: { family: 'blueberry', skin: { kind: 'blueberry', size_mm: 1.5, amount: 0.7 } },
  grapes: { family: 'grape', skin: { kind: 'grape', size_mm: 2, amount: 0.8 }, glossy: true },
  apple: flesh('apple-flesh', '#fff3bc', '#e05a3c', 0, false, 0.6),
  pear: flesh('pear-flesh', '#fbf0b4', '#c6c04e', 0, false, 0.6),
  peach: flesh('peach-flesh', '#ffc55e', '#f58a34', 0, true),
  orange: flesh('orange-flesh', '#ffc65a', '#f58c1e', 0, true),
  lemon: flesh('lemon-flesh', '#fff3a0', '#f2cc2a', 0, true),
  lime: flesh('lime-flesh', '#dff09a', '#8cc044', 0, true),
  watermelon: flesh('melon', '#ff8a96', '#ff4e62', 0, true),
};

/** The skin a cut fruit shows in a pile, where the colour above is too shy. */
const SKINS: Record<string, string> = { apple: '#d8412f', pear: '#a9b437', peach: '#ee6a3c' };

/** The looks of the forms the final round adds (never of an older form: undefined for those). */
export function newFormLooks(ingredient: string, form: string, role: string): RoleLook[] | undefined {
  if (ingredient === 'salmon' && (form === 'sashimi' || form === 'nigiri'))
    return [
      { role, ...flesh('salmon', '#ff9a66', '#ff7440', 0, true, 0.8) },
      { role: 'salmonFat', family: 'shaving-white', skin: { ...SAUCE_SKIN, amount: 0.15 } },
    ];
  const paint = PAINT[ingredient];
  if (!paint) return undefined;
  // (A steak sliced and cooked through to a warm rose-brown: never raw pink beside an egg.)
  if (ingredient === 'steak' && form === 'done') return [{ role, family: 'steak-cut', skin: { ...FLESH_SKIN, pale: '#d08f7c', green: roastHex(0.97), seared: 0.6, amount: 1.3 } }];
  // (Cut fruit in a pile of its own: here and there a face is its skin, so it is known by more than its flesh.)
  if (form === 'sticks' || form === 'heaped') return [{ role, ...paint, skin: { ...FLESH_SKIN, ...paint.skin, amount: 2, ...(SKINS[ingredient] ? { green: SKINS[ingredient] } : {}) } }];
  if (form === 'sheet') return [{ role, family: 'cheese', skin: { ...SAUCE_SKIN, amount: 0.25 }, glossy: true }];
  if (BIT_FORMS.has(form) || ['frill', 'frillsquare', 'salad', 'tuft', 'scramble'].includes(form)) return [{ role, ...paint }];
  return undefined;
}

const roleOf = (id: string, form: string) => `${id}${form[0].toUpperCase()}${form.slice(1)}`;

export type MassShape = 'mound' | 'strip' | 'round' | 'square' | 'bowl' | 'heap';
const SHAPE: Record<MassShape, string> = { mound: 'v01', strip: 'v02', round: 'v03', square: 'v04', bowl: 'v05', heap: 'v06' };

export interface MassOptions {
  shape?: MassShape;
  /** A body modelled for the dish's own cavity, instead of a shape: pieces go only where its map's x is over 0.5. */
  geometry?: BufferGeometry;
  /** A slot's own small cuts. */
  forms?: Record<string, string>;
  /** Across, up and along (cm). */
  size: [number, number, number];
  /** The ingredients in it, the main one first. */
  ids: string[];
  random: () => number;
  /** Put where its place is, after scaling. */
  pose: Matrix4;
  /** What it lies on: its underside follows this, so it touches everywhere. Left out, it stays as posed. */
  on?: Table;
  /** How closely the pieces lie (1 covers it), and their size against the usual. */
  dense?: number;
  bits?: number;
  /** The soft body's role, when it is not the main ingredient's own colour (a sauce, rice). */
  body?: string;
  /** Round ones lie beside each other, never through each other (a tray of roast grapes). */
  apart?: boolean;
  /** Pieces only on the part that shows: those facing at least this much up (-1 all round). */
  facing?: number;
}

export interface MassPart {
  id: string;
  pieces: FormPiece[];
  /** Let fall over the food, not part of a soft body. */
  fallen?: boolean;
}

const bounds = (g: BufferGeometry) => (g.computeBoundingBox(), g.boundingBox!);

/** Round pieces pushed off each other, inside the edge of what they lie on; one with no room left is left out. */
function asideEach(list: BufferGeometry[], edge: Box3): BufferGeometry[] {
  const balls = list.map((g) => {
    const b = bounds(g);
    return { g, at: b.getCenter(new Vector3()), r: (b.max.x - b.min.x + b.max.z - b.min.z) / 4, by: new Vector3() };
  });
  const d = new Vector3();
  const closeTo = (a: (typeof balls)[number], b: (typeof balls)[number]) => d.copy(b.at).add(b.by).sub(a.at).sub(a.by).length() / (a.r + b.r);
  for (let round = 0; round < 40; round++) {
    for (let i = 0; i < balls.length; i++)
      for (let j = i + 1; j < balls.length; j++) {
        const near = closeTo(balls[i], balls[j]);
        if (near >= 0.99) continue;
        d.setY(0).normalize().multiplyScalar(((1 - near) * (balls[i].r + balls[j].r)) / 2 + 0.005);
        balls[i].by.sub(d), balls[j].by.add(d);
      }
    for (const { at, r, by } of balls) (by.x = Math.max(edge.min.x + r - at.x, Math.min(edge.max.x - r - at.x, by.x))), (by.z = Math.max(edge.min.z + r - at.z, Math.min(edge.max.z - r - at.z, by.z)));
  }
  const kept: typeof balls = [];
  for (const ball of balls) if (kept.every((o) => closeTo(o, ball) > 0.9)) kept.push(ball);
  return kept.map(({ g, by }) => g.translate(by.x, 0, by.z));
}

/** A filling: its soft body first (under the main ingredient's name), then each ingredient's small pieces. */
export function massPieces(o: MassOptions): MassPart[] {
  const model = o.geometry ?? assetVariants('fill-mass')?.get(SHAPE[o.shape ?? 'mound'])?.meshes[0].geometry;
  if (!model) return [];
  const body = model.clone();
  const b = bounds(body);
  const [w, h, l] = [b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z];
  if (!o.geometry) body.applyMatrix4(new Matrix4().makeScale(o.size[0] / w, o.size[1] / h, o.size[2] / l));
  body.applyMatrix4(o.pose);
  const pos = body.getAttribute('position');
  if (o.on) {
    // Laid on what is there like a soft thing: every point rises with the ground under it (within reason).
    const low = bounds(body).min.y;
    const under: number[] = [];
    for (let i = 0; i < pos.count; i++) under.push(o.on.height(pos.getX(i), pos.getZ(i)));
    const mean = under.reduce((s, v) => s + v, 0) / under.length;
    for (let i = 0; i < pos.count; i++) pos.setY(i, pos.getY(i) - low + Math.max(mean - 1, Math.min(mean + 0.5, under[i])) - 0.06);
  }
  body.computeVertexNormals();
  // Where the pieces go: evenly over its skin, by area, each on its own spot.
  const index = body.getIndex()!;
  const map = body.getAttribute('uv');
  const [A, B, C, N, P] = [new Vector3(), new Vector3(), new Vector3(), new Vector3(), new Vector3()];
  const faces: { a: number; b: number; c: number; sum: number }[] = [];
  let area = 0;
  for (let t = 0; t < index.count; t += 3) {
    const [a, b2, c] = [index.getX(t), index.getX(t + 1), index.getX(t + 2)];
    A.fromBufferAttribute(pos, a), B.fromBufferAttribute(pos, b2), C.fromBufferAttribute(pos, c);
    N.copy(B).sub(A).cross(P.copy(C).sub(A));
    const s = N.length() / 2;
    if (!s || (o.geometry ? map.getX(a) <= 0.5 : N.y / (2 * s) < (o.facing ?? 0.12))) continue;
    area += s;
    faces.push({ a, b: b2, c, sum: area });
  }
  const ids = o.ids.length ? o.ids : ['rice'];
  const scale = o.bits ?? 1;
  const share = ids.map((id) => SPREAD[bitForm(id, o.forms)][0]);
  const n = Math.max(ids.length * 3, Math.min(150, Math.round((area / (0.62 * scale * scale)) * (o.dense ?? 1) * (share.reduce((s, v) => s + v, 0) / share.length))));
  const spots: Vector3[] = [];
  const lists = new Map<string, BufferGeometry[]>();
  const up = new Vector3(0, 1, 0);
  let turn = 0;
  for (let i = 0; i < n; i++) {
    // (The best of a few tries: the one farthest from those already down.)
    let best: { p: Vector3; n: Vector3; d: number } | undefined;
    for (let tries = 0; tries < 7; tries++) {
      const at = o.random() * area;
      let [lo, hi] = [0, faces.length - 1];
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (faces[mid].sum < at) lo = mid + 1;
        else hi = mid;
      }
      const f = faces[lo];
      let [u, v] = [o.random(), o.random()];
      if (u + v > 1) (u = 1 - u), (v = 1 - v);
      A.fromBufferAttribute(pos, f.a), B.fromBufferAttribute(pos, f.b), C.fromBufferAttribute(pos, f.c);
      const p = A.clone().multiplyScalar(1 - u - v).addScaledVector(B, u).addScaledVector(C, v);
      const d = spots.reduce((m, q) => Math.min(m, q.distanceToSquared(p)), Infinity);
      if (!best || d > best.d) best = { p, n: B.clone().sub(A).cross(C.clone().sub(A)).normalize(), d };
    }
    spots.push(best!.p);
    // (Turn about by how closely each is scattered, so a mix stays a mix.)
    let id = ids[turn % ids.length];
    for (let k = 0; k < ids.length && o.random() > SPREAD[bitForm(id, o.forms)][0]; k++) id = ids[++turn % ids.length];
    turn++;
    const form = bitForm(id, o.forms);
    const made = foodPieces({ ingredient: id, form }, o.random, [roleOf(id, form)]);
    if (!made) continue;
    const g = made[0].geometry;
    const high = bounds(g).max.y;
    const k = SPREAD[form][1] * scale * (0.85 + o.random() * 0.3);
    // Lying on the mass, tipped a little, pressed about a third in.
    const facing = new Quaternion().setFromUnitVectors(up, best!.n.lerp(up, 0.25).normalize());
    const tilt = new Quaternion().setFromAxisAngle(new Vector3(o.random() - 0.5, 0, o.random() - 0.5).normalize(), (o.random() - 0.5) * 0.7);
    const yaw = new Quaternion().setFromAxisAngle(up, o.random() * 6.283);
    g.applyMatrix4(new Matrix4().compose(best!.p.addScaledVector(best!.n, -high * k * 0.36), facing.multiply(tilt).multiply(yaw), new Vector3(k, k, k)));
    lists.set(id, [...(lists.get(id) ?? []), g]);
  }
  if (o.apart) for (const id of ids) if (bitForm(id, o.forms) === 'pearl' && lists.has(id)) lists.set(id, asideEach(lists.get(id)!, bounds(body)));
  const first = ids[0];
  const soft: FormPiece = { role: o.body ?? roleOf(first, bitForm(first, o.forms)), geometry: body };
  const out: MassPart[] = ids.filter((id) => lists.has(id)).map((id) => ({ id, pieces: lists.get(id)!.map((geometry) => ({ role: roleOf(id, bitForm(id, o.forms)), geometry, bit: true })) }));
  if (out[0]?.id === first) out[0].pieces.unshift(soft);
  else out.unshift({ id: first, pieces: [soft] });
  return out;
}

/** Small pieces strewn over whatever is there, with nothing under them: grated cheese, garlic chips. */
export function strewn(o: { size: [number, number]; ids: string[]; random: () => number; pose: Matrix4; on: Table; n?: number; bits?: number; forms?: Record<string, string>; food?: () => Table; clear?: boolean }): MassPart[] {
  const lists = new Map<string, FormPiece[]>();
  const n = o.n ?? Math.round(o.size[0] * o.size[1] * 0.9);
  const p = new Vector3();
  const up = new Vector3(0, 1, 0);
  for (let i = 0; i < n; i++) {
    const id = o.ids[i % o.ids.length];
    const form = bitForm(id, o.forms);
    const made = foodPieces({ ingredient: id, form }, o.random, [roleOf(id, form)]);
    if (!made) continue;
    const r = Math.sqrt((i + 0.5) / n) * 0.96;
    const a = i * 2.39996 + o.random() * 0.5;
    p.set((Math.cos(a) * r * o.size[0]) / 2, 0, (Math.sin(a) * r * o.size[1]) / 2).applyMatrix4(o.pose);
    const h = (dx: number, dz: number) => o.on.height(p.x + dx, p.z + dz);
    // It lies as the ground slopes there.
    const slope = new Vector3(Math.max(-1.2, Math.min(1.2, (h(-0.3, 0) - h(0.3, 0)) / 0.6)), 1, Math.max(-1.2, Math.min(1.2, (h(0, -0.3) - h(0, 0.3)) / 0.6))).normalize();
    const k = SPREAD[form][1] * (o.bits ?? 1) * (0.85 + o.random() * 0.3);
    const g = made[0].geometry;
    g.applyMatrix4(new Matrix4().compose(new Vector3(p.x, (h(0, 0) * 2 + h(0.25, 0) + h(-0.25, 0) + h(0, 0.25) + h(0, -0.25)) / 6 - 0.04, p.z), new Quaternion().setFromUnitVectors(up, slope).multiply(new Quaternion().setFromAxisAngle(up, o.random() * 6.283)), new Vector3(k, k, k)));
    lists.set(id, [...(lists.get(id) ?? []), { role: roleOf(id, form), geometry: g, bit: true }]);
  }
  return [...lists].map(([id, pieces]) => ({ id, pieces }));
}

/**
 * The same small pieces let fall instead of laid out (the polish round, P1): uneven, in loose clusters, each
 * turned its own way and lying on the food or on another piece, never over its edge and never on one point.
 */
export function letFall(o: Parameters<typeof strewn>[0]): MassPart[] {
  const n = o.n ?? Math.round(o.size[0] * o.size[1] * 0.9);
  const on = o.on.clone();
  const food = o.food?.();
  const bits = o.bits ?? 1;
  const p = new Vector3();
  const there = (u: number, v: number): [number, number] => {
    p.set(u * o.size[0], 0, v * o.size[1]).applyMatrix4(o.pose);
    return [p.x, p.z];
  };
  // (Strewn on the food, a piece never falls off it; a place that is the bare ware is strewn as it is.)
  let over = 0;
  for (let k = 0; k < 24; k++) {
    const [a, r] = [k * 2.39996, 0.45 * Math.sqrt((k + 0.5) / 24)];
    if (on.height(...there(Math.cos(a) * r, Math.sin(a) * r)) > 0.5) over++;
  }
  const high = over > 12;
  const down: FormPiece[][] = [];
  const lists = new Map<string, FormPiece[]>();
  const inverse = o.pose.clone().invert();
  scatter<{ id: string; pieces: FormPiece[]; form: string }>(n, o.random, {
    near: [0.45 * bits, 1.3 * bits],
    tries: 90,
    placed: ({ pieces }) => (on.add(pieces), down.push(pieces)),
    spot: () => {
      for (let k = 0; k < 8; k++) {
        const [a, r] = [o.random() * 6.2832, Math.sqrt(o.random()) * 0.48];
        const at = there(Math.cos(a) * r, Math.sin(a) * r);
        if (!high || !food || food.height(...at) > on.height(...at) - 0.15) return at;
      }
      return undefined;
    },
    lay: (i, at, turn) => {
      p.set(at[0], 0, at[1]).applyMatrix4(inverse);
      if (Math.hypot(p.x / o.size[0], p.z / o.size[1]) > 0.5) return undefined;
      if (high && on.height(...at) < 0.4) return undefined;
      const id = o.ids[i % o.ids.length];
      const form = bitForm(id, o.forms);
      const made = foodPieces({ ingredient: id, form }, o.random, [roleOf(id, form)]);
      if (!made) return undefined;
      const k = SPREAD[form][1] * bits * (0.85 + o.random() * 0.3);
      const lies = settled(made.map((m) => ({ ...m, geometry: m.geometry.applyMatrix4(new Matrix4().compose(new Vector3(at[0], 0, at[1]), new Quaternion().setFromAxisAngle(up2, turn), new Vector3(k, k, k))) })), on, { random: o.random, tilt: 0.2, press: 0.2 * k, food: high ? food : undefined, floor: () => 0 });
      if (high && lies.on < 0.9) return undefined;
      // (Beside the others, never in them: a place where it would press into one is passed over.)
      if (o.clear && down.some((d) => intoEachOther(d, lies.pieces) > 0.1)) return undefined;
      for (const q of lies.pieces) TURNS.set(q.geometry, turn);
      return { done: { id, pieces: lies.pieces, form }, good: Math.min(1, lies.touching / 3) * (lies.slope < 1 ? 1 : 0.6) * (lies.on > 0.85 ? 1 : lies.on * 0.6) };
    },
  }).forEach(({ id, pieces, form }) => {
    lists.set(id, [...(lists.get(id) ?? []), ...pieces.map((q) => ({ role: roleOf(id, form), geometry: q.geometry, bit: true }))]);
  });
  return [...lists].map(([id, pieces]) => ({ id, pieces, fallen: true }));
}
const up2 = new Vector3(0, 1, 0);
