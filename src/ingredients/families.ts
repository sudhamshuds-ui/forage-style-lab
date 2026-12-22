import type { Palette } from '../shading/stylizedMaterial';
import { ROAST, roastHex } from '../shading/roastRamp';

/**
 * Colour families (board 04, "Warm subject, cool room").
 *
 * A family is five colours that map one to one onto the shader's palette
 * (lit, base, shadow, glow, highlight), plus the rooms that suit it: a muted
 * room at least 70 degrees round the colour wheel, up to straight opposite
 * (180). The first room is the one the Style Lab picks when the ingredient
 * comes on stage.
 *
 * Board 04 says 70 to 150 degrees, but its own pairings go further (orange
 * with Overcast is 172, measured in OKLCh), and on 2026-11-04 we chose to
 * keep them: a straight complement reads well when the room is muted. So
 * the rule here is 70 to 180 (checked by registry.test.ts).
 *
 * Colours live here, in data, never in a form.
 */
export type FamilyId =
  | 'red'
  | 'crimson'
  | 'orange'
  | 'yellow'
  | 'green'
  | 'cream-crust'
  | 'pink-raw'
  | 'poultry'
  | 'onion'
  | 'pepper'
  | 'avocado'
  | 'grape'
  | 'blueberry'
  | 'spinach'
  | 'romaine'
  | 'cabbage'
  | 'salmon'
  | 'albumen'
  | 'yolk'
  | 'iron'
  | 'rice'
  | 'glaze'
  | 'milk'
  | 'print-green'
  | 'tomato'
  | 'pear'
  | 'peach'
  | 'potato'
  | 'lime'
  | 'garlic'
  | 'mushroom'
  | 'eggshell'
  | 'pulp'
  | 'vine'
  | 'pit'
  | 'papery'
  | 'fat'
  | 'beef'
  | 'bone'
  | 'stalk'
  | 'leaf'
  | 'pale-green'
  | 'crumb'
  | 'baked'
  | 'sauce'
  | 'glass'
  | 'paper'
  | 'gold'
  | 'ink'
  | 'chili'
  | 'rind'
  | 'cheese'
  | 'butter'
  | 'parchment'
  | 'melon'
  | 'stoneware'
  | 'slate'
  | 'foam'
  | 'jam'
  | 'lacquer'
  | 'berry-glaze'
  | 'brown-butter'
  | 'peach-flesh'
  | 'rare'
  | 'steak-cut'
  | 'sear'
  | 'roast-potato'
  | 'roast-mushroom'
  | 'oven-baked'
  | 'grape-flesh'
  | 'tomato-flesh'
  | 'garlic-roast'
  | 'berry-flesh'
  | 'citrus-oil'
  | 'honey'
  | 'chili-oil'
  | 'tomato-sauce'
  | 'cream'
  | 'herb-oil'
  | 'berry-sauce'
  | 'cheese-sauce'
  | 'jus'
  | 'soup-potato'
  | 'soup-tomato'
  | 'mash'
  | 'wood'
  | 'apple-flesh'
  | 'pear-flesh'
  | 'potato-flesh'
  | 'avocado-flesh'
  | 'orange-flesh'
  | 'lemon-flesh'
  | 'onion-flesh'
  | 'pepper-flesh'
  | 'cabbage-flesh'
  | 'egg-white'
  | 'drink-pink'
  | 'drink-orange'
  | 'drink-purple'
  | 'drink-red'
  | 'drink-green'
  | 'drink-pale'
  | 'lime-flesh'
  | 'berry-jam'
  | 'bone-roast'
  | 'cooked-rice'
  | 'cooked-salmon'
  | 'fries'
  | 'garlic-chip'
  | 'shaving-gold'
  | 'shaving-white'
  | 'porcelain'
  | 'caramel'
  | 'chocolate'
  | 'green-gravy'
  | 'rice-red'
  | 'rice-gold'
  | 'custard'
  | 'roast-chicken'
  | 'ice'
  | 'glass-rim'
  | 'glass-glint'
  | 'glass-tint'
  | 'glass-line'
  | 'glass-light'
  | 'glass-lip'
  | 'toffee-light'
  | 'cream-sauce'
  | 'maple'
  | 'drink-gold'
  | 'pastry'
  | 'ice-cream'
  | 'vanilla-ice'
  | 'cooked-mushroom'
  | 'nori'
  | 'granite';

export interface ColourFamily {
  name: string;
  colours: Palette;
  /** Room combo ids from src/palettes.ts, suggested one first. */
  rooms: string[];
}

export const FAMILIES: Record<FamilyId, ColourFamily> = {
  // These five are the apple's own values in params.ts (the hidden Colour group).
  red: {
    name: 'Red',
    colours: { lit: '#f78e64', base: '#ce5249', shadow: '#843d56', glow: '#ed6531', highlight: '#f5e5d3' },
    rooms: ['linen', 'heather'],
  },
  // Not on board 04 yet (added 2026-11-04): a cooler, richer red leaning toward magenta, for
  // berries (strawberry, later raspberry, cherry), so they never look like the apple.
  // The lit side stays warm (same light); the shadow goes to plum wine.
  crimson: {
    name: 'Crimson',
    colours: { lit: '#f4766a', base: '#cf2c44', shadow: '#7a1e4b', glow: '#f2544a', highlight: '#fbe1dc' },
    rooms: ['sage-morning', 'linen'],
  },
  orange: {
    name: 'Orange',
    colours: { lit: '#ffb36b', base: '#f0812f', shadow: '#b0484a', glow: '#ff9a2e', highlight: '#fff0d9' },
    rooms: ['overcast', 'dusk'],
  },
  yellow: {
    name: 'Yellow',
    colours: { lit: '#fff0a3', base: '#f2c94c', shadow: '#b0866a', glow: '#ffc94a', highlight: '#fffbe8' },
    rooms: ['dusk', 'seafoam'],
  },
  green: {
    name: 'Green',
    colours: { lit: '#c8de8a', base: '#73a24c', shadow: '#3c6f66', glow: '#b5d65a', highlight: '#eef5d8' },
    rooms: ['heather', 'linen'],
  },
  'cream-crust': {
    name: 'Cream and crust',
    colours: { lit: '#fbe6c4', base: '#e0ad73', shadow: '#9a6a63', glow: '#f2b45e', highlight: '#fff6e6' },
    rooms: ['sage-morning', 'overcast'],
  },
  // Not a board 04 family: only for small woody parts (stems, stalks), never a whole ingredient.
  // Based on the apple's stem colour; the shadow leans plum, never grey, and the highlight stays muted.
  stalk: {
    name: 'Stem and stalk',
    colours: { lit: '#9a9a55', base: '#66693a', shadow: '#4f3d45', glow: '#8f9a45', highlight: '#b9b78f' },
    rooms: [],
  },
  // Not a board 04 family: a deeper, natural leaf green for small leaves and sepals, where the
  // board's green (for broccoli and herbs) looks pale and papery. The shadow goes teal, never grey.
  leaf: {
    name: 'Leaf',
    colours: { lit: '#8fb35a', base: '#4f8a3c', shadow: '#1f5a57', glow: '#9cc94a', highlight: '#d9e8b0' },
    rooms: [],
  },
  // Not a board 04 family: the pale, yellowish green of a broccoli or cauliflower stalk, so the
  // stalk reads lighter than the dark florets. Shadow teal, never grey.
  'pale-green': {
    name: 'Pale green',
    colours: { lit: '#e2ebb4', base: '#b4c983', shadow: '#5e8a78', glow: '#cfe08f', highlight: '#f3f7e0' },
    rooms: [],
  },
  // Not on board 04 yet (added 2026-11-04, the user: "more orange and red hues"): a well-baked
  // crust, warmer than cream and crust, orange-brown going red-brown in shadow. For the
  // baguette; a candidate for the board's crust ramp.
  baked: {
    name: 'Baked crust',
    colours: { lit: '#f8c98c', base: '#df8a47', shadow: '#94443a', glow: '#ee7b34', highlight: '#fff0d8' },
    rooms: ['celadon', 'sage-morning'],
  },
  // Not a board 04 family: the pale cream of bread crumb, showing in a loaf's slashes (and later
  // on a cut slice). Shadow a warm taupe, never grey.
  crumb: {
    name: 'Crumb',
    colours: { lit: '#fcf3df', base: '#f1ddb6', shadow: '#c3a184', glow: '#f7dca4', highlight: '#fffaf0' },
    rooms: [],
  },
  // Not on board 04 yet (added 2026-11-05, the sauce bottle): dark red sauce seen through
  // glass. Deeper than the apple's red, going to plum wine in shadow, with a bright red-orange
  // glow where the light shines through at thin edges.
  sauce: {
    name: 'Sauce',
    colours: { lit: '#cf4a3e', base: '#8e1b2b', shadow: '#4c1534', glow: '#e8452f', highlight: '#f8d9d2' },
    rooms: ['spruce', 'linen'],
  },
  // Not a board 04 family: only for parts (a bottle's thick glass base, later jars). Pale and
  // cool, a hint of lilac, the shadow a soft mauve, never grey.
  // Glassware's painted details (item 12): ice, a thin rim line in a cool sea-glass tint (never a
  // white band), and the highlight streaks, warm white.
  ice: {
    name: 'Ice',
    colours: { lit: '#ffffff', base: '#e4f0fa', shadow: '#9fb0d6', glow: '#f2f8ff', highlight: '#ffffff' },
    rooms: [],
  },
  // Painted glass (Variant C, in the user's "crystal white"): a clean white body a breath cool, the pale silver
  // line where it turns away, its rim, and light on it. None is pure white, or it reads as a sticker.
  'glass-tint': {
    name: 'Glass tint',
    colours: { lit: '#e3e9ef', base: '#d9e1ea', shadow: '#b3c0d1', glow: '#e1e8ee', highlight: '#e3e9ef' },
    rooms: [],
  },
  'glass-line': {
    name: 'Glass line',
    colours: { lit: '#aebaca', base: '#93a2b7', shadow: '#7888a1', glow: '#aebaca', highlight: '#aebaca' },
    rooms: [],
  },
  'glass-lip': {
    name: 'Glass lip',
    colours: { lit: '#d3dce6', base: '#b9c5d4', shadow: '#94a3b8', glow: '#d3dce6', highlight: '#d3dce6' },
    rooms: [],
  },
  'glass-light': {
    name: 'Glass light',
    colours: { lit: '#e5e9ee', base: '#e2e7ed', shadow: '#d2dae5', glow: '#e4e8ee', highlight: '#e5e9ee' },
    rooms: [],
  },
  // Toffee's painted light, a warm red-orange.
  'toffee-light': {
    name: 'Toffee light',
    colours: { lit: '#f0785a', base: '#e0563f', shadow: '#b4323a', glow: '#f27a52', highlight: '#f0785a' },
    rooms: [],
  },
  'glass-rim': {
    name: 'Glass rim',
    colours: { lit: '#d8ece8', base: '#9fc2c0', shadow: '#5e7a92', glow: '#cfe6e2', highlight: '#ffffff' },
    rooms: [],
  },
  'glass-glint': {
    name: 'Glass glint',
    colours: { lit: '#fffdf6', base: '#fff8ea', shadow: '#e8e0f0', glow: '#fffaf0', highlight: '#ffffff' },
    rooms: [],
  },
  glass: {
    name: 'Glass',
    // Clear and neutral, a breath of cool (a lilac glass turned every drink purple, R4).
    colours: { lit: '#f8fbfc', base: '#e6edf0', shadow: '#a9b6c0', glow: '#f2f7f8', highlight: '#ffffff' },
    rooms: [],
  },
  // Not a board 04 family: only for parts (labels, wrappers). Warm cream paper, the shadow a
  // warm taupe, never grey.
  paper: {
    name: 'Paper',
    colours: { lit: '#fdf6e6', base: '#efe2c6', shadow: '#b99f88', glow: '#f6e5c2', highlight: '#fffbf3' },
    rooms: [],
  },
  // Not on board 04 yet (added 2026-11-05, the cheese wedge): board 08 puts cheese in Yellow,
  // but the lemon's yellow read acidic on a cheese. A paler, buttery cream-yellow, like the
  // board's own cheese picture, with warm caramel shadows, never green or grey.
  cheese: {
    name: 'Cheese',
    colours: { lit: '#fff1bf', base: '#f3d273', shadow: '#c48a45', glow: '#ffbf4a', highlight: '#fffaf0' },
    rooms: ['mist', 'seafoam'],
  },
  // Not a board 04 family: only for parts (a cheese's rind, along the wedge's curved back). Just
  // a little deeper and warmer than the paste (a loud orange slab read wrong), going to a warm
  // brown in shadow, never olive.
  rind: {
    name: 'Rind',
    colours: { lit: '#fde5a4', base: '#eabd66', shadow: '#ae7a52', glow: '#f6c25a', highlight: '#fff6e0' },
    rooms: [],
  },
  // Not a board 04 family: only for parts (a hot sauce label's ground). A warm chili red-orange,
  // brighter and warmer than the sauce, going to a red wine in shadow.
  chili: {
    name: 'Chili',
    colours: { lit: '#f2875a', base: '#d6532f', shadow: '#8a2f3a', glow: '#f26a3a', highlight: '#fde2d0' },
    rooms: [],
  },
  // Not a board 04 family: only for parts (a label's printed gold). A warm ochre gold, the
  // shadow a warm brown, never olive or grey.
  gold: {
    name: 'Gold',
    colours: { lit: '#f2d688', base: '#d2a64a', shadow: '#8c5a3a', glow: '#f0c25a', highlight: '#fff6d8' },
    rooms: [],
  },
  // Not a board 04 family: only for parts (brush lettering on a label). A deep plum ink,
  // dark but never black or grey.
  ink: {
    name: 'Ink',
    colours: { lit: '#6e3b4c', base: '#45222f', shadow: '#2e1523', glow: '#7a3a4a', highlight: '#8f6070' },
    rooms: [],
  },
  // Not on board 04 yet (added 2026-11-05, the butter block): board 08 puts butter in Yellow,
  // but next to the cheese it needs its own colour. Paler and softer than the cheese, a fresh
  // cream-yellow, gold where it is thin (the drips glow), going to a soft honey-rose in shadow,
  // never olive or grey.
  butter: {
    name: 'Butter',
    colours: { lit: '#fff7d2', base: '#f6e092', shadow: '#d4b08f', glow: '#ffcf66', highlight: '#fffdf2' },
    rooms: ['lavender', 'heather'],
  },
  // Not a board 04 family: only for parts (a butter wrapper, baking parchment). Whiter and
  // cooler than the cream paper of a label, its creases going to a soft lilac in shadow (never
  // grey), so the warm butter sits on it like on a cool cloth.
  parchment: {
    name: 'Parchment',
    colours: { lit: '#fdfbf6', base: '#efebe4', shadow: '#c4bccf', glow: '#f4ecdc', highlight: '#ffffff' },
    rooms: [],
  },
  // Not on board 04 yet (added 2026-11-06, the watermelon): board 08 says Red, but the apple's
  // red is an orange-red skin. Watermelon flesh is wetter: a juicy coral-red (a first, pinker
  // version read candy-pink, the user's reference is red), glowing
  // warm where it is thin, going to a wine-plum in shadow.
  melon: {
    name: 'Melon',
    colours: { lit: '#ff8f74', base: '#e4473d', shadow: '#962f45', glow: '#ff6e4f', highlight: '#ffe6dc' },
    rooms: ['seafoam', 'sage-morning'],
  },
  // Not on board 04 yet (added 2026-11-10, the tomahawk steak): raw beef, deeper and redder
  // than Pink and raw (the user's references), going to a wine-plum in shadow, never brown.
  beef: {
    name: 'Beef',
    colours: { lit: '#ee7a6e', base: '#bd3540', shadow: '#741f3c', glow: '#e64a43', highlight: '#fbe0dc' },
    rooms: ['iris', 'seafoam'],
  },
  // Not a board 04 family: only for parts (a rib bone). Ivory going to a warm tan, never grey.
  bone: {
    name: 'Bone',
    colours: { lit: '#f8eedb', base: '#e6d0aa', shadow: '#a98a70', glow: '#f0d6a8', highlight: '#fffaf0' },
    rooms: [],
  },
  // Not a board 04 family: only for parts (a steak's fat cap, later bacon and ham). Raw fat:
  // a creamy ivory leaning pink (warm enough to stand apart from a cream table), never pure white, with a soft rosy shadow, never grey.
  fat: {
    name: 'Fat',
    colours: { lit: '#fbe4da', base: '#eec6ba', shadow: '#bf8f96', glow: '#f6c0ae', highlight: '#fff6f2' },
    rooms: [],
  },
  // Not on board 04 yet (added 2026-11-11, the chicken drumstick): board 08 says Pink and raw,
  // which is a deep salmon red. Raw chicken skin is much paler: a creamy peach-pink (the fat under
  // it shows through), going to a soft rose and plum in shadow, never grey. Kept apart from the
  // fat (pinker and cooler) and the butter (yellow): a peachy pink.
  poultry: {
    name: 'Poultry',
    colours: { lit: '#fde5d6', base: '#f2bca3', shadow: '#ad6676', glow: '#f49a7c', highlight: '#fff6ef' },
    rooms: ['thistle', 'seafoam'],
  },
  // Not on board 04 yet (added 2026-11-11, round 2: the red onion): a red-violet, pink-lilac in
  // the light, deep magenta-plum in shadow, never grey. Celadon (soft green) sits opposite.
  onion: {
    name: 'Onion',
    colours: { lit: '#d79ad3', base: '#9a3f92', shadow: '#4a2164', glow: '#c24ea6', highlight: '#f5e4f4' },
    rooms: ['celadon', 'sage-morning'],
  },
  // Not on board 04 yet (added 2026-11-12, round 2: the orange bell pepper): a purer, glossier,
  // slightly redder orange than the orange's (close relatives must read apart), going to a warm
  // brick red in shadow, never brown.
  pepper: {
    name: 'Pepper',
    colours: { lit: '#ffae5e', base: '#f2761a', shadow: '#a8462c', glow: '#ff8726', highlight: '#fff2df' },
    rooms: ['seafoam', 'spruce'],
  },
  // Not on board 04 yet (added 2026-11-12, round 2: the avocado): its skin, a deep leaf green going
  // to a deep indigo in shadow, after the user's reference painting (never black-green). The flesh's creamy yellow and bright green are
  // painted on the cut face by the avocado skin (subject.ts).
  avocado: {
    name: 'Avocado',
    colours: { lit: '#90b653', base: '#46762f', shadow: '#2d3f5c', glow: '#7fa83a', highlight: '#e6efcf' },
    rooms: ['iris', 'thistle'],
  },
  // Not on board 04 yet (added 2026-11-12, round 2: red grapes, after the user's reference): a
  // wine red that runs from coral where the skin is thin and lit to deep violet in shadow (never
  // brown or black-red). Each berry gets its own mix, painted by the grape skin.
  grape: {
    name: 'Grape',
    colours: { lit: '#e86f78', base: '#a8304f', shadow: '#4c2358', glow: '#e8504a', highlight: '#f8e2ea' },
    rooms: ['spruce', 'mist'],
  },
  // Not on board 04 yet (added 2026-11-12, round 2: blueberries, after the user's reference): a
  // deep indigo under a dusty, pale periwinkle bloom; warm cream highlights, a violet-indigo shadow
  // (warm highlights, cool shadows), a plum glow. The first cool subject: it opens in the first
  // warm room, Apricot.
  blueberry: {
    name: 'Blueberry',
    colours: { lit: '#7f9ad8', base: '#2f4c98', shadow: '#2a2b60', glow: '#5a4f9e', highlight: '#f7eedf' },
    rooms: ['apricot'],
  },
  // Not on board 04 yet (added 2026-11-12, round 2: spinach, after the user's reference): a deep,
  // fresh leaf green, lime where it is thin and lit (warm), its shadow a cool blue-green (warm
  // highlights, cool shadows), never olive or black-green. Deeper than the broccoli's green.
  // Not on board 04 yet (added 2026-11-13, round 2: romaine, after the user's references): a fresh,
  // bright yellow-green leaf, lime where lit (warm), its shadow a cool blue-green (warm highlights,
  // cool shadows). The pale ribs and the cream cut base come from its lit and highlight colours.
  // Thistle, a dusty mauve, sets the green off (its complement); not the spinach's Lavender.
  // Not on board 04 yet (added 2026-11-14, round 2: cabbage, after the user's watercolours): a pale,
  // fresh green head and deeper, bluer green wrapper leaves (the outer layer is shaded deeper by the
  // skin), lime where lit, cool blue-green shadows. Iris, a cool blue-violet, sets it off.
  cabbage: {
    name: 'Cabbage',
    colours: { lit: '#cfe59a', base: '#79ad5a', shadow: '#2a5652', glow: '#bfdc6c', highlight: '#f5f8e0' },
    rooms: ['iris'],
  },
  romaine: {
    name: 'Romaine',
    colours: { lit: '#c6e07e', base: '#6ea648', shadow: '#2d5b57', glow: '#bcdc58', highlight: '#f6f7dc' },
    rooms: ['thistle'],
  },
  spinach: {
    name: 'Spinach',
    colours: { lit: '#80b44f', base: '#2f6b2f', shadow: '#1f4552', glow: '#86b843', highlight: '#f2f1d4' },
    rooms: ['lavender', 'heather'],
  },
  // Not on board 04 yet (added 2026-11-14, round 2: the salmon fillet, after the user's watercolour):
  // raw salmon, a coral orange (pinker than the pepper's orange, more orange than the melon's red),
  // peach where lit, a deep rose-wine in shadow (cool, never brown), a hot orange glow.
  salmon: {
    name: 'Salmon',
    colours: { lit: '#ffab82', base: '#f2734c', shadow: '#a3344f', glow: '#ff6f3c', highlight: '#fff0e4' },
    rooms: ['mist', 'celadon'],
  },
  // Not on board 04 yet (added 2026-11-14, round 2: the fried egg, after the user's oil painting):
  // cooked egg white, a warm cream white in the light, lilac-blue in shadow (never grey), a golden
  // glow where it is thin. Its browned, crisp rim is painted by the egg skin.
  albumen: {
    name: 'Albumen',
    colours: { lit: '#fffaf0', base: '#f6efe2', shadow: '#aaa6cf', glow: '#ffd08a', highlight: '#ffffff' },
    rooms: ['spruce', 'iris'],
  },
  // Not a board 04 family: only for parts (a yolk). A deep golden yellow, orange where it turns,
  // a warm rose-brown shadow, a pale cream highlight.
  yolk: {
    name: 'Yolk',
    colours: { lit: '#ffd95e', base: '#f9ab1c', shadow: '#c2562d', glow: '#ff8f17', highlight: '#fff8dc' },
    rooms: [],
  },
  // Not on board 04 yet (added 2026-11-14, round 2: the rice bowl, after the user's reference):
  // steamed white rice, a warm pearl white in the light, a soft lilac in shadow (never grey), a
  // creamy gold glow between the grains.
  rice: {
    name: 'Rice',
    colours: { lit: '#fffdf7', base: '#f6f2e8', shadow: '#b3a9cc', glow: '#fff0cf', highlight: '#ffffff' },
    rooms: ['dusk', 'iris'],
  },
  // Not a board 04 family: only for parts (a glazed bowl or dish). A celadon green glaze, lime
  // where the light catches it, a deep blue-teal in shadow, never grey-green.
  glaze: {
    name: 'Glaze',
    colours: { lit: '#aecb8f', base: '#6c9a63', shadow: '#2c5560', glow: '#a5c66f', highlight: '#f1f7df' },
    rooms: [],
  },
  // Not on board 04 yet (added 2026-11-14, round 2: the milk carton): white coated card, a warm
  // white in the light, a blue-lilac in shadow (never grey), a faint cream glow.
  milk: {
    name: 'Milk',
    colours: { lit: '#fffefa', base: '#f3f1ec', shadow: '#a4a6d2', glow: '#fff1d0', highlight: '#ffffff' },
    rooms: ['seafoam', 'spruce'],
  },
  // Not a board 04 family: only for parts (a carton's printed green and its cap). A fresh deep
  // green, lime where lit, blue-teal in shadow.
  'print-green': {
    name: 'Print green',
    colours: { lit: '#6dbb7c', base: '#2f8052', shadow: '#1b4a58', glow: '#6fbf5e', highlight: '#e3f3dc' },
    rooms: [],
  },
  // Round 3, batch 1 (2026-11-15, after the user's references).
  // Tomato: a scarlet red, more orange than the apple's and hotter than the melon's; orange where
  // lit, a deep wine-violet in shadow.
  tomato: {
    name: 'Tomato',
    colours: { lit: '#ff8a5a', base: '#e63a2a', shadow: '#8c2148', glow: '#ff5a28', highlight: '#fff1e6' },
    rooms: ['mist', 'seafoam'],
  },
  // Pear: a warm golden yellow, its shadow turning through orange to a soft brown-rose (yellows
  // turn the warm way round), a honey glow.
  pear: {
    name: 'Pear',
    colours: { lit: '#fbe884', base: '#e6bf3c', shadow: '#a9663e', glow: '#f6b62e', highlight: '#fffbe2' },
    rooms: ['heather', 'iris'],
  },
  // Peach: a golden peach going to a rose-violet in shadow; the blush is painted by its skin.
  peach: {
    name: 'Peach',
    colours: { lit: '#ffd3a2', base: '#f89c70', shadow: '#a63f60', glow: '#ff8656', highlight: '#fff2e2' },
    rooms: ['seafoam', 'mist'],
  },
  // Potato: a golden tan, pale buttery gold where lit, a russet rose-brown in shadow.
  potato: {
    name: 'Potato',
    colours: { lit: '#f3cf8e', base: '#cf9450', shadow: '#84483f', glow: '#e09640', highlight: '#fff0d0' },
    rooms: ['iris', 'mist'],
  },
  // Lime: a fresh deep green, yellow-lime where lit, a blue-teal in shadow; the pale cut flesh is
  // painted by its skin.
  lime: {
    name: 'Lime',
    colours: { lit: '#c2dc58', base: '#6ea42c', shadow: '#28594c', glow: '#b9d93a', highlight: '#f7fbda' },
    rooms: ['thistle', 'heather'],
  },
  // Garlic: a warm pearl white, cream where lit, lilac-violet in shadow (never grey); its violet
  // streaks are painted by its skin.
  garlic: {
    name: 'Garlic',
    colours: { lit: '#fffaf1', base: '#f2e8dc', shadow: '#9c8cc2', glow: '#f7d6b0', highlight: '#ffffff' },
    rooms: ['lavender', 'iris'],
  },
  // Mushroom: a warm chestnut brown, tan where lit, a plum-brown in shadow (never grey-brown).
  mushroom: {
    name: 'Mushroom',
    colours: { lit: '#e3b78c', base: '#b47b50', shadow: '#5e3a4b', glow: '#da9862', highlight: '#fbefdd' },
    rooms: ['spruce', 'mist'],
  },
  // Eggshell: a warm terracotta-tan brown egg, peach where lit, a rose-plum in shadow.
  eggshell: {
    name: 'Eggshell',
    colours: { lit: '#f7cba6', base: '#db966b', shadow: '#8b4a54', glow: '#f1a274', highlight: '#fff4e8' },
    rooms: ['celadon', 'mist'],
  },
  // Not a board 04 family: only for parts (a moulded pulp carton or tray). A pale warm grey-cream,
  // lilac-blue in shadow, never a dead grey.
  pulp: {
    name: 'Pulp',
    colours: { lit: '#ece1d0', base: '#d0c2b0', shadow: '#84758c', glow: '#ecd6b4', highlight: '#fbf5ea' },
    rooms: [],
  },
  // Not a board 04 family: only for props (a frying pan). A deep slate blue-violet, never black:
  // a dusty periwinkle where the light lands, a deep indigo-plum in shadow.
  iron: {
    name: 'Iron',
    colours: { lit: '#747aa6', base: '#494d77', shadow: '#2c2a50', glow: '#7d6fa4', highlight: '#d6dbf0' },
    rooms: [],
  },
  // Not a board 04 family: only for parts (a grape bunch's woody stem; later vines and tomato
  // trusses). A golden ochre, its shadow a warm olive-plum, never grey-green.
  vine: {
    name: 'Vine',
    colours: { lit: '#d8b45e', base: '#a37f35', shadow: '#5a4a3c', glow: '#c99a3e', highlight: '#f3e3b8' },
    rooms: [],
  },
  // Not a board 04 family: only for parts (an avocado's pit; later nuts). A warm glossy chestnut,
  // its shadow side a deep plum (the user's reference), never grey-brown.
  pit: {
    name: 'Pit',
    colours: { lit: '#dc8752', base: '#a04f29', shadow: '#512b4a', glow: '#cc632f', highlight: '#fde6cc' },
    rooms: [],
  },
  // Not a board 04 family: only for parts (an onion's dry, papery neck tip and outer skin; later
  // garlic). A pale tan with a rosy shadow, never grey or brown-grey.
  papery: {
    name: 'Papery',
    colours: { lit: '#f4dfc6', base: '#dcb895', shadow: '#9c7268', glow: '#ebbd8e', highlight: '#fff5e8' },
    rooms: [],
  },
  'pink-raw': {
    name: 'Pink and raw',
    colours: { lit: '#f6a493', base: '#d4544f', shadow: '#8c3150', glow: '#ff7a66', highlight: '#fbe4dc' },
    rooms: ['seafoam', 'sage-morning'],
  },
  // ---- Dishes (the kitchen, 2026-11-18). Part-only families for what a dish adds round its
  // ingredients: tableware, sauces, cut and cooked faces. Warm light, cool shade, as always.
  // A cream stoneware plate: warm white where lit, lilac-blue in shadow (never grey).
  stoneware: {
    name: 'Stoneware',
    colours: { lit: '#fdf8ee', base: '#efe5d4', shadow: '#a69fc6', glow: '#f7dcb4', highlight: '#fffdf8' },
    rooms: [],
  },
  // A deep blue glazed plate (the steak's): periwinkle where lit, indigo in shadow.
  slate: {
    name: 'Slate',
    colours: { lit: '#86a0cf', base: '#4e69a2', shadow: '#2a3268', glow: '#8a8fd0', highlight: '#e6ecfa' },
    rooms: [],
  },
  // A pale lime foam: cream-green, a sage-teal shade.
  foam: {
    name: 'Foam',
    colours: { lit: '#f6f8dc', base: '#dfe8ad', shadow: '#8ea592', glow: '#eaf1a0', highlight: '#ffffff' },
    rooms: [],
  },
  // A tomato jam: hot scarlet where lit, a deep wine in shadow, an orange glow.
  jam: {
    name: 'Jam',
    colours: { lit: '#ff8058', base: '#d9362b', shadow: '#76193c', glow: '#ff5a26', highlight: '#ffe6d8' },
    rooms: [],
  },
  // A sticky lacquer on roast meat: amber-red where lit, a deep oxblood-plum in shadow.
  lacquer: {
    name: 'Lacquer',
    colours: { lit: '#e2593e', base: '#9e2228', shadow: '#4e1236', glow: '#ec4a2c', highlight: '#ffe2cc' },
    rooms: [],
  },
  // A blueberry glaze: violet where lit, a deep indigo-plum in shadow, a magenta glow.
  'berry-glaze': {
    name: 'Berry glaze',
    colours: { lit: '#9a62b2', base: '#5e2c72', shadow: '#2c1a4e', glow: '#b03f8e', highlight: '#f2def6' },
    rooms: [],
  },
  // Brown butter: golden where lit, a toasted caramel, a rosy-brown shade.
  'brown-butter': {
    name: 'Brown butter',
    colours: { lit: '#f6cf78', base: '#d0913c', shadow: '#7c4a42', glow: '#f2a43c', highlight: '#fff4d8' },
    rooms: [],
  },
  // A peach's cut flesh: golden apricot, a rose-red shade near the stone.
  'peach-flesh': {
    name: 'Peach flesh',
    colours: { lit: '#ffd879', base: '#f7a53e', shadow: '#ac4c40', glow: '#ff9630', highlight: '#fff5d4' },
    rooms: [],
  },
  // A steak's medium-rare inside: rosy pink, a deep wine shade.
  rare: {
    name: 'Rare',
    // More saturated pink (the user, 2026-11-25: the steak pieces "need to be more saturated pink").
    colours: { lit: '#ffa0aa', base: '#e64a6a', shadow: '#7a1e4a', glow: '#ff5c74', highlight: '#ffe8ec' },
    rooms: [],
  },
  // A carved steak (R10 Group 3): its pink centre and grey-brown band are painted by the steak skin;
  // the shaded side goes to the roast ramp's red-brown, never the rare family's plum.
  'steak-cut': {
    name: 'Carved steak',
    colours: { lit: '#f2a08e', base: '#c8645a', shadow: roastHex(ROAST.redBrown), glow: '#e8785a', highlight: '#ffe8dc' },
    rooms: [],
  },
  // R10, the roast ramp (shading/roastRamp.ts): cooked twins of families the pantry shares with
  // raw ingredients. The same colours, the shaded side going to the ramp's red-brown instead of
  // a dusty rose or plum (the raw potato, mushroom and baguette on the table keep theirs).
  'roast-potato': {
    name: 'Roast potato',
    colours: { lit: '#f3cf8e', base: '#cf9450', shadow: roastHex(ROAST.redBrown), glow: '#e09640', highlight: '#fff0d0' },
    rooms: [],
  },
  // (A roast mushroom's cap: golden caramel along the ramp, not the raw chestnut.)
  'roast-mushroom': {
    name: 'Roast mushroom',
    colours: { lit: roastHex(0.12), base: roastHex(0.45), shadow: roastHex(0.9), glow: roastHex(0.3), highlight: '#fbefdd' },
    rooms: [],
  },
  'oven-baked': {
    name: 'Oven baked',
    colours: { lit: '#f8c98c', base: '#df8a47', shadow: roastHex(ROAST.redBrown), glow: '#ee7b34', highlight: '#fff0d8' },
    rooms: [],
  },
  // A seared crust (salmon, steak): golden caramel where lit, a red-brown shade (R10: the roast ramp).
  sear: {
    name: 'Sear',
    colours: { lit: '#f0b06a', base: '#b9652f', shadow: roastHex(ROAST.redBrown), glow: '#e88038', highlight: '#fff0d8' },
    rooms: [],
  },
  // A grape's cut flesh: pale green-gold, a lilac shade.
  'grape-flesh': {
    name: 'Grape flesh',
    colours: { lit: '#f2eec4', base: '#d2c98e', shadow: '#86708e', glow: '#ece08a', highlight: '#ffffff' },
    rooms: [],
  },
  // A tomato's cut flesh: coral-red, a deep crimson shade.
  'tomato-flesh': {
    name: 'Tomato flesh',
    colours: { lit: '#ffa07a', base: '#ea5038', shadow: '#88203c', glow: '#ff6e3c', highlight: '#fff0e6' },
    rooms: [],
  },
  // Roast garlic's cut face: golden, toasted at the edges, a rosy-brown shade.
  'garlic-roast': {
    name: 'Roast garlic',
    colours: { lit: '#fbe0a0', base: '#e2ad58', shadow: roastHex(0.9), glow: '#f2b448', highlight: '#fff8e6' },
    rooms: [],
  },
  // A strawberry's cut flesh: pale rose at the heart to red at the edge, a crimson shade.
  // Cooked salmon: opaque and pale, a light pink nearly white where lit, flaking into pale layers,
  // a soft rose-mauve shade (the user, 2026-11-18/19: "its more pinkish white", "more lighter
  // whitish"): cooking turns the translucent orange flesh opaque and pale.
  // Thick-cut fries (the user, 2026-11-25: "golden brown bright"): a sunny gold, toasted brown at
  // the ends, a russet-plum shade, never grey.
  fries: {
    name: 'Fries',
    colours: { lit: '#ffeb9e', base: '#f8c650', shadow: '#a45a34', glow: '#ffb238', highlight: '#fff9e2' },
    rooms: [],
  },
  // Crisp garlic chips, the only way garlic shows on a dish (never a bulb: the user, 2026-11-25).
  'garlic-chip': {
    name: 'Garlic chip',
    colours: { lit: '#fff0b4', base: '#f0c662', shadow: '#a8683c', glow: '#ffbe4a', highlight: '#fffaea' },
    rooms: [],
  },
  // Garnish shavings (hard cheese, butter, crisp shallot): golden and yellow ones, and a creamy white
  // one with a lilac shade.
  'shaving-gold': {
    name: 'Golden shaving',
    colours: { lit: '#ffe9a0', base: '#f6c84e', shadow: '#b0703c', glow: '#ffc23a', highlight: '#fffbe6' },
    rooms: [],
  },
  'shaving-white': {
    name: 'White shaving',
    colours: { lit: '#fffcf2', base: '#f6eedc', shadow: '#b4a2bc', glow: '#ffe8c0', highlight: '#ffffff' },
    rooms: [],
  },
  'cooked-salmon': {
    name: 'Cooked salmon',
    colours: { lit: '#fff2ec', base: '#f5cdbf', shadow: roastHex(0.75), glow: '#ffb6a2', highlight: '#fffaf6' },
    rooms: [],
  },
  // A clean white porcelain plate: white where lit, a cool lilac shade, never grey or cream.
  porcelain: {
    name: 'Porcelain',
    colours: { lit: '#ffffff', base: '#f5f4f2', shadow: '#b8b6d4', glow: '#fff6ea', highlight: '#ffffff' },
    rooms: [],
  },
  // The Kitchen's library components (the fix list, 2026-11-25). A caramel smear: warm amber, a
  // plum shade (never a brown-grey).
  caramel: {
    name: 'Caramel',
    colours: { lit: '#ffc45e', base: '#d9822a', shadow: '#7a3a3c', glow: '#f08a2a', highlight: '#fff0cc' },
    rooms: [],
  },
  chocolate: {
    name: 'Chocolate',
    colours: { lit: '#b06a3e', base: '#6b3820', shadow: '#36192a', glow: '#944c26', highlight: '#ffe6d0' },
    rooms: [],
  },
  // Cooked chicken (item C: the raw poultry pink read as ham, or as croutons when cubed): warm
  // ivory meat, a golden-brown roast at its edges, a rose-plum shade.
  'roast-chicken': {
    name: 'Roast chicken',
    colours: { lit: '#fff3de', base: '#f1d2a2', shadow: roastHex(0.8), glow: '#f2a454', highlight: '#fffaf0' },
    rooms: [],
  },
  // Egg custard in a dessert (Group 1: never a fried egg): a warm vanilla yellow, a rose shade.
  custard: {
    name: 'Custard',
    colours: { lit: '#fff4c4', base: '#f6d66e', shadow: '#b0806e', glow: '#ffc24a', highlight: '#fffbea' },
    rooms: [],
  },
  // A smooth, fully green gravy (palak): deep spinach green, a cool blue-green shade, never yellow.
  'green-gravy': {
    name: 'Green gravy',
    colours: { lit: '#9fcf6a', base: '#4f8f3a', shadow: '#24504a', glow: '#8fd060', highlight: '#e8f6d0' },
    rooms: [],
  },
  // Rice cooked red with tomato and pepper (jollof), and golden with saffron or turmeric.
  'rice-red': {
    name: 'Red rice',
    colours: { lit: '#ffb08a', base: '#e0603e', shadow: '#8a3448', glow: '#ff8a5a', highlight: '#fff0e4' },
    rooms: [],
  },
  'rice-gold': {
    name: 'Golden rice',
    colours: { lit: '#fff0b0', base: '#f2c95a', shadow: '#a88066', glow: '#ffcf5a', highlight: '#fffbea' },
    rooms: [],
  },
  // Maple syrup over pancakes: a deep amber, redder than caramel, a wine shade.
  maple: {
    name: 'Maple syrup',
    colours: { lit: '#f0a548', base: '#b8561e', shadow: '#5e2434', glow: '#e0702a', highlight: '#ffe2b0' },
    rooms: [],
  },
  // Apple juice, cider, a golden consommé: clear gold, a rose-brown shade.
  'drink-gold': {
    name: 'Gold drink',
    colours: { lit: '#ffe08a', base: '#f2b440', shadow: '#9a5a44', glow: '#ffb83a', highlight: '#fff6dc' },
    rooms: [],
  },
  // A tart shell or a tuile: pale biscuit gold, lighter than a bread crust, a lilac-rose shade.
  pastry: {
    name: 'Pastry',
    colours: { lit: '#fde2a8', base: '#eab36a', shadow: '#a0685e', glow: '#f2a24c', highlight: '#fff6e4' },
    rooms: [],
  },
  // A quenelle of vanilla ice cream or crème fraîche: warm ivory, a cool lilac shade.
  'ice-cream': {
    name: 'Ice cream',
    colours: { lit: '#fff8e2', base: '#f6dfa6', shadow: '#a998c8', glow: '#f7cf8a', highlight: '#ffffff' },
    rooms: [],
  },
  // Cooked mushroom skin (the Blender mushrooms): a light golden-brown, warm in the shade, never orange or plum.
  'cooked-mushroom': {
    name: 'Cooked mushroom',
    colours: { lit: '#ecc898', base: '#c8935e', shadow: '#8a5a3a', glow: '#dfa66c', highlight: '#fff0da' },
    rooms: [],
  },
  // Vanilla ice cream (the Blender scoops): one calm, matte cream, a warm buttery shade, never lilac.
  'vanilla-ice': {
    name: 'Vanilla ice cream',
    colours: { lit: '#fffbee', base: '#f9ebcb', shadow: '#d3b48c', glow: '#fbe9c0', highlight: '#ffffff' },
    rooms: [],
  },
  // Cooked rice in a dish: warmer than the pantry's raw white, ivory with a golden glow, a lilac
  // shade (the user, 2026-11-18: "add some colour to the rice...like its cooked").
  'cooked-rice': {
    name: 'Cooked rice',
    colours: { lit: '#fffaea', base: '#f2e6cc', shadow: '#ad9fc4', glow: '#f8dca6', highlight: '#ffffff' },
    rooms: [],
  },
  // A roasted bone: golden tan, browned, a rosy-brown shade (never a raw white).
  'bone-roast': {
    name: 'Roast bone',
    colours: { lit: '#f2d4a2', base: '#cc9a62', shadow: roastHex(ROAST.redBrown), glow: '#e4a25c', highlight: '#fff2dc' },
    rooms: [],
  },
  // Strawberry jam: a deep glossy red, ruby where lit, a dark wine-plum in shadow.
  'berry-jam': {
    name: 'Berry jam',
    colours: { lit: '#e8324a', base: '#a81834', shadow: '#4c0c2c', glow: '#f03a52', highlight: '#ffe0e6' },
    rooms: [],
  },
  // A lime's cut flesh: pale yellow-green, a sage shade.
  'lime-flesh': {
    name: 'Lime flesh',
    colours: { lit: '#e3f2b2', base: '#b3d465', shadow: '#6f9466', glow: '#c4e65a', highlight: '#ffffff' },
    rooms: [],
  },
  'berry-flesh': {
    name: 'Berry flesh',
    colours: { lit: '#ff5e66', base: '#e02e46', shadow: '#7c123c', glow: '#ff4c5c', highlight: '#fff0ee' },
    rooms: [],
  },
  // ---- Composed dishes (batch 2, 2026-11-19): sauces, cut faces, boards and drinks.
  // A citrus oil: pale gold where lit, a sage-olive shade.
  'citrus-oil': {
    name: 'Citrus oil',
    colours: { lit: '#fbeaa0', base: '#e8c656', shadow: '#8e8a6a', glow: '#f4c84a', highlight: '#fffbe6' },
    rooms: [],
  },
  // Honey: amber gold, a rosy-brown shade.
  'honey': {
    name: 'Honey',
    colours: { lit: '#ffd889', base: '#e8a136', shadow: '#8a4c46', glow: '#ffae34', highlight: '#fff6dc' },
    rooms: [],
  },
  // A chili oil or hot sauce: scarlet-orange, a wine shade.
  'chili-oil': {
    name: 'Chili oil',
    colours: { lit: '#ff9a5c', base: '#e0502a', shadow: '#7e2440', glow: '#ff6a2e', highlight: '#ffe8d8' },
    rooms: [],
  },
  // A cooked tomato sauce: brick scarlet, a wine-plum shade.
  'tomato-sauce': {
    name: 'Tomato sauce',
    colours: { lit: '#ff8a62', base: '#d8402e', shadow: '#7a1e3e', glow: '#ff5c34', highlight: '#ffe6dc' },
    rooms: [],
  },
  // Cream or milk: warm white, a lilac shade.
  // A cream sauce on a white plate (item G: plain cream vanished into the porcelain): buttery gold,
  // a rose shade, so it reads as sauce, not plate.
  'cream-sauce': {
    name: 'Cream sauce',
    colours: { lit: '#fff0c0', base: '#efcf86', shadow: '#a87e78', glow: '#f6b85a', highlight: '#fffaf0' },
    rooms: [],
  },
  'cream': {
    name: 'Cream',
    colours: { lit: '#fffcf2', base: '#f4ecd8', shadow: '#b2a8c8', glow: '#fbe6c4', highlight: '#ffffff' },
    rooms: [],
  },
  // A herb oil: bright leaf green, a blue-green shade.
  'herb-oil': {
    name: 'Herb oil',
    colours: { lit: '#e4f0a0', base: '#a8c450', shadow: '#56705e', glow: '#cfe05a', highlight: '#fbffe8' },
    rooms: [],
  },
  // A berry sauce: raspberry red, a plum shade.
  'berry-sauce': {
    name: 'Berry sauce',
    colours: { lit: '#e8506e', base: '#b02246', shadow: '#4e1036', glow: '#f04a64', highlight: '#ffe2ea' },
    rooms: [],
  },
  // A cheese sauce: butter yellow, a rosy-tan shade.
  'cheese-sauce': {
    name: 'Cheese sauce',
    colours: { lit: '#fff0b4', base: '#f2cc62', shadow: '#a4826c', glow: '#ffc848', highlight: '#fffbe8' },
    rooms: [],
  },
  // A meat jus: glossy chestnut, a deep plum shade.
  'jus': {
    name: 'Jus',
    colours: { lit: '#d48a5c', base: '#8e4630', shadow: '#3e1e34', glow: '#c86438', highlight: '#ffe8d8' },
    rooms: [],
  },
  // A potato soup: buttery cream, a lilac shade.
  'soup-potato': {
    name: 'Potato soup',
    colours: { lit: '#fff6d6', base: '#f0dca6', shadow: '#a69ab8', glow: '#f6d48c', highlight: '#ffffff' },
    rooms: [],
  },
  // A tomato soup: warm coral-red, a wine shade.
  'soup-tomato': {
    name: 'Tomato soup',
    colours: { lit: '#ff9a6e', base: '#e05638', shadow: '#862440', glow: '#ff6a3c', highlight: '#ffece2' },
    rooms: [],
  },
  // A potato mash: warm cream-gold, a lilac shade.
  'mash': {
    name: 'Mash',
    // Vibrant yellow-white, buttery (item 9), a lilac shade.
    colours: { lit: '#fff7d8', base: '#f8dc7e', shadow: '#b09ab8', glow: '#ffc552', highlight: '#ffffff' },
    rooms: [],
  },
  // A light wooden board: honey tan, a mauve shade.
  'wood': {
    name: 'Wood',
    colours: { lit: '#f2d4a6', base: '#d4a874', shadow: '#7e6070', glow: '#eab27a', highlight: '#fff4e2' },
    rooms: [],
  },
  // An apple's cut flesh: cream, a lilac-taupe shade.
  'apple-flesh': {
    name: 'Apple flesh',
    colours: { lit: '#fffae0', base: '#f6e6b0', shadow: '#a69a8e', glow: '#fde8a0', highlight: '#ffffff' },
    rooms: [],
  },
  // A pear's cut flesh: pale cream, a soft sage shade.
  'pear-flesh': {
    name: 'Pear flesh',
    colours: { lit: '#fffbe4', base: '#f2e8b8', shadow: '#a2a08e', glow: '#f8e8a4', highlight: '#ffffff' },
    rooms: [],
  },
  // A roast potato's inside: golden butter, a rosy-taupe shade.
  'potato-flesh': {
    name: 'Potato flesh',
    colours: { lit: '#fff2c4', base: '#f2d184', shadow: '#9c7a76', glow: '#ffcc66', highlight: '#fffbe8' },
    rooms: [],
  },
  // An avocado's flesh: butter yellow to green, a sage-teal shade.
  'avocado-flesh': {
    name: 'Avocado flesh',
    colours: { lit: '#faf29a', base: '#d6d458', shadow: '#5a7a52', glow: '#ece45a', highlight: '#fffde6' },
    rooms: [],
  },
  // An orange's flesh: bright tangerine, a rose-brown shade.
  'orange-flesh': {
    name: 'Orange flesh',
    colours: { lit: '#ffcb6a', base: '#fb9628', shadow: '#a84a3c', glow: '#ff9a26', highlight: '#fff4dc' },
    rooms: [],
  },
  // A lemon's flesh: pale lemon, an olive-lilac shade.
  'lemon-flesh': {
    name: 'Lemon flesh',
    colours: { lit: '#fff6a6', base: '#f6dd52', shadow: '#9a8c62', glow: '#ffe24a', highlight: '#fffde6' },
    rooms: [],
  },
  // A red onion's rings: pale lilac-white, magenta edges, a violet shade.
  'onion-flesh': {
    name: 'Onion flesh',
    colours: { lit: '#fbeaf2', base: '#e8bcd6', shadow: '#8e6c9a', glow: '#f2b8d0', highlight: '#ffffff' },
    rooms: [],
  },
  // A sweet pepper's inside wall: paler orange, a rose shade.
  'pepper-flesh': {
    name: 'Pepper flesh',
    colours: { lit: '#ffc070', base: '#f6872a', shadow: '#a24a3e', glow: '#ff9030', highlight: '#fff2dc' },
    rooms: [],
  },
  // A cabbage's cut face: cream to pale green, a sage shade.
  'cabbage-flesh': {
    name: 'Cabbage flesh',
    colours: { lit: '#f8fade', base: '#e2ecb4', shadow: '#8ea08e', glow: '#eef0a4', highlight: '#ffffff' },
    rooms: [],
  },
  // A cooked egg white: warm white, a lilac shade (the yolk is its core colour).
  'egg-white': {
    name: 'Egg white',
    colours: { lit: '#ffffff', base: '#f6f2ea', shadow: '#b4aecb', glow: '#fff2d6', highlight: '#ffffff' },
    rooms: [],
  },
  // A pink drink (strawberry milk, watermelon): rose, a plum shade.
  'drink-pink': {
    name: 'Pink drink',
    colours: { lit: '#ffc2c6', base: '#f2828e', shadow: '#9a4a6e', glow: '#ff8c96', highlight: '#fff2f2' },
    rooms: [],
  },
  // An orange drink: amber, a rose-brown shade.
  'drink-orange': {
    name: 'Orange drink',
    colours: { lit: '#ffd27a', base: '#f8a032', shadow: '#a85440', glow: '#ffa030', highlight: '#fff4dc' },
    rooms: [],
  },
  // A berry smoothie: violet, an indigo shade.
  'drink-purple': {
    name: 'Purple drink',
    colours: { lit: '#b88ad0', base: '#7e4ea0', shadow: '#3c2a5e', glow: '#b45ab4', highlight: '#f2e6fa' },
    rooms: [],
  },
  // A tomato juice: scarlet, a wine shade.
  'drink-red': {
    name: 'Red drink',
    // (A tomato red, its shade a deep brick, never plum: through the glass it read purple.)
    colours: { lit: '#ff7a52', base: '#d83a22', shadow: '#8e2a1c', glow: '#ff5a2a', highlight: '#ffe4d6' },
    rooms: [],
  },
  // A green juice: leaf green, a blue-green shade.
  'drink-green': {
    name: 'Green drink',
    colours: { lit: '#d6ec7a', base: '#8cbc3c', shadow: '#4a6a56', glow: '#c4e04a', highlight: '#f8ffe6' },
    rooms: [],
  },
  // A pale sparkling drink: straw gold, a lilac shade.
  'drink-pale': {
    name: 'Pale drink',
    colours: { lit: '#fbf6d2', base: '#eae0a2', shadow: '#9c9aae', glow: '#f4e48c', highlight: '#ffffff' },
    rooms: [],
  },
  // Only for parts: the seaweed round sushi, nearly black, a deep bottle green where it is lit.
  nori: {
    name: 'Nori',
    colours: { lit: '#4c6b58', base: '#1f3a32', shadow: '#151f30', glow: '#3a5c3e', highlight: '#b4c8b8' },
    rooms: [],
  },
  // Only for props: a Korean stone pot, dark warm granite, plum in shadow.
  granite: {
    name: 'Granite',
    colours: { lit: '#8d8079', base: '#554b4b', shadow: '#2c2534', glow: '#7a665c', highlight: '#d8cdc4' },
    rooms: [],
  },
};
