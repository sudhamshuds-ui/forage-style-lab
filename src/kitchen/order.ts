import type { CookChoices } from './panel';

/**
 * The order: the side panel's one sentence ("Turn spinach and lemon into a savoury main, a little
 * wild."). This file only decides the words and which of them lead; panel.ts puts them on the page.
 */

/** The three moods of the wild level. The recipes change at the same two places (`band` in compose/pick.ts). */
export type WildBand = 0 | 1 | 2;
export const wildBand = (wild: number): WildBand => (wild < 30 ? 0 : wild < 70 ? 1 : 2);
export const WILD_WORDS = ['by the book', 'a little wild', 'completely unhinged'] as const;
export const WILD_NAMES = ['Classic', 'Curious', 'Unhinged'] as const;

/** How a taste reads inside the sentence. */
export const tasteWord = (taste: string): string => (taste === 'Both' ? 'sweet & savoury' : taste.toLowerCase());
/** (Drink has no chip: the hidden test hook course=drink reads as a snack, as it always has.) */
export const courseWord = (course: string): string => (course === 'Drink' ? 'snack' : course.toLowerCase());

export type OrderPart =
  | { kind: 'plain'; text: string }
  | { kind: 'ingredient'; text: string }
  | { kind: 'choice'; key: 'taste' | 'course' | 'wild'; text: string };

/**
 * One line (or a few) of the sentence, all at one size. `head` is the one thing to read first; `lead`
 * is small and comes before it, `tail` is in between and comes after. `even` has no headline.
 * The mood always has a row of its own, so nothing moves while its slider is dragged.
 */
export interface OrderRow {
  size: 'lead' | 'head' | 'tail' | 'even';
  parts: OrderPart[];
}

/**
 * Ways to write it, each with something else in front (the user, 2026-12-23: "right now my eyes dont
 * know what to read first"):
 *   dish    small "Turn spinach and lemon into", then big "a savoury main,", then the mood
 *   menu    the ingredients are the headline, like a line on a menu
 *   mood    the mood is the headline
 *   quiet   one size, one grey, and only the three choices are dark
 *   even    the first version: one size, ingredients and choices both dark
 */
export type Wording = 'dish' | 'menu' | 'mood' | 'quiet' | 'even';
export const WORDINGS: { id: Wording; name: string }[] = [
  { id: 'dish', name: 'Dish first' },
  { id: 'menu', name: 'Menu' },
  { id: 'mood', name: 'Mood first' },
  { id: 'quiet', name: 'Quiet' },
  { id: 'even', name: 'Before' },
];

const plain = (text: string): OrderPart => ({ kind: 'plain', text });
const listed = (names: string[]): OrderPart[] =>
  names.flatMap((name, i): OrderPart[] => [...(i ? [plain(i === names.length - 1 ? ' and ' : ', ')] : []), { kind: 'ingredient', text: name.toLowerCase() }]);

export function orderRows(names: string[], choices: CookChoices, wording: Wording = 'dish'): OrderRow[] {
  const taste: OrderPart = { kind: 'choice', key: 'taste', text: tasteWord(choices.taste) };
  const course: OrderPart = { kind: 'choice', key: 'course', text: courseWord(choices.course) };
  const wild: OrderPart = { kind: 'choice', key: 'wild', text: WILD_WORDS[wildBand(choices.wild)] };
  const any = names.length > 0;
  if (wording === 'menu') {
    const title = listed(names);
    if (any) title[0] = { kind: 'ingredient', text: names[0] };
    return [
      { size: 'head', parts: any ? title : [plain('Anything')] },
      { size: 'tail', parts: [plain('as a '), taste, plain(' '), course, plain(',')] },
      { size: 'tail', parts: [wild, plain('.')] },
    ];
  }
  if (wording === 'mood')
    return [
      { size: 'lead', parts: [plain('Make me something')] },
      { size: 'head', parts: [wild, plain(',')] },
      { size: 'tail', parts: [plain('a '), taste, plain(' '), course, ...(any ? [plain(' with '), ...listed(names)] : []), plain('.')] },
    ];
  const opening = any ? [plain('Turn '), ...listed(names), plain(' into')] : [plain('Make me')];
  if (wording === 'dish')
    return [
      { size: 'lead', parts: opening },
      { size: 'head', parts: [plain('a '), taste, plain(' '), course, plain(',')] },
      { size: 'tail', parts: [wild, plain('.')] },
    ];
  return [
    { size: 'even', parts: [...opening, plain(' a '), taste, plain(' '), course, plain(',')] },
    { size: 'even', parts: [wild, plain('.')] },
  ];
}

/** The whole sentence as plain text (for the tests). */
export const orderText = (names: string[], choices: CookChoices, wording?: Wording): string =>
  orderRows(names, choices, wording)
    .map((row) => row.parts.map((part) => part.text).join(''))
    .join(' ');
