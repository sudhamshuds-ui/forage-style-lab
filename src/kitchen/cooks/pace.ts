/** How long each slice of a dish's build may run on the page itself (ms): well inside a frame. */
export const SLICE_MS = 8;

/** How a build shares its lane with everything else. */
export interface Pace {
  /** Wait for the next slice; says how long it may run (ms). */
  next: () => Promise<number>;
  /** Throws when the dish is no longer wanted. */
  stop: () => void;
}
