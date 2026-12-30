import './room.css';
import type { FrameStrokes } from '../../painting/frameStrokes';
import { Color, Euler, Matrix4, PerspectiveCamera, Plane, Quaternion, Raycaster, Scene, Vector2, Vector3, type DirectionalLight, type Texture, type WebGLRenderer } from 'three';
import { EASE, gsap, prefersReducedMotion } from '../../motion';
import { defaultSettings, type Settings } from '../../params';
import { applyPalette, findPalette } from '../../palettes';
import { Ground } from '../../scene/ground';
import type { FrameContext } from '../../shading/effect';
import type { StylizedLook } from '../../shading/stylizedMaterial';
import { FAMILIES } from '../../ingredients/families';
import type { Subject } from '../../ingredients/subject';
import type { Dish } from '../../dishes/dishes';
import type { Painter, PaintFrame } from '../../painting/painter';
import type { Community } from '../community';
import { dishKey, type KeptDish, type Shelf } from '../keep';
import { lanes } from '../cooks/cooks';
import type { Pace } from '../cooks/pace';
import { endlessRoom, roomUniforms, SPOTS } from './floor';
import { Field, FIELD, Row, type Place, type RoomDish } from './places';
import { HALF, Plates, takeCopy, type Copy } from './plates';
import { clamp, pull, rubber, smooth, Spring } from './spring';
import { createWords, type RoomMode } from './words';

/**
 * One endless painted room with the dishes standing in it, in 3D (the user, 2026-12-24), seen two ways:
 *
 *   My dishes   down on the floor beside your own dishes, in a loose row. Drag to look round the one you
 *               are at, from any side and any height; the arrows go to the next. Tap it for its recipe.
 *   Community   a bird's eye view over everyone's, set well apart. Drag to wander, zoom in on one: it
 *               draws you in, the others clear away, and the view locks on to it and shows its recipe.
 *
 * Switching between them is one move of the same camera, from the dish you were at.
 *
 * The room is painted by the kitchen's own renderer, on the kitchen's own canvas: opening it lifts the
 * canvas out of the card and lets it grow over the page, so the painting itself opens out into the room.
 * Nothing is painted twice, and a dish that was just cooked is simply there.
 *
 * How the camera moves: every number of the view is on a spring (spring.ts). `pose()` puts them together:
 * the view out in the room, the view locked on to a dish, and `near` (0 to 1) that says how much of each.
 * Zooming in turns `near` up little by little, so being drawn to a dish and locking on is one single move.
 */
export interface CardView {
  /** The card on the page (px). */
  left: number;
  top: number;
  width: number;
  height: number;
  /** The dish in it: where it stands (px), half its width (px), and how it is looked at (radians). */
  x: number;
  y: number;
  half: number;
  polar: number;
  yaw: number;
}

export interface RoomHost {
  renderer: WebGLRenderer;
  canvas: HTMLCanvasElement;
  look: StylizedLook;
  painter: Painter;
  /** The kitchen's lamp: the room borrows it, so there is only ever one big shadow map. */
  light: DirectionalLight;
  shelf: Shelf;
  community: Community;
  /** How the kitchen paints just now (the brush on the card): the room paints the same way. */
  brush(): Settings['brush'];
  /** Cooking, or an ingredient is being dragged: nothing is built for the room just now. */
  busy(): boolean;
  card(): CardView;
  /** The strokes that paint the room over the table's painting, in the card's frame, and back. */
  strokes: FrameStrokes;
  /** The card's own picture, as it is behind the room. */
  cardPicture(): Texture;
  /**
   * What is on the page can be pressed (again): the room is on its way out, or only a picture in the card's frame
   * yet. False when it cannot be, behind a dish that is about to be put away.
   */
  freePage(): boolean;
  /** The room opens out over it: it cannot any more. */
  holdPage(): void;
  /** The way in to here: pressed twice it is still just in. */
  door: HTMLElement;
  /** The kitchen stops painting; its card keeps a still of the picture. */
  lend(): void;
  /** The room is about to close: the page behind it is at the table again. */
  atTable(): void;
  /** Does the card show another table by now, or have another size? Then it wants a fresh still. */
  stale(): boolean;
  still(): void;
  /** The canvas is back in its card: carry on painting. */
  takeBack(): void;
}

export interface Room {
  open(mode: RoomMode, options?: { at?: string; pushed?: boolean }): void;
  close(): void;
  readonly isOpen: boolean;
  /** Get ready in a quiet moment: the room's own paint, and the dish you would see first. */
  warm(): void;
  /** A dish just cooked in the kitchen: the room takes its shapes as they are. */
  adopt(dish: Pick<KeptDish, 'table' | 'choices' | 'attempt'>, subject: Subject, plated: Dish): void;
  /** For the render checks. */
  test: Record<string, unknown>;
}

interface Pose {
  x: number;
  z: number;
  far: number;
  polar: number;
  yaw: number;
  /** How far the view is moved aside (shares of the window), to leave the words their side. */
  sx: number;
  sy: number;
  lift: number;
}
const PARTS = ['x', 'z', 'far', 'polar', 'yaw', 'sx', 'sy', 'lift'] as const;

const DEG = Math.PI / 180;
const FOV = 28;
/** Community, all in one measure: where you hover at first, how much further out you can go... */
const HIGH = 36;
const HIGHEST = 1.5;
/** ...where a dish starts to draw you in, and where it has you. */
const PULL = 27;
const LOCK = 17;
/** Zoomed this far into the pull (0 to 1), it locks on; left between, it goes in from the second on, else back out. */
const CAUGHT = 0.6;
const HALFWAY = 0.32;
/** My dishes: the same pull, much shorter (logarithms of the zoom), and how far you can step back. */
const ROW_PULL = -0.42;
const ROW_BACK = Math.log(1.5);
/** The recipe's view: a little from above. My dishes: from the side. */
const TILT = 62 * DEG;
/** From one of yours to the next: how quick the slide is (see spring.ts; there in about half a second). */
const SLIDE = 11;
const BESIDE = 72 * DEG;
const LOWEST = 85 * DEG;
const HIGHEST_TILT = 18 * DEG;
/** Community's own colour, seen from above. */
const BASE = 'lavender';
/** Below this the last of a zoom, a swipe or a wheel counts as the same gesture (ms). */
const SAME_GESTURE = 200;
/** The strokes in the card's frame: the dish over the ingredients, and the ingredients over the dish. */
const IN_SECONDS = 0.8;
const OUT_SECONDS = 0.7;
/** The lamp's reach grows in steps of an eighth. */
const LAMP_STEP = 1.125;
/** How far anything gives past its end (a logarithm of the zoom: about an eighth). */
const GIVE = 0.12;

export function createRoom(host: RoomHost): Room {
  const { renderer, canvas, look, painter, light, shelf, community } = host;
  const calm = prefersReducedMotion;
  const settings = defaultSettings();
  settings.scene.idleSpin = false;
  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, 16 / 9, 0.1, 420);
  const ground = new Ground();
  const { floor, wall } = endlessRoom(0);
  scene.add(wall, floor, ground.mesh);
  // (After the dishes, and the wall last: what is hidden is then never painted.)
  floor.renderOrder = 1;
  wall.renderOrder = 2;
  const plates = new Plates(look, settings);
  const row = new Row();
  const field = new Field();

  let mode: RoomMode = 'mine';
  /**
   * `locked`: on one dish, with its recipe. My dishes is always that, one after another (the user, 2026-12-25:
   * "instead of see recipe... just show the recipe directly"); `row` is only the empty plate before your first.
   * `above`: over everyone's.
   */
  let state: 'row' | 'above' | 'locked' = 'row';
  let phase: 'shut' | 'open' | 'closing' = 'shut';
  /**
   * Still growing out of the card. It is yours from the first moment all the same: whatever you press or turn
   * meanwhile just happens (it used to wait, and quick presses were lost).
   */
  let arriving = false;
  let arrival: gsap.core.Timeline | gsap.core.Tween | null = null;
  /** How much of the card's own shape the room still has (1: all of it, it is a picture in the card's frame). */
  const wide = { t: 0 };
  /**
   * The one dish that goes into the frame with you, and how far the others have cleared away for it (1: all gone).
   * From over everyone's dishes too: it settles on one first (the user, 2026-12-26: "it should lock on to a dish so
   * the bg dishes are not visible, and then paint transition").
   */
  let only: Place | null = null;
  const alone = { t: 0 };
  /** While it is only that picture: the dish stands as it does on the card, and nothing else moves the view. */
  let framed: Pose | null = null;
  /**
   * The strokes between the table's painting and the room, in that frame (painting/frameStrokes.ts). `t` 0 to 1;
   * `back`: turned round before it was done, so the same strokes come off again.
   */
  let strokes: { t: number; seconds: number; back: boolean; first: boolean; at: [number, () => void][]; done: () => void; page: Texture | null } | null = null;
  function paintOver(card: CardView, seconds: number, picture: Texture | null, done: () => void, at: [number, () => void][] = []): void {
    if (strokes) endStrokes();
    const size = renderer.getDrawingBufferSize(new Vector2());
    const centre = { x: clamp((card.x - card.left) / card.width, 0, 1), y: clamp(1 - (card.y - card.top) / card.height, 0, 1) };
    host.strokes.begin(size.x, size.y, [card.left / w, 1 - (card.top + card.height) / h, card.width / w, card.height / h], seconds, centre, picture);
    strokes = { t: 0, seconds, back: false, first: true, at, done, page: picture };
    wake();
  }
  function endStrokes(): void {
    strokes?.page?.dispose();
    strokes = null;
    host.strokes.end();
  }
  /** (For the checks: the strokes stand still at this moment.) */
  let stopped: number | null = null;
  /** On by one picture. By the clock, so a slow machine takes as long as a quick one; the first only sets it going. */
  function brushOn(gap: number): void {
    if (!strokes) return;
    const on = strokes.first ? 0 : Math.min(0.2, gap / 1000) / strokes.seconds;
    strokes.first = false;
    if (stopped !== null) return void (strokes.t = stopped);
    strokes.t = clamp(strokes.t + (strokes.back ? -1.5 * on : on), 0, 1);
    while (!strokes.back && strokes.at.length && strokes.t >= strokes.at[0][0]) strokes.at.shift()![1]();
    if (strokes.back ? strokes.t > 0 : strokes.t < 1) return;
    const { done } = strokes;
    endStrokes();
    done();
  }
  const locked = () => state === 'locked';
  /** The spot of your row you are at. */
  let current = 0;
  /** The dish being drawn to, or locked on to. */
  let aim: Place | null = null;
  /** Dishes of yours you have just stepped away from (their places' keys): they slide out of the picture. */
  const leaving = new Map<string, Place>();

  const words = createWords({
    close: () => close(),
    out: () => release(),
    mode: (next) => setMode(next),
    step: (by) => step(by),
    rename: (name) => rename(name),
    remove: () => remove(),
  });
  const { element, recipe } = words;
  const out = element.querySelector('.room-out') as HTMLElement;
  document.body.append(element);

  /* ---------- Size ---------- */

  let w = 1;
  let h = 1;
  /** On a narrow window you hover higher, so there are always several dishes to choose from. */
  let lofty = 1;
  /** Turned down once or twice if this machine cannot keep up at full size. */
  let quality = 1;
  const touch = window.matchMedia('(pointer: coarse)');
  function measure(): void {
    w = Math.max(1, element.clientWidth);
    h = Math.max(1, element.clientHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    // As sharp as the screen, up to about seven million pixels (half of that on a phone or tablet).
    const most = touch.matches ? 3.4e6 : 7e6;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2, Math.sqrt(most / (w * h))) * Math.sqrt(quality));
    renderer.setSize(w, h, false);
    const size = renderer.getDrawingBufferSize(new Vector2());
    painter.setSize(size.x, size.y);
    if (strokes) host.strokes.setSize(size.x, size.y);
    const before = lofty;
    lofty = Math.max(1, fit(7.4) / HIGH);
    for (const at of ['value', 'goal'] as const) s.high[at] += Math.log(lofty / before);
    element.dataset.fit = stacked() ? 'stacked' : 'beside';
  }
  /** How far off you stand for this much to fit across the window. */
  const fit = (half: number) => half / (Math.tan((FOV * DEG) / 2) * camera.aspect);
  const lens = () => h / 2 / Math.tan((FOV * DEG) / 2);
  /** A phone held upright. (Sideways it is a small wide window.) */
  const narrow = () => w < 760 && h > w;
  /** Taller than wide: the recipe goes under its dish. */
  const stacked = () => h > w * 0.95 || w < 620;
  const high = () => HIGH * lofty;
  const pullAt = () => PULL * lofty;
  const lockAt = () => LOCK * lofty;

  /* ---------- The camera ---------- */

  const cam: Pose = { x: 0, z: 0, far: HIGH, polar: BESIDE, yaw: 0, sx: 0, sy: 0, lift: 0 };
  const s = {
    /** Where you are: along the row, or over the field. */
    x: new Spring(),
    z: new Spring(),
    /** How high over the field, as a logarithm: zooming then feels the same near and far. */
    high: new Spring(Math.log(HIGH), 14),
    /** My dishes: a step nearer or further (a logarithm too), and how high the dish's middle is. */
    zoom: new Spring(0, 14),
    lift: new Spring(0, 6),
    /** 0 out in the room, 1 locked on to a dish. */
    near: new Spring(0, 6.5),
    /** That dish: where it stands, and how it is framed beside its words. */
    ax: new Spring(0, 6),
    az: new Spring(0, 6),
    far: new Spring(Math.log(12), 8),
    sx: new Spring(0, 8),
    sy: new Spring(0, 8),
    /** Turned by hand. */
    yaw: new Spring(0, 5),
    tilt: new Spring(0, 5),
    /** After a step from a dish you had turned: the lamp comes round with it, so its shadow never jumps. */
    swing: new Spring(0, 12),
    /** Locked on: a tug on the view that has not let go of the dish yet. */
    tug: new Spring(0, 12),
    /** 1: the lamp hangs as it does over the card. 0: low and far off, for the view from above. */
    lamp: new Spring(1, 5),
  };
  /** What is left of a flight that was caught half way: it melts away while your hand already leads. */
  const left = Object.fromEntries(PARTS.map((part) => [part, new Spring(0, 7)])) as Record<(typeof PARTS)[number], Spring>;

  const above = (far: number) => ({ far, polar: (28 + 16 * clamp((high() - far) / (high() - lockAt()), 0, 1)) * DEG, yaw: 0, sx: 0, sy: 0, lift: 0 });
  const beside = () => ({ far: Math.max(9.4, fit(1.95)), polar: BESIDE, yaw: 0, sx: 0, sy: 0 });
  /** Out in the room. */
  const outside = (): Pose => {
    if (mode === 'all') return { ...above(Math.exp(s.high.value)), x: s.x.value, z: s.z.value };
    const from = beside();
    return { ...from, x: s.x.value, z: s.z.value, far: from.far * Math.exp(s.zoom.value), polar: from.polar + s.tilt.value, yaw: s.yaw.value, lift: s.lift.value };
  };
  /** Locked on. */
  const upClose = (): Pose => ({ x: s.ax.value, z: s.az.value, far: Math.exp(s.far.value + s.tug.value), polar: TILT + s.tilt.value, yaw: s.yaw.value, sx: s.sx.value, sy: s.sy.value, lift: 0 });
  const mix = (a: number, b: number, t: number) => a + (b - a) * t;
  function pose(): Pose {
    const t = clamp(s.near.value, 0, 1);
    const from = outside();
    if (t <= 0) return from;
    const to = upClose();
    const out = { ...from };
    for (const part of PARTS) out[part] = part === 'far' ? Math.exp(mix(Math.log(from.far), Math.log(to.far), t)) : mix(from[part], to[part], t);
    return out;
  }

  let flight: gsap.core.Timeline | null = null;
  const still = () => Object.fromEntries(PARTS.map((part) => [part, 0])) as Record<(typeof PARTS)[number], number>;
  /** How fast each part of the view goes, while it flies. */
  let drift = still();
  /**
   * The view's own way through a flight. Turned round half way it does not stop dead first: what speed it had
   * dies away while the new way begins, as a hand would do it.
   */
  function glide(line: gsap.core.Timeline, to: Pose, seconds: number, push: typeof drift): void {
    const from = { ...cam };
    const go = { t: 0 };
    const last = { ...cam, at: 0 };
    drift = still();
    line.to(
      go,
      {
        t: 1,
        duration: seconds,
        ease: 'none',
        onUpdate: () => {
          const share = EASE.swap(go.t);
          const kick = go.t * (1 - go.t) ** 4 * seconds;
          for (const part of PARTS) cam[part] = mix(from[part], to[part], share) + push[part] * kick;
          const gone = go.t * seconds - last.at;
          if (gone < 0.001) return;
          for (const part of PARTS) drift[part] = (cam[part] - last[part]) / gone;
          Object.assign(last, cam, { at: go.t * seconds });
        },
      },
      0,
    );
  }
  /**
   * The big moves between My dishes and Community are one tween each, on the
   * page's own slow-fast-slow curve ("the transition from my dishes to commmunity is lovely", 2026-12-25).
   * The springs already stand where it ends, so it hands over without a seam.
   */
  function fly(seconds: number, done?: () => void): gsap.core.Timeline | null {
    const push = flight ? drift : still();
    flight?.kill();
    flight = null;
    framed = null;
    for (const part of PARTS) left[part].set(0);
    // (The short way round.)
    cam.yaw = Math.atan2(Math.sin(cam.yaw), Math.cos(cam.yaw));
    const to = pose();
    if (calm()) {
      Object.assign(cam, to);
      wake();
      done?.();
      return null;
    }
    flight = gsap.timeline({ onUpdate: wake, onComplete: () => ((flight = null), done?.(), wake()) });
    glide(flight, to, seconds, push);
    return flight;
  }
  /** A hand on the glass while it flies: it stops being a film and is yours, from exactly where it is. `carry`: at the speed it had. */
  function catchFlight(carry = false): void {
    if (!flight || phase !== 'open') return;
    flight.kill();
    flight = null;
    guest = null;
    const to = pose();
    for (const part of PARTS) {
      left[part].set(0);
      left[part].value = cam[part] - to[part];
      if (carry) left[part].speed = drift[part];
    }
  }

  /* ---------- Locking on ---------- */

  /**
   * Locked on, the dish and its words are one group: on a wide window side by side, with the same air left
   * and right of the pair; on a tall one (a phone, a tablet held upright) the dish above. Measured from the
   * page each time, so it holds for any name, any dish and any window.
   */
  function framing(place: Place): { far: number; sx: number; sy: number } {
    const up = stacked();
    if (up) recipe.style.left = '';
    // (With arrows at the window's sides, the pair keeps clear of them.)
    const edge = Math.max(clamp(w * 0.055, 24, 80), up ? 0 : words.reach() + 24);
    /** (As --u in room.css: a big window does not make them big.) */
    const u = Math.min(w / 1440, h / 810, 1.35);
    const gap = Math.max(40, 56 * u);
    const wordsWide = words.width();
    // (The dish stands under the way out, wherever a phone puts that.)
    const bar = up ? out.offsetTop + out.offsetHeight + 8 : 0;
    const free = up ? Math.max(80, recipe.offsetTop - bar - 14) : h;
    const wide = up ? Math.min(w * 0.9, 900) : Math.min(Math.max(540 * u, 320), w * 0.42, w - edge * 2 - gap - wordsWide);
    const tall = up ? free * 0.92 : Math.min(Math.max(430 * u, 250), h * 0.64);
    const points = plates.get(place.dish)?.outline ?? PLATE;
    const sin = Math.sin(TILT);
    const cos = Math.cos(TILT);
    let far = 12;
    let [west, east, low, top] = [0, 0, 0, 0];
    // What is near the camera looks larger, so step closer to the answer a few times.
    for (let k = 0; k < 6; k++) {
      west = low = Infinity;
      east = top = -Infinity;
      for (const p of points) {
        const size = lens() / (far - p.z * sin - p.y * cos);
        const x = p.x * size;
        const y = (p.y * sin - p.z * cos) * size;
        west = Math.min(west, x);
        east = Math.max(east, x);
        low = Math.min(low, y);
        top = Math.max(top, y);
      }
      if (k < 5) far = Math.max(4, far * Math.max((east - west) / wide, (top - low) / tall));
    }
    const dish = east - west;
    const start = (w - dish - gap - wordsWide) / 2;
    if (!up) recipe.style.left = `${Math.round(start + dish + gap)}px`;
    const x = up ? w / 2 : start + dish / 2;
    const y = up ? bar + free / 2 : h / 2;
    return { far, sx: 0.5 - (x - (west + east) / 2) / w, sy: 0.5 - (y + (low + top) / 2) / h };
  }
  const PLATE = Array.from({ length: 24 }, (_, i) => new Vector3(Math.cos((i * Math.PI) / 12) * HALF, i % 2 ? 0 : 0.7, Math.sin((i * Math.PI) / 12) * HALF));

  /** The framing again, for the same dish: it was just built, its name changed, the letters arrived. */
  function reframe(): void {
    if (!aim) return;
    const to = framing(aim);
    s.far.to(Math.log(to.far));
    s.sx.to(to.sx);
    s.sy.to(to.sy);
    if (s.near.value < 0.02 || calm()) for (const part of [s.far, s.sx, s.sy]) part.set(part.goal);
    wake();
  }

  const saying = (dish: RoomDish) => plates.get(dish)?.description ?? dish.description ?? '';
  /** This is the dish you are going for: its recipe is written, unseen, and its framing worked out. */
  function aimAt(place: Place): void {
    if (aim?.key === place.key) return;
    aim = place;
    const { dish } = place;
    words.write(dish, saying(dish), mode === 'mine');
    out.querySelector('span')!.textContent = 'Back to everyone';
    s.ax.to(place.x);
    s.az.to(place.z);
    if (s.near.value < 0.02) (s.ax.set(place.x), s.az.set(place.z));
    reframe();
  }

  /** With less motion asked for nothing travels: what you saw fades into what you see next. */
  function dissolve(): void {
    if (!calm() || phase !== 'open' || arriving) return;
    draw(false);
    const was = document.createElement('canvas');
    was.className = 'room-was';
    [was.width, was.height] = [canvas.width, canvas.height];
    was.getContext('2d')?.drawImage(canvas, 0, 0);
    words.view.querySelector('.room-was')?.remove();
    canvas.after(was);
    gsap.to(was, { opacity: 0, duration: 0.24, ease: EASE.fade, onComplete: () => was.remove() });
  }

  /** Lock on: the last of the way by itself, the others clear away, the room takes its colour. */
  function lock(place: Place): void {
    if (place.dish.empty || phase !== 'open') return;
    const again = state === 'locked';
    if (again && aim?.key === place.key) return;
    if (again) words.hush();
    if (flight) catchFlight(true);
    dissolve();
    const from = again && mode === 'mine' ? aim : null;
    if (from) leaving.set(from.key, from);
    leaving.delete(place.key);
    aimAt(place);
    state = 'locked';
    if (from) slideTo(place, (cameFrom = Math.sign(place.x - from.x) || 1));
    else if (mode === 'mine') (cameFrom = 0), s.ax.to(place.x, 7.5), s.az.to(place.z, 7.5);
    s.near.to(1, 6.5);
    // (From its best side, whatever way it was turned.)
    s.yaw.set(Math.atan2(Math.sin(s.yaw.value), Math.cos(s.yaw.value)));
    s.yaw.to(0, 6);
    s.tilt.to(0, from ? 14 : 6);
    s.tug.to(0, 8);
    if (mode === 'mine') (current = place.i), tellRow(), setOut();
    settleHands();
    if (mode === 'all') words.noHint();
    sync();
  }
  /** Which side the dish you are at came in from (1: the right), if it did not stand there from the start. */
  let cameFrom = 0;
  /**
   * On to the next of yours, always the same way (the user, 2026-12-30: "sometimes it scales down, sometimes it
   * rotates in"): the one you leave slides out as it is, the next slides in as it will stay. Each has its own size
   * on the page and its own turn, so the view is at the next one's at once, and the one that leaves is set where,
   * and as large and as turned, as it was: on the page nothing has moved yet. After that there is only the slide.
   */
  function slideTo(place: Place, way: number): void {
    if (calm()) return void (s.ax.to(place.x), s.az.to(place.z));
    const was = { ...cam };
    const pace = (s.ax.speed * Math.cos(was.yaw) - s.az.speed * Math.sin(was.yaw)) * way;
    for (const part of [s.far, s.sx, s.sy]) part.set(part.goal);
    for (const part of PARTS) left[part].set(0);
    s.near.set(1);
    s.tug.set(0);
    s.yaw.set(0);
    s.swing.set(s.swing.value - Math.atan2(Math.sin(was.yaw), Math.cos(was.yaw)));
    s.swing.to(0);
    const far = Math.exp(s.far.value);
    const unit = far / lens();
    const k = far / was.far;
    const x = (s.sx.value - was.sx) * w * unit;
    const z = ((s.sy.value - was.sy) * h * unit) / Math.cos(was.polar);
    const widest = (one: Place) => (plates.get(one.dish)?.outline ?? PLATE).reduce((most, p) => Math.max(most, Math.abs(p.x)), 0) + 0.4;
    // As far as from the middle of the picture to where neither can be seen (pressed quickly, so for all of them).
    const out = (0.5 + Math.abs(s.sx.value)) * w * unit * 1.06 + Math.max(widest(place), ...[...stands.values()].map((stand) => widest(stand.place) * k));
    let away = out;
    let seen: { x: number; z: number } | null = null;
    const moved: [Stand, { x: number; z: number }][] = [];
    for (const [key, stand] of stands) {
      const at = stand.off ?? stand.place;
      const [dx, dz] = [at.x - was.x, at.z - was.z];
      const to = { x: k * (dx * Math.cos(was.yaw) - dz * Math.sin(was.yaw)) + x, z: k * (dx * Math.sin(was.yaw) + dz * Math.cos(was.yaw)) + z };
      stand.turn -= was.yaw;
      if (key === place.key) {
        seen = to;
        stand.off = null;
        stand.turn = Math.atan2(Math.sin(stand.turn), Math.cos(stand.turn));
        continue;
      }
      away = Math.max(away, to.x * way + out);
      stand.scale *= k * (1 - (z * Math.sin(was.polar)) / far);
      moved.push([stand, to]);
    }
    // (Gone back to before it had left: it turns round where it is.)
    s.ax.value = place.x - (seen ? seen.x : way * away);
    s.az.value = place.z - (seen ? seen.z : 0);
    for (const [stand, to] of moved) stand.off = { x: s.ax.value + to.x, z: s.az.value + to.z };
    s.ax.to(place.x, SLIDE);
    s.az.to(place.z, SLIDE);
    s.ax.speed = way * clamp(pace * k, 0, SLIDE * Math.abs(place.x - s.ax.value));
    s.az.speed = 0;
    wake();
  }
  /** Straight on to one of yours, with nothing on the way: how My dishes begins. */
  function settleIn(): void {
    const place = row.place(current);
    leaving.clear();
    cameFrom = 0;
    aim = null;
    s.near.set(0);
    tellRow();
    s.lift.set(liftOf(place.dish));
    state = 'row';
    if (place.dish.empty) return;
    aimAt(place);
    state = 'locked';
    s.near.set(1);
  }

  /** Let go: back out over the same spot. (Yours have nothing behind them but the table.) */
  function release(): void {
    if (state !== 'locked' || mode === 'mine') return;
    words.hush();
    dissolve();
    s.near.to(0, 6);
    s.yaw.set(Math.atan2(Math.sin(s.yaw.value), Math.cos(s.yaw.value)));
    s.yaw.to(0, 6);
    s.tilt.to(0, 6);
    s.tug.to(0, 6);
    state = 'above';
    const up = Math.log(31 * lofty);
    const there = s.near.value > 0.9;
    s.high.to(up, 6);
    s.x.to(aim!.x, 6);
    s.z.to(aim!.z, 6);
    if (there) for (const part of [s.high, s.x, s.z]) part.set(part.goal);
    sync();
  }

  /* ---------- My dishes: from one to the next ---------- */

  /** How high the middle of a dish is: a tall glass is looked at higher up. */
  function liftOf(dish: RoomDish): number {
    const outline = plates.get(dish)?.outline;
    const tall = outline ? Math.max(...outline.map((p) => p.y)) : 0.8;
    return (narrow() ? -0.7 : -0.12) + Math.max(0, tall - 1.3) * 0.5;
  }
  function tellRow(): void {
    const some = row.dishes.length > 1;
    words.steps(mode === 'mine' && some, { before: some && row.has(current - 1), after: some && row.has(current + 1) });
  }
  const leads = (by: number) => row.dishes.length > 1 && row.has(current + by);
  function step(by: number): void {
    if (mode !== 'mine' || state !== 'locked' || phase !== 'open' || !leads(by)) return;
    const speed = swipeSpeed();
    swipe = [];
    lock(row.place(current + by));
    // (Swiped there: it goes on as fast as the fingers were, though never so fast that it would fly past.)
    const gap = Math.hypot(s.ax.goal - s.ax.value, s.az.goal - s.az.value);
    if (speed) s.ax.speed = -clamp((speed * Math.exp(s.far.value)) / lens(), -SLIDE * gap, SLIDE * gap);
  }

  /** A swipe over your dishes: how far it has come, and when. The dish goes along with it. */
  let swipe: { t: number; at: number }[] = [];
  /** `by`: pixels to the right. Where there is no other dish that way, it only gives a little. */
  function swipeTo(by: number): void {
    if (!aim) return;
    const at = leads(-Math.sign(by)) ? by : rubber(by, 0, 0, 64);
    const k = (at * cam.far) / lens();
    s.ax.set(aim.x - k * Math.cos(cam.yaw));
    s.az.set(aim.z + k * Math.sin(cam.yaw));
    swipe.push({ t: performance.now(), at });
    while (swipe.length > 2 && swipe[swipe.length - 1].t - swipe[0].t > 90) swipe.shift();
    hands = performance.now();
    wake();
  }
  /** Pixels per second. */
  function swipeSpeed(): number {
    const [first, last] = [swipe[0], swipe[swipe.length - 1]];
    if (!first || first === last || performance.now() - last.t > 70 || calm()) return 0;
    return ((last.at - first.at) / Math.max(16, last.t - first.t)) * 1000;
  }
  /** Not far enough for the next one: back to its place. */
  function swipeBack(): void {
    if (!swipe.length || !aim) return;
    swipe = [];
    s.ax.to(aim.x, 9);
    s.az.to(aim.z, 9);
    wake();
  }

  /* ---------- My dishes and Community ---------- */

  const toRoom = (dish: KeptDish, by: string): RoomDish => ({ key: dishKey(dish), id: dish.id, name: dish.name, title: dish.title, description: dish.description, by, table: dish.table, choices: dish.choices, attempt: dish.attempt, room: dish.room });
  const NOTHING: RoomDish = { key: 'empty', id: '', name: '', title: '', by: '', table: [], choices: { course: 'Main', taste: 'Savoury', wild: 0 }, attempt: 0, room: 'mist', empty: true };
  function readShelf(): void {
    const mine = shelf.all().map((dish) => toRoom(dish, dish.sharedAs ? `Shared as ${dish.sharedAs}` : 'Cooked by you'));
    row.dishes = mine.length ? mine : [NOTHING];
    readField();
  }
  /** Everyone's, as far as they are known by now. */
  function readField(): void {
    field.dishes = community.list().map((dish) => toRoom(dish, dish.yours ? 'Cooked by you' : `Cooked by ${dish.by}`));
  }

  /** New ones have arrived. You may be over the field already: the dish under you stays, the others are laid again round it. */
  function comeIn(): void {
    if (mode === 'mine' || state !== 'above') return readField();
    if (aim) return;
    const here = field.nearest(cam.x, cam.z);
    readField();
    const at = field.dishes.findIndex((one) => one.key === here.dish.key);
    field.put(here.x, here.z, Math.max(0, at), at < 0 ? here.dish : null);
    setOut();
    wake();
  }

  /** On the way up from the empty plate: it stays until you are well away from it. */
  let guest: Place | null = null;

  function setMode(next: RoomMode): void {
    if (next === mode || phase !== 'open') return;
    const from = state === 'locked' && aim ? aim : mode === 'mine' ? row.place(current) : null;
    words.hush();
    words.noHint();
    dissolve();
    settleHands();
    mode = next;
    aim = null;
    guest = null;
    leaving.clear();
    cameFrom = 0;
    for (const part of [s.near, s.yaw, s.tilt, s.zoom, s.tug]) part.set(0);
    if (next === 'all') {
      readField();
      // The dish you are at never leaves its place: it is the middle of everyone's now, and the others come up
      // around it (the user, 2026-12-25). One you have not shared stands there too, for your eyes only.
      const { x, z, dish } = from!;
      const at = field.dishes.findIndex((one) => one.key === dish.key);
      if (dish.empty) (field.put(x + FIELD.x / 2, z, 0), (guest = from));
      else field.put(x, z, Math.max(0, at), at < 0 ? dish : null);
      state = 'above';
      s.high.set(Math.log(high()));
      s.x.set(from!.x);
      s.z.set(from!.z);
      s.lamp.to(0, 3);
      fly(1.5, wander)?.call(() => ((guest = null), wake()), undefined, 0.8);
    } else {
      const here = from ?? field.nearest(cam.x, cam.z);
      const k = row.dishes.findIndex((dish) => dish.key === here.dish.key);
      if (k >= 0) current = k;
      const spot = k >= 0 ? here : field.clearing(cam.x, cam.z);
      row.put(current, spot.x, spot.z);
      s.x.set(spot.x);
      s.z.set(spot.z);
      settleIn();
      s.lamp.to(1, 3);
      fly(1.35, wander)?.call(() => locked() && words.tell(), undefined, 0.95);
    }
    tellRow();
    mark('replaceState', next);
    sync();
    setOut();
  }

  function sync(): void {
    element.dataset.state = state;
    element.dataset.mode = mode;
    words.names.inert = state !== 'above';
    element.setAttribute('aria-label', mode === 'mine' ? 'My dishes' : 'Community');
    for (const side of element.querySelectorAll<HTMLButtonElement>('.room-switch button')) side.setAttribute('aria-pressed', String(side.dataset.mode === mode));
    wake();
  }

  /** Community, the very first time in this browser: one line on how to get about. Your own dishes need none. */
  const HINT_KEY = 'forage:been-to-community';
  let been = false;
  try {
    been = !!window.localStorage.getItem(HINT_KEY);
  } catch {
    /* then it is said once a visit */
  }
  function wander(): void {
    if (mode !== 'all' || phase !== 'open' || state === 'locked' || undoing) return;
    if (stands.size < 3) return words.hint('Setting out the dishes');
    if (been) return words.noHint();
    words.hint('Drag to wander. Zoom in on a dish to see its recipe');
  }
  function understood(): void {
    if (been || mode !== 'all') return;
    been = true;
    try {
      window.localStorage.setItem(HINT_KEY, '1');
    } catch {
      /* fine */
    }
    if (!undoing) words.noHint();
  }

  /* ---------- Renaming, removing ---------- */

  function rename(name: string): void {
    if (!aim) return;
    const renamed = shelf.rename(aim.dish.id, name);
    if (!renamed) return;
    community.renamed(renamed);
    for (const dish of [...row.dishes, ...field.dishes]) if (dish.id === renamed.id) dish.name = renamed.name;
    words.write(aim.dish, saying(aim.dish), true);
    reframe();
  }

  function remove(): void {
    if (!aim || mode !== 'mine' || state !== 'locked') return;
    const { dish, i, x, z } = aim;
    // The one after it stays where it stands, and you go on to that one. (The last of a short row: the one before.)
    const stay = row.dishes.length < 2 ? null : row.has(i + 1) ? row.place(i + 1) : row.place(i - 1);
    const gone = shelf.byId(dish.id);
    const putBack = shelf.remove(dish.id);
    if (!putBack || !gone) return;
    // (One you shared leaves Community too.)
    community.removed(gone);
    readShelf();
    const k = stay ? row.dishes.findIndex((one) => one.key === stay.dish.key) : 0;
    row.put(k, stay ? stay.x : x, stay ? stay.z : z);
    current = k;
    if (stay) lock(row.place(k));
    else {
      // (That was the last one: the empty plate comes up in its place.)
      leaving.set(aim.key, aim);
      words.hush();
      state = 'row';
      aim = null;
      s.x.set(x);
      s.z.set(z);
      s.lift.to(liftOf(row.place(k).dish));
      s.near.to(0, 6);
      tellRow();
      sync();
    }
    setOut();
    const done = () => {
      window.clearTimeout(undoing);
      undoing = 0;
      words.noHint();
    };
    window.clearTimeout(undoing);
    undoing = window.setTimeout(done, 7000);
    words.hint(`Removed ${dish.name}`, {
      label: 'Undo',
      run: () => {
        done();
        const here = row.place(current);
        putBack();
        community.putBack(gone);
        readShelf();
        const at = row.dishes.findIndex((one) => one.key === here.dish.key);
        row.put(Math.max(0, at), here.x, here.z);
        current = Math.max(0, at);
        const back = row.dishes.findIndex((one) => one.key === dish.key);
        // (Round the end of a row that has none, if that is the shorter way.)
        const n = row.dishes.length;
        lock(row.place(row.endless ? current + ((((back - current) % n) + n + Math.floor(n / 2)) % n) - Math.floor(n / 2) : back));
        setOut();
      },
    });
  }
  /** The pill offers Undo until then. */
  let undoing = 0;

  /* ---------- The dishes standing in the room ---------- */

  interface Stand {
    place: Place;
    copy: Copy;
    /** 0 to 1: how far it has come up (below 0: it is waiting its turn). */
    pop: number;
    grow: 1 | -1;
    label: HTMLButtonElement | null;
    /** The size it was last drawn at (0: it has not been placed yet). */
    size: number;
    /** Sliding out: where it is by now, how it is turned, and how large it looks beside the next one. */
    off: { x: number; z: number } | null;
    turn: number;
    scale: number;
    /** How far to the side it was last drawn. */
    aside: number;
  }
  const stands = new Map<string, Stand>();
  const v = new Vector3();
  const v2 = new Vector3();
  const lean = new Matrix4();
  const half = new Vector3();
  const inView = (x: number, z: number, room: number) => {
    v.set(x, 0.4, z).project(camera);
    return v.z < 1 && Math.abs(v.x) < 1 + room && Math.abs(v.y) < 1 + room;
  };

  /** Everything that should stand there, as you see it now. */
  function wanted(): Place[] {
    // Locked on, there is only the one dish (the user, 2026-12-25: "only one dish in view when locked in").
    // (One of yours you have just left is there until it is out of the picture: see `gone`.)
    if (aim && mode === 'mine') return [aim, ...leaving.values()];
    if (aim && s.near.value > 0.8 && !flight) return [aim];
    if (mode === 'mine') {
      const k0 = Math.round(row.along(cam.x));
      return [-2, -1, 0, 1, 2].filter((by) => row.has(k0 + by)).map((by) => row.place(k0 + by));
    }
    // As many rows and columns as can be seen from up here.
    const rows = Math.ceil((cam.far * 0.62) / FIELD.z) + 1;
    const across = Math.ceil((cam.far * 0.4 * Math.max(1, camera.aspect)) / FIELD.x) + 1;
    const list = field.around(cam.x, cam.z, rows, across).filter((p) => inView(p.x, p.z, 0.22));
    if (aim && !list.some((p) => p.key === aim!.key)) list.push(aim);
    if (guest) list.push(guest);
    return list;
  }

  let arrivals = 0;
  /** Those that have slid out of the picture, or that nothing moves any more. */
  function gone(): void {
    if (!aim || mode !== 'mine') return;
    const there = Math.abs(s.ax.goal - s.ax.value) < 0.02;
    for (const key of [...leaving.keys()]) {
      const stand = stands.get(key);
      if (!stand) leaving.delete(key);
      else if (there || calm()) takeAway(key, stand);
      else if (stand.off) {
        const reach = ((plates.get(stand.place.dish)?.radius ?? 1.6) * (plates.get(stand.place.dish)?.scale ?? 1) * stand.scale + 0.6) * (lens() / cam.far);
        v.set(stand.off.x, 0, stand.off.z).project(camera);
        if (Math.abs(v.x) * (w / 2) > w / 2 + reach) takeAway(key, stand);
      }
    }
  }
  function setStands(): void {
    gone();
    const list = wanted();
    const keep = new Set(list.map((p) => p.key));
    if (list.some((p) => !plates.has(p.dish))) setOut();
    for (const p of list) {
      if (stands.has(p.key) || !plates.has(p.dish)) continue;
      // After a switch, the dish you are at only changes its name in the list: it never leaves the floor.
      const same = [...stands].find(([key, stand]) => !keep.has(key) && stand.place.dish.key === p.dish.key && Math.hypot(stand.place.x - p.x, stand.place.z - p.z) < 0.05);
      if (same) {
        stands.delete(same[0]);
        same[1].label?.remove();
        stands.set(p.key, { ...same[1], place: p, grow: 1, label: null });
        continue;
      }
      const copy = takeCopy(plates.get(p.dish)!, settings);
      scene.add(copy.group);
      // Already in the picture, it comes up, the nearest first; at the edges it is simply there. (So it is
      // when you leave a recipe: then they all come back together, see `clear`.)
      const seen = inView(p.x, p.z, -0.02) && !calm() && (mode === 'mine' || s.near.value < 0.3) && !arriving;
      stands.set(p.key, { place: p, copy, pop: seen ? -Math.min(0.5, Math.hypot(p.x - cam.x, p.z - cam.z) * 0.012) - (arrivals++ % 3) * 0.03 : 1, grow: 1, label: null, size: 0, off: null, turn: 0, scale: 1, aside: 0 });
    }
    for (const [key, stand] of stands) {
      if (keep.has(key)) stand.grow = 1;
      else if (stand.pop > 0 && clear(stand.place) > 0.02 && inView(stand.place.x, stand.place.z, 0.1) && !calm()) stand.grow = -1;
      else takeAway(key, stand);
    }
  }
  function takeAway(key: string, stand: Stand): void {
    scene.remove(stand.copy.group);
    stand.label?.remove();
    plates.get(stand.place.dish)?.spare.push(stand.copy);
    stands.delete(key);
    leaving.delete(key);
  }
  /** Dishes coming up and going away; true while any still is. */
  function pops(seconds: number): boolean {
    let busy = false;
    for (const [key, stand] of stands) {
      if (stand.grow > 0 && stand.pop < 1) {
        stand.pop = Math.min(1, stand.pop + seconds / 0.5);
        busy = true;
      }
      if (stand.grow < 0) {
        stand.pop = Math.max(0, stand.pop - seconds / 0.3);
        busy = true;
        if (stand.pop <= 0) takeAway(key, stand);
      }
      // (Come back to before it had left, it turns to the front again.)
      if (!stand.off && (stand.turn || stand.scale !== 1)) {
        const fade = calm() ? 0 : Math.exp(-seconds * 9);
        stand.turn = Math.abs(stand.turn) < 0.002 ? 0 : stand.turn * fade;
        stand.scale = Math.abs(stand.scale - 1) < 0.001 ? 1 : 1 + (stand.scale - 1) * fade;
        busy = true;
      }
    }
    return busy;
  }
  const eased = (t: number) => 1 - Math.pow(1 - clamp(t, 0, 1), 4);

  /**
   * How much of a dish may show (0 to 1). Going in on one, the others sink away, the nearest first, just as
   * far as you have come. Looking round one of yours, a neighbour that would stand in the way steps aside.
   */
  function clear(p: Place): number {
    if (leaving.has(p.key)) return 1;
    const one = only ?? (flight ? null : aim);
    const come = only ? alone.t : s.near.value;
    if (one && (only || come > 0)) {
      if (p.key === one.key) return 1;
      const from = 0.06 + 0.2 * Math.min(1, Math.hypot(p.x - one.x, p.z - one.z) / 26);
      return 1 - smooth(come, from, from + 0.42);
    }
    if (mode !== 'mine' || p.key === row.place(current).key || flight) return 1;
    const reach = Math.sin(cam.polar) * cam.far;
    const eye = { x: cam.x + Math.sin(cam.yaw) * reach, z: cam.z + Math.cos(cam.yaw) * reach };
    const [dx, dz] = [cam.x - eye.x, cam.z - eye.z];
    const along = clamp(((p.x - eye.x) * dx + (p.z - eye.z) * dz) / Math.max(0.01, dx * dx + dz * dz), 0, 1);
    return smooth(Math.hypot(p.x - eye.x - along * dx, p.z - eye.z - along * dz), 1.7, 3.2);
  }

  /* ---------- Building them ---------- */

  /** The dishes you would see first, first. */
  function nextToBuild(): RoomDish | undefined {
    const by = (p: Place) => Math.hypot(p.x - cam.x, p.z - cam.z);
    const here = wanted().sort((a, b) => by(a) - by(b)).map((p) => p.dish);
    const beyond = mode === 'mine' ? [1, -1, 2, -2, 3, -3].filter((k) => row.has(current + k)).map((k) => row.place(current + k).dish) : field.dishes;
    return [...(aim ? [aim.dish] : []), ...here, ...beyond].find((dish) => !plates.has(dish) && !plates.making(dish) && !failed.has(dish.key));
  }
  const failed = new Set<string>();
  /** How many are being made just now: as many side by side as there are cooks (one, where the page makes them). */
  let making = 0;
  function setOut(): void {
    while (making < Math.max(1, lanes())) {
      const dish = phase === 'shut' || phase === 'closing' ? undefined : nextToBuild();
      if (!dish) return;
      making++;
      void make(dish).finally(() => {
        making--;
        setOut();
      });
    }
  }
  async function make(dish: RoomDish): Promise<void> {
    try {
      await plates.build(dish, pace);
      plates.tidy(new Set([...stands.values()].map((stand) => stand.place.dish.key)));
    } catch (error) {
      // (The room was closed half way: it is built the next time.)
      if ((error as Error).message === 'closed') return;
      console.error('Dish:', dish.name, error);
      failed.add(dish.key);
    }
    if (aim?.dish.key === dish.key) {
      words.write(aim.dish, saying(aim.dish), mode === 'mine');
      reframe();
      // (You were there before it was: now it comes in, the same way as any other.)
      if (cameFrom && mode === 'mine' && state === 'locked' && phase === 'open' && !stands.has(aim.key)) slideTo(aim, cameFrom);
    }
    wander();
    wake();
  }
  /** Your first dish is built ahead, while the room is still shut, so it is there when you come in. */
  let ahead = false;
  /**
   * A slice at a time: short ones between two pictures while anything moves, longer ones while it is still.
   * Ahead: only while the kitchen itself has nothing to do.
   */
  const pace: Pace = {
    next: () =>
      new Promise((resolve) => {
        const later = () => {
          if (phase !== 'shut') return window.setTimeout(() => resolve(12));
          if (host.busy()) return window.setTimeout(later, 500);
          if (typeof window.requestIdleCallback !== 'function') return window.setTimeout(() => resolve(6), 60);
          return window.requestIdleCallback((idle) => resolve(clamp(idle.timeRemaining() - 2, 4, 24)), { timeout: 800 });
        };
        if (phase !== 'shut' && frame) requestAnimationFrame(() => window.setTimeout(() => resolve(5)));
        else later();
      }),
    stop: () => {
      if (phase === 'closing' || (phase === 'shut' && !ahead)) throw new Error('closed');
    },
  };

  /* ---------- Each picture ---------- */

  const context: FrameContext = {
    lightDirection: new Vector3(),
    cameraPosition: new Vector3(),
    cameraRight: new Vector3(),
    objectCentre: new Vector3(),
    objectRadius: 1.4,
    groundY: 0,
    objectColours: FAMILIES['cream-crust'].colours,
    contacts: [],
    rimGlints: true,
    shadowTint: 1,
  };
  const paintFrame: PaintFrame = { lightScreen: new Vector2(0, 1), objectUv: new Vector2(0.5, 0.5), objectRadius: 0.2, objectBase: context.objectColours.base, pieces: [], horizonUv: null };
  // The lamp hangs in the room, not on the camera: shadows keep their side as you swoop and turn. Seen from
  // above it hangs lower, off to the far left, so every dish has a shadow to stand on.
  const LOW = new Vector3(-0.78, 0.62, -0.4).normalize();
  const UP = new Vector3(0, 1, 0);
  const lampFrame = new Quaternion().setFromEuler(new Euler(-(90 - 72) * DEG, 0, 0));

  const tone = () => ({ wall: new Color(), castShadow: new Color(), ambient: new Color() });
  const TONES = ['wall', 'castShadow', 'ambient'] as const;
  const now = tone();
  const goal = tone();
  const other = tone();
  let coloured = false;
  function coloursOf(room: string, into: typeof now): void {
    const { colours } = findPalette(room) ?? findPalette(BASE)!;
    for (const part of TONES) into[part].set(colours[part]);
  }
  const roomOf = (dish: RoomDish) => plates.get(dish)?.room ?? dish.room;
  /** The room takes the colour of the dish you are at; true while it is still changing. */
  function colour(seconds: number): boolean {
    if (mode === 'mine') {
      const along = row.along(cam.x);
      const a = Math.floor(along);
      coloursOf(roomOf(row.place(row.near(a)).dish), goal);
      coloursOf(roomOf(row.place(row.near(a + 1)).dish), other);
      for (const part of TONES) goal[part].lerp(other[part], smooth(along - a, 0, 1));
    } else coloursOf(BASE, goal);
    const one = only ?? (flight ? null : aim);
    if (one) {
      coloursOf(roomOf(one.dish), other);
      for (const part of TONES) goal[part].lerp(other[part], smooth(only ? alone.t : s.near.value, 0.15, 0.85));
    }
    const near = !coloured || calm() ? 1 : 1 - Math.exp(-seconds * (only ? 9 : state === 'row' && !flight ? 12 : 4.2));
    coloured = true;
    let gap = 0;
    for (const part of TONES) {
      now[part].lerp(goal[part], near);
      gap = Math.max(gap, Math.abs(now[part].r - goal[part].r) + Math.abs(now[part].g - goal[part].g) + Math.abs(now[part].b - goal[part].b));
    }
    if (gap <= 0.004 && phase !== 'closing') tint(`#${now.wall.getHexString()}`);
    return gap > 0.004;
  }

  /** The phone's own bar at the top, above the page, takes the colour of the room (and is white again at the table). */
  const bar = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  function tint(colour: string): void {
    if (bar && bar.content !== colour) bar.content = colour;
  }

  /** Point a camera the way this pose says. */
  function point(eye: PerspectiveCamera, at: Pose): void {
    const reach = Math.sin(at.polar) * at.far;
    eye.position.set(at.x + Math.sin(at.yaw) * reach, at.lift + Math.cos(at.polar) * at.far, at.z + Math.cos(at.yaw) * reach);
    eye.lookAt(at.x, at.lift, at.z);
    if (at.sx || at.sy) eye.setViewOffset(w, h, at.sx * w, at.sy * h, w, h);
    else eye.clearViewOffset();
    eye.updateMatrixWorld();
  }

  function draw(moving: boolean): void {
    point(camera, cam);
    setStands();
    const palette = findPalette(BASE)!;
    applyPalette(settings, { ...palette, colours: { ...palette.colours, wall: `#${now.wall.getHexString()}`, castShadow: `#${now.castShadow.getHexString()}`, ambient: `#${now.ambient.getHexString()}` } });
    roomUniforms.uHue.value.copy(now.wall);
    roomUniforms.uContact.value.copy(now.castShadow);
    roomUniforms.uEye.value.copy(camera.position);
    roomUniforms.uAt.value.set(cam.x, 0, cam.z);
    roomUniforms.uReach.value = Math.max(1, cam.far / 11);
    floor.position.set(cam.x, 0, cam.z);
    wall.position.copy(camera.position);
    ground.mesh.position.set(cam.x, 0, cam.z);
    const wide = Math.max(9, cam.far * Math.max(0.62, camera.aspect * 0.36));
    ground.mesh.scale.setScalar(Math.max(1, wide / 12));
    context.lightDirection
      .set(settings.light.direction.x, settings.light.direction.y, 0.5)
      .normalize()
      .applyQuaternion(lampFrame)
      .lerp(LOW, clamp((cam.far / lofty - 13) / 13, 0, 1) * (1 - s.lamp.value))
      .normalize()
      .applyAxisAngle(UP, s.swing.value);
    // What the lamp covers only grows and moves in steps, a little wider than you see: while you pan or turn,
    // the shadows are the same ones, so they are not drawn again (and their edges never shimmer).
    const lit = 9 * Math.pow(LAMP_STEP, Math.ceil(Math.log(wide / 9) / Math.log(LAMP_STEP) - 1e-6));
    const hop = lit / 8;
    light.target.position.set(Math.round(cam.x / hop) * hop, 0, Math.round(cam.z / hop) * hop);
    light.position.copy(light.target.position).addScaledVector(context.lightDirection, lit * 1.6 + 6);
    const shade = light.shadow.camera;
    if (Math.abs(shade.right - lit) > 0.01) {
      Object.assign(shade, { left: -lit, right: lit, top: lit, bottom: -lit, near: 0.5, far: lit * 3.6 + 12 });
      shade.updateProjectionMatrix();
      light.shadow.normalBias = 0.006 * Math.max(1, lit / 9);
    }
    light.target.updateMatrixWorld();

    const spots: { v: Vector3; gap: number }[] = [];
    let main: Stand | null = null;
    let mainGap = Infinity;
    const sliding = mode === 'mine' && locked() && !flight && phase === 'open';
    for (const stand of stands.values()) {
      const made = plates.get(stand.place.dish)!;
      const { group, centre, anchor } = stand.copy;
      const share = eased(stand.pop) * clear(stand.place);
      const size = made.scale * stand.scale * Math.max(0.001, share);
      const at = stand.off ?? stand.place;
      const turn = made.group.rotation.y + stand.turn;
      // Sliding by, it is moved over the page like a picture. Standing off to the side it would be seen from another
      // angle, and seem to turn as it comes. (Further off it moves further, so on the page all of it moves as much;
      // and only sideways, so its shadow stays on the floor.)
      const aside = sliding ? (at.x - cam.x) * Math.cos(cam.yaw) - (at.z - cam.z) * Math.sin(cam.yaw) : 0;
      group.visible = share > 0.01;
      // (Most stand still, however you move past them.)
      if (stand.size !== size || group.position.x !== at.x || group.position.z !== at.z || group.rotation.y !== turn || aside || stand.aside) {
        stand.size = size;
        stand.aside = aside;
        group.position.set(at.x - aside * Math.cos(cam.yaw), 0, at.z + aside * Math.sin(cam.yaw));
        group.rotation.y = turn;
        group.scale.setScalar(size);
        group.updateMatrix();
        if (aside) group.matrix.premultiply(lean.makeShear(0, 0, 0, 0, -aside / cam.far, 0).multiply(camera.matrixWorldInverse).premultiply(camera.matrixWorld));
        group.updateMatrixWorld(true);
      }
      centre.copy(made.centre).applyMatrix4(group.matrixWorld);
      v.copy(camera.position).sub(centre).normalize();
      half.copy(context.lightDirection).add(v).normalize();
      anchor.value.copy(centre).addScaledVector(half, made.radius * size);
      const gap = Math.hypot(at.x - cam.x, at.z - cam.z);
      if (gap < mainGap) (main = stand), (mainGap = gap);
      const widest = made.contacts.reduce((a, b) => (b.radius > a.radius ? b : a), made.contacts[0]);
      if (widest && group.visible) {
        v.copy(widest.centre).applyMatrix4(group.matrixWorld);
        spots.push({ v: new Vector3(v.x, v.z, widest.radius * size * (widest.soft ? -1 : 1)), gap });
      }
    }
    spots.sort((a, b) => a.gap - b.gap);
    roomUniforms.uSpots.value.forEach((spot, i) => (i < Math.min(SPOTS, spots.length) ? spot.copy(spots[i].v) : spot.set(0, 0, 0)));
    context.contacts = spots.slice(0, 4).map((spot) => spot.v);
    if (main) {
      const made = plates.get((main as Stand).place.dish)!;
      context.objectCentre.copy((main as Stand).copy.centre);
      context.objectRadius = made.radius * made.scale;
      context.objectColours = made.colours;
    }
    context.cameraPosition.copy(camera.position);
    context.cameraRight.setFromMatrixColumn(camera.matrixWorld, 0);
    look.update(settings, context);
    ground.update(settings.scene, context.lightDirection, true);
    light.castShadow = settings.scene.castShadow;

    const upward = new Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
    v.copy(context.objectCentre).project(camera);
    v2.copy(context.objectCentre).addScaledVector(context.lightDirection, context.objectRadius).project(camera);
    paintFrame.lightScreen.set((v2.x - v.x) * camera.aspect, v2.y - v.y);
    if (paintFrame.lightScreen.lengthSq() < 1e-6) paintFrame.lightScreen.set(0, 1);
    paintFrame.lightScreen.normalize();
    paintFrame.objectUv.set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5);
    v2.copy(context.objectCentre).addScaledVector(upward, context.objectRadius).project(camera);
    paintFrame.objectRadius = Math.abs(v2.y - v.y) * 0.5;
    paintFrame.objectBase = context.objectColours.base;
    paintFrame.pieces = context.contacts.map((spot) => {
      const foot = new Vector3(spot.x, 0, spot.y).project(camera);
      const top = new Vector3(spot.x, 0, spot.y).addScaledVector(upward, Math.abs(spot.z)).project(camera);
      return new Vector3(foot.x * 0.5 + 0.5, foot.y * 0.5 + 0.5, Math.abs(top.y - foot.y) * 0.5);
    });
    painter.moving = moving;
    if (painting) {
      // (In the card's frame nothing outside it is seen, so nothing outside it is painted.)
      painter.crop = framed && strokes ? host.strokes.frame : null;
      painter.render(renderer, scene, camera, settings, paintFrame, strokes ? host.strokes.room : null);
      if (strokes) host.strokes.step(renderer, strokes.t);
    }
    // (Nobody sees them unless they are stepped to: their places are only kept while they are, or at rest.)
    if (!moving || words.names.contains(document.activeElement)) nameThem();
  }

  /**
   * No names out on the floor, near or far: a dish's name only shows once you are locked on to it (the user,
   * 2026-12-25). These are for the keyboard and for screen readers, and show only when stepped to.
   */
  function nameThem(): void {
    for (const stand of stands.values()) {
      if (state !== 'above' && !stand.label) continue;
      if (!stand.label) {
        const label = document.createElement('button');
        Object.assign(label, { type: 'button', textContent: stand.place.dish.name });
        label.addEventListener('click', () => lock(stand.place));
        words.names.append(label);
        stand.label = label;
      }
      v.set(stand.place.x, 0, stand.place.z + HALF * 1.32).project(camera);
      stand.label.style.transform = `translate(${((v.x + 1) / 2) * w}px, ${((1 - v.y) / 2) * h}px) translate(-50%, 0)`;
    }
  }

  /** One step of everything that moves by itself; true while something does. */
  function advance(seconds: number): boolean {
    const was = s.high.value;
    let busy = false;
    for (const part of Object.values(s)) {
      if (calm()) part.set(part.goal);
      else busy = part.step(seconds) || busy;
    }
    for (const part of Object.values(left)) busy = part.step(seconds, 0.001) || busy;
    if (state === 'above' && s.high.value !== was) holdUnderPointer(Math.exp(was), Math.exp(s.high.value));
    if (state !== 'locked') drawnIn();
    // The words come as the dish settles into its place, so it never slides past behind them.
    else if (phase === 'open' && !words.telling && s.near.value > 0.9 && Math.hypot(s.ax.goal - s.ax.value, s.az.goal - s.az.value) < (stacked() ? 2 : 1)) words.tell();
    const to = pose();
    for (const part of PARTS) cam[part] = to[part] + left[part].value;
    return busy;
  }

  let frame = 0;
  let last = 0;
  let slow = 0;
  let adapt = true;
  /** (The motion checks do not look at the picture.) */
  let painting = true;
  function tick(time: number): void {
    frame = 0;
    if (phase === 'shut') return;
    const gap = last ? time - last : 16;
    const seconds = Math.min(0.05, gap / 1000);
    last = time;
    if (fingers.size >= 2 && phase === 'open') twoFingers();
    if (framed) Object.assign(cam, framed);
    let busy = flight || framed ? (s.lamp.step(seconds), true) : advance(seconds);
    busy = pops(seconds) || busy;
    const painted = !!strokes;
    brushOn(gap);
    // (That may have been the last of it: the canvas is back in its card.)
    if ((phase as string) === 'shut') return;
    busy = busy || painted;
    busy = colour(seconds) || busy;
    const handed = time - hands < 90;
    // A machine that cannot keep up gets a picture a little less sharp, once or twice, and keeps it.
    slow = busy && gap > 30 ? slow + 1 : Math.max(0, slow - 1);
    if (adapt && slow > 24 && quality > 0.4) {
      quality *= 0.62;
      slow = 0;
      measure();
    }
    draw(busy || handed);
    if (busy || handed || painter.roughLast) wake();
    else last = 0;
  }
  function wake(): void {
    if (!frame && phase !== 'shut') frame = requestAnimationFrame(tick);
  }

  /* ---------- Hands ---------- */

  const ray = new Raycaster();
  const table = new Plane(new Vector3(0, 1, 0), 0);
  const probe = new PerspectiveCamera(FOV);
  /** The spot on the floor under a point of the window, looked at like this. */
  function floorUnder(x: number, y: number, at: Pose): Vector3 | null {
    probe.aspect = camera.aspect;
    probe.updateProjectionMatrix();
    point(probe, at);
    ray.setFromCamera(new Vector2((x / w) * 2 - 1, 1 - (y / h) * 2), probe);
    const spot = ray.ray.intersectPlane(table, new Vector3());
    return spot && spot.distanceTo(probe.position) < Math.max(26, at.far * 2.4) ? spot : null;
  }
  const pointer = { x: 0, y: 0, on: false };
  /** Zooming in Community: what is under the pointer stays under it. */
  function holdUnderPointer(from: number, to: number): void {
    if (!pointer.on) return;
    const at = { x: s.x.value, z: s.z.value };
    const before = floorUnder(pointer.x, pointer.y, { ...above(from), ...at });
    const after = floorUnder(pointer.x, pointer.y, { ...above(to), ...at });
    if (before && after) shift(before.x - after.x, before.z - after.z);
  }
  function shift(x: number, z: number): void {
    s.x.value += x;
    s.x.goal += x;
    s.z.value += z;
    s.z.goal += z;
  }

  /** What zooming turns: the height over the field, or the step towards your dish. */
  const dial = () => (mode === 'all' ? s.high : s.zoom);
  const pullStart = () => (mode === 'all' ? Math.log(pullAt()) : 0);
  const pullEnd = () => (mode === 'all' ? Math.log(lockAt()) : ROW_PULL);
  const outmost = () => (mode === 'all' ? Math.log(high() * HIGHEST) : ROW_BACK);
  const pulled = (at: number) => clamp((pullStart() - at) / (pullStart() - pullEnd()), 0, 1);

  /**
   * The pull of a dish, while you are not locked on to it: the closer you come, the more the view turns to
   * the nearest one. The one it goes for only changes while the pull is still light, so it never wavers.
   */
  function drawnIn(): void {
    const pull = pulled(dial().value);
    if (mode === 'mine') {
      if (pull > 0 && !row.dishes[0].empty) aimAt(row.place(current));
    } else if (pull > 0) {
      const spot = (pointer.on && floorUnder(pointer.x, pointer.y, outside())) || new Vector3(s.x.value, 0, s.z.value);
      const best = field.nearest(spot.x, spot.z);
      const gap = (p: Place) => Math.hypot(p.x - spot.x, p.z - spot.z);
      if (!aim || (aim.key !== best.key && pull < 0.35 && gap(best) < gap(aim) * 0.75)) aimAt(best);
    }
    if (pull > 0 && aim) s.near.to(0.62 * Math.pow(pull, 1.4), 10);
    else if (s.near.goal > 0) s.near.to(0, 7);
    else if (aim && s.near.value === 0) aim = null;
  }

  let waiting = 0;
  /** Left between two places, it makes up its mind: in, or back out. */
  function decide(): void {
    window.clearTimeout(waiting);
    if (state === 'locked') return swipeBack(), void s.tug.to(0, 9), wake();
    const at = dial();
    // (Fingers that were still moving as they lifted: it glides on a little.)
    const speed = clamp(zoomSpeed(), -5, 5);
    if (speed) at.throw(speed, 7);
    zoomTrail = [];
    if (at.goal > outmost()) at.to(outmost(), 9);
    const pull = pulled(at.goal);
    if (pull > HALFWAY && aim) return lock(aim);
    if (pull > 0) at.to(pullStart(), 7);
    wake();
  }

  /** One gesture does one thing: the rest of the same pinch, or of the same roll of the wheel, does nothing more. */
  let spent = false;
  let tugged = 0;
  /** The last few moments of a pinch: the view keeps its speed when the fingers let go, or a dish catches it. */
  let zoomTrail: { t: number; at: number }[] = [];
  function zoomSpeed(): number {
    const [first, last] = [zoomTrail[0], zoomTrail[zoomTrail.length - 1]];
    if (!first || last === first || performance.now() - last.t > 70 || calm()) return 0;
    return ((last.at - first.at) / Math.max(30, last.t - first.t)) * 1000;
  }
  /** `live`: fingers on the glass, so it follows them exactly. */
  function zoomBy(factor: number, live: boolean): void {
    if (spent || phase !== 'open' || (flight && !live)) return;
    const by = Math.log(factor);
    hands = performance.now();
    if (state === 'locked') {
      // It holds on to you a little before it lets go. (One of yours never does: it only gives.)
      tugged = clamp(tugged + by, -0.5, 1);
      s.tug.to(rubber(tugged, 0, 0, GIVE), 16);
      if (tugged > 0.16 && mode === 'all') {
        spent = true;
        release();
      }
      return wake();
    }
    understood();
    const at = dial();
    // Past the furthest out it gives a little, less and less, and comes back when you let go.
    const past = at.goal - outmost();
    const wants = past > 0 ? outmost() + (past * GIVE) / Math.max(0.001, GIVE - past) + by : at.goal + by;
    const to = rubber(Math.max(pullEnd(), wants), -Infinity, outmost(), GIVE);
    if (live) {
      at.set(to);
      zoomTrail.push({ t: performance.now(), at: to });
      while (zoomTrail.length > 2 && zoomTrail[zoomTrail.length - 1].t - zoomTrail[0].t > 90) zoomTrail.shift();
      drawnIn();
    } else at.to(to, 14);
    if (pulled(to) >= CAUGHT) {
      if (!aim) drawnIn();
      if (aim) {
        spent = true;
        if (live) at.throw(clamp(zoomSpeed(), -6, 0), 7);
        return lock(aim);
      }
    }
    window.clearTimeout(waiting);
    if (!live) waiting = window.setTimeout(decide, to > outmost() ? 90 : 420);
    wake();
  }

  let rolled = 0;
  let rolling = 0;
  let aside = 0;
  let sidestepped = 0;
  let hardest = 0;
  element.addEventListener(
    'wheel',
    (event) => {
      event.preventDefault();
      if (phase !== 'open') return;
      const time = performance.now();
      // (Firefox counts in lines.)
      const unit = event.deltaMode === 1 ? 18 : 1;
      const [dx, dy] = [event.deltaX * unit, event.deltaY * unit];
      const fresh = time - rolled > SAME_GESTURE;
      rolled = time;
      Object.assign(pointer, { x: event.clientX, y: event.clientY, on: true });
      // Sideways over your own dishes: on to the next. One swipe, one dish: the last of it only runs out.
      if (mode === 'mine' && Math.abs(dx) > Math.abs(dy) * 1.2) {
        if (fresh || Math.abs(dx) > Math.abs(sidestepped) * 1.8 + 12) (aside = 0), (sidestepped = 0), (hardest = 0);
        if (sidestepped) return void (sidestepped = dx);
        aside = clamp(aside + dx, -400, 400);
        hardest = Math.max(hardest, Math.abs(dx));
        window.clearTimeout(waiting);
        const by = Math.sign(aside);
        if (leads(by) && Math.abs(aside) > 40) return (sidestepped = dx), step(by);
        // (No more that way: it gives, and is back in its place as soon as the push is over.)
        if (!leads(by) && Math.abs(dx) < hardest * 0.5) return (sidestepped = dx), swipeBack();
        swipeTo(-aside);
        waiting = window.setTimeout(() => ((aside = 0), swipeBack()), 140);
        return;
      }
      if (!dy) return;
      if (fresh || Math.sign(dy) !== rolling) (spent = false), (tugged = 0);
      rolling = Math.sign(dy);
      // (Two fingers pinching on a trackpad arrive as a wheel with ctrl down, in much smaller steps.)
      zoomBy(Math.exp(clamp(dy, -60, 60) * (event.ctrlKey ? 0.0105 : 0.0028)), false);
      if (state === 'locked') (window.clearTimeout(waiting), (waiting = window.setTimeout(() => ((tugged = 0), decide()), SAME_GESTURE)));
    },
    { passive: false },
  );

  const fingers = new Map<number, { x: number; y: number }>();
  let held = false;
  let moved = 0;
  let pinch = 0;
  let pinched = false;
  /** Over your dishes two fingers do one thing: they swipe on to the next, or they pinch. The first bit of the move decides. */
  let both: 'slide' | 'pinch' | null = null;
  let slid = 0;
  let grip: Vector3 | null = null;
  let from = { x: 0, y: 0 };
  /** The last few places of the finger, to know how fast it let go. */
  let trail: { t: number; x: number; y: number; at: [number, number] }[] = [];
  /** When a hand last moved something: the picture is painted roughly until it rests. */
  let hands = -1e9;
  let over = false;

  /** Whatever was going on under the fingers is over. */
  function settleHands(): void {
    window.clearTimeout(waiting);
    held = false;
    tugged = 0;
    canvas.classList.remove('held');
  }
  const middle = () => {
    const [a, b] = [...fingers.values()];
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, wide: Math.max(24, Math.hypot(a.x - b.x, a.y - b.y)) };
  };
  /** Both fingers, as they are for this picture. */
  function twoFingers(): void {
    const at = middle();
    const factor = pinch / at.wide;
    if (factor === 1 && at.x === from.x && at.y === from.y) return;
    hands = performance.now();
    if (state === 'above' && !spent) {
      // Like a map: both the zoom and the spot between your fingers follow them.
      Object.assign(pointer, { x: at.x, y: at.y, on: true });
      zoomBy(factor, true);
      const spot = grip && state === 'above' ? floorUnder(at.x, at.y, outside()) : null;
      if (spot && grip) shift(grip.x - spot.x, grip.z - spot.z);
    } else if (mode === 'mine' && !spent) {
      if (!both) {
        const [aside, spread] = [Math.abs(at.x - from.x), Math.abs(at.wide - pinch)];
        if (Math.max(aside, spread) < 12) return;
        both = aside > spread ? 'slide' : 'pinch';
        slid = 0;
        if (both === 'slide') return void ((from = { x: at.x, y: at.y }), (pinch = at.wide));
      }
      if (both === 'pinch') zoomBy(factor, true);
      else {
        slid += at.x - from.x;
        swipeTo(slid);
        if (Math.abs(slid) > 40 && leads(-Math.sign(slid))) (spent = true), step(-Math.sign(slid));
      }
    } else zoomBy(factor, true);
    pinch = at.wide;
    from = { x: at.x, y: at.y };
  }
  /** How far a finger turns the dish: what is under it stays under it, near enough. */
  const turning = () => 1.3 / Math.max(90, (HALF * lens()) / cam.far);
  const tiltRange = (): [number, number] => {
    const rest = state === 'locked' ? TILT : BESIDE;
    return [HIGHEST_TILT - rest, LOWEST - rest];
  };

  function dishAt(x: number, y: number): Stand | null {
    const spot = floorUnder(x, y + (state === 'above' ? 0 : h * 0.03), cam);
    if (!spot) return null;
    let best: Stand | null = null;
    let gap = HALF * 1.15;
    for (const stand of stands.values()) {
      const distance = Math.hypot(stand.place.x - spot.x, stand.place.z - spot.z);
      if (distance < gap && stand.pop > 0.6 && clear(stand.place) > 0.5) (best = stand), (gap = distance);
    }
    return best;
  }
  const onControl = (event: Event) => event.target instanceof Element && !!event.target.closest('a, button, input');

  // Fingers count wherever they land, on the words and the buttons too: on a phone the words take up the
  // lower half, just where two thumbs pinch. One finger on a button is still that button's.
  element.addEventListener('pointerdown', (event) => {
    if (phase !== 'open' || (event.pointerType === 'mouse' && event.button !== 0)) return;
    // (A first finger: any still on the list was lost on the way.)
    if (event.isPrimary) (fingers.clear(), (pinched = false));
    fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (fingers.size === 2) {
      const at = middle();
      pinch = at.wide;
      Object.assign(pointer, { x: at.x, y: at.y, on: true });
      pinched = true;
      spent = false;
      tugged = 0;
      zoomTrail = [];
      both = null;
      window.clearTimeout(waiting);
      if (flight) catchFlight();
      stop();
      grip = state === 'above' ? floorUnder(at.x, at.y, outside()) : null;
      from = { x: at.x, y: at.y };
      trail = [];
      return;
    }
    if (fingers.size > 2 || onControl(event)) return;
    try {
      canvas.setPointerCapture(event.pointerId);
    } catch {
      /* already gone */
    }
    held = true;
    moved = 0;
    pinched = false;
    if (flight) catchFlight();
    if (state !== 'locked') stop();
    grip = state === 'above' ? floorUnder(event.clientX, event.clientY, cam) : null;
    from = { x: event.clientX, y: event.clientY };
    trail = [];
    canvas.classList.add('held');
  });
  /** A finger on something that glides: it stands still under it. */
  function stop(): void {
    for (const part of [s.x, s.z]) part.set(part.value);
    if (state !== 'above') for (const part of [s.yaw, s.tilt]) part.set(part.value);
  }

  window.addEventListener('pointermove', (event) => {
    if (phase !== 'open') return;
    if (fingers.has(event.pointerId)) fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    // (Two fingers are reported one after the other: they are read together, once for each picture.)
    if (fingers.size >= 2) return wake();
    if (!held) {
      if (event.pointerType !== 'mouse' || event.target !== canvas || flight) return;
      const found = state === 'locked' ? null : dishAt(event.clientX, event.clientY);
      const can = !!found && !found.place.dish.empty;
      if (can !== over) canvas.classList.toggle('over', (over = can));
      return;
    }
    if (pinched) return;
    const time = performance.now();
    const dx = event.clientX - from.x;
    const dy = event.clientY - from.y;
    moved = Math.max(moved, Math.hypot(dx, dy));
    if (moved < 5) return;
    if (!trail.length && state !== 'above') {
      // (The first few pixels only told a drag from a tap: it starts from here, without a jump.)
      from = { x: event.clientX, y: event.clientY };
      trail.push({ t: time, x: event.clientX, y: event.clientY, at: [s.yaw.value, s.tilt.value] });
      return;
    }
    understood();
    hands = time;
    if (state === 'above') {
      const spot = floorUnder(event.clientX, event.clientY, cam);
      if (!spot || !grip) return;
      const most = cam.far * 0.2;
      shift(clamp(grip.x - spot.x, -most, most), clamp(grip.z - spot.z, -most, most));
      for (const part of PARTS) cam[part] = pose()[part] + left[part].value;
      trail.push({ t: time, x: 0, y: 0, at: [s.x.value, s.z.value] });
    } else {
      // Your dish, or the one you are locked on to: a drag looks round it, from any side and any height.
      const [least, most] = tiltRange();
      const k = turning();
      s.yaw.set(s.yaw.value - dx * k);
      // (Past the lowest or the highest it follows less and less, and comes back when you let go.)
      s.tilt.set(pull(s.tilt.value, -dy * k * 0.8, least, most, s.tilt.value > (least + most) / 2 ? 0.06 : 0.14));
      from = { x: event.clientX, y: event.clientY };
      trail.push({ t: time, x: 0, y: 0, at: [s.yaw.value, s.tilt.value] });
    }
    while (trail.length > 2 && time - trail[0].t > 90) trail.shift();
    wake();
  });

  /** How fast the finger was going when it let go (per second, both ways). */
  function pushOff(): [number, number] {
    const end = trail[trail.length - 1];
    const start = trail[0];
    if (!start || end === start || performance.now() - end.t > 60 || calm()) return [0, 0];
    const seconds = Math.max(0.012, (end.t - start.t) / 1000);
    return [(end.at[0] - start.at[0]) / seconds, (end.at[1] - start.at[1]) / seconds];
  }
  const drop = (event: PointerEvent) => {
    const two = fingers.size === 2 && fingers.has(event.pointerId);
    if (two && phase === 'open') twoFingers();
    fingers.delete(event.pointerId);
    if (phase !== 'open') return;
    if (two) {
      tugged = 0;
      grip = null;
      decide();
    }
    if (!held || fingers.size) return;
    held = false;
    canvas.classList.remove('held');
    if (moved < 5) {
      if (pinched || event.type !== 'pointerup') return;
      const found = dishAt(event.clientX, event.clientY);
      if (state === 'locked') {
        if (mode === 'mine') return wake();
        // Beside the dish: out again. (Not on its words: a tap there means nothing.)
        const box = recipe.getBoundingClientRect();
        const onWords = event.clientX > box.left - 16 && event.clientX < box.right + 16 && event.clientY > box.top - 16 && event.clientY < box.bottom + 16;
        if (!found && !onWords) release();
      } else if (found) lock(found.place);
      return wake();
    }
    if (pinched) return;
    const [a, b] = pushOff();
    if (state === 'above') {
      s.x.throw(clamp(a, -60, 60), 2.9);
      s.z.throw(clamp(b, -60, 60), 2.9);
    } else {
      const [least, most] = tiltRange();
      s.yaw.throw(clamp(a, -8, 8), 4);
      s.tilt.throw(clamp(b, -5, 5), 3.6);
      s.tilt.to(clamp(s.tilt.goal, least, most), s.tilt.goal < least || s.tilt.goal > most ? 7 : 3.6);
    }
    wake();
  };
  window.addEventListener('pointerup', drop);
  window.addEventListener('pointercancel', drop);
  // A pinch that began on a button must not press it as the fingers lift; and the page itself never zooms (iPhone).
  element.addEventListener(
    'click',
    (event) => {
      if (pinched && onControl(event)) (event.preventDefault(), event.stopPropagation());
      pinched = false;
    },
    true,
  );
  document.addEventListener('gesturestart', (event) => phase !== 'shut' && event.preventDefault());

  window.addEventListener('keydown', (event) => {
    if (phase !== 'open' || event.target instanceof HTMLInputElement || event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key === 'Escape') return state === 'locked' && mode === 'all' ? release() : close();
    const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (!by) return;
    event.preventDefault();
    understood();
    if (mode === 'mine') {
      if (by[0]) return step(by[0]);
      const [least, most] = tiltRange();
      s.tilt.to(clamp(s.tilt.goal + by[1] * 0.22, least, most), 7);
    } else if (state === 'locked' && aim) {
      lock(field.place(aim.i + by[0], aim.j + by[1]));
    } else {
      s.x.to(s.x.goal + by[0] * FIELD.x, 7);
      s.z.to(s.z.goal + by[1] * FIELD.z, 7);
    }
    wake();
  });

  /* ---------- In and out ---------- */

  /** The dish in the room, seen just as it is on the card: the same place, the same size, the same side. */
  function onCard(card: CardView, place: Place): Pose {
    return { x: place.x, z: place.z, far: ((plates.get(place.dish)?.half ?? HALF) * lens()) / Math.max(20, card.half), polar: card.polar, yaw: card.yaw, sx: 0.5 - card.x / w, sy: 0.5 - card.y / h, lift: 0 };
  }
  const cut = (card: CardView, t: number) => {
    const sides = [card.top, w - card.left - card.width, h - card.top - card.height, card.left].map((side) => `${(Math.max(0, side) * t).toFixed(1)}px`);
    element.style.clipPath = t > 0 ? `inset(${sides.join(' ')})` : '';
  };
  const lampOnCard = { left: 0, right: 0, top: 0, bottom: 0, near: 0, far: 0 };
  let lampBias = 0;
  /** The lamp hangs in here now; the kitchen's own settings for it are kept. */
  function borrowLamp(): void {
    const { camera: shade } = light.shadow;
    for (const side of Object.keys(lampOnCard) as (keyof typeof lampOnCard)[]) lampOnCard[side] = shade[side];
    lampBias = light.shadow.normalBias;
    scene.add(light, light.target);
  }
  function returnLamp(): void {
    Object.assign(light.shadow.camera, lampOnCard);
    light.shadow.camera.updateProjectionMatrix();
    light.shadow.normalBias = lampBias;
  }

  /**
   * The browser's history knows which room it is, so a phone's Back closes it; the page's address stays the
   * same. (It once ended in #my-dishes in here, and a page put on the home screen from the room opened there
   * for good: the user, 2026-12-25.) It is a nicety: where history may not be touched, the room works without.
   */
  function mark(how: 'pushState' | 'replaceState', which: RoomMode | null): boolean {
    try {
      history[how](which && { room: which }, '', location.pathname + location.search);
      return true;
    } catch {
      return false;
    }
  }
  const marked = () => ((history.state as { room?: RoomMode } | null)?.room ?? null);
  /** The room has an entry of its own in the browser's history, so a phone's Back closes it. */
  let entered = false;

  function open(next: RoomMode, options: { at?: string; pushed?: boolean } = {}): void {
    if (phase !== 'shut') return;
    phase = 'open';
    arriving = true;
    Object.assign(settings.brush, structuredClone(host.brush()));
    readShelf();
    void community.refresh().then((more) => more && phase !== 'shut' && comeIn());
    mode = next;
    state = next === 'mine' ? 'row' : 'above';
    aim = guest = null;
    const at = options.at ? row.dishes.findIndex((dish) => dish.key === options.at) : -1;
    current = at >= 0 ? at : row.near(Math.max(0, Math.min(current, row.dishes.length - 1)));
    row.put(current, 0, 0);
    field.put(0, 0, 0);
    for (const part of Object.values(s)) part.set(0);
    for (const part of Object.values(left)) part.set(0);

    const card = host.card();
    host.lend();
    borrowLamp();
    words.view.append(canvas);
    element.hidden = false;
    element.style.opacity = '';
    document.documentElement.classList.add('in-room');
    measure();
    s.high.set(Math.log(high()));
    s.lamp.set(next === 'mine' ? 1 : 0);
    s.lift.set(liftOf(row.place(current).dish));
    coloured = false;
    pointer.on = false;
    settleHands();
    words.hush();
    words.noHint();
    if (next === 'mine') settleIn();
    else tellRow();
    sync();
    element.focus({ preventScroll: true });
    entered = !options.pushed && mark('pushState', next);

    const settled = () => {
      arriving = false;
      arrival = null;
      only = null;
      element.style.clipPath = '';
      element.style.opacity = '';
      element.dataset.open = '';
      wander();
      setOut();
    };
    Object.assign(cam, pose());
    framed = only = null;
    colour(0);
    // (Less motion asked for, or its paint is not mixed yet: a quick fade.)
    if (calm() || !host.strokes.ready) {
      wide.t = 0;
      draw(false);
      element.dataset.open = '';
      if (locked()) words.tell();
      arrival = gsap.fromTo(element, { opacity: 0 }, { opacity: 1, duration: 0.28, ease: EASE.fade, onComplete: settled });
      return setOut();
    }
    // First it is a picture in the card's frame: the dish, just where the ingredients are, painted in over them.
    // Then the frame opens out into the room, while you glide to the dish's side (or up over everyone's).
    const place = mode === 'mine' ? row.place(current) : field.nearest(0, 0);
    framed = onCard(card, place);
    Object.assign(cam, framed);
    wide.t = 1;
    // (Over everyone's: that dish alone, until the frame opens.)
    only = mode === 'all' ? place : null;
    alone.t = 1;
    coloured = false;
    colour(0);
    cut(card, 1);
    const grow = () => {
      host.holdPage();
      document.documentElement.classList.add('room-over');
      fly(0.8)!.call(() => locked() && words.tell(), undefined, 0.56);
      // (By itself, whatever becomes of the flight.)
      arrival = gsap
        .timeline({ onComplete: settled })
        .to(wide, { t: 0, duration: 0.8, ease: EASE.swap, onUpdate: () => cut(card, wide.t) }, 0)
        .to(alone, { t: 0, duration: 0.8, ease: EASE.swap }, 0)
        .call(() => void (element.dataset.open = ''), undefined, 0.47);
    };
    // (The page is all there still, but for its painting: a press on it counts, and puts this off.)
    pageFree = host.freePage();
    paintOver(card, IN_SECONDS, null, () => undefined, [[0.6, grow]]);
    setOut();
  }

  function close(): void {
    if (phase !== 'open') return;
    phase = 'closing';
    // (Hardly in yet: it turns round from where it is.)
    arrival?.kill();
    arrival = null;
    arriving = false;
    painter.crop = null;
    host.atTable();
    delete element.dataset.open;
    tint('#ffffff');
    words.hush();
    words.noHint();
    settleHands();
    fingers.clear();
    // The card's picture, if it is another by now, is painted in passing (nothing of it is seen in here).
    if (host.stale()) {
      returnLamp();
      host.still();
      borrowLamp();
      measure();
    }
    if (entered) history.back();
    else if (marked()) mark('replaceState', null);
    entered = false;

    const done = () => {
      phase = 'shut';
      flight?.kill();
      flight = framed = only = null;
      cancelAnimationFrame(frame);
      frame = last = 0;
      if (strokes) endStrokes();
      // (The table is painted whole again.)
      painter.crop = null;
      finish = null;
      gsap.killTweensOf(element);
      element.hidden = true;
      element.style.clipPath = element.style.opacity = element.style.pointerEvents = '';
      for (const [key, stand] of stands) takeAway(key, stand);
      document.documentElement.classList.remove('in-room', 'room-over');
      returnLamp();
      host.takeBack();
      const back = again;
      again = null;
      if (back) open(back, { pushed: true });
    };
    // The page is there already: a press on it is not lost, it finishes this at once.
    finish = done;
    element.style.pointerEvents = 'none';
    host.freePage();
    if (strokes && wide.t === 1) {
      // (Only a picture in its frame yet: the strokes come off again.)
      Object.assign(strokes, { back: true, done });
      return draw(true), wake();
    }
    const push = flight ? drift : still();
    // (Locked on to one already: the others are away, and stay so.)
    if (!only) alone.t = flight || !aim ? 0 : clamp(s.near.value, 0, 1);
    flight?.kill();
    flight = null;
    if (calm() || !host.strokes.ready) {
      document.documentElement.classList.remove('room-over');
      draw(false);
      return void gsap.to(element, { opacity: 0, duration: 0.24, ease: EASE.fade, onComplete: () => phase === 'closing' && done() });
    }
    // First on to one dish (the one you are at; over the field, the nearest that stands there): the others clear away
    // and the room takes its colour. The card's frame closes round it, with the dish where the ingredients are. There,
    // as a picture in its frame, they are painted in over it.
    const card = host.card();
    only ??= aim ?? (mode === 'mine' ? row.place(current) : nearestUp());
    // (Not all the way in: not as long on the way out.)
    const share = 1 - 0.5 * wide.t;
    // (From up over the field you see it settle on the dish before the frame closes.)
    const first = 0.24 * (1 - alone.t);
    const to = onCard(card, only);
    s.lamp.to(1, 5);
    cam.yaw = Math.atan2(Math.sin(cam.yaw), Math.cos(cam.yaw));
    const small = () => {
      flight = null;
      framed = to;
      paintOver(card, OUT_SECONDS, host.cardPicture(), done);
    };
    const seconds = 0.62 * share;
    flight = gsap
      .timeline({ onUpdate: wake, onComplete: small })
      .to(alone, { t: 1, duration: Math.max(0.01, (0.2 + first) * share), ease: 'none' }, 0)
      .to(wide, { t: 1, duration: seconds, ease: EASE.swap, onUpdate: () => cut(card, wide.t) }, first)
      // The page's words are back as the room leaves them free.
      .call(() => document.documentElement.classList.remove('room-over'), undefined, first + 0.3 * share);
    glide(flight, to, seconds + first * 0.5, push);
    draw(true);
    wake();
  }
  /** Over the field: the dish nearest the middle of what you see, of those that are really there. */
  function nearestUp(): Place {
    const by = (p: Place) => Math.hypot(p.x - cam.x, p.z - cam.z);
    const up = [...stands.values()].filter((stand) => stand.pop > 0.5 && stand.grow >= 0).map((stand) => stand.place);
    return up.sort((a, b) => by(a) - by(b))[0] ?? field.nearest(cam.x, cam.z);
  }
  /** Asked for again, by the browser's Forward, while it was still going. */
  let again: RoomMode | null = null;
  /** While the room goes: how to be done with it now. */
  let finish: (() => void) | null = null;
  let pageFree = false;
  window.addEventListener(
    'pointerdown',
    (event) => {
      const on = event.target as Node | null;
      // (On its way in and only a picture yet: a press elsewhere on the page means that instead.)
      if (phase === 'open' && arriving && pageFree && strokes && wide.t === 1 && !element.contains(on) && !host.door.contains(on)) close();
      finish?.();
    },
    true,
  );

  // The browser's own Back: from a recipe to the dishes, from the dishes to the table.
  window.addEventListener('popstate', () => {
    const next = marked();
    if (phase === 'shut') return void (next && open(next, { pushed: true }));
    // (Forward again while it is on its way out: it comes back in as soon as it is out.)
    if (phase === 'closing') return void (again = next);
    if (phase !== 'open') return;
    if (next) return setMode(next);
    entered = false;
    if (state !== 'locked' || mode === 'mine') return close();
    release();
    entered = mark('pushState', mode);
  });

  new ResizeObserver(() => {
    if (phase === 'shut' || phase === 'closing' || (w === element.clientWidth && h === element.clientHeight)) return;
    measure();
    if (mode === 'mine') s.lift.set(liftOf(row.place(current).dish));
    if (aim) {
      reframe();
      for (const part of [s.far, s.sx, s.sy]) part.set(part.goal);
    }
    if (!flight) Object.assign(cam, pose());
    draw(false);
    wake();
  }).observe(element);
  /** The words changed size under us (their letters arrived late): measure again. */
  document.fonts.addEventListener('loadingdone', () => phase === 'open' && reframe());

  let warmed = false;
  function warm(): void {
    if (phase !== 'shut') return;
    if (!warmed) {
      warmed = true;
      void community.refresh();
      const before = renderer.getRenderTarget();
      renderer.setRenderTarget(painter.underpainting);
      void renderer.compileAsync(scene, camera).catch(() => undefined);
      renderer.setRenderTarget(before);
    }
    const [first] = shelf.all();
    const dish = first && toRoom(first, '');
    if (!dish || ahead || plates.has(dish) || failed.has(dish.key)) return;
    ahead = true;
    const done = () => void (ahead = false);
    plates.build(dish, pace).then(done, (error: Error) => (done(), error.message === 'closed' || failed.add(dish.key)));
  }
  return {
    open,
    close,
    get isOpen() {
      return phase !== 'shut';
    },
    warm,
    adopt: (dish, subject, plated) => plates.adopt(dishKey(dish), subject, plated),
    test: {
      lock: (i = 0, j = 0) => lock(mode === 'mine' ? row.place(i) : field.place(i, j)),
      release,
      warm,
      step,
      setMode,
      steady: () => void (adapt = false),
      hold: (t: number | null) => ((stopped = t), wake()),
      paint: (on: boolean) => ((painting = on), wake()),
      /** One picture, just as it is now (for the performance checks). */
      picture: () => draw(true),
      sharp: (value: number) => ((quality = value), (adapt = false), measure(), wake()),
      where: () => ({
        phase: arriving ? 'opening' : phase,
        mode,
        state,
        current,
        x: +cam.x.toFixed(2),
        z: +cam.z.toFixed(2),
        far: +cam.far.toFixed(2),
        polar: +(cam.polar / DEG).toFixed(1),
        yaw: +(cam.yaw / DEG).toFixed(1),
        near: +s.near.value.toFixed(3),
        pull: +pulled(dial().value).toFixed(2),
        aim: aim?.dish.name ?? null,
        standing: [...stands.values()].find((stand) => Math.hypot(stand.place.x - cam.x, stand.place.z - cam.z) < 0.2 && stand.pop > 0.9)?.place.dish.name ?? null,
        stands: stands.size,
        ups: [...stands.values()].filter((stand) => eased(stand.pop) * clear(stand.place) > 0.02).length,
        built: [...row.dishes, ...field.dishes].filter((dish) => plates.has(dish)).length,
        ready: plates.count,
        busy: !!frame || making > 0,
        moving: !!frame,
        quality,
      }),
    },
  };
}
