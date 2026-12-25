import { IcosahedronGeometry } from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { expect, test } from 'vitest';
import { finelyDividedSphere } from './appleBody';

test('the finely divided ball is the one three.js makes, point for point', () => {
  const theirs = new IcosahedronGeometry(1, 56);
  theirs.deleteAttribute('normal');
  theirs.deleteAttribute('uv');
  const merged = mergeVertices(theirs);
  const { points, index } = finelyDividedSphere();
  expect(points).toEqual(merged.getAttribute('position').array);
  expect(index).toEqual(merged.index!.array);
});
