import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { LAST_QA, composedDish } from './build';
import { cookSeed, NOUN, numberWord, piecePhrase, pickDish, type CookChoices } from './pick';
import { readPart } from './layout';
import { isComponent } from './components';
import { seededRandom } from '../../ingredients/forms/kit/random';
import { TRAITS } from '../../ingredients/traits';
import type { FormBuilder } from '../../ingredients/forms/kit/piece';
import { foodAssetsOn, setFoodAssets } from '../assets/foodAssets';

// (The Blender assets are on by default now; these checks are on the coded kitchen, so they are turned off here.)
const wasOn = foodAssetsOn();
setFoodAssets(false);
beforeAll(() => setFoodAssets(false));
afterAll(() => setFoodAssets(wasOn));

/**
 * R10 Group 3 (item m): the caption says what is plated. Every piece the caption names is on the
 * plate, with the count the caption gives ("three slices of toast", "a roast drumstick", "a fan of
 * avocado slices"); every table ingredient it names is served or blended in.
 */
const NAMED: [string[], CookChoices][] = [
  [['baguette', 'broccoli', 'tomato'], { course: 'Snack', taste: 'Savoury', wild: 0 }],
  [['chicken', 'rice'], { course: 'Main', taste: 'Savoury', wild: 0 }],
  [['steak', 'potato'], { course: 'Main', taste: 'Savoury', wild: 0 }],
  [['salmon', 'rice', 'avocado'], { course: 'Main', taste: 'Savoury', wild: 0 }],
  [['salmon', 'pepper', 'avocado'], { course: 'Snack', taste: 'Savoury', wild: 0 }],
  [['mushroom', 'pepper', 'potato'], { course: 'Main', taste: 'Savoury', wild: 0 }],
  [['potato', 'onion'], { course: 'Starter', taste: 'Savoury', wild: 0 }],
  [['baguette', 'tomato', 'broccoli'], { course: 'Drink', taste: 'Savoury', wild: 60 }],
  [['apple'], { course: 'Snack', taste: 'Sweet', wild: 0 }],
  [['romaine'], { course: 'Main', taste: 'Savoury', wild: 0 }],
  [['cheese', 'apple'], { course: 'Main', taste: 'Savoury', wild: 0 }],
  // (The apple chicken salad.)
  [['apple', 'chicken', 'romaine'], { course: 'Starter', taste: 'Savoury', wild: 0 }],
];

/** A spread of tables over every course, seeded (the same every run). */
function sample(n: number): [string[], CookChoices][] {
  const random = seededRandom(20261201);
  const ids = Object.keys(TRAITS);
  const courses = ['Starter', 'Main', 'Dessert', 'Snack', 'Drink'];
  const out: [string[], CookChoices][] = [];
  for (let i = 0; i < n; i++) {
    const size = 1 + Math.floor(random() * 3);
    const table = [...new Set(Array.from({ length: size }, () => ids[Math.floor(random() * ids.length)]))];
    out.push([table, { course: courses[i % courses.length], taste: random() < 0.5 ? 'Savoury' : 'Sweet', wild: [0, 30, 60, 100][Math.floor(random() * 4)] }]);
  }
  return out;
}

export function captionProblems(ids: string[], choices: CookChoices): string[] {
  const idea = pickDish(ids, choices, cookSeed(ids, choices, 0), { attempt: 0 });
  (composedDish(idea).entry.form as FormBuilder)({ state: 'whole', seed: 3 });
  const qa = LAST_QA.get(idea.id)!;
  const counts = qa.counts ?? {};
  const caption = idea.description.toLowerCase();
  const problems: string[] = [];
  for (const text of [idea.big, ...idea.medium, ...idea.small]) {
    const part = readPart(text);
    if (part.form === 'herb' || isComponent(part.ingredient)) continue;
    const said = piecePhrase({ id: part.ingredient, form: part.form, count: part.count }).toLowerCase();
    if (!caption.includes(said)) continue;
    const built = counts[`${part.ingredient}:${part.form}`] ?? 0;
    if (!built) problems.push(`names "${said}", none on the plate`);
    else if (piecePhrase({ id: part.ingredient, form: part.form, count: built }).toLowerCase() !== said) problems.push(`says "${said}", ${built} on the plate`);
  }
  // Counted toast: "three slices of toast".
  const toast = caption.match(/\b(one|two|three|four|five|six) slices? of toast/);
  if (toast && numberWord(counts['baguette:toast'] ?? 0) !== toast[1]) problems.push(`says "${toast[0]}", ${counts['baguette:toast'] ?? 0} on the board`);
  // A table ingredient the caption names is served or blended in.
  for (const id of ids) {
    const noun = (NOUN[id] ?? id).toLowerCase();
    if (caption.includes(noun) && !qa.served?.includes(id) && !idea.blended?.includes(id) && !(idea.base.includes(id))) problems.push(`names ${noun}, not on the plate`);
  }
  return problems.map((p) => `${ids.join(' + ')} (${choices.course}, ${choices.taste}, wild ${choices.wild}) "${idea.title}": ${p}`);
}

describe('captions match the plate', () => {
  it('every counted or named item in the caption is on the plate, with that count', () => {
    const failing = [...NAMED, ...sample(60)].flatMap(([ids, choices]) => captionProblems(ids, choices));
    expect(failing, failing.join('\n')).toEqual([]);
  }, 1800000);
});
