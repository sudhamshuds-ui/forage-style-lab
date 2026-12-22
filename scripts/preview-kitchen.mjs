/**
 * The kitchen as the published preview takes it: one page with its styles inside, its scripts beside
 * it by relative path, and the Blender food files as text in a script that only loads with ?assets=1.
 *   node scripts/preview-kitchen.mjs <folder>
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const out = process.argv[2];
if (!out) throw new Error('Give the folder to write to');
const built = join(out, 'build');
execFileSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build', '--config', 'vite.kitchen.config.ts', '--base', './', '--outDir', built, '--emptyOutDir'], { stdio: 'inherit' });
rmSync(join(out, 'page'), { recursive: true, force: true });
mkdirSync(join(out, 'page', 'assets'), { recursive: true });

// The artifact host passes only a plain `#name` to the page, never `?table=...`: so `#heroes` turns the
// Blender assets on, and `#hero-burger` opens that hero's own test link (the list in the progress file).
// A name is turned into the page's own address before the kitchen reads it; any other is left alone.
const links = Object.fromEntries(
  [...readFileSync('docs/forage-specs/blender-assets-progress.md', 'utf8').matchAll(/^- ([a-z-]+): `\/kitchen\.html\?([^`]+)`/gm)].map(([, id, query]) => [id, query.replace('&shot=1', '')]),
);
const named = `(() => { const links = ${JSON.stringify(links)}; const name = location.hash.slice(1); const query = name === 'heroes' ? 'assets=1' : links[name.replace(/^hero-/, '')]; if (/^hero(es$|-)/.test(name) && query) history.replaceState(null, '', location.pathname + '?' + query); })();`;

let page = readFileSync(join(built, 'kitchen.html'), 'utf8');
const script = page.match(/src="\.\/assets\/([^"]+\.js)"/)[1];
const loader = readdirSync(join(built, 'assets')).find((name) => /^GLTFLoader.*\.js$/.test(name));
const styles = page.match(/<link rel="stylesheet"[^>]*href="\.\/assets\/([^"]+\.css)"[^>]*>/);
page = page
  .replace(styles[0], () => `<style>${readFileSync(join(built, 'assets', styles[1]), 'utf8')}</style>`)
  .replace(/<script type="module"[^>]*src="[^"]+"><\/script>/, () => `<script>${named} window.forageFood = "assets/food.js"; window.forageHeroes = "assets/heroes/"; window.forageRaw = "assets/raw/";</script>\n    <script type="module" src="./assets/app.js"></script>`);
writeFileSync(join(out, 'page', 'index.html'), page);
// (The two scripts name each other: both get plain names, so a new preview replaces the last one's files.)
const renamed = (name) => readFileSync(join(built, 'assets', name), 'utf8').replaceAll(script, 'app.js').replaceAll(loader, 'gltf.js');
writeFileSync(join(out, 'page', 'assets', 'app.js'), renamed(script));
writeFileSync(join(out, 'page', 'assets', 'gltf.js'), renamed(loader));
const food = Object.fromEntries(readdirSync('public/assets/food').filter((f) => f.endsWith('.glb') && !f.startsWith('hero-') && !f.startsWith('raw-')).map((f) => [f, readFileSync(join('public/assets/food', f)).toString('base64')]));
writeFileSync(join(out, 'page', 'assets', 'food.js'), `export default ${JSON.stringify(food)};\n`);
// The hero dishes, one script each, read when a dish is first that hero.
mkdirSync(join(out, 'page', 'assets', 'heroes'));
for (const f of readdirSync('public/assets/food').filter((name) => name.startsWith('hero-')))
  writeFileSync(join(out, 'page', 'assets', 'heroes', `${f.slice(5, -4)}.js`), `export default ${JSON.stringify(readFileSync(join('public/assets/food', f)).toString('base64'))};\n`);
// The raw ingredients (src/ingredients/rawAssets.ts), one script each, fetched at boot.
mkdirSync(join(out, 'page', 'assets', 'raw'));
for (const f of readdirSync('public/assets/food').filter((name) => name.startsWith('raw-')))
  writeFileSync(join(out, 'page', 'assets', 'raw', `${f.slice(4, -4)}.js`), `export default ${JSON.stringify(readFileSync(join('public/assets/food', f)).toString('base64'))};\n`);
