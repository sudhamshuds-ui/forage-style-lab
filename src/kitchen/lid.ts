import { CURVE } from '../motion';

/**
 * The serving dish on Surprise me. Three layers, one behind the other: three dabs of colour, the lid, the plate. Each is
 * an element of its own, so a busy page (a new table is being laid) does not hold them up.
 */
const LINE = `viewBox="0 0 28 28" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"`;
export const LID_ICON = `<span class="lid" aria-hidden="true">
  <svg class="lid-plate" ${LINE}><path d="M3.5 23h21"/></svg>
  <svg class="lid-top" ${LINE}><path d="M5.5 19.5a8.5 9 0 0 1 17 0z" fill="var(--lid-fill)"/><circle cx="14" cy="8.6" r="1.7"/></svg>
</span>`;

/** How long it all takes (ms). */
const LIFT = 560;
/** The dabs: their colour, where they go from under the lid (px), and when they leave (ms). Out at the sides, and one over the top. */
const DABS: [string, number, number, number][] = [
  ['#f0553d', -13, -9, 60],
  ['#7d63ea', 3, -21, 90],
  ['#ffbc34', 14, -11, 75],
];
const pose = (up: number, turn: number) => `translateY(${up}px) rotate(${turn}deg)`;

/**
 * Lifted, three dabs of colour get out, and it is set down again: one movement, from wherever the lid is now (half open
 * under the pointer, or still on its way from the press before) to closed.
 */
export function liftLid(button: HTMLElement): void {
  const lid = button.querySelector<SVGElement>('.lid-top')!;
  const from = getComputedStyle(lid).transform;
  for (const running of lid.getAnimations()) running.cancel();
  // (Closed is closed, also under the pointer: the peek is for the next visit.)
  button.dataset.served = '';
  lid.animate(
    [
      { transform: from === 'none' ? pose(0, 0) : from, easing: CURVE.out },
      // (Up by its knob, and let go: it falls, so it gains speed.)
      { offset: 0.38, transform: pose(-6, -9), easing: 'cubic-bezier(0.5, 0, 0.8, 0.5)' },
      { offset: 0.66, transform: pose(0, 0), easing: 'cubic-bezier(0.2, 0.6, 0.4, 1)' },
      { offset: 0.8, transform: pose(-1, -2.5), easing: 'cubic-bezier(0.6, 0, 0.8, 0.5)' },
      { transform: pose(0, 0) },
    ],
    { duration: LIFT },
  );
  for (const [colour, x, y, delay] of DABS) {
    const dab = document.createElement('i');
    dab.className = 'lid-dab';
    dab.style.background = colour;
    lid.before(dab);
    const at = (share: number, scale: number) => `translate(${x * share}px, ${y * share}px) scale(${scale})`;
    dab.animate(
      [
        { transform: at(0, 0.6), opacity: 0 },
        // (Shares of the way, not of the time: it is nearly there before it starts to go.)
        { offset: 0.1, opacity: 1 },
        { offset: 0.93, opacity: 1 },
        { transform: at(1, 0.7), opacity: 0 },
      ],
      { duration: 440, delay, easing: CURVE.out, fill: 'both' },
    ).onfinish = () => dab.remove();
  }
}
