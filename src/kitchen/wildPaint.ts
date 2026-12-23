/**
 * What the wild slider is made of: paint. It draws the filled part of the track on a small canvas
 * laid over it, a little bigger than the track so the paint can jump out.
 *
 * The idea (the user, 2026-12-23): a slider that behaves, until the top, where it comes alive. A flat
 * wash at Classic, stirring at Curious, and at Unhinged it boils over and spits drops. The user picked
 * paint over a wok toss and flames; those two are kept on prototypes/wild.html.
 */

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

/* ---------- The shader ---------- */

export const HEAD = `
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
// Six colours in a ring, each melting into the next: no edges, and no end to run out of.
vec3 ring(float f, vec3 a, vec3 b, vec3 c, vec3 d, vec3 e, vec3 g){
  f = fract(f) * 6.;
  vec3 from = f < 1. ? a : f < 2. ? b : f < 3. ? c : f < 4. ? d : f < 5. ? e : g;
  vec3 to = f < 1. ? b : f < 2. ? c : f < 3. ? d : f < 4. ? e : f < 5. ? g : a;
  float t = fract(f); return mix(from, to, t * t * (3. - 2. * t)); }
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

  // The colour: a gradient running along the track, bent by a slow flow. Calm, it is one soft wash;
  // wild, six warm colours chase each other and blend (the user, 2026-12-23: "some blending gradientish").
  float k = .011;
  vec2 q = vec2(fbm(dab * k + vec2(T * .10, T * .06)), fbm(dab * k + vec2(5.2 - T * .08, 1.3 + T * .11)));
  vec2 w = vec2(fbm(dab * k + 1.5 * uE * q + vec2(1.7, 9.2 + T * .13)), fbm(dab * k + 1.5 * uE * q + vec2(8.3 - T * .12, 2.8)));
  float f = smoothstep(.24, .74, fbm(dab * k * vec2(.8, 1.5) + mix(.8, 1.8, uE) * w));
  float run = (dab.x - uTrack.x) / (uTrack.y - uTrack.x);
  vec3 calm = mix(RGB(205,192,242), RGB(226,216,249), f);
  // (Curious runs lavender to rose to apricot inside the filled part, however far that reaches.)
  float part = clamp((dab.x - uTrack.x) / max(uX - uTrack.x, 40.), 0., 1.) + (f - .5) * .6;
  vec3 stir = mix(mix(RGB(201,184,243), RGB(246,180,200), smoothstep(.1, .55, part)), RGB(252,202,146), smoothstep(.5, 1., part));
  vec3 mad = ring(run * .85 + (f - .5) * .75 + (w.y - .5) * .9 - T * .11, RGB(146,122,240), RGB(205,128,226), RGB(248,120,158), RGB(251,134,100), RGB(253,194,104), RGB(250,158,160));
  vec3 col = mix(mix(calm, stir, smoothstep(.06, .34, uE)), mad, smoothstep(.45, .8, uE));

  // Bristle streaks along the flow, a darker pigment edge where the paint dries, and paper grain.
  float turn = (w.x - .5) * 5. * uE; mat2 m = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)); vec2 s = m * p;
  col += (noise(vec2(s.x * .035, s.y * .42)) - .5) * mix(.045, .07, uE);
  col *= mix(.90, 1., smoothstep(0., 5., -d));
  col += (hash(floor(gl_FragCoord.xy)) - .5) * .03;

  float alpha = smoothstep(.6, -.6, d);
  gl_FragColor = vec4(col * alpha, alpha);
}`;

/** A look painted by a fragment shader (null when the browser has no WebGL). */
export function shaderLook(canvas: HTMLCanvasElement, fragment: string): Look | null {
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

export const paintLook = (canvas: HTMLCanvasElement): Look | null => shaderLook(canvas, PAINT);
