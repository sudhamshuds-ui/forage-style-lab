import type { Group } from 'three';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

/**
 * The one way a Blender file is read, in the app and in the tests. The files are packed with meshopt
 * (scripts/compress-glbs.mjs), so the loader always has its decoder.
 *
 * Only ever imported when a file is about to be read (`await import('./glb')`), never at page boot.
 */
export async function readGlb(bytes: ArrayBuffer): Promise<Group> {
  const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes, '');
  scene.updateMatrixWorld(true);
  return scene;
}
