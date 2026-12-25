import { BufferAttribute, BufferGeometry, Color, DirectionalLight, Mesh, PCFShadowMap, PerspectiveCamera, Quaternion, Scene, Vector2, Vector3, WebGLRenderer, WebGLRenderTarget } from 'three';
import { defaultSettings } from '../../params';
import { StylizedLook } from '../../shading/stylizedMaterial';
import { EFFECT_STACK } from '../../shading/effects';
import type { FrameContext } from '../../shading/effect';
import { createSubject } from '../../ingredients/subject';
import { findIngredient } from '../../ingredients/registry';
import { RAW_ASSETS } from '../../ingredients/rawManifest';
import { registerRawAsset } from '../../ingredients/rawAssets';
import { outlinePoints } from '../../scene/framing';
import { Painter, type PaintFrame } from '../../painting/painter';
import { endlessRoom, roomUniforms } from '../../kitchen/room/floor';

/**
 * Small icons cut straight from the game's own painted ingredients (the user, 2026-12-25: "make better
 * icons"): the same model, the same light, the same paint, posed for a tiny square and with nothing
 * behind it. `turn` turns it on the table, `lean` tilts it in the picture and
 * `tip` towards you, `up` is how high you look from (all in degrees), `keep` how many of a
 * cluster stay, `only` which loose pieces of a pile (each within so far of a spot on
 * the table; it can be nudged from there).
 */
export interface Pose { turn?: number; up?: number; lean?: number; tip?: number; keep?: number; size?: number; hide?: string[]; only?: [x: number, z: number, within: number, dx?: number, dy?: number, dz?: number][] }

const canvas = document.getElementById('canvas') as HTMLCanvasElement;
const renderer = new WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = PCFShadowMap;
const settings = defaultSettings();
settings.scene.idleSpin = false;
const look = new StylizedLook(EFFECT_STACK);
const painter = new Painter();
const DEG = Math.PI / 180;

/** The loose pieces a mesh is made of: every corner's piece, and each piece's middle. */
function pieces(geometry: BufferGeometry): { of: Int32Array; middle: Vector3[] } {
  const at = geometry.getAttribute('position') as BufferAttribute, index = geometry.getIndex()!, up = new Int32Array(at.count).map((_, i) => i);
  const top = (i: number): number => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  const seen = new Map<string, number>();
  for (let i = 0; i < at.count; i++) { const k = [at.getX(i), at.getY(i), at.getZ(i)].map((n) => n.toFixed(4)).join(); const j = seen.get(k); if (j === undefined) seen.set(k, i); else up[top(i)] = top(j); }
  for (let t = 0; t < index.count; t += 3) { const a = top(index.getX(t)); up[top(index.getX(t + 1))] = a; up[top(index.getX(t + 2))] = a; }
  const name = new Map<number, number>(), of = new Int32Array(at.count), sum: Vector3[] = [], n: number[] = [];
  for (let i = 0; i < at.count; i++) { const k = top(i); if (!name.has(k)) { name.set(k, sum.length); sum.push(new Vector3()); n.push(0); } of[i] = name.get(k)!; sum[of[i]].add(new Vector3().fromBufferAttribute(at, i)); n[of[i]]++; }
  return { of, middle: sum.map((v, i) => v.divideScalar(n[i])) };
}
const load = async (id: string) => {
  const raw = RAW_ASSETS.find((a) => a.id === id && a.status === 'ready');
  if (raw) await registerRawAsset(id, await (await fetch(`${import.meta.env.BASE_URL}assets/food/${raw.file}`)).arrayBuffer());
};
/** What a pile is made of (for choosing what to keep). */
async function whatIsIn(id: string): Promise<string[]> {
  await load(id);
  const subject = createSubject(findIngredient(id)!, look), list: string[] = [];
  subject.update(settings, true);
  subject.group.traverse((o) => { if (o instanceof Mesh && o.geometry.getIndex()) { const p = pieces(o.geometry); list.push(`${o.name}: ${p.middle.length <= 24 ? p.middle.map((m) => `${m.x.toFixed(2)},${m.z.toFixed(2)}^${m.y.toFixed(2)}`).join('  ') : p.middle.length + ' pieces'}`); } });
  return list;
}

async function paintIcon(id: string, { turn, up = 18, lean = 0, tip = 0, keep, size = 1200, hide = [], only }: Pose = {}): Promise<string> {
  await load(id);
  const entry = findIngredient(id)!, subject = createSubject(entry, look);
  subject.update(settings, true);
  if (keep) subject.group.children.slice(keep).forEach((m) => m.removeFromParent());
  subject.group.traverse((o) => void (o instanceof Mesh && hide.includes(o.name) && (o.visible = false)));
  if (only) subject.group.traverse((o) => {
    if (!(o instanceof Mesh) || !o.geometry.getIndex()) return;
    const { of, middle } = pieces(o.geometry), index = o.geometry.getIndex()!, kept: number[] = [];
    const stays = middle.map((m) => only.find(([x, z, within]) => Math.hypot(m.x - x, m.z - z) <= within));
    for (let t = 0; t < index.count; t += 3) if (stays[of[index.getX(t)]]) kept.push(index.getX(t), index.getX(t + 1), index.getX(t + 2));
    if (!kept.length) return void (o.visible = false);
    // Only the corners still in use, so what is gone does not count when it is framed.
    const map = new Map<number, number>(), order: number[] = [];
    const next = kept.map((i) => { if (!map.has(i)) { map.set(i, order.length); order.push(i); } return map.get(i)!; });
    const small = new BufferGeometry();
    for (const [name, a] of Object.entries(o.geometry.attributes) as [string, BufferAttribute][]) { const list = new Float32Array(order.length * a.itemSize); order.forEach((i, k) => { for (let c = 0; c < a.itemSize; c++) list[k * a.itemSize + c] = a.getComponent(i, c); }); 
      if (name === 'position') order.forEach((i, k) => { const [, , , dx = 0, dy = 0, dz = 0] = stays[of[i]]!; list[k * 3] += dx; list[k * 3 + 1] += dy; list[k * 3 + 2] += dz; });
      small.setAttribute(name, new BufferAttribute(list, a.itemSize)); }
    small.setIndex(next); o.geometry = small;
  });
  // Turned on the table, tipped towards you, then leaned in the picture itself (round the line of sight).
  subject.group.rotation.set(tip * DEG, (turn ?? subject.turn) * DEG, 0, 'XYZ');
  subject.group.quaternion.premultiply(new Quaternion().setFromAxisAngle(new Vector3(0, Math.sin(up * DEG), Math.cos(up * DEG)), lean * DEG));
  subject.group.updateMatrixWorld(true);
  const points = outlinePoints(subject.group, 3000), lo = new Vector3(Infinity, Infinity, Infinity), hi = lo.clone().negate();
  for (const p of points) lo.min(p), hi.max(p);
  const middle = lo.clone().add(hi).multiplyScalar(0.5), radius = Math.max(...points.map((p) => p.distanceTo(middle)));

  const scene = new Scene(), camera = new PerspectiveCamera(22, 1, 0.05, 400), { wall } = endlessRoom(lo.y);
  const far = (radius * 1.12) / Math.sin(11 * DEG);
  camera.position.set(middle.x, middle.y + Math.sin(up * DEG) * far, middle.z + Math.cos(up * DEG) * far);
  camera.lookAt(middle);
  camera.updateMatrixWorld();
  wall.position.copy(camera.position);
  roomUniforms.uEye.value.copy(camera.position);
  const light = new DirectionalLight(0xffffff, 1), sc = light.shadow.camera, lamp = new Vector3(settings.light.direction.x, settings.light.direction.y, 0.5).normalize();
  Object.assign(light, { castShadow: true });
  light.shadow.mapSize.set(2048, 2048); light.shadow.radius = 2; light.shadow.bias = -0.0008; light.shadow.normalBias = 0.006 * radius;
  light.target.position.copy(middle); light.position.copy(middle).addScaledVector(lamp, radius * 4);
  Object.assign(sc, { left: -radius * 1.3, right: radius * 1.3, top: radius * 1.3, bottom: -radius * 1.3, near: 0.1, far: radius * 8 }); sc.updateProjectionMatrix();
  scene.add(wall, subject.group, light, light.target);

  const colours = subject.colours(settings);
  // What is behind it is close to its own colour, so no pale edge is left when it is cut out.
  roomUniforms.uHue.value.set(colours.base).lerp(new Color(colours.shadow), 0.35);
  const centre = subject.centre.clone().applyMatrix4(subject.group.matrixWorld);
  const context: FrameContext = { lightDirection: lamp, cameraPosition: camera.position.clone(), cameraRight: new Vector3().setFromMatrixColumn(camera.matrixWorld, 0), objectCentre: centre, objectRadius: subject.radius, groundY: lo.y, objectColours: colours, contacts: [], rimGlints: entry.rimGlints !== false, shadowTint: entry.shadowTint ?? 1 };
  renderer.setPixelRatio(1);
  renderer.setSize(size, size, false);
  painter.setSize(size, size);
  look.update(settings, context);
  const frame: PaintFrame = { lightScreen: new Vector2(lamp.x, lamp.y).normalize(), objectUv: new Vector2(0.5, 0.5), objectRadius: 0.42, objectBase: colours.base, pieces: [], horizonUv: null };
  painter.render(renderer, scene, camera, settings, frame);
  painter.render(renderer, scene, camera, settings, frame);
  const gl = renderer.getContext(), paint = new Uint8Array(size * size * 4);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.readPixels(0, 0, size, size, gl.RGBA, gl.UNSIGNED_BYTE, paint);

  // Its own silhouette, for the cut.
  wall.visible = false;
  const target = new WebGLRenderTarget(size, size), solid = new Uint8Array(size * size * 4);
  renderer.setRenderTarget(target); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, camera);
  renderer.readRenderTargetPixels(target, 0, 0, size, size, solid);
  renderer.setRenderTarget(null); target.dispose();
  const out = new ImageData(size, size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const from = ((size - 1 - y) * size + x) * 4, to = (y * size + x) * 4;
    out.data[to] = paint[from]; out.data[to + 1] = paint[from + 1]; out.data[to + 2] = paint[from + 2];
    out.data[to + 3] = solid[from] + solid[from + 1] + solid[from + 2] + solid[from + 3] > 0 ? 255 : 0;
  }
  const sheet = document.createElement('canvas');
  sheet.width = sheet.height = size;
  sheet.getContext('2d')!.putImageData(out, 0, 0);
  subject.dispose();
  return sheet.toDataURL('image/png');
}
Object.assign(window, { paintIcon, whatIsIn });
document.body.dataset.ready = '';
