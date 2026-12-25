import type { CookChoices } from './pick';

/** (Apart from pick.ts, so a page can name a dish without carrying all that makes it.) */
export function hashText(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** The seed for a cook: the table (in any order), the course, the taste, and which attempt this is. */
export function cookSeed(ids: string[], choices: CookChoices, attempt = 0): number {
  return hashText([...ids].sort().join('+') + `|${choices.course}|${choices.taste}|${attempt}`);
}
