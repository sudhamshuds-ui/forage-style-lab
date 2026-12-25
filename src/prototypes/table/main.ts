import './table.css';
import { CanvasTexture, Color, Mesh, MeshBasicMaterial, PerspectiveCamera, PlaneGeometry, Raycaster, Plane, Scene, ShaderMaterial, SRGBColorSpace, TextureLoader, Vector2, Vector3, WebGLRenderer, LinearFilter, type Texture } from 'three';

/**
 * Community as one endless table. The dishes are real ones from the kitchen, filmed from this camera's
 * own angle and cut out (a picture each, not a model), standing on the cloth and turned to the camera:
 * so hundreds stay light enough for a phone. The cloth, placemats and shadows are one shader.
 */
interface Dish { id: string; name: string; by: string; made: string; mat: string; with: string[]; link: string; w: number; h: number; fx: number; fy: number }
const PICTURES = import.meta.glob('./dishes/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const RAW = import.meta.glob('../../kitchen/thumbs/raw/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const PLAIN = import.meta.glob('../../kitchen/thumbs/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const icon = (id: string) => RAW[`../../kitchen/thumbs/raw/${id}.webp`] ?? PLAIN[`../../kitchen/thumbs/${id}.webp`];
// (Sample names and makers. `link` puts the same ingredients on the live kitchen's table.)
const DISHES: Dish[] = [
  { id: 'berry', name: 'Sunday pancakes', by: 'olivetree', made: 'A sweet dessert, by the book', mat: '#a9acdc', with: ['strawberry', 'milk'], link: 'course=dessert&taste=sweet&wild=20', w: 0.785, h: 0.526, fx: 0.5, fy: 0.538 },
  { id: 'toast', name: 'Toast of the gods', by: 'nonna.k', made: 'A savoury starter, by the book', mat: '#bcd5ee', with: ['tomato', 'cheese', 'baguette'], link: 'course=starter&taste=savoury&wild=20', w: 0.959, h: 0.622, fx: 0.486, fy: 0.484 },
  { id: 'salmon', name: 'Beach burrito', by: 'tidepool', made: 'A savoury main, a little wild', mat: '#f2c7b6', with: ['salmon', 'avocado', 'lime'], link: 'course=main&taste=savoury&wild=30', w: 0.782, h: 0.516, fx: 0.5, fy: 0.518 },
  { id: 'egg', name: 'Rosti for two', by: 'butterhand', made: 'A savoury main, by the book', mat: '#b4dcbd', with: ['eggs', 'potato', 'onion'], link: 'course=main&taste=savoury&wild=10', w: 0.784, h: 0.522, fx: 0.5, fy: 0.538 },
  { id: 'peach', name: 'Peach cloud', by: 'momo', made: 'A sweet dessert, by the book', mat: '#f7d69c', with: ['peach', 'rice', 'milk'], link: 'course=dessert&taste=sweet&wild=20', w: 0.89, h: 0.591, fx: 0.512, fy: 0.584 },
  { id: 'blue', name: 'Blueberry tower', by: 'bigspoon', made: 'A sweet snack, completely unhinged', mat: '#e3b9a2', with: ['blueberries', 'butter', 'eggs'], link: 'course=snack&taste=sweet&wild=90', w: 0.785, h: 0.528, fx: 0.5, fy: 0.539 },
  { id: 'melon', name: 'Pink summer', by: 'fig.leaf', made: 'A sweet starter, a little wild', mat: '#a6d3c4', with: ['watermelon', 'lime'], link: 'course=starter&taste=sweet&wild=60', w: 0.784, h: 0.517, fx: 0.5, fy: 0.534 },
  { id: 'salad', name: 'Green thing', by: 'lemonade', made: 'A savoury main, by the book', mat: '#c3b3dd', with: ['spinach', 'lemon'], link: 'course=main&taste=savoury&wild=0', w: 0.789, h: 0.568, fx: 0.499, fy: 0.518 },
  { id: 'rice', name: 'Pocket lunch', by: 'saltyjo', made: 'A savoury main, a little wild', mat: '#d8cbf1', with: ['chicken', 'rice', 'lime'], link: 'course=main&taste=savoury&wild=40', w: 0.781, h: 0.518, fx: 0.5, fy: 0.516 },
  { id: 'tomato', name: 'Caprese, sort of', by: 'nonna.k', made: 'A savoury main, a little wild', mat: '#f4cfd6', with: ['tomato', 'cheese'], link: 'course=main&taste=savoury&wild=50', w: 0.784, h: 0.515, fx: 0.5, fy: 0.527 },
  { id: 'steak', name: 'Midnight club', by: 'saltyjo', made: 'A savoury main, completely unhinged', mat: '#cfe0b4', with: ['steak', 'mushroom'], link: 'course=main&taste=savoury&wild=70', w: 0.98, h: 0.608, fx: 0.503, fy: 0.595 },
  { id: 'grape', name: 'Purple slice', by: 'momo', made: 'A sweet and savoury snack, a little wild', mat: '#f6e0ae', with: ['grapes', 'cheese'], link: 'course=snack&taste=both&wild=60', w: 0.784, h: 0.528, fx: 0.5, fy: 0.537 },
];

const CELL = 2.75;
/** Front to back a place is deeper: the name has the placemat's front edge to itself. */
const DEEP = 3.3;
const PITCH = (40 * Math.PI) / 180; // the angle the dishes were filmed from
const MIST = new Color('#f1eaf6');
/** Which dish lies in a cell: spread so that no neighbours match. (The cloth's shader does the same sum.) */
const dishAt = (i: number, j: number) => ((((i * 5 + j * 3) % 12) + 12) % 12);

const canvas = document.getElementById('table') as HTMLCanvasElement;
const renderer = new WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
const scene = new Scene();
scene.background = MIST;
const camera = new PerspectiveCamera(36, 1, 0.1, 80);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- The cloth ---------- */

const cloth = new ShaderMaterial({
  uniforms: { uMat: { value: DISHES.map((d) => new Color(d.mat).convertLinearToSRGB()) }, uMist: { value: MIST.clone().convertLinearToSRGB() }, uEye: { value: new Vector3() }, uFar: { value: new Vector2() }, uPicked: { value: new Vector2(1e6, 1e6) } },
  vertexShader: 'varying vec3 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `
  varying vec3 vP; uniform vec3 uMat[12]; uniform vec3 uMist, uEye; uniform vec2 uFar;
  float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p){ return noise(p) * .55 + noise(p * 2.1 + 7.) * .3 + noise(p * 4.3 + 3.) * .15; }
  void main(){
    vec2 p = vP.xz, cell = vec2(${CELL}, ${DEEP.toFixed(2)}), c = floor(p / cell + .5), q = p - c * cell;
    float d = length(vP - uEye), wob = (fbm(p * 2.6) - .5) * .07 + (noise(p * 9.) - .5) * .018;
    // The cloth: warm paper, with big soft washes of lavender.
    vec3 col = mix(vec3(.992, .965, .925), vec3(.955, .925, .965), smoothstep(.35, .75, fbm(p * .16 + 3.)));
    col += (fbm(p * 1.3) - .5) * .02;
    // A painted placemat in the dish's own room colour: soft washes, a darker dried edge, a dry-brush rim.
    vec2 b = abs(q) - vec2(1.14, 1.40) + .16; float box = length(max(b, 0.)) + min(max(b.x, b.y), 0.) - .16 + wob;
    float k = mod(c.x * 5. + c.y * 3., 12.); vec3 mat = uMat[0];
    for (int i = 0; i < 12; i++) if (abs(k - float(i)) < .5) mat = uMat[i];
    float wash = fbm(p * vec2(1.1, 1.9) + k * 4.);
    mat = mix(mat, vec3(1.), .10 + .24 * smoothstep(.3, .8, wash));
    mat *= mix(.93, 1., smoothstep(0., .10, -box));
    mat += (noise(vec2(p.x * 1.4, p.y * 22.)) - .5) * .028;
    float aa = max(.012, d * .0011);
    col = mix(col, mat, smoothstep(aa, -aa, box));
    // The plate's shadow, falling away from the light as in the kitchen: cool violet, softer at its far side.
    vec2 s = (q - vec2(.07, -.36)) / vec2(.90, .88); float sh = length(s) + wob * .4;
    col = mix(col, col * vec3(.60, .56, .74), smoothstep(1.03, .93, sh) * .9);
    col += (hash(floor(gl_FragCoord.xy)) - .5) * .018;
    col = mix(col, uMist, smoothstep(uFar.x, uFar.y, d));
    gl_FragColor = vec4(col, 1.);
  }`,
});
const ground = new Mesh(new PlaneGeometry(160, 160).rotateX(-Math.PI / 2), cloth);
scene.add(ground);

/* ---------- The dishes and their names ---------- */

const square = new PlaneGeometry(1, 1);
const flat = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const loader = new TextureLoader();
const pictures = DISHES.map((d) => { const t = loader.load(PICTURES[`./dishes/${d.id}.webp`], () => wake()); t.colorSpace = SRGBColorSpace; t.anisotropy = 4; return t; });
let labels: Texture[] = [];
// (Written a little tall, since the table is seen at a slant.)
const LABEL = { w: 2.05, h: 0.6 };
function writeLabels(): void {
  labels = DISHES.map((d) => {
    const c = document.createElement('canvas'); c.width = 1050; c.height = 210; const x = c.getContext('2d')!;
    x.textAlign = 'center'; x.fillStyle = '#1f1e1c'; x.font = "98px 'Geist Serif', Georgia, serif"; x.letterSpacing = '-1.5px'; x.fillText(d.name, 525, 98);
    x.font = "500 54px 'Geist', sans-serif"; x.letterSpacing = '0px'; x.fillStyle = 'rgba(31,30,28,.72)'; x.fillText(`by ${d.by}`, 525, 176);
    const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; t.minFilter = LinearFilter; return t;
  });
}
interface Place { i: number; j: number; k: number; dish: Mesh<PlaneGeometry, MeshBasicMaterial>; name: Mesh<PlaneGeometry, MeshBasicMaterial>; lift: number }
const places: Place[] = [];
const SIZE = 2.2;

/* ---------- Moving over it ---------- */

const at = new Vector3(0, 0, 0.35); // the point of the table in the middle of the view
const go = at.clone();
const speed = new Vector2();
let far = innerWidth < 600 ? 13 : 12.5;
let farGo = far;
let picked: Place | null = null;
let over: Place | null = null;
let frame = 0;
let last = 0;

function resize(): void {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  // Enough cells to fill the view to where the mist takes over.
  const across = innerWidth < 600 ? 4 : 8;
  const deep = 6;
  for (const p of places.splice(0)) scene.remove(p.dish, p.name);
  for (let j = -deep; j <= 4; j++)
    for (let i = -across; i <= across; i++) {
      const dish = new Mesh(square, new MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false }));
      const name = new Mesh(flat, new MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false }));
      name.scale.set(LABEL.w, 1, LABEL.h);
      scene.add(dish, name);
      places.push({ i, j, k: -1, dish, name, lift: 0 });
    }
  wake();
}

const right = new Vector3();
const up = new Vector3();
const spot = new Vector3();
function lay(delta: number): boolean {
  const near = calm ? 1 : 1 - Math.exp(-delta * 9);
  if (!held) { go.x += speed.x * delta; go.z += speed.y * delta; speed.multiplyScalar(Math.exp(-delta * 3.2)); }
  at.lerp(go, held ? 1 : near); far += (farGo - far) * near;
  camera.position.set(at.x, Math.sin(PITCH) * far, at.z + Math.cos(PITCH) * far);
  camera.lookAt(at);
  camera.updateMatrixWorld();
  cloth.uniforms.uEye.value.copy(camera.position);
  cloth.uniforms.uFar.value.set(far * 1.25, far * 2.05);
  ground.position.set(at.x, 0, at.z);
  right.setFromMatrixColumn(camera.matrixWorld, 0);
  up.setFromMatrixColumn(camera.matrixWorld, 1);
  const ci = Math.round(at.x / CELL), cj = Math.round(at.z / DEEP);
  let busy = false;
  for (const p of places) {
    const i = ci + p.i, j = cj + p.j, k = dishAt(i, j), d = DISHES[k];
    if (p.k !== k) { p.k = k; p.dish.material.map = pictures[k]; p.dish.material.needsUpdate = true; if (labels[k]) { p.name.material.map = labels[k]; p.name.material.needsUpdate = true; } }
    if (!p.name.material.map && labels[k]) { p.name.material.map = labels[k]; p.name.material.needsUpdate = true; }
    const want = p === over && !picked ? 0.07 : 0;
    if (Math.abs(want - p.lift) > 0.001) { p.lift += (want - p.lift) * near; busy = true; }
    const w = d.w * SIZE, h = d.h * SIZE;
    spot.set(i * CELL, p.lift, j * DEEP - 0.46);
    const mist = 1 - Math.min(1, Math.max(0, (spot.distanceTo(camera.position) - far * 1.25) / (far * 0.8)));
    p.dish.position.copy(spot).addScaledVector(right, (0.5 - d.fx) * w).addScaledVector(up, (d.fy - 0.5) * h);
    p.dish.quaternion.copy(camera.quaternion);
    p.dish.scale.set(w, h, 1);
    p.dish.material.opacity = mist * mist * (3 - 2 * mist);
    p.name.position.set(i * CELL, 0, j * DEEP + 1.0);
    p.name.material.opacity = Math.max(0, mist * 2.6 - 1.6);
    p.dish.visible = p.name.visible = mist > 0.01;
    // Back rows first, so a nearer dish stands in front.
    p.name.renderOrder = p.j * 2; p.dish.renderOrder = p.j * 2 + 1;
  }
  return busy || held || speed.length() > 0.01 || at.distanceTo(go) > 0.002 || Math.abs(farGo - far) > 0.004;
}
function tick(now: number): void {
  frame = 0;
  const busy = lay(Math.min(0.05, last ? (now - last) / 1000 : 0.016));
  last = now;
  renderer.render(scene, camera);
  if (busy) wake(); else last = 0;
}
function wake(): void { if (!frame) frame = requestAnimationFrame(tick); }

const ray = new Raycaster();
const top = new Plane(new Vector3(0, 1, 0), 0);
const hit = (x: number, y: number) => { ray.setFromCamera(new Vector2((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2), camera); return ray.ray.intersectPlane(top, new Vector3()); };
function placeAt(x: number, y: number): Place | null {
  const h = hit(x, y);
  if (!h) return null;
  const i = Math.round(h.x / CELL), j = Math.round(h.z / DEEP);
  if (Math.abs(h.x - i * CELL) > 1.12 || Math.abs(h.z - j * DEEP) > 1.4) return null;
  const ci = Math.round(at.x / CELL), cj = Math.round(at.z / DEEP);
  return places.find((p) => ci + p.i === i && cj + p.j === j && p.dish.material.opacity > 0.4) ?? null;
}

let held = false;
let from = { x: 0, y: 0, t: 0, far: 0 };
let grip: Vector3 | null = null;
let moved = 0;
let pinch = 0;
const fingers = new Map<number, { x: number; y: number }>();
const spread = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
canvas.addEventListener('pointerdown', (e) => {
  try { canvas.setPointerCapture(e.pointerId); } catch { /* a pointer already gone */ }
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (fingers.size === 2) { pinch = spread(); from.far = farGo; return; }
  held = true; moved = 0; speed.set(0, 0); go.copy(at); grip = hit(e.clientX, e.clientY); from = { x: e.clientX, y: e.clientY, t: performance.now(), far: farGo };
  canvas.classList.add('held'); wake();
});
canvas.addEventListener('pointermove', (e) => {
  if (!held) {
    const next = e.pointerType === 'mouse' ? placeAt(e.clientX, e.clientY) : null;
    if (next !== over) { over = next; canvas.classList.toggle('over', !!over); wake(); }
    return;
  }
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (fingers.size === 2) { farGo = clampFar((from.far * pinch) / Math.max(20, spread())); moved = 99; return wake(); }
  moved = Math.max(moved, Math.hypot(e.clientX - from.x, e.clientY - from.y));
  if (moved < 5) return;
  // The point of cloth under the finger stays under the finger.
  const h = hit(e.clientX, e.clientY);
  if (!h || !grip) return;
  const now = performance.now(), dt = Math.max(0.008, (now - from.t) / 1000), dx = Math.max(-3, Math.min(3, grip.x - h.x)), dz = Math.max(-3, Math.min(3, grip.z - h.z));
  go.x += dx; go.z += dz;
  speed.lerp(new Vector2(dx / dt, dz / dt), 0.35).clampLength(0, 26);
  from.t = now;
  if (picked) close();
  document.querySelector('.hint')?.classList.add('gone');
  lay(0); wake();
});
const drop = (e: PointerEvent) => {
  fingers.delete(e.pointerId);
  if (!held || fingers.size) return;
  held = false; canvas.classList.remove('held');
  if (calm || performance.now() - from.t > 90) speed.set(0, 0);
  if (moved < 5 && e.type === 'pointerup') { const p = placeAt(e.clientX, e.clientY); if (p && p !== picked) open(p); else close(); }
  wake();
};
canvas.addEventListener('pointerup', drop);
canvas.addEventListener('pointercancel', drop);
const clampFar = (v: number) => Math.max(5, Math.min(17, v));
canvas.addEventListener('wheel', (e) => { e.preventDefault(); farGo = clampFar(farGo * Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * 0.0022)); document.querySelector('.hint')?.classList.add('gone'); wake(); }, { passive: false });
window.addEventListener('keydown', (e) => {
  const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (step) { go.x += step[0] * CELL; go.z += step[1] * DEEP; speed.set(0, 0); wake(); }
  if (e.key === 'Escape') close();
});

/* ---------- One dish, up close ---------- */

const panel = document.querySelector('.dish') as HTMLElement;
let farBefore = far;
function open(p: Place): void {
  if (!picked) farBefore = farGo;
  const i = Math.round(at.x / CELL) + p.i, j = Math.round(at.z / DEEP) + p.j, d = DISHES[p.k];
  picked = p; speed.set(0, 0);
  farGo = innerWidth < 600 ? 9 : 7;
  go.set(i * CELL, 0, j * DEEP + (innerWidth < 600 ? 1.3 : 0.95));
  const names: Record<string, string> = { grapes: 'Grapes', eggs: 'Eggs', mushroom: 'Mushrooms' };
  panel.innerHTML = `<h2>${d.name}</h2><p>by ${d.by}. ${d.made}</p><ul>${d.with.map((id) => `<li><img src="${icon(id)}" alt="" />${names[id] ?? id[0].toUpperCase() + id.slice(1)}</li>`).join('')}</ul><footer><a class="cook" target="_blank" rel="noopener" href="https://forage-style-lab.vercel.app/kitchen?table=${d.with.join(',')}&${d.link}&cook=0">Cook this</a><button type="button">Keep looking</button></footer>`;
  panel.querySelector('button')!.addEventListener('click', close);
  panel.hidden = false;
  document.querySelector('.hint')?.classList.add('gone');
  wake();
}
function close(): void {
  if (!picked) return;
  picked = null; panel.hidden = true; farGo = farBefore; wake();
}

window.addEventListener('resize', resize);
resize();
Promise.all([document.fonts.load("98px 'Geist Serif'"), document.fonts.load("500 54px 'Geist'")]).catch(() => undefined).then(() => { writeLabels(); wake(); });
// (For the Paper stills and the checks: `middle` is where the dish nearest the middle is on screen.)
Object.assign(window, { table: { middle: () => { const v = new Vector3(Math.round(at.x / CELL) * CELL, 0, Math.round(at.z / DEEP) * DEEP - 0.3).project(camera); return [((v.x + 1) / 2) * innerWidth, ((1 - v.y) / 2) * innerHeight]; }, open: (i: number, j: number) => { const p = places.find((q) => q.i === i && q.j === j); if (p) open(p); }, move: (x: number, z: number, f: number) => { go.set(x, 0, z); farGo = f; wake(); } } });
