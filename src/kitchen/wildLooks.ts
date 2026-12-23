/**
 * What the wild slider is made of. Each look draws the filled part of the track on a small canvas
 * laid over it, a little bigger than the track so things can jump out.
 *
 * They all follow one idea (the user, 2026-12-23: a slider that behaves, until the top, where it
 * "started doing the ... animation"): near still at Classic, stirring at Curious, and at Unhinged
 * the slider cannot hold itself together.
 *   paint   a flat wash of paint that starts to swirl, then boils over and spits drops
 *   toss    seasoning resting in the track that gets tossed like a pan
 *   flames  a pilot light that grows into painted flames
 */

export type LookId = 'paint' | 'toss' | 'flames';
export const LOOKS: { id: LookId; name: string }[] = [
  { id: 'paint', name: 'Paint' },
  { id: 'toss', name: 'Toss' },
  { id: 'flames', name: 'Flames' },
];

/** Everything a look needs for one frame. Lengths are in page pixels, measured on the canvas. */
export interface LookFrame {
  width: number;
  height: number;
  /** Device pixels per page pixel. */
  dpr: number;
  /** The track: the centres of its two round ends, its middle line, and its radius. */
  x0: number;
  x1: number;
  cy: number;
  r: number;
  /** Where the thumb is. */
  x: number;
  /** 0 (asleep) to 1 (unhinged). */
  energy: number;
  /** A kick, 1 the moment it tips into Unhinged, fading to 0. */
  burst: number;
  /** The look's own clock: it runs faster the wilder it gets, so changing speed never jumps. */
  time: number;
  /** Seconds since the last frame (0 for a still). */
  delta: number;
}

export interface Look {
  draw(frame: LookFrame): void;
  dispose(): void;
}

/* ---------- The two painted looks: a small shader each ---------- */

const HEAD = `
precision highp float;
uniform vec2 uSize; uniform float uDpr;
uniform vec4 uTrack; // x0, x1, middle line, radius
uniform float uX, uE, uB, uT;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= .5; } return s; }
float capsule(vec2 p, float a, float b, float cy, float r){ p.x -= clamp(p.x, a, b); p.y -= cy; return length(p) - r; }
float smin(float a, float b, float k){ float h = clamp(.5 + .5 * (b - a) / k, 0., 1.); return mix(b, a, h) - k * h * (1. - h); }
// Five gouache colours in a row: flat shapes with soft, brushed edges between them.
vec3 five(float f, vec3 a, vec3 b, vec3 c, vec3 d, vec3 e){
  f = clamp(f, 0., 1.) * 4.;
  vec3 col = mix(a, b, smoothstep(.34, .66, f));
  col = mix(col, c, smoothstep(1.34, 1.66, f));
  col = mix(col, d, smoothstep(2.34, 2.66, f));
  return mix(col, e, smoothstep(3.34, 3.66, f)); }
#define RGB(r, g, b) (vec3(r, g, b) / 255.)
`;

const PAINT = `${HEAD}
void main(){
  vec2 p = vec2(gl_FragCoord.x, uSize.y * uDpr - gl_FragCoord.y) / uDpr;
  float cy = uTrack.z, R = uTrack.w, T = uT;
  float wild = smoothstep(.5, .95, uE);

  // The body of paint: the filled part of the track. Wild, its skin heaves and boils up.
  float d = capsule(p, uTrack.x, max(uX, uTrack.x), cy, R);
  float up = smoothstep(R * .2, -R, p.y - cy);
  float heave = (fbm(vec2(p.x * .034 - T * .5, T * .9)) - .4) * 40. + (noise(vec2(p.x * .09 + T, T * 1.7)) - .5) * 9.;
  float ends = smoothstep(uTrack.x - R, uTrack.x + 14., p.x);
  d -= (wild * (.75 + .5 * uB) + uB * .35) * heave * mix(.16, 1., up) * mix(.45, 1., ends);

  // Drops spat out of it, falling back in. (A drop is one colour: the one at its middle.)
  vec2 dab = p; float body = d;
  for (int i = 0; i < 11; i++) {
    float fi = float(i), c = T * (.34 + .3 * hash(vec2(fi, 1.7))) + hash(vec2(fi, 9.1)) * 7., n = floor(c), h = fract(c);
    float a = hash(vec2(fi, n)), b = hash(vec2(n, fi + 3.)), s = hash(vec2(n + 5., fi));
    float grow = smoothstep(.0, .1, h) * (1. - smoothstep(.86, 1., h));
    float r = (1.8 + 4.6 * s) * grow * smoothstep(.62, .9, uE);
    vec2 at = vec2(mix(uTrack.x + 8., uX, a) + (b - .5) * 84. * h, cy - R * .5 - (26. + 44. * b) * 4. * h * (1. - h) * (.8 + .4 * uB));
    if (r > .2) {
      float drop = length(p - at) - r;
      d = smin(d, drop, 6. * grow + .01);
      if (drop < 1.5 && body > 1.5) dab = at + vec2(n * 37., fi * 53.);
    }
  }

  // The colour: a flow folded into itself. Calm, it is one soft wash; wild, five colours marble.
  float k = mix(.010, .021, uE);
  vec2 q = vec2(fbm(dab * k + vec2(T * .10, T * .06)), fbm(dab * k + vec2(5.2 - T * .08, 1.3 + T * .11)));
  vec2 w = vec2(fbm(dab * k + 2.6 * uE * q + vec2(1.7, 9.2 + T * .13)), fbm(dab * k + 2.6 * uE * q + vec2(8.3 - T * .12, 2.8)));
  float f = smoothstep(.24, .74, fbm(dab * k * vec2(.8, 1.5) + mix(.8, 3.6, uE) * w));
  vec3 calm = five(f, RGB(222,212,247), RGB(214,202,245), RGB(203,189,241), RGB(217,205,245), RGB(228,219,249));
  vec3 stir = five(f, RGB(203,189,241), RGB(246,190,166), RGB(251,210,138), RGB(246,169,143), RGB(190,170,240));
  vec3 mad  = five(f, RGB(111,87,230), RGB(240,85,61), RGB(255,188,52), RGB(47,163,107), RGB(255,150,182));
  vec3 col = mix(mix(calm, stir, smoothstep(.06, .34, uE)), mad, smoothstep(.45, .85, uE));

  // Bristle streaks along the flow, a darker pigment edge where the paint dries, and paper grain.
  float turn = (w.x - .5) * 5. * uE; mat2 m = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)); vec2 s = m * p;
  col += (noise(vec2(s.x * .035, s.y * .42)) - .5) * mix(.045, .11, uE);
  col *= mix(.90, 1., smoothstep(0., 5., -d));
  col += (hash(floor(gl_FragCoord.xy)) - .5) * .03;

  float alpha = smoothstep(.6, -.6, d);
  gl_FragColor = vec4(col * alpha, alpha);
}`;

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

function shaderLook(canvas: HTMLCanvasElement, fragment: string): Look | null {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true });
  if (!gl) return null;
  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return shader;
  };
  const program = gl.createProgram()!;
  gl.attachShader(program, compile(gl.VERTEX_SHADER, 'attribute vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }'));
  const pixel = compile(gl.FRAGMENT_SHADER, fragment);
  gl.attachShader(program, pixel);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn('Wild slider: the shader did not build', gl.getShaderInfoLog(pixel) ?? gl.getProgramInfoLog(program));
    return null;
  }
  gl.useProgram(program);
  // One big triangle covers the canvas.
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(program, 'a');
  gl.enableVertexAttribArray(a);
  gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  const at = (name: string) => gl.getUniformLocation(program, name);
  const u = { size: at('uSize'), dpr: at('uDpr'), track: at('uTrack'), x: at('uX'), e: at('uE'), b: at('uB'), t: at('uT') };
  return {
    draw(f) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(u.size, f.width, f.height);
      gl.uniform1f(u.dpr, f.dpr);
      gl.uniform4f(u.track, f.x0, f.x1, f.cy, f.r);
      gl.uniform1f(u.x, f.x);
      gl.uniform1f(u.e, f.energy);
      gl.uniform1f(u.b, f.burst);
      gl.uniform1f(u.t, f.time);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose: () => gl.getExtension('WEBGL_lose_context')?.loseContext(),
  };
}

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

export function createLook(id: LookId, canvas: HTMLCanvasElement): Look | null {
  return id === 'toss' ? tossLook(canvas) : shaderLook(canvas, id === 'paint' ? PAINT : FLAMES);
}
