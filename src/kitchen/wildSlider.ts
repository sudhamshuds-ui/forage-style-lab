import { prefersReducedMotion } from '../motion';
import { WILD_NAMES, wildBand } from './order';
import { createLook, type Look, type LookId } from './wildLooks';

/**
 * The wild slider: from Classic to Unhinged. Underneath it is an ordinary range input (so the
 * keyboard, touch and screen readers just work); on top, a small canvas paints the filled part.
 *
 * It only runs while it is open, and rests once nothing is changing: at Classic it is a still.
 */
export interface WildSlider {
  element: HTMLElement;
  set(value: number): void;
  /** Start painting (it is on show) or stop (it is not). */
  run(on: boolean): void;
  setLook(id: LookId): void;
}

/** How awake each value is: quiet up to Unhinged, then a clear step up that keeps rising to the end. */
export const wildEnergy = (value: number): number =>
  value < 70 ? 0.4 * (Math.max(0, value) / 70) ** 1.2 : 0.72 + 0.28 * ((Math.min(100, value) - 70) / 30);

/** The canvas is bigger than the track by this much (page pixels), so paint can jump out. */
const ROOM = { side: 34, top: 104, bottom: 24 };
const TRACK = 40;
const THUMB = 28;

export function createWildSlider(onInput: (value: number) => void, first: LookId): WildSlider {
  const element = document.createElement('div');
  element.className = 'wild';
  element.innerHTML = `
    <div class="wild-track">
      <canvas class="wild-art" aria-hidden="true"></canvas>
      <span class="wild-thumb" aria-hidden="true"></span>
      <input type="range" min="0" max="100" step="1" aria-label="How wild" />
    </div>
    <div class="wild-ends" aria-hidden="true"><span>${WILD_NAMES[0]}</span><span>${WILD_NAMES[2]}</span></div>`;
  const track = element.querySelector('.wild-track') as HTMLElement;
  const thumb = element.querySelector('.wild-thumb') as HTMLElement;
  const input = element.querySelector('input') as HTMLInputElement;
  let canvas = element.querySelector('canvas') as HTMLCanvasElement;
  let look: Look | null = null;
  let lookId = first;

  let value = 60;
  let energy = wildEnergy(value);
  let burst = 0;
  let time = 3;
  let width = 0;
  let running = false;
  let frame = 0;
  let last = 0;

  const measure = () => {
    width = track.clientWidth;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round((width + 2 * ROOM.side) * dpr);
    canvas.height = Math.round((TRACK + ROOM.top + ROOM.bottom) * dpr);
    canvas.style.cssText = `left:${-ROOM.side}px;top:${-ROOM.top}px;width:${width + 2 * ROOM.side}px;height:${TRACK + ROOM.top + ROOM.bottom}px`;
  };
  /** The thumb's middle, from the track's left edge (it stops inside the round ends). */
  const thumbX = () => TRACK / 2 + (value / 100) * (width - TRACK);

  const paint = (delta: number) => {
    if (!width) return;
    const x = thumbX();
    // The thumb rattles a little when everything around it does.
    const shake = prefersReducedMotion() ? 0 : Math.max(0, energy - 0.6) * 3.2 + burst * 2;
    thumb.style.transform = `translate(${x - THUMB / 2 + Math.sin(time * 23) * shake * 0.35}px, ${(TRACK - THUMB) / 2 + Math.sin(time * 31 + 1) * shake}px)`;
    look?.draw({
      width: width + 2 * ROOM.side,
      height: TRACK + ROOM.top + ROOM.bottom,
      dpr: canvas.width / (width + 2 * ROOM.side),
      x0: ROOM.side + TRACK / 2,
      x1: ROOM.side + width - TRACK / 2,
      cy: ROOM.top + TRACK / 2,
      r: TRACK / 2,
      x: ROOM.side + x,
      energy,
      burst,
      time,
      delta,
    });
  };

  const tick = (now: number) => {
    frame = 0;
    if (!running) return;
    const delta = Math.min(0.05, last ? (now - last) / 1000 : 1 / 60);
    last = now;
    const target = wildEnergy(value);
    if (prefersReducedMotion()) {
      energy = target;
      burst = 0;
      return paint(0);
    }
    // Waking up is quick, calming down takes a breath longer.
    energy += (target - energy) * (1 - Math.exp(-delta * (target > energy ? 9 : 4)));
    burst *= Math.exp(-delta * 2.6);
    time += delta * (0.12 + 1.15 * energy + burst * 0.8);
    paint(delta);
    // At Classic it comes to rest; anywhere above, it keeps moving.
    if (value > 0 || Math.abs(target - energy) > 0.002 || burst > 0.01) frame = requestAnimationFrame(tick);
  };
  const wake = () => {
    if (!running || frame) return;
    last = 0;
    frame = requestAnimationFrame(tick);
  };

  const put = (next: number) => {
    if (wildBand(next) === 2 && wildBand(value) !== 2) burst = 1;
    value = next;
    input.value = String(next);
    input.setAttribute('aria-valuetext', WILD_NAMES[wildBand(next)]);
    element.dataset.band = String(wildBand(next));
    wake();
  };
  input.addEventListener('input', () => {
    put(Number(input.value));
    onInput(value);
  });

  const setLook = (id: LookId) => {
    lookId = id;
    look?.dispose();
    // A canvas keeps the kind of drawing it started with, so each look gets a fresh one.
    const fresh = canvas.cloneNode() as HTMLCanvasElement;
    canvas.replaceWith(fresh);
    canvas = fresh;
    look = createLook(id, canvas);
    element.dataset.look = look ? id : 'none';
    measure();
    wake();
  };

  put(value);
  return {
    element,
    set: put,
    run(on) {
      running = on;
      if (!on) return void (cancelAnimationFrame(frame), (frame = 0));
      if (!look) setLook(lookId);
      measure();
      paint(0);
      wake();
    },
    setLook,
  };
}
