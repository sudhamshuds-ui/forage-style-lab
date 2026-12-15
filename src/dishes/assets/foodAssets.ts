import { BufferAttribute, BufferGeometry, Matrix4, Vector3, type Mesh, type Object3D } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { FormPiece } from '../../ingredients/forms/kit/piece';
import type { RoleLook } from '../compose/elements';
import { FOOD_ASSETS, type AssetFamily, type AssetForm } from './manifest';

/**
 * The Blender food assets in the kitchen. Off unless the page asks for them (`?assets=1`), and even
 * then each piece falls back to its coded form when its asset is missing or broken.
 *
 * The files are read once, before the first dish is planned (a dish is built in time slices and
 * cannot wait half way). From then on a piece is a copy out of memory.
 */

/** The build's default: off. */
const ON_BY_DEFAULT = false;

interface Variant {
  /** In cm, lying as it rests, its middle over the origin; merged by mesh name. */
  meshes: { name: string; geometry: BufferGeometry }[];
  /** Triangles in all. */
  triangles: number;
}

let on = ON_BY_DEFAULT;
let forced: string | undefined;
const loaded = new Map<string, Map<string, Variant>>();
let preloading: Promise<void> | undefined;

export function foodAssetsOn(): boolean {
  return on;
}

/** Turn the assets on or off; `variant` (tests only) makes every piece use that one where it has it. */
export function setFoodAssets(value: boolean, variant?: number): void {
  on = value;
  forced = variant && variant > 0 ? `v${String(variant).padStart(2, '0')}` : undefined;
}

/** A variant's meshes by family and name (the checks read them). */
export function assetVariants(family: string): ReadonlyMap<string, Variant> | undefined {
  return loaded.get(family);
}

/** A mesh's own name: Blender's `.001` and our `__2` (a second mesh of one role) taken off. */
function meshName(object: Object3D): string {
  return String(object.userData.name ?? object.name).replace(/\.\d+$/, '').replace(/__\d+$/, '');
}

/**
 * One mesh as the kitchen keeps it: centimetres, its own frame copied before it is laid down, points
 * in the same place made one (the exporter splits them), smooth normals.
 */
function kitchenGeometry(mesh: Mesh, pose: Matrix4): BufferGeometry {
  const position = mesh.geometry.getAttribute('position');
  const uv = mesh.geometry.getAttribute('uv');
  const leafMap = mesh.geometry.getAttribute('uv1');
  if (!position || !uv) throw new Error(`${mesh.name} has no ${position ? 'map' : 'points'}`);
  const index = mesh.geometry.getIndex();
  const seen = new Map<string, number>();
  const at: number[] = [];
  const points: number[] = [];
  const own: number[] = [];
  const map: number[] = [];
  const leaf: number[] = [];
  const p = new Vector3();
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i);
    const key = `${Math.round(p.x * 1e6)},${Math.round(p.y * 1e6)},${Math.round(p.z * 1e6)}`;
    let n = seen.get(key);
    if (n === undefined) {
      n = points.length / 3;
      seen.set(key, n);
      own.push(p.x * 100, p.y * 100, p.z * 100);
      p.applyMatrix4(pose).multiplyScalar(100);
      points.push(p.x, p.y, p.z);
      // (The exporter turned the map upside down, as glTF keeps it.)
      map.push(uv.getX(i), 1 - uv.getY(i));
      if (leafMap) leaf.push(leafMap.getX(i), 1 - leafMap.getY(i));
    }
    at.push(n);
  }
  if ([...points, ...map].some((v) => !Number.isFinite(v))) throw new Error(`${mesh.name} has a point that is not a number`);
  const faces: number[] = [];
  const corners = index ? index.count : position.count;
  for (let i = 0; i < corners; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => at[index ? index.getX(i + k) : i + k]);
    // (A pole's flat triangles go with the welding.)
    if (a !== b && b !== c && c !== a) faces.push(a, b, c);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(points), 3));
  geometry.setAttribute('uv', new BufferAttribute(new Float32Array(map), 2));
  geometry.setAttribute('ownPos', new BufferAttribute(new Float32Array(own), 3));
  if (leafMap) geometry.setAttribute('leafMap', new BufferAttribute(new Float32Array(leaf), 2));
  geometry.setIndex(faces);
  return geometry;
}

/** Read family files already in memory (by file name). A broken one is left out: its pieces stay coded. */
export async function registerFoodAssets(bytesByFile: Record<string, ArrayBuffer>): Promise<void> {
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
  for (const family of FOOD_ASSETS) {
    const bytes = bytesByFile[family.file];
    if (!bytes) continue;
    try {
      const { scene } = await new GLTFLoader().parseAsync(bytes, '');
      scene.updateMatrixWorld(true);
      const variants = new Map<string, Variant>();
      for (const empty of scene.children) {
        const byName = new Map<string, BufferGeometry[]>();
        empty.traverse((object) => {
          if (!(object as Mesh).isMesh) return;
          const name = meshName(object);
          byName.set(name, [...(byName.get(name) ?? []), kitchenGeometry(object as Mesh, object.matrixWorld)]);
        });
        const meshes = [...byName].map(([name, list]) => {
          const geometry = list.length > 1 ? mergeGeometries(list)! : list[0];
          geometry.computeVertexNormals();
          return { name, geometry };
        });
        if (!meshes.length) throw new Error(`${meshName(empty)} is empty`);
        variants.set(meshName(empty), { meshes, triangles: meshes.reduce((sum, m) => sum + m.geometry.getIndex()!.count / 3, 0) });
      }
      loaded.set(family.id, variants);
    } catch (error) {
      console.warn(`Food asset ${family.file} left out:`, error);
    }
  }
}

/** Fetch every ready family once (the browser). Never fails: what does not arrive stays coded. */
export function preloadFoodAssets(): Promise<void> {
  preloading ??= (async () => {
    const files: Record<string, ArrayBuffer> = {};
    // (The published preview carries the files as text in a script of its own, scripts/preview-kitchen.mjs.)
    const packed = (window as { forageFood?: string }).forageFood;
    if (packed) {
      const { default: text } = (await import(/* @vite-ignore */ new URL(packed, document.baseURI).href).catch((error) => (console.warn('Food assets did not load:', error), { default: {} }))) as { default: Record<string, string> };
      for (const [file, base64] of Object.entries(text)) files[file] = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0)).buffer;
      return registerFoodAssets(files).catch((error) => console.warn('Food assets left out:', error));
    }
    await Promise.all(
      FOOD_ASSETS.filter((family) => family.status === 'ready').map(async ({ file }) => {
        try {
          const answer = await fetch(`${import.meta.env.BASE_URL}assets/food/${file}`);
          if (!answer.ok) throw new Error(String(answer.status));
          files[file] = await answer.arrayBuffer();
        } catch (error) {
          console.warn(`Food asset ${file} did not load:`, error);
        }
      }),
    );
    await registerFoodAssets(files).catch((error) => console.warn('Food assets left out:', error));
  })();
  return preloading;
}

const BY_FORM = new Map<string, { family: AssetFamily; form: AssetForm }>();
for (const family of FOOD_ASSETS) for (const [key, form] of Object.entries(family.forms)) BY_FORM.set(key, { family, form });

/** A part's entry: its own, or its kind's (`smear:*`). */
const entryOf = (part: { ingredient: string; form: string }) => BY_FORM.get(`${part.ingredient}:${part.form}`) ?? BY_FORM.get(`${part.ingredient}:*`);

/**
 * The pieces for a part, or undefined to build its coded form (assets off, none for this part, not
 * ready, or not matching the roles the dish paints). `roles` are the part's own, from `elementLooks`.
 * Takes two numbers from `random`: which variant, and how it is turned.
 */
export function foodPieces(part: { ingredient: string; form: string; count?: number }, random: () => number, roles: string[]): FormPiece[] | undefined {
  if (!on) return undefined;
  const entry = entryOf(part);
  if (!entry || entry.family.status !== 'ready') return undefined;
  const { form } = entry;
  const variants = loaded.get(entry.family.id);
  const names = form.variants.filter((name) => variants?.has(name) && (part.count === 1 || !form.single?.includes(name)));
  if (!variants || !names.length) return undefined;

  const roleOf = (name: string) => {
    const to = form.roleMap?.[name] ?? name;
    return typeof to === 'number' ? roles[to] : to;
  };
  const weight = (name: string) => form.weights?.[name] ?? 1;
  let pick = random() * names.reduce((sum, name) => sum + weight(name), 0);
  let chosen = names.find((name) => (pick -= weight(name)) < 0) ?? names[names.length - 1];
  if (forced && form.variants.includes(forced) && variants.has(forced)) chosen = forced;
  const spin = random();

  const { meshes } = variants.get(chosen)!;
  const given = new Set(meshes.map((m) => roleOf(m.name)));
  if (given.size !== roles.length || roles.some((role) => !given.has(role))) return undefined;

  const scale = form.scale ?? 1;
  const pose = new Matrix4().makeRotationY(((spin * 2 - 1) * form.turn * Math.PI) / 180).scale(new Vector3(scale, scale, scale));
  const number = form.ownNumber ? Math.floor(spin * 97) * 10 : 0;
  const thin = entry.family.thin?.includes(chosen);
  return meshes.map(({ name, geometry }) => {
    const copy = geometry.clone().applyMatrix4(pose);
    if (number) {
      const own = copy.getAttribute('ownPos');
      for (let i = 0; i < own.count; i++) own.setY(i, own.getY(i) + number);
    }
    return { role: roleOf(name), geometry: copy, asset: `${entry.family.id}/${chosen}`, ...(thin ? { doubleSided: true } : {}) };
  });
}

/** A part's looks with its asset's own changes, when the asset will be used; else as they are. */
export function assetLooks(part: { ingredient: string; form: string }, looks: RoleLook[]): RoleLook[] {
  const entry = on ? entryOf(part) : undefined;
  if (!entry?.form.looks || entry.family.status !== 'ready' || !loaded.has(entry.family.id)) return looks;
  return looks.map((look, i) => ({ ...look, ...entry.form.looks![i] }));
}

/** The herb a dish is finished with: one kind over the whole dish, as a cook would (never seven at once). */
export function dishHerb(seed: number, sweet: boolean): string {
  if (sweet) return 'mint';
  const kinds = ['basil', 'parsley', 'thyme', 'dill', 'basil', 'parsley'];
  return kinds[((seed ^ (seed >>> 9)) >>> 0) % kinds.length];
}

/** One dot, gel bead, microherb or ring for the garnish layer, or undefined to use the coded one. */
export function foodGarnish(kind: string, role: string, random: () => number): FormPiece[] | undefined {
  return foodPieces({ ingredient: 'garnish', form: kind }, random, [role]);
}

/** One herb bit for the garnish layer, or undefined to use the coded leaf. */
export function foodHerb(kind: string, random: () => number): FormPiece[] | undefined {
  return foodPieces({ ingredient: 'herb', form: kind }, random, ['herb']);
}
