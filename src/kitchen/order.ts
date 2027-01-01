import type { CookChoices } from './panel';

/**
 * The order: the side panel's one sentence ("Turn spinach and lemon into a savoury main, with a
 * twist."). This file only decides the words, how large they are and where the lines break; panel.ts puts
 * them on the page.
 */

/** The three moods of the wild level. The recipes change at the same two places (`band` in compose/pick.ts). */
export type WildBand = 0 | 1 | 2;
export const wildBand = (wild: number): WildBand => (wild < 30 ? 0 : wild < 70 ? 1 : 2);
/** As you would say it (the user, 2026-12-31: "by the book / a little wild / unhinged" "doesnt read naturally"). */
export const WILD_WORDS = ['the classic way', 'with a twist', 'with no rules'] as const;
/** On the slider's ends, and read aloud. */
export const WILD_NAMES = ['Classic', 'With a twist', 'No rules'] as const;

/** How a taste reads inside the sentence. */
export const tasteWord = (taste: string): string => (taste === 'Both' ? 'sweet & savoury' : taste.toLowerCase());
/** (Drink has no chip: the hidden test hook course=drink reads as a snack, as it always has.) */
export const courseWord = (course: string): string => (course === 'Drink' ? 'snack' : course.toLowerCase());

export type OrderPart =
  | { kind: 'plain'; text: string }
  | { kind: 'ingredient'; text: string }
  | { kind: 'choice'; key: 'taste' | 'course' | 'wild'; text: string };

/** Words that stay together on a line: "a savoury", "main,", "with a twist.". */
export interface OrderUnit {
  /** The same words in the next sentence: they move to their new place, instead of being written again. */
  key: string;
  parts: OrderPart[];
}

const plain = (text: string): OrderPart => ({ kind: 'plain', text });

/**
 * The sentence, all at one size: the words round your choices are grey, the choices themselves are dark (the
 * user, 2026-12-31, chose this one of five: Paper file "Forage", "The order, type studies", A). It was three
 * sizes with underlines before: "i just dont like how we are showing the typography".
 */
export function orderUnits(names: string[], choices: CookChoices): OrderUnit[] {
  const last = names.length - 1;
  return [
    ...(names.length ? ['Turn'] : ['Make', 'me']).map((word) => ({ key: word, parts: [plain(word)] })),
    ...names.flatMap((name, i): OrderUnit[] => [
      ...(i && i === last ? [{ key: 'and', parts: [plain('and')] }] : []),
      { key: `ingredient ${name}`, parts: [{ kind: 'ingredient', text: name.toLowerCase() }, ...(i < last - 1 ? [plain(',')] : [])] },
    ]),
    ...(names.length ? [{ key: 'into', parts: [plain('into')] }] : []),
    { key: 'taste', parts: [plain('a '), { kind: 'choice', key: 'taste', text: tasteWord(choices.taste) }] },
    { key: 'course', parts: [{ kind: 'choice', key: 'course', text: courseWord(choices.course) }, plain(',')] },
    { key: 'wild', parts: [{ kind: 'choice', key: 'wild', text: WILD_WORDS[wildBand(choices.wild)] }, plain('.')] },
  ];
}

export const unitText = (unit: OrderUnit): string => unit.parts.map((part) => part.text).join('');

/** The whole sentence as plain text (for the tests). */
export const orderText = (names: string[], choices: CookChoices): string => orderUnits(names, choices).map(unitText).join(' ');

/* ---------- How large, and where it breaks ---------- */

/** From one line to the next, in letter sizes. */
export const LINE = 1.18;
/** Its sizes, as shares of the largest: a longer order takes a smaller one (the user: "as it gets longer maybe we decrease size"). */
const SIZES = [1, 0.95, 0.9, 0.85, 0.8, 0.75, 0.7, 0.65, 0.6, 0.55, 0.5];

/**
 * Break words this wide into so many lines, as even as can be. Gives where each new line starts, or nothing
 * when they do not fit. `ties`: how much each word would rather not start a line.
 */
function evenly(widths: number[], space: number, wide: number, lines: number, ties: number[]): number[] | null {
  let best: { at: number[]; loss: number } | null = null;
  const go = (from: number, left: number, at: number[], loss: number): void => {
    if (best && loss >= best.loss) return;
    if (!left) {
      if (from === widths.length) best = { at, loss };
      return;
    }
    let line = -space;
    for (let to = from; to < widths.length - (left - 1); to++) {
      line += space + widths[to];
      if (line > wide) return;
      go(to + 1, left - 1, from ? [...at, from] : at, loss + (wide - line) ** 2 + (from ? (ties[from] ?? 0) : 0));
    }
  };
  go(0, lines, [], 0);
  return best ? (best as { at: number[] }).at : null;
}

export interface OrderFit {
  size: number;
  /** The words that start a new line. */
  breaks: number[];
}

/**
 * The largest size at which the sentence fits its place, and its lines. `widths` and `space` are in letter
 * sizes; `wide`, `tall` and `largest` in pixels.
 */
export function fitOrder(widths: number[], space: number, place: { wide: number; tall: number; largest: number }, ties: number[] = []): OrderFit {
  for (const share of SIZES) {
    const size = Math.round(place.largest * share * 2) / 2;
    const most = Math.min(widths.length, Math.floor(place.tall / (size * LINE) + 0.02));
    for (let lines = 1; lines <= most; lines++) {
      const breaks = evenly(widths, space, place.wide / size, lines, ties);
      if (breaks) return { size, breaks };
    }
  }
  // (Never so with real words and a real screen: the smallest, as many lines as it takes.)
  const size = place.largest * SIZES[SIZES.length - 1];
  for (let lines = 1; lines <= widths.length; lines++) {
    const breaks = evenly(widths, space, place.wide / size, lines, ties);
    if (breaks) return { size, breaks };
  }
  return { size, breaks: widths.map((_, i) => i).slice(1) };
}
