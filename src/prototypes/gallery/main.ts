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
renderer.info.autoReset = false; // counted over the whole frame, for the checks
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
const HIGH = 36; // the bird's eye, where you start
const HIGHEST = 1.5; // and as far out as it goes, in the same measure (the user, 2026-12-25: "zooming out on phone isnt working")
const LOCK = 17; // this near, it locks on
const PULL = 27; // from here on it is drawn to the nearest dish
const high = () => HIGH * lofty, lockAt = () => LOCK * lofty, pullAt = () => PULL * lofty;
const above = (far: number) => ({ far, polar: (28 + 16 * Math.max(0, Math.min(1, (high() - far) / (high() - lockAt())))) * DEG, yaw: 0, sx: 0, sy: 0, lift: 0 });
const beside = () => ({ far: Math.max(9.4, fit(1.95)), polar: 72 * DEG, yaw: 0, sx: 0, sy: 0, lift: narrow() ? -0.7 : -0.12 });
/**
 * Locked on, the dish stands alone with its words, the two of them one group: on a wide window side by
 * side, with the same air left and right of the pair; on a tall one (a phone, a tablet held upright) the
 * dish above. Measured from the page each time, so it holds for any name, any dish and any window.
 */
const TILT = 62 * DEG;
const stacked = () => box.clientHeight > box.clientWidth * 0.95 || box.clientWidth < 620;
const between = (least: number, n: number, most: number) => Math.max(least, Math.min(most, n));
const lockedOn = () => ({ ...framing(), polar: TILT, yaw: 0, lift: 0 });
const PLATE = Array.from({ length: 24 }, (_, i) => new Vector3(Math.cos((i * Math.PI) / 12) * HALF, i % 2 ? 0 : 0.7, Math.sin((i * Math.PI) / 12) * HALF));
/** The tags keep to one line: a long one ("Completely unhinged") makes them all a touch smaller on a phone. */
function oneLine(): void {
  tags.style.setProperty('--fit', '1');
  tags.style.flexWrap = 'nowrap';
  const needs = tags.scrollWidth + 1, has = stacked() ? recipe.clientWidth : box.clientWidth * 0.45;
  tags.style.flexWrap = '';
  tags.style.setProperty('--fit', String(between(0.84, has / needs, 1)));
}
/** How wide the words really are: to the end of the longest line you can see, not of the box they sit in. */
function wordsWide(): number {
  const range = document.createRange(), from = recipe.getBoundingClientRect().left;
  let end = from;
  for (const part of recipe.children) { range.selectNodeContents(part === cook ? recipe : part); if (part === cook) { range.setStartBefore(cook); range.setEndAfter(cook); } for (const box of range.getClientRects()) end = Math.max(end, box.right); }
  return end - from;
}
function framing(): { far: number; sx: number; sy: number } {
  const w = box.clientWidth, h = box.clientHeight, lens = h / 2 / Math.tan((camera.fov * DEG) / 2), up = stacked();
  document.body.dataset.fit = up ? 'stacked' : 'beside';
  if (up) recipe.style.left = '';
  oneLine();
  const edge = between(24, w * 0.055, 160), gap = between(44, w * 0.06, 150), words = wordsWide();
  const bar = 72, free = up ? Math.max(80, recipe.offsetTop - bar - 14) : h;
  const wide = up ? Math.min(w * 0.9, 900) : Math.min(w * 0.5, w - edge * 2 - gap - words), tall = up ? free * 0.92 : h * 0.66;
  const points = (locked && made[locked.dish]?.outline) || PLATE, sin = Math.sin(TILT), cos = Math.cos(TILT);
  let far = 12, left = 0, right = 0, low = 0, top = 0;
  // What is near the camera looks larger, so step closer to the answer a few times.
  for (let k = 0; k < 6; k++) {
    left = low = Infinity; right = top = -Infinity;
    for (const p of points) {
      const s = lens / (far - p.z * sin - p.y * cos), x = p.x * s, y = (p.y * sin - p.z * cos) * s;
      left = Math.min(left, x); right = Math.max(right, x); low = Math.min(low, y); top = Math.max(top, y);
    }
    if (k < 5) far = Math.max(4, far * Math.max((right - left) / wide, (top - low) / tall));
  }
  const dish = right - left, start = (w - dish - gap - words) / 2;
  if (!up) recipe.style.left = `${Math.round(start + dish + gap)}px`;
  const x = up ? w / 2 : start + dish / 2, y = up ? bar + free / 2 : h / 2;
  return { far, sx: 0.5 - (x - (left + right) / 2) / w, sy: 0.5 - (y + (low + top) / 2) / h };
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
  flight = gsap.to(cam, { ...to, duration: seconds, ease, onUpdate: wake, onComplete: () => { flight = null; done?.(); if (measureAgain) refit(); } });
}

/** The words changed size under us (their letters arrived late): measure and settle again, once any move is done. */
let measureAgain = false;
function refit(): void {
  measureAgain = state === 'locked' && !!flight;
  if (state === 'locked' && !flight) fly(framing(), 0.4);
}
document.fonts.addEventListener('loadingdone', refit);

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
/** Each ingredient's icon: its own painting, cut out (src/prototypes/icons). */
const ICONS = import.meta.glob('../icons/painted/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const icon = (id: string) => ICONS[`../icons/painted/${id}.webp`];
const tags = $('.tags'), facts = $('.facts'), madeOf = $('.from'), cook = recipe.querySelector<HTMLAnchorElement>('.cook')!;
const capital = (t: string) => t[0].toUpperCase() + t.slice(1);
const item = (...what: (Node | string)[]) => { const li = document.createElement('li'); li.append(...what); return li; };
/** Its icon; the name is only there for a screen reader. */
const picture = (id: string) => { const img = document.createElement('img'); img.src = icon(id); img.alt = ingredientName(id); img.draggable = false; return img; };
let telling: gsap.core.Tween | null = null;

/**
 * A dish's recipe (the user, 2026-12-25, picked the menu layout, then: "just have pills of dessert, sweet
 * and by the book", and the ingredients "in a pill as well next to these...same line", "just 3 icons
 * together...dont name them"): one big name, who cooked it, what it is, one line of tags, one button.
 * Tags, not buttons: nothing in the line can be tapped.
 */
function showRecipe(d: number): void {
  const s = DISHES[d], c = s.choices, again = recipe.dataset.on === String(d);
  recipe.querySelector('.made')!.textContent = made[d]?.description ?? '';
  if (again) return;
  recipe.querySelector('h2')!.textContent = s.name;
  recipe.querySelector('.by')!.textContent = `Cooked by ${s.by}`;
  facts.replaceChildren(...[c.course, c.taste === 'Both' ? 'Sweet and savoury' : c.taste, capital(s.made.split(', ').pop()!)].map((t) => item(t)));
  madeOf.replaceChildren(...s.table.map((id) => item(picture(id))));
  cook.href = `https://forage-style-lab.vercel.app/kitchen?table=${s.table.join(',')}&course=${c.course.toLowerCase()}&taste=${c.taste.toLowerCase()}&wild=${c.wild}&cook=0`;
  recipe.inert = false; recipe.dataset.on = String(d);
  telling?.kill();
  gsap.set([recipe, ...recipe.children], { clearProps: 'opacity,transform' });
  // The words come once the camera is nearly there: the name first, the rest one after another.
  if (!calm) telling = gsap.fromTo([...recipe.children], { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.5, ease: EASE.out, stagger: 0.06, delay: 0.42 });
}
function hideRecipe(): void {
  recipe.inert = true;
  if (!('on' in recipe.dataset)) return;
  telling?.kill();
  const done = () => { if (recipe.inert) delete recipe.dataset.on; };
  if (calm) return done();
  telling = gsap.to(recipe, { opacity: 0, duration: 0.14, ease: EASE.out, onComplete: done });
}

function sync(): void {
  document.body.dataset.state = state;
  for (const b of document.querySelectorAll<HTMLButtonElement>('.switch button')) b.setAttribute('aria-pressed', String(b.dataset.mode === mode));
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
    // As many rows and columns as can be seen from up here.
    const rows = Math.ceil((cam.far * 0.62) / FIELD.z) + 1, across = Math.ceil((cam.far * 0.4 * Math.max(1, camera.aspect)) / FIELD.x) + 1;
    for (let j = j0 - rows; j <= j0 + rows; j++) {
      const i0 = Math.round((cam.x - field.x) / FIELD.x);
      for (let i = i0 - across; i <= i0 + across; i++) { const p = fieldPlace(i, j); if (inView(p.x, p.z, 0.22)) list.push(p); }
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
  renderer.info.reset();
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
/** One pull lets go of one dish: the rest of the same pinch, or of the same roll of the wheel, does nothing more. */
let outward = 0, spent = false, rolled = 0;
function zoomBy(factor: number): void {
  if (spent || performance.now() < deaf) return;
  if (state === 'locked') { outward = Math.max(0, outward + Math.log(factor)); if (outward > 0.16) { outward = 0; spent = true; release(); } return; }
  if (state !== 'above' || flight) return;
  farGo = Math.max(lockAt() - 1, Math.min(high() * HIGHEST, farGo * factor));
  hint.classList.add('gone');
  wake();
}
window.addEventListener('wheel', (e) => { e.preventDefault(); const t = performance.now(); if (t - rolled > 200) spent = false; rolled = t; Object.assign(pointer, { x: e.clientX, y: e.clientY, on: true }); zoomBy(Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * 0.0028)); }, { passive: false });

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
const onControl = (e: Event) => e.target instanceof Element && !!e.target.closest('a, button');
// Fingers count wherever they land, on the words and the buttons too: on a phone the words take up the
// lower half, just where two thumbs pinch. One finger on a button is still that button's.
window.addEventListener('pointerdown', (e) => {
  if (e.isPrimary) { fingers.clear(); pinched = false; } // a first finger: any still on the list was lost on the way
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (fingers.size === 2) { pinch = spread(); pinched = true; spent = false; outward = 0; speed.set(0, 0); return; }
  if (fingers.size > 2 || onControl(e)) return;
  try { canvas.setPointerCapture(e.pointerId); } catch { /* already gone */ }
  held = true; moved = 0; pinched = false; speed.set(0, 0);
  if (flight && state !== 'locked') { flight.kill(); flight = null; farGo = cam.far; }
  grip = hit(e.clientX, floorY(e.clientY));
  from = { x: e.clientX, y: e.clientY, t: performance.now(), yaw: cam.yaw };
  canvas.classList.add('held');
});
window.addEventListener('pointermove', (e) => {
  if (fingers.has(e.pointerId)) fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (fingers.size >= 2) { const s = spread(); zoomBy(pinch / s); pinch = s; return; }
  if (!held) {
    if (e.pointerType !== 'mouse' || e.target !== canvas) return;
    const next = state === 'above' && !flight ? dishAt(e.clientX, e.clientY) : null;
    if (next !== over) { over = next; canvas.classList.toggle('over', !!next); }
    return;
  }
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
window.addEventListener('pointerup', drop);
window.addEventListener('pointercancel', drop);
// A pinch that began on a button must not press it as the fingers lift; and the page itself never zooms (iPhone).
window.addEventListener('click', (e) => { if (pinched && onControl(e)) { e.preventDefault(); e.stopPropagation(); } pinched = false; }, true);
document.addEventListener('gesturestart', (e) => e.preventDefault());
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
  if (state === 'locked') { flight?.kill(); flight = null; Object.assign(cam, { ...lockedOn(), yaw: cam.yaw, x: locked!.x, z: locked!.z }); }
  else framing();
  wake();
}).observe(box);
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
Object.assign(window, { gallery: { lock: (i: number, j: number) => lock(fieldPlace(i, j)), release, go, setMode, where: () => ({ mode, state, x: +cam.x.toFixed(2), z: +cam.z.toFixed(2), far: +cam.far.toFixed(1), stands: stands.size, calls: renderer.info.render.calls, busy: !!frame, dish: locked ? DISHES[locked.dish].name : null }) } });
