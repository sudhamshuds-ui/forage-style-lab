import { revealGLSL, strokeGLSL } from './transitionShader';

/**
 * The two passes of frameStrokes.ts. The strokes are the kitchen's own (transitionShader.ts, dry brush with Paint
 * in), only their timing is this one's: there is no smudging first, so the whole of uT is for laying paint on.
 *
 *   lay   the paint of all strokes so far, on nothing, in the frame's own space: its colour and how much it covers
 *   put   that paint with the room, on the whole canvas: see-through in the frame where the card should show
 */

/**
 * The dry brush, and nothing else. It works outwards from where it started, broader than for a dish, so it reads as
 * one hand; and a stroke is off at once: this answers a press.
 */
const only = /* glsl */ `
#define uStyle 0.0
#define WAVE_REACH uReach
#define WAVE_SHARE 0.84
#define STROKE_BROAD 1.1
#define STROKE_EASE(t) (1.0 - pow(1.0 - (t), 2.4))
#define PLACE(uv) (uFrom.xy + (uv) * uFrom.zw)
`;
const shared = /* glsl */ `
varying vec2 vUv;
uniform vec2 uResolution; // the frame, in the paint's own pixels
uniform float uT;
uniform vec2 uCentre;
uniform float uReach;
uniform vec2 uSeed;
uniform vec4 uFrom; // where the frame is in the next picture (0..1: left, bottom, width, height)
`;

export const layFragmentShader = /* glsl */ `
${only}
${shared}
uniform sampler2D tNext;
uniform float uSeconds;
${strokeGLSL}
${revealGLSL}

void main() {
  vec2 px = vUv * uResolution;
  float big = 0.3 * sqrt(uResolution.x * uResolution.y);
  vec2 runDir = vec2(1.0, 0.0);
  vec4 i1 = vec4(0.0);
  vec4 i2 = vec4(0.0);
  vec4 i3 = vec4(0.0);
  float a1 = revealLayer(px, big, 1.0, -0.06, 0.5, 0.42, runDir, i1);
  float a2 = revealLayer(px, big * 0.66, 2.0, 0.04, 0.54, 0.38, runDir, i2);
  float a3 = revealLayer(px, big * 0.42, 3.0, 0.14, 0.56, 0.32, runDir, i3);
  // (Colour already multiplied by how much it covers.)
  vec4 paint = vec4(0.0);
  if (a1 > 0.0) paint = mix(paint, vec4(strokePaint(i1, big * 0.22), 1.0), a1);
  if (a2 > 0.0) paint = mix(paint, vec4(strokePaint(i2, big * 0.12), 1.0), a2);
  if (a3 > 0.0) paint = mix(paint, vec4(strokePaint(i3, big * 0.05), 1.0), a3);
  gl_FragColor = paint;
}
`;

export const putFragmentShader = /* glsl */ `
${only}
${shared}
uniform sampler2D tPaint;
uniform sampler2D tRoom;
uniform vec4 uFrame; // the frame on the canvas (0..1: left, bottom, width, height)
uniform float uOut;
${strokeGLSL}

void main() {
  vec4 room = vec4(texture2D(tRoom, vUv).rgb, 1.0);
  vec2 at = (vUv - uFrame.xy) / uFrame.zw;
  vec4 colour = room;
  // (Outside the frame it is simply the room: nothing of that is seen until the frame opens. The frame need not end
  // on a whole pixel, so what is painted goes a hair past it.)
  vec2 hair = 1.5 * fwidth(at);
  if (all(greaterThan(at, -hair)) && all(lessThan(at, vec2(1.0) + hair))) {
    at = clamp(at, 0.0, 1.0);
    vec4 paint = texture2D(tPaint, at);
    // The last touches: what is really there comes up through the paint, after the strokes, with a loose front.
    float loose = valueNoise3(vec3(at * vec2(uResolution.x / uResolution.y, 1.0) * 5.0, 1.3)) - 0.5;
    float settled = smoothstep(0.0, 0.2, uT - (0.4 + 0.4 * waveOrder(at)) + loose * 0.12);
    settled = max(settled, smoothstep(0.88, 1.0, uT));
    colour = uOut < 0.5 ? mix(paint, room, settled) : (room * (1.0 - paint.a) + paint) * (1.0 - settled);
  }
  float cover = clamp(colour.a, 0.0, 1.0);
  // (The screen's own colours first, then see-through: the page behind it is mixed in those.)
  gl_FragColor = vec4(colour.rgb / max(cover, 0.0001), 1.0);
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * cover, cover);
}
`;
