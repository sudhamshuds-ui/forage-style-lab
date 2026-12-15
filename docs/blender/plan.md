# Blender pilot (decided 2026-12-15)

The user's idea: model the forms the code kit is bad at in Blender (through Blender MCP, in a
Claude Code session on their Mac), then focus the code on placement and on the random logic.
Agreed as a mix of code and Blender, not Blender for everything. The approved pantry stays in code
(it is locked).

## What goes to Blender
Only forms with a known shape problem or that do not exist yet (from the user's form list, made
with Grok on `composable-dishes` at ee6e286):
- cut mushroom (a slice and a half showing the cap and the stem on the cut face)
- salad leaf, then a big bed of many overlapping leaves (cloth sim to drape them)
- noodle and pasta nest (there is no noodle mesh in the kitchen)
- a cut-shape kit, one model per shape, coloured by any ingredient's family: small dice
  (brunoise), matchstick (julienne), ribbon, torn piece, rough chunk, crushed
- syrup drips and cream swirls (curves), then scoops and tart shapes, then the constructions
  (wrap, stuffed halves, layered stack, burger, gimbap, sundae)

Not for Blender: sauce pools, soups, ware, and the placement or recipe rules in the list ("no whole
drumstick unless it is the dish", "no cartoon cheese wedge", "mash as a base or swoosh").

## Order
0. **The import step first.** A loader that turns a Blender export (GLB) into a kitchen piece with
   everything a coded piece carries: part names (the role, which picks the paint and skin), `uv`,
   `ownPos`, real size in cm, resting and physics, contact spots. Proven on one piece before any
   more modelling. Each asset is exported in a few seeded variants (code forms vary by seed).
1. Cut mushroom, the pilot: shown on the Dish Review preview next to the current coded one, for
   the user to judge.
2. Then the order above.

## Setup (the user chose option 1)
Claude Code runs on the user's Mac in their local `forage-style-lab` checkout, with Blender MCP
added (`claude mcp add --scope user blender -- uvx blender-mcp`) and Blender's BlenderMCP panel
connected. Antigravity's Blender connection is closed while we work. Start a new branch from
`composable-dishes` for the pilot.
