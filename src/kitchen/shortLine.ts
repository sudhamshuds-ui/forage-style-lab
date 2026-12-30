/**
 * What a dish says about itself, short (the user, 2026-12-25: "can we have descriptions short, they are too
 * long"): how it was made, in two lines on a phone at the most. The whole text also lists every ingredient, but
 * the name and the little icons have said that already.
 */
export const SHORT_LINE = 72;
/** One sentence no longer than this is left as it was written (a classic's own line). */
const WHOLE = 90;
/** Shorter than this it says too little to stand alone. */
const LEAST = 16;
/** Where a sentence can stop and still be one, the best places first. (Never after "of", or inside a pair of adjectives.) */
const STOPS = [
  /: /g,
  /, (?=(?:with|under|over|full|finished|topped|filled|loaded|rippled|cut|served|a|an|and|small|two|three|on) |[a-z ]+ (?:poured|melting) )/g,
  /(?:,? (?:and )?(?:[a-z]+ed|spread|cut|full|bright)(?: and [a-z]+ed)?)? with /g,
  / (?:under|over|on|in) /g,
];
/** What is left hanging after some cuts: "..., bright", "... and topped", "... split and". */
const LOOSE = /(?:,? (?:and|or|with)| (?:filled|topped|finished|spread|served|made)|, [a-z]+)$/;

export function shortLine(text: string): string {
  // Its first sentence, without the country it comes from.
  const first = (text.trim().match(/^[^.]+/)?.[0] ?? '').replace(/, the [^,]+ way$/, '');
  if (!first) return '';
  if (first.length <= SHORT_LINE || (first.length < WHOLE && `${first}.` === text.trim() && !first.includes(':'))) return `${first}.`;
  // (Two lines; or, where no place is that early, the first good one.)
  for (const most of [SHORT_LINE, 200]) {
    for (const stop of STOPS) {
      const ends = [...first.matchAll(stop)].map((match) => match.index).filter((at) => at >= LEAST && at <= most);
      if (!ends.length) continue;
      let short = first.slice(0, most === SHORT_LINE ? ends[ends.length - 1] : ends[0]);
      while (LOOSE.test(short)) short = short.replace(LOOSE, '');
      if (short.length >= LEAST) return `${short}.`;
    }
    // A list, where it is the first thing in it that counts: "...heaped with diced tomato and salmon flakes".
    const list = first.match(/^.*?\b(?:with|show|of|round) [a-z' -]+?(?=, | and )/)?.[0];
    if (list && list.length <= most) return `${list}.`;
  }
  return `${first}.`;
}
