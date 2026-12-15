import { CERAMIC_SKIN, FLESH_SKIN, NO_SKIN, SAUCE_SKIN } from '../../shading/effects/skinTexture';
import { roastHex } from '../../shading/roastRamp';
import type { RoleLook } from './elements';

/**
 * The shell parts' paint, by role: the hero models carry no materials, only these names. The map's x
 * runs from a pale inside (0) to a baked outside (1), as on every cut piece.
 */
const baked = (pale: string, crust: string, seared = 0.35): Omit<RoleLook, 'role'> => ({ family: 'oven-baked', skin: { ...FLESH_SKIN, pale, green: crust, seared } });
const sauce = (family: RoleLook['family'], amount = 0.5): Omit<RoleLook, 'role'> => ({ family, skin: { ...SAUCE_SKIN, amount }, glossy: true });
const soft = (family: RoleLook['family'], amount = 0.25): Omit<RoleLook, 'role'> => ({ family, skin: { ...SAUCE_SKIN, amount } });
const plain = (family: RoleLook['family'], glossy = false): Omit<RoleLook, 'role'> => ({ family, skin: NO_SKIN, glossy });

export const HERO_LOOKS: Record<string, Omit<RoleLook, 'role'>> = {
  // Breads and pastry.
  bun: baked('#fff1cf', roastHex(0.42), 0.2),
  // (Bread where it is cut: its own part, so the crumb stays pale against the crust.)
  breadCut: { family: 'crumb', skin: { ...FLESH_SKIN, pale: '#fffaf0', green: '#f3d9a0', seared: 0.15 } },
  loaf: baked('#fff3d8', roastHex(0.5), 0.3),
  muffinBread: baked('#fff4da', roastHex(0.3), 0.45),
  seeds: plain('cream-crust'),
  pastry: baked('#ffe9b4', roastHex(0.4), 0.25),
  pastryDark: baked('#fbd58a', roastHex(0.6), 0.4),
  tortilla: { family: 'crumb', skin: { ...FLESH_SKIN, pale: '#fff3d6', green: '#f0cf95', seared: 0.35 } },
  batter: { family: 'fries', skin: { ...FLESH_SKIN, pale: '#ffe08a', green: roastHex(0.35), seared: 0.35 } },
  crumbs: { family: 'fries', skin: { ...FLESH_SKIN, pale: '#f9d084', green: roastHex(0.5), seared: 0.5 } },
  sponge: { family: 'custard', skin: { ...FLESH_SKIN, pale: '#fff0bf', green: '#f0c46a' } },
  biscuit: { family: 'oven-baked', skin: { ...FLESH_SKIN, pale: '#e2a552', green: roastHex(0.6) } },
  dough: { family: 'cream', skin: { ...FLESH_SKIN, pale: '#fff8e6', green: '#f6dfae' } },
  doughPale: { family: 'crumb', skin: { ...FLESH_SKIN, pale: '#fffaf0', green: '#f7e7c4' } },
  // Dairy, sauces and fillings.
  cream: soft('cream', 0.2),
  icing: soft('milk', 0.15),
  cheesecake: { family: 'cream', skin: { ...FLESH_SKIN, pale: '#fffaea', green: '#fbe8b8' } },
  burnt: { family: 'caramel', skin: { ...FLESH_SKIN, pale: roastHex(0.6), green: roastHex(0.85), seared: 0.7 } },
  hollandaise: sauce('yolk', 0.3),
  melt: { family: 'cheese', skin: { ...SAUCE_SKIN, amount: 0.3 }, glossy: true },
  curd: soft('rice', 0.15),
  custard: sauce('custard', 0.3),
  jam: sauce('berry-sauce', 0.4),
  syrup: sauce('maple'),
  caramel: sauce('caramel'),
  honey: sauce('honey'),
  glaze: sauce('berry-sauce', 0.35),
  sauce: sauce('cream-sauce'),
  dip: sauce('cream-sauce'),
  red: sauce('tomato-sauce'),
  gravy: sauce('jus'),
  broth: sauce('soup-potato'),
  mustard: sauce('yellow', 0.2),
  butterPat: { family: 'butter', skin: { ...SAUCE_SKIN, amount: 0.2 }, glossy: true },
  choc: soft('caramel'),
  puree: soft('mash', 0.35),
  filling: { family: 'cream', skin: { ...FLESH_SKIN, pale: '#fffaea', green: '#f3dcae' } },
  core: { family: 'cream', skin: { ...FLESH_SKIN, pale: '#fff4dc', green: '#e9c58c', amount: 0.5 } },
  fruitFill: { family: 'berry-jam', skin: { ...SAUCE_SKIN, amount: 0.5 }, glossy: true },
  pancake: { family: 'crumb', skin: { ...FLESH_SKIN, pale: '#fff2cf', green: '#f0cf95' } },
  pancakeTop: baked('#f6c878', roastHex(0.3), 0.5),
  pepperShell: { family: 'pepper', skin: { kind: 'pepper', size_mm: 4, amount: 0.8, seared: 0.35 }, glossy: true },
  tomatoShell: { family: 'tomato', skin: { ...FLESH_SKIN, pale: '#ff8a5a', green: '#e0301e', seared: 0.15 }, glossy: true },
  avocadoSkin: plain('avocado'),
  avocadoFlesh: { family: 'avocado-flesh', skin: { ...FLESH_SKIN, pale: '#f8ee7a', green: '#8cae3c' } },
  stem: plain('stalk'),
  scoop: { family: 'vanilla-ice', skin: { ...SAUCE_SKIN, amount: 0.15 } },
  waffle: baked('#ffd88a', roastHex(0.35), 0.35),
  gratin: baked('#ffe08a', roastHex(0.4), 0.8),
  doughRaw: soft('rice', 0.2),
  bakedApple: { family: 'red', skin: { ...FLESH_SKIN, pale: '#e8823a', green: '#b02a20', seared: 0.5 }, glossy: true },
  bakedPear: { family: 'pear-flesh', skin: { ...FLESH_SKIN, pale: '#ffe49a', green: '#e0a83c', seared: 0.45 }, glossy: true },
  bakedPeach: { family: 'peach-flesh', skin: { ...FLESH_SKIN, pale: '#f2703a', green: '#ffa24a', seared: 0.45 }, glossy: true },
  orangeSkin: { family: 'orange', skin: { kind: 'pores', size_mm: 1.6, amount: 0.6 } },
  orangeFlesh: { family: 'orange-flesh', skin: { ...FLESH_SKIN, pale: '#ffc65a', green: '#f08a1e' }, glossy: true },
  potatoSkin: { family: 'roast-potato', skin: { kind: 'potato', size_mm: 2.2, amount: 0.9, seared: 0.5 } },
  oil: sauce('herb-oil', 0.3),
  sear: soft('oven-baked', 0.4),
  cheesePaste: { family: 'cheese', skin: { ...FLESH_SKIN, pale: '#fff0b8', green: '#f2c460', amount: 0.6 } },
  cheesePale: { family: 'cream', skin: { ...FLESH_SKIN, pale: '#fffaea', green: '#f6e2a8', amount: 0.6 } },
  rind2: plain('rind'),
  muffinTop: baked('#ffe6a6', roastHex(0.35), 0.5),
  frosting: soft('milk', 0.15),
  // (Frozen fruit, smoothies, glazes: the ingredient's own colour comes from its slot.)
  lolly: { family: 'berry-sauce', skin: { ...SAUCE_SKIN, amount: 0.25 }, glossy: true },
  lollyCream: soft('cream', 0.2),
  sorbet: soft('drink-pink', 0.25),
  smoothie: soft('drink-purple', 0.35),
  tempura: { family: 'fries', skin: { ...FLESH_SKIN, pale: '#ffe9a8', green: roastHex(0.2), seared: 0.35 } },
  churro: baked('#ffd68a', roastHex(0.45), 0.4),
  coconut: { family: 'wood', skin: { ...FLESH_SKIN, pale: '#a8683a', green: '#8a4a26' } },
  pretzel: { ...baked('#f0a850', roastHex(0.8), 0.55), glossy: true },
  salt: plain('milk'),
  roll: baked('#ffe3a6', roastHex(0.35), 0.4),
  cinnamon: soft('caramel', 0.3),
  // Eggs.
  eggWhite: { family: 'albumen', skin: { ...SAUCE_SKIN, amount: 0.25 }, glossy: true },
  eggYolk: { family: 'yolk', skin: { ...SAUCE_SKIN, amount: 0.2 }, glossy: true },
  omelette: { family: 'yolk', skin: { ...FLESH_SKIN, pale: '#ffe58a', green: '#f0b63a', seared: 0.25 } },
  // Meats, always in their cooked colour.
  patty: { family: 'bone-roast', skin: { ...FLESH_SKIN, pale: roastHex(0.75), green: roastHex(1), seared: 0.6 } },
  sausage: { family: 'bone-roast', skin: { ...FLESH_SKIN, pale: '#e08a58', green: roastHex(0.75), seared: 0.45 }, glossy: true },
  ribs: { family: 'bone-roast', skin: { ...FLESH_SKIN, pale: roastHex(0.8), green: roastHex(1), seared: 0.7 }, glossy: true },
  roast: { family: 'roast-chicken', skin: { ...FLESH_SKIN, pale: '#ffd890', green: roastHex(0.55), seared: 0.75 }, glossy: true },
  meatPale: { family: 'roast-chicken', skin: { ...FLESH_SKIN, pale: '#fff0d4', green: '#f5d3a0' } },
  portobello: { family: 'cooked-mushroom', skin: { ...FLESH_SKIN, pale: '#5c3426', green: '#b9794a', seared: 0.4 } },
  paprika: plain('chili-oil'),
  bone: plain('bone'),
  // (Cooked: warm orange-pink flakes, golden where the pan caught it, never raw pink.)
  fish: { family: 'salmon', skin: { ...FLESH_SKIN, pale: '#ffb48a', green: roastHex(0.3), seared: 0.95 } },
  // Grains, noodles, greens.
  grains: { family: 'cooked-rice', skin: { kind: 'rice', size_mm: 5.5, amount: 0.9 } },
  riceCut: { family: 'cooked-rice', skin: { kind: 'rice', size_mm: 4.5, amount: 0.9 } },
  yellowRice: { family: 'rice-gold', skin: { kind: 'rice', size_mm: 5.5, amount: 0.9 } },
  noodles: { family: 'custard', skin: { ...SAUCE_SKIN, amount: 0.25 }, glossy: true },
  nori: plain('avocado'),
  greens: { family: 'leaf', skin: NO_SKIN },
  herbRoll: { family: 'cabbage', skin: { ...FLESH_SKIN, pale: '#e8f0b0', green: '#8fbf52' } },
  // Dishes, tools, paper.
  dish: { family: 'porcelain', skin: { ...CERAMIC_SKIN, amount: 0.12, pale: '#ece8e2' } },
  stone: { family: 'slate', skin: { ...CERAMIC_SKIN, pale: '#b9b1a4' } },
  iron: plain('iron'),
  steel: plain('stoneware', true),
  boxOut: plain('ink'),
  boxIn: plain('crimson'),
  wood: plain('wood'),
  paper: plain('parchment'),
  paperRed: plain('red'),
  foil: plain('stoneware', true),
  case: plain('papery'),
  straw: plain('red'),
  glass: plain('glass', true),
  ice: plain('ice', true),
};

/** What the knife shows where it goes through a shell part: bread's crumb, pastry's layers; else its own paint. */
export const CUT_FACE: Record<string, string> = { bun: 'breadCut', loaf: 'breadCut', muffinBread: 'breadCut', tortilla: 'breadCut', crumbs: 'meatPale', batter: 'breadCut' };
