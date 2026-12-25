# Community's database

The dishes people share from the kitchen, in the Supabase project "forage" (Tokyo, free plan).

- `migrations/`: the table `dishes`, who may read it, and the two functions the page calls (`share_dish`, `unshare_dish`).
  The page's side is `src/kitchen/shared.ts` (talking to it) and `src/kitchen/community.ts` (what stands in the room).
- To hide a dish from Community: Supabase, Table editor, `dishes`, tick `hidden`.
- The word filter is the table `private.words`, filled by hand and not kept here. To block one more word, add a row
  (`anywhere` ticked: also inside other words).
- Limits, in `share_dish`: 20 dishes a day for one browser, 120 an hour for everybody together.
- What is stored: the dish, its name, the nickname, and a fingerprint of a random number the browser made up, so only it
  can take its dishes back. No accounts, emails or addresses.
