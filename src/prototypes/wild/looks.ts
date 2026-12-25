import { HEAD, paintLook, shaderLook, type Look } from '../../kitchen/wildPaint';

/**
 * The three looks the wild slider was tried in (2026-12-23). The user picked paint, which lives with
 * the kitchen (kitchen/wildPaint.ts); the wok toss and the flames are kept here.
 */

const FLAMES = `${HEAD}
void main(){
  vec2 p = vec2(gl_FragCoord.x, uSize.y * uDpr - gl_FragCoord.y) / uDpr;
  float cy = uTrack.z, R = uTrack.w, T = uT, x1 = max(uX, uTrack.x);
  float wild = smoothstep(.5, .95, uE);

  // The burner: the filled part of the track, glowing warmer toward the thumb.
  float body = capsule(p, uTrack.x, x1, cy, R), along = clamp((p.x - uTrack.x) / max(x1 - uTrack.x, 1.), 0., 1.);
  float glow = fbm(vec2(p.x * .03 - T * .3, p.y * .05 + T * .5));
  vec3 cool = mix(RGB(203,189,241), RGB(240,178,168), smoothstep(.2, .8, along + glow - .5));
  vec3 hot = five(clamp(along * .55 + glow * .75 - .1, 0., 1.), RGB(125,99,234), RGB(200,75,140), RGB(240,85,61), RGB(255,150,60), RGB(255,205,96));
  vec3 col = mix(cool, hot, smoothstep(.1, .6, uE));
  float alpha = smoothstep(.6, -.6, body);

  // The flames, in flat painted bands: a tall outer one, then warmer and shorter ones inside it.
  float rise = cy + R * .1 - p.y;
  float edge = smoothstep(uTrack.x - R * .9, uTrack.x + 26., p.x) * smoothstep(x1 + R * .9, x1 - 12., p.x);
  float tongues = .45 + .95 * noise(vec2(p.x * .046 - T * .25, T * .8)) * mix(.8, 1.15, noise(vec2(p.x * .12, T * 1.6)));
  float tall = (R * .98 + (5. * smoothstep(.05, .4, uE) + 34. * wild + 22. * uB) * tongues) * mix(.7, 1., along) * edge;
  float lick = (fbm(vec2(p.x * .05 + sin(T * 1.7 + p.y * .05) * .35, p.y * .042 + T * 2.3)) - .47) * 1.25;
  float v = rise / max(tall, 1.) + lick * smoothstep(.15, .9, rise / max(tall, 1.));
  float on = smoothstep(.02, .2, uE) * step(-R * .2, rise);
  float soft = 1.6 / max(tall, 8.);
  vec3 fire = mix(RGB(255,226,150), RGB(255,196,72), smoothstep(.40 - soft, .40 + soft, v));
  fire = mix(fire, RGB(250,140,56), smoothstep(.60 - soft, .60 + soft, v));
  fire = mix(fire, RGB(232,74,66), smoothstep(.80 - soft, .80 + soft, v));
  fire = mix(fire, RGB(150,110,236), smoothstep(.94 - soft, .94 + soft, v));
  float flame = on * smoothstep(1.02 + soft, 1.02 - soft, v) * edge;
  fire += (noise(vec2(p.x * .5, p.y * .05 + T)) - .5) * .06;
  // (It grows out of the burner's own colour, with no line where the two meet.)
  float over = flame * smoothstep(-R * .1, R * .8, rise + (lick + .1) * R * .9);
  col = mix(col, fire, over);
  alpha = max(alpha, over);

  // Sparks.
  for (int i = 0; i < 9; i++) {
    float fi = float(i), c = T * (.3 + .3 * hash(vec2(fi, 2.))) + hash(vec2(fi, 8.)) * 5., n = floor(c), h = fract(c);
    float a = hash(vec2(fi, n)), b = hash(vec2(n, fi + 3.));
    vec2 at = vec2(mix(uTrack.x + 20., x1, a) + sin(h * 6. + fi) * 7., cy - R - h * (52. + 34. * b));
    float s = smoothstep(.7, -.7, length(p - at) - (1.2 + 1.7 * b) * (1. - h) * wild * 1.4) * step(.05, wild);
    col = mix(col, mix(RGB(255,205,84), RGB(240,85,61), h), s); alpha = max(alpha, s);
  }
  col += (hash(floor(gl_FragCoord.xy)) - .5) * .03;
  gl_FragColor = vec4(clamp(col, 0., 1.) * alpha, alpha);
}`;

/* ---------- Toss: seasoning in a pan ---------- */

type Bit = 'pepper' | 'chilli' | 'leaf' | 'sesame' | 'zest' | 'onion';
interface Piece {
  kind: Bit;
  /** Where along the track it lives, 0 to 1: it shows once the thumb has passed it. */
  at: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  turn: number;
  spin: number;
  size: number;
  colour: string;
  shown: number;
}
const COLOURS: Record<Bit, string[]> = {
  pepper: ['#1f1e1c', '#4a3f38'],
  chilli: ['#f0553d', '#d93f35'],
  leaf: ['#2fa36b', '#5bb56a'],
  sesame: ['#fdf1dc', '#f7dfb4'],
  zest: ['#ffbc34', '#f9a92f'],
  onion: ['#a78bea', '#c9b2f2'],
};

function tossLook(canvas: HTMLCanvasElement): Look | null {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  // The same handful every time (a small fixed random), so a still always looks the same.
  let seed = 7;
  const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const kinds: Bit[] = ['pepper', 'chilli', 'leaf', 'sesame', 'zest', 'onion', 'pepper', 'leaf', 'chilli'];
  const pieces: Piece[] = Array.from({ length: 96 }, (_, i) => {
    const kind = kinds[i % kinds.length];
    return { kind, at: Math.pow((i + random()) / 96, 0.72), x: NaN, y: 0, vx: 0, vy: 0, turn: random() * 6.28, spin: 0, size: 0.8 + random() * 0.5, colour: COLOURS[kind][i % 2], shown: 0 };
  });

  const shape = (piece: Piece) => {
    const s = piece.size;
    ctx.fillStyle = piece.colour;
    ctx.strokeStyle = piece.colour;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (piece.kind === 'pepper') ctx.arc(0, 0, 2.3 * s, 0, 7);
    else if (piece.kind === 'leaf') {
      ctx.moveTo(-6 * s, 0);
      ctx.quadraticCurveTo(0, -5.4 * s, 6 * s, 0);
      ctx.quadraticCurveTo(0, 5.4 * s, -6 * s, 0);
    } else if (piece.kind === 'sesame') ctx.ellipse(0, 0, 3.6 * s, 2.1 * s, 0, 0, 7);
    else {
      // A chilli ring, a curl of zest, an onion ring: a stroke, not a filled shape.
      ctx.lineWidth = 2.5 * s;
      if (piece.kind === 'chilli') ctx.arc(0, 0, 3.5 * s, 0, 7);
      if (piece.kind === 'zest') ctx.arc(0, 3 * s, 5.4 * s, Math.PI * 1.15, Math.PI * 1.85);
      if (piece.kind === 'onion') ctx.arc(0, 2 * s, 5.8 * s, Math.PI * 1.05, Math.PI * 1.95);
      ctx.stroke();
      return;
    }
    ctx.fill();
    if (piece.kind === 'leaf') {
      ctx.strokeStyle = 'rgba(255,255,255,.45)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(-4.4 * s, 0);
      ctx.lineTo(4.4 * s, 0);
      ctx.stroke();
    }
  };

  return {
    draw(f) {
      ctx.setTransform(f.dpr, 0, 0, f.dpr, 0, 0);
      ctx.clearRect(0, 0, f.width, f.height);
      // The pan: the filled part of the track, warming up as it goes.
      const pan = (alpha: number, colour: string) => {
        ctx.globalAlpha = alpha;
        ctx.fillStyle = colour;
        ctx.beginPath();
        ctx.roundRect(f.x0 - f.r, f.cy - f.r, Math.max(f.x, f.x0) - f.x0 + 2 * f.r, 2 * f.r, f.r);
        ctx.fill();
        ctx.globalAlpha = 1;
      };
      pan(1, '#ded3f6');
      pan(Math.min(1, f.energy * 2), '#f8cfb9');
      pan(Math.max(0, Math.min(1, (f.energy - 0.5) * 2.4)), '#ffd070');

      const wild = Math.max(0, (f.energy - 0.45) / 0.55);
      const floor = f.cy + f.r - 7;
      const dt = Math.min(f.delta, 1 / 30);
      for (const piece of pieces) {
        const home = f.x0 + piece.at * (f.x1 - f.x0);
        const target = home < f.x - 6 ? 1 : 0;
        piece.shown = f.delta === 0 ? target : piece.shown + (target - piece.shown) * Math.min(1, f.delta * 14);
        if (Number.isNaN(piece.x)) (piece.x = home), (piece.y = floor - random() * (f.r * 1.4));
        if (piece.shown < 0.02) {
          piece.x = home;
          piece.vx = piece.vy = 0;
          piece.y = floor - ((piece.at * 97) % 1) * f.r * 1.4;
          continue;
        }
        const rest = floor - ((piece.at * 97) % 1) * f.r * 1.4;
        if (dt > 0) {
          const resting = piece.y >= rest - 0.5 && piece.vy >= 0;
          if (resting) {
            // At rest it only shivers; every so often the pan throws it.
            piece.y = rest + Math.sin(f.time * 9 + piece.at * 60) * f.energy * 0.9;
            piece.vx = 0;
            piece.x += (home - piece.x) * Math.min(1, dt * 5);
            piece.spin *= 0.9;
            const wave = Math.max(0, Math.sin(f.time * 2.1 - piece.at * 5)) ** 6;
            if (Math.random() < dt * (wild * (1.2 + 16 * wave) + f.burst * 14)) {
              piece.vy = -(150 + Math.random() * 230) * (0.55 + 0.45 * wild + 0.25 * f.burst);
              piece.vx = (Math.random() - 0.5) * 90;
              piece.spin = (Math.random() - 0.5) * 22;
            }
          } else {
            piece.vy += 820 * dt;
            piece.y = Math.min(rest, piece.y + piece.vy * dt);
            piece.x += piece.vx * dt;
          }
          piece.turn += piece.spin * dt;
        }
        ctx.save();
        ctx.translate(piece.x, piece.y);
        ctx.rotate(piece.turn);
        ctx.scale(piece.shown, piece.shown);
        shape(piece);
        ctx.restore();
      }
    },
    dispose: () => undefined,
  };
}

export const LOOKS: { name: string; make: (canvas: HTMLCanvasElement) => Look | null }[] = [
  { name: 'Paint (picked)', make: paintLook },
  { name: 'Toss', make: tossLook },
  { name: 'Flames', make: (canvas) => shaderLook(canvas, FLAMES) },
];
