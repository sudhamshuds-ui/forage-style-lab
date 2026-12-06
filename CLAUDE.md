# Forage Style Lab

Forage is a cooking discovery web game where combined ingredients become painterly trading-card artworks.

## Stack
- Vite + TypeScript + Three.js (WebGL). Plain TypeScript for the Style Lab itself.
- React (base-ui, motion, clsx) only for the controls on the card and the prototype pages.
- GSAP for code-driven page motion (import from `src/motion.ts`), cannon-es for the kit's physics.
- Tweakpane 4 for the hidden panel, Vitest for tests.

## Run, test, build
- `npm run dev`: dev server at http://localhost:5173
- `npm test`: Vitest
- `npm run build`: type-check and production build
- `npm run build:kitchen`: the kitchen page build (`dist-kitchen`)

## Where things live
- Dish code: `src/dishes/compose/`
- Ingredients: `src/ingredients/` (registry, families, forms on the shared kit)
- Shaders and painting: `src/shading/`, `src/painting/`

## Rules
- Merges to `main` happen only when the user says so. Never merge on your own.
- At the end of each working session, add one row to the Notion Process log (what we tried, what the user said in their own words, where we ended, branch, link) and update the related Tasks and Milestones. Hub: https://app.notion.com/p/429a02c66ad581d58c77fa2684b978e4 (Process log data source: `collection://429a02c6-6ad5-815c-8e2d-000b75e424be`). Use the Notion connector; if it is not connected, say so instead of skipping silently.
- UI copy uses sentence case and never uses em dashes.

## More detail
- Specs: `docs/forage-specs/`
- Full project history and every past rule: `docs/claude-history.md` (the previous CLAUDE.md, kept whole)
