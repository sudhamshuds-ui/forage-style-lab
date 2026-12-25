import { BoxGeometry, DirectionalLight, Group, Mesh, PerspectiveCamera, Scene } from 'three';
import { expect, test } from 'vitest';
import { SteadyShadow } from './steadyShadow';

test('the shadow map is only drawn again when a shadow could have changed', () => {
  const scene = new Scene();
  const lamp = new DirectionalLight();
  lamp.castShadow = true;
  const layer = new Group();
  const pear = new Mesh(new BoxGeometry());
  const floor = new Mesh(new BoxGeometry());
  pear.castShadow = true;
  layer.add(pear);
  scene.add(lamp, lamp.target, layer, floor, new PerspectiveCamera());
  const steady = new SteadyShadow();
  const looks = (change: () => unknown): boolean => {
    change();
    scene.updateMatrixWorld();
    return steady.changed(scene);
  };
  expect(looks(() => 0)).toBe(true);
  expect(looks(() => 0)).toBe(false);
  // The camera, and what casts no shadow, change nothing.
  expect(looks(() => scene.children[4].position.set(3, 2, 1))).toBe(false);
  expect(looks(() => floor.position.set(3, 2, 1))).toBe(false);
  // Whatever casts one does: moved (also by its layer), hidden, another shape, another thing, another lamp.
  for (const change of [
    () => pear.position.setX(1),
    () => layer.scale.setScalar(2),
    () => (pear.visible = false),
    () => (pear.visible = true),
    () => (pear.geometry = new BoxGeometry(2)),
    () => (pear.geometry.attributes.position.needsUpdate = true),
    () => layer.add(Object.assign(new Mesh(new BoxGeometry()), { castShadow: true })),
    () => layer.remove(layer.children[1]),
    () => lamp.position.set(1, 5, 2),
    () => lamp.target.position.set(1, 0, 0),
    () => (lamp.shadow.camera.left = -9),
    () => (lamp.castShadow = false),
    () => (lamp.castShadow = true),
    () => steady.forget(),
  ]) {
    expect(looks(change)).toBe(true);
    expect(looks(() => 0)).toBe(false);
  }
});
