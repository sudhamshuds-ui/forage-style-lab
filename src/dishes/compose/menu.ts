import type { DishIdea } from '../catalog';
import type { HeroId } from './layouts';
import { dishName } from '../../kitchen/dishName';
import { SHORT_LINE } from '../../kitchen/shortLine';
import worldDishes from '../worldDishes.json';

/**
 * How a dish is written on the menu: its name and one line about it (the user, 2026-12-30: the names "very generic
 * right now", the descriptions "very childish right now"). The kitchen shows these; `title` and `description` on
 * the idea stay as they are, exact and complete, for telling dishes apart and for the checks.
 *
 * The voice is a good restaurant's menu: what it is, how it was made, nothing else. No exclamations, no "heaped
 * high", no story. Only what is really on the plate is named.
 *
 *   by the book     a real dish's own name where the table makes one ("Chicken Caesar"), else the lead and how it was
 *                   cooked ("Blistered tomato bruschetta")
 *   a little wild   what goes together, in one word ("Winter greens burrito"), or the lead with its partner
 *   unhinged        a name with a mood, from the lead ("Forest floor toast", "Blue hour soup")
 */
export interface MenuWords {
  name: string;
  line: string;
}

/** The longest name: two lines on a phone. */
export const MENU_NAME_MAX = 34;
type How = 'hot' | 'cold' | 'sweet';

/** Each ingredient as a cook says it: from the fire, cold, and in something sweet; then alone, before another word. */
const PREP: Record<string, { hot: string; cold: string; sweet: string; word: string }> = {
  apple: { hot: 'roast apple', cold: 'crisp apple', sweet: 'caramel apple', word: 'apple' },
  avocado: { hot: 'crushed avocado', cold: 'crushed avocado', sweet: 'avocado cream', word: 'avocado' },
  baguette: { hot: 'toasted bread', cold: 'toasted bread', sweet: 'toasted crumbs', word: 'bread' },
  blueberries: { hot: 'roast blueberries', cold: 'dark blueberries', sweet: 'dark blueberries', word: 'blueberry' },
  broccoli: { hot: 'charred broccoli', cold: 'charred broccoli', sweet: 'sweet broccoli', word: 'broccoli' },
  butter: { hot: 'brown butter', cold: 'cold butter', sweet: 'brown butter', word: 'butter' },
  cabbage: { hot: 'charred cabbage', cold: 'shaved cabbage', sweet: 'sweet cabbage', word: 'cabbage' },
  cheese: { hot: 'melted cheese', cold: 'aged cheese', sweet: 'whipped cheese', word: 'cheese' },
  chicken: { hot: 'roast chicken', cold: 'roast chicken', sweet: 'chicken brittle', word: 'chicken' },
  eggs: { hot: 'soft egg', cold: 'soft-boiled egg', sweet: 'egg custard', word: 'egg' },
  garlic: { hot: 'crisp garlic', cold: 'crisp garlic', sweet: 'black garlic', word: 'garlic' },
  grapes: { hot: 'roast grapes', cold: 'dark grapes', sweet: 'dark grapes', word: 'grape' },
  lemon: { hot: 'burnt lemon', cold: 'sharp lemon', sweet: 'candied lemon', word: 'lemon' },
  lime: { hot: 'burnt lime', cold: 'sharp lime', sweet: 'candied lime', word: 'lime' },
  milk: { hot: 'cream', cold: 'cold cream', sweet: 'sweet cream', word: 'cream' },
  mushroom: { hot: 'roast mushrooms', cold: 'roast mushrooms', sweet: 'mushroom caramel', word: 'mushroom' },
  onion: { hot: 'charred onion', cold: 'red onion', sweet: 'onion jam', word: 'onion' },
  orange: { hot: 'burnt orange', cold: 'sweet orange', sweet: 'candied orange', word: 'orange' },
  peach: { hot: 'grilled peach', cold: 'ripe peach', sweet: 'poached peach', word: 'peach' },
  pear: { hot: 'roast pear', cold: 'ripe pear', sweet: 'poached pear', word: 'pear' },
  pepper: { hot: 'blistered pepper', cold: 'sweet pepper', sweet: 'pepper jam', word: 'pepper' },
  potato: { hot: 'crisp potato', cold: 'new potato', sweet: 'potato cream', word: 'potato' },
  rice: { hot: 'steamed rice', cold: 'steamed rice', sweet: 'sweet rice', word: 'rice' },
  romaine: { hot: 'grilled romaine', cold: 'crisp romaine', sweet: 'sweet romaine', word: 'romaine' },
  salmon: { hot: 'seared salmon', cold: 'cured salmon', sweet: 'salmon praline', word: 'salmon' },
  sauce: { hot: 'chili oil', cold: 'chili oil', sweet: 'chili caramel', word: 'chili' },
  spinach: { hot: 'wilted spinach', cold: 'young spinach', sweet: 'sweet spinach', word: 'spinach' },
  steak: { hot: 'seared steak', cold: 'seared steak', sweet: 'steak brittle', word: 'steak' },
  strawberry: { hot: 'roast strawberries', cold: 'ripe strawberries', sweet: 'sugared strawberries', word: 'strawberry' },
  tomato: { hot: 'blistered tomato', cold: 'ripe tomato', sweet: 'tomato jam', word: 'tomato' },
  watermelon: { hot: 'grilled watermelon', cold: 'chilled watermelon', sweet: 'chilled watermelon', word: 'watermelon' },
};
/** These come off the fire only where the dish itself goes in it; on toast or in a taco they are fresh. */
const FRESH = new Set(['apple', 'blueberries', 'cabbage', 'grapes', 'lemon', 'lime', 'orange', 'peach', 'pear', 'pepper', 'romaine', 'strawberry', 'tomato', 'watermelon']);
const FIRE = new Set<string>(['traybake', 'kebab', 'pizza', 'calzone', 'charred-broccoli', 'roast-chicken', 'salmon-veg', 'stuffed-vegetable', 'fajitas', 'ratatouille', 'ribs']);
/** What one dish does with something its own way. */
const OWN: Partial<Record<HeroId, Record<string, string>>> = {
  'mince-pie': { steak: 'spiced beef' },
  'chicken-pudding': { chicken: 'silken chicken' },
  sashimi: { salmon: 'raw salmon' },
  'poke-bowl': { salmon: 'raw salmon' },
  meatballs: { steak: 'beef' },
  'chili-bowl': { steak: 'slow-cooked beef' },
  'shepherds-pie': { steak: 'slow-cooked beef' },
  'stuffed-vegetable': { steak: 'browned beef' },
  pierogi: { potato: 'mashed potato' },
  samosa: { potato: 'spiced potato' },
  dosa: { potato: 'spiced potato' },
  katsu: { steak: 'steak', chicken: 'chicken' },
};
/** What a dish's own name says already (a risotto is rice): not said again. */
const SAYS: Record<string, string[]> = {
  rice: ['rice-bowl', 'dessert-bowl', 'risotto', 'congee', 'biryani', 'paella', 'onigiri', 'sushi-roll', 'fried-rice', 'curry-rice', 'rice-pudding', 'dango', 'mochi', 'arancini', 'bibimbap', 'poke-bowl', 'katsu', 'grain-bowl', 'dosa', 'chicken-pudding'],
  eggs: ['omelette', 'shakshuka', 'eggs-benedict', 'carbonara', 'quiche-pie', 'deviled-eggs', 'soft-egg-soldiers', 'baked-eggs', 'scotch-egg', 'shakshuka-toast', 'steak-eggs', 'french-toast', 'creme-brulee', 'pavlova', 'lemon-meringue'],
  potato: ['fries-cone', 'gnocchi', 'rosti-egg', 'poutine', 'loaded-potato', 'fish-chips', 'steak-frites', 'shepherds-pie'],
  tomato: ['shakshuka', 'shakshuka-toast'],
  cheese: ['cheese-fondue', 'fruit-cheese-board', 'nachos', 'mac-cheese', 'poutine'],
  milk: ['milkshake', 'panna-cotta', 'chicken-pudding', 'rice-pudding', 'gelato-cone', 'creme-brulee'],
  baguette: ['toast-board', 'sandwich', 'club-sandwich', 'bruschetta', 'garlic-bread', 'french-toast', 'bread-pudding', 'mushroom-toast', 'avocado-toast', 'shakshuka-toast', 'croque-monsieur', 'burger', 'hot-dog', 'bagel-lox', 'soft-egg-soldiers'],
  butter: ['croissant', 'pie-slice', 'scone'],
  salmon: ['salmon-veg', 'fish-chips', 'fish-tacos'],
  steak: ['steak-eggs', 'steak-frites', 'ribs'],
  chicken: ['chicken-waffles', 'chicken-wings', 'roast-chicken'],
  apple: ['toffee-apple'],
};

/** The mood a lead ingredient brings, for a wild order. */
const MOOD: Record<string, string[]> = {
  apple: ['First frost', 'Windfall'],
  avocado: ['Green velvet', 'Soft landing'],
  baguette: ['Bakery hours', 'Day-old'],
  blueberries: ['Blue hour', 'Night swim', 'Dark water'],
  broccoli: ['Evergreen', 'Treeline'],
  butter: ['Slow gold', 'Low flame'],
  cabbage: ['Back garden', 'Cold frame'],
  cheese: ['Cellar', 'Slow melt'],
  chicken: ['Farmhouse', 'Homecoming', 'Slow roast'],
  eggs: ['First light', 'Early riser'],
  garlic: ['Midnight', 'After hours'],
  grapes: ['Late harvest', 'Vineyard'],
  lemon: ['Clear morning', 'Bright side'],
  lime: ['Salt rim', 'High noon'],
  milk: ['White night', 'Moonlit'],
  mushroom: ['Forest floor', 'Undergrowth'],
  onion: ['Violet hour', 'Slow evening'],
  orange: ['Golden hour', 'Low sun'],
  peach: ['Late August', 'Soft focus'],
  pear: ['Still life', 'October'],
  pepper: ['Slow burn', 'Firelight'],
  potato: ['Root cellar', 'Fireside'],
  rice: ['Snowfall', 'White linen'],
  romaine: ['Green room', 'Cold front'],
  salmon: ['Low tide', 'Cold river'],
  sauce: ['Red mist', 'Slow burn'],
  spinach: ['Deep green', 'Wild meadow'],
  steak: ['Campfire', 'Ember'],
  strawberry: ['Midsummer', 'First crush'],
  tomato: ['Red hour', 'Late summer'],
  watermelon: ['Heatwave', 'Long summer'],
};

/** Two that make one word together, on the fire or cold, then in something sweet. */
const TOGETHER: [string[], string, string?][] = [
  [['steak', 'salmon'], 'Surf and turf'],
  [['spinach', 'romaine', 'broccoli', 'cabbage'], 'Winter greens'],
  [['lemon', 'lime', 'orange'], 'Burnt citrus', 'Candied citrus'],
  [['onion', 'garlic'], 'Burnt onion and garlic'],
  [['butter', 'garlic'], 'Garlic butter', 'Black garlic butter'],
  [['strawberry', 'blueberries'], 'Summer berry', 'Crushed berry'],
  [['blueberries', 'grapes'], 'Dark fruit', 'Dark fruit'],
  [['strawberry', 'milk'], 'Strawberry and cream', 'Strawberries and cream'],
  [['peach', 'milk'], 'Peach and cream', 'Peaches and cream'],
  [['apple', 'pear'], 'Orchard', 'Orchard fruit'],
  [['mushroom', 'spinach'], 'Woodland'],
  [['mushroom', 'potato'], 'Woodland'],
  [['tomato', 'pepper'], 'Late summer'],
  [['salmon', 'lemon'], 'Salmon and burnt lemon'],
  [['chicken', 'lemon'], 'Lemon chicken'],
  [['steak', 'onion'], 'Steak and burnt onion'],
  [['steak', 'mushroom'], 'Steak and mushroom'],
  [['mushroom', 'garlic'], 'Garlic mushroom'],
  [['tomato', 'garlic'], 'Tomato and garlic'],
  [['cheese', 'onion'], 'Cheese and onion'],
  [['potato', 'cheese'], 'Potato and aged cheese'],
  [['spinach', 'cheese'], 'Spinach and cheese'],
  [['lime', 'sauce'], 'Chili and lime', 'Chili and lime'],
  [['avocado', 'lime'], 'Avocado and lime', 'Avocado and lime'],
  [['pear', 'cheese'], 'Pear and aged cheese', 'Pear and whipped cheese'],
  [['apple', 'cheese'], 'Apple and aged cheese', 'Apple and whipped cheese'],
  [['grapes', 'cheese'], 'Grape and aged cheese', 'Grape and whipped cheese'],
  [['blueberries', 'lemon'], 'Blueberry and lemon', 'Blueberry and lemon'],
  [['watermelon', 'lime'], 'Watermelon and lime', 'Watermelon and lime'],
];

/** A dish with a name of its own, where the table really makes it: all of `needs` on it, and nothing it should not have. */
const CLASSICS: [HeroId, string[], string, string[]?][] = [
  ['salad-bowl', ['romaine', 'chicken', 'cheese'], 'Chicken Caesar'],
  ['salad-bowl', ['romaine', 'cheese'], 'Caesar salad', ['steak', 'salmon', 'strawberry', 'watermelon', 'blueberries', 'grapes', 'peach', 'apple', 'pear', 'orange']],
  ['salad-bowl', ['tomato', 'baguette'], 'Panzanella'],
  ['pizza', ['tomato', 'cheese'], 'Pizza Margherita', ['steak', 'chicken', 'salmon', 'pepper', 'mushroom', 'potato', 'apple', 'pear', 'onion', 'eggs', 'broccoli', 'watermelon', 'peach']],
  ['pizza', ['cheese', 'pear'], 'Pizza bianca with roast pear', ['tomato']],
  ['pizza', ['cheese', 'potato'], 'Pizza bianca with crisp potato', ['tomato']],
  ['pizza', ['cheese', 'mushroom'], 'Pizza bianca with mushrooms', ['tomato']],
  ['chilled-soup', ['watermelon', 'tomato'], 'Watermelon gazpacho'],
  ['chilled-soup', ['tomato'], 'Gazpacho', ['blueberries', 'strawberry', 'milk']],
  ['chilled-soup', ['potato', 'onion'], 'Vichyssoise'],
  ['soup-bread', ['onion', 'cheese'], 'French onion soup', ['tomato', 'broccoli', 'potato', 'pepper', 'mushroom', 'spinach']],
  ['sandwich', ['steak', 'cheese'], 'Steak and cheese melt'],
  ['bruschetta', ['tomato', 'garlic'], 'Pan con tomate'],
  ['traybake', ['chicken', 'lemon'], 'Lemon chicken traybake'],
  ['burger', ['steak', 'cheese'], 'Smash burger with melted cheese', ['chicken', 'salmon', 'mushroom']],
];

/**
 * Every dish the kitchen makes by hand: what its name ends on (a name that already says its main thing has a whole one,
 * after `|`), the line with the ingredients at {}, and how they are treated in it.
 */
const DISHES: Record<HeroId, [string, string, How]> = {
  burger: ['burger', '{} in a toasted seeded bun.', 'hot'],
  'eggs-benedict': ['Benedict', 'Poached eggs, {} and warm hollandaise on a toasted muffin.', 'hot'],
  'cake-slice': ['layer cake', 'Vanilla sponge layered with {}.', 'sweet'],
  'burrito-cut': ['burrito', '{} rolled in a toasted flour tortilla.', 'hot'],
  croissant: ['croissant', 'All-butter croissant with {}.', 'sweet'],
  'stuffed-vegetable': ['farcies', 'Roast whole and filled with {}.', 'hot'],
  traybake: ['traybake', '{}, cooked on one tray until the edges catch.', 'hot'],
  'pancake-stack': ['pancakes', 'Griddled pancakes, {} and warm syrup.', 'sweet'],
  'fruit-tart': ['tart', '{} in a crisp butter-pastry case.', 'sweet'],
  taco: ['tacos', '{} in warm corn tortillas.', 'hot'],
  sandwich: ['sandwich', '{} on toasted bread.', 'hot'],
  waffle: ['waffle', 'Crisp yeasted waffle with {}.', 'sweet'],
  sundae: ['sundae', 'Vanilla ice cream, {} and warm sauce.', 'sweet'],
  parfait: ['parfait', '{} layered in the glass with toasted crumbs.', 'sweet'],
  'baked-fruit': ['|Slow-baked {fruit}', 'Baked slowly in caramel, with {}.', 'sweet'],
  'sushi-roll': ['maki', '{} rolled in seasoned rice and nori.', 'cold'],
  dumplings: ['gyoza', 'Pan-seared parcels of {}, soy and vinegar to dip.', 'hot'],
  'quiche-pie': ['quiche', '{} set in a deep savoury custard.', 'hot'],
  ramen: ['ramen', '{} and springy noodles in a clear, dark broth.', 'hot'],
  'grain-bowl': ['rice bowl', '{} over warm seasoned rice.', 'hot'],
  'soup-bread': ['soup', '{} blended smooth, finished with cream.', 'hot'],
  pizza: ['pizza', '{} on a slow-proved, blistered base.', 'hot'],
  wrap: ['wrap', '{} in soft flatbread, sliced on the bias.', 'hot'],
  kebab: ['skewers', '{} over coals, sauce spooned on top.', 'hot'],
  'salad-bowl': ['salad', '{} in a sharp mustard dressing.', 'cold'],
  omelette: ['omelette', 'Barely set and folded over {}.', 'hot'],
  shakshuka: ['shakshuka', 'Eggs baked in spiced tomato with {}.', 'hot'],
  'loaded-potato': ['baked potato', 'Salt-baked and split, filled with {}.', 'hot'],
  'caprese-stack': ['caprese', '{} in layers, with basil oil.', 'cold'],
  'fruit-cheese-board': ['cheese board', 'Cut to order with {} and thin crackers.', 'cold'],
  muffin: ['muffin', 'Baked fresh with {}.', 'sweet'],
  'ice-lolly': ['ice pop', '{} frozen on the stick.', 'sweet'],
  'sorbet-coupe': ['sorbet', '{}, churned and served in a chilled coupe.', 'sweet'],
  tempura: ['tempura', '{} in a light, lacy batter, with a dip.', 'hot'],
  bao: ['bao', '{} in soft steamed buns.', 'hot'],
  churros: ['churros', 'Fried to order and sugared, with {}.', 'sweet'],
  'smoothie-bowl': ['smoothie bowl', '{} over a thick smoothie, with granola.', 'sweet'],
  'fruit-platter': ['fruit plate', '{}, cut to order and served cold.', 'cold'],
  pretzel: ['pretzel', 'Hand-rolled and salted, with {}.', 'hot'],
  'cinnamon-roll': ['cinnamon roll', 'Slow-proved dough, {} and white icing.', 'sweet'],
  'hot-dog': ['hot dog', '{} in a split bun, with yellow mustard.', 'hot'],
  'fruit-loaf': ['loaf cake', 'Baked in the tin with {}, sliced thick.', 'sweet'],
  macarons: ['macarons', 'Almond shells filled with {}.', 'sweet'],
  'avocado-toast': ['|Crushed avocado toast', 'Crushed to order on thick toast, with {}.', 'cold'],
  'club-sandwich': ['club', '{}, stacked double on toast.', 'cold'],
  ribs: ['|Lacquered short ribs', 'Glazed low and slow, with {}.', 'hot'],
  'spring-rolls': ['spring rolls', '{} in crisp pastry, with a dip.', 'hot'],
  tiramisu: ['tiramisu', 'Coffee-soaked sponge, {} and bitter cocoa.', 'sweet'],
  'fries-cone': ['|Twice-fried potatoes', 'Thick-cut potatoes, salted hot, with {} and a dip.', 'hot'],
  'gelato-cone': ['gelato', '{} churned slowly, in a waffle cone.', 'sweet'],
  milkshake: ['milkshake', '{} blended thick with cold milk and cream.', 'sweet'],
  'watermelon-wedge': ['|Chilled watermelon', 'Thick-cut and ice cold, with {}.', 'cold'],
  baklava: ['baklava', 'Filo, crushed nuts and {} under warm syrup.', 'sweet'],
  bruschetta: ['bruschetta', '{} on grilled bread.', 'cold'],
  nachos: ['nachos', 'Corn chips, melted cheese and {}.', 'hot'],
  'onion-rings': ['|Beer-battered onion rings', 'Fried crisp, with {} and a cool dip.', 'hot'],
  sashimi: ['sashimi', '{} sliced thick, with wasabi and pickled ginger.', 'cold'],
  falafel: ['falafel', 'Chickpea fritters, {} and tahini.', 'cold'],
  eclair: ['éclairs', 'Choux filled with cream and {}.', 'sweet'],
  'deviled-eggs': ['|Devilled eggs', 'Whipped yolk, mustard and {}.', 'cold'],
  'soft-egg-soldiers': ['|Soft egg and soldiers', 'Soft-boiled, with buttered toast and {}.', 'hot'],
  'mushroom-toast': ['|Roast mushrooms on toast', 'Roast mushrooms on thick grilled bread, with {}.', 'hot'],
  ravioli: ['ravioli', 'Fresh egg pasta filled with {}.', 'hot'],
  'chicken-wings': ['|Sticky chicken wings', 'Fried twice and glazed, with {}.', 'hot'],
  'roast-chicken': ['|Sunday roast chicken', 'Roast on the bone in its own jus, with {}.', 'hot'],
  crepes: ['crêpes', 'Thin, lacy crêpes folded over {}.', 'sweet'],
  donut: ['doughnuts', 'Raised overnight and glazed with {}.', 'sweet'],
  scone: ['scones', 'Served warm with cream and {}.', 'sweet'],
  'pie-slice': ['pie', '{} under a butter crust, with ice cream.', 'sweet'],
  'charred-broccoli': ['|Charred broccoli', 'Roast until the tips blacken, with {}.', 'hot'],
  'toffee-apple': ['|Burnt sugar apple', 'Dipped in hard caramel, with {}.', 'sweet'],
  bento: ['bento', '{}, packed and served at room temperature.', 'cold'],
  quesadilla: ['quesadilla', '{} pressed in a toasted tortilla.', 'hot'],
  'french-toast': ['French toast', 'Custard-soaked and fried in butter, with {}.', 'sweet'],
  shawarma: ['shawarma', '{} carved into warm flatbread with garlic sauce.', 'hot'],
  coleslaw: ['slaw', '{} cut fine, in a buttermilk dressing.', 'cold'],
  'fried-rice': ['fried rice', '{} tossed in a very hot wok.', 'hot'],
  mochi: ['mochi', 'Soft pounded rice filled with {}.', 'sweet'],
  pavlova: ['pavlova', 'Crisp meringue, softly whipped cream and {}.', 'sweet'],
  'cheesecake-jar': ['cheesecake', 'Set in the jar with {} and biscuit crumb.', 'sweet'],
  'curry-rice': ['curry', '{} in a golden curry, with steamed rice.', 'hot'],
  'croque-monsieur': ['croque', '{} grilled under bubbling béchamel.', 'hot'],
  katsu: ['katsu', '{} in panko crumb over rice, with curry sauce.', 'hot'],
  'cheese-fondue': ['fondue', 'Melted at the table, with {} for dipping.', 'hot'],
  enchiladas: ['enchiladas', '{} baked under red chili sauce.', 'hot'],
  'granola-bowl': ['granola', 'Cold yoghurt, toasted almonds and {}.', 'sweet'],
  'guacamole-chips': ['guacamole', 'Crushed to order with {}, warm corn chips.', 'cold'],
  samosa: ['samosas', '{} in blistered pastry, with chutney.', 'hot'],
  onigiri: ['onigiri', '{} in hand-pressed rice and toasted nori.', 'cold'],
  'salmon-veg': ['|Butter-roast salmon', 'Roast until it just flakes, with {}.', 'hot'],
  calzone: ['calzone', '{} sealed in blistered dough.', 'hot'],
  'breakfast-plate': ['breakfast', '{}, with sausages, beans and grilled tomato.', 'hot'],
  'bagel-lox': ['bagel', 'Seeded bagel, whipped cream cheese and {}.', 'cold'],
  'pad-thai': ['pad thai', '{} with rice noodles, tamarind and peanuts.', 'hot'],
  'fish-tacos': ['|Baja fish tacos', 'Battered fish, {} and warm corn tortillas.', 'cold'],
  'panna-cotta': ['panna cotta', 'Barely set cream with {}.', 'sweet'],
  crumble: ['crumble', '{} baked under a brown-sugar crust.', 'sweet'],
  gnocchi: ['gnocchi', 'Pan-crisped potato gnocchi with {}.', 'hot'],
  pierogi: ['pierogi', '{} in soft dough, fried in butter.', 'hot'],
  'baked-eggs': ['baked eggs', 'Set in a hot dish over {}.', 'hot'],
  'garlic-bread': ['garlic bread', 'Toasted until the edges crisp, with {}.', 'hot'],
  'cabbage-rolls': ['cabbage rolls', '{} wrapped in cabbage, slow-cooked in tomato.', 'hot'],
  'pot-pie': ['pot pie', '{} in a cream sauce, under a butter crust.', 'hot'],
  'chili-bowl': ['chili', '{} simmered down until dark and thick.', 'hot'],
  'lemon-meringue': ['meringue pie', 'Sharp curd, {} and scorched meringue.', 'sweet'],
  fajitas: ['fajitas', '{} brought sizzling, with warm tortillas.', 'hot'],
  ratatouille: ['ratatouille', '{} in thin rounds, baked over red sauce.', 'hot'],
  biryani: ['biryani', '{} layered with saffron rice, cooked sealed.', 'hot'],
  'chicken-waffles': ['|Fried chicken and waffles', 'Crisp thigh, hot waffle, {} and maple.', 'hot'],
  meatballs: ['meatballs', 'Browned, then simmered in red sauce with {}.', 'hot'],
  lasagne: ['lasagne', 'Fresh pasta, red sauce and {}, baked deep.', 'hot'],
  paella: ['paella', '{} over saffron rice, crisp at the bottom.', 'hot'],
  poutine: ['poutine', 'Fries, cheese curds and gravy with {}.', 'hot'],
  'scotch-egg': ['Scotch egg', 'Soft yolk, crisp crumb and {}.', 'hot'],
  'rice-pudding': ['rice pudding', 'Baked slowly under a golden skin, with {}.', 'sweet'],
  'fish-chips': ['|Battered fish and chips', 'Crisp fillet, thick chips and {}.', 'hot'],
  'mac-cheese': ['mac and cheese', 'Macaroni, {} and browned crumbs.', 'hot'],
  'poke-bowl': ['poke', '{} over warm seasoned rice.', 'cold'],
  spanakopita: ['spanakopita', '{} between sheets of crisp filo.', 'hot'],
  'steak-eggs': ['|Steak and eggs', 'Seared hard, rested and sliced, with {}.', 'hot'],
  arancini: ['arancini', 'Risotto and {}, crumbed and fried.', 'hot'],
  'creme-brulee': ['crème brûlée', 'Set custard, burnt sugar and {}.', 'sweet'],
  dosa: ['dosa', '{} in a crisp fermented crêpe, two chutneys.', 'hot'],
  'rosti-egg': ['rösti', 'Grated, pan-fried and topped with {}.', 'hot'],
  'shepherds-pie': ['cottage pie', '{} under forked, browned mash.', 'hot'],
  'steak-frites': ['|Steak frites', 'Rested, sliced and salted, with {}.', 'hot'],
  carbonara: ['carbonara', 'Spaghetti, raw yolk and {}, no cream.', 'hot'],
  'shakshuka-toast': ['|Spiced tomato egg on toast', 'Egg in spiced tomato on thick toast, with {}.', 'hot'],
  bibimbap: ['bibimbap', '{} on crisped rice, gochujang on top.', 'hot'],
  risotto: ['risotto', 'Stirred slowly and finished with {}.', 'hot'],
  'chilled-soup': ['soup', '{} blended silky and served ice cold.', 'cold'],
  'summer-rolls': ['summer rolls', '{} in fresh rice paper, with a dip.', 'cold'],
  congee: ['congee', 'Rice cooked down to silk, with {}.', 'hot'],
  dango: ['dango', 'Grilled rice dumplings glazed with {}.', 'sweet'],
  brownie: ['brownies', 'Dark chocolate, barely set, with {}.', 'sweet'],
  'bread-pudding': ['bread pudding', 'Custard-soaked bread baked with {}.', 'sweet'],
  'chicken-pudding': ['milk pudding', 'An old Istanbul pudding with {} and cinnamon.', 'sweet'],
  'mince-pie': ['mince pies', 'Crisp butter pastry filled with {}.', 'sweet'],
};

/** The other plates, by how they are laid out. {sauce}: what is under it. */
const PLATES: Record<string, [string, string, How]> = {
  'toast-board': ['toast', '{} on thick grilled bread.', 'hot'],
  'pancake-stack': ['pancakes', 'Griddled pancakes, {} and warm syrup.', 'sweet'],
  tart: ['tart', '{} in a crisp butter-pastry case.', 'sweet'],
  'circular-plate': ['carpaccio', '{} sliced thin, with {sauce}.', 'cold'],
  'composed-plate': ['carpaccio', '{} sliced thin, with {sauce}.', 'cold'],
  'tartare-crudo': ['crudo', '{} cut small, dressed with {sauce}.', 'cold'],
  'plated-dessert': ['ice cream', 'Vanilla ice cream, {} and {sauce}.', 'sweet'],
  'dessert-bowl': ['rice pudding', 'Slow-cooked rice pudding with {}.', 'sweet'],
  'rice-bowl': ['rice bowl', '{} over warm herbed rice.', 'hot'],
  'leaf-salad': ['salad', '{} in a sharp mustard dressing.', 'cold'],
};
const SAUCES: Record<string, string> = { chili: 'chili oil', 'citrus-oil': 'citrus oil', 'herb-oil': 'herb oil', caramel: 'salted caramel', cream: 'cold cream', 'berry-sauce': 'berry sauce', jus: 'dark jus', 'tomato-sauce': 'tomato sauce', 'brown-butter': 'brown butter' };

/** The line where there is nothing more on the table than what the dish is made of. */
const ALONE: Record<string, string> = {
  'bread-pudding': 'Custard-soaked bread, baked until golden.',
  nachos: 'Corn chips under melted cheese.',
  dango: 'Grilled rice dumplings, glazed while warm.',
  mochi: 'Soft pounded rice, dusted and served cold.',
  congee: 'Rice cooked slowly, down to silk.',
  'mac-cheese': 'Macaroni in cheese sauce under browned crumbs.',
  'rice-bowl': 'Warm rice, herbs and a little green oil.',
  'dessert-bowl': 'Rice cooked slowly in sweet milk.',
  'toast-board': 'Thick bread, grilled and finished with herbs.',
  'cheese-fondue': 'Melted at the table, for dipping.',
  risotto: 'Stirred slowly until it flows.',
  omelette: 'Barely set, folded and still soft inside.',
};
/** What can be sliced thin and laid out as a carpaccio. */
const SLICED = new Set(['steak', 'salmon', 'mushroom', 'peach', 'pear', 'strawberry', 'watermelon', 'apple', 'orange', 'lemon', 'lime', 'broccoli', 'tomato', 'avocado', 'onion', 'pepper']);

/** What leads a name: what people order a dish for, first. */
const LEADS = ['steak', 'salmon', 'chicken', 'mushroom', 'peach', 'pear', 'strawberry', 'blueberries', 'watermelon', 'apple', 'orange', 'broccoli', 'tomato', 'avocado', 'pepper', 'eggs', 'cabbage', 'potato', 'spinach', 'grapes', 'romaine', 'cheese', 'onion', 'lemon', 'lime', 'garlic', 'rice', 'butter', 'milk', 'sauce', 'baguette'];

const listOf = (items: string[]) => (items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`);
/** "Candied orange and candied lemon" is "candied orange and lemon". */
const sharing = (items: string[]) => items.map((item, i) => (i && item.includes(' ') && item.split(' ')[0] === items[i - 1].split(' ')[0] ? item.slice(item.indexOf(' ') + 1) : item));
const cap = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
/** The same, said shorter: only the first keeps its word for how it was made ("poached peach, strawberries and cheese"). */
const plainly = (items: string[]) => items.map((item, i) => (i ? item.replace(/^(?:ripe|dark|sweet|sharp|crisp|young|poached|candied|sugared|roast|charred|shaved|melted|aged|whipped|seared|crushed|chilled|steamed|grilled|burnt|blistered|wilted|cold|soft|new) (?!custard)/, '') : item));
/** The same table and dish always give the same words. */
function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return (h ^ (h >>> 13)) >>> 0;
}

/** Words of praise at the front of a classic's line ("Iconic Thai...", "Classic seared salmon..."). */
const PRAISE = /^(?:Iconic|Classic|Beloved|Traditional|Refreshing|Celebrated|Timeless|Vibrant|Royal|Lush|Comforting|Hearty|Bright|Delicate|Ancient|Festive|Juicy|Fluffy) (?!of\b)/;
/**
 * A classic's line: what the recipe is, without the travel guide's praise in front of it. Only there, and "juicy" and
 * "fluffy" before a noun: anywhere else such a word can be the one the sentence stands on ("a Delhi classic of...",
 * "a Georgian sweet of...", "bitter-sweet", "sweet soy").
 */
export function classicLine(id: string): string | undefined {
  const blurb = (worldDishes as { id: string; blurb?: string }[]).find((one) => one.id === id)?.blurb;
  if (!blurb) return undefined;
  return cap(blurb.trim().replace(PRAISE, '')).replace(/(?<=[a-z] )(?:juicy|fluffy) (?=[a-z])/g, '').replace(/\bSavory\b/g, 'Savoury').replace(/\bsavory\b/g, 'savoury');
}

/** `wild`: the order's own, 0 to 100. */
export function menuWords(idea: DishIdea, wild: number): MenuWords {
  const table = idea.table ?? [];
  const heroId = idea.hero?.id as HeroId | undefined;
  const seed = hash(`${[...table].sort().join()} ${heroId ?? idea.archetype} ${wild >= 70 ? 2 : wild >= 30 ? 1 : 0}`);
  const pick = <T>(list: readonly T[], turn = 0): T => list[(seed >>> turn) % list.length];

  if (idea.world) return { name: dishName(idea.title), line: classicLine(idea.world.id) ?? idea.description };

  // A drink: it is called what it is.
  const drink = idea.base.startsWith('drink:') ? idea.base.slice(6) : null;
  const shown = (id: string) => !heroId || [...Object.values(idea.hero!.fills).flat(), ...idea.hero!.sides].includes(id);
  // On the plate, the leading one first. (What only went into the dough is not written: its icon says so.)
  const on = [...new Set(table)].filter(shown).sort((a, b) => LEADS.indexOf(a) - LEADS.indexOf(b));
  if (drink) {
    const id = ({ grape: 'grapes', blueberry: 'blueberries' } as Record<string, string>)[drink] ?? drink;
    const word = PREP[id]?.word ?? drink;
    const form = idea.title.split(' ').pop()!.toLowerCase();
    const rest = table.filter((one) => one !== id).map((one) => PREP[one]?.cold ?? one);
    const kind = form === 'smoothie' || form === 'milkshake' || form === 'shake' || id === 'avocado' ? 'smooth' : 'long';
    const name = wild >= 70 ? `${pick(MOOD[id] ?? ['Midnight'], 3)} ${kind === 'smooth' ? 'shake' : 'cooler'}` : kind === 'smooth' ? `Whipped ${word} shake` : `${form === 'juice' ? 'Cold-pressed' : pick(['Iced', 'Sparkling'], 5)} ${word} ${form === 'juice' ? 'juice' : 'cooler'}`;
    return { name, line: kind === 'smooth' ? `${cap(PREP[id]?.cold ?? word)} blended thick and cold${rest.length ? `, with ${listOf(rest)}` : ''}.` : `${cap(PREP[id]?.cold ?? word)} over ice${rest.length ? `, with ${listOf(rest)}` : ''}.` };
  }

  let [form, line, how] = (heroId ? DISHES[heroId] : PLATES[idea.archetype ?? '']) ?? ['plate', '{}, simply dressed.', 'hot' as How];
  // (The same slice can be a cheesecake, the same pastry a danish.)
  const own = idea.title.toLowerCase();
  if (heroId === 'cake-slice' && own.includes('cheesecake')) [form, line] = ['cheesecake', 'Baked until it just trembles, with {}.'];
  if (heroId === 'croissant' && own.includes('danish')) [form, line] = ['danish', 'Laminated pastry, set custard and {}.'];
  if (heroId === 'croissant' && !idea.sweet) [line, how] = ['All-butter croissant split and filled with {}.', 'hot'];
  if (heroId === 'quiche-pie' && idea.sweet) [form, line, how] = ['pie', '{} set in a deep butter crust.', 'sweet'];
  if ((heroId === 'pancake-stack' || heroId === 'waffle') && !idea.sweet) how = 'hot';
  if (heroId === 'stuffed-vegetable') form = own.includes('pepper') ? '|Stuffed peppers' : own.includes('tomato') ? '|Stuffed tomatoes' : '|Stuffed mushrooms';
  if (heroId === 'baked-fruit') form = `|Slow-baked ${own.match(/apple|pears|peaches|oranges/)?.[0] ?? 'fruit'}`;
  if (!heroId && form === 'carpaccio' && (/toast|roast|seared/.test(own) || !SLICED.has(on[0]))) [form, line, how] = ['plate', '{} with {sauce} spooned round.', 'hot'];
  if (!heroId && !idea.sweet && idea.archetype === 'dessert-bowl') how = 'sweet';

  const whole = form.startsWith('|') ? form.slice(1) : null;
  const fire = FIRE.has(heroId ?? '');
  const say = (id: string) => (heroId && OWN[heroId]?.[id]) ?? PREP[id]?.[how === 'hot' && !fire && FRESH.has(id) ? 'cold' : how] ?? id;
  const inForm = (id: string) => !!SAYS[id]?.includes(heroId ?? idea.archetype ?? '') || (whole ?? form).toLowerCase().includes(PREP[id]?.word.split(' ').pop()!.replace(/y$/, 'i') ?? id) || (whole ?? form).toLowerCase().includes(PREP[id]?.word ?? id);
  const named = on.filter((id) => !inForm(id));
  const sauce = SAUCES[idea.base.split(':')[1] ?? ''] ?? 'good oil';

  // The line. (What went into the dough is only said where nothing else is.)
  const hidden = table.filter((id) => !inForm(id));
  const parts = named.length ? named : on.length && line.startsWith('{}') ? on : hidden;
  const write = (ids: string[], text: string, short = false) => {
    let items = (short ? plainly : sharing)(ids.map(say)).filter((item) => !(text.includes('{sauce}') && item === sauce));
    // ("... with {} and granola": one list, with one "and".)
    text = text.replace('{sauce}', sauce).replace(/\{\} and ([^.,]+)/, (_, last: string) => ((items = [...items, last]), '{}'));
    if (!items.length && line.includes('{sauce}')) items = ['whipped cream'];
    if (items.length > 1) text = text.replace(' and {}', ', {}');
    const list = listOf(items);
    return cap((list ? text.replace('{}', list) : text.replace(/, ([^,]+) and \{\}/, ' and $1').replace(/,? (?:with|and|over|under|of) \{\}/, '').replace(/\{\},? ?/, '')).replace(/\s+/g, ' ').trim());
  };
  // Two lines on a phone: too long, it loses what comes after the comma, then the words for how the others were made, then its last ingredient.
  const less = line.replace(/, (?:with (?!\{)|sauce|on top|cooked|served|sliced|churned and)[^.]*\./, '.');
  const lines = [write(parts, line), write(parts, less), write(parts, line, true), write(parts, less, true), write(parts.slice(0, 2), line), write(parts.slice(0, 2), less, true), write(parts.slice(0, 1), line)];
  const text = (!hidden.length && ALONE[heroId ?? idea.archetype ?? '']) || (lines.find((one) => one.length <= SHORT_LINE) ?? lines[6]);

  // The name.
  const [lead, partner] = [named[0] ?? hidden.sort((a, b) => LEADS.indexOf(a) - LEADS.indexOf(b))[0], named[1]];
  const fits = (name: string) => name.length <= MENU_NAME_MAX;
  const classic = heroId && CLASSICS.find(([id, needs, , never]) => id === heroId && needs.every((one) => table.includes(one)) && !never?.some((one) => table.includes(one)))?.[2];
  const together = TOGETHER.filter(([ids, , sweet]) => (how !== 'sweet' || sweet) && named.filter((id) => ids.includes(id)).length >= 2).map(([, hot, sweet]) => (how === 'sweet' ? sweet! : how === 'cold' ? hot.replace('Burnt citrus', 'Citrus').replace('burnt ', '').replace('Burnt onion', 'Red onion') : hot))[0];
  // ("Roast mushroom toast": before another word it is one mushroom.)
  const single = (words: string) => words.replace('mushrooms', 'mushroom').replace('strawberries', 'strawberry').replace('blueberries', 'blueberry').replace('grapes', 'grape').replace('crumbs', 'crumb');
  const mood = lead ? `${pick(MOOD[lead], 4)} ${whole ? whole.split(' ').slice(-1)[0].toLowerCase() : form}` : '';
  const plain = whole ?? (lead ? `${single(say(lead))} ${form}` : `house ${form}`);
  // ("Roast mushroom and garlic ramen", now and then "Roast mushroom ramen with crisp garlic".)
  const pair = !partner || whole ? '' : seed % 3 ? `${single(say(lead))} and ${PREP[partner].word} ${form}` : `${plain} with ${say(partner)}`;
  const tries = whole
    ? wild >= 70 && lead ? [`${whole}${named[0] ? ` with ${say(named[0])}` : ''}`, whole] : named[0] && seed % 3 ? [`${whole} with ${say(named[0])}`, whole] : [whole]
    : wild >= 70 ? [mood, plain]
    : wild >= 30 ? [together ? `${together} ${form}` : '', seed % 4 === 0 ? mood : '', classic ?? '', seed % 5 ? pair : '', plain]
    : [classic ?? '', together ? `${together} ${form}` : '', seed % 5 ? pair : '', plain];
  const name = tries.find((one) => one && fits(one)) ?? plain;
  return { name: cap(name.trim()), line: text };
}
