/**
 * Compress the Blender food files in place, without changing a bit of what they hold:
 *   node scripts/compress-glbs.mjs                    every GLB in public/assets/food
 *   node scripts/compress-glbs.mjs <file.glb> ...     only these (the exporters in assets-src/ do this)
 *
 * Meshopt (EXT_meshopt_compression) with no filter, no quantizing, no simplifying, no reordering: each
 * buffer view is stored packed and comes back byte for byte, so points, maps, normals and triangles are
 * the exported ones, in the same order. The rest of the file (names, nodes, accessors) is not touched.
 * Every file is unpacked again and compared before it is written. A file already packed is skipped.
 */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';

const FOOD = fileURLToPath(new URL('../public/assets/food/', import.meta.url));
const EXTENSION = 'EXT_meshopt_compression';
const [MAGIC, JSON_CHUNK, BIN_CHUNK] = [0x46546c67, 0x4e4f534a, 0x004e4942];
/** What one packed view adds to the file's JSON (bytes): a view that saves less stays as it is. */
const NOTE = 140;

const align = (n) => (n + 3) & ~3;

function read(bytes) {
  if (bytes.readUInt32LE(0) !== MAGIC) throw new Error('not a GLB');
  const length = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + length).toString('utf8'));
  return { json, bin: bytes.subarray(28 + length, 28 + length + bytes.readUInt32LE(20 + length)) };
}

function write(json, parts) {
  const text = Buffer.from(JSON.stringify(json), 'utf8');
  const head = Buffer.alloc(align(text.length), 0x20);
  text.copy(head);
  const body = Buffer.concat(parts);
  const out = Buffer.alloc(28);
  [MAGIC, 2, 28 + head.length + body.length, head.length, JSON_CHUNK].forEach((v, i) => out.writeUInt32LE(v, i * 4));
  const bin = out.subarray(20);
  bin.writeUInt32LE(body.length, 0);
  bin.writeUInt32LE(BIN_CHUNK, 4);
  return Buffer.concat([out.subarray(0, 20), head, bin, body]);
}

/** The smallest packing of a view that comes back exactly, or undefined when none is worth it. */
function pack(source, layouts) {
  let best;
  for (const { mode, stride } of layouts) {
    // (A view is padded with zeros to whole elements; its accessor still says how much is used.)
    const count = Math.ceil(source.length / stride);
    const whole = new Uint8Array(count * stride);
    whole.set(source);
    const data = mode === 'ATTRIBUTES' ? MeshoptEncoder.encodeVertexBufferLevel(whole, count, stride, 3, 0) : MeshoptEncoder.encodeGltfBuffer(whole, count, stride, mode);
    if (align(data.length) + NOTE >= (best ? align(best.data.length) + NOTE : align(source.length))) continue;
    const back = new Uint8Array(whole.length);
    MeshoptDecoder.decodeGltfBuffer(back, count, stride, data, mode, 'NONE');
    // (The triangle packing may turn a triangle's corners round: then it is not the same file.)
    if (Buffer.compare(back, whole) === 0) best = { data, mode, stride, count };
  }
  return best;
}

/** A packed copy of a GLB's bytes, or undefined when it is packed already. */
export function compressGlb(bytes) {
  const { json, bin } = read(bytes);
  if (json.extensionsUsed?.includes(EXTENSION)) return undefined;
  if (json.buffers.length !== 1 || json.buffers[0].uri) throw new Error('more than its own buffer');
  const size = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 };
  const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
  const indices = new Set(json.meshes.flatMap((mesh) => mesh.primitives.map((p) => p.indices)));
  const uses = json.bufferViews.map(() => []);
  json.accessors.forEach((accessor, i) => uses[accessor.bufferView]?.push({ ...accessor, index: indices.has(i) }));

  const parts = [];
  let at = 0;
  let unpacked = 0;
  let packed = 0;
  const views = json.bufferViews.map((view, i) => {
    const source = bin.subarray(view.byteOffset ?? 0, (view.byteOffset ?? 0) + view.byteLength);
    const [use] = uses[i];
    let layouts = [];
    if (use && uses[i].length === 1 && !view.byteStride) {
      const element = size[use.componentType] * width[use.type];
      // (Triangles as rows of whole triangles pack best of all; the format's own index modes are tried too.)
      if (use.index) layouts = [{ mode: 'ATTRIBUTES', stride: 12 }, { mode: 'TRIANGLES', stride: element }, { mode: 'INDICES', stride: element }].filter(({ mode }) => mode === 'ATTRIBUTES' || element >= 2);
      else if (element % 4 === 0) layouts = [{ mode: 'ATTRIBUTES', stride: element }];
    }
    const best = pack(source, layouts);
    const data = best?.data ?? source;
    const place = { buffer: 0, byteOffset: at, byteLength: data.length };
    const filled = Buffer.alloc(align(data.length));
    filled.set(data);
    parts.push(filled);
    at += filled.length;
    if (!best) return { ...view, ...place };
    packed++;
    const length = best.count * best.stride;
    const out = { ...view, buffer: 1, byteOffset: unpacked, byteLength: length, extensions: { [EXTENSION]: { ...place, byteStride: best.stride, count: best.count, mode: best.mode } } };
    unpacked += align(length);
    return out;
  });
  if (!packed) return undefined;
  const out = {
    ...json,
    extensionsUsed: [...(json.extensionsUsed ?? []), EXTENSION],
    extensionsRequired: [...(json.extensionsRequired ?? []), EXTENSION],
    bufferViews: views,
    // (The second buffer only stands for the unpacked size, as the extension asks.)
    buffers: [{ byteLength: at }, { byteLength: unpacked, extensions: { [EXTENSION]: { fallback: true } } }],
  };
  const file = write(out, parts);
  same(bytes, file);
  return file;
}

/** A GLB's views as they were before packing. */
function unpack(bytes) {
  const { json, bin } = read(bytes);
  const views = json.bufferViews.map((view) => {
    const from = view.extensions?.[EXTENSION];
    const { byteOffset = 0, byteLength } = from ?? view;
    const data = new Uint8Array(bin.subarray(byteOffset, byteOffset + byteLength));
    if (!from) return data;
    const back = new Uint8Array(from.count * from.byteStride);
    MeshoptDecoder.decodeGltfBuffer(back, from.count, from.byteStride, data, from.mode, from.filter);
    return back;
  });
  return { json, views };
}

/** Throws unless both files hold the same names, nodes, accessors and, byte for byte, the same data. */
function same(before, after) {
  const [a, b] = [unpack(before), unpack(after)];
  const rest = ({ bufferViews, buffers, extensionsUsed, extensionsRequired, ...json }) => JSON.stringify(json);
  if (rest(a.json) !== rest(b.json)) throw new Error('its names or nodes changed');
  a.views.forEach((view, i) => {
    if (Buffer.compare(view, b.views[i].subarray(0, view.length)) !== 0) throw new Error(`view ${i} changed`);
  });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
  const given = process.argv.slice(2);
  const files = given.length ? given : readdirSync(FOOD).filter((name) => name.endsWith('.glb')).map((name) => join(FOOD, name));
  const total = {};
  for (const path of files) {
    const before = readFileSync(path);
    const after = compressGlb(before);
    if (after) writeFileSync(path, after);
    const name = basename(path);
    console.log(`${name}: ${after ? `${(before.length / 1024).toFixed(0)} KB to ${(after.length / 1024).toFixed(0)} KB` : `${(before.length / 1024).toFixed(0)} KB, already packed`}`);
    for (const group of [/^hero-/.test(name) ? 'heroes' : /^raw-/.test(name) ? 'raw' : 'families', 'all']) {
      const sum = (total[group] ??= { files: 0, before: 0, after: 0 });
      sum.files++;
      sum.before += before.length;
      sum.after += (after ?? before).length;
    }
  }
  for (const [group, { files: n, before, after }] of Object.entries(total)) console.log(`${group}: ${n} files, ${before} to ${after} bytes (${(before / 1e6).toFixed(2)} to ${(after / 1e6).toFixed(2)} MB)`);
}
