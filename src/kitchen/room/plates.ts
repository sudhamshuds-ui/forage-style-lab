import { Group, Mesh, Vector3, type BufferAttribute, type IUniform, type ShaderMaterial } from 'three';
import type { Settings } from '../../params';
import type { Palette, StylizedLook } from '../../shading/stylizedMaterial';
import { CERAMIC_SKIN } from '../../shading/effects/skinTexture';
import { FAMILIES } from '../../ingredients/families';
import type { IngredientEntry } from '../../ingredients/registry';
import { createSubject, type ContactSpot, type Subject } from '../../ingredients/subject';
import { plate } from '../../dishes/kit/place';
import { PASTA_BOWL, ware } from '../../dishes/kit/ware';
import type { Dish } from '../../dishes/dishes';
import type { Pace } from '../cooks/pace';
import { plateDish } from '../plate';
import type { RoomDish } from './places';

/** Half a plate, in the room's own units: every dish takes the same room on the floor. */
export const HALF = 1.62;
/** ...and a tall glass or a high stack is kept to this height, so it still stands among the others. */
const TALL = 2.7;
/** How many built dishes are kept: a full Community and your own row beside it. The one unseen longest goes first. */
const KEPT = 30;

/** A dish built once. Every copy of it in the room shares its shapes; only where its highlight sits is its own. */
export interface Made {
  group: Group;
  /** From its own size to the room's. */
  scale: number;
  /** Half its width in here: HALF, or less for a tall one. */
  half: number;
  centre: Vector3;
  radius: number;
  contacts: ContactSpot[];
  colours: Palette;
  /** Points round its outside, in the room's units, to frame it alone. */
  outline: Vector3[];
  room: string;
  description: string;
  rimGlints: boolean;
  shadowTint: number;
  /** Copies not in use just now. */
  spare: Copy[];
  /** Its shapes are the room's own to free (one taken from the kitchen is still on its card). */
  own: boolean;
}

export interface Copy {
  group: Group;
  anchor: IUniform<Vector3>;
  centre: Vector3;
}

export class Plates {
  private readonly made = new Map<string, Made>();
  /** Being built just now: asked for twice, it is still built once. */
  private readonly inWork = new Map<string, Promise<void>>();

  constructor(
    private readonly look: StylizedLook,
    private readonly settings: Settings,
  ) {}

  /** A built dish, if it is. (Asked for, it moves to the back of the queue to be let go.) */
  get(dish: RoomDish): Made | undefined {
    const made = this.made.get(dish.key);
    if (!made) return undefined;
    this.made.delete(dish.key);
    this.made.set(dish.key, made);
    return made;
  }

  get count(): number {
    return this.made.size;
  }

  has(dish: RoomDish): boolean {
    return this.made.has(dish.key);
  }

  /** On its way already. */
  making(dish: RoomDish): boolean {
    return this.inWork.has(dish.key);
  }

  /** Build one. */
  build(dish: RoomDish, pace: Pace): Promise<void> {
    const already = this.inWork.get(dish.key);
    if (already) return already;
    const work = this.make(dish, pace).finally(() => this.inWork.delete(dish.key));
    this.inWork.set(dish.key, work);
    return work;
  }

  private async make(dish: RoomDish, pace: Pace): Promise<void> {
    if (this.made.has(dish.key)) return;
    if (dish.empty) return this.keep(dish.key, measure(createSubject(EMPTY_PLATE, this.look), this.settings, { room: dish.room, description: '', own: true }));
    const { dish: plated, made } = await plateDish(dish.table, dish.choices, dish.attempt, (one) => createSubject(one.entry, this.look), pace, 'room');
    this.keep(dish.key, measure(made, this.settings, { room: roomOf(plated), description: plated.description, own: true }));
  }

  /** The very dish on the kitchen's card: its shapes are shared, so nothing is built again. */
  adopt(key: string, subject: Subject, dish: Dish): void {
    if (!this.made.has(key)) this.keep(key, measure(subject, this.settings, { room: roomOf(dish), description: dish.description, own: false }));
  }

  /** Let go of the ones unseen longest, never one that is standing in the room. */
  tidy(standing: Set<string>): void {
    for (const [key, made] of this.made) {
      if (this.made.size <= KEPT) return;
      if (standing.has(key)) continue;
      this.made.delete(key);
      for (const copy of made.spare) copy.group.traverse((o) => void (o instanceof Mesh && (o.material as ShaderMaterial).dispose()));
      if (made.own) made.group.traverse((o) => void (o instanceof Mesh && (o.geometry.dispose(), (o.material as ShaderMaterial).dispose())));
    }
  }

  private keep(key: string, made: Made): void {
    if (!this.made.has(key)) this.made.set(key, made);
  }
}

const roomOf = (dish: Dish): string => dish.entry.room ?? FAMILIES[dish.entry.spec.family].rooms[0];

/** Turned to face you, on its own, and measured. */
function measure(subject: Subject, settings: Settings, more: { room: string; description: string; own: boolean }): Made {
  subject.update(settings, true);
  // (Never the kitchen's own group: that one stands on its table, in its size.)
  const group = twin(subject.group);
  group.position.set(0, 0, 0);
  group.scale.setScalar(1);
  group.rotation.set(0, (subject.turn * Math.PI) / 180, 0);
  group.updateMatrixWorld(true);
  const outline = furthest(group);
  let half = 0.01;
  let tall = 0.01;
  for (const p of outline) (half = Math.max(half, Math.abs(p.x))), (tall = Math.max(tall, p.y));
  const scale = Math.min(HALF / half, TALL / tall);
  for (const p of outline) p.multiplyScalar(scale);
  return {
    ...more,
    group,
    scale,
    half: half * scale,
    centre: subject.centre.clone(),
    radius: subject.radius,
    contacts: subject.contacts,
    colours: subject.colours(settings),
    outline,
    rimGlints: subject.entry.rimGlints !== false,
    shadowTint: subject.entry.shadowTint ?? 1,
    spare: [],
  };
}

/** The same group again: the same shapes and paints, its own place. */
function twin(from: Group): Group {
  const group = from.clone(true);
  const originals: Mesh[] = [];
  from.traverse((o) => void (o instanceof Mesh && originals.push(o)));
  let i = 0;
  group.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    // (three.js leaves this one behind: a plate whose foot alone casts a shadow.)
    const depth = originals[i++].customDepthMaterial;
    if (depth) o.customDepthMaterial = depth;
  });
  return group;
}

/** One more of this dish to stand in the room: a spare one if there is, else a light copy. */
export function takeCopy(made: Made, settings: Settings): Copy {
  const spare = made.spare.pop();
  if (spare) return spare;
  const group = twin(made.group);
  const anchor = { value: new Vector3() };
  // (Nothing in it ever moves by itself: only the whole dish is placed, by the room.)
  group.traverse((o) => {
    o.updateMatrix();
    o.matrixAutoUpdate = false;
  });
  const own = {
    uHighlightAnchor: anchor,
    uRimGlints: { value: settings.highlight.rimGlints && made.rimGlints ? 1 : 0 },
    uShadowMix: { value: (settings.lighting.shadowColour / 100) * made.shadowTint },
    uObjectSize: { value: made.radius * made.scale },
  };
  group.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    const base = o.material as ShaderMaterial;
    const paint = base.clone();
    // Its own highlight spot; all its colours stay the shared ones.
    paint.uniforms = { ...base.uniforms, ...own };
    o.material = paint;
  });
  return { group, anchor, centre: new Vector3() };
}

/** Of a dish's points (`most` of them, evenly), the ones that stick out furthest, every way round: enough to frame it exactly. */
function furthest(group: Group, most = 24000, ways = 120): Vector3[] {
  const meshes: Mesh[] = [];
  let total = 0;
  group.traverse((o) => {
    if (!(o instanceof Mesh) || !o.visible) return;
    meshes.push(o);
    total += o.geometry.getAttribute('position').count;
  });
  // (Plain numbers, one after another: with a point object for each, this held up a drag on a phone.)
  const step = Math.max(1, Math.floor(total / most));
  const at = new Float64Array(3 * (Math.ceil(total / step) + meshes.length));
  let end = 0;
  for (const mesh of meshes) {
    const position = mesh.geometry.getAttribute('position') as BufferAttribute;
    const e = mesh.matrixWorld.elements;
    for (let i = 0; i < position.count; i += step) {
      const x = position.getX(i);
      const y = position.getY(i);
      const z = position.getZ(i);
      at[end++] = e[0] * x + e[4] * y + e[8] * z + e[12];
      at[end++] = e[1] * x + e[5] * y + e[9] * z + e[13];
      at[end++] = e[2] * x + e[6] * y + e[10] * z + e[14];
    }
  }
  const kept = new Set<number>();
  for (let i = 0; i < ways && end; i++) {
    const y = 1 - (2 * (i + 0.5)) / ways;
    const r = Math.sqrt(1 - y * y);
    const a = i * 2.399963;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    let best = 0;
    let far = -Infinity;
    for (let p = 0; p < end; p += 3) {
      const d = at[p] * x + at[p + 1] * y + at[p + 2] * z;
      if (d > far) (far = d), (best = p);
    }
    kept.add(best);
  }
  return [...kept].map((p) => new Vector3(at[p], at[p + 1], at[p + 2]));
}

/** What waits for your first dish: the kitchen's own shallow bowl, with nothing in it (a flat plate read as a blank disc). */
const EMPTY_PLATE: IngredientEntry = {
  spec: {
    id: 'empty-plate',
    name: 'Empty dish',
    archetype: 'contained',
    family: 'porcelain',
    layout: 'solo',
    show: 'A clean white bowl, wide and shallow.',
    forms: ['whole'],
    scale: 'M',
    size_cm: [25, 5, 25],
    parts: ['plate:glow'],
    light_case: 'pale',
    notes: 'My dishes, before the first one is saved (src/kitchen/room).',
  },
  form: () => {
    const { geometry } = ware(PASTA_BOWL);
    geometry.computeBoundingBox();
    const { min, max } = geometry.boundingBox!;
    // (Only its foot casts a shadow, as under every plate in the kitchen: its rim would put its own middle in the shade.)
    return plate([{ role: 'plate', geometry, shadowBelow: Math.min(1, 1 / Math.max(0.5, max.y - min.y)) }]);
  },
  turn: 0,
  skin: { ...CERAMIC_SKIN, amount: 0.2, pale: '#e8e4de' },
  matte: true,
  noShine: true,
  rimGlints: false,
  shadowTint: 1,
  contactsFromFeet: true,
};
