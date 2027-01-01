import { Box3, BufferAttribute, BufferGeometry, Matrix4, Quaternion, Vector3 } from 'three';

/**
 * Where the parts of a model stand, put right as it is read (the user, 2027-01-01: "things hanging, levitating, without
 * center of gravity and heavy intersections"). A bowl of dip stands clear of the food, dumplings side by side and not
 * through each other, and a doughnut that leans has something to lean on. The models themselves are left as they are.
 */
export interface Seated {
  shells: { role: string; group: string; geometry: BufferGeometry }[];
  slots: { name: string; pose: Matrix4 }[];
}
type Shell = Seated['shells'][number];

/** The side of a cell (cm), and the air left between two things. */
const CELL = 0.15;
const AIR = 0.25;

/** What a part takes up, seen from above: in each cell, from its lowest to its highest point. */
type Column = Map<number, [number, number]>;
const cellAt = (i: number, j: number) => (i + 4096) * 8192 + j + 4096;
function columnOf(list: Shell[]): Column {
  const out: Column = new Map();
  for (const { geometry } of list) {
    const pos = geometry.getAttribute('position'), index = geometry.getIndex();
    const n = index ? index.count : pos.count;
    for (let t = 0; t < n; t += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => (index ? index.getX(t + k) : t + k));
      const [ax, az, bx, bz, cx, cz] = [pos.getX(a), pos.getZ(a), pos.getX(b), pos.getZ(b), pos.getX(c), pos.getZ(c)];
      const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
      if (Math.abs(d) < 1e-9) continue;
      for (let i = Math.ceil(Math.min(ax, bx, cx) / CELL); i <= Math.floor(Math.max(ax, bx, cx) / CELL); i++)
        for (let j = Math.ceil(Math.min(az, bz, cz) / CELL); j <= Math.floor(Math.max(az, bz, cz) / CELL); j++) {
          const x = i * CELL - cx, z = j * CELL - cz;
          const u = ((bz - cz) * x + (cx - bx) * z) / d, v = ((cz - az) * x + (ax - cx) * z) / d;
          if (u < 0 || v < 0 || u + v > 1) continue;
          const y = u * pos.getY(a) + v * pos.getY(b) + (1 - u - v) * pos.getY(c);
          const was = out.get(cellAt(i, j));
          if (!was) out.set(cellAt(i, j), [y, y]);
          else if (y < was[0]) was[0] = y;
          else if (y > was[1]) was[1] = y;
        }
    }
  }
  return out;
}

/** Whether `a`, moved by (x, z), runs into `b`, with `air` round it. */
function meets(a: Column, b: Column, x = 0, z = 0, air = AIR): boolean {
  const [di, dj] = [Math.round(x / CELL), Math.round(z / CELL)];
  const r = Math.ceil(air / CELL);
  for (const [key, [low, high]] of a) {
    const i = Math.floor(key / 8192) - 4096 + di, j = (key % 8192) - 4096 + dj;
    for (const [p, q] of r ? [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]] : [[0, 0]]) {
      const other = b.get(cellAt(i + p, j + q));
      if (other && low < other[1] - 0.02 && high > other[0] + 0.02) return true;
    }
  }
  return false;
}

const boxOf = (list: Shell[]): Box3 => list.reduce((b, { geometry }) => (geometry.computeBoundingBox(), b.union(geometry.boundingBox!)), new Box3());
const middle = (list: Shell[]): Vector3 => boxOf(list).getCenter(new Vector3());
const move = (list: Shell[], x: number, z: number) => list.forEach(({ geometry }) => geometry.translate(x, 0, z));

/** What food lies on or stands in: never in the way of a bowl. */
const UNDER = /^(wood|paper|paperRed|steel|stone|slate|dish2|boxIn|iron)/;

/** The bowl a dip is in, the dip itself, and where they go to stand clear of everything else. */
function dipClear(one: Seated): void {
  for (const dip of one.shells.filter((s) => !s.group && /^(dip|gravy)$/.test(s.role))) {
    const at = middle([dip]);
    const wide = boxOf([dip]).getSize(new Vector3()).x;
    const ware = one.shells.find((s) => {
      if (s.group || !/^dish2?$/.test(s.role)) return false;
      const b = boxOf([s]);
      return Math.abs((b.min.x + b.max.x) / 2 - at.x) < 0.4 && Math.abs((b.min.z + b.max.z) / 2 - at.z) < 0.4 && b.max.x - b.min.x < wide + 2;
    });
    if (!ware) continue;
    const bowl = [dip, ware];
    const low = boxOf(bowl).min.y;
    const food = one.shells.filter((s) => !bowl.includes(s) && !s.group && !UNDER.test(s.role) && !/^(dip|dish|gravy|salt|sprinkle)/.test(s.role) && boxOf([s]).max.y > low + 0.3);
    if (!food.length) continue;
    const [mine, theirs] = [columnOf(bowl), columnOf(food)];
    // (Held up by something, in a paper or on a rack, it is where it should be.)
    if (!meets(mine, theirs, 0, 0, 0)) continue;
    const from = middle(food);
    const away = new Vector3(at.x - from.x, 0, at.z - from.z);
    if (away.length() < 0.5) continue;
    away.normalize();
    let far = 0;
    while (far < 6 && meets(mine, theirs, away.x * far, away.z * far)) far += CELL;
    if (far >= 6) continue;
    const r = boxOf(bowl).getSize(new Vector3()).x / 2;
    move(bowl, away.x * far, away.z * far);
    // (What was laid by the bowl stays by it.)
    for (const s of one.slots) {
      const p = new Vector3().setFromMatrixPosition(s.pose);
      if (Math.hypot(p.x - at.x, p.z - at.z) < r + 2 && !meets(new Map([[cellAt(Math.round(p.x / CELL), Math.round(p.z / CELL)), [low, low + 9]]]), theirs, 0, 0, 0)) s.pose.premultiply(new Matrix4().makeTranslation(away.x * far, 0, away.z * far));
    }
  }
}

/** Things in a row that run into each other, moved apart until they only touch: each with what lies on it. */
function apart(one: Seated, role: string): void {
  const bodies = one.shells.filter((s) => s.role === role);
  const sets = bodies.map((s) => [s]);
  for (const s of one.shells) {
    if (bodies.includes(s) || /^(dip|dish|gravy|paper|wood)/.test(s.role)) continue;
    const at = middle([s]);
    const near = sets.reduce((a, b) => (middle([b[0]]).distanceTo(at) < middle([a[0]]).distanceTo(at) ? b : a));
    near.push(s);
  }
  const columns = sets.map((set) => columnOf([set[0]]));
  const was = sets.map((set) => middle([set[0]]));
  const by = sets.map(() => new Vector3());
  for (let round = 0; round < 60; round++) {
    let moved = false;
    for (let i = 0; i < sets.length; i++)
      for (let j = i + 1; j < sets.length; j++) {
        const gap = by[j].clone().sub(by[i]);
        if (!meets(columns[j], columns[i], gap.x, gap.z, 0)) continue;
        const d = was[j].clone().add(by[j]).sub(was[i]).sub(by[i]).setY(0).normalize().multiplyScalar(CELL / 2);
        by[j].add(d), by[i].sub(d);
        moved = true;
      }
    if (!moved) break;
  }
  sets.forEach((set, i) => move(set, by[i].x, by[i].z));
  for (const s of one.slots) {
    const p = new Vector3().setFromMatrixPosition(s.pose);
    const i = was.reduce((best, m, k) => (Math.hypot(m.x - p.x, m.z - p.z) < Math.hypot(was[best].x - p.x, was[best].z - p.z) ? k : best), 0);
    if (Math.hypot(was[i].x - p.x, was[i].z - p.z) < 3) s.pose.premultiply(new Matrix4().makeTranslation(by[i].x, 0, by[i].z));
  }
}

/** The way a flat, round thing faces: the side its points spread least over. */
function facing(geometry: BufferGeometry): Vector3 {
  const pos = geometry.getAttribute('position');
  const mid = new Vector3(), p = new Vector3();
  for (let i = 0; i < pos.count; i++) mid.add(p.fromBufferAttribute(pos, i));
  mid.divideScalar(pos.count);
  let best = new Vector3(0, 1, 0), least = Infinity;
  for (let k = 0; k < 2000; k++) {
    const y = 1 - (k + 0.5) / 2000, a = k * 2.39996, r = Math.sqrt(1 - y * y);
    const way = new Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
    let sum = 0;
    for (let i = 0; i < pos.count; i += 3) sum += p.fromBufferAttribute(pos, i).sub(mid).dot(way) ** 2;
    if (sum < least) (least = sum), (best = way);
  }
  return best;
}

/** Two doughnuts: one flat, and one with its far edge on the plate that lies up on the first. */
function leaning(one: Seated): void {
  const doughs = one.shells.filter((s) => s.role === 'donutDough');
  if (doughs.length !== 2) return;
  const sets = doughs.map((s) => [s]);
  for (const s of one.shells) if (!doughs.includes(s) && /^(donutGlaze|sprinkle)/.test(s.role)) sets[middle([s]).distanceTo(middle([doughs[0]])) < middle([s]).distanceTo(middle([doughs[1]])) ? 0 : 1].push(s);
  const tall = (set: Shell[]) => boxOf([set[0]]).getSize(new Vector3()).y;
  const [flat, lean] = tall(sets[0]) < tall(sets[1]) ? sets : [sets[1], sets[0]];
  const turn = (m: Matrix4) => lean.forEach(({ geometry }) => geometry.applyMatrix4(m));
  const about = (q: Quaternion) => {
    const c = middle([lean[0]]);
    turn(new Matrix4().makeTranslation(c.x, c.y, c.z).multiply(new Matrix4().makeRotationFromQuaternion(q)).multiply(new Matrix4().makeTranslation(-c.x, -c.y, -c.z)));
  };
  const floor = boxOf(flat).min.y;
  const settle = () => turn(new Matrix4().makeTranslation(0, floor - boxOf([lean[0]]).min.y, 0));
  // Laid flat first, its glaze up.
  const way = facing(lean[0].geometry);
  const glaze = lean.find((s) => s.role.startsWith('donutGlaze'));
  if (glaze && middle([glaze]).sub(middle([lean[0]])).dot(way) < 0) way.negate();
  about(new Quaternion().setFromUnitVectors(way, new Vector3(0, 1, 0)));
  const [f, l] = [middle([flat[0]]), middle([lean[0]])];
  const side = new Vector3(l.x - f.x, 0, l.z - f.z).normalize();
  const r = boxOf([flat[0]]).getSize(new Vector3()).x / 2;
  const to = f.clone().addScaledVector(side, r * 1.42);
  turn(new Matrix4().makeTranslation(to.x - l.x, 0, to.z - l.z));
  settle();
  // Then its near edge is lifted until it lies on the other.
  const axis = new Vector3().crossVectors(side, new Vector3(0, 1, 0)).normalize();
  const step = new Quaternion().setFromAxisAngle(axis, -Math.PI / 180);
  const under = columnOf(flat);
  for (let k = 0; k < 50 && meets(columnOf(lean), under, 0, 0, 0); k++) about(step), settle();
}

/**
 * Baking paper pressed into its tray: up the inside of the walls, round the corners, and out over the rim to a square
 * edge. (It was a stiff sheet whose corners came out through the tray's sides and whose edge the rim cut through: the
 * user, 2027-01-01, "the paper intersecting".)
 */
function lined(one: Seated): void {
  const [tray, paper] = ['iron', 'paper'].map((role) => one.shells.find((s) => s.role === role && !s.group));
  if (!tray || !paper) return;
  const box = boxOf([tray]), floor = boxOf([paper]).min.y;
  const [mx, mz] = [(box.min.x + box.max.x) / 2, (box.min.z + box.max.z) / 2];
  const at = tray.geometry.getAttribute('position'), index = tray.geometry.getIndex()!;
  // (The rim's height is read along the sides: the handles at the ends stand higher.)
  let top = 0;
  for (let i = 0; i < at.count; i++) if (Math.abs(at.getX(i) - mx) < (box.max.x - box.min.x) * 0.3) top = Math.max(top, at.getY(i));
  const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
  /** Every cut of the tray at a height, as it is met going out from the middle. */
  const cutAt = (y: number): [number, number, number, number][] => {
    const out: [number, number, number, number][] = [];
    for (let t = 0; t < index.count; t += 3) {
      const ends: number[] = [];
      [a, b, c].forEach((v, k) => v.fromBufferAttribute(at, index.getX(t + k)));
      for (const [p, q] of [[a, b], [b, c], [c, a]]) if (p.y > y !== q.y > y) ends.push(p.x + ((q.x - p.x) * (y - p.y)) / (q.y - p.y) - mx, p.z + ((q.z - p.z) * (y - p.y)) / (q.y - p.y) - mz);
      if (ends.length === 4) out.push(ends as [number, number, number, number]);
    }
    return out;
  };
  const hits = (cut: [number, number, number, number][], x: number, z: number): number[] =>
    cut.flatMap(([x0, z0, x1, z1]) => {
      const d = x * (z1 - z0) - z * (x1 - x0);
      if (Math.abs(d) < 1e-9) return [];
      const far = (x0 * (z1 - z0) - z0 * (x1 - x0)) / d, along = (x0 * z - z0 * x) / d;
      return far > 0 && along >= -0.001 && along <= 1.001 ? [far] : [];
    }).sort((p, q) => p - q);
  const heights = [0.35, 0.7, 1.1, 1.5, 1.9, 2.3].map((y) => floor + y).filter((y) => y < top - 0.2);
  const cuts = heights.map(cutAt), rim = [0.1, 0.25, 0.4].map((y) => cutAt(top - y));
  const ROUND = 120;
  const rows: Vector3[][] = [];
  // (The sheet's own half width and depth: past the rim all round.)
  const wide = Array.from({ length: ROUND }, (_, i) => (i / ROUND) * Math.PI * 2).map((turn) => {
    const [x, z] = [Math.cos(turn), Math.sin(turn)];
    const met = rim.map((cut) => hits(cut, x, z));
    const inner = Math.min(...met.map((m) => m[0] ?? Infinity));
    return { x, z, inner, outer: Math.max(...met.flat().filter((far) => far < inner + 0.9)) };
  });
  if (wide.some((w) => !Number.isFinite(w.inner)) || cuts.some((cut) => wide.some((w) => !hits(cut, w.x, w.z).length))) return;
  const halfX = Math.max(...wide.map((w) => Math.abs(w.outer * w.x))) + 0.9, halfZ = Math.max(...wide.map((w) => Math.abs(w.outer * w.z))) + 0.9;
  wide.forEach(({ x, z, inner, outer }, i) => {
    const turn = (i / ROUND) * Math.PI * 2;
    const walls = cuts.map((cut) => hits(cut, x, z)[0]);
    const put = (far: number, y: number) => new Vector3(mx + x * far, y, mz + z * far);
    const edge = Math.min(halfX / Math.max(1e-6, Math.abs(x)), halfZ / Math.max(1e-6, Math.abs(z)));
    const wave = 0.07 * Math.sin(turn * 7 + 1) + 0.05 * Math.sin(turn * 13);
    rows.push([
      ...[0.02, 0.35, 0.7, 0.93].map((k) => put((walls[0] - 0.14) * k, floor)),
      ...walls.map((far, k) => put(far - 0.14, heights[k])),
      put(inner - 0.12, top - 0.05),
      put(inner + 0.02, top + 0.1),
      put(outer + 0.05, top + 0.12),
      ...[0.5, 1].map((k) => put(outer + 0.05 + (edge - outer - 0.05) * k, top + 0.12 + k * (0.28 + wave))),
    ]);
  });
  // Two skins, a hair apart, closed along the edge.
  const across = rows[0].length, points: number[] = [], faces: number[] = [];
  for (const under of [0, 0.05]) for (const row of rows) for (const p of row) points.push(p.x, p.y - under, p.z);
  const id = (skin: number, i: number, k: number) => skin * ROUND * across + (i % ROUND) * across + k;
  for (let i = 0; i < ROUND; i++) {
    for (let k = 0; k + 1 < across; k++) {
      faces.push(id(0, i, k), id(0, i + 1, k), id(0, i, k + 1), id(0, i + 1, k), id(0, i + 1, k + 1), id(0, i, k + 1));
      faces.push(id(1, i, k), id(1, i, k + 1), id(1, i + 1, k), id(1, i + 1, k), id(1, i, k + 1), id(1, i + 1, k + 1));
    }
    const e = across - 1;
    faces.push(id(0, i, e), id(0, i + 1, e), id(1, i, e), id(0, i + 1, e), id(1, i + 1, e), id(1, i, e));
    if (i > 0 && i + 1 < ROUND) faces.push(id(0, 0, 0), id(0, i + 1, 0), id(0, i, 0), id(1, 0, 0), id(1, i, 0), id(1, i + 1, 0));
  }
  const sheet = new BufferGeometry();
  sheet.setAttribute('position', new BufferAttribute(new Float32Array(points), 3));
  sheet.setIndex(faces);
  sheet.computeVertexNormals();
  // (Painted as the sheet it was: whatever else a point carries comes from the nearest of the old ones.)
  const old = paper.geometry, was = old.getAttribute('position');
  const near = Array.from({ length: points.length / 3 }, (_, n) => {
    let best = 0, least = Infinity;
    for (let k = 0; k < was.count; k++) {
      const d = (was.getX(k) - points[n * 3]) ** 2 + (was.getY(k) - points[n * 3 + 1]) ** 2 + (was.getZ(k) - points[n * 3 + 2]) ** 2;
      if (d < least) (least = d), (best = k);
    }
    return best;
  });
  for (const [name, attribute] of Object.entries(old.attributes)) {
    if (name === 'position' || name === 'normal') continue;
    const made = new Float32Array(near.length * attribute.itemSize);
    near.forEach((k, n) => { for (let q = 0; q < attribute.itemSize; q++) made[n * attribute.itemSize + q] = attribute.getComponent(k, q); });
    sheet.setAttribute(name, new BufferAttribute(made, attribute.itemSize));
  }
  paper.geometry = sheet;
}

/** A hero's models, seated. */
export function seat(id: string, variants: Iterable<[string, Seated]>): void {
  for (const [v, one] of variants) {
    if (id === 'donut') leaning(one);
    if (id === 'dumplings' && v !== 'v02') apart(one, 'dough');
    if (id === 'traybake') lined(one);
    dipClear(one);
  }
}
