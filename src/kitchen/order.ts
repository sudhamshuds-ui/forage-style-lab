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
 * is small and comes before it, `tail` is in between and comes after.
 * The mood always has a row of its own, so nothing moves while its slider is dragged.
 */
export interface OrderRow {
  size: 'lead' | 'head' | 'tail';
  parts: OrderPart[];
}

const plain = (text: string): OrderPart => ({ kind: 'plain', text });
const listed = (names: string[]): OrderPart[] =>
  names.flatMap((name, i): OrderPart[] => [...(i ? [plain(i === names.length - 1 ? ' and ' : ', ')] : []), { kind: 'ingredient', text: name.toLowerCase() }]);

/**
 * The sentence, row by row: small "Turn spinach and lemon into", then big "a savoury main,", then the
 * mood. What you are making leads (the user, 2026-12-23: "right now my eyes dont know what to read
 * first"); the ingredients step back, since the painting shows them. The other wordings tried are in
 * the Paper file "Forage", v4.
 */
export function orderRows(names: string[], choices: CookChoices): OrderRow[] {
  return [
    { size: 'lead', parts: names.length ? [plain('Turn '), ...listed(names), plain(' into')] : [plain('Make me')] },
    {
      size: 'head',
      parts: [plain('a '), { kind: 'choice', key: 'taste', text: tasteWord(choices.taste) }, plain(' '), { kind: 'choice', key: 'course', text: courseWord(choices.course) }, plain(',')],
    },
    { size: 'tail', parts: [{ kind: 'choice', key: 'wild', text: WILD_WORDS[wildBand(choices.wild)] }, plain('.')] },
  ];
}

/** The whole sentence as plain text (for the tests). */
export const orderText = (names: string[], choices: CookChoices): string =>
  orderRows(names, choices)
    .map((row) => row.parts.map((part) => part.text).join(''))
    .join(' ');

/** The order in one short line, for a dish you kept: "A savoury main, by the book". */
export const orderLine = (choices: CookChoices): string => `A ${tasteWord(choices.taste)} ${courseWord(choices.course)}, ${WILD_WORDS[wildBand(choices.wild)]}`;

const capital = (text: string) => text[0].toUpperCase() + text.slice(1);
/** The same as three tags: "Main", "Savoury", "By the book" (the user, 2026-12-25). */
export const orderTags = (choices: CookChoices): string[] => [
  capital(courseWord(choices.course)),
  choices.taste === 'Both' ? 'Sweet and savoury' : choices.taste,
  capital(WILD_WORDS[wildBand(choices.wild)]),
];
