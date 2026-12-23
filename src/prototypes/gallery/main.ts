import './gallery.css';
import { Color, DirectionalLight, Group, Mesh, PCFShadowMap, PerspectiveCamera, Plane, Raycaster, Scene, ShaderMaterial, Vector2, Vector3, WebGLRenderer, type IUniform } from 'three';
import { EASE, gsap, prefersReducedMotion } from '../../motion';
import { defaultSettings } from '../../params';
import { applyPalette, findPalette } from '../../palettes';
import { Ground } from '../../scene/ground';
import { outlinePoints } from '../../scene/framing';
import { StylizedLook } from '../../shading/stylizedMaterial';
import { EFFECT_STACK } from '../../shading/effects';
import type { FrameContext } from '../../shading/effect';
import { FAMILIES } from '../../ingredients/families';
import { createSubject, type Subject } from '../../ingredients/subject';
import { composedDish } from '../../dishes/compose/build';
import { withFamilies } from '../../dishes/compose/families';
import { loadHero } from '../../dishes/assets/foodAssets';
import { cookSeed, pickDish } from '../../dishes/compose/pick';
import { Painter, type PaintFrame } from '../../painting/painter';
import { endlessRoom, roomUniforms, SPOTS } from './room';

/**
 * My dishes: the saved dishes, each the real 3D dish, standing in one endless painted room. The camera
 * glides from dish to dish (the arrows) or goes where it is dragged. The row of dishes closes into a
 * ring, so there is always a next one. (Sample dishes: nothing is saved yet.)
 */
interface Saved { name: string; made: string; table: string[]; choices: { course: string; taste: string; wild: number } }
const SAVED: Saved[] = [
  { name: 'Spinach and lemon salad', made: 'A savoury main, by the book', table: ['spinach', 'lemon'], choices: { course: 'Main', taste: 'Savoury', wild: 0 } },
  { name: 'Sunday pancakes', made: 'A sweet dessert, by the book', table: ['strawberry', 'milk'], choices: { course: 'Dessert', taste: 'Sweet', wild: 20 } },
  { name: 'Toast of the gods', made: 'A savoury starter, by the book', table: ['tomato', 'cheese', 'baguette'], choices: { course: 'Starter', taste: 'Savoury', wild: 20 } },
  { name: 'Blueberry tower', made: 'A sweet snack, completely unhinged', table: ['blueberries', 'butter', 'eggs'], choices: { course: 'Snack', taste: 'Sweet', wild: 90 } },
  { name: 'Rosti for two', made: 'A savoury main, by the book', table: ['eggs', 'potato', 'onion'], choices: { course: 'Main', taste: 'Savoury', wild: 10 } },
  { name: 'Peach cloud', made: 'A sweet dessert, by the book', table: ['peach', 'rice', 'milk'], choices: { course: 'Dessert', taste: 'Sweet', wild: 20 } },
];
const N = SAVED.length;
/** Where each place is: a loose, wandering row, so a neighbour always looks in from the side. */
const STEP = 4.85;
const DEPTH = [0, -1.0, 0.15, -1.2, 0, -0.9];
const wrap = (k: number) => ((k % N) + N) % N;
const placeX = (k: number) => k * STEP;
const placeZ = (k: number) => DEPTH[wrap(k) % DEPTH.length];

const settings = defaultSettings();
settings.scene.idleSpin = false;
const box = document.getElementById('room') as HTMLElement;
const canvas = document.getElementById('canvas') as HTMLCanvasElement;
const renderer = new WebGLRenderer({ canvas, antialias: false });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = PCFShadowMap;
const scene = new Scene();
const camera = new PerspectiveCamera(28, 16 / 9, 0.1, 260);
const look = new StylizedLook(EFFECT_STACK);
const painter = new Painter();
const ground = new Ground();
const GROUND = 0;
const { floor, wall } = endlessRoom(GROUND);
const dishes = new Group();
scene.add(wall, floor, ground.mesh, dishes);
const light = new DirectionalLight(0xffffff, 1);
light.castShadow = true;
light.shadow.mapSize.set(4096, 4096);
light.shadow.radius = 2;
light.shadow.bias = -0.0008;
light.shadow.normalBias = 0.006;
Object.assign(light.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 0.5, far: 30 });
scene.add(light, light.target);

/* ---------- The dishes ---------- */

interface Item { subject: Subject; scale: number; room: string; own: { anchor: IUniform<Vector3>; rimGlints: IUniform<number>; shadowMix: IUniform<number>; size: IUniform<number> }; centre: Vector3; k: number }
const items: (Item | null)[] = SAVED.map(() => null);
const pause = () => new Promise((resolve) => setTimeout(resolve, 0));

async function build(i: number): Promise<void> {
  const { table, choices } = SAVED[i];
  const seed = cookSeed(table, choices, 0);
  let idea = pickDish(table, choices, seed, { attempt: 0 });
  if (idea.hero && !(await loadHero(idea.hero.id))) idea = pickDish(table, choices, seed, { attempt: 0, heroes: false });
  const dish = await withFamilies(idea, async () => {
    const made = composedDish(idea);
    if (made.prebuild) for (const steps = made.prebuild(10); !steps.next().done; ) await pause();
    return made;
  });
  const subject = createSubject(dish.entry, look);
  subject.update(settings, true);
  const own: Item['own'] = { anchor: { value: new Vector3() }, rimGlints: { value: 1 }, shadowMix: { value: 1 }, size: { value: 1 } };
  subject.group.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    const material = object.material as ShaderMaterial;
    material.uniforms = { ...material.uniforms, uHighlightAnchor: own.anchor, uRimGlints: own.rimGlints, uShadowMix: own.shadowMix, uObjectSize: own.size };
  });
  subject.group.rotation.y = (subject.turn * Math.PI) / 180;
  subject.group.updateMatrixWorld(true);
  let half = 0.01;
  // (Plates and boards included: every dish takes the same room on the floor.)
  for (const p of outlinePoints(subject.group, 600)) half = Math.max(half, Math.abs(p.x));
  dishes.add(subject.group);
  items[i] = { subject, scale: 1.62 / half, room: dish.entry.room ?? FAMILIES[dish.entry.spec.family].rooms[0], own, centre: new Vector3(), k: i };
  wake();
}

/* ---------- The room's colour ---------- */

/** One colour for the whole room. `drift`: the colour of the dish you are at; `one`: always the same. */
let tint: 'drift' | 'one' = new URLSearchParams(location.search).get('tint') === 'one' ? 'one' : 'drift';
const ONE = 'lavender';
const mixed = { wall: new Color(), shadow: new Color(), ambient: new Color() };
const other = { wall: new Color(), shadow: new Color(), ambient: new Color() };
function coloursAt(k: number, into: typeof mixed): boolean {
  const item = items[wrap(k)];
  const palette = findPalette(tint === 'one' ? ONE : item?.room ?? ONE);
  if (!palette) return false;
  into.wall.set(palette.colours.wall);
  into.shadow.set(palette.colours.castShadow);
  into.ambient.set(palette.colours.ambient);
  return true;
}

/* ---------- Where you are ---------- */

const at = new Vector2(placeX(0), placeZ(0));
const speed = new Vector2();
let zoom = 1;
let current = 0;
let held = false;
let gliding: gsap.core.Tween | null = null;

const words = document.querySelector('.words') as HTMLElement;
const title = words.querySelector('h1') as HTMLElement;
const made = words.querySelector('p') as HTMLElement;
let saying: gsap.core.Timeline | null = null;
function say(k: number): void {
  current = k;
  const saved = SAVED[wrap(k)];
  const put = () => ((title.textContent = saved.name), (made.textContent = saved.made));
  saying?.kill();
  if (!title.textContent || prefersReducedMotion()) return void put();
  saying = gsap.timeline().to(words, { opacity: 0, y: -3, duration: 0.12, ease: EASE.out }).call(put).fromTo(words, { opacity: 0, y: 5 }, { opacity: 1, y: 0, duration: 0.24, ease: EASE.out });
}
/** Glide to a place: one long, even move across the floor. */
function go(k: number): void {
  speed.set(0, 0);
  gliding?.kill();
  if (k !== current) say(k);
  if (prefersReducedMotion()) return void (at.set(placeX(k), placeZ(k)), wake());
  gliding = gsap.to(at, { x: placeX(k), y: placeZ(k), duration: 1.1, ease: EASE.swap, onUpdate: wake, onComplete: () => (gliding = null) });
}
document.getElementById('next')!.addEventListener('click', () => go(current + 1));
document.getElementById('before')!.addEventListener('click', () => go(current - 1));
window.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowRight') go(current + 1);
  if (event.key === 'ArrowLeft') go(current - 1);
});

const ray = new Raycaster();
const table = new Plane(new Vector3(0, 1, 0), -GROUND);
const hit = (x: number, y: number) => {
  ray.setFromCamera(new Vector2((x / box.clientWidth) * 2 - 1, 1 - (y / box.clientHeight) * 2), camera);
  const p = ray.ray.intersectPlane(table, new Vector3());
  return p && p.distanceTo(camera.position) < 26 ? p : null;
};
let grip: Vector3 | null = null;
let from = { x: 0, y: 0, t: 0 };
let moved = 0;
canvas.addEventListener('pointerdown', (event) => {
  try { canvas.setPointerCapture(event.pointerId); } catch { /* already gone */ }
  held = true; moved = 0; speed.set(0, 0); gliding?.kill(); gliding = null;
  grip = hit(event.clientX, Math.max(event.clientY, box.clientHeight * 0.45));
  from = { x: event.clientX, y: event.clientY, t: performance.now() };
  canvas.classList.add('held');
});
canvas.addEventListener('pointermove', (event) => {
  if (!held) return;
  moved = Math.max(moved, Math.hypot(event.clientX - from.x, event.clientY - from.y));
  const p = hit(event.clientX, Math.max(event.clientY, box.clientHeight * 0.45));
  if (!p || !grip) return;
  const now = performance.now(), dt = Math.max(0.008, (now - from.t) / 1000);
  const dx = Math.max(-2, Math.min(2, grip.x - p.x)), dz = Math.max(-2, Math.min(2, grip.z - p.z));
  // Sideways is endless; in and out it grows heavy toward the edges of the row.
  const out = Math.max(0, at.y + dz - 2, -3.4 - (at.y + dz));
  at.x += dx; at.y += dz / (1 + out * 2.2);
  speed.lerp(new Vector2(dx / dt, (dz / dt) * (out > 0 ? 0 : 1)), 0.35).clampLength(0, 22);
  from.t = now;
  place(); wake();
});
const drop = (event: PointerEvent) => {
  if (!held) return;
  held = false; canvas.classList.remove('held');
  if (performance.now() - from.t > 90 || prefersReducedMotion()) speed.set(0, 0);
  if (moved < 5 && event.type === 'pointerup') {
    // A tap on a dish goes to it.
    const p = hit(event.clientX, event.clientY + box.clientHeight * 0.03);
    if (p) { const k = Math.round(p.x / STEP); if (Math.hypot(p.x - placeX(k), p.z - placeZ(k)) < 1.9) go(k); }
  }
  wake();
};
canvas.addEventListener('pointerup', drop);
canvas.addEventListener('pointercancel', drop);
canvas.addEventListener('wheel', (event) => { event.preventDefault(); zoom = Math.max(0.72, Math.min(1.6, zoom * Math.exp(Math.max(-60, Math.min(60, event.deltaY)) * 0.0016))); wake(); }, { passive: false });
for (const button of document.querySelectorAll<HTMLButtonElement>('.tint button'))
  button.addEventListener('click', () => {
    tint = button.dataset.tint as typeof tint;
    for (const b of document.querySelectorAll('.tint button')) b.setAttribute('aria-pressed', String(b === button));
    wake();
  });

/* ---------- Each frame ---------- */

const context: FrameContext = { lightDirection: new Vector3(), cameraPosition: new Vector3(), cameraRight: new Vector3(), objectCentre: new Vector3(), objectRadius: 1.4, groundY: GROUND, objectColours: FAMILIES['cream-crust'].colours, contacts: [], rimGlints: true, shadowTint: 1 };
const paintFrame: PaintFrame = { lightScreen: new Vector2(0, 1), objectUv: new Vector2(0.5, 0.5), objectRadius: 0.2, objectBase: context.objectColours.base, pieces: [], horizonUv: null };
const POLAR = (72 * Math.PI) / 180;
const v = new Vector3(), v2 = new Vector3(), half = new Vector3();

function place(): void {
  const tall = box.clientHeight > box.clientWidth;
  // (On a narrow screen it steps back until the whole plate fits across.)
  const far = Math.max(9.4, 1.95 / (Math.tan((camera.fov * Math.PI) / 360) * camera.aspect)) * zoom;
  // The dish stands a little above the middle: its name has the foot of the picture.
  const lift = tall ? -0.7 : -0.12;
  camera.position.set(at.x, GROUND + lift + Math.cos(POLAR) * far, at.y + Math.sin(POLAR) * far);
  camera.lookAt(at.x, GROUND + lift, at.y);
  camera.updateMatrixWorld();
}

function update(): void {
  place();
  const near = Math.round(at.x / STEP);
  if (!gliding && near !== current) say(near);
  // The colour of the room: between two dishes it is a mix of theirs.
  const t = at.x / STEP, a = Math.floor(t), f = t - a, s = f * f * (3 - 2 * f);
  coloursAt(a, mixed); coloursAt(a + 1, other);
  for (const key of ['wall', 'shadow', 'ambient'] as const) mixed[key].lerp(other[key], s);
  const palette = findPalette(ONE)!;
  applyPalette(settings, { ...palette, colours: { ...palette.colours, wall: `#${mixed.wall.getHexString()}`, castShadow: `#${mixed.shadow.getHexString()}`, ambient: `#${mixed.ambient.getHexString()}` } });
  roomUniforms.uHue.value.copy(mixed.wall);
  roomUniforms.uContact.value.copy(mixed.shadow);
  roomUniforms.uEye.value.copy(camera.position);
  roomUniforms.uAt.value.set(at.x, 0, at.y);
  floor.position.set(at.x, GROUND, at.y); wall.position.copy(camera.position); ground.mesh.position.set(at.x, GROUND, at.y);

  // The same light as the kitchen's, from the camera's own left.
  context.lightDirection.set(settings.light.direction.x, settings.light.direction.y, 0.5).normalize().applyQuaternion(camera.quaternion);
  light.target.position.set(at.x, GROUND, at.y);
  light.position.copy(light.target.position).addScaledVector(context.lightDirection, 14);
  light.target.updateMatrixWorld();

  const spots: Vector3[] = [];
  paintFrame.pieces = [];
  items.forEach((item, i) => {
    if (!item) return;
    // The copy of this dish's place that is nearest to where you are.
    item.k = i + Math.round((at.x / STEP - i) / N) * N;
    const g = item.subject.group;
    g.position.set(placeX(item.k), GROUND, placeZ(item.k));
    g.scale.setScalar(item.scale);
    g.updateMatrixWorld(true);
    item.subject.update(settings, false);
    item.centre.copy(item.subject.centre).applyMatrix4(g.matrixWorld);
    g.visible = Math.abs(g.position.x - at.x) < STEP * 2.6;
    const c = [...item.subject.contacts].sort((p, q) => q.radius - p.radius)[0];
    if (c && g.visible) {
      v.copy(c.centre).applyMatrix4(g.matrixWorld);
      const r = c.radius * item.scale * (c.soft ? -1 : 1);
      spots.push(new Vector3(v.x, v.z, r));
    }
  });
  spots.sort((p, q) => Math.hypot(p.x - at.x, p.y - at.y) - Math.hypot(q.x - at.x, q.y - at.y));
  context.contacts = spots.slice(0, SPOTS);
  roomUniforms.uSpots.value.forEach((u, i) => (context.contacts[i] ? u.copy(context.contacts[i]) : u.set(0, 0, 0)));

  const main = items[wrap(near)] ?? items.find((x) => x) ?? null;
  if (main) { context.objectCentre.copy(main.centre); context.objectRadius = main.subject.radius * main.scale; context.objectColours = main.subject.colours(settings); }
  context.cameraPosition.copy(camera.position);
  context.cameraRight.setFromMatrixColumn(camera.matrixWorld, 0);
  look.update(settings, context);
  for (const item of items) {
    if (!item) continue;
    const radius = item.subject.radius * item.scale;
    v.copy(context.cameraPosition).sub(item.centre).normalize();
    half.copy(context.lightDirection).add(v).normalize();
    item.own.anchor.value.copy(item.centre).addScaledVector(half, radius);
    item.own.rimGlints.value = settings.highlight.rimGlints && item.subject.entry.rimGlints !== false ? 1 : 0;
    item.own.shadowMix.value = (settings.lighting.shadowColour / 100) * (item.subject.entry.shadowTint ?? 1);
    item.own.size.value = radius;
  }
  ground.update(settings.scene, context.lightDirection, true);
  light.castShadow = settings.scene.castShadow;

  v.copy(context.objectCentre).project(camera);
  v2.copy(context.objectCentre).addScaledVector(context.lightDirection, context.objectRadius).project(camera);
  paintFrame.lightScreen.set((v2.x - v.x) * camera.aspect, v2.y - v.y);
  if (paintFrame.lightScreen.lengthSq() < 1e-6) paintFrame.lightScreen.set(0, 1);
  paintFrame.lightScreen.normalize();
  paintFrame.objectUv.set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5);
  v2.copy(context.objectCentre).addScaledVector(camera.up, context.objectRadius).project(camera);
  paintFrame.objectRadius = Math.abs(v2.y - v.y) * 0.5;
  paintFrame.objectBase = context.objectColours.base;
  paintFrame.pieces = context.contacts.map((spot) => {
    const foot = new Vector3(spot.x, GROUND, spot.y).project(camera);
    const above = new Vector3(spot.x, GROUND, spot.y).addScaledVector(camera.up, Math.abs(spot.z)).project(camera);
    return new Vector3(foot.x * 0.5 + 0.5, foot.y * 0.5 + 0.5, Math.abs(above.y - foot.y) * 0.5);
  });
}

let frame = 0;
let last = 0;
function tick(now: number): void {
  frame = 0;
  const delta = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
  last = now;
  if (!held && !gliding && speed.length() > 0.02) {
    at.x += speed.x * delta;
    at.y = Math.max(-3.4, Math.min(2, at.y + speed.y * delta));
    speed.multiplyScalar(Math.exp(-delta * 2.8));
    wake();
  } else if (!held) last = 0;
  update();
  painter.render(renderer, scene, camera, settings, paintFrame);
}
function wake(): void { if (!frame) frame = requestAnimationFrame(tick); }

new ResizeObserver(() => {
  renderer.setSize(box.clientWidth, box.clientHeight, false);
  camera.aspect = box.clientWidth / box.clientHeight;
  camera.updateProjectionMatrix();
  const size = renderer.getDrawingBufferSize(new Vector2());
  painter.setSize(size.x, size.y);
  wake();
}).observe(box);

say(0);
document.body.dataset.ready = '0';
// The dish you arrive at first, then its neighbours, then the rest.
void (async () => {
  for (const i of [0, 1, N - 1, 2, N - 2, 3].filter((x, n, all) => x < N && all.indexOf(x) === n)) {
    await build(i).catch((error) => console.error('My dishes:', SAVED[i].name, error));
    document.body.dataset.ready = String(Number(document.body.dataset.ready) + 1);
    await pause();
  }
})();
// (For the Paper stills and the checks.)
Object.assign(window, { gallery: { jump: (k: number) => { gliding?.kill(); gliding = null; speed.set(0, 0); at.set(placeX(k), placeZ(k)); say(k); wake(); }, where: () => [at.x, at.y, current] } });
