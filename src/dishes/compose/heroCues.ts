/**
 * What each dish must show to be known for what it is (docs/forage-specs/reference-cards.md): every cue
 * is a part in the model (`a|b`: either) or a slot the kitchen fills (`slot:fish`). Checked in
 * heroCues.test.ts, for every variant the picker may use.
 */
import type { HeroId } from './layouts';

export const HERO_CUES: Partial<Record<HeroId, { cue: string; by: string }[]>> = {
  'bibimbap': [
    { cue: 'a dark stone bowl', by: 'granite|dish' },
    { cue: 'separate heaps, each one thing and one colour', by: 'carrot' },
    { cue: 'pale sprouts among them', by: 'slawPale' },
    { cue: 'dark seaweed or fern', by: 'noriDark' },
    { cue: 'an egg in the middle, its yolk whole', by: 'eggYolk' },
  ],
  'samosa': [
    { cue: 'a plump pouch, its pointed tip leaning, fried brown and blistered', by: 'samosaSkin' },
    { cue: 'one thin overlapped seam down the front, its edge browned', by: 'pastryDark' },
    { cue: 'a dip', by: 'dip' },
  ],
  'croissant': [
    { cue: 'a crescent in steps, fat in the middle, its horns drawn in; a Danish a square of thin layers', by: 'pastry' },
    { cue: 'a Danish holds custard, a split croissant shows its crumb', by: 'custard|pastryCut' },
  ],
  'onigiri': [
    { cue: 'a plump triangle of white rice, its corners nearly round, its grains seen', by: 'onigiriRice' },
    { cue: 'a broad band of near-black seaweed over the lower half of its front and under it', by: 'noriDark' },
    { cue: 'whole, the filling kept inside: none shows on the outside (the user, 18 Dec)', by: 'noriDark' },
  ],
  'sashimi': [
    { cue: 'slanted slices shingled in a row, pale lines of fat across them', by: 'slot:fish' },
    { cue: 'shredded white radish under or beside', by: 'slawPale' },
    { cue: 'a green leaf', by: 'greens' },
    { cue: 'wasabi and pink ginger', by: 'wasabi' },
  ],
  'ratatouille': [
    { cue: 'thin rounds on their edges, each leaning on the last, in rings', by: 'slot:spiral' },
    { cue: 'red sauce under them', by: 'red' },
    { cue: 'a flat white dish', by: 'dish' },
  ],
  'shawarma': [
    { cue: 'thin flatbread, rolled or under the meat', by: 'tortilla' },
    { cue: 'shaved meat, browned at its edges', by: 'shaved|fill' },
  ],
  'enchiladas': [
    { cue: 'rolled tortillas side by side', by: 'tortilla' },
    { cue: 'red sauce over them', by: 'red' },
    { cue: 'the filling at their open ends', by: 'fill' },
  ],
  'rosti-egg': [
    { cue: 'a flat cake of shredded potato, fried crisp', by: 'rostiCake' },
    { cue: 'a fried egg on it', by: 'eggYolk' },
  ],
  'katsu': [
    { cue: 'a bowl (a shallow one for curry)', by: 'dish' },
    { cue: 'rice under it', by: 'grains' },
    { cue: 'a thick crumbed cutlet cut across in strips', by: 'crumbs' },
    { cue: 'its pale inside', by: 'inner' },
  ],
  'biryani': [
    { cue: 'loose grains of more than one colour', by: 'grainGold' },
    { cue: 'some of them red', by: 'grainRed' },
    { cue: 'a bowl or a pot, the rice level in it', by: 'dish|copper' },
  ],
  'calzone': [
    { cue: 'a half-moon of blistered dough', by: 'pastry' },
  ],
  'cabbage-rolls': [
    { cue: 'yellow-green parcels, ribbed and wrapped', by: 'leafWrap' },
    { cue: 'tomato sauce', by: 'red' },
  ],
  'pad-thai': [
    { cue: 'a tangle of flat noodles', by: 'noodles2' },
    { cue: 'crushed peanuts', by: 'granola' },
    { cue: 'raw sprouts beside', by: 'slawPale' },
    { cue: 'a plate or a bowl', by: 'dish|stone' },
  ],
  'dosa': [
    { cue: 'a long thin crepe, rolled, browned in rings', by: 'crepe' },
    { cue: 'spiced potato at its end', by: 'fill' },
    { cue: 'two small dips', by: 'chutney' },
    { cue: 'a steel plate', by: 'steel' },
  ],
  'stuffed-vegetable': [
    { cue: 'the vegetable whole and hollow', by: 'pepperShell|tomatoShell|portobello' },
    { cue: 'filled over its rim', by: 'fill|core' },
  ],
};
