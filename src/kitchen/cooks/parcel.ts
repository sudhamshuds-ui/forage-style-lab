import { Box3, BufferAttribute, BufferGeometry, Sphere, Vector3 } from 'three';
import type { FormPiece } from '../../ingredients/forms/kit/piece';

/**
 * A dish's pieces, wrapped up to be handed from a cook (cook.worker.ts) to the page and unwrapped there.
 * Only plain numbers can cross, so each shape goes as its lists of numbers, bit for bit as they were made.
 */
type Numbers = Float32Array | Float64Array | Uint8Array | Uint16Array | Uint32Array | Int8Array | Int16Array | Int32Array;

interface PackedGeometry {
  attributes: { name: string; array: Numbers; itemSize: number; normalized: boolean }[];
  index: Numbers | null;
  /** Its box (lowest, then highest corner) and its sphere (middle, radius), if they were worked out. */
  box: number[] | null;
  sphere: number[] | null;
}

export interface Parcel {
  geometries: PackedGeometry[];
  /** Each piece, with the number of its geometry (two pieces may share one). */
  pieces: (Omit<FormPiece, 'geometry'> & { geometry: number })[];
}

/** Wrap pieces up. `buffers` are the lists' own memory, to hand over instead of copying once more. */
export function pack(pieces: FormPiece[]): { parcel: Parcel; buffers: ArrayBuffer[] } {
  const buffers: ArrayBuffer[] = [];
  // (Always a copy: a cook keeps the asset shapes it works from.)
  const own = <T extends Numbers>(array: T): T => {
    const copy = array.slice() as T;
    buffers.push(copy.buffer as ArrayBuffer);
    return copy;
  };
  const numbers = new Map<BufferGeometry, number>();
  const geometries: PackedGeometry[] = [];
  const wrap = (geometry: BufferGeometry): number => {
    const known = numbers.get(geometry);
    if (known !== undefined) return known;
    if (Object.keys(geometry.morphAttributes).length || geometry.groups.length) throw new Error('a piece this parcel cannot carry');
    const { boundingBox: box, boundingSphere: sphere, index } = geometry;
    geometries.push({
      attributes: Object.entries(geometry.attributes).map(([name, attribute]) => {
        if (!(attribute instanceof BufferAttribute)) throw new Error('a piece this parcel cannot carry');
        return { name, array: own(attribute.array as Numbers), itemSize: attribute.itemSize, normalized: attribute.normalized };
      }),
      index: index ? own(index.array as Numbers) : null,
      box: box ? [...box.min.toArray(), ...box.max.toArray()] : null,
      sphere: sphere ? [...sphere.center.toArray(), sphere.radius] : null,
    });
    numbers.set(geometry, geometries.length - 1);
    return geometries.length - 1;
  };
  return { parcel: { pieces: pieces.map((piece) => ({ ...piece, geometry: wrap(piece.geometry) })), geometries }, buffers };
}

export function unpack({ geometries, pieces }: Parcel): FormPiece[] {
  const made = geometries.map(({ attributes, index, box, sphere }) => {
    const geometry = new BufferGeometry();
    for (const { name, array, itemSize, normalized } of attributes) geometry.setAttribute(name, new BufferAttribute(array, itemSize, normalized));
    if (index) geometry.setIndex(new BufferAttribute(index, 1));
    if (box) geometry.boundingBox = new Box3(new Vector3().fromArray(box, 0), new Vector3().fromArray(box, 3));
    if (sphere) geometry.boundingSphere = new Sphere(new Vector3().fromArray(sphere, 0), sphere[3]);
    return geometry;
  });
  return pieces.map((piece) => ({ ...piece, geometry: made[piece.geometry] }));
}
