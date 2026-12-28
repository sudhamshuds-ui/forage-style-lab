# Blender assets: progress

Branch `blender-assets`, started from `fbf6c1c` (the user's choice on 15 Dec 2026: `main` did not have round 13 yet). List: `blender-asset-list.md`.

## Done

| Group | Family | Variants | Triangles | File | Used by |
|---|---|---|---|---|---|
| 1 | herb-garnish | 7 | 160 to 922 | 93 KB | the garnish layer's herbs and chives |
| 1 | scoop-set | 5 | 2,112 to 2,496 | 270 KB | quenelle:ice-cream, quenelle:custard |
| 1 | mushroom-cut | 9 | 1,020 to 1,424 | 279 KB | mushroom:slice (v01 v02 v03 v07), mushroom:half (v04 v09); v05 (half face down), v06 (quarter) and v08 (whole button) are kept for later |
| 2 | tuile-crisp | 8 | 470 to 1,628 | 202 KB | tuile:pastry (v01 v02 v03 v06 v07), tuile:caramel (v04 v05); v08, the spun nest, is kept for later |
| 2 | cream-set | 5 | 1,464 to 2,496 | 241 KB | whip:cream (v01 to v04); v05, the piped line, is kept for later (the same part caps a drink) |
| 2 | sauce-marks | 8 | 840 to 2,176 | 289 KB | smear:* (v01 to v04), puree:* (v06 v07); v05, a drizzle, and v08, a splatter, are kept for later (the words say "a swipe of sauce") |
| 2 | garnish-micro | 8 | 110 to 672 | 86 KB | the garnish layer's oil drops, gels, microherbs and rings |

## Heroes (the priority since 15 Dec; the old groups 3 onward do not run)

<!--HEROES-->
129 heroes were modelled and wired (H1 to H43); the final round below dropped 6 and added risotto, so 124 are live. Next: nothing left in section 0; see Open.

| Group | Heroes |
|---|---|
| H1 | burger, eggs-benedict, cake-slice |
| H2 | burrito-cut, croissant, stuffed-vegetable |
| H3 | traybake, pancake-stack, fruit-tart |
| H4 | taco, sandwich, waffle |
| H5 | sundae, parfait, baked-fruit |
| H6 | sushi-roll, dumplings, quiche-pie |
| H7 | ramen, grain-bowl, soup-bread |
| H8 | pizza, wrap, kebab |
| H9 | salad-bowl, omelette, shakshuka |
| H10 | loaded-potato, caprese-stack, fruit-cheese-board, muffin |
| H11 | ice-lolly, sorbet-coupe, tempura |
| H12 | bao, churros, smoothie-bowl |
| H13 | fruit-platter, pretzel, cinnamon-roll |
| H14 | hot-dog, fruit-loaf, macarons |
| H15 | avocado-toast, club-sandwich, ribs |
| H16 | spring-rolls, tiramisu, fries-cone |
| H17 | gelato-cone, milkshake, watermelon-wedge |
| H18 | baklava, bruschetta, nachos |
| H19 | onion-rings, sashimi, falafel |
| H20 | eclair, deviled-eggs, soft-egg-soldiers |
| H21 | mushroom-toast, ravioli, chicken-wings |
| H22 | roast-chicken, crepes, donut |
| H23 | scone, pie-slice, charred-broccoli |
| H24 | toffee-apple, bento, quesadilla |
| H25 | french-toast, shawarma, coleslaw |
| H26 | fried-rice, mochi, pavlova |
| H27 | cheesecake-jar, curry-rice, croque-monsieur |
| H28 | katsu, cheese-fondue, enchiladas |
| H29 | granola-bowl, guacamole-chips, samosa |
| H30 | onigiri, salmon-veg, calzone |
| H31 | breakfast-plate, bagel-lox, pad-thai |
| H32 | fish-tacos, panna-cotta, crumble |
| H33 | gnocchi, pierogi, baked-eggs |
| H34 | garlic-bread, cabbage-rolls, pot-pie |
| H35 | chili-bowl, lemon-meringue, fajitas |
| H36 | ratatouille, biryani, chicken-waffles |
| H37 | meatballs, lasagne, paella |
| H38 | poutine, scotch-egg, rice-pudding |
| H39 | fish-chips, mac-cheese, poke-bowl |
| H40 | spanakopita, steak-eggs, arancini |
| H41 | creme-brulee, dosa, rosti-egg |
| H42 | shepherds-pie, steak-frites, carbonara |
| H43 | shakshuka-toast, bibimbap |
<!--/HEROES-->

How a hero is made:
- Model: `assets-src/heroes_hNN.py` on `hero_kit.py` (shapes, slots, the solid check). Run `blender -b --factory-startup -P assets-src/heroes_hNN.py -- --only <id>`; it writes `public/assets/food/hero-<id>.glb`, and deletes it when a check fails.
- Data: one entry in `src/dishes/compose/heroList.ts` (slots, fills, words, variants). Rules and picker: `heroes.ts`. Words: `heroIdea.ts`. Putting it together: `heroBuild.ts`. Shell paint by role: `heroLooks.ts`.
- Check: `HERO=<id>,<id> npx vitest run src/dishes/compose/hero.qa.test.ts`; without HERO it also runs the variety and construction sweeps with the assets on.
- Links: `&assets=1&hero=<id>&variant=N` cooks that hero whenever the table can be one (for checking; a normal link lets the picker choose).
- Screenshots of every round are in the Figma file "Forage", page "Hero dishes (Blender)", one section a round.
- Photo check: not every hero had one. Commons limits how fast photos can be fetched, so about 85 of the 129 were held against a real photo, and the rest were judged from how the dish is known to look. Without a usable photo: bao, churros, pretzel, fruit-loaf, club-sandwich, baklava, nachos, bruschetta, eclair, crepes, ice-lolly, sorbet-coupe, fries-cone, watermelon-wedge, ratatouille, pavlova, cheese-fondue, onigiri, bagel-lox, pad-thai, fish-tacos, fajitas, spanakopita, poutine, scotch-egg, steak-eggs, steak-frites, and some of H1 to H10.
- `assets.test.ts` and `placed.test.ts` (Groups 1 and 2's pieces) now pick with heroes off, as they check the plated dishes; their limits are as they were.

## Final round (G1 to G12, `claude-prompt-blender-final.md`)

How it works now:
- Board cells and their exact links: `golden/boards.json` (read off the Figma boards' labels). Locked dishes: `golden/manifest.json`, checked by `golden.qa.test.ts` (run after every group).
- New shared pieces: `fill-bits`, `fill-mass`, `leaf-forms`, `salmon-cut` (GLBs, scripts in `assets-src/`), placed and painted by `compose/fillings.ts`. Hero models redone in `assets-src/heroes_final_*.py`.
- New slot fields: `mass`, `into` (the model's own `fill` body), `join`, `strew`, `body`. New hero fields: `layers` (contact-plane stack), `pours` (`drape`, `zigzag`, `spiral`, `lines` in `kit/pour.ts`), `seat`, `hide`, `dropped`; a shell group named `side` is set beside the dish.
- Shots: `kitchen.settled()` in the page tells when a dish has fully settled; reduced motion holds the plate camera.

Done: Step 0 and G1 to G12, the pattern tests, the reference cards (`reference-cards.md`, checked by `heroCues.test.ts`), and Finish. Figma, page "Hero dishes (Blender)": Rounds 22 to 42, one new board per old one, below them.
Next: the user's review of Rounds 22 to 42.

Tests (16 Dec 2026): 951 pass in 49 files, flag-off parity included and untouched. Golden: all 29 locked dishes pass. Nothing on the boards floats (a pattern test), so no shot is labelled FAULT.

Decisions:
- "Strawberry Cream Pancakes" (locked) is the plated stack the user saw; the branch had begun to cook folded crepes for that table, so the world dish no longer takes the hero. Its syrup and cream change only with the assets on (`repour` in `build.ts`).
- Golden ignore lists: the hashes are still those of Step 0, but after it some groups were added to `free` and `freePaint`, each inside a change the user asked for: waffle syrup, panna cotta drizzle, ravioli garnish (its paint), donut strawberry and sprinkles. The donut's parts are exempt by role, so the check does not cover the first donut's own shape; it was looked at by eye.
- Commit 87db27f loosened the G3 pattern limit from 0.8 to 1 cm to pass the calzone. Put back in b0e8a14, and the calzone's mesh fixed instead.
- Dropped (REMOVE): caprese stack, fruit platter, watermelon wedge, egg and soldiers, charred broccoli, cheese fondue, and the two stuffed avocado and lime watermelon tables that used them. Their tables cook another dish.
- Read as: "egg soup" 304:12 r2c2; the Round 12 milkshake note r3c3; the Round 15 "case/tomato" note the quesadilla 304:24 r3c4.

Skipped:
- Open questions left alone, as asked: the glass dish 304:10 r1c4, the ice lolly (framing only), the Round 12 "let me make sure" glass dish, the Round 14 "shatter" dish, the blueberry pie 304:24 r1c4, the macarons' stacking.
- Extra garnish on the locked avocado toast and shakshuka (optional): not added.
- Reference photos for cabbage rolls and dosa (Wikimedia refused or found none), and a wrong match for Danish: those cues are from general knowledge, not a photo.

## Polish round (P1 to P7, `claude-prompt-blender-polish.md`)

Where things are:
- Garnish (P1): `compose/scatter.ts` (`scatter` plans uneven places and turns, `settled` leans a piece to the food and lets it down), used by the herbs in `heroBuild.ts` and by `letFall` in `fillings.ts`. Spice flakes and zest: `garnish-fleck` (Blender); a hero asks for them with `flecks`.
- The dishes the user called finished are listed by hero and table in `compose/kept.ts`; they keep the old scatter, and only a herb that stood on a point is leaned and let down.
- Contact (P2): `compose/contact.ts` measures every separate piece (used by the tests and before any Figma paste). `compose/settle.ts` sets things down: `standEach` (each thing a model stands on its floor comes down by itself: a plate's rim used to hold the rest up), `dropCrumbs`, `restLoose`. Which parts of a model move together is kept in `assets/heroGroups.json`: run `WRITE_GROUPS=1 npx vitest run src/dishes/compose/settle.test.ts` after any model changes.
- Sauce (P3): one modelled sauce, `sauce-pour` (Blender, nine shapes for a dome, a stack, a flat slab, a roll, a scoop), laid over the real food by `kit/pourOver.ts`. A hero asks for it with a pour of kind `over` and a `form`.
- Glass (P4): `glass-paint` (Blender), three prototypes on the tall sundae only. The user picked C, "crystal white": see the glass rollout below (the `&glass=` switch is gone).
- Gloss (P5): one switch on a dish, `noShine`, on for every dish made with the assets (the shader's `uNoShine`). Glass lost its two white stripes (`glint`), toffee has a painted light shape.

- Forms (P6): no picks, no cheese pull, wraps and lollies lie down, level cheesecake layers, plain samosas. `keptOnly` on a hero keeps a variant for the finished dish only (the macaron tower).
- Redos (P7): `assets-src/heroes_polish.py` has the onigiri, full breakfast, skewers and loaf; the quiche, omelette (v03, the French fold), fried rice, guacamole, nachos, granola and roast salmon were redone in their own scripts. Samosas were sculpted from the user's photo: all whole, warm brown (their word beats P6's "plain pyramid"). Each is turned its own way (17 Dec: "samosa rotation is same for all 3").
- Rule from the user (17 Dec): keep the samosa's level of sculpting and reference accuracy for every model.
- Pieces that hold only each other (a pair leaning together in the air) are let down as one group, until one of them is on something that is held (`groupsDown` in `settle.ts`).

Done: Step 0, P1 to P7 and Finish. Figma, page "Hero dishes (Blender)": Rounds 43 to 63, one new board per board of Rounds 22 to 42, below them, and "Glass prototypes (P4)" beside Round 63. All 21 rounds changed, because taking the gloss off changes every dish's picture.
Next: the user reviews Rounds 43 to 63; times it on the PC.

Tests (17 Dec 2026): 1009 pass in 50 files, flag-off parity included and untouched. No limit was lowered. Golden: all 50 locked dishes pass (21 were added before any change). Nothing on the boards floats and nothing is sunk in another piece, so no shot is labelled FAULT.

Decisions:
- What the locked dishes were allowed to change (the `free` lists in `golden/manifest.json`): herbs on 23 (they lie on the food now), hollandaise on the three eggs Benedict, the greens on the ramen, the cheese strings on the pizza (removed), the arrangement on the macarons, the height of the donuts' glaze. No gloss on all of them (paint only, not seen by the golden check).
- Shots wait until two pictures in a row are the same: one had caught a tomato still fading out behind the calzone.

Skipped: none of the groups.

## Glass rollout (Variant C in crystal white, `claude-prompt-glass-rollout.md`)

The user picked C ("stronger tint, light shapes, painted inner edge") and asked: "the tint can it be like crystal white".

Where things are:
- `src/dishes/kit/crystal.ts`: how strongly each part of a glass is laid on (`CRYSTAL`), what it is painted with (`CRYSTAL_LOOKS`) and its edges (`crystalEdges`). Colours: `glass-tint`, `glass-line`, `glass-lip`, `glass-light` in `families.ts`.
- The outline and the inner edge are the walls' own outside and inside, drawn only where they turn from the eye (the `rim` skin), so they follow any glass.
- The light shapes and the line round a foot are modelled in Blender: `lights` and `hem` in `assets-src/hero_kit.py`, called by `glassware`. They are paint: they have no say in where a model stands, and `heroBuild.ts` lays them on after the dish has settled. A glass set down turned takes `turned=`, so its light still faces the viewer.
- The drinks' five glasses stay the kitchen's own lathes; their light comes from `glass-paint` (v01 highball, v02 rocks, v03 coupe, v04 wine, v05 nick-and-nora).

Glasses changed: sundae v01 v02, parfait v01 v02, sorbet coupe v01 v02, milkshake v01 v02, cheesecake jar v01 v02, granola v02, tiramisu v02, panna cotta v02, crumble v04, rice pudding v03, and every drink. Walls, feet, rims, contents and places are as they were; the last four were one plain `glass` body and now have the same parts as the rest, with their own 0.16 cm walls. None of the locked dishes has a glass.

Done: Step 0, the rollout, Finish. Figma: "Round 64 (glass C crystal white rollout)" beside "Glass prototypes (P4)", 21 dishes.
Next: the user reviews Round 64 and times it on the PC.

Tests (17 Dec 2026): 1013 pass in 50 files, flag-off parity included and untouched. No limit was lowered. Golden: all locked dishes pass. Nothing floats on any of the 21 glass dishes, so no shot is labelled FAULT.

Decisions:
- The P4 test used to check that the prototypes were off; it now checks that every glass on the boards, in every model and in the drinks is painted, see-through, never pure white and not tinted blue. The old limit on lightness (92.5) is as it was.
- Crumble and rice pudding were near the 500 KB limit: their glass walls have fewer rows of points (12, not 26), and the limit is as it was.
- Two older scripts wrote straight to a `glass` role. The dropped fruit platter still does, and no table cooks it.

Skipped: nothing. Seen and left alone, as the request was only the glass: strawberry halves press 0.3 to 0.5 cm into each other on tiramisu v02, panna cotta v02 and rice pudding v03 (off the boards), and a stemmed drink has a small grey contact spot under its foot.

Blender was run from the command line with the scripts in `assets-src/`: the Blender MCP's background mode did not find the program, and its live mode would have cleared the scene the user had open.

## Picker variety (`claude-prompt-picker-variety.md`, 17 and 18 Dec)

Line numbers in the prompt all matched at 3e9291f. Everything here is with the assets on; flag-off parity untouched.

Done: G0, G1, G2 and Finish. Figma: "Round 65 (picker variety & crumble jar)" beside Round 64.
Next: the user reviews Round 65; decides on the four locked dishes below; times it on the PC.

### Before and after (965 tables per course and Wild; Cook again over presses 1 to 4)

| Course, Wild | Hero share | Top hero | Titles | Heroes | Dishes in 4 presses | Same as the press before |
|---|---|---|---|---|---|---|
| Starter 0 | 81.0% → 81.0% | stuffed-veg 12.1% → 12.1% | 881 → 881 | 36 → 36 | 3.34 → 3.64 | 11% → 5.5% |
| Starter 100 | 64.5% → 73.3% | soup-bread 12.2% → 9.1% | 871 → 875 | 37 → 39 | 2.45 → 3.65 | 40% → 5.8% |
| Main 0 | 91.8% → 91.8% | burrito 15.2% → 13.9% | 875 → 877 | 47 → 47 | 3.39 → 3.78 | 9% → 3.7% |
| Main 100 | 77.7% → 82.4% | traybake 23.8% → 14.5% | 887 → 902 | 51 → 53 | 2.43 → 3.77 | 44% → 3.7% |
| Dessert 0 | 20.4% → 72.1% | fruit-tart 9.0% → 12.0% | 464 → 796 | 14 → 29 | 3.11 → 3.59 | 8% → 3.5% |
| Dessert 100 | 13.7% → 60.2% | ice-lolly 2.1% → fruit-loaf 7.6% | 623 → 763 | 26 → 34 | 2.07 → 3.50 | 52% → 5.4% |
| Snack 0 | 87.9% → 87.9% | burrito 16.1% → 13.8% | 869 → 873 | 42 → 42 | 3.52 → 3.80 | 9% → 3.7% |
| Snack 100 | 70.1% → 78.2% | sandwich 9.4% → 7.7% | 859 → 860 | 64 → 68 | 2.64 → 3.68 | 34% → 6.7% |

Before: the fallbacks were a world dish served plated, no hero that fits (Dessert: 750 tables, most with a vegetable, meat or rice, turned away by the one-side rule), or, at Wild 100, a plated dish picked though a hero fit. Every dish named every ingredient, apart from 22 traybakes that never named their bread (fixed: "toasted bread").

### How it works (all behind the assets flag, attempt 0 unchanged at Wild 0 except two shares)
- Desserts made with a vegetable (heroes.ts `sweet` on a slot, `holds` on a hero): cooked in as a jam, an icing, an ice or the batter, never a piece; the crumb takes its colour (`BATTERED` in heroBuild.ts). Meat and fish tables stay plated. They are ordered per table by a hash, so no one dessert takes them all.
- Unhinged (`wildHero`): another of the table's heroes, the rarer more often (`UNHINGED_RARITY`), never the first; plated only when the table has no other. Shares: burrito main 0.9, snack 0.85; traybake main 0.72.
- Cook again (`heroMenu`, `againHero` in pick.ts): every hero in turn, then each in its next variant (`pickHero` `step`), a plated dish once a round (another each time, and a world dish not yet served); with one hero only, a plated dish between its variants. A press served as a drink does not use a turn.
- The check: `heroVariety.qa.test.ts`, floors at the tuned result, most of a course 15%.

### Look fixes the user asked for during the run (18 Dec)
- "why are u even garnishing muffins with wedges?": on every dish but the locked ones a slot may be made as a cook would (`now` in heroes.ts, `specOf`): fruit studded small on muffins, rice pudding, tiramisu, crumble, panna cotta, scones; thin slices or citrus wheels for the rest; a place on the cupcake's frosting (`stud`, Blender). Memory: plate like a cook.
- Heaps never climb (heroBuild.ts): a piece lies on what is under the heap or in the hollow of two, never on one; if they do not fit they are cut smaller.
- "ur not running the levitating checks": the contact check only asked for a touch. `held.ts` now asks whether a piece is held up (`unheld`) and settles what is not (`holdUp`); the pattern test fails on it, and on any dish whose lowest point is not on the table. 1014 dishes swept: about 290 hanging pieces before, none of any size after, the rest leaves and slices a few millimetres off.
- Falafel pita resculpted from photos (a stuffed pouch); scones closed on flat cream; soup toast on the saucer; baked-eggs lid flat; arancini skewers lying down; tempura onion battered; bao onion slivered; berries never grown.
- Onigiri: "dont have these for the onigiris" (the filling on the outside): all whole, the filling inside.
- "never have 2 vessels in the same plating": a dish served mostly inside its own box, basket, tray, pan, bowl, glass or board stands on the table (`servedIn`); what lies beside it gets a small plate of its own.
- "why are these levitating": the side plate's floor reached past its rim, so the vessel stood on it. Its floor is now only inside the rim, the dish itself always stands on the table, and the check counts the table as ground.
- Settling finds a true resting place before an almost one (under 5 mm of air, the check's 7 mm), only ever moves a piece down in the fine touch-up, and leaves off a piece with nowhere to lie when others of the same thing stay (one grape of a bunch). Only berries lie in a second layer.

Decisions:
- Locked dishes are as they were (golden green). Four of them have their own vessel on a plate and would change under the new rule: tomato onion rings 304:22r1c1, avocado deviled eggs 304:22r2c1, cabbage slaw 304:26r1c3, egg crème brûlée 304:34r1c4. Waiting for the user.
- My own new floors were set at the tuned result twice (the second after the cheesecake jar lost its avocado band, which left its cavity empty). No older limit moved.

Skipped: a table with rice and nothing that makes a sweet (rice alone, rice and broccoli) still cooks its plated rice pudding at every press: no hero takes it honestly.

## Round 66 (fallbacks & small polish) (`claude-prompt-fallbacks-and-polish.md`, 22 Dec)

Branch `dish-fallbacks-polish`, from origin/main at 9d0ce88 (a38828e plus the raw ingredients). Works through G0, G1, G2, Finish without stopping.

Done:
- G0: a different dish on every fresh visit. `src/kitchen/attempts.ts` (tests beside it) keeps each table's press in `forage:cookAttempts`, the latest 100 tables; a table new to the browser starts at 0 to 11. Test links (`?table=`, `seed`, `shot`) and the test sheet use their own attempt and write nothing. The dish built ahead asks the same function. With `?assets=0` presses count as before, on the page only, from 0.
- G1: small polish.
  - Strawberry halves lie beside each other, never through one another, on tiramisu v02, panna cotta v02 and rice pudding v03 (`clear` on a slot: `letFall` turns down a place that sinks more than 0.1 cm into another piece). They sank up to 0.51 cm before, 0.10 cm at the most now. These three variants are laid afresh on finished tables too (`RELAID`, kept.ts); the locked variants beside them are as they were.
  - Stemmed drinks: the grey spot under the foot is gone. The floor drew a dark contact core there; a glass's foot now has one soft shade (`soft` on a contact spot).
  - Puree swirl (sauce-marks v07): a deeper furrow, in Blender. Ripple scoop (scoop-set v04): three deep grooves with the mesh run along them. Sizes, lowest points and budgets as before.
- G2: the plated fallbacks. Why tables had no hero before (965 tables a column):

  | | world dish, plated | no hero fits | one hero fits, Wild 100 wants another | served as a drink |
  |---|---|---|---|---|
  | Starter, Wild 0 | 59 | 124 | | |
  | Starter, Wild 100 | 8 | 118 | 100 | 32 |
  | Main, Wild 0 | 43 | 36 | | |
  | Main, Wild 100 | 6 | 40 | 124 | |
  | Dessert, Wild 0 | 19 | 250 | | |
  | Dessert, Wild 100 | 4 | 251 | 75 | 54 |
  | Snack, Wild 0 | 60 | 57 | | |
  | Snack, Wild 100 | 8 | 53 | 76 | 73 |

  Of the 250 desserts, 219 had meat or fish (the dessert side rule); the rest were rice, bread, garlic, cheese and mushroom tables. No hero file was missing, and the share caps left no table plated.

  Eight new heroes (`assets-src/heroes_r66.py`, group 45): `chilled-soup`, `summer-rolls`, `congee`, `dango`, `brownie`, `bread-pudding`, `chicken-pudding` (tavuk gogsu, Istanbul's sweet of chicken breast beaten into milk) and `mince-pie` (mincemeat as it was first made, with beef). The last two are the only sweets with meat, and never show a piece of it.

  Wider rules: salad is a snack too and may be a leaf by itself; a table with one hero serves it in another variant at Wild 100; three world dishes come in a hero's shell (watermelon gazpacho, peach Melba, Key lime pie).

  | | hero share before | after | most one hero | titles | dishes in 4 presses | same again |
  |---|---|---|---|---|---|---|
  | Starter, Wild 0 | 81.0% | 92.4% | 12.1% | 881 to 898 | 3.64 to 3.92 | 5.5% to 1.1% |
  | Starter, Wild 100 | 73.3% | 94.4% | 13.8% | 875 to 913 | 3.65 to 3.89 | 5.8% to 1.9% |
  | Main, Wild 0 | 91.8% | 94.7% | 13.9% | 877 to 879 | 3.77 to 3.93 | 3.7% to 0.6% |
  | Main, Wild 100 | 82.4% | 98.5% | 14.6% | 902 to 924 | 3.77 to 3.93 | 3.8% to 0.6% |
  | Dessert, Wild 0 | 72.1% | 83.6% | 11.7% | 796 to 842 | 3.58 to 3.80 | 3.6% to 0.6% |
  | Dessert, Wild 100 | 60.2% | 79.1% | 11.3% | 761 to 828 | 3.50 to 3.71 | 5.5% to 2.5% |
  | Snack, Wild 0 | 87.9% | 93.2% | 13.8% | 873 to 878 | 3.80 to 3.96 | 3.7% to 0.5% |
  | Snack, Wild 100 | 78.2% | 90.9% | 7.5% | 860 to 877 | 3.68 to 3.82 | 6.7% to 3.6% |

- Finish: Figma "Round 66 (fallbacks & small polish)" (node 408:2): the polish before and after, 14 newly covered tables, one table cooked on three fresh visits. Every dish on it passed the contact check. The check was also run on all 970 newly covered dishes, and on 723 salads (every table a salad can be made of, in each of the three bowls).
  - Salads hung in 41 of 482 at first: a mound of leaves was let down at whatever turn it had and stopped where one tip met the wall. `seat` (held.ts, on the leaf and protein slots) turns and nudges it until the bowl holds it all round with no tip past the rim, a turn a step (about 0.2 s in all, no step over 20 ms). A mound with no such place in its bowl is made 7% smaller and tried again. For every dish: taking a piece off is followed by another look at what lay on it, strewn pieces fall again when what they lay on has moved, and a moved piece stays inside its bowl's own outline (an onion ring had been put on the table, in the corner of the square round the bowl). None of the 723 hang now.
  - For the next check of this kind: set `RESTING.measure = true`, or the dish's pieces come merged by colour and one that hangs is hidden among them. The first sweeps lacked it.
  - The eight models are in `heroGroups.json`.
  - Tests on the final code: 1134 of 1134 and all 27 pattern tests (golden, parity, variety and heroVariety among them), type check and kitchen build clean, no limit moved. Five timed out in the full run when the Mac slept, and passed when run again on the same code.
  - Chilled soup, the user on 22 Dec: "for chilled soups....just have ice in them...not around them in a seperate bowl". The outer bowl of broken ice (v02) is gone: it is a deep bowl on the table. Each serving (soup plate, bowl, two glasses) has true-size ice cubes afloat in the soup, modelled in Blender. Then: "the ice needs to look more natural btw....look for reference of organic shapes and ice cubes and sculpt them accordingly". The first cubes were sharp glass boxes with outlined edges. Studied: ice in iced coffee and in a spritz (Wikimedia Commons, "Category:Ice cubes"). Now (`melted`, `cubes` in `heroes_r66.py`) no two alike: corners melted round, one shoulder further gone, faces dished and wavy, narrower below; a clear skin (`ice`) over a cloudy heart in two soft layers (`iceHeart`), short wet lights on the shoulder (`iceEdge`), and the soup drawn up in a small rim where the ice breaks its surface. (One hard-edged heart read as a poached egg in jelly: the cloud must fade.)

Next: the user reviews Round 66; reloads /kitchen and cooks the same table a few times; times a busy plate on the PC.

Skipped:
- Dessert at Wild 0 stops at 83.6%, short of 85%. The 144 tables left all have salmon, or chicken or steak with a savoury vegetable or each other: no real dessert is made of them, so they stay plated.
- Two world dishes stay plated: strawberry pancakes (two of them are locked) and ajoblanco (a white soup, and the chilled soup takes the grape's purple).
- A drink of apple, spinach and blueberries (Snack, Wild 100) has its spinach leaf standing out from the rim: a plated drink as it was before this round, not touched.
- A third try at the puree swirl (a raised cone) read worse and was put back.

## Render links

For the local dev server. On the published preview the host drops everything after `?`, and `#key=value` too: there, add `#heroes` to the page's link to turn the heroes on, or `#hero-<id>` (`#hero-burger`) to open that hero's link below. Drop `&assets=1` for the dish as it was; drop `&hero=...` to let the picker choose.

- burger: `/kitchen.html?table=steak,baguette,cheese&course=main&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=burger`
- eggs-benedict: `/kitchen.html?table=eggs,salmon,butter&course=snack&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=eggs-benedict`
- cake-slice: `/kitchen.html?table=cheese,blueberries&course=dessert&taste=sweet&wild=0&seed=0&shot=1&assets=1&hero=cake-slice`
- burrito-cut: `/kitchen.html?table=steak,rice,tomato&course=main&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=burrito-cut`
- croissant: `/kitchen.html?table=apple,butter&course=dessert&taste=sweet&wild=0&seed=0&shot=1&assets=1&hero=croissant`
- stuffed-vegetable: `/kitchen.html?table=mushroom,chicken,cheese&course=main&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=stuffed-vegetable`
- traybake: `/kitchen.html?table=potato,onion,broccoli&course=main&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=traybake`
- pancake-stack: `/kitchen.html?table=blueberries,milk,butter&course=dessert&taste=sweet&wild=0&seed=0&shot=1&assets=1&hero=pancake-stack`
- fruit-tart: `/kitchen.html?table=strawberry,blueberries,milk&course=dessert&taste=sweet&wild=0&seed=0&shot=1&assets=1&hero=fruit-tart`
- taco: `/kitchen.html?table=steak,tomato,onion&course=main&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=taco`
- sandwich: `/kitchen.html?table=salmon,avocado,romaine&course=main&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=sandwich`
- waffle: `/kitchen.html?table=strawberry,milk,butter&course=snack&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=waffle`
- sundae: `/kitchen.html?table=strawberry,milk&course=dessert&taste=sweet&wild=0&seed=0&shot=1&assets=1&hero=sundae`
- parfait: `/kitchen.html?table=strawberry,milk,baguette&course=dessert&taste=sweet&wild=0&seed=0&shot=1&assets=1&hero=parfait`
- baked-fruit: `/kitchen.html?table=orange,strawberry,milk&course=dessert&taste=sweet&wild=0&seed=0&shot=1&assets=1&hero=baked-fruit`
- sushi-roll: `/kitchen.html?table=salmon,rice,avocado&course=main&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=sushi-roll`
- dumplings: `/kitchen.html?table=chicken,cabbage,eggs&course=main&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=dumplings`
- quiche-pie: `/kitchen.html?table=mushroom,eggs,spinach&course=main&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=quiche-pie`
- ramen: `/kitchen.html?table=eggs,mushroom,steak&course=main&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=ramen`
- grain-bowl: `/kitchen.html?table=rice,salmon,avocado&course=main&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=grain-bowl`
- risotto: `/kitchen.html?table=pepper,rice,cheese&course=main&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=risotto`
- soup-bread: `/kitchen.html?table=tomato,baguette,cheese&course=starter&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=soup-bread`
- pizza: `/kitchen.html?table=tomato,cheese,mushroom&course=main&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=pizza`
- wrap: `/kitchen.html?table=chicken,tomato,romaine&course=main&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=wrap`
- kebab: `/kitchen.html?table=steak,pepper,onion&course=main&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=kebab`
- salad-bowl: `/kitchen.html?table=romaine,tomato,chicken&course=main&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=salad-bowl`
- omelette: `/kitchen.html?table=eggs,mushroom,cheese&course=main&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=omelette`
- shakshuka: `/kitchen.html?table=eggs,tomato,pepper&course=main&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=shakshuka`
- loaded-potato: `/kitchen.html?table=potato,broccoli,cheese&course=main&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=loaded-potato`
- fruit-cheese-board: `/kitchen.html?table=cheese,grapes,baguette&course=snack&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=fruit-cheese-board`
- muffin: `/kitchen.html?table=blueberries,milk,butter&course=snack&taste=sweet&wild=0&seed=0&shot=1&assets=1&hero=muffin`
- ice-lolly: `/kitchen.html?table=peach,blueberries&course=dessert&taste=sweet&wild=0&seed=0&shot=1&assets=1&hero=ice-lolly`
- sorbet-coupe: `/kitchen.html?table=blueberries,orange,milk&course=dessert&taste=sweet&wild=0&seed=0&shot=1&assets=1&hero=sorbet-coupe`
- tempura: `/kitchen.html?table=broccoli,pepper,lemon&course=starter&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=tempura`
- bao: `/kitchen.html?table=mushroom,pepper&course=snack&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=bao`
- churros: `/kitchen.html?table=butter,strawberry&course=dessert&taste=sweet&wild=0&seed=0&shot=1&assets=1&hero=churros`
- smoothie-bowl: `/kitchen.html?table=blueberries,strawberry,milk&course=dessert&taste=sweet&wild=0&seed=0&shot=1&assets=1&hero=smoothie-bowl`
- pretzel: `/kitchen.html?table=cheese,pepper&course=snack&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=pretzel`
- cinnamon-roll: `/kitchen.html?table=milk,peach&course=dessert&taste=sweet&wild=0&seed=0&shot=1&assets=1&hero=cinnamon-roll`
- hot-dog: `/kitchen.html?table=steak,onion,tomato&course=snack&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=hot-dog`
- fruit-loaf: `/kitchen.html?table=blueberries,butter,milk&course=dessert&taste=sweet&wild=0&seed=0&shot=1&assets=1&hero=fruit-loaf`
- macarons: `/kitchen.html?table=orange,eggs&course=dessert&taste=sweet&wild=0&seed=0&shot=1&assets=1&hero=macarons`
- avocado-toast: `/kitchen.html?table=avocado,salmon&course=snack&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=avocado-toast`
- club-sandwich: `/kitchen.html?table=chicken,tomato,romaine&course=main&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=club-sandwich`
- ribs: `/kitchen.html?table=steak,potato,cabbage&course=main&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=ribs`
- spring-rolls: `/kitchen.html?table=cabbage,pepper,lime&course=starter&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=spring-rolls`
- tiramisu: `/kitchen.html?table=cheese,strawberry&course=dessert&taste=sweet&wild=0&seed=0&shot=1&assets=1&hero=tiramisu`
- fries-cone: `/kitchen.html?table=potato,tomato,cheese&course=snack&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=fries-cone`
- gelato-cone: `/kitchen.html?table=milk,blueberries&course=dessert&taste=sweet&wild=0&seed=0&shot=1&assets=1&hero=gelato-cone`
- milkshake: `/kitchen.html?table=milk,strawberry,butter&course=dessert&taste=sweet&wild=0&seed=0&shot=1&assets=1&hero=milkshake`
- baklava: `/kitchen.html?table=butter,apple&course=dessert&taste=sweet&wild=0&seed=0&shot=1&assets=1&hero=baklava`
- bruschetta: `/kitchen.html?table=tomato,cheese,spinach&course=starter&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=bruschetta`
- nachos: `/kitchen.html?table=cheese,tomato,avocado&course=snack&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=nachos`
- onion-rings: `/kitchen.html?table=onion,tomato&course=snack&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=onion-rings`
- sashimi: `/kitchen.html?table=salmon,avocado,lemon&course=starter&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=sashimi`
- falafel: `/kitchen.html?table=spinach,tomato,milk&course=main&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=falafel`
- eclair: `/kitchen.html?table=milk,eggs,strawberry&course=dessert&taste=sweet&wild=0&seed=0&shot=1&assets=1&hero=eclair`
- deviled-eggs: `/kitchen.html?table=eggs,avocado&course=starter&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=deviled-eggs`
- mushroom-toast: `/kitchen.html?table=mushroom,eggs,spinach&course=starter&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=mushroom-toast`
- ravioli: `/kitchen.html?table=cheese,tomato,spinach&course=main&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=ravioli`
- chicken-wings: `/kitchen.html?table=chicken,cabbage,milk&course=main&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=chicken-wings`
- roast-chicken: `/kitchen.html?table=chicken,potato,lemon&course=main&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=roast-chicken`
- crepes: `/kitchen.html?table=strawberry,milk,butter&course=dessert&taste=sweet&wild=0&seed=0&shot=1&assets=1&hero=crepes`
- donut: `/kitchen.html?table=strawberry,milk&course=dessert&taste=sweet&wild=0&seed=0&shot=1&assets=1&hero=donut`
- scone: `/kitchen.html?table=strawberry,milk&course=dessert&taste=sweet&wild=0&seed=0&shot=1&assets=1&hero=scone`
- pie-slice: `/kitchen.html?table=blueberries,milk,butter&course=dessert&taste=sweet&wild=0&seed=0&shot=1&assets=1&hero=pie-slice`
- toffee-apple: `/kitchen.html?table=apple,blueberries&course=dessert&taste=sweet&wild=0&seed=0&shot=1&assets=1&hero=toffee-apple`
- bento: `/kitchen.html?table=rice,salmon,broccoli&course=main&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=bento`
- quesadilla: `/kitchen.html?table=cheese,chicken,pepper&course=main&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=quesadilla`
- french-toast: `/kitchen.html?table=eggs,baguette,blueberries&course=dessert&taste=sweet&wild=0&seed=0&shot=1&assets=1&hero=french-toast`
- shawarma: `/kitchen.html?table=chicken,tomato,onion&course=main&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=shawarma`
- coleslaw: `/kitchen.html?table=cabbage,apple,milk&course=starter&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=coleslaw`
- fried-rice: `/kitchen.html?table=rice,eggs,pepper&course=main&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=fried-rice`
- mochi: `/kitchen.html?table=rice,strawberry,milk&course=dessert&taste=sweet&wild=0&seed=0&shot=1&assets=1&hero=mochi`
- pavlova: `/kitchen.html?table=eggs,strawberry,blueberries&course=dessert&taste=sweet&wild=0&seed=0&shot=1&assets=1&hero=pavlova`
- cheesecake-jar: `/kitchen.html?table=cheese,blueberries,butter&course=dessert&taste=sweet&wild=0&seed=0&shot=1&assets=1&hero=cheesecake-jar`
- curry-rice: `/kitchen.html?table=rice,chicken,potato&course=main&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=curry-rice`
- croque-monsieur: `/kitchen.html?table=cheese,chicken,eggs&course=main&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=croque-monsieur`
- katsu: `/kitchen.html?table=chicken,rice,cabbage&course=main&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=katsu`
- enchiladas: `/kitchen.html?table=tomato,chicken,cheese&course=main&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=enchiladas`
- granola-bowl: `/kitchen.html?table=milk,strawberry,peach&course=snack&taste=sweet&wild=0&seed=0&shot=1&assets=1&hero=granola-bowl`
- guacamole-chips: `/kitchen.html?table=avocado,tomato,lime&course=snack&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=guacamole-chips`
- samosa: `/kitchen.html?table=potato,spinach,tomato&course=starter&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=samosa`
- onigiri: `/kitchen.html?table=rice,salmon,cabbage&course=snack&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=onigiri`
- salmon-veg: `/kitchen.html?table=salmon,broccoli,lemon&course=main&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=salmon-veg`
- calzone: `/kitchen.html?table=cheese,tomato,spinach&course=main&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=calzone`
- breakfast-plate: `/kitchen.html?table=eggs,tomato,baguette&course=main&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=breakfast-plate`
- bagel-lox: `/kitchen.html?table=salmon,cheese,onion&course=snack&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=bagel-lox`
- pad-thai: `/kitchen.html?table=rice,chicken,lime&course=main&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=pad-thai`
- fish-tacos: `/kitchen.html?table=salmon,cabbage,lime&course=main&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=fish-tacos`
- panna-cotta: `/kitchen.html?table=milk,strawberry&course=dessert&taste=sweet&wild=0&seed=0&shot=1&assets=1&hero=panna-cotta`
- crumble: `/kitchen.html?table=apple,butter,milk&course=dessert&taste=sweet&wild=0&seed=0&shot=1&assets=1&hero=crumble`
- gnocchi: `/kitchen.html?table=potato,tomato,spinach&course=main&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=gnocchi`
- pierogi: `/kitchen.html?table=potato,onion,milk&course=main&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=pierogi`
- baked-eggs: `/kitchen.html?table=eggs,spinach,cheese&course=snack&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=baked-eggs`
- garlic-bread: `/kitchen.html?table=garlic,butter,baguette&course=snack&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=garlic-bread`
- cabbage-rolls: `/kitchen.html?table=cabbage,rice,tomato&course=main&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=cabbage-rolls`
- pot-pie: `/kitchen.html?table=chicken,mushroom,milk&course=main&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=pot-pie`
- chili-bowl: `/kitchen.html?table=tomato,steak,cheese&course=main&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=chili-bowl`
- lemon-meringue: `/kitchen.html?table=eggs,lemon,butter&course=dessert&taste=sweet&wild=0&seed=0&shot=1&assets=1&hero=lemon-meringue`
- fajitas: `/kitchen.html?table=steak,pepper,onion&course=main&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=fajitas`
- ratatouille: `/kitchen.html?table=tomato,potato,pepper&course=main&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=ratatouille`
- biryani: `/kitchen.html?table=rice,chicken,onion&course=main&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=biryani`
- chicken-waffles: `/kitchen.html?table=chicken,milk,eggs&course=main&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=chicken-waffles`
- meatballs: `/kitchen.html?table=steak,tomato,cheese&course=main&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=meatballs`
- lasagne: `/kitchen.html?table=tomato,cheese,steak&course=main&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=lasagne`
- paella: `/kitchen.html?table=rice,salmon,pepper&course=main&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=paella`
- poutine: `/kitchen.html?table=potato,cheese,steak&course=main&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=poutine`
- scotch-egg: `/kitchen.html?table=eggs,steak,tomato&course=snack&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=scotch-egg`
- rice-pudding: `/kitchen.html?table=rice,milk,strawberry&course=dessert&taste=sweet&wild=0&seed=0&shot=1&assets=1&hero=rice-pudding`
- fish-chips: `/kitchen.html?table=salmon,potato,lemon&course=main&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=fish-chips`
- mac-cheese: `/kitchen.html?table=cheese,milk,broccoli&course=main&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=mac-cheese`
- poke-bowl: `/kitchen.html?table=salmon,rice,avocado&course=main&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=poke-bowl`
- spanakopita: `/kitchen.html?table=spinach,cheese&course=starter&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=spanakopita`
- steak-eggs: `/kitchen.html?table=steak,eggs,potato&course=main&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=steak-eggs`
- arancini: `/kitchen.html?table=rice,cheese,tomato&course=starter&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=arancini`
- creme-brulee: `/kitchen.html?table=eggs,milk,strawberry&course=dessert&taste=sweet&wild=0&seed=0&shot=1&assets=1&hero=creme-brulee`
- dosa: `/kitchen.html?table=rice,potato,tomato&course=main&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=dosa`
- rosti-egg: `/kitchen.html?table=potato,eggs,spinach&course=main&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=rosti-egg`
- shepherds-pie: `/kitchen.html?table=steak,potato,cheese&course=main&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=shepherds-pie`
- steak-frites: `/kitchen.html?table=steak,potato,butter&course=main&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=steak-frites`
- carbonara: `/kitchen.html?table=eggs,cheese,chicken&course=main&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=carbonara`
- shakshuka-toast: `/kitchen.html?table=tomato,eggs,spinach&course=snack&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=shakshuka-toast`
- bibimbap: `/kitchen.html?table=rice,eggs,spinach&course=main&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=bibimbap`
- chilled-soup: `/kitchen.html?table=watermelon,strawberry,milk&course=starter&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=chilled-soup`
- summer-rolls: `/kitchen.html?table=rice,salmon,avocado&course=starter&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=summer-rolls`
- congee: `/kitchen.html?table=rice,eggs,baguette&course=main&taste=savoury&wild=0&seed=0&shot=1&assets=1&hero=congee`
- dango: `/kitchen.html?table=rice,strawberry&course=dessert&taste=sweet&wild=0&seed=0&shot=1&assets=1&hero=dango`
- brownie: `/kitchen.html?table=mushroom,butter&course=dessert&taste=sweet&wild=0&seed=0&shot=1&assets=1&hero=brownie`
- bread-pudding: `/kitchen.html?table=baguette,eggs,blueberries&course=dessert&taste=sweet&wild=0&seed=0&shot=1&assets=1&hero=bread-pudding`
- chicken-pudding: `/kitchen.html?table=chicken,milk&course=dessert&taste=sweet&wild=0&seed=0&shot=1&assets=1&hero=chicken-pudding`
- mince-pie: `/kitchen.html?table=steak,apple&course=dessert&taste=sweet&wild=0&seed=0&shot=1&assets=1&hero=mince-pie`

## How it works

- Model: `assets-src/<family>.py` (shared `lib.py`), in cm, seeded, no .blend files. Build and look: `/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P assets-src/<family>.py -- --sheet <png>`. It checks the budgets and draws every variant from 3 sides.
- Kitchen: `src/dishes/assets/manifest.ts` (which form uses which variants) and `foodAssets.ts` (reads the GLBs, hands out pieces). Hooks: the top of `builtElement` (elements.ts; components go through it too) and the herb placing in build.ts.
- Flag: `?assets=1`, default off (`ON_BY_DEFAULT` in foodAssets.ts). `&variant=N` forces variant N on every piece that has it.
- Tests: `npx vitest run src/dishes/assets`. `parity.test.ts` holds 40 dishes to the bit with assets off (baseline written at fbf6c1c, before any change); `assets.test.ts` checks every variant, and that dishes with assets on rest as well as the coded ones.

## Decisions

- The kitchen has no boot wait, so the files are awaited inside `makeDish`, before the dish is planned, only with assets on (the user's choice, 15 Dec).
- One kind of herb per dish (mint for sweet dishes), seeded, plated at about 60% of true size.
- The two-scoop pair is used only when the dish has one scoop.
- Scoops are plated at 94%, so they do not crowd a tart.
- A mushroom half lies level on its cap's back (pressed a little flat there), cut face up. v05 and v06 can turn a plain back to the camera, so no dish uses them.
- Colours that change with an asset live in its manifest entry (`looks`), so the coded dish keeps its own: cooked mushrooms are light brown (`cooked-mushroom`), scoops a calm matte vanilla (`vanilla-ice`).
- A mushroom's gill line is drawn by the cut face's map (uv.x near 1), not by a new role.

## Rules for every family

- Every variant's lowest point is at y = 0 and its middle at x = 0, z = 0, so turning and scaling it about the origin keeps it on its base. `new_variant` in lib.py does this; the tests check it.
- Every variant is one closed body with its faces outward. The exporter (`make_solid`) turns them and stops on any open, crossed or same-way edge, or a negative volume. Only open leaf shells are let off, listed as `thin` in the script and the manifest.
- The mesh with the most points must be one piece. The resting system (rest.ts) takes it as the body: the first mushroom slices had more points in their two cut faces than in their skin, so each slice settled as two bodies. That was the placement fault; the coded and asset halves always had the same `EntryRule`.
- An asset may never rest worse than the coded piece it replaces: `placed.test.ts` builds each dish both ways (`dishes.ts` has the list; add one or more per new family) and compares. Some coded tuiles already tip over an edge; that is the layout's, not the asset's.
- `placed.test.ts` limits: no more than 0.05 cm of air under a piece, no more than 0.16 cm into its plate or sauce (the layout sets every piece 0.12 cm in), not inside a neighbour. Stews are let off the depth.

## Recognition check

| Family | Photo seen | Cue | Visible on the plate |
|---|---|---|---|
| mushroom-cut | yes, Wikimedia Commons "mushroom slices agaricus" | cap and stem outline, dark gills, brown skin ring | yes |
| scoop-set | yes, Wikimedia Commons "Vanilla ice cream" | ridged matte ball on a rolled lip | yes |
| tuile-crisp | yes, image search "almond tuile curled lace cookie brittle shard" | holes with browned edges, the curl, the cigar's spiral end, glassy amber brittle | yes |
| cream-set | yes, image search "whipped cream piped rosette dollop" | winding star ridges, a falling peak | yes |
| sauce-marks | yes, image search "sauce plating techniques swoosh smear dots brush" | fat start and long tail, brush streaks, a drop with smaller ones after it | yes; the round puree's swirl is faint from the low camera |
| garnish-micro | yes, image search "micro cress pea tendril garnish" | pairs of round leaves on a thin stem, beads in threes | yes, small |
| herb-garnish | not redone: the user said the herbs look right | leaf shapes | yes |

Shots (local dev server, add or drop `&assets=1`):
- `/kitchen.html?table=eggs,mushroom&course=main&taste=savoury&wild=0&seed=0&shot=1`
- `/kitchen.html?table=mushroom&course=starter&taste=savoury&wild=0&seed=0&shot=1`
- `/kitchen.html?table=steak,mushroom&course=starter&taste=savoury&wild=0&seed=0&shot=1`
- `/kitchen.html?table=pear&course=dessert&taste=sweet&wild=0&seed=0&shot=1`

Looking at shots: `compare.local.html` (kept out of git) showed several dishes side by side; headless Chrome with a throwaway profile took the pictures once every dish reported it was cooked.

## Preview

The heroes are one script each in `assets/heroes/`, read when a dish is first that hero.

`node scripts/preview-kitchen.mjs <folder>` writes `<folder>/page`: index.html, assets/app.js, assets/gltf.js and assets/food.js (the GLBs as text, about 2 MB, loaded only with `?assets=1`). Publish those four files to "Forage Kitchen" (https://claude.ai/artifact/JLcyCs7ptNQ6jEJGxFtEhM). Last full run, 18 Dec, end of the picker variety round: 1022 tests pass in 51 files, type check and kitchen build clean. Before that, 18 Dec, after the picker variety round (see above); before that, 17 Dec, after the glass rollout: 1013 tests pass in 50 files, type check and kitchen build clean.

## Open

- The review's `blender-g1-solid.test.ts` and the asset list with "Recognition cue" lines were on another machine (`/workspace`). `solid.test.ts` was written from the description; the cues came from the list's "Real world" lines.

- Blender was driven from the command line: the Blender MCP was not connected to that session.
- Node is in `~/.local/node/bin` on the user's Mac, not on the PATH.
- Still weak: the round puree's swirl is faint from the low camera; the ripple scoop's groove is faint.
- For the user to measure: load time, frame time and first Cook with `&assets=1`.

# Raw ingredients (blender-raw-ingredients)

The 31 raw pantry ingredients as Blender models, on standard Forage (`/`) and the kitchen (`/kitchen.html`). Started 22 Dec from main at a38828e. Works through Step 0, Groups 1 to 6, then Finish.

- Model: `assets-src/raw_<id>.py` (shared `raw_kit.py`), exported to `public/assets/food/raw-<id>.glb`. One member per variant; clusters have one variant per member.
- Load: `src/ingredients/rawAssets.ts` (bytes at boot, one file read per idle moment, coded form until then), roles and maps in `rawManifest.ts` (`status: 'ready'` turns one on). Hook: `FormSubject` in `subject.ts`.
- Switch: `?assets=0` shows every coded form, on both pages.
- Rule: an ingredient on screen is never swapped. The very first ingredient on each page is built at boot, before any file is read, so it is the coded form until it is next built.
- Tests: `npx vitest run src/ingredients` (`raw.parity.test.ts` holds the coded forms to a38828e, `raw.assets.test.ts` checks each asset).

| Step | State |
|---|---|
| 0 shared plumbing | done |
| 1 apple, lemon, orange, lime, pear, peach | done. The pear keeps its locked outline and small waist bulge. The apple has the leaf its spec names (the coded one hides it) |
| 2 strawberry, grapes, blueberries, watermelon, tomato | done. Berries keep the approved layout; each now has its own calyx, crown or stalk |
| 3 broccoli, spinach, romaine, cabbage, avocado | done. Every leaf is its own closed skin. The spinach keeps the approved pile; the avocado keeps its rounder top |
| 4 onion, garlic, potato, mushroom, pepper | done. Mushrooms keep the approved heap, each tilt solved so rim and foot both rest. The kit now turns every body the right way out (also corrected the romaine) |
| 5 baguette, cheese, butter, rice, milk, sauce | done. Cheese modelled too, then switched back to the coded one (see Skipped). The sauce's base is a solid crystal-white block (see-through, its own shadow read as a gap). From here on every raw Blender form is matte: no gloss at all |
| 6 steak, chicken, salmon, eggs | done. The salmon's flakes are stepped along the very fat lines its skin paints; the steak now rests on the table (the coded meat sat 0.6 cm up) |
| Finish | done. 28 of 31 are Blender on both pages, 3 originals kept. 1138 tests pass (raw parity, dish parity, golden, pattern, forms), type check and both builds clean, no limit moved. Contact check on every ingredient on the /kitchen table: nothing floats |

Tray cards (22 Dec, the user: "Repaint them"): `src/kitchen/thumbs/raw/`, 29 pictures from the settled /kitchen table, cropped to each old card's own framing. The 28 Blender ingredients, plus the cheese for its background. `?assets=0` keeps the old cards in `src/kitchen/thumbs/`. Checked by `src/kitchen/thumbs.test.ts`. If an ingredient's model or room changes, its card needs repainting.

Figma: page "Raw ingredients (Blender)", sections "Raw ingredients 1" to "Raw ingredients 6" (one per group, standard Forage above, /kitchen below) and "Raw ingredients: assets=0 strips".
Preview: https://claude.ai/artifact/JLcyCs7ptNQ6jEJGxFtEhM (updated 22 Dec). The raw forms load from `assets/raw/`, only the ones that are `'ready'` are published.
Next: the user reviews, and times it on their PC (first drop on /kitchen right after load, Shuffle on standard Forage, frame rate with several ingredients on the table).

Skipped:
- apple, tomato: the user prefers the originals ("i like the apple and tomato that were in version 1", 22 Dec). Read as the coded forms from before this pass, so both are `'off'` in `rawManifest.ts`. Their Blender models are kept; `'ready'` turns them back on.
- cheese: the user prefers the original ("i liked the coded cheese better", 22 Dec). Also `'off'`: the coded wedge with its round holes shows. Its Blender model (no holes) is kept.

# GLB compression & lazy loading (glb-compression-lazy)

Smaller files and less read before a Cook, with nothing on screen changed. Started 22 Dec from main at e699b5e (the raw ingredients and the eight new heroes are in it).

Baseline (e699b5e, bytes on disk in `public/assets/food/`): 183 files, 48,012,716 (families 14: 2,837,336; heroes 138: 36,372,976; raw 31: 8,802,404).
What reads a GLB: `foodAssets.ts` (families, heroes) and `rawAssets.ts` in the app, both through `readGlb` in `src/dishes/assets/glb.ts`; in the tests `boards.ts`, `assets`, `solid`, `placed`, `hero.qa`, `families` and `raw.assets`, through those two, and `packed.test.ts`. `scripts/preview-kitchen.mjs` only copies the bytes.

| Step | State |
|---|---|
| G1 compression | done |
| G2 lazy families | done |
| Finish | done, waiting for the user's timings |

## G1: compression

- `node scripts/compress-glbs.mjs` packs every GLB in place with meshopt (`EXT_meshopt_compression`): no filter, no quantizing, no simplifying, no reordering, so the data comes back byte for byte. It checks that before it writes, and skips a file already packed. Dev dependency: `meshoptimizer` (gltf-transform was not needed: it rewrites the file's structure, and here only the buffer views change). Draco was not used: it rounds the points.
- Triangles are packed as rows of whole triangles (the extension's ATTRIBUTES mode), which is exact and almost half the size of its INDICES mode. Its TRIANGLES mode may turn a triangle's corners round, so it is only kept where it comes back exact.
- After: 22,712,288 bytes, 47% of before (families 1,675,652; heroes 16,838,512; raw 4,198,124).
- The Blender exporters pack what they write (`compress` in `lib.py`; families, heroes and raw). Their size limits are still checked on the unpacked file. Without Node they say so and leave the file unpacked; `packed.test.ts` then fails.
- The decoder comes with the loader, in one chunk (`glb-*.js`), fetched when the first file is read, never at boot.
- Checked: all 183 files read through the app's loader against the originals, 12,513 arrays, every name, node, place and array identical. One family, one hero and one raw ingredient exported again from Blender: the same bytes as the packed files. In the browser, a poke bowl, a burger, the chilled soup and Lemon Butter Salmon against main: every point of the dish identical, and the pictures look the same.
- Not taken: `KHR_meshopt_compression` (its newer coding, still a release candidate) would save about 1.4 MB more.

## G2: only the families a dish needs

- Page boot is as it was: bytes only, nothing read. A Cook now picks the dish, reads its hero file, asks `dishFamilies` (`src/dishes/compose/families.ts`) which families it uses, and reads only those, one after another with a turn for the page between them, before the dish is built. Before, the first Cook read all 14.
- How it knows: `dishLooks` already names every part a dish paints, and each part's manifest entry names its family; herbs, garnish, a poured sauce, a filling's soft body and painted glass are added by the same rules the builder has. Picking a dish uses no family.
- It cannot go wrong quietly: while a family may still arrive, a builder that asks for it stops (`FamilyNeeded`), it is read, and the dish is built again from the start. A coded piece never stands in for one that is only late. A file that failed gives the coded form, as before.
- Every dish the kitchen cooks (Cook, Cook again, built ahead at idle, test links) goes through `withFamilies` in `makeDish`; Back only shows the table again. The boards and tests read every file from disk first, as before. The style lab's `styleLab.cook` (dev only) never read the files and still does not.
- Checked over 512 dishes (every board, `ASSET_DISHES`, 260 mixed tables): no family missed. A dish uses 0 to 6 of the 14, most 2 or 3. Example, eggs and mushroom as a savoury main (an omelette): mushroom-cut, fill-bits, fill-mass, herb-garnish.
- Test: `families.test.ts` (12 dishes that use all 14 families between them: the same points, maps, triangles and paint on a fresh page, all at once, in another order and two at once; a missing file; a family nobody named; assets off).

## Finish

- Full suite: 57 files, 1168 tests, all pass (solid, assets, placed, golden, pattern and parity among them). Type check, `build`, `build:kitchen` and `preview-kitchen.mjs` clean. No limit moved; `parity.test.ts` and `golden.qa.test.ts` untouched. `?assets=0` as before.
- Preview updated once, 22 Dec: "Forage Kitchen", https://claude.ai/artifact/JLcyCs7ptNQ6jEJGxFtEhM. The poke bowl was cooked on the published page: the hero shows, so the decoder runs there.
- Bytes sent for page load and one poke bowl, local build: 11,475,020 before, 5,778,500 after.
- Skipped: nothing.
- Next, on the user's PC (not measured here): the first load, the first ingredient dropped right after it, the first Cook, and the load on mobile data. Not merged.

# Bread, bao, side piles and the stuck card (23 Dec 2026)

Branch `sandwich-bread-sides`, from `main` after the compression round.

- **Lines on bread and buns.** They were the `flesh` skin's fruit fibres, which fan out from a piece's middle. Everything made of dough, batter, egg or milk now takes a skin of its own, `dough` (`skinTexture.ts`, chosen in `heroLooks`). The sliced breads also have an even crumb (`crumb` and `toast` in `hero_kit.py`).
- **Beside the dish.** What no slot takes, and what only goes with a dish (`now: { pile: true }`: pretzel, egg soldiers, onigiri, fajitas, chicken and waffles, Scotch egg, fish and chips, steak frites), is one small pile with a herb, and honey on fruit (`sidePile`, `piles`). New family `side-piles`: matchsticks and dice. A lemon or a lime there is squeezed over. A `lemon` slot (fish, wings, tempura) keeps its wedge. Beside a dish over 17 cm long on a plate the pile lies in front of its right end: beside it, it pushed the dish up the plate's rim.
- **Bao.** v02 and v04 lean on each other as before, and are set where each one's back rests on the next, measured on the meshes, so they touch and do not cut in. The filling is heaped along the fold (`stuffed`).
- **The stuck card.** A release the tile never heard (outside the window, in another app, under a menu) left the dragged picture hanging for good. `tray.ts` now ends the drag in each of those cases, and nothing heavy is built while a tile is held (`trayHeld` in `main.ts`).
- Locked dishes kept their paint, their pieces and their places in this round; the next section opened them once.

## The locked dishes, and a second look (23 Dec 2026)

The user: "yes go over the locked dishes too, also just to clarify, we never show 1 bao...always 2 or 3". Same branch.

- **Locked dishes.** The baked, fried and toasted parts of their shells take the `dough` skin too (`heroLooks`); an ingredient laid on them keeps its paint. The bao (chicken, cabbage, onion) left `KEPT_DISHES` and is filled like every other bao. `manifest.json` was written again for those paint hashes and that bao alone: no other locked dish has another shape. `golden.qa.test.ts` is untouched.
- **Bao: two or three.** v03 had one bun, and is now two leaning on each other. v01 has two, v02 and v04 three.
- **Loose slices, the rest of them.** A slot that lies beside its dish is now a pile (`now: { pile: true }`, or only the ids named, so a lemon keeps its wedge) on: onion rings, wings, dumplings, cottage pie, steak and eggs, milk pudding, loaf cake, brownie v01 and v02, rosti v03, creme brulee v02 and v03, shawarma v01, falafel (not v02), macarons (`fill: 'tint'` with `pile`: the fruit still colours the shells). Where the same ingredient is already on the dish the extra slices are gone: scone, omelette, spanakopita, panna cotta v02 and v04, creme brulee v01, lemon meringue. What a left-out slot alone held goes to the pile, so nothing is lost (`pickHero`). Two piles are said together ("small piles of ... on the side").
- **The wings' bucket (v02).** The user: "chicken isnt properly in box". The pieces were laid flat, each nearly as long as the bucket is wide, so they went through its side. Each now lies where it comes to rest when let down on the others (worked out once, offline, and written in as poses): nothing through the wall, bones over the rim.
- **Food through its vessel, everywhere else.** After the bucket every hero in a dish, pan, box or glass was measured (rays from each food point to the vessel, sideways and upwards) and the ones found were drawn from the front and the back. Mended: carbonara, meatballs v02, pad thai v01, katsu v02 and curry v01 (nest, sauce or rice came out under the plate), mac and cheese v01 to v03, the box of fries, sundae v01 and v02, milkshake v01 (its jam stood out through the glass), gnocchi v03, ravioli v04, baked eggs v03, coleslaw v02, salad v02, tempura v02 (a piece in its dip), ratatouille v02. New in `hero_kit.py`: `floor_of` and `seated` (food follows its plate's curve and never comes out underneath) and `kept_in` (a piece slides in until it only touches the side). Left as they are, because they are meant so: pie crusts over their rims, scones over their stand's edge, food under a jar's shoulder.
- **Breakfast plate.** The sausages ran through each other, the steak lay on the toast's corner, a third tomato half lay in the steak, and the potato lay on the grilled tomato. All stand clear now, and the plate's own grilled halves are the tomato.
- Looked at and left as they are: shakshuka toast, pretzel, onigiri, steak frites. Egg and soldiers was dropped in the final round and is never cooked.
- `heroGroups.json` was written again (`WRITE_GROUPS=1`) for the two re-posed dishes, the wings' bucket and the breakfast plate. All 1,173 tests pass, no limit moved, and both builds pass.
- **Loose pieces beside the locked dishes.** The user: "Clear them too". A slot may now say how it is made on a locked dish (`locked` in `heroes.ts`), and nothing else of that dish follows `now`. A small pile: Scotch egg (tomato), macarons (strawberry, and orange), creme brulee (strawberry, on its small plate), wings (cabbage). Gone, as the same is on or in the dish: scone, spanakopita, frosted strawberry muffin (its frosting keeps its colour). Compared point by point with the round before: 42 of the 50 locked dishes are the same, and on these eight the food kept its shape and place (the wings stand 0.08 cm higher on a larger plate). `manifest.json` was written again for these eight alone.

## Dessert glasses stand on their foot (23 Dec 2026)

The user: "fix the sundae glass stem so it doesnt float". The food in the glass threw a hard dark shadow that showed through the clear foot, and the pale stem was lost on the pale table. No model changed.
- In a glass on a spread foot (it has a `glassHem`) the food casts no shadow of its own, as in the kitchen's stemmed drinks (`heroBuild.ts`), and each foot has one soft spot (`feetSpots` in `subject.ts`).
- The stem has its own firmer line down its sides (`glassStem`, `stemEdges` in `kit/crystal.ts`).
- Changed with it, as they are the same kind of glass: sundae v01 v02, sorbet coupe v01 v02, milkshake v01. Drinks, jars and tumblers are as they were. Test: `footedGlass.test.ts`.

## Salads, always in a bowl (29 Dec 2026)

The user: "make good forms of the salad....and one rule....always in a bowl...never on just a plate....sculpt the full salad forms....with croutons and other stuff". Branch `salad-bowls`.
- **New sculpts** in `assets-src/heroes_salads.py` (salad-bowl moved there from `heroes_final_b.py`, coleslaw from `heroes_h25.py`). A salad is modelled whole: leaves let fall one on the other over a height map, held off the bowl's wall, then croutons, then what the table brings. Three leaves (cos, baby spinach, torn cabbage), carved chicken and steak, flaked salmon, halved eggs, cheese shavings, garlic chips. What lies on the leaves is set to the lowest of the three toss heights, so nothing floats on any of them.
- **Bowls:** salad-bowl is wood, a flared white dish and a yellow glaze (v03 was a plate). Slaw v02 to v04 are wood, a peach glaze and white (they were a tub, a bare plate and a shallow dish). Slaw v01 is the one the user called finished: unchanged, and only for its own table (`keptOnly`).
- **Tomato, avocado, fruit and the rest** still come from the kitchen's own cuts, in six to eight places left tilted among the leaves (`fixed`), none near enough to touch another; a piece smaller than its place is let down until it touches (`touch`).
- **Croutons are part of every tossed salad**, as a bun is of a burger; a baguette on the table adds more and names them.
- **No salad on a plate any more:** with the assets on, the composed `leaf-salad` is the tossed bowl (`pick.ts`); a world dish of leaves (garlic stir-fry romaine) keeps its look but in a bowl. With `?assets=0` nothing changes.
- Test: `salad.qa.test.ts` (every variant is a bowl, and no salad or slaw over all tables, courses, Wilds and four presses is on a plate).
