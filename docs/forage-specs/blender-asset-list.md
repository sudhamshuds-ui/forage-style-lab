# Forage Blender asset list

Checked against `origin/composable-dishes` at fbf6c1c (R13 follow-up tip, fetched 15 Dec 2026). Built on the 3 Dec draft in blender-form-list.md and rechecked against the code. Variety numbers come from my own sweep of 965 tables x 4 courses x Wild 0/100 = 7,720 plated ideas, using the same tables as variety.qa.test.ts (data: /workspace/blender-asset-work/usage.json).

## 1. The short version

| Tier | Families | Variants | What it is |
|---|---|---|---|
| Tier 1 | 34 | 224 | Biggest repetition and accuracy wins. Seven groups, G1 to G7. Do in order. |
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

## 4. Tier 1

### G1 Proof (pipeline + 3 assets)

#### Herb garnish set (herb-garnish)
- For: Herb is in 70% of all 7,720 plated ideas (5,422), and every one is the same coded leaf: herbLeaf() in elements.ts, a flat 0.34 to 0.58 cm blade. Plus chive rods and torus rings. The green fleck on a plate never changes.
- Real world: Basil: cupped, a pale midrib, ruffled edge, lighter underside. Flat-leaf parsley: three serrated lobes on a thin stem. Mint: oval, puckered between veins, serrated. Thyme: tiny paired leaves on a woody stem. Dill: feathery fronds. Chive: hollow rod cut on the slant, pale cut ends. No two leaves alike, each curls a little.
- Variants (7): basil leaf, whole, cupped; basil leaf, torn half; flat-leaf parsley leaflet pair; mint leaf pair; thyme sprig (3 cm); dill frond; chive batons, six cut pieces as one scatter mesh.
- Size (cm, l x w x h): basil 2.5 x 1.8 cm, parsley leaflet 1.5 x 1.2, mint 2.0 x 1.3, thyme 3.0, dill 3.0 x 1.5, chive baton 1.0 x 0.25. Garnish layer may scale them to 60%: check against the render..
- Replaces: herbLeaf() and chive() (role herb, doubleSided) in elements.ts / components.ts.

#### Ice cream scoops and quenelles (scoop-set)
- For: quenelle:ice-cream is in 20.7% of ideas (1,600 of 1,612 quenelle uses): always the same ball on a flat foot with a ruffled lip (quenelle() in components.ts, radius 1.7 to 1.9 cm).
- Real world: A real scoop is a slightly flattened sphere with a ridged skirt where the scoop edge pressed, dimpled and crazed on top. Craggy artisan scoops are lumpy with flecks. A quenelle is a smooth three-faced oval with two soft points. A ripple scoop has a sauce ribbon folded through it. Two scoops touch and lean.
- Variants (5): classic ball with skirt; craggy ball with surface dimples; quenelle oval (3-faced); ripple ball (fold line cut into the surface, painted by the sauce role); two-scoop pair, offset.
- Size (cm, l x w x h): ball 4.0 to 4.6 cm across x 3.8 tall (match the current footprint within 15%); quenelle 6.5 x 3.2 x 3.2; pair 7.0 x 4.2 x 5.5.
- Replaces: quenelle() in components.ts (kind quenelle, parts quenelle:ice-cream and quenelle:custard).

#### Cut mushroom set (mushroom-cut)
- For: mushroom slice 3.4% and half 2.0% of ideas. Known shape problem: both are cut from an upright mushroom by planes, then tipped flat, so they read as thick brown coins with no cap-and-stem cut face (you asked for new cut mushroom forms on 3 Dec).
- Real world: A button or cremini cut top to bottom shows a keyhole: a domed brown cap skin on top, white flesh, a thin dark gill line under the cap, a stem that tapers down with a slightly fibrous cut face. Sauteed: golden-brown edges, caramel patches on the cut face, glossy. 4 to 5 mm thick for a slice.
- Variants (6): slice, keyhole silhouette (3 outline shapes); half, cut face up; half, cut face down and seared; quarter wedge with stem; sauteed slice, browned rim; small whole button (garnish, skewer).
- Size (cm, l x w x h): slice 4.5 x 4.0 x 0.5, half 4.5 x 2.5 x 3.5, whole button 3.0 x 3.0 x 3.0.
- Replaces: mushroom:slice and mushroom:half (roles mushroom + mushroomCut; skin kind mushroom reads uv.x 0 cap, 0.5 gills, 1 stem, and ownPos).

### G2 Finishing pieces

#### Tuile, wafer and caramel crisp set (tuile-crisp)
- For: tuile:pastry is in 34.1% of ideas (2,635 uses, 94% of all tuile): one curved strip, tuile() in components.ts. tuile:caramel adds 2.2%.
- Real world: Tuile: thin curl of biscuit baked on a rolling pin, lacy uneven edges, golden centre. Langue de chat: flat thin oval wafer. Cigar roll: wafer rolled into a hollow tube. Brittle shard: angular, glassy, amber, with faint bubbles. Filo crisp: ruffled, flaky layers.
- Variants (8): curled tuile (current look, but real edge); flat lacy wafer; cigar roll; brittle shard, angular (caramel role, glassy amber); caramel shard, thin curved; filo crisp, ruffled; savoury parmesan lace crisp (round, holed lace); spun caramel nest, small.
- Size (cm, l x w x h): tuile 7.0 x 3.0 x 2.2, wafer 6.5 x 3.0 x 0.25, cigar 8.0 x 1.2 x 1.2, shard 4.5 x 2.5 x 0.4.
- Replaces: tuile() in components.ts (tuile:pastry, tuile:caramel).

#### Cream finishes (cream-set)
- For: whip:cream is in 24.3% of ideas (1,879 uses, 100% the same form): one star rosette, whippedCream() in components.ts.
- Real world: Piped rosette with sharp star ridges and a curled tip; soft dollop with a peak; spooned quenelle of cream; piped zigzag line; loose cloud of chantilly. Whipped cream is matte, never glossy.
- Variants (5): star rosette, tall; shallow rosette; soft dollop with a peak; cream quenelle (spooned oval); piped zigzag line.
- Size (cm, l x w x h): rosette 2.6 x 2.6 x 2.2, dollop 3.5 x 3.2 x 2.5, zigzag 6.0 x 1.2 x 1.0.
- Replaces: whippedCream() in components.ts (whip:cream).

#### Sauce and puree marks (sauce-marks)
- For: smear is in 26.2% of ideas across 15 sauce colours (caramel 512, citrus oil 385), always one fat-start tapering swipe: smear() in components.ts. puree (4%) is always the same low round with a well.
- Real world: Spoon swoosh: fat round start, long tail, a clean edge on one side. Brush swipe: ragged dry-brush edge. Comet: one big dot with a trail of smaller dots. Arc: a curved smear round the plate edge. Drizzle zigzag: thin cylindrical line, slightly raised. Puree quenelle: spooned oval with a flat top.
- Variants (8): spoon swoosh with tail; dry-brush swipe; comet: dot with trail; curved arc smear; drizzle zigzag (thin raised line); puree quenelle; puree round with swirl well (current look, better); splatter: five irregular drops.
- Size (cm, l x w x h): swoosh 9.0 x 2.0 x 0.3, arc 10.0 x 1.5 x 0.3, comet 6.0 x 1.4 x 0.35, quenelle 4.5 x 2.4 x 1.8.
- Replaces: smear() and puree() in components.ts, drizzle kind.

#### Dots, gels, microherbs and rings (garnish-micro)
- For: Garnish layer: gel 61.5%, oil-dot 56.3%, microherb 46.6%, ring 11.2% of ideas. Each is one coded primitive: a hemisphere (dot), a squashed hemisphere (gel), three ellipsoids (microherb), a torus (ring).
- Real world: Oil: flat clear lens, wider than tall, with a bright rim; sizes vary 2 to 6 mm. Gel pearl: tight bead, slightly taller, sometimes a trio fused. Microherb: pea-shoot tendril, micro cress with two round leaves on a hair stem, micro basil. Ring: a ring of scallion or chilli, hollow, uneven wall.
- Variants (8): oil lens cluster (3 sizes, touching); gel pearl trio; single gel pearl with highlight dimple; pea-shoot tendril microherb; micro cress, two round leaves; micro basil, three leaves; scallion ring, irregular; chilli ring with seed hint.
- Size (cm, l x w x h): dots 0.2 to 0.6 cm, microherbs 1.0 to 1.5 cm tall, ring 0.6 cm across.
- Replaces: dot(), microherb(), garnishRing() in components.ts.

### G3 Platforms and dessert bases

#### Toast and bread slices (toast-bread)
- For: baguette:toast is in 14.0% of ideas (1,080 uses, 82% of baguette use) and snack toast-board is 39% at Wild 0 and 53% at Wild 100. It is one coded rounded box 8 x 11 x 1.7 cm (toast() in elements.ts), so every toast board is the same slice.
- Real world: Sandwich loaf: square slice with domed top and a crust ring. Sourdough: wide oval, big irregular holes, blistered crust. Baguette bias cut: long narrow oval, small holes, crisp crust. Ciabatta: rough rectangle, floury, deep holes. Toasted: golden face, pale crumb at the edges, slight warp. The top must stay flat enough to carry toppings (platform rule).
- Variants (5): sandwich-loaf slice, domed; sourdough oval slice; baguette bias slice, long; ciabatta rectangle; rustic thick-cut, toasted.
- Size (cm, l x w x h): sandwich 10.0 x 10.0 x 1.7, sourdough 12.0 x 9.0 x 1.7, baguette 15.0 x 6.0 x 1.7, ciabatta 11.0 x 8.0 x 2.0 (the size table says toast 11 x 8 x 1.7: stay within 15% except where noted).
- Replaces: toast() in elements.ts (baguette:toast; platform form: keep a flat top, see PLATFORM_FORMS in build.ts).

#### Pancakes and crepes (pancake-crepe)
- For: milk:pancake is in 12.9% of ideas (999 uses, 99% of milk use): one lathe disc R 6 cm, 0.8 cm thick. Dessert 0 is 38% pancake-stack, snack 24%.
- Real world: American pancake: thick (1.2 to 1.5 cm), golden face with a paler lacy ring at the edge, tiny pores, a slightly domed top. Silver-dollar: small and puffy. Crepe: very thin, lacy brown spots, folded in quarters (triangle) or rolled. Dutch pancake: wide, crisp, ruffled rim.
- Variants (5): fluffy American, thick, pale rim; thin pancake with lacy browning; silver-dollar (7 cm); crepe folded in quarters; crepe rolled, cut end showing.
- Size (cm, l x w x h): American 11.0 x 11.0 x 1.3, silver-dollar 7.0 x 7.0 x 1.2, crepe quarter 10.0 x 6.0 x 0.6.
- Replaces: milk:pancake lathe in elements.ts (stack platform: keep a flat top).

#### Tart and pastry cases (tart-shells)
- For: tart:pastry/cream etc. 620 uses; tart is 31% of Dessert 0 and 33% at Wild 100. All tarts are the same 11 cm round with 22 to 28 flutes (tartShell() in components.ts).
- Real world: Tart: thin golden base, fluted wall of crimped pastry, filling level slightly below the rim. Rectangle tart: straight sides, clean corners. Tartlet: 6 cm, higher straight wall. Galette: free-form, the edge folded over roughly, filling bare in the middle. Scalloped edge: double-pinched crust.
- Variants (6): round fluted 11 cm (current look, finer flutes); rectangle tart 20 x 8; tartlet trio (3 separate cases, 6 cm); galette with folded edge; scalloped tall-wall quiche tin; shallow open tart with crimped rim.
- Size (cm, l x w x h): round 11.0 x 11.0 x 2.0, rectangle 20.0 x 8.0 x 2.0, tartlet 6.0 x 6.0 x 2.4, galette 14.0 x 13.0 x 2.0.
- Replaces: tartShell() in components.ts (roles tart and tart_fill; keep the fill as its own mesh).

#### Pudding and spoon desserts (dessert-fillings)
- For: Rice pudding is still a flat pale smear (round 13, unresolved). dessert-bowl is 10% of Dessert 0 and 25% of Wild 100; plated-dessert 21% and 14%. Pudding and custard bases are shapeless pools today.
- Real world: Rice pudding: a creamy mound with a skin, a spoon dent, visible grain texture, cinnamon fleck. Creme caramel: a wobbling dome, amber sauce running down the side. Panna cotta: a pale tall dome that sags slightly. Mousse: a spoon quenelle with a smooth top. Crumble bake: lumpy golden crumbs over bubbling fruit. Parfait: layered cut face.
- Variants (6): rice pudding mound with spoon dent; creme caramel dome with caramel run; panna cotta dome; mousse quenelle; crumble-topped fruit bake, lumpy; parfait layers cut face (3 bands as separate roles).
- Size (cm, l x w x h): rice mound 9.0 x 9.0 x 4.0 (fills the bowl), creme caramel 7.0 x 7.0 x 4.0, mousse quenelle 5.5 x 3.0 x 2.8, crumble 10.0 x 10.0 x 3.0.
- Replaces: mash:risotto dessert mound and ricePudding() path in build.ts, dessert-bowl fills, puree.

### G4 Proteins (cooked forms)

#### Steak, cooked cuts (steak-set)
- For: steak:steak 5.6% of ideas (70% of all steak use is the one sliced steak), steak:cube 2.3%, mince. Round 13 follow-up fixed the colour; the form is still one slicedSteak() recipe.
- Real world: Seared striploin: dark brown crust, a creamy fat cap, even pink centre, crosshatch grill marks optional. Sliced on the bias: 6 to 7 slices fanned, pink face toward the camera, crust edge dark. Medallion: round, tied, thick. Cubes: seared on every face, pink inside, edges irregular. Mince: browned clumps with crisp bits. Strips for stir-fry: seared, thin.
- Variants (9): striploin, whole, fat cap; medallion (round, thick); sliced fan, bias cut; sliced shingled, thick cut; seared cube (bite size, uneven); rough chunk (stew size); stir-fry strip; pan-crumbled mince clump; mince heap.
- Size (cm, l x w x h): steak 14.0 x 8.0 x 2.5, medallion 6.5 x 6.5 x 3.0, cube 2.45, strip 6.0 x 1.2 x 0.8, mince clump 2.5.
- Replaces: slicedSteak(), steak:cube, steak:mince in elements.ts (roles steak..., skin kind steak: pale = inside, green = crust).

#### Chicken, cooked cuts (chicken-set)
- For: chicken:slice 3.9%, torn 1.9%, drumstick 0.4% of ideas; slice is 62% of chicken use. Slices are one flat sliced breast, torn is one blob. No whole drumstick unless it is the dish.
- Real world: Roast breast sliced: a golden skin edge, a white fibrous cut face with a damp sheen. Thigh: boneless, skin-on, scored, glossy crisp skin. Pulled: long loose fibres in a clump. Torn chunk: ragged with visible grain. Cube: golden outside, white inside. Goujon strip: breaded or seared strip.
- Variants (7): sliced breast fan, skin edge; boneless thigh, skin-on, scored; pulled / shredded clump; torn chunk with grain; golden cube; strip (stir-fry or goujon); drumstick (keep, only when it is the dish).
- Size (cm, l x w x h): breast slice 8.0 x 5.0 x 1.2, thigh 11.0 x 7.0 x 3.0, torn 4.0 x 1.5 x 1.2, cube 2.4, strip 6.5 x 1.5 x 1.2.
- Replaces: slicedBreast(), tornChicken(), chicken:cube, chicken:mince in elements.ts (roles chicken..., never pink).

#### Salmon forms (salmon-set)
- For: salmon:fillet 2.6%, ribbon 1.6%, cube 1.5%, slice 1.1%, flake 0.5% of ideas. Strips and slices look alike (and pepper strips look the same, 27 Nov). Fillet is salmonFillet() in forms/salmon.ts, one shape.
- Real world: Seared fillet: crisp bronze skin side, pale pink-orange flesh with white albumin lines, flakes layered on the cut side (myomere ridges). Sashimi slice: translucent coral rectangle with fine white fat lines. Smoked ribbon: thin folded sheet, glossy. Flake: a layered chunk that falls apart along white lines. Tartare cube: small glossy dice.
- Variants (7): seared fillet, skin up; seared fillet, skin side down (flesh up, flaking); sashimi / crudo slice with fat lines; smoked ribbon folded; flaked chunk, layered; tartare cube; confit flake pair.
- Size (cm, l x w x h): fillet 12.0 x 5.0 x 2.5, slice 7.5 x 3.5 x 0.3, ribbon 6.0 x 2.0 x 1.0, flake 2.0, cube 2.2.
- Replaces: salmonFillet(), salmon slice/ribbon/flake/cube in elements.ts (roles salmon..., skin kind salmon).

#### Egg forms (egg-set)
- For: eggs:omelette 3.4% and fried egg 2.0% of ideas; half only 0.2%. One fried egg shape (friedEgg() in elements.ts) with one yolk, one omelette fold.
- Real world: Sunny-side up: round yolk, wobbly white, a crisp lacy brown edge, slight puff. Over-easy: yolk covered by a thin white fold. Soft-boiled half: jammy orange yolk with a ring, white cut face. Poached: loose white wisps round a yolk dome. Soft scramble: curds, glossy, uneven. Omelette: golden fold with a pale seam.
- Variants (7): sunny-side up, lacy edge; sunny-side up, rounder neat white; over-easy; soft-boiled half, jammy yolk; poached egg; soft scramble mound; omelette fold (current, finer seam).
- Size (cm, l x w x h): fried 9.0 x 9.0 x 1.4, half 6.0 x 3.0 x 4.4 (size table), poached 6.5 x 6.0 x 3.5, omelette 16.0 x 9.0 x 2.5.
- Replaces: friedEgg(), eggs:half, eggs:omelette in elements.ts (roles white, yolk).

### G5 Fruit cuts

#### Citrus cuts (orange, lemon, lime) (citrus-set)
- For: orange:wheel 5.8%, lime:wedge 4.9%, lemon:wedge 3.9%, orange:wedge 3.2% of ideas. Wedge is 88% of lime and lemon use and wheel 64% of orange: the same wheel/wedge on a plate. Segments are not carried by the coded cut (cutBody with a wedge-count only).
- Real world: Wheel: a thin ring of rind, white pith, then 8 to 10 flesh segments with membrane spokes and a pale hub; juice vesicles glisten. Wedge: a curved rind back, white pith, two or three segment faces. Half-wheel: a half-moon. Supreme segment: skinless crescent of flesh, no membrane. Twist: spiral of peel. Zest: thin curls. Seeds: a few pale seeds in lemon and lime wedges.
- Variants (8): wheel with segments and spokes; half-wheel (half-moon); wedge with rind and pith; wedge squeezed, partly curled; supreme segment pair; peel twist; zest curls, small scatter; cheek (lime half, cut face up).
- Size (cm, l x w x h): orange wheel 7.5 x 7.5 x 0.6, lemon wheel 5.5 x 5.5 x 0.3, lime wheel 4.5 x 4.5 x 0.3, wedge 4.0 to 5.5 x 2.4 to 2.8 x 2.4 to 2.8; model once at orange size, scale per fruit.
- Replaces: cutElement wheel/wedge/half for orange, lemon, lime (roles orangeWheel, limeWedge etc., skin flesh with pale/green; one generic asset, manifest maps the roles per fruit).

#### Watermelon cuts (watermelon-set)
- For: watermelon:cube is 8.1% of ideas and it is the only watermelon form (625 of 625 uses). Every watermelon plate is the same cube.
- Real world: Cube: crisp square edges, shiny cut faces, a few black seeds visible on one face. Ball: a scooped sphere. Slab: 1 cm thick rectangle used for crudo and steaks. Wedge: a crescent with green rind edge, thin pale band, red flesh. Triangle slice: the classic party wedge, rind attached. Rind strip: green skin, white band.
- Variants (6): cube with a seed or two; cube, rough hand-cut; melon ball; slab 8 x 5 x 1 (crudo); wedge crescent with rind; triangle slice with rind and seeds.
- Size (cm, l x w x h): cube 3.0, ball 3.0, slab 8.0 x 5.0 x 1.0, wedge 8.0 x 4.0 x 3.5.
- Replaces: watermelon:cube in elements.ts (skin kind melon; seeds are painted: watermelon form tests apply).

#### Strawberry cuts (strawberry-set)
- For: strawberry:half 5.5% (68% of strawberry use), slice 2.6%. One half (a lathe cut) and one slice.
- Real world: Half: a heart-shaped cut face, white pith core, red radiating flesh, a pale ring under the skin, calyx leaf on top (or hulled). Fan: slices cut nearly through, fanned. Quartered: wedge. Whole with calyx. Diced: 5 mm cubes.
- Variants (6): half, hulled, heart cut face; half with calyx leaves on; fanned strawberry; quarter; whole with calyx; diced scatter.
- Size (cm, l x w x h): half 3.5 x 1.7 x 4.0 (laid 3.5 x 2.5 x 1.7), fan 4.5 x 3.0 x 1.6, quarter 3.2 x 1.4 x 1.4.
- Replaces: strawberry:half, strawberry:slice (family berry-flesh).

#### Blueberries and grapes (berry-grape)
- For: blueberries:berry 7.4% and grapes:berry 7.1% of ideas, each a single form (569 and 555 uses). Every blueberry is the same sphere.
- Real world: Blueberry: slightly flattened sphere, a five-point star crown at the top, matte blue bloom, size varies 10 to 15 mm, some slightly squashed. Grape: oval, a small stem scar, taut skin, glossy; half grape shows a flesh face with seed shadow; cluster of three on a green stem.
- Variants (6): blueberry, three sizes; blueberry, squashed / burst; blueberry heap of five (merged); grape whole with stem scar; grape half, seeds showing; grape trio on stem.
- Size (cm, l x w x h): blueberry 1.2, grape 1.8 x 1.6, heap 3.5 x 3.0 x 1.6.
- Replaces: oneBlueberry() in forms/blueberries.ts, grapes:berry (keep role names blueberries:berry, grapes:berry).

#### Avocado cuts (avocado-set)
- For: avocado:slice 6.4% of ideas (85% of avocado use), cube 1.1%, smash. Half is banned in composed dishes.
- Real world: Slices: crescent strips with dark skin on one edge and ripe yellow-green flesh grading to deep green. Fan: five slices attached at the top, fanned. Cube: 1.5 cm dice, soft edges. Smash: chunky mash with visible lumps, never a smooth dome. Quarter peeled.
- Variants (6): crescent slice, skin on; peeled slice, slightly curved; fan of five; cube, soft edges; chunky smash mound; slice laid flat, thick cut.
- Size (cm, l x w x h): slice 8.0 x 3.0 x 0.6, fan 9.0 x 5.0 x 0.8, smash 8.0 x 8.0 x 3.0.
- Replaces: avocado slice/cube/smash in elements.ts (roles avocadoSlice..., skin flesh; green = dark skin colour).

#### Apple cuts (apple-set)
- For: apple:slice 4.2%, wedge 2.0%, cube 0.8% of ideas, cut by the shared cutBody recipe (same recipe as pear, peach, tomato).
- Real world: Wedge: red skin back, cream flesh, a star-shaped core channel with 1 or 2 brown seeds. Thin half-moon slice with a core notch. Round slice (cross-section) showing the star core. Matchsticks. Dice. Baked half: caramelised, wrinkled skin.
- Variants (6): wedge with core channel and seeds; half-moon slice; round cross-section slice with star core; matchstick bundle (julienne); dice scatter; baked half, wrinkled skin.
- Size (cm, l x w x h): wedge 5.5 x 3.0 x 2.5, slice 7.5 x 5.5 x 0.4, round slice 7.0 x 7.0 x 0.5, match stick 5.0 x 0.5 x 0.5.
- Replaces: cutElement wheel/wedge/slice/cube for apple (family apple-flesh).

#### Pear cuts (pear-set)
- For: pear:slice 3.4%, half 2.1%, cube 0.9% of ideas; the half is the dessert hero (Poires Belle Helene).
- Real world: Poached half: teardrop with a stem end, a scooped core cavity, creamy flesh with a faint glaze, a thin skin edge. Fan-sliced half. Quarter with the core cut out. Long teardrop slice. Brown bruise freckles are a no.
- Variants (5): poached half, cored; half, sliced and fanned; quarter, cored; long teardrop slice; dice.
- Size (cm, l x w x h): half 9.5 x 7.0 x 3.5, slice 6.0 x 4.0 x 0.4.
- Replaces: cutElement half/slice/cube for pear (family pear-flesh).

#### Peach cuts (peach-set)
- For: peach:slice 3.1%, wedge 2.8%, half 1.7%, cube 0.9% of ideas. Round 12 part 3 turned the half cut-face-down because the pit cavity read as an empty cup.
- Real world: Half: a velvety blushed skin, deep orange-red radiating from a stone cavity on the cut face (a dimple, not a cup). Roasted half: caramelised, slumped, glossy. Wedge: skin edge, a slit where the stone was. Thin slice. Stone-in whole with a cut made.
- Variants (6): half, cut face up, shallow stone dimple; roasted half, cut face down, caramel top; wedge with skin; thin slice; cube; whole peach with bite cut.
- Size (cm, l x w x h): half 7.0 x 3.5 x 6.8 (laid 7.0 x 6.8 x 3.5), wedge 5.5 x 3.0 x 2.8.
- Replaces: cutElement half/wedge/slice/cube for peach (family peach-flesh).

### G6 Veg, dairy and the universal cut kit

#### Garlic (garlic-chips)
- For: garlic:chip is 6.2% of ideas and the only garlic form (475 of 475). Garlic is never a bulb.
- Real world: Fried chip: thin oval slice, curled at the edge, golden with a pale centre, brittle. Minced garlic: tiny irregular grains. Crushed: a split flattened clove segment. Sliced raw: pale cream, flat.
- Variants (5): chip flat, golden; chip curled; chip folded over; minced garlic scatter; sliced raw, pale.
- Size (cm, l x w x h): chip 1.6 x 1.2 x 0.12, minced scatter 3.0 x 2.0 x 0.2.
- Replaces: garlic:chip in elements.ts (role garlic chip, family garlic-chip).

#### Potato cuts (potato-set)
- For: potato:wheel 2.7% of ideas (45% of potato use), whole 1.1%, cube 0.7%, fries 0.5%, wedge 0.2%. Cubes and wedges come from one rounded cutBody, the same recipe as the fruit.
- Real world: Roast wedge: skin-on, crisp golden edges, fluffy white inside, a scored top. Roast cube: irregular with crisp corners. Hasselback: a fan of thin slices attached at the base. Smashed potato: crisp lacy edge, flat. New potato half: thin skin, creamy yellow cut face. Fries: straight golden sticks with blisters. Gratin slices: thin overlapping scallop.
- Variants (8): roast wedge, skin on; roast cube, irregular; hasselback fan; smashed potato, lacy edge; new potato half; fries, skin-on; gratin slice scallop (thin, overlapping); wheel, thick.
- Size (cm, l x w x h): wedge 6.0 x 3.0 x 3.0, cube 2.45, hasselback 8.0 x 4.5 x 3.0, smashed 7.0 x 6.5 x 1.5, new half 5.0 x 3.5 x 2.0, fries 7.5 x 1.2 x 1.2.
- Replaces: cutElement wedge/cube/wheel for potato, potato:fries, potato:whole (role potato..., skin kind potato).

#### Pepper cuts (pepper-set)
- For: pepper:strip 3.9% of ideas (72% of pepper use). One wavy band; the user noted it looks the same as salmon strips.
- Real world: Roasted strip: blistered skin with black char patches, glossy, curled, a pale inner face. Raw julienne: thin straight sticks. Ring: a round cross-section with white ribs and seed lines. Diced. Stuffed half: boat shape with filling room.
- Variants (6): roasted strip, blistered and curled; roasted strip, torn wide; raw julienne bundle; ring, cross-section; dice; half boat (stuffed).
- Size (cm, l x w x h): strip 7.0 x 1.6 x 0.4, julienne 6.0 x 0.5 x 0.5, ring 6.0 x 6.0 x 0.4, half 9.0 x 4.5 x 5.0.
- Replaces: pepperStrip(), pepperHalf(), pepper:slice in elements.ts (skin kind pepper).

#### Onion cuts (onion-set)
- For: onion:wheel 4.7% (77% of onion use), ring 1.4%.
- Real world: Ring: concentric translucent layers with a violet edge, thin. Petal: one curved layer. Half-moon slice. Brunoise dice. Caramelised strands: a glossy brown tangle. Pickled red slivers: hot-pink curl. Scallion ring (see garnish).
- Variants (6): ring set, separated rings; petal layers; half-moon slice, thin; brunoise scatter; caramelised strand heap; pickled sliver curl.
- Size (cm, l x w x h): wheel 7.0 x 7.0 x 0.4, half-moon 7.0 x 3.5 x 0.3, brunoise 4.0 x 3.0 x 0.4, strand heap 6.0 x 5.0 x 2.0.
- Replaces: onionRing(), onion:wheel in elements.ts (family onion-flesh).

#### Tomato cuts (tomato-set)
- For: tomato:wedge 2.4%, wheel 1.8%, halfmoon 1.0%, half 0.4%. All four from one cutBody tomato.
- Real world: Wedge: thin red skin edge, juicy walls, gel pockets with seeds, a green calyx on one end. Cherry half: cut face showing locules and seeds. Wheel: 4-chamber cross-section. Roasted half: slumped, blistered skin, glossy. Concasse dice: skinless. Vine cherry sprig.
- Variants (6): wedge with locules and seeds; cherry half, cut face up; wheel with chambers; roasted half, blistered; concasse dice scatter; cherry whole on a vine stub.
- Size (cm, l x w x h): wedge 4.0 x 3.0 x 3.0, cherry 2.5 x 2.5 x 2.2, wheel 6.5 x 6.5 x 0.6.
- Replaces: tomatoWedge(), tomatoHalfmoon(), tomato:wheel/half (roles tomato_seed, tomato_calyx, family tomato-flesh).

#### Cheese forms (no cartoon wedge) (cheese-set)
- For: cheese:crumble 3.1% of ideas, wedge 2.8%, slice 1.0%, cake 0.3%, shaving in the garnish layer. Crumble is a 0.6 to 0.85 cm lump (crumble() in elements.ts); the board wedge is one shape.
- Real world: Slice: thin square or rectangle, soft corners, a cut edge. Shaving: thin curl of parmesan with crystal flecks. Crumble: feta blocks, goat cheese clumps, uneven. Grated: a loose nest of strands. Melted: a pool with pull. Board wedge: a rind, a cut face, never holes. Halloumi: a thick slab with brown grill marks. Torn mozzarella: soft ragged white pieces.
- Variants (10): thin slice, square; folded slice; parmesan shaving curl; feta crumble blocks (merged scatter); goat cheese crumble clumps; grated nest; melted pool with a pull; board wedge with a rind (soft-ripened); halloumi slab, grill marks; torn mozzarella pieces.
- Size (cm, l x w x h): slice 5.0 x 4.0 x 0.5, shaving 4.0 x 1.5 x 0.12, crumble 1.3, nest 5.0 x 5.0 x 2.0, wedge 8.0 x 6.0 x 4.0, halloumi 7.0 x 4.0 x 1.2.
- Replaces: cheeseWedge(), cheeseShaving(), cheese:slice/crumble/cube in elements.ts (roles cheese_body, skin pores or flesh).

#### Universal cut kit (missing real-world cuts) (cut-kit)
- For: The kitchen has no brunoise, julienne, rough chop, ribbon, shred, crushed or segment form for any ingredient. Stews and stir-fries are one merged mass; salads reuse the same slice and wedge.
- Real world: Colour-agnostic shape kits that take any flesh role. Brunoise: 3 mm cubes in a clump. Julienne: 5 cm matchsticks, a small bundle. Rough chop: mixed 1 to 2.5 cm chunks. Ribbons: peeler strips curled in a loose S. Torn: ragged pieces with a feathered edge. Crushed: pebbly shards. Shred: fine strands. Segments: crescent flesh without membrane.
- Variants (8): brunoise clump; julienne bundle; rough chop mix (5 pieces); peeler ribbon, curled; torn pieces trio; crushed shards; shredded strands nest; segment crescents.
- Size (cm, l x w x h): brunoise clump 4.0 x 3.0 x 1.2, julienne 5.0 x 2.0 x 0.8, ribbon 8.0 x 1.8 x 0.8, rough chop piece 2.0.
- Replaces: no coded form (new forms, wiring in a later group). Manifest roleMap decides the ingredient colour.

### G7 Leaf beds and main-course kit

#### Leaves and leaf beds (leaf-beds)
- For: leaves:romaine/spinach/cabbage bases are 6.2% of ideas; spinach:leaf 4.7%, cabbage:leaf 2.8%, romaine:leaf 1.8%. The bed today is a pale mound with a few big flat leaves at the edges (you asked for a big bed of leaves).
- Real world: Romaine: long leaf, a thick white midrib, ruffled frilly edge, a darker tip, heart leaves small and pale. Baby spinach: spoon-shaped, glossy, a visible vein, pale stalk. Cabbage: cupped savoy with veins, or shredded slaw ribbons. A bed: 15 to 25 leaves overlapping in layers, edges curling up, a lower pale heart showing at the middle.
- Variants (9): romaine leaf, whole; romaine heart leaf, small; baby spinach leaf, flat; baby spinach leaf, curled; savoy cabbage leaf, cupped; shredded slaw ribbons; bed: romaine torn, 22 cm; bed: spinach heap, 20 cm; bed: shredded slaw mound.
- Size (cm, l x w x h): romaine leaf 12.0 x 6.0 x 0.2, spinach 8.0 x 4.5 x 0.15, cabbage 12.0 x 8.0 x 0.3, beds 18 to 22 cm across, 3 to 5 cm high (<= 8000 triangles).
- Replaces: romaineLeaf(), spinach:leaf, cabbage:leaf, the leaves:* base builder in build.ts (roles romaine, romaine_rib, spinachLeaf; leafMap uv1 for veins).

#### Main-course bases: grain, noodle and rice (main-bases)
- For: Main at Wild 100 is 82% circular plate (788 of 965); 571 of those tables hold no protein and 494 are fruit, veg or cheese with no other main archetype. Rice is the only starch base (rice-bowl 6% of ideas, mash:risotto 2.8%), always one smooth mound.
- Real world: Rice mound: visible rice grains, shaped with a rice paddle, a fork ridge. Pilaf: loose separate grains, glossy. Tahdig: a crisp golden disc, lacy edge. Rice noodle nest: flat white ribbons, a tangled round nest. Spaghetti twirl: a fork-wound nest, strands showing. Pappardelle fold: wide ribbons folded. Short pasta scatter: penne or rigatoni, hollow ends.
- Variants (8): rice mound with paddle marks; loose pilaf spread; tahdig disc; rice noodle nest (flat ribbons, pho style); spaghetti twirl; pappardelle fold; short pasta scatter (penne/rigatoni); quinoa-style grain bed (small round grains).
- Size (cm, l x w x h): rice mound 11.0 x 11.0 x 4.0, tahdig 16.0 x 16.0 x 1.5, noodle nest 12.0 x 12.0 x 5.0, spaghetti twirl 9.0 x 9.0 x 5.0.
- Replaces: rice bowl mound and mash:risotto in build.ts (new forms for the noodle and pasta items: they need a driver ingredient in traits, see the wiring note).

#### Flatbread and wraps (flatbread-wrap)
- For: Bread is only toast and croutons; no wrap, flatbread or roll. The world-dish list names pita, naan, injera and tortilla as NEW. Part 5 constructions (wrap, roll) are held.
- Real world: Naan: teardrop, charred blisters, a brushed sheen. Pita: round, a puffed pocket, split open. Tortilla: pale round, brown toasted spots. Flatbread (blistered): thin, bubbly, char. Injera: a spongy dimpled surface. Wrap cut across: a spiral of leaf and filling, two halves on the bias.
- Variants (6): naan teardrop, charred blisters; pita round, one half cut open; tortilla, toasted spots; blistered flatbread wedge; injera round, sponge dimples; wrap halves, filling visible at the cut.
- Size (cm, l x w x h): naan 20.0 x 11.0 x 0.8, pita 15.0 x 15.0 x 0.8, tortilla 20.0 x 20.0 x 0.3, wrap half 9.0 x 4.0 x 4.0.
- Replaces: no coded form (new; the platform packing and stack height rules in layouts.ts apply).

#### Sheet pan, skillet and baking dish (traybake-pan)
- For: Main has no roast-tray archetype: gratin-dish, skillet-bake and stew-bowl all use a round bowl ware. A roast tray with parchment is what fruit, veg and cheese mains need.
- Real world: Sheet pan: rimmed aluminium tray with a parchment liner, browned oil spots. Skillet: cast-iron round pan, a short handle, a pour lip. Baking dish: oval ceramic with a handle ear each side, scorched bubbling edge. Used as a platform piece on a slate or board, not as a new ware.
- Variants (4): sheet pan with parchment 24 x 16; cast-iron skillet 18 cm with handle; oval baking dish with ears; small enamel roasting tin.
- Size (cm, l x w x h): sheet pan 24.0 x 16.0 x 2.0, skillet 18.0 (+ handle 10.0) x 4.5, dish 22.0 x 14.0 x 5.0.
- Replaces: no coded form (new platform pieces; mark them as ware-like for rest.ts. Check ware floor and bowlWall assumptions before you wire them).

## 5. Tier 2

### Tier 2 families (do as usage allows, in this order)

#### Cake and baked dessert slices (cake-slices)
- For: butter:cake (20 uses) and cheese:cake (27 uses) are single coded cakes; desserts are 31% tart. Real dessert variety needs real bakes.
- Real world: Victoria sponge wedge: two sponge layers, jam line, cream, dusted top. Basque cheesecake: dark burnt top, creamy pale centre, a slight collapse. Brownie: fudgy square, cracked top. Shortbread finger: pale golden, a fork-pricked top. Almond cake wedge: dense, golden. Financier: little loaf brick.
- Variants (6): sponge wedge with layers; Basque cheesecake wedge; brownie square; shortbread finger pair; almond cake wedge; financier brick.
- Size (cm, l x w x h): sponge 10.0 x 5.0 x 4.8, Basque slice 9.0 x 6.0 x 5.0, brownie 5.5 x 5.5 x 3.0, shortbread 8.0 x 2.0 x 1.2.
- Replaces: butter:cake, cheese:cake in elements.ts.

#### Croutons, crostini and bread pieces (bread-extras)
- For: baguette:cube (crouton) 3.0% of ideas, one rounded box; no torn bread, soldiers, crostini or crumbs.
- Real world: Crouton: golden cube with a crunchy cut edge and one soft side. Torn bread: ragged, airy crumb. Crostini: small bias round. Garlic bread slice: golden with a glossy butter top. Breadcrumb scatter: small irregular crumbs.
- Variants (5): crouton cubes (set of 3); torn bread chunk; crostini round; garlic bread slice; breadcrumb scatter.
- Size (cm, l x w x h): crouton 2.2, crostini 6.0 x 4.0 x 1.0, garlic bread 10.0 x 5.0 x 1.8.
- Replaces: baguette:cube in elements.ts.

#### Broccoli cuts (broccoli-set)
- For: broccoli:whole 3.0%, half 2.0%, crumb 1.1%. The whole head dominates (49% of broccoli use).
- Real world: Floret: a tree-like dense crown of bead buds, a thick pale stem, a small leaf. Half floret: cut face shows the branching. Charred floret: dark tips on the buds. Stem coin: pale green wheel. Crumb: tiny bud scatter.
- Variants (5): floret, small, long stem; floret half, cut face up; charred floret; stem coins; tiny bud scatter.
- Size (cm, l x w x h): floret 5.0 x 4.0 x 5.0, half 5.0 x 4.0 x 3.5.
- Replaces: broccoliHalf(), broccoliCrumb(), buildBroccoli (forms/broccoli.ts).

#### Cabbage cuts (cabbage-set)
- For: cabbage:leaf 2.8%, roll 1.3%, wedge 1.2% of ideas.
- Real world: Charred wedge: a core wedge with layers, dark edge. Cabbage roll cut across: spiral with filling. Shredded: fine pale ribbons. Leaf cup. Braised ribbon: glossy.
- Variants (4): charred wedge with core; roll cut across, spiral; roll whole, seam down; braised ribbons.
- Size (cm, l x w x h): wedge 11.0 x 7.0 x 6.0, roll 9.0 x 4.0 x 3.5.
- Replaces: cabbage:wedge, cabbage:roll in elements.ts.

#### Butter and milk finishes (butter-dairy)
- For: butter:cube 3.2%, crumble 1.8%; milk has pancake and mash only. Dairy bits are one cube, one crumble and one cream pool.
- Real world: Butter pat: a thin curl or a rough knob, glossy, melting at the edge. Curl: a rolled flake. Melted knob on a hot surface. Streusel crumble: golden lumpy patch. Yoghurt dollop with a swirl. Cream drizzle line.
- Variants (6): butter pat, melting; butter curl; melted butter knob; streusel crumb patch; yoghurt dollop; creme fraiche spoon.
- Size (cm, l x w x h): pat 2.5 x 2.0 x 0.6, curl 3.0 x 1.2 x 0.8, dollop 4.0 x 3.5 x 2.0.
- Replaces: butter:cube, butter:crumble, crumble() in elements.ts.

#### Stuffed and filled halves (stuffed-halves)
- For: Part 5 (held): stuffed vegetable halves. Only the pepper boat exists (pepper:half, with filling).
- Real world: Tomato half hollowed with a filling dome. Mushroom cap filled, a golden top. Onion half hollowed, layers visible. Each has a seam between filling and shell.
- Variants (4): tomato half, stuffed; mushroom cap, stuffed; onion half, stuffed; courgette-style boat (reuse the pepper boat).
- Size (cm, l x w x h): tomato 6.5 x 3.3 x 4.0, mushroom 4.5 x 4.5 x 3.0, onion 7.0 x 3.5 x 4.0.
- Replaces: pepperHalf pattern in elements.ts; new forms.

#### Burger and sandwich layers (burger-layers)
- For: The toast layers were meant to stack into sandwiches and burgers (27 Nov). No bun, patty or sandwich layers exist.
- Real world: Bun top: domed, sesame-free, glossy golden. Bun base: flat. Patty: thick round, a dark crust, craggy edge. Melted cheese slice draped over the patty. Lettuce ruffle, tomato wheel and onion ring from the existing sets.
- Variants (5): bun top; bun base; patty, craggy; patty with draped cheese; sandwich halves stacked (cut face).
- Size (cm, l x w x h): bun 10.5 x 10.5 x 4.0 (top), patty 10.0 x 10.0 x 2.2.
- Replaces: no coded form (new forms).

#### Skewer sticks and threaded pieces (skewers)
- For: steak, salmon, chicken skewers are 20 x 3 x 3 cm coded groups (SKEWERS in elements.ts). The threaded mixed skewer is held (Part 5).
- Real world: Bamboo stick with a pointed tip; metal flat skewer. Chunks pressed tight, char marks, a small gap between pieces, juices.
- Variants (4): bamboo skewer, tip and blunt end; flat metal skewer; chunk row of 4 (generic, role per piece); charred vegetable chunk (courgette-style).
- Size (cm, l x w x h): skewer 20.0 x 0.4 x 0.4, chunk 2.5.
- Replaces: skewer stick and SKEWERS group in elements.ts.

#### Terrine, stack and layered desserts (layered-stack)
- For: Part 5 constructions (held): savoury tower or terrine with the cut side showing; trifle and parfait in layers.
- Real world: Terrine slice: a rectangle with 4 clear bands, a clean knife cut. Stack: three discs of different colours. Trifle glass: bands of sponge, fruit, cream, custard.
- Variants (4): terrine slice, 4 bands; three-disc stack; glass trifle fill (bands); pressed fruit slab.
- Size (cm, l x w x h): terrine 10.0 x 3.5 x 3.5, stack 7.0 x 7.0 x 6.0.
- Replaces: no coded form (new forms).

#### Dumplings (dumplings)
- For: Dumplings are named in the world dishes and cannot be built. The pantry has no flour: a driver ingredient (milk + butter dough) must be agreed.
- Real world: Steamed dumpling: pleated half-moon with a pale translucent skin and a pinch crest. Pan-fried gyoza: a crisp bronze base with a pale top. Wonton: a folded square with floating tails.
- Variants (3): steamed pleated half-moon; pan-fried gyoza, crisp base; wonton in a fold.
- Size (cm, l x w x h): dumpling 6.5 x 3.5 x 3.0, wonton 5.5 x 5.5 x 2.5.
- Replaces: no coded form (new forms).

#### Single-leaf forms (kitchen-extras)
- For: spinach:leaf (4.7%) and romaine:leaf (1.8%) are one coded leaf each, and a bed is built from them. Extra leaf shapes that read differently when the leaf is a topping, not a bed.
- Real world: Wilted spinach leaf folded over itself, darker and glossy. Romaine heart quarter: a small tight wedge of pale inner leaves.
- Variants (2): wilted spinach fold; romaine heart quarter.
- Size (cm, l x w x h): spinach fold 4.0 x 3.0 x 0.6, romaine quarter 8.0 x 3.0 x 3.0.
- Replaces: spinach:leaf, romaine:leaf (as variants).

#### Rice and grain close-up pieces (rice-detail)
- For: rice:cube (the rice portion) and the rice bowl are one smooth coded mound.
- Real world: Sushi-style nigiri rice block; rice ball (onigiri) with a nori strip; a rice cake square; sticky rice dome with a seam; rice grain scatter.
- Variants (4): nigiri block; onigiri triangle with nori band; crisp rice cake square; rice grain scatter patch.
- Size (cm, l x w x h): nigiri 6.0 x 3.0 x 2.5, onigiri 7.0 x 7.0 x 3.0.
- Replaces: rice:cube.

## 6. Tier 3

### Tier 3 families (blocked or low yield)

#### Nuts, seeds, olives and pomegranate (new-pantry-bits)
- For: The pantry has 31 ingredients and no nuts, seeds, olives or pomegranate: world dishes name them as missing. Needs new pantry entries (traits, family, size table).
- Real world: Pistachio slivers: green and pale inside. Olives: oval, a glossy skin, a pit hole. Sesame: tiny pale seeds. Pomegranate seeds: translucent ruby arils. Barberries: tiny red tart berries.
- Variants (5): pistachio sliver scatter; olive, whole and halved; sesame scatter; pomegranate aril cluster; barberry sprinkle.
- Size (cm, l x w x h): pistachio 1.0, olive 2.2 x 1.5, aril 0.5.
- Replaces: no coded form (needs new pantry ingredients).

#### Sushi and gimbap (sushi-gimbap)
- For: Later dish variety (27 Nov). No nori, no roll cut across.
- Real world: Maki roll cut: nori ring, white rice, filling dots. Gimbap slice: the same with sesame sheen. Nigiri: rice block with a slice draped over.
- Variants (3): maki cut, 6 slices in a row; gimbap slice with sesame; nigiri.
- Size (cm, l x w x h): maki slice 3.0 x 3.0 x 2.5.
- Replaces: no coded form.

#### Sundae and dessert glassware (sundae-glass)
- For: Ice cream sundae (27 Nov); glass-drink is 2.1% of ideas, one glass family in kit/glass.ts.
- Real world: Coupe glass, tall sundae glass with a short stem, a rippled tumbler. Layers of fruit, cream and sauce show through glass (see-through role).
- Variants (4): coupe; sundae tulip glass; rippled tumbler; ramekin.
- Size (cm, l x w x h): coupe 10.0 x 10.0 x 9.0, ramekin 8.0 x 8.0 x 4.5.
- Replaces: kit/glass.ts, ware.ts (planner needs a height function for each: see the prompt).

#### Plates, platters and bowls (ware-variety)
- For: Ware today: plate 36.9%, slate 25.7%, bowl 17.3%, board 12.5% (of all 7,720 runs), all round lathe shapes except the board. Only do this where it relieves repetition, because it needs planner support (floor height, bowlWall).
- Real world: Coupe plate (no rim), square plate, oval platter, rimmed wide bowl, tapas dish, wooden round board, slate rectangle.
- Variants (5): coupe plate; square plate; oval platter; wide rimmed bowl; round wood board.
- Size (cm, l x w x h): plate 24.0 to 28.0, bowl 20.0 to 24.0.
- Replaces: ware() in kit/ware.ts.

#### Crushed ice, ice and drink garnish (crushed-ice)
- For: Ice cubes in drinks are one cube; no crushed ice or garnished rims.
- Real world: Crushed ice: translucent chunky shards in a heap. Cube with cracks. Fruit wheel on a rim and a straw.
- Variants (3): crushed ice heap; cracked cube; straw (paper).
- Size (cm, l x w x h): heap 7.0 x 7.0 x 4.0.
- Replaces: ice cubes in kit/glass.ts.

#### Pasta and noodle shapes (pasta-extras)
- For: More than the main-bases nests: shells, gnocchi and ramen coil.
- Real world: Shells: a curled cup shape with ridges. Gnocchi: small pillows with fork ridges. Ramen: wavy yellow coil.
- Variants (3): shells scatter; gnocchi pillows; ramen coil.
- Size (cm, l x w x h): shell 3.0 x 2.0 x 1.5, gnocchi 3.0 x 1.8 x 1.4.
- Replaces: no coded form.

#### Pastries, cookies and croissant (pastry-bakes)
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

1. G1 Proof: pipeline plus herb-garnish, scoop-set, mushroom-cut, proven end to end in the kitchen.
2. G2 Finishing pieces (these four appear in the most dishes).
3. G3 Platforms and dessert bases.
4. G4 Proteins.
5. G5 Fruit cuts, G6 Veg, dairy and cut kit, G7 Leaf beds and main kit.
6. Wiring step (only after G7): traybake, grain bowl, noodle bowl and flatbread archetypes for Main at Wild 100.
7. Tier 2 as usage allows; Tier 3 only after you decide on new pantry ingredients and ware.
