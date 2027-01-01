import { Box3, Matrix4, Quaternion, Vector3, type BufferGeometry } from 'three';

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

/** A hero's models, seated. */
export function seat(id: string, variants: Iterable<[string, Seated]>): void {
  for (const [v, one] of variants) {
    if (id === 'donut') leaning(one);
    if (id === 'dumplings' && v !== 'v02') apart(one, 'dough');
    dipClear(one);
  }
}
