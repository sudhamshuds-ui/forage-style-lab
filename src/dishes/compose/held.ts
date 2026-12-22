import { Box3 } from 'three';
import type { FormPiece } from '../../ingredients/forms/kit/piece';
import type { Laid } from './heroBuild';

/**
 * Whether what is laid is held up, not only touching: a slice of toast caught by one corner on a mug's rim touches, and
 * hangs in the air (the user, 17 Dec 2026). A piece is held when something it rests on lies on every side of its middle.
 * `unheld` finds what is not (contact.ts and the tests); `holdUp` sets it down where it is.
 */
const CELL = 0.25;
const cellOf = (i: number, j: number) => (i + 4096) * 8192 + j + 4096;

/** At each place of a fine grid, the lowest and the highest point of some pieces. */
type Span = Map<number, [number, number]>;
function spanOf(pieces: FormPiece[]): Span {
  const out: Span = new Map();
  const put = (key: number, y: number) => {
    const was = out.get(key);
    if (!was) out.set(key, [y, y]);
    else if (y < was[0]) was[0] = y;
    else if (y > was[1]) was[1] = y;
  };
  for (const { geometry } of pieces) {
    const at = geometry.getAttribute('position').array as Float32Array, index = geometry.getIndex()?.array;
    const n = index ? index.length : at.length / 3;
    for (let t = 0; t < n; t += 3) {
      const a = (index ? index[t] : t) * 3, b = (index ? index[t + 1] : t + 1) * 3, c = (index ? index[t + 2] : t + 2) * 3;
      const ax = at[a], az = at[a + 2], bx = at[b], bz = at[b + 2], cx = at[c], cz = at[c + 2];
      const i0 = Math.ceil(Math.min(ax, bx, cx) / CELL), i1 = Math.floor(Math.max(ax, bx, cx) / CELL);
      const j0 = Math.ceil(Math.min(az, bz, cz) / CELL), j1 = Math.floor(Math.max(az, bz, cz) / CELL);
      if (i1 < i0 || j1 < j0) continue;
      const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
      if (Math.abs(d) < 1e-9) continue;
      for (let i = i0; i <= i1; i++)
        for (let j = j0; j <= j1; j++) {
          const x = i * CELL - cx, z = j * CELL - cz;
          const u = ((bz - cz) * x + (cx - bx) * z) / d, v = ((cz - az) * x + (ax - cx) * z) / d;
          if (u > -1e-6 && v > -1e-6 && u + v < 1.000001) put(cellOf(i, j), u * at[a + 1] + v * at[b + 1] + (1 - u - v) * at[c + 1]);
        }
    }
  }
  return out;
}

export interface Unheld {
  l: Laid;
  /** Clear air under its middle (cm). */
  air: number;
}

const loose = (l: Laid) => !(l.held || l.fallen || l.poured || l.mass !== undefined || l.stacked || ['ware', 'herbs'].includes(l.what) || / (shell|pour)$/.test(l.what));

/** The dish on the grid: each thing's box and, when asked for, its span. */
function measure(laid: Laid[]) {
  const boxes = new Map<Laid, Box3>();
  for (const l of laid) {
    if (!l.pieces.length) continue;
    const box = new Box3();
    for (const { geometry } of l.pieces) (geometry.computeBoundingBox(), box.union(geometry.boundingBox!));
    boxes.set(l, box);
  }
  const spans = new Map<Laid, Span>();
  const span = (l: Laid) => spans.get(l) ?? (spans.set(l, spanOf(l.pieces)), spans.get(l)!);
  return { boxes, span, moved: (l: Laid) => (spans.delete(l), boxes.set(l, l.pieces.reduce((b, { geometry }) => (geometry.computeBoundingBox(), b.union(geometry.boundingBox!)), new Box3()))) };
}

interface Cell { i: number; j: number; low: number; high: number }
const cellsOf = (s: Span): Cell[] => [...s].map(([key, [low, high]]) => ({ i: Math.floor(key / 8192) - 4096, j: (key % 8192) - 4096, low, high }));

/** How far what holds a piece is to one side of its middle, as a share of its size, and the air under it. */
function balance(cells: Cell[], ground: (c: Cell) => number): { over: number; air: number } {
  let mx = 0, mz = 0;
  for (const c of cells) (mx += c.i), (mz += c.j);
  (mx /= cells.length), (mz /= cells.length);
  const reach = new Array<number>(8).fill(-Infinity);
  const airs: number[] = [];
  for (const c of cells) {
    const gap = c.low - ground(c);
    airs.push(gap);
    if (gap < 0.2) for (let a = 0; a < 8; a++) reach[a] = Math.max(reach[a], (c.i - mx) * Math.cos((a * Math.PI) / 4) + (c.j - mz) * Math.sin((a * Math.PI) / 4));
  }
  return { over: Math.max(0, ...reach.map((r) => -r)) / Math.sqrt(cells.length), air: airs.sort((a, b) => a - b)[airs.length >> 1] };
}
const hangs = ({ over, air }: { over: number; air: number }, most = 0.7) => over > 0.12 && air > most;

/** What lies under a place, for a piece that may be pressed some way into it (an egg in its broth, fruit in leaves). */
const under = (near: Span[], floor: (x: number, z: number) => number) => (c: Cell) => {
  let h = floor(c.i * CELL, c.j * CELL);
  const reach = c.low + Math.max(0.6, (c.high - c.low) * 0.7);
  for (const s of near) {
    const at = s.get(cellOf(c.i, c.j));
    if (at && at[0] < reach) h = Math.max(h, Math.min(at[1], reach));
  }
  return h;
};

export function unheld(laid: Laid[], floor: (x: number, z: number) => number = () => 0, most = 0.7): Unheld[] {
  const { boxes, span } = measure(laid);
  const out: Unheld[] = [];
  for (const [l, box] of boxes) {
    if (!loose(l) || box.min.y < 0.8) continue;
    const cells = cellsOf(span(l));
    if (cells.length < 10) continue;
    const near = [...boxes].filter(([o, b]) => o !== l && b.max.x > box.min.x && b.min.x < box.max.x && b.max.z > box.min.z && b.min.z < box.max.z).map(([o]) => span(o));
    const found = balance(cells, under(near, floor));
    if (hangs(found, most)) out.push({ l, air: found.air });
  }
  return out;
}

/**
 * Set down whatever is not held up: it goes to the nearest place that holds it, on the food or beside it on the ware
 * (`within`: how far out it may go), and one that has none is left out when its ingredient has others on the dish.
 */
export function holdUp(laid: Laid[], floor: (x: number, z: number) => number, within: (x: number, z: number) => boolean): Set<Laid> {
  const shifted = new Set<Laid>();
  for (let pass = 0; pass < 6; pass++) {
    // (With a margin under what the checks call hanging.)
    const found = unheld(laid, floor, 0.5);
    if (!found.length) return shifted;
    const { boxes, span, moved } = measure(laid);
    // (From the top down: what lies on a piece goes before the piece does.)
    for (const { l } of found.sort((a, b) => boxes.get(b.l)!.min.y - boxes.get(a.l)!.min.y)) {
      if (!laid.includes(l)) continue;
      // (What lies on it comes with it, or that would hang instead; a thing that is not loose keeps it where it is.)
      const group = [l];
      let fast = false;
      for (let k = 0; k < group.length && group.length < 8; k++) {
        const [mine, own] = [cellsOf(span(group[k])), boxes.get(group[k])!];
        for (const [o, b] of boxes) {
          if (group.includes(o) || o.fallen || o.poured || b.min.y < own.min.y || b.max.x < own.min.x || b.min.x > own.max.x || b.max.z < own.min.z || b.min.z > own.max.z) continue;
          const s = span(o);
          if (!mine.some((c) => Math.abs((s.get(cellOf(c.i, c.j))?.[0] ?? Infinity) - c.high) < 0.25)) continue;
          if (loose(o)) group.push(o);
          else fast = true;
        }
      }
      if (fast) continue;
      const cells = cellsOf(group.length > 1 ? spanOf(group.flatMap((o) => o.pieces)) : span(l));
      const all = group.reduce((g, o) => g.union(boxes.get(o)!), new Box3());
      const far = 7;
      const near = [...boxes].filter(([o, b]) => !group.includes(o) && b.max.x > all.min.x - far && b.min.x < all.max.x + far && b.max.z > all.min.z - far && b.min.z < all.max.z + far).map(([o]) => span(o));
      let best: { dx: number; dz: number; by: number; cost: number; fine?: boolean } | undefined;
      // (Where it truly lies first; only if there is no such place, where it lies well enough.)
      for (const most of [0.25, 0.6]) for (let t = 1; t < 196 && !(most > 0.25 && best?.fine); t++) {
        const [a, r] = [t * 2.39996, 0.5 * Math.sqrt(t)];
        const [di, dj] = [Math.round((Math.cos(a) * r) / CELL), Math.round((Math.sin(a) * r) / CELL)];
        if (best && r > best.cost + 0.5) break;
        // It comes down from above until it meets something.
        let by = Infinity, out = false;
        const tops = cells.map((c) => {
          const [x, z] = [(c.i + di) * CELL, (c.j + dj) * CELL];
          if (!within(x, z)) out = true;
          let h = floor(x, z);
          for (const s of near) h = Math.max(h, s.get(cellOf(c.i + di, c.j + dj))?.[1] ?? -Infinity);
          by = Math.min(by, c.low - h);
          return h;
        });
        if (out) continue;
        void tops;
        // (Judged just as \`unheld\` judges it, where it would lie.)
        const now = balance(cells.map((c) => ({ i: c.i + di, j: c.j + dj, low: c.low - by, high: c.high - by })), under(near, floor));
        const cost = r + Math.max(0, -by) * 1.5;
        if (!hangs(now) && now.air < most && (!best || (most < 0.3 && !best.fine) || cost < best.cost)) best = { dx: di * CELL, dz: dj * CELL, by: by + 0.005, cost, fine: most < 0.3 };
      }
      if (best) {
        for (const o of group) {
          for (const { geometry } of o.pieces) geometry.translate(best.dx, -best.by, best.dz);
          moved(o);
          shifted.add(o);
        }
      } else if (group.length === 1 && laid.some((o) => o !== l && o.what === l.what)) {
        laid.splice(laid.indexOf(l), 1);
        boxes.delete(l);
      }
    }
  }
  return shifted;
}

/**
 * Turn and nudge a broad thing (a mound of leaves, a piece of fish on it) so what it lies on holds it all round, not by
 * one wall. `height`: the ground it comes down on; `sink`: how far it is then pressed in. The caller lets it down.
 * Says whether there was such a place. (A turn a step, so that no frame waits for all of them.)
 */
export function* seat(pieces: FormPiece[], on: FormPiece[], height: (x: number, z: number) => number, sink: number, skinOf: (pieces: FormPiece[]) => [number, number, number][]): Generator<void, boolean> {
  const near = [spanOf(on)];
  // (No tip of it past the edge of what it goes in.)
  const within = new Set([...near[0].keys()].filter((k) => [1, -1, 8192, -8192].every((d) => near[0].has(k + d))));
  const past = (cells: Cell[], di: number, dj: number) => cells.some((c) => !within.has(cellOf(c.i + di, c.j + dj)));
  const box = pieces.reduce((b, { geometry }) => (geometry.computeBoundingBox(), b.union(geometry.boundingBox!)), new Box3());
  const [cx, cz] = [(box.min.x + box.max.x) / 2, (box.min.z + box.max.z) / 2];
  const turned = (a: number) => { for (const { geometry } of pieces) geometry.translate(-cx, 0, -cz).rotateY(a).translate(cx, 0, cz); };
  const [turns, step] = [24, Math.PI / 12];
  interface Place { cost: number; turn: number; di: number; dj: number; r: number }
  const costOf = (cells: Cell[], all: number, { di, dj, r }: Omit<Place, 'cost' | 'turn'>, by: number) => {
    const { over, air } = balance(cells.map((c) => ({ i: c.i + di, j: c.j + dj, low: c.low - by, high: c.high - by })), under(near, () => 0));
    // (`over` is a share of the size, by the number of cells looked at.)
    return Math.max(0, over * Math.sqrt(cells.length / all) - 0.08) * 6 + Math.max(0, air - 0.4) * 0.5 + r * 0.15;
  };
  // Every place, roughly: by the lowest point over each cell, and its balance by some of them.
  const places: Place[] = [];
  for (let turn = 0; turn < turns; turn++) {
    const cells = cellsOf(spanOf(pieces));
    const some = cells.length > 1200 ? cells.filter((c) => (c.i + c.j * 2) % 5 === 0) : cells;
    for (let t = 0; t < 14; t++) {
      const [a, r] = [t * 2.39996, 0.3 * Math.sqrt(t)];
      const at = { di: Math.round((Math.cos(a) * r) / CELL), dj: Math.round((Math.sin(a) * r) / CELL), r };
      let by = Infinity;
      for (const c of cells) by = Math.min(by, c.low - height((c.i + at.di) * CELL, (c.j + at.dj) * CELL));
      places.push({ ...at, turn, cost: costOf(some, cells.length, at, by + sink) + (past(cells, at.di, at.dj) ? 3 : 0) });
    }
    turned(step);
    yield;
  }
  // The likeliest of them exactly, as it will come down (one leaf's tip on the rim is all it takes), until one holds.
  let best: Place = { cost: Infinity, turn: 0, di: 0, dj: 0, r: 0 };
  let now = turns;
  let held = false;
  for (const place of places.sort((a, b) => a.cost - b.cost).slice(0, 24)) {
    turned((place.turn - now) * step);
    now = place.turn;
    const cells = cellsOf(spanOf(pieces));
    let by = Infinity;
    for (const [x, y, z] of skinOf(pieces)) by = Math.min(by, y - height(x + place.di * CELL, z + place.dj * CELL));
    yield;
    const out = past(cells, place.di, place.dj);
    const cost = costOf(cells, cells.length, place, by + sink) + (out ? 3 : 0);
    if (cost < best.cost) best = { ...place, cost };
    // (Held all round: what is left of the cost is only the hollow under a mound and how far it moved.)
    const { over } = balance(cells.map((c) => ({ i: c.i + place.di, j: c.j + place.dj, low: c.low - by - sink, high: c.high - by - sink })), under(near, () => 0));
    if (over < 0.08 && !out) { best = place; held = true; break; }
    yield;
  }
  turned((best.turn - now) * step);
  for (const { geometry } of pieces) geometry.translate(best.di * CELL, 0, best.dj * CELL);
  return held;
}
