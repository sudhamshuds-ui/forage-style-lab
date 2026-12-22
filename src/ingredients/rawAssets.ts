import { BufferAttribute, BufferGeometry, Vector3, type Matrix4, type Mesh } from 'three';
import { foodAssetsOn, meshName } from '../dishes/assets/foodAssets';
import { finishPieces, type FormPiece } from './forms/kit/piece';
import { CRYSTAL, CRYSTAL_LOOKS } from '../dishes/kit/crystal';
import { RAW_ASSETS, type RawAsset, type RawRole } from './rawManifest';

/**
 * The raw pantry ingredients modelled in Blender (assets-src/raw_<id>.py), shared by standard Forage
 * and the kitchen. Same switch as the cooked dishes' assets (`?assets=0` turns both off), and an
 * ingredient whose file is missing, broken or not read yet is simply its coded form.
 *
 * Nothing is read at page boot. The bytes are fetched in the background, then each file is turned
 * into geometry in an idle moment of its own, so a drop or a Shuffle never waits for one:
 *
 *   prefetchRawAssets()   bytes only, at boot
 *   parseRawWhenIdle()    one file per idle moment
 *   rawPieces(id, seed)   a copy of one member's pieces, or undefined (then the coded form is built)
 */

/** One mesh as the subject takes it: cm, with the maps its coded piece has. */
interface RawMesh {
  look: RawRole;
  geometry: BufferGeometry;
}

const BY_ID = new Map<string, RawAsset>(RAW_ASSETS.map((asset) => [asset.id, asset]));
/** Read and ready to copy: each file's variants, in name order. */
const parsed = new Map<string, RawMesh[][]>();
/** Fetched, not read yet. */
const bytes = new Map<string, ArrayBuffer>();
/** Could not be fetched or read: coded from now on. */
const failed = new Set<string>();
const parsing = new Map<string, Promise<boolean>>();
const listeners = new Set<(id: string) => void>();

/**
 * A mesh out of the file, in cm: the same conventions as the kitchen's (`kitchenGeometry`: the map
 * turned back up, `ownPos` each point's own place before it was laid down, a second map read as
 * `leafMap`), but a point keeps one copy for each map it has, so a printed label or a leaf's edge
 * stays true. Normals are smooth across those copies.
 */
function rawGeometry(mesh: Mesh, look: RawRole): BufferGeometry {
  const { attributes, index } = mesh.geometry;
  const position = attributes.position;
  const uv = attributes.uv;
  if (!position || !uv || !index) throw new Error(`${mesh.name} is missing its points, map or faces`);
  const pose: Matrix4 = mesh.matrixWorld;
  const count = position.count;
  const points = new Float32Array(count * 3);
  const own = new Float32Array(count * 3);
  const map = new Float32Array(count * 2);
  const p = new Vector3();
  // (A form of several bodies, six eggs in a tray, writes each body's own frame itself.)
  const given = attributes._ownpos;
  for (let i = 0; i < count; i++) {
    p.fromBufferAttribute(position, i);
    if (given) own.set([given.getX(i), given.getY(i), given.getZ(i)], i * 3);
    else own.set([p.x * 100, p.y * 100, p.z * 100], i * 3);
    p.applyMatrix4(pose).multiplyScalar(100).toArray(points, i * 3);
    map[i * 2] = uv.getX(i);
    map[i * 2 + 1] = 1 - uv.getY(i);
  }
  for (const list of [points, own, map]) if (!list.every(Number.isFinite)) throw new Error(`${mesh.name} has a point that is not a number`);

  // Smooth normals, weighted by area, shared by every copy of a point.
  const first = new Int32Array(count);
  const seen = new Map<string, number>();
  for (let i = 0; i < count; i++) {
    const key = `${position.getX(i)},${position.getY(i)},${position.getZ(i)}`;
    const at = seen.get(key);
    if (at === undefined) seen.set(key, i);
    first[i] = at ?? i;
  }
  const sum = new Float32Array(count * 3);
  const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
  for (let t = 0; t < index.count; t += 3) {
    const corners = [index.getX(t), index.getX(t + 1), index.getX(t + 2)];
    a.fromArray(points, corners[0] * 3);
    b.fromArray(points, corners[1] * 3).sub(a);
    c.fromArray(points, corners[2] * 3).sub(a);
    b.cross(c);
    for (const i of corners) for (let k = 0; k < 3; k++) sum[first[i] * 3 + k] += b.getComponent(k);
  }
  const normals = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) a.fromArray(sum, first[i] * 3).normalize().toArray(normals, i * 3);

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(points, 3));
  geometry.setAttribute('normal', new BufferAttribute(normals, 3));
  // (Only the maps the coded piece has: the skins read a missing map as "none".)
  if (look.uv) geometry.setAttribute('uv', new BufferAttribute(map, 2));
  if (look.own) geometry.setAttribute('ownPos', new BufferAttribute(own, 3));
  if (look.leafMap) {
    const leaf = attributes.uv1;
    if (!leaf) throw new Error(`${mesh.name} has no leaf map`);
    const flat = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) flat.set([leaf.getX(i), 1 - leaf.getY(i)], i * 2);
    geometry.setAttribute('leafMap', new BufferAttribute(flat, 2));
  }
  geometry.setIndex(Array.from(index.array));
  return geometry;
}

/** Read one file already in memory. Throws when it does not hold what the manifest says. */
export async function registerRawAsset(id: string, data: ArrayBuffer): Promise<void> {
  const asset = BY_ID.get(id);
  if (!asset) throw new Error(`no raw asset ${id}`);
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
  const { scene } = await new GLTFLoader().parseAsync(data, '');
  scene.updateMatrixWorld(true);
  const variants = new Map<string, RawMesh[]>();
  for (const empty of scene.children) {
    const found = new Map<string, Mesh[]>();
    empty.traverse((object) => {
      if ((object as Mesh).isMesh) found.set(meshName(object), [...(found.get(meshName(object)) ?? []), object as Mesh]);
    });
    if (found.size !== asset.roles.length || asset.roles.some(({ role }) => !found.has(role))) throw new Error(`${meshName(empty)} has ${[...found.keys()].join(', ')}, not ${asset.roles.map(({ role }) => role).join(', ')}`);
    // In the coded form's order: the first piece is the hero (its highlight and skin).
    variants.set(meshName(empty), asset.roles.flatMap((look) => found.get(look.role)!.map((mesh) => ({ look, geometry: rawGeometry(mesh, look) }))));
  }
  if (!variants.size) throw new Error(`${asset.file} is empty`);
  parsed.set(id, [...variants].sort(([a], [b]) => a.localeCompare(b)).map(([, meshes]) => meshes));
}

/** The meshes of each variant (cm, resting on y = 0), for the checks. */
export function rawVariants(id: string): readonly (readonly { role: string; geometry: BufferGeometry }[])[] | undefined {
  return parsed.get(id)?.map((meshes) => meshes.map(({ look, geometry }) => ({ role: look.role, geometry })));
}

/**
 * A thick block of glass as the approved crystal glass is painted: a clear white body, its soft silver line laid
 * on it. (The body is solid: see-through, the bottle's own shadow under it read as a gap, and the bottle floated.)
 */
function crystalPiece(piece: FormPiece): FormPiece[] {
  const layer = (as: string, role: string): FormPiece => {
    const { family, skin } = CRYSTAL_LOOKS.find((look) => look.role === as)!;
    return { ...piece, role, geometry: role === piece.role ? piece.geometry : piece.geometry.clone(), ...(role === piece.role ? {} : { seeThrough: CRYSTAL[as], noShadow: true }), paint: { family, skin } };
  };
  return [layer('glassBase', piece.role), layer('glassEdgeWide', 'glassEdgeWide'), layer('glassEdge', 'glassEdge')];
}

/**
 * One member's pieces, placed as the coded form's are (lowest point at y = 0, footprint centred),
 * or undefined: build the coded form. Members of a cluster have seeds of their own, so each takes
 * the next variant.
 */
export function rawPieces(id: string, seed: number): FormPiece[] | undefined {
  const variants = rawReady(id) ? parsed.get(id) : undefined;
  if (!variants) return undefined;
  const meshes = variants[seed % variants.length];
  const pieces: FormPiece[] = meshes.map(({ look: { role, doubleSided, seeThrough, noShadow }, geometry }) => ({ role, doubleSided, seeThrough, noShadow, keepNormals: true, matte: true, geometry: geometry.clone() }));
  finishPieces(pieces);
  // (From here on keepNormals means a skin lying on another piece, drawn in front of it.)
  pieces.forEach((piece, i) => (piece.keepNormals = meshes[i].look.decal));
  return pieces.flatMap((piece, i) => (meshes[i].look.crystal ? crystalPiece(piece) : [piece]));
}

/** True when this ingredient can be built from its asset right now. */
export function rawReady(id: string): boolean {
  return foodAssetsOn() && BY_ID.get(id)?.status === 'ready' && parsed.has(id);
}

/** True while its asset may still arrive (being fetched, or here and not read yet). */
export function rawPending(id: string): boolean {
  return foodAssetsOn() && BY_ID.get(id)?.status === 'ready' && !parsed.has(id) && !failed.has(id);
}

/** Called each time an ingredient's asset is read (to remake one that is ready but not on screen). */
export function onRawReady(listener: (id: string) => void): void {
  listeners.add(listener);
}

/** One file's bytes: from the site, or in the published preview from a script of its own (scripts/preview-kitchen.mjs). */
async function fetchBytes({ id, file }: RawAsset): Promise<ArrayBuffer> {
  const packed = (window as { forageRaw?: string }).forageRaw;
  if (packed) {
    const { default: text } = (await import(/* @vite-ignore */ new URL(`${packed}${id}.js`, document.baseURI).href)) as { default: string };
    return Uint8Array.from(atob(text), (c) => c.charCodeAt(0)).buffer;
  }
  const answer = await fetch(`${import.meta.env.BASE_URL}assets/food/${file}`);
  if (!answer.ok) throw new Error(String(answer.status));
  return answer.arrayBuffer();
}

let prefetching = false;
/** Fetch every ready file's bytes once, and nothing more. What does not arrive stays coded. */
export function prefetchRawAssets(): void {
  if (prefetching || !foodAssetsOn()) return;
  prefetching = true;
  for (const asset of RAW_ASSETS) {
    if (asset.status !== 'ready') continue;
    fetchBytes(asset).then(
      (data) => void bytes.set(asset.id, data),
      (error) => {
        failed.add(asset.id);
        console.warn(`Raw ingredient ${asset.file} did not load:`, error);
      },
    );
  }
}

/** Read one fetched file (once). False when its bytes are not here or it is broken. */
function parseRaw(id: string): Promise<boolean> {
  let job = parsing.get(id);
  const data = bytes.get(id);
  if (!job && data) {
    bytes.delete(id);
    job = registerRawAsset(id, data).then(
      () => {
        for (const listener of listeners) listener(id);
        return true;
      },
      (error) => {
        failed.add(id);
        console.warn(`Raw ingredient ${id} left out:`, error);
        return false;
      },
    );
    parsing.set(id, job);
  }
  return job ?? Promise.resolve(false);
}

/**
 * Read the fetched files one at a time, each in an idle moment of its own, those in `first` before the
 * rest. Nothing is read while `busy` (a transition, a dish cooking): it would hold a frame.
 */
export function parseRawWhenIdle(whenIdle: (job: () => void) => void, busy: () => boolean, first: () => Iterable<string> = () => []): void {
  const next = () => {
    if (!RAW_ASSETS.some(({ id }) => rawPending(id))) return;
    const wanted = [...first()].find((id) => bytes.has(id));
    const id = wanted ?? bytes.keys().next().value;
    if (id === undefined || busy()) return void window.setTimeout(next, 150);
    whenIdle(() => {
      if (busy()) return void window.setTimeout(next, 150);
      void parseRaw(id).then(next);
    });
  };
  next();
}
