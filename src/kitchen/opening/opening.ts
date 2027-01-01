import { STILLS } from '../stills';
import { paintCoats, type Coats } from './coats';

/**
 * How the kitchen opens (the user, 2027-01-01, drawn in Paper): "start of with the box centered....paint strokes come
 * in...then forage...then it moves and all the ui comes in".
 *
 *   0 s       the card alone, in the middle of the window (kitchen.html sets `opening` on the body before anything loads)
 *   0 s       the first ingredient is painted on it: a wash, its shapes, the detail
 *   1.2 s     "Forage" comes in over the card
 *   ~1.75 s   the last stroke; the card and the name glide to their place, and the tray, the order and the buttons
 *             come in one after another while they do
 *
 * It waits for the kitchen: until that stands ready the brush keeps going. A tap or a key goes straight to the end.
 * Not with less motion, nor on a test link: there the page simply stands there.
 */
const body = document.body;
const card = document.getElementById('card') as HTMLElement;
/** How long the real painting may keep us waiting after the last stroke (ms): the picture under the strokes is the same. */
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
  finish();
}
/** The table has its real picture. */
export function tablePainted(): void {
  if (painted) return;
  painted = true;
  finish();
}

let close: () => void = () => {};
function finish(): void {
  if (!on || !laid || !done || !(painted || late)) return;
  on = false;
  close();
  // (The card's place is a transition, and what comes in are short animations: kitchen.css.)
  body.classList.replace('opening', 'opened');
  delete body.dataset.named;
  window.setTimeout(() => body.classList.remove('opened'), ARRIVED);
  whenOpen();
}

/** Start: called before the kitchen itself is even fetched. */
export function open(): void {
  if (!on || !first) return;
  const canvas = Object.assign(document.createElement('canvas'), { className: 'card-strokes' });
  canvas.setAttribute('aria-hidden', 'true');
  const sharp = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(card.clientWidth * sharp);
  canvas.height = Math.round(card.clientHeight * sharp);
  card.append(canvas);

  let coats: Coats | null = null;
  const tell = (what: 'named' | 'done') => {
    if (what === 'named') return void (body.dataset.named = '');
    body.dataset.named = '';
    if (done) return;
    done = true;
    window.setTimeout(() => ((late = true), finish()), PATIENCE);
    finish();
  };
  const begin = async () => {
    const picture = new Image();
    picture.fetchPriority = 'high';
    picture.src = STILLS[first];
    await picture.decode();
    if (!on) return;
    if (typeof Worker === 'function' && 'transferControlToOffscreen' in canvas && typeof createImageBitmap === 'function') {
      const bitmap = await createImageBitmap(picture);
      const worker = new Worker(new URL('./opening.worker.ts', import.meta.url), { type: 'module', name: 'forage-opening' });
      worker.onmessage = ({ data }: MessageEvent<'named' | 'done'>) => tell(data);
      // (No lane after all: it opens without the strokes, never with a blank card.)
      worker.onerror = () => tell('done');
      const far = canvas.transferControlToOffscreen();
      worker.postMessage({ canvas: far, picture: bitmap }, [far, bitmap]);
      coats = { hurry: () => worker.postMessage('hurry'), stop: () => (worker.postMessage('stop'), window.setTimeout(() => worker.terminate(), 1000)) };
    } else coats = paintCoats(canvas, picture, tell);
    if (hurried) coats.hurry();
  };
  let hurried = false;
  const hurry = () => {
    hurried = true;
    coats?.hurry();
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
    canvas.dataset.dry = '';
    window.setTimeout(() => canvas.remove(), 700);
  };
  begin().catch((error) => {
    console.warn('The opening did not paint:', error);
    tell('done');
  });
}
