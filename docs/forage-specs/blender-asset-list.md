# Forage Blender asset list

Checked against `origin/composable-dishes` at fbf6c1c (R13 follow-up tip, fetched 15 Dec 2026). Built on the 3 Dec draft in blender-form-list.md and rechecked against the code. Variety numbers come from my own sweep of 965 tables x 4 courses x Wild 0/100 = 7,720 plated ideas, using the same tables as variety.qa.test.ts (data: /workspace/blender-asset-work/usage.json).

## 0. Hero dishes (Tier 0, the priority)

Forage today plates abstract fine-dining arrangements. The priority is RECOGNISABLE dishes: whole, complex, organic hero dishes, like a burger, croissant, eggs Benedict, cake slice or a burrito cut in half. This section comes first. The tiers after it (1 to 3) are supporting parts: cuts, garnishes and sauces that heroes reuse. The old garnish groups after G1 do not run as their own work any more; build a part only when a hero needs it.

### 0.1 Design: dishes with ingredient slots

- A hero is one multi-part GLB per dish family: the modelled shell (bun, muffin, croissant, wedge, pan, glass, bowl) plus named slot empties (names like slot_patty, slot_leaf, slot_fruit_top) with a position, a facing and a size in cm.
- The table's star ingredients show as themselves: the kitchen fills each slot with its own ingredient pieces (their own forms and skins from elementLooks(), scaled to the slot), not a coloured stand-in. A steak, a salmon fillet or a portobello each fill the patty slot as that ingredient. An apple croissant and a pear croissant differ because apple slices or pear slices sit in the fruit slot.
- Colour, glaze or sauce tint is only for subtle ingredients: garlic, butter, herbs, milk and sauce. A subtle ingredient still counts (named in the title, accounted for) but is a tint or a small dollop, never a filler.
- Slot lists are in priority order. Every table ingredient must land in a slot, a side, or a tint, so none is dropped (construction.qa checks it). A slot with no ingredient is closed, not filled with invented food. No ingredient is ever invented.
- Carrier shells: bread (bun, muffin, tortilla, crust) and pastry are carriers like today's tart pastry. Counts below show both rules: strict (the table must bring baguette, or butter, milk or eggs for pastry or batter) and with carrier (a bread shell is allowed when the star slots are filled). DECISION for the user: strict gives about 78 tables with bread (8%), so burger, Benedict, burrito, taco, wrap and pizza would rarely appear. Default in the prompt is carrier shells ON, behind one constant (HERO_CARRIER_SHELLS), so flipping it is one line.
- Every hero has 2 to 4 variants, one size table entry in cm, and runs the solid-mesh and placed tests from section 3b. Skins for every slot come from the kitchen, so Blender materials stay ignored.
- Coverage data (965 tables, same set as variety.qa): 562 tables have no meat, eggs, rice or bread. With the hero list below 481 of them get a starter hero, 525 a main hero, 503 a snack hero and 466 a dessert hero (strict rule), so fruit-, veg- and cheese-only tables get real mains: stuffed vegetable, traybake, salad bowl, kebab plate, loaded potato.

### 0.2 Hero groups H1 to H10 (3 per group; the last has 4; more groups in 0.6)

| Group | Dishes and why |
|---|---|
| H1 | Burger, Eggs Benedict, Cake slice. The three you named; they cover the 3 courses that today look most abstract. Burger needs a patty plus one topping (15 tables strict, 167 with a carrier bun), Benedict needs eggs (2 strict, 74 with a carrier muffin), cake slice 215 tables as is. Benedict alone is thin on the data (0.2% strict): keep it in H1 only if carrier shells are accepted (decision below). Otherwise swap it for Stuffed vegetable (145) and keep Benedict for H4. |
| H2 | Burrito cut, Croissant or danish, Stuffed vegetable. Burrito is on your list; the croissant fixes apple versus pear (111 tables); stuffed vegetable gives produce-only tables a real main (145). |
| H3 | Traybake, Pancake stack, Fruit tart. The coverage trio: 767, 152 and 599 tables. Traybake is the catch-all main for produce-only tables, ranked last. |
| H4 | Taco trio, Sandwich or toastie cut, Waffle. |
| H5 | Sundae glass, Parfait glass, Baked fruit. |
| H6 | Sushi or gimbap roll, Dumplings, Quiche or pie slice. |
| H7 | Ramen or noodle bowl, Grain bowl, Soup with bread. |
| H8 | Pizza or flatbread, Wrap, Kebab skewer plate. |
| H9 | Salad bowl, Folded omelette, Shakshuka pan. |
| H10 | Loaded baked potato, Caprese stack, Fruit and cheese board, Muffin. |

Specificity order for the picker (most specific first): Benedict, burger, burrito, taco, wrap, pizza, sushi roll, ramen, dumplings, quiche, shakshuka, stuffed vegetable, sundae, parfait, croissant, waffle, pancake stack, muffin, cake slice, fruit tart, baked fruit, sandwich, omelette, grain bowl, loaded potato, caprese, board, kebab, salad bowl, soup with bread, traybake (last resort).

### 0.3 The heroes by course

- **Starter:** Soup with bread, Caprese stack, Dumplings, Sushi or gimbap roll, Salad bowl, Stuffed vegetable, Sandwich or toastie cut, Folded omelette, Loaded baked potato, Kebab skewer plate, Ramen or noodle bowl, Quiche or pie slice, Fruit and cheese board.
- **Main:** Burger, Eggs Benedict, Burrito cut, Taco trio, Pizza or flatbread, Sandwich or toastie cut, Wrap, Ramen or noodle bowl, Folded omelette, Shakshuka pan, Quiche or pie slice, Dumplings, Sushi or gimbap roll, Stuffed vegetable, Loaded baked potato, Traybake, Kebab skewer plate, Grain bowl, Salad bowl.
- **Snack:** Burger, Eggs Benedict, Burrito cut, Taco trio, Pizza or flatbread, Sandwich or toastie cut, Wrap, Folded omelette, Shakshuka pan, Quiche or pie slice, Dumplings, Sushi or gimbap roll, Loaded baked potato, Kebab skewer plate, Caprese stack, Croissant or danish, Pancake stack, Waffle, Fruit and cheese board, Cake slice, Fruit tart, Parfait glass, Muffin.
- **Dessert:** Cake slice, Fruit tart, Sundae glass, Parfait glass, Baked fruit, Croissant or danish, Pancake stack, Waffle, Quiche or pie slice (fruit), Muffin.

### 0.4 The hero dishes

Counts are the number of the 965 variety tables that qualify (any course). Fields: reads as, modelled parts, slots (ingredients are the kitchen pantry ids), qualifies, missing slot, variants, size, reuse.

#### Burger (burger) H1, main, snack

- **Reads as:** Domed seeded top bun over a visible side stack: seared patty edge, melted cheese skirt, ruffled leaf, tomato wheel, onion ring. A cut-in-half variant shows the layers.
- **Modelled:** Bun top (domed, seed dots on the map), bun heel, 4 patty meshes (beef, crumbed chicken, thick fillet block, portobello cap gills down).
- **Slots:** patty (required) <- steak | chicken | salmon | mushroom; cheese <- cheese; leaf <- romaine | spinach | cabbage; tomato <- tomato (2 wheels); onion <- onion ring; extra <- avocado slice | eggs (fried) | pepper ring; side <- potato (fries beside, not in the stack).
- **Qualifies:** Patty slot plus at least 1 other slot filled. Bun counts as the table baguette when it is there. Tables: 15 strict (baguette on the table) / 167 with carrier bun.
- **Missing slot:** Topping missing: slot closed, nothing drawn. Two proteins: double stack. No patty: not a burger, the picker takes the next hero.
- **Variants:** v01 single, v02 double, v03 cut in half, v04 open-face (two halves side by side).
- **Size:** 11 cm across, 8 to 11 high (cut: 11 x 10).
- **Reuses coded parts:** cheese slice, tomato wheel, onion ring, leaf, fried egg, avocado slice, fries. New: bun, patties.

#### Eggs Benedict (eggs-benedict) H1, main, snack

- **Reads as:** Toasted muffin halves with round poached eggs, a glossy yellow hollandaise drip running down the sides, flecks of herb or paprika. One egg cut open with the yolk running.
- **Modelled:** Muffin half (pale crumb ring, toasted face), poached egg (glossy white dome, whole and cut-open), hollandaise drip mesh.
- **Slots:** egg (required, 2) <- eggs; layer <- salmon (smoked slice) | chicken (sliced) | steak (thin slice) | spinach (Florentine bed) | mushroom | tomato | avocado; sauce <- butter or milk (tint only: hollandaise yellow, cream if milk).
- **Qualifies:** eggs required. Layer slot optional. Tables: 2 strict / 74 with carrier muffin.
- **Missing slot:** No layer: eggs on muffin. No butter or milk: default pale yellow drip (colour only, never named).
- **Variants:** v01 two muffins whole, v02 one egg cut open (yolk running), v03 Florentine (leaf bed visible), v04 single tall stack.
- **Size:** muffin 8 cm across x 2, egg 6 cm, group 18 x 10 x 5.
- **Reuses coded parts:** fried egg white map, spinach leaf, salmon slice, avocado slice. New: muffin, poached egg, drip.

#### Cake slice (cake-slice) H1, dessert, snack

- **Reads as:** A wedge cut face: 2 or 3 sponge layers with crumb holes, a jam or cream stripe between them, frosted top with a swoosh and a whole fruit on top. Cheesecake: biscuit base and smooth pale top. Basque: burnt dark top, creamy centre.
- **Modelled:** Sponge wedge with cut-face layer stripes, cheesecake wedge with crust, Basque wedge, frosting swoosh.
- **Slots:** fruit <- any fruit (whole berries, halves, fan, on top); jam <- strawberry | blueberries | peach | apple | orange | lemon (stripe tint plus pieces); cream <- milk (tint plus a dollop); butter <- tint only; cheese <- cheese (selects the cheesecake or Basque body).
- **Qualifies:** cheese alone (cheesecake) or any fruit plus one of butter, milk, eggs, baguette. Tables: 215 (22%).
- **Missing slot:** No fruit: plain cheesecake or Basque wedge. No cream: no dollop.
- **Variants:** v01 layered sponge, v02 cheesecake, v03 Basque, v04 fruit-topped sponge.
- **Size:** wedge 11 long x 6 wide x 6 high.
- **Reuses coded parts:** strawberry half, blueberry, whipped cream rosette, sauce smear. New: wedge bodies.

#### Burrito cut in half (burrito-cut) H2, main, snack

- **Reads as:** Foil or paper wrap, cut diagonally, standing on the cut so the layered filling cross-section shows: rice, protein, leaf, tomato, cheese, sauce.
- **Modelled:** Rolled tortilla body with a foil collar, two diagonal cut halves with open filling disc, one-piece whole variant.
- **Slots:** protein <- steak | chicken | salmon | eggs | mushroom; rice <- rice; leaf <- spinach | romaine | cabbage; tomato <- tomato; cheese <- cheese; extra <- avocado | pepper | onion | potato | broccoli.
- **Qualifies:** at least 2 filling slots filled. Tables: 14 strict / 410 with carrier tortilla.
- **Missing slot:** Fewer fillings: wider rice or leaf band. No rice: leaf and protein fill the disc.
- **Variants:** v01 halves cut diagonal, v02 halves facing the camera, v03 whole in foil, v04 whole plus one half.
- **Size:** whole 18 x 6, half 10 x 6 x 9.
- **Reuses coded parts:** rice, leaf, tomato dice, cheese shred, avocado slice. New: tortilla, foil, filling disc.

#### Croissant or filled danish (croissant) H2, snack, dessert

- **Reads as:** Crescent of laminated layers with a golden glossy crust. Danish: square pastry with a visible fruit in the middle. An apple croissant shows apple slices and a pear one pear slices.
- **Modelled:** Croissant (sliced open variant), pinwheel danish, square danish.
- **Slots:** fruit <- apple | pear | peach | strawberry | blueberries | orange | grapes | lemon | lime | watermelon (slices visible in the cut or on top); filling <- cheese | eggs | spinach | mushroom | tomato | chicken | salmon | steak (savoury, in the split); glaze <- butter (tint, sheen); cream <- milk (tint plus dollop).
- **Qualifies:** butter or baguette plus one fruit or filling slot. Tables: 111 (11.5%).
- **Missing slot:** No fruit and no filling: plain croissant with a butter curl.
- **Variants:** v01 croissant split with filling, v02 danish with fruit, v03 pinwheel, v04 croissant on its side with fruit fan.
- **Size:** croissant 12 x 6 x 4, danish 9 x 9 x 3.
- **Reuses coded parts:** apple, pear, strawberry slices and fans, cheese slice, cream rosette. New: laminated pastry bodies.

#### Stuffed vegetable (stuffed-vegetable) H2, starter, main

- **Reads as:** A pepper, tomato, portobello cap or avocado half, hollowed and heaped with filling, tops browned and cheese melted.
- **Modelled:** Pepper half with cap, tomato with lid, portobello cap, avocado half (pit hole holds the filling), baked skin.
- **Slots:** shell (required) <- pepper | tomato | mushroom | avocado; filling <- rice | cheese | eggs | potato | onion | spinach | broccoli | cabbage | garlic | steak | chicken | salmon; top <- cheese (melted) | baguette (crumb).
- **Qualifies:** one shell ingredient plus 1 other filling. Tables: 145 (15%).
- **Missing slot:** No filling beyond the shell: shell filled with its own diced flesh. Two shells: two stuffed halves.
- **Variants:** v01 pepper pair, v02 tomato with lid, v03 portobello caps, v04 avocado halves.
- **Size:** 8 to 10 cm across x 6 high.
- **Reuses coded parts:** pepper half, tomato half, mushroom half, avocado half, rice, cheese melt, spinach. New: hollow shells and heap meshes.

#### Traybake (traybake) H3, main

- **Reads as:** A metal sheet pan with a rim, tight rows of roasted pieces with blistered edges and a few burnt tips: the pan gives it away.
- **Modelled:** Pan with rim and handles, parchment curl, row layout grid.
- **Slots:** protein <- steak | chicken | salmon (centre row); veg x 4 <- pepper | onion | tomato | broccoli | potato | mushroom | cabbage | garlic | avocado; fruit <- apple | pear | peach | orange | lemon | lime | grapes | watermelon (roasted halves); top <- cheese (melted).
- **Qualifies:** at least 2 slots filled. Last resort: every hero above it in specificity first. Tables: 767 (79%) so ranked last.
- **Missing slot:** Empty slots: shorter rows, never invented pieces.
- **Variants:** v01 rectangular pan, v02 round pan, v03 pan with parchment, v04 skillet.
- **Size:** pan 28 x 20 x 3.
- **Reuses coded parts:** skillet-bake pan, all cut elements, cheese melt. New: pan and row layout.

#### Pancake stack with real toppings (pancake-stack) H3, snack, dessert

- **Reads as:** Three fat pancakes with a golden face and a pale side band, a butter pat melting on top, syrup running down the stack, fruit visible.
- **Modelled:** 3 stack variants, butter pat, syrup drip.
- **Slots:** fruit <- any fruit (whole berries, slices, fan on top); butter <- butter (pat); cream <- milk; syrup <- tint; savoury <- chicken | steak | salmon | cheese | spinach (savoury stack).
- **Qualifies:** milk or eggs for the batter. Tables: 152 (15.8%).
- **Missing slot:** No fruit: butter and syrup only.
- **Variants:** v01 stack of 3, v02 stack of 5, v03 shingled, v04 folded crepe plate.
- **Size:** stack 14 across x 7 high.
- **Reuses coded parts:** pancake lathe disc (round, R 6 cm), whipped cream, berry elements. New: fatter stack, drip, pat.

#### Fruit tart (whole fruit visible) (fruit-tart) H3, dessert, snack

- **Reads as:** Fluted pastry case, glossy glaze, whole slices or berries arranged in a rosette or rows, so you can tell apple from strawberry.
- **Modelled:** Round tart, long rectangular tart, mini tarts x 3, glaze.
- **Slots:** fruit <- any fruit (arranged rosette, rows, fan, or whole berries); custard <- milk | eggs (pale layer under the fruit); glaze <- tint only (honey or jam); cheese <- cheese (baked cheese top).
- **Qualifies:** one fruit. Tables: 599 (62%).
- **Missing slot:** No custard: fruit on a shell with a glaze.
- **Variants:** v01 round rosette, v02 rectangle rows, v03 minis x3, v04 fruit-and-cream.
- **Size:** round 20 cm across x 3.5 high, minis 7 cm.
- **Reuses coded parts:** existing tart shell, apple, pear, peach, strawberry, grape elements. New: fluted shell and glaze mesh.

#### Taco trio (taco) H4, main, snack

- **Reads as:** Three folded half-moon shells standing in a row, filling and leaf spilling out the top.
- **Modelled:** Taco shell pair and trio, tray stand.
- **Slots:** filling (required) <- steak | chicken | salmon | mushroom | pepper | potato | eggs | broccoli | cabbage; topping <- tomato | onion | avocado | cheese | spinach | romaine.
- **Qualifies:** one filling plus one topping. Tables: 11 strict / 256 with carrier shell.
- **Missing slot:** No topping: not a taco, next hero.
- **Variants:** v01 trio, v02 pair, v03 single with half on its side, v04 hard-shell trio.
- **Size:** each 10 x 4 x 8.
- **Reuses coded parts:** tomato dice, onion, cheese shred, leaf. New: shells, filling heaps.

#### Sandwich or toastie cut (sandwich) H4, main, snack, starter

- **Reads as:** Two toasted slices cut on the diagonal, standing on the cut so the layers show: filling stripe, melted cheese string, leaf edge.
- **Modelled:** Sliced loaf pair, cut triangle halves, toastie press marks, club (3 layers).
- **Slots:** filling <- steak | chicken | salmon | eggs | mushroom | avocado | tomato | pepper | onion; cheese <- cheese (melted pull); leaf <- spinach | romaine | cabbage.
- **Qualifies:** one filling or cheese slot. Tables: 39 strict / 607 with carrier bread.
- **Missing slot:** Fewer slots: thinner filling stripe.
- **Variants:** v01 toastie halves, v02 open face, v03 club with picks, v04 baguette bar cut.
- **Size:** halves 11 x 8 x 6.
- **Reuses coded parts:** toast() geometry, cheese slice, tomato wheel, leaf. New: cut-face layers.

#### Waffle (waffle) H4, snack, dessert

- **Reads as:** Round or square grid pattern (deep wells), butter pat melting in the middle, syrup pooling in the wells, fruit on top.
- **Modelled:** Round waffle, square waffle, heart-shaped, stacked pair.
- **Slots:** fruit <- any fruit; butter <- butter pat; cream <- milk; savoury <- chicken | cheese.
- **Qualifies:** milk, eggs or butter plus one fruit or cheese or chicken. Tables: 140 (14.5%).
- **Missing slot:** No topping: butter and syrup.
- **Variants:** v01 round, v02 square, v03 stacked pair, v04 half with fruit.
- **Size:** round 15 cm across x 2.
- **Reuses coded parts:** butter, whipped cream, fruit elements. New: grid waffle.

#### Sundae glass (sundae) H5, dessert

- **Reads as:** Tulip glass, scoops with fruit and a cherry-sized topping, sauce running down the sides.
- **Modelled:** Tulip glass (transparent), footed glass, scoop stack sets.
- **Slots:** scoop <- milk (ice cream, 1 to 3); fruit <- any fruit (slices on the rim, whole berries on top); sauce <- butter (caramel tint) | tint only.
- **Qualifies:** milk plus one fruit or butter. Tables: 37 (3.8%).
- **Missing slot:** No fruit: sauce only.
- **Variants:** v01 tulip, v02 tall glass, v03 coupe, v04 banana-split style long dish.
- **Size:** 12 across x 18 high.
- **Reuses coded parts:** scoop-set (G1), whipped cream, berries. New: glass bodies.

#### Parfait glass (parfait) H5, dessert, snack

- **Reads as:** Tall clear glass with visible layered stripes: cream, fruit, crumb, cream, fruit, with fruit on top.
- **Modelled:** Straight glass, wide glass, jar with lid off.
- **Slots:** cream layers <- milk; fruit layers <- any fruit (cut pieces visible through the glass); crumb <- baguette (tint plus pieces) | butter (tint).
- **Qualifies:** milk plus one fruit. Tables: 32 (3.3%).
- **Missing slot:** No crumb: two layers only.
- **Variants:** v01 tall, v02 wide, v03 jar, v04 mini trio.
- **Size:** 7 across x 16 high.
- **Reuses coded parts:** quenelle cream, berries, whipped cream. New: layered glass fill.

#### Baked fruit (apple, pear, peach, orange) (baked-fruit) H5, dessert

- **Reads as:** Whole or halved fruit baked soft: wrinkled skin, caramel puddle, a filled core, cinnamon dust, clearly the named fruit.
- **Modelled:** Baked apple, baked pear, halved peach, orange halves.
- **Slots:** fruit (required) <- apple | pear | peach | orange; filling <- butter | milk | cheese; crumb <- baguette; cream <- milk.
- **Qualifies:** one of apple, pear, peach, orange. Tables: 292 (30%).
- **Missing slot:** No filling: plain baked fruit with caramel.
- **Variants:** v01 whole apple, v02 pear, v03 peach halves, v04 orange halves.
- **Size:** 8 to 10 cm.
- **Reuses coded parts:** apple, pear, peach elements. New: baked bodies.

#### Sushi or gimbap roll (sushi-roll) H6, starter, main, snack

- **Reads as:** A cylinder cut in rounds: dark nori ring, rice, and the centre filling visible in each cut.
- **Modelled:** Cut roll rounds, whole roll, nigiri pair.
- **Slots:** filling <- salmon | avocado | eggs | steak | chicken | pepper | spinach | mushroom | cabbage | onion | romaine; rice (required) <- rice.
- **Qualifies:** rice plus one filling. Tables: 42 (4.4%).
- **Missing slot:** Two fillings: stacked in the round.
- **Variants:** v01 six rounds, v02 whole plus rounds, v03 nigiri pair, v04 gimbap spiral.
- **Size:** each round 3.5 x 3.
- **Reuses coded parts:** rice, salmon, avocado, egg slices. New: roll rounds.

#### Dumplings (dumplings) H6, starter, main, snack

- **Reads as:** Half-moon pleated dumplings with a seared base, a few cut open to show the filling.
- **Modelled:** Gyoza row, round steamed dumpling, bao-style.
- **Slots:** filling <- steak | chicken | salmon | mushroom | cabbage | spinach | onion | cheese | garlic; sauce <- tint only (dipping pool).
- **Qualifies:** one carrier (butter, milk, eggs or baguette) plus one filling. Tables: 129 (13.4%).
- **Missing slot:** No filling named: not a dumpling, next hero.
- **Variants:** v01 gyoza row, v02 steamed round, v03 open one showing filling, v04 bao.
- **Size:** each 6 x 3 x 3.
- **Reuses coded parts:** sauce pool, microherb. New: pleated body.

#### Quiche or pie slice (quiche-pie) H6, main, starter, snack, dessert

- **Reads as:** A slice with a fluted crust edge and a layered filling cut face; sweet: fruit visible under a lattice or a crumb top.
- **Modelled:** Savoury slice, apple-pie-style fruit slice with lattice, custard slice.
- **Slots:** filling <- cheese | mushroom | spinach | broccoli | onion | tomato | pepper | potato | steak | chicken | salmon; custard <- eggs | milk; fruit <- any fruit; crust <- butter (tint only).
- **Qualifies:** eggs, milk or butter plus one filling or fruit. Tables: 148 (15%).
- **Missing slot:** No custard: baked crumble slice.
- **Variants:** v01 quiche, v02 lattice pie, v03 crumble pie, v04 custard slice.
- **Size:** slice 11 x 8 x 4.
- **Reuses coded parts:** tart shell edge, fruit elements, cheese melt. New: slice bodies.

#### Ramen or noodle bowl (ramen) H7, main, starter

- **Reads as:** Deep bowl, a nest of noodles under a clear broth, a halved egg, scallion rings, toppings fanned on top.
- **Modelled:** Noodle nest, broth surface, deep bowl, toppings ring.
- **Slots:** noodles (required) <- eggs | rice; egg <- eggs (halved); protein <- steak | chicken | salmon; veg <- mushroom | cabbage | spinach | onion | broccoli | tomato | pepper | garlic.
- **Qualifies:** noodle carrier (eggs or rice) plus one protein or vegetable. Tables: 82 (8.5%).
- **Missing slot:** No protein: vegetable fan on top.
- **Variants:** v01 straight, v02 nest, v03 tonkotsu cloudy, v04 dry noodles.
- **Size:** bowl 22 across x 9.
- **Reuses coded parts:** soup-bowl, egg, mushroom slices. New: noodles.

#### Grain bowl (grain-bowl) H7, main

- **Reads as:** A bowl with rice and toppings fanned in segments, each piece readable, a runny egg on top.
- **Modelled:** Round bowl with segment layout, poke style, bibimbap style.
- **Slots:** base <- rice; protein <- steak | chicken | salmon; veg segments x 4 <- avocado | spinach | cabbage | tomato | pepper | mushroom | onion | broccoli | potato; egg <- eggs; fruit <- any fruit (poke).
- **Qualifies:** rice plus one other. Tables: 82 (8.5%).
- **Missing slot:** Empty segment: wider neighbours.
- **Variants:** v01 segments, v02 poke, v03 bibimbap, v04 sizzling pot.
- **Size:** bowl 22 across x 8.
- **Reuses coded parts:** rice-bowl. New: segment layout.

#### Soup with bread (soup-bread) H7, starter

- **Reads as:** A bowl of soup with a swirl of cream and herb oil, with a bread slice or a toast soldier on the side plate.
- **Modelled:** Bowl with a swirl, bread slice, bread bowl.
- **Slots:** soup base (required) <- tomato | potato | pepper | broccoli | mushroom | onion | spinach | cabbage | avocado; garnish <- cheese | butter | garlic | milk (tints and dollops); side <- baguette (a real slice); protein <- chicken (shredded).
- **Qualifies:** one soup base vegetable. Tables: 578 (60%) so ranked below specific heroes.
- **Missing slot:** No baguette: no side bread.
- **Variants:** v01 bowl, v02 mug with bread, v03 bread bowl, v04 wide bowl.
- **Size:** bowl 20 across x 7.
- **Reuses coded parts:** soup-bowl, cream swirl, toast(). New: bread slices.

#### Pizza slice or flatbread (pizza) H8, main, snack

- **Reads as:** A round with a puffed charred crust ring and a wedge pulled away with cheese strings; tomato-red base, toppings on it.
- **Modelled:** Whole round, a cut wedge pulled away, flatbread oval.
- **Slots:** cheese <- cheese (melt and string); sauce <- tomato (spread); toppings <- mushroom | pepper | onion | spinach | avocado | steak | chicken | salmon | eggs.
- **Qualifies:** cheese or tomato plus 1 more. Tables: 4 strict / 152 with carrier crust.
- **Missing slot:** No cheese: tomato base with toppings.
- **Variants:** v01 round with wedge, v02 oval flatbread, v03 square, v04 slice on a board.
- **Size:** round 24 across x 2.
- **Reuses coded parts:** cheese melt, tomato, mushroom slices. New: crust and base.

#### Wrap (wrap) H8, main, snack

- **Reads as:** A rolled tortilla cut in half on a slant, a spiral of filling visible, a skewer pick through.
- **Modelled:** Rolled wrap, cut halves with spiral cross-section.
- **Slots:** protein <- steak | chicken | salmon | eggs; veg <- tomato | pepper | onion | avocado | spinach | romaine | cabbage; cheese <- cheese; rice <- rice.
- **Qualifies:** at least 2 fillings. Tables: 9 strict / 288 with carrier tortilla.
- **Missing slot:** Fewer fillings: thicker band.
- **Variants:** v01 halves, v02 stacked halves, v03 whole, v04 three pinwheels.
- **Size:** half 10 x 5 x 5.
- **Reuses coded parts:** tomato, leaf, cheese. New: spiral cut.

#### Kebab skewer plate (kebab) H8, main, snack, starter

- **Reads as:** Two or three skewers fanned across a plate, alternating chunks with charred tips, a leaf and a sauce dip.
- **Modelled:** Fanned skewers, plate stack, single platter.
- **Slots:** chunks x 6 <- steak | chicken | salmon | pepper | onion | tomato | mushroom | broccoli | potato | apple | peach | watermelon | cheese; side <- rice | leaf; dip <- tint.
- **Qualifies:** at least 2 chunk ingredients. Tables: 265 (27.5%).
- **Missing slot:** One ingredient: all-one skewers, never filler.
- **Variants:** v01 fan of 3, v02 pair, v03 single long, v04 with rice.
- **Size:** skewer 20 long, fan 22 x 14.
- **Reuses coded parts:** existing skewer-platter (R13). New: chunk meshes with char tips.

#### Salad bowl (salad-bowl) H9, starter, main

- **Reads as:** A wide bowl heaped with torn leaves, visible whole pieces of each ingredient on top, a bright dressing sheen.
- **Modelled:** Heaped bowl, shallow bowl, tossed salad mound, wedge salad.
- **Slots:** leaf base <- spinach | romaine | cabbage; pieces x 4 <- tomato | avocado | pepper | onion | mushroom | cheese | any fruit; protein <- steak | chicken | salmon | eggs; crunch <- baguette (croutons).
- **Qualifies:** one leaf plus 1 more, or 3 produce. Tables: 360 (37%).
- **Missing slot:** No leaf: chopped salad of the pieces.
- **Variants:** v01 heaped, v02 shallow, v03 wedge, v04 Caesar style.
- **Size:** bowl 24 across x 9.
- **Reuses coded parts:** leaf-salad layout, all cut elements, croutons. New: bowl mound.

#### Folded omelette with its filling (omelette) H9, main, snack, starter

- **Reads as:** A golden folded half-moon with a section opened to show a filling spilling out, herbs on top.
- **Modelled:** Folded half-moon, rolled omelette, open-faced frittata.
- **Slots:** filling <- cheese | mushroom | spinach | tomato | pepper | onion | broccoli | potato | steak | chicken | salmon | avocado; sauce <- tint only.
- **Qualifies:** eggs. Tables: 74 (7.7%).
- **Missing slot:** No filling: plain golden fold with herbs.
- **Variants:** v01 folded open, v02 rolled, v03 frittata slice, v04 Spanish potato.
- **Size:** folded 18 x 10 x 4.
- **Reuses coded parts:** omelette-plate. New: filling reveal.

#### Shakshuka pan (shakshuka) H9, main, snack

- **Reads as:** A cast-iron pan of red sauce with round egg whites settled in wells and runny yolks, chunks of pepper and onion.
- **Modelled:** Pan with handle, sauce pool with wells, egg whites with yolks.
- **Slots:** egg (required) <- eggs; sauce (required) <- tomato; veg <- pepper | onion | spinach | mushroom | garlic | potato; cheese <- cheese (crumble).
- **Qualifies:** eggs plus tomato. Tables: 3 (0.3%) but a named world dish exists (Shakshouka).
- **Missing slot:** No pepper or onion: plain tomato sauce.
- **Variants:** v01 four eggs, v02 two eggs, v03 with feta crumble, v04 single skillet.
- **Size:** pan 24 across x 5.
- **Reuses coded parts:** skillet-bake, world dish Shakshouka. New: pan wells.

#### Loaded baked potato (loaded-potato) H10, main, snack, starter

- **Reads as:** A split baked potato with a fluffy crumb, steam, and toppings heaped in the split.
- **Modelled:** Split whole potato, halves, skin shells.
- **Slots:** potato (required) <- potato; melt <- butter | cheese; toppings <- broccoli | onion | mushroom | spinach | tomato | avocado | eggs | steak | chicken | salmon.
- **Qualifies:** potato plus one topping. Tables: 45 (4.7%).
- **Missing slot:** Plain split potato with butter if the table brings butter, else an empty split.
- **Variants:** v01 whole split, v02 halves, v03 skins, v04 twice-baked.
- **Size:** 13 x 8 x 6.
- **Reuses coded parts:** potato elements, cheese melt. New: split baked body.

#### Caprese or tomato stack (caprese-stack) H10, starter, snack

- **Reads as:** Tomato wheels alternating with cheese slices in a tower or a fanned row, dressing drizzle.
- **Modelled:** Stack, row, fan.
- **Slots:** tomato (required) <- tomato; cheese <- cheese | avocado; leaf <- spinach | romaine; garlic <- tint.
- **Qualifies:** tomato plus cheese or avocado. Tables: 14 (1.5%).
- **Missing slot:** No cheese: tomato and avocado, else plain.
- **Variants:** v01 row, v02 tower, v03 fan, v04 halves.
- **Size:** row 20 x 5.
- **Reuses coded parts:** tomato wheel, cheese slice. New: stack layout.

#### Fruit and cheese board (fruit-cheese-board) H10, snack, starter

- **Reads as:** A wooden board of cheese wedges with grapes, fruit slices and crackers.
- **Modelled:** Board, cheese wedge set, cracker fan.
- **Slots:** cheese (required) <- cheese; fruit <- grapes | apple | pear | peach | strawberry | blueberries | orange | watermelon; bread <- baguette (slices); nuts none.
- **Qualifies:** cheese plus 1 fruit. Tables: 36 (3.7%).
- **Missing slot:** No fruit: cheese only.
- **Variants:** v01 round, v02 long board, v03 slate, v04 two cheeses.
- **Size:** board 28 x 16.
- **Reuses coded parts:** toast-board layout, fruit elements. New: board and wedges (not cartoon holed wedges).

#### Muffin or cupcake (muffin) H10, snack, dessert

- **Reads as:** A paper case with a domed, cracked top and fruit visible on the surface, one cut open showing crumb with berries.
- **Modelled:** Muffin in case, split, cupcake with frosting swirl.
- **Slots:** fruit <- blueberries | strawberry | apple | peach | pear | orange | lemon | lime | grapes; frosting <- milk | butter (tint plus swirl); eggs <- tint.
- **Qualifies:** butter, milk or eggs plus one fruit. Tables: 103 (10.7%).
- **Missing slot:** No fruit: plain muffin.
- **Variants:** v01 whole, v02 split, v03 cupcake, v04 mini x 3.
- **Size:** 7 across x 6 high.
- **Reuses coded parts:** whipped cream, berries. New: case and dome.

### 0.5 How heroes get picked (for the picker work)

- Add one LayoutId per hero ('hero-burger' and so on) in layouts.ts, with courses and packing 'platform'. A new file src/dishes/compose/heroes.ts holds each hero: its slots, qualifies(ids, course, taste), a score and a title builder that names every table ingredient.
- layoutCandidates() puts the qualifying heroes in front, ranked by specificity then by slots filled, with a tie-break from the hashed table (never the seed or the press). pickArchetype keeps its bands: Wild under 30 takes the first hero; 30 to 69 takes one of the first two; 70 and up never takes index 0 (the classic) and draws among the rest, where each qualifying hero counts double, so the fine-dining plates still appear at Wild 100. A second Cook press at Classic steps to the next candidate, as today.
- A real world dish (pickWorldDish) keeps its name and still wins first; when its layout maps to a hero (Shakshouka, Croque Monsieur, Quiche Lorraine, Banh Mi, Okonomiyaki) it renders in that hero's shell.
- Heroes load only when the assets flag is on (foodAssetsOn()). Flag off: layoutCandidates is unchanged, so every current test number stays identical and parity.json still passes. Flag on: a separate hero.qa test runs the same variety and construction sweeps.
- Determinism: same link, same dish. Hero choice and variant use hashText of the sorted table, course and taste plus seededRandom with a fixed number of draws; ties sort by id; nothing reads Map order or the clock.
- Expected test effects with the flag on: variety.qa titles go up (titles name the ingredients: "Apple croissant", "Pear croissant"), the circular-plate share falls, no single hero should pass about 30% of a course (traybake and soup are ranked last, so they do not take it). construction.qa needs hero constructions registered as built (the HOLDING and PLATFORM_KINDS lists in construction.ts, which change; the thresholds do not). budget.qa and size.qa limits stay: a hero merges meshes by role to stay within 20 meshes, 20 materials and 9 programs. Rule: do not lower thresholds. If a limit blocks the heroes, stop and report so the user decides.


### 0.6 More hero dishes (H11 to H43, 98 more)

These add to the 31 above, for a total of 129 heroes. Same design, same slot rules (0.1) and picker (0.5). Each is recognisable from shape and texture at plate scale and built from pantry ingredients plus carrier shells (HERO_CARRIER_SHELLS is on). Groups are ordered by coverage times recognisability, so the first groups matter most. Counts are the number of the 965 variety tables that qualify (any course). Skipped as duplicates of the first 31: ramen, gyoza (dumplings), sushi, burrito, taco, pizza, pancake stack, waffle, croissant, cake slice. Where the picker finds several qualifying heroes it ranks by specificity: heroes that need two named star ingredients (steak frites, fish and chips, carbonara, lasagne, poutine, arancini, scotch egg) come before single-ingredient heroes (roast chicken, garlic bread, ice lolly, fruit tart), and within a tie, group order wins. Ties then sort by id.

#### Groups

| Group | Dishes (qualifying tables) |
|---|---|
| H11 | Ice lolly (599), Sorbet coupe (599), Tempura plate (409) |
| H12 | Bao buns (280), Churros with dip (223), Smoothie or acai bowl (192) |
| H13 | Fruit platter (163), Soft pretzel (159), Cinnamon roll (158) |
| H14 | Hot dog (151), Fruit loaf slices (103), Macarons (103) |
| H15 | Avocado toast (97), Club sandwich (94), Ribs (86) |
| H16 | Spring rolls (86), Tiramisu (84), Fries in a cone (82) |
| H17 | Gelato cone (82), Milkshake (82), Watermelon wedge plate (82) |
| H18 | Baklava (81), Bruschetta (81), Nachos (80) |
| H19 | Onion ring tower (80), Sashimi platter (80), Falafel plate (105) |
| H20 | Eclair (75), Deviled eggs (74), Soft-boiled egg and soldiers (74) |
| H21 | Mushroom on toast (73), Ravioli (94), Chicken wings (69) |
| H22 | Roast chicken plate (69), Crêpes (68), Donut (68) |
| H23 | Scone with jam and cream (68), Fruit pie à la mode (63), Charred broccoli plate (76) |
| H24 | Toffee apple (74), Bento box (53), Quesadilla (49) |
| H25 | French toast (44), Shawarma plate (58), Coleslaw bowl (86) |
| H26 | Fried rice (55), Mochi (40), Pavlova (37) |
| H27 | Cheesecake jar (36), Curry with rice (36), Croque monsieur (35) |
| H28 | Katsu with rice (35), Cheese fondue (34), Enchiladas (32) |
| H29 | Yoghurt and granola bowl (32), Guacamole and chips (32), Samosas (30) |
| H30 | Onigiri (39), Salmon with roast veg (39), Calzone (29) |
| H31 | Full breakfast plate (28), Bagel with lox (26), Pad thai (25) |
| H32 | Fish tacos (24), Panna cotta (32), Fruit crumble (22) |
| H33 | Gnocchi (26), Pierogi (25), Baked eggs in ramekin (18) |
| H34 | Garlic bread (16), Cabbage rolls (21), Chicken pot pie (15) |
| H35 | Chili bowl (19), Lemon meringue pie (14), Sizzling fajitas (13) |
| H36 | Ratatouille tian (13), Biryani (14), Chicken and waffles (12) |
| H37 | Meatballs in tomato sauce (8), Lasagne slice (7), Paella pan (6) |
| H38 | Poutine (6), Scotch egg (6), Rice pudding (7) |
| H39 | Fish and chips (5), Mac and cheese (5), Poke bowl (5) |
| H40 | Spinach and cheese pie slice (5), Steak and eggs (6), Arancini (4) |
| H41 | Crème brûlée (4), Dosa with filling (4), Rosti with fried egg (4) |
| H42 | Cottage pie (4), Steak frites (4), Carbonara (3) |
| H43 | Tomato eggs on toast (3), Bibimbap stone pot (1) |

#### By course

- **Starter:** Tempura plate, Bao buns, Fruit platter, Soft pretzel, Avocado toast, Spring rolls, Fries in a cone, Watermelon wedge plate, Bruschetta, Nachos, Onion ring tower, Sashimi platter, Falafel plate, Deviled eggs, Mushroom on toast, Ravioli, Chicken wings, Charred broccoli plate, Quesadilla, Coleslaw bowl, Cheese fondue, Guacamole and chips, Samosas, Onigiri, Bagel with lox, Gnocchi, Pierogi, Baked eggs in ramekin, Garlic bread, Cabbage rolls, Chili bowl, Ratatouille tian, Scotch egg, Poke bowl, Spinach and cheese pie slice, Arancini.
- **Main:** Tempura plate, Bao buns, Hot dog, Avocado toast, Club sandwich, Ribs, Nachos, Sashimi platter, Falafel plate, Soft-boiled egg and soldiers, Ravioli, Chicken wings, Roast chicken plate, Charred broccoli plate, Bento box, Quesadilla, Shawarma plate, Fried rice, Curry with rice, Croque monsieur, Katsu with rice, Cheese fondue, Enchiladas, Onigiri, Salmon with roast veg, Calzone, Full breakfast plate, Pad thai, Fish tacos, Gnocchi, Pierogi, Baked eggs in ramekin, Cabbage rolls, Chicken pot pie, Chili bowl, Sizzling fajitas, Ratatouille tian, Biryani, Chicken and waffles, Meatballs in tomato sauce, Lasagne slice, Paella pan, Poutine, Fish and chips, Mac and cheese, Poke bowl, Spinach and cheese pie slice, Steak and eggs, Dosa with filling, Rosti with fried egg, Cottage pie, Steak frites, Carbonara, Tomato eggs on toast, Bibimbap stone pot.
- **Snack:** Ice lolly, Tempura plate, Bao buns, Churros with dip, Smoothie or acai bowl, Fruit platter, Soft pretzel, Cinnamon roll, Hot dog, Fruit loaf slices, Macarons, Avocado toast, Club sandwich, Spring rolls, Fries in a cone, Gelato cone, Milkshake, Watermelon wedge plate, Bruschetta, Nachos, Onion ring tower, Falafel plate, Eclair, Deviled eggs, Soft-boiled egg and soldiers, Mushroom on toast, Chicken wings, Crêpes, Donut, Scone with jam and cream, Toffee apple, Bento box, Quesadilla, French toast, Shawarma plate, Coleslaw bowl, Fried rice, Mochi, Cheesecake jar, Croque monsieur, Cheese fondue, Yoghurt and granola bowl, Guacamole and chips, Samosas, Onigiri, Calzone, Full breakfast plate, Bagel with lox, Fish tacos, Baked eggs in ramekin, Garlic bread, Chicken and waffles, Poutine, Scotch egg, Mac and cheese, Steak and eggs, Arancini, Dosa with filling, Rosti with fried egg, Tomato eggs on toast.
- **Dessert:** Ice lolly, Sorbet coupe, Churros with dip, Smoothie or acai bowl, Fruit platter, Cinnamon roll, Fruit loaf slices, Macarons, Tiramisu, Gelato cone, Milkshake, Watermelon wedge plate, Baklava, Eclair, Crêpes, Donut, Scone with jam and cream, Fruit pie à la mode, Toffee apple, French toast, Mochi, Pavlova, Cheesecake jar, Yoghurt and granola bowl, Panna cotta, Fruit crumble, Lemon meringue pie, Rice pudding, Crème brûlée.

#### Entries

##### Ice lolly (ice-lolly) H11, dessert, snack
- **Reads as:** A coloured popsicle on a stick with fruit pieces visible, a melting drip.
- **Modelled:** Lolly, bitten, tray.
- **Slots:** lolly (required) <- any fruit (colour plus pieces); cream <- milk.
- **Qualifies:** a fruit. Tables: 599.
- **Missing slot:** No cream: clear.
- **Variants:** v01 single, v02 trio, v03 bitten, v04 fan.
- **Size:** each 4 x 12.
- **Reuses:** fruit pieces

##### Sorbet coupe (sorbet-coupe) H11, dessert
- **Reads as:** A coupe glass with scoops in the fruit colour, a fruit slice on the rim and a mint-like leaf.
- **Modelled:** Coupe, scoops.
- **Slots:** scoop (required) <- any fruit (colour); garnish <- fruit slice; cream <- milk.
- **Qualifies:** a fruit. Tables: 599.
- **Missing slot:** No cream: clean.
- **Variants:** v01 coupe, v02 trio, v03 bowl, v04 cone.
- **Size:** coupe 10 x 10.
- **Reuses:** scoop-set, fruit

##### Tempura plate (tempura) H11, starter, main, snack
- **Reads as:** Puffy lacy golden battered pieces on a paper-lined tray, a dipping sauce.
- **Modelled:** Battered pieces, paper tray.
- **Slots:** pieces x 5 <- broccoli | pepper | potato | mushroom | salmon | onion; dip <- tint; lemon <- lemon | lime.
- **Qualifies:** one tempura ingredient. Tables: 409.
- **Missing slot:** Single: all one kind.
- **Variants:** v01 tray, v02 stack, v03 cut open, v04 bowl.
- **Size:** tray 22 cm.
- **Reuses:** broccoli, pepper strips, dip

##### Bao buns (bao) H12, starter, snack, main
- **Reads as:** Soft white folded pillows, a pair open to show a filling, lined in a bamboo steamer.
- **Modelled:** Folded bun, open bun, steamer.
- **Slots:** filling (required) <- steak | chicken | salmon | mushroom; pickle <- cabbage | onion | pepper | avocado; sauce <- tint.
- **Qualifies:** a filling ingredient. Tables: 280.
- **Missing slot:** No pickle: filling only.
- **Variants:** v01 pair, v02 steamer, v03 open, v04 stack.
- **Size:** each 8 x 5 x 4.
- **Reuses:** steamer, onion rings, leaf

##### Churros with dip (churros) H12, snack, dessert
- **Reads as:** Ridged golden sticks dusted with sugar in a cone or on a plate with a dipping cup.
- **Modelled:** Churros, ridge map, dip cup.
- **Slots:** churros (carrier); dip <- milk | butter | strawberry | blueberries | orange (tint); fruit <- any fruit.
- **Qualifies:** butter, eggs or milk. Tables: 223.
- **Missing slot:** No dip: sugar.
- **Variants:** v01 plate, v02 cone, v03 bundle, v04 dip.
- **Size:** each 14 x 2 x 2.
- **Reuses:** sauce pool, fruit

##### Smoothie or acai bowl (smoothie-bowl) H12, snack, dessert
- **Reads as:** A thick purple or pink puree in a bowl with neat rows of fruit slices, berries and a crunch line.
- **Modelled:** Bowl, puree surface, row layout.
- **Slots:** base (required) <- blueberries | strawberry | peach | watermelon | orange (tint plus pieces); rows <- any fruit; milk <- milk (swirl).
- **Qualifies:** two fruits, or fruit plus milk. Tables: 192.
- **Missing slot:** One fruit: single row.
- **Variants:** v01 rows, v02 spiral, v03 coconut-half bowl, v04 jar.
- **Size:** bowl 18 cm.
- **Reuses:** berries, fruit slices

##### Fruit platter (fruit-platter) H13, starter, snack, dessert
- **Reads as:** A big platter of fruit arranged in clear sections: slices, fans, whole berries, wedges and a rind boat.
- **Modelled:** Platter and section layout.
- **Slots:** sections <- apple | pear | peach | strawberry | blueberries | grapes | orange | lemon | lime | watermelon; dip <- milk | cheese (tint).
- **Qualifies:** 2 or more fruits. Tables: 163.
- **Missing slot:** Fewer: wider sections.
- **Variants:** v01 round, v02 long, v03 board, v04 bowl.
- **Size:** platter 30 cm.
- **Reuses:** fruit elements, fans

##### Soft pretzel (pretzel) H13, snack, starter
- **Reads as:** A knotted glossy mahogany pretzel with salt crystals, a cheese dip beside.
- **Modelled:** Knot pretzel, bites, dip cup.
- **Slots:** pretzel (carrier); dip <- cheese | butter | milk; side <- onion | pepper.
- **Qualifies:** cheese or butter. Tables: 159.
- **Missing slot:** No dip: plain.
- **Variants:** v01 whole, v02 bites, v03 stick, v04 cut.
- **Size:** pretzel 16 x 14 x 3.
- **Reuses:** cheese melt

##### Cinnamon roll (cinnamon-roll) H13, snack, dessert
- **Reads as:** A spiral swirl with a glossy white icing drizzle, a section cut showing the spiral.
- **Modelled:** Spiral roll, icing.
- **Slots:** roll (carrier) <- butter | milk; icing <- milk | butter (tint); fruit <- apple | pear | peach | orange.
- **Qualifies:** butter or milk. Tables: 158.
- **Missing slot:** No fruit: plain.
- **Variants:** v01 single, v02 pan of 4, v03 cut, v04 mini three.
- **Size:** roll 10 x 10 x 5.
- **Reuses:** pancake map, icing drizzle

##### Hot dog (hot-dog) H14, snack, main
- **Reads as:** A long sausage in a split bun, mustard zigzag, toppings on top.
- **Modelled:** Bun with sausage, split lengthways, paper tray.
- **Slots:** sausage (required) <- steak | chicken; topping <- onion | tomato | cheese | pepper | cabbage | avocado; sauce <- tint (mustard, ketchup zigzag).
- **Qualifies:** steak or chicken. Tables: 151.
- **Missing slot:** No topping: bun and sausage with sauce.
- **Variants:** v01 single, v02 pair, v03 cut in half, v04 in a tray.
- **Size:** 18 x 5 x 5.
- **Reuses:** onion, tomato, cheese

##### Fruit loaf slices (fruit-loaf) H14, snack, dessert
- **Reads as:** A loaf with a split cracked top and 2 thick slices showing fruit pieces in the crumb, butter pat.
- **Modelled:** Loaf with slices.
- **Slots:** fruit (required) <- apple | pear | peach | blueberries | strawberry | orange | lemon | lime | grapes; butter <- butter pat; glaze <- milk.
- **Qualifies:** carrier plus a fruit. Tables: 103.
- **Missing slot:** No butter: plain.
- **Variants:** v01 loaf and slices, v02 sliced stack, v03 mini, v04 plate.
- **Size:** loaf 18 x 9 x 8.
- **Reuses:** fruit pieces, butter

##### Macarons (macarons) H14, dessert, snack
- **Reads as:** Round domed shells with ruffled feet, stacked and fanned in fruit colours, one split to show filling.
- **Modelled:** Macaron set, split.
- **Slots:** shell colour <- fruit (tint); filling <- milk | butter (cream); fruit <- any fruit (beside).
- **Qualifies:** a fruit plus milk, butter or eggs. Tables: 103.
- **Missing slot:** No fruit: pastel plain.
- **Variants:** v01 stack, v02 row, v03 split, v04 tower.
- **Size:** each 4 x 4 x 2.
- **Reuses:** cream, fruit

##### Avocado toast (avocado-toast) H15, snack, starter, main
- **Reads as:** A thick toast piled with smashed or fanned avocado, a poached egg, chilli flecks.
- **Modelled:** Toast, fan, smash.
- **Slots:** avocado (required) <- avocado; egg <- eggs; topping <- tomato | cheese | onion | pepper | salmon | mushroom; seeds <- tint.
- **Qualifies:** avocado. Tables: 97.
- **Missing slot:** No topping: plain avocado.
- **Variants:** v01 fan, v02 smash, v03 pair, v04 egg on top.
- **Size:** toast 11 x 9 x 5.
- **Reuses:** avocado slice, egg, toast

##### Club sandwich (club-sandwich) H15, main, snack
- **Reads as:** Triple-decker cut in quarters, pierced by picks, layers visible on the cut side.
- **Modelled:** Quarter stack, picks.
- **Slots:** layers <- chicken | steak | salmon | eggs | tomato | avocado | cheese | romaine | spinach | cabbage; side <- potato (fries).
- **Qualifies:** one protein plus one layer. Tables: 94.
- **Missing slot:** Fewer layers: double decker.
- **Variants:** v01 quarters, v02 halves, v03 open, v04 with fries.
- **Size:** each 10 x 10 x 6.
- **Reuses:** toast, tomato wheel, leaf, cheese slice

##### Ribs (ribs) H15, main
- **Reads as:** A glossy rack of ribs with a dark glaze, bones showing at the ends, cut into 3 or 4.
- **Modelled:** Rib rack, cut bone sections, glaze mesh.
- **Slots:** ribs (required) <- steak; side <- potato | cabbage | onion | pepper | tomato; sauce <- tint (BBQ).
- **Qualifies:** steak. Tables: 86.
- **Missing slot:** No side: ribs alone.
- **Variants:** v01 rack, v02 cut stack, v03 half rack, v04 rack on a board.
- **Size:** rack 24 x 9 x 5.
- **Reuses:** glaze, fries, cabbage

##### Spring rolls (spring-rolls) H16, starter, snack
- **Reads as:** Golden crisp cylinders, one cut diagonally showing the filling, a dipping sauce.
- **Modelled:** Rolls, cut diagonal roll.
- **Slots:** filling <- cabbage | mushroom | onion | pepper | chicken | steak | broccoli; dip <- tint; lime <- lime | lemon.
- **Qualifies:** cabbage plus one more. Tables: 86.
- **Missing slot:** No dip: plain.
- **Variants:** v01 trio, v02 stack, v03 cut, v04 fan.
- **Size:** each 12 x 3 x 3.
- **Reuses:** sauce pool, mushroom slices

##### Tiramisu (tiramisu) H16, dessert
- **Reads as:** A square cut showing layered sponge and cream with a dusted top, a berry on top.
- **Modelled:** Square slice, dust map.
- **Slots:** cream (required) <- cheese | milk | eggs; sponge (carrier) <- baguette; fruit <- strawberry | blueberries | peach | pear | apple.
- **Qualifies:** cheese, or milk plus eggs. Tables: 84.
- **Missing slot:** No fruit: dust only.
- **Variants:** v01 slice, v02 glass, v03 square cut, v04 two.
- **Size:** slice 9 x 7 x 6.
- **Reuses:** whipped cream, fruit

##### Fries in a cone (fries-cone) H16, snack, starter
- **Reads as:** A paper cone of golden fries standing upright with dip cups beside.
- **Modelled:** Cone, fries.
- **Slots:** fries (required) <- potato; dip <- tomato | cheese | milk | garlic (tint); topping <- cheese | onion.
- **Qualifies:** potato. Tables: 82.
- **Missing slot:** Plain with salt.
- **Variants:** v01 cone, v02 basket, v03 wedges, v04 two.
- **Size:** cone 8 x 16.
- **Reuses:** fries

##### Gelato cone (gelato-cone) H17, dessert, snack
- **Reads as:** A waffle cone with a swirl of two scoops, one bitten, fruit on the side.
- **Modelled:** Cone, scoops.
- **Slots:** scoop (required) <- milk; fruit <- any fruit; sauce <- tint.
- **Qualifies:** milk. Tables: 82.
- **Missing slot:** No fruit: cone alone.
- **Variants:** v01 single, v02 double, v03 cup, v04 bitten.
- **Size:** cone 6 x 16.
- **Reuses:** scoop-set, fruit

##### Milkshake (milkshake) H17, snack, dessert
- **Reads as:** A tall glass with a whipped cream crown, a drizzle, a fruit on the rim and a straw.
- **Modelled:** Tall glass, straw, cream crown.
- **Slots:** shake (required) <- milk; fruit <- any fruit (rim slice, whole berry); cream <- milk (crown); butter <- caramel tint.
- **Qualifies:** milk. Tables: 82.
- **Missing slot:** No fruit: cream crown.
- **Variants:** v01 tall, v02 mason jar, v03 pair, v04 with cookie.
- **Size:** glass 7 x 18.
- **Reuses:** glass-drink, whipped cream, fruit

##### Watermelon wedge plate (watermelon-wedge) H17, starter, snack, dessert
- **Reads as:** A big red wedge with rind and black seeds, cubes beside, cheese crumble and leaves on top.
- **Modelled:** Wedge, cube pile.
- **Slots:** melon (required) <- watermelon; top <- cheese | lime | lemon | strawberry | tomato; leaf <- spinach | romaine.
- **Qualifies:** watermelon. Tables: 82.
- **Missing slot:** Alone: wedge and cubes.
- **Variants:** v01 wedge, v02 cubes, v03 slab, v04 skewers.
- **Size:** wedge 16 x 8 x 6.
- **Reuses:** watermelon cube, leaf

##### Baklava (baklava) H18, dessert
- **Reads as:** A diamond of thin crisp layers with a glossy honey top and chopped green topping, layers visible on the side.
- **Modelled:** Layered diamond, honey mesh.
- **Slots:** layers <- butter (carrier); honey <- tint; fruit <- apple | pear | peach | grapes | orange.
- **Qualifies:** butter. Tables: 81.
- **Missing slot:** No fruit: honey only.
- **Variants:** v01 diamonds, v02 stack, v03 tray, v04 single.
- **Size:** each 6 x 5 x 4.
- **Reuses:** honey glaze

##### Bruschetta (bruschetta) H18, starter, snack
- **Reads as:** Grilled bread slices piled with chopped tomato, glossy oil and torn leaves.
- **Modelled:** Bread slices, topping heap.
- **Slots:** topping (required) <- tomato; topping2 <- avocado | cheese | mushroom | onion | garlic | pepper; leaf <- spinach | romaine.
- **Qualifies:** tomato. Tables: 81.
- **Missing slot:** No second: tomato only.
- **Variants:** v01 trio, v02 five, v03 board, v04 one tall.
- **Size:** each 9 x 5 x 4.
- **Reuses:** toast(), tomato dice, leaf

##### Nachos (nachos) H18, snack, starter, main
- **Reads as:** A heap of triangular chips covered in melted cheese, with tomato, pepper and avocado dollops.
- **Modelled:** Chip heap, melt, topping slots.
- **Slots:** chips (shell) <- carrier; melt (required) <- cheese; toppings x 4 <- tomato | avocado | pepper | onion | steak | chicken | spinach.
- **Qualifies:** cheese. Tables: 80.
- **Missing slot:** No topping: melted cheese chips.
- **Variants:** v01 heap, v02 tray, v03 skillet, v04 one chip dipped.
- **Size:** heap 22 x 18 x 8.
- **Reuses:** cheese melt, avocado, tomato dice

##### Onion ring tower (onion-rings) H19, snack, starter
- **Reads as:** A stacked tower of golden battered rings on a pole, dip cup.
- **Modelled:** Ring tower, single ring.
- **Slots:** rings (required) <- onion; dip <- tomato | cheese | milk | garlic (tint).
- **Qualifies:** onion. Tables: 80.
- **Missing slot:** Plain.
- **Variants:** v01 tower, v02 basket, v03 plate, v04 pile.
- **Size:** tower 10 x 14.
- **Reuses:** onion rings

##### Sashimi platter (sashimi) H19, starter, main
- **Reads as:** A row of glossy orange slices fanned on crushed ice or leaf with a lemon.
- **Modelled:** Slice fan, leaf bed.
- **Slots:** fish (required) <- salmon; garnish <- lemon | lime | avocado | cabbage | onion; leaf <- romaine | spinach.
- **Qualifies:** salmon. Tables: 80.
- **Missing slot:** Plain with leaf.
- **Variants:** v01 fan, v02 row, v03 boat, v04 plate.
- **Size:** platter 24 cm.
- **Reuses:** salmon slice

##### Falafel plate (falafel) H19, main, starter, snack
- **Reads as:** Round golden-brown fritters, one broken to show a green interior, beside salad and a dip.
- **Modelled:** Falafel balls, broken ball, salad cluster.
- **Slots:** fritter (required) <- spinach | broccoli | onion | garlic; salad x 3 <- tomato | avocado | cabbage | romaine | pepper | onion; dip <- milk | avocado | cheese (tint).
- **Qualifies:** a green or onion fritter ingredient plus one salad item. Tables: 105.
- **Missing slot:** No salad: fritters and dip.
- **Variants:** v01 plate, v02 in a pita, v03 broken, v04 tray.
- **Size:** fritter 4 cm.
- **Reuses:** tomato, leaf, avocado

##### Eclair (eclair) H20, snack, dessert
- **Reads as:** A long glazed choux finger with a split showing cream, fruit slices on top.
- **Modelled:** Eclair, split view.
- **Slots:** cream <- milk | butter; glaze <- tint; fruit <- any fruit; custard <- eggs.
- **Qualifies:** milk or butter, plus eggs or a fruit. Tables: 75.
- **Missing slot:** No fruit: glaze only.
- **Variants:** v01 trio, v02 split, v03 tower, v04 single.
- **Size:** each 12 x 3 x 3.
- **Reuses:** cream rosette, fruit

##### Deviled eggs (deviled-eggs) H20, starter, snack
- **Reads as:** Halved boiled eggs with a piped yolk swirl, paprika dusting, in a tray.
- **Modelled:** Egg halves, piped yolk.
- **Slots:** egg (required) <- eggs; top <- tomato | avocado | cheese | onion | pepper (tiny dice).
- **Qualifies:** eggs. Tables: 74.
- **Missing slot:** Plain halves.
- **Variants:** v01 tray, v02 plate, v03 stack, v04 single.
- **Size:** each 5 x 3 x 3.
- **Reuses:** egg halves, dice, microherb

##### Soft-boiled egg and soldiers (soft-egg-soldiers) H20, snack, main
- **Reads as:** An egg in a cup, top cracked open with the yolk dripping, toast fingers beside.
- **Modelled:** Egg cup, cracked top, toast soldiers.
- **Slots:** egg (required) <- eggs; soldiers <- baguette | butter (tint); side <- spinach | avocado | tomato.
- **Qualifies:** eggs. Tables: 74.
- **Missing slot:** No side: cup and soldiers.
- **Variants:** v01 one, v02 pair, v03 open, v04 board.
- **Size:** cup 5 x 7.
- **Reuses:** toast, egg

##### Mushroom on toast (mushroom-toast) H21, starter, snack
- **Reads as:** Thick toast heaped with glossy sautéed mushroom slices, an egg or leaf on top.
- **Modelled:** Toast, mushroom heap.
- **Slots:** mushroom (required) <- mushroom; egg <- eggs; leaf <- spinach | romaine; cream <- milk | butter | cheese.
- **Qualifies:** mushroom. Tables: 73.
- **Missing slot:** Plain.
- **Variants:** v01 toast, v02 pair, v03 board, v04 open.
- **Size:** toast 11 x 9 x 5.
- **Reuses:** mushroom slices, toast

##### Ravioli (ravioli) H21, main, starter
- **Reads as:** Square or round pillows with crimped edges, one cut open showing the filling.
- **Modelled:** Pillow set, cut-open pillow.
- **Slots:** filling (required) <- cheese | mushroom | spinach | steak | chicken | salmon; sauce (required) <- tomato | butter | milk (cream) | garlic (tint).
- **Qualifies:** one filling plus one sauce ingredient. Tables: 94.
- **Missing slot:** No herb: plain.
- **Variants:** v01 plate of 6, v02 cut open, v03 tortellini, v04 in broth.
- **Size:** each 5 x 5 x 2.
- **Reuses:** sauce pool, spinach, cheese

##### Chicken wings (chicken-wings) H21, snack, starter, main
- **Reads as:** A pile of glossy sauced wings with a drumette bone end, a dip cup, celery-like leaf sticks.
- **Modelled:** Wing pile, single wing, dip cup, bucket.
- **Slots:** wings (required) <- chicken; sauce <- tint; leaf <- cabbage | romaine | spinach; dip <- cheese | tomato | milk (tint); lemon <- lemon | lime.
- **Qualifies:** chicken. Tables: 69.
- **Missing slot:** No leaf: wings and dip.
- **Variants:** v01 pile, v02 bucket, v03 on a board, v04 fan.
- **Size:** pile 16 x 14 x 7.
- **Reuses:** drumstick, leaf, dip

##### Roast chicken plate (roast-chicken) H22, main
- **Reads as:** A whole or halved golden roast chicken, glossy crisped skin, a drumstick leaning out.
- **Modelled:** Whole roast, half, leg and thigh pair, carved breast.
- **Slots:** chicken (required) <- chicken; veg x 3 <- potato | onion | tomato | pepper | broccoli | mushroom | garlic; fruit <- lemon | orange | apple | pear | peach; sauce <- tint (jus).
- **Qualifies:** chicken. Tables: 69.
- **Missing slot:** No veg: chicken on a bed of jus.
- **Variants:** v01 whole, v02 half, v03 leg pair, v04 carved.
- **Size:** whole 22 x 14 x 12.
- **Reuses:** drumstick, potato, lemon

##### Crêpes (crepes) H22, snack, dessert
- **Reads as:** Thin lace-edged crêpes folded in triangles and fanned, fruit and syrup.
- **Modelled:** Folded triangles, fan, rolled.
- **Slots:** fruit <- any fruit; batter <- milk | eggs; butter <- butter (pat).
- **Qualifies:** milk or eggs plus fruit. Tables: 68.
- **Missing slot:** No fruit: butter and sugar.
- **Variants:** v01 fan, v02 rolled, v03 stack, v04 suzette.
- **Size:** plate 26 cm.
- **Reuses:** pancake map, fruit, syrup

##### Donut (donut) H22, snack, dessert
- **Reads as:** A ring with a glossy coloured glaze and sprinkles, a bite taken, stack of three.
- **Modelled:** Ring donut, bitten, filled.
- **Slots:** glaze (required) <- strawberry | blueberries | lemon | lime | orange | peach (tint plus fruit on top); dough (carrier) <- milk | butter.
- **Qualifies:** milk or butter plus a fruit. Tables: 68.
- **Missing slot:** No fruit: sugar-dusted.
- **Variants:** v01 single, v02 stack, v03 bitten, v04 filled.
- **Size:** 11 x 11 x 3.5.
- **Reuses:** fruit slices, drizzle

##### Scone with jam and cream (scone) H23, snack, dessert
- **Reads as:** A split scone with a dollop of cream and glossy jam on each half, fruit on the side.
- **Modelled:** Scone halves, cream dollop.
- **Slots:** jam (required) <- strawberry | blueberries | peach | apple | pear | orange | lemon; cream <- milk | butter; fruit <- any fruit.
- **Qualifies:** butter or milk plus a fruit. Tables: 68.
- **Missing slot:** No cream: butter.
- **Variants:** v01 split, v02 pair, v03 stack, v04 stand.
- **Size:** scone 8 x 8 x 4.
- **Reuses:** cream, jam smear

##### Fruit pie à la mode (pie-slice) H23, dessert
- **Reads as:** A tall double-crust slice with fruit oozing from the cut, a ball of ice cream melting beside.
- **Modelled:** Tall slice, lattice, scoop.
- **Slots:** fruit (required) <- apple | pear | peach | blueberries | strawberry; scoop <- milk; butter <- butter (tint).
- **Qualifies:** a fruit plus butter, eggs or milk. Tables: 63.
- **Missing slot:** No milk: plain.
- **Variants:** v01 lattice, v02 crumble top, v03 two slices, v04 whole pie.
- **Size:** slice 12 x 9 x 6.
- **Reuses:** scoop-set, fruit

##### Charred broccoli plate (charred-broccoli) H23, starter, main
- **Reads as:** Whole florets with blackened tips, cheese melt, lemon.
- **Modelled:** Florets, char.
- **Slots:** broccoli (required) <- broccoli; melt <- cheese | butter; lemon <- lemon | lime; garlic <- tint.
- **Qualifies:** broccoli. Tables: 76.
- **Missing slot:** Plain.
- **Variants:** v01 plate, v02 skillet, v03 steaks, v04 bowl.
- **Size:** plate 22 cm.
- **Reuses:** broccoli floret

##### Toffee apple (toffee-apple) H24, dessert, snack
- **Reads as:** A whole apple on a stick glazed in a shiny hard shell, a bite with white flesh visible.
- **Modelled:** Apple on stick, bite.
- **Slots:** apple (required) <- apple; glaze <- butter | milk (tint); topping <- strawberry | blueberries.
- **Qualifies:** apple. Tables: 74.
- **Missing slot:** Plain glaze.
- **Variants:** v01 single, v02 pair, v03 bitten, v04 slices.
- **Size:** 8 x 14.
- **Reuses:** apple, glaze

##### Bento box (bento) H24, main, snack
- **Reads as:** A rectangular lacquer box divided into compartments: rice, protein, egg, vegetables, a fruit.
- **Modelled:** Box with dividers, compartment slots.
- **Slots:** rice <- rice; main <- chicken | steak | salmon; egg <- eggs; veg x 2 <- spinach | cabbage | broccoli | pepper | tomato | mushroom | onion | avocado; fruit <- any fruit.
- **Qualifies:** rice plus 2 others. Tables: 53.
- **Missing slot:** Fewer: bigger compartments.
- **Variants:** v01 two-by-two, v02 three, v03 round, v04 tiered.
- **Size:** box 20 x 14 x 5.
- **Reuses:** rice, egg, fruit, leaf

##### Quesadilla (quesadilla) H24, snack, main, starter
- **Reads as:** A folded toasted tortilla cut into triangles with melted cheese stretching out of the cut.
- **Modelled:** Folded half-moon, cut triangle fan.
- **Slots:** cheese (required) <- cheese; filling x 2 <- steak | chicken | mushroom | pepper | onion | tomato | spinach | avocado | eggs | broccoli; dip <- tint.
- **Qualifies:** cheese plus one filling. Tables: 49.
- **Missing slot:** No filling: plain cheese.
- **Variants:** v01 fan of 4, v02 whole half-moon, v03 stack, v04 open.
- **Size:** 20 x 10 x 3.
- **Reuses:** cheese melt, pepper, tomato

##### French toast (french-toast) H25, snack, dessert
- **Reads as:** Thick golden egg-soaked bread slices stacked at an angle, fruit and syrup on top.
- **Modelled:** Stack of slices, syrup drip.
- **Slots:** toast (carrier) <- baguette; egg <- eggs; fruit <- any fruit; butter <- butter; milk <- milk.
- **Qualifies:** eggs plus one more. Tables: 44.
- **Missing slot:** No fruit: butter and syrup.
- **Variants:** v01 stack, v02 shingled, v03 sticks, v04 stuffed.
- **Size:** stack 12 x 10 x 7.
- **Reuses:** pancake syrup, toast, fruit

##### Shawarma plate (shawarma) H25, main, snack
- **Reads as:** Shaved meat in a wrap or heaped on a plate with pickled-look slices and sauce drizzle.
- **Modelled:** Carved meat pile, wrap, plate layout.
- **Slots:** meat (required) <- chicken | steak; veg x 3 <- tomato | onion | cabbage | romaine | avocado | pepper | potato; sauce <- milk | cheese (tint).
- **Qualifies:** chicken or steak plus one veg. Tables: 58.
- **Missing slot:** No veg: meat and sauce.
- **Variants:** v01 plate, v02 wrap, v03 sandwich, v04 platter.
- **Size:** plate 24 cm.
- **Reuses:** sliced meat, tomato, onion, leaf

##### Coleslaw bowl (coleslaw) H25, starter, snack
- **Reads as:** A bowl of fine shreds in two colours with a creamy dressing.
- **Modelled:** Bowl, shreds.
- **Slots:** cabbage (required) <- cabbage; mix <- onion | pepper | apple | pear | tomato; dressing <- milk | cheese (tint).
- **Qualifies:** cabbage plus one. Tables: 86.
- **Missing slot:** Plain.
- **Variants:** v01 bowl, v02 cup, v03 side, v04 wide.
- **Size:** bowl 14 cm.
- **Reuses:** leaf, onion

##### Fried rice (fried-rice) H26, main, snack
- **Reads as:** A wok-bowl of golden rice flecked with egg, vegetable bits and a fried egg on top.
- **Modelled:** Rice mound with fleck map, wok or bowl.
- **Slots:** rice (required) <- rice; egg <- eggs; protein <- chicken | steak | salmon; veg <- pepper | onion | broccoli | cabbage | spinach | tomato | mushroom | garlic.
- **Qualifies:** rice plus one more. Tables: 55.
- **Missing slot:** Only rice: plain with herbs.
- **Variants:** v01 bowl, v02 wok, v03 dome, v04 pineapple-style half fruit.
- **Size:** bowl 18 cm.
- **Reuses:** rice bowl, fried egg

##### Mochi (mochi) H26, dessert, snack
- **Reads as:** Soft smooth white balls dusted with starch, one cut open to show a whole fruit or cream inside.
- **Modelled:** Ball set, cut-open ball.
- **Slots:** dough (required) <- rice; fruit (required) <- strawberry | blueberries | peach | grapes | apple | orange; cream <- milk.
- **Qualifies:** rice plus a fruit. Tables: 40.
- **Missing slot:** No cream: fruit only.
- **Variants:** v01 trio, v02 cut, v03 stack, v04 bowl.
- **Size:** each 5 x 5 x 4.
- **Reuses:** fruit, cream

##### Pavlova (pavlova) H26, dessert
- **Reads as:** A white crisp nest with a cream crown and fruit piled on top, drips of coulis.
- **Modelled:** Nest, cream, fruit crown.
- **Slots:** meringue (required) <- eggs; fruit (required) <- any fruit; cream <- milk; coulis <- strawberry | blueberries (tint).
- **Qualifies:** eggs plus a fruit. Tables: 37.
- **Missing slot:** No cream: fruit on meringue.
- **Variants:** v01 whole, v02 mini three, v03 slice, v04 roulade.
- **Size:** whole 18 x 8.
- **Reuses:** whipped cream, fruit, sauce

##### Cheesecake jar (cheesecake-jar) H27, dessert, snack
- **Reads as:** A small jar showing a crumb base, creamy cheese layer and fruit compote with a berry on top.
- **Modelled:** Jar (glass), layer fill.
- **Slots:** crumb <- baguette | butter; cream (required) <- cheese; fruit (required) <- any fruit.
- **Qualifies:** cheese plus fruit. Tables: 36.
- **Missing slot:** No crumb: two layers.
- **Variants:** v01 jar, v02 tumbler, v03 trio, v04 lid off.
- **Size:** jar 7 x 9.
- **Reuses:** layered glass fill, fruit

##### Curry with rice (curry-rice) H27, main
- **Reads as:** A bowl of glossy orange curry beside a mound of rice, chunky pieces visible.
- **Modelled:** Curry bowl, rice mound, split dish.
- **Slots:** curry pieces <- chicken | steak | salmon | potato | spinach | tomato | mushroom | broccoli | cheese (paneer-like cubes); rice (required) <- rice; cream <- milk (swirl).
- **Qualifies:** rice plus one piece ingredient. Tables: 36.
- **Missing slot:** No cream: no swirl.
- **Variants:** v01 split plate, v02 two bowls, v03 curry over rice, v04 thali.
- **Size:** plate 26 cm.
- **Reuses:** rice, stew-bowl

##### Croque monsieur (croque-monsieur) H27, main, snack
- **Reads as:** A grilled sandwich with a bubbling golden cheese top, one cut to show ham-like layers, optional fried egg on top (madame).
- **Modelled:** Sandwich, cut half, egg on top.
- **Slots:** cheese (required) <- cheese; filling <- chicken | steak | salmon | mushroom | tomato | spinach; egg <- eggs (madame); sauce <- milk | butter (tint).
- **Qualifies:** cheese plus one filling. Tables: 35.
- **Missing slot:** No egg: monsieur.
- **Variants:** v01 plate, v02 madame, v03 cut, v04 stack.
- **Size:** 11 x 9 x 6.
- **Reuses:** toast(), cheese melt, fried egg

##### Katsu with rice (katsu) H28, main
- **Reads as:** A crumb-crusted cutlet sliced to show white meat inside, fanned over rice with shredded cabbage.
- **Modelled:** Sliced cutlet, crumb texture, rice mound.
- **Slots:** cutlet (required) <- chicken | steak | salmon; rice <- rice; slaw <- cabbage | romaine; sauce <- tint.
- **Qualifies:** protein plus rice or cabbage. Tables: 35.
- **Missing slot:** No rice: cutlet on cabbage.
- **Variants:** v01 sliced, v02 whole, v03 curry plate, v04 on a bun.
- **Size:** cutlet 16 x 8 x 2.
- **Reuses:** rice, sliced chicken, cabbage

##### Cheese fondue (cheese-fondue) H28, snack, starter, main
- **Reads as:** A pot of molten stretching cheese with a long fork lifting a bread cube, dippers around.
- **Modelled:** Pot with stand, dipper ring, lifted cube.
- **Slots:** cheese (required) <- cheese; dippers x 4 <- baguette | broccoli | potato | apple | pear | grapes | mushroom | tomato; garlic <- tint.
- **Qualifies:** cheese plus one dipper. Tables: 34.
- **Missing slot:** No dipper: bread cubes (carrier).
- **Variants:** v01 pot, v02 lifted, v03 board, v04 pair.
- **Size:** pot 18 cm.
- **Reuses:** cheese melt, cut fruit

##### Enchiladas (enchiladas) H28, main
- **Reads as:** Rolled tortillas packed in a baking dish under red sauce and melted cheese.
- **Modelled:** Baking dish, 3 rolled tubes, sauce coat.
- **Slots:** filling <- chicken | steak | cheese | mushroom | spinach | pepper | onion; sauce (required) <- tomato; top <- cheese; garnish <- avocado | onion.
- **Qualifies:** tomato plus one filling. Tables: 32.
- **Missing slot:** No cheese: bare red sauce.
- **Variants:** v01 dish of 3, v02 plate of 2, v03 one cut.
- **Size:** dish 24 x 16 x 5.
- **Reuses:** tomato sauce pool, cheese melt

##### Yoghurt and granola bowl (granola-bowl) H29, snack, dessert
- **Reads as:** A bowl of white yoghurt with a crunchy cluster layer and fruit slices fanned on top.
- **Modelled:** Bowl, cluster map.
- **Slots:** yoghurt (required) <- milk; fruit (required) <- any fruit; crunch <- baguette (crumb) | butter.
- **Qualifies:** milk plus fruit. Tables: 32.
- **Missing slot:** No crunch: fruit only.
- **Variants:** v01 bowl, v02 jar, v03 two, v04 wide.
- **Size:** bowl 16 cm.
- **Reuses:** parfait cream, fruit

##### Guacamole and chips (guacamole-chips) H29, starter, snack
- **Reads as:** A stone bowl of chunky green guacamole flecked with red and white, triangle chips stuck in.
- **Modelled:** Bowl, chunky surface, chips.
- **Slots:** avocado (required) <- avocado; mix <- tomato | onion | pepper | garlic; lime <- lime | lemon.
- **Qualifies:** avocado plus one more. Tables: 32.
- **Missing slot:** No lime: no wedge.
- **Variants:** v01 bowl, v02 board, v03 scoop, v04 trio.
- **Size:** bowl 14 cm.
- **Reuses:** avocado, tomato dice, lime wedge

##### Samosas (samosa) H29, starter, snack
- **Reads as:** Crisp triangular pastries with blistered golden crust, one broken to show spiced filling.
- **Modelled:** Triangle pastry, broken triangle.
- **Slots:** filling (required) <- potato | spinach | steak | chicken | cheese | onion | broccoli; dip <- tomato | milk | garlic (tint).
- **Qualifies:** potato plus another. Tables: 30.
- **Missing slot:** No dip: plate only.
- **Variants:** v01 trio, v02 broken, v03 stack, v04 fan.
- **Size:** each 8 x 7 x 3.
- **Reuses:** sauce pool, leaf

##### Onigiri (onigiri) H30, snack, starter, main
- **Reads as:** Palm-sized rice triangles with a nori band on the base, one bitten to show the filling.
- **Modelled:** Triangles, bitten triangle.
- **Slots:** rice (required) <- rice; filling <- salmon | chicken | steak | eggs | avocado | spinach | mushroom | pepper; side <- cabbage | onion.
- **Qualifies:** rice plus one filling. Tables: 39.
- **Missing slot:** No side: plate only.
- **Variants:** v01 trio, v02 bitten, v03 cylinder, v04 ball.
- **Size:** each 8 x 7 x 4.
- **Reuses:** rice, salmon, egg

##### Salmon with roast veg (salmon-veg) H30, main
- **Reads as:** A glossy skin-on fillet with pale fat lines beside charred vegetables and a lemon wedge.
- **Modelled:** Fillet (skin up), skin-side-down flaked variant, vegetable cluster.
- **Slots:** salmon (required) <- salmon; veg x 3 <- broccoli | pepper | tomato | onion | potato | spinach | mushroom | avocado; lemon <- lemon | lime; sauce <- tint.
- **Qualifies:** salmon plus one veg. Tables: 39.
- **Missing slot:** No lemon: no wedge.
- **Variants:** v01 fillet, v02 flaked, v03 two portions, v04 on a bed of spinach.
- **Size:** fillet 14 x 6 x 3.
- **Reuses:** fillet, broccoli, pepper strips

##### Calzone (calzone) H30, main, snack
- **Reads as:** A glossy folded half-moon pizza, one cut to show strings of cheese and filling.
- **Modelled:** Half-moon, cut.
- **Slots:** filling <- cheese | mushroom | spinach | tomato | steak | chicken | pepper | onion; sauce <- tomato.
- **Qualifies:** 2 of cheese, mushroom, spinach, tomato. Tables: 29.
- **Missing slot:** Fewer fillings: cheese.
- **Variants:** v01 whole, v02 cut, v03 pair, v04 board.
- **Size:** 20 x 12 x 6.
- **Reuses:** cheese melt, tomato

##### Full breakfast plate (breakfast-plate) H31, main, snack
- **Reads as:** Fried egg, grilled tomato half, mushrooms, toast and a meat on one plate, each item distinct.
- **Modelled:** Plate layout with slots.
- **Slots:** egg (required) <- eggs; tomato <- tomato; mushroom <- mushroom; toast <- baguette; meat <- steak | chicken; potato <- potato; leaf <- spinach.
- **Qualifies:** eggs plus one. Tables: 28.
- **Missing slot:** Missing item: its place closes.
- **Variants:** v01 plate, v02 skillet, v03 tray, v04 board.
- **Size:** plate 26 cm.
- **Reuses:** fried egg, tomato half, mushroom, toast

##### Bagel with lox (bagel-lox) H31, snack, starter
- **Reads as:** A sliced bagel with a ring hole, cream cheese schmear, salmon ribbons, onion rings and a tomato slice.
- **Modelled:** Bagel halves, ribbon salmon.
- **Slots:** salmon (required) <- salmon; spread <- cheese | milk; veg <- onion | tomato | avocado; lemon <- lemon | lime.
- **Qualifies:** salmon plus one more. Tables: 26.
- **Missing slot:** No spread: salmon on plain.
- **Variants:** v01 open, v02 stacked, v03 board, v04 half.
- **Size:** bagel 11 cm.
- **Reuses:** salmon ribbons, onion rings, tomato wheel

##### Pad thai (pad-thai) H31, main
- **Reads as:** A tangle of flat noodles with a lime wedge, egg, bean-sprout-like shreds and a protein.
- **Modelled:** Noodle tangle, lime wedge.
- **Slots:** noodles (carrier) <- rice | eggs; protein <- chicken | salmon | steak; egg <- eggs; veg <- cabbage | onion | pepper | broccoli; lime <- lime | lemon.
- **Qualifies:** a noodle carrier plus a protein or egg plus a veg or lime. Tables: 25.
- **Missing slot:** No lime: no wedge.
- **Variants:** v01 heap, v02 wok, v03 nest, v04 box.
- **Size:** plate 24 cm.
- **Reuses:** egg, lime wedge, cabbage

##### Fish tacos (fish-tacos) H32, main, snack
- **Reads as:** Folded shells with crisp fish strips, white slaw, avocado and a lime wedge.
- **Modelled:** Taco trio, fish strips.
- **Slots:** fish (required) <- salmon; slaw <- cabbage | romaine; toppings <- avocado | tomato | onion; lime <- lime | lemon.
- **Qualifies:** salmon plus a topping. Tables: 24.
- **Missing slot:** No lime: no wedge.
- **Variants:** v01 trio, v02 pair, v03 tray, v04 open.
- **Size:** each 10 x 4 x 8.
- **Reuses:** taco shells, lime

##### Panna cotta (panna-cotta) H32, dessert
- **Reads as:** A pale wobbly dome on a plate with a bright coulis pooled around it and berries.
- **Modelled:** Dome, coulis.
- **Slots:** dome (required) <- milk; coulis <- any fruit.
- **Qualifies:** milk plus a fruit. Tables: 32.
- **Missing slot:** No fruit: plain.
- **Variants:** v01 dome, v02 glass, v03 trio, v04 slice.
- **Size:** dome 8 x 6.
- **Reuses:** sauce pool, berries

##### Fruit crumble (crumble) H32, dessert
- **Reads as:** A baking dish with a golden crumbly top and fruit syrup bubbling at the edge, cream on the side.
- **Modelled:** Dish, crumb top.
- **Slots:** fruit (required) <- apple | pear | peach | blueberries | strawberry | orange; crumb <- butter | baguette; cream <- milk.
- **Qualifies:** a fruit plus butter. Tables: 22.
- **Missing slot:** No cream: plain.
- **Variants:** v01 dish, v02 ramekin, v03 scoop, v04 jar.
- **Size:** dish 22 x 14 x 5.
- **Reuses:** crumble, fruit

##### Gnocchi (gnocchi) H33, main, starter
- **Reads as:** Small ridged pillows, golden pan-seared on one side, in a sauce with leaves.
- **Modelled:** Gnocchi pieces with ridge map.
- **Slots:** gnocchi (required) <- potato; sauce <- tomato | butter | cheese; leaf <- spinach; veg <- mushroom.
- **Qualifies:** potato plus one more. Tables: 26.
- **Missing slot:** No leaf: sauce only.
- **Variants:** v01 pan, v02 plate, v03 baked, v04 in cream.
- **Size:** pieces 3 x 2 x 1.5.
- **Reuses:** sauce, spinach, mushroom

##### Pierogi (pierogi) H33, main, starter
- **Reads as:** Half-moon dumplings pan-fried golden with onion, a spoon of cream.
- **Modelled:** Half-moon, pan-seared base.
- **Slots:** filling <- potato | cheese | mushroom | cabbage | spinach | onion; cream <- milk (dollop); onion <- onion.
- **Qualifies:** potato plus one filling. Tables: 25.
- **Missing slot:** No cream: butter shine.
- **Variants:** v01 plate, v02 skillet, v03 cut, v04 boiled.
- **Size:** each 7 x 4 x 2.5.
- **Reuses:** onion, cream, dumplings

##### Baked eggs in ramekin (baked-eggs) H33, snack, starter, main
- **Reads as:** A ramekin with a set white, a visible yolk and bubbling cheese.
- **Modelled:** Ramekin, egg.
- **Slots:** egg (required) <- eggs; base <- spinach | tomato | mushroom | potato | pepper; cheese <- cheese; cream <- milk.
- **Qualifies:** eggs plus one. Tables: 18.
- **Missing slot:** Plain.
- **Variants:** v01 ramekin, v02 pair, v03 skillet, v04 cocotte.
- **Size:** ramekin 9 x 5.
- **Reuses:** fried egg, tomato

##### Garlic bread (garlic-bread) H34, snack, starter
- **Reads as:** A halved baguette striped with buttery garlic and herbs, cheese bubbling at the edge, cut into slices.
- **Modelled:** Sliced loaf, cheese topping.
- **Slots:** bread <- baguette; butter <- butter; garlic (tint, flecks) <- garlic; cheese <- cheese.
- **Qualifies:** garlic plus butter, bread or cheese. Tables: 16.
- **Missing slot:** No cheese: butter only.
- **Variants:** v01 loaf, v02 slices, v03 pull-apart, v04 board.
- **Size:** loaf 22 x 7 x 5.
- **Reuses:** cheese melt, toast

##### Cabbage rolls (cabbage-rolls) H34, main, starter
- **Reads as:** Neat green leaf parcels, one cut to show rice and meat, in red sauce.
- **Modelled:** Rolled leaf, cut roll.
- **Slots:** wrap (required) <- cabbage | spinach; filling <- rice | steak | chicken; sauce <- tomato; top <- cheese.
- **Qualifies:** cabbage plus rice or meat. Tables: 21.
- **Missing slot:** No sauce: plain.
- **Variants:** v01 trio, v02 cut, v03 dish, v04 single.
- **Size:** each 9 x 5 x 4.
- **Reuses:** leaf, rice, tomato sauce

##### Chicken pot pie (pot-pie) H34, main
- **Reads as:** A pie with a golden dome crust, a cut triangle showing creamy filling.
- **Modelled:** Pie, cut wedge.
- **Slots:** filling (required) <- chicken; veg <- potato | mushroom | onion | spinach | broccoli | pepper; cream <- milk | butter.
- **Qualifies:** chicken plus one veg. Tables: 15.
- **Missing slot:** No cream: plain.
- **Variants:** v01 whole, v02 cut, v03 ramekin, v04 pair.
- **Size:** pie 16 x 6.
- **Reuses:** crust, chicken

##### Chili bowl (chili-bowl) H35, main, starter
- **Reads as:** A bowl of dark red chunky chili with a cheese heap and an avocado dollop on top.
- **Modelled:** Bowl, chili surface, topping slots.
- **Slots:** base (required) <- tomato; meat <- steak | mushroom; veg <- pepper | onion | garlic; top <- cheese | avocado | milk (tint, dollop).
- **Qualifies:** tomato plus one of steak, mushroom, pepper, onion. Tables: 19.
- **Missing slot:** No top: plain bowl.
- **Variants:** v01 bowl, v02 bread bowl, v03 skillet, v04 mug.
- **Size:** bowl 18 cm.
- **Reuses:** stew-bowl, cheese, avocado

##### Lemon meringue pie (lemon-meringue) H35, dessert
- **Reads as:** A slice with a yellow curd layer and white toasted meringue peaks.
- **Modelled:** Slice, peaks.
- **Slots:** curd (required) <- lemon | lime | orange; meringue <- eggs; crust <- butter.
- **Qualifies:** eggs plus a citrus. Tables: 14.
- **Missing slot:** No butter: plain crust.
- **Variants:** v01 slice, v02 tartlet, v03 whole, v04 jar.
- **Size:** slice 11 x 8 x 8.
- **Reuses:** citrus slices, tart

##### Sizzling fajitas (fajitas) H35, main
- **Reads as:** A hot cast-iron plate of seared strips with peppers and onions, tortillas folded beside.
- **Modelled:** Iron plate and wood tray, strips, tortilla stack.
- **Slots:** meat (required) <- steak | chicken; veg <- pepper | onion | tomato | avocado; side <- cheese | rice | spinach; tortilla (carrier).
- **Qualifies:** steak or chicken plus pepper or onion. Tables: 13.
- **Missing slot:** No cheese: plain.
- **Variants:** v01 sizzle plate, v02 platter, v03 wrap, v04 tray.
- **Size:** plate 28 cm.
- **Reuses:** pepper strips, onion rings, meat strips

##### Ratatouille tian (ratatouille) H36, main, starter
- **Reads as:** Thin vegetable rounds fanned in a spiral over a red sauce, herbs on top.
- **Modelled:** Spiral, sauce.
- **Slots:** spiral (required) <- tomato | pepper | onion | potato | avocado; sauce <- tomato; cheese <- cheese; garlic <- tint.
- **Qualifies:** tomato plus one more. Tables: 13.
- **Missing slot:** Fewer: a plain tian.
- **Variants:** v01 round, v02 oval, v03 fan, v04 ramekin.
- **Size:** round 20 cm.
- **Reuses:** tomato wheel, pepper strip

##### Biryani (biryani) H36, main
- **Reads as:** A domed mound of coloured rice with a spiced protein on top, fried onion and herbs.
- **Modelled:** Rice dome, topping.
- **Slots:** rice (required) <- rice; protein (required) <- chicken | steak | salmon; onion <- onion; tomato <- tomato; yoghurt <- milk (dollop).
- **Qualifies:** rice plus a protein. Tables: 14.
- **Missing slot:** No onion: plain top.
- **Variants:** v01 dome, v02 pot, v03 plate, v04 cut.
- **Size:** bowl 20 cm.
- **Reuses:** rice, onion rings, herbs

##### Chicken and waffles (chicken-waffles) H36, main, snack
- **Reads as:** A crisp waffle topped with a crumb-crusted chicken piece and syrup.
- **Modelled:** Waffle, chicken.
- **Slots:** chicken (required) <- chicken; waffle (carrier) <- milk | eggs | butter; sauce <- tint.
- **Qualifies:** chicken plus a batter ingredient. Tables: 12.
- **Missing slot:** Plain.
- **Variants:** v01 stack, v02 pair, v03 bucket, v04 slider.
- **Size:** plate 24 cm.
- **Reuses:** waffle, chicken

##### Meatballs in tomato sauce (meatballs) H37, main
- **Reads as:** Round browned meatballs in red sauce over a nest of spaghetti or in a skillet.
- **Modelled:** Meatball set, sauce pool, nest.
- **Slots:** meatball (required) <- steak | chicken; sauce (required) <- tomato; cheese <- cheese; leaf <- spinach; pasta (carrier).
- **Qualifies:** steak or chicken plus tomato. Tables: 8.
- **Missing slot:** No cheese: plain.
- **Variants:** v01 skillet, v02 spaghetti, v03 sub, v04 cut open.
- **Size:** skillet 22 cm.
- **Reuses:** tomato sauce, cheese shaving

##### Lasagne slice (lasagne) H37, main
- **Reads as:** A square cut showing 4 or 5 layers: sheets, red meat or veg layer, white sauce, with a browned cheese top.
- **Modelled:** Cut slice, layered face.
- **Slots:** sauce (required) <- tomato; cheese (required) <- cheese; layer <- steak | chicken | mushroom | spinach | onion | pepper | broccoli; white <- milk | butter.
- **Qualifies:** tomato plus cheese. Tables: 7.
- **Missing slot:** No layer: cheese and tomato only.
- **Variants:** v01 slice, v02 two slices, v03 pan corner, v04 top-down cut.
- **Size:** slice 11 x 9 x 5.
- **Reuses:** cheese melt, tomato sauce

##### Paella pan (paella) H37, main
- **Reads as:** A wide shallow pan of saffron-yellow rice with toppings fanned out, lemon wedges at the rim.
- **Modelled:** Wide pan with handles, rice bed, topping arc.
- **Slots:** rice (required) <- rice; topping x 4 <- chicken | salmon | steak | pepper | tomato | onion | garlic | mushroom; lemon <- lemon | lime.
- **Qualifies:** rice plus two toppings. Tables: 6.
- **Missing slot:** No lemon: no wedge.
- **Variants:** v01 round pan, v02 oval, v03 individual, v04 half-eaten.
- **Size:** pan 30 cm.
- **Reuses:** rice base, pepper strips, lemon wedge

##### Poutine (poutine) H38, snack, main
- **Reads as:** Fries buried in cheese curds and glossy gravy, curds visibly white lumps.
- **Modelled:** Fries heap, curd pieces, gravy pour.
- **Slots:** fries (required) <- potato; curds (required) <- cheese; gravy <- steak | mushroom (tint); topping <- onion | tomato | spinach.
- **Qualifies:** potato plus cheese. Tables: 6.
- **Missing slot:** No topping: fries, curds and gravy.
- **Variants:** v01 bowl, v02 tray, v03 skillet.
- **Size:** bowl 18 cm.
- **Reuses:** fries, cheese

##### Scotch egg (scotch-egg) H38, snack, starter
- **Reads as:** A round crumb-coated egg cut in half showing a white and a yolk inside a meat layer.
- **Modelled:** Whole egg, halved.
- **Slots:** egg (required) <- eggs; meat (required) <- steak | chicken; side <- tomato | cabbage | onion.
- **Qualifies:** eggs plus steak. Tables: 6.
- **Missing slot:** Plain.
- **Variants:** v01 halved, v02 pair, v03 whole, v04 board.
- **Size:** egg 6 x 6.
- **Reuses:** egg halves

##### Rice pudding (rice-pudding) H38, dessert
- **Reads as:** A creamy pudding in a bowl with a skin top and a jam swirl and fruit.
- **Modelled:** Bowl, skin map.
- **Slots:** pudding (required) <- rice; milk <- milk; jam <- any fruit.
- **Qualifies:** rice plus milk. Tables: 7.
- **Missing slot:** No fruit: cinnamon.
- **Variants:** v01 bowl, v02 ramekin, v03 jar, v04 baked.
- **Size:** bowl 14 cm.
- **Reuses:** rice, fruit

##### Fish and chips (fish-chips) H39, main
- **Reads as:** A golden battered fillet with a crisp blistered crust beside thick chips, a lemon wedge.
- **Modelled:** Battered fillet (cut open variant shows flaky flesh), chips, paper cone.
- **Slots:** fish (required) <- salmon; chips (required) <- potato; lemon <- lemon | lime; peas none; sauce <- tint only.
- **Qualifies:** salmon plus potato. Tables: 5.
- **Missing slot:** No lemon: no wedge.
- **Variants:** v01 plate, v02 paper cone, v03 cut open, v04 two fillets.
- **Size:** fillet 18 x 7 x 3.
- **Reuses:** lemon wedge, fries, fillet

##### Mac and cheese (mac-cheese) H39, main, snack
- **Reads as:** A skillet or bowl of glossy orange-gold macaroni with a browned crumb top.
- **Modelled:** Macaroni heap, crust, skillet or bowl.
- **Slots:** pasta (carrier); sauce (required) <- cheese; cream <- milk | butter; add-in <- broccoli | tomato | mushroom | chicken | steak | spinach; crumb <- baguette.
- **Qualifies:** cheese plus milk or butter. Tables: 5.
- **Missing slot:** No add-in: plain mac.
- **Variants:** v01 bowl, v02 skillet bake, v03 cup, v04 baked top.
- **Size:** bowl 18 cm.
- **Reuses:** cheese melt, broccoli florets

##### Poke bowl (poke-bowl) H39, main, starter
- **Reads as:** A bowl with raw-looking orange cubes, rice, avocado slices and bright toppings in neat sections.
- **Modelled:** Bowl, cube heap, section layout.
- **Slots:** fish (required) <- salmon; rice <- rice; veg <- avocado | cabbage | pepper | onion | spinach | tomato; fruit <- watermelon | lime | lemon | orange.
- **Qualifies:** salmon plus rice. Tables: 5.
- **Missing slot:** No avocado: other sections.
- **Variants:** v01 sections, v02 mix, v03 two bowls, v04 wide.
- **Size:** bowl 20 cm.
- **Reuses:** salmon cubes, avocado slices

##### Spinach and cheese pie slice (spanakopita) H40, starter, main
- **Reads as:** A golden crisp flaky triangle with a cut showing green and white filling layers.
- **Modelled:** Triangle, cut.
- **Slots:** spinach (required) <- spinach; cheese (required) <- cheese; egg <- eggs; butter <- butter.
- **Qualifies:** spinach plus cheese. Tables: 5.
- **Missing slot:** Plain.
- **Variants:** v01 triangle, v02 square, v03 trio, v04 cut.
- **Size:** slice 11 x 8 x 4.
- **Reuses:** leaf, cheese

##### Steak and eggs (steak-eggs) H40, main, snack
- **Reads as:** A skillet of sliced steak with two fried eggs, runny yolks, a char from the pan.
- **Modelled:** Cast-iron skillet, steak slices, two fried eggs.
- **Slots:** steak <- steak; egg x 2 <- eggs; side <- potato | tomato | mushroom | spinach | avocado.
- **Qualifies:** steak plus eggs. Tables: 6.
- **Missing slot:** No side: pan only.
- **Variants:** v01 skillet, v02 plate, v03 steak on toast, v04 one egg.
- **Size:** skillet 22 cm.
- **Reuses:** fried egg, steak slices

##### Arancini (arancini) H40, starter, snack
- **Reads as:** Golden crumbed balls, one broken showing stretching cheese and rice, tomato sauce under.
- **Modelled:** Balls, broken.
- **Slots:** rice (required) <- rice; cheese (required) <- cheese; sauce <- tomato; leaf <- spinach.
- **Qualifies:** rice plus cheese. Tables: 4.
- **Missing slot:** Plain.
- **Variants:** v01 trio, v02 broken, v03 pyramid, v04 skewered.
- **Size:** each 6 x 6.
- **Reuses:** rice, cheese

##### Crème brûlée (creme-brulee) H41, dessert
- **Reads as:** A white ramekin with a glossy burnt-sugar glass top cracked with a spoon, berries beside.
- **Modelled:** Ramekin, cracked top.
- **Slots:** custard (required) <- eggs | milk; berries <- strawberry | blueberries | peach | apple; top <- tint.
- **Qualifies:** eggs plus milk. Tables: 4.
- **Missing slot:** No berries: plain.
- **Variants:** v01 ramekin, v02 cracked, v03 trio, v04 wide.
- **Size:** ramekin 9 x 4.
- **Reuses:** custard pool, berries

##### Dosa with filling (dosa) H41, main, snack
- **Reads as:** A giant thin golden crisp crepe rolled or folded, a spiced potato filling at the open end, dips beside.
- **Modelled:** Long rolled crepe, filling reveal.
- **Slots:** crepe (carrier) <- rice; filling (required) <- potato; onion <- onion; dip <- tomato | milk (tint).
- **Qualifies:** rice plus potato. Tables: 4.
- **Missing slot:** No onion: plain filling.
- **Variants:** v01 rolled, v02 triangle, v03 cone, v04 folded.
- **Size:** crepe 34 x 10 x 6.
- **Reuses:** potato, tomato, sauce pools

##### Rosti with fried egg (rosti-egg) H41, main, snack
- **Reads as:** A golden crisp potato cake with a fried egg on top.
- **Modelled:** Cake, egg.
- **Slots:** rosti (required) <- potato; egg (required) <- eggs; topping <- salmon | spinach | cheese | avocado | tomato.
- **Qualifies:** potato plus eggs. Tables: 4.
- **Missing slot:** No topping: egg only.
- **Variants:** v01 single, v02 pair, v03 stack, v04 pan.
- **Size:** cake 12 x 2.
- **Reuses:** fried egg

##### Cottage pie (shepherds-pie) H42, main
- **Reads as:** A dish topped with fork-ridged golden mash, a scoop showing the dark filling below.
- **Modelled:** Dish, mash ridges, scoop.
- **Slots:** mash (required) <- potato; filling (required) <- steak; veg <- tomato | onion | pepper | mushroom | spinach; cheese <- cheese.
- **Qualifies:** steak plus potato. Tables: 4.
- **Missing slot:** No cheese: plain.
- **Variants:** v01 dish, v02 slice, v03 ramekin, v04 scoop.
- **Size:** dish 22 x 14.
- **Reuses:** mash plate, stew

##### Steak frites (steak-frites) H42, main
- **Reads as:** A sliced seared steak fanned beside a heap of golden fries, a pat of butter melting on the steak.
- **Modelled:** Steak fan, fries heap, plate layout.
- **Slots:** steak (required) <- steak; fries (required) <- potato; butter <- butter; side <- tomato | onion | any leaf; sauce <- tint only.
- **Qualifies:** steak plus potato. Tables: 4.
- **Missing slot:** No side: steak and fries only.
- **Variants:** v01 fan and heap, v02 whole steak, v03 fries in a paper cone, v04 with salad.
- **Size:** plate 26 cm; steak 14 x 9 x 2.
- **Reuses:** sliced steak, fries, leaf, tomato wheel

##### Carbonara (carbonara) H42, main
- **Reads as:** A nest of spaghetti with a glossy egg-and-cheese coat, black pepper flecks and a whole yolk on top.
- **Modelled:** Spaghetti nest, yolk, flecks, bowl.
- **Slots:** pasta (carrier); yolk (required) <- eggs; cheese <- cheese; meat <- chicken | steak | mushroom; pepper <- tint.
- **Qualifies:** eggs plus cheese. Tables: 3.
- **Missing slot:** No meat: cheese and yolk only.
- **Variants:** v01 nest, v02 twirl on a fork, v03 bowl, v04 wide plate.
- **Size:** plate 24 cm.
- **Reuses:** egg yolk, cheese

##### Tomato eggs on toast (shakshuka-toast) H43, snack, main
- **Reads as:** A slice of toast with a spoon of red tomato and a runny egg on top.
- **Modelled:** Toast, tomato, egg.
- **Slots:** tomato (required) <- tomato; egg (required) <- eggs; side <- spinach | pepper | onion | mushroom.
- **Qualifies:** tomato plus eggs. Tables: 3.
- **Missing slot:** Plain.
- **Variants:** v01 toast, v02 pair, v03 open, v04 board.
- **Size:** toast 11 x 9 x 5.
- **Reuses:** tomato, fried egg

##### Bibimbap stone pot (bibimbap) H43, main
- **Reads as:** A hot stone pot with rice and colour-coded veg segments, a fried egg yolk in the middle.
- **Modelled:** Stone pot, segment layout.
- **Slots:** rice <- rice; egg (required) <- eggs; veg x 5 <- spinach | cabbage | mushroom | pepper | onion | tomato | broccoli | potato | avocado; meat <- steak | chicken | salmon.
- **Qualifies:** rice, eggs and one veg. Tables: 1.
- **Missing slot:** Fewer veg: wider segments.
- **Variants:** v01 pot, v02 bowl, v03 mixed, v04 sizzling.
- **Size:** pot 20 cm.
- **Reuses:** grain-bowl segments, fried egg


## 1. The short version

| Tier | Families | Variants | What it is |
|---|---|---|---|
| Tier 0 | 129 hero dishes (31 in H1 to H10, 98 more in H11 to H43) | about 400 | THE PRIORITY. Whole recognisable dishes with ingredient slots (section 0). Do first, groups H1 to H43. |
| Tier 1 | 34 | 224 | Supporting parts under the heroes (cuts, garnishes, sauces). Biggest repetition and accuracy wins. Seven groups, G1 to G7. Do in order. |
| Tier 2 | 12 | 52 | Real cuts for lower-use ingredients, dessert bakes, held constructions. |
| Tier 3 | 7 | 27 | Needs new pantry ingredients or planner work (ware, glass). |

One family is one GLB with 2 to 10 variants inside it. A "variant" is one modelled mesh set (one or more role meshes). About 300 variants in all. The proof group (G1) is 3 families and 18 variants; G1 to G4 is 15 families and about 100 variants, which is a realistic target for one long session.

## 2. What repeats today (the evidence)

Share of plated ideas (out of 7,720) that contain the form. Each of these is one coded recipe with a seeded wobble, so the shape is the same on every plate.

| Form | Share of ideas | Where it is coded | Asset family |
|---|---|---|---|
| herb (one leaf) | 70.2% | herbLeaf(), elements.ts | herb-garnish |
| garnish gel / oil dot / microherb | 61.5% / 56.3% / 46.6% | dot(), microherb(), components.ts | garnish-micro |
| tuile (pastry 34.1%, caramel 2.2%) | 34.1% | tuile(), components.ts | tuile-crisp |
| smear (15 sauce colours) | 26.2% | smear(), components.ts | sauce-marks |
| whipped cream (one rosette) | 24.3% | whippedCream(), components.ts | cream-set |
| ice cream scoop | 20.7% | quenelle(), components.ts | scoop-set |
| toast (8 x 11 x 1.7 rounded box) | 14.0% | toast(), elements.ts | toast-bread |
| pancake (one lathe disc, R 6 cm) | 12.9% | milk:pancake, elements.ts | pancake-crepe |
| watermelon cube (only form) | 8.1% | cutElement cube | watermelon-set |
| blueberry (only form) / grape berry | 7.4% / 7.1% | oneBlueberry(), grapes:berry | berry-grape |
| garlic chip (only form) | 6.2% | garlic:chip | garlic-chips |
| avocado slice | 6.4% | cutElement slice | avocado-set |
| orange wheel / lime wedge / lemon wedge | 5.8% / 4.9% / 3.9% | cutElement wheel, wedge | citrus-set |
| strawberry half | 5.5% | cutElement half | strawberry-set |
| steak (one sliced steak) | 5.6% | slicedSteak() | steak-set |
| onion wheel / pepper strip | 4.7% / 3.9% | cutElement wheel, pepperStrip() | onion-set, pepper-set |
| mushroom slice + half | 3.4% + 2.0% | mushroom cut by planes | mushroom-cut |

Headlines:
- 69.7% of all ideas (5,382 of 7,720) contain at least one of six one-shape forms: tuile, whipped cream, scoop, toast, pancake, smear. By course and Wild: Starter 0 29%, Starter 100 88%, Main 0 12%, Main 100 87%, Dessert 0 99%, Dessert 100 94%, Snack 0 65%, Snack 100 84%.
- Archetypes (the dishes, not the pieces): Main at Wild 100 is 82% circular plate (788 of 965); 571 of those 788 tables hold no steak, salmon, chicken or eggs. Snack toast-board is 39% at Wild 0 and 53% at Wild 100. Dessert 0 is 38% pancake-stack and 31% tart. Starter 100 is 54% composed-plate.
- Dominant cut inside an ingredient: lime wedge 88%, lemon wedge 88%, avocado slice 85%, onion wheel 77%, pepper strip 72%, steak (sliced) 70%, strawberry half 68%, orange wheel 64%, mushroom slice 63%, chicken slice 62%.
- Ware: plate 36.9%, slate 25.7%, bowl 17.3%, board 12.5%, deep 5.6%, glass 2.1%.
- Part-title variety is already fine (Wild 0: 685 starter titles, 622 main, 376 dessert, 570 snack of 965). The repetition is in the look of the pieces and in Main at Wild 100, not in the names.

What swapping in better forms can and cannot fix:
- Variants of an existing form (a second toast shape, a third scoop) change how plates look. They do not change which archetype a table gets or any title, so the variety tests do not move. That is the safe part and it is most of Tier 1.
- Fixing Main at Wild 100 needs new archetypes (traybake, grain bowl, noodle bowl, flatbread plate) wired into pick.ts. The assets for them are in G7. The wiring is a separate step in the prompt, with the variety limits only ever tightened.

## 3. What an asset must provide (from the code)

- The kitchen loads no Blender file today. Every piece is a FormPiece: a role (which paint it gets), a BufferGeometry in centimetres, optional doubleSided.
- Roles and skins come from elementLooks() in elements.ts (a switch on ingredient:form), not from the model. Blender materials are ignored. The model supplies shape and the skin maps.
- Skin maps the painterly shader reads: uv.x is the band (for flesh skins 0 at the core to 1 at the skin; steak and crust skins treat 0.8 and up as crust; mushroom 0 cap, 0.5 gills, 1 stem), uv.y an angle or flag, ownPos the point in the body own frame in cm (so marks stay on the body when it is turned), optional leafMap (x stalk to tip, y across) for leaf veins.
- Frame: centimetres, the base resting on y = 0, the middle over the origin, the long side along z, the flat side of a half shape toward -z. Then makeElement scales it to the size table (docs/forage-specs/real-world-sizes.json, plus or minus 15%).
- Merge rule: pieces with the same role become one mesh in the dish. Budget per dish: 20 meshes, 20 materials, 9 shader programs (budget.qa.test.ts). Do not invent new roles for a variant.
- Piece and form tests: forms.test.ts (size, resting, triangle budget per archetype), size.qa.test.ts, rest.qa.test.ts (rest.ts, no physics). A GLB form must pass the same checks.
- makeElement is synchronous and runs inside time slices, so GLBs must be loaded before the first Cook (a preload step), then read from a cache.

## 3b. The recognition rule

Every asset must be instantly recognisable at plate scale from its silhouette and surface texture alone, seen from the default camera, with no label. Prefer forms with a signature real-world cue (mushroom gills and stem, citrus segments and pith, avocado pit hole, sear marks, bread crumb and crust, scoop ridges). Judge each family against a real photo reference before moving on: put the photo and a default-camera render side by side, and fix the family if the render needs explaining. Each family below carries a one-line recognition cue. A family is only done when its render shows that cue at plate scale.

Two more checks before a family is done (found in the group 1 review):
- **Solid.** No open or inside-out meshes: every shell closed, every face wound outward, cap and cut face of one piece wound the same way. The material is single-sided, so a flipped or open face is a hole in the plate.
- **Placed.** The piece rests on its surface at the right scale: its lowest point touches the plate, board, spread or bowl floor, it does not float, sink or clip, and it is not propped up on other food.

## 4. Tier 1

### G1 Proof (pipeline + 3 assets)

#### Herb garnish set (herb-garnish)

**Recognition cue:** Real leaf veins and serrated or lobed edges; basil cupped, mint crinkled, dill feathery, thyme tiny paired leaves on a woody stem, chives hollow tubes with cut ends.
- For: Herb is in 70% of all 7,720 plated ideas (5,422), and every one is the same coded leaf: herbLeaf() in elements.ts, a flat 0.34 to 0.58 cm blade. Plus chive rods and torus rings. The green fleck on a plate never changes.
- Real world: Basil: cupped, a pale midrib, ruffled edge, lighter underside. Flat-leaf parsley: three serrated lobes on a thin stem. Mint: oval, puckered between veins, serrated. Thyme: tiny paired leaves on a woody stem. Dill: feathery fronds. Chive: hollow rod cut on the slant, pale cut ends. No two leaves alike, each curls a little.
- Variants (7): basil leaf, whole, cupped; basil leaf, torn half; flat-leaf parsley leaflet pair; mint leaf pair; thyme sprig (3 cm); dill frond; chive batons, six cut pieces as one scatter mesh.
- Size (cm, l x w x h): basil 2.5 x 1.8 cm, parsley leaflet 1.5 x 1.2, mint 2.0 x 1.3, thyme 3.0, dill 3.0 x 1.5, chive baton 1.0 x 0.25. Garnish layer may scale them to 60%: check against the render..
- Replaces: herbLeaf() and chive() (role herb, doubleSided) in elements.ts / components.ts.

#### Ice cream scoops and quenelles (scoop-set)

**Recognition cue:** Ridged, slightly flattened dome with a rolled lip (the frill) and a visible drag line; a cold, matte, creamy surface.
- For: quenelle:ice-cream is in 20.7% of ideas (1,600 of 1,612 quenelle uses): always the same ball on a flat foot with a ruffled lip (quenelle() in components.ts, radius 1.7 to 1.9 cm).
- Real world: A real scoop is a slightly flattened sphere with a ridged skirt where the scoop edge pressed, dimpled and crazed on top. Craggy artisan scoops are lumpy with flecks. A quenelle is a smooth three-faced oval with two soft points. A ripple scoop has a sauce ribbon folded through it. Two scoops touch and lean.
- Variants (5): classic ball with skirt; craggy ball with surface dimples; quenelle oval (3-faced); ripple ball (fold line cut into the surface, painted by the sauce role); two-scoop pair, offset.
- Size (cm, l x w x h): ball 4.0 to 4.6 cm across x 3.8 tall (match the current footprint within 15%); quenelle 6.5 x 3.2 x 3.2; pair 7.0 x 4.2 x 5.5.
- Replaces: quenelle() in components.ts (kind quenelle, parts quenelle:ice-cream and quenelle:custard).

#### Cut mushroom set (mushroom-cut)

**Recognition cue:** Keyhole silhouette (cap plus stem) with pale gill lines under the cap, a darker skin rim, and a golden-brown seared face when cooked.
- For: mushroom slice 3.4% and half 2.0% of ideas. Known shape problem: both are cut from an upright mushroom by planes, then tipped flat, so they read as thick brown coins with no cap-and-stem cut face (you asked for new cut mushroom forms on 3 Dec).
- Real world: A button or cremini cut top to bottom shows a keyhole: a domed brown cap skin on top, white flesh, a thin dark gill line under the cap, a stem that tapers down with a slightly fibrous cut face. Sauteed: golden-brown edges, caramel patches on the cut face, glossy. 4 to 5 mm thick for a slice.
- Variants (6): slice, keyhole silhouette (3 outline shapes); half, cut face up; half, cut face down and seared; quarter wedge with stem; sauteed slice, browned rim; small whole button (garnish, skewer).
- Size (cm, l x w x h): slice 4.5 x 4.0 x 0.5, half 4.5 x 2.5 x 3.5, whole button 3.0 x 3.0 x 3.0.
- Replaces: mushroom:slice and mushroom:half (roles mushroom + mushroomCut; skin kind mushroom reads uv.x 0 cap, 0.5 gills, 1 stem, and ownPos).

### G2 Finishing pieces

#### Tuile, wafer and caramel crisp set (tuile-crisp)

**Recognition cue:** Thin, curved, lacy-edged shard with visible bubbles and a translucent caramel colour.
- For: tuile:pastry is in 34.1% of ideas (2,635 uses, 94% of all tuile): one curved strip, tuile() in components.ts. tuile:caramel adds 2.2%.
- Real world: Tuile: thin curl of biscuit baked on a rolling pin, lacy uneven edges, golden centre. Langue de chat: flat thin oval wafer. Cigar roll: wafer rolled into a hollow tube. Brittle shard: angular, glassy, amber, with faint bubbles. Filo crisp: ruffled, flaky layers.
- Variants (8): curled tuile (current look, but real edge); flat lacy wafer; cigar roll; brittle shard, angular (caramel role, glassy amber); caramel shard, thin curved; filo crisp, ruffled; savoury parmesan lace crisp (round, holed lace); spun caramel nest, small.
- Size (cm, l x w x h): tuile 7.0 x 3.0 x 2.2, wafer 6.5 x 3.0 x 0.25, cigar 8.0 x 1.2 x 1.2, shard 4.5 x 2.5 x 0.4.
- Replaces: tuile() in components.ts (tuile:pastry, tuile:caramel).

#### Cream finishes (cream-set)

**Recognition cue:** Swirled rosette with sharp ridges and a pulled peak, or a smooth quenelle with one soft edge.
- For: whip:cream is in 24.3% of ideas (1,879 uses, 100% the same form): one star rosette, whippedCream() in components.ts.
- Real world: Piped rosette with sharp star ridges and a curled tip; soft dollop with a peak; spooned quenelle of cream; piped zigzag line; loose cloud of chantilly. Whipped cream is matte, never glossy.
- Variants (5): star rosette, tall; shallow rosette; soft dollop with a peak; cream quenelle (spooned oval); piped zigzag line.
- Size (cm, l x w x h): rosette 2.6 x 2.6 x 2.2, dollop 3.5 x 3.2 x 2.5, zigzag 6.0 x 1.2 x 1.0.
- Replaces: whippedCream() in components.ts (whip:cream).

#### Sauce and puree marks (sauce-marks)

**Recognition cue:** Spoon-drag swoosh with a thick head and a feathered tail, plus a glossy rim highlight.
- For: smear is in 26.2% of ideas across 15 sauce colours (caramel 512, citrus oil 385), always one fat-start tapering swipe: smear() in components.ts. puree (4%) is always the same low round with a well.
- Real world: Spoon swoosh: fat round start, long tail, a clean edge on one side. Brush swipe: ragged dry-brush edge. Comet: one big dot with a trail of smaller dots. Arc: a curved smear round the plate edge. Drizzle zigzag: thin cylindrical line, slightly raised. Puree quenelle: spooned oval with a flat top.
- Variants (8): spoon swoosh with tail; dry-brush swipe; comet: dot with trail; curved arc smear; drizzle zigzag (thin raised line); puree quenelle; puree round with swirl well (current look, better); splatter: five irregular drops.
- Size (cm, l x w x h): swoosh 9.0 x 2.0 x 0.3, arc 10.0 x 1.5 x 0.3, comet 6.0 x 1.4 x 0.35, quenelle 4.5 x 2.4 x 1.8.
- Replaces: smear() and puree() in components.ts, drizzle kind.

#### Dots, gels, microherbs and rings (garnish-micro)

**Recognition cue:** Round beads with a bright highlight, tiny two-leaf microgreen sprouts on thread stems, a clean ring.
- For: Garnish layer: gel 61.5%, oil-dot 56.3%, microherb 46.6%, ring 11.2% of ideas. Each is one coded primitive: a hemisphere (dot), a squashed hemisphere (gel), three ellipsoids (microherb), a torus (ring).
- Real world: Oil: flat clear lens, wider than tall, with a bright rim; sizes vary 2 to 6 mm. Gel pearl: tight bead, slightly taller, sometimes a trio fused. Microherb: pea-shoot tendril, micro cress with two round leaves on a hair stem, micro basil. Ring: a ring of scallion or chilli, hollow, uneven wall.
- Variants (8): oil lens cluster (3 sizes, touching); gel pearl trio; single gel pearl with highlight dimple; pea-shoot tendril microherb; micro cress, two round leaves; micro basil, three leaves; scallion ring, irregular; chilli ring with seed hint.
- Size (cm, l x w x h): dots 0.2 to 0.6 cm, microherbs 1.0 to 1.5 cm tall, ring 0.6 cm across.
- Replaces: dot(), microherb(), garnishRing() in components.ts.

### G3 Platforms and dessert bases

#### Toast and bread slices (toast-bread)

**Recognition cue:** Crust ring in a darker colour around a crumb face with irregular holes, toasted edges and grill lines.
- For: baguette:toast is in 14.0% of ideas (1,080 uses, 82% of baguette use) and snack toast-board is 39% at Wild 0 and 53% at Wild 100. It is one coded rounded box 8 x 11 x 1.7 cm (toast() in elements.ts), so every toast board is the same slice.
- Real world: Sandwich loaf: square slice with domed top and a crust ring. Sourdough: wide oval, big irregular holes, blistered crust. Baguette bias cut: long narrow oval, small holes, crisp crust. Ciabatta: rough rectangle, floury, deep holes. Toasted: golden face, pale crumb at the edges, slight warp. The top must stay flat enough to carry toppings (platform rule).
- Variants (5): sandwich-loaf slice, domed; sourdough oval slice; baguette bias slice, long; ciabatta rectangle; rustic thick-cut, toasted.
- Size (cm, l x w x h): sandwich 10.0 x 10.0 x 1.7, sourdough 12.0 x 9.0 x 1.7, baguette 15.0 x 6.0 x 1.7, ciabatta 11.0 x 8.0 x 2.0 (the size table says toast 11 x 8 x 1.7: stay within 15% except where noted).
- Replaces: toast() in elements.ts (baguette:toast; platform form: keep a flat top, see PLATFORM_FORMS in build.ts).

#### Pancakes and crepes (pancake-crepe)

**Recognition cue:** Fluffy pancake with a golden face and pale side band, or a thin folded crepe with lace browning.
- For: milk:pancake is in 12.9% of ideas (999 uses, 99% of milk use): one lathe disc R 6 cm, 0.8 cm thick. Dessert 0 is 38% pancake-stack, snack 24%.
- Real world: American pancake: thick (1.2 to 1.5 cm), golden face with a paler lacy ring at the edge, tiny pores, a slightly domed top. Silver-dollar: small and puffy. Crepe: very thin, lacy brown spots, folded in quarters (triangle) or rolled. Dutch pancake: wide, crisp, ruffled rim.
- Variants (5): fluffy American, thick, pale rim; thin pancake with lacy browning; silver-dollar (7 cm); crepe folded in quarters; crepe rolled, cut end showing.
- Size (cm, l x w x h): American 11.0 x 11.0 x 1.3, silver-dollar 7.0 x 7.0 x 1.2, crepe quarter 10.0 x 6.0 x 0.6.
- Replaces: milk:pancake lathe in elements.ts (stack platform: keep a flat top).

#### Tart and pastry cases (tart-shells)

**Recognition cue:** Fluted, crimped edge with a straight side wall and a visible filling surface.
- For: tart:pastry/cream etc. 620 uses; tart is 31% of Dessert 0 and 33% at Wild 100. All tarts are the same 11 cm round with 22 to 28 flutes (tartShell() in components.ts).
- Real world: Tart: thin golden base, fluted wall of crimped pastry, filling level slightly below the rim. Rectangle tart: straight sides, clean corners. Tartlet: 6 cm, higher straight wall. Galette: free-form, the edge folded over roughly, filling bare in the middle. Scalloped edge: double-pinched crust.
- Variants (6): round fluted 11 cm (current look, finer flutes); rectangle tart 20 x 8; tartlet trio (3 separate cases, 6 cm); galette with folded edge; scalloped tall-wall quiche tin; shallow open tart with crimped rim.
- Size (cm, l x w x h): round 11.0 x 11.0 x 2.0, rectangle 20.0 x 8.0 x 2.0, tartlet 6.0 x 6.0 x 2.4, galette 14.0 x 13.0 x 2.0.
- Replaces: tartShell() in components.ts (roles tart and tart_fill; keep the fill as its own mesh).

#### Pudding and spoon desserts (dessert-fillings)

**Recognition cue:** Glossy surface with a spoon swirl, a soft set wobble and a clean cut or spoon mark.
- For: Rice pudding is still a flat pale smear (round 13, unresolved). dessert-bowl is 10% of Dessert 0 and 25% of Wild 100; plated-dessert 21% and 14%. Pudding and custard bases are shapeless pools today.
- Real world: Rice pudding: a creamy mound with a skin, a spoon dent, visible grain texture, cinnamon fleck. Creme caramel: a wobbling dome, amber sauce running down the side. Panna cotta: a pale tall dome that sags slightly. Mousse: a spoon quenelle with a smooth top. Crumble bake: lumpy golden crumbs over bubbling fruit. Parfait: layered cut face.
- Variants (6): rice pudding mound with spoon dent; creme caramel dome with caramel run; panna cotta dome; mousse quenelle; crumble-topped fruit bake, lumpy; parfait layers cut face (3 bands as separate roles).
- Size (cm, l x w x h): rice mound 9.0 x 9.0 x 4.0 (fills the bowl), creme caramel 7.0 x 7.0 x 4.0, mousse quenelle 5.5 x 3.0 x 2.8, crumble 10.0 x 10.0 x 3.0.
- Replaces: mash:risotto dessert mound and ricePudding() path in build.ts, dessert-bowl fills, puree.

### G4 Proteins (cooked forms)

#### Steak, cooked cuts (steak-set)

**Recognition cue:** Dark seared crust with grill marks, a pink centre in each slice and a visible fat cap.
- For: steak:steak 5.6% of ideas (70% of all steak use is the one sliced steak), steak:cube 2.3%, mince. Round 13 follow-up fixed the colour; the form is still one slicedSteak() recipe.
- Real world: Seared striploin: dark brown crust, a creamy fat cap, even pink centre, crosshatch grill marks optional. Sliced on the bias: 6 to 7 slices fanned, pink face toward the camera, crust edge dark. Medallion: round, tied, thick. Cubes: seared on every face, pink inside, edges irregular. Mince: browned clumps with crisp bits. Strips for stir-fry: seared, thin.
- Variants (9): striploin, whole, fat cap; medallion (round, thick); sliced fan, bias cut; sliced shingled, thick cut; seared cube (bite size, uneven); rough chunk (stew size); stir-fry strip; pan-crumbled mince clump; mince heap.
- Size (cm, l x w x h): steak 14.0 x 8.0 x 2.5, medallion 6.5 x 6.5 x 3.0, cube 2.45, strip 6.0 x 1.2 x 0.8, mince clump 2.5.
- Replaces: slicedSteak(), steak:cube, steak:mince in elements.ts (roles steak..., skin kind steak: pale = inside, green = crust).

#### Chicken, cooked cuts (chicken-set)

**Recognition cue:** Golden-brown skin with a stippled texture, a pale white fibrous cut face, a drumstick bone end when it is the dish.
- For: chicken:slice 3.9%, torn 1.9%, drumstick 0.4% of ideas; slice is 62% of chicken use. Slices are one flat sliced breast, torn is one blob. No whole drumstick unless it is the dish.
- Real world: Roast breast sliced: a golden skin edge, a white fibrous cut face with a damp sheen. Thigh: boneless, skin-on, scored, glossy crisp skin. Pulled: long loose fibres in a clump. Torn chunk: ragged with visible grain. Cube: golden outside, white inside. Goujon strip: breaded or seared strip.
- Variants (7): sliced breast fan, skin edge; boneless thigh, skin-on, scored; pulled / shredded clump; torn chunk with grain; golden cube; strip (stir-fry or goujon); drumstick (keep, only when it is the dish).
- Size (cm, l x w x h): breast slice 8.0 x 5.0 x 1.2, thigh 11.0 x 7.0 x 3.0, torn 4.0 x 1.5 x 1.2, cube 2.4, strip 6.5 x 1.5 x 1.2.
- Replaces: slicedBreast(), tornChicken(), chicken:cube, chicken:mince in elements.ts (roles chicken..., never pink).

#### Salmon forms (salmon-set)

**Recognition cue:** Orange flesh with white fat lines (the pale stripes), a thin skin edge and flaky layers.
- For: salmon:fillet 2.6%, ribbon 1.6%, cube 1.5%, slice 1.1%, flake 0.5% of ideas. Strips and slices look alike (and pepper strips look the same, 27 Nov). Fillet is salmonFillet() in forms/salmon.ts, one shape.
- Real world: Seared fillet: crisp bronze skin side, pale pink-orange flesh with white albumin lines, flakes layered on the cut side (myomere ridges). Sashimi slice: translucent coral rectangle with fine white fat lines. Smoked ribbon: thin folded sheet, glossy. Flake: a layered chunk that falls apart along white lines. Tartare cube: small glossy dice.
- Variants (7): seared fillet, skin up; seared fillet, skin side down (flesh up, flaking); sashimi / crudo slice with fat lines; smoked ribbon folded; flaked chunk, layered; tartare cube; confit flake pair.
- Size (cm, l x w x h): fillet 12.0 x 5.0 x 2.5, slice 7.5 x 3.5 x 0.3, ribbon 6.0 x 2.0 x 1.0, flake 2.0, cube 2.2.
- Replaces: salmonFillet(), salmon slice/ribbon/flake/cube in elements.ts (roles salmon..., skin kind salmon).

#### Egg forms (egg-set)

**Recognition cue:** White with a lacy browned edge around a round domed yolk with a highlight; halves show a yolk ring.
- For: eggs:omelette 3.4% and fried egg 2.0% of ideas; half only 0.2%. One fried egg shape (friedEgg() in elements.ts) with one yolk, one omelette fold.
- Real world: Sunny-side up: round yolk, wobbly white, a crisp lacy brown edge, slight puff. Over-easy: yolk covered by a thin white fold. Soft-boiled half: jammy orange yolk with a ring, white cut face. Poached: loose white wisps round a yolk dome. Soft scramble: curds, glossy, uneven. Omelette: golden fold with a pale seam.
- Variants (7): sunny-side up, lacy edge; sunny-side up, rounder neat white; over-easy; soft-boiled half, jammy yolk; poached egg; soft scramble mound; omelette fold (current, finer seam).
- Size (cm, l x w x h): fried 9.0 x 9.0 x 1.4, half 6.0 x 3.0 x 4.4 (size table), poached 6.5 x 6.0 x 3.5, omelette 16.0 x 9.0 x 2.5.
- Replaces: friedEgg(), eggs:half, eggs:omelette in elements.ts (roles white, yolk).

### G5 Fruit cuts

#### Citrus cuts (orange, lemon, lime) (citrus-set)

**Recognition cue:** Segment spokes around a pale pith ring and a coloured rind band; wedges show juicy vesicle texture.
- For: orange:wheel 5.8%, lime:wedge 4.9%, lemon:wedge 3.9%, orange:wedge 3.2% of ideas. Wedge is 88% of lime and lemon use and wheel 64% of orange: the same wheel/wedge on a plate. Segments are not carried by the coded cut (cutBody with a wedge-count only).
- Real world: Wheel: a thin ring of rind, white pith, then 8 to 10 flesh segments with membrane spokes and a pale hub; juice vesicles glisten. Wedge: a curved rind back, white pith, two or three segment faces. Half-wheel: a half-moon. Supreme segment: skinless crescent of flesh, no membrane. Twist: spiral of peel. Zest: thin curls. Seeds: a few pale seeds in lemon and lime wedges.
- Variants (8): wheel with segments and spokes; half-wheel (half-moon); wedge with rind and pith; wedge squeezed, partly curled; supreme segment pair; peel twist; zest curls, small scatter; cheek (lime half, cut face up).
- Size (cm, l x w x h): orange wheel 7.5 x 7.5 x 0.6, lemon wheel 5.5 x 5.5 x 0.3, lime wheel 4.5 x 4.5 x 0.3, wedge 4.0 to 5.5 x 2.4 to 2.8 x 2.4 to 2.8; model once at orange size, scale per fruit.
- Replaces: cutElement wheel/wedge/half for orange, lemon, lime (roles orangeWheel, limeWedge etc., skin flesh with pale/green; one generic asset, manifest maps the roles per fruit).

#### Watermelon cuts (watermelon-set)

**Recognition cue:** Red flesh with dark seeds and a thin white rind line then green skin.
- For: watermelon:cube is 8.1% of ideas and it is the only watermelon form (625 of 625 uses). Every watermelon plate is the same cube.
- Real world: Cube: crisp square edges, shiny cut faces, a few black seeds visible on one face. Ball: a scooped sphere. Slab: 1 cm thick rectangle used for crudo and steaks. Wedge: a crescent with green rind edge, thin pale band, red flesh. Triangle slice: the classic party wedge, rind attached. Rind strip: green skin, white band.
- Variants (6): cube with a seed or two; cube, rough hand-cut; melon ball; slab 8 x 5 x 1 (crudo); wedge crescent with rind; triangle slice with rind and seeds.
- Size (cm, l x w x h): cube 3.0, ball 3.0, slab 8.0 x 5.0 x 1.0, wedge 8.0 x 4.0 x 3.5.
- Replaces: watermelon:cube in elements.ts (skin kind melon; seeds are painted: watermelon form tests apply).

#### Strawberry cuts (strawberry-set)

**Recognition cue:** Heart silhouette with a green calyx, seeds on the skin and a pale-core cut face.
- For: strawberry:half 5.5% (68% of strawberry use), slice 2.6%. One half (a lathe cut) and one slice.
- Real world: Half: a heart-shaped cut face, white pith core, red radiating flesh, a pale ring under the skin, calyx leaf on top (or hulled). Fan: slices cut nearly through, fanned. Quartered: wedge. Whole with calyx. Diced: 5 mm cubes.
- Variants (6): half, hulled, heart cut face; half with calyx leaves on; fanned strawberry; quarter; whole with calyx; diced scatter.
- Size (cm, l x w x h): half 3.5 x 1.7 x 4.0 (laid 3.5 x 2.5 x 1.7), fan 4.5 x 3.0 x 1.6, quarter 3.2 x 1.4 x 1.4.
- Replaces: strawberry:half, strawberry:slice (family berry-flesh).

#### Blueberries and grapes (berry-grape)

**Recognition cue:** Blueberry with a star crown and a dusty bloom; grape with a stem nub and a glossy skin.
- For: blueberries:berry 7.4% and grapes:berry 7.1% of ideas, each a single form (569 and 555 uses). Every blueberry is the same sphere.
- Real world: Blueberry: slightly flattened sphere, a five-point star crown at the top, matte blue bloom, size varies 10 to 15 mm, some slightly squashed. Grape: oval, a small stem scar, taut skin, glossy; half grape shows a flesh face with seed shadow; cluster of three on a green stem.
- Variants (6): blueberry, three sizes; blueberry, squashed / burst; blueberry heap of five (merged); grape whole with stem scar; grape half, seeds showing; grape trio on stem.
- Size (cm, l x w x h): blueberry 1.2, grape 1.8 x 1.6, heap 3.5 x 3.0 x 1.6.
- Replaces: oneBlueberry() in forms/blueberries.ts, grapes:berry (keep role names blueberries:berry, grapes:berry).

#### Avocado cuts (avocado-set)

**Recognition cue:** Dark skin with green-to-yellow flesh and the round pit hole, or a fanned set of slices.
- For: avocado:slice 6.4% of ideas (85% of avocado use), cube 1.1%, smash. Half is banned in composed dishes.
- Real world: Slices: crescent strips with dark skin on one edge and ripe yellow-green flesh grading to deep green. Fan: five slices attached at the top, fanned. Cube: 1.5 cm dice, soft edges. Smash: chunky mash with visible lumps, never a smooth dome. Quarter peeled.
- Variants (6): crescent slice, skin on; peeled slice, slightly curved; fan of five; cube, soft edges; chunky smash mound; slice laid flat, thick cut.
- Size (cm, l x w x h): slice 8.0 x 3.0 x 0.6, fan 9.0 x 5.0 x 0.8, smash 8.0 x 8.0 x 3.0.
- Replaces: avocado slice/cube/smash in elements.ts (roles avocadoSlice..., skin flesh; green = dark skin colour).

#### Apple cuts (apple-set)

**Recognition cue:** Star-shaped core with seed pockets in the cut face, a red or green skin line.
- For: apple:slice 4.2%, wedge 2.0%, cube 0.8% of ideas, cut by the shared cutBody recipe (same recipe as pear, peach, tomato).
- Real world: Wedge: red skin back, cream flesh, a star-shaped core channel with 1 or 2 brown seeds. Thin half-moon slice with a core notch. Round slice (cross-section) showing the star core. Matchsticks. Dice. Baked half: caramelised, wrinkled skin.
- Variants (6): wedge with core channel and seeds; half-moon slice; round cross-section slice with star core; matchstick bundle (julienne); dice scatter; baked half, wrinkled skin.
- Size (cm, l x w x h): wedge 5.5 x 3.0 x 2.5, slice 7.5 x 5.5 x 0.4, round slice 7.0 x 7.0 x 0.5, match stick 5.0 x 0.5 x 0.5.
- Replaces: cutElement wheel/wedge/slice/cube for apple (family apple-flesh).

#### Pear cuts (pear-set)

**Recognition cue:** Teardrop silhouette, a cored half with a small seed cavity and a stem nub.
- For: pear:slice 3.4%, half 2.1%, cube 0.9% of ideas; the half is the dessert hero (Poires Belle Helene).
- Real world: Poached half: teardrop with a stem end, a scooped core cavity, creamy flesh with a faint glaze, a thin skin edge. Fan-sliced half. Quarter with the core cut out. Long teardrop slice. Brown bruise freckles are a no.
- Variants (5): poached half, cored; half, sliced and fanned; quarter, cored; long teardrop slice; dice.
- Size (cm, l x w x h): half 9.5 x 7.0 x 3.5, slice 6.0 x 4.0 x 0.4.
- Replaces: cutElement half/slice/cube for pear (family pear-flesh).

#### Peach cuts (peach-set)

**Recognition cue:** Fuzzy blush skin with a stone dimple in the cut half and red flesh near the stone.
- For: peach:slice 3.1%, wedge 2.8%, half 1.7%, cube 0.9% of ideas. Round 12 part 3 turned the half cut-face-down because the pit cavity read as an empty cup.
- Real world: Half: a velvety blushed skin, deep orange-red radiating from a stone cavity on the cut face (a dimple, not a cup). Roasted half: caramelised, slumped, glossy. Wedge: skin edge, a slit where the stone was. Thin slice. Stone-in whole with a cut made.
- Variants (6): half, cut face up, shallow stone dimple; roasted half, cut face down, caramel top; wedge with skin; thin slice; cube; whole peach with bite cut.
- Size (cm, l x w x h): half 7.0 x 3.5 x 6.8 (laid 7.0 x 6.8 x 3.5), wedge 5.5 x 3.0 x 2.8.
- Replaces: cutElement half/wedge/slice/cube for peach (family peach-flesh).

### G6 Veg, dairy and the universal cut kit

#### Garlic (garlic-chips)

**Recognition cue:** Thin, curled, golden-brown crisp with a translucent edge.
- For: garlic:chip is 6.2% of ideas and the only garlic form (475 of 475). Garlic is never a bulb.
- Real world: Fried chip: thin oval slice, curled at the edge, golden with a pale centre, brittle. Minced garlic: tiny irregular grains. Crushed: a split flattened clove segment. Sliced raw: pale cream, flat.
- Variants (5): chip flat, golden; chip curled; chip folded over; minced garlic scatter; sliced raw, pale.
- Size (cm, l x w x h): chip 1.6 x 1.2 x 0.12, minced scatter 3.0 x 2.0 x 0.2.
- Replaces: garlic:chip in elements.ts (role garlic chip, family garlic-chip).

#### Potato cuts (potato-set)

**Recognition cue:** Crisp golden crust with a fluffy white inside; skin-on wedges show a brown skin strip.
- For: potato:wheel 2.7% of ideas (45% of potato use), whole 1.1%, cube 0.7%, fries 0.5%, wedge 0.2%. Cubes and wedges come from one rounded cutBody, the same recipe as the fruit.
- Real world: Roast wedge: skin-on, crisp golden edges, fluffy white inside, a scored top. Roast cube: irregular with crisp corners. Hasselback: a fan of thin slices attached at the base. Smashed potato: crisp lacy edge, flat. New potato half: thin skin, creamy yellow cut face. Fries: straight golden sticks with blisters. Gratin slices: thin overlapping scallop.
- Variants (8): roast wedge, skin on; roast cube, irregular; hasselback fan; smashed potato, lacy edge; new potato half; fries, skin-on; gratin slice scallop (thin, overlapping); wheel, thick.
- Size (cm, l x w x h): wedge 6.0 x 3.0 x 3.0, cube 2.45, hasselback 8.0 x 4.5 x 3.0, smashed 7.0 x 6.5 x 1.5, new half 5.0 x 3.5 x 2.0, fries 7.5 x 1.2 x 1.2.
- Replaces: cutElement wedge/cube/wheel for potato, potato:fries, potato:whole (role potato..., skin kind potato).

#### Pepper cuts (pepper-set)

**Recognition cue:** Glossy skin with a thick wall and seed ribs, or a charred strip with blistered skin.
- For: pepper:strip 3.9% of ideas (72% of pepper use). One wavy band; the user noted it looks the same as salmon strips.
- Real world: Roasted strip: blistered skin with black char patches, glossy, curled, a pale inner face. Raw julienne: thin straight sticks. Ring: a round cross-section with white ribs and seed lines. Diced. Stuffed half: boat shape with filling room.
- Variants (6): roasted strip, blistered and curled; roasted strip, torn wide; raw julienne bundle; ring, cross-section; dice; half boat (stuffed).
- Size (cm, l x w x h): strip 7.0 x 1.6 x 0.4, julienne 6.0 x 0.5 x 0.5, ring 6.0 x 6.0 x 0.4, half 9.0 x 4.5 x 5.0.
- Replaces: pepperStrip(), pepperHalf(), pepper:slice in elements.ts (skin kind pepper).

#### Onion cuts (onion-set)

**Recognition cue:** Concentric translucent rings with a papery outer layer.
- For: onion:wheel 4.7% (77% of onion use), ring 1.4%.
- Real world: Ring: concentric translucent layers with a violet edge, thin. Petal: one curved layer. Half-moon slice. Brunoise dice. Caramelised strands: a glossy brown tangle. Pickled red slivers: hot-pink curl. Scallion ring (see garnish).
- Variants (6): ring set, separated rings; petal layers; half-moon slice, thin; brunoise scatter; caramelised strand heap; pickled sliver curl.
- Size (cm, l x w x h): wheel 7.0 x 7.0 x 0.4, half-moon 7.0 x 3.5 x 0.3, brunoise 4.0 x 3.0 x 0.4, strand heap 6.0 x 5.0 x 2.0.
- Replaces: onionRing(), onion:wheel in elements.ts (family onion-flesh).

#### Tomato cuts (tomato-set)

**Recognition cue:** Glossy skin and the seed chambers in jelly on the cut face, a green calyx on whole ones.
- For: tomato:wedge 2.4%, wheel 1.8%, halfmoon 1.0%, half 0.4%. All four from one cutBody tomato.
- Real world: Wedge: thin red skin edge, juicy walls, gel pockets with seeds, a green calyx on one end. Cherry half: cut face showing locules and seeds. Wheel: 4-chamber cross-section. Roasted half: slumped, blistered skin, glossy. Concasse dice: skinless. Vine cherry sprig.
- Variants (6): wedge with locules and seeds; cherry half, cut face up; wheel with chambers; roasted half, blistered; concasse dice scatter; cherry whole on a vine stub.
- Size (cm, l x w x h): wedge 4.0 x 3.0 x 3.0, cherry 2.5 x 2.5 x 2.2, wheel 6.5 x 6.5 x 0.6.
- Replaces: tomatoWedge(), tomatoHalfmoon(), tomato:wheel/half (roles tomato_seed, tomato_calyx, family tomato-flesh).

#### Cheese forms (no cartoon wedge) (cheese-set)

**Recognition cue:** Real wedge with a rind, holes on a swiss slice, a crumbly cut face, a melted edge.
- For: cheese:crumble 3.1% of ideas, wedge 2.8%, slice 1.0%, cake 0.3%, shaving in the garnish layer. Crumble is a 0.6 to 0.85 cm lump (crumble() in elements.ts); the board wedge is one shape.
- Real world: Slice: thin square or rectangle, soft corners, a cut edge. Shaving: thin curl of parmesan with crystal flecks. Crumble: feta blocks, goat cheese clumps, uneven. Grated: a loose nest of strands. Melted: a pool with pull. Board wedge: a rind, a cut face, never holes. Halloumi: a thick slab with brown grill marks. Torn mozzarella: soft ragged white pieces.
- Variants (10): thin slice, square; folded slice; parmesan shaving curl; feta crumble blocks (merged scatter); goat cheese crumble clumps; grated nest; melted pool with a pull; board wedge with a rind (soft-ripened); halloumi slab, grill marks; torn mozzarella pieces.
- Size (cm, l x w x h): slice 5.0 x 4.0 x 0.5, shaving 4.0 x 1.5 x 0.12, crumble 1.3, nest 5.0 x 5.0 x 2.0, wedge 8.0 x 6.0 x 4.0, halloumi 7.0 x 4.0 x 1.2.
- Replaces: cheeseWedge(), cheeseShaving(), cheese:slice/crumble/cube in elements.ts (roles cheese_body, skin pores or flesh).

#### Universal cut kit (missing real-world cuts) (cut-kit)

**Recognition cue:** Each cut shows its own signature: matchsticks square, dice cubic, rounds with a clear skin ring.
- For: The kitchen has no brunoise, julienne, rough chop, ribbon, shred, crushed or segment form for any ingredient. Stews and stir-fries are one merged mass; salads reuse the same slice and wedge.
- Real world: Colour-agnostic shape kits that take any flesh role. Brunoise: 3 mm cubes in a clump. Julienne: 5 cm matchsticks, a small bundle. Rough chop: mixed 1 to 2.5 cm chunks. Ribbons: peeler strips curled in a loose S. Torn: ragged pieces with a feathered edge. Crushed: pebbly shards. Shred: fine strands. Segments: crescent flesh without membrane.
- Variants (8): brunoise clump; julienne bundle; rough chop mix (5 pieces); peeler ribbon, curled; torn pieces trio; crushed shards; shredded strands nest; segment crescents.
- Size (cm, l x w x h): brunoise clump 4.0 x 3.0 x 1.2, julienne 5.0 x 2.0 x 0.8, ribbon 8.0 x 1.8 x 0.8, rough chop piece 2.0.
- Replaces: no coded form (new forms, wiring in a later group). Manifest roleMap decides the ingredient colour.

### G7 Leaf beds and main-course kit

#### Leaves and leaf beds (leaf-beds)

**Recognition cue:** Ruffled leaf edges with a pale central rib and overlapping layers.
- For: leaves:romaine/spinach/cabbage bases are 6.2% of ideas; spinach:leaf 4.7%, cabbage:leaf 2.8%, romaine:leaf 1.8%. The bed today is a pale mound with a few big flat leaves at the edges (you asked for a big bed of leaves).
- Real world: Romaine: long leaf, a thick white midrib, ruffled frilly edge, a darker tip, heart leaves small and pale. Baby spinach: spoon-shaped, glossy, a visible vein, pale stalk. Cabbage: cupped savoy with veins, or shredded slaw ribbons. A bed: 15 to 25 leaves overlapping in layers, edges curling up, a lower pale heart showing at the middle.
- Variants (9): romaine leaf, whole; romaine heart leaf, small; baby spinach leaf, flat; baby spinach leaf, curled; savoy cabbage leaf, cupped; shredded slaw ribbons; bed: romaine torn, 22 cm; bed: spinach heap, 20 cm; bed: shredded slaw mound.
- Size (cm, l x w x h): romaine leaf 12.0 x 6.0 x 0.2, spinach 8.0 x 4.5 x 0.15, cabbage 12.0 x 8.0 x 0.3, beds 18 to 22 cm across, 3 to 5 cm high (<= 8000 triangles).
- Replaces: romaineLeaf(), spinach:leaf, cabbage:leaf, the leaves:* base builder in build.ts (roles romaine, romaine_rib, spinachLeaf; leafMap uv1 for veins).

#### Main-course bases: grain, noodle and rice (main-bases)

**Recognition cue:** Distinct grains or strands visible at plate scale, a glossy sauce coat, a nest or mound shape.
- For: Main at Wild 100 is 82% circular plate (788 of 965); 571 of those tables hold no protein and 494 are fruit, veg or cheese with no other main archetype. Rice is the only starch base (rice-bowl 6% of ideas, mash:risotto 2.8%), always one smooth mound.
- Real world: Rice mound: visible rice grains, shaped with a rice paddle, a fork ridge. Pilaf: loose separate grains, glossy. Tahdig: a crisp golden disc, lacy edge. Rice noodle nest: flat white ribbons, a tangled round nest. Spaghetti twirl: a fork-wound nest, strands showing. Pappardelle fold: wide ribbons folded. Short pasta scatter: penne or rigatoni, hollow ends.
- Variants (8): rice mound with paddle marks; loose pilaf spread; tahdig disc; rice noodle nest (flat ribbons, pho style); spaghetti twirl; pappardelle fold; short pasta scatter (penne/rigatoni); quinoa-style grain bed (small round grains).
- Size (cm, l x w x h): rice mound 11.0 x 11.0 x 4.0, tahdig 16.0 x 16.0 x 1.5, noodle nest 12.0 x 12.0 x 5.0, spaghetti twirl 9.0 x 9.0 x 5.0.
- Replaces: rice bowl mound and mash:risotto in build.ts (new forms for the noodle and pasta items: they need a driver ingredient in traits, see the wiring note).

#### Flatbread and wraps (flatbread-wrap)

**Recognition cue:** Charred bubbles, a folded edge and a visible rolled spiral on a wrap.
- For: Bread is only toast and croutons; no wrap, flatbread or roll. The world-dish list names pita, naan, injera and tortilla as NEW. Part 5 constructions (wrap, roll) are held.
- Real world: Naan: teardrop, charred blisters, a brushed sheen. Pita: round, a puffed pocket, split open. Tortilla: pale round, brown toasted spots. Flatbread (blistered): thin, bubbly, char. Injera: a spongy dimpled surface. Wrap cut across: a spiral of leaf and filling, two halves on the bias.
- Variants (6): naan teardrop, charred blisters; pita round, one half cut open; tortilla, toasted spots; blistered flatbread wedge; injera round, sponge dimples; wrap halves, filling visible at the cut.
- Size (cm, l x w x h): naan 20.0 x 11.0 x 0.8, pita 15.0 x 15.0 x 0.8, tortilla 20.0 x 20.0 x 0.3, wrap half 9.0 x 4.0 x 4.0.
- Replaces: no coded form (new; the platform packing and stack height rules in layouts.ts apply).

#### Sheet pan, skillet and baking dish (traybake-pan)

**Recognition cue:** Metal pan with a rim and handle, a browned surface, items with burnt edges.
- For: Main has no roast-tray archetype: gratin-dish, skillet-bake and stew-bowl all use a round bowl ware. A roast tray with parchment is what fruit, veg and cheese mains need.
- Real world: Sheet pan: rimmed aluminium tray with a parchment liner, browned oil spots. Skillet: cast-iron round pan, a short handle, a pour lip. Baking dish: oval ceramic with a handle ear each side, scorched bubbling edge. Used as a platform piece on a slate or board, not as a new ware.
- Variants (4): sheet pan with parchment 24 x 16; cast-iron skillet 18 cm with handle; oval baking dish with ears; small enamel roasting tin.
- Size (cm, l x w x h): sheet pan 24.0 x 16.0 x 2.0, skillet 18.0 (+ handle 10.0) x 4.5, dish 22.0 x 14.0 x 5.0.
- Replaces: no coded form (new platform pieces; mark them as ware-like for rest.ts. Check ware floor and bowlWall assumptions before you wire them).

## 5. Tier 2

### Tier 2 families (do as usage allows, in this order)

#### Cake and baked dessert slices (cake-slices)

**Recognition cue:** Layered sponge with a visible filling stripe, a crumb texture and a frosted top.
- For: butter:cake (20 uses) and cheese:cake (27 uses) are single coded cakes; desserts are 31% tart. Real dessert variety needs real bakes.
- Real world: Victoria sponge wedge: two sponge layers, jam line, cream, dusted top. Basque cheesecake: dark burnt top, creamy pale centre, a slight collapse. Brownie: fudgy square, cracked top. Shortbread finger: pale golden, a fork-pricked top. Almond cake wedge: dense, golden. Financier: little loaf brick.
- Variants (6): sponge wedge with layers; Basque cheesecake wedge; brownie square; shortbread finger pair; almond cake wedge; financier brick.
- Size (cm, l x w x h): sponge 10.0 x 5.0 x 4.8, Basque slice 9.0 x 6.0 x 5.0, brownie 5.5 x 5.5 x 3.0, shortbread 8.0 x 2.0 x 1.2.
- Replaces: butter:cake, cheese:cake in elements.ts.

#### Croutons, crostini and bread pieces (bread-extras)

**Recognition cue:** Cubes with a crisp crust and soft crumb face, or a baguette round with a crust ring.
- For: baguette:cube (crouton) 3.0% of ideas, one rounded box; no torn bread, soldiers, crostini or crumbs.
- Real world: Crouton: golden cube with a crunchy cut edge and one soft side. Torn bread: ragged, airy crumb. Crostini: small bias round. Garlic bread slice: golden with a glossy butter top. Breadcrumb scatter: small irregular crumbs.
- Variants (5): crouton cubes (set of 3); torn bread chunk; crostini round; garlic bread slice; breadcrumb scatter.
- Size (cm, l x w x h): crouton 2.2, crostini 6.0 x 4.0 x 1.0, garlic bread 10.0 x 5.0 x 1.8.
- Replaces: baguette:cube in elements.ts.

#### Broccoli cuts (broccoli-set)

**Recognition cue:** Bushy floret crown with a pale stem and tiny bud texture.
- For: broccoli:whole 3.0%, half 2.0%, crumb 1.1%. The whole head dominates (49% of broccoli use).
- Real world: Floret: a tree-like dense crown of bead buds, a thick pale stem, a small leaf. Half floret: cut face shows the branching. Charred floret: dark tips on the buds. Stem coin: pale green wheel. Crumb: tiny bud scatter.
- Variants (5): floret, small, long stem; floret half, cut face up; charred floret; stem coins; tiny bud scatter.
- Size (cm, l x w x h): floret 5.0 x 4.0 x 5.0, half 5.0 x 4.0 x 3.5.
- Replaces: broccoliHalf(), broccoliCrumb(), buildBroccoli (forms/broccoli.ts).

#### Cabbage cuts (cabbage-set)

**Recognition cue:** Tight, layered veins with a white core and a curled edge.
- For: cabbage:leaf 2.8%, roll 1.3%, wedge 1.2% of ideas.
- Real world: Charred wedge: a core wedge with layers, dark edge. Cabbage roll cut across: spiral with filling. Shredded: fine pale ribbons. Leaf cup. Braised ribbon: glossy.
- Variants (4): charred wedge with core; roll cut across, spiral; roll whole, seam down; braised ribbons.
- Size (cm, l x w x h): wedge 11.0 x 7.0 x 6.0, roll 9.0 x 4.0 x 3.5.
- Replaces: cabbage:wedge, cabbage:roll in elements.ts.

#### Butter and milk finishes (butter-dairy)

**Recognition cue:** Pale yellow block with a slightly melted corner, a curl with ridges.
- For: butter:cube 3.2%, crumble 1.8%; milk has pancake and mash only. Dairy bits are one cube, one crumble and one cream pool.
- Real world: Butter pat: a thin curl or a rough knob, glossy, melting at the edge. Curl: a rolled flake. Melted knob on a hot surface. Streusel crumble: golden lumpy patch. Yoghurt dollop with a swirl. Cream drizzle line.
- Variants (6): butter pat, melting; butter curl; melted butter knob; streusel crumb patch; yoghurt dollop; creme fraiche spoon.
- Size (cm, l x w x h): pat 2.5 x 2.0 x 0.6, curl 3.0 x 1.2 x 0.8, dollop 4.0 x 3.5 x 2.0.
- Replaces: butter:cube, butter:crumble, crumble() in elements.ts.

#### Stuffed and filled halves (stuffed-halves)

**Recognition cue:** A scooped cavity with a visible mounded filling and a browned top.
- For: Part 5 (held): stuffed vegetable halves. Only the pepper boat exists (pepper:half, with filling).
- Real world: Tomato half hollowed with a filling dome. Mushroom cap filled, a golden top. Onion half hollowed, layers visible. Each has a seam between filling and shell.
- Variants (4): tomato half, stuffed; mushroom cap, stuffed; onion half, stuffed; courgette-style boat (reuse the pepper boat).
- Size (cm, l x w x h): tomato 6.5 x 3.3 x 4.0, mushroom 4.5 x 4.5 x 3.0, onion 7.0 x 3.5 x 4.0.
- Replaces: pepperHalf pattern in elements.ts; new forms.

#### Burger and sandwich layers (burger-layers)

**Recognition cue:** Stacked bun, patty, cheese and lettuce with a sesame top.
- For: The toast layers were meant to stack into sandwiches and burgers (27 Nov). No bun, patty or sandwich layers exist.
- Real world: Bun top: domed, sesame-free, glossy golden. Bun base: flat. Patty: thick round, a dark crust, craggy edge. Melted cheese slice draped over the patty. Lettuce ruffle, tomato wheel and onion ring from the existing sets.
- Variants (5): bun top; bun base; patty, craggy; patty with draped cheese; sandwich halves stacked (cut face).
- Size (cm, l x w x h): bun 10.5 x 10.5 x 4.0 (top), patty 10.0 x 10.0 x 2.2.
- Replaces: no coded form (new forms).

#### Skewer sticks and threaded pieces (skewers)

**Recognition cue:** Alternating chunks on a thin stick with charred ends.
- For: steak, salmon, chicken skewers are 20 x 3 x 3 cm coded groups (SKEWERS in elements.ts). The threaded mixed skewer is held (Part 5).
- Real world: Bamboo stick with a pointed tip; metal flat skewer. Chunks pressed tight, char marks, a small gap between pieces, juices.
- Variants (4): bamboo skewer, tip and blunt end; flat metal skewer; chunk row of 4 (generic, role per piece); charred vegetable chunk (courgette-style).
- Size (cm, l x w x h): skewer 20.0 x 0.4 x 0.4, chunk 2.5.
- Replaces: skewer stick and SKEWERS group in elements.ts.

#### Terrine, stack and layered desserts (layered-stack)

**Recognition cue:** Clean stripes of distinct layers visible on the cut side.
- For: Part 5 constructions (held): savoury tower or terrine with the cut side showing; trifle and parfait in layers.
- Real world: Terrine slice: a rectangle with 4 clear bands, a clean knife cut. Stack: three discs of different colours. Trifle glass: bands of sponge, fruit, cream, custard.
- Variants (4): terrine slice, 4 bands; three-disc stack; glass trifle fill (bands); pressed fruit slab.
- Size (cm, l x w x h): terrine 10.0 x 3.5 x 3.5, stack 7.0 x 7.0 x 6.0.
- Replaces: no coded form (new forms).

#### Dumplings (dumplings)

**Recognition cue:** Half-moon with pleated crimps along the seam and a glossy or seared base.
- For: Dumplings are named in the world dishes and cannot be built. The pantry has no flour: a driver ingredient (milk + butter dough) must be agreed.
- Real world: Steamed dumpling: pleated half-moon with a pale translucent skin and a pinch crest. Pan-fried gyoza: a crisp bronze base with a pale top. Wonton: a folded square with floating tails.
- Variants (3): steamed pleated half-moon; pan-fried gyoza, crisp base; wonton in a fold.
- Size (cm, l x w x h): dumpling 6.5 x 3.5 x 3.0, wonton 5.5 x 5.5 x 2.5.
- Replaces: no coded form (new forms).

#### Single-leaf forms (kitchen-extras)

**Recognition cue:** One clear leaf or garnish with its own vein pattern.
- For: spinach:leaf (4.7%) and romaine:leaf (1.8%) are one coded leaf each, and a bed is built from them. Extra leaf shapes that read differently when the leaf is a topping, not a bed.
- Real world: Wilted spinach leaf folded over itself, darker and glossy. Romaine heart quarter: a small tight wedge of pale inner leaves.
- Variants (2): wilted spinach fold; romaine heart quarter.
- Size (cm, l x w x h): spinach fold 4.0 x 3.0 x 0.6, romaine quarter 8.0 x 3.0 x 3.0.
- Replaces: spinach:leaf, romaine:leaf (as variants).

#### Rice and grain close-up pieces (rice-detail)

**Recognition cue:** Individual grains with rounded ends, a sticky clump and a glossy sheen.
- For: rice:cube (the rice portion) and the rice bowl are one smooth coded mound.
- Real world: Sushi-style nigiri rice block; rice ball (onigiri) with a nori strip; a rice cake square; sticky rice dome with a seam; rice grain scatter.
- Variants (4): nigiri block; onigiri triangle with nori band; crisp rice cake square; rice grain scatter patch.
- Size (cm, l x w x h): nigiri 6.0 x 3.0 x 2.5, onigiri 7.0 x 7.0 x 3.0.
- Replaces: rice:cube.

## 6. Tier 3

### Tier 3 families (blocked or low yield)

#### Nuts, seeds, olives and pomegranate (new-pantry-bits)

**Recognition cue:** Pomegranate arils as glossy red jewels; olives with a pimento end; nuts with a shell seam.
- For: The pantry has 31 ingredients and no nuts, seeds, olives or pomegranate: world dishes name them as missing. Needs new pantry entries (traits, family, size table).
- Real world: Pistachio slivers: green and pale inside. Olives: oval, a glossy skin, a pit hole. Sesame: tiny pale seeds. Pomegranate seeds: translucent ruby arils. Barberries: tiny red tart berries.
- Variants (5): pistachio sliver scatter; olive, whole and halved; sesame scatter; pomegranate aril cluster; barberry sprinkle.
- Size (cm, l x w x h): pistachio 1.0, olive 2.2 x 1.5, aril 0.5.
- Replaces: no coded form (needs new pantry ingredients).

#### Sushi and gimbap (sushi-gimbap)

**Recognition cue:** Rice cylinder with a nori ring and a visible fish or vegetable core.
- For: Later dish variety (27 Nov). No nori, no roll cut across.
- Real world: Maki roll cut: nori ring, white rice, filling dots. Gimbap slice: the same with sesame sheen. Nigiri: rice block with a slice draped over.
- Variants (3): maki cut, 6 slices in a row; gimbap slice with sesame; nigiri.
- Size (cm, l x w x h): maki slice 3.0 x 3.0 x 2.5.
- Replaces: no coded form.

#### Sundae and dessert glassware (sundae-glass)

**Recognition cue:** Tulip glass with a stem and layered contents seen through it.
- For: Ice cream sundae (27 Nov); glass-drink is 2.1% of ideas, one glass family in kit/glass.ts.
- Real world: Coupe glass, tall sundae glass with a short stem, a rippled tumbler. Layers of fruit, cream and sauce show through glass (see-through role).
- Variants (4): coupe; sundae tulip glass; rippled tumbler; ramekin.
- Size (cm, l x w x h): coupe 10.0 x 10.0 x 9.0, ramekin 8.0 x 8.0 x 4.5.
- Replaces: kit/glass.ts, ware.ts (planner needs a height function for each: see the prompt).

#### Plates, platters and bowls (ware-variety)

**Recognition cue:** Distinct plate shapes: a rim, a coupe, a bowl with a foot ring.
- For: Ware today: plate 36.9%, slate 25.7%, bowl 17.3%, board 12.5% (of all 7,720 runs), all round lathe shapes except the board. Only do this where it relieves repetition, because it needs planner support (floor height, bowlWall).
- Real world: Coupe plate (no rim), square plate, oval platter, rimmed wide bowl, tapas dish, wooden round board, slate rectangle.
- Variants (5): coupe plate; square plate; oval platter; wide rimmed bowl; round wood board.
- Size (cm, l x w x h): plate 24.0 to 28.0, bowl 20.0 to 24.0.
- Replaces: ware() in kit/ware.ts.

#### Crushed ice, ice and drink garnish (crushed-ice)

**Recognition cue:** Translucent angular shards with bright edges.
- For: Ice cubes in drinks are one cube; no crushed ice or garnished rims.
- Real world: Crushed ice: translucent chunky shards in a heap. Cube with cracks. Fruit wheel on a rim and a straw.
- Variants (3): crushed ice heap; cracked cube; straw (paper).
- Size (cm, l x w x h): heap 7.0 x 7.0 x 4.0.
- Replaces: ice cubes in kit/glass.ts.

#### Pasta and noodle shapes (pasta-extras)

**Recognition cue:** Distinct shapes (spiral ridges, tube ends, ribbon twists) with a sauce sheen.
- For: More than the main-bases nests: shells, gnocchi and ramen coil.
- Real world: Shells: a curled cup shape with ridges. Gnocchi: small pillows with fork ridges. Ramen: wavy yellow coil.
- Variants (3): shells scatter; gnocchi pillows; ramen coil.
- Size (cm, l x w x h): shell 3.0 x 2.0 x 1.5, gnocchi 3.0 x 1.8 x 1.4.
- Replaces: no coded form.

#### Pastries, cookies and croissant (pastry-bakes)

**Recognition cue:** Croissant crescent with visible layers, cookie with chips and a cracked surface.
- For: butter:pastry is one coded fold (23 uses).
- Real world: Croissant: layered crescent. Puff-pastry square. Cookie with cracked top. Danish spiral.
- Variants (4): croissant; puff pastry square; cookie; danish spiral.
- Size (cm, l x w x h): croissant 12.0 x 7.0 x 4.0, cookie 7.0 x 7.0 x 1.2.
- Replaces: butter:pastry.

## 7. Coverage: every pantry ingredient

| Ingredient | Forms today | Real-world cuts added | Asset families |
|---|---|---|---|
| apple | slice, wedge, cube, half, whole | core-star slice, matchstick, baked half | apple-set, cut-kit |
| pear | slice, half, cube, whole | poached cored half, fan, quarter | pear-set |
| peach | slice, wedge, half, cube | roasted half, stone dimple, thin slice | peach-set |
| orange | wheel, wedge | half-wheel, segments (supreme), twist, zest | citrus-set |
| lemon | wheel, wedge, half, whole | segments, twist, zest | citrus-set |
| lime | wheel, wedge, half, whole | cheek, zest, wedge squeezed | citrus-set |
| strawberry | half, slice | fan, quarter, hulled heart, diced | strawberry-set |
| watermelon | cube | ball, slab, wedge with rind, triangle | watermelon-set |
| tomato | wheel, wedge, half, halfmoon | cherry half, roasted half, concasse, vine | tomato-set |
| onion | wheel, ring | petal, half-moon, brunoise, caramelised, pickled | onion-set, cut-kit |
| pepper | slice, strip, half, whole | julienne, ring, dice, torn roasted strip | pepper-set, cut-kit |
| avocado | slice, smash, cube (half banned) | fan, crescent with skin, peeled slice, chunky smash | avocado-set |
| grapes | berry, half | half with seeds, trio on stem | berry-grape |
| blueberries | berry | crowned sizes, burst, heap | berry-grape |
| mushroom | slice, half | keyhole slice, seared half, quarter, sauteed, button | mushroom-cut |
| cabbage | leaf, wedge, roll | shredded, charred wedge, roll cut across | leaf-beds, cabbage-set |
| spinach | leaf | curled leaf, wilted fold, heap bed | leaf-beds, kitchen-extras |
| romaine | leaf | heart leaf, torn bed, quarter | leaf-beds, kitchen-extras |
| broccoli | whole, half, crumb | small floret, charred, stem coins | broccoli-set |
| potato | wedge, cube, wheel, fries, whole, mash, rosti | hasselback, smashed, new-potato half, gratin slices | potato-set |
| garlic | chip | curled chip, minced, sliced raw | garlic-chips |
| salmon | fillet, slice, cube, ribbon, flake, skewer | sashimi slice, confit flake, skin-down fillet | salmon-set |
| steak | steak (sliced), cube, mince, skewer | medallion, strip, rough chunk, mince clump | steak-set |
| chicken | slice, cube, torn, mince, drumstick, skewer | thigh, pulled, strip (drumstick only when it is the dish) | chicken-set |
| eggs | egg (fried), half, omelette | over-easy, soft-boiled half, poached, scrambled | egg-set |
| cheese | slice, cube, shaving, crumble, wedge, cake | grated, melted, halloumi slab, torn mozzarella, folded slice, goat crumble | cheese-set, cake-slices |
| butter | cube, crumble, pastry, cake | pat, curl, melted knob, streusel | butter-dairy, cake-slices |
| milk | pancake, mash, pool, glass | crepe, silver-dollar, yoghurt dollop | pancake-crepe, butter-dairy |
| rice | cube (portion), bowl mound, risotto | pilaf, tahdig, noodle nest, grain bed, rice cake | main-bases, rice-detail |
| baguette | toast, cube (crouton) | sourdough, ciabatta, bias baguette, torn, crostini, flatbread, wrap | toast-bread, bread-extras, flatbread-wrap |
| sauce (pool, not a hero) | pools (12 sauces) | swoosh, brush, comet, arc, drizzle, splatter | sauce-marks |

Lime, lemon and orange share one generic asset (citrus-set). The universal cut kit (brunoise, julienne, rough chop, ribbons, torn, crushed, shred, segments) is colour-agnostic: the manifest maps its roles to whichever ingredient asks for the cut.

## 8. Rules the assets must respect

- Colours vibrant, never muddy: model shape only, do not bake colour. A band map in uv.x lets the shader paint the flesh.
- Cheese is never a cartoon wedge with round holes. Use slices, shavings, crumbles, grated, melted, torn, a halloumi slab, or a board wedge with a rind. Not Swiss-style holes, and no blue-vein cheese (the veins muddy).
- Meat in a cooked colour: modelled seared, the pink only on a cut face (the steak skin has pale for the inside and green for the crust). No whole drumstick unless the drumstick is the dish.
- Garlic is never a bulb. A pepper is never a lone whole pepper. Avocado half is banned in composed dishes.
- No Rapier physics, no new physics. Resting stays rest.ts.
- Wiring a new form (not a variant) means a new entry in traits.ts (forms), the size table, elementLooks, and BUILDABLE_FORMS. That can move variety numbers. Do it only in the wiring step and never lower a variety limit.

## 9. Session order

Updated after the direction change: the hero track replaces the remaining old garnish groups.

1. G1 Proof (done) and the old G2 finishing pieces (done): kept as supporting parts.
2. Hero support (multi-part GLBs with slots, slot fill from table ingredients, hero archetypes behind the assets flag), then every hero group in order, H1 to H43 (sections 0.2 and 0.6).
3. The old G3 to G7 groups and Tier 2/3 do NOT run on their own. Build one of their parts only when the hero being built needs it (for example the bun and patties inside the burger, a tart shell inside the fruit tart).
4. Tier 3 only after you decide on new pantry ingredients and ware.
