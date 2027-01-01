/**
 * The first picture, painted in front of you from left to right over its own pale ghost: how far the colour has come is
 * how far the kitchen is (the user, 2027-01-01, of the loader of mesq.me/jelly-painting: "can we do something similar").
 * A wash goes first, short strokes that find the shapes come behind it, and small ones with the detail behind those.
 * Strokes are laid on for good, so each frame only draws what is new. It runs in a lane of its own (opening.worker.ts),
 * or on the page where there is none.
 */
export interface Coats {
  /** The kitchen stands ready: the last stretch may be painted. */
  ready(): void;
  /** Lay the rest at once. */
  hurry(): void;
  stop(): void;
}
type Any2D = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
type Colour = [number, number, number];
type Path = (u: number) => [number, number];

/** It is always painted as if the card were this wide, so a big screen costs no more strokes than a phone. */
const WIDE = 360;
/** How long the brush takes across (s), and how far the shapes and the detail are behind the wash. */
const ACROSS = 1.1;
const SHAPES = 0.14;
const DETAIL = 0.3;
/** When most of it is there: "Forage" comes in (s). */
const NAMED = 1.1;
/** From here on it waits for the kitchen: it goes on, but slower and slower (share of the whole). */
const WAITS = 0.72;
/** How far the last hair of the brush may be behind the first (share of the stroke): its front is never a straight line. */
const TRAIL = 0.13;

const clamp = (n: number, a = 0, b = 1) => Math.max(a, Math.min(b, n));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const soft = (t: number) => t * t * (3 - 2 * t);
/** The same painting every time. */
const dice = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

interface Stroke {
  at: number;
  dur: number;
  width: number;
  /** How soon the brush runs dry. */
  dry: number;
  /** The same width all along. */
  flat?: boolean;
  tone: (x: number, y: number) => Colour;
  path: Path;
}
interface Laid extends Stroke {
  done: number;
  long: number;
  hairs: { v: number; from: number; to: number; shade: number; gap: number; load: number; late: number }[];
}

const line = (ax: number, ay: number, bx: number, by: number, bend = 0): Path => {
  const l = Math.hypot(bx - ax, by - ay) || 1;
  return (u) => {
    const k = bend * 4 * u * (1 - u);
    return [mix(ax, bx, u) - ((by - ay) / l) * k, mix(ay, by, u) + ((bx - ax) / l) * k];
  };
};

export function paintCoats(canvas: HTMLCanvasElement | OffscreenCanvas, picture: ImageBitmap | HTMLImageElement, tell: (what: 'named' | 'done') => void): Coats {
  const x = canvas.getContext('2d') as Any2D;
  const scale = canvas.width / WIDE;
  const high = canvas.height / scale;
  const blank = (w: number, h: number): Any2D => {
    const made = typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h });
    return made.getContext('2d', { willReadFrequently: true }) as Any2D;
  };
  /** The picture's colours, sharp or as seen with half closed eyes: drawn very small, then asked between its dots. */
  const eye = (across: number) => {
    const [w, h] = [across, Math.max(2, Math.round((across * high) / WIDE))];
    // (Halved step by step: in one go a small copy keeps only a dot here and there.)
    let from: CanvasImageSource = picture;
    let [fw, fh] = [picture.width, picture.height];
    // (As the card shows it: it covers the card, and what is over falls off the sides.)
    const fit = Math.min(fw / WIDE, fh / high);
    let cut = [(fw - WIDE * fit) / 2, (fh - high * fit) / 2, WIDE * fit, high * fit];
    for (;;) {
      const last = cut[2] <= w * 2;
      [fw, fh] = last ? [w, h] : [Math.ceil(cut[2] / 2), Math.ceil(cut[3] / 2)];
      const small = blank(fw, fh);
      small.imageSmoothingQuality = 'high';
      small.drawImage(from, cut[0], cut[1], cut[2], cut[3], 0, 0, fw, fh);
      if (last) {
        const { data } = small.getImageData(0, 0, w, h);
        return (px: number, py: number): Colour => {
          const [u, v] = [clamp((px / WIDE) * w - 0.5, 0, w - 1.001), clamp((py / high) * h - 0.5, 0, h - 1.001)];
          const [i, j] = [Math.floor(u), Math.floor(v)];
          const [a, b, k] = [u - i, v - j, (j * w + i) * 4];
          const one = (c: number) => mix(mix(data[k + c], data[k + 4 + c], a), mix(data[k + w * 4 + c], data[k + w * 4 + 4 + c], a), b);
          return [one(0), one(1), one(2)];
        };
      }
      from = small.canvas as CanvasImageSource;
      cut = [0, 0, fw, fh];
    }
  };
  const [wash, shapes, detail] = [eye(7), eye(24), eye(Math.min(400, picture.width))];

  const r = dice(7);
  let list: Laid[] = [];
  const loaded = (s: Stroke): Laid => {
    const n = Math.max(7, Math.round(s.width / 2.1));
    let long = 0;
    let p = s.path(0);
    for (let i = 1; i <= 12; i++) {
      const q = s.path(i / 12);
      long += Math.hypot(q[0] - p[0], q[1] - p[1]);
      p = q;
    }
    const hairs = Array.from({ length: n }, (_, i) => {
      const v = (i + 0.5) / n - 0.5;
      const edge = Math.abs(v) * 2;
      return { v: v + (r() - 0.5) * 0.02, from: r() * 0.05 * (0.4 + edge), to: 1 - r() * 0.22 * (0.3 + edge) * s.dry * 2, shade: 0.93 + r() * 0.13, gap: r() * 9, load: r(), late: TRAIL * (0.25 * r() + 0.75 * (0.5 + 0.5 * Math.sin(v * 9 + list.length)) * r()) };
    });
    return { ...s, done: 0, long, hairs };
  };
  const add = (s: Stroke) => void list.push(loaded(s));
  const lay = (s: Laid, t: number) => {
    const to = soft(clamp((t - s.at) / s.dur)) * (1 + TRAIL);
    const from = s.done;
    if (to <= from) return;
    s.done = to;
    const steps = Math.max(1, Math.ceil(((to - from) * s.long) / 4));
    x.lineWidth = (s.width / s.hairs.length) * 1.75;
    const step = ((to - from) * 1.35) / steps;
    // (Hair by hair: step by step, each hair was notched by the next one all along.)
    for (const h of s.hairs)
      for (let i = 0; i < steps; i++) {
        const u = mix(from, to, i / steps) - h.late;
        if (u < h.from || u > h.to) continue;
        const dry = s.dry * clamp((u - 0.35) / 0.65) * 1.1;
        if (dry > 0 && Math.sin(u * s.long * 0.045 + h.gap * 7) * 0.25 + h.load < dry - 0.12) continue;
        const p = s.path(u);
        const q = s.path(Math.min(1, u + step));
        const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
        const wide = h.v * s.width * (s.flat ? 1 : mix(1, 0.72, u * u));
        const [ox, oy] = [(-(q[1] - p[1]) / l) * wide, ((q[0] - p[0]) / l) * wide];
        const c = s.tone(p[0] + ox, p[1] + oy);
        x.strokeStyle = `rgb(${(c[0] * h.shade) | 0},${(c[1] * h.shade) | 0},${(c[2] * h.shade) | 0})`;
        x.beginPath();
        x.moveTo(p[0] + ox, p[1] + oy);
        x.lineTo(q[0] + ox, q[1] + oy);
        x.stroke();
      }
  };
  x.setTransform(scale, 0, 0, scale, 0, 0);

  // The wash: wide strokes, down and up again, from left to right.
  const columns = 7;
  const broad = WIDE / columns;
  for (let i = 0; i < columns; i++) {
    const at = broad * (i + 0.5);
    const path = i % 2 ? line(at - 4, high + 20, at + 6, -40, 6) : line(at - 4, -20, at + 6, high + 40, -6);
    add({ at: 0.02 + (i / columns) * ACROSS, dur: 0.3, width: broad * 1.45, dry: 0.4, flat: true, tone: wash, path });
  }
  // Then two coats close behind it, each stroke when the brush gets to where it lies.
  const where = dice(11);
  const reach = Math.hypot(WIDE, high) * 0.62;
  const coat = (n: number, width: number, length: number, tone: Stroke['tone'], behind: number, dur: number) => {
    for (let i = 0; i < n; i++) {
      const [a, d] = [where() * 6.283, Math.sqrt((i + 0.5) / n) * reach];
      const px = clamp(WIDE * 0.5 + Math.cos(a) * d, -10, WIDE + 10);
      const py = clamp(high * 0.62 + Math.sin(a) * d * 1.1, -10, high + 10);
      const g = [0.35, 1.92, -0.61][Math.floor(where() * 3)] + (where() - 0.5) * 0.6;
      const l = (length * (0.8 + where() * 0.5)) / 2;
      const path = line(px - Math.cos(g) * l, py - Math.sin(g) * l, px + Math.cos(g) * l, py + Math.sin(g) * l, (where() - 0.5) * l * 0.5);
      add({ at: behind + clamp(px / WIDE) * ACROSS + where() * 0.1, dur, width: width * (0.85 + where() * 0.4), dry: 0.55, tone, path });
    }
  };
  coat(44, WIDE * 0.15, WIDE * 0.42, shapes, SHAPES, 0.26);
  coat(130, WIDE * 0.07, WIDE * 0.24, detail, DETAIL, 0.22);
  const end = DETAIL + ACROSS + 0.1 + 0.22;

  const frame = (f: () => void) => (typeof requestAnimationFrame === 'function' ? requestAnimationFrame(f) : setTimeout(f, 16));
  let now = 0;
  let last = performance.now();
  let ready = false;
  let idle: Laid[] = [];
  let waited = 0;
  let next = 0;
  let told = 0;
  let stopped = false;
  const go = () => {
    if (stopped) return;
    const time = performance.now();
    // (A page that stood still goes on from where it was: no stroke is skipped. And while the kitchen is not there yet,
    // the nearer the end the slower: it never stops, and never gets there.)
    const pace = ready ? 1 : Math.min(1, Math.max(0, (end - now) / (end * (1 - WAITS))) ** 2);
    const to = Math.min(end, now + Math.min(0.05, (time - last) / 1000) * pace);
    last = time;
    step(to);
    // (A long wait: the brush goes on over what is there, a stroke at a time, in the same colours.)
    if (!ready && now > end * 0.86) {
      waited += 0.016;
      if (waited > next) {
        next = waited + 0.14;
        const [px, py, g, l] = [r() * WIDE * 0.9, r() * high, r() * 3.14, WIDE * 0.11];
        idle.push(loaded({ at: waited, dur: 0.3, width: WIDE * 0.065, dry: 0.55, tone: detail, path: line(px - Math.cos(g) * l, py - Math.sin(g) * l, px + Math.cos(g) * l, py + Math.sin(g) * l, l * 0.2) }));
      }
    }
    // (One that was begun is finished, also once the kitchen is there.)
    if (ready) waited += 0.016;
    for (const s of idle) lay(s, waited);
    idle = idle.filter((s) => s.done < 1 + TRAIL);
    frame(go);
  };
  const step = (to: number) => {
    for (; now < to; now = Math.min(to, now + 1 / 60)) for (const s of list) lay(s, Math.min(to, now + 1 / 60));
    list = list.filter((s) => s.done < 1 + TRAIL);
    if (told < 1 && now >= NAMED) (told = 1), tell('named');
    if (told < 2 && now >= end - 0.001) (told = 2), tell('done');
  };
  frame(go);
  return { ready: () => (ready = true), hurry: () => now < end && step(end), stop: () => (stopped = true) };
}
