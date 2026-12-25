/**
 * One number on a spring that never swings past where it is going (critically damped), whatever speed it
 * already has. Everything the room's camera does by itself runs on these: a move can be changed half way,
 * or caught by a finger, and nothing ever jumps or starts again from a standstill.
 *
 * In After Effects terms: an expression that eases to a target, where the target can be moved at any time.
 * Worked out exactly for any length of frame, so a slow machine gets the same move in fewer pictures.
 */
export class Spring {
  value: number;
  goal: number;
  /** How fast it is going now (per second). */
  speed = 0;

  /** `quick`: how soon it is there. 99% of the way takes about 6.6 / quick seconds. */
  constructor(value = 0, public quick = 8) {
    this.value = this.goal = value;
  }

  /** Be here now, standing still. */
  set(value: number): void {
    this.value = this.goal = value;
    this.speed = 0;
  }

  /** Head there; `quick` changes the pace. */
  to(goal: number, quick = this.quick): void {
    this.goal = goal;
    this.quick = quick;
  }

  /** Let go at this speed: it glides on and comes to rest, as if on a smooth table. */
  throw(speed: number, quick = this.quick): void {
    this.speed = speed;
    this.quick = quick;
    this.goal = this.value + speed / quick;
  }

  /** On by one frame (seconds). True while it is still on its way; `least` is too small to see. */
  step(seconds: number, least = 0.0004): boolean {
    const gap = this.value - this.goal;
    if (Math.abs(gap) < least && Math.abs(this.speed) < least * this.quick) {
      this.value = this.goal;
      this.speed = 0;
      return false;
    }
    const push = this.speed + this.quick * gap;
    const fade = Math.exp(-this.quick * seconds);
    this.value = this.goal + (gap + push * seconds) * fade;
    this.speed = (this.speed - push * this.quick * seconds) * fade;
    return true;
  }
}

export const clamp = (n: number, least: number, most: number): number => Math.max(least, Math.min(most, n));
/** 0 before `from`, 1 after `to`, and a soft S between them. */
export const smooth = (n: number, from: number, to: number): number => {
  const t = clamp((n - from) / (to - from), 0, 1);
  return t * t * (3 - 2 * t);
};

/**
 * Pulling something past its end: it follows less and less, and never gets further than `give` beyond it
 * (the feel of an iPhone list at its last row).
 */
export function rubber(n: number, least: number, most: number, give: number): number {
  const past = n > most ? n - most : n < least ? n - least : 0;
  if (!past) return n;
  return (past > 0 ? most : least) + Math.sign(past) * give * (1 - 1 / (Math.abs(past) / give + 1));
}
/** The same, one small pull after another: from where it shows now, on by this much. */
export function pull(n: number, by: number, least: number, most: number, give: number): number {
  const past = n > most ? n - most : n < least ? n - least : 0;
  // (How far the hand really is, for it to show this far.)
  const hand = past ? n - past + (past * give) / Math.max(give * 0.001, give - Math.abs(past)) : n;
  return rubber(hand + by, least, most, give);
}
