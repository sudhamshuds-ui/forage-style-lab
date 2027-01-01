import { describe, expect, it } from 'vitest';
import { SHORT_LINE, shortLine } from './shortLine';

describe('what a dish says about itself, short', () => {
  const says: [string, string][] = [
    ['Charred on skewers under a spoon of sauce: charred steak and browned mushroom, a small pile of grapes with honey on the side.', 'Charred on skewers under a spoon of sauce.'],
    ['Thin slices of tomato on three slices of toast spread with whipped ricotta, finished with microherbs, the Spanish way.', 'Thin slices of tomato on three slices of toast.'],
    ['A stack of pancakes with strawberry halves, maple syrup poured over. Whipped cream to finish, and milk cooked into the maple syrup, the American way.', 'A stack of pancakes with strawberry halves, maple syrup poured over.'],
    ['Fat golden pancakes under syrup. Cabbage goes into the batter.', 'Fat golden pancakes under syrup.'],
    ['Grilled bread heaped with finely diced tomato and salmon flakes.', 'Grilled bread heaped with finely diced tomato and salmon flakes.'],
    ['A crisp fluted tart of blueberries and whipped milk cream, the French way.', 'A crisp fluted tart of blueberries and whipped milk cream.'],
    ['Rolled tight and cut on the slant, full of browned steak and little mushroom slices, a small pile of grapes on the side.', 'Rolled tight and cut on the slant.'],
    ['Layered in a glass: ripe pear.', 'Layered in a glass: ripe pear.'],
    ['', ''],
  ];
  it.each(says)('%s', (whole, short) => expect(shortLine(whole)).toBe(short));
  it('leaves a short one alone, and is never longer than two lines for these', () => {
    for (const [whole] of says) expect(shortLine(whole).length).toBeLessThanOrEqual(SHORT_LINE + 1);
    expect(shortLine(shortLine(says[0][0]))).toBe(shortLine(says[0][0]));
  });
});
