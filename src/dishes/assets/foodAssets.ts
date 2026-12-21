import { BufferAttribute, BufferGeometry, Matrix4, Quaternion, Vector3, type Mesh, type Object3D } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { FormPiece } from '../../ingredients/forms/kit/piece';
import type { RoleLook } from '../compose/elements';
import { FOOD_ASSETS, type AssetFamily, type AssetForm } from './manifest';

/**
 * The Blender food assets in the kitchen. On unless the page turns them off (`?assets=0`, the
 * kill-switch), and even then each piece falls back to its coded form when its asset is missing or broken.
 *
 * The files are read once, before the first dish is planned (a dish is built in time slices and
 * cannot wait half way). From then on a piece is a copy out of memory.
 */

/** The build's default: on (`?assets=0` turns them off). */
const ON_BY_DEFAULT = true;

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
export function meshName(object: Object3D): string {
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
    // (In the browser, give the page a turn between families so the Cook button paints and nothing freezes.)
    if (typeof document !== 'undefined') await new Promise((resolve) => setTimeout(resolve, 0));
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

/** The raw files as they came over the network (the browser), or the packed preview's text, not yet read. */
let fetched: { files?: Record<string, ArrayBuffer>; packed?: Record<string, string> } | undefined;
let prefetching: Promise<void> | undefined;

/**
 * Fetch every ready family's bytes once (the browser), and nothing more: no parsing at page boot, so the
 * first ingredient dropped on the table is not held up. Never fails: what does not arrive stays coded.
 */
export function prefetchFoodAssets(): Promise<void> {
  prefetching ??= (async () => {
    // (The published preview carries the files as text in a script of its own, scripts/preview-kitchen.mjs.)
    const packed = (window as { forageFood?: string }).forageFood;
    if (packed) {
      const { default: text } = (await import(/* @vite-ignore */ new URL(packed, document.baseURI).href).catch((error) => (console.warn('Food assets did not load:', error), { default: {} }))) as { default: Record<string, string> };
      fetched = { packed: text };
      return;
    }
    const files: Record<string, ArrayBuffer> = {};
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
    fetched = { files };
  })();
  return prefetching;
}

/** Fetch (if not yet) and read every ready family once (the browser), before the first dish. Never fails. */
export function preloadFoodAssets(): Promise<void> {
  preloading ??= (async () => {
    await prefetchFoodAssets();
    let files = fetched?.files ?? {};
    if (fetched?.packed) {
      files = {};
      for (const [file, base64] of Object.entries(fetched.packed)) files[file] = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0)).buffer;
    }
    fetched = undefined;
    await registerFoodAssets(files).catch((error) => console.warn('Food assets left out:', error));
  })();
  return preloading;
}

// ---------- The hero dishes (heroes.ts): one file each, read when a dish first needs it ----------

/** One shell mesh of a hero, as modelled (cm). `group` parts come down on what was filled in under them. */
export interface HeroShell {
  role: string;
  group: string;
  geometry: BufferGeometry;
}

/** Where an ingredient goes: its place and facing (cm), and how big it may be (across, up, along). */
export interface HeroSlotPlace {
  name: string;
  pose: Matrix4;
  size: Vector3;
}

export interface HeroVariant {
  shells: HeroShell[];
  slots: HeroSlotPlace[];
  triangles: number;
}

const heroes = new Map<string, Map<string, HeroVariant>>();
const heroLoads = new Map<string, Promise<boolean>>();

/** A hero's variants, once its file is read. */
export function heroVariants(id: string): ReadonlyMap<string, HeroVariant> | undefined {
  return heroes.get(id);
}

/** Read a hero's file already in memory. */
export async function registerHero(id: string, bytes: ArrayBuffer): Promise<void> {
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
  const { scene } = await new GLTFLoader().parseAsync(bytes, '');
  scene.updateMatrixWorld(true);
  const variants = new Map<string, HeroVariant>();
  for (const root of scene.children) {
    const out: HeroVariant = { shells: [], slots: [], triangles: 0 };
    root.traverse((object) => {
      const name = meshName(object);
      if ((object as Mesh).isMesh) {
        const [group, role] = name.includes('~') ? name.split('~') : ['', name];
        const geometry = kitchenGeometry(object as Mesh, object.matrixWorld);
        out.shells.push({ role, group, geometry });
        out.triangles += geometry.getIndex()!.count / 3;
      } else if (name.startsWith('slot_')) {
        const at = new Vector3();
        const turn = new Quaternion();
        const size = new Vector3();
        object.matrixWorld.decompose(at, turn, size);
        out.slots.push({ name: name.slice(5).replace(/_\d+$/, ''), pose: new Matrix4().compose(at.multiplyScalar(100), turn, new Vector3(1, 1, 1)), size: size.multiplyScalar(100) });
      }
    });
    if (!out.shells.length) throw new Error(`hero ${id} ${meshName(root)} is empty`);
    variants.set(meshName(root), out);
  }
  heroes.set(id, variants);
}

/** Fetch a hero's file once. False when it could not be read (the dish is then picked without heroes). */
export function loadHero(id: string): Promise<boolean> {
  if (heroes.has(id)) return Promise.resolve(true);
  let load = heroLoads.get(id);
  if (!load) {
    load = (async () => {
      try {
        // (The published preview carries each hero as text in a script of its own.)
        const packed = (window as { forageHeroes?: string }).forageHeroes;
        let bytes: ArrayBuffer;
        if (packed) {
          const { default: text } = (await import(/* @vite-ignore */ new URL(`${packed}${id}.js`, document.baseURI).href)) as { default: string };
          bytes = Uint8Array.from(atob(text), (c) => c.charCodeAt(0)).buffer;
        } else {
          const answer = await fetch(`${import.meta.env.BASE_URL}assets/food/hero-${id}.glb`);
          if (!answer.ok) throw new Error(String(answer.status));
          bytes = await answer.arrayBuffer();
        }
        await registerHero(id, bytes);
        return true;
      } catch (error) {
        console.warn(`Hero ${id} did not load:`, error);
        heroLoads.delete(id);
        return false;
      }
    })();
    heroLoads.set(id, load);
  }
  return load;
}

/** A forced variant (`&variant=N`), for the render checks. */
export function forcedVariant(): string | undefined {
  return forced;
}

/** A forced hero (`&hero=burger`), for the render checks: cooked whenever the table qualifies for it. */
let heroForced: string | undefined;
export function setForcedHero(id: string | undefined): void {
  heroForced = id;
}
export function forcedHero(): string | undefined {
  return on ? heroForced : undefined;
}

const BY_FORM = new Map<string, { family: AssetFamily; form: AssetForm }>();
for (const family of FOOD_ASSETS) for (const [key, form] of Object.entries(family.forms)) BY_FORM.set(key, { family, form });

/** A part's entry: its own, its kind's (`smear:*`), or its cut's (`*:dice`). */
const entryOf = (part: { ingredient: string; form: string }) => BY_FORM.get(`${part.ingredient}:${part.form}`) ?? BY_FORM.get(`${part.ingredient}:*`) ?? BY_FORM.get(`*:${part.form}`);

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
