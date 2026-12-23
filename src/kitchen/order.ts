import type { CookChoices } from './panel';

/**
 * The order: the side panel's one sentence ("Turn spinach and lemon into a savoury main, a little
 * wild."). This file only decides the words; panel.ts puts them on the page.
 */

/** The three moods of the wild level. The recipes change at the same two places (`band` in compose/pick.ts). */
export type WildBand = 0 | 1 | 2;
export const wildBand = (wild: number): WildBand => (wild < 30 ? 0 : wild < 70 ? 1 : 2);
export const WILD_WORDS = ['by the book', 'a little wild', 'completely unhinged'] as const;
export const WILD_NAMES = ['Classic', 'Curious', 'Unhinged'] as const;

/** How a taste reads inside the sentence. */
export const tasteWord = (taste: string): string => (taste === 'Both' ? 'sweet and savoury' : taste.toLowerCase());
/** (Drink has no chip: the hidden test hook course=drink reads as a snack, as it always has.) */
export const courseWord = (course: string): string => (course === 'Drink' ? 'snack' : course.toLowerCase());

export type OrderPart =
  | { kind: 'plain'; text: string }
  | { kind: 'ingredient'; text: string }
  | { kind: 'choice'; key: 'taste' | 'course' | 'wild'; text: string };

/** The sentence, in pieces: grey joining words, the ingredients on the table, and the three choices. */
export function orderParts(names: string[], choices: CookChoices): OrderPart[] {
  const parts: OrderPart[] = [];
  const plain = (text: string) => parts.push({ kind: 'plain', text });
  if (names.length === 0) plain('Make me a ');
  else {
    plain('Turn ');
    names.forEach((name, i) => {
      if (i > 0) plain(i === names.length - 1 ? ' and ' : ', ');
      parts.push({ kind: 'ingredient', text: name.toLowerCase() });
    });
    plain(' into a ');
  }
  parts.push({ kind: 'choice', key: 'taste', text: tasteWord(choices.taste) });
  plain(' ');
  parts.push({ kind: 'choice', key: 'course', text: courseWord(choices.course) });
  plain(', ');
  parts.push({ kind: 'choice', key: 'wild', text: WILD_WORDS[wildBand(choices.wild)] });
  plain('.');
  return parts;
}

/** The whole sentence as plain text (for screen readers and the tests). */
export const orderText = (names: string[], choices: CookChoices): string => orderParts(names, choices).map((part) => part.text).join('');
