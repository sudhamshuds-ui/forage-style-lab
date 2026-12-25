import { isGlassPaint } from '../kit/crystal';
import type { BufferGeometry } from 'three';
import type { FormPiece } from '../../ingredients/forms/kit/piece';
import { Table } from '../kit/place';
import { heroVariants } from '../assets/foodAssets';
import heroGroups from '../assets/heroGroups.json';
import { cover, looseParts } from './contact';
import type { Laid } from './heroBuild';

/**
 * The last of a dish's gaps (the polish round, P2). A model stands on a flat floor, a plate does not: its rim
 * rises, so one tomato on the rim held the other a centimetre in the air. Here each thing that stands by itself
 * comes down by itself, with what lies on it; and each crumb, seed or chive of a model comes down by itself.
 */

/** The separate bodies of a model's part, worked out once (a hero's geometry is copied for each dish). */
const PARTS = new WeakMap<BufferGeometry, Uint32Array[]>();
const SOURCE = new WeakMap<BufferGeometry, BufferGeometry>();
export function copyOf(source: BufferGeometry): BufferGeometry {
  const copy = source.clone();
  SOURCE.set(copy, source);
  return copy;
}
function bodies(g: BufferGeometry): Uint32Array[] {
  const source = SOURCE.get(g) ?? g;
  let parts = PARTS.get(source);
  if (!parts) PARTS.set(source, (parts = looseParts(source, false).map((corners) => Uint32Array.from(new Set(corners)))));
  return parts;
}

interface Box {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  z0: number;
  z1: number;
}
const EMPTY = (): Box => ({ x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity, z0: Infinity, z1: -Infinity });
function grow(b: Box, g: BufferGeometry, points?: Uint32Array): Box {
  const pos = g.getAttribute('position');
  const n = points?.length ?? pos.count;
  for (let k = 0; k < n; k++) {
    const i = points ? points[k] : k;
    const [x, y, z] = [pos.getX(i), pos.getY(i), pos.getZ(i)];
    if (x < b.x0) b.x0 = x;
    if (x > b.x1) b.x1 = x;
    if (y < b.y0) b.y0 = y;
    if (y > b.y1) b.y1 = y;
    if (z < b.z0) b.z0 = z;
    if (z > b.z1) b.z1 = z;
  }
  return b;
}
/** How far these points are over the ground (cm). */
function over(g: BufferGeometry, ground: { height: (x: number, z: number) => number }, points: Uint32Array): number {
  const pos = g.getAttribute('position');
  let gap = Infinity;
  for (const i of points) gap = Math.min(gap, pos.getY(i) - ground.height(pos.getX(i), pos.getZ(i)));
  return gap;
}
function lower(g: BufferGeometry, by: number, points?: Uint32Array): void {
  const pos = g.getAttribute('position');
  const n = points?.length ?? pos.count;
  for (let k = 0; k < n; k++) {
    const i = points ? points[k] : k;
    pos.setY(i, pos.getY(i) - by);
  }
  pos.needsUpdate = true;
}

/** A model's rigid groups: the parts that touch each other, so they move as one. Worked out once for each set of parts. */
interface Group {
  /** Which part, and which of its points. */
  parts: { n: number; points: Uint32Array }[];
  /** Points all over it, in the model's own place. */
  skin: number[];
  box: Box;
}
const GROUPS = new WeakMap<BufferGeometry, Map<string, Group[]>>();

/** For each part of a model, which group each of its separate bodies belongs to (`heroGroups.json`, written by settle.test.ts). */
export type Baked = Record<string, number[][]>;
export function findGroups(sources: BufferGeometry[]): number[][] {
  const all = sources.flatMap((g, n) => looseParts(g, false).map((corners) => {
    const skin: number[] = [];
    cover(g, corners, skin, 0.1);
    return { n, skin };
  }));
  const parent = all.map((_, i) => i);
  const find = (i: number): number => {
    while (parent[i] !== i) i = parent[i] = parent[parent[i]];
    return i;
  };
  // (Two parts touch when they share a small cell, or have neighbouring ones.)
  const cell = 0.1;
  const at = (v: number) => Math.floor(v / cell) + 4096;
  const grid = new Map<number, number>();
  const cells = all.map(({ skin }, i) => {
    const own = new Set<number>();
    for (let k = 0; k < skin.length; k += 3) own.add(at(skin[k]) * 67108864 + (at(skin[k + 1]) - 4000) * 8192 + at(skin[k + 2]));
    for (const c of own) {
      const first = grid.get(c);
      if (first === undefined) grid.set(c, i);
      else parent[find(i)] = find(first);
    }
    return own;
  });
  cells.forEach((own, i) => {
    for (const c of own) for (const dx of [-67108864, 0, 67108864]) for (const dy of [-8192, 0, 8192]) for (const dz of [-1, 0, 1]) {
      const m = grid.get(c + dx + dy + dz);
      if (m !== undefined && m !== i) parent[find(i)] = find(m);
    }
  });
  const names = new Map<number, number>();
  const out: number[][] = sources.map(() => []);
  all.forEach(({ n }, i) => {
    const root = find(i);
    if (!names.has(root)) names.set(root, names.size);
    out[n].push(names.get(root)!);
  });
  return out;
}

/** The parts of a model that are set down as they are: its fixed shell, but for what only fills it and its crumbs. */
export const fixedParts = (shells: { role: string; group: string; geometry: BufferGeometry }[]) => shells.filter((s) => !s.group && s.role !== 'fill' && !isGlassPaint(s.role) && !isCrumb(s));

function groupsOf(shell: FormPiece[], hero: string, variant: string): Group[] {
  const sources = shell.map((p) => SOURCE.get(p.geometry) ?? p.geometry);
  const key = sources.map((g) => g.id).join();
  let sets = GROUPS.get(sources[0]);
  if (!sets) GROUPS.set(sources[0], (sets = new Map()));
  const known = sets.get(key);
  if (known) return known;
  const list: Group[] = [];
  const parts = fixedParts(heroVariants(hero)!.get(variant)!.shells).map((s) => s.geometry);
  // (With a part left out, a pool no table ingredient made, what it held together may come apart.)
  const here = sources.filter((g) => parts.includes(g));
  const kept = (heroGroups as Baked)[`${hero} ${variant}`];
  let baked = kept;
  if (here.length < parts.length) {
    const found = findGroups(here);
    if (new Set(found.flat()).size > 1) (baked = []), here.forEach((g, i) => (baked[parts.indexOf(g)] = found[i]));
    else baked = undefined as unknown as number[][];
  }
  if (baked) {
    const sorted = new Map<number, Group>();
    sources.forEach((g, n) => {
      const own = baked[parts.indexOf(g)];
      if (!own) return;
      looseParts(g, false).forEach((corners, i) => {
        const group = sorted.get(own[i]) ?? { parts: [], skin: [], box: EMPTY() };
        const points = Uint32Array.from(new Set(corners));
        group.parts.push({ n, points });
        cover(g, corners, group.skin, 0.2);
        grow(group.box, g, points);
        sorted.set(own[i], group);
      });
    });
    list.push(...[...sorted.values()].sort((p, q) => p.box.y0 - q.box.y0));
  }
  sets.set(key, list);
  return list;
}

/**
 * Each thing a model sets down by itself comes down by itself (the ware is not flat, and a model's own parts
 * do not all end at its floor), with all that lies on it. `by` is how far the whole has already come down.
 */
export function standEach(shell: FormPiece[], rest: Laid[], floor: (x: number, z: number) => number, hero: string, variant: string, least = 0.08): void {
  if (!shell.length) return;
  const groups = groupsOf(shell, hero, variant);
  if (groups.length < 2) return;
  // Where the model is now against where it was made.
  const [g0, p0] = [shell[0].geometry.getAttribute('position'), (SOURCE.get(shell[0].geometry) ?? shell[0].geometry).getAttribute('position')];
  const [mx, my, mz] = [g0.getX(0) - p0.getX(0), g0.getY(0) - p0.getY(0), g0.getZ(0) - p0.getZ(0)];
  // (Every height of what is down already: only what is under a thing stops it, not what stands over its edge.)
  const down = new Map<number, number[]>();
  const key = (x: number, z: number) => Math.floor(x / 0.2) * 100003 + Math.floor(z / 0.2);
  const falls = groups.map(({ skin }) => {
    let gap = Infinity;
    for (let k = 0; k < skin.length; k += 3) {
      const [x, y, z] = [skin[k] + mx, skin[k + 1] + my, skin[k + 2] + mz];
      gap = Math.min(gap, y - floor(x, z));
      for (const h of down.get(key(x, z)) ?? []) if (h < y + 0.05) gap = Math.min(gap, y - h);
    }
    const by = gap > least && gap < 4 ? gap : 0;
    for (let k = 0; k < skin.length; k += 3) {
      const at = key(skin[k] + mx, skin[k + 2] + mz);
      const list = down.get(at);
      if (list) list.push(skin[k + 1] + my - by);
      else down.set(at, [skin[k + 1] + my - by]);
    }
    return by;
  });
  if (falls.every((by) => !by)) return;
  // What lies on each: whatever is over it, by the highest thing under its middle.
  const tops = groups.map(({ skin }) => {
    const t = new Table(() => -Infinity, 0.3);
    for (let k = 0; k < skin.length; k += 3) t.raise(skin[k] + mx, skin[k + 2] + mz, skin[k + 1] + my);
    return t;
  });
  const carrier = (b: Box): number => {
    let best = -1, high = -Infinity;
    for (const [u, v] of [[0, 0], [0.25, 0], [-0.25, 0], [0, 0.25], [0, -0.25]]) {
      const [x, z] = [(b.x0 + b.x1) / 2 + u * (b.x1 - b.x0), (b.z0 + b.z1) / 2 + v * (b.z1 - b.z0)];
      tops.forEach((t, n) => {
        const h = t.height(x, z);
        if (h > high && h < b.y1 + 0.3) (high = h), (best = n);
      });
    }
    return best < 0 ? 0 : falls[best];
  };
  const carried: [BufferGeometry, number, Uint32Array?][] = [];
  for (const p of shell) if (isCrumb(p)) for (const points of bodies(p.geometry)) carried.push([p.geometry, carrier(grow(EMPTY(), p.geometry, points)), points]);
  for (const l of rest) {
    if (l.mass || l.pieces.some((p) => p.bit)) {
      for (const p of l.pieces) carried.push([p.geometry, carrier(grow(EMPTY(), p.geometry))]);
      continue;
    }
    const b = EMPTY();
    for (const p of l.pieces) grow(b, p.geometry);
    const by = carrier(b);
    for (const p of l.pieces) carried.push([p.geometry, by]);
  }
  groups.forEach((g, n) => {
    if (falls[n]) for (const { n: part, points } of g.parts) lower(shell[part].geometry, falls[n], points);
  });
  // (A crumb of filling low on a cut face goes no lower than the ware.)
  for (const [g, by, points] of carried) if (by) lower(g, points ? by : Math.min(by, Math.max(0, lowest({ what: '', pieces: [{ role: '', geometry: g }] }, floor))), points);
}

/** Every height in each cell, to ask what is under a given one. */
function columns(pieces: (FormPiece & { owner?: number })[], floor: (x: number, z: number) => number) {
  const cells = new Map<number, number[]>();
  const owners = new Map<number, number[]>();
  const key = (x: number, z: number) => Math.floor(x / 0.15) * 100003 + Math.floor(z / 0.15);
  /** A cell's heights by whose they are, each from low to high: a cell under a fine mesh holds hundreds. */
  const sorted = new Map<number, { owner: number; heights: Float64Array }[]>();
  const byOwner = (k: number): { owner: number; heights: Float64Array }[] => {
    let groups = sorted.get(k);
    if (groups) return groups;
    groups = [];
    const list = cells.get(k) ?? [];
    const by = owners.get(k) ?? [];
    const lists = new Map<number, number[]>();
    let owner = NaN;
    let own: number[] = [];
    for (let i = 0; i < list.length; i++) {
      if (by[i] !== owner) {
        owner = by[i];
        own = lists.get(owner) ?? [];
        lists.set(owner, own);
      }
      own.push(list[i]);
    }
    for (const [whose, heights] of lists) groups.push({ owner: whose, heights: Float64Array.from(heights).sort() });
    sorted.set(k, groups);
    return groups;
  };
  /** How many of these heights (from low to high) lie below y. */
  const below = (heights: Float64Array, y: number): number => {
    let from = 0;
    let to = heights.length;
    while (from < to) {
      const half = (from + to) >> 1;
      if (heights[half] < y) from = half + 1;
      else to = half;
    }
    return from;
  };
  // (One sample after another mostly falls into the same cell: its lists are still at hand.)
  let last = NaN;
  let heights: number[] = [];
  let theirs: number[] = [];
  for (const piece of pieces) {
    const owner = piece.owner ?? -1;
    Table.sample([piece], (q) => {
      const k = key(q.x, q.z);
      if (k !== last) {
        last = k;
        const list = cells.get(k);
        if (list) (heights = list), (theirs = owners.get(k)!);
        else cells.set(k, (heights = [])), owners.set(k, (theirs = []));
      }
      heights.push(q.y);
      theirs.push(owner);
    }, 0.15);
  }
  return {
    /** Whether any of these points is on a surface, whichever way it faces. */
    touches: (g: BufferGeometry, points: Uint32Array) => {
      const pos = g.getAttribute('position');
      return points.some((i) => cells.get(key(pos.getX(i), pos.getZ(i)))?.some((h) => Math.abs(h - pos.getY(i)) < 0.12));
    },
    /** Whether something not its own is just under (x, y, z). */
    on: (x: number, y: number, z: number, own: number): boolean => {
      if (y - floor(x, z) < 0.1) return true;
      const k = key(x, z);
      const list = cells.get(k);
      if (list) for (let i = 0; i < list.length; i++) if (list[i] > y - 0.1 && list[i] < y + 0.03 && owners.get(k)![i] !== own) return true;
      return false;
    },
    /** Whatever touches (x, y, z), each by its owner. */
    meets: (x: number, y: number, z: number, met: Set<number>): void => {
      for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++)
        for (const { owner, heights } of byOwner(key(x + dx * 0.15, z + dz * 0.15))) {
          if (met.has(owner)) continue;
          // (If any is near enough, one of the two nearest is.)
          const i = below(heights, y);
          if ((i < heights.length && Math.abs(heights[i] - y) < 0.14) || (i > 0 && Math.abs(heights[i - 1] - y) < 0.14)) met.add(owner);
        }
    },
    /**
     * A point comes straight down from (x, y, z), a step at a time: the first of `steps` (below `most`) at
     * which it touches something of `whose`; `most` if it never does.
     */
    firstTouch: (x: number, y: number, z: number, whose: Set<number>, steps: number[], most: number): number => {
      let first = most;
      for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++)
        for (const { owner, heights } of byOwner(key(x + dx * 0.15, z + dz * 0.15))) {
          if (!whose.has(owner)) continue;
          // (It meets the highest one that is not already above it before any other.)
          let i = below(heights, y + 0.15) - 1;
          while (i >= 0 && heights[i] - y >= 0.14) i--;
          if (i < 0) continue;
          const h = heights[i];
          for (let k = Math.max(0, Math.floor((y - h - 0.14) / 0.05) - 2); k < first; k++)
            if (Math.abs(h - (y - steps[k])) < 0.14) first = k;
        }
      return first;
    },
    under: (y: number) => ({
      height: (x: number, z: number) => {
        let high = floor(x, z);
        for (const h of cells.get(key(x, z)) ?? []) if (h <= y && h > high) high = h;
        return high;
      },
    }),
  };
}

/** What a model scatters: crumbs, seeds, chives. Each lies where it falls. */
const CRUMBS = new Set(['greens', 'granola', 'sesame', 'paprika', 'salt', 'pepperFleck', 'sprinkle', 'crumbs', 'nuts', 'biscuit']);

const isCrumb = (p: { role: string; geometry: BufferGeometry }): boolean => CRUMBS.has(p.role.replace(/\d+$/, '')) && bodies(p.geometry).length > 1;

/** Each crumb in the air comes down onto what is under it (a crumb that lies is left as it is). */
export function dropCrumbs(shell: FormPiece[], rest: FormPiece[], floor: (x: number, z: number) => number, least = 0.08, only?: string): void {
  const crumbs = shell.filter((p) => isCrumb(p) && (!only || p.role === only));
  letDown(crumbs, [...shell.filter((p) => !crumbs.includes(p)), ...rest], floor, least);
}

/** Strewn pieces let fall once more, each by itself, onto what is under them now. */
export function fallAgain(strewn: FormPiece[], rest: FormPiece[], floor: (x: number, z: number) => number): void {
  letDown(strewn, rest, floor, 0.08);
}

function letDown(crumbs: FormPiece[], others: FormPiece[], floor: (x: number, z: number) => number, least: number): void {
  if (!crumbs.length) return;
  const levels = columns(others, floor);
  const ground = new Table(() => -Infinity, 0.15);
  const down: { g: BufferGeometry; points: Uint32Array; y: number }[] = [];
  const sticky = new Set(crumbs.filter((p) => p.role === 'crumbs' || p.role === 'sesame' || p.role === 'paprika').map((p) => p.geometry));
  for (const p of crumbs) for (const points of bodies(p.geometry)) down.push({ g: p.geometry, points, y: grow(EMPTY(), p.geometry, points).y0 });
  // (The lowest first, and each is ground for the next: a heap of them stays a heap. One stuck to the side of a thing stays there.)
  for (const { g, points, y } of down.sort((a, b) => a.y - b.y)) {
    if (!sticky.has(g) || !levels.touches(g, points)) {
      const under = levels.under(y + 0.05);
      const gap = over(g, { height: (x, z) => Math.max(under.height(x, z), ground.height(x, z)) }, points);
      if (gap > least && gap < 8) lower(g, gap, points);
    }
    const pos = g.getAttribute('position');
    for (const i of points) ground.raise(pos.getX(i), pos.getZ(i), pos.getY(i));
  }
}

/** How far a thing is over the ware itself (cm): it may never go through it. */
function lowest(l: Laid, floor: (x: number, z: number) => number): number {
  let low = Infinity;
  for (const { geometry } of l.pieces) {
    const pos = geometry.getAttribute('position');
    for (let i = 0; i < pos.count; i++) low = Math.min(low, pos.getY(i) - floor(pos.getX(i), pos.getZ(i)));
  }
  return low;
}

/** Last, any ingredient left in the air (what it lay on has come down) comes down too. */
export function restLoose(all: Laid[], floor: (x: number, z: number) => number): void {
  const mine = all.flatMap((l, n) => (l.held || l.mass || l.stacked || l.pieces.some((p) => p.bit || p.asset?.startsWith('hero-')) ? [] : [n]));
  if (!mine.length) return;
  for (let pass = 0; pass < 7; pass++) {
    // The two highest things over each cell.
    const cells = new Map<number, [number, number, number, number]>();
    all.forEach((l, n) => {
      for (const p of l.pieces) for (const [k, y] of Table.tops(p.geometry, 0.15)) {
        const c = cells.get(k);
        if (!c) cells.set(k, [y, n, -Infinity, -1]);
        else if (c[1] === n) c[0] = Math.max(c[0], y);
        else if (y > c[0]) (c[2] = c[0]), (c[3] = c[1]), (c[0] = y), (c[1] = n);
        else if (y > c[2]) (c[2] = y), (c[3] = n);
      }
    });
    let moved = false;
    let beneath: ReturnType<typeof columns> | undefined;
    for (const n of mine) {
      const gaps: number[] = [];
      let points = 0;
      let open = 0;
      for (const { geometry } of all[n].pieces) {
        const pos = geometry.getAttribute('position');
        points += pos.count;
        for (let i = 0; i < pos.count; i++) {
          const [x, z] = [pos.getX(i), pos.getZ(i)];
          const c = cells.get(Math.floor(x / 0.15) * 100003 + Math.floor(z / 0.15));
          const over = pos.getY(i) - Math.max(floor(x, z), c ? (c[1] === n ? c[2] : c[0]) : -Infinity);
          // (Well under another's top, it is beside that or beneath its edge, not on it.)
          if (over > -0.3) gaps.push(over);
          if (over > -0.12) open++;
        }
      }
      let gap = 0;
      if (open < points * 0.8) {
        // (Partly under something else: what is over it says nothing. Let down a little at a time until it
        // truly touches something beneath it; if it does already, it stays.)
        beneath ??= columns(all.flatMap((l, m) => l.pieces.map((p) => ({ ...p, owner: m }))), floor);
        const own = skinOf(all[n]);
        const most = Math.min(3, lowest(all[n], floor));
        while (gap < most && !own.some(([x, y, z]) => beneath!.on(x, y - gap, z, n))) gap += 0.05;
        if (gap >= most) gap = Math.max(0, most);
      } else {
        gaps.sort((a, b) => a - b);
        // (One point beside a cliff reads its top, as if it lay on it: the lowest fiftieth says what it lies on.)
        const most = gaps[Math.floor(gaps.length * 0.02)] ?? 0;
        gap = Math.min(lowest(all[n], floor), gaps[0] > 0.1 ? gaps[0] : most > 0.15 ? Math.min(most - 0.05, gaps[0] + 0.32) : 0);
      }
      if (gap <= 0.04 || gap > 5) continue;
      for (const { geometry } of all[n].pieces) lower(geometry, gap);
      moved = true;
      beneath = undefined;
    }
    if (!moved) break;
  }
  groupsDown(all, mine, floor);
}

/** Points all over a thing's surface. */
function skinOf(l: Laid): [number, number, number][] {
  const out: [number, number, number][] = [];
  for (const { geometry } of l.pieces) {
    const index = geometry.getIndex();
    const flat: number[] = [];
    cover(geometry, index ? index.array : Array.from({ length: geometry.getAttribute('position').count }, (_, i) => i), flat, 0.2);
    for (let i = 0; i < flat.length; i += 3) out.push([flat[i], flat[i + 1], flat[i + 2]]);
  }
  return out;
}

/** Pieces that hold only each other come down together, until one of them is on something that is held. */
function groupsDown(all: Laid[], mine: number[], floor: (x: number, z: number) => number): void {
  const loose = new Set(mine);
  for (let pass = 0; pass < 4; pass++) {
    const levels = columns(all.flatMap((l, m) => l.pieces.map((p) => ({ ...p, owner: m }))), floor);
    const skins = new Map(mine.map((n) => [n, skinOf(all[n])]));
    const met = new Map<number, Set<number>>();
    const held = new Set(all.flatMap((_, n) => (loose.has(n) ? [] : [n])));
    for (const n of mine) {
      const touched = new Set<number>();
      for (const [x, y, z] of skins.get(n)!) levels.meets(x, y, z, touched);
      met.set(n, touched);
      if (lowest(all[n], floor) < 0.14) held.add(n);
    }
    // (Touching goes both ways.)
    for (const [n, touched] of met) for (const m of touched) met.get(m)?.add(n);
    const spread = (from: Iterable<number>, into: Set<number>): void => {
      const open = [...from];
      for (const m of open) for (const n of mine) if (!into.has(n) && met.get(n)!.has(m)) into.add(n), open.push(n);
    };
    spread([...held], held);
    const left = mine.filter((n) => !held.has(n));
    if (!left.length) return;
    while (left.length) {
      const group = new Set([left[0]]);
      spread([left[0]], group);
      const points = [...group].flatMap((n) => skins.get(n)!);
      const most = Math.max(0, Math.min(...[...group].map((n) => lowest(all[n], floor))));
      // Down a twentieth at a time until any point of it is on something held. (Coming straight down, each
      // point only ever passes the same few heights, so each says at which step it would get there; the
      // first of them all is where the group stops.)
      const steps: number[] = [];
      for (let at = 0; at < most; at = Math.min(most, at + 0.05)) steps.push(at);
      let first = steps.length;
      for (const [x, y, z] of points) if (first) first = levels.firstTouch(x, y, z, held, steps, first);
      const gap = steps[first] ?? most;
      for (const n of group) {
        for (const { geometry } of all[n].pieces) lower(geometry, gap);
        left.splice(left.indexOf(n), 1);
      }
    }
  }
}
