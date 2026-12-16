/**
 * The locked dishes (docs/forage-specs/golden/manifest.json): the ones the user called finished.
 * Each is cooked again as its board's link cooks it and must be the same to 0.001 cm, piece group by
 * piece group, and in its paint. A dish the user asked one change to leaves out only that group (`free`).
 * WRITE_GOLDEN=1 adds dishes that are not in the manifest yet (done once a round, from the branch before any
 * change); it never rewrites one that is. (The polish round took the mirrored light off every dish made with the
 * assets, P5: that is one switch on the dish, `noShine`, and no part's own paint.)
 */
import { beforeAll, describe, expect, it } from 'vitest';
import type { FormPiece } from '../../ingredients/forms/kit/piece';
import { boardDishes, cookBoard, loadAssets, type BoardDish } from './boards';
import { RESTING } from './rest';

declare const process: { env: Record<string, string | undefined> };
const nodeFs = 'node:fs';
const { readFileSync, writeFileSync } = await import(/* @vite-ignore */ nodeFs);
const at = (path: string) => new URL(`../../../${path}`, import.meta.url);
const read = (path: string): Uint8Array => readFileSync(at(path));
const FILE = 'docs/forage-specs/golden/manifest.json';

interface Golden {
  hero: string;
  variant: string;
  title: string;
  groups: Record<string, string>;
  paint: Record<string, string>;
  /** Piece groups and roles the user asked to change: left out. */
  free?: string[];
  freePaint?: string[];
}

function hash(values: Iterable<number | string>): string {
  let a = 2166136261, b = 5381;
  for (const v of values)
    for (const c of `${v};`) {
      a = Math.imul(a ^ c.charCodeAt(0), 16777619);
      b = (Math.imul(b, 33) ^ c.charCodeAt(0)) | 0;
    }
  return `${(a >>> 0).toString(16)}${(b >>> 0).toString(16)}`;
}

function* points(pieces: FormPiece[]): Generator<number | string> {
  for (const p of pieces) {
    yield p.role;
    for (const v of p.geometry.getAttribute('position').array as Float32Array) yield Math.round(v * 1000) || 0;
  }
}

function measure(d: BoardDish): Golden {
  const { idea, laid, paint } = cookBoard(d);
  const groups: Record<string, string> = {};
  const seen = new Map<string, number>();
  for (const l of laid) {
    // (A shell's parts each by role: a syrup may change where its pancake may not.)
    const bits: [string, FormPiece[]][] = l.pieces[0]?.asset?.startsWith('hero-') ? [...new Set(l.pieces.map((p) => p.role))].map((role) => [`${l.what}/${role}`, l.pieces.filter((p) => p.role === role)]) : [[l.what, l.pieces]];
    for (const [what, pieces] of bits) {
      const n = (seen.get(what) ?? 0) + 1;
      seen.set(what, n);
      groups[`${what}#${n}`] = hash(points(pieces));
    }
  }
  return { hero: idea.hero?.id ?? '', variant: idea.hero?.variant ?? '', title: idea.title, groups, paint: Object.fromEntries(Object.entries(paint).map(([role, p]) => [role, hash([JSON.stringify(p)])])) };
}

beforeAll(async () => {
  await loadAssets(read);
  RESTING.measure = true;
}, 60000);

// WRITE_HASHES=<file> writes one hash of every board dish as built (its points and its paint), to tell which rounds a run changed.
if (process.env.WRITE_HASHES)
  it('writes the hash of every board dish', () => {
    const out = Object.fromEntries(boardDishes(read).map((d) => {
      const { idea, parts, paint } = cookBoard(d);
      return [d.cell, { title: idea.title, hero: idea.hero ? `${idea.hero.id} ${idea.hero.variant}` : '', built: hash([...points(parts), JSON.stringify(paint)]) }];
    }));
    writeFileSync(at(process.env.WRITE_HASHES!), `${JSON.stringify(out, null, 1)}\n`);
  }, 600000);

describe('golden: the locked dishes', () => {
  const locked = boardDishes(read).filter((d) => d.status.startsWith('LOCK'));
  if (process.env.WRITE_GOLDEN) {
    it('writes the manifest', () => {
      const kept: Record<string, Golden> = JSON.parse(new TextDecoder().decode(read(FILE)));
      writeFileSync(at(FILE), `${JSON.stringify(Object.fromEntries(locked.map((d) => [`${d.cell} ${d.dish}`, kept[`${d.cell} ${d.dish}`] ?? measure(d)])), null, 1)}\n`);
    }, 600000);
    return;
  }
  const golden: Record<string, Golden> = JSON.parse(new TextDecoder().decode(read(FILE)));
  it.each(locked.map((d) => [`${d.cell} ${d.dish}`, d] as const))('%s', (key, d) => {
    const was = golden[key];
    const is = measure(d);
    const free = (what: string) => !!was.free?.includes(what.replace(/#\d+$/, ''));
    const wrong: string[] = [];
    if (is.hero !== was.hero || is.variant !== was.variant) wrong.push(`is ${is.hero} ${is.variant}, was ${was.hero} ${was.variant}`);
    if (is.title !== was.title) wrong.push(`title "${is.title}", was "${was.title}"`);
    for (const what of new Set([...Object.keys(was.groups), ...Object.keys(is.groups)])) if (!free(what) && was.groups[what] !== is.groups[what]) wrong.push(`${what} ${!is.groups[what] ? 'is gone' : !was.groups[what] ? 'is new' : 'changed'}`);
    for (const role of new Set([...Object.keys(was.paint), ...Object.keys(is.paint)])) if (!was.freePaint?.includes(role) && was.paint[role] !== is.paint[role]) wrong.push(`paint of ${role} changed`);
    expect(wrong, wrong.join('\n')).toEqual([]);
  }, 120000);
});
