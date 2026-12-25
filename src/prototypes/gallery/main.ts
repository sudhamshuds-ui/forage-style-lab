import './gallery.css';
import { Color, DirectionalLight, Euler, PCFShadowMap, PerspectiveCamera, Plane, Quaternion, Raycaster, Scene, Vector2, Vector3, WebGLRenderer } from 'three';
import { EASE, gsap, prefersReducedMotion } from '../../motion';
import { defaultSettings } from '../../params';
import { applyPalette, findPalette } from '../../palettes';
import { Ground } from '../../scene/ground';
import { StylizedLook } from '../../shading/stylizedMaterial';
import { EFFECT_STACK } from '../../shading/effects';
import type { FrameContext } from '../../shading/effect';
import { FAMILIES } from '../../ingredients/families';
import { Painter, type PaintFrame } from '../../painting/painter';
import { HALF, makeDish, takeCopy, type Copy, type Made } from './dishes';
import { endlessRoom, roomUniforms, SPOTS } from './room';
import { ALL, DISHES, MINE, ingredientName } from './sample';

/**
 * One endless painted room, seen two ways (the user, 2026-12-24):
 *
 *   My dishes   down on the floor, beside your own dishes in a loose row; the arrows glide to the next
 *   Community   a bird's eye view over everyone's, set well apart. Come close enough to one and the
 *               camera is drawn to it, swoops down and locks on: every other dish clears away, the room
 *               takes its colour, and only now do its name and recipe appear. Pull back and it lets go.
 *
 * Switching between them is one move of the same camera, from the dish you were at.
 */
type Mode = 'mine' | 'all';
type State = 'row' | 'above' | 'locked';
let mode: Mode = location.hash === '#my-dishes' ? 'mine' : 'all';
let state = (mode === 'mine' ? 'row' : 'above') as State;

const settings = defaultSettings();
settings.scene.idleSpin = false;
const box = document.getElementById('room') as HTMLElement;
const canvas = document.getElementById('canvas') as HTMLCanvasElement;
const renderer = new WebGLRenderer({ canvas, antialias: false });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = PCFShadowMap;
const scene = new Scene();
const camera = new PerspectiveCamera(28, 16 / 9, 0.1, 420);
const look = new StylizedLook(EFFECT_STACK);
const painter = new Painter();
const ground = new Ground();
const GROUND = 0;
const { floor, wall } = endlessRoom(GROUND);
scene.add(wall, floor, ground.mesh);
const light = new DirectionalLight(0xffffff, 1);
light.castShadow = true;
light.shadow.mapSize.set(4096, 4096);
light.shadow.radius = 2;
light.shadow.bias = -0.0008;
light.shadow.normalBias = 0.006;
scene.add(light, light.target);
const calm = prefersReducedMotion();
/** A phone held upright: the words go under the dish. (Sideways it is a small wide screen.) */
const narrow = () => box.clientWidth < 760 && box.clientHeight > box.clientWidth;

/* ---------- Places: the row, and the open field ---------- */

const ROW_STEP = 4.85;
const ROW_DEPTH = [0, -1.0, 0.15, -1.2];
/** The field: well apart, every other line shifted half a step, and each a little off its mark. */
const FIELD = { x: 8.6, z: 7.4 };
/** Where each layout starts: moved so that the dish you are at keeps its place when you switch. */
const row = { x: 0, z: 0, k: 0 };
const field = { x: 0, z: 0, n: 0 };
const wrap = (n: number, m: number) => ((n % m) + m) % m;
const jitter = (i: number, j: number, s: number) => { const v = Math.sin(i * 127.1 + j * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v) - 0.5; };
interface Place { key: string; dish: number; x: number; z: number; i: number; j: number }
const rowPlace = (k: number): Place => ({ key: `r${k}`, dish: MINE[wrap(k, MINE.length)], x: row.x + (k - row.k) * ROW_STEP, z: row.z + ROW_DEPTH[wrap(k, 4)] - ROW_DEPTH[wrap(row.k, 4)], i: k, j: 0 });
const fieldPlace = (i: number, j: number): Place => {
  const own = i === 0 && j === 0 ? 0 : 1;
  return { key: `f${field.n}:${i},${j}`, dish: ALL[wrap(fieldShift + i + 4 * j, ALL.length)], x: field.x + (i + (wrap(j, 2) ? 0.5 : 0)) * FIELD.x + own * jitter(i, j, 1) * 1.5, z: field.z + j * FIELD.z + own * jitter(i, j, 2) * 1.3, i, j };
};
let fieldShift = 0;
function nearestField(x: number, z: number): Place {
  const j0 = Math.round((z - field.z) / FIELD.z);
  let best: Place | null = null, gap = Infinity;
  for (let j = j0 - 1; j <= j0 + 1; j++) {
    const i0 = Math.round((x - field.x) / FIELD.x - (wrap(j, 2) ? 0.5 : 0));
    for (let i = i0 - 1; i <= i0 + 1; i++) { const p = fieldPlace(i, j), d = Math.hypot(p.x - x, p.z - z); if (d < gap) (gap = d), (best = p); }
  }
  return best!;
}

/* ---------- The camera ---------- */

/** `sx`, `sy`: how far the view is shifted aside (shares of the picture), to leave the words their side. */
const cam = { x: 0, z: 0, far: 38, polar: 0.5, yaw: 0, sx: 0, sy: 0, lift: 0 };
const DEG = Math.PI / 180;
const fit = (halfWidth: number) => halfWidth / (Math.tan((camera.fov * DEG) / 2) * camera.aspect);
/** All in one measure: on a narrow screen you hover higher, so there are always several dishes to choose from. */
let lofty = 1;
const HIGH = 36; // the bird's eye, and as far as it goes
const LOCK = 17; // this near, it locks on
const PULL = 27; // from here on it is drawn to the nearest dish
const high = () => HIGH * lofty, lockAt = () => LOCK * lofty, pullAt = () => PULL * lofty;
const above = (far: number) => ({ far, polar: (28 + 16 * Math.max(0, Math.min(1, (high() - far) / (high() - lockAt())))) * DEG, yaw: 0, sx: 0, sy: 0, lift: 0 });
const beside = () => ({ far: Math.max(9.4, fit(1.95)), polar: 72 * DEG, yaw: 0, sx: 0, sy: 0, lift: narrow() ? -0.7 : -0.12 });
/**
 * Locked on, the dish stands alone and as large as the room the words leave it (`space`, measured from
 * the page), whatever the layout or the screen.
 */
const TILT = 62 * DEG;
const lockedOn = () => ({ ...framing(), polar: TILT, yaw: 0, lift: 0 });
const PLATE = Array.from({ length: 24 }, (_, i) => new Vector3(Math.cos((i * Math.PI) / 12) * HALF, i % 2 ? 0 : 0.7, Math.sin((i * Math.PI) / 12) * HALF));
function framing(): { far: number; sx: number; sy: number } {
  const w = box.clientWidth, h = box.clientHeight, free = space(), lens = h / 2 / Math.tan((camera.fov * DEG) / 2);
  const [wide, tall] = narrow() ? [0.9, 0.92] : [0.84, 0.84]; // more air around it on a big screen
  const points = (locked && made[locked.dish]?.outline) || PLATE, sin = Math.sin(TILT), cos = Math.cos(TILT);
  let far = 12, left = 0, right = 0, low = 0, high = 0;
  // What is near the camera looks larger, so step closer to the answer a few times.
  for (let k = 0; k < 6; k++) {
    left = low = Infinity; right = high = -Infinity;
    for (const p of points) {
      const s = lens / (far - p.z * sin - p.y * cos), x = p.x * s, y = (p.y * sin - p.z * cos) * s;
      left = Math.min(left, x); right = Math.max(right, x); low = Math.min(low, y); high = Math.max(high, y);
    }
    if (k < 5) far = Math.max(4, far * Math.max((right - left) / (free.w * wide), (high - low) / (free.h * tall)));
  }
  return { far, sx: 0.5 - (free.x + free.w / 2 - (left + right) / 2) / w, sy: 0.5 - (free.y + free.h / 2 + (low + high) / 2) / h };
}

let locked: Place | null = null;
let current = 0; // where you are in the row
let flight: gsap.core.Tween | null = null;
const speed = new Vector2();
let farGo = HIGH;
let deaf = 0; // zooming is ignored until then: the last of a swipe must not undo a move
function fly(to: Partial<typeof cam>, seconds: number, ease: gsap.EaseString | gsap.EaseFunction = EASE.swap, done?: () => void): void {
  speed.set(0, 0);
  flight?.kill();
  // The short way round.
  cam.yaw = Math.atan2(Math.sin(cam.yaw), Math.cos(cam.yaw));
  if (calm) { Object.assign(cam, to); wake(); return done?.(); }
  flight = gsap.to(cam, { ...to, duration: seconds, ease, onUpdate: wake, onComplete: () => { flight = null; done?.(); } });
}

/** Lock on to a dish: swoop down beside it, the room takes its colour, its recipe appears. */
function lock(to: Place): void {
  if (state === 'locked' && locked?.key === to.key) return;
  const from = state;
  locked = to; state = 'locked'; deaf = performance.now() + 700;
  showRecipe(to.dish);
  // The snap: quick away, then a long soft landing.
  fly({ x: to.x, z: to.z, ...lockedOn() }, from === 'locked' ? 1.15 : 1.05, from === 'locked' ? EASE.swap : EASE.out);
  sync();
}
/** Let go: back up over the same spot. */
function release(far = 31 * lofty): void {
  if (state !== 'locked') return;
  state = 'above'; locked = null; farGo = far; deaf = performance.now() + 500;
  fly({ x: cam.x, z: cam.z, ...above(far) }, 0.9);
  hideRecipe(); sync();
}
function go(k: number): void {
  current = k;
  const p = rowPlace(k);
  fly({ x: p.x, z: p.z, ...beside() }, 1.1);
  say(p.dish);
}

/** From one view to the other, from the dish you are at. */
function setMode(next: Mode): void {
  if (next === mode) return;
  mode = next;
  history.replaceState(null, '', next === 'mine' ? '#my-dishes' : '#community');
  deaf = performance.now() + 700;
  if (next === 'all') {
    // The dish you are at keeps its place, if it is one you share; the others come up around it.
    const p = rowPlace(current), at = ALL.indexOf(p.dish);
    field.x = p.x; field.z = p.z; field.n += 1; fieldShift = Math.max(0, at);
    state = 'above'; farGo = high();
    fly({ x: p.x, z: p.z, ...above(high()) }, 1.5);
    hideRecipe();
  } else {
    const p = locked ?? nearestField(cam.x, cam.z), k = MINE.indexOf(p.dish);
    current = k >= 0 ? k : 0; row.k = current; row.x = p.x; row.z = p.z;
    state = 'row'; locked = null;
    fly({ x: p.x, z: p.z, ...beside() }, 1.35);
    hideRecipe(); say(MINE[wrap(current, MINE.length)]);
  }
  sync();
}

/* ---------- The words ---------- */

const $ = <T extends HTMLElement>(q: string) => document.querySelector(q) as T;
const words = $('.words'), recipe = $('.recipe'), hint = $('.hint');
let saying: gsap.core.Timeline | null = null;
function say(d: number): void {
  const put = () => ((words.querySelector('h1')!.textContent = DISHES[d].name), (words.querySelector('p')!.textContent = DISHES[d].made));
  saying?.kill();
  if (calm || !words.querySelector('h1')!.textContent) return void put();
  saying = gsap.timeline().to(words, { opacity: 0, y: -3, duration: 0.12, ease: EASE.out }).call(put).fromTo(words, { opacity: 0, y: 5 }, { opacity: 1, y: 0, duration: 0.24, ease: EASE.out });
}
const RAW = import.meta.glob('../../kitchen/thumbs/raw/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const PLAIN = import.meta.glob('../../kitchen/thumbs/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const icon = (id: string) => RAW[`../../kitchen/thumbs/raw/${id}.webp`] ?? PLAIN[`../../kitchen/thumbs/${id}.webp`];
let telling: gsap.core.Tween | null = null;

/**
 * Three ways to lay out the recipe, to choose from (the user, 2026-12-25: "explore better heirqrchy and
 * layout of recipie"), each after screens on Mobbin:
 *   poster  the name across the top, the dish alone in the middle, what it is made of beneath (Zalando's 3D view)
 *   menu    the dish, then everything about it, set like a menu (Postmates, Julienne)
 *   sheet   the dish fills the screen; the recipe waits in a sheet you pull up (Crate & Barrel, HelloFresh)
 * In all three: one big name, one button, and the rest quiet.
 */
type Layout = 'poster' | 'menu' | 'sheet';
let layout: Layout = (['poster', 'menu', 'sheet'] as const).find((l) => location.search.includes(l)) ?? 'poster';
/** A phone held sideways has no height for a poster: its words go beside the dish. */
const short = () => box.clientHeight <= 520 && box.clientWidth > box.clientHeight;
const shown = (): Layout => (layout === 'poster' && short() ? 'menu' : layout);
const head = recipe.querySelector<HTMLElement>('.head')!, pull = recipe.querySelector<HTMLButtonElement>('.pull')!, list = recipe.querySelector('ul')!, cook = recipe.querySelector<HTMLAnchorElement>('.cook')!;
const parts = () => [...recipe.children].filter((c) => c !== pull) as HTMLElement[];

/** The part of the page the words leave free, for the dish. */
function space(): { x: number; y: number; w: number; h: number } {
  const w = box.clientWidth, h = box.clientHeight, bar = narrow() || short() ? 72 : 92, l = shown();
  if (l === 'poster') { const top = head.offsetTop + head.offsetHeight + 12, end = list.offsetTop - 16; return { x: 0, y: top, w, h: Math.max(80, end - top) }; }
  if (narrow()) { const top = l === 'sheet' ? h - peek() - (recipe.offsetHeight - peek()) * up : recipe.offsetTop; return { x: 0, y: bar, w, h: Math.max(80, top - bar - 14) }; }
  return { x: 0, y: short() ? 40 : 60, w: recipe.offsetLeft - (l === 'sheet' ? 0 : 24), h: h - (short() ? 60 : 120) };
}

/* The sheet: on a phone it waits low, with only the name showing, and follows the finger. */
let up = 0; // 0 waiting, 1 pulled up
const isSheet = () => shown() === 'sheet' && narrow();
const peek = () => head.offsetTop + head.offsetHeight + 34;
const travel = () => Math.max(1, recipe.offsetHeight - peek());
let sliding: gsap.core.Tween | null = null;
function putSheet(p: number): void {
  up = p;
  gsap.set(recipe, { y: isSheet() ? (1 - p) * travel() : 0 });
  if (state === 'locked' && !flight) { Object.assign(cam, framing()); wake(); }
}
function slide(to: 0 | 1, seconds = 0.5): void {
  pull.setAttribute('aria-expanded', String(!!to)); pull.setAttribute('aria-label', to ? 'Hide the recipe' : 'See the recipe');
  for (const p of parts()) if (p !== head) p.inert = isSheet() && !to;
  sliding?.kill();
  if (calm) return putSheet(to);
  const at = { p: up };
  sliding = gsap.to(at, { p: to, duration: seconds, ease: EASE.drawer, onUpdate: () => putSheet(at.p) });
}
let lastY = 0;
const drag = { on: false, y: 0, from: 0, moved: 0, speed: 0, t: 0 };
pull.addEventListener('pointerdown', (e) => { if (!isSheet()) return; pull.setPointerCapture(e.pointerId); sliding?.kill(); Object.assign(drag, { on: true, y: e.clientY, from: up, moved: 0, speed: 0, t: performance.now() }); lastY = e.clientY; });
pull.addEventListener('pointermove', (e) => {
  if (!drag.on) return;
  const t = performance.now(), d = (drag.y - e.clientY) / travel();
  if (drag.moved) drag.speed = drag.speed * 0.6 + ((lastY - e.clientY) / Math.max(4, t - drag.t)) * 0.4;
  drag.moved = Math.max(drag.moved, Math.abs(drag.y - e.clientY)); drag.t = t; lastY = e.clientY;
  if (drag.moved < 4) return;
  const p = drag.from + d;
  // Past either end it gives a little, like a real drawer.
  putSheet(p > 1 ? 1 + (p - 1) * 0.12 : p < 0 ? p * 0.12 : p);
});
const letGo = (e: PointerEvent) => {
  if (!drag.on) return;
  drag.on = false;
  if (e.type === 'pointerup' && drag.moved >= 4) slide(Math.abs(drag.speed) > 0.3 ? (drag.speed > 0 ? 1 : 0) : up > 0.5 ? 1 : 0, 0.42);
  else if (e.type === 'pointercancel') slide(drag.from > 0.5 ? 1 : 0);
};
pull.addEventListener('pointerup', letGo); pull.addEventListener('pointercancel', letGo);
pull.addEventListener('click', () => { if (drag.moved < 4) slide(up > 0.5 ? 0 : 1); drag.moved = 0; });

const capital = (t: string) => t[0].toUpperCase() + t.slice(1);
function showRecipe(d: number): void {
  const s = DISHES[d], c = s.choices;
  const again = 'on' in recipe.dataset && recipe.dataset.on === String(d);
  recipe.dataset.layout = shown();
  head.querySelector('h2')!.textContent = s.name;
  head.querySelector('.by')!.textContent = `Cooked by ${s.by}`;
  recipe.querySelector('.made')!.textContent = made[d]?.description ?? '';
  const facts = [['Course', c.course], ['Taste', c.taste === 'Both' ? 'Sweet and savoury' : c.taste], ['How wild', capital(s.made.split(', ').pop()!)]];
  recipe.querySelector('dl')!.replaceChildren(...facts.map(([k, v]) => { const row = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = k; dd.textContent = v; row.append(dt, dd); return row; }));
  if (!again) list.replaceChildren(...s.table.map((id) => {
    const li = document.createElement('li'), img = document.createElement('img');
    img.src = icon(id); img.alt = ''; li.append(img, ingredientName(id)); return li;
  }));
  cook.href = `https://forage-style-lab.vercel.app/kitchen?table=${s.table.join(',')}&course=${c.course.toLowerCase()}&taste=${c.taste.toLowerCase()}&wild=${c.wild}&cook=0`;
  if (again) return;
  recipe.inert = false; recipe.dataset.on = String(d);
  telling?.kill(); sliding?.kill();
  gsap.set([recipe, ...parts()], { clearProps: 'opacity,transform' });
  up = 0; slide(0, 0); sliding?.kill(); putSheet(0);
  if (calm) return;
  // The words come once the camera is nearly there: the name first, the rest one after another.
  if (shown() !== 'sheet') telling = gsap.fromTo(parts(), { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.5, ease: EASE.out, stagger: 0.06, delay: 0.42 });
  else if (narrow()) telling = gsap.fromTo(recipe, { y: recipe.offsetHeight }, { y: travel(), duration: 0.55, ease: EASE.drawer, delay: 0.38 });
  else telling = gsap.fromTo(recipe, { x: 36, opacity: 0 }, { x: 0, opacity: 1, duration: 0.5, ease: EASE.out, delay: 0.38 });
}
function hideRecipe(): void {
  recipe.inert = true;
  if (!('on' in recipe.dataset)) return;
  telling?.kill(); sliding?.kill();
  const done = () => { if (recipe.inert) delete recipe.dataset.on; };
  if (calm) return done();
  telling = gsap.to(recipe, isSheet() ? { y: recipe.offsetHeight, duration: 0.24, ease: EASE.out, onComplete: done } : { opacity: 0, duration: 0.14, ease: EASE.out, onComplete: done });
}
function setLayout(next: Layout): void {
  layout = next;
  if (state !== 'locked' || !locked) return sync();
  const turned = cam.yaw;
  delete recipe.dataset.on;
  showRecipe(locked.dish);
  fly({ ...lockedOn(), yaw: turned }, 0.7);
  sync();
}
for (const b of document.querySelectorAll<HTMLButtonElement>('.tries button')) b.addEventListener('click', () => setLayout(b.dataset.try as Layout));

function sync(): void {
  document.body.dataset.state = state;
  for (const b of document.querySelectorAll<HTMLButtonElement>('.switch button')) b.setAttribute('aria-pressed', String(b.dataset.mode === mode));
  for (const b of document.querySelectorAll<HTMLButtonElement>('.tries button')) b.setAttribute('aria-pressed', String(b.dataset.try === layout));
  wake();
}

/* ---------- The dishes standing in the room ---------- */

const made: (Made | null)[] = DISHES.map(() => null);
interface Stand { place: Place; copy: Copy; pop: number; grow: number; label: HTMLButtonElement | null }
const stands = new Map<string, Stand>();
const labels = $('.names');
const v = new Vector3(), v2 = new Vector3(), half = new Vector3();
const inView = (x: number, z: number, room: number) => { v.set(x, GROUND + 0.4, z).project(camera); return v.z < 1 && Math.abs(v.x) < 1 + room && Math.abs(v.y) < 1 + room; };

function wanted(): Place[] {
  const list: Place[] = [];
  // Locked on, there is only the one dish (the user, 2026-12-25: "only one dish in view when locked in").
  if (state === 'locked' && locked) return [locked];
  if (mode === 'mine') {
    const k0 = Math.round((cam.x - row.x) / ROW_STEP) + row.k;
    for (let k = k0 - 2; k <= k0 + 2; k++) list.push(rowPlace(k));
  } else {
    const j0 = Math.round((cam.z - field.z) / FIELD.z);
    for (let j = j0 - 4; j <= j0 + 4; j++) {
      const i0 = Math.round((cam.x - field.x) / FIELD.x);
      for (let i = i0 - 5; i <= i0 + 5; i++) { const p = fieldPlace(i, j); if (inView(p.x, p.z, 0.22)) list.push(p); }
    }
  }
  return list;
}
let arrivals = 0;
function setStands(): void {
  const list = wanted();
  const keep = new Set(list.map((p) => p.key));
  // After a switch, the dish you are at only changes its name in the list: it never leaves the floor.
  for (const p of list) {
    if (stands.has(p.key) || !made[p.dish]) continue;
    const same = [...stands].find(([key, s]) => !keep.has(key) && s.place.dish === p.dish && Math.hypot(s.place.x - p.x, s.place.z - p.z) < 0.05);
    if (same) { stands.delete(same[0]); same[1].place = p; same[1].grow = 1; stands.set(p.key, same[1]); continue; }
    const copy = takeCopy(made[p.dish]!, settings);
    scene.add(copy.group);
    // Already in the picture, it settles in, the nearest first; at the edges it is simply there.
    const seen = inView(p.x, p.z, -0.02) && !calm;
    stands.set(p.key, { place: p, copy, pop: seen ? -Math.min(0.5, Math.hypot(p.x - cam.x, p.z - cam.z) * 0.012) - (arrivals++ % 3) * 0.03 : 1, grow: 1, label: null });
  }
  for (const [key, s] of stands) if (!keep.has(key)) { if (inView(s.place.x, s.place.z, 0.1) && !calm) s.grow = -1; else remove(key, s); }
}
function remove(key: string, s: Stand): void {
  scene.remove(s.copy.group); s.label?.remove();
  made[s.place.dish]!.spare.push(s.copy); stands.delete(key);
}
/** Dishes growing in and shrinking away; true while any still is. */
function settle(delta: number): boolean {
  let busy = false;
  for (const [key, s] of stands) {
    if (s.grow > 0 && s.pop < 1) { s.pop = Math.min(1, s.pop + delta / 0.5); busy = true; }
    if (s.grow < 0) { s.pop = Math.max(0, s.pop - delta / 0.3); busy = true; if (s.pop <= 0) remove(key, s); }
  }
  return busy;
}
const eased = (t: number) => 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 4);

/* ---------- Each frame ---------- */

const context: FrameContext = { lightDirection: new Vector3(), cameraPosition: new Vector3(), cameraRight: new Vector3(), objectCentre: new Vector3(), objectRadius: 1.4, groundY: GROUND, objectColours: FAMILIES['cream-crust'].colours, contacts: [], rimGlints: true, shadowTint: 1 };
const paintFrame: PaintFrame = { lightScreen: new Vector2(0, 1), objectUv: new Vector2(0.5, 0.5), objectRadius: 0.2, objectBase: context.objectColours.base, pieces: [], horizonUv: null };
// The lamp hangs in the room, not on the camera: shadows keep their side as you swoop and turn. Seen
// from above it hangs lower, off to the far left, so every dish has a shadow to stand on.
const LOW = new Vector3(-0.78, 0.62, -0.4).normalize();
const lampFrame = new Quaternion().setFromEuler(new Euler(-(90 - 72) * DEG, 0, 0));
const BASE = 'lavender'; // Community's own colour, seen from above
const now = { wall: new Color(), shadow: new Color(), ambient: new Color() }, goal = { wall: new Color(), shadow: new Color(), ambient: new Color() }, mix = { wall: new Color(), shadow: new Color(), ambient: new Color() };
let coloured = false;
function coloursOf(room: string, into: typeof now): void {
  const c = (findPalette(room) ?? findPalette(BASE)!).colours;
  into.wall.set(c.wall); into.shadow.set(c.castShadow); into.ambient.set(c.ambient);
}
function colour(delta: number): boolean {
  if (state === 'row') {
    const t = (cam.x - row.x) / ROW_STEP + row.k, a = Math.floor(t), f = t - a, s = f * f * (3 - 2 * f);
    coloursOf(made[MINE[wrap(a, MINE.length)]]?.room ?? BASE, goal); coloursOf(made[MINE[wrap(a + 1, MINE.length)]]?.room ?? BASE, mix);
    for (const k of ['wall', 'shadow', 'ambient'] as const) goal[k].lerp(mix[k], s);
  } else coloursOf(state === 'locked' && locked ? made[locked.dish]?.room ?? BASE : BASE, goal);
  const near = !coloured || calm ? 1 : 1 - Math.exp(-delta * (state === 'row' && !flight ? 12 : 4.2));
  coloured = true;
  let gap = 0;
  for (const k of ['wall', 'shadow', 'ambient'] as const) { now[k].lerp(goal[k], near); gap = Math.max(gap, Math.abs(now[k].r - goal[k].r) + Math.abs(now[k].g - goal[k].g) + Math.abs(now[k].b - goal[k].b)); }
  return gap > 0.004;
}

function place(): void {
  const w = box.clientWidth, h = box.clientHeight, s = Math.sin(cam.polar) * cam.far;
  camera.position.set(cam.x + Math.sin(cam.yaw) * s, GROUND + cam.lift + Math.cos(cam.polar) * cam.far, cam.z + Math.cos(cam.yaw) * s);
  camera.lookAt(cam.x, GROUND + cam.lift, cam.z);
  if (cam.sx || cam.sy) camera.setViewOffset(w, h, cam.sx * w, cam.sy * h, w, h); else camera.clearViewOffset();
  camera.updateMatrixWorld();
}

function update(): void {
  place();
  setStands();
  const palette = findPalette(BASE)!;
  applyPalette(settings, { ...palette, colours: { ...palette.colours, wall: `#${now.wall.getHexString()}`, castShadow: `#${now.shadow.getHexString()}`, ambient: `#${now.ambient.getHexString()}` } });
  roomUniforms.uHue.value.copy(now.wall);
  roomUniforms.uContact.value.copy(now.shadow);
  roomUniforms.uEye.value.copy(camera.position);
  roomUniforms.uAt.value.set(cam.x, 0, cam.z);
  roomUniforms.uReach.value = Math.max(1, cam.far / 11);
  floor.position.set(cam.x, GROUND, cam.z); wall.position.copy(camera.position); ground.mesh.position.set(cam.x, GROUND, cam.z);
  const wide = Math.max(9, cam.far * Math.max(0.62, camera.aspect * 0.36));
  ground.mesh.scale.setScalar(Math.max(1, wide / 12));
  context.lightDirection.set(settings.light.direction.x, settings.light.direction.y, 0.5).normalize().applyQuaternion(lampFrame).lerp(LOW, Math.max(0, Math.min(1, (cam.far / lofty - 13) / 13))).normalize();
  light.target.position.set(cam.x, GROUND, cam.z);
  light.position.copy(light.target.position).addScaledVector(context.lightDirection, wide * 1.6 + 6);
  const sc = light.shadow.camera;
  if (Math.abs(sc.right - wide) > 0.01) { Object.assign(sc, { left: -wide, right: wide, top: wide, bottom: -wide, near: 0.5, far: wide * 3.6 + 12 }); sc.updateProjectionMatrix(); light.shadow.normalBias = 0.006 * Math.max(1, wide / 9); }
  light.target.updateMatrixWorld();

  for (const m of made) m?.subject.update(settings, false);
  const spots: { v: Vector3; gap: number }[] = [];
  let main: Stand | null = null, mainGap = Infinity;
  for (const s of stands.values()) {
    const m = made[s.place.dish]!, g = s.copy.group, size = m.scale * Math.max(0.001, eased(s.pop));
    g.position.set(s.place.x, GROUND, s.place.z);
    g.scale.setScalar(size); g.visible = s.pop > 0.01; g.updateMatrixWorld(true);
    s.copy.centre.copy(m.subject.centre).applyMatrix4(g.matrixWorld);
    v.copy(camera.position).sub(s.copy.centre).normalize();
    half.copy(context.lightDirection).add(v).normalize();
    s.copy.anchor.value.copy(s.copy.centre).addScaledVector(half, m.subject.radius * size);
    const gap = Math.hypot(s.place.x - cam.x, s.place.z - cam.z);
    if (gap < mainGap) (main = s), (mainGap = gap);
    const c = m.subject.contacts.reduce((a, b) => (b.radius > a.radius ? b : a), m.subject.contacts[0]);
    if (c && g.visible) { v.copy(c.centre).applyMatrix4(g.matrixWorld); spots.push({ v: new Vector3(v.x, v.z, c.radius * size * (c.soft ? -1 : 1)), gap }); }
  }
  spots.sort((a, b) => a.gap - b.gap);
  context.contacts = spots.slice(0, SPOTS).map((s) => s.v);
  roomUniforms.uSpots.value.forEach((u, i) => (context.contacts[i] ? u.copy(context.contacts[i]) : u.set(0, 0, 0)));
  if (main) { const m = made[main.place.dish]!; context.objectCentre.copy(main.copy.centre); context.objectRadius = m.subject.radius * m.scale; context.objectColours = m.subject.colours(settings); }
  context.cameraPosition.copy(camera.position);
  context.cameraRight.setFromMatrixColumn(camera.matrixWorld, 0);
  look.update(settings, context);
  ground.update(settings.scene, context.lightDirection, true);
  light.castShadow = settings.scene.castShadow;

  v.copy(context.objectCentre).project(camera);
  v2.copy(context.objectCentre).addScaledVector(context.lightDirection, context.objectRadius).project(camera);
  paintFrame.lightScreen.set((v2.x - v.x) * camera.aspect, v2.y - v.y);
  if (paintFrame.lightScreen.lengthSq() < 1e-6) paintFrame.lightScreen.set(0, 1);
  paintFrame.lightScreen.normalize();
  paintFrame.objectUv.set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5);
  v2.copy(context.objectCentre).addScaledVector(camera.up.set(0, 1, 0).applyQuaternion(camera.quaternion), context.objectRadius).project(camera);
  camera.up.set(0, 1, 0);
  paintFrame.objectRadius = Math.abs(v2.y - v.y) * 0.5;
  paintFrame.objectBase = context.objectColours.base;
  const upward = new Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
  paintFrame.pieces = context.contacts.map((spot) => {
    const foot = new Vector3(spot.x, GROUND, spot.y).project(camera);
    const top = new Vector3(spot.x, GROUND, spot.y).addScaledVector(upward, Math.abs(spot.z)).project(camera);
    return new Vector3(foot.x * 0.5 + 0.5, foot.y * 0.5 + 0.5, Math.abs(top.y - foot.y) * 0.5);
  });
  nameThem();
}

/**
 * No names out on the floor, near or far: a dish's name only shows once you are locked on to it (the
 * user, 2026-12-25). These are for the keyboard and for screen readers, and show only when stepped to.
 */
function nameThem(): void {
  labels.inert = state !== 'above';
  for (const s of stands.values()) {
    if (state !== 'above' && !s.label) continue;
    if (!s.label) {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = DISHES[s.place.dish].name;
      b.addEventListener('click', () => lock(s.place));
      labels.append(b); s.label = b;
    }
    v.set(s.place.x, GROUND, s.place.z + HALF * 1.32).project(camera);
    s.label.style.transform = `translate(${((v.x + 1) / 2) * box.clientWidth}px, ${((1 - v.y) / 2) * box.clientHeight}px) translate(-50%, 0)`;
  }
}

let frame = 0, last = 0;
function tick(t: number): void {
  frame = 0;
  const delta = Math.min(0.05, last ? (t - last) / 1000 : 0.016);
  last = t;
  let busy = settle(delta);
  busy = colour(delta) || busy;
  if (!held && !flight && speed.length() > 0.02) {
    cam.x += speed.x * delta; cam.z += speed.y * delta;
    if (state === 'row') cam.z = Math.max(row.z - 3.4, Math.min(row.z + 2, cam.z));
    speed.multiplyScalar(Math.exp(-delta * 2.8)); busy = true;
  }
  if (state === 'above' && !flight && Math.abs(farGo - cam.far) > 0.01) {
    zoomTo(cam.far + (farGo - cam.far) * (calm ? 1 : 1 - Math.exp(-delta * 11)));
    busy = true;
  }
  if (state === 'row' && !flight) {
    const k = Math.round((cam.x - row.x) / ROW_STEP) + row.k;
    if (k !== current) { current = k; say(MINE[wrap(k, MINE.length)]); }
  }
  update();
  painter.render(renderer, scene, camera, settings, paintFrame);
  if (busy || flight) wake(); else last = 0;
}
function wake(): void { if (!frame) frame = requestAnimationFrame(tick); }

/* ---------- Hands ---------- */

const ray = new Raycaster(), table = new Plane(new Vector3(0, 1, 0), -GROUND);
const hit = (x: number, y: number) => {
  ray.setFromCamera(new Vector2((x / box.clientWidth) * 2 - 1, 1 - (y / box.clientHeight) * 2), camera);
  const p = ray.ray.intersectPlane(table, new Vector3());
  return p && p.distanceTo(camera.position) < Math.max(26, cam.far * 2.4) ? p : null;
};
const pointer = { x: 0, y: 0, on: false };
/** Zoom towards what you point at, and, nearer, be drawn to the dish there. Near enough: lock on. */
function zoomTo(far: number): void {
  const nearer = far < cam.far;
  place();
  const before = pointer.on ? hit(pointer.x, pointer.y) : null;
  const pull = nearer ? Math.max(0, Math.min(1, (pullAt() - far) / (pullAt() - lockAt()))) : 0;
  const share = 1 - far / cam.far;
  Object.assign(cam, above(far));
  if (before) { place(); const after = hit(pointer.x, pointer.y); if (after) { cam.x += (before.x - after.x) * (1 - pull); cam.z += (before.z - after.z) * (1 - pull); } }
  if (!nearer) return;
  const aim = nearestField(before && pull < 0.6 ? before.x : cam.x, before && pull < 0.6 ? before.z : cam.z);
  const draw = Math.min(1, pull * share * 9);
  cam.x += (aim.x - cam.x) * draw; cam.z += (aim.z - cam.z) * draw;
  if (far <= lockAt() + 0.4) lock(nearestField(cam.x, cam.z));
}
let outward = 0;
function zoomBy(factor: number): void {
  if (performance.now() < deaf) return;
  if (state === 'locked') { outward = Math.max(0, outward + Math.log(factor)); if (outward > 0.16) { outward = 0; release(); } return; }
  if (state !== 'above' || flight) return;
  farGo = Math.max(lockAt() - 1, Math.min(high(), farGo * factor));
  hint.classList.add('gone');
  wake();
}
canvas.addEventListener('wheel', (e) => { e.preventDefault(); Object.assign(pointer, { x: e.clientX, y: e.clientY, on: true }); zoomBy(Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * 0.0028)); }, { passive: false });

let held = false, moved = 0, pinch = 0, pinched = false;
let grip: Vector3 | null = null;
let from = { x: 0, y: 0, t: 0, yaw: 0 };
let over: Stand | null = null;
const fingers = new Map<number, { x: number; y: number }>();
const spread = () => { const [a, b] = [...fingers.values()]; Object.assign(pointer, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, on: true }); return Math.max(24, Math.hypot(a.x - b.x, a.y - b.y)); };
const floorY = (y: number) => (state === 'above' ? y : Math.max(y, box.clientHeight * 0.45));
function dishAt(x: number, y: number): Stand | null {
  const p = hit(x, y + (state === 'above' ? 0 : box.clientHeight * 0.03));
  if (!p) return null;
  let best: Stand | null = null, gap = HALF * 1.15;
  for (const s of stands.values()) { const d = Math.hypot(s.place.x - p.x, s.place.z - p.z); if (d < gap && s.pop > 0.6) (best = s), (gap = d); }
  return best;
}
canvas.addEventListener('pointerdown', (e) => {
  try { canvas.setPointerCapture(e.pointerId); } catch { /* already gone */ }
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (fingers.size === 2) { pinch = spread(); pinched = true; return; }
  held = true; moved = 0; pinched = false; speed.set(0, 0);
  if (flight && state !== 'locked') { flight.kill(); flight = null; farGo = cam.far; }
  grip = hit(e.clientX, floorY(e.clientY));
  from = { x: e.clientX, y: e.clientY, t: performance.now(), yaw: cam.yaw };
  canvas.classList.add('held');
});
canvas.addEventListener('pointermove', (e) => {
  if (!held) {
    if (e.pointerType !== 'mouse') return;
    const next = state === 'above' && !flight ? dishAt(e.clientX, e.clientY) : null;
    if (next !== over) { over = next; canvas.classList.toggle('over', !!next); }
    return;
  }
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (fingers.size === 2) { const s = spread(); zoomBy(pinch / s); pinch = s; return; }
  if (pinched) return;
  moved = Math.max(moved, Math.hypot(e.clientX - from.x, e.clientY - from.y));
  if (moved < 5) return;
  hint.classList.add('gone');
  // Locked on, a drag walks you round the dish.
  if (state === 'locked') { if (!flight) { cam.yaw = from.yaw - ((e.clientX - from.x) / box.clientWidth) * 3.4; wake(); } return; }
  const p = hit(e.clientX, floorY(e.clientY));
  if (!p || !grip) return;
  const t = performance.now(), dt = Math.max(0.008, (t - from.t) / 1000), most = state === 'above' ? 7 : 2;
  const dx = Math.max(-most, Math.min(most, grip.x - p.x)), dz = Math.max(-most, Math.min(most, grip.z - p.z));
  let out = 0;
  if (state === 'row') { const z = cam.z + dz - row.z; out = Math.max(0, z - 2, -3.4 - z); }
  cam.x += dx; cam.z += dz / (1 + out * 2.2);
  speed.lerp(new Vector2(dx / dt, out > 0 ? 0 : dz / dt), 0.35).clampLength(0, state === 'above' ? 60 : 22);
  from.t = t;
  place(); wake();
});
const drop = (e: PointerEvent) => {
  fingers.delete(e.pointerId);
  if (!held || fingers.size) return;
  held = false; canvas.classList.remove('held');
  if (state === 'locked' || pinched || performance.now() - from.t > 90 || calm) speed.set(0, 0);
  if (moved < 5 && !pinched && e.type === 'pointerup') {
    const s = dishAt(e.clientX, e.clientY);
    if (mode === 'mine') { if (s) go(s.place.i); }
    else if (s) lock(s.place);
    else if (state === 'locked') release();
  }
  wake();
};
canvas.addEventListener('pointerup', drop);
canvas.addEventListener('pointercancel', drop);
$('#next').addEventListener('click', () => go(current + 1));
$('#before').addEventListener('click', () => go(current - 1));
$('.out').addEventListener('click', () => release());
for (const b of document.querySelectorAll<HTMLButtonElement>('.switch button')) b.addEventListener('click', () => setMode(b.dataset.mode as Mode));
window.addEventListener('hashchange', () => setMode(location.hash === '#my-dishes' ? 'mine' : 'all'));
window.addEventListener('keydown', (e) => {
  const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (e.key === 'Escape') return release();
  if (!step) return;
  if (state === 'row') { if (step[0]) go(current + step[0]); return; }
  if (state === 'locked' && locked) return lock(fieldPlace(locked.i + step[0], locked.j + step[1]));
  fly({ x: cam.x + step[0] * FIELD.x, z: cam.z + step[1] * FIELD.z }, 0.6);
});

/* ---------- Begin ---------- */

new ResizeObserver(() => {
  renderer.setSize(box.clientWidth, box.clientHeight, false);
  camera.aspect = box.clientWidth / box.clientHeight;
  camera.updateProjectionMatrix();
  const size = renderer.getDrawingBufferSize(new Vector2());
  painter.setSize(size.x, size.y);
  lofty = Math.max(1, fit(7.4) / HIGH);
  if (state === 'above' && !flight) { farGo = high(); Object.assign(cam, above(farGo)); }
  if (state === 'row') Object.assign(cam, beside());
  if (state === 'locked') { recipe.dataset.layout = shown(); flight?.kill(); flight = null; putSheet(up > 0.5 ? 1 : 0); Object.assign(cam, lockedOn()); }
  wake();
}).observe(box);
recipe.dataset.layout = shown();
Object.assign(cam, mode === 'mine' ? beside() : above(high()));
say(MINE[0]);
sync();
document.body.dataset.ready = '0';
// The dishes nearest the middle of the view first, so the picture fills from where you look.
void (async () => {
  const near = wanted().sort((a, b) => Math.hypot(a.x - cam.x, a.z - cam.z) - Math.hypot(b.x - cam.x, b.z - cam.z)).map((p) => p.dish);
  for (const d of new Set([...near, ...MINE, ...ALL])) {
    made[d] = await makeDish(DISHES[d], look, settings).catch((error) => (console.error('Dish:', DISHES[d].name, error), null));
    document.body.dataset.ready = String(Number(document.body.dataset.ready) + 1);
    if ((locked as Place | null)?.dish === d) { showRecipe(d); fly(framing(), 0.6); }
    if (stands.size > 2 && !hint.classList.contains('gone')) hint.textContent = hint.dataset.then!;
    wake();
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
})();
// (For the Paper stills and the checks.)
Object.assign(window, { gallery: { lock: (i: number, j: number) => lock(fieldPlace(i, j)), release, go, setMode, setLayout, slide, where: () => ({ mode, state, x: +cam.x.toFixed(2), z: +cam.z.toFixed(2), far: +cam.far.toFixed(1), stands: stands.size, busy: !!frame, dish: locked ? DISHES[locked.dish].name : null, layout: shown(), up: +up.toFixed(2) }) } });
