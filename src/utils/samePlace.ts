/**
 * For every point in a list (x, y, z after one another), the first point that lies in exactly the same
 * place: its own number when it is the first. The exporter writes a point once for every face that needs
 * it, and smooth shading needs them to be one again.
 *
 * It looks them up in a table of numbers. With text keys ("x,y,z") this was the slowest part of reading a
 * Blender file, and it froze the page on a phone.
 */
export function samePlace(points: Float64Array): Int32Array {
  const count = points.length / 3;
  let size = 16;
  while (size < count * 2) size *= 2;
  /** The first point's number plus one, by where its place falls in the table (0: free). */
  const table = new Int32Array(size);
  const first = new Int32Array(count);
  const number = new Float64Array(3);
  const bits = new Int32Array(number.buffer);
  for (let i = 0; i < count; i++) {
    // (Adding 0 makes a minus zero a plain one: the same place.)
    const x = (number[0] = points[i * 3] + 0);
    const y = (number[1] = points[i * 3 + 1] + 0);
    const z = (number[2] = points[i * 3 + 2] + 0);
    let h = Math.imul(bits[0] ^ Math.imul(bits[1], 0x9e3779b1), 0x85ebca6b);
    h = Math.imul(h ^ (h >>> 15) ^ bits[2] ^ Math.imul(bits[3], 0x9e3779b1), 0xc2b2ae35);
    h = Math.imul(h ^ (h >>> 13) ^ bits[4] ^ Math.imul(bits[5], 0x9e3779b1), 0x27d4eb2f);
    let at = (h ^ (h >>> 16)) & (size - 1);
    for (;;) {
      const there = table[at] - 1;
      if (there < 0) {
        table[at] = i + 1;
        first[i] = i;
        break;
      }
      if (points[there * 3] === x && points[there * 3 + 1] === y && points[there * 3 + 2] === z) {
        first[i] = there;
        break;
      }
      at = (at + 1) & (size - 1);
    }
  }
  return first;
}

/** An index as three.js itself would keep it: the small kind while every number fits. */
export function indexArray(numbers: ArrayLike<number>): Uint16Array | Uint32Array {
  let most = 0;
  for (let i = 0; i < numbers.length; i++) if (numbers[i] > most) most = numbers[i];
  return most >= 65535 ? Uint32Array.from(numbers) : Uint16Array.from(numbers);
}
