# Blender assets: progress

Branch `blender-assets`, started from `fbf6c1c` (the user's choice on 15 Dec 2026: `main` did not have round 13 yet). List: `blender-asset-list.md`.

## Done

| Group | Family | Variants | Triangles | File | Used by |
|---|---|---|---|---|---|
| 1 | herb-garnish | 7 | 160 to 922 | 93 KB | the garnish layer's herbs and chives |
| 1 | scoop-set | 5 | 2,112 to 2,496 | 270 KB | quenelle:ice-cream, quenelle:custard |
| 1 | mushroom-cut | 8 | 960 to 1,408 | 233 KB | mushroom:slice (v01 v02 v03 v07), mushroom:half (v04 v05 v06); v08, the whole button, is kept for later |

## Next

Group 2: tuile-crisp, cream-set, sauce-marks, garnish-micro.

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
- A mushroom half or quarter lies on its cap and the end of its stem. Level, it read as a cup.
- A mushroom's gill line is drawn by the cut face's map (uv.x near 1), not by a new role.

## Open

- Blender was driven from the command line: the Blender MCP was not connected to that session.
- Node is in `~/.local/node/bin` on the user's Mac, not on the PATH.
- Not done yet: the full test suites, the preview update, the Notion log (all at the end of the session, see the prompt).
- The preview must carry the GLBs (inlined or beside it): not looked into yet.
- For the user to measure: load time, frame time and first Cook with `&assets=1`.
