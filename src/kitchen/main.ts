import { EASE, gsap, prefersReducedMotion } from '../motion';
import '../style.css';
import '../ui/styleBar.css';
import './kitchen.css';
import { Group, Mesh, Raycaster, Vector2, Vector3, type IUniform, type ShaderMaterial } from 'three';
import { DEFAULTS, defaultSettings } from '../params';
import { applyPalette, findPalette } from '../palettes';
import { Stage } from '../scene/stage';
import { Background, MAX_CONTACTS, roomHorizonUv } from '../scene/background';
import { Ground } from '../scene/ground';
import { cameraAzimuth, contactHeight, frameSubject, outlinePoints } from '../scene/framing';
import { StylizedLook } from '../shading/stylizedMaterial';
import { EFFECT_STACK } from '../shading/effects';
import type { FrameContext } from '../shading/effect';
import { FAMILIES } from '../ingredients/families';
import { REGISTRY, findIngredient, type IngredientEntry } from '../ingredients/registry';
import type { Dish } from '../dishes/dishes';
import { foodAssetsOn, prefetchFoodAssets, setFoodAssets, setForcedHero } from '../dishes/assets/foodAssets';
import { cookSeed } from '../dishes/compose/seed';
import { REVEAL_STARTS, ShuffleTransition } from '../painting/transition';
import { createSubject, type Subject } from '../ingredients/subject';
import { LAYOUT_COUNT } from '../ingredients/layout';
import { onRawReady, parseRawWhenIdle, prefetchRawAssets, rawPending, rawReady, rawSoon } from '../ingredients/rawAssets';
import type { FormPiece } from '../ingredients/forms/kit/piece';
import { seedFromId } from '../ingredients/forms/kit/random';
import { sliced } from '../ingredients/forms/kit/slices';
import { PROPS } from '../ingredients/forms/kit/checks';
import { cmToUnits } from '../ingredients/scale';
import { Painter, type PaintFrame } from '../painting/painter';
import { OutlineTracer } from './outline';
import { mountTray } from './tray';
import { mountCookPanel, randomChoices, type CookChoices } from './panel';
import { ATTEMPTS_ROUND, CookAttempts } from './attempts';
import { mountBrush } from './brush';
import { titleOf, warmCooks } from './cooks/cooks';
import { SLICE_MS } from './cooks/pace';
import { plateDish } from './plate';
import { dishKey, Shelf } from './keep';
import { createCommunity, reaches } from './community';
import { sharedPlace } from './shared';
import { dishName } from './dishName';
import { mountDishScreen } from './dishScreen';
import { createRoom, type CardView } from './room/room';
import type { RoomDish } from './room/places';
import type { RoomMode } from './room/words';
import { paintLike } from '../randomize';

/**
 * The kitchen: up to three ingredients on the table at once, ready to cook.
 *
 * It reuses the Style Lab's whole painting pipeline (stage, room, shader, painter); what is new
 * is that the stage holds several ingredients ("items") instead of one subject:
 *
 *   tray (tray.ts)      the row of ingredients under the card; drag one onto the card
 *   items (this file)   what is on the table: arranged, framed, hovered, selected, removed
 *   outline (outline.ts) the dashed line and overlay on the hovered or selected ingredient
 *   panel (panel.ts)    the cooking choices beside the card
 *   dish (dishScreen.ts) the cooked dish's name and what to do with it, under the card
 *   keep (keep.ts)       My dishes, remembered in this browser
 *   room (room/)         the endless room My dishes and Community stand in; it borrows the canvas
 *
 * All the items sit in one layer (`framed`), like a pre-comp: each item keeps its real size
 * inside it, and the layer is scaled so the whole group fills the card with room to breathe.
 */

/** How many ingredients the table takes (the user, 2026-11-16: "max 3 ... to make things simpler"). */
export const MAX_ITEMS = 3;
/** The room an empty table sits in. */
const EMPTY_ROOM = 'linen';
/** The gap left between two ingredients on the table (cm). */
const GAP_CM = 1.4;

const settings = defaultSettings();
const card = document.getElementById('card') as HTMLElement;
const canvas = document.getElementById('canvas') as HTMLCanvasElement;

const stage = new Stage(canvas, card);
// (The shadows are drawn again only when they changed: see the painter's `shadows`.)
stage.renderer.shadowMap.autoUpdate = false;
// The table turns freely all round and tilts, as on main (R8). The R4 bug, a dish painted from
// straight overhead after a drag, is fixed where it happened: Cook puts the view back to the
// normal dish angle as the dish comes in (cook, below), instead of locking the tilt.
const look = new StylizedLook(EFFECT_STACK);
const background = new Background();
const ground = new Ground();
const framed = new Group();
const painter = new Painter();
const tracer = new OutlineTracer();
// Cook and Back paint for longer than New ingredient does (the user, 2026-11-16: "the painting
// transition can be longer").
const COOK_SECONDS = 2.4;
const transition = new ShuffleTransition(COOK_SECONDS);
/** Going back to the table is the same painting over, but nobody waits for it: this many times as fast (1.3 s). */
const HOME_PACE = COOK_SECONDS / 1.3;
stage.scene.add(background.mesh, ground.mesh, framed);
// (After the food: what the food hides of it is then never painted.)
background.mesh.renderOrder = 1;
canvas.addEventListener('webglcontextrestored', () => {
  painter.shadows.forget();
  stage.invalidate();
});
stage.onResize = (width, height) => {
  painter.setSize(width, height);
  tracer.setSize(stage.size.width, stage.size.height);
  transition.setSize(width, height);
  relayout(false);
};

/** One ingredient on the table. */
interface Item {
  id: string;
  subject: Subject;
  /** Built from its Blender form (else its coded one, because the asset was not read yet, or is off). */
  raw: boolean;
  /** Half its width and depth on the table once turned to face the camera (scene units). */
  half: { x: number; z: number };
  /** Its footprint on the table: outline points (x, z) around its own centre, scene units. */
  foot: Array<[number, number]>;
  /** How tall it stands (scene units): the tallest of three goes at the back. */
  height: number;
  /** Where it sits in the layer now, and where it is heading. */
  position: Vector3;
  target: Vector3;
  /** 0 to 1: how far it has popped in (it grows from nothing; shrinks again when removed). */
  pop: number;
  leaving: boolean;
  /** True until its first update (the apple builds its shape then). */
  fresh: boolean;
  /**
   * Its own copies of the values the shader normally shares between every ingredient: where
   * its highlight sits, whether it takes rim glints, how much shadow colour, its size.
   */
  own: { anchor: IUniform<Vector3>; rimGlints: IUniform<number>; shadowMix: IUniform<number>; size: IUniform<number> };
  worldCentre: Vector3;
}

const items: Item[] = [];
/** The layer's zoom: its scale now (tweened toward the scale that fits the group). */
const view = { scale: 1 };
let groundY = contactHeight(stage.framingCamera);

let hovered: Item | null = null;
let selected: Item | null = null;
/** True while a tray tile is being dragged (the outline hides, the spin pauses). */
let trayDragging = false;
/** A phone's sheet lies over the painting: the slow turn rests, so the sheet and its slider have the phone to themselves. */
let sheet = false;
/** A tile of the tray is held down (before it is dragged, too). */
let trayHeld = false;

const context: FrameContext = {
  lightDirection: new Vector3(),
  cameraPosition: new Vector3(),
  cameraRight: new Vector3(),
  objectCentre: new Vector3(),
  objectRadius: 1,
  groundY: -1,
  objectColours: FAMILIES['cream-crust'].colours,
  contacts: [],
};
const paintFrame: PaintFrame = {
  lightScreen: new Vector2(0, 1),
  objectUv: new Vector2(0.5, 0.5),
  objectRadius: 0.2,
  objectBase: context.objectColours.base,
  pieces: [],
  horizonUv: null,
};

/* ---------- Putting ingredients on the table ---------- */

const isProp = (mesh: Mesh) => PROPS.includes(mesh.name);
const staying = () => items.filter((item) => !item.leaving);
/**
 * Ingredients on their way to the table: asked for, but not made yet (its file is still coming, say). The
 * tiles and the words count them already; each comes in the moment it is made. So nothing is ever built on
 * the click, with the page standing still.
 */
let laying: string[] = [];
/** Once everything on its way has arrived. */
let arriving: Promise<unknown> = Promise.resolve();
/** Goes up when the whole table is dealt anew: what was on its way to the old one is not wanted any more. */
let dealt = 0;
/** While the new ones are being made, the old ones still lie there, only for the eye. */
let dealing = false;
/** When each was asked for: the table keeps that order, whichever is made first (the first one's room is the table's). */
const askedFor = new Map<string, number>();
let asked = 0;
const inOrder = (a: string, b: string) => (askedFor.get(a) ?? 0) - (askedFor.get(b) ?? 0);
/** What is on the table, or as good as, in the order it was asked for. */
const tableIds = () => (dealing ? laying : [...staying().map((item) => item.id), ...laying].sort(inOrder));

function makeItem(id: string): Item | null {
  const entry = findIngredient(id);
  return entry ? makeItemFrom(entry) : null;
}

/** Build anything described by an entry: a pantry ingredient, or a finished dish. */
function makeItemFrom(entry: IngredientEntry): Item {
  const id = entry.spec.id;
  const raw = rawReady(id);
  const subject = createSubject(entry, look);
  subject.update(settings, true);
  // Each ingredient gets its own highlight spot and shadow settings (the shader shares one set
  // between all materials, which was fine while only one ingredient was ever on stage).
  const own: Item['own'] = {
    anchor: { value: new Vector3() },
    rimGlints: { value: 1 },
    shadowMix: { value: 1 },
    size: { value: 1 },
  };
  subject.group.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    const material = object.material as ShaderMaterial;
    material.uniforms = {
      ...material.uniforms,
      uHighlightAnchor: own.anchor,
      uRimGlints: own.rimGlints,
      uShadowMix: own.shadowMix,
      uObjectSize: own.size,
    };
  });
  // Its footprint once turned the way it will sit (the registry's turn, measured from the camera).
  subject.group.rotation.y = (subject.turn * Math.PI) / 180;
  subject.group.position.set(0, 0, 0);
  subject.group.updateMatrixWorld(true);
  const points = outlinePoints(subject.group, 400, (mesh) => !isProp(mesh));
  let hx = 0.01;
  let hz = 0.01;
  let height = 0.01;
  for (const p of points) {
    hx = Math.max(hx, Math.abs(p.x));
    hz = Math.max(hz, Math.abs(p.z));
    height = Math.max(height, p.y);
  }
  return {
    id,
    subject,
    raw,
    half: { x: hx, z: hz },
    foot: points.filter((_, i) => i % 3 === 0).map((p) => [p.x, p.z] as [number, number]),
    height,
    position: new Vector3(),
    target: new Vector3(),
    pop: 0,
    leaving: false,
    fresh: false,
    own,
    worldCentre: new Vector3(),
  };
}

/** Its paint, compiled for the hidden image the scene is really painted into, without blocking the page. */
function compiled(item: Item): Promise<unknown> {
  // (Where the lamp hangs just now: in the endless room, while that is open.)
  const lit = (stage.keyLight.parent ?? stage.scene) as typeof stage.scene;
  const before = stage.renderer.getRenderTarget();
  stage.renderer.setRenderTarget(painter.underpainting);
  const compiling = stage.renderer.compileAsync(item.subject.group, stage.camera, lit);
  stage.renderer.setRenderTarget(before);
  return inTime(compiling.catch(() => undefined));
}

/**
 * How long a paint is waited for (ms). Some graphics chips take seconds over one, and one that never says it is
 * done once kept the table empty for good (the user, 2026-12-25). After this it is simply drawn.
 */
const PAINT_MS = 5000;
const inTime = (job: Promise<unknown>): Promise<unknown> => Promise.race([job, new Promise((resolve) => window.setTimeout(resolve, PAINT_MS))]);

/** How long each slice of an ingredient built in code may run (ms). */
const ITEM_SLICE_MS = 12;
/**
 * An ingredient, built without holding the page: from its Blender form in one go (a few milliseconds), or in
 * code a slice at a time (the cheese takes a quarter of a second, four times that on a phone): between two
 * pictures when somebody waits for it, else only in idle moments.
 */
async function makeGently(id: string, waitedFor: boolean): Promise<Item | null> {
  const entry = findIngredient(id);
  if (!entry || rawReady(id) || typeof entry.form !== 'function') return makeItem(id);
  const { form } = entry;
  const made = new Map<number, FormPiece[]>();
  for (let member = 0; member < LAYOUT_COUNT[entry.spec.layout]; member++) {
    // (The seeds its members are built with, subject.ts.)
    const seed = (seedFromId(id) + member * 7919) >>> 0;
    let slice = ITEM_SLICE_MS;
    const steps = sliced(() => form({ state: 'whole', seed }), Math.random, () => slice);
    for (;;) {
      const from = performance.now();
      const step = steps.next();
      if (step.done) {
        made.set(seed, step.value);
        break;
      }
      // (Each slice starts by going over what is already made. A form that would spend all its time on that,
      // as the romaine does, gets longer ones: else it would never be done.)
      if (performance.now() - from > slice * 1.15) slice *= waitedFor ? 2 : 1.5;
      await (waitedFor ? pause() : new Promise<void>((resolve) => whenFree(resolve)));
    }
  }
  return makeItemFrom({ ...entry, form: (options) => made.get(options.seed) ?? form(options) });
}

/** How long an ingredient somebody waits for is waited for (ms), before its stand-in, built in code, takes its place. */
const ARRIVE_MS = 8000;
/** An ingredient for the table, wherever it is up to: ready-made, or made now, ahead of everything else. */
async function fetchItem(id: string): Promise<Item | null> {
  if (!ready.has(id)) await rawSoon(id, ARRIVE_MS);
  const have = ready.get(id);
  if (have) {
    ready.delete(id);
    return have;
  }
  const item = await makeGently(id, true);
  if (item) await compiled(item);
  return item;
}

/*
 * Ready-made ingredients. Building an ingredient and compiling its paint (shaders) for the
 * graphics chip takes a moment, and done at the drop it froze the whole page for seconds (the
 * user, 2026-11-16). So every ingredient showing in the tray is prepared ahead, in the
 * background, in idle moments: built, then compiled without blocking the screen. A drop then
 * only has to put it on the table. Like pre-rendering the next shots.
 */
const ready = new Map<string, Item>();
const queue: string[] = [];
let preparing = false;
/**
 * How long the ready-made ingredients wait for their Blender forms to arrive (ms from the page's start). As
 * long as a slow line takes: a stand-in would hold the page up to a hundred times longer than the real one,
 * to be thrown away.
 */
const RAW_WAIT_MS = 20000;
let waiting = false;
/** Ready-made, and from its Blender form if that has been read since. */
const upToDate = (id: string) => ready.has(id) && ready.get(id)!.raw === rawReady(id);

/** A ready-made ingredient (never one on the table) is made again when its Blender form arrives. */
function refresh(id: string): void {
  if (!wanted.has(id) || !ready.has(id) || upToDate(id) || queue.includes(id)) return;
  queue.push(id);
  prepareNext();
}
onRawReady(refresh);

function whenIdle(job: () => void): void {
  if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(job, { timeout: 1200 });
  else window.setTimeout(job, 120);
}

/** An idle moment with no tile in the hand: a build in one go holds the page a moment, and the picture with it. */
function whenFree(job: () => void): void {
  whenIdle(() => (trayHeld ? void window.setTimeout(() => whenFree(job), 120) : job()));
}

/** Everything the tray shows is ready: the cooks come in and get what every dish needs. */
let trayDone = false;
/** The page has asked for its first ingredient: nothing else is made before that one lies there. */
let opened = false;
function prepareNext(): void {
  // (What somebody waits for comes first.)
  if (!opened || preparing || laying.length) return;
  // (Those whose Blender form is read go first, and the rest wait for theirs a moment: made twice
  // they would hold the page twice.)
  let at = queue.findIndex((id) => !rawPending(id));
  if (at < 0 && queue.length) {
    if (performance.now() < RAW_WAIT_MS) {
      if (!waiting) window.setTimeout(() => ((waiting = false), prepareNext()), 150);
      waiting = true;
      return;
    }
    at = 0;
  }
  const id = queue.splice(at, 1)[0];
  if (id === undefined) {
    if (!trayDone) whenIdle(() => void (foodAssetsOn() && (warmCooks() || prefetchFoodAssets())));
    trayDone = true;
    return;
  }
  if (upToDate(id) || items.some((item) => item.id === id)) return prepareNext();
  preparing = true;
  whenFree(async () => {
    // (R10: not while a dish is cooking or the table is coming back: an ingredient built in one go
    // froze the transition. The tray's next ingredients are made once the table is back.)
    if (mode !== 'table' || room.isOpen) {
      preparing = false;
      queue.unshift(id);
      return void window.setTimeout(prepareNext, 400);
    }
    const item = await makeGently(id, false).catch((error) => (console.error('Could not make', id, error), null));
    // Compile for the hidden image the scene is really painted into (painter.underpainting).
    // Compiled for the screen instead, the paint was built a second time at the drop, which
    // was the pause that was still there (the user, 2026-11-16).
    if (item) {
      await compiled(item);
      // Still wanted? (The tray may have been shuffled meanwhile, or somebody would not wait.)
      if (wanted.has(id) && !upToDate(id) && !tableIds().includes(id)) {
        ready.get(id)?.subject.dispose();
        ready.set(id, item);
      } else item.subject.dispose();
    }
    preparing = false;
    prepareNext();
  });
}

/** The ingredients showing in the tray: keep exactly these ready. */
let wanted = new Set<string>();
function keepReady(ids: string[]): void {
  wanted = new Set(ids);
  for (const [id, item] of ready) {
    if (wanted.has(id)) continue;
    item.subject.dispose();
    ready.delete(id);
  }
  queue.splice(0, queue.length, ...ids);
  prepareNext();
}

/**
 * Where each ingredient sits (in the layer: +x to the right of the starting view, +z toward it).
 * One: the middle. Two: side by side, the second a little further back. Three: the tallest
 * behind, the other two in front of it, left and right, so nothing hides.
 */
function arrange(list: Item[]): void {
  // Room between neighbours: a couple of centimetres, more beside big things, so nothing looks
  // squeezed together and no shadow falls right across its neighbour (the user, 2026-11-16:
  // "some ingredient combinations feel really close").
  const gapFor = (a: Item, b: Item) => cmToUnits(GAP_CM) + 0.05 * Math.min(a.half.x + a.half.z, b.half.x + b.half.z);
  if (list.length === 1) list[0].target.set(0, 0, 0);
  if (list.length === 2) {
    const [a, b] = list;
    const total = 2 * a.half.x + 2 * b.half.x + gapFor(a, b);
    a.target.set(-total / 2 + a.half.x, 0, Math.min(a.half.z, b.half.z) * 0.2);
    b.target.set(total / 2 - b.half.x, 0, -Math.min(a.half.z, b.half.z) * 0.2);
  }
  if (list.length === 3) {
    // The tallest goes behind, the other two in front of it, side by side. Each one keeps its
    // whole footprint to itself: the back one starts where the front ones end.
    const back = [...list].sort((p, q) => q.height - p.height)[0];
    const [a, b] = list.filter((item) => item !== back);
    const total = 2 * a.half.x + 2 * b.half.x + gapFor(a, b);
    const frontDepth = Math.max(a.half.z, b.half.z);
    const gap = Math.max(gapFor(a, back), gapFor(b, back));
    a.target.set(-total / 2 + a.half.x, 0, 0);
    b.target.set(total / 2 - b.half.x, 0, 0);
    back.target.set(0, 0, -frontDepth - gap - back.half.z);
    // Centre the group front to back.
    const shift = (frontDepth + (back.target.z - back.half.z)) / 2;
    for (const item of list) item.target.z -= shift;
  }
  if (list.length > 1) tighten(list, gapFor, list.length === 3 ? [...list].sort((p, q) => q.height - p.height)[0] : null);
}

/** The closest two footprints come at their targets (scene units). */
function footGap(a: Item, b: Item): number {
  let best = Infinity;
  for (const [ax, az] of a.foot) {
    const x = ax + a.target.x - b.target.x;
    const z = az + a.target.z - b.target.z;
    for (const [bx, bz] of b.foot) best = Math.min(best, (x - bx) ** 2 + (z - bz) ** 2);
  }
  return Math.sqrt(best);
}

/**
 * Close up the spaces the boxes leave. Each one is placed by its box, but a long ingredient on a
 * diagonal (the romaine) fills only part of its box, so its neighbours sat far off (the user,
 * 2026-11-16: "spacing sometimes when bigger ingredient arrives is a lot"). Each slides toward
 * the others by at most what keeps the gap to its nearest neighbour, so nothing ever overlaps.
 */
function tighten(list: Item[], gapFor: (a: Item, b: Item) => number, back: Item | null): void {
  for (let round = 0; round < 10; round++) {
    let moved = 0;
    for (const item of list) {
      const others = list.filter((other) => other !== item);
      const cx = others.reduce((sum, o) => sum + o.target.x, 0) / others.length;
      const cz = others.reduce((sum, o) => sum + o.target.z, 0) / others.length;
      // Side by side ones slide only sideways and the one behind only forward, so the layout
      // keeps its shape and nothing slides in front of another.
      const dx = item === back ? 0 : cx - item.target.x;
      const dz = item === back ? cz - item.target.z : 0;
      const length = Math.hypot(dx, dz);
      if (length < 1e-4) continue;
      const room = Math.min(...others.map((o) => footGap(item, o) - gapFor(item, o)));
      const step = Math.min(room * 0.9, length);
      if (step <= 1e-4) continue;
      item.target.x += (dx / length) * step;
      item.target.z += (dz / length) * step;
      moved += step;
    }
    if (moved < 1e-3) break;
  }
  // Centre the group on its footprints again.
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const item of list) {
    for (const [x, z] of item.foot) {
      minX = Math.min(minX, x + item.target.x);
      maxX = Math.max(maxX, x + item.target.x);
      minZ = Math.min(minZ, z + item.target.z);
      maxZ = Math.max(maxZ, z + item.target.z);
    }
  }
  for (const item of list) {
    item.target.x -= (minX + maxX) / 2;
    item.target.z -= (minZ + maxZ) / 2;
  }
}

/**
 * Work out where everything should sit and how far to zoom, then move there. Like a camera
 * operator re-framing after someone joins or leaves the shot: the group is re-centred and the
 * zoom leaves the same breathing room round it.
 */
function relayout(animate = true): void {
  const list = staying();
  arrange(list);
  groundY = contactHeight(stage.framingCamera);

  let scale = view.scale;
  if (list.length > 0) {
    // Measure the group as it will be: everything at its target, full size, nothing leaving.
    framed.position.set(0, 0, 0);
    framed.rotation.set(0, cameraAzimuth(stage.homeCamera), 0);
    framed.scale.setScalar(1);
    for (const item of items) {
      item.subject.group.visible = !item.leaving;
      item.subject.group.position.copy(item.target);
      item.subject.group.scale.setScalar(1);
    }
    framed.updateMatrixWorld(true);
    const subjects = list.flatMap((item) => outlinePoints(item.subject.group, 400, (mesh) => !isProp(mesh)));
    const props = list.flatMap((item) => outlinePoints(item.subject.group, 200, isProp));
    scale = frameSubject(subjects, stage.framingCamera, props).scale;
    for (const item of items) item.subject.group.visible = true;
  }

  const instant = !animate || prefersReducedMotion();
  const duration = instant ? 0 : 0.55;
  gsap.killTweensOf(view);
  gsap.to(view, { scale, duration, ease: EASE.out, onUpdate: () => stage.invalidate() });
  for (const item of list) {
    gsap.killTweensOf(item.position);
    gsap.to(item.position, { x: item.target.x, y: 0, z: item.target.z, duration, ease: EASE.out });
    if (item.pop < 1) {
      // It settles to full size with no bounce (the bounce was "a lot", the user, 2026-11-16).
      gsap.killTweensOf(item);
      gsap.to(item, { pop: 1, duration: instant ? 0 : 0.4, ease: EASE.out });
    }
  }
  stage.invalidate();
}

/** The room follows the first ingredient on the table (or on its way there); an empty table sits in a calm linen room. */
function applyRoom(): void {
  // (A dish has its own, and is no ingredient.)
  const first = staying().find((item) => item === dishItem)?.subject.entry ?? findIngredient(tableIds()[0] ?? '');
  const room = findPalette(first ? (first.room ?? FAMILIES[first.spec.family].rooms[0]) : EMPTY_ROOM);
  if (room) applyPalette(settings, room);
}

/**
 * A short dissolve when the picture changes all at once (another room): the painting as it was
 * is copied onto a layer over the card and fades away over the new one (the Style Lab's
 * look-change crossfade).
 */
const crossfadeLayer = document.createElement('canvas');
crossfadeLayer.className = 'card-crossfade';
crossfadeLayer.setAttribute('aria-hidden', 'true');
canvas.after(crossfadeLayer);
function crossfade(change: () => void, seconds = 0.3): void {
  update();
  painter.render(stage.renderer, stage.scene, stage.camera, settings, paintFrame);
  const source = stage.renderer.domElement;
  crossfadeLayer.width = source.width;
  crossfadeLayer.height = source.height;
  crossfadeLayer.getContext('2d')?.drawImage(source, 0, 0);
  gsap.killTweensOf(crossfadeLayer);
  gsap.fromTo(crossfadeLayer, { opacity: 1 }, { opacity: 0, duration: seconds, ease: EASE.fade });
  change();
  stage.invalidate();
}

/** Add an ingredient to the table. Returns false if it is already there or the table is full. */
function addIngredient(id: string, animate = true): boolean {
  if (mode !== 'table') return false;
  if (tableIds().includes(id) || tableIds().length >= MAX_ITEMS || !findIngredient(id)) return false;
  // (The table is just being dealt: onto the new one.)
  if (dealing) return void arriving.then(() => addIngredient(id, animate)), true;
  remember();
  askedFor.set(id, ++asked);
  // The ready-made one if there is one (the usual case), else it is made now, and comes in when it is.
  const item = ready.get(id);
  ready.delete(id);
  if (item) putDown(item, animate);
  else lay(id, animate);
  return true;
}

/** On its way to the table: its tile and the words know already. */
function lay(id: string, animate: boolean): void {
  laying = [...laying, id];
  select(null);
  changed();
  const deal = dealt;
  const comes = async () => {
    const item = await fetchItem(id).catch((error) => (console.error('Could not make', id, error), null));
    if (deal !== dealt || !laying.includes(id)) {
      // (Taken back meanwhile, or another table was dealt.)
      item?.subject.dispose();
    } else {
      laying = laying.filter((one) => one !== id);
      // (Before the first picture, or behind the endless room, it is simply there.)
      // (Under its own still picture too: that only fades off it.)
      if (item) putDown(item, animate && shown && !room.isOpen && still?.id !== id);
      else changed();
    }
    prepareNext();
  };
  arriving = Promise.all([arriving, comes()]);
}

/** Onto the table with it. */
function putDown(item: Item, animate: boolean): void {
  // It fades in over the picture as it was (the crossfade) while it eases up from nine tenths
  // of its size, and the others slide over to make room. Nothing pops out of nowhere.
  const change = () => {
    items.push(item);
    items.sort((a, b) => inOrder(a.id, b.id));
    framed.add(item.subject.group);
    item.leaving = false;
    item.pop = animate ? 0.9 : 1;
    arrange(staying());
    item.position.copy(item.target);
    applyRoom();
    relayout(animate);
  };
  if (animate && !prefersReducedMotion()) crossfade(change, 0.28);
  else change();
  select(null);
  changed();
}

/** Take an ingredient off the table: it shrinks away, then the others re-centre. */
/** Take an item off the stage. If its tile is still in the tray it goes back to the ready-made
 * ones, so dropping it again is instant. */
function detach(item: Item): void {
  framed.remove(item.subject.group);
  items.splice(items.indexOf(item), 1);
  if (wanted.has(item.id)) {
    ready.set(item.id, item);
    refresh(item.id);
  } else item.subject.dispose();
}

function removeIngredient(id: string): void {
  if (mode !== 'table') return;
  if (dealing || laying.includes(id)) {
    if (!laying.includes(id)) return;
    remember();
    laying = laying.filter((one) => one !== id);
    if (still?.id === id) dropStill();
    changed();
    return prepareNext();
  }
  const item = staying().find((entry) => entry.id === id);
  if (!item) return;
  remember();
  item.leaving = true;
  if (selected === item) select(null);
  if (hovered === item) hovered = null;
  gsap.killTweensOf(item);
  gsap.killTweensOf(item.position);
  // It fades away (the crossfade) and the others re-centre.
  const change = () => {
    detach(item);
    applyRoom();
    relayout();
  };
  if (prefersReducedMotion()) change();
  else crossfade(change, 0.24);
  changed();
}

/* ---------- Hover and selection ---------- */

const overlay = document.getElementById('outline') as unknown as SVGSVGElement;
const outlineFill = overlay.querySelector('.outline-fill') as SVGPathElement;
const outlineShade = overlay.querySelector('.outline-shade') as SVGPathElement;
const outlineDash = overlay.querySelector('.outline-dash') as SVGPathElement;
const removeButton = document.getElementById('remove-item') as HTMLButtonElement;

function select(item: Item | null): void {
  selected = item;
  removeButton.hidden = !item;
  if (item) removeButton.setAttribute('aria-label', `Remove ${item.subject.entry.spec.name.toLowerCase()}`);
  stage.invalidate();
}

/** Redraw the dashed outline for whichever ingredient is selected (or just hovered). */
function drawOutline(): void {
  const item = trayDragging || mode !== 'table' ? null : (selected ?? hovered);
  if (!item || item.leaving) {
    overlay.dataset.state = 'off';
    removeButton.hidden = true;
    return;
  }
  const others = staying()
    .filter((other) => other !== item)
    .map((other) => other.subject.group);
  // Props (the butter's paper) are not part of the ingredient's outline.
  const props: Mesh[] = [];
  framed.traverse((object) => {
    if (object instanceof Mesh && isProp(object)) props.push(object);
  });
  const traced = tracer.trace(stage.renderer, stage.scene, stage.camera, item.subject.group, others, [background.mesh, ground.mesh, ...props]);
  overlay.setAttribute('viewBox', `0 0 ${traced.width} ${traced.height}`);
  outlineFill.setAttribute('d', traced.path);
  outlineShade.setAttribute('d', traced.path);
  outlineDash.setAttribute('d', traced.path);
  overlay.dataset.state = item === selected ? 'selected' : 'hover';
  // The remove button sits by the top right of the selected ingredient, inside the card.
  if (item === selected && traced.box) {
    const x = Math.min(0.94, Math.max(0.06, (traced.box.maxX + 10) / traced.width));
    const y = Math.min(0.9, Math.max(0.06, (traced.box.minY + 6) / traced.height));
    removeButton.style.left = `${x * 100}%`;
    removeButton.style.top = `${y * 100}%`;
    removeButton.hidden = false;
  }
}

const raycaster = new Raycaster();
const pointer = new Vector2();
/** Which ingredient is under a point on the page (client coordinates), if any. */
function itemAt(clientX: number, clientY: number): Item | null {
  // A finished dish is one picture: nothing in it is picked. (Nor is anything while the canvas is in the room.)
  if (mode !== 'table' || dealing || room.isOpen) return null;
  const rect = canvas.getBoundingClientRect();
  pointer.set(((clientX - rect.left) / rect.width) * 2 - 1, -(((clientY - rect.top) / rect.height) * 2 - 1));
  raycaster.setFromCamera(pointer, stage.camera);
  const list = staying();
  const hits = raycaster.intersectObjects(
    list.map((item) => item.subject.group),
    true,
  );
  for (const hit of hits) {
    if (hit.object instanceof Mesh && isProp(hit.object)) continue;
    const found = list.find((item) => {
      let node: typeof hit.object | null = hit.object;
      while (node) {
        if (node === item.subject.group) return true;
        node = node.parent;
      }
      return false;
    });
    if (found) return found;
  }
  return null;
}

let pressedAt: { x: number; y: number } | null = null;
canvas.addEventListener('pointermove', (event) => {
  // While a button is held the view is being turned: no hover changes mid-drag.
  if (event.buttons !== 0) return;
  const item = itemAt(event.clientX, event.clientY);
  if (item !== hovered) {
    hovered = item;
    canvas.style.cursor = item ? 'pointer' : '';
    stage.invalidate();
  }
});
canvas.addEventListener('pointerleave', () => {
  if (hovered) {
    hovered = null;
    canvas.style.cursor = '';
    stage.invalidate();
  }
});
canvas.addEventListener('pointerdown', (event) => (pressedAt = { x: event.clientX, y: event.clientY }));
canvas.addEventListener('pointerup', (event) => {
  // A click, not a drag of the view: select what is under it, or clear the selection.
  if (!pressedAt || Math.hypot(event.clientX - pressedAt.x, event.clientY - pressedAt.y) > 5) return;
  select(itemAt(event.clientX, event.clientY));
});
removeButton.addEventListener('click', () => {
  if (selected) removeIngredient(selected.id);
});
// A press anywhere outside the card lets go of the selection too (the user, 2026-11-16). A tile
// already on the table still selects its ingredient: its click comes after this.
document.addEventListener('pointerdown', (event) => {
  if (selected && !card.contains(event.target as Node)) select(null);
});
window.addEventListener('keydown', (event) => {
  if (!selected || room.isOpen) return;
  if (event.key === 'Escape') select(null);
  if (event.key === 'Delete' || event.key === 'Backspace') removeIngredient(selected.id);
});

/* ---------- The controls: tray, Cook, brush, cooking panel ---------- */

const emptyHint = document.getElementById('empty-hint') as HTMLElement;
const trayHint = document.getElementById('tray-hint') as HTMLElement;
/** The line under the tray: the old words fade out quickly, the new ones fade in (no movement). */
function setHint(text: string): void {
  if (trayHint.dataset.text === text) return;
  const first = trayHint.dataset.text === undefined;
  trayHint.dataset.text = text;
  gsap.killTweensOf(trayHint);
  if (first) return void (trayHint.textContent = text);
  gsap
    .timeline()
    .to(trayHint, { opacity: 0, duration: 0.09, ease: EASE.fade })
    .call(() => (trayHint.textContent = text))
    .to(trayHint, { opacity: 1, duration: 0.18, ease: EASE.fade });
}

/** The preview's test tools (the ingredient search and the test sheet): only with ?test=1. */
/** Shot mode (R8, ?shot=1): no side panel and no tray; the dish fills the frame, its title and caption as plain text under it. */
const SHOT = new URLSearchParams(location.search.length > 1 ? location.search.slice(1) : location.hash.replace(/^#\??/, '')).get('shot') === '1';
if (SHOT) document.body.classList.add('shot');
const shotWords = document.createElement('div');
shotWords.className = 'shot-words';
shotWords.id = 'shot-words';
const shotTitle = document.createElement('p');
shotTitle.className = 'shot-title';
const shotCaption = document.createElement('p');
shotCaption.className = 'shot-caption';
shotWords.append(shotTitle, shotCaption);
document.querySelector('.kitchen-main')?.append(shotWords);
const TEST_TOOLS = new URLSearchParams(location.search.length > 1 ? location.search.slice(1) : location.hash.replace(/^#\??/, '')).get('test') === '1';
/** The Blender food assets (on by default; ?assets=0 turns them off); variant=N makes every piece use that variant, for the render checks. */
const ASSET_LINK = new URLSearchParams(location.search.length > 1 ? location.search.slice(1) : location.hash.replace(/^#\??/, ''));
if (ASSET_LINK.has('assets')) setFoodAssets(ASSET_LINK.get('assets') === '1', Number(ASSET_LINK.get('variant')) || undefined);
// (hero=<id> cooks that hero whenever the table can be one, for the render checks.)
if (ASSET_LINK.has('hero')) setForcedHero(ASSET_LINK.get('hero') ?? undefined);
const tray = mountTray(document.getElementById('tray') as HTMLElement, {
  testTools: TEST_TOOLS,
  pantry: REGISTRY.filter((entry) => !entry.shelved).map((entry) => ({ id: entry.spec.id, name: entry.spec.name })),
  card,
  canAdd: (id) => !tableIds().includes(id) && tableIds().length < MAX_ITEMS,
  add: addIngredient,
  isUsed: (id) => tableIds().includes(id),
  onDragState: (dragging) => {
    trayDragging = dragging;
    stage.invalidate();
  },
  onPress: (held) => (trayHeld = held),
  onUsedClick: (id) => select(staying().find((item) => item.id === id) ?? null),
  // The tiles showing and the next Shuffle's deal, both made ready ahead (R8: a Shuffle built its
  // new table ingredients on the click and compiled them on the first frame, the lag).
  onDeal: (showing, upcoming) => keepReady([...showing, ...upcoming]),
  tableIds,
  beforeShuffle: () => remember(),
  onTestCheck: (check) => loadTest(check.table, check.wild < 0 ? {} : { course: check.course, taste: check.taste, wild: check.wild }, check.wild < 0 ? undefined : 0),
});

/**
 * A test check (R7): this table and these controls, then Cook (with `attempt` as the Cook press it
 * stands for). One step for Undo.
 */
function loadTest(table: string[], choices: Partial<CookChoices>, attempt?: number): void {
  if (mode !== 'table' || cooking) return;
  remember();
  restoring = true;
  replaceTable(table.filter((id) => REGISTRY.some((entry) => entry.spec.id === id)).slice(0, MAX_ITEMS));
  restoring = false;
  cookPanel.setChoices(choices);
  if (attempt !== undefined) window.setTimeout(() => cook(cookPanel.choices(), attempt), 900);
}

/** Undo and the test checks: the table's ingredients are swapped for others in one short fade. */
function replaceTable(nextIds: string[]): void {
  if (mode !== 'table' || cooking) return;
  select(null);
  hovered = null;
  // (Those that stay are the very same ones.)
  const old = staying();
  const known = nextIds.map((id) => old.find((item) => item.id === id) ?? ready.get(id));
  for (const item of old) {
    gsap.killTweensOf(item);
    gsap.killTweensOf(item.position);
  }
  for (const id of nextIds) {
    ready.delete(id);
    askedFor.set(id, ++asked);
  }
  const deal = ++dealt;
  // One short fade swaps them (the owner's preferred Shuffle, restored in R7).
  const swap = (incoming: Item[]) => {
    dealing = false;
    laying = [];
    for (const item of old) item.leaving = !incoming.includes(item);
    const change = () => {
      for (const item of items.filter((one) => one.leaving)) detach(item);
      for (const item of incoming) {
        if (items.includes(item)) items.splice(items.indexOf(item), 1);
        else framed.add(item.subject.group);
        items.push(item);
        item.leaving = false;
        item.pop = 1;
      }
      arrange(staying());
      for (const item of incoming) item.position.copy(item.target);
      applyRoom();
      relayout(false);
    };
    if (prefersReducedMotion() || room.isOpen) change();
    else crossfade(change, 0.24);
    changed();
  };
  const here = known.filter((item): item is Item => !!item);
  if (here.length === nextIds.length) return swap(here);
  // (One is still to be made: the picture changes once they are all there, the tiles and the words at once.)
  dealing = true;
  laying = nextIds;
  changed();
  arriving = Promise.all(nextIds.map((id, i) => known[i] ?? fetchItem(id).catch((error) => (console.error('Could not make', id, error), null)))).then((all) => {
    const made = all.filter((item): item is Item => !!item);
    // (Dealt again meanwhile, or one of them taken back: those are not wanted any more.)
    const wants = (item: Item) => deal === dealt && laying.includes(item.id);
    for (const item of made) if (!wants(item) && !items.includes(item)) item.subject.dispose();
    if (deal === dealt) swap(made.filter(wants));
    prepareNext();
  });
}

/* ---------- Undo (R4): the table's last actions, one step at a time ---------- */

interface Snapshot {
  table: string[];
  tiles: string[];
  /** Only for a step that changed them too (Surprise me). */
  choices?: CookChoices;
}
const history: Snapshot[] = [];
const undoButton = document.getElementById('btn-undo') as HTMLButtonElement;
/** True while Undo puts a table back (that is not a new step to undo). */
let restoring = false;

/** Keep the table and tray as they are now, before an action changes them (a drop, a removal, a shuffle, a reset). */
function remember(choices?: CookChoices): void {
  if (restoring || mode !== 'table') return;
  history.push({ table: tableIds(), tiles: tray.ids(), choices });
  if (history.length > 40) history.shift();
  syncUndo();
}

function syncUndo(): void {
  undoButton.disabled = history.length === 0 || mode !== 'table' || cooking;
}

function undo(): void {
  if (mode !== 'table' || cooking || room.isOpen) return;
  const last = history.pop();
  if (!last) return syncUndo();
  restoring = true;
  const tilesNow = tray.ids();
  if (last.tiles.join() !== tilesNow.join()) tray.setTiles(last.tiles);
  const tableNow = tableIds();
  if (last.table.join() !== tableNow.join()) {
    const added = tableNow.filter((id) => !last.table.includes(id));
    const back = last.table.filter((id) => !tableNow.includes(id));
    // One drop undone: just that one leaves; one removal undone: it comes back. Else the whole table.
    if (back.length === 0 && added.length === 1 && last.table.every((id) => tableNow.includes(id))) removeIngredient(added[0]);
    else if (added.length === 0 && back.length === 1) addIngredient(back[0]);
    else replaceTable(last.table);
  }
  if (last.choices) cookPanel.setChoices(last.choices);
  restoring = false;
  syncUndo();
}
undoButton.addEventListener('click', undo);
window.addEventListener('keydown', (event) => {
  if ((event.metaKey || event.ctrlKey) && !event.shiftKey && event.key.toLowerCase() === 'z') {
    event.preventDefault();
    undo();
  }
});

const cookPanel = mountCookPanel(document.getElementById('cook-panel') as HTMLElement, {
  onCook: (choices) => cook(choices),
  onSurprise: surprise,
  onSheet: (open) => {
    sheet = open;
    stage.invalidate();
  },
});

/**
 * Surprise me (the user, 2026-12-23): two or three new ingredients on the table, a new list and new
 * choices, as one step for Undo. The ingredients come from the tray's next deal, which is made ready
 * in the background, so the press never waits. (Shuffle still changes only the list, so you can look
 * for something to go with what is already on the table.)
 */
function surprise(): void {
  if (mode !== 'table' || cooking) return;
  const now = cookPanel.choices();
  remember(now);
  restoring = true;
  const deal = tray.upcoming();
  const table = deal.slice(0, Math.random() < 0.55 ? 2 : 3);
  // The table's own tiles sit anywhere in the row, not always first.
  tray.setTiles([...deal].sort(() => Math.random() - 0.5));
  replaceTable(table);
  cookPanel.setChoices(randomChoices(now));
  restoring = false;
  syncUndo();
}

/** Reset (the fix list, P3.5): the choices go back to their defaults and the table is cleared. */
function clearTable(): void {
  if (mode !== 'table' || cooking) return;
  // Everything leaves together in one short fade (removing them one by one ran three crossfades
  // and three re-zooms back to back: a slow "shatter" that held the page for seconds, the P0 list).
  const leaving = staying();
  if (laying.length || leaving.length) remember();
  laying = [];
  dealing = false;
  dealt++;
  if (leaving.length) {
    select(null);
    hovered = null;
    for (const item of leaving) {
      item.leaving = true;
      gsap.killTweensOf(item);
      gsap.killTweensOf(item.position);
    }
    const change = () => {
      for (const item of leaving) detach(item);
      applyRoom();
      relayout(false);
    };
    if (prefersReducedMotion()) change();
    else crossfade(change, 0.22);
  }
  changed();
  cookPanel.showError('');
}

/** Something on the table changed: update everything that depends on it. */
function changed(): void {
  const count = tableIds().length;
  // No ingredient, nothing to cook (the user, 2026-11-16).
  // Only the table decides it, never the mode: the panel is hidden and untouchable away from the
  // table, and a Cook that greyed out while hidden came back in two steps, a grey pill fading in,
  // then turning dark (the user, 2026-11-16). cook() itself only runs at the table.
  cookPanel.setCanCook(count > 0);
  // (Away from the table the sentence keeps the order that was cooked.)
  if (mode === 'table') cookPanel.setTable(tableIds().map((id) => findIngredient(id)!.spec.name));
  setHint(count === 0 ? 'Tap or drag an ingredient onto the table' : count >= MAX_ITEMS ? 'The table is full' : count === 1 ? 'Tap or drag to add up to two more' : 'Tap or drag to add one more');
  emptyHint.dataset.show = String(count === 0);
  card.dataset.full = String(count >= MAX_ITEMS);
  // (R8, for tests: the table's items on the table element.)
  canvas.dataset.ingredients = (mode === 'table' ? staying() : parked).map((item) => item.id).join(',');
  tray.refresh();
  syncUndo();
}

/*
 * The brush on the card, one button: the painted look on, or off. The painters' menu and its Brush size are
 * gone from here (the user, 2026-12-23: "remove the artist styles, lets keep one...to many things"); the
 * Style Lab keeps its painters.
 */
mountBrush(document.getElementById('bar-root') as HTMLElement, {
  on: () => settings.brush.classic,
  // Off puts every brush setting back as it was.
  set: (on) =>
    crossfade(() => {
      Object.assign(settings.brush, structuredClone(DEFAULTS.brush));
      settings.brush.classic = on;
    }, 0.22),
});

/* ---------- Cooking: from the table to the dish, and back ---------- */

/**
 * Where we are: the table (ingredients, tray, panel), cooking (the transition to the dish is
 * playing), the dish (the result screen), returning (the transition back has begun) or
 * settling (the table is being painted back in). The page shows and hides its parts from this (`data-mode` on
 * the body, kitchen.css).
 */
type Mode = 'table' | 'cooking' | 'dish' | 'returning' | 'settling';
let mode: Mode = 'table';
/** The table's ingredients, set aside while the dish is on the card. */
let parked: Item[] = [];
/** The dish, built ahead in the background like the tray's ingredients. */
let dishItem: Item | null = null;
/** Shot mode only: a tall dish (a sundae, an ice lolly) is backed off until its top is in the picture. */
function fitShot(): void {
  if (!dishItem) return;
  framed.updateMatrixWorld(true);
  const points = outlinePoints(dishItem.subject.group, 400, (mesh) => !isProp(mesh)).map((p) => new Vector3().copy(p));
  if (!points.length) return;
  const from = stage.camera.position.clone().sub(stage.controls.target);
  for (let k = 1; k < 1.6 && from.length() * k < 10.8; k += 0.03) {
    stage.camera.position.copy(stage.controls.target).addScaledVector(from, k);
    stage.controls.update();
    stage.camera.updateMatrixWorld();
    if (Math.max(...points.map((p) => p.clone().project(stage.camera).y)) < 0.97) break;
  }
  stage.invalidate();
}

/** My dishes: what has been kept, in this browser (keep.ts). */
const shelf = new Shelf(() => window.localStorage);
const community = createCommunity(shelf, reaches() ? sharedPlace(() => window.localStorage) : null, () => window.localStorage);
const page = document.getElementById('kitchen-page') as HTMLElement;
const dishesButton = document.getElementById('btn-dishes') as HTMLButtonElement;
/** (Said to a screen reader; the pill's tick says it to everybody else.) */
const keptNote = document.getElementById('kept-note') as HTMLElement;
dishesButton.hidden = !shelf.all().length;
const backButton = document.getElementById('btn-again') as HTMLButtonElement;
/**
 * The dish on the card, and what it was made from: enough to keep it (keep.ts) or to cook the same table
 * differently. `name`: what somebody else called it (Cook this, in Community).
 */
interface Served {
  ids: string[];
  choices: CookChoices;
  attempt: number;
  dish: Dish;
  name?: string;
  /** The next press that gives something else, once it is known (see `findOther`). */
  other?: number;
}
let served: Served | null = null;
const dishScreen = mountDishScreen(document.getElementById('dish-side') as HTMLElement, {
  shelf,
  share: community.share,
  onDifferent: () => cook(served!.choices),
  onSaved: (kept) => {
    // (Its answer came when you had left already.)
    if (mode !== 'dish') return dishesPill(mode === 'table');
    justKept = dishKey(kept);
    flyToPill();
    backToTable();
  },
  onSeeDishes: () => openRoom('mine'),
  onNew: backToTable,
});
const dishText = document.getElementById('dish-text') as HTMLElement;

function setMode(next: Mode): void {
  mode = next;
  document.body.dataset.mode = next;
  changed();
  stage.invalidate();
}

/** A dish kept a moment ago: the table's pill says so once it is there, and My dishes opens at it. */
let justKept = '';
/**
 * The way to My dishes: there only while something is kept. The first time it comes up as the table is back;
 * after every save the bowl on it turns into a tick for a moment.
 */
function dishesPill(kept = false): void {
  const fresh = dishesButton.hidden;
  dishesButton.hidden = !shelf.all().length;
  if (!kept || dishesButton.hidden) return;
  if (fresh && !prefersReducedMotion()) gsap.fromTo(dishesButton, { opacity: 0, scale: 0.92 }, { opacity: 1, scale: 1, duration: 0.32, delay: 0.24, ease: EASE.out, clearProps: 'opacity,transform' });
  window.setTimeout(tickPill, fresh ? 420 : 240);
}
/** The bowl is a tick for a moment. */
function tickPill(): void {
  dishesButton.dataset.kept = '';
  window.setTimeout(() => delete dishesButton.dataset.kept, 2200);
  keptNote.textContent = '';
  window.setTimeout(() => (keptNote.textContent = 'Saved to My dishes'), 100);
}

/** A dish just kept has gone to the pill by itself. */
let flown = false;
/**
 * Where it went: the dish shrinks out of its painting, in a small arc, into the bowl on the pill, which gives
 * a little and ticks (the user, 2026-12-25). The table is painted back in meanwhile.
 */
function flyToPill(): void {
  if (prefersReducedMotion()) return;
  update();
  painter.render(stage.renderer, stage.scene, stage.camera, settings, paintFrame);
  const source = stage.renderer.domElement;
  const from = canvas.getBoundingClientRect();
  if (!from.width || !source.width) return;
  // A round piece of the painting with the dish in the middle of it.
  const size = Math.min(from.width, from.height) * 0.96;
  const x = from.left + from.width / 2;
  const y = Math.min(from.bottom - size / 2, from.top + (1 - paintFrame.objectUv.y) * from.height);
  const dots = source.width / from.width;
  const picture = document.createElement('canvas');
  const sharp = Math.min(1, 720 / (size * dots));
  picture.width = picture.height = Math.round(size * dots * sharp);
  picture.getContext('2d')?.drawImage(source, (x - size / 2 - from.left) * dots, (y - size / 2 - from.top) * dots, size * dots, size * dots, 0, 0, picture.width, picture.height);
  picture.style.width = picture.style.height = `${size}px`;
  const flight = document.createElement('div');
  const climb = document.createElement('div');
  flight.className = 'kept-flight';
  flight.setAttribute('aria-hidden', 'true');
  climb.append(picture);
  flight.append(climb);
  page.append(flight);

  flown = true;
  document.body.dataset.keeping = '';
  const fresh = dishesButton.hidden;
  dishesButton.hidden = false;
  const bowl = (dishesButton.querySelector('.my-dishes-icon') as HTMLElement).getBoundingClientRect();
  const home = page.getBoundingClientRect();
  const [x0, y0] = [x - size / 2 - home.left, y - size / 2 - home.top];
  const [x1, y1] = [bowl.left + bowl.width / 2 - size / 2 - home.left, bowl.top + bowl.height / 2 - size / 2 - home.top];
  // The browser's own animations, not GSAP: they keep running smoothly while the table is painted.
  const ms = 620;
  const settle = 'cubic-bezier(0.32, 0.72, 0, 1)';
  const glide = 'cubic-bezier(0.45, 0, 0.25, 1)';
  // (Across and up each at a pace of their own: that is what bends the way.)
  flight.animate([{ transform: `translateX(${x0}px)` }, { transform: `translateX(${x1}px)` }], { duration: ms, easing: glide, fill: 'both' });
  climb.animate([{ transform: `translateY(${y0}px)` }, { transform: `translateY(${y1}px)` }], { duration: ms, easing: settle, fill: 'both' });
  picture.animate([{ transform: 'scale(1)' }, { transform: `scale(${bowl.width / size})` }], { duration: ms, easing: glide, fill: 'both' });
  picture.animate([{ opacity: 1 }, { opacity: 1, offset: 0.82 }, { opacity: 0 }], { duration: ms, fill: 'both' });
  if (fresh) dishesButton.animate([{ opacity: 0, transform: 'scale(0.92)' }, { opacity: 1, transform: 'none' }], { duration: 240, delay: 140, easing: 'cubic-bezier(0.23, 1, 0.32, 1)', fill: 'backwards' });
  dishesButton.animate([{ transform: 'none' }, { transform: 'scale(1.06)', offset: 0.3 }, { transform: 'none' }], { duration: 340, delay: ms - 90, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
  window.setTimeout(tickPill, ms - 90);
  window.setTimeout(() => flight.remove(), ms + 60);
}

/** The words that go with the picture: the dish's own, under it, or the table's. */
function setWords(next: Served | null): void {
  served = next;
  if (next) {
    const { dish, ids, choices, attempt, name } = next;
    void findOther(next);
    const title = dishName(dish.title);
    dishScreen.show({ name: name ?? title, title, description: dish.description, room: dish.entry.room ?? '', table: ids, choices, attempt });
    // (Now that its words are there: a long name takes two lines, and the painting makes room for it.)
    placeDish(Math.max(wordsHigh(), dishSide.offsetHeight));
    dishScreen.settle();
  }
  // (R8, for tests: the result's title and caption as attributes, and as plain text in shot mode.)
  for (const el of [dishText, shotWords]) {
    if (next) Object.assign(el.dataset, { title: next.dish.title, caption: next.dish.description });
    else (delete el.dataset.title, delete el.dataset.caption);
  }
  shotTitle.textContent = next ? next.dish.title : '';
  shotCaption.textContent = next ? next.dish.description : '';
  // (They come in and go in CSS, by these two: data-words and data-mode.)
  document.body.dataset.words = next ? 'dish' : 'forage';
}

/** The words on the page leave at once (Cook, Back): "should go the moment it is clicked" (the user, 2026-11-16). */
function hideWords(): void {
  dishScreen.hide();
  document.body.dataset.words = 'none';
}

/** Where something sits on the page before any moving or growing. */
function restingRect(element: HTMLElement): { left: number; top: number; width: number; height: number } {
  let left = 0;
  let top = 0;
  for (let node: HTMLElement | null = element; node; node = node.offsetParent as HTMLElement | null) {
    left += node.offsetLeft;
    top += node.offsetTop;
  }
  return { left, top, width: element.offsetWidth, height: element.offsetHeight };
}

/**
 * How high the dish's words are under the painting, before they are known: a name on one line, two lines of
 * what it is, the buttons and the switch, at the sizes kitchen.css gives them in this window.
 */
function wordsHigh(): number {
  const at = (least: number, share: number, most: number) => Math.max(least, Math.min(most, window.innerHeight * share));
  return at(29, 0.04, 46) * 1.2 + 8 + at(14.5, 0.0167, 18) * 2.92 + at(18, 0.027, 30) + at(44, 0.049, 54);
}
const WORDS_GAP = 26;
const dishSide = document.getElementById('dish-side') as HTMLElement;
/**
 * Centre stage (the user, 2026-12-24): the painting glides to the middle of the page and up, a touch
 * smaller or larger so that its words fit under it, the whole group in the middle of the window. Where the
 * order sits under the card (a phone, a tablet held upright) the painting stays exactly where it is and
 * only what is under it changes. The numbers go to CSS, which does the moving (kitchen.css).
 */
const besideOrder = window.matchMedia('(min-width: 900px) and (min-height: 520.02px)');
function placeDish(words = wordsHigh()): void {
  const rest = restingRect(card);
  const high = window.innerHeight;
  let [x, y, scale] = [0, 0, 1];
  if (besideOrder.matches) {
    const air = Math.max(40, high * 0.053);
    const height = Math.max(200, Math.min(high - air - WORDS_GAP - words - air * 1.15, rest.height * 1.06));
    scale = height / rest.height;
    x = page.clientWidth / 2 - (rest.left + rest.width / 2);
    y = Math.max(air, (high - height - WORDS_GAP - words) / 2) - rest.top;
  }
  const set = (name: string, value: string) => document.body.style.setProperty(name, value);
  set('--dish-x', `${x}px`);
  set('--dish-y', `${y}px`);
  set('--dish-scale', String(scale));
  set('--dish-words', `${rest.top + y + rest.height * scale + (besideOrder.matches ? WORDS_GAP : 0)}px`);
}
window.addEventListener('resize', () => {
  if (mode !== 'cooking' && mode !== 'dish') return;
  placeDish(served ? dishSide.offsetHeight : undefined);
  dishScreen.settle();
});

/** Put a different set of things on the card at once (no animation of its own). */
function swapStage(next: Item[]): void {
  for (const item of items) framed.remove(item.subject.group);
  items.splice(0, items.length, ...next);
  for (const item of next) {
    framed.add(item.subject.group);
    askedFor.set(item.id, ++asked);
    item.pop = 1;
    item.leaving = false;
  }
  applyRoom();
  relayout(false);
  for (const item of next) item.position.copy(item.target);
}

/**
 * The painted transition, the same one New ingredient plays in the Style Lab (the user,
 * 2026-11-16): the picture is smudged away by brush strokes, then the next one is painted in.
 * Halfway (as the reveal begins) what is on the card is swapped; the slow turn never stops.
 */
function playSwap(next: Item[] | (() => Item[] | null), atSwap: () => void, done: () => void, nearlyDone?: () => void, pace = 1): void {
  select(null);
  hovered = null;
  // (R10: a dish still being built is asked for when the reveal is due; until then it is null.)
  const ask = typeof next === 'function' ? next : () => next;
  if (prefersReducedMotion()) {
    // Reduced motion: the fade waits for the dish, then swaps as before.
    const wait = () => {
      const ready = ask();
      if (!ready) return void window.setTimeout(wait, 50);
      crossfade(() => swapStage(ready), 0.3);
      atSwap();
      nearlyDone?.();
      done();
    };
    return wait();
  }
  update();
  // The painted dry-brush strokes, brush on or off, exactly as on main (R8: R7's feather burn with
  // the brush off is undone, the owner wants the painted transition).
  transition.setStyle(0);
  transition.begin(stage.renderer, painter.strokeCell(settings), settings.brush.type === 'round' ? 1 : 0, paintFrame.objectUv);
  let swapped = false;
  let told = false;
  let painted: 'from' | 'to' | null = null;
  const tell = () => {
    if (told) return;
    told = true;
    nearlyDone?.();
  };
  /** Swap now if the next things are ready; false while they are still being made. */
  const swap = (): boolean => {
    const ready = ask();
    if (!ready) return false;
    swapped = true;
    swapStage(ready);
    atSwap();
    return true;
  };
  stage.takeOver((real) => {
    const delta = real * pace;
    // R10: the reveal waits for a dish still being built: the strokes hold where they are, covering
    // the card, and carry on exactly as before once it is ready.
    // (Held, nothing is painted: the last frame of strokes stays on the card, and the page has the
    // time to finish the dish.)
    // (R12: the held strokes of R10 Group 3 are gone, the user's decision: held, the strokes stay still, as on main.)
    if (!swapped && transition.progress >= REVEAL_STARTS && !swap()) return;
    if (transition.progress >= NEARLY_PAINTED) tell();
    // Each still is painted once, and again only if the view turned (R7: strokes repainted every
    // frame of the transition were the slow part of a cook).
    const side = swapped ? 'to' : 'from';
    if (painted !== side || stage.cameraMoved) {
      update();
      painter.render(stage.renderer, stage.scene, stage.camera, settings, paintFrame, swapped ? transition.stillTo : transition.stillFrom);
      painted = side;
    }
    transition.setCentre(swapped ? 'to' : 'from', paintFrame.objectUv);
    // (R10: before the swap a frame never steps past the reveal's start: a frame that did showed the
    // first reveal strokes with nothing painted under them yet, black dabs, and a held reveal kept them.)
    if (transition.step(stage.renderer, swapped ? delta : Math.min(delta, transition.secondsUntil(REVEAL_STARTS)))) {
      if (!swapped && !swap()) return;
      tell();
      stage.release();
      done();
    }
  });
}

/** How far through the painting the dish counts as nearly painted in (0 to 1). */
const NEARLY_PAINTED = 0.85;

/**
 * Cook (the composable dishes spec, step 7): the ingredients on the table and the cooking choices
 * become one plated dish (`pickDish`), built by the composer with real physics, then painted in.
 * Cooking the same table again gives another plating (each press is a new attempt, counted across visits); the last
 * few dishes are kept, so Back and Cook again with the same seed are instant.
 *
 * With a dish on the card already it cooks the same table differently: from one dish straight to the next.
 */
const cookAttempts = new CookAttempts(() => window.localStorage);
/** The attempt the next Cook of this table is, the same for the dish built ahead and the press itself. (With the assets off, as ever: counted on this page only, from 0.) */
const nextAttempt = (key: string): number => (foodAssetsOn() ? cookAttempts.next(key) : cookAttempts.held(key));
/** A table and its choices, whatever order they were picked in. */
const orderKey = (ids: string[], choices: CookChoices): string => [...ids].sort().join('+') + `|${choices.course}|${choices.taste}|${choices.wild}`;
/**
 * Cook it differently, from a dish: the next press that gives something else, looked up as soon as the dish
 * is served. (About one time in fifteen the next plating has the same name; the one after never has.)
 */
async function findOther(now: Served): Promise<void> {
  let attempt = nextAttempt(orderKey(now.ids, now.choices));
  for (let tries = 0; tries < 4 && (await titleOf({ ids: now.ids, choices: now.choices, attempt })) === now.dish.title; tries++) attempt = (attempt + 1) % ATTEMPTS_ROUND;
  now.other = attempt;
}
const cooked = new Map<number, { dish: Dish; item: Item }>();
let cooking = false;

function cook(choices: CookChoices, fixedAttempt?: number, name?: string): void {
  const before = mode === 'dish' && served && dishItem ? { served, item: dishItem } : null;
  if ((mode !== 'table' && !before) || cooking) return;
  // (One of them is still on its way: as soon as it lies there.)
  if (!before && laying.length) {
    cookPanel.setBusy(true);
    return void arriving.then(() => {
      cookPanel.setBusy(false);
      cook(choices, fixedAttempt, name);
    });
  }
  if (!before && !staying().length) return;
  const ids = before ? before.served.ids : staying().map((entry) => entry.id);
  const key = orderKey(ids, choices);
  // (A test link's seed is the Cook press it stands for: 0 the first, 1 the second, and so on.)
  // (Its own count is kept on this page only: nothing of a test link is saved.)
  const attempt = fixedAttempt ?? before?.served.other ?? nextAttempt(key);
  if (fixedAttempt !== undefined || !foodAssetsOn()) cookAttempts.hold(key, attempt + 1);
  else cookAttempts.cooked(key, attempt);
  const seed = cookSeed(ids, choices, attempt);
  cooking = true;
  cookPanel.setBusy(true);
  cookPanel.showError('');
  // R10 (the Cook lag): the painted transition starts at once, in this click, as on main, and the
  // dish is built while it plays (in slices, never freezing the page); the reveal waits for it.
  if (!before) parked = staying();
  hideWords();
  placeDish();
  setMode('cooking');
  let made: { dish: Dish; item: Item } | null = cooked.get(seed) ?? null;
  let failed = false;
  // (Already on its way, built ahead at idle: it is finished now at full speed.)
  const ahead = building && building.seed === seed ? building : null;
  if (ahead) ahead.urgent = true;
  else cancelAhead();
  if (!made)
    (ahead ? ahead.made : makeDish(ids, choices, seed, attempt, { urgent: true, cancelled: false })).then(
      (dish) => (made = dish),
      (error) => {
        // Never a silent click (the fix list, P3.1): if plating fails, the table is painted back in
        // and Cook is freed and says so.
        console.error('Cook failed', { ids, choices, seed }, error);
        failed = true;
      },
    );
  // The name, the description and the buttons wait until the dish is almost painted in and
  // clearly visible (the user, 2026-11-16), not the moment the reveal starts.
  let words: Served | null = null;
  playSwap(
    () => {
      if (failed) return before ? [before.item] : parked;
      if (!made) return null;
      dishItem = made.item;
      words = { ids, choices, attempt, dish: made.dish, name };
      return [made.item];
    },
    // (R8: the dish is always shown from the normal dish angle, whatever the table was turned to.)
    () => {
      if (!words) return;
      stage.resetView();
      // Shot mode (R8): closer in, so the dish fills the frame.
      if (SHOT) {
        stage.camera.position.sub(stage.controls.target).multiplyScalar(0.68).add(stage.controls.target);
        stage.controls.update();
        stage.invalidate();
      }
    },
    () => {
      cooking = false;
      cookPanel.setBusy(false);
      if (words) {
        if (SHOT) fitShot();
        return setMode('dish');
      }
      if (before) {
        setMode('dish');
        return dishScreen.say('That one did not come together. Try again.');
      }
      parked = [];
      setMode('table');
      cookPanel.showError('That dish did not come together. Try Cook again.');
    },
    () => {
      if (words || before) return setWords(words ?? before!.served);
      setWords(null);
      setMode('settling');
    },
  );
}

/**
 * The next dish, built ahead (R10, item h): once the table and the choices have stayed the same for a
 * moment, the dish the next Cook press would make is built in idle moments, a slice at a time, into
 * `cooked`, so Cook only has the painted transition to play. Any change to the table or the choices
 * lets it go.
 */
type AheadJob = { seed: number; key: string; urgent: boolean; cancelled: boolean; made: Promise<{ dish: Dish; item: Item }> };
let building = null as AheadJob | null;
let settledKey = '';
let settledSince = 0;
function cancelAhead(): void {
  if (building && !building.urgent) building.cancelled = true;
  building = null;
}
window.setInterval(() => {
  // (Measurements can turn it off, to time a cold Cook: window.forageNoAhead = true.)
  if (cooking || laying.length || room.isOpen || (window as { forageNoAhead?: boolean }).forageNoAhead) return;
  // (On a dish: the one Cook it differently would make.)
  const ids = mode === 'table' ? staying().map((entry) => entry.id) : mode === 'dish' && served ? served.ids : [];
  const choices = mode === 'dish' && served ? served.choices : cookPanel.choices();
  if (!ids.length) return;
  const key = orderKey(ids, choices);
  const now = performance.now();
  if (key !== settledKey) {
    settledKey = key;
    settledSince = now;
    if (building && building.key !== key) cancelAhead();
    return;
  }
  // Settled for a moment, and the tray's own ingredients made first.
  if (now - settledSince < 1500 || building || (mode === 'table' && queue.length) || preparing) return;
  const attempt = mode === 'dish' && served ? served.other : nextAttempt(key);
  if (attempt === undefined) return;
  const seed = cookSeed(ids, choices, attempt);
  // (Nothing left to do for the table: the room gets ready.)
  if (cooked.has(seed)) return room.warm();
  const flags = { urgent: false, cancelled: false };
  const job: AheadJob = Object.assign(flags, { seed, key, made: makeDish(ids, choices, seed, attempt, flags) });
  building = job;
  const settle = () => {
    if (building === job) building = null;
  };
  job.made.then(settle, settle);
}, 500);

/** Wait for the next frame's chance to paint (a task of its own, so the transition keeps playing). */
const pause = (() => {
  const channel = new MessageChannel();
  const waiting: (() => void)[] = [];
  channel.port1.onmessage = () => waiting.shift()?.();
  return () =>
    new Promise<void>((resolve) => {
      waiting.push(resolve);
      channel.port2.postMessage(0);
    });
})();

/** How long the graphics chip is given to finish compiling a dish's paint (ms, see makeDish). */
const COMPILE_GRACE_MS = 1000;

/**
 * Build a dish in slices (R10): planned, its pieces built and settled a slice at a time (the
 * composer's steps), then put together and its paint compiled for the hidden image the scene is
 * painted into, without blocking the page, so its first frame on the card has nothing to wait for.
 */
async function makeDish(ids: string[], choices: CookChoices, seed: number, attempt: number, job: { urgent: boolean; cancelled: boolean }): Promise<{ dish: Dish; item: Item }> {
  // A slice at a time: at full speed for a Cook (a task each, so the transition keeps playing), or
  // only in idle moments when built ahead.
  // (Built ahead: as much as the idle moment allows, or a short slice when it waited too long.)
  const next = async (): Promise<number> => {
    if (job.urgent) return (await pause(), SLICE_MS);
    // (Not while a tile is in the hand: a slice would hold the picture that follows it.)
    while (trayHeld && !job.urgent && !job.cancelled) await new Promise((resolve) => window.setTimeout(resolve, 80));
    if (typeof window.requestIdleCallback !== 'function') return (await new Promise((resolve) => window.setTimeout(resolve, 60)), SLICE_MS);
    const idle = await new Promise<IdleDeadline>((resolve) => window.requestIdleCallback(resolve, { timeout: 600 }));
    return idle.didTimeout ? 24 : Math.max(SLICE_MS, idle.timeRemaining() - 2);
  };
  const stop = () => {
    if (job.cancelled) throw new Error('cancelled');
  };
  const { dish, made: item } = await plateDish(ids, choices, attempt, (plated) => makeItemFrom(plated.entry), { next, stop }, 'kitchen');
  await next();
  if (job.cancelled) {
    item.subject.dispose();
    stop();
  }
  const before = stage.renderer.getRenderTarget();
  stage.renderer.setRenderTarget(painter.underpainting);
  const compiling = stage.renderer.compileAsync(item.subject.group, stage.camera, stage.scene);
  stage.renderer.setRenderTarget(before);
  await inTime(compiling.catch(() => undefined));
  // Without parallel compiling (KHR_parallel_shader_compile), the first frame that draws a new paint
  // waits for it to finish: the compile is sent off now, and the graphics chip is given a few quiet
  // frames to finish it while the strokes cover the card, so the dish's first frame does not wait.
  if (!stage.renderer.extensions.has('KHR_parallel_shader_compile')) {
    stage.renderer.getContext().flush();
    await new Promise((resolve) => window.setTimeout(resolve, COMPILE_GRACE_MS));
  }
  if (job.cancelled) {
    item.subject.dispose();
    stop();
  }
  const made = { dish, item };
  cooked.set(seed, made);
  // Keep a few: older ones are let go.
  if (cooked.size > 4) {
    const [oldest] = cooked.keys();
    const old = cooked.get(oldest)!;
    if (old.item !== dishItem) old.item.subject.dispose();
    cooked.delete(oldest);
  }
  return made;
}

/** Back to the table, with the same ingredients as before. */
function backToTable(): void {
  if (mode !== 'dish') return;
  hideWords();
  setMode('returning');
  // The card moves home at once (CSS, returning); "Forage", the tray, the brush and the panel come
  // in together once the table is nearly painted in, like the dish's words.
  playSwap(
    parked,
    () => undefined,
    () => {
      parked = [];
      setMode('table');
    },
    () => {
      setWords(null);
      setMode('settling');
      // (A dish that flew there has said so itself; its line stays, with the rest of the table.)
      if (!flown) dishesPill(!!justKept);
      flown = false;
      delete document.body.dataset.keeping;
    },
    HOME_PACE,
  );
}
backButton.addEventListener('click', backToTable);

/* ---------- The endless room: My dishes and Community (room/room.ts) ---------- */

/** The card as the room needs to know it: where it is, and how the dish on it is seen. */
function cardView(): CardView {
  const { left, top, width, height } = card.getBoundingClientRect();
  // From the table there is no dish yet: yours comes up about where the ingredients lie.
  if (mode !== 'dish' || !dishItem) return { left, top, width, height, x: left + width / 2, y: top + height * 0.66, half: width * 0.32, polar: (75 * Math.PI) / 180, yaw: 0 };
  const foot = new Vector3(0, groundY, 0);
  const from = stage.camera.position.clone().sub(foot);
  const at = foot.clone().project(stage.camera);
  const lens = height / 2 / Math.tan((stage.camera.fov * Math.PI) / 360);
  return {
    left,
    top,
    width,
    height,
    x: left + ((at.x + 1) / 2) * width,
    y: top + ((1 - at.y) / 2) * height,
    half: (dishItem.half.x * view.scale * lens) / from.length(),
    polar: Math.acos(from.y / from.length()),
    yaw: Math.atan2(from.x, from.z) - cameraAzimuth(stage.homeCamera),
  };
}

/** The table and the card's size the still was painted of. */
let stillOf = '';
const stillKey = () => `${mode} ${items.map((item) => item.id).join()} ${card.clientWidth} ${card.clientHeight}`;
/** The painting as it is now, on the layer over the card: it stands in while the canvas is away. */
function leaveStill(): void {
  stillOf = stillKey();
  update();
  painter.moving = false;
  painter.render(stage.renderer, stage.scene, stage.camera, settings, paintFrame);
  const source = stage.renderer.domElement;
  crossfadeLayer.width = source.width;
  crossfadeLayer.height = source.height;
  crossfadeLayer.getContext('2d')?.drawImage(source, 0, 0);
  gsap.killTweensOf(crossfadeLayer);
  gsap.set(crossfadeLayer, { opacity: 1 });
}

/**
 * Back at the table, out of sight (the room covers the page): as it was, or with the ingredients of a dish
 * somebody wants to cook. Each one that is not ready is made in a moment of its own.
 */
async function setTable(dish: RoomDish | null): Promise<void> {
  const next: Item[] = [];
  if (dish) {
    const here = mode === 'table' ? staying() : parked;
    for (const id of dish.table) {
      const have = here.find((item) => item.id === id) ?? ready.get(id);
      if (have) {
        next.push(have);
        continue;
      }
      const item = await fetchItem(id);
      if (item) next.push(item);
    }
    laying = [];
    dealing = false;
    dealt++;
  }
  // (No sliding or fading behind the room's back: the card is simply there again.)
  document.body.classList.add('at-once');
  if (mode === 'dish') {
    swapStage(parked);
    parked = [];
    dishScreen.hide();
    setWords(null);
    setMode('table');
    stage.resetView();
  }
  if (dish) {
    remember(cookPanel.choices());
    select(null);
    hovered = null;
    for (const item of staying()) if (!next.includes(item)) detach(item);
    for (const item of next) ready.delete(item.id);
    swapStage(next);
    cookPanel.setChoices(dish.choices);
    changed();
  }
  void card.offsetWidth;
  window.setTimeout(() => document.body.classList.remove('at-once'), 60);
}

const room = createRoom({
  renderer: stage.renderer,
  canvas,
  look,
  painter,
  light: stage.keyLight,
  shelf,
  community,
  brush: () => settings.brush,
  busy: () => mode !== 'table' || cooking || trayDragging || trayHeld || preparing || !!building,
  card: cardView,
  lend: () => {
    select(null);
    hovered = null;
    canvas.style.cursor = '';
    cancelAhead();
    overlay.dataset.state = 'off';
    leaveStill();
    stage.lend();
    page.inert = true;
  },
  setTable,
  stale: () => stillOf !== stillKey(),
  still: () => {
    stage.scene.add(stage.keyLight, stage.keyLight.target);
    stage.fit();
    leaveStill();
  },
  takeBack: (dish) => {
    stage.scene.add(stage.keyLight, stage.keyLight.target);
    crossfadeLayer.before(canvas);
    stage.takeBack();
    update();
    draw();
    gsap.to(crossfadeLayer, { opacity: 0, duration: 0.2, ease: EASE.fade });
    page.inert = false;
    // (All of them removed: the way in is gone too.)
    dishesPill();
    (dishesButton.hidden ? (tray.element.querySelector('button.tile') as HTMLElement | null) : dishesButton)?.focus({ preventScroll: true });
    // Somebody's dish, to be cooked here: a moment to see what is in it, then Cook is pressed.
    if (dish) window.setTimeout(() => cook(dish.choices, dish.attempt, dish.name), prefersReducedMotion() ? 80 : 420);
  },
});

/** My dishes from the table or from a dish just kept: that one is what you come in beside. */
function openRoom(which: RoomMode, options: { fromCard?: boolean; pushed?: boolean } = {}): void {
  if ((mode !== 'table' && mode !== 'dish') || cooking || room.isOpen) return;
  const at = mode === 'dish' && served ? { table: served.ids, choices: served.choices, attempt: served.attempt } : null;
  if (at && dishItem) room.adopt(at, dishItem.subject, served!.dish);
  room.open(which, { at: at ? dishKey(at) : justKept || undefined, ...options });
  justKept = '';
}
dishesButton.addEventListener('click', () => openRoom('mine'));

// Build the dish ahead, once the page has settled, and get the transition's own paint ready.
window.setTimeout(function warm() {
  // (Not while the canvas is in the room: it draws over the picture.)
  if (room.isOpen) return void window.setTimeout(warm, 1000);
  transition.warmUp(stage.renderer);
  stage.invalidate();
}, 2500);

/* ---------- Each frame ---------- */

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const projected = new Vector3();
const projectedTop = new Vector3();
const projectedLight = new Vector3();
const view3 = new Vector3();
const half3 = new Vector3();

function update(): void {
  // Place the layer and everything in it.
  framed.rotation.set(0, cameraAzimuth(stage.homeCamera), 0);
  framed.scale.setScalar(view.scale);
  framed.position.set(0, groundY, 0);
  for (const item of items) {
    item.subject.update(settings, item.fresh);
    item.fresh = false;
    item.subject.group.position.copy(item.position);
    item.subject.group.scale.setScalar(Math.max(item.pop, 0.001));
  }
  framed.updateMatrixWorld(true);
  ground.setHeight(groundY);

  // The group as a whole: its middle and size (for the room's light pool and the paint pass).
  const list = staying();
  context.groundY = groundY;
  if (list.length === 0) {
    context.objectCentre.set(0, groundY + 0.8, 0);
    context.objectRadius = 1;
    context.contacts = [];
    context.objectColours = FAMILIES['cream-crust'].colours;
  } else {
    context.objectCentre.set(0, 0, 0);
    for (const item of list) {
      item.worldCentre.copy(item.subject.centre).applyMatrix4(item.subject.group.matrixWorld);
      context.objectCentre.add(item.worldCentre);
    }
    context.objectCentre.divideScalar(list.length);
    context.objectRadius = 0;
    for (const item of list) {
      const reach = item.worldCentre.distanceTo(context.objectCentre) + item.subject.radius * view.scale * item.pop;
      context.objectRadius = Math.max(context.objectRadius, reach);
    }
    context.objectRadius = Math.max(context.objectRadius, 0.2);
    // Contact shadows: the floor takes four spots in all, shared out between the ingredients.
    const each = Math.max(1, Math.floor(MAX_CONTACTS / list.length));
    context.contacts = list.flatMap((item) =>
      [...item.subject.contacts]
        .sort((a, b) => b.radius - a.radius)
        .slice(0, each)
        .map(({ centre, radius, soft }) => {
          const spot = centre.clone().applyMatrix4(item.subject.group.matrixWorld);
          // (Below zero: a soft one, see the floor's shader.)
          return new Vector3(spot.x, spot.z, radius * view.scale * item.pop * (soft ? -1 : 1));
        }),
    );
    context.objectColours = list[0].subject.colours(settings);
  }

  // A dish in a tall bowl or glass takes a higher light, so its shadow starts under its foot.
  // (Only while the dish is on the card: the table comes back under its own light as it is swapped
  // in, under the strokes, so its shadows never jump when the return transition ends.)
  const lift = dishItem && items.includes(dishItem) ? dishItem.subject.entry.lightLift ?? 0 : 0;
  const pad = settings.light.direction;
  context.lightDirection.copy(stage.updateLight(lift ? { x: pad.x * (1 - lift * 0.6), y: pad.y + lift * 1.4 } : pad));
  context.cameraPosition.copy(stage.camera.position);
  context.cameraRight.setFromMatrixColumn(stage.camera.matrixWorld, 0);
  context.rimGlints = true;
  context.shadowTint = 1;
  look.update(settings, context);

  // Each ingredient's own highlight spot and shadow settings (see makeItem).
  for (const item of items) {
    const radius = item.subject.radius * view.scale * Math.max(item.pop, 0.001);
    item.worldCentre.copy(item.subject.centre).applyMatrix4(item.subject.group.matrixWorld);
    view3.copy(context.cameraPosition).sub(item.worldCentre).normalize();
    half3.copy(context.lightDirection).add(view3).normalize();
    item.own.anchor.value.copy(item.worldCentre).addScaledVector(half3, radius);
    item.own.rimGlints.value = settings.highlight.rimGlints && item.subject.entry.rimGlints !== false ? 1 : 0;
    item.own.shadowMix.value = (settings.lighting.shadowColour / 100) * (item.subject.entry.shadowTint ?? 1);
    item.own.size.value = radius;
  }

  background.update(settings, context);
  ground.update(settings.scene, context.lightDirection, true);
  stage.keyLight.castShadow = settings.scene.castShadow;
  // The slow turn rests while you point at, pick or drag an ingredient, so the outline holds still.
  const busy = !!hovered || !!selected || trayDragging || sheet;
  // (R8: the slow turn as on main, on the table and the dish, brush on or off.)
  stage.setIdleSpin(settings.scene.idleSpin && !reducedMotion.matches && !busy && list.length > 0 && !still, settings.scene.spinSpeed);

  // Where the group sits on the card and which way the light comes from, for the paint pass.
  const centre = context.objectCentre;
  const radius = context.objectRadius;
  projected.copy(centre).project(stage.camera);
  projectedLight.copy(centre).addScaledVector(context.lightDirection, radius).project(stage.camera);
  paintFrame.lightScreen.set((projectedLight.x - projected.x) * stage.camera.aspect, projectedLight.y - projected.y);
  if (paintFrame.lightScreen.lengthSq() < 1e-6) paintFrame.lightScreen.set(0, 1);
  paintFrame.lightScreen.normalize();
  projectedTop.copy(centre).addScaledVector(stage.camera.up, radius).project(stage.camera);
  paintFrame.objectUv.set(projected.x * 0.5 + 0.5, projected.y * 0.5 + 0.5);
  paintFrame.objectRadius = Math.abs(projectedTop.y - projected.y) * 0.5;
  paintFrame.objectBase = context.objectColours.base;
  // How big the food is on screen (R8): each item's typical piece (a dish's own share of its width,
  // a whole ingredient itself), from world size to screen height at the group's middle.
  const perUnit = context.objectRadius > 0 ? paintFrame.objectRadius / context.objectRadius : 0;
  paintFrame.foodScreen = list.length
    ? list.reduce((sum, item) => sum + 2 * item.subject.radius * view.scale * Math.max(item.pop, 0.001) * (item.subject.entry.pieceShare ?? 1) * perUnit, 0) / list.length
    : 0.1;
  paintFrame.horizonUv = roomHorizonUv(stage.camera, centre, radius, context.groundY);
  paintFrame.pieces = context.contacts.map((spot) => {
    const floor = new Vector3(spot.x, context.groundY, spot.y).project(stage.camera);
    const above = new Vector3(spot.x, context.groundY, spot.y).addScaledVector(stage.camera.up, spot.z).project(stage.camera);
    return new Vector3(floor.x * 0.5 + 0.5, floor.y * 0.5 + 0.5, Math.abs(above.y - floor.y) * 0.5);
  });
}

/** Dev only: how long each frame's paint and outline took (ms), the last 30. */
const perfLog: { paint: number; outline: number; classic: boolean }[] = [];
/** Anything moving this frame: the view, a tween, a drag, a transition (the strokes paint rougher). */
function moving(): boolean {
  return stage.moving || mode === 'cooking' || mode === 'returning' || items.some((item) => gsap.isTweening(item) || gsap.isTweening(item.position)) || gsap.isTweening(view);
}

/** The card has its first picture (kitchen.css fades it in over the empty one). */
let shown = false;
function draw(): void {
  if (!shown) requestAnimationFrame(() => (card.dataset.painted = 'true'));
  shown = true;
  painter.moving = moving();
  const t0 = performance.now();
  painter.render(stage.renderer, stage.scene, stage.camera, settings, paintFrame);
  const t1 = performance.now();
  drawOutline();
  // (Its ingredient is in this picture now, or was taken off the table.)
  if (still && (!laying.includes(still.id) || settings.brush.classic !== DEFAULTS.brush.classic)) dropStill();
  if (import.meta.env.DEV) {
    perfLog.push({ paint: Math.round(t1 - t0), outline: Math.round(performance.now() - t1), classic: settings.brush.classic });
    if (perfLog.length > 30) perfLog.shift();
  }
}

/**
 * A picture of the first ingredient on its table (scripts/kitchen-stills.mjs), there at once, before anything is
 * built: on a slow graphics chip the table stood empty for seconds (the user, 2026-12-25). The real one takes its
 * place as soon as it has been painted, standing just as it does here.
 */
const STILLS = import.meta.glob('./stills/*.webp', { eager: true, query: '?url&no-inline', import: 'default' }) as Record<string, string>;
let still: { id: string; image: HTMLImageElement } | null = null;
function showStill(id: string): void {
  const src = foodAssetsOn() && settings.brush.classic === DEFAULTS.brush.classic ? STILLS[`./stills/${id}.webp`] : undefined;
  if (!src) return;
  const image = Object.assign(new Image(), { className: 'card-still', alt: '', decoding: 'async', fetchPriority: 'high', src });
  image.setAttribute('aria-hidden', 'true');
  crossfadeLayer.after(image);
  still = { id, image };
  // (It could not be read: then the painted room shows, as before.)
  image.addEventListener('error', () => dropStill(false));
}
/** The real picture is there, or another one is wanted: it goes, softly if it was seen. */
function dropStill(softly = true): void {
  if (!still) return;
  const { image } = still;
  still = null;
  // (The table may turn now.)
  stage.invalidate();
  if (!softly || !image.complete || prefersReducedMotion()) return image.remove();
  gsap.to(image, { opacity: 0, duration: 0.28, ease: EASE.fade, onComplete: () => image.remove() });
}

/*
 * The page opens (the performance round, 2026-12-25). The tiles, the words and the buttons are there at once;
 * the room is painted as soon as its paint is made; and the first ingredient comes in from its own file,
 * fetched before any other. (It was built in code first, with everything else standing still: four seconds of
 * an empty box on a slow phone. And that stand-in stayed on the table for good.)
 */
// The table starts with one ingredient on it, its tile greyed out in the tray (the user, 2026-11-16).
// (Not a step to undo: the page simply opens with it.)
// A test link (R7) sets the table and the controls instead, and can cook at once:
// ?table=spinach,cheese&course=main&taste=savoury&wild=0&seed=3 (the same after a # works too).
const testLink = readTestLink();
stage.fit();
restoring = true;
if (!testLink) showStill(tray.ids()[0]);
else if (testLink.table.length === 1 && !testLink.cook) showStill(testLink.table[0]);
for (const id of testLink ? testLink.table : [tray.ids()[0]]) addIngredient(id, !testLink);
restoring = false;
opened = true;
applyRoom();
changed();
if (foodAssetsOn()) {
  prefetchRawAssets({ now: () => laying, soon: () => wanted, atOnce: 4 });
  parseRawWhenIdle(whenIdle, () => mode !== 'table' || cooking || trayDragging || trayHeld, () => wanted);
}
void (async () => {
  update();
  const paint = [painter.prepare(stage.renderer, stage.camera)];
  const before = stage.renderer.getRenderTarget();
  stage.renderer.setRenderTarget(painter.underpainting);
  paint.push(stage.renderer.compileAsync(stage.scene, stage.camera).catch(() => undefined));
  stage.renderer.setRenderTarget(before);
  const after = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));
  await Promise.race([Promise.all(paint), after(1500)]);
  // (On a quick line it is here in a blink: then it is in the very first picture. Else the room comes first.)
  await Promise.race([arriving, after(400)]);
  stage.start(update, draw);
})();
if (testLink) {
  cookPanel.setChoices(testLink.choices);
  // R8: every ?table= link cooks straight away (cook=0 only sets the table), and reliably: Cook is
  // pressed as soon as the table can take it, again until it has, never once on a guess at 600 ms.
  if (testLink.cook && testLink.table.length) {
    const started = performance.now();
    const tryCook = () => {
      if (mode !== 'table' || cooking) return; // it took (or a dish is already on its way)
      if (staying().length === testLink.table.length) cook(cookPanel.choices(), testLink.seed ?? 0);
      if (mode === 'table' && !cooking && performance.now() - started < 20000) window.setTimeout(tryCook, 120);
    };
    window.setTimeout(tryCook, 60);
  }
}
// The ring round a button is for a keyboard. An iPhone also draws it where the page moves the focus itself after a
// tap (back from My dishes, a word just chosen), so while a finger or a mouse is in use it stays away.
window.addEventListener('pointerdown', () => (document.documentElement.dataset.pointer = ''), true);
window.addEventListener(
  'keydown',
  (event) => {
    // (Writing a name is not finding your way round.)
    if (event.key === 'Tab' || !(event.target instanceof HTMLInputElement && event.target.type === 'text')) delete document.documentElement.dataset.pointer;
  },
  true,
);

// It always starts at the table. (An address saved while the room still had one of its own is tidied.)
if (/^#(my-dishes|community)$/.test(location.hash) || (window.history.state as { room?: string } | null)?.room) {
  try {
    window.history.replaceState(null, '', location.pathname + location.search);
  } catch {
    /* some previews do not allow it */
  }
}
// The strokes ahead, in the background (R7: the first press of the brush waited on the compile).
window.setTimeout(() => void painter.precompile(stage.renderer, stage.camera), 1200);
// GSAP moves things between frames: keep painting while any tween is running.
gsap.ticker.add(() => {
  // Strokes painted rough while things moved: one full frame once everything has settled.
  if (painter.roughLast && !moving()) stage.invalidate();
  if (items.some((item) => gsap.isTweening(item) || gsap.isTweening(item.position)) || gsap.isTweening(view)) stage.invalidate();
});
reducedMotion.addEventListener('change', () => stage.invalidate());

// Handy while developing and for the render checks.
Object.assign(window, {
  kitchen: {
    settings,
    stage,
    add: addIngredient,
    remove: removeIngredient,
    select: (id: string | null) => select(staying().find((item) => item.id === id) ?? null),
    items: () => staying().map((item) => item.id),
    cook,
    back: backToTable,
    mode: () => mode,
    /** The endless room (for the render checks). */
    room: room.test,
    openRoom,
    closeRoom: () => room.close(),
    shelf,
    pantry: () => REGISTRY.filter((entry) => !entry.shelved).map((entry) => entry.spec.id),
    table: () => staying().map((item) => item.id),
    /** The dish is on the plate, nothing moves and its last frame was painted in full (for render checks). */
    settled: () => mode === 'dish' && !moving() && !painter.roughLast,
    /** How many ready-made ingredients are waiting, and how many paint programs exist (for checks). */
    ready: () => [...ready.keys()],
    /** Ingredients on the table or ready-made that are built from their Blender form (for checks). */
    raw: () => [...items, ...ready.values()].filter((item) => item.raw).map((item) => item.id),
    rawReady,
    /** The table is still: nothing moves and its last frame was painted in full (for render checks). */
    still: () => mode === 'table' && !moving() && !painter.roughLast,
    programs: () => stage.renderer.info.programs?.length ?? 0,
    /** Paint like a painter, the brush on (as the brush's menu does), or the brush off with null (for render checks). */
    paintLike: (id: string | null) => {
      if (id) Object.assign(settings.brush, paintLike(id), { classic: true });
      else Object.assign(settings.brush, structuredClone(DEFAULTS.brush));
      stage.invalidate();
    },
    brushSize: (value: number) => {
      painter.foodBrush = value;
      stage.invalidate();
    },
    /** What `n` pictures cost: main-thread time (ms each), draw calls and triangles (for the performance checks). */
    cost: (n = 1) => {
      const { info } = stage.renderer;
      const auto = info.autoReset;
      info.autoReset = false;
      info.reset();
      const from = performance.now();
      for (let i = 0; i < n; i++) (update(), draw());
      const each = { ms: (performance.now() - from) / n, calls: info.render.calls / n, triangles: info.render.triangles / n };
      info.autoReset = auto;
      return each;
    },
    snapshot: () => {
      update();
      draw();
      return stage.renderer.domElement.toDataURL('image/png');
    },
  },
});

/** The test link's table and controls, if the page's address has one (names as in the pantry). */
function readTestLink(): { table: string[]; choices: Partial<CookChoices>; seed?: number; cook: boolean } | null {
  const raw = location.search.length > 1 ? location.search.slice(1) : location.hash.replace(/^#\??/, '');
  const params = new URLSearchParams(raw);
  if (!params.has('table')) return null;
  const known = new Map(REGISTRY.filter((entry) => !entry.shelved).flatMap((entry) => [[entry.spec.id, entry.spec.id], [entry.spec.name.toLowerCase(), entry.spec.id]] as [string, string][]));
  const ALIASES: Record<string, string> = { 'red onion': 'onion', 'red grapes': 'grapes', grape: 'grapes', egg: 'eggs', bread: 'baguette', blueberry: 'blueberries', strawberries: 'strawberry', tomatoes: 'tomato' };
  const table = [...new Set((params.get('table') ?? '').split(',').map((word) => word.trim().toLowerCase()).filter(Boolean).map((word) => known.get(word) ?? ALIASES[word]).filter((id): id is string => !!id && known.has(id)))].slice(0, MAX_ITEMS);
  const title = (word: string | null, options: string[]) => options.find((option) => option.toLowerCase() === (word ?? '').toLowerCase());
  const choices: Partial<CookChoices> = {};
  // (R11: course=drink is a hidden test hook: it forces a drink and shows as Snack in the panel.)
  const course = title(params.get('course'), ['Starter', 'Main', 'Dessert', 'Snack', 'Drink']);
  const taste = title(params.get('taste'), ['Savoury', 'Sweet', 'Both']);
  if (course) choices.course = course;
  if (taste) choices.taste = taste;
  const wild = Number(params.get('wild'));
  if (params.has('wild') && Number.isFinite(wild)) choices.wild = Math.max(0, Math.min(100, Math.round(wild)));
  const seed = params.has('seed') ? Math.max(0, Math.floor(Number(params.get('seed')) || 0)) : undefined;
  return { table, choices, seed, cook: params.get('cook') !== '0' };
}

/** Dev only: drive the kitchen from the console or a test page (kitchenDev.add('rice'), kitchenDev.cook({...})). */
if (import.meta.env.DEV) {
  (window as unknown as { kitchenDev: unknown }).kitchenDev = {
    add: (id: string) => addIngredient(id, false),
    clear: () => clearTable(),
    cook: (choices: CookChoices) => cook(choices),
    mode: () => mode,
    table: () => staying().map((item) => item.id),
    perf: () => perfLog.splice(0),
  };
}
