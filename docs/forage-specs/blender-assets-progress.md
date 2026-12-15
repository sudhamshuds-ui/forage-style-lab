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
Done: H1 (burger, eggs-benedict, cake-slice), H2 (burrito-cut, croissant, stuffed-vegetable), H3 (traybake, pancake-stack, fruit-tart).
Next: H4.
<!--/HEROES-->

How a hero is made:
- Model: `assets-src/heroes_hNN.py` on `hero_kit.py` (shapes, slots, the solid check). Run `blender -b --factory-startup -P assets-src/heroes_hNN.py -- --only <id>`; it writes `public/assets/food/hero-<id>.glb`, and deletes it when a check fails.
- Data: one entry in `src/dishes/compose/heroList.ts` (slots, fills, words, variants). Rules and picker: `heroes.ts`. Words: `heroIdea.ts`. Putting it together: `heroBuild.ts`. Shell paint by role: `heroLooks.ts`.
- Check: `HERO=<id>,<id> npx vitest run src/dishes/compose/hero.qa.test.ts`; without HERO it also runs the variety and construction sweeps with the assets on.
- Links: `&assets=1&hero=<id>&variant=N` cooks that hero whenever the table can be one (for checking; a normal link lets the picker choose).
- Screenshots of every round are in the Figma file "Forage", page "Hero dishes (Blender)", one section a round.
- Photo check: Wikimedia Commons, one search per hero, beside the render.

## Hero decisions

- Order in line (the list gives two rules, 0.2 and 0.6): heroes with two named stars first, then 0.2's order down to baked fruit, then the later one-star heroes (rarest first), then 0.2's broad ones (sandwich to traybake) last.
- So a strawberry and milk dessert is a sundae before it is a cake slice; `&hero=cake-slice` shows the slice.
- Wild 70 and up leaves out the first hero and the plated classic behind it, so it is never the classic.
- A title holds 32 characters and five words (the kitchen's own limit): three long names do not fit, so the stars lead and the caption names every ingredient. Bread that is only the shell (a bun) is named in the caption.
- An ingredient no slot takes goes beside the hero; a dessert takes only a fruit beside it, and no hero takes two sides.
- Each hero's file is read when it is first cooked, not all 129 at boot. If it does not load, the table is plated without heroes.
- Small pieces are thinned to about 1,500 points in a hero (a 2 cm cube had 8,000).

## Skipped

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

`node scripts/preview-kitchen.mjs <folder>` writes `<folder>/page`: index.html, assets/app.js, assets/gltf.js and assets/food.js (the GLBs as text, about 2 MB, loaded only with `?assets=1`). Publish those four files to "Forage Kitchen" (https://claude.ai/artifact/JLcyCs7ptNQ6jEJGxFtEhM). Last full run, 15 Dec: 572 tests pass, type check and kitchen build clean.

## Open

- The review's `blender-g1-solid.test.ts` and the asset list with "Recognition cue" lines were on another machine (`/workspace`). `solid.test.ts` was written from the description; the cues came from the list's "Real world" lines.

- Blender was driven from the command line: the Blender MCP was not connected to that session.
- Node is in `~/.local/node/bin` on the user's Mac, not on the PATH.
- Still weak: the round puree's swirl is faint from the low camera; the ripple scoop's groove is faint.
- For the user to measure: load time, frame time and first Cook with `&assets=1`.
