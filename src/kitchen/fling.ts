/**
 * What a finger does as it lets go: how fast it was going, and where that would have taken the thing it held
 * (the user, 2026-12-25: an ingredient can be thrown onto the table). Used by the tray (tray.ts).
 */
export interface Speed {
  /** Pixels per millisecond. */
  x: number;
  y: number;
}
export interface Moment {
  t: number;
  x: number;
  y: number;
}
interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** Slower than this is putting down, not throwing (pixels per millisecond). */
export const THROWN = 0.45;
/** How long a throw glides, near enough: a finger at 1 pixel per millisecond throws this many pixels. */
const GLIDE = 320;
const NOTHING: Speed = { x: 0, y: 0 };

/** Remember where the finger is; only the last moments count. */
export function remember(trail: Moment[], moment: Moment): void {
  trail.push(moment);
  while (trail.length > 2 && moment.t - trail[0].t > 80) trail.shift();
}

/** How fast it was going. Held still before letting go: not at all. */
export function speedOf(trail: Moment[], now: number): Speed {
  const [first, last] = [trail[0], trail[trail.length - 1]];
  if (!first || first === last || now - last.t > 60) return NOTHING;
  const ms = Math.max(12, last.t - first.t);
  return { x: (last.x - first.x) / ms, y: (last.y - first.y) / ms };
}

/**
 * Where on `box` a throw from here comes down, or null when it does not. Thrown clean over it counts too: it
 * lands inside the far edge, never beyond. `inset`: how far from the edges it stays.
 */
export function landing(from: { x: number; y: number }, speed: Speed, box: Box, inset = 0): { x: number; y: number } | null {
  if (Math.hypot(speed.x, speed.y) < THROWN) return null;
  // The part of its way that is over the box, as shares of the whole way.
  let [enter, leave] = [0, 1];
  for (const [at, by, least, most] of [
    [from.x, speed.x * GLIDE, box.left, box.right],
    [from.y, speed.y * GLIDE, box.top, box.bottom],
  ]) {
    if (Math.abs(by) < 1e-6) {
      if (at < least || at > most) return null;
      continue;
    }
    const [a, b] = [(least - at) / by, (most - at) / by];
    enter = Math.max(enter, Math.min(a, b));
    leave = Math.min(leave, Math.max(a, b));
  }
  if (enter > leave) return null;
  const keep = (n: number, least: number, most: number) => Math.max(Math.min(least + inset, (least + most) / 2), Math.min(Math.max(most - inset, (least + most) / 2), n));
  return { x: keep(from.x + speed.x * GLIDE * leave, box.left, box.right), y: keep(from.y + speed.y * GLIDE * leave, box.top, box.bottom) };
}

/**
 * The way from one place to another that starts at the finger's own speed, so letting go has no seam: the tray's
 * drawer curve, and what the hand still had in it, dying away. Let go gently and it is just the curve.
 * `ease`: the curve; `start`: how steeply it sets off. Places for `steps` pictures, evenly in time.
 */
export function carried(from: { x: number; y: number }, to: { x: number; y: number }, speed: Speed, ms: number, ease: (t: number) => number, start: number, steps = 24): { x: number; y: number }[] {
  const much = Math.min(1, Math.hypot(speed.x, speed.y) / 0.6);
  const push = (v: number, gap: number) => much * (Math.max(-3, Math.min(3, v)) * ms - start * gap);
  const [px, py] = [push(speed.x, to.x - from.x), push(speed.y, to.y - from.y)];
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const k = ease(t);
    const kick = t * (1 - t) ** 3;
    return { x: from.x + (to.x - from.x) * k + px * kick, y: from.y + (to.y - from.y) * k + py * kick };
  });
}
