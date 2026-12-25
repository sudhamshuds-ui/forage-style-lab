/**
 * The first pictures of the kitchen: each ingredient alone on the table, painted by the page itself, as small
 * webp files (src/kitchen/stills). The page shows one at once while the real thing is still being made (main.ts).
 * Run it again when an ingredient, its room or the painting changes:
 *
 *   npm run build, serve dist, then: node scripts/kitchen-stills.mjs http://localhost:4173/kitchen.html [id,id]
 */
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const [, , page = 'http://localhost:4173/kitchen.html', only = ''] = process.argv;
const OUT = 'src/kitchen/stills';
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const open = async (id) => {
  const context = await browser.newContext({ viewport: { width: 1600, height: 1100 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  const tab = await context.newPage();
  await tab.addInitScript(() => (window.forageNoAhead = true));
  await tab.goto(`${page}?table=${id}&cook=0`);
  await tab.waitForFunction(() => window.kitchen?.items().length === 1, undefined, { timeout: 60000 });
  await tab.addStyleTag({ content: '#card > *:not(#canvas) { visibility: hidden !important } #card #canvas { opacity: 1 !important; transition: none !important }' });
  // (The whole picture: not while it still fades in, and after its last, finest frame.)
  await tab.waitForFunction(() => document.getElementById('card').dataset.painted && !document.querySelector('.card-still') && getComputedStyle(document.getElementById('canvas')).opacity === '1', undefined, { timeout: 30000 });
  await tab.waitForTimeout(1500);
  return { context, tab };
};
let ids = only ? only.split(',') : [];
if (!ids.length) {
  const { context, tab } = await open('lemon');
  ids = await tab.evaluate(() => window.kitchen.pantry());
  await context.close();
}
const todo = [...ids];
await Promise.all(
  Array.from({ length: 3 }, async () => {
    for (let id = todo.shift(); id; id = todo.shift()) {
      const { context, tab } = await open(id);
      // (Whole pixels of the page, and none from beside the card: it stands between two of them.)
      const box = await tab.evaluate(() => {
        const { left, top, right, bottom } = document.getElementById('canvas').getBoundingClientRect();
        const clip = { x: Math.ceil(left), y: Math.ceil(top), width: Math.floor(right) - Math.ceil(left), height: Math.floor(bottom) - Math.ceil(top) };
        return { clip, at: [(clip.x - left) / (right - left), (clip.y - top) / (bottom - top), clip.width / (right - left), clip.height / (bottom - top)] };
      });
      const png = await tab.screenshot({ clip: box.clip, timeout: 40000 });
      // (The browser itself makes the webp.)
      const webp = await tab.evaluate(async ([data, [x, y, w, h]]) => {
        const picture = await createImageBitmap(await (await fetch(data)).blob());
        const canvas = Object.assign(document.createElement('canvas'), { width: 640, height: 768 });
        const pen = canvas.getContext('2d');
        pen.drawImage(picture, 0, 0, 640, 768);
        pen.drawImage(picture, x * 640, y * 768, w * 640, h * 768);
        return canvas.toDataURL('image/webp', 0.86);
      }, [`data:image/png;base64,${png.toString('base64')}`, box.at]);
      const bytes = Buffer.from(webp.split(',')[1], 'base64');
      writeFileSync(`${OUT}/${id}.webp`, bytes);
      console.log(id, Math.round(bytes.length / 1024), 'KB');
      await context.close();
    }
  }),
);
await browser.close();
