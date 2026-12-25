import { Group, Mesh, Vector3, type IUniform, type ShaderMaterial } from 'three';
import type { Settings } from '../../params';
import type { StylizedLook } from '../../shading/stylizedMaterial';
import { FAMILIES } from '../../ingredients/families';
import { createSubject, type Subject } from '../../ingredients/subject';
import { outlinePoints } from '../../scene/framing';
import { composedDish } from '../../dishes/compose/build';
import { withFamilies } from '../../dishes/compose/families';
import { loadHero } from '../../dishes/assets/foodAssets';
import { cookSeed, pickDish } from '../../dishes/compose/pick';
import type { Saved } from './sample';

/** A dish built once. Every copy of it in the room shares its shapes; only where its highlight sits is its own. */
export interface Made { subject: Subject; scale: number; /** Points round its outside, in the room's units, to frame it alone. */ outline: Vector3[]; room: string; description: string; spare: Copy[]; first: boolean }
export interface Copy { group: Group; anchor: IUniform<Vector3>; centre: Vector3 }
/** Half a plate, in the room's units: every dish takes the same room on the floor. */
export const HALF = 1.62;
const pause = () => new Promise((resolve) => setTimeout(resolve, 0));

/** Of all its points, the ones that stick out furthest, every way round: enough to frame it exactly. */
function furthest(points: Vector3[], ways = 120): Vector3[] {
  const kept = new Set<Vector3>();
  for (let i = 0; i < ways; i++) {
    const y = 1 - (2 * (i + 0.5)) / ways, r = Math.sqrt(1 - y * y), a = i * 2.399963, x = Math.cos(a) * r, z = Math.sin(a) * r;
    let best = points[0], most = -Infinity;
    for (const p of points) { const d = p.x * x + p.y * y + p.z * z; if (d > most) (most = d), (best = p); }
    kept.add(best);
  }
  return [...kept];
}

export async function makeDish(saved: Saved, look: StylizedLook, settings: Settings): Promise<Made> {
  const { table, choices } = saved;
  const seed = cookSeed(table, choices, 0);
  let idea = pickDish(table, choices, seed, { attempt: 0 });
  if (idea.hero && !(await loadHero(idea.hero.id))) idea = pickDish(table, choices, seed, { attempt: 0, heroes: false });
  const dish = await withFamilies(idea, async () => {
    const made = composedDish(idea);
    if (made.prebuild) for (const steps = made.prebuild(8); !steps.next().done; ) await pause();
    return made;
  });
  const subject = createSubject(dish.entry, look);
  subject.update(settings, true);
  subject.group.rotation.y = (subject.turn * Math.PI) / 180;
  subject.group.updateMatrixWorld(true);
  let half = 0.01;
  const outline = furthest(outlinePoints(subject.group, Infinity));
  for (const p of outline) half = Math.max(half, Math.abs(p.x));
  for (const p of outline) p.multiplyScalar(HALF / half);
  return { subject, scale: HALF / half, outline, room: dish.entry.room ?? FAMILIES[dish.entry.spec.family].rooms[0], description: dish.description, spare: [], first: true };
}

/** One more of this dish to stand in the room (a spare one if there is, else a light copy). */
export function takeCopy(made: Made, settings: Settings): Copy {
  const spare = made.spare.pop();
  if (spare) return spare;
  const from = made.subject.group;
  const group = made.first ? from : from.clone(true);
  const anchor = { value: new Vector3() };
  const originals: Mesh[] = [];
  from.traverse((o) => void (o instanceof Mesh && originals.push(o)));
  let i = 0;
  const radius = { value: made.subject.radius * made.scale };
  const rim = { value: settings.highlight.rimGlints && made.subject.entry.rimGlints !== false ? 1 : 0 };
  const shadow = { value: (settings.lighting.shadowColour / 100) * (made.subject.entry.shadowTint ?? 1) };
  group.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    const original = originals[i++];
    const base = original.material as ShaderMaterial;
    const material = made.first ? base : base.clone();
    // Its own highlight spot; all its colours stay the shared ones.
    material.uniforms = { ...base.uniforms, uHighlightAnchor: anchor, uRimGlints: rim, uShadowMix: shadow, uObjectSize: radius };
    o.material = material;
    if (original.customDepthMaterial) o.customDepthMaterial = original.customDepthMaterial;
  });
  made.first = false;
  return { group, anchor, centre: new Vector3() };
}
