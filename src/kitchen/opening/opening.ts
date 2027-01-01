import { STILLS } from '../stills';
import { paintCoats, type Coats } from './coats';

/**
 * How the kitchen opens (the user, 2027-01-01, drawn in Paper): "start of with the box centered....paint strokes come
 * in...then forage...then it moves and all the ui comes in". And after the loader of mesq.me/jelly-painting: the picture
 * is there from the start, pale, with the rough edge of paint on paper, and the colour comes over it from left to right.
 *
 *   0 s       the pale picture, alone in the middle of the window (kitchen.html sets `opening` on the body first)
 *   0 s       its colour is brushed on, left to right
 *   1.1 s     "Forage" comes in over it
 *   ~1.7 s    the right edge is reached; picture and name glide to their place, its edge turning straight, and the
 *             tray, the order and the buttons come in one after another while they do
 *
 * The colour is also how far the kitchen is: until that stands ready it slows down short of the edge. A tap or a key
 * goes straight to the end. Not with less motion, nor on a test link: there the page simply stands there.
 */
const body = document.body;
const card = document.getElementById('card') as HTMLElement;
/** How long the real painting may keep us waiting once the rest is there (ms): the picture under the strokes is the same. */
const PATIENCE = 1500;
/** When everything that comes in has come in (ms, kitchen.css). */
const ARRIVED = 1500;

let on = body.classList.contains('opening');
/** The ingredient it paints, for the tray to start with. */
export const first: string | undefined = on ? pick(Object.keys(STILLS)) : undefined;
/** While it plays the table keeps still: it is to look just as it is painted. */
export const isOpening = (): boolean => on;

function pick(ids: string[]): string {
  return ids[Math.floor(Math.random() * ids.length)];
}

let [laid, painted, done, late] = [false, false, false, false];
let whenOpen: () => void = () => {};
/** The kitchen stands ready behind it. `then`: what to do once the page is open. */
export function kitchenLaid(then: () => void): void {
  laid = true;
  whenOpen = then;
  if (!on) return then();
  window.setTimeout(() => ((late = true), finish()), PATIENCE);
  finish();
}
/** The table has its real picture. */
export function tablePainted(): void {
  if (painted) return;
  painted = true;
  finish();
}

let close: () => void = () => {};
let lastStretch: () => void = () => {};
function finish(): void {
  if (!on || !laid || !(painted || late)) return;
  if (!done) return lastStretch();
  on = false;
  close();
  // (The card's place is a transition, and what comes in are short animations: kitchen.css.)
  body.classList.replace('opening', 'opened');
  delete body.dataset.named;
  window.setTimeout(() => body.classList.remove('opened'), ARRIVED);
  whenOpen();
}

/** The rough edge of paint on paper: the page's white, over the picture's straight sides. */
function roughEdge(w: number, h: number, sharp: number): HTMLCanvasElement {
  const edge = Object.assign(document.createElement('canvas'), { className: 'opening-edge', width: Math.round(w * sharp), height: Math.round(h * sharp) });
  const x = edge.getContext('2d') as CanvasRenderingContext2D;
  x.scale(sharp, sharp);
  // (How far in it lies: slow waves, a quick tremble and the grain of the paper on top of each other.)
  const deep = Math.max(5, w * 0.018);
  const phase = [0, 0, 0, 0].map(() => Math.random() * 9);
  const inset = (along: number, side: number) => deep * (0.5 + 0.26 * Math.sin(along * 0.021 + phase[side]) + 0.14 * Math.sin(along * 0.083 + phase[side] * 2) + 0.34 * (Math.random() - 0.5));
  const round = deep * 2.2;
  x.fillStyle = getComputedStyle(body).backgroundColor;
  x.beginPath();
  x.rect(-1, -1, w + 2, h + 2);
  const points: [number, number][] = [];
  const corner = (along: number, long: number) => Math.max(0, round - Math.min(along, long - along)) ** 2 / round / 2;
  // (Each side starts and ends a little in, so two never cross in the corner.)
  const near = deep * 1.3;
  for (let a = near; a < w - near; a += 1.5) points.push([a, inset(a, 0) + corner(a, w)]);
  for (let a = near; a < h - near; a += 1.5) points.push([w - inset(a, 1) - corner(a, h), a]);
  for (let a = w - near; a > near; a -= 1.5) points.push([a, h - inset(a, 2) - corner(a, w)]);
  for (let a = h - near; a > near; a -= 1.5) points.push([inset(a, 3) + corner(a, h), a]);
  points.forEach(([px, py], i) => (i ? x.lineTo(px, py) : x.moveTo(px, py)));
  x.closePath();
  x.fill('evenodd');
  return edge;
}

/** Start: called before the kitchen itself is even fetched. */
export function open(): void {
  if (!on || !first) return;
  const sheet = Object.assign(document.createElement('div'), { className: 'card-strokes' });
  sheet.setAttribute('aria-hidden', 'true');
  const canvas = document.createElement('canvas');
  const sharp = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(card.clientWidth * sharp);
  canvas.height = Math.round(card.clientHeight * sharp);
  const ghost = Object.assign(new Image(), { className: 'opening-ghost', alt: '' });
  sheet.append(ghost, canvas, roughEdge(card.clientWidth, card.clientHeight, sharp));
  card.append(sheet);

  let coats: Coats | null = null;
  const tell = (what: 'named' | 'done') => {
    if (what === 'named') return void (body.dataset.named = '');
    body.dataset.named = '';
    if (done) return;
    done = true;
    finish();
  };
  const begin = async () => {
    const picture = ghost;
    picture.fetchPriority = 'high';
    picture.src = STILLS[first];
    await picture.decode();
    sheet.dataset.there = '';
    if (!on) return;
    if (typeof Worker === 'function' && 'transferControlToOffscreen' in canvas && typeof createImageBitmap === 'function') {
      const bitmap = await createImageBitmap(picture);
      const worker = new Worker(new URL('./opening.worker.ts', import.meta.url), { type: 'module', name: 'forage-opening' });
      worker.onmessage = ({ data }: MessageEvent<'named' | 'done'>) => tell(data);
      // (No lane after all: it opens without the strokes, never with a blank card.)
      worker.onerror = () => tell('done');
      const far = canvas.transferControlToOffscreen();
      worker.postMessage({ canvas: far, picture: bitmap }, [far, bitmap]);
      coats = { ready: () => worker.postMessage('ready'), hurry: () => worker.postMessage('hurry'), stop: () => (worker.postMessage('stop'), window.setTimeout(() => worker.terminate(), 1000)) };
    } else coats = paintCoats(canvas, picture, tell);
    if (near) coats.ready();
    if (hurried) coats.hurry();
  };
  let near = false;
  lastStretch = () => {
    near = true;
    coats?.ready();
  };
  let hurried = false;
  const hurry = () => {
    hurried = true;
    // (Nor does it wait for the real painting: the picture under the strokes is the same.)
    late = true;
    coats?.hurry();
    finish();
  };
  window.addEventListener('pointerdown', hurry, true);
  window.addEventListener('keydown', hurry, true);

  // In the middle of the window, whatever the page does behind it: the tiles and the words are still coming.
  const centre = (window as { forageCentre?: () => void }).forageCentre ?? (() => {});
  const keep = () => {
    if (!on) return;
    centre();
    requestAnimationFrame(keep);
  };
  keep();

  close = () => {
    window.removeEventListener('pointerdown', hurry, true);
    window.removeEventListener('keydown', hurry, true);
    coats?.stop();
    sheet.dataset.dry = '';
    window.setTimeout(() => sheet.remove(), 900);
  };
  begin().catch((error) => {
    console.warn('The opening did not paint:', error);
    tell('done');
  });
}
